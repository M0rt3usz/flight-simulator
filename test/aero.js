// Paste into the page console with the Extra chosen: flies the whole aerobatics lesson with key events, sped up. The first line is ok or FAIL, then how each step went.
(async () => {
  const c0 = (document.querySelector('#flyBtn').click(), document.querySelector('[name=mouse]')), was = c0.checked; if (was) c0.click();
  document.querySelector('[data-f=aero]').click(); await new Promise(r => setTimeout(r, 400));
  const ev = (t, c) => document.body.dispatchEvent(new KeyboardEvent(t, { code: c, key: c, bubbles: true })), on = {}, key = (c, v) => { if (!!on[c] != !!v) { on[c] = v; ev(v ? 'keydown' : 'keyup', c); } }, off = () => { for (const k in on) key(k, 0); };
  const said = () => document.querySelector('#coach').firstChild.textContent, up = () => 1 - 2 * (F.q.x ** 2 + F.q.z ** 2), log = [];
  const fly = (sec, fn) => { for (let t = 0; t < sec && !F.crashed; t += 1 / 60) { if (fn(t) === false) break; FlightUI.paused = false; S.ias = F.ias; step(1 / 60); stepFlight(1 / 60, World); pose(1 / 60); FlightUI.update(1 / 60); } };
  // between figures: wings level, nose to p, by the shortest way
  const level = (sec, p = 2, ias = 0) => { fly(sec, () => { const e = p - F.pitch, b = -F.bank; key('ArrowRight', b > 8); key('ArrowLeft', b < -8); const r = Math.abs(b) < 60; key('ArrowDown', r && e > 3); key('ArrowUp', r && e < -3); key('KeyW', F.ias < ias && S.throttle < .98); return !(ias && F.ias > ias && Math.abs(b) < 8 && Math.abs(e) < 4); }); off(); };
  const figure = async (name, sec, fn) => { const s = said(); fly(sec, t => said() == s ? fn(t) : false); off(); for (let i = 0; i < 2; i++) await new Promise(r => setTimeout(r, 0)); log.push([said() != s ? 'ok  ' : 'FAIL', name, `ias ${F.ias | 0} alt ${F.altFt | 0} pitch ${F.pitch | 0} bank ${F.bank | 0} ${F.crashed}`].join(' ')); };
  S.throttle = 1; fly(.5, () => {}); level(12, 2, 145);
  await figure('loop', 20, () => key('ArrowDown', 1)); level(12, 2, 130);
  await figure('roll', 8, () => key('ArrowRight', 1)); level(10, 2, 130);
  await figure('upside down', 30, () => { key('ArrowRight', Math.abs(F.bank) < 160); const e = 6 - F.pitch; key('ArrowUp', Math.abs(F.bank) > 150 && e > 1); key('ArrowDown', Math.abs(F.bank) > 150 && e < -5); }); level(10, 4, 150);
  await figure('knife-edge', 25, () => { const e = 88 - F.bank; key('ArrowRight', e > 6); key('ArrowLeft', e < -6); key('KeyA', Math.abs(e) < 30 && F.pitch < 12); }); level(12, 8); S.throttle = .3; level(25, 5); fly(15, () => F.ias > 105); S.throttle = 1;
  await figure('snap roll', 6, () => { key('ArrowDown', 1); key('KeyD', 1); }); level(14, -5, 165);
  await figure('hammerhead', 40, () => { if (F.pitch < 82 && F.ias > 80 && !on.up) key('ArrowDown', 1); else { on.up = 1; key('ArrowDown', 0); } if (on.up && F.ias < 42) key('KeyA', 1); }); on.up = 0; level(25, 12); fly(1, () => {}); level(40, 14);
  S.throttle = 0; await figure('spin', 60, () => { const e = 14 - F.pitch; if (F.stall < .5 && !on.go) { key('ArrowDown', e > 0); } else { on.go = 1; key('ArrowDown', 1); key('KeyD', 1); } }); on.go = 0;
  await figure('stop the spin', 15, () => { key('KeyA', Math.abs(F.omega.y) > .4); key('ArrowDown', Math.abs(F.omega.y) < .4 && F.ias > 80); });
  off(); FlightUI.paused = true; document.querySelector('#flyBtn').click(); const c = document.querySelector('[name=mouse]'); if (c.checked != was) c.click(); document.querySelector('#fdlg').close();
  return [log.some(l => l.startsWith('FAIL')) || F.crashed ? 'FAIL' : 'ok', ...log].join('\n');
})()
