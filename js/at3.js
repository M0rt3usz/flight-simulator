// Aero AT-3: a low-wing two-seater with a one-piece canopy and an all-moving tail. Overall sizes are from the EASA data sheet A.021,
// shapes and the panel layout from photographs. Built the first time it is chosen, with the 152's instrument and shape helpers.
function buildAT3() {
  air = group(); parts = {}; lit = [needleMat, orangeMat]; lamps = {}; screens = []; live.list = []; yokes = group();
  const cab = group(), H = PI / 2, WY = 1.20, Z0 = .36, Z1 = 1.98, G0 = .46, G1 = 1.90;   // WY = propeller axis. Canopy runs from Z0 to Z1, its glass from G0 to G1
  const BLUE = '#1d4f8f', YEL = '#f0b429', REG = 'SP-0AT';   // Polish marks are letters only, so this is nobody's aircraft

  // ---- body: superellipse sections, squarer below the widest line than above it. Heights and stations were scaled from side photographs
  // against the 6.25 m length: the cowl's underside climbs at 45° to the spinner, the back slopes straight to the fin, the belly is nearly flat.
  const top = curve([[-1, 1.322], [-.9, 1.336], [-.5, 1.350], [0, 1.360], [Z0, 1.366], [G0, 1.385], [.60, 1.462], [.75, 1.535], [.95, 1.595], [1.28, 1.630], [1.58, 1.590], [1.9, 1.455], [2.4, 1.335], [3.47, 1.080], [3.97, .985], [4.45, .90]]);
  const bot = curve([[-1, 1.078], [-.94, .985], [-.83, .865], [-.72, .765], [-.58, .690], [-.4, .640], [-.06, .596], [.5, .550], [1.2, .532], [1.9, .540], [2.7, .590], [3.46, .650], [4.1, .665], [4.45, .705]]);
  const wid = curve([[-1, .122], [-.97, .185], [-.92, .245], [-.83, .310], [-.7, .362], [-.5, .408], [0, .462], [.45, .505], [.9, .53], [1.6, .53], [2.1, .475], [3.2, .29], [4.1, .125], [4.45, .045]]);
  const mid = curve([[-1, 1.20], [-.8, 1.12], [-.4, 1.02], [.4, .965], [1.9, .94], [3.2, .87], [4.45, .80]]);
  const nT = curve([[-1, 2], [-.8, 2.25], [-.4, 2.7], [.1, 3], [.45, 3.1], [.9, 2.5], [1.9, 2.4], [4.45, 2]]), nB = curve([[-1, 2], [-.8, 2.2], [-.4, 2.8], [0, 3.6], [.6, 4.5], [1.9, 4.2], [3.2, 2.8], [4.45, 2]]);
  const sec = (z, th, off = 0) => { const w = wid(z) - off, c = mid(z), h = (th > 0 ? top(z) - c : c - bot(z)) - off, n = (th > 0 ? nT : nB)(z), C = cos(th), N = sin(th), r = pow(pow(abs(C) / w, n) + pow(abs(N) / h, n), -1 / n); return [max(0, r * C), c + r * N, z]; };
  const half = (z, y, off = 0) => { const c = mid(z), h = (y > c ? top(z) - c : c - bot(z)) - off, n = (y > c ? nT : nB)(z); return (wid(z) - off) * pow(max(0, 1 - pow(abs(y - c) / h, n)), 1 / n); };
  const ang = (z, y) => { let a = -H, b = H; for (let i = 0; i < 26; i++) { const m = (a + b) / 2; sec(z, m)[1] < y ? a = m : b = m; } return a; };
  // side view of the canopy: sill is where it leaves the body, rim is the lower edge of the glass inside its white frame
  const sill = curve([[Z0, top(Z0)], [.375, 1.31], [.41, 1.20], [.46, 1.11], [.53, 1.045], [.62, 1.015], [.9, 1.010], [1.30, 1.0], [1.40, 1.01], [1.48, 1.05], [Z1, top(Z1)]]);
  const rim = curve([[G0, top(G0)], [.475, 1.32], [.51, 1.225], [.56, 1.155], [.63, 1.11], [.72, 1.092], [.9, 1.088], [1.28, 1.075], [1.36, 1.085], [1.43, 1.12], [G1, top(G1)]]);
  const sillA = z => ang(z, sill(z)), rimA = z => z < G0 || z > G1 ? H : ang(z, rim(z));

  const PZ = -1, PW = 5.6, PY = .4, PH = 1.2;
  const paintSide = right => canvas(4096, 878, (c, W, Hh) => {
    const k = W / PW, X = z => right ? W - (z - PZ) * k : (z - PZ) * k, Y = y => Hh - (y - PY) / PH * Hh;
    c.fillStyle = '#f5f5f2'; c.fillRect(0, 0, W, Hh);
    // factory-style sweeps: centre line and width at stations from nose to tail
    const sweep = (col, pts) => { const y = curve(pts.map(q => [q[0], q[1]])), w = curve(pts.map(q => [q[0], q[2]])), a = pts[0][0], b = pts[pts.length - 1][0]; c.fillStyle = col; c.beginPath(); for (let i = 0; i <= 200; i++) { const t = i <= 100 ? i / 100 : (200 - i) / 100, z = lerp(a, b, t), k = (i <= 100 ? .5 : -.5) * max(0, w(z)); c.lineTo(X(z), Y(y(z) + k)); } c.fill(); };
    sweep(BLUE, [[-.92, .985, 0], [-.55, 1.012, .022], [-.08, 1.005, .045], [.63, .950, .065], [1.23, .862, .075], [2.05, .770, .078], [2.6, .768, .066], [2.95, .818, .055], [3.36, .925, .035], [3.62, 1.02, 0]]);
    sweep(YEL, [[-.55, .885, 0], [-.2, .900, .045], [.19, .890, .065], [.74, .845, .070], [1.28, .772, .062], [1.83, .700, .040], [2.25, .655, 0]]);
    sweep(YEL, [[2.3, .858, 0], [2.9, .900, .034], [3.3, .982, .055], [3.75, 1.11, .08]]);
    const rivets = (z0, y0, z1, y1, d = .028) => { const n = hypot(z1 - z0, y1 - y0) / d | 0; for (let i = 0; i <= n; i++) { const x = X(lerp(z0, z1, i / n)), y = Y(lerp(y0, y1, i / n)); c.fillStyle = 'rgba(50,55,62,.38)'; c.beginPath(); c.arc(x, y, 2, 0, 7); c.fill(); c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.arc(x - .7, y - .8, .9, 0, 7); c.fill(); } };
    c.strokeStyle = 'rgba(55,60,68,.6)'; c.lineWidth = 2.5; for (const z of [-.06, 2.02, 2.62, 3.24, 3.85]) { c.beginPath(); c.moveTo(X(z), 0); c.lineTo(X(z), Hh); c.stroke(); rivets(z + .016, .42, z + .016, 1.5); rivets(z - .016, .42, z - .016, 1.5); }
    for (const z of [.35, .8, 1.35, 2.32, 2.93, 3.54]) rivets(z, .42, z, z > 2 ? 1.4 : .98); rivets(0, .985, 4.3, .86); rivets(0, .64, 1.9, .62); rivets(1.95, .64, 4.3, .72);
    c.beginPath(); c.moveTo(X(-.06), Y(.975)); c.lineTo(X(4.2), Y(.845)); c.stroke();        // side skin joint
    c.beginPath(); c.moveTo(X(-.97), Y(1.12)); c.lineTo(X(-.06), Y(1.075)); c.stroke();        // cowl halves
    for (const z of [-.67, -.48, -.29, -.1]) { c.fillStyle = '#8b8f94'; c.beginPath(); c.arc(X(z), Y(1.02), 5, 0, 7); c.fill(); c.strokeStyle = '#33363a'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(X(z) - 3, Y(1.02) - 3); c.lineTo(X(z) + 3, Y(1.02) + 3); c.stroke(); }
    c.fillStyle = BLUE; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `700 ${.31 * k}px "Arial Narrow",Arial,sans-serif`; c.fillText(REG, X(2.36), Y(1.055));
    c.font = `italic 700 ${.085 * k}px Arial,sans-serif`; c.fillText('AT-3', X(-.40), Y(1.175));
    if (right) for (const y of [1.055, .905]) { const g = c.createLinearGradient(X(-.30), 0, X(-.09), 0); g.addColorStop(0, 'rgba(23,25,27,.15)'); g.addColorStop(1, '#17191b'); c.fillStyle = g; c.beginPath(); c.moveTo(X(-.30), Y(y - .004)); c.lineTo(X(-.09), Y(y + .032)); c.lineTo(X(-.09), Y(y - .034)); c.fill(); }   // two flush scoops, right side only
    c.fillStyle = '#9a9da1'; c.beginPath(); c.arc(X(-.02), Y(.93), 8, 0, 7); c.fill(); c.fillStyle = '#222'; c.beginPath(); c.arc(X(-.02), Y(.93), 3, 0, 7); c.fill();
  });
  const gloss = o => new THREE.MeshPhysicalMaterial({ roughness: .3, clearcoat: .8, clearcoatRoughness: .1, ...o }), white = gloss({ color: 0xf5f5f2, side: THREE.DoubleSide }), blue = gloss({ color: new THREE.Color(BLUE) });
  const uv = s => (x, y, z) => { const u = (z - PZ) / PW; return [s > 0 ? 1 - u : u, (y - PY) / PH]; };
  const skin = { '-1': gloss({ map: paintSide(false), side: THREE.DoubleSide }), 1: gloss({ map: paintSide(true), side: THREE.DoubleSide }) };
  // patch of skin between two stations and two angles; zs and as may be functions of the other parameter, e > 1 crowds the stations toward za, e = 0 toward both ends
  const both = u => u - .93 * sin(2 * PI * u) / (2 * PI);
  const patch = (s, za, zb, aa, ab, nz, na, m, off = 0, inner = false, e = 1) => {
    const g = (f, t) => typeof f == 'function' ? f(t) : f, at2 = (u, v) => { const z = lerp(g(za, v), g(zb, v), e ? pow(u, e) : both(u)); return [z, lerp(g(aa, z), g(ab, z), v)]; };
    const o = mesh(surf((u, v) => { const p = sec(...at2(u, v), off); return [s * p[0], p[1], p[2]]; }, nz, na, { flip: (s > 0) != inner, uvf: uv(s) }), m), N = o.geometry.attributes.normal, d = .002;
    // normals from the body itself: where the canopy edge runs along a section, the grid's own two directions are nearly parallel
    for (let i = 0, k = 0; i <= nz; i++) for (let j = 0; j <= na; j++, k++) { const [z0, t] = at2(i / nz, j / na), z = clamp(z0, -.998, 4.448), n = V(...sec(z, t + d, off)).sub(V(...sec(z, t - d, off))).cross(V(...sec(z + d, t, off)).sub(V(...sec(z - d, t, off)))).normalize(), q = inner ? -1 : 1; N.setXYZ(k, s * n.x * q, n.y * q, n.z * q); }
    return o;
  };
  const trim = std(0x8f959b, .9), trimDk = std(0x4b4f55, .85), felt = std(0x101113, 1, 0, { side: THREE.DoubleSide, envMapIntensity: 0 }), seatM = std(0x2f3a4a, .95), seatIn = std(0x596b82, .95); for (const m of [trim, trimDk]) { m.side = THREE.DoubleSide; m.bumpMap = gSkin; m.bumpScale = .5; } for (const m of [seatM, seatIn]) upholster(m, 'linen', .27);
  const canopy = group(), HY = 1.02, HZ = .02, Cn = at(group(canopy), 0, HY, HZ); canopy.position.set(0, -HY, -HZ); Cn.userData.dyn = canopy.userData.dyn = true; canopy.userData.ctl = 'canopy'; air.add(Cn);
  const glass = new THREE.MeshPhysicalMaterial({ color: 0x9b9a9a, transparent: true, opacity: .30, roughness: .03, envMapIntensity: 1.6, side: THREE.DoubleSide, depthWrite: false });
  for (const s of [-1, 1]) {
    air.add(patch(s, -1, -.06, -H, H, 70, 72, skin[s], 0, false, 1.6), patch(s, -.06, Z0, -H, H, 24, 72, skin[s]), patch(s, Z0, Z1, -H, sillA, 100, 50, skin[s], 0, false, 0), patch(s, Z1, 4.45, -H, H, 110, 60, skin[s]));
    cab.add(patch(s, .10, Z0, -H, H, 12, 40, trim, .022, true), patch(s, Z0, Z1, -H, sillA, 80, 40, trim, .022, true, 0));
    canopy.add(patch(s, G0, G1, z => rimA(z) - .015, H, 100, 40, glass, .005, false, 0), patch(s, Z0, Z1, sillA, rimA, 140, 12, white, -.001, false, 0), patch(s, Z0, Z1, sillA, rimA, 140, 8, trimDk, .014, true, 0));
    const edge = (y, a, b, off) => { const out = []; for (let i = 0; i <= 90; i++) { const z = lerp(a, b, both(i / 90)), p = sec(z, y(z), off); out.push([s * p[0], p[1], z]); } return out; };
    air.add(mesh(tube(edge(sillA, Z0, Z1, .001), .0035, 180, false, 6), M.rubber)); canopy.add(mesh(tube(edge(rimA, G0, G1, .0005), .003, 180, false, 6), M.rubber));
    cab.add(mesh(tube(edge(z => ang(z, sill(z) - .012), .60, 1.42, .026), .013, 60, false, 8), trimDk));
    canopy.add(rod([s * .462, HY, HZ + .01], [s * .485, 1.035, .60], .011, trimDk));                                    // hinge arm, hidden under the cowl while closed
    const vent = [[.70, 1.155], [.885, 1.155], [.885, 1.285], [.745, 1.285], [.70, 1.235], [.70, 1.155]].flatMap(([z, y], i, l) => { const q = l[i + 1]; return q ? [0, .1, .2, .3, .4, .5, .6, .7, .8, .9].map(t => { const zz = lerp(z, q[0], t), p = sec(zz, ang(zz, lerp(y, q[1], t)), .002); return [s * p[0], p[1], zz]; }) : []; });
    canopy.add(mesh(tube(vent, .0025, 200, true, 6), std(0xb4b8bc, .5)));                                                         // clear-view panel
  }
  const arch = (z, off, lo = 0) => { const a = ang(z, lo || 1.02), out = []; for (let i = 0; i <= 40; i++) { const t = lerp(a, PI - a, i / 40), p = sec(z, t > H ? PI - t : t, off); out.push([t > H ? -p[0] : p[0], p[1], z]); } return out; };
  air.add(mesh(ball(.045, 24).scale(1.1, .4, 1.4), white, 0, top(2.06) + .004, 2.06), mesh(ball(.05, 24).scale(.85, 1.9, .9), white, 0, .802, 4.435));
  // gas struts keep their ends on the sill and on the canopy frame
  const struts = [-1, 1].map(s => { const body = mesh(cyl(.0085, .55, 14), M.black, 0, .275, 0), piston = mesh(cyl(.0045, .5, 10), M.chrome, 0, .75, 0), g = group(body, piston); g.userData.dyn = true; cab.add(g, rod([s * .45, .975, .66], [s * (half(.66, .975) - .018), .975, .66], .006, M.chrome)); canopy.add(rod([s * .45, 1.045, 1.16], [s * (half(1.16, 1.045) - .010), 1.045, 1.16], .006, M.chrome)); return { g, a: V(s * .455, .975, .66), b: V(s * .455, 1.045, 1.16) }; });
  const latch = at(group(mesh(cylX(.013, .034), M.chrome, -.009, 0, 0), mesh(rbox(.012, .02, .10, .005), M.redPlastic, .010, 0, -.05)), -(half(1.25, 1.045) - .032), 1.045, 1.25); canopy.add(latch);
  const OPEN = .87, o = V(0, HY, HZ), tmpB = V(0, 0, 0);
  bind('canopy', latch, v => {
    Cn.rotation.x = -OPEN * v; latch.rotation.x = .9 * min(1, v * 5);
    for (const t of struts) { tmpB.copy(t.b).sub(o).applyAxisAngle(V(1, 0, 0), -OPEN * v).add(o); const d = tmpB.clone().sub(t.a), l = d.length(); t.g.position.copy(t.a); t.g.quaternion.setFromUnitVectors(UPY, d.normalize()); t.g.scale.y = l; }
  });
  parts.canopy.out = [canopy];

  // ---- chin scoop with the radiator, two small inlets beside the spinner
  {
    const loop = (z, k = 1) => { const yc = curve([[-.775, .745], [-.6, .700], [-.36, .665], [-.02, .630]])(z), h = curve([[-.775, .062], [-.72, .076], [-.36, .062], [-.02, .050]])(z) * k, w = curve([[-.775, .168], [-.72, .184], [-.4, .190], [-.02, .160]])(z) * k; return a => { const C = cos(a), N = sin(a); return [w * sign(C) * pow(abs(C), .6), yc + h * sign(N) * pow(abs(N), .6), z]; }; };
    const duct = (a, b, k0, k1, m, n) => mesh(surf((u, v) => loop(lerp(a, b, u), lerp(k0, k1, u))(v * 2 * PI), n, 64), m), white2 = gloss({ color: 0xf5f5f2, side: THREE.DoubleSide }), dark2 = M.blackMatte.clone(); dark2.side = THREE.DoubleSide;
    air.add(duct(-.775, -.02, 1, 1, white2, 30), duct(-.775, -.68, .97, .84, dark2, 4), duct(-.02, -.021, 1, 0, dark2, 1));
    const lip = []; for (let i = 0; i < 64; i++) lip.push(loop(-.775, .985)(i / 64 * 2 * PI)); air.add(mesh(tube(lip, .006, 128, true, 8), white));
    air.add(mesh(rbox(.28, .115, .012, .004), M.alu, 0, .726, -.68)); for (let i = 0; i < 22; i++) air.add(mesh(rbox(.002, .11, .006, .0005), M.darkSteel, -.126 + i * .012, .726, -.689));
    air.add(mesh(new THREE.CircleGeometry(.122, 40), dark2, 0, WY, -.998));
    for (const s of [-1, 1]) { const on = (r, a, off) => { const q = sec(-.905 + .034 * r * cos(a), -.48 + .20 * r * sin(a), off); return [s * q[0], q[1], q[2]]; }, ring2 = []; for (let i = 0; i < 40; i++) ring2.push(on(1, i / 40 * 2 * PI, 0)); air.add(mesh(surf((u, v) => on(u, v * 2 * PI, -.0015), 6, 40), dark2), mesh(tube(ring2, .005, 80, true, 8), white)); }
  }
  prop = at(group(), 0, WY, -1.06); propBlur = mesh(new THREE.RingGeometry(.11, .865, 64), new THREE.MeshBasicMaterial({ color: 0x33363a, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }), 0, WY, -1.062); propBlur.castShadow = false;
  {
    const sp = []; for (let i = 0; i <= 24; i++) { const t = i / 24; sp.push([.119 * pow(sin(t * H), .92), lerp(-.25, .052, t)]); }
    prop.add(mesh(lathe(sp).rotateX(H), white), mesh(cylZ(.119, .010, 48), M.alu, 0, 0, .055), mesh(cylZ(.05, .1), M.darkSteel, 0, 0, .1));
    const btex = canvas(512, 64, (c, W, Hh) => { const X = r => (r - .1) / .765 * W; c.fillStyle = '#9a9ea3'; c.fillRect(0, 0, W, Hh); c.fillStyle = '#c4231c'; c.fillRect(X(.77), 0, W, Hh); c.fillStyle = '#3a3d41'; c.fillRect(0, 0, W, 6); });
    const blade = bladeGeo(.1, .865, curve([[.1, .062], [.25, .098], [.5, .102], [.75, .080], [.84, .056], [.865, .03]]), curve([[.1, .05], [.25, .026], [.5, .014], [.865, .005]]), curve([[.1, .95], [.3, .66], [.6, .38], [.865, .27]]));
    for (const k of [0, 1, 2]) { const b = mesh(blade, new THREE.MeshStandardMaterial({ map: btex, roughness: .4, metalness: .1, side: THREE.DoubleSide })); b.rotation.z = k * PI * 2 / 3; prop.add(b); }
    bind('prop', prop); air.add(prop, propBlur);
  }
  // exhaust stub on the right, oil door on top of the cowl
  air.add(mesh(tube([[.20, .72, -.37], [.205, .62, -.365], [.21, .55, -.345], [.21, .515, -.325]], .021, 24), M.exhaust));
  {
    const f = d => (u, v) => { const t = lerp(.82, 1.42, v), p = sec(lerp(-.50, -.18, u), t); return [-(p[0] + d * cos(t)), p[1] + d * sin(t), p[2]]; }, h = sec(-.34, 1.42), m = sec(-.34, .86), q = sec(-.34, 1.1), oilCap = mesh(cyl(.026, .01), M.yellow, -(q[0] - .002), q[1] + .004, -.34, 0, 0, .3); oilCap.userData.dyn = true;
    const d = hinge(group(mesh(surf(f(.003), 10, 10), white)), [-h[0], h[1] + .003, 0], [0, 0, 1]); d.children[0].add(mesh(cylX(.009, .004), M.steel, -(m[0] + .003), m[1] + .004, -.34, 0, 0, -.8));
    air.add(mesh(surf(f(.0012), 10, 10), M.blackMatte), d, oilCap); bind('oilDoor', d, v => { d.turn(-1.5 * v); oilCap.visible = v > .05; });
  }

  const { flaps, ail, nose, rudder, stab, tabs } = at3Wing({ BLUE, YEL, white, blue, gloss, half, uv, sec, top, H });   // js/at3wing.js

  // ---- cabin: floor, bulkheads, side ledges over the wing spar
  const flat = (y, z0, z1, m) => mesh(surf((u, v) => { const z = lerp(z0, z1, u); return [lerp(-1, 1, v) * (half(z, y) - .015), y, z]; }, 30, 2), m);
  const wallAt = (z, y0, y1, m) => mesh(surf((u, v) => { const y = lerp(y0, y1, v); return [lerp(-1, 1, u) * (half(z, y) - .018), y, z]; }, 12, 40), m);
  cab.add(flat(.612, .11, 1.60, M.carpet), wallAt(.105, .575, 1.33, trimDk), wallAt(1.60, .565, 1.12, trim), flat(1.12, 1.60, 1.92, M.carpet), wallAt(1.915, 1.12, 1.42, trim));
  for (const s of [-1, 1]) cab.add(mesh(rbox(.07, .115, 1.04, .02), trimDk, s * .405, .655, 1.08), mesh(rbox(.075, .035, .34, .014), M.vinyl, s * .4745, .93, 1.12), mesh(rbox(.016, .16, .34, .006), seatM, s * (half(.85, .82) - .034), .82, .80));
  { const l = label('BAGGAGE 30 KG MAXIMUM', .012, { fg: '#222' }); at(l, 0, 1.03, 1.598, 0, PI); cab.add(l); }
  for (const s of [-1, 1]) {
    const x = s * .235, seat = at(group(), x, 0, 1.23), back = at(group(), 0, .67, .20, .20);
    seat.add(mesh(rbox(.40, .13, .47, .045), seatM, 0, .635, 0, .07), mesh(rbox(.27, .03, .38, .013), seatIn, 0, .70, 0, .07)); back.add(mesh(rbox(.40, .60, .09, .04, .08), seatM, 0, .31, 0), mesh(rbox(.27, .50, .03, .012, .05), seatIn, 0, .31, -.036), mesh(rbox(.24, .13, .07, .03, .04), seatM, 0, .66, .01));
    for (const y of [.12, .2, .28, .36, .44, .52]) back.add(mesh(rbox(.25, .003, .003, .001), seatM, 0, y, -.051)); seat.add(back);
    for (const k of [-1, 1]) { seat.add(strap([[k * .10, 1.15, .385], [k * .10, 1.30, .365], [k * .10, 1.31, .295], [k * .095, 1.15, .235], [k * .08, .92, .18], [k * .05, .76, .08]], .045, [0, .3, -1], M.belt), strap([[k * .20, .62, .20], [k * .19, .70, .14], [k * .13, .735, .05], [k * .045, .74, -.02]], .045, [k * .3, 1, 0], M.belt)); }
    seat.add(mesh(rbox(.06, .02, .05, .006), M.chrome, 0, .752, .02)); cab.add(seat);
    for (const k of [-1, 1]) { // pedals
      const p = at(group(rod([0, 0, 0], [0, .13, -.01], .009, M.steel), mesh(rbox(.075, .085, .012, .005), M.blackMatte, 0, .14, -.006, -.35)), x + k * .062, .615, .20); for (let i = -2; i <= 2; i++) p.add(mesh(rbox(.068, .005, .004, .001), M.alu, 0, .142 + i * .015, .003 - i * .0055, -.35)); cab.add(p); bind('rudder', p, v => { p.position.z = .20 + k * -v * .045; });
    }
    const st = at(group(rod([0, 0, 0], [0, .16, -.02], .011, M.steel), rod([0, .16, -.02], [0, .31, .02], .011, M.steel), mesh(rbox(.034, .115, .036, .014), M.black, 0, .365, .028, .12), mesh(rbox(.036, .02, .038, .008), M.redPlastic, 0, .43, .036, .12), mesh(cylZ(.006, .008), M.redPlastic, 0, .405, .010)), x, .60, .80);   // stick
    for (let i = 0; i < 4; i++) st.add(mesh(rbox(.036, .003, .038, .001), M.blackMatte, 0, .33 + i * .02, .0235 + i * .0022, .12)); yokes.add(st); cab.add(mesh(lathe([[.05, 0], [.045, .02], [.02, .05], [.012, .06]], 24), M.rubber, x, .610, .80));
    bind('roll', st, v => { st.rotation.z = -v * .30; }); (parts.pitch ??= { objs: [], poses: [] }).poses.push(v => { st.rotation.x = .24 * v; });
  }
  cab.add(yokes); parts.pitch.objs = parts.roll.objs;
  { // levers between the seats and the centre pedestal
    cab.add(mesh(rbox(.034, .11, .56, .012), trimDk, 0, .62, 1.14));
    const f = at(group(rod([0, 0, 0], [0, .035, -.27], .009, M.steel), mesh(cylZ(.0155, .115, 20), M.black, 0, .040, -.315, .13), mesh(cylZ(.006, .018, 12), M.redPlastic, 0, .048, -.378, .13)), 0, .70, 1.40); cab.add(f, mesh(cylX(.026, .028), M.steel, 0, .69, 1.40)); bind('flaps', f, v => { f.rotation.x = v / 3 * .95; });
    const l = label('FLAPS\n0  15  30  40', .010, { fg: '#fff' }); at(l, 0, .6765, 1.30, -H); l.scale.multiplyScalar(.6); cab.add(l);
    const t = at(group(rod([0, 0, 0], [0, .075, 0], .005, M.steel), mesh(ball(.013), M.ivory, 0, .085, 0)), 0, .67, .93); cab.add(t); bind('trim', t, v => { t.rotation.x = .55 * v; });
    const tl = label('TRIM  DN - UP', .008, { fg: '#fff' }); at(tl, 0, .6765, .985, -H); tl.scale.multiplyScalar(.8); cab.add(tl);
    cab.add(mesh(rbox(.17, .40, .13, .015), trimDk, 0, .76, .475));
    const v = at(group(mesh(cylZ(.012, .02), M.steel, 0, 0, .01), mesh(rbox(.018, .075, .014, .005), M.redPlastic, 0, .018, .024)), -.035, .775, .54); cab.add(v, mesh(cylZ(.030, .003, 32), M.alu, -.035, .775, .541)); bind('fuelValve', v, k => { v.rotation.z = (1 - k) * H; }); const fl = label('FUEL ON\nOFF', .008, { fg: '#fff' }); fl.position.set(-.035, .826, .5415); cab.add(fl);
    const b = at(group(mesh(cylZ(.010, .02), M.steel, 0, 0, .01), mesh(rbox(.012, .06, .012, .004), M.black, 0, .02, .022), mesh(ball(.009), M.redPlastic, 0, .052, .022)), .04, .775, .54); cab.add(b); bind('pbrk', b, k => { b.rotation.z = -1.2 * k; }); const pl = label('PARKING\nBRAKE', .008, { fg: '#fff' }); pl.position.set(.04, .722, .5415); cab.add(pl);
  }

  // ---- panel: an arched board that follows the body, with a rolled black coaming
  const DY = .075; P = at(group(), 0, DY, PF); cab.add(P);   // everything on the panel is laid out in P, DY above its drawing height
  {
    const b = [], lo = .868; for (let i = 0; i <= 50; i++) { const p = arch(PF, .030, lo + DY)[Math.round(i * .8)]; b.push([p[0], p[1] - DY]); } P.add(mesh(extrude(poly(b), .008, .0015).translate(0, 0, -.0105), std(0x6b7076, .75)));
    P.add(mesh(surf((u, v) => { const a = ang(PF, .99 + DY), t = lerp(a, PI - a, v), p = sec(PF, t > H ? PI - t : t, .024); return [t > H ? -p[0] : p[0], p[1] - DY, lerp(-.05, .07, u)]; }, 6, 50), felt), mesh(tube(arch(PF, .030, .99 + DY).map(p => [p[0], p[1] - DY, .07]), .0115, 90, false, 10), M.rubber), mesh(rbox(.72, .22, .14, .02), M.blackMatte, 0, 1.06, -.085));
  }
  for (const s of [-1, 1]) cab.add(patch(s, .11, Z0, z => ang(z, .90), H, 8, 50, felt, .010, true), patch(s, Z0, .47, z => ang(z, .90), sillA, 40, 50, felt, .010, true, 1.5));   // dark deck between panel and windshield
  const strip = (y0, y1) => P.add(mesh(extrude(rrect(.90, y1 - y0, .012), .003, .001).translate(0, (y0 + y1) / 2, -.0035), std(0x575c62, .8))); strip(.880, .992);
  for (const x of [-.27, -.135, 0, .135, .27]) P.add(mesh(ring(.0155, .003, 28), M.black, x, 1.196, .004), mesh(cylZ(.0145, .003, 24), M.blackMatte, x, 1.196, .002), mesh(rbox(.028, .003, .006, .001), M.plastic, x, 1.196, .005), mesh(rbox(.028, .003, .006, .001), M.plastic, x, 1.203, .005), mesh(rbox(.028, .003, .006, .001), M.plastic, x, 1.189, .005));
  const Y1 = 1.127, Y2 = 1.037, R0 = .0375, SPEEDS = [39, 85, 49, 109, 123];
  dialAsi('gAsi', 'Knots. White arc 39–85 flaps, green 49–109 normal, yellow 109–123 smooth air only, red line 123. Reads zero with the pitot cover on.', C1, Y1, R0, SPEEDS, 140);
  dialAtt('gAtt', 'Electric gyro. It lies tilted until the battery switch has been on for a few seconds.', C2, Y1, R0); dialAlt('gAlt', C3, Y1, R0); dialTurn('gTurn', C1, Y2, R0);
  dialDg('gDg', 'Electric gyro. Set it to the magnetic compass after start, and again every 15 minutes or so.', C2, Y2, R0); dialVsi('gVsi', C3, Y2, R0); dialClock('gClock', -.410, 1.075, .0225);
  dialTach('gTach', 'Engine speed. Green to 5,500 RPM, yellow to 5,800 for five minutes, red line 5,800. The propeller turns 2.43 times slower.', C4, Y1, R0, 7000, 1000, [1400, 5500, 5800]);
  let egt = 15, fp = 0; live.push(dt => { egt += ((S.running ? 560 + 260 * S.throttle : 15) - egt) * min(1, dt * .4); fp += ((S.fuelValve && (S.rpm > 900 || S.batt && S.pump) ? .28 : 0) - fp) * min(1, dt * 3); });
  const G = '#2fa84a', RR = '#e3211c', YY = '#efc41a', pw = () => S.batt, small = (id, name, info, x, y, ...a) => quad(id, name, info, y, ...a, x);
  small('gOilP', 'Oil pressure', 'Green 2 to 5 bar, minimum 0.8. Shut down if it stays at zero 10 seconds after start.', .200, Y1, 'OIL', 'P BAR', [[0, '0'], [.4, '2'], [1, '5']], [[.4, .96, G], [.12, .16, RR]], () => pw() ? S.oilP / 14.5 / 5.6 : -.04);
  small('gOilT', 'Oil temperature', 'Green 90 to 110 °C, at least 50 before take-off, red line 130.', .255, Y1, 'OIL', 'T °C', [[0, '50'], [.5, '90'], [1, '130']], [[.5, .75, G], [.0, .5, YY], [.97, 1, RR]], () => pw() ? (S.oilT - 50) / 80 : -.04);
  small('gWater', 'Coolant temperature', 'The Rotax has water-cooled cylinder heads. Red line 120 °C.', .310, Y1, 'WATER', 'T °C', [[0, '40'], [.5, '80'], [1, '120']], [[.35, .9, G], [.97, 1, RR]], () => pw() ? (15 + (S.oilT - 15) * 1.02 - 40) / 80 : -.04);
  small('gEgt', 'Exhaust gas temperature', 'Red line 880 °C.', .365, Y1, 'EGT', '×100 °C', [[0, '4'], [.5, '6'], [1, '8']], [[.4, .97, G], [1, 1.02, RR]], () => pw() ? (egt - 400) / 440 : -.04);
  small('gFuelP', 'Fuel pressure', 'Green 0.15 to 0.4 bar. Switch the electric pump on and it rises before the engine turns.', .200, 1.071, 'FUEL', 'P BAR', [[0, '0'], [.4, '.2'], [1, '.5']], [[.3, .8, G]], () => pw() ? fp / .5 : -.04);
  small('gFuelL', 'Fuel quantity', 'Litres in the fuselage tank, 65 usable. Electric, so it reads empty with the battery off.', .255, 1.071, 'FUEL', 'LITRES', [[0, '0'], [.5, '35'], [1, '70']], [[0, .06, RR]], () => pw() ? (S.fuelL + live.slosh(1, S.fuelL)) * 3.785 / 70 : -.04);
  small('gAmp', 'Ammeter', 'Battery current. Right of centre is charging, left is discharging.', .310, 1.071, 'AMP', '', [[0, '–60'], [.5, '0'], [1, '+60']], [], () => .5 + S.amps / 120);
  { const m = std(0x5c0f0c, .3, 0, { emissive: 0xff2010, emissiveIntensity: 0 }), g = at(group(mesh(ball(.0055), m), mesh(ring(.006, .0014, 24), M.chrome)), .365, 1.078, .004); P.add(g); CTL.gLowV = { id: 'gLowV', name: 'Generator warning light', info: 'On when the battery is feeding the bus alone.', type: 'gauge' }; bind('gLowV', g); txt('GENERATOR', .365, 1.063, .005); live.push(() => { m.emissiveIntensity = S.batt && !S.alternator ? 3 : 0; }); }
  { const w = label(REG, .020, { bg: '#121314', font: '700 46px "Arial Narrow",Arial' }); w.position.set(.375, 1.030, .0035); P.add(w); }
  { // COM radio
    const on = () => bus('cbR1') && S.vol1 > .05, g = unit(1.137, .046, (c, X, Y, k) => { win(c, X, Y, k, -.005, .008, .076, .018, S.cmhz1 + '.' + String(S.ckhz1).padStart(3, '0'), 100, on()); rt(c, 'OFF  VOL', X(-.0635), Y(-.0195), 17); rt(c, 'VHF COMM', X(-.058), Y(.0165), 18, '#a9aaa6'); rt(c, 'MHz', X(.036), Y(-.0195), 17); rt(c, 'kHz', X(.064), Y(-.0195), 17); }, on);
    rKnob('vol1', g, -.0635, -.004, .008); rKnob('cmhz1', g, .036, -.0095, .0076); rKnob('ckhz1', g, .064, -.0095, .0076);
  }
  xpdrUnit(1.092); txt('VA 109   VFE 85   VNO 109   VNE 123 KT\nAEROBATICS AND SPINS PROHIBITED', RX, 1.050, .0056); P.add(mesh(rbox(RW, .030, .004, .002), std(0x24272a, .8), RX, 1.050, .0005));
  // lower strip
  const knob = (r, m) => mesh(lathe([[0, 0], [r * .5, 0], [r * .9, r * .45], [r, r], [r * .88, r * 1.45], [r * .45, r * 1.7], [0, r * 1.72]], 32).rotateX(H), m, 0, 0, .010);
  pull('throttle', -.400, .945, v => .075 * (1 - v), knob(.0185, M.black), 'THROTTLE'); pull('throttle', .030, .945, v => .075 * (1 - v), knob(.0185, M.black), 'THROTTLE'); pull('choke', .085, .945, v => .05 * v, knob(.012, M.yellow), 'CHOKE'); pull('carb', .135, .945, v => .05 * v, knob(.012, M.ivory), 'CARB HEAT');
  for (const [id, x, t] of [['batt', -.165, 'BATT'], ['alt', -.135, 'GENERAT']]) { const b = mesh(rbox(.016, .030, .012, .003), M.redPlastic, x, .945, .005); P.add(mesh(rbox(.021, .036, .004, .002), M.plastic, x, .945, .001), b); bind(id, b, v => { b.rotation.x = lerp(.26, -.26, v); }); txt(t, x, .970, .005); }
  ignKey(-.070, .940);
  [['pump', 'FUEL PUMP'], ['nav', 'NAV'], ['strobe', 'STROBE'], ['bcn', 'BEACON'], ['taxi', 'TAXI'], ['land', 'LANDING']].forEach(([id, t], i) => { const x = .195 + i * .034; rocker(id, P, x, .952, id == 'pump' ? M.redPlastic : M.black, .0125, .024); txt(t, x, .9725, .0046); });
  for (let i = 0; i < 9; i++) { const x = .195 + i * .0215; P.add(mesh(cylZ(.0062, .003, 6), M.alu, x, .908, .003), mesh(cylZ(.0042, .008, 16), M.black, x, .908, .006)); txt(['BATT', 'GEN', 'PUMP', 'COM', 'XPDR', 'GYRO', 'NAV', 'LAND', 'STRB'][i], x, .8955, .0038); }
  for (const [id, y, t] of [['panelLt', .960, 'PANEL LT'], ['radioLt', .918, 'RADIO LT']]) { rKnob(id, P, .418, y, .0088, .014, null, .003); txt(t, .418, y - .0165, .0044); }
  pull('heat', -.325, .945, v => .04 * v, knob(.011, M.ivory), 'CABIN HEAT');
  for (const [x, y] of [[-.44, .985], [.44, .985], [-.44, .888], [.44, .888], [-.20, 1.205], [.20, 1.205]]) P.add(screw(x, y));
  const cmp = dialCompass('gComp', 0, 1.264 + DY, .572, -1); cmp.scale.setScalar(.68); cab.add(cmp);
  const flood = new THREE.PointLight(0xff5a3a, 0, 1.2, 1.2); flood.position.set(0, 1.32, .92); cab.add(flood); live.push(() => { flood.intensity = night && S.batt ? .6 * S.panelLt : 0; glass.color.set(night ? 0 : 0x9b9a9a); glass.opacity = night ? .1 : .3; });   // the red lamp must not colour the view through the canopy
  air.add(cab);

  return model('at3', {
    eye: [.2, 1.43, 1.1], fill: [0, 1.45, 1.25], chase: [[0, 2.9, 11], [0, 1.15, 1.5]], centre: [0, 1.0, 1.4], yokeName: 'sticks',
    solid: [[-.55, .55, -1.33, 2.3], [-.3, .3, 2.3, 4.95], [-1.3, 1.3, 3.9, 4.8], [-3.82, 3.82, .42, 1.78], [-.88, .88, -1.14, -.98]],
    pose(p) {
      const r = p.roll; stab.turn(-(p.pitch > 0 ? 12 : 10) * p.pitch * RD); for (const t of tabs) t.turn((8 * p.trim - 10 * p.pitch) * RD);
      ail.R.turn(-r * (r > 0 ? 20 : 15) * RD); ail.L.turn(r * (r < 0 ? 20 : 15) * RD); rudder.turn(p.rudder * 30 * RD); nose.rotation.y = -p.rudder * 10 * RD; for (const f of flaps) f.set(S.flapPos);
    },
    views: {
      walk: { t: 'Walk-around', in: 0, p: [-4.9, 2.2, -4.9], a: [.1, .95, 1.5] },
      side: { t: 'Side', in: 0, p: [-8.4, 1.7, 1.9], a: [0, 1.0, 1.9] },
      tail: { t: 'Tail', in: 0, p: [3.6, 2.4, 8.4], a: [0, 1.05, 2.5] },
      engine: { t: 'Nose', in: 0, p: [-1.7, 1.55, -2.4], a: [0, 1.02, -.45] },
      ahead: { t: 'Look ahead', in: 1, p: [-.235, 1.505, 1.40], a: [-.228, 1.33, .5], f: 78 },
      pilot: { t: 'Pilot seat', in: 1, p: [-.235, 1.475, 1.14], a: [-.15, 1.16, .3], f: 68 },
      copilot: { t: 'Right seat', in: 1, p: [.235, 1.475, 1.14], a: [.08, 1.16, .3], f: 68 },
      six: { t: 'Flight instruments', in: 1, p: [-.245, 1.225, .93], a: [-.235, 1.152, .47], f: 44 },
      radios: { t: 'Engine and radio', in: 1, p: [.15, 1.235, .95], a: [.15, 1.16, .47], f: 46 },
      lower: { t: 'Switches', in: 1, p: [.03, 1.185, .93], a: [.03, 1.02, .47], f: 60 },
      floor: { t: 'Pedestal', in: 1, p: [0, 1.28, 1.10], a: [0, .74, .56], f: 56 },
      levers: { t: 'Flap lever', in: 1, p: [-.13, 1.22, .88], a: [0, .73, 1.16], f: 56 },
    },
  });
}
const UPY = new THREE.Vector3(0, 1, 0);
