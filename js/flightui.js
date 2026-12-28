// Flying interface: start menu, keyboard, touch and gamepad input, readout, map, coaching and landing results.
const FlightUI = (() => {
  const $ = id => document.getElementById(id), el = (tag, id, html = '', attr = {}) => { const e = document.createElement(tag); e.id = id; e.innerHTML = html; for (const k in attr) e.setAttribute(k, attr[k]); return e; };
  const ui = { mode: 'explore', paused: false, init, update };
  let api, dlg, flight = null, stepNo = 0, coachText = '', touches = 0, worst = null, landT = 0, shownEnd = false, mapOn = true, track = [], trackT = 0, slow = 0, pick = 'c152', byHand = false, barFor = '', noteT = 0;
  const down = new Set(), axis = { pitch: 0, roll: 0, rudder: 0 }, pad = { pitch: 0, roll: 0, on: false }, was = {};
  const WIND = { calm: [0, 0, 0], breezy: [4, 2, .25], gusty: [7, 5, .7] }; let wind = 'calm';

  const near = (h, tol) => abs(((F.hdg - h + 540) % 360) - 180) < tol;
  // {words} in the lessons follow the airplane being flown
  const words = () => { const { v, flaps, id } = Plane.now, at3 = id == 'at3'; return { ...v, lo: v.approach - 2, hi: v.approach + 3, f1: flaps[1] + '°', f2: flaps[2] + '°', f3: flaps[3] + '°', taxi: at3 ? '2,400' : '1,200', base: at3 ? '3,600' : '1,600', stick: at3 ? 'stick' : 'yoke' }; };
  const fill = t => { const w = words(); return t.replace(/\{(\w+)\}/g, (m, k) => w[k]); };
  const todo = () => CHECKLIST[Plane.now.id].find(c => !c[2]());
  const climbOut = [
    ['Hold W for full power. The brakes let go as the engine speeds up. Steer with A and D.', () => S.throttle > .9],
    ['Keep to the centre line with A and D. At {rotate} kt, hold the down arrow gently to lift the nose.', () => F.airborneT > 1.5],
    ['You are flying. Ease the nose down a little and climb at about {climb} kt. Trim with T and G so it holds by itself.', () => F.aglFt > 500]];
  const landIn = [
    ['Aim for the numbers. Hold {lo} to {hi} kt with the nose, and use power to fix height: two red and two white lights left of the runway means you are on the right path.', () => F.aglFt < 200 && abs(F.pos.z + 120) < 200],
    ['Nearly there. Flaps to {f3} if you like (F). Keep the runway centred.', () => F.aglFt < 40],
    ['Close the throttle (S). Raise the nose bit by bit so the airplane settles onto its main wheels.', () => F.onGround],
    ['Down. Keep straight with A and D, and hold B to brake.', () => F.gs < 3]];
  const FLIGHTS = {
    ramp: { t: 'Start from the ramp', d: 'Cold and dark. Start the engine yourself and taxi out.', at: 'ramp', steps: [
      ['', () => S.running], ['Engine running. Click the parking brake to release it.', () => !S.pbrk],
      ['Add a little power, about {taxi} rpm, and follow the yellow line straight ahead. Steer with A and D; hold B to brake.', () => F.pos.z < -85],
      ['Turn right onto the runway until the heading reads 130. There is plenty of length left.', () => F.surface == 'runway' && near(130, 12)], ...climbOut, ['That is a take-off. Explore, or come back and land on 13.', () => false]] },
    takeoff: { t: 'Take off from runway 13', d: 'Engine running, lined up and ready.', at: 'runway', steps: [...climbOut, ['That is a take-off. Fly where you like, or press R to try it again.', () => false]] },
    circuit: { t: 'Fly a circuit', d: 'Take off, once around the field to the left, and land.', at: 'runway', steps: [...climbOut,
      ['Turn left to heading 040, still climbing.', () => near(40, 25)], ['Turn left again to 310 and level off at 1,000 ft. Ease the power back to hold about 85 kt.', () => near(310, 25) && F.altFt > 700],
      ['This is downwind: the runway should slide past on your left. Keep going until it is well behind your left shoulder.', () => F.pos.x < -1900],
      ['Power back to about {base} rpm, flaps {f1}, slow to 70 kt. Turn left to 220 and start down.', () => near(220, 30)], ['Turn left to 130 to line up with the runway. Flaps {f2}.', () => near(130, 20)], ...landIn] },
    landing: { t: 'Land on runway 13', d: 'Two miles out, lined up, flaps at {f2}.', at: 'final', steps: landIn },
    sight: { t: 'Go sightseeing', d: 'In the air at 3,000 ft, with nowhere to be.', at: 'air', steps: [['Look around: C changes the camera, drag to look. Brackenhill, the second airfield, is ahead on your left. The needle on the lower right dial points to it.', () => false]] },
  };
  const CAMS = ['cockpit', 'chase', 'tower', 'free']; let camNo = 0;
  const touch = matchMedia('(pointer: coarse)').matches;
  const press = (id, v) => { setCtl(id, v); if (typeof dirty != 'undefined') dirty = true; };
  const flap = n => { press('flaps', n); if (typeof changed == 'function') changed('flaps'); };

  function init(a) {
    api = a; const stage = $('stage'), b = el('button', 'flyBtn', 'Fly', { 'aria-haspopup': 'dialog' }); $('night').before(b); b.onclick = menu;
    stage.append(el('div', 'hud', [['ias', 'kt airspeed'], ['alt', 'ft altitude'], ['hd', 'heading'], ['vs', 'ft/min'], ['pw', 'rpm', 1], ['fl', 'flaps', 1], ['tr', 'trim', 1]].map(([k, t, x]) => `<div${x ? ' class="x"' : ''}><b data-k="${k}"></b>${t}</div>`).join('')),
      el('div', 'stallWarn', 'Stall: lower the nose', { role: 'alert' }), el('section', 'coach', '<p aria-live="polite"></p><button data-a="show">Show me</button><button data-a="ahead">Look ahead</button>', { 'aria-label': 'Flying instructor' }), el('canvas', 'map', '', { role: 'img', 'aria-label': 'Map, north up' }));
    const bar = el('div', 'flapBar', '<b id="flapNow"></b><div></div><span id="flapNote" role="status"></span>', { role: 'group', 'aria-label': 'Wing flaps' }); stage.append(bar);
    bar.onclick = e => {
      const n = e.target.dataset.n, cb = Plane.now.flapBus; if (n == null) return;
      if (cb && !bus(cb)) { note(S.batt ? 'Flap breaker pushed back in' : 'Battery switched on for the flap motor'); S.batt = S[cb] = 1; }
      flap(+n);
    };
    $('plane').onchange = e => { pick = e.target.value; if (ui.mode == 'fly') begin(flight); else { apply(); api.start('explore'); } };
    $('map').width = $('map').height = 400;
    if (touch) { document.body.classList.add('touch'); mapOn = false; stage.append(buildPad()); }
    dlg = el('dialog', 'fdlg', '', { 'aria-labelledby': 'fdT' }); document.body.append(dlg);
    dlg.addEventListener('close', () => { ui.paused = false; pick = Plane.now.id; if (F.crashed && ui.mode == 'fly') begin(flight); });
    dlg.addEventListener('click', e => { const t = e.target.closest('button'); if (t) choose(t.dataset); });
    dlg.addEventListener('change', e => { if (e.target.name == 'wind') { wind = e.target.value; setWind(); } else if (e.target.name == 'plane') pick = e.target.value; });
    $('coach').onclick = e => { const k = e.target.dataset.a; if (k == 'show') { const n = todo(); const id = S.running ? 'pbrk' : n?.[1]; if (id) { focusCtl(id); show(id); } } else if (k == 'ahead') cam(0); };
    addEventListener('keydown', key); addEventListener('keyup', e => down.delete(e.code)); addEventListener('blur', () => down.clear());
    document.addEventListener('visibilitychange', () => { if (document.hidden && ui.mode == 'fly' && !dlg.open) pause(); });
    pick = Plane.now.id; visible(); flapBar(0);
  }
  const apply = () => { if (pick != Plane.now.id) api.use(pick); };
  const note = t => { $('flapNote').textContent = t; noteT = 5; };
  function flapBar(dt) {
    const p = Plane.now, bar = $('flapBar');
    if (barFor != p.id) { barFor = p.id; $('plane').value = p.id; bar.children[1].innerHTML = p.flaps.map((d, i) => `<button data-n="${i}" aria-label="Flaps ${d ? d + ' degrees' : 'up'}">${d ? d + '°' : 'Up'}</button>`).join(''); note(''); }
    text($('flapNow'), S.flapPos < .5 ? 'Flaps up' : `Flaps ${Math.round(S.flapPos)}°`); bar.classList.toggle('moving', abs(p.flaps[S.flaps] - S.flapPos) > .5);
    [...bar.children[1].children].forEach((b, i) => { const v = String(i == S.flaps); if (b.getAttribute('aria-pressed') != v) b.setAttribute('aria-pressed', v); });
    if (noteT > 0 && (noteT -= dt) <= 0) $('flapNote').textContent = '';
  }
  function setWind() { const [x, z, t] = WIND[wind]; F.wind = { x: -x, y: 0, z }; F.turbulence = t; }   // mostly down the runway, a little across
  function visible() { const f = ui.mode == 'fly'; document.body.classList.toggle('flying', f); $('hud').hidden = $('coach').hidden = !f; $('stallWarn').hidden = true; $('map').hidden = !f || !mapOn; if ($('pad')) $('pad').hidden = !f; $('flyBtn').textContent = f ? 'Menu' : 'Fly'; }
  function open(html) { dlg.innerHTML = html; if (!dlg.open) dlg.showModal(); ui.paused = ui.mode == 'fly'; down.clear(); (dlg.querySelector('.main') || dlg.querySelector('button')).focus(); }
  function choose({ f, a }) {
    if (f) { flight = f; dlg.close(); begin(f); return; }
    if (a == 'again') { F.crashed = ''; dlg.close(); begin(flight); } else if (a == 'explore') { ui.mode = 'explore'; apply(); api.start('explore'); visible(); dlg.close(); } else if (a == 'menu') menu(); else if (a == 'help') help(); else dlg.close();
  }
  const acts = l => `<div class="acts">${l.map(([a, t], i) => `<button data-a="${a}"${i ? '' : ' class="main"'}>${t}</button>`).join('')}</div>`;
  function menu() {
    const fly = ui.mode == 'fly';
    open(`<h2 id="fdT">Choose a flight</h2>${Object.entries(FLIGHTS).map(([k, v]) => `<button class="go" data-f="${k}"><b>${v.t}</b><span>${fill(v.d)}</span></button>`).join('')}
      <fieldset><legend>Airplane</legend>${Object.values(PLANES).map(p => `<label><input type="radio" name="plane" value="${p.id}"${p.id == pick ? ' checked' : ''}>${p.name}</label>`).join('')}</fieldset>
      <fieldset><legend>Wind</legend>${Object.keys(WIND).map(w => `<label><input type="radio" name="wind" value="${w}"${w == wind ? ' checked' : ''}>${w[0].toUpperCase() + w.slice(1)}</label>`).join('')}</fieldset>${acts([['close', fly ? 'Keep flying' : 'Close'], ['help', 'Controls help'], ...(fly ? [['explore', 'Explore the parked airplane']] : [])])}`);
  }
  function help() {
    open(`<h2 id="fdT">Controls</h2><dl>${(touch ? [['Stick', 'Pull down to raise the nose, push sideways to bank'], ['Power', 'Slide up for more'], ['L and R', 'Rudder, and steering on the ground'], ['Trim', 'Takes the pressure off the stick']] : [['Down and up arrow', 'Nose up and nose down'], ['Left and right arrow', 'Bank'], ['W and S', 'More and less power'], ['A and D', 'Rudder, and steering on the ground'], ['F and Shift F', 'Flaps down and up'], ['T and G', 'Trim nose up and nose down'], ['B or Space', 'Brakes'], ['C', 'Next camera: cockpit, chase, tower, free'], ['M', 'Map'], ['P', 'Pause'], ['R', 'Start this flight again'], ['H', 'This help']]).map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl><p>Leave the rudder alone and it keeps you mostly straight. You can also drag the ${words().stick} and work every switch with the mouse. A gamepad works too.</p>${acts([['close', ui.mode == 'fly' ? 'Keep flying' : 'Close'], ['menu', 'Choose a flight']])}`);
  }
  const pause = () => open(`<h2 id="fdT">Paused</h2>${acts([['close', 'Keep flying'], ['again', 'Start this flight again'], ['menu', 'Choose a flight'], ['help', 'Controls help']])}`);
  function begin(f) {
    flight = f; ui.mode = 'fly'; stepNo = 0; coachText = ''; touches = 0; worst = null; landT = 0; shownEnd = false; track = []; camNo = 0; byHand = false; axis.pitch = axis.roll = axis.rudder = 0; down.clear(); setWind(); apply(); $('plane').blur();
    api.start(FLIGHTS[f].at, { engine: f != 'ramp' }); if (typeof drawer == 'function') drawer(false); visible(); cv.focus?.();
  }
  const cam = n => { camNo = n % CAMS.length; api.setCam(CAMS[camNo]); };

  const HOLD = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyA', 'KeyD', 'Comma', 'Period', 'KeyW', 'KeyS', 'PageUp', 'PageDown', 'KeyT', 'KeyG', 'KeyB', 'Space']);
  const TAP = { KeyF: e => flap(S.flaps + (e.shiftKey ? -1 : 1)), KeyP: () => pause(), KeyC: () => cam(camNo + 1), KeyR: () => begin(flight), KeyH: () => help(), KeyM: () => { mapOn = !mapOn; visible(); } };
  function key(e) {
    if (ui.mode != 'fly' || Walk.on || dlg.open || e.ctrlKey || e.metaKey || e.altKey || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
    if (e.code == 'Space' && e.target.tagName == 'BUTTON') return;
    if (HOLD.has(e.code)) { down.add(e.code); e.preventDefault(); } else if (TAP[e.code] && !e.repeat) { TAP[e.code](e); e.preventDefault(); }
  }

  function buildPad() {
    const p = el('div', 'pad', `<div id="stick" role="application" aria-label="Control stick"><i></i></div><div id="keys">${[['KeyA', 'L'], ['KeyD', 'R'], ['KeyB', 'Brake'], ['KeyT', 'Trim up'], ['KeyG', 'Trim dn'], ['cam', 'View'], ['map', 'Map']].map(([k, t]) => `<button data-k="${k}" aria-label="${{ L: 'Rudder left', R: 'Rudder right' }[t] || t}">${t}</button>`).join('')}</div><div id="thr" role="slider" tabindex="0" aria-label="Throttle" aria-valuemin="0" aria-valuemax="100"><i>Power</i></div>`);
    const st = p.querySelector('#stick'), knob = st.firstChild, th = p.querySelector('#thr');
    const mv = e => { const r = st.getBoundingClientRect(); let x = (e.clientX - r.left - r.width / 2) / 46, y = (e.clientY - r.top - r.height / 2) / 46; const l = max(1, hypot(x, y)); x /= l; y /= l; Object.assign(pad, { on: true, roll: x, pitch: y }); knob.style.transform = `translate(${x * 38}px,${y * 38}px)`; };
    st.onpointerdown = e => { st.setPointerCapture(e.pointerId); mv(e); }; st.onpointermove = e => { if (pad.on) mv(e); }; st.onpointerup = st.onpointercancel = () => { Object.assign(pad, { on: false, roll: 0, pitch: 0 }); knob.style.transform = ''; };
    let tOn = false; const tm = e => { const r = th.getBoundingClientRect(); press('throttle', clamp((r.bottom - 21 - e.clientY) / (r.height - 42))); };
    th.onpointerdown = e => { tOn = true; th.setPointerCapture(e.pointerId); tm(e); }; th.onpointermove = e => { if (tOn) tm(e); }; th.onpointerup = th.onpointercancel = () => { tOn = false; };
    p.querySelector('#keys').onpointerdown = e => { const k = e.target.dataset.k; if (!k) return; e.target.setPointerCapture(e.pointerId); if (k == 'cam') cam(camNo + 1); else if (k == 'map') { mapOn = !mapOn; visible(); } else down.add(k); };
    p.querySelector('#keys').onpointerup = p.querySelector('#keys').onpointercancel = e => down.delete(e.target.dataset.k);
    p.oncontextmenu = e => e.preventDefault(); return p;
  }

  let held = 0, handsOff = 0;
  function input(dt) {
    const h = (...k) => k.some(c => down.has(c)), on = v => v ? 1 : 0, gp = [...(navigator.getGamepads?.() || [])].find(g => g && g.mapping == 'standard'), dz = v => abs(v) < .12 ? 0 : v;
    let p = on(h('ArrowDown')) - on(h('ArrowUp')), r = on(h('ArrowRight')) - on(h('ArrowLeft')), y = on(h('KeyD', 'Period')) - on(h('KeyA', 'Comma')), br = on(h('KeyB', 'Space')), t = on(h('KeyW', 'PageUp')) - on(h('KeyS', 'PageDown')), direct = pad.on;
    if (pad.on) { p = pad.pitch; r = pad.roll; }
    if (gp) { const [x, yy, rx] = gp.axes; if (dz(x) || dz(yy)) { r = dz(x); p = dz(yy); direct = true; } y ||= dz(rx || 0); t ||= (gp.buttons[7]?.value || 0) - (gp.buttons[6]?.value || 0); br ||= on(gp.buttons[0]?.pressed); for (const [b, f] of [[12, () => flap(S.flaps - 1)], [13, () => flap(S.flaps + 1)], [3, () => cam(camNo + 1)], [9, pause]]) { const d = !!gp.buttons[b]?.pressed; if (d && !was[b]) f(); was[b] = d; } }
    const soft = clamp(1.25 - F.ias / 150, .5, 1), goal = { pitch: p * soft * (p < 0 ? .7 : .8), roll: r * soft * .85, rudder: y * (F.onGround ? 1 : .6) };
    held = p && !direct ? held + dt : 0; if (!direct) goal.pitch *= clamp((S.throttle < .15 ? .72 : .42) + max(0, held - 1.2) * .2, 0, 1);   // a key has no half way, so a short press is a light pull
    if (abs(S.rudder - axis.rudder) > .02) { handsOff = 2; axis.rudder = S.rudder; } handsOff -= dt;            // someone is dragging the pedals
    if (!y && handsOff < 0) goal.rudder = clamp(F.onGround ? (F.gs > 3 ? -F.turnRate * .09 : 0) : F.slip * .55, -.5, .5);   // idle feet damp swings and keep the ball centred
    // a stick moved by the mouse stays where it was put until a key takes over or it is centred
    if (r) byHand = false; else if (drag?.id == 'roll' || abs(S.roll - axis.roll) > .02) byHand = true; else if (abs(S.roll) < .03) byHand = false;
    if (byHand) axis.roll = 0; else if (!r && !direct && F.airborneT > 1 && abs(F.bank) < 12) goal.roll = clamp(-F.bank * .015 + F.omega.z * .3, -.15, .15);   // hands off, small banks level themselves
    for (const k in axis) {
      if (k == 'roll' && byHand) continue;
      if (!goal[k] && !axis[k] || k == 'rudder' && handsOff > 0 && !y) continue;                       // leave a yoke the mouse is holding alone
      axis[k] += (goal[k] - axis[k]) * (1 - Math.exp(-dt * (direct ? 14 : goal[k] ? 3.2 : 7))); if (!goal[k] && abs(axis[k]) < .004) axis[k] = 0; setCtl(k, axis[k]);
    }
    if (t) press('throttle', S.throttle + t * dt * .6); const tr = on(h('KeyT')) - on(h('KeyG')); if (tr) press('trim', S.trim + tr * dt * .22);
    S.brake = max(br, S.throttle < .1 && F.onGround && F.gs < 2 && S.running && flight != 'ramp' ? 1 : 0);   // hold still at idle on the runway
  }

  const text = (n, v) => { if (n.textContent !== v) n.textContent = v; };
  function readout() {
    const v = { ias: '' + Math.round(F.ias), alt: (Math.round(F.altFt / 10) * 10 + 0).toLocaleString('en-US'), hd: String(Math.round(F.hdg) % 360 || 360).padStart(3, '0') + '°', vs: (F.vs > 40 ? '+' : '') + Math.round(F.vs / 20) * 20, pw: '' + Math.round(S.rpm / 10) * 10, fl: Math.round(S.flapPos) + '°', tr: abs(S.trim) < .02 ? '0' : abs(Math.round(S.trim * 100)) + (S.trim > 0 ? ' up' : ' dn') };
    for (const b of $('hud').querySelectorAll('b')) text(b, v[b.dataset.k]);
    const w = F.stall > .5 && !F.onGround ? 'Stall: lower the nose' : F.warn; $('stallWarn').hidden = !w; if (w) text($('stallWarn'), w); const th = $('thr'); if (th) { th.firstChild.style.bottom = 4 + S.throttle * 104 + 'px'; th.setAttribute('aria-valuenow', Math.round(S.throttle * 100)); }
  }
  function coach() {
    const st = FLIGHTS[flight].steps; while (stepNo < st.length && st[stepNo][1]()) stepNo++;
    let t = stepNo < st.length ? st[stepNo][0] : '', aid = false;
    if (flight == 'ramp' && !S.running && F.airborneT == 0) { const n = todo(); t = S.note || 'Engine start. Next: ' + (n ? n[0].toLowerCase() : 'ignition to start') + '.'; aid = true; } else if (flight == 'ramp' && S.pbrk && S.running) aid = true;
    if (!S.running && F.airborneT > 2) t = 'The engine has stopped. Hold {glide} kt and glide to somewhere flat.';
    t = fill(t); if (touch) t = t.replace('Hold W for full power', 'Slide the power up').replace(/hold the down arrow gently/, 'pull the stick down gently').replace(/ with A and D/g, ' with L and R').replace(/ with T and G/, ' with the trim buttons').replace(/ \((F|S)\)/g, '').replace('hold B to brake', 'hold Brake').replace('C changes the camera', 'View changes the camera').replace(', or press R to try it again', '');
    if (t != coachText) { coachText = t; $('coach').firstChild.textContent = t; } $('coach').hidden = !t; for (const b of $('coach').querySelectorAll('button')) b.hidden = !aid;
  }
  function landing() {
    if (F.touchdown && F.touchdown != landing.last) { landing.last = F.touchdown; touches++; if (!worst || F.touchdown.fpm > worst.fpm) worst = F.touchdown; shownEnd = false; }
    if (!worst || shownEnd) return; if (F.airborneT > 12) { worst = null; touches = 0; return; }
    if (!F.onGround || F.gs > 25) return; shownEnd = true;
    const at = World.fields.map(f => { const a = (f.hdg - 130) * PI / 180, x = worst.x - f.x, z = worst.z - f.z; return { f, u: x * cos(a) + z * sin(a), v: -x * sin(a) + z * cos(a) }; }).find(q => abs(q.u) < q.f.length / 2 && abs(q.v) < q.f.width / 2 + 1);
    const n = Math.round(worst.fpm / 10) * 10, g = n < 120 ? 'Very smooth landing' : n < 250 ? 'Good landing' : n < 420 ? 'Firm landing' : 'Hard landing', back = abs(((F.hdg - (at?.f.hdg ?? 0) + 540) % 360) - 180) > 90;
    const from = at && Math.round((at.f.length / 2 + (back ? -at.u : at.u)) / 10) * 10; ui.last = { fpm: worst.fpm, at: at?.f.name, from };
    open(`<h2 id="fdT">${at ? g : g + ', but not on a runway'}</h2><dl><dt>Touchdown</dt><dd>${n} ft/min at ${Math.round(worst.ias)} kt</dd>${at ? `<dt>Place</dt><dd>${at.f.name}, ${from} m past the threshold, ${abs(at.v).toFixed(1)} m from the centre line</dd>` : ''}${touches > 1 ? `<dt>Bounces</dt><dd>${touches - 1}</dd>` : ''}</dl><p>${n >= 250 ? 'Start raising the nose a little earlier next time, and close the throttle as you do.' : at && from > 400 ? 'Nice touch. Try to put it down nearer the start of the runway.' : at ? 'Below 250 ft/min and early on the runway is what you want.' : 'The runway lights and map (M) help you find the field.'}</p>${acts([['close', 'Keep going'], ['again', 'Fly it again'], ['menu', 'Choose a flight']])}`);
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
    flapBar(dt); if (ui.mode != 'fly' || ui.paused || Walk.on) return;
    input(dt); if ((slow += dt) < .1) return; slow = 0;
    readout(); coach(); landing(); if ((trackT += .1) > 1) { trackT = 0; track.push([F.pos.x, F.pos.z]); if (track.length > 1200) track.shift(); } drawMap();
    if (F.crashed && !dlg.open) open(`<h2 id="fdT">Crashed</h2><p>${F.crashed}</p>${acts([['again', 'Try again'], ['menu', 'Choose a flight'], ['explore', 'Back to the parked airplane']])}`);
  }
  return ui;
})();
