// Extra 300L: a two-seat aerobatic low-wing monoplane. Shapes and positions were measured on the three-view drawing of its handbook, sizes checked against
// the type certificate, paint and fittings from photographs. Built the first time it is chosen, with the other airplanes' shape and gauge helpers.
function buildE300() {
  air = group(); parts = {}; lit = [needleMat, orangeMat]; lamps = {}; screens = []; live.list = []; yokes = group();
  const cab = group(), H = PI / 2, AY = 1.30, Z0 = .675, Z1 = 2.75, G0 = .72, G1 = 2.69, END = 4.95;   // AY = propeller axis. Canopy runs from Z0 to Z1, its glass from G0 to G1. The rudder hinges at END
  const RED = '#c4141c', NAVY = '#14224a', WHITE = '#f5f5f2', REG = 'D-E3L0';   // German marks are letters only, so this is nobody's aircraft

  // ---- body: steel tubes inside, smooth panels outside. Heights are for level flight with the main wheels on y = 0
  const top = curve([[-1.01, 1.455], [-.9, 1.515], [-.6, 1.570], [0, 1.597], [.4, 1.620], [Z0, 1.636], [.9, 1.765], [1.2, 1.885], [1.5, 1.963], [1.87, 2.0], [2.3, 1.985], [Z1, 1.935], [3.5, 1.785], [4.12, 1.662], [4.6, 1.600], [END, 1.555]]);
  const bot = curve([[-1.01, 1.130], [-.95, 1.055], [-.8, .965], [-.5, .855], [0, .766], [.4, .728], [1.2, .735], [2.39, .870], [3.5, .990], [END, 1.130]]);
  const wid = curve([[-1.01, .355], [-.97, .410], [-.85, .455], [-.5, .488], [0, .500], [.7, .475], [1.6, .432], [2.6, .368], [3.5, .235], [4.4, .098], [END, .046]]);
  const mid = curve([[-1.01, 1.30], [-.5, 1.24], [0, 1.19], [1, 1.17], [2.5, 1.27], [END, 1.34]]);
  const nT = curve([[-1.01, 2.4], [-.8, 2.7], [0, 2.8], [.6, 2.6], [1.4, 2.05], [2.75, 1.9], [3.5, 2.0], [END, 2.1]]), nB = curve([[-1.01, 2.4], [-.8, 2.6], [0, 3.0], [1.5, 3.0], [3, 2.5], [END, 2.1]]);
  const { sec, half, ang, both, patch } = hullOf({ top, bot, wid, mid, nT, nB, z0: -1.01, z1: END, uv: s => uv(s) });   // js/airframe.js
  const SILL = 1.455, sill = curve([[Z0, top(Z0)], [.685, 1.57], [.71, 1.495], [.77, SILL], [2.47, SILL], [2.545, 1.475], [2.60, 1.56], [Z1, top(Z1)]]);
  const rim = curve([[G0, top(G0)], [.735, 1.60], [.76, 1.535], [.82, 1.50], [2.43, 1.50], [2.50, 1.52], [2.555, 1.60], [G1, top(G1)]]);
  const sillA = z => ang(z, sill(z)), rimA = z => z < G0 || z > G1 ? H : ang(z, rim(z));

  // ---- paint: white above, red below, parted by a navy line that dips from the cowl to the wing and climbs to the tail
  const PZ = -1.1, PW = 6.1, PY = .6, PH = 1.45, wave = curve([[-1.1, 1.40], [-.6, 1.345], [0, 1.245], [.8, 1.135], [1.7, 1.10], [2.6, 1.165], [3.5, 1.30], [4.3, 1.45], [5, 1.58]]);
  const paintSide = right => canvas(4096, 974, (c, W, Hh) => {
    const k = W / PW, X = z => right ? W - (z - PZ) * k : (z - PZ) * k, Y = y => Hh - (y - PY) / PH * Hh;
    c.fillStyle = WHITE; c.fillRect(0, 0, W, Hh);
    const under = (col, d) => { c.fillStyle = col; c.beginPath(); for (let i = 0; i <= 120; i++) { const z = lerp(PZ, PZ + PW, i / 120); c.lineTo(X(z), Y(wave(z) + d)); } c.lineTo(X(PZ + PW), Hh); c.lineTo(X(PZ), Hh); c.fill(); };
    under(NAVY, .062); under(WHITE, .030); under(RED, .012);
    c.strokeStyle = 'rgba(40,44,52,.55)'; c.lineWidth = 2.5; const seam = (...p) => { c.beginPath(); p.forEach(([z, y]) => c.lineTo(X(z), Y(y))); c.stroke(); };
    seam([-1.1, 1.30], [0, 1.30]); seam([0, .6], [0, 2]); seam([.40, .6], [.40, 1.66]); seam([2.35, .6], [2.35, 1.01], [2.58, 1.416], [5, 1.416]); seam([3.62, 1.416], [3.62, 1.80]);
    const screws = (z0, y0, z1, y1) => { const n = hypot(z1 - z0, y1 - y0) / .11 | 0; for (let i = 0; i <= n; i++) { const x = X(lerp(z0, z1, i / n)), y = Y(lerp(y0, y1, i / n)); c.fillStyle = '#9b9fa5'; c.beginPath(); c.arc(x, y, 4, 0, 7); c.fill(); c.strokeStyle = '#3c4046'; c.lineWidth = 1.3; c.beginPath(); c.moveTo(x - 2.5, y - 2.5); c.lineTo(x + 2.5, y + 2.5); c.stroke(); } };
    screws(-.93, 1.318, -.06, 1.318); screws(-.022, .82, -.022, 1.58); screws(.022, .82, .022, 1.58); screws(.42, .78, .42, 1.6); screws(2.60, 1.434, 4.8, 1.434); screws(2.38, .9, 2.38, 1.0);
    c.fillStyle = NAVY; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `700 ${.19 * k}px "Arial Narrow",Arial,sans-serif`; c.fillText(REG, X(3.20), Y(1.545));
    c.font = `italic 700 ${.10 * k}px Arial,sans-serif`; c.fillText('EXTRA 300L', X(-.42), Y(1.468));
    for (let i = 0; i < 6; i++) { c.fillStyle = '#17191b'; c.beginPath(); c.roundRect(X(-.36 + i * .055) - .017 * k, Y(.955), .034 * k, .105 * k, 5); c.fill(); }   // louvres that let the warm air out
  });
  const gloss = o => new THREE.MeshPhysicalMaterial({ roughness: .26, clearcoat: .9, clearcoatRoughness: .08, ...o }), both2 = m => { const k = m.clone(); k.side = THREE.DoubleSide; return k; };
  const white = gloss({ color: 0xf5f5f2, side: THREE.DoubleSide }), red = gloss({ color: new THREE.Color(RED), side: THREE.DoubleSide }), navy = gloss({ color: new THREE.Color(NAVY), side: THREE.DoubleSide }), dark = both2(M.blackMatte);
  const uv = s => (x, y, z) => { const u = (z - PZ) / PW; return [s > 0 ? 1 - u : u, (y - PY) / PH]; };
  const skin = { '-1': gloss({ map: paintSide(false), side: THREE.DoubleSide }), 1: gloss({ map: paintSide(true), side: THREE.DoubleSide }) };
  const trim = std(0x8d9299, .85, 0, { side: THREE.DoubleSide, bumpMap: gSkin, bumpScale: .4 }), trimDk = std(0x3c4046, .85, 0, { side: THREE.DoubleSide });
  const glass = new THREE.MeshPhysicalMaterial({ color: 0x9b9a9a, transparent: true, opacity: .26, roughness: .03, envMapIntensity: 1.6, side: THREE.DoubleSide, depthWrite: false });

  const cowlTop = group(), split = z => ang(z, 1.30), FC = -1.01;
  const HA = [half(.8, SILL), SILL, .8], HB = [half(2.45, SILL), SILL, 2.45], canopy = group(), Cn = hinge(canopy, HA, [HB[0] - HA[0], 0, HB[2] - HA[2]]); canopy.userData.dyn = true; canopy.userData.ctl = 'canopy'; air.add(Cn, cowlTop);
  const WN = [1.90, 2.20, 1.535, 1.705], wa = z => ang(z, WN[2]), wb = z => ang(z, WN[3]);   // small window in the left side of the canopy
  for (const s of [-1, 1]) {
    air.add(patch(s, FC, 0, -H, split, 60, 40, skin[s], 0, false, 1.6), patch(s, 0, Z0, -H, H, 20, 72, skin[s]), patch(s, Z0, Z1, -H, sillA, 110, 50, skin[s], 0, false, 0), patch(s, Z1, END, -H, H, 90, 60, skin[s]));
    cowlTop.add(patch(s, FC, 0, split, H, 60, 36, skin[s], 0, false, 1.6), patch(s, FC + .02, -.002, split, H, 30, 24, trimDk, .006, true, 1.6));
    cab.add(patch(s, .10, Z0, -H, H, 12, 40, trimDk, .02, true), patch(s, Z0, 2.62, -H, sillA, 80, 40, trim, .02, true));
    const pane = (za, zb, a, b, nz, na, e = 1) => canopy.add(patch(s, za, zb, a, b, nz, na, glass, .004, false, e));
    if (s > 0) pane(G0, G1, z => rimA(z) - .012, H, 100, 40, 0); else { pane(G0, WN[0], z => rimA(z) - .012, H, 60, 40); pane(WN[1], G1, z => rimA(z) - .012, H, 40, 40); pane(WN[0], WN[1], z => rimA(z) - .012, wa, 10, 4); pane(WN[0], WN[1], wb, H, 10, 26); }
    canopy.add(patch(s, Z0, Z1, sillA, rimA, 150, 10, white, -.001, false, 0), patch(s, Z0, Z1, sillA, rimA, 150, 8, trimDk, .012, true, 0));
    const edge = (y, a, b, off) => Array.from({ length: 91 }, (_, i) => { const z = lerp(a, b, both(i / 90)), p = sec(z, y(z), off); return [s * p[0], p[1], z]; });
    air.add(mesh(tube(edge(sillA, Z0, Z1, .001), .0035, 180, false, 6), M.rubber)); canopy.add(mesh(tube(edge(rimA, G0, G1, .0005), .003, 180, false, 6), M.rubber));
    cab.add(mesh(tube(edge(z => ang(z, sill(z) - .014), .80, 2.44, .026), .013, 60, false, 8), trimDk));
  }
  { // the clear-view window swings inward on its upper edge
    const o = sec(WN[0], wb(WN[0]), .004), e = sec(WN[1], wb(WN[1]), .004), line2 = []; for (let i = 0; i < 48; i++) { const t = i / 12, k = t % 1, [z, y] = t < 1 ? [lerp(WN[0], WN[1], k), WN[2]] : t < 2 ? [WN[1], lerp(WN[2], WN[3], k)] : t < 3 ? [lerp(WN[1], WN[0], k), WN[3]] : [WN[0], lerp(WN[3], WN[2], k)], p = sec(z, ang(z, y), .003); line2.push([-p[0], p[1], z]); }
    canopy.add(mesh(tube(line2, .0045, 120, true, 6), trimDk)); const m = sec(2.05, ang(2.05, 1.56), .012), w = hinge(group(patch(-1, WN[0], WN[1], wa, wb, 10, 8, glass, .006), mesh(tube(line2, .0032, 120, true, 6), trimDk), mesh(ball(.012), M.black, -m[0], m[1], 2.05)), [-o[0], o[1], WN[0]], [-(e[0] - o[0]), e[1] - o[1], WN[1] - WN[0]]); canopy.add(w); bind('winL', w, v => w.turn(-1.2 * v));
  }
  { // two handles on the left, joined by a rod so one pull opens both; the canopy leans on a strap when open
    const hs = [1.12, 2.02].map(z => at(group(mesh(cylX(.012, .03), M.chrome), mesh(rbox(.012, .018, .085, .005), M.redPlastic, .012, 0, -.036)), -(half(z, 1.478) - .030), 1.478, z)); canopy.add(...hs, rod([-(half(1.12, 1.478) - .022), 1.478, 1.12], [-(half(2.02, 1.478) - .022), 1.478, 2.02], .0045, M.steel));
    const belt = mesh(rbox(.022, 1, .003, .001), M.belt), a = V(half(2.38, 1.40) - .05, 1.40, 2.38), q = V(-.20, 1.93, 2.38), oV = V(...HA), ax = V(HB[0] - HA[0], 0, HB[2] - HA[2]).normalize(), t = V(0, 0, 0); belt.userData.dyn = true; cab.add(belt);
    bind('canopy', hs[1], v => { Cn.turn(-1.45 * v); for (const h of hs) h.rotation.x = .9 * min(1, v * 5); t.copy(q).sub(oV).applyAxisAngle(ax, -1.45 * v).add(oV); belt.visible = v > .04; belt.position.copy(a).lerp(t, .5); belt.scale.y = a.distanceTo(t); belt.quaternion.setFromUnitVectors(UPY, t.clone().sub(a).normalize()); });
    parts.canopy.out = [canopy];
  }

  // ---- nose: the face of the cowl with an air intake each side of the spinner and a small one below
  {
    const face = (r, a, dz = 0) => { const q = sec(FC, abs(a) > H ? sign(a) * (PI - abs(a)) : a); return [q[0] * r * (abs(a) > H ? -1 : 1), lerp(AY, q[1], r), FC - .035 * (1 - r ** 6) + dz]; };
    for (const [m, a, b] of [[red, -PI, 0], [white, 0, PI]]) air.add(mesh(surf((u, v) => face(u, lerp(a, b, v)), 14, 40, { flip: true }), m));
    for (const s of [-1, 1]) {
      const on = (r, a, dz) => { const x = s * (.262 + .078 * r * sign(cos(a)) * pow(abs(cos(a)), .7)), y = AY - .012 + .082 * r * sign(sin(a)) * pow(abs(sin(a)), .7); return [x, y, FC - .037 + dz]; };
      air.add(mesh(surf((u, v) => on(u, v * 2 * PI, -.0005), 4, 40, { flip: s < 0 }), dark), mesh(tube(Array.from({ length: 40 }, (_, i) => on(1, i / 40 * 2 * PI, 0)), .010, 90, true, 8), white));
      for (let i = -2; i <= 2; i++) air.add(mesh(rbox(.14, .003, .004, .001), M.alu, s * .262, AY - .012 + i * .026, FC - .039));   // cylinder fins behind it
    }
    air.add(mesh(rbox(.17, .075, .26, .022), red, 0, 1.050, -.895), mesh(rbox(.140, .046, .004, .002), M.blackMatte, 0, 1.048, -1.025));
    for (const s of [-1, 1]) air.add(mesh(tube([[s * .20, .93, -.36], [s * .215, .82, -.26], [s * .215, .735, -.14], [s * .215, .700, .02]], .031, 30), M.exhaust), mesh(cylZ(.026, .004), M.black, s * .215, .699, .0205));
  }
  // ---- propeller: three wide wooden blades in grey plastic skins with red tips
  prop = at(group(), 0, AY, -1.17); propBlur = mesh(new THREE.RingGeometry(.17, 1.0, 72), new THREE.MeshBasicMaterial({ color: 0x2b2e33, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }), 0, AY, -1.172); propBlur.castShadow = false;
  {
    const sp = Array.from({ length: 25 }, (_, i) => [.165 * pow(sin(i / 24 * H), .82), lerp(-.27, .10, i / 24)]);
    prop.add(mesh(lathe(sp).rotateX(H), white), mesh(cylZ(.165, .008, 48), M.alu, 0, 0, .103), mesh(cylZ(.075, .05), M.darkSteel, 0, 0, .13));
    const btex = canvas(512, 64, (c, W, Hh) => { const X = r => (r - .12) / .88 * W; c.fillStyle = '#4b5057'; c.fillRect(0, 0, W, Hh); c.fillStyle = '#c3c6ca'; c.fillRect(X(.5), Hh * .46, W, Hh * .08); c.fillStyle = RED; c.fillRect(X(.86), 0, W, Hh); c.fillStyle = WHITE; c.fillRect(X(.81), 0, X(.86) - X(.81), Hh); });
    const blade = bladeGeo(.12, 1.0, curve([[.12, .085], [.25, .135], [.45, .165], [.75, .142], [.93, .098], [1, .045]]), curve([[.12, .075], [.25, .042], [.5, .021], [1, .006]]), curve([[.12, 1.0], [.3, .74], [.6, .46], [1, .30]]));
    for (const k of [0, 1, 2]) { const b = mesh(blade, new THREE.MeshStandardMaterial({ map: btex, roughness: .45, side: THREE.DoubleSide })); b.rotation.z = k * PI * 2 / 3; prop.add(b, at(mesh(cyl(.034, .05, 24), M.darkSteel), -sin(k * PI * 2 / 3) * .145, cos(k * PI * 2 / 3) * .145, 0, 0, 0, k * PI * 2 / 3)); }
    bind('prop', prop); air.add(prop, propBlur);
  }
  { // ---- under the cowl: six cylinders, three a side, inverted oil system, battery on the firewall
    const E = group(), cy = 1.20; air.add(E); const pipe = (pts, r, m) => E.add(mesh(tube(pts, r, 40), m)), fire = mesh(surf((u, v) => { const a = (v - .5) * 2 * PI, q = sec(-.004, abs(a) > H ? sign(a) * (PI - abs(a)) : a, .012); return [q[0] * u * (abs(a) > H ? -1 : 1), lerp(1.2, q[1], u), -.004]; }, 1, 72), std(0xb9bdbd, .5, .5, { side: THREE.DoubleSide })); E.add(fire);
    E.add(mesh(rbox(.21, .20, .66, .03), M.engGrey, 0, cy, -.55), mesh(cylZ(.10, .12, 32), M.engGrey, 0, AY - .02, -.92), mesh(cylZ(.14, .02, 48), M.steel, 0, AY - .01, -.97), mesh(rbox(.30, .10, .52, .03), M.alu, 0, cy - .15, -.50), mesh(rbox(.26, .20, .14, .02), M.engGrey, 0, cy + .01, -.15));
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
      const z = -.80 + i * .22 + (s > 0 ? .035 : 0); E.add(mesh(cylX(.066, .20, 28), M.darkSteel, s * .20, cy, z), mesh(rbox(.075, .15, .17, .02), M.engGrey, s * .335, cy, z), mesh(rbox(.022, .10, .13, .01), white, s * .378, cy, z)); for (let f = 0; f < 9; f++) E.add(mesh(cylX(.083, .0035, 28), M.steel, s * (.125 + f * .0175), cy, z));
      for (const y of [-.045, .045]) E.add(rod([s * .10, cy + .075 * sign(y), z + .03], [s * .32, cy + y, z + .03], .008, M.steel)); pipe([[s * .33, cy - .06, z], [s * (.27 + .02 * i), cy - .12 - .025 * i, z + .05], [s * .22, cy - .18 - .035 * i, min(-.38, z + .20)], [s * .20, .93, -.36]], .021, M.exhaust); pipe([[s * .30, cy + .07, z], [s * .26, cy + .14, z], [s * .08, cy + .12, -.2]], .0045, M.orange); pipe([[s * .30, cy - .06, z - .04], [s * .24, cy - .13, z - .03], [s * .14, cy - .15, -.5]], .020, M.alu);
    }
    for (const s of [-1, 1]) E.add(mesh(cylZ(.045, .12), M.black, s * .07, cy + .09, -.10)); E.add(mesh(rbox(.18, .16, .12, .008), M.black, -.30, 1.40, -.08), mesh(cylZ(.035, .18), M.zinc, .09, cy + .13, -.20), mesh(cylZ(.055, .10, 28), M.alu, .29, 1.42, -.07)); pipe([[.29, 1.42, -.12], [.20, 1.36, -.25], [.06, cy + .10, -.3]], .012, M.blackMatte); pipe([[-.05, cy + .10, -.45], [-.2, 1.40, -.3], [-.32, 1.33, -.04]], .009, M.copper);
    for (const [x, y] of [[-.28, 1.02], [.28, 1.02], [-.26, 1.42], [.26, 1.42]]) E.add(rod([x, y, -.01], [x * .42, lerp(cy, y, .5), -.25], .011, white));
    E.add(rod([-.10, cy + .08, -.30], [-.17, cy + .26, -.30], .012, M.steel), mesh(cyl(.020, .03, 14), M.yellow, -.176, cy + .275, -.30, 0, 0, .37)); const t = label('LYCOMING  AEIO-540-L1B5\n300 HP  2700 RPM', .017, { bg: '#c7c2b2', fg: '#222' }); at(t, 0, cy + .1025, -.62, -H); E.add(t);
    bind('cowl', cowlTop, v => { cowlTop.position.set(-.12 * v, .66 * v, -.05 * v); cowlTop.rotation.z = .12 * v; });
    const f = d => (u, v) => { const p = sec(lerp(-.38, -.22, u), lerp(.86, 1.16, v), -d); return [-p[0], p[1], p[2]]; }, h = sec(-.3, 1.16), m = sec(-.3, .89, -.004), d = hinge(group(mesh(surf(f(.003), 10, 10), white), mesh(cylZ(.008, .02), M.steel, -m[0], m[1], -.30)), [-h[0], h[1] + .003, 0], [0, 0, 1]); cowlTop.add(mesh(surf(f(.0012), 10, 10), dark), d); bind('oilDoor', d, v => d.turn(-1.5 * v));
  }

  const { ail, elev, tab, rudder, tail } = e300Wing({ RED, NAVY, WHITE, REG, white, red, navy, gloss, half, uv, sec, H, dark });
  e300Cab({ cab, sec, half, ang, patch, sillA, top, bot, trim, trimDk, dark, glass, H, REG });
  air.add(cab);

  return model('e300', {
    eye: [0, 1.80, 2.14], fill: [0, 1.88, 1.9, 3.1], chase: [[0, 3.1, 11.5], [0, 1.35, 1.6]], centre: [0, 1.25, 1.9], yokeName: 'sticks',
    solid: [[-.52, .52, -1.44, 2.6], [-.3, .3, 2.6, 5.55], [-1.6, 1.6, 4.2, 5.3], [-4.05, 4.05, .3, 2.0], [-1.0, 1.0, -1.25, -1.05]],
    pose(p) {
      for (const q of elev) q.turn(-p.pitch * 25 * RD); tab.turn(p.trim * 15 * RD); ail.R.turn(-p.roll * 30 * RD); ail.L.turn(p.roll * 30 * RD); rudder.turn(p.rudder * 30 * RD); tail.rotation.y = p.rudder * 30 * RD;
    },
    views: {
      walk: { t: 'Walk-around', in: 0, p: [-5.2, 2.5, -4.6], a: [.2, 1.2, 1.7] },
      side: { t: 'Side', in: 0, p: [-9.6, 1.9, 2.0], a: [0, 1.25, 2.0] },
      tail: { t: 'Tail', in: 0, p: [4.0, 2.9, 9.2], a: [0, 1.3, 2.6] },
      engine: { t: 'Nose', in: 0, p: [-1.9, 1.9, -2.7], a: [0, 1.2, -.5] },
      ahead: { t: 'Look ahead', in: 1, p: [0, 1.86, 2.24], a: [0, 1.62, 1.0], f: 78 },
      pilot: { t: 'Pilot seat', in: 1, p: [0, 1.80, 2.14], a: [0, 1.42, 1.5], f: 72 },
      wing: { t: 'Look left', in: 1, p: [0, 1.83, 2.14], a: [-3, 1.42, 1.5], f: 72 },
      front: { t: 'Front seat', in: 1, p: [0, 1.76, 1.36], a: [0, 1.50, .6], f: 72 },
      six: { t: 'Instruments', in: 1, p: [0, 1.60, 2.03], a: [0, 1.495, 1.62], f: 52 },
      lower: { t: 'Switches', in: 1, p: [0, 1.52, 1.92], a: [0, 1.39, 1.62], f: 52 },
      levers: { t: 'Left side', in: 1, p: [.10, 1.70, 2.12], a: [-.36, 1.28, 1.72], f: 56 },
      floor: { t: 'Right side', in: 1, p: [-.10, 1.70, 2.14], a: [.36, 1.22, 1.80], f: 56 },
    },
  });
}

// Wing, landing gear and tail
function e300Wing({ RED, NAVY, WHITE, REG, white, red, navy, gloss, half, uv, sec, H, dark }) {
  const WY = 1.01, SPAN = 4.0, LE = x => .276 + .066 * x, TE = x => 2.212 - .2015 * x, HL = .765, ail = {};   // straight, no dihedral, no incidence, the same curve above and below
  const wingAt = x => ({ p: [x, WY, LE(x)], ch: TE(x) - LE(x), t: lerp(.15, .12, x / SPAN), m: 0 }), span = (a, b) => t => wingAt(lerp(a, b, t)), up = (x, c) => { const q = wingAt(x); return q.ch * max(naca(c, q.t), .0012); };
  // upper side in the top half of the picture, lower side in the bottom half
  const tex = canvas(4096, 4096, (c, W, W2) => {
    const Hh = W2 / 2, X = x => x / 4.1 * W, Z = (z, o = 0) => o + (z - .2) / 2.1 * Hh, band = (col, a, b, o) => { c.fillStyle = col; c.beginPath(); for (const x of [.2, 4.1]) c.lineTo(X(x), Z(LE(x) + a(x), o)); for (const x of [4.1, .2]) c.lineTo(X(x), Z(LE(x) + b(x), o)); c.fill(); };
    c.fillStyle = WHITE; c.fillRect(0, 0, W, Hh); const w = x => lerp(.52, .20, x / 4); band(RED, () => -.1, w, 0); band(NAVY, x => w(x) + .035, x => w(x) + .085, 0);
    c.fillStyle = RED; c.fillRect(0, Hh, W, Hh); for (let x = 1.35; x < 3.9; x += .62) { c.fillStyle = WHITE; c.beginPath(); c.moveTo(X(x), Z(LE(x) - .05, Hh)); c.lineTo(X(x + .30), Z(LE(x) - .05, Hh)); c.lineTo(X(x + .16), Z(2.3, Hh)); c.lineTo(X(x - .14), Z(2.3, Hh)); c.fill(); }   // stripes below, so a judge sees which side is up
    c.strokeStyle = 'rgba(50,54,60,.4)'; c.lineWidth = 3; for (const o of [0, Hh]) for (const x of [.98, 2.2]) { c.beginPath(); c.arc(X(x), Z(LE(x) + .72, o), 34, 0, 7); c.stroke(); }
  });
  const mat = gloss({ map: tex }), O = { uvf: (x, y, z) => [x / 4.1, 1 - (z - .2) / 4.2 - (y < WY - .0005 ? .5 : 0)] };
  const cap = (at_, x0, a, b, r, m, flip) => mesh(surf((u, v) => { const q = at_(x0), c = lerp(a, b, u), h = q.ch * max(naca(c, q.t), .0012), t = (v - .5) * PI; return [x0 + r * cos(t) * min(1, h / .02), q.p[1] + h * sin(t), q.p[2] + c * q.ch]; }, 40, 14, { flip }), m);
  for (const s of [-1, 1]) {
    const w = group(), side = s < 0 ? 'L' : 'R'; w.scale.x = s; air.add(w);
    w.add(foil(span(.37, SPAN), 0, HL, mat, { ...O, ns: 40, nc: 72 }), foil(span(.37, .985), HL, 1, mat, O), cap(wingAt, SPAN, 0, HL, .035, red, true));
    const h = wingAt(1), k = wingAt(SPAN), hz = q => q.p[2] + (HL + .045) * q.ch, a = hinge(group(foil(span(1.0, SPAN), HL + .008, 1, mat, { ...O, ns: 60, nose: .09 }), cap(wingAt, SPAN, HL + .008, 1, .035, red, true)), [1, WY, hz(h)], [SPAN - 1, 0, hz(k) - hz(h)]); w.add(a); ail[side] = a;
    { // spade: a plate on an arm under the aileron that helps the pilot push it
      const x = 2.45, q = wingAt(x), z = hz(q), y = WY - up(x, .80); a.children[0].add(rod([x, y + .01, z + .03], [x, y - .15, z - .05], .011, M.darkSteel), rod([x, y - .15, z - .05], [x, y - .165, z - .24], .009, M.darkSteel), mesh(rbox(.30, .006, .17, .002, .03), navy, x, y - .165, z - .27, .03)); for (const xx of [1.12, 2.45, 3.8]) w.add(mesh(rbox(.014, .030, .09, .004), M.alu, xx, WY - up(xx, HL) - .006, LE(xx) + (HL + .02) * wingAt(xx).ch)); }
    // fairing where the wing meets the body, above and below, running out behind the trailing edge
    for (const g of [-1, 1]) air.add(mesh(surf((u, v) => { const c = lerp(.012, 1.16, u), z = LE(.45) + c * (TE(.45) - LE(.45)), y = WY + g * (c < 1 ? up(.45, c) : .0012), r = .002 + .042 * smooth(0, .25, c) * smooth(1.16, .96, c), a0 = half(z, y + g * r), b0 = half(z, y), t = v, A = (1 - t) ** 2, B = 2 * t * (1 - t), C = t * t; return [s * (A * (a0 - .002) + B * (b0 + .003) + C * (max(a0, b0) + r)), y + g * (A * r + B * .002 + C * .0012), z]; }, 60, 10, { flip: s * g > 0, uvf: uv(s) }), red));
    // lamps in the tip and the frame the pilot sights along to fly exact lines
    const y0 = WY, tx = SPAN + .034, tz = LE(4) + .30; for (const [id, dz, r, col, p, g] of [['nav', 0, .018, s < 0 ? 0xff2a1c : 0x18ff6a, 2, .5], ['strobe', .06, .018, 0xffffff, 9, 1.6]]) lamp(id, w, ball(r).scale(1, 1, 1.3), tx, y0, tz + dz, col, p, g); w.add(mesh(rbox(.016, .036, .15, .006), dark, tx - .006, y0, tz + .03));
    const F0 = [SPAN + .05, y0, LE(4) + .52], tri = [[0, .46, -.42], [0, .46, .42], [0, -.36, 0]].map(q => [F0[0] + .02, F0[1] + q[1], F0[2] + q[2]]); for (let i = 0; i < 3; i++) w.add(rod(tri[i], tri[(i + 1) % 3], .0055, M.steel), rod([F0[0] - .03, F0[1], F0[2]], tri[i], .0045, M.steel));
    // fuel cap over the leading-edge tank
    { const x = 1.55, c = .16, q = wingAt(x), y = WY + up(x, c), n = Math.atan2(up(x, c + .03) - up(x, c - .03), .06 * q.ch), hd = at(group(mesh(cyl(.042, .005, 32), M.darkSteel)), x, y, LE(x) + c * q.ch, -n), cp = group(mesh(cyl(.034, .010, 32), M.redPlastic, 0, .007, 0), mesh(rbox(.050, .010, .010, .003), M.alu, 0, .015, 0)); hd.add(cp); w.add(hd); bind('cap' + side, cp, v => { cp.position.y = .10 * sin(min(1, v) * PI) + .012 * v; cp.position.z = .11 * v; cp.rotation.y = 3 * v; }); const l = label('AVGAS 100LL\n60 L', .014, { bg: '#f5f5f2', fg: '#a01818' }); at(l, 0, .003, .075, -H); l.scale.x = s; hd.add(l); }
    w.add(mesh(surf((u, v) => { const c = lerp(.30, .97, v), x = lerp(.50, .74, u); return [x, WY + up(x, c) + .002, LE(x) + c * wingAt(x).ch]; }, 4, 24, { flip: true }), dark));   // black step to climb in over
    // one glass-fibre spring bends out to both wheels
    const L = [curve([[0, 0], [.3, .30], [.6, .60], [.85, .80], [1, .845]]), curve([[0, .790], [.3, .735], [.6, .560], [.85, .330], [1, .200]])]; air.add(mesh(surf((u, v) => { const t = u, e = .001, dx = L[0](min(1, t + e)) - L[0](max(0, t - e)), dy = L[1](min(1, t + e)) - L[1](max(0, t - e)), n = hypot(dx, dy) || 1, a = v * 2 * PI, th = lerp(.022, .014, t), ch = lerp(.085, .052, t); return [s * (L[0](t) - dy / n * th * sin(a)), L[1](t) + dx / n * th * sin(a), lerp(.40, .30, t) + ch * cos(a)]; }, 40, 24, { flip: s < 0 }), red));
    air.add(at(wheel(.18, .125), s * .9, .18, .29)); { const pt = spatPt(.96, .205, .255), g = at(group(), s * .9, .235, -.09), part = (a, b, m) => mesh(surf((u, v) => pt(u * u * (3 - 2 * u) * .35 + u * .65, lerp(a, b, v)), 56, 26), m); g.add(part(-PI - .25, .25, red), part(.25, PI - .25, white), mesh(surf((u, v) => { const p = pt(1, v * 2 * PI); return [p[0] * u, .018 + (p[1] - .018) * u, .96]; }, 2, 32), red)); for (const k of [-1, 1]) g.add(mesh(surf((u, v) => { const t = lerp(.03, .98, u), p = pt(t, (k > 0 ? .25 : PI - .25) + lerp(-.05, .05, v), 1.006); return p; }, 40, 2), navy)); air.add(g); }
  }
  const chocks = group(); for (const z of [-1, 1]) chocks.add(mesh(extrude(poly([[-.09, 0], [.09, 0], [.05, .08], [-.01, .09]]), .22).rotateY(z > 0 ? H : -H), M.yellow, -.9 + (z > 0 ? -.11 : .11), 0, .285 + z * .20)); chocks.add(mesh(tube([[-1.02, .05, .11], [-1.14, .012, .19], [-1.12, .012, .41], [-1.02, .05, .46]], .006, 24), M.black)); air.add(chocks); bind('chocks', chocks, v => { chocks.position.x = -.9 * (1 - v); });
  { // landing lamp behind a window in the left leading edge, pitot tube on an arm ahead of the wing
    const x = 1.05, q = wingAt(x), lens = new THREE.MeshPhysicalMaterial({ color: 0xdfe8ee, transparent: true, opacity: .45, roughness: .04, side: THREE.DoubleSide, depthWrite: false });
    air.add(mesh(surf((u, v) => { const xx = lerp(x - .11, x + .11, u), k = lerp(-.21, .21, v); return [-xx, WY + sign(k) * up(xx, k * k) * 1.02, LE(xx) + k * k * wingAt(xx).ch - .003]; }, 4, 26), dark), mesh(surf((u, v) => { const xx = lerp(x - .115, x + .115, u), k = lerp(-.22, .22, v); return [-xx, WY + sign(k) * up(xx, k * k) * 1.03, LE(xx) + k * k * wingAt(xx).ch - .006]; }, 4, 26), lens));
    for (const d of [-.05, .05]) lamp('land', air, cylZ(.034, .008, 28), -x + d, WY, LE(x) - .006, 0xfff3d6, 0, 1.0, 0xffffff); beam('land', [-x, WY, LE(x) - .10], [-x * .8, .2, -14]);
    const px_ = 2.9, w = group(), y = WY - .02, z = LE(px_), tubes = [mesh(tube([[px_, y, z + .06], [px_, y - .02, z - .05], [px_, y - .025, z - .16], [px_, y - .025, z - .33]], .0085, 30), M.alu), mesh(cylZ(.012, .10), M.alu, px_, y - .025, z - .22)]; w.scale.x = -1; w.add(...tubes); air.add(w);
    const cover = group(mesh(rbox(.034, .034, .16, .01), M.redPlastic, px_, y - .025, z - .27), mesh(rbox(.05, .22, .003, .001), M.redPlastic, px_, y - .145, z - .20)), t = label('REMOVE BEFORE FLIGHT', .018, { fg: '#fff' }); at(t, px_, y - .145, z - .2025, 0, PI, H); t.scale.y = -1; cover.add(t); w.add(cover); bind('pitotCover', cover, v => { cover.position.set(0, -.4 * (1 - v), -.25 * (1 - v)); cover.visible = v > .02; }); for (const m of tubes) bind('pitotCover', m);
  }

  // ---- tail: cruciform, the rudder's top reaches forward over the fin as a balance
  const YT = 2.53, YH = 2.35, HZ = 4.95, finLE = y => { const k = clamp((y - YT + .09) / .09); return 4.34 + (min(y, YT) - 1.69) * .40 + .10 * k * k; }, rTE = y => lerp(5.53, 5.21, clamp((y - 1.20) / 1.33)) - .06 * clamp((y - YT + .07) / .07) ** 2 - .10 * clamp((1.26 - y) / .13) ** 2;
  const TH = y => lerp(.118, .075, clamp((y - 1.6) / .93)), T = (y, z) => { const L = finLE(y); return max(.0008, naca(clamp((z - L) / (5.55 - L)), 1) * TH(y)); };
  const tt = right => canvas(1024, 1200, (c, W, Hh) => { const X = z => right ? W - (z - 4.2) / 1.4 * W : (z - 4.2) / 1.4 * W, Y = y => Hh - (y - 1.05) / 1.55 * Hh; c.fillStyle = WHITE; c.fillRect(0, 0, W, Hh);
    const over = (col, d) => { c.fillStyle = col; c.beginPath(); c.moveTo(X(4.2), Y(1.92 + d)); c.quadraticCurveTo(X(4.9), Y(1.98 + d), X(5.6), Y(2.42 + d)); c.lineTo(X(5.6), 0); c.lineTo(X(4.2), 0); c.fill(); }; over(NAVY, 0); over(WHITE, .045); over(RED, .065); const low = (col, d) => { c.fillStyle = col; c.beginPath(); c.moveTo(X(4.2), Y(1.43 + d)); c.lineTo(X(5.6), Y(1.69 + d)); c.lineTo(X(5.6), Hh); c.lineTo(X(4.2), Hh); c.fill(); }; low(NAVY, .062); low(WHITE, .030); low(RED, .012);
    c.save(); c.translate(X(4.95), Y(2.30)); c.fillStyle = WHITE; c.font = 'italic 700 78px Arial,sans-serif'; c.textAlign = 'center'; c.fillText('300L', 0, 0); c.restore(); });
  const fm = [false, true].map(r => gloss({ map: tt(r), side: THREE.DoubleSide })), uvT = (x, y, z, s) => { const u = (z - 4.2) / 1.4; return [s > 0 ? 1 - u : u, (y - 1.05) / 1.55]; }, slab = (a, b, za, zb, o) => tailPiece(T, a, b, za, zb, fm, uvT, o);
  air.add(slab(1.56, YH - .004, finLE, () => HZ - .004, { le: true, ny: 40 }));
  const R = group(slab(1.135, YH - .004, () => HZ + .002, rTE, { nose: true, ny: 40 }), slab(YH - .004, YH + .004, () => HZ + .002, rTE, { ny: 1 }), slab(YH + .004, YT, finLE, rTE, { le: true }), mesh(rbox(.004, .20, .035, .001), red, 0, 1.75, rTE(1.75) + .012)); lamp('nav', R, ball(.012), 0, 2.05, rTE(2.05) + .006, 0xffffff, .6, .35);
  const rudder = hinge(R, [0, 1.13, HZ], [0, 1, 0]); air.add(rudder); for (const y of [1.78, 2.25]) air.add(mesh(cyl(.011, .05, 14), M.steel, 0, y, HZ));
  const SY = 1.53, sLE = x => 4.27 + .17 * x, sTE = x => 5.305 - .072 * x, SX = 1.6, EH = 4.986, stAt = x => ({ p: [x, SY, sLE(x)], ch: sTE(x) - sLE(x), t: .10, m: 0 }), st = (a, b, cut) => t => ({ ...stAt(lerp(a, b, t)), cut: cut ? cut * (1 - t) : 0 }), HC = .69, elev = []; let tab;
  const stex = canvas(1024, 1400, (c, W, W2) => { const Hh = W2 / 2; c.fillStyle = WHITE; c.fillRect(0, 0, W, Hh); c.fillStyle = RED; c.fillRect(0, Hh, W, Hh); const X = x => x / 1.7 * W, Z = z => (z - 4.2) / 1.2 * Hh, b = (col, a, d) => { c.fillStyle = col; c.beginPath(); c.moveTo(0, Z(sLE(0) + a)); c.lineTo(W, Z(sLE(1.7) + a)); c.lineTo(W, Z(sLE(1.7) + d)); c.lineTo(0, Z(sLE(0) + d)); c.fill(); }; b(RED, -.1, .20); b(NAVY, .22, .25); }), sm = gloss({ map: stex }), SO = { uvf: (x, y, z) => [x / 1.7, 1 - (z - 4.2) / 2.4 - (y < SY - .0005 ? .5 : 0)] };
  for (const s of [-1, 1]) {
    const g = group(); g.scale.x = s; air.add(g); g.add(foil(st(.02, SX), 0, HC, sm, { ...SO, ns: 24, nc: 56 }), cap(stAt, SX, 0, HC, .022, red, true));
    const e = group(foil(st(.10, SX, .42), HC + .008, s > 0 ? .890 : 1, sm, { ...SO, ns: 24, nose: .08 }), cap(stAt, SX, HC + .008, 1, .022, red, true)); if (s > 0) e.add(foil(st(.80, SX), .890, 1, sm, { ...SO, ns: 14 })); const E = hinge(e, [0, SY, EH], [1, 0, 0]); g.add(E); elev.push(E);
    if (s > 0) { const q = .905; tab = hinge(foil(st(.215, .79), .8925, 1, sm, { ...SO, ns: 12 }), [.215, SY, sLE(.215) + q * stAt(.215).ch], [.575, 0, (sLE(.79) + q * stAt(.79).ch) - (sLE(.215) + q * stAt(.215).ch)]); e.add(tab, rod([.30, SY - .028, EH + .02], [.30, SY - .020, 5.23], .0035, M.steel)); }
    for (const x of [.35, 1.40]) g.add(mesh(rbox(.012, .03, .06, .003), M.alu, x, SY, EH - .02));
  }
  air.add(mesh(cylX(.013, .30, 16), M.steel, 0, SY, EH));
  // tail wheel on a leaf spring, turned by the pedals
  const tail = at(group(), 0, 0, 5.49); tail.userData.dyn = true; { const wh = at(wheel(.065, .045), 0, .975, .03); tail.add(wh, mesh(cyl(.014, .09, 16), M.steel, 0, 1.075, -.02), mesh(rbox(.066, .016, .05, .004), M.darkSteel, 0, 1.048, 0), mesh(cylX(.008, .072, 12), M.steel, 0, .975, .03)); for (const k of [-1, 1]) tail.add(mesh(rbox(.007, .085, .034, .003), M.darkSteel, k * .030, 1.008, .018, -.25)); air.add(tail); }
  air.add(mesh(surf((u, v) => { const a = v * 2 * PI, z = lerp(4.72, 5.485, u), y = lerp(1.118, 1.115, u) + .006 * sin(u * PI); return [.026 * cos(a) * lerp(1.2, .8, u), y + .008 * sin(a), z]; }, 14, 16), M.darkSteel), mesh(cyl(.016, .03, 16), M.steel, 0, 1.118, 5.47));
  { const b = z => sec(z, -H)[1]; air.add(rod([0, sec(3.05, H)[1] - .01, 3.05], [0, sec(3.05, H)[1] + .30, 3.24], .006, white, .003), mesh(rbox(.028, .02, .07, .006), white, 0, sec(3.05, H)[1] + .002, 3.055), rod([.12, b(1.6) + .02, 1.6], [.12, b(1.6) - .05, 1.62], .006, M.alu), rod([-.12, b(1.6) + .02, 1.6], [-.12, b(1.6) - .05, 1.62], .006, M.alu)); }
  return { ail, elev, tab, rudder, tail };
}
