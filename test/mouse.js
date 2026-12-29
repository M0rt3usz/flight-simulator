// Paste into the page console: flies a take-off, turns and a landing with the mouse alone, sped up, and breaks off a landing. The first line is ok or FAIL, the rest is a log.
(async () => {
  const st = document.querySelector('#stage'), log = [], bad = [], check = (ok, what) => { if (!ok) bad.push(what); }, W = ms => new Promise(r => setTimeout(r, ms));
  const at = (x, y) => { const r = st.getBoundingClientRect(); dispatchEvent(new PointerEvent('pointermove', { pointerType: 'mouse', clientX: r.left + r.width / 2 + x * r.height * .45, clientY: r.top + r.height / 2 + y * r.height * .45 })); };
  const scroll = d => document.querySelector('canvas').dispatchEvent(new WheelEvent('wheel', { deltaY: d, bubbles: true, cancelable: true }));
  const inv = a => { const v = Math.min(1, Math.abs(a)), d = (-.35 + Math.sqrt(.1225 + 2.6 * v)) / 1.3; return v < .001 ? 0 : Math.sign(a) * (d * .96 + .04); };   // pointer place for a share of the full angle
  const fly = (sec, fn) => { for (let t = 0; t < sec && !F.crashed; t += 1 / 60) { if (fn(t) === false) break; FlightUI.paused = false; S.ias = F.ias; step(1 / 60); stepFlight(1 / 60, World); pose(1 / 60); FlightUI.update(1 / 60); } };
  const note = (n, x = '') => log.push(`${n}: ias ${F.ias | 0} agl ${F.aglFt | 0} pitch ${F.pitch.toFixed(1)} bank ${F.bank.toFixed(1)} hdg ${F.hdg | 0} z ${F.pos.z.toFixed(0)} ${x} ${F.crashed}`);
  const steer = v => { document.querySelector('#flyBtn').click(); const c = document.querySelector('[name=mouse]'), was = c.checked; if (was != v) c.click(); return was; }, before = steer(true);
  const begin = async (f, wait = 1200) => { steer(true); const closed = new Promise(r => document.querySelector('#fdlg').addEventListener('close', r, { once: true })); document.querySelector(`[data-f=${f}]`).click(); await closed; await W(wait); FlightUI.paused = true; };   // the pointer counts one second after the menu closes
  const stick = () => { let z = 0; yokes.traverse(o => { if (o.userData.dyn && Math.abs(o.rotation.z) > Math.abs(z)) z = o.rotation.z; }); return -z; };
  const dh = h => ((h - F.hdg + 540) % 360) - 180, line = g => Math.max(-.6, Math.min(.6, (-120 - F.pos.z) * g - F.vel.z * g * 5 + dh(130) * .012));
  // an aerobatic airplane in the air takes the pointer as the stick itself, so there the angles are flown the way a hand would
  let sum = 0; const acro = () => Plane.now.aerobatic && F.airborneT > 8, to = (b, p) => acro() ? (sum = Math.max(-.4, Math.min(.4, sum + (3 + p - F.pitch) * .001)), at(inv(Math.max(-.6, Math.min(.6, (b - F.bank) * .02 + F.omega.z * .15))), inv(Math.max(-.6, Math.min(.6, (3 + p - F.pitch) * .06 + sum - F.omega.x * .8))))) : at(inv(b / 45), inv(p / 13));
  await begin('takeoff'); FlightUI.paused = false; at(1, .9); fly(2, () => {}); log.push('pointer outside the ring at the start, bank asked for: ' + S.rudder.toFixed(2)); check(Math.abs(S.rudder) < .1, 'swerves before the pointer has been in the ring');
  at(0, 0); for (let i = 0; i < 25; i++) scroll(-100); let off = 0, up = 0;
  fly(90, () => { if (F.onGround) off = Math.max(off, Math.abs(F.pos.z + 120)); else up ||= F.pos.x + 480; if (acro()) to(0, 6); else at(inv(F.onGround ? line(.02) : 0), F.ias > Plane.now.v.rotate ? inv(.45) : 0); return F.aglFt < 600; }); note('take-off', `run ${up | 0} m, off the line ${off.toFixed(1)} m`); check(F.aglFt >= 600 && off < 6, 'take-off');
  for (const [b, p] of [[20, 0], [5, 0], [-30, 0], [0, 0], [0, 3], [0, -3]]) { fly(8, () => to(b, p)); check(!b || acro() || stick() * Math.sign(b) > Math.abs(b) / 45 * .2, 'the stick you see does not lean for bank ' + b); let e = 0, q = 0; fly(4, () => { to(b, p); e = Math.max(e, Math.abs(F.bank - b)); q = Math.max(q, Math.abs(F.pitch - 3 - p)); }); note(`asked for bank ${b}, nose ${3 + p}`, `worst error ${e.toFixed(1)} and ${q.toFixed(1)}`); check(e < 2 && q < 2, `bank ${b}, nose ${3 + p}`); }
  FlightUI.paused = true; await begin('landing'); at(0, 0); let want = 0, tick = 0;   // want: degrees of nose above the level place in the ring
  fly(200, () => { if (F.onGround) { if (S.throttle > 0) scroll(100); at(inv(line(.02)), 0); return F.gs > 2; }
    // the nose holds the glide path and then lets the sink fade out over the last 25 ft; the wheel holds the speed
    const low = (-350 - F.pos.x) * .0524 - F.pos.y, sink = Math.max(-900, Math.min(-100, F.aglFt < 25 ? -60 - 20 * F.aglFt : -320 + 40 * low)), fast = F.ias - Plane.now.v.approach;
    want = Math.max(-8, Math.min(6, want + (sink - F.vs) * .008 / 60 * (F.aglFt < 25 ? 3 : 1)));
    if (F.aglFt < 8) scroll(100); else if (tick++ % 12 == 0) scroll(fast < -1 ? -20 : fast > 1 ? 20 : 0);
    to(line(.006) * 45, want); }); note('landing', 'touchdown ' + Math.round(F.touchdown?.fpm) + ' fpm, off the line ' + Math.abs((F.touchdown?.z ?? 0) + 120).toFixed(1) + ' m'); check(F.touchdown?.surface == 'runway' && F.touchdown.fpm < 600 && !F.crashed, 'landing');
  FlightUI.paused = true; await begin('landing', 200); at(-1.5, 0); fly(1, () => {}); check(Math.abs(F.bank) < 5, 'tips over on the way from the menu');
  await W(1100); at(0, 0); for (let i = 0; i < 25; i++) scroll(-100); setCtl('flaps', 0); fly(40, () => {}); note('landing broken off', Math.round(F.vs) + ' fpm'); check(F.vs > 100 && !F.crashed, 'full power in the ring does not climb');
  steer(before); document.querySelector('#fdlg').close(); return [bad.length ? 'FAIL: ' + bad.join('; ') : 'ok', Plane.now.id, ...log].join('\n');
})()
