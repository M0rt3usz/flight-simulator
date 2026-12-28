// Paste into the page console: flies a take-off, a turn and a landing with real key events, sped up. Returns a log.
(async () => {
  const v = Plane.now.v;
  const D = c => document.body.dispatchEvent(new KeyboardEvent('keydown', { code: c, key: c, bubbles: true })), U = c => document.body.dispatchEvent(new KeyboardEvent('keyup', { code: c, key: c, bubbles: true })), on = {}, key = (c, v) => { if (!!on[c] != !!v) { on[c] = v; v ? D(c) : U(c); } }, log = [];
  const fly = (sec, fn) => { for (let t = 0; t < sec && !F.crashed; t += 1 / 60) { if (fn(t) === false) break; FlightUI.paused = false; S.ias = F.ias; step(1 / 60); stepFlight(1 / 60, World); FlightUI.update(1 / 60); } }, note = n => log.push(`${n}: ias ${F.ias | 0} agl ${F.aglFt | 0} pitch ${F.pitch.toFixed(1)} bank ${F.bank.toFixed(1)} hdg ${F.hdg | 0} x ${F.pos.x | 0} z ${F.pos.z | 0} ${F.crashed}`);
  const nose = p => { const e = p - F.pitch + F.omega.x * -40; key('ArrowDown', e > 1.5); key('ArrowUp', e < -1.5); }, bank = b => { const e = b - F.bank + F.omega.z * 30; key('ArrowRight', e > 4); key('ArrowLeft', e < -4); }, dh = h => ((h - F.hdg + 540) % 360) - 180;
  document.querySelector('#flyBtn').click(); document.querySelector('[data-f=takeoff]').click(); await new Promise(r => setTimeout(r, 300));
  let max = 0; key('KeyW', 1); fly(30, () => F.ias < v.rotate); key('KeyW', 0); note(v.rotate + ' kt, hands off the rudder'); key('ArrowDown', 1); fly(3, () => { max = Math.max(max, F.pitch); return F.aglFt < 6; }); key('ArrowDown', 0); note('lift-off'); fly(2, () => { max = Math.max(max, F.pitch); }); note('2 s later, highest nose ' + max.toFixed(1));
  fly(60, () => { nose(Math.min(9, 5 + (F.ias - v.climb) * .6)); bank(0); return F.aglFt < 500; }); note('500 ft'); fly(25, () => { bank(20); nose(5); return Math.abs(dh(220)) > 6; }); note('right turn to 220'); key('ArrowDown', 0); key('ArrowUp', 0); key('ArrowRight', 0); key('ArrowLeft', 0);
  FlightUI.paused = true; document.querySelector('#flyBtn').click(); document.querySelector('[data-f=landing]').click(); await new Promise(r => setTimeout(r, 300));
  fly(200, () => { if (F.onGround && F.airborneT == 0) { key('KeyS', 1); key('ArrowDown', 0); key('ArrowUp', 0); key('KeyB', F.gs < 45); return F.gs > 27; } bank(Math.max(-12, Math.min(12, (-120 - F.pos.z) * .3 - F.vel.z * 2 + dh(130) * .4))); const want = Math.max(0, (-350 - F.pos.x) * .0524), e = want - F.pos.y;
    if (F.aglFt > 18) { nose(-1 + (F.ias - v.approach - 1) * .8); key('KeyW', e > 3 && F.vs < 0 || F.vs < -700); key('KeyS', e < -3 && F.vs > -600); } else { key('KeyW', 0); key('KeyS', 1); nose(5 + Math.max(0, -F.vs - 200) * .02); } });
  for (const k in on) key(k, 0); note('landing'); log.push(JSON.stringify(F.touchdown)); return log.join('\n');
})()
