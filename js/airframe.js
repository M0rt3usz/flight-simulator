// Exterior: fuselage, wings, tail, gear, propeller, engine, lights.
let air = new THREE.Group();
const cTop = curve([[-.86, 1.33], [-.66, 1.385], [-.3, 1.42], [0, 1.445], [.2, 1.462], [.3, 1.55], [.62, 1.965], [.695, 2.03], [.8, 2.085], [.95, 2.125], [1.2, 2.145], [1.6, 2.13], [1.9, 2.095], [1.99, 2.076], [2.05, 2.058], [2.2, 1.972], [2.4, 1.842], [2.6, 1.722], [2.72, 1.668], [2.86, 1.640], [3.15, 1.618], [4.4, 1.53], [5.8, 1.42]]);
const cBot = curve([[-.86, .94], [-.66, .85], [-.3, .765], [0, .70], [.5, .62], [1.4, .61], [2.3, .71], [3.2, .87], [5.8, 1.19]]);
const cWid = curve([[-.86, .30], [-.66, .39], [-.3, .445], [0, .48], [.3, .505], [.9, .53], [1.5, .53], [2.3, .455], [3.2, .325], [4.5, .185], [5.36, .07], [5.8, .035]]);
const cMid = curve([[-.8, 1.16], [1.5, 1.16], [3, 1.22], [5.8, 1.31]]);
const cExp = curve([[-.86, 2.6], [-.5, 3.2], [.2, 4], [.9, 5.5], [1.6, 5.5], [2.6, 3.4], [3.4, 2.6], [5.8, 2.1]]);
const tumble = (z, y) => 1 - .1 * smooth(-.05, .3, z) * (1 - smooth(2.2, 3, z)) * pow(clamp((y - 1.42) / .7), 1.3);

function section(z, th, off = 0) {
  const w = cWid(z) - off, c = cMid(z), h = (th > 0 ? cTop(z) - c : c - cBot(z)) - off, n = cExp(z), C = cos(th), Sn = sin(th);
  const r = pow(pow(abs(C) / w, n) + pow(abs(Sn) / h, n), -1 / n), y = c + r * Sn;
  return [max(0, r * C) * tumble(z, y), y, z];
}
function halfWidth(z, y, off = 0) {
  const c = cMid(z), h = (y > c ? cTop(z) - c : c - cBot(z)) - off, k = pow(abs(y - c) / h, cExp(z));
  return (cWid(z) - off) * pow(max(0, 1 - k), 1 / cExp(z)) * tumble(z, y);
}

// ---- side paint: drawn in (z, y) metres, one canvas per side so lettering reads correctly
const PZ = -.9, PW = 7, PY = .55, PH = 1.65;
const REG = 'N0152C';   // a leading zero is never issued, so this is nobody's aircraft
function seams(c, X, Y, k) {
  c.strokeStyle = 'rgba(60,64,70,.55)'; c.lineWidth = 2;
  const vline = (z, a = .5, b = 2.3) => { c.beginPath(); c.moveTo(X(z), Y(a)); c.lineTo(X(z), Y(b)); c.stroke(); };
  const rivets = (z0, y0, z1, y1, d = .028) => {
    const L = hypot(z1 - z0, y1 - y0), n = L / d | 0;
    for (let i = 0; i <= n; i++) {
      const x = X(lerp(z0, z1, i / n)), y = Y(lerp(y0, y1, i / n));
      c.fillStyle = 'rgba(70,72,76,.42)'; c.beginPath(); c.arc(x, y, 2, 0, 7); c.fill();
      c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.arc(x - .7, y - .8, .9, 0, 7); c.fill();
    }
  };
  for (const z of [0, 2.32, 3.2, 4.1, 4.95]) { vline(z); rivets(z + .018, .55, z + .018, 2.2); rivets(z - .018, .55, z - .018, 2.2); }
  for (const z of [.2, 2.75, 3.65, 4.55, 5.35]) rivets(z, .55, z, 2.2);
  rivets(2.3, 1.36, 5.7, 1.36); rivets(2.35, .95, 5.7, 1.27); rivets(.05, .77, 2.3, .77);
  for (const z of [-.62, -.5, -.36, -.22, -.08]) for (const y of [1.13, 1.19]) { // cowl fasteners
    c.fillStyle = '#8b8f94'; c.beginPath(); c.arc(X(z), Y(y), 5, 0, 7); c.fill();
    c.strokeStyle = '#33363a'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(X(z) - 3, Y(y) - 3); c.lineTo(X(z) + 3, Y(y) + 3); c.stroke();
  }
}
function paintSide(right) {
  return canvas(4096, 968, (c, W, H) => {
    const k = W / PW, X = z => right ? W - (z - PZ) * k : (z - PZ) * k, Y = y => H - (y - PY) / PH * H;
    c.fillStyle = '#f4f3ee'; c.fillRect(0, 0, W, H);
    const band = (col, top, bot) => {
      c.fillStyle = col; c.beginPath();
      for (let i = 0; i <= 200; i++) { const z = lerp(-.9, 6.1, i / 200); c.lineTo(X(z), Y(top(z))); }
      for (let i = 200; i >= 0; i--) { const z = lerp(-.9, 6.1, i / 200); c.lineTo(X(z), Y(bot(z))); }
      c.fill();
    };
    // 1978-style sweep: level along the cabin, climbing into the fin
    const t = curve([[-.9, 1.13], [0, 1.155], [2.4, 1.17], [4.2, 1.27], [5.2, 1.47], [6.1, 1.85]]), b = curve([[-.9, 1.0], [0, .99], [2.4, 1.01], [4.2, 1.11], [5.2, 1.22], [6.1, 1.33]]);
    band('#9e1b22', t, b); band('#d99a21', z => b(z) - .014, z => b(z) - .05); band('#4a1518', z => b(z) - .064, z => b(z) - .1);
    seams(c, X, Y, k);
    c.fillStyle = '#3d1214'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = `700 ${.2 * k * 1.35}px "Arial Narrow",Arial,sans-serif`;
    c.save(); c.translate(X(3.55), Y(1.375)); c.rotate(right ? .055 : -.0); c.rotate(right ? -.055 : 0); c.scale(1, .82); c.fillText(REG, 0, 0); c.restore();
    c.font = `italic 700 ${.075 * k}px Arial,sans-serif`; c.fillText('152', X(.24), Y(1.29));
    // static port, baggage of small placards
    c.font = `${.014 * k * 1.4}px Arial`; c.fillText('STATIC PORT  KEEP CLEAR', X(.2), Y(.905));
    c.fillStyle = '#9a9da1'; c.beginPath(); c.arc(X(.2), Y(.945), 9, 0, 7); c.fill(); c.fillStyle = '#222'; c.beginPath(); c.arc(X(.2), Y(.945), 3, 0, 7); c.fill();
  });
}
const uvSide = right => (x, y, z) => { const u = (z - PZ) / PW; return [right ? 1 - u : u, (y - PY) / PH]; };

// ---- opening masks in the cabin zone, shared by skin, doors, glass and trim
const MZ = -.2, MW = 3.4, MY = .5, MH = 1.8;
const uvMask = (x, y, z) => [(z - MZ) / MW, (y - MY) / MH];
const OPEN = {
  shield: [[.232, 2.6], [.232, 1.452], [.33, 1.50], [.457, 1.518], [.695, 1.96], [.695, 2.6]],   // the sill is level with the glareshield, so nobody looks in under it
  door: [[.47, .80], [.47, 1.45], [.755, 1.935], [1.45, 1.935], [1.51, 1.45], [1.45, .80]],
  doorWin: [[.565, 1.47], [.80, 1.875], [1.385, 1.875], [1.435, 1.47]],
  rear: [[2.03, 2.6], [2.03, 2.01], [2.25, 1.915], [1.73, 1.915], [1.92, 1.505], [2.45, 1.53], [2.76, 1.60], [2.76, 2.6]],   // one piece of glass from side to side, forward under the wing, rounded towards the tail. The tongue at 2.25 carries the wing's rear fairing
};
const RAD = { shield: .02, door: .05, doorWin: .05, rear: .045 };
function mask(add, cut = []) {
  return canvas(2048, 1084, (c, W, H) => {
    const k = W / MW, fill = (name, col) => {
      c.fillStyle = col;
      if (name == 'all') return c.fillRect(0, 0, W, H);
      roundPoly(c, OPEN[name].map(([z, y]) => [(z - MZ) * k, H - (y - MY) / MH * H]), RAD[name] * k); c.fill();
    };
    c.fillStyle = '#000'; c.fillRect(0, 0, W, H);
    add.forEach(n => fill(n, '#fff')); cut.forEach(n => fill(n, '#000'));
  }, { srgb: false, channel: 1 });
}
const mSkin = mask(['all'], ['shield', 'door', 'rear']), mDoor = mask(['door'], ['doorWin']), mGlass = mask(['shield', 'rear']), mDoorWin = mask(['doorWin']);

function hull(side, z0, z1, a0, a1, nz, na, mat, off = 0, inner = false) {
  const g = surf((u, v) => { const p = section(lerp(z0, z1, u), lerp(a0, a1, v), off); p[0] *= side; return p; }, nz, na,
    { flip: (side > 0) != inner, uvf: uvSide(side > 0), uv1f: uvMask });
  return mesh(g, mat);
}
const paint = { '-1': paintSide(false), 1: paintSide(true) };
const skinMat = (side, alpha, o = {}) => new THREE.MeshPhysicalMaterial({ map: paint[side], alphaMap: alpha, alphaTest: alpha ? .5 : 0, roughness: .32, clearcoat: .7, clearcoatRoughness: .12, ...o });
const gSkin = gVinyl.clone(); gSkin.repeat.set(7 / .06, 1.65 / .06); gSkin.needsUpdate = true;
const inMat = (color, alpha, o = {}) => std(color, .9, 0, { alphaMap: alpha, alphaTest: .5, bumpMap: gSkin, bumpScale: .8, ...o });
const glassMat = alpha => new THREE.MeshPhysicalMaterial({ color: 0xdfeef0, alphaMap: alpha, alphaTest: .05, transparent: true, opacity: .2, roughness: .03, envMapIntensity: 1.6, side: THREE.DoubleSide, depthWrite: false });

const TAIL = 5.36;   // the body ends just ahead of the rudder
const doors = {}, cowlTop = new THREE.Group();
function outline(name, inset = 0) {                        // the opening's edge in (z, y), corners rounded like the mask
  const c = new THREE.Path(), pts = OPEN[name], R = RAD[name];
  pts.forEach((p, i) => {
    const o = pts[(i + pts.length - 1) % pts.length], q = pts[(i + 1) % pts.length];
    const la = hypot(o[0] - p[0], o[1] - p[1]), lb = hypot(q[0] - p[0], q[1] - p[1]);
    const a = [lerp(p[0], o[0], R / la), lerp(p[1], o[1], R / la)], b = [lerp(p[0], q[0], R / lb), lerp(p[1], q[1], R / lb)];
    if (!i) c.moveTo(...a); else c.lineTo(...a);
    c.quadraticCurveTo(p[0], p[1], b[0], b[1]);
  });
  c.closePath();
  const e = c.getSpacedPoints(400).slice(0, -1); if (!inset) return e;
  const k = inset * sign(THREE.ShapeUtils.area(e));
  return e.map((p, i) => { const a = e.at(i - 1), b = e[(i + 1) % e.length], l = hypot(b.x - a.x, b.y - a.y); return new THREE.Vector2(p.x - (b.y - a.y) / l * k, p.y + (b.x - a.x) / l * k); });
}
const rim = (name, side, off, inset) => outline(name, inset).map(p => [side * halfWidth(p.x, p.y, off), p.y, p.x]);
function reveal(A, B, mat) {                               // a band between two closed edges: the thickness of a wall or a frame
  const n = 300, P = [], I = []; for (const E of [A, B]) for (const q of new THREE.CatmullRomCurve3(E.map(q => V(...q)), true).getSpacedPoints(n)) P.push(q.x, q.y, q.z);
  for (let i = 0; i < n; i++) I.push(i, i + 1, i + n + 1, i + 1, i + n + 2, i + n + 1);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return mesh(g, mat);
}
function seal(name, side, r, mat, off = 0) {               // rubber or trim bead round an opening in one side
  return mesh(tube(outline(name).filter((p, i) => i % 3 == 0).map(p => [side * halfWidth(p.x, p.y, off), p.y, p.x]), r, 220, true, 6), mat);
}
const angAt = (z, y, off = 0) => { let lo = 0, hi = PI / 2; for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; section(z, m, off)[1] < y ? lo = m : hi = m; } return lo; };
function wrapRim(name, off = 0) {                          // the closed edge of an opening that wraps over the top, left to right
  const pts = OPEN[name], z0 = pts[0][0], z1 = pts.at(-1)[0], lim = z => min(cTop(z) - off - .004, max(section(z, .95, off)[1], (z < (z0 + z1) / 2 ? pts[1][1] : pts.at(-2)[1]) + RAD[name] + .003));
  let half = outline(name).filter(p => p.y < (min(abs(p.x - z0), abs(p.x - z1)) < 1e-4 ? lim(p.x) : cTop(p.x) - off)).map(p => [halfWidth(p.x, p.y, off), p.y, p.x]);
  if (half[0][2] > half[half.length - 1][2]) half.reverse();
  const crest = z => { const y = lim(z), a0 = angAt(z, y, off), out = []; for (let i = 1; i <= 24; i++) out.push(section(z, lerp(a0, PI / 2, i / 24), off)); return out; };
  half = [...crest(z0).reverse(), ...half.filter((p, i) => i % 3 == 0), ...crest(z1)];
  const other = half.slice(1, -1).reverse().map(p => [-p[0], p[1], p[2]]);
  return [...half, ...other];
}
const wrapSeal = (name, r, mat, off) => mesh(tube(wrapRim(name, off), r, 480, true, 8), mat);

for (const s of [-1, 1]) {
  const H = PI / 2;
  air.add(hull(s, 0, TAIL, -H, H, 260, 72, skinMat(s, mSkin)));
  air.add(hull(s, .03, 2.96, -H, H, 130, 60, inMat(0xcfc4ac, mSkin), .022, true));
  air.add(hull(s, .2, 2.92, -.2, H, 130, 50, glassMat(mGlass), .008));
  air.add(hull(s, -.66, -.004, -H, 0, 30, 30, skinMat(s, null, { side: THREE.DoubleSide })));
  cowlTop.add(hull(s, -.66, -.004, 0, H, 30, 30, skinMat(s, null, { side: THREE.DoubleSide })));
  air.add(seal('door', s, .0035, M.rubber, .002), seal('door', s, .011, M.vinyl, .032), reveal(rim('door', s, .001), rim('door', s, .032), M.vinyl));

  // door assembly, pivoted on its front edge
  const hx = s * halfWidth(.47, 1.1), D = at(group(), hx, 0, .47), inn = at(group(), -hx, 0, -.47);
  D.add(inn); air.add(D); D.userData.dyn = inn.userData.dyn = true; inn.userData.ctl = 'door' + (s < 0 ? 'L' : 'R');
  inn.add(hull(s, .44, 1.54, -.9, 1.25, 60, 60, skinMat(s, mDoor)), hull(s, .44, 1.54, -.9, 1.25, 60, 60, inMat(0xb8a88c, mDoor), .028, true));
  inn.add(seal('doorWin', s, .006, M.blackMatte), seal('doorWin', s, .010, M.vinyl, .034), reveal(rim('doorWin', s, 0), rim('doorWin', s, .034), M.vinyl), reveal(rim('door', s, .001, .003), rim('door', s, .028, .003), M.vinyl));
  const wy = 1.87, wx = s * halfWidth(1.1, wy), W = at(group(), wx, wy, 0), wi = at(group(), -wx, -wy, 0);
  W.add(wi); inn.add(W); W.userData.dyn = true;
  wi.add(hull(s, .5, 1.5, .1, 1.25, 40, 40, glassMat(mDoorWin), .008));
  // its own frame, a square section all round, then the latch: a lever on the lower frame that turns down into a catch on the door
  const frM = std(0xe2dfd4, .45, 0, { side: THREE.DoubleSide }), fr = [[.007, .0075], [.007, .022], [.023, .022], [.023, .0075]].map(q => rim('doorWin', s, ...q)); fr.forEach((e, i) => wi.add(reveal(e, fr[(i + 1) % 4], frM)));
  const lx = halfWidth(1, 1.484, .023), lever = at(group(mesh(cylX(.008, .008), M.chrome, -s * .029, 0, 0), mesh(rbox(.006, .046, .013, .0025), M.chrome, -s * .031, -.018, 0)), 0, 0, 0),
    latch = at(group(mesh(rbox(.004, .013, .044, .0015), M.chrome, -s * .001, 0, 0), mesh(cylX(.0055, .028), M.chrome, -s * .014, 0, 0), lever), s * lx, 1.484, 1.0); wi.add(latch); lever.userData.dyn = true;
  inn.add(mesh(rbox(.022, .010, .030, .002), M.chrome, s * (halfWidth(1, 1.448, .028) - .009), 1.448, 1.0));
  // friction stay between the door and the window's front edge
  const g0 = V(s * halfWidth(.715, 1.70, .03), 1.70, .715), w0 = V(s * halfWidth(.665, 1.60, .021), 1.60, .665), stay = at(group(mesh(cyl(.0028, 1, 10).translate(0, .5, 0), M.steel)), ...g0), w1 = V(0, 0, 0); stay.userData.dyn = true; inn.add(stay);
  const side = s < 0 ? 'L' : 'R';
  // outside handle, inside handle, armrest, pull strap, map pocket, hinges, placard
  const ox = s * (halfWidth(1.42, 1.3) + .008);
  inn.add(mesh(rbox(.014, .03, .11, .006), M.chrome, ox, 1.30, 1.40), mesh(cylX(.012, .01), M.chrome, ox, 1.24, 1.42));
  const ix = s * (halfWidth(1.3, 1.25) - .039), handle = at(group(mesh(cylX(.016, .02), M.chrome), mesh(rbox(.012, .022, .12, .005), M.chrome, -s * .012, 0, -.05)), ix, 1.27, 1.36);
  inn.add(handle, mesh(rbox(.045, .035, .34, .014), M.vinyl, s * (halfWidth(1.1, 1.15) - .05), 1.13, 1.08));
  inn.add(mesh(rbox(.02, .15, .42, .008), M.cloth, s * (halfWidth(1, .95) - .043), .95, 1.0));
  inn.add(mesh(rbox(.016, .11, .60, .006), M.cloth, s * (halfWidth(1, 1.35) - .036), 1.36, .98));
  for (const y of [.95, 1.33]) inn.add(mesh(cyl(.008, .07), M.white, s * (halfWidth(.47, y) + .004), y, .465));
  doors[side] = D;
  bind('door' + side, handle, v => { D.rotation.y = s * 1.05 * v; handle.rotation.x = -.9 * min(1, v * 4) * (v < 1 ? 1 : 0); });
  parts['door' + side].out = [inn];                         // from outside the whole door is the button
  bind('win' + side, latch, v => {
    lever.rotation.x = -PI / 2 * min(1, v * 5); W.rotation.z = s * 1.1 * max(0, v - .2) / .8;                // the lever first, then the window
    w1.copy(w0).sub(W.position).applyQuaternion(W.quaternion).add(W.position).sub(stay.position); stay.scale.y = w1.length(); stay.quaternion.setFromUnitVectors(V(0, 1, 0), w1.normalize());
  });
}
air.add(cowlTop);

// windshield and rear window frames, A-posts
const rearIn = wrapRim('rear').map(([x, y, z]) => { const l = hypot(x, y - 1.4); return [x - .03 * x / l, y - .03 * (y - 1.4) / l, z]; });   // the inner trim, 3 cm into the cabin
air.add(wrapSeal('shield', .0105, M.blackMatte), wrapSeal('rear', .008, M.blackMatte), mesh(tube(rearIn, .011, 480, true, 8), M.vinyl), reveal(wrapRim('rear'), rearIn, M.vinyl), wrapSeal('shield', .009, M.vinyl, .026), reveal(wrapRim('shield'), wrapRim('shield', .026), M.vinyl));
for (const s of [-1, 1]) {
  const post = []; for (let i = 0; i <= 14; i++) { const t = i / 14, z = lerp(.47, .70, t), y = lerp(1.525, 1.95, t); post.push([s * halfWidth(z, y), y, z]); }
  air.add(mesh(tube(post.map(p => [p[0] * .955, p[1], p[2] + .02]), .017, 30), M.vinyl));
}

// ---- nose bowl: painted by front projection, inlets are real holes
{
  const tex = canvas(1024, 1024, (c, W, H) => {
    const X = x => (x + .45) / .9 * W, Y = y => H - (y - .7) / .9 * H, R = (x, y, w, h, r) => { c.beginPath(); c.roundRect(X(x - w / 2), Y(y + h / 2), w / .9 * W, h / .9 * H, r / .9 * W); };
    c.fillStyle = '#f4f3ee'; c.fillRect(0, 0, W, H);
    const bar = (col, a, b) => { c.fillStyle = col; c.fillRect(0, Y(a), W, Y(b) - Y(a)); };
    bar('#9e1b22', 1.132, 1.0); bar('#d99a21', .986, .95); bar('#4a1518', .936, .9);
    c.strokeStyle = '#777'; c.lineWidth = 3;
    c.globalCompositeOperation = 'source-over';
    const holes = [[-.255, 1.215, .155, .125, .045], [.255, 1.215, .155, .125, .045], [-.02, .955, .27, .095, .035], [.215, .985, .10, .075, .012]];
    for (const h of holes) { R(...h); c.globalCompositeOperation = 'destination-out'; c.fill(); c.globalCompositeOperation = 'source-over'; R(...h); c.stroke(); }
  });
  const g = surf((u, v) => {
    const th = v * 2 * PI, a = th > PI ? th - 2 * PI : th, q = section(-.66, abs(a) > PI / 2 ? sign(a) * (PI - abs(a)) : a), x = abs(a) > PI / 2 ? -q[0] : q[0];
    const p = u * PI / 2, k = 1 - pow(max(0, cos(p)), .8);
    return [lerp(x, .15 * cos(th), k), lerp(q[1], 1.18 + .15 * sin(th), k), -.66 - .215 * pow(sin(p), .72)];
  }, 40, 96, { flip: false, uvf: (x, y) => [(x + .45) / .9, (y - .7) / .9] });
  air.add(mesh(g, new THREE.MeshPhysicalMaterial({ map: tex, alphaTest: .5, roughness: .32, clearcoat: .7, side: THREE.DoubleSide })));
  // dark baffling behind the inlets, wire-mesh air filter
  air.add(mesh(rbox(.68, .14, .02, .01), M.blackMatte, 0, 1.05, -.76), mesh(rbox(.11, .09, .05, .006), std(0x6a5a3a, 1), .215, .985, -.79));
  for (const s of [-1, 1]) air.add(mesh(new THREE.BoxGeometry(.004, .18, .05), M.blackMatte, s * .335, 1.19, -.74));
}
// Body made of superellipse sections: top, bot, wid, mid = heights, half width and height of the widest line along z, nT and nB = how square it is above and below that line.
// sec: point at an angle, half: half width at a height, ang: angle at a height, off = that far inside the skin
function hullOf({ top, bot, wid, mid, nT, nB, z0: zA, z1: zB, uv }) {
  const H = PI / 2;
  const sec = (z, th, off = 0) => { const w = wid(z) - off, c = mid(z), h = (th > 0 ? top(z) - c : c - bot(z)) - off, n = (th > 0 ? nT : nB)(z), C = cos(th), N = sin(th), r = pow(pow(abs(C) / w, n) + pow(abs(N) / h, n), -1 / n); return [max(0, r * C), c + r * N, z]; };
  const half = (z, y, off = 0) => { const c = mid(z), h = (y > c ? top(z) - c : c - bot(z)) - off, n = (y > c ? nT : nB)(z); return (wid(z) - off) * pow(max(0, 1 - pow(abs(y - c) / h, n)), 1 / n); };
  const ang = (z, y) => { let a = -H, b = H; for (let i = 0; i < 26; i++) { const m = (a + b) / 2; sec(z, m)[1] < y ? a = m : b = m; } return a; };
  const both = u => u - .93 * sin(2 * PI * u) / (2 * PI);
  // patch of skin between two stations and two angles; zs and as may be functions of the other parameter, e > 1 crowds the stations toward za, e = 0 toward both ends
  const patch = (s, za, zb, aa, ab, nz, na, m, off = 0, inner = false, e = 1) => {
    const g = (f, t) => typeof f == 'function' ? f(t) : f, at2 = (u, v) => { const z = lerp(g(za, v), g(zb, v), e ? pow(u, e) : both(u)); return [z, lerp(g(aa, z), g(ab, z), v)]; };
    const o = mesh(surf((u, v) => { const p = sec(...at2(u, v), off); return [s * p[0], p[1], p[2]]; }, nz, na, { flip: (s > 0) != inner, uvf: uv(s, m) }), m), N = o.geometry.attributes.normal, d = .002;
    // normals from the body itself: where the canopy edge runs along a section, the grid's own two directions are nearly parallel
    for (let i = 0, k = 0; i <= nz; i++) for (let j = 0; j <= na; j++, k++) { const [z0, t] = at2(i / nz, j / na), z = clamp(z0, zA + .002, zB - .002), n = V(...sec(z, t + d, off)).sub(V(...sec(z, t - d, off))).cross(V(...sec(z + d, t, off)).sub(V(...sec(z - d, t, off)))).normalize(), q = inner ? -1 : 1; N.setXYZ(k, s * n.x * q, n.y * q, n.z * q); }
    return o;
  };
  return { sec, half, ang, both, patch };
}
// propeller blade from radius r0 to R1 with chord, thickness and twist curves
const bladeGeo = (r0, R1, ch, tk, tw) => surf((u, v) => {
  const r = lerp(r0, R1, u), a = v * 2 * PI, x = cos(a) * ch(r) / 2, y = sin(a) * tk(r) / 2, t = tw(r);
  return [x * cos(t) - y * sin(t), r, x * sin(t) + y * cos(t)];
}, 40, 28, { flip: true });
// spinner and propeller
let prop = at(group(), 0, 1.18, -.93), propBlur = mesh(new THREE.RingGeometry(.12, .875, 64), new THREE.MeshBasicMaterial({ color: 0x33363a, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }), 0, 1.18, -.935);
propBlur.castShadow = false;
{
  const sp = []; for (let i = 0; i <= 24; i++) { const t = i / 24; sp.push([.148 * pow(sin(t * PI / 2), .62), lerp(-.165, .06, t)]); }
  prop.add(mesh(lathe(sp).rotateX(PI / 2), new THREE.MeshPhysicalMaterial({ color: 0xf4f3ee, roughness: .25, clearcoat: .8, side: THREE.DoubleSide })));
  prop.add(mesh(cylZ(.15, .012, 48), M.alu, 0, 0, .064), mesh(cylZ(.149, .012, 48), M.red, 0, 0, .03), mesh(cylZ(.06, .1), M.darkSteel, 0, 0, .1));
  const ch = curve([[.1, .085], [.25, .125], [.45, .145], [.7, .12], [.83, .095], [.875, .045]]), tk = curve([[.1, .045], [.25, .026], [.5, .015], [.875, .006]]), tw = curve([[.1, 1.0], [.3, .72], [.6, .42], [.875, .3]]);
  const btex = canvas(512, 128, (c, W, H) => {
    const X = r => (r - .1) / .775 * W;
    c.fillStyle = '#85898e'; c.fillRect(0, 0, W, H); c.fillStyle = '#1c1d1f'; c.fillRect(0, 0, W, H / 2);
    c.fillStyle = '#c9271f'; c.fillRect(X(.79), 0, W, H); c.fillStyle = '#eceae2'; c.fillRect(X(.74), 0, X(.79) - X(.74), H);
  });
  const blade = bladeGeo(.1, .875, ch, tk, tw);
  for (const k of [0, 1]) { const b = mesh(blade, new THREE.MeshStandardMaterial({ map: btex, roughness: .45, metalness: .4, side: THREE.DoubleSide })); b.rotation.z = k * PI; prop.add(b); }
  bind('prop', prop); air.add(prop, propBlur);
}

// ---- lifting surfaces
const naca = (c, t) => 5 * t * (.2969 * sqrt(max(c, 0)) - .126 * c - .3516 * c * c + .2843 * c ** 3 - .1036 * c ** 4);
const camb = (c, m) => m ? (c < .4 ? m / .16 * (.8 * c - c * c) : m / .36 * (.2 + .8 * c - c * c)) : 0;
// st(s) -> { p:[x,y,z] leading edge, ch, t, m }; chord runs +Z, thickness along `up`
function foil(st, c0, c1, mat, { up = [0, 1, 0], ns = 24, nc = 48, flip = false, uvf, tuck = 0, nose: nl = .05 } = {}) {   // tuck: upper skin sits lower ahead of this chord point, to slide in under a lip
  const pt = (s, c, sgn) => {
    const q = st(s), nose = c0 > 0 ? sqrt(clamp((c - c0) / nl)) : 1, y = (camb(c, q.m) + sgn * max(naca(c, q.t), .0012) * nose) * q.ch;
    if (tuck && sgn > 0) return [q.p[0], q.p[1] + y - .009 * (1 - smooth(tuck - .015, tuck, c)), q.p[2] + c * q.ch];
    return [q.p[0] + up[0] * y + (q.cut ?? 0) * (c - c0), q.p[1] + up[1] * y, q.p[2] + c * q.ch];   // cut: slanted inner edge
  };
  const skin = (s, v) => { const a = 2 * v - 1; return pt(s, c0 + (c1 - c0) * a * a, a < 0 ? 1 : -1); };
  const cap = (s) => (u, v) => { const c = c0 + (c1 - c0) * u, a = pt(s, c, 1), b = pt(s, c, -1); return a.map((p, i) => lerp(p, b[i], v)); };
  const back = (u, v) => { const a = pt(u, c1, 1), b = pt(u, c1, -1); return a.map((p, i) => lerp(p, b[i], v)); };
  const m2 = mat.clone(); m2.side = THREE.DoubleSide; m2.bumpMap = null;
  return group(mesh(surf(skin, ns, nc, { flip, uvf }), mat), mesh(surf(cap(0), 24, 1, { uvf }), m2), mesh(surf(cap(1), 24, 1, { uvf }), m2), mesh(surf(back, 4, 1, { uvf }), m2));
}
// wraps an object so it rotates about a hinge line
function hinge(obj, o, axis) {
  const g = group(obj); g.userData.dyn = true; obj.position.set(-o[0], -o[1], -o[2]); g.position.set(...o);
  const ax = V(...axis).normalize(); g.turn = a => g.quaternion.setFromAxisAngle(ax, a);
  return g;
}
// Slotted flap between span stations a and b: the wing's top skin runs back over it as a lip, and on its way down the flap's round nose slides
// back just below that lip, so the slot stays narrow and even. `at` = wing section at x, `arms` = stations of the tracks and the arms that hang the flap from them.
function slotFlap(a, b, at, wmat, fmat, { uvf, lip, aft, down, full, arms }) {
  const HC = .775, st = t => at(lerp(a, b, t)), mid = x => { const q = at(x); return [x, q.p[1] + camb(HC, q.m) * q.ch, q.p[2] + HC * q.ch]; }, both = wmat.clone(); both.side = THREE.DoubleSide;
  const top = mesh(surf((u, v) => { const q = st(u), k = 2 * v - 1, c = lerp(lip, .735, abs(k)); return [q.p[0], q.p[1] + (camb(c, q.m) + naca(c, q.t)) * q.ch + (k < 0 ? .0008 : -.006), q.p[2] + c * q.ch]; }, 30, 16, { uvf, flip: true }), both);
  const body = group(foil(st, .742, 1, fmat, { uvf, ns: 80, tuck: lip })), fixed = group(top), P = mid(a), E = mid(b);
  for (const x of arms) { const [, y, z] = mid(x), h = naca(HC, at(x).t) * at(x).ch; body.add(mesh(rbox(.012, .05, .20, .008), M.white, x + .010, y - h * .75, z - .035), mesh(cylX(.011, .034, 14), M.steel, x + .004, y - h * .8, z - .10)); fixed.add(mesh(rbox(.010, .062, .22, .01), M.white, x - .004, y - h - .008, z - .045)); }
  const f = hinge(body, P, E.map((v, i) => v - P[i])), p0 = f.position.clone();
  f.set = deg => { const k = deg / full; f.turn(deg * RD); f.position.set(p0.x, p0.y - down * k, p0.z + aft * k * (2 - k)); };   // mostly back at first, mostly down later
  return { fixed, f };
}
const INLET = [.034, .012];   // half its width, and how far back from the leading edge it reaches
const wingTex = canvas(4096, 1400, (c, W, H) => {
  const X = x => x / 5.2 * W, Z = z => (z - .6) / 1.8 * H;
  c.fillStyle = '#f4f3ee'; c.fillRect(0, 0, W, H);
  const sl = (a, b, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(X(a), 0); c.lineTo(X(b), 0); c.lineTo(X(b + .25), H); c.lineTo(X(a + .25), H); c.fill(); };
  sl(4.22, 4.62, '#9e1b22'); sl(4.65, 4.71, '#d99a21'); sl(4.74, 4.80, '#4a1518');
  const dots = (x0, z0, x1, z1, d = .03) => { const n = hypot(x1 - x0, z1 - z0) / d | 0; for (let i = 0; i <= n; i++) { const x = X(lerp(x0, x1, i / n)), z = Z(lerp(z0, z1, i / n)); c.fillStyle = 'rgba(70,72,76,.4)'; c.beginPath(); c.arc(x, z, 2, 0, 7); c.fill(); c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(x - 1.4, z - 1.6, 1.4, 1.4); } };
  for (let x = .6; x < 4.8; x += .33) dots(x, .7, x, 1.95);
  dots(.55, 1.09, 4.85, 1.12); dots(.55, 1.84, 2.55, 1.84); dots(2.55, 1.84, 4.85, 1.62); dots(.55, .78, 4.85, .84);
  c.strokeStyle = 'rgba(60,64,70,.5)'; c.lineWidth = 2.5;
  for (const x of [.56, 1.62, 2.55, 3.7, 4.85]) { c.beginPath(); c.moveTo(X(x), 0); c.lineTo(X(x), H); c.stroke(); }
  c.strokeRect(X(.75), Z(1.09), X(.87), Z(1.55) - Z(1.09) + 50);
  c.globalCompositeOperation = 'destination-out'; c.beginPath(); c.roundRect(X(.72 - INLET[0]), 0, 2 * INLET[0] * W / 5.2, Z(.68 + INLET[1]), 4); c.fill();   // cabin air inlet, a hole round the leading edge
});
const bead = canvas(64, 4, (c, W) => { const g = c.createLinearGradient(0, 0, W, 0); g.addColorStop(0, '#000'); g.addColorStop(.35, '#000'); g.addColorStop(.6, '#fff'); g.addColorStop(.85, '#000'); g.addColorStop(1, '#000'); c.fillStyle = g; c.fillRect(0, 0, 64, 4); }, { srgb: false });
bead.wrapS = bead.wrapT = THREE.RepeatWrapping;
const beaded = (map, n) => { const b = bead.clone(); b.repeat.set(n, 1); b.needsUpdate = true; return new THREE.MeshPhysicalMaterial({ map, color: map ? 0xffffff : 0xf4f3ee, bumpMap: b, bumpScale: 2.2, roughness: .34, clearcoat: .5 }); };
const wingMat = new THREE.MeshPhysicalMaterial({ map: wingTex, alphaTest: .5, roughness: .32, clearcoat: .7, clearcoatRoughness: .12 });
const uvWing = (x, y, z) => [x / 5.2, 1 - (z - .6) / 1.8];
const wingAt = x => {
  const k = clamp((x - 2.55) / 2.3);
  return { p: [x, 2.03 + .0175 * x, .68 + .12 * k], ch: lerp(1.63, 1.12, k), t: .12, m: .02 };
};
const span = (a, b) => s => wingAt(lerp(a, b, s));
const surfaces = { flaps: [], ailL: null, ailR: null };
const wings = {};
let lamps = {};      // light id -> [{ mat, colour, light?, sprite? }]
function lamp(id, parent, geo, x, y, z, color, power, size, lens = color) {
  const mat = std(lens, .1, 0, { emissive: color, emissiveIntensity: 0, transparent: true, opacity: .9 }), m = mesh(geo, mat, x, y, z); parent.add(m);
  const light = power ? new THREE.PointLight(color, 0, 9, 1.6) : null; if (light) { light.position.set(x, y, z); parent.add(light); }
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color, ...GLOW, depthWrite: false, transparent: true, opacity: 0 })); sp.scale.setScalar(size); sp.position.set(x, y, z); parent.add(sp);
  (lamps[id] ??= []).push({ mat, light, sp, power });
  return m;
}
const glowTex = canvas(128, 128, c => { const g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.12, 'rgba(255,255,255,.7)'); g.addColorStop(.4, 'rgba(255,255,255,.14)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); });

// ---- wing root: the wing lies across the roof as far as the rear window. Under it runs a slim fillet; the trailing edge ends free beside the glass
const wingY = (x, z, k) => { const q = wingAt(x), c = clamp((z - q.p[2]) / q.ch); return q.p[1] + q.ch * (camb(c, q.m) + k * naca(c, q.t)); };   // k = 1 upper skin, -1 lower skin
for (const s of [-1, 1]) air.add(mesh(surf((u, v) => {
  const z = lerp(.69, 1.99, u), r = .024 * smooth(.66, .76, z) * (1 - smooth(1.8, 1.99, z)) + .001, y = wingY(0, z, -1) + .004, a = v * PI / 2;
  return [s * (halfWidth(z, y - r) - .002 + r * (1 - cos(a))), y - r * (1 - sin(a)), z];
}, 90, 14, { flip: s < 0 }), M.white));
{ // the roof behind the wing: it runs down to the front frame of the rear window and, on both sides, flares out into the wing's trailing edge, so no notch is left between wing and body
  const rim2 = wrapRim('rear', -.002), tip = rim2.findIndex((p, i) => p[2] > 2.1 && rim2[i + 1][2] < p[2] - 1e-5), front = new THREE.CatmullRomCurve3(rim2.slice(0, tip + 1).map(p => V(...p))), end = front.getPoint(1);
  const zb = .68 + .70 * 1.63, XF = .56, UF = .72, herm = (a, ta, b, tb, t) => { const q = t * t, c = q * t; return (2 * c - 3 * q + 1) * a + (c - 2 * q + t) * ta + (3 * q - 2 * c) * b + (c - q) * tb; };
  const under = (u, v) => { const zA = lerp(1.72, 2.31, u), zB = lerp(1.72, end.z, u), k = smooth(0, .35, u), y0 = lerp(wingY(0, zB, -1) - .02, lerp(1.930, end.y, smooth(.6, 1, u)), k), x0 = halfWidth(zB, y0) - .001, y1 = wingY(XF, zA, -1);
    return [herm(x0, .7 * (XF - x0), XF, 1.2 * (XF - x0), v), herm(y0, 1.3 * (y1 - y0), y1, 0, v), lerp(zB, zA, v)]; };
  const edge = u => u < UF ? front.getPoint(u / UF).toArray() : under(1, (u - UF) / (1 - UF));
  const roofAt = (x, z) => { let lo = 0, hi = PI / 2; for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; section(z, m, -.002)[0] > x ? lo = m : hi = m; } return section(z, lo, -.002)[1]; };   // the body's own skin below, never let it through
  const over = (u, v) => {   // lines fan out from the wing towards the window's corner, so the skin slopes down to it instead of dropping
    const E = edge(u), x = XF * lerp(sin(u * PI / 2), 1, u ** 3), D = E[2] - zb, y0 = wingY(x, zb, 1), s0 = (y0 - wingY(x, zb - .02, 1)) / .02, dy = lerp(-.42 * D, E[1] - y0, smooth(.1, .8, u)), z = lerp(zb, E[2], v), X = herm(x, 0, E[0], E[0] - x, v);
    return [X, max(herm(y0, s0 * D, E[1], dy, v), roofAt(X, z)), z]; };
  for (const s of [-1, 1]) { const side = f => (u, v) => { const p = f(u, v); return [s * p[0], p[1], p[2]]; }, m = M.white.clone(); m.side = THREE.DoubleSide; air.add(mesh(surf(side(over), 90, 20, { flip: s > 0 }), m), mesh(surf(side(under), 40, 20, { flip: s < 0 }), m)); }
}
for (const s of [-1, 1]) {
  const w = group(), side = s < 0 ? 'L' : 'R'; w.scale.x = s; air.add(w); wings[side] = w;
  const o = { uvf: uvWing };
  w.add(foil(span(0, .575), 0, .70, wingMat, { ...o, nc: 64 }), foil(span(.575, 4.85), 0, .74, wingMat, { ...o, ns: 60, nc: 64 }), foil(span(.555, .575), .70, 1, wingMat, { ...o, ns: 2 }), foil(span(4.71, 4.85), .74, 1, wingMat, o));
  const hingeOf = (a, b, c, dy) => { const p = wingAt(a), q = wingAt(b), P = [p.p[0], p.p[1] + dy, p.p[2] + c * p.ch], Q = [q.p[0], q.p[1] + dy, q.p[2] + c * q.ch]; return [P, Q.map((v, i) => v - P[i])]; };
  const { fixed, f: flap } = slotFlap(.585, 2.535, wingAt, wingMat, beaded(wingTex, 70), { ...o, lip: .84, aft: .085, down: .038, full: 30, arms: [.82, 1.62, 2.35] });
  const ail = hinge(foil(span(2.56, 4.70), .745, 1, beaded(wingTex, 70), { ...o, ns: 80 }), ...hingeOf(2.56, 4.70, .775, .01));
  w.add(fixed, flap, ail); surfaces.flaps.push(flap); surfaces['ail' + side] = ail;
  for (const x of [2.9, 3.7, 4.5]) { const q = wingAt(x), z = q.p[2] + .745 * q.ch; w.add(mesh(rbox(.01, .03, .09, .003), M.alu, x, wingY(x, z, -1) - .005, z)); }
  // drooped conical tip
  w.add(foil(u => { const q = wingAt(4.85), k = sqrt(max(.03, 1 - (u * .97) ** 2)); return { p: [4.85 + .23 * u, q.p[1] - .055 * u * u, q.p[2] + (1 - k) * .55 * q.ch], ch: q.ch * k, t: .12 * lerp(1, .8, u), m: .02 * (1 - u) }; }, 0, 1, M.white, { ns: 24, nc: 64 }));
  const col = s < 0 ? 0xff2a1c : 0x18ff6a;
  lamp('nav', w, ball(.022).scale(.8, .8, 1.8), 5.03, 2.09, 1.12, col, 2, .5); lamp('strobe', w, ball(.02).scale(.8, 1, 1.4), 5.055, 2.075, 1.24, 0xffffff, 9, 1.6);
  // strut with fairings, tie-down ring
  const A = V(.505, .74, .54), B = V(2.33, 2.0, 1.02), strut = mesh(cyl(.022, A.distanceTo(B), 24).scale(1, 1, 2.3), M.white); strut.position.copy(A).lerp(B, .5); strut.quaternion.setFromUnitVectors(V(0, 1, 0), B.clone().sub(A).normalize()); w.add(strut);
  w.add(mesh(ball(.05).scale(.75, .8, 1.7), M.white, .525, .745, .54), mesh(ball(.06).scale(1.4, .5, 1.7), M.white, 2.33, 1.995, 1.02), mesh(ring(.018, .004, 20), M.steel, 2.2, 1.90, .985));
  // fuel cap and filler placard
  const y = wingY(1.3, 1.09, 1), cap = group(mesh(cyl(.042, .012, 32), M.alu, 0, .006, 0), mesh(rbox(.062, .012, .012, .003), M.redPlastic, 0, .016, 0));
  w.add(at(group(mesh(cyl(.05, .008, 32), M.darkSteel, 0, -.002, 0), cap), 1.3, y, 1.09, -(wingY(1.3, 1.14, 1) - wingY(1.3, 1.04, 1)) / .1, 0, .0175));   // lies flat on the skin
  const pl = label('FUEL 100LL / 100\nCAP. 13 U.S. GAL.', .024, { bg: '#f4f3ee', fg: '#a01818' }), { width: pw, height: ph } = pl.geometry.parameters;   // follows the curved skin, or the skin would hide half of it
  pl.geometry = surf((u, v) => { const x = 1.3 + s * (u - .5) * pw, z = 1.21 + (.5 - v) * ph; return [x, wingY(x, z, 1) + .0015, z]; }, 8, 8, { flip: s < 0 }); w.add(pl);
  bind('cap' + side, cap, v => { cap.position.y = .10 * sin(min(1, v) * PI) + .004 * v; cap.position.x = .14 * v; cap.rotation.y = 3 * v; });
  // cabin air inlet: the duct behind the hole in the leading edge, and its lip. Whip antenna on top
  const lip = rrect(2, 2, .25).getSpacedPoints(64).slice(0, -1).map(p => { const z = .68 + INLET[1] * p.y * p.y; return [.72 + INLET[0] * p.x, wingY(.72, z, sign(p.y) || 1), z]; }), duct = lip.map(p => [p[0], p[1], .78]), dark = std(0x0b0b0c, 1, 0, { side: THREE.DoubleSide });
  w.add(mesh(tube(lip, .003, 120, true, 8), M.white), reveal(lip, duct, dark), mesh(rbox(.08, .07, .004, .001), dark, .72, 2.043, .775));
  w.add(rod([.28, 2.15, 1.25], [.31, 2.62, 1.52], .0035, M.black, .0015), mesh(cyl(.014, .02), M.white, .28, 2.155, 1.25));
}
{ // left wing only: pitot, stall warning inlet, fuel vent (mirrored group, so +x is outboard)
  const w = wings.L, x = 2.55, y = 1.965;
  w.add(mesh(rbox(.02, .16, .05, .008), M.white, x, y - .035, .95), rod([x, y - .105, .98], [x, y - .105, .73], .009, M.alu), rod([x, y - .105, .73], [x, y - .105, .70], .006, M.darkSteel));
  const cover = group(mesh(rbox(.035, .035, .2, .012), M.redPlastic, x, y - .105, .80), mesh(rbox(.05, .26, .003, .001), M.redPlastic, x, y - .25, .86)); w.add(cover);
  const t = label('REMOVE BEFORE FLIGHT', .022, { fg: '#fff' }); at(t, x, y - .25, .8575, 0, PI, PI / 2); t.scale.y = -1; cover.add(t);
  bind('pitotCover', cover, v => { cover.position.set(0, -.5 * (1 - v), -.25 * (1 - v)); cover.visible = v > .02; });
  for (const m of w.children.slice(-4, -1)) bind('pitotCover', m);   // clicking the bare tube fits the cover
  w.add(mesh(rbox(.05, .012, .006, .002), M.black, 1.75, 2.035, .682));
  w.add(mesh(tube([[2.28, 2.01, 1.13], [2.28, 1.93, 1.135], [2.28, 1.905, 1.15], [2.28, 1.90, 1.19]], .005, 12), M.alu));
}

// tail
const tailTex = canvas(1024, 1024, (c, W, H) => {
  const X = z => (z - 4.2) / 2.2 * W, Y = y => H - (y - 1) / 1.7 * H, st = (col, a, b) => { c.fillStyle = col; c.beginPath(); c.moveTo(X(4.2), Y(a - .32)); c.quadraticCurveTo(X(5.4), Y(a + .02), X(6.4), Y(a + .75)); c.lineTo(X(6.4), Y(b + .75)); c.quadraticCurveTo(X(5.4), Y(b + .02), X(4.2), Y(b - .32)); c.fill(); };
  c.fillStyle = '#f4f3ee'; c.fillRect(0, 0, W, H);
  st('#9e1b22', 1.72, 1.35); st('#d99a21', 1.325, 1.28); st('#4a1518', 1.255, 1.205);
  c.fillStyle = 'rgba(70,72,76,.45)';
  for (const y of [1.6, 1.8, 2, 2.2, 2.4]) for (let z = 4.9; z < 6; z += .03) { c.beginPath(); c.arc(X(z), Y(y), 1.8, 0, 7); c.fill(); }
});
const tailMat = new THREE.MeshPhysicalMaterial({ map: tailTex, roughness: .32, clearcoat: .7 }), uvTail = (x, y, z) => [(z - 4.2) / 2.2, (y - 1) / 1.7];
// Swept fin and rudder. The rudder's balance horn steps forward over the hinge line near the top, with an open slot between it and the fin
const finLE = curve([[1.38, 4.0], [1.50, 4.45], [1.60, 4.88], [1.67, 5.02], [1.9, 5.214], [2.2, 5.467], [2.5, 5.721], [2.565, 5.79]]), hingeZ = y => 5.42 + .54 * (y - 1.385);
const HORN = [2.231, 2.33, 2.56], hornZ = y => y < HORN[1] ? lerp(hingeZ(HORN[0]), 5.739, (y - HORN[0]) / (HORN[1] - HORN[0])) : lerp(5.739, 5.85, (y - HORN[1]) / (HORN[2] - HORN[1]));
const rudTE = y => y < 1.215 ? lerp(5.40, 5.837, clamp((y - 1.13) / .085)) : y < 1.424 ? 5.837 : 5.837 + .389 * (y - 1.424);
const finT = (y, z) => { const l = finLE(max(1.38, y)); return max(.001, naca(clamp((z - l) / (max(5.837, rudTE(y)) - l)), 1) * lerp(.082, .05, clamp((y - 1.1) / 1.46))); };   // half the thickness of fin and rudder together
// One piece of a fin or rudder between two edges z(y), closed all round. nose: a dark half-round that turns inside the neighbour's skin, so the hinge line stays a thin even gap
function tailPiece(T, y0, y1, za, zb, mats, uvf, { nose = false, ny = 24, le = false } = {}) {
  const g = group(), end = mats[0].clone(), pt = (y, k, x) => { const z = lerp(za(y), zb(y), k); return [x * T(y, z), y, z]; }; end.side = THREE.DoubleSide;
  for (const s of [-1, 1]) g.add(mesh(surf((u, v) => pt(lerp(y0, y1, u), le ? v * v : v, s), ny, 26, { flip: s < 0, uvf: uvf && ((x, y, z) => uvf(x, y, z, s)) }), mats[s < 0 ? 0 : 1]));
  for (const y of [y0, y1]) g.add(mesh(surf((u, v) => pt(y, u, lerp(-1, 1, v)), 20, 2, { uvf: uvf && ((x, y, z) => uvf(x, y, z, 1)) }), end));
  g.add(mesh(surf((u, v) => pt(lerp(y0, y1, u), 1, lerp(-1, 1, v)), ny, 2, { uvf: uvf && ((x, y, z) => uvf(x, y, z, 1)) }), end));
  if (nose) g.add(mesh(surf((u, v) => { const y = lerp(y0, y1, u), z = za(y), r = max(.001, T(y, z) - .0015), a = v * PI; return [r * cos(a), y, z - r * sin(a)]; }, ny, 14), gapMat));
  else if (!le) g.add(mesh(surf((u, v) => pt(lerp(y0, y1, u), 0, lerp(-1, 1, v)), ny, 2, { uvf: uvf && ((x, y, z) => uvf(x, y, z, 1)) }), end));
  return g;
}
const gapMat = std(0x1c1d1f, .9, 0, { side: THREE.DoubleSide }), tm = [tailMat, tailMat];
air.add(tailPiece(finT, 1.36, HORN[0], finLE, y => hingeZ(y) - .005, tm, uvTail, { le: true, ny: 40 }), tailPiece(finT, HORN[0], HORN[1], finLE, y => hornZ(y) - .014, tm, uvTail, { le: true, ny: 6 }), tailPiece(finT, HORN[1], 2.565, finLE, y => hornZ(y) - .014, tm, uvTail, { le: true, ny: 12 }));
const RO = [0, 1.13, hingeZ(1.13)], rudder = hinge(group(tailPiece(finT, 1.13, 1.215, () => TAIL + .014, rudTE, tm, uvTail, { ny: 8 }), tailPiece(finT, 1.215, 1.36, () => TAIL + .014, rudTE, tm, uvTail, { ny: 8 }),
  tailPiece(finT, 1.36, 1.424, hingeZ, rudTE, tm, uvTail, { nose: true, ny: 4 }), tailPiece(finT, 1.424, HORN[0], hingeZ, rudTE, tm, uvTail, { nose: true }), tailPiece(finT, HORN[0], HORN[1], hornZ, rudTE, tm, uvTail, { ny: 6 }), tailPiece(finT, HORN[1], HORN[2], hornZ, rudTE, tm, uvTail, { ny: 12 })), RO, [0, 1, .54]);
air.add(rudder, mesh(surf((u, v) => { const a = (v - .5) * 2 * PI, b = abs(a) > PI / 2 ? sign(a) * (PI - abs(a)) : a, q = section(TAIL, b); return [(abs(a) > PI / 2 ? -1 : 1) * q[0] * u, lerp(1.30, q[1], u), TAIL]; }, 2, 64), gapMat));   // the body's open end
for (const y of [1.50, 1.86, 2.17]) { const z = hingeZ(y), t = finT(y, z); air.add(mesh(rbox(2 * t + .008, .05, .016, .003), gapMat, 0, y, z - .003, .495), mesh(cylX(.007, 2 * t + .016), M.steel, 0, y, z)); }   // hinge brackets
lamp('bcn', air, lathe([[.032, 0], [.03, .03], [.018, .05], [0, .055]]), 0, 2.575, 5.812, 0xff1a10, 6, 1.3); air.add(mesh(cyl(.034, .014), M.alu, 0, 2.570, 5.812));
lamp('nav', rudder, ball(.017).scale(.8, .8, 1.5), 0, 2.535 - RO[1], rudTE(2.535) - RO[2] + .006, 0xffffff, 1, .35);
const stabAt = x => ({ p: [x, 1.385, lerp(4.81, 5.02, x / 1.52)], ch: lerp(.96, .64, x / 1.52), t: .085, m: 0 }), stSpan = (a, b) => s => stabAt(lerp(a, b, s));
const elevators = [], tabs = [];
for (const s of [-1, 1]) {
  const t = group(); t.scale.x = s; air.add(t);
  const HX = 1.38, tipAt = u => { const q = stabAt(1.5), k = sqrt(max(.05, 1 - (u * .96) ** 2)); return { p: [1.5 + .045 * u, 1.385, q.p[2] + (1 - k) * .4 * q.ch], ch: q.ch * k, t: .085, m: 0 }; };   // outboard of HX the elevator's horn reaches forward
  t.add(foil(stSpan(0, HX), 0, .585, M.white, { ns: 20 }), foil(stSpan(HX, 1.5), 0, .40, M.white, { ns: 4 }), foil(tipAt, 0, .40, M.white, { ns: 10 }));
  const h0 = stabAt(.045), h1 = stabAt(1.5), O = [.045, 1.385, h0.p[2] + .61 * h0.ch], AX = [1.455, 0, h1.p[2] + .61 * h1.ch - O[2]];
  const inner = group(foil(s2 => ({ ...stabAt(lerp(.045, 1.5, s2)), cut: .42 * (1 - s2) }), .59, 1, beaded(null, 1), { ns: 40, nose: .022 }), foil(stSpan(HX + .008, 1.5), .42, .592, M.white, { ns: 4 }), foil(tipAt, .42, 1, M.white, { ns: 10 }));
  inner.children[0].children[0].material.bumpMap.repeat.set(24, 1);
  if (s > 0) { // trim tab with its pushrod, right side only
    const p0 = stabAt(.28), to = [.28, 1.385, p0.p[2] + .9 * p0.ch], tb = hinge(foil(s2 => { const q = stabAt(lerp(.28, .9, s2)); return { ...q, t: .1 }; }, .895, 1.004, M.white, { ns: 8 }), to, [1, 0, -.05]);
    inner.add(tb, rod([.5, 1.40, 5.51], [.5, 1.40, 5.69], .004, M.steel)); tabs.push(tb);
  }
  const e = hinge(inner, O, AX); t.add(e); elevators.push(e);
  const hz = x => { const q = stabAt(x); return q.p[2] + .588 * q.ch; }; t.add(rod([.02, 1.385, hz(.02)], [HX, 1.385, hz(HX)], .012, gapMat));                                        // dark hinge line, torque tube at the root
  for (const x of [.36, .84, 1.30]) t.add(mesh(rbox(.010, .024, .085, .003), M.alu, x, 1.385 - naca(.588, .085) * stabAt(x).ch - .006, hz(x)), mesh(cylX(.005, .024), M.steel, x, 1.385 - naca(.588, .085) * stabAt(x).ch - .010, hz(x) + .012));   // hinge brackets
}
air.add(mesh(ring(.022, .005, 20), M.steel, 0, cBot(5.22) - .016, 5.22, 0, PI / 2));

// ---- landing gear
// wheel fairing: a point on a teardrop, blunt nose, thickest a third back, small flat end
const spatPt = (l, w, h) => {
  const k = u => u < .36 ? sqrt(max(0, 1 - pow((.36 - u) / .36, 2.3))) : 1 - .84 * pow((u - .36) / .64, 1.75), n = 2.5;
  return (u, a, o = 1) => { const C = cos(a), N = sin(a), e = k(u) * o; return [w / 2 * e * sign(C) * pow(abs(C), 2 / n), h / 2 * e * sign(N) * pow(abs(N), 2 / n) + .018 * u * u, l * u]; };
};
const wheels = [];
function wheel(R, w) {
  const h = w / 2, t = lathe([[R * .52, -h * .72], [R * .72, -h * .98], [R * .86, -h], [R * .96, -h * .8], [R, -h * .5], [R, -h * .34], [R * .975, -h * .32], [R * .975, -h * .26], [R, -h * .24], [R, h * .24], [R * .975, h * .26], [R * .975, h * .32], [R, h * .34], [R, h * .5], [R * .96, h * .8], [R * .86, h], [R * .72, h * .98], [R * .52, h * .72]], 56).rotateZ(-PI / 2);
  const hub = lathe([[0, -h * .5], [R * .16, -h * .5], [R * .2, -h * .25], [R * .4, -h * .3], [R * .46, -h * .72], [R * .54, -h * .72], [R * .54, h * .72], [R * .46, h * .72], [R * .4, h * .3], [R * .2, h * .25], [R * .16, h * .5], [0, h * .5]], 40).rotateZ(-PI / 2);
  const g = group(mesh(t, M.rubber), mesh(hub, std(0xe4e3dd, .45, .3)));
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) g.add(mesh(cylX(R * .035, .012, 6), M.steel, s * h * .32, sin(i * PI / 3) * R * .3, cos(i * PI / 3) * R * .3));
  wheels.push(g); return g;
}
for (const s of [-1, 1]) {
  const x = s * 1.155;
  air.add(mesh(tube([[s * .30, .66, 1.18], [s * .46, .635, 1.19], [s * .8, .44, 1.215], [s * 1.045, .245, 1.23]], .026, 40, false, 16), M.white), mesh(ball(.07).scale(1.5, .7, 1.4), M.white, s * .47, .64, 1.19));
  air.add(at(wheel(.222, .155), x, .222, 1.23), mesh(cylX(.014, .16), M.steel, s * 1.09, .225, 1.23), mesh(cylX(.105, .006, 40), M.chrome, s * 1.068, .222, 1.23), mesh(rbox(.05, .075, .05, .01), M.steel, s * 1.068, .222, 1.335));
  air.add(mesh(tube([[s * 1.05, .25, 1.33], [s * .95, .34, 1.26], [s * .7, .53, 1.24], [s * .5, .64, 1.22]], .004, 30), M.black));
  const st = group(mesh(rbox(.12, .012, .09, .004), M.blackMatte), rod([0, 0, 0], [-s * .06, .09, 0], .008, M.white)); air.add(at(st, s * .72, .44, 1.21));
  // cabin step
}
const nose = at(group(), 0, 0, -.27); nose.userData.dyn = true;
{
  const w = wheel(.18, .125); w.position.y = .18; nose.add(w, mesh(cylX(.011, .19), M.steel, 0, .18, 0));
  for (const s of [-1, 1]) nose.add(rod([s * .085, .18, 0], [s * .078, .385, .012], .013, M.white));
  nose.add(mesh(rbox(.18, .035, .05, .012), M.white, 0, .395, .012), rod([0, .40, .012], [0, .60, .028], .021, M.chrome), rod([0, .56, .025], [0, .95, .055], .033, M.white));
  nose.add(rod([0, .40, .045], [0, .47, .115], .009, M.white), rod([0, .47, .115], [0, .57, .065], .009, M.white), rod([-.03, .47, .115], [.03, .47, .115], .007, M.steel));
  air.add(nose, rod([0, .93, -.215], [-.14, 1.0, -.01], .011, M.steel), rod([0, .93, -.215], [.14, 1.0, -.01], .011, M.steel));
}
const chocks = group(); for (const z of [-1, 1]) chocks.add(mesh(extrude(poly([[-.09, 0], [.09, 0], [.05, .09], [-.01, .1]]), .24).rotateY(z > 0 ? PI / 2 : -PI / 2), M.wood, -1.155 + (z > 0 ? -.12 : .12), 0, 1.23 + z * .245));
chocks.add(mesh(tube([[-1.27, .05, .985], [-1.40, .012, 1.08], [-1.40, .012, 1.38], [-1.27, .05, 1.475]], .006, 24), M.yellow));
air.add(chocks); bind('chocks', chocks, v => { chocks.position.x = -.9 * (1 - v); });

// ---- engine bay
const engine = group(); air.add(engine);
{
  const E = engine, cy = 1.13;
  E.add(mesh(rbox(.90, .70, .012, .003, .16), M.alu, 0, 1.09, -.006));
  E.add(mesh(rbox(.20, .22, .44, .03), M.engGrey, 0, cy, -.40), mesh(rbox(.26, .10, .36, .03), M.engGrey, 0, cy - .15, -.38), mesh(cylZ(.075, .14), M.engGrey, 0, 1.18, -.68), mesh(cylZ(.04, .14), M.steel, 0, 1.18, -.76));
  E.add(mesh(cylZ(.165, .016, 60), M.steel, 0, 1.18, -.745)); for (let i = 0; i < 60; i++) E.add(mesh(rbox(.007, .009, .016, .001), M.steel, sin(i * PI / 30) * .168, 1.18 + cos(i * PI / 30) * .168, -.745, 0, 0, -i * PI / 30));
  for (const s of [-1, 1]) for (const k of [0, 1]) {
    const z = -.55 + k * .24 + (s > 0 ? .02 : 0), X = d => s * d;
    E.add(mesh(cylX(.058, .16), M.engGrey, X(.17), cy, z));
    for (let i = 0; i < 12; i++) E.add(mesh(cylX(i > 6 ? .086 : .076, .0035, 28), i > 6 ? M.alu : M.darkSteel, X(.115 + i * .0135), cy, z));
    E.add(mesh(rbox(.05, .15, .16, .02), M.alu, X(.30), cy + .005, z), mesh(rbox(.035, .075, .075, .015), M.black, X(.335), cy + .04, z - .042), mesh(rbox(.035, .075, .075, .015), M.black, X(.335), cy + .04, z + .042));
    for (const d of [-.045, .045]) E.add(rod([X(.09), cy - .085, z + d], [X(.31), cy - .065, z + d], .009, M.chrome));
    E.add(rod([X(.28), cy + .06, z], [X(.29), cy + .13, z + .01], .009, M.ivory), rod([X(.28), cy - .06, z], [X(.29), cy - .115, z + .01], .009, M.ivory));
    E.add(mesh(tube([[X(.29), cy + .13, z + .01], [X(.26), cy + .19, z + .05], [X(.1), cy + .15, -.2], [X(.06), cy + .06, -.13]], .0055, 40), M.orange));
    E.add(mesh(tube([[X(.27), cy - .08, z], [X(.26), cy - .17, z], [X(.22), cy - .23, z + .06], [X(.13), cy - .27, -.22]], .02, 30), M.exhaust));
  }
  for (const s of [-1, 1]) E.add(mesh(cylZ(.042, .10), M.black, s * .062, cy + .05, -.12), mesh(rbox(.07, .06, .05, .01), M.blackMatte, s * .062, cy + .06, -.065));   // magnetos
  E.add(mesh(cylZ(.062, .17), M.alu, .16, cy - .16, -.635), mesh(cylZ(.045, .02), M.steel, .16, cy - .16, -.73), mesh(cylZ(.038, .16), M.black, -.15, cy - .13, -.66));
  E.add(mesh(tube([[0, 1.31, -.728], [.13, 1.18, -.728], [.205, .97, -.728], [.16, .92, -.728], [.10, .98, -.728], [-.12, 1.16, -.728]], .007, 60, true), M.rubber));
  E.add(mesh(cylZ(.042, .13), M.white, .02, cy - .06, -.118), mesh(rbox(.10, .09, .11, .012), M.alu, 0, .90, -.40));
  E.add(mesh(cylX(.055, .30, 32), M.exhaust, 0, .835, -.20), mesh(tube([[.10, .835, -.20], [.13, .74, -.20], [.13, .62, -.17], [.13, .57, -.13]], .024, 24), M.exhaust));
  const dip = group(rod([-.095, cy - .07, -.24], [-.20, cy + .15, -.18], .012, M.steel), mesh(cyl(.018, .03, 12), M.yellow, -.205, cy + .165, -.177)); E.add(dip);
  for (const s of [-1, 1]) for (const y of [.94, 1.28]) E.add(rod([s * .30, y, -.01], [s * .10, lerp(cy, y, .55), -.20], .010, M.white));
  E.add(mesh(rbox(.17, .16, .13, .008), M.black, .29, 1.22, -.09), mesh(cyl(.01, .02), M.copper, .25, 1.31, -.09), mesh(cyl(.01, .02), M.steel, .33, 1.31, -.09), mesh(rbox(.16, .02, .02, .003), M.zinc, -.30, 1.30, -.02));
  E.add(mesh(tube([[.05, cy + .02, -.1], [.2, 1.06, -.05], [.35, 1.02, -.02]], .008, 24), M.blackMatte), mesh(tube([[0, .95, -.35], [-.2, .92, -.2], [-.3, 1.0, -.02]], .007, 24), M.copper), mesh(tube([[-.33, 1.25, -.60], [-.36, 1.12, -.3], [-.32, 1.0, -.02]], .025, 30), M.blackMatte));
  const t = label('LYCOMING  O-235-L2C\n110 HP  2550 RPM', .017, { bg: '#c7c2b2', fg: '#222' }); at(t, 0, cy + .1125, -.40, -PI / 2); E.add(t);
}
bind('cowl', cowlTop, v => { cowlTop.position.set(-.1 * v, .62 * v, -.05 * v); cowlTop.rotation.z = .12 * v; });
{ // oil access door, a patch of the cowl skin that hinges up
  const f = (u, v) => section(lerp(-.27, -.13, u), lerp(.98, 1.22, v)), o = section(-.2, 1.22), g = surf((u, v) => { const p = f(u, v); return [-(p[0] + .003), p[1] + .003, p[2]]; }, 10, 10, { uvf: uvSide(false) });
  const d = hinge(group(mesh(g, new THREE.MeshPhysicalMaterial({ color: 0xf4f3ee, roughness: .32, clearcoat: .7, side: THREE.DoubleSide }))), [-o[0], o[1] + .003, 0], [0, 0, 1]);
  const m = section(-.2, 1.0); d.children[0].add(mesh(cylX(.009, .004), M.steel, -(m[0] + .001), m[1] + .008, -.2, 0, 0, -.7));
  const hole = surf((u, v) => { const p = f(u, v); return [-(p[0] + .0012), p[1] + .0012, p[2]]; }, 10, 10); cowlTop.add(mesh(hole, M.blackMatte), d);
  bind('oilDoor', d, v => d.turn(-1.5 * v));
}
const beam = (id, from, to) => { const sp = new THREE.SpotLight(0xfff0d0, 0, 260, id == 'land' ? .34 : .5, 1, 1.3); sp.position.set(...from); sp.target.position.set(...to); air.add(sp, sp.target); lamps[id][0].spot = sp; };
// nose lamps, on a bar behind the lower inlet
air.add(mesh(rbox(.24, .03, .012, .004), M.blackMatte, -.02, 1.0, -.765));
for (const [id, x] of [['taxi', -.085], ['land', .045]]) {
  air.add(mesh(cylZ(.043, .05, 28, .025), M.chrome, x, .955, -.78)); lamp(id, air, cylZ(.041, .008, 28), x, .955, -.808, 0xfff3d6, 0, 1.1, 0xffffff);
  beam(id, [x, .955, -.95], [x * 3, id == 'land' ? -.2 : -.6, -14]);
}
// belly and tailcone details
air.add(mesh(rbox(.02, .08, .07, .008), M.white, .1, .595, 1.7), rod([-.15, .62, 1.0], [-.15, .50, 1.05], .003, M.steel), mesh(ball(.012), M.steel, -.15, .50, 1.05));
air.add(rod([0, 2.46, 5.74], [-.42, 2.43, 6.06], .004, M.black), rod([0, 2.46, 5.74], [.42, 2.43, 6.06], .004, M.black), rod([.05, 1.59, 3.3], [.07, 1.95, 3.45], .003, M.black));
air.add(mesh(tube([[-.02, 2.12, 1.7], [0, 2.25, 3.8], [0, 2.46, 5.69]], .0015, 30), M.black));
