// Paste into the page console: flies a take-off, turns and a landing with the mouse alone, sped up. Returns a log.
(async () => {
  const st = document.querySelector('#stage'), log = [], W = ms => new Promise(r => setTimeout(r, ms));
  const at = (x, y) => { const r = st.getBoundingClientRect(); dispatchEvent(new PointerEvent('pointermove', { pointerType: 'mouse', clientX: r.left + r.width / 2 + x * r.height * .45, clientY: r.top + r.height / 2 + y * r.height * .45 })); };
  const scroll = d => document.querySelector('canvas').dispatchEvent(new WheelEvent('wheel', { deltaY: d, bubbles: true, cancelable: true }));
  const inv = a => { const v = Math.min(1, Math.abs(a)), d = (-.35 + Math.sqrt(.1225 + 2.6 * v)) / 1.3; return v < .001 ? 0 : Math.sign(a) * (d * .96 + .04); };   // pointer place for a share of the full angle
  const fly = (sec, fn) => { for (let t = 0; t < sec && !F.crashed; t += 1 / 60) { if (fn(t) === false) break; FlightUI.paused = false; S.ias = F.ias; step(1 / 60); stepFlight(1 / 60, World); FlightUI.update(1 / 60); } };
  const note = (n, x = '') => log.push(`${n}: ias ${F.ias | 0} agl ${F.aglFt | 0} pitch ${F.pitch.toFixed(1)} bank ${F.bank.toFixed(1)} hdg ${F.hdg | 0} z ${F.pos.z.toFixed(0)} ${x} ${F.crashed}`);
  const begin = async f => { document.querySelector('#flyBtn').click(); const c = document.querySelector('[name=mouse]'); if (!c.checked) c.click(); document.querySelector(`[data-f=${f}]`).click(); await W(300); FlightUI.paused = true; };
  const dh = h => ((h - F.hdg + 540) % 360) - 180, line = g => Math.max(-.6, Math.min(.6, (-120 - F.pos.z) * g - F.vel.z * g * 5 + dh(130) * .012));
  await begin('takeoff'); FlightUI.paused = false; at(1, .9); fly(2, () => {}); log.push('pointer outside the ring at the start, bank asked for: ' + S.rudder.toFixed(2));
  at(0, 0); for (let i = 0; i < 25; i++) scroll(-100); let off = 0, up = 0;
  fly(40, () => { if (F.onGround) off = Math.max(off, Math.abs(F.pos.z + 120)); else up ||= F.pos.x + 480; at(inv(F.onGround ? line(.02) : 0), F.ias > Plane.now.v.rotate ? inv(.45) : 0); return F.aglFt < 600; }); note('take-off', `run ${up | 0} m, off the line ${off.toFixed(1)} m`);
  for (const [b, p] of [[20, 0], [5, 0], [-30, 0], [0, 0], [0, 3], [0, -3]]) { at(inv(b / 45), inv(p / 13)); fly(8, () => {}); let e = 0, q = 0; fly(4, () => { e = Math.max(e, Math.abs(F.bank - b)); q = Math.max(q, Math.abs(F.pitch - 3 - p)); }); note(`asked for bank ${b}, nose ${3 + p}`, `worst error ${e.toFixed(1)} and ${q.toFixed(1)}`); }
  FlightUI.paused = true; await begin('landing'); at(0, 0); const lvl = F.pitch; let want = 0;
  fly(200, () => { if (F.onGround) { if (S.throttle > 0) scroll(100); at(inv(line(.02)), 0); return F.gs > 2; } const h = Math.max(0, (-350 - F.pos.x) * .0524), e = h - F.pos.y, flare = F.aglFt < 16; if (flare) scroll(100); else if (Math.random() < .1) scroll(e > 2 && F.vs < -200 ? -40 : e < -2 && F.vs > -500 ? 40 : 0);
    at(inv(line(.006)), inv(flare ? Math.min(1, (8 - lvl) / 13) : (F.ias - Plane.now.v.approach - 1) * .05)); }); note('landing', 'touchdown ' + Math.round(F.touchdown?.fpm) + ' fpm, off the line ' + Math.abs((F.touchdown?.z ?? 0) + 120).toFixed(1) + ' m');
  return log.join('\n');
})()
