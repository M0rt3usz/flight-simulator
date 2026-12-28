// Paste into the page console: lights by day and night, the gamepad's Start button, walking, sharpness on a slow computer, and the edge of the map. Answers ok or FAIL.
(async () => {
  const W = ms => new Promise(r => setTimeout(r, ms)), bad = [], check = (ok, what) => { if (!ok) bad.push(what); }, dlg = document.querySelector('#fdlg');
  const lights = () => LAMPS.map(k => S[k]).join(''), wasNight = night, fly = async f => { if (!dlg.open) FlightUI.menu(); document.querySelector(`[data-f=${f}]`).click(); await W(200); FlightUI.paused = true; };
  FlightUI.mode = 'explore'; start('explore'); setNight(false);
  setNight(true); check(lights() == '111111', 'parked at night'); setNight(false); check(lights() == '000000', 'parked by day');
  setNight(true); await fly('ramp'); check(lights() == '111111', 'ramp start at night');
  await fly('sight'); check(lights() == '111111', 'in flight at night'); setNight(false); check(S.batt && S.nav && !S.land && !S.taxi, 'day in flight');
  setNight(true); S.running = false; setNight(false); check(S.batt && !S.land && !S.taxi, 'day in flight with the engine stopped');
  let down = false; navigator.getGamepads = () => [{ mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 16 }, (_, i) => ({ pressed: i == 9 && down, value: 0 })) }];
  const press = async () => { down = true; FlightUI.update(1 / 60); down = false; FlightUI.update(1 / 60); for (let i = 0; i < 40 && FlightUI.paused != dlg.open; i++) await W(50); }; FlightUI.paused = false; await press(); check(dlg.open, 'Start does not pause'); await press(); check(!dlg.open && !FlightUI.paused, 'Start does not resume'); delete navigator.getGamepads;
  FlightUI.mode = 'explore'; start('explore'); Walk.start(); check(Walk.on && !C.view, 'a new screen shape would end the walk'); Walk.stop(); go('walk');
  const sharp = renderer.getPixelRatio(); lag = 0; for (let i = 0; i < 300; i++) keepUp(1 / 60); for (let i = 0; i < 9; i++) keepUp(1); check(renderer.getPixelRatio() == sharp, 'less sharp without need');
  for (let i = 0; i < 600; i++) keepUp(.06); check(renderer.getPixelRatio() <= Math.min(sharp, .61), 'stays sharp and slow'); renderer.setPixelRatio(sharp); Fx.size();
  check(World.height(15000, 0) == -9 && World.surface(World.riverX(15000), 15000) == 'grass' && World.height(0, 0) == 0, 'ground past the map');
  setNight(wasNight); start('explore'); return [bad.length ? 'FAIL: ' + bad.join('; ') : 'ok', Plane.now.id].join('\n');
})()
