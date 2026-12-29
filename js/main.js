// Scene, camera, picking, UI and the frame loop.
let night = false;
const $ = id => document.getElementById(id), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const holder = $('stage'), renderer = new THREE.WebGLRenderer({ powerPreference: 'high-performance' });
renderer.setPixelRatio(min(devicePixelRatio, 2)); renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
holder.prepend(renderer.domElement);
const cv = renderer.domElement; cv.setAttribute('role', 'img');
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(40, 1, .03, 4e4);

// ---- world
const skyMat = new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, uniforms: { night: { value: 0 }, sun: { value: SUN }, ambient: { value: 0 } },
  vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec3 d;uniform float night,ambient;uniform vec3 sun;
  float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.03+7.1;a*=.5;}return s;}
  void main(){vec3 r=normalize(d);float y=max(r.y,0.);
  vec3 day=mix(vec3(.48,.70,.96),vec3(.035,.13,.44),pow(y,.42));float s=max(dot(r,sun),0.);
  day=mix(day,vec3(.95,.92,.86),pow(1.-y,9.)*(.25+.45*s*s));                                        // haze low down, warmer toward the sun
  if(r.y>.02){vec2 q=r.xz/(y+.14)*1.1+3.;float f=fbm(q),c=smoothstep(.50,.76,f)*smoothstep(.02,.28,y);
    if(c>0.)day=mix(day,mix(vec3(.55,.62,.73),vec3(1.5,1.44,1.34),clamp(.62+(f-fbm(q+sun.xz*.22))*2.6,0.,1.)),c*.8);}
  day+=vec3(1.,.86,.62)*(pow(s,1800.)*40.+pow(s,180.)*.9+pow(s,14.)*.16);
  vec3 nt=mix(vec3(.055,.06,.085),vec3(.006,.010,.026),pow(y,.5));vec3 g=r*170.,i=floor(g);nt+=step(.996,h(i.xy+i.z*17.3))*smoothstep(.4,.0,length(fract(g)-.5))*.9*smoothstep(0.,.3,y);
  vec3 col=mix(day,nt,night);if(ambient>.5)col=mix(vec3(dot(min(col,2.),vec3(.3,.59,.11))),min(col,2.),.6);   // the light that fills the shade: the sun itself is a lamp, and shade is less blue than the sky
  gl_FragColor=vec4(col,1.-min(1.,pow(s,7000.)*3.)*(1.-night));   // alpha: the sun glows, see fx.js
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  }` });
const sky = new THREE.Mesh(new THREE.SphereGeometry(1200, 48, 24), skyMat); sky.renderOrder = -10; skyMat.depthTest = false; scene.add(sky);
const { sun, far: sunFar } = Light; scene.add(sun, sun.target, sunFar, sunFar.target);
const pmrem = new THREE.PMREMGenerator(renderer), envs = [0, 1].map(n => {
  const s = new THREE.Scene(), m = skyMat.clone(); m.uniforms.night.value = n; m.uniforms.ambient.value = 1; m.toneMapped = false;
  s.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), m), new THREE.Mesh(new THREE.CircleGeometry(49, 32).rotateX(-PI / 2).translate(0, -1.5, 0), new THREE.MeshBasicMaterial({ color: n ? 0x07080a : 0x8a8676 })));
  return pmrem.fromScene(s, .01, .1, 100).texture;
});
const land = World.group; scene.add(land);   // the airplane stays at the origin and the world moves, so cockpit picking and cameras never change
const fill = new THREE.PointLight(0xfff4e4, 0, 2.6, 1); fill.layers.enableAll();

const LAMPS = ['batt', 'nav', 'strobe', 'bcn', 'land', 'taxi'], lampsOn = v => { for (const k of LAMPS) S[k] = +v; dirty = true; };
function setNight(n) {
  if (n) lampsOn(1); else if (night) { if (S.running || !F.onGround) S.land = S.taxi = 0; else lampsOn(0); }   // at night the airplane stands and flies with its lights on
  night = n; skyMat.uniforms.night.value = +n; scene.environment = envs[+n]; sun.color.set(n ? 0x8fa6d8 : 0xfff0da); sun.intensity = n ? .22 : 4.3;
  renderer.toneMappingExposure = n ? 1.7 : .82; scene.fog = new THREE.Fog(0, 1500, n ? 22000 : 25000); n ? scene.fog.color.setRGB(.314, .333, .416, THREE.SRGBColorSpace) : scene.fog.color.setRGB(.768, .805, .843, THREE.SRGBColorSpace);   // screen values of the sky at the horizon: three adds fog after tone mapping
  World.setNight(n); renderer.shadowMap.needsUpdate = true;
}

// ---- camera. Orbit outside, free look inside.
let VIEWS = {}, ship = null;   // the airplane in use, a record made by model() in cockpit.js
const C = { pos: V(0, 0, 0), q: new THREE.Quaternion(), in: 0, target: V(0, 1.2, 1.9), r: 8, th: 0, ph: 1, yaw: 0, pitch: 0, fov: 40, anim: null, view: '' };
const aspect = () => cam.aspect, fovFor = f => 2 * Math.atan(Math.tan(f * RD / 2) * clamp(1.35 / aspect(), 1, 1.9)) / RD;
function orbitFrom(p, a) { const d = p.clone().sub(a); C.target.copy(a); C.r = d.length(); C.ph = Math.acos(d.y / C.r); C.th = Math.atan2(d.x, d.z); }
function lookFrom(p, a) { const d = a.clone().sub(p).normalize(); C.pos.copy(p); C.yaw = Math.atan2(-d.x, -d.z); C.pitch = Math.asin(d.y); }
const Q = new THREE.Quaternion(), QI = new THREE.Quaternion(), P0 = V(0, 0, 0), UP = V(0, 1, 0), yq = new THREE.Quaternion(), tmp = V(0, 0, 0), camW = V(0, 0, 0);
let camMode = 'chase', follow = 0; const TOWER = V(62, 17, -82);
// world pose of the airplane turned into the pose of everything else
function moveWorld(dt) {
  Q.copy(F.q); QI.copy(Q).invert(); P0.copy(F.pos); land.quaternion.copy(QI); land.position.copy(P0).negate().applyQuaternion(QI); sky.quaternion.copy(QI);
  Light.aim();
  const d0 = (40 - F.hdg) * RD - follow, d = Math.atan2(sin(d0), cos(d0)); if (1 - 2 * (F.q.x ** 2 + F.q.z ** 2) > .25 || !dt) follow += dt ? d * (1 - Math.exp(-dt * 2.5)) : d;   // near vertical or upside down the heading flips over: stay where you are
}
function place() {
  let fov = C.fov;
  if (Walk.on) { Walk.place(); fov = 62; }
  else if (Free.on) fov = Free.aim();
  else if (C.in) { cam.position.copy(C.pos); cam.rotation.set(C.pitch, C.yaw, 0, 'YXZ'); }
  else {   // horizon stays level: the orbit is worked out in the world, then turned into the airplane's frame
    cam.up.copy(UP).applyQuaternion(QI);
    if (camMode == 'tower' && FlightUI.mode == 'fly') { cam.position.copy(TOWER).sub(P0).applyQuaternion(QI); tmp.set(...ship.centre); fov = clamp(1500 / cam.position.distanceTo(tmp), 3, 50); cam.lookAt(tmp); }
    else {
      const [x, y] = FlightUI.home ? FlightUI.covers() : [0, 0], fit = a => clamp(1.45 / a, 1, 2.6), r = C.r * fit(max(.3, aspect() - x)) / fit(aspect());   // stand farther back when the menu narrows the picture
      tmp.set(r * sin(C.ph) * sin(C.th), r * cos(C.ph), r * sin(C.ph) * cos(C.th)).applyQuaternion(yq.setFromAxisAngle(UP, follow));
      camW.copy(C.target).applyQuaternion(Q).add(P0).add(tmp); camW.y = max(camW.y, World.height(camW.x, camW.z) + .15);
      cam.position.copy(camW).sub(P0).applyQuaternion(QI); cam.lookAt(C.target);
      if (x || y) { const t = Math.tan(fov * RD / 2); cam.rotateY(Math.atan(t * x)); cam.rotateX(-Math.atan(t * y)); }   // the airplane sits in the middle of what the menu leaves free
    }
  }
  if (cam.fov != fov) { cam.fov = fov; cam.updateProjectionMatrix(); }
}
function fly(inside, p, a, f) {
  Walk.stop(); Free.stop();
  if (inside) for (const id of ['cowl', 'oilDoor']) if (parts[id] && S[id]) { setCtl(id, 0); dirty = true; }   // nobody climbs in with the engine cover open
  const from = { p: cam.position.clone(), q: cam.quaternion.clone(), f: cam.fov };
  p = V(...p); a = V(...a); C.in = inside; f = inside ? fovFor(f) : 40;
  if (inside) lookFrom(p, a); else { p.sub(a).multiplyScalar(clamp(1.45 / aspect(), 1, 2.6)).add(a); orbitFrom(p, a); }
  C.fov = f; place(); const to = { p: cam.position.clone(), q: cam.quaternion.clone() };
  C.anim = calm ? null : { from, to, f, t: 0 };
}
const mark = v => { for (const b of $('views').children) b.setAttribute('aria-pressed', b.dataset.v == v); };
function go(v) {
  if (yokes.auto) { yokes.auto = false; showYokes(true); }   // hidden for a moment to show a control behind them
  const w = VIEWS[v]; C.view = v; camMode = 'chase'; fly(w.in, w.p, w.a, w.f || 40);
  if (v == 'engine' && parts.cowl && !S.cowl) change('cowl', 1);
  mark(v); hover(null);
}
function focusCtl(id) {
  if (innerWidth <= 700) drawer(false);   // the drawer would cover the control
  const o = parts[id].objs[0], box = new THREE.Box3().setFromObject(o), c = box.getCenter(V(0, 0, 0)), s = box.getSize(V(0, 0, 0)).length(), out = CTL[id].where == 'out';
  if (out) { const d = V(c.x < -.05 ? -1 : c.x > .05 ? 1 : -.7, .7, -1).normalize().multiplyScalar(max(1.6, s * 1.6)); fly(0, c.clone().add(d).toArray(), c.toArray()); }
  else { const eye = V(c.x < 0 ? -ship.eye[0] : ship.eye[0], ship.eye[1], ship.eye[2]); if (id.startsWith('seat')) eye.set(0, eye.y + .07, eye.z - .35); if (ship.cabin && c.z > ship.cabin[2]) eye.set(...ship.cabin); if (/^(fuelValve|jump|cabDoor)$/.test(id)) eye.x = 0; const L = eye.distanceTo(c); fly(1, c.clone().lerp(eye, clamp(max(.26, s * 1.9) / L, 0, .92)).toArray(), c.toArray(), 50);
    ray.set(C.pos, c.clone().sub(C.pos).normalize()); let up = o; while (up && up != yokes) up = up.parent; const yoke = !!up, hit = ray.intersectObject(yokes, true)[0];
    if (yoke) showYokes(true); else if (yokes.visible && hit && hit.distance < C.pos.distanceTo(c)) { showYokes(false); yokes.auto = true; } }
  C.view = ''; mark();
}

// ---- picking and pointer
const ray = new THREE.Raycaster(); ray.layers.enableAll(); const nd = new THREE.Vector2();
function pick(e) {
  const r = cv.getBoundingClientRect(), list = C.in && !Walk.on ? ship.pickIn.filter(o => o.visible && (yokes.visible || o.parent != yokes)) : ship.pickOut;
  // a finger is blunt, so look around the touch point too
  for (const [dx, dy] of e.pointerType == 'touch' ? [[0, 0], [9, 0], [-9, 0], [0, 9], [0, -9], [16, 0], [-16, 0], [0, 16], [0, -16]] : [[0, 0], [3, 0], [-3, 0], [0, 3], [0, -3]]) {
    nd.set((e.clientX + dx - r.left) / r.width * 2 - 1, 1 - (e.clientY + dy - r.top) / r.height * 2); ray.setFromCamera(nd, cam);
    let o = ray.intersectObjects(list, true)[0]?.object; while (o && !o.userData.ctl) o = o.parent;
    if (o) return o.userData.ctl;
  }
  return null;
}
let hot = null, sel = null, drag = null, lastMove = null; const lights = new Map(), touches = new Map();
const glow = m => { if (!lights.has(m)) { const k = m.clone(); k.onBeforeCompile = m.onBeforeCompile; if (k.emissive) { k.emissive.set(0xffb020); k.emissiveMap = null; k.emissiveIntensity = .38; } lights.set(m, k); } return lights.get(m); };
function hover(id) {
  if (id == hot) return;
  const paintIt = (i, on) => { if (i && CTL[i].type != 'gauge') for (const o of parts[i].objs) o.traverse(m => { if (m.isMesh && !m.userData.shade) { if (on) { m.userData.m0 = m.material; m.material = glow(m.material); } else if (m.userData.m0) { m.material = m.userData.m0; m.userData.m0 = null; } } }); };
  paintIt(hot, false); hot = id; paintIt(id, true); cv.style.cursor = id ? CTL[id].type == 'gauge' ? 'help' : 'pointer' : 'grab'; tip();
}
function tip(e) {
  const t = $('tip'); t.hidden = !hot; if (!hot) return;
  const c = CTL[hot]; $('tipName').textContent = c.name; $('tipVal').textContent = c.type == 'gauge' ? '' : fmtCtl(c);
  if (e) { const r = holder.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; t.style.left = clamp(x + 16, 8, r.width - t.offsetWidth - 8) + 'px'; t.style.top = (y + 26 + t.offsetHeight > r.height ? y - t.offsetHeight - 14 : y + 20) + 'px'; }
}
let cardT; const cardOff = ms => { clearTimeout(cardT); cardT = setTimeout(() => { if ($('card').matches(':hover,:focus-within')) cardOff(3000); else $('card').classList.add('gone'); }, ms); };
function show(id) {
  sel = id; $('card').classList.remove('gone'); cardOff(9000); const c = CTL[id], g = c.type == 'gauge';
  $('cName').textContent = c.name; $('cVal').textContent = g ? '' : fmtCtl(c); $('cInfo').textContent = S.note || c.info || '';
  $('minus').hidden = g || c.type == 'push'; $('plus').hidden = g; $('plus').textContent = c.type == 'push' ? 'Press' : '+'; $('plus').setAttribute('aria-label', c.type == 'push' ? 'Press ' + c.name : 'Next: ' + c.name); $('minus').setAttribute('aria-label', 'Previous: ' + c.name);
}
let dirty = true;
function change(id, v) { setCtl(id, v); changed(id); }
function changed(id) { dirty = true; click(CTL[id].type); show(id); tip(); }
function act(id, dir, viaClick) {
  if (CTL[id].type == 'gauge') return show(id);
  viaClick ? clickCtl(id, dir) : nudge(id, dir); changed(id);
}
cv.addEventListener('pointerdown', e => {
  startAudio(); cv.setPointerCapture(e.pointerId); touches.set(e.pointerId, [e.clientX, e.clientY]);
  if (touches.size > 1) { drag = { pinch: spread() }; return; }
  const id = pick(e); hover(id); tip(e); drag = { id, x: e.clientX, y: e.clientY, moved: 0, b: e.button, v0: S[id], p0: S.pitch };
});
const spread = () => { const [a, b] = [...touches.values()]; return hypot(a[0] - b[0], a[1] - b[1]); };
const zoom = k => { if (Walk.on) return; if (Free.on) return Free.zoom(k); C.anim = null; if (C.in) C.fov = clamp(C.fov * k, 12, 100); else C.r = clamp(C.r * k, .7, 38 * (ship.size || 1)); };
cv.addEventListener('pointermove', e => {
  if (touches.has(e.pointerId)) touches.set(e.pointerId, [e.clientX, e.clientY]);
  if (!drag) { lastMove = e; return; }
  if (drag.pinch) { if (touches.size > 1) { const s = spread(); zoom(drag.pinch / s); drag.pinch = s; } return; }
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.moved = max(drag.moved, hypot(dx, dy)); if (drag.moved < 5) return;
  const c = CTL[drag.id];
  if (c?.type == 'rng') {
    if (c.id == 'roll') { setCtl('roll', drag.v0 + dx / 160); setCtl('pitch', drag.p0 + dy / 160); }
    else if (c.id == 'rudder') setCtl('rudder', drag.v0 + dx / 160);
    else { const n = -dy + dx, k = c.wrap || c.id == 'baro' ? Math.trunc(n / 7) * c.step : n / 170 * (c.max - c.min); setCtl(c.id, drag.v0 + k); }
    dirty = true; show(c.id); tip(e); return;
  }
  const way = e.pointerType == 'touch' ? 1 : -1, mx = way * (dx - (drag.lx || 0)), my = way * (dy - (drag.ly || 0));   // a mouse turns the view the way it moves, a finger pulls the picture along
  drag.lx = dx; drag.ly = dy; C.anim = null;
  if (Walk.on) Walk.look(mx, my); else if (Free.on) Free.look(mx, my);
  else if (C.in) { const k = C.fov / cv.clientHeight * RD * 1.2; C.yaw += mx * k; C.pitch = clamp(C.pitch + my * k, -1.45, 1.45); }
  else { C.th -= mx * .006; C.ph = clamp(C.ph - my * .006, .08, 1.75); }
});
// a press that ended somewhere else, such as behind a menu, must not go on as a drag
addEventListener('pointermove', e => { if (drag && e.pointerType == 'mouse' && !e.buttons) { touches.clear(); drag = null; } }, true);
const up = e => {
  touches.delete(e.pointerId); if (e.type == 'pointerup' && drag && !drag.pinch && drag.moved < 5 && drag.id) { act(drag.id, drag.b == 2 || e.shiftKey ? -1 : 1, true); }
  if (!touches.size) { drag = null; if (e.pointerType == 'touch') hover(null); }
};
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('pointerleave', () => { if (!drag) { lastMove = null; hover(null); } });
let wheelAcc = 0;
cv.addEventListener('wheel', e => {
  e.preventDefault(); if (FlightUI.wheel(e.deltaY)) return; const c = CTL[hot];
  if (c && /^(vol|[cn][mk]hz)\d$|^adf|^xpdr$|^sq\d$/.test(hot)) {   // only radio and transponder knobs turn with the wheel, everything else is clicked
    wheelAcc += e.deltaY; if (abs(wheelAcc) > 40) { act(hot, wheelAcc < 0 ? 1 : -1); wheelAcc = 0; } } else zoom(1 + clamp(e.deltaY, -120, 120) * .001);
}, { passive: false });

// ---- sound: small synth, off until asked for
let ac = null, au = null, soundOn = false;
function startAudio() {
  if (!soundOn || ac) return; ac = new AudioContext(); const out = ac.createGain(); out.gain.value = .5; out.connect(ac.destination);
  const osc = (type, k) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.start(); o.connect(g); return { o, g, k }; };
  const lp = ac.createBiquadFilter(); lp.frequency.value = 320; const eng = ac.createGain(); eng.gain.value = 0; lp.connect(eng); eng.connect(out);
  const v = [osc('sawtooth', 1), osc('square', .5), osc('triangle', 2)]; v.forEach((q, i) => { q.g.gain.value = [.35, .3, .2][i]; q.g.connect(lp); });
  const buf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const ns = ac.createBufferSource(); ns.buffer = buf; ns.loop = true; ns.start(); const ng = ac.createGain(); ng.gain.value = .16; ns.connect(ng); ng.connect(lp);
  const gy = osc('sine', 0); gy.o.frequency.value = 410; gy.g.gain.value = 0; gy.g.connect(out); const fl = osc('sawtooth', 0); fl.o.frequency.value = 96; fl.g.gain.value = 0; fl.g.connect(out);
  au = { out, lp, eng, v, gy, fl, buf }; FlightSound.init(ac, out);
}
function click(type) { if (!ac || !soundOn) return; const s = ac.createBufferSource(), g = ac.createGain(), f = ac.createBiquadFilter(); s.buffer = au.buf; f.type = 'bandpass'; f.frequency.value = type == 'sw' ? 1900 : 3200; g.gain.setValueAtTime(type == 'sw' ? .5 : .2, ac.currentTime); g.gain.exponentialRampToValueAtTime(.001, ac.currentTime + .045); s.connect(f); f.connect(g); g.connect(au.out); s.start(0, Math.random() * .9, .05); }
function mix() {
  if (!ac) return; FlightSound.update(soundOn, !!C.in); const t = ac.currentTime, set = (p, v) => p.setTargetAtTime(v, t, .06), { gear, flaps, flapBus } = Plane.now, r = S.rpm, soft = r / sqrt(gear);   // a Rotax sings higher, not louder
  au.v.forEach(q => set(q.o.frequency, max(8, r / 30 * q.k))); set(au.lp.frequency, (C.in ? 170 : 300) + soft * (C.in ? .22 : .5)); set(au.eng.gain, soundOn && !FlightUI.paused && r > 40 ? .14 + r / gear / 7000 : 0);
  set(au.gy.g.gain, soundOn && C.in && bus('cbTurn') ? .006 : 0); set(au.fl.g.gain, soundOn && flapBus && bus(flapBus) && abs(flaps[S.flaps] - S.flapPos) > .05 ? .035 : 0);
}

// ---- panels
$('views').onclick = e => { const v = e.target.closest('button')?.dataset.v; if (v) $('viewBox').hidePopover(); if (v == 'free') setCam(v); else if (v) go(v); };
$('minus').onclick = () => sel && act(sel, -1); $('plus').onclick = () => sel && act(sel, 1);
const setSound = v => { soundOn = v; startAudio(); ac?.resume(); };
document.addEventListener('visibilitychange', () => ac?.[document.hidden ? 'suspend' : 'resume']());   // a hidden page draws nothing, so nothing would turn the engine down
cv.addEventListener('webglcontextrestored', () => location.reload());   // shortcut: the flight is lost, rebuild the light and shadow pictures instead if this turns out to be common
const showYokes = v => { yokes.visible = v; renderer.shadowMap.needsUpdate = true; };
let groups = [], rows = [];
$('all').onclick = e => { const id = e.target.closest('.row')?.dataset.id; if (!id) return; if (e.target.dataset.go) { focusCtl(id); show(id); } else if (e.target.dataset.d) act(id, +e.target.dataset.d); };
$('find').oninput = () => { const q = $('find').value.trim().toLowerCase(); let any = 0; for (const { r, c } of rows) any += !(r.hidden = !(c.name + ' ' + c.grp).toLowerCase().includes(q)); $('all').querySelectorAll('h3').forEach((h, i) => { h.hidden = !rows.some(x => x.c.grp == groups[i] && !x.r.hidden); }); $('none').hidden = !!any; };
$('steps').onclick = e => { const id = e.target.dataset.id; if (id) { focusCtl(id); show(id); } };
const tab = t => { for (const k of ['check', 'list']) { $(k + 'Tab').setAttribute('aria-selected', k == t); $(k + 'Pane').hidden = k != t; } };
$('checkTab').onclick = () => tab('check'); $('listTab').onclick = () => tab('list');
const drawer = o => { document.body.classList.toggle('open', o); $('listBtn').setAttribute('aria-expanded', o); };
$('listBtn').onclick = () => drawer(!document.body.classList.contains('open'));
let hintT; const say = (t, ms = 9000) => { $('hint').textContent = t; $('hint').hidden = !t; clearTimeout(hintT); if (t) hintT = setTimeout(() => say(''), ms); };   // one short line that goes away by itself
let idleT; const awake = () => { document.body.classList.remove('idle'); clearTimeout(idleT); idleT = setTimeout(() => document.body.classList.add('idle'), 2500); };   // in flight the icons and the mouse pointer hide when the mouse rests
for (const n of ['pointermove', 'pointerdown']) addEventListener(n, awake); awake();
addEventListener('keydown', e => { if (e.target.tagName == 'INPUT' || e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]')) return; const v = Object.keys(VIEWS)[+e.key - 1]; if (v) go(v); });

// ---- airplane choice
let shown = {}; const BUILD = { at3: buildAT3, an2: buildAn2, e300: buildE300 };
function use(id) {
  if (ship?.id == id) return;
  hover(null); lights.clear(); if (ship) { scene.remove(ship.air); showYokes(true); } setPlane(id);
  ship = MODELS[id] || BUILD[id](); ({ air, parts, lit, lamps, screens, yokes, prop, propBlur } = ship); live.list = ship.live; Object.assign(CTL, ship.gauges); VIEWS = ship.views; shown = {};
  if (!ship.pickIn) {
    // the cockpit view draws the world and the airplane in two depth ranges: layer 0 = world, layer 1 = airplane, lights in both
    bake(air); air.traverse(o => { o.isLight ? o.layers.enableAll() : o.userData.shade || o.layers.set(1); });
    // hundreds of knobs, switches and needles: a layer of their own, so that Fx can leave them out where they would be a few pixels
    const b = new THREE.Sphere(); for (const id in parts) if (CTL[id].where != 'out') for (const p of parts[id].objs) p.traverse(o => { if (!o.isMesh || o.userData.shade) return; o.geometry.boundingSphere || o.geometry.computeBoundingSphere(); if (b.copy(o.geometry.boundingSphere).applyMatrix4(o.matrixWorld).radius < .06) o.layers.set(4); });
    let n = 0; air.traverse(o => { n += !!o.isPointLight; }); console.assert(n <= 9, 'more lamps than the shaders are made for'); for (; n < 9; n++) { const l = new THREE.PointLight(0, 0); l.layers.enableAll(); air.add(l); }   // every airplane has as many, or all shaders would have to be made again for each
    const ids = Object.keys(parts), out = id => CTL[id].where == 'out' || parts[id].out;
    ship.pickIn = [...new Set(ids.filter(id => CTL[id].where != 'out').flatMap(id => parts[id].objs))]; ship.pickOut = ids.filter(out).flatMap(id => parts[id].out || parts[id].objs);
  }
  scene.add(air); air.add(fill); fill.position.set(...ship.fill); fill.distance = ship.fill[3] || 2.6; Light.fit(ship.size, ship.centre);
  $('views').innerHTML = Object.entries(VIEWS).map(([k, v], i) => `<button data-v="${k}">${v.t}<kbd>${i < 9 ? i + 1 : ''}</kbd></button>`).join('') + '<button data-v="free">Free camera<kbd>V</kbd></button>';
  const list = CONTROLS.filter(c => has(c)); groups = [...new Set(list.map(c => c.grp))];
  $('all').innerHTML = groups.map(g => `<h3>${g}</h3>` + list.filter(c => c.grp == g).map(c => `<div class="row" data-id="${c.id}"><button class="nm" data-go="1">${c.name}</button><output></output>${c.type == 'push' ? '<button data-d="1" class="one">Press</button>' : `<button data-d="-1" aria-label="${c.name}, previous">−</button><button data-d="1" aria-label="${c.name}, next">+</button>`}</div>`).join('')).join('');
  rows = [...document.querySelectorAll('.row')].map(r => ({ r, c: CTL[r.dataset.id], o: r.querySelector('output') }));
  $('steps').innerHTML = CHECKLIST[id].map(([t, k]) => `<li><button data-id="${k}">${t}</button></li>`).join(''); $('find').value = ''; $('none').hidden = true;
  cv.setAttribute('aria-label', `Interactive 3D ${Plane.now.name}. Every control is also in the All controls list.`);
  sel = null; $('card').classList.add('gone'); dirty = true; renderer.shadowMap.needsUpdate = true;
  for (const c of CONTROLS) if (has(c)) console.assert(parts[c.id]?.objs.length, 'control has no 3D part: ' + c.id);
}

// ---- flight
function setCam(name) { if (name == 'cockpit') return go('ahead'); if (name == 'free') return Free.start(); camMode = name; C.view = ''; fly(0, ...ship.chase); mark(); }
const WARM = { batt: 1, alt: 1, ign: 3, mixture: 1, bcn: 1, nav: 1, strobe: 1, vol1: .6, nmhz1: 113, adfOn: 2, xpdr: 3, pbrk: 0, running: true, oilT: 72, oilP: 60, suction: 5, gyro: 1, amps: 4 };
function start(where, { engine } = {}) {
  resetSystems();
  const r = resetFlight(where == 'explore' ? 'ramp' : where); if (where != 'explore') S.chocks = 0;
  if (engine) Object.assign(S, WARM, r, { rpm: r.rpm || Plane.now.rpm.idle, dgSet: F.hdg, dgWas: F.hdg, dgHdg: F.hdg, dgDrift: 0 });
  if (night) lampsOn(1);
  parts.chocks.objs[0].visible = where == 'explore';   // left behind on the ramp
  dirty = true; moveWorld(0); renderer.shadowMap.needsUpdate = true; go(where == 'explore' ? 'walk' : 'ahead'); C.anim = null;
}

// ---- frame loop
let tl = performance.now(), slow = 0, shWas = 0, lag = 0, pace = 0, last = 0, sharp = 0, was = 0;
// two seconds of slow pictures, under about 33 a second: first the rich light goes, then they get a step less sharp each time. A step that brings nothing (a 30 Hz screen, a slow processor) is taken back, and that is the end of it. Longer gaps are a page in the background
function keepUp(gap) {
  if (gap > .5 || last < 0) return; pace = lerp(pace || gap, gap, .05); lag = max(0, lag + (gap > .030 ? gap : -2 * gap)); if (lag < 2) return;
  const r = renderer.getPixelRatio(), set = k => { renderer.setPixelRatio(k); Fx.size(); }; lag = 0;
  if (Fx.rich) { Fx.rich = false; sharp = r; }
  else if (last && pace > last * .93) { set(was); Fx.rich = was == sharp; last = -1; }
  else if (r > .6) { last = pace; was = r; set(max(.6, r * .8)); }
}
function pose(dt) {
  let moved = false;
  for (const id in parts) {
    const c = CTL[id]; if (c.type == 'gauge') continue;
    const v = S[id], k = FlightUI.stick(id); let s = shown[id] ?? v; if (id in shown && abs(s - v) < 1e-4 && s == v && parts[id].at === (k ?? s)) continue;
    s = c.wrap || calm || abs(s - v) < 2e-3 ? v : s + (v - s) * (1 - Math.exp(-dt * (/door|cowl|cap|Cover|chocks|glove/.test(id) ? 4 : 16)));
    shown[id] = s; parts[id].at = k ?? s; for (const p of parts[id].poses) p(k ?? s); moved = true;
  }
  ship.pose(shown);
  // the shadow is drawn again only when something moved: a control, the flaps, a slow propeller (a fast one casts none) or the sun as the airplane turns
  const spin = S.rpm / Plane.now.gear, slow = spin < 400; for (const b of prop.children) if (b.userData.shade) b.visible = slow;
  if (moved || spin && slow || S.flapPos != shWas || slow != pose.slow || Light.turned()) renderer.shadowMap.needsUpdate = true; shWas = S.flapPos; pose.slow = slow;
}
function glowLamps() {
  const t = S.t, st = (t % 1.1), on = {
    nav: S.nav && bus('cbNav') ? 1 : 0, strobe: S.strobe && bus('cbStrb') && (st < .05 || (st > .12 && st < .17)) ? 1 : 0, bcn: S.bcn && bus('cbStrb') ? pow(max(0, sin(t * 5.2)), 6) : 0,
    taxi: S.taxi && bus('cbLand') ? .7 : 0, land: S.land && bus('cbLand') ? 1 : 0 };
  for (const id in lamps) for (const l of lamps[id]) { const k = on[id]; l.mat.emissiveIntensity = k * 6; l.sp.material.opacity = k * (night ? .95 : .7); if (l.light) l.light.intensity = C.in ? 0 : k * l.power * (night ? .5 : .12); if (l.spot) l.spot.intensity = k * (night ? 260 : 30); }
  const pi = night && bus('cbInst') ? .15 + S.panelLt * .75 : 0; for (const m of lit) m.emissiveIntensity = pi;
  for (const s of screens) s.m.emissiveIntensity = max(pi * .7, bus() && (!s.on || s.on()) ? (night ? .9 : .7) * S.radioLt : 0);
}
function frame(now) {
  requestAnimationFrame(frame); const gap = (now - tl) / 1000, dt = min(.1, gap); tl = now; keepUp(gap);
  const noteWas = S.note, igWas = S.ign; const flying = FlightUI.mode == 'fly', go1 = !FlightUI.paused;
  if (go1) { S.ias = flying ? F.ias : 0; step(dt); if (flying) { stepFlight(dt, World); if (F.crashed) S.running = false; } pose(dt); for (const f of live.list) f(dt); }
  FlightUI.update(dt); moveWorld(dt); if (go1) { Walk.update(dt); Free.update(dt); } if (FlightUI.home && !calm && !C.anim) C.th += dt * .06;
  if (go1) S.propAngle += S.rpm / Plane.now.gear * PI / 30 * dt; prop.rotation.z = -S.propAngle; const bl = smooth(250, 900, S.rpm / Plane.now.gear); propBlur.material.opacity = bl * (C.in ? .07 : .2); for (const b of prop.children) if (b.isMesh && b.geometry.attributes.uv && b.material.map) { b.material.transparent = bl > 0; b.material.opacity = 1 - bl * .94; }
  { // engine tremble, and the shudder of air breaking away near the stall
    const k = S.running ? .0006 * (1 - S.rpm / Plane.now.gear / 4000) : 0, b = calm || F.onGround ? 0 : clamp((F.stall - .1) / .6) * .0035;
    air.position.set(0, sin(S.t * 71) * (k + b), 0); air.rotation.z = sin(S.t * 53) * (k * .8 + b);
  }
  glowLamps(); if ((slow += dt) > .15) {
    slow = 0; mix(); let n = 0; [...$('steps').children].forEach((li, i) => { const ok = !!CHECKLIST[ship.id][i][2](); n += ok; li.classList.toggle('ok', ok); }); $('prog').textContent = `${n} of ${CHECKLIST[ship.id].length}`;
    if ((S.note != noteWas || S.ign != igWas) && sel) show(sel); for (const { c, o } of rows) { const s = c.type == 'push' ? '' : fmtCtl(c); if (o.textContent != s) o.textContent = s; }
    if (sel && CTL[sel].type != 'gauge') $('cVal').textContent = fmtCtl(CTL[sel]); for (const s of screens) { const o = s.on ? !!s.on() : 1; if (o != s.was) { s.was = o; dirty = true; } }
    if (S.note && S.note != frame.note && sel) $('cInfo').textContent = S.note; frame.note = S.note;
  }
  if (dirty) { dirty = false; for (const s of screens) s.t.redraw(); }
  if (C.anim) { const a = C.anim; a.t = min(1, a.t + dt / 1.1); const k = smooth(0, 1, a.t); cam.position.lerpVectors(a.from.p, a.to.p, k); cam.quaternion.slerpQuaternions(a.from.q, a.to.q, k); cam.fov = lerp(a.from.f, a.f, k); cam.updateProjectionMatrix(); if (a.t == 1) C.anim = null; } else place();
  if (lastMove && !drag && !C.anim) { hover(FlightUI.steering() ? null : pick(lastMove)); tip(lastMove); lastMove = null; }   // steering, the pointer crosses the panel all the time
  fill.intensity = C.in && !Walk.on && !night ? 2.2 : 0; sky.position.copy(cam.position); World.update(go1 ? dt : 0, camW.copy(cam.position).applyQuaternion(Q).add(P0), night);
  Fx.draw(!!C.in && !Walk.on, dt);
}
const sizeUp = () => { const w = holder.clientWidth, h = holder.clientHeight; if (!w || !h) return false; renderer.setSize(w, h); Fx.size(); cam.aspect = w / h; cam.updateProjectionMatrix(); return true; };
const ro = new ResizeObserver(() => { const was = cam.aspect; if (!sizeUp()) return; if (C.view && abs(was - cam.aspect) > .15) { go(C.view); C.anim = null; } }); ro.observe(holder);

window.claude?.hot?.snapshot?.(() => ({ v: Object.fromEntries(Object.entries(S).filter(([, v]) => typeof v != 'object')), view: C.view, night, plane: ship.id }));
const boot = d => { use(PLANES[d?.plane] ? d.plane : 'c152'); if (d?.v) Object.assign(S, d.v); cam.aspect = holder.clientWidth / holder.clientHeight; resetFlight('ramp'); moveWorld(0); setNight(!!d?.night); FlightUI.init({ start, setCam, use, look: () => go('walk') }); Free.init(); Walk.init({ getIn: () => go('ahead'), begin: () => { Free.stop(); C.anim = null; C.in = 0; C.view = ''; hover(null); setCtl('pbrk', 1); setCtl('throttle', 0); S.brake = 0; dirty = true; mark(); } }); go(VIEWS[d?.view] ? d.view : 'walk'); C.anim = null; S.note = ''; if (!d?.v) FlightUI.menu(); 
  const begin = () => { $('load').remove(); requestAnimationFrame(frame); }; sizeUp() ? Fx.warm().then(begin, begin) : begin(); };
window.claude?.hot?.ready ? window.claude.hot.ready(boot) : boot(window.claude?.hot?.data);
