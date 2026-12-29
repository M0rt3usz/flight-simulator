// Paste into the page console: lights by day and night, the gamepad's Start button, walking, sharpness on a slow computer, the edge of the map, surface pictures, reflections and what the mouse wheel turns. Answers ok or FAIL.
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
  const sharp = renderer.getPixelRatio(); lag = last = pace = 0; Fx.rich = true; for (let i = 0; i < 300; i++) keepUp(1 / 60); for (let i = 0; i < 9; i++) keepUp(1); check(renderer.getPixelRatio() == sharp, 'less sharp without need'); check(Fx.rich, 'plain light without need');
  for (let i = 0; i < 40; i++) keepUp(.06); check(!Fx.rich && renderer.getPixelRatio() == sharp, 'sharpness goes before the rich light');
  for (let i = 0; i < 600; i++) keepUp(.02 + .04 * (renderer.getPixelRatio() / sharp) ** 2); check(renderer.getPixelRatio() <= Math.max(.6, sharp * .65), 'stays sharp and slow');
  renderer.setPixelRatio(sharp); lag = last = pace = 0; Fx.rich = true; for (let i = 0; i < 400; i++) keepUp(1 / 30); check(renderer.getPixelRatio() == sharp && Fx.rich, 'gives up sharpness where that brings nothing'); last = 0; renderer.setPixelRatio(sharp); Fx.rich = true; Fx.size();
  check(World.height(15000, 0) == -9 && World.surface(World.riverX(15000), 15000) == 'grass' && World.height(0, 0) == 0, 'ground past the map');
  check(renderer.info.programs.every(p => !p.diagnostics), 'a shader does not compile'); check(M.vinyl.map.image.width > 1 && M.carpet.normalMap.image.width > 1, 'surface pictures missing');
  const seen = (x, y, z) => { camW.set(x, y, z); Mirror.draw(false); const { apron, lake } = World.mirror; return apron.value + ' ' + lake.value; }, rich = Fx.rich; Fx.rich = true; const ponds = [seen(0, 2, 9), seen(World.riverX(900), 20, 900), seen(3000, 900, 0)].join(); Fx.rich = false; check(ponds == '1 0,0 1,0 0' && seen(0, 2, 9) == '0 0', 'reflections: ' + ponds); Fx.rich = rich;
  const turned = CONTROLS.filter(c => has(c) && c.type != 'gauge').filter(c => { const v = S[c.id]; hover(c.id); for (const d of [100, -100, -100]) cv.dispatchEvent(new WheelEvent('wheel', { deltaY: d, cancelable: true })); const m = S[c.id] != v; S[c.id] = v; return m; }).map(c => c.id); hover(null);
  check(turned.includes('ckhz1') && (!has('sq0') || turned.includes('sq0')) && turned.every(i => /hz\d$|^vol|^adf|^xpdr$|^sq/.test(i)), 'the wheel turns ' + turned);
  // a whole picture by day and by night, from the seat and from outside
  const raf = requestAnimationFrame; window.requestAnimationFrame = f => f == frame ? 0 : raf(f); for (const n of [0, 1]) for (const v of ['ahead', 'walk']) try { setNight(!!n); go(v); C.anim = null; frame(tl + 16); } catch (e) { check(false, 'no picture: ' + e.message); } window.requestAnimationFrame = raf;
  setNight(wasNight); start('explore'); return [bad.length ? 'FAIL: ' + bad.join('; ') : 'ok', Plane.now.id].join('\n');
})()
