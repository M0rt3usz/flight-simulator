// Flying interface: start menu, keyboard, touch and gamepad input, readout, map, coaching and landing results.
const FlightUI = (() => {
  const $ = id => document.getElementById(id), el = (tag, id, html = '', attr = {}) => { const e = document.createElement(tag); e.id = id; e.innerHTML = html; for (const k in attr) e.setAttribute(k, attr[k]); return e; };
  const ui = { mode: 'explore', paused: false, home: false, init, update, menu, covers, wheel, steering: () => steering(), stick: id => steering() && id in aim.stick ? aim.stick[id] : null };   // home: the start menu is open beside the parked airplane
  let api, dlg, flight = null, stepNo = 0, coachText = '', coachT = 0, touches = 0, worst = null, landT = 0, shownEnd = false, track = [], trackT = 0, slow = 0, pick = 'c152', byHand = false;
  const down = new Set(), axis = { pitch: 0, roll: 0, rudder: 0 }, pad = { pitch: 0, roll: 0, on: false }, was = {}, aim = { on: false, x: 0, y: 0, bank: 0, nose: 0, level: 3, hold: 0, wait: 0, stick: { roll: 0, pitch: 0 } };
  const WIND = { calm: [0, 0, 0], breezy: [4, 2, .25], gusty: [7, 5, .7] }; let wind = 'calm';

  const near = (h, tol) => abs(((F.hdg - h + 540) % 360) - 180) < tol;
  // {words} in the lessons follow the airplane being flown
  const words = (p = Plane.now) => {
    const { v, flaps, id } = p, tail = (up = 'the down arrow gently to fly off') => `Hold the up arrow a little until the tail lifts, then let go. At ${v.rotate} kt, hold ${up}.`;
    const [taxi, base, down, slow, lift] = { c152: ['1,200 rpm', '1,600 rpm', 85, 70], at3: ['2,400 rpm', '3,600 rpm', 85, 70], an2: ['1,000 rpm', '1,500 rpm', 90, 75, tail()], e300: ['1,000 rpm', 'a tenth', 120, 90, tail()] }[id];
    const [f0, f1, f2, f3] = flaps[1] ? [`, flaps at ${flaps[2]}°`, `, flaps ${flaps[1]}°`, ` Flaps ${flaps[2]}°.`, ` Flaps to ${flaps[3]}° if you like (F).`] : ['', '', '', ''], adf = { an2: 'big right-hand', e300: '' }[id] ?? 'lower right';
    return { ...v, lo: v.approach - 2, hi: v.approach + 3, f0, f1, f2, f3, taxi, base, down, slow, adf: adf && ` The needle on the ${adf} dial points to it, and M shows a map.` || ' M shows a map.', lift: lift || `At ${v.rotate} kt, hold the down arrow gently to lift the nose.` };
  };
  const fill = (t, p) => { const w = words(p); return t.replace(/\{(\w+)\}/g, (m, k) => w[k]); };
  const todo = () => CHECKLIST[Plane.now.id].find(c => !c[2]());
  const climbOut = [
    ['Hold W for full power. The brakes let go as the engine speeds up. Steer with A and D, or press X to steer with the mouse.', () => S.throttle > .9],
    ['Keep to the centre line with A and D. {lift}', () => F.airborneT > 1.5],
    ['You are flying. Ease the nose down a little and climb at about {climb} kt. Trim with T and G so it holds by itself.', () => F.aglFt > 500]];
  const landIn = [
    ['Aim for the numbers. Hold {lo} to {hi} kt with the nose, and use power to fix height: two red and two white lights left of the runway means you are on the right path.', () => F.aglFt < 200 && abs(F.pos.z + 120) < 200],
    ['Nearly there.{f3} Keep the runway centred.', () => F.aglFt < 40],
    ['Close the throttle (S). Raise the nose bit by bit so the airplane settles onto its main wheels.', () => F.onGround],
    ['Down. Keep straight with A and D, and hold B to brake.', () => F.gs < 3]];
  const FLIGHTS = {
    ramp: { t: 'Start from the ramp', d: 'Start the engine yourself and taxi out.', at: 'ramp', steps: [
      ['', () => S.running], ['Engine running. Push the choke back in: it costs power.', () => !(S.choke > .05)], ['Click the parking brake to release it.', () => !S.pbrk],
      ['Add a little power, about {taxi}, and follow the yellow line straight ahead. Steer with A and D; hold B to brake.', () => F.pos.z < -85],
      ['Turn right onto the runway until the heading reads 130. There is plenty of length left.', () => F.surface == 'runway' && near(130, 12)], ...climbOut, ['That is a take-off. Explore, or come back and land on 13.', () => false]] },
    takeoff: { t: 'Take off from runway 13', d: 'Engine running, lined up and ready.', at: 'runway', steps: [...climbOut, ['That is a take-off. Fly where you like, or press R to try it again.', () => false]] },
    circuit: { t: 'Fly a circuit', d: 'Take off, once around the field to the left, and land.', at: 'runway', steps: [...climbOut,
      ['Turn left to heading 040, still climbing.', () => near(40, 25)], ['Turn left again to 310 and level off at 1,000 ft. Ease the power back to hold about {down} kt.', () => near(310, 25) && F.altFt > 700],
      ['This is downwind: the runway should slide past on your left. Keep going until it is well behind your left shoulder.', () => F.pos.x < -1900],
      ['Power back to about {base}{f1}, slow to {slow} kt. Turn left to 220 and start down.', () => near(220, 30)], ['Turn left to 130 to line up with the runway.{f2}', () => near(130, 20)], ...landIn] },
    landing: { t: 'Land on runway 13', d: 'Two miles out, lined up{f0}.', at: 'final', steps: landIn },
    sight: { t: 'Go sightseeing', d: 'In the air at 3,000 ft, with nowhere to be.', at: 'air', steps: [['Look around: press X to steer with the mouse, C changes the camera, drag to look. Brackenhill, the second airfield, is ahead on your left.{adf}', () => false]] },
    aero: { t: 'Practise aerobatics', d: 'Loop, roll, inverted, snap roll, hammerhead and spin, one after another.', at: 'air', only: 'e300', steps: [
      ['Loop. With 140 kt or more, hold the down arrow and keep it held until you have gone all the way round.', () => abs(fig.x) > 6],
      ['Good. Now a roll: hold the right arrow until the wings are level again.', () => abs(fig.z) > 5.9],
      ['Fly upside down: roll until the ground is above you and let go. Tap the up arrow to raise the nose. Hold it there for eight seconds.', () => still(roof() < -.9, 8)],
      ['Roll upright, then knife-edge: bank 90° and hold the rudder key on the upper side, A or D, to keep the nose up. Five seconds.', () => still(abs(roof()) < .3 && abs(F.pitch) < 40, 5)],
      ['Snap roll. Level at about 100 kt, hold the down arrow and D together, and let go when you are nearly round.', () => fig.stall && abs(fig.z) > 5],
      ['Hammerhead. With 150 kt or more, pull until you point straight up, then let go. When the speed falls to 40 kt, hold A until the nose points straight down.', () => (fig.s = F.pitch > 70 && F.ias < 60 ? 1 : fig.s) && F.pitch < -60],
      ['Spin. Climb above 3,000 ft and close the throttle (S). Hold the nose up until about 60 kt, then hold the down arrow and D for three turns.', () => F.stall > .9 && abs(fig.spin) > 18],
      ['To stop it, let go of the down arrow and hold A until the turning stops. Then pull out gently.', () => F.stall < .3 && abs(F.omega.y) < .3 && F.pitch > -10],
      ['That is the set. Fly them again in any order, or press R to start over.', () => false]] },
  };
  // what the airplane has turned through since the lesson's last step, radians: x = loops, z = rolls, spin = about the vertical; s counts seconds
  let fig = {}; const newFig = () => { fig = { x: 0, z: 0, spin: 0, s: 0, stall: 0 }; }, roof = () => 1 - 2 * (F.q.x ** 2 + F.q.z ** 2), still = (ok, sec) => (fig.s = ok ? fig.s + .1 : 0) >= sec;
  const CAMS = ['cockpit', 'chase', 'tower', 'free']; let camNo = 0;
  const touch = matchMedia('(pointer: coarse)').matches;
  const press = (id, v) => { setCtl(id, v); if (typeof dirty != 'undefined') dirty = true; };
  const flap = n => { if (!has(CTL.flaps)) return; press('flaps', n); if (typeof changed == 'function') changed('flaps'); };

  function init(a) {
    api = a; const stage = $('stage'); $('flyBtn').onclick = menu;
    stage.append(el('div', 'hud', [['ias', 'kt'], ['alt', 'ft'], ['hd', ''], ['vs', 'ft/min'], ['g', 'g', 1], ['pw', 'power', 1], ['fl', 'flaps', 1], ['tr', 'trim', 1]].map(([k, t, x]) => `<div${x ? ' hidden' : ''}><b data-k="${k}"></b>${t == 'ft/min' ? '<span class="u">ft/min</span>' : t}</div>`).join('')),
      el('div', 'stallWarn', 'Stall: lower the nose', { role: 'alert' }), el('section', 'coach', '<p aria-live="polite"></p><button data-a="show">Show me</button><button data-a="ahead">Look ahead</button>', { 'aria-label': 'Flying instructor' }), el('canvas', 'map', '', { role: 'img', 'aria-label': 'Map, north up' }));
    $('map').width = $('map').height = 400; stage.append(el('div', 'aim', 'Point here to steer', { 'aria-hidden': 'true' }));
    addEventListener('pointermove', point); document.addEventListener('mouseleave', letGo);
    if (touch) { document.body.classList.add('touch'); stage.append(buildPad()); }
    dlg = el('dialog', 'fdlg', '', { 'aria-labelledby': 'fdT' }); document.body.append(dlg);
    dlg.addEventListener('close', () => { ui.paused = false; aim.wait = performance.now() + 1000; document.body.classList.remove('start'); if (ui.home) { ui.home = false; api.look(); say(touch ? 'Drag to look, pinch to zoom, tap any door or switch' : 'Drag to look, scroll to zoom, click any door or switch'); } pick = Plane.now.id; if (F.crashed && ui.mode == 'fly') begin(flight); });
    dlg.addEventListener('click', e => { const t = e.target.closest('button'); if (t) choose(t.dataset); });
    dlg.addEventListener('change', e => { if (e.target.name == 'wind') { wind = e.target.value; setWind(); } else if (e.target.name == 'time') setNight(e.target.value == 'night'); else if (e.target.name == 'sound') setSound(e.target.checked); else if (e.target.name == 'yokes') showYokes(e.target.checked); else if (e.target.name in opt) setOpt(e.target.name, e.target.checked);
      else if (e.target.name == 'plane') { pick = e.target.value; if (ui.mode != 'fly') { apply(); api.start('explore'); } menu(); dlg.querySelector('[name=plane]:checked').focus(); } });
    $('coach').onclick = e => { const k = e.target.dataset.a; if (k == 'show') { const n = todo(); const id = !S.running ? n?.[1] : S.choke > .05 ? 'choke' : 'pbrk'; if (id) { focusCtl(id); show(id); } } else if (k == 'ahead') cam(0); };
    addEventListener('keydown', key); addEventListener('keyup', e => down.delete(e.code)); addEventListener('blur', () => down.clear());
    document.addEventListener('visibilitychange', () => { if (document.hidden && ui.mode == 'fly' && !dlg.open) pause(); });
    pick = Plane.now.id; for (const k in opt) setOpt(k, opt[k]);
  }
  // what may show on screen, remembered where the browser allows it
  const opt = { tips: true, info: true, map: false, mouse: false }; try { for (const k in opt) opt[k] = (localStorage.getItem(k) || (opt[k] ? 'on' : 'off')) == 'on'; } catch {}
  function setOpt(k, v) { opt[k] = v; document.body.classList.toggle('no' + k, !v); if (k == 'mouse') { letGo(); aim.hold = 0; } visible(); try { localStorage.setItem(k, v ? 'on' : 'off'); } catch {} }
  const apply = () => { if (pick != Plane.now.id) api.use(pick); };
  function setWind() { const [x, z, t] = WIND[wind]; F.wind = { x: -x, y: 0, z }; F.turbulence = t; }   // mostly down the runway, a little across
  function visible() { const f = ui.mode == 'fly'; document.body.classList.toggle('flying', f); $('hud').hidden = $('coach').hidden = !f; $('stallWarn').hidden = true; $('map').hidden = !f || !opt.map; if ($('pad')) $('pad').hidden = !f; }
  // how far the menu pushes the middle of the picture aside: to the right when it stands on the left, up when it lies along the bottom
  function covers() { const h = $('stage').clientHeight || 1, side = dlg.offsetWidth < innerWidth * .9; return side ? [dlg.offsetWidth / h, 0] : [0, dlg.offsetHeight / h]; }
  function open(html, panel = ui.home) { dlg.innerHTML = html; dlg.classList.toggle('start', panel); document.body.classList.toggle('start', panel); if (!dlg.open) dlg.showModal(); ui.paused = ui.mode == 'fly'; down.clear(); letGo(); (dlg.querySelector('.main') || dlg.querySelector(panel ? 'h2' : 'button')).focus(); }
  function choose({ f, a }) {
    if (f) { ui.home = false; dlg.close(); begin(f); return; }
    if (a == 'again') { F.crashed = ''; dlg.close(); begin(flight); } else if (a == 'explore') { ui.mode = 'explore'; apply(); api.start('explore'); visible(); dlg.close(); } else if (a == 'menu') menu(); else if (a == 'help') help(); else dlg.close();
  }
  const acts = l => `<div class="acts">${l.map(([a, t], i) => `<button data-a="${a}"${i ? '' : ' class="main"'}>${t}</button>`).join('')}</div>`;
  function menu() {
    const fly = ui.mode == 'fly', was = ui.home, up = t => t[0].toUpperCase() + t.slice(1);
    const field = (type, name, title, l) => `<fieldset class="${name}s"><legend>${title}</legend>${l.map(([v, t, on]) => `<label><input type="${type}" name="${type == 'radio' ? name : v}" value="${v}"${on ? ' checked' : ''}>${t}</label>`).join('')}</fieldset>`;
    ui.home = !fly;
    open(`<h2 id="fdT" tabindex="-1">${fly ? 'Paused' : 'Flight simulator'}</h2>${fly ? acts([['close', 'Keep flying'], ['again', 'Restart'], ['explore', 'Leave flight']]) + '<br>' : ''}
      ${field('radio', 'plane', 'Airplane', Object.values(PLANES).map(p => [p.id, `<img src="tex/${p.id}.webp" alt="" width="104" height="44">${p.name}`, p.id == pick]))}${field('radio', 'time', 'Time', [['day', 'Day', !night], ['night', 'Night', night]])}${field('radio', 'wind', 'Wind', Object.keys(WIND).map(w => [w, w == 'calm' ? 'Calm wind' : up(w), w == wind]))}
      <div class="list">${Object.entries(FLIGHTS).filter(([, v]) => !v.only || v.only == pick).map(([k, v]) => `<button class="go" data-f="${k}"><b>${v.t}</b><span>${fill(v.d, PLANES[pick])}</span></button>`).join('')}${fly ? '' : '<button class="go" data-a="close"><b>Look around</b><span>Explore the parked airplane.</span></button>'}</div>
      ${field('checkbox', 'opt', 'Show and hear', [['sound', 'Sound', soundOn], ['tips', 'Flying tips', opt.tips], ['map', 'Map', opt.map], ['info', 'Descriptions', opt.info], ['yokes', up(ship.yokeName), yokes.visible], ...touch ? [] : [['mouse', 'Mouse steering', opt.mouse]]])}
      <div class="acts"><button data-a="help">Keys and controls</button></div>`, true);
    if (ui.home && !was) api.look();
  }
  function help() {
    open(`<h2 id="fdT">Controls</h2><dl>${(touch ? [['Stick', 'Pull down to raise the nose, push sideways to bank'], ['Power', 'Slide up for more'], ['L and R', 'Rudder, and steering on the ground'], ['Trim', 'Takes the pressure off the stick'], ['Flaps', 'Tap the flap switch or lever in the cockpit']] : [['X', 'Steer with the mouse: the airplane follows the pointer, scroll for power'], ['Down and up arrow', 'Nose up and nose down'], ['Left and right arrow', 'Bank'], ['W and S', 'More and less power'], ['A and D', 'Rudder, and steering on the ground'], ['F and Shift F', 'Flaps down and up'], ['T and G', 'Trim nose up and nose down'], ['B or Space', 'Brakes'], ['C', 'Next camera: cockpit, chase, tower, free'], ['V', 'Free camera on and off: W A S D to move, E and Q up and down, Shift for speed'], ['U', 'Clear the screen, and back'], ['I', 'Descriptions of controls, when parked'], ['M', 'Map'], ['P', 'Pause'], ['R', 'Start this flight again'], ['Esc', 'Menu'], ['H', 'This help']]).map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl><p>Leave the rudder alone and it keeps you mostly straight. You can also drag the ${ship.yokeName.replace(/s$/, '')} and work every switch by clicking it. The mouse wheel turns only the radio and transponder knobs. A gamepad works too.</p>${acts([['close', ui.mode == 'fly' ? 'Keep flying' : 'Close'], ['menu', 'Menu']])}`);
  }
  const pause = () => menu();
  function begin(f) {
    flight = f; ui.mode = 'fly'; stepNo = 0; newFig(); coachText = ''; touches = 0; worst = null; landT = 0; shownEnd = false; track = []; camNo = 0; byHand = false; axis.pitch = axis.roll = axis.rudder = 0; down.clear(); setWind(); apply(); say('');
    api.start(FLIGHTS[f].at, { engine: f != 'ramp' }); letGo(); Object.assign(aim, { bank: 0, nose: 0, hold: 0, level: F.onGround ? 3 : F.pitch }); if (typeof drawer == 'function') drawer(false); visible(); cv.focus?.();
  }
  const cam = n => { camNo = n % CAMS.length; api.setCam(CAMS[camNo]); };

  const HOLD = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyA', 'KeyD', 'Comma', 'Period', 'KeyW', 'KeyS', 'PageUp', 'PageDown', 'KeyT', 'KeyG', 'KeyB', 'Space']);
  const TAP = { KeyF: e => flap(S.flaps + (e.shiftKey ? -1 : 1)), KeyP: () => pause(), KeyC: () => cam(camNo + 1), KeyV: () => ui.mode != 'fly' ? Free.on ? api.look() : Free.start() : cam(Free.on ? 0 : 3), KeyR: () => begin(flight), KeyH: () => help(), KeyM: () => setOpt('map', !opt.map), KeyX: () => { if (!touch) setOpt('mouse', !opt.mouse); }, KeyU: () => document.body.classList.toggle('clear'), Escape: () => { if (!$('viewBox').matches(':popover-open')) menu(); } };
  function key(e) {
    if (dlg.open || e.ctrlKey || e.metaKey || e.altKey || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
    if (ui.mode != 'fly') {   // parked, F works too, and switches on what the flap motor needs
      if (e.code == 'KeyV' && !e.repeat) TAP.KeyV(); else if (e.code == 'KeyI' && !e.repeat) setOpt('info', !opt.info); else if ((e.code == 'KeyU' || e.code == 'Escape') && !e.repeat) TAP[e.code]();
      if (e.code == 'KeyF' && !e.repeat) { const cb = Plane.now.flapBus; if (cb && !bus(cb)) S.batt = S[cb] = 1; TAP.KeyF(e); e.preventDefault(); }
      return;
    }
    if (Walk.on && !/KeyV|KeyU|Escape/.test(e.code)) return;
    if (e.code == 'Space' && e.target.tagName == 'BUTTON') return;
    if (HOLD.has(e.code)) { down.add(e.code); e.preventDefault(); } else if (TAP[e.code] && !e.repeat) { TAP[e.code](e); e.preventDefault(); }
  }

  function buildPad() {
    const p = el('div', 'pad', `<div id="stick" role="application" aria-label="Control stick"><i></i></div><div id="keys">${[['KeyA', 'L'], ['KeyD', 'R'], ['KeyB', 'Brake'], ['KeyT', 'Trim up'], ['KeyG', 'Trim dn']].map(([k, t]) => `<button data-k="${k}" aria-label="${{ L: 'Rudder left', R: 'Rudder right' }[t] || t}">${t}</button>`).join('')}</div><div id="thr" role="slider" tabindex="0" aria-label="Throttle" aria-valuemin="0" aria-valuemax="100"><i>Power</i></div>`);
    const st = p.querySelector('#stick'), knob = st.firstChild, th = p.querySelector('#thr');
    const mv = e => { const r = st.getBoundingClientRect(); let x = (e.clientX - r.left - r.width / 2) / 46, y = (e.clientY - r.top - r.height / 2) / 46; const l = max(1, hypot(x, y)); x /= l; y /= l; Object.assign(pad, { on: true, roll: x, pitch: y }); knob.style.transform = `translate(${x * 34}px,${y * 34}px)`; };
    st.onpointerdown = e => { st.setPointerCapture(e.pointerId); mv(e); }; st.onpointermove = e => { if (pad.on) mv(e); }; st.onpointerup = st.onpointercancel = () => { Object.assign(pad, { on: false, roll: 0, pitch: 0 }); knob.style.transform = ''; };
    let tOn = false; const tm = e => { const r = th.getBoundingClientRect(); press('throttle', clamp((r.bottom - 19 - e.clientY) / (r.height - 38))); };
    th.onpointerdown = e => { tOn = true; th.setPointerCapture(e.pointerId); tm(e); }; th.onpointermove = e => { if (tOn) tm(e); }; th.onpointerup = th.onpointercancel = () => { tOn = false; };
    p.querySelector('#keys').onpointerdown = e => { const k = e.target.dataset.k; if (!k) return; e.target.setPointerCapture(e.pointerId); down.add(k); };
    p.querySelector('#keys').onpointerup = p.querySelector('#keys').onpointercancel = e => down.delete(e.target.dataset.k);
    p.oncontextmenu = e => e.preventDefault(); return p;
  }

  // Mouse steering: the airplane banks and tilts to where the pointer is, measured from the ring in the middle, and holds it there.
  const steering = () => opt.mouse && !touch && ui.mode == 'fly' && !Walk.on && !Free.on && drag?.id != 'roll';
  const letGo = () => { aim.on = false; aim.x = aim.y = 0; $('aim')?.classList.remove('on'); };   // wings level until the pointer moves again
  function point(e) {
    if (e.pointerType == 'touch' || !steering() || ui.paused || performance.now() < aim.wait) return;   // wait: the pointer is still on its way from the menu
    if (drag) { if (drag.moved >= 5) letGo(); return; }                                          // turning the view or moving a lever
    const r = $('stage').getBoundingClientRect(), far = v => { const d = clamp((abs(v) - .04) / .96); return sign(v) * d * (.35 + .65 * d); }, x = (e.clientX - r.left - r.width / 2) / r.height / .45, y = (e.clientY - r.top - r.height / 2) / r.height / .45;   // far: fine near the ring, a third of the angle at half way
    if (!aim.on && F.onGround && hypot(x, y) > .25) return;                                       // on the runway, straight ahead until the pointer has been at the ring
    if (!aim.on) { aim.on = true; $('aim').classList.add('on'); } aim.x = far(x); aim.y = far(y);
  }
  function wheel(dy) { if (!steering()) return false; if (!ui.paused) press('throttle', S.throttle - clamp(dy, -120, 120) * .0005); return true; }

  const gamepad = () => [...(navigator.getGamepads?.() || [])].find(g => g && g.mapping == 'standard');
  let held = 0, handsOff = 0, rolled = 0, rolling = false, aimed = 0;   // rolled: how long the last roll key was down
  function input(dt) {
    const h = (...k) => k.some(c => down.has(c)), on = v => v ? 1 : 0, gp = gamepad(), dz = v => abs(v) < .12 ? 0 : v;
    let p = on(h('ArrowDown')) - on(h('ArrowUp')), r = on(h('ArrowRight')) - on(h('ArrowLeft')), y = on(h('KeyD', 'Period')) - on(h('KeyA', 'Comma')), br = on(h('KeyB', 'Space')), t = on(h('KeyW', 'PageUp')) - on(h('KeyS', 'PageDown')), direct = pad.on;
    if (pad.on) { p = pad.pitch; r = pad.roll; }
    if (gp) { const [x, yy, rx] = gp.axes; if (dz(x) || dz(yy)) { r = dz(x); p = dz(yy); direct = true; } y ||= dz(rx || 0); t ||= (gp.buttons[7]?.value || 0) - (gp.buttons[6]?.value || 0); br ||= on(gp.buttons[0]?.pressed); for (const [b, f] of [[12, () => flap(S.flaps - 1)], [13, () => flap(S.flaps + 1)], [3, () => cam(camNo + 1)]]) { const d = !!gp.buttons[b]?.pressed; if (d && !was[b]) f(); was[b] = d; } }
    const acro = Plane.now.aerobatic && F.airborneT > 8;                                         // once clear of the runway an aerobatic airplane goes where it is told, all the way round
    const soft = clamp(1.25 - F.ias / 150, .5, 1), goal = { pitch: p * soft * (p < 0 ? .7 : .8), roll: r * soft * .85, rudder: y * (F.onGround ? 1 : .6) };
    held = p && !direct ? held + dt : 0; if (!direct) goal.pitch *= clamp((S.throttle < .15 ? .72 : .42) + max(0, held - 1.2) * .2, 0, 1);   // a key has no half way, so a short press is a light pull
    if (acro) {   // keys and mouse: a firm pull that stops short of the stall, unless a rudder key is down too, which is how it snaps and spins. With the stick let go it keeps pointing where it points, also straight up and upside down
      if (r) rolled = rolling ? rolled + dt : 0; rolling = !!r; let x = steering() && !p ? aim.y * .7 : p * (direct || y ? 1 : min(.62, .42 + held * .25));
      if (!direct && !y && x * F.alpha > 0) x *= clamp((.95 - F.stall) * 3);
      aimed = x || F.stall > .6 || byHand ? 0 : clamp(aimed - F.omega.x * dt * 3.5, -.6, .6);
      Object.assign(goal, { pitch: x || (byHand ? 0 : aimed - F.omega.x * .5), roll: direct ? r : r * min(1, .4 + rolled * 1.5), rudder: y });
    } else if (p > 0 && !direct && F.aglFt < 1000) goal.pitch *= clamp((16 - F.pitch) / 6);   // near the ground a held key stops at a climbing nose instead of pulling into a stall
    if (abs(S.rudder - axis.rudder) > .02) { handsOff = 2; axis.rudder = S.rudder; } handsOff -= dt;            // someone is dragging the pedals
    if (!y && handsOff < 0) goal.rudder = clamp(F.onGround ? (F.gs > 3 ? -F.turnRate * .09 : 0) : acro ? F.slip * .15 : F.slip * .55, -.5, .5);   // idle feet damp swings and keep the ball centred
    const steer = steering();
    if (steer && acro) { aim.bank = aim.nose = 0; aim.level = F.pitch; if (!r) goal.roll = aim.x; for (const k in aim.stick) aim.stick[k] += (goal[k] - aim.stick[k]) * (1 - Math.exp(-dt * 14)); direct = true; }   // the pointer is the stick itself
    else if (steer) {
      const q = 1 - Math.exp(-dt * 5), bend = 13 - 25 * max(0, F.stall - .4); aim.bank += (aim.x * 45 - aim.bank) * q; aim.nose += (aim.y * 13 - aim.nose) * q;
      if (S.throttle > .9) aim.level += (3 - aim.level) * (1 - Math.exp(-dt * .5));                 // full power climbs, also after breaking off a landing
      const err = aim.level + min(aim.nose, bend) - F.pitch; aim.hold = F.onGround || p ? 0 : clamp(aim.hold + err * dt * .036, -.7, .7);   // bend: a stall coming on lowers the nose
      if (!p) goal.pitch = clamp(err * .08 - F.omega.x * 1.2 + aim.hold, -1, 1);
      if (!r) goal.roll = clamp(((F.onGround ? 0 : aim.bank) - F.bank) * .04 + F.omega.z * .3, -1, 1);
      if (!y && F.onGround) goal.rudder = clamp(aim.bank / 45 - F.turnRate * .09, -1, 1);
      for (const [k, key, v] of [['roll', r, aim.bank / 45], ['pitch', p, aim.nose / 13]]) aim.stick[k] += ((key ? S[k] : v) - aim.stick[k]) * (1 - Math.exp(-dt * 14));   // the stick you see goes with the pointer; the surfaces show the small corrections that hold the angle
      direct = true; if (!br && F.onGround && S.throttle < .02 && F.gs < 45) br = .6;               // power all the way down also brakes
    }
    if (F.onGround && Plane.now.aero.NOSE[2] > 0) {                                                // a tail wheel: these keep the propeller off the ground
      if (!p && drag?.id != 'roll' && S.running && S.throttle < .5 && F.ias < Plane.now.v.rotate - 5) goal.pitch = .8;   // slow, the stick comes back to hold the tail down
      if (goal.pitch < 0) goal.pitch *= clamp(F.pitch / 5); if (F.gs > 3) br = min(br, .35);
    }
    // a stick moved by the mouse stays where it was put until a key takes over or it is centred
    if (r) byHand = false; else if (drag?.id == 'roll' || abs(S.roll - axis.roll) > .02) byHand = true; else if (abs(S.roll) < .03) byHand = false; if (steer) byHand = false;
    const knife = acro && y && !p && abs(abs(F.bank) - 90) < 35, tilt = knife ? F.bank - sign(F.bank) * 90 : acro ? F.bank - Math.round(F.bank / 180) * 180 : F.bank;   // from level, for aerobatics also from upside down and, on the rudder, from the knife edge
    if (byHand) axis.roll = 0; else if (!r && (!direct || steer && acro && !aim.x) && F.airborneT > 1 && abs(tilt) < (knife ? 35 : acro && rolled > .4 ? 25 : 12) && !(acro && abs(F.pitch) > 40)) goal.roll = clamp(-tilt * .015 + F.omega.z * .3, acro ? -.4 : -.15, acro ? .4 : .15);   // hands off, small banks level themselves
    for (const k in axis) {
      if (k == 'roll' && byHand) continue;
      if (!goal[k] && !axis[k] || k == 'rudder' && handsOff > 0 && !y) continue;                       // leave a yoke the mouse is holding alone
      axis[k] += (goal[k] - axis[k]) * (1 - Math.exp(-dt * (direct || acro && k == 'roll' && !r ? 14 : goal[k] ? 3.2 : 7))); if (!goal[k] && abs(axis[k]) < .004) axis[k] = 0; setCtl(k, axis[k]);
    }
    if (t) press('throttle', S.throttle + t * dt * .6); const tr = on(h('KeyT')) - on(h('KeyG')); if (tr) press('trim', S.trim + tr * dt * .22);
    S.brake = max(br, S.throttle < .1 && F.onGround && F.gs < 2 && S.running && flight != 'ramp' ? 1 : 0);   // hold still at idle on the runway
  }

  const text = (n, v) => { if (n.textContent !== v) n.textContent = v; };
  function readout() {
    const v = { ias: '' + Math.round(F.ias), alt: (Math.round(F.altFt / 10) * 10 + 0).toLocaleString('en-US'), hd: String(Math.round(F.hdg) % 360 || 360).padStart(3, '0') + '°', vs: (F.vs > 40 ? '+' : '') + Math.round(F.vs / 20) * 20, g: F.g.toFixed(1).replace(/^-0.0$/, '0.0'), pw: Math.round(S.throttle * 100) + '%', fl: Math.round(S.flapPos) + '°', tr: abs(S.trim) < .02 ? '0' : abs(Math.round(S.trim * 100)) + (S.trim > 0 ? ' up' : ' dn') };
    for (const b of $('hud').querySelectorAll('b')) {
      const k = b.dataset.k, box = b.parentNode, now = performance.now(); if (/pw|fl|tr/.test(k)) { if (b.textContent && b.textContent != v[k]) box.until = now + 2500; box.hidden = !(box.until > now); }   // power, flaps and trim show only while they change
      if (k == 'g') box.hidden = !Plane.now.aerobatic; text(b, v[k]);
    }
    // others are warned early, so they can lower the nose in time; an aerobatic airplane flies close to the stall all day, so there it means the wing has let go
    const w = F.stall > (Plane.now.aerobatic ? .9 : .5) && !F.onGround ? Plane.now.aerobatic ? 'Stall' : 'Stall: lower the nose' : F.warn; $('stallWarn').hidden = !w; if (w) text($('stallWarn'), w); const th = $('thr'); if (th) { th.firstChild.style.bottom = 3 + S.throttle * 94 + 'px'; th.setAttribute('aria-valuenow', Math.round(S.throttle * 100)); }
  }
  function coach() {
    const st = FLIGHTS[flight].steps; while (stepNo < st.length && st[stepNo][1]()) { stepNo++; newFig(); }
    let t = stepNo < st.length ? st[stepNo][0] : '', aid = false;
    if (flight == 'ramp' && !S.running && F.airborneT == 0) { const n = todo(); t = S.note || 'Engine start. Next: ' + (n ? n[0].toLowerCase() : 'ignition to start') + '.'; aid = true; } else if (flight == 'ramp' && (S.pbrk || S.choke > .05) && S.running) aid = true;
    if (!S.running && F.airborneT > 2) t = 'The engine has stopped. Hold {glide} kt and glide to somewhere flat.';
    t = fill(t); if (touch) t = t.replace('Hold W for full power', 'Slide the power up').replace(/hold the down arrow gently/, 'pull the stick down gently').replace(/ with A and D/g, ' with L and R').replace(/ with T and G/, ' with the trim buttons').replace(/ \((F|S)\)/g, '').replace('hold B to brake', 'hold Brake').replace('C changes the camera', 'the camera icon changes the view').replace(', or press R to try it again', '');
    if (opt.mouse && !touch) t = t.replace('Hold W for full power', 'Scroll up for full power').replace('Steer with A and D, or press X to steer with the mouse', 'Keep the pointer in the ring to go straight').replace('hold the down arrow gently', 'move the mouse down a little').replace(/ with A and D/g, ' with the mouse').replace(' Trim with T and G so it holds by itself.', ' In the ring it flies level.').replace(' (S)', ' (scroll down)').replace(', and hold B to brake', '. It brakes by itself').replace('; hold B to brake', '; scroll down to brake').replace('press X to steer with the mouse', 'point where you want to go');
    if (t != coachText) { coachText = t; $('coach').firstChild.textContent = t; coachT = performance.now() + 4500 + t.length * 55; } $('coach').classList.toggle('gone', !aid && performance.now() > coachT); $('coach').hidden = !t; for (const b of $('coach').querySelectorAll('button')) b.hidden = !aid;
  }
  function landing() {
    if (F.touchdown && F.touchdown != landing.last) { landing.last = F.touchdown; touches++; if (!worst || F.touchdown.fpm > worst.fpm) worst = F.touchdown; shownEnd = false; }
    if (!worst || shownEnd) return; if (F.airborneT > 12) { worst = null; touches = 0; return; }
    if (!F.onGround || F.gs > 25) return; shownEnd = true;
    const at = World.fields.map(f => { const a = (f.hdg - 130) * PI / 180, x = worst.x - f.x, z = worst.z - f.z; return { f, u: x * cos(a) + z * sin(a), v: -x * sin(a) + z * cos(a) }; }).find(q => abs(q.u) < q.f.length / 2 && abs(q.v) < q.f.width / 2 + 1);
    const n = Math.round(worst.fpm / 10) * 10, g = n < 120 ? 'Very smooth landing' : n < 250 ? 'Good landing' : n < 420 ? 'Firm landing' : 'Hard landing', back = abs(((F.hdg - (at?.f.hdg ?? 0) + 540) % 360) - 180) > 90;
    const from = at && Math.round((at.f.length / 2 + (back ? -at.u : at.u)) / 10) * 10;
    open(`<h2 id="fdT">${at ? g : g + ', but not on a runway'}</h2><dl><dt>Touchdown</dt><dd>${n} ft/min at ${Math.round(worst.ias)} kt</dd>${at ? `<dt>Place</dt><dd>${at.f.name}, ${from} m past the threshold, ${abs(at.v).toFixed(1)} m from the centre line</dd>` : ''}${touches > 1 ? `<dt>Bounces</dt><dd>${touches - 1}</dd>` : ''}</dl><p>${n >= 250 ? 'Start raising the nose a little earlier next time, and close the throttle as you do.' : at && from > 400 ? 'Nice touch. Try to put it down nearer the start of the runway.' : at ? 'Below 250 ft/min and early on the runway is what you want.' : 'The runway lights and the map (M) help you find the field.'}</p>${acts([['close', 'Keep going'], ['again', 'Fly it again'], ['menu', 'Menu']])}`);
  }

  function drawMap() {
    if ($('map').hidden) return; const c = $('map').getContext('2d'), k = 400 / 9000, a0 = -40 * PI / 180, X = (x, z) => { const dx = x - F.pos.x, dz = z - F.pos.z; return [200 + (dx * cos(-a0) - dz * sin(-a0)) * k, 200 + (dx * sin(-a0) + dz * cos(-a0)) * k]; };   // world -Z is 040, the map is north up
    const path = (l, col, w) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); l.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](...X(...p))); c.stroke(); };
    c.fillStyle = '#7c8a4c'; c.fillRect(0, 0, 400, 400); const rv = []; for (let z = F.pos.z - 7000; z < F.pos.z + 7000; z += 250) rv.push([World.riverX(z), z]); path(rv, '#4a7385', 8);
    c.font = '600 20px Barlow,sans-serif'; c.textAlign = 'center';
    const spots = []; for (const p of World.places) { const [x, y] = X(p.x, p.z); c.fillStyle = { lake: '#4a7385', town: '#d9d0bd', mark: '#fff' }[p.kind]; c.beginPath(); c.arc(x, y, p.kind == 'lake' ? 44 : p.kind == 'town' ? 15 : 5, 0, 7); c.fill(); if (p.kind == 'town') spots.push([p.name, x, y - 20]); }
    for (const f of World.fields) { const a = (f.hdg - 130) * PI / 180, u = f.length / 2; path([[f.x - cos(a) * u, f.z - sin(a) * u], [f.x + cos(a) * u, f.z + sin(a) * u]], '#fff', 10); const [x, y] = X(f.x, f.z); if (f.name != 'Larkfield') spots.push([f.name, x, y + 34]); }
    if (track.length > 1) path(track, '#8d1a20', 3); c.fillStyle = '#1c1011'; for (const s of spots) c.fillText(...s);
    c.save(); c.translate(200, 200); c.rotate(F.hdg * PI / 180); c.fillStyle = '#b3141c'; c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, -17); c.lineTo(11, 13); c.lineTo(0, 6); c.lineTo(-11, 13); c.closePath(); c.stroke(); c.fill(); c.restore(); c.fillStyle = '#1c1011'; c.fillText('N', 384, 26);
  }

  function update(dt) {
    if (ui.mode != 'fly') return;
    const start = !!gamepad()?.buttons[9]?.pressed; if (start && !was[9]) dlg.open ? dlg.close() : pause(); was[9] = start;
    if (ui.paused || Walk.on) return;
    input(dt); fig.x += F.omega.x * dt; fig.z += F.omega.z * dt; fig.spin += F.stall > .8 ? Math.hypot(F.omega.y, F.omega.z) * dt : 0; if (F.stall > .9) fig.stall = 1; if ((slow += dt) < .1) return; slow = 0;
    readout(); coach(); landing(); if ((trackT += .1) > 1) { trackT = 0; track.push([F.pos.x, F.pos.z]); if (track.length > 1200) track.shift(); } drawMap();
    if (F.crashed && !dlg.open) open(`<h2 id="fdT">Crashed</h2><p>${F.crashed}</p>${acts([['again', 'Try again'], ['menu', 'Menu'], ['explore', 'Back to the parked airplane']])}`);
  }
  return ui;
})();
