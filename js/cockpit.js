// Interior: seats, panel, instruments, radios, controls. Panel face is the plane z = PF, facing the pilot (+Z).
const cab = new THREE.Group();
const PF = .47, FONT = '"Arial Narrow",Arial,sans-serif', INK = '#f3f2ea';
const spin = (o, axis = 'z') => a => { o.rotation[axis] = a; };

// ---- cabin shell and furniture
// flat floor and bulkheads trimmed to the fuselage section
cab.add(mesh(surf((u, v) => { const z = lerp(.04, 2.34, u); return [lerp(-1, 1, v) * (halfWidth(z, .745) - .02), .745, z]; }, 40, 2), M.carpet));
const bulk = (z, off, mat) => mesh(surf((u, v) => { const a = (v - .5) * 2 * PI, q = section(z, abs(a) > PI / 2 ? sign(a) * (PI - abs(a)) : a, off); return [(abs(a) > PI / 2 ? -1 : 1) * q[0] * u, lerp(1.2, q[1], u), z]; }, 1, 96), mat);
// rectangle of trim laid on the cabin wall between two heights
const wall = (s, z0, z1, y0, y1, off, mat) => mesh(surf((u, v) => { const z = lerp(z0, z1, u), y = lerp(y0, y1, v); return [s * halfWidth(z, y, off), y, z]; }, 24, 10, { flip: s < 0 }), mat);
const SHELF = 1.5, BZ = 2.33;
{ // firewall pad, baggage bulkhead up to the hat shelf, and the shelf under the rear window
  M.clothDark.side = M.vinyl.side = THREE.DoubleSide;
  cab.add(bulk(.035, .024, M.clothDark));
  cab.add(mesh(surf((u, v) => { const y = lerp(.745, SHELF, v); return [lerp(-1, 1, u) * (halfWidth(BZ, y) - .024), y, BZ]; }, 16, 24), M.vinyl));
  cab.add(mesh(surf((u, v) => { const z = lerp(BZ - .01, 2.92, u); return [lerp(-1, 1, v) * max(.01, halfWidth(z, SHELF) - .02), SHELF, z]; }, 20, 4), M.carpet), mesh(surf((u, v) => { const z = lerp(.775, 1.985, u), y = 1.9365; return [lerp(-1, 1, v) * (halfWidth(z, y) - .012), y, z]; }, 60, 4), M.headliner), mesh(surf((u, v) => { const a0 = angAt(1.985, 1.9365), a = lerp(a0, PI - a0, u), q = section(1.985, min(a, PI - a), .028); return [q[0] * (a > PI / 2 ? -1 : 1), lerp(1.9365, q[1], v), 1.985]; }, 40, 1), M.vinyl), bulk(2.93, .03, M.vinyl));
  cab.add(mesh(cylX(.009, 2 * halfWidth(BZ, SHELF) - .04, 16), M.vinyl, 0, SHELF, BZ - .008));
}
for (const s of [-1, 1]) {
  for (const x of [.13, .35]) { cab.add(mesh(rbox(.022, .014, .85, .003), M.alu, s * x, .752, 1.12)); for (let i = 0; i < 9; i++) cab.add(mesh(cyl(.0035, .002, 10), M.black, s * x, .7595, .76 + i * .09)); }
  cab.add(wall(s, 1.60, 2.31, .75, 1.20, .034, M.cloth), wall(s, .05, .43, .75, 1.18, .034, M.cloth));
  cab.add(mesh(tube([[s * (halfWidth(1.6, 1.21) - .034), 1.205, 1.60], [s * (halfWidth(1.95, 1.21) - .034), 1.205, 1.95], [s * (halfWidth(2.31, 1.21) - .034), 1.205, 2.31]], .004, 20), M.chrome));
  cab.add(mesh(rbox(.29, .004, .26, .002, .02), M.rubber, s * .235, .7475, .42)); for (let i = 0; i < 6; i++) cab.add(mesh(rbox(.25, .003, .006, .001), M.blackMatte, s * .235, .7505, .32 + i * .04));   // heel pads
  // baggage tie-down rings and cargo net
  cab.add(mesh(ring(.014, .003, 16), M.steel, s * .30, .762, 1.72), mesh(ring(.014, .003, 16), M.steel, s * .28, .762, 2.22));
}
for (let i = 0; i <= 6; i++) { const x = -.33 + i * .11; cab.add(mesh(tube([[x, .765, 2.24], [x * 1.02, 1.0, 2.285], [x, 1.26, 2.315]], .0025, 12, false, 5), M.bungee)); }
for (let i = 0; i <= 4; i++) { const y = .80 + i * .115, z = 2.25 + i * .017; cab.add(rod([-.335, y, z], [.335, y, z], .0025, M.bungee, .0025, 5)); }
{ // overhead speaker, fire extinguisher on its bracket
  const sp = at(group(mesh(cyl(.062, .006, 40), M.plastic)), 0, 1.933, 1.60); for (let r = 1; r < 5; r++) for (let i = 0; i < r * 6; i++) sp.add(mesh(cyl(.0032, .001, 8), M.black, cos(i / r * PI / 3) * r * .0115, -.0033, sin(i / r * PI / 3) * r * .0115)); cab.add(sp);
  const ex = at(group(mesh(cyl(.036, .24, 32), M.redPlastic, 0, .13, 0), mesh(ball(.036), M.redPlastic, 0, .25, 0), mesh(cyl(.012, .03), M.brass, 0, .295, 0), mesh(rbox(.018, .012, .085, .004), M.black, 0, .318, .02), mesh(cylX(.012, .012), M.chrome, .02, .295, 0), mesh(cyl(.0385, .014, 32), M.steel, 0, .09, 0), mesh(cyl(.0385, .014, 32), M.steel, 0, .20, 0)), 0, .735, 1.66); cab.add(ex);
  const l = label('FIRE EXTINGUISHER\nHALON 1211', .011, { bg: '#f4f3ee', fg: '#8d1016' }); at(l, 0, .90, 1.6235, 0, PI); cab.add(l);
}
{ const p = label('BAGGAGE 120 POUNDS MAXIMUM\nFORWARD OF LATCH. SEE WEIGHT AND BALANCE', .011, { fg: '#3b3428' }); at(p, 0, 1.42, BZ - .004, 0, PI); cab.add(p); }

for (const s of [-1, 1]) {
  const seat = group(), x = s * .235, pipe = M.ivory;
  seat.add(mesh(rbox(.40, .10, .44, .04), M.cloth, 0, .97, 0, .06), mesh(rbox(.28, .035, .36, .014), M.vinyl, 0, 1.012, 0, .06));
  const back = at(group(), 0, 1.0, .22, .16);
  back.add(mesh(rbox(.40, .52, .085, .04, .07), M.cloth, 0, .28, 0), mesh(rbox(.28, .43, .03, .012, .04), M.vinyl, 0, .28, -.036), mesh(rbox(.36, .46, .02, .009, .06), M.clothDark, 0, .27, .046));
  for (const y of [.13, .205, .28, .355, .43]) back.add(mesh(rbox(.262, .003, .003, .001), M.clothDark, 0, y, -.0508));      // stitched channels
  for (const z of [-.11, -.05, .01, .07, .13]) seat.add(mesh(rbox(.262, .003, .003, .001), M.clothDark, 0, 1.0295 - z * .06, z, .06));
  back.add(mesh(tube(rrect(.407, .527, .072).getSpacedPoints(60).slice(0, -1).map(q => [q.x, q.y, 0]), .0042, 160, true, 6), pipe, 0, .28, 0), mesh(rbox(.30, .17, .012, .005, .02), M.vinyl, 0, .17, .057));   // welt and map pocket
  for (const k of [-1, 1]) seat.add(mesh(cylX(.02, .012, 24), M.black, k * .199, 1.04, .205));
  for (const k of [-1, 1]) {
    seat.add(rod([k * .11, .76, -.18], [k * .15, .93, -.15], .011, M.steel), rod([k * .11, .76, .2], [k * .15, .93, .17], .011, M.steel), rod([k * .11, .765, -.2], [k * .11, .765, .22], .011, M.steel));
    seat.add(strap([[k * .205, .93, .19], [k * .20, 1.0, .15], [k * .15, 1.043, .05], [k * .05, 1.046, -.03]], .042, [k * .3, 1, 0], M.belt));
  }
  seat.add(mesh(rbox(.055, .02, .045, .005), M.chrome, .03, 1.05, -.045), mesh(tube([[-.17, .935, -.16], [-.17, .90, -.235], [-.15, .90, -.24], [.15, .90, -.24], [.17, .90, -.235], [.17, .935, -.16]], .007, 60), M.chrome));
  seat.add(back); cab.add(seat);
  cab.add(strap([[s * halfWidth(1.53, 1.89, .05), 1.89, 1.532], [s * halfWidth(1.53, 1.72, .062), 1.72, 1.53], [s * .385, 1.56, 1.475], [s * .33, 1.50, 1.36], [s * .27, 1.32, 1.30], [s * .16, 1.10, 1.24]], .042, [-s * .55, .35, -.75], M.belt), mesh(rbox(.03, .045, .03, .006), M.chrome, s * halfWidth(1.53, 1.90, .04), 1.90, 1.532));
  if (s > 0) { // a headset left on the right seat
    const h = at(group(mesh(tube([[-.075, 0, 0], [-.07, .075, 0], [0, .115, 0], [.07, .075, 0], [.075, 0, 0]], .006, 40), M.black), mesh(tube([[-.045, .098, 0], [0, .117, 0], [.045, .098, 0]], .012, 20), M.foam)), 0, 1.075, -.02, -1.25, 0, .5);
    for (const k of [-1, 1]) h.add(mesh(rbox(.034, .085, .062, .015), M.foam, k * .078, -.012, 0), mesh(cylX(.036, .016, 28).scale(1, 1.15, .85), M.black, k * .056, -.012, 0));
    h.add(mesh(tube([[-.095, -.03, 0], [-.08, -.075, .05], [-.03, -.085, .09]], .0025, 20), M.chrome), mesh(ball(.011), M.black, -.028, -.085, .092), mesh(tube([[.08, -.055, 0], [.11, -.11, 0], [.05, -.16, -.01], [-.06, -.13, -.01], [-.02, -.10, 0]], .003, 40), M.black)); seat.add(h);
  }
  bind('seat' + (s < 0 ? 'L' : 'R'), seat, v => { seat.position.set(x, 0, 1.24 - .16 * v); });
}

// ---- panel board
let P = at(group(), 0, 0, PF); cab.add(P);           // panel-local: x right, y world height, z toward the pilot
{
  const board = (y0, y1, m, r) => { const g = extrude(rrect(.955, y1 - y0, r), .008, .002).translate(0, (y0 + y1) / 2, -.0105); P.add(mesh(g, m)); };
  board(1.205, 1.505, std(0x55585b, .75), .035); board(1.085, 1.203, std(0x4a4541, .78), .02);
  P.add(mesh(extrude(rrect(.292, .225, .012), .004, .0015).translate(-.249, 1.375, -.0045), std(0x3a3d40, .8)));
  // glareshield with a rolled edge, eyebrow light strip
  const gy = curve([[.226, 1.440], [.27, 1.466], [.33, 1.488], [.40, 1.503], [.47, 1.511], [.525, 1.511]]);   // everywhere just under the windshield's lower frame, which covers its edge
  const gs = new THREE.Mesh(surf((u, v) => { const a = clamp((v - .8) / .2) * PI, z = v < .8 ? lerp(.226, .515, v / .8) : .515 + .011 * sin(a), y = v < .8 ? gy(z) : 1.500 + .011 * cos(a); return [lerp(-1, 1, u) * lerp(halfWidth(z, y, .020), min(.49, halfWidth(z, y, .020)), smooth(.47, .50, z)), y, z - PF]; }, 24, 50, { flip: true }), M.blackMatte.clone());
  gs.material.side = THREE.DoubleSide; gs.receiveShadow = true; P.add(gs, mesh(rbox(.80, .24, .16, .02), M.blackMatte, 0, 1.30, -.11));
  for (let i = 0; i < 9; i++) P.add(mesh(rbox(.07, .003, .012, .001), M.black, -.40 + i * .1, gy(.41) + .001, -.06));     // defroster slots
}
const screw = (x, y, z = .002, r = .0028) => { const g = group(mesh(cylZ(r, .0014, 14), M.steel), mesh(new THREE.BoxGeometry(r * 1.5, r * .3, .0004), M.black, 0, 0, .0008), mesh(new THREE.BoxGeometry(r * .3, r * 1.5, .0004), M.black, 0, 0, .0008)); g.position.set(x, y, z); g.rotation.z = x * 90; return g; };
for (const [x, y] of [[-.455, 1.48], [.455, 1.48], [-.455, 1.225], [.455, 1.225], [-.455, 1.188], [.455, 1.188], [-.455, 1.10], [.455, 1.10], [-.012, 1.488], [.165, 1.488]]) P.add(screw(x, y));
const txt = (s, x, y, h = .006, z = .0032) => { const t = label(s, h * 1.12); t.position.set(x, y, z); P.add(t); lit.push(t.material); t.material.emissive.set(0xffffff); t.material.emissiveMap = t.material.map; t.material.emissiveIntensity = 0; return t; };

// ---- dial drawing. Angles are degrees clockwise from 12 o'clock, radius 1 = dial edge.
const RD = PI / 180, px = 250;
const face = (w, draw) => canvas(w, w, c => { c.translate(w / 2, w / 2); c.scale(w / 512, w / 512); draw(c); });
const pol = (a, r) => [sin(a * RD) * r * px, -cos(a * RD) * r * px];
const line = (c, a, r0, r1, w, col = INK) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(...pol(a, r0)); c.lineTo(...pol(a, r1)); c.stroke(); };
const text = (c, s, x, y, size, col = INK, w = 600) => { c.fillStyle = col; c.font = `${w} ${size}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y); };
const arc = (c, a0, a1, r, w, col) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.arc(0, 0, r * px, (a0 - 90) * RD, (a1 - 90) * RD); c.stroke(); };
const dark = (c, col = '#101113') => { c.fillStyle = col; c.beginPath(); c.arc(0, 0, 258, 0, 7); c.fill(); };
function needleGeo(L, w, tail = .2, tip = .25) { return new THREE.ShapeGeometry(poly([[-w, -tail * L], [w, -tail * L], [w, L * (1 - tip)], [0, L], [-w, L * (1 - tip)]])); }
const needleMat = std(0xf6f5ee, .5, 0, { emissive: 0xf6f5ee, emissiveIntensity: 0 }), orangeMat = std(0xff7a1a, .5, 0, { emissive: 0xff6a10, emissiveIntensity: 0 }); lit.push(needleMat, orangeMat);
const gaugeGlass = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .04, transparent: true, opacity: .045, depthWrite: false });
const faceMat = (t, o = {}) => { const m = new THREE.MeshStandardMaterial({ map: t, roughness: .8, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0, ...o }); lit.push(m); return m; };
// ticking: called with S every frame
const live = { list: [], push(f) { this.list.push(f); } };   // gauges of the airplane being built or flown
// flight state for the gauges, or the parked airplane when there is no flight model
live.parked = { pos: { x: 0, y: 0, z: 0 }, ias: 0, tas: 0, altFt: 620, vs: 0, pitch: 0, bank: 0, hdg: HEADING, turnRate: 0, turnGyro: 0, slip: 0, g: 1, turbulence: 0 };
live.F = typeof F != 'undefined' ? F : live.parked;
live.turn = (from, to) => ((to - from + 540) % 360 + 360) % 360 - 180;                        // shortest way round, degrees
live.brg = (a, b) => HEADING + Math.atan2(b.x - a.x, a.z - b.z) / (PI / 180);                 // world -Z is heading 040
live.slosh = (s, gal) => (s * live.F.slip + sin(S.t * 2.1 + s) * min(1, abs(live.F.g - 1) + live.F.turbulence)) * .4 * min(1, gal);

function gauge(id, name, info, x, y, r, draw, size = 512) {
  const g = at(group(), x, y, .003); P.add(g);
  g.add(mesh(new THREE.CircleGeometry(r, 48), faceMat(face(size, draw)), 0, 0, .0012));
  // case: square flange with a round hole, standing proud of the panel, then a rolled bezel ring and the can behind it
  const plate = rrect(r * 2.18, r * 2.18, r * .34), hole = new THREE.Path(); hole.absarc(0, 0, r * 1.04, 0, 2 * PI, true); plate.holes.push(hole);
  g.add(mesh(extrude(plate, .0055, .0009), M.plastic));
  g.add(mesh(lathe([[r * 1.09, .0055], [r * 1.085, .0082], [r * 1.05, .0092], [r * 1.0, .0080], [r * .975, .0008]], 64).rotateX(PI / 2), M.bezel));
  g.add(mesh(cylZ(r * 1.03, .05, 40), M.blackMatte, 0, 0, -.0255));
  for (const a of [-1, 1]) for (const b of [-1, 1]) g.add(screw(a * r * .93, b * r * .93, .0066, r > .03 ? .0026 : .0018));
  const gl = mesh(new THREE.CircleGeometry(r, 40), gaugeGlass, 0, 0, .0070); gl.castShadow = false; g.add(gl);
  g.R = r; g.needle = (L, w, m = needleMat, z = .003, tail, tip) => { const n = group(mesh(needleGeo(L * r, w * r, tail, tip), m)); n.position.z = z; g.add(n); return a => { n.rotation.z = -a * RD; }; };
  g.hub = (k = .1, z = .0045) => g.add(mesh(cylZ(r * k, .002, 20), M.black, 0, 0, z));
  g.card = (draw2, k, z = .002, size2 = 512) => { const c = mesh(new THREE.CircleGeometry(r * k, 48), faceMat(face(size2, draw2), { transparent: true, alphaTest: .02 }), 0, 0, z); g.add(c); return c; };
  CTL[id] = { id, name, info, type: 'gauge' }; bind(id, g);
  return g;
}
function gKnob(id, g, x, y, r = .006, pose) {
  const k = group(mesh(cylZ(r * .82, .014, 20, r), M.plastic, 0, 0, .008), mesh(new THREE.BoxGeometry(r * .25, r * .9, .001), M.ivory, 0, r * .3, .0155));
  for (let i = 0; i < 10; i++) k.add(mesh(cylZ(r * .12, .012, 6), M.black, cos(i * .628) * r * .92, sin(i * .628) * r * .92, .007));
  at(k, x, y, .0060); g.add(k); bind(id, k, pose || (v => { k.rotation.z = -v; })); return k;
}

const C1 = -.323, C2 = -.235, C3 = -.147, R1 = 1.434, R2 = 1.343, RG = .0375;
const dialAsi = (id, info, x, y, RG, [w0, w1, g0, g1, red], top) => { // airspeed: ends of the white and green arcs, red line, last number
  const A = v => v < 40 ? v * .75 : 30 + (v - 40) * 2.55;
  const g = gauge(id, 'Airspeed indicator', info, x, y, RG, c => {
    dark(c);
    arc(c, A(g0), A(g1), .93, 20, '#2fa84a'); arc(c, A(g1), A(red), .93, 20, '#efc41a'); arc(c, A(w0), A(w1), .845, 12, '#f2f2ee'); line(c, A(red), .78, 1, 9, '#e3211c');
    for (let v = 40; v <= top; v += 5) line(c, A(v), v % 10 ? .82 : .75, .89, v % 10 ? 3 : 5);
    for (let v = 40; v <= top; v += 20) text(c, v, ...pol(A(v), .60), 48);
    text(c, 'AIRSPEED', 0, -96, 22); text(c, 'KNOTS', 0, 98, 22);
  });
  if (has(CTL.asiTas)) {
  const ringCard = g.card(c => { c.fillStyle = '#e8e6dc'; c.beginPath(); c.arc(0, 0, 100, 0, 7); c.fill(); dark(c, '#17181a'); c.globalCompositeOperation = 'destination-out'; c.beginPath(); c.arc(0, 0, 200, 0, 7); c.fill(); c.globalCompositeOperation = 'source-over'; for (let a = 0; a < 360; a += 15) line(c, a, .82, .97, 5); }, .30);
  gKnob('asiTas', g, RG * .80, -RG * .80, .005, v => { ringCard.rotation.z = -v * RD; });
  }
  const n = g.needle(.86, .035); g.hub(); let v = 0;
  live.push(dt => { const i = max(0, live.F.ias); v += ((S.pitotCover ? 0 : min(165, i + S.altStatic * min(4, i * .05))) - v) * min(1, dt * 6); n(A(v)); });
};
dialAsi('gAsi', 'Knots. White arc 35–85 flaps, green 40–111 normal, yellow 111–149 smooth air only, red line 149. Reads zero with the pitot cover on.', C1, R1, RG, [35, 85, 40, 111, 149], 160);
const dialAtt = (id, info, x, y, RG) => { // attitude
  const g = gauge(id, 'Attitude indicator', info, x, y, RG, c => dark(c));
  const tex = canvas(512, 1024, (c, W, H) => {
    let q = c.createLinearGradient(0, 0, 0, 512); q.addColorStop(0, '#1d5fa8'); q.addColorStop(1, '#5fa9dc'); c.fillStyle = q; c.fillRect(0, 0, W, 512);
    q = c.createLinearGradient(0, 512, 0, H); q.addColorStop(0, '#7a4a22'); q.addColorStop(1, '#3a2412'); c.fillStyle = q; c.fillRect(0, 512, W, 512);
    c.fillStyle = '#fff'; c.fillRect(0, 508, W, 8);
    for (const p of [5, 10, 15, 20]) for (const s of [-1, 1]) { const y = 512 - s * p * 11, w = p % 10 ? 40 : 84; c.fillRect(256 - w, y - 2, w * 2, 5); if (!(p % 10)) { text(c, p, 256 - w - 30, y, 34, '#fff'); text(c, p, 256 + w + 30, y, 34, '#fff'); } }
    c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 4; for (const k of [-1, 1]) for (const e of [150, 320]) { c.beginPath(); c.moveTo(256, 516); c.lineTo(256 + k * e, 1024); c.stroke(); }
  });
  tex.repeat.set(1, .5); tex.offset.set(0, .25);
  const disc = mesh(new THREE.CircleGeometry(RG * .86, 48), faceMat(tex), 0, 0, .0022); g.add(disc);
  const sky = g.card(c => { dark(c, '#141516'); c.globalCompositeOperation = 'destination-out'; c.beginPath(); c.arc(0, 0, 214, 0, 7); c.fill(); c.globalCompositeOperation = 'source-over'; for (const a of [-90, -60, -30, -20, -10, 0, 10, 20, 30, 60, 90]) line(c, a, .84, a % 30 ? .93 : .98, a % 30 ? 5 : 8); }, 1, .003);
  g.add(mesh(new THREE.ShapeGeometry(poly([[-.0022, 0], [.0022, 0], [0, .0045]])).translate(0, RG * .7, 0), orangeMat, 0, 0, .0035));
  const sym = group(mesh(rbox(.017, .0017, .0008, .0003), orangeMat, -.0145), mesh(rbox(.017, .0017, .0008, .0003), orangeMat, .0145), mesh(cylZ(.0015, .0008, 12), orangeMat), mesh(rbox(.0017, .006, .0008, .0003), orangeMat, -.0065, -.0025), mesh(rbox(.0017, .006, .0008, .0003), orangeMat, .0065, -.0025)); sym.position.z = .004; g.add(sym);
  gKnob('aiAdj', g, 0, -RG * .97, .0055, v => { sym.position.y = v * .0006; });
  let bank = 28, pitch = -13;
  live.push(dt => {
    const tilt = 1 - S.gyro, w = tilt * (S.suction > 1 && S.gyro < .9 ? sin(S.t * 3) * 6 : 0), k = min(1, dt * (2 + 12 * S.gyro));
    bank += live.turn(bank, live.F.bank * S.gyro + 28 * tilt - w) * k; pitch += (live.F.pitch * S.gyro - 13 * tilt + w * .4 - pitch) * k;
    disc.rotation.z = sky.rotation.z = bank * RD; tex.offset.y = .25 + clamp(pitch, -21, 21) * 11 / 1024;   // stops leave a sliver of horizon in view
  });
};
dialAtt('gAtt', 'Vacuum gyro. It lies tilted until the engine-driven pump has spun it up.', C2, R1, RG);
const dialAlt = (id, x, y, RG) => { // altimeter
  const drums = canvas(160, 64, c => { c.fillStyle = '#0c0c0d'; c.fillRect(0, 0, 160, 64); text(c, S.baro.toFixed(2), 80, 34, 50); });
  const g = gauge(id, 'Altimeter', 'Three hands: hundreds, thousands, ten thousands of feet above sea level. Set the pressure window first.', x, y, RG, c => {
    dark(c); for (let i = 0; i < 50; i++) line(c, i * 7.2, i % 5 ? .88 : .80, .98, i % 5 ? 3 : 7);
    for (let i = 0; i < 10; i++) text(c, i, ...pol(i * 36, .66), 62); text(c, 'ALT', 0, -78, 30); text(c, 'FEET', 0, 74, 24);
  });
  g.add(mesh(new THREE.PlaneGeometry(.0125, .005), faceMat(drums), RG * .40, 0, .0018));
  const n10 = g.needle(.88, .02, needleMat, .0022, .1, .1), n1 = g.needle(.55, .075, needleMat, .003, .15, .4), n = g.needle(.86, .035, needleMat, .0038); g.hub(.09, .005);
  gKnob('baro', g, -RG * .80, -RG * .80, .0055, () => drums.redraw());
  live.push(() => { const h = live.F.altFt + (S.baro - 29.92) * 1000 + S.altStatic * 40; n(h * .36); n1(h * .036); n10(h * .0036); });
};
dialAlt('gAlt', C3, R1, RG);
const dialTurn = (id, x, y, RG) => { // turn coordinator
  const TUBE = 300, MID = -206;   // the glass tube is an arc: radius and centre in face units, 256 to the edge
  const g = gauge(id, 'Turn coordinator', 'Electric gyro on a tilted axis, so it answers the roll first and then the turn. Wing tip on the lower mark is a standard-rate turn, 3° a second, two minutes for a full circle. The ball falls to the low side of a slip: step on the ball. The red flag means no power; the gyro then takes a minute to run down.', x, y, RG, c => {
    dark(c); for (const a of [-90, 90, -112, 112]) line(c, a, .80, .97, 12); text(c, 'L', ...pol(-128, .86), 38); text(c, 'R', ...pol(128, .86), 38);
    text(c, 'D.C. ELEC.', 0, -176, 20); text(c, 'TURN COORDINATOR', 0, 142, 21); text(c, '2 MIN.', 0, 172, 26); text(c, 'NO PITCH', 0, 202, 17); text(c, 'INFORMATION', 0, 221, 17);
    c.lineCap = 'round'; c.lineWidth = 50; c.strokeStyle = '#e8e6dc'; c.beginPath(); c.arc(0, MID, TUBE, PI * .39, PI * .61); c.stroke(); c.lineCap = 'butt';
    c.fillStyle = '#111'; c.fillRect(-31, 66, 5, 54); c.fillRect(26, 66, 5, 54);
  });
  // the airplane from behind: wing, round body, tailplane and fin. It pivots on the dial centre so the wing tips meet the marks
  const pl = group(mesh(new THREE.ShapeGeometry(poly([[-.029, -.0007], [-.029, .0007], [-.004, .0015], [.004, .0015], [.029, .0007], [.029, -.0007], [.004, -.0013], [-.004, -.0013]])), needleMat), mesh(new THREE.CircleGeometry(.0042, 24), needleMat, 0, 0, .0002), mesh(new THREE.ShapeGeometry(poly([[-.0008, .003], [-.0005, .0105], [.0005, .0105], [.0008, .003]])), needleMat, 0, 0, .0002), mesh(new THREE.ShapeGeometry(poly([[-.0095, .0052], [-.0095, .0062], [.0095, .0062], [.0095, .0052]])), needleMat, 0, 0, .0002)); pl.position.set(0, 0, .003); g.add(pl);
  const slip = mesh(ball(.0034), M.black, 0, 0, .0025); slip.userData.dyn = true; g.add(slip);
  const flag = mesh(new THREE.PlaneGeometry(.011, .006), std(0xd9201a, .6), .013, .0165, .0022); flag.userData.dyn = true; g.add(flag);
  let spin = 0, at = 0;
  live.push(dt => {
    const on = bus('cbTurn'), ease = tau => 1 - Math.exp(-dt / tau); flag.visible = !on;
    spin += (on - spin) * ease(on ? 3 : 20);   // a slow rotor shows less than the true rate
    pl.rotation.z += (-clamp(live.F.turnGyro * spin / 3, -2, 2) * 22 * RD - pl.rotation.z) * ease(.3);
    at += (clamp(live.F.slip, -1, 1) * .295 - at) * ease(.12); slip.position.set(sin(at) * TUBE * RG / 256, -(MID + cos(at) * TUBE) * RG / 256, .0025);
  });
};
dialTurn('gTurn', C1, R2, RG);
const dialDg = (id, info, x, y, RG) => { // heading indicator
  const g = gauge(id, 'Heading indicator', info, x, y, RG, c => dark(c));
  const card = g.card(c => {
    dark(c); for (let a = 0; a < 360; a += 5) line(c, a, a % 10 ? .88 : .82, .97, a % 10 ? 3 : 6);
    for (let a = 0; a < 360; a += 30) { c.save(); c.rotate(a * RD); text(c, { 0: 'N', 90: 'E', 180: 'S', 270: 'W' }[a] ?? a / 10, 0, -172, 58); c.restore(); }
  }, .97);
  g.add(mesh(new THREE.ShapeGeometry(poly([[-.0008, -.017], [-.006, -.018], [-.006, -.0155], [-.0016, -.012], [-.0016, 0], [-.018, .0005], [-.018, .004], [-.0016, .008], [0, .017], [.0016, .008], [.018, .004], [.018, .0005], [.0016, 0], [.0016, -.012], [.006, -.0155], [.006, -.018], [.0008, -.017]])), orangeMat, 0, 0, .003));
  g.add(mesh(new THREE.ShapeGeometry(poly([[-.002, 0], [.002, 0], [0, -.005]])).translate(0, RG * .99, 0), orangeMat, 0, 0, .0032));
  const k = gKnob('dgSet', g, -RG * .80, -RG * .80, .0055, v => { k.rotation.z = S.dgDrift - v; }); live.push(() => { card.rotation.z = S.dgSet * RD; });   // the knob ignores what the gyro did
};
dialDg('gDg', 'Vacuum gyro, so it must be set to the magnetic compass after start, and again every 15 minutes or so.', C2, R2, RG);
const dialVsi = (id, x, y, RG) => { // vertical speed
  const A = v => -90 + sign(v) * pow(abs(v) / 2000, .85) * 172;
  const g = gauge(id, 'Vertical speed indicator', 'Hundreds of feet per minute. It trails the real climb or descent by a few seconds.', x, y, RG, c => {
    dark(c); for (let v = -2000; v <= 2000; v += 100) line(c, A(v), v % 500 ? .87 : .78, .97, v % 500 ? 3 : 7);
    for (const v of [0, 5, 10, 15, 20]) { text(c, v, ...pol(A(v * 100), .62), 48); if (v && v < 20) text(c, v, ...pol(A(-v * 100), .62), 48); }
    text(c, 'VERTICAL SPEED', 0, -52, 22); text(c, '100 FT PER MIN', 14, 52, 20); text(c, 'UP', -62, -84, 26); text(c, 'DN', -62, 86, 26);
  });
  const n = g.needle(.84, .035); g.hub(); let v = 0; live.push(dt => { v += (clamp(live.F.vs, -2050, 2050) - v) * min(1, dt * .5); n(A(v)); });
};
dialVsi('gVsi', C3, R2, RG);
const compassRose = (c, rin) => { for (let a = 0; a < 360; a += 5) line(c, a, a % 10 ? .88 : .82, .97, a % 10 ? 3 : 6); for (let a = 0; a < 360; a += 30) { c.save(); c.rotate(a * RD); text(c, a / 10 || '0', 0, -rin * px, 46); c.restore(); } };
const C4 = -.056;
const dialVor = (id, name, x, y, RG) => {
  const g = gauge(id, name, 'Tune NAV 1 to 108.00 and power the radio: the needle centres on 360° FROM, a standard VOR self-test. On a real station, full scale is 10° off course: fly toward the needle.', x, y, RG, c => dark(c));
  const card = g.card(c => { dark(c); compassRose(c, .70); c.globalCompositeOperation = 'destination-out'; c.beginPath(); c.arc(0, 0, 135, 0, 7); c.fill(); }, .97, .0018);
  g.card(c => { dark(c, '#1a1b1d'); for (let i = -5; i <= 5; i++) { c.fillStyle = INK; c.beginPath(); c.arc(i * 40, 0, i ? 7 : 22, 0, 7); i ? c.fill() : (c.strokeStyle = INK, c.lineWidth = 6, c.stroke()); } }, .54, .0024);
  g.add(mesh(new THREE.ShapeGeometry(poly([[-.002, 0], [.002, 0], [0, -.0045]])).translate(0, RG * .99, 0), orangeMat, 0, 0, .0032));
  const cdi = mesh(new THREE.PlaneGeometry(.0009, RG * .85), needleMat, 0, 0, .0034); g.add(cdi);
  const flagT = canvas(128, 48, c => { const f = g.flag || 'OFF'; c.fillStyle = f == 'OFF' ? '#d9201a' : '#f0efe6'; c.fillRect(0, 0, 128, 48); text(c, f, 64, 26, 38, f == 'OFF' ? '#fff' : '#111'); });
  g.add(mesh(new THREE.PlaneGeometry(.0105, .004), faceMat(flagT), .0095, -.0105, .003));
  gKnob('obs1', g, -RG * .80, -RG * .80, .0055); let pos = 0;
  live.push(dt => {
    card.rotation.z = S.obs1 * RD;
    const mhz = S.nmhz1 + S.nkhz1 / 100, st = typeof World != 'undefined' && abs(mhz - World.vor.mhz) < .01 && World.vor, on = bus('cbR1') && S.vol1 > .05 && (mhz == 108 || st);
    const e = live.turn(st ? live.brg(st, live.F.pos) : 0, S.obs1), from = abs(e) < 90, d = from ? e : sign(e) * (180 - abs(e));
    const f = on ? (abs(abs(e) - 90) < 8 ? 'OFF' : from ? 'FROM' : 'TO') : 'OFF'; if (f != g.flag) { g.flag = f; flagT.redraw(); }
    pos += ((on ? clamp(d / 10, -1, 1) : 0) - pos) * min(1, dt * 5); cdi.position.x = pos * RG * .413;
  });
};
dialVor('gVor', 'VOR indicator', C4, R1, RG);
const dialAdf = (id, x, y, RG) => {
  const g = gauge(id, 'ADF bearing indicator', 'Points at the tuned beacon, measured from the nose. With no station tuned it parks at 090; TEST swings it.', x, y, RG, c => dark(c));
  const card = g.card(c => { dark(c); compassRose(c, .68); }, .97, .0018);
  const n = g.needle(.80, .04, orangeMat, .0032, .9, .2); g.hub(); let a = 90;
  if (has(CTL.adfCard)) gKnob('adfCard', g, -RG * .80, -RG * .80, .0055); live.push(dt => { card.rotation.z = S.adfCard * RD; if (bus('cbR3') && S.adfOn == 3) a += dt * 60; else {
    const st = typeof World != 'undefined' && bus('cbR3') && S.adfOn == 2 && S.adf100 * 100 + S.adf10 * 10 + S.adf1 == World.ndb.khz && World.ndb;
    a += live.turn(a, st ? live.brg(live.F.pos, st) - live.F.hdg : 90) * min(1, dt * (st ? 2 : 1));
  } n(a); });
};
dialAdf('gAdf', C4, R2, RG);
// small gauges, left column
// one needle over an even scale from lo to hi, a0 and a1 being the angles of its ends
const dialNeedle = (id, name, info, x, y, r, a0, a1, lo, hi, step, big, arcs, title, unit, val, div = 1) => {
  const A = v => lerp(a0, a1, (v - lo) / (hi - lo));
  const g = gauge(id, name, info, x, y, r, c => {
    dark(c); for (const [p, q, col] of arcs) p == q ? line(c, A(p), .78, 1, 10, col) : arc(c, A(p), A(q), .93, 18, col);
    for (let v = lo; v <= hi + 1e-6; v += step) line(c, A(v), .82, .97, 4);
    for (let v = lo; v <= hi + 1e-6; v += big) { line(c, A(v), .74, .97, 8); text(c, v / div, ...pol(A(v), .56), 46); }
    const round = a1 - a0 > 300; text(c, title, 0, round ? -66 : 86, 26); text(c, unit, 0, round ? 62 : 118, 22);   // numbers all the way round leave room only near the middle
  });
  const n = g.needle(.84, .035); g.hub(); let q = null;
  live.push(dt => { const v = clamp(val(), lo - (hi - lo) * .03, hi * 1.03); q = q == null ? v : q + (v - q) * min(1, dt * 6); n(A(q)); }); return g;
};
const quad = (id, name, info, y, title, unit, marks, arcs, val, x = -.425, r = .0225) => {
  const g = gauge(id, name, info, x, y, r, c => {
    dark(c); arcs.forEach(([a, b, col]) => arc(c, lerp(-62, 62, a), lerp(-62, 62, b), .86, 26, col));
    marks.forEach(([p, s]) => { line(c, lerp(-62, 62, p), .72, .97, 7); if (s !== '') text(c, s, ...pol(lerp(-62, 62, p), .52), 58); });
    text(c, title, 0, 118, 48); text(c, unit, 0, 168, 38);
  }, 256);
  const n = g.needle(1.12, .035, needleMat, .003, .05); g.children[g.children.length - 1].position.y = -.006 * r / .0225; g.hub(.16);
  live.push(() => n(lerp(-62, 62, clamp(val(), -.04, 1.03))));
};
const gp = () => bus('cbInst');
quad('gFuelL', 'Left fuel quantity', 'US gallons. Electric, so it reads empty with the master off.', 1.462, 'LEFT', 'FUEL GAL', [[0, 'E'], [.5, '6'], [1, 'F']], [[0, .03, '#e3211c']], () => gp() ? (S.fuelL + live.slosh(1, S.fuelL)) / 13 : -.04);
quad('gFuelR', 'Right fuel quantity', 'US gallons. Electric, so it reads empty with the master off.', 1.408, 'RIGHT', 'FUEL GAL', [[0, 'E'], [.5, '6'], [1, 'F']], [[0, .03, '#e3211c']], () => gp() ? (S.fuelR + live.slosh(-1, S.fuelR)) / 13 : -.04);
quad('gOilT', 'Oil temperature', 'Green 38 to 118 °C. Takes about 2 to 5 minutes to reach the green from cold.', 1.354, 'OIL', 'TEMP °F', [[0, ''], [.2, '100'], [.85, '245']], [[.2, .85, '#2fa84a'], [.85, .88, '#e3211c']], () => gp() ? (S.oilT - 10) / 128 : -.04);
quad('gOilP', 'Oil pressure', 'Green 60 to 90 PSI, minimum 25 at idle. Shut down if it stays at zero 30 seconds after start.', 1.300, 'OIL', 'PRESS PSI', [[.22, '25'], [.52, '60'], [.78, '90']], [[.52, .78, '#2fa84a'], [.22, .24, '#e3211c'], [.86, .89, '#e3211c']], () => S.oilP / 115);
const dialClock = (id, x, y, r) => {
  const g = gauge(id, 'Clock', 'Runs on your local time.', x, y, r, c => { dark(c); for (let i = 0; i < 60; i++) line(c, i * 6, i % 5 ? .92 : .84, .98, i % 5 ? 3 : 8); for (let i = 1; i <= 12; i++) text(c, i, ...pol(i * 30, .67), 56); }, 256);
  const h = g.needle(.5, .05), m = g.needle(.78, .035, needleMat, .0036), s = g.needle(.85, .012, orangeMat, .0042); g.hub(.08, .0052);
  live.push(() => { const d = new Date(), M_ = d.getMinutes() + d.getSeconds() / 60; h((d.getHours() + M_ / 60) * 30); m(M_ * 6); s(d.getSeconds() * 6); });
};
dialClock('gClock', -.425, 1.243, .0235);
const dialTach = (id, info, x, y, r, top, big, [g0, g1, red]) => {
  const A = v => -125 + v / top * 250, hob = canvas(256, 56, c => { c.fillStyle = '#0b0b0c'; c.fillRect(0, 0, 256, 56); [...S.hobbs.toFixed(1).replace('.', '').padStart(5, '0')].forEach((d, i) => { if (i == 4) { c.fillStyle = '#e9e7dd'; c.fillRect(205, 2, 48, 52); } text(c, d, 26 + i * 51, 30, 46, i == 4 ? '#111' : INK); }); });
  const g = gauge(id, 'Tachometer', info, x, y, r, c => {
    dark(c); arc(c, A(g0), A(g1), .92, 20, '#2fa84a'); arc(c, A(g1), A(red), .92, 20, '#efc41a'); line(c, A(red), .78, 1, 10, '#e3211c');
    for (let v = 0; v <= top; v += 100) line(c, A(v), v % big ? .88 : .80, .97, v % big ? 3 : 7);
    for (let v = 0; v <= top; v += big) text(c, v / 100, ...pol(A(v), .64), 50); text(c, 'RPM', 0, -78, 38); text(c, 'HUNDREDS', 0, -46, 20); text(c, 'HOURS', 0, 150, 22);
  });
  g.add(mesh(new THREE.PlaneGeometry(.020, .0045), faceMat(hob), 0, -.0145, .0018)); const n = g.needle(.86, .035); g.hub(); let last = 0;
  live.push(() => { n(A(S.rpm + (S.running ? sin(S.t * 31) * 6 : 0))); if (abs(S.hobbs - last) > .05) { last = S.hobbs; hob.redraw(); } });
};
dialTach('gTach', 'Green arc 1,900 to 2,550 RPM, red line 2,550. The drums count engine hours.', .213, R1, .040, 3500, 500, [1900, 2550, 2550]);
quad('gSuct', 'Suction gauge', 'Inches of mercury for the gyros. Green 4.5 to 5.4.', 1.355, 'SUCTION', 'IN. HG', [[0, '0'], [.45, '3'], [.92, '6']], [[.69, .83, '#2fa84a']], () => S.suction / 6.5, .188);
quad('gAmp', 'Ammeter', 'Battery current. Right of centre is charging, left is discharging.', 1.355, 'AMP', '', [[0, '–60'], [.5, '0'], [1, '+60']], [], () => .5 + S.amps / 120, .243);
{ // low-voltage light
  const m = std(0x5c0f0c, .3, 0, { emissive: 0xff2010, emissiveIntensity: 0 }), g = at(group(mesh(ball(.0055), m), mesh(ring(.006, .0014, 24), M.chrome)), .213, 1.316, .004); P.add(g);
  CTL.gLowV = { id: 'gLowV', name: 'Low-voltage light', info: 'On when the battery is feeding the bus alone.', type: 'gauge' }; bind('gLowV', g); txt('LOW VOLTAGE', .213, 1.303, .005);
  live.push(() => { m.emissiveIntensity = S.batt && !S.alternator ? 3 : 0; });
}

// ---- radio stack
const RX = .075, RW = .158, LED = '#ff8a2a';
let screens = [];
function unit(y, h, draw, on, x = RX, w = RW) {
  const g = at(group(), x, y, .003); P.add(g); g.add(mesh(rbox(w, h - .002, .012, .0025), std(0x1d1f21, .6), 0, 0, 0));
  for (const s of [-1, 1]) g.add(screw(s * (w / 2 - .005), 0, .0065, .002));
  const t = canvas(1024, Math.round(1024 * h / w), (c, W, H) => { c.clearRect(0, 0, W, H); const k = W / w; draw(c, x => W / 2 + x * k, yy => H / 2 - yy * k, k); });
  const m = new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: .5, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0, ...GLOW, blendDst: THREE.OneMinusSrcAlphaFactor }); const pl = mesh(new THREE.PlaneGeometry(w, h), m, 0, 0, .0063); pl.castShadow = false; g.add(pl);
  screens.push({ t, m, on }); return g;
}
const rt = (c, s, x, y, size = 24, col = INK) => text(c, s, x, y, size, col);
function win(c, X, Y, k, x, y, w, h, s, size, on) { c.fillStyle = '#0a0605'; c.beginPath(); c.roundRect(X(x) - w * k / 2, Y(y) - h * k / 2, w * k, h * k, 6); c.fill(); c.strokeStyle = '#4a4d50'; c.lineWidth = 3; c.stroke(); if (on) { c.font = `700 ${size}px Consolas,"Courier New",monospace`; c.fillStyle = LED; c.textAlign = 'center'; c.textBaseline = 'middle'; c.shadowColor = LED; c.shadowBlur = 12; c.fillText(s, X(x), Y(y) + 2); c.shadowBlur = 0; } }
function rKnob(id, g, x, y, r, len = .016, pose, z = .006, m = M.plastic) {
  const k = group(mesh(cylZ(r * .86, len, 24, r), m, 0, 0, len / 2), mesh(new THREE.BoxGeometry(r * .18, r * .8, .0006), M.ivory, 0, r * .42, len + .0002));
  for (let i = 0; i < 16; i++) k.add(mesh(new THREE.BoxGeometry(r * .1, r * .12, len * .8), M.black, cos(i * PI / 8) * r * .97, sin(i * PI / 8) * r * .97, len * .42));
  k.position.set(x, y, z); g.add(k); bind(id, k, pose || (v => { const c = CTL[id], lo = c.min ?? 0, hi = c.max ?? c.vals.length - 1, a = c.wrap ? 360 : 270; k.rotation.z = -(c.wrap ? 0 : -135 * RD) - (v - lo) / (hi - lo) * a * RD; })); return k;
}
function rBtn(id, g, x, y, w = .009, h = .007, m = M.black) { const b = mesh(rbox(w, h, .008, .0015), m, x, y, .009); g.add(b); bind(id, b, v => { b.position.z = .009 - .003 * v; }); return b; }
function rocker(id, g, x, y, m = M.black, w = .010, h = .020, tagz = .0) {
  const o = at(group(mesh(rbox(w, h, .010, .0025), m), mesh(rbox(w * .6, .0014, .0006, .0002), M.ivory, 0, h * .32, .0052)), x, y, .004 + tagz); g.add(mesh(rbox(w + .004, h + .005, .004, .0015), M.plastic, x, y, .001 + tagz), o);
  bind(id, o, v => { const n = (CTL[id].vals || onoff).length - 1; o.rotation.x = lerp(.28, -.28, v / n); }); return o;
}
{ // audio panel and marker lamps
  const g = unit(1.474, .032, (c, X, Y) => { rt(c, 'SPKR', X(-.028), Y(.0115)); rt(c, 'PHONE', X(-.028), Y(-.0115)); rt(c, 'COM 1', X(.002), Y(.0115)); rt(c, 'COM 2', X(.002), Y(-.0115)); rt(c, 'TEST', X(.066), Y(-.0095), 20); rt(c, 'O    M    I', X(.040), Y(-.0095), 22); rt(c, 'XMTR', X(.021), Y(0), 20); });
  rocker('spk', g, -.045, 0, M.black, .009, .018, .003); rocker('xmit', g, -.013, 0, M.black, .009, .018, .003); rBtn('mkr', g, .066, .003);
  const ms = [[.031, 0x2a66ff], [.040, 0xffa012], [.049, 0xffffff]].map(([x, col]) => { const m = std(new THREE.Color(col).multiplyScalar(.25), .3, 0, { emissive: col, emissiveIntensity: 0 }); g.add(mesh(cylZ(.0032, .004, 16), m, x, .003, .008), mesh(ring(.0035, .0007, 20), M.chrome, x, .003, .0098)); return m; });
  live.push(() => ms.forEach(m => { m.emissiveIntensity = bus('cbR1') && S.mkr ? 3 : 0; }));
}
for (const n of [1, 2]) {
  const y = n == 1 ? 1.434 : 1.386, on = () => bus('cbR' + n) && S['vol' + n] > .05;
  const g = unit(y, .046, (c, X, Y, k) => {
    win(c, X, Y, k, -.034, .0115, .050, .015, S['cmhz' + n] + '.' + String(S['ckhz' + n]).padStart(3, '0').slice(0, 2), 84, on()); win(c, X, Y, k, .034, .0115, .050, .015, S['nmhz' + n] + '.' + String(S['nkhz' + n]).padStart(2, '0'), 84, on());
    rt(c, 'COM', X(-.034), Y(.0008), 20); rt(c, 'NAV', X(.034), Y(.0008), 20); rt(c, 'OFF  VOL', X(-.0655), Y(-.0195), 17); rt(c, 'Cessna  300 NAV/COM', X(0), Y(.0212), 18, '#a9aaa6');
    ['MHz', 'kHz', 'MHz', 'kHz'].forEach((s, i) => rt(c, s, X([-.040, -.0135, .0135, .040][i]), Y(-.0195), 17));
  }, on);
  rKnob('vol' + n, g, -.0655, -.009, .006); rKnob('cmhz' + n, g, -.040, -.009, .0072); rKnob('ckhz' + n, g, -.0135, -.009, .0072); rKnob('nmhz' + n, g, .0135, -.009, .0072); rKnob('nkhz' + n, g, .040, -.009, .0072);
}
{
  const on = () => bus('cbR3') && S.adfOn > 0, g = unit(1.340, .042, (c, X, Y, k) => {
    win(c, X, Y, k, .012, .010, .062, .015, `${S.adf100}${S.adf10}${S.adf1}`.padStart(4), 84, on()); rt(c, 'kHz', X(.054), Y(.010), 22); rt(c, 'OFF REC ADF TEST', X(-.052), Y(-.0172), 16); rt(c, 'Cessna 300 ADF', X(-.050), Y(.0165), 17, '#a9aaa6'); });
  rKnob('adfOn', g, -.052, -.002, .0085); rKnob('adf100', g, -.012, -.0095, .0068); rKnob('adf10', g, .012, -.0095, .0068); rKnob('adf1', g, .036, -.0095, .0068);
}
const xpdrUnit = y => {
  const on = () => bus('cbR3') && S.xpdr > 0, g = unit(y, .042, (c, X, Y, k) => {
    [0, 1, 2, 3].forEach(i => win(c, X, Y, k, -.018 + i * .019, .010, .015, .015, S['sq' + i], 88, on())); rt(c, 'OFF SBY ON ALT TST', X(-.054), Y(-.0172), 15); rt(c, 'TRANSPONDER', X(-.052), Y(.0165), 17, '#a9aaa6'); rt(c, 'IDENT', X(.064), Y(-.012), 18); rt(c, 'REPLY', X(.064), Y(.0165), 17); });
  rKnob('xpdr', g, -.054, -.002, .0085); for (let i = 0; i < 4; i++) rKnob('sq' + i, g, -.018 + i * .019, -.0095, .0064); rBtn('ident', g, .064, -.004);
  const m = std(0x3a2205, .3, 0, { emissive: 0xffa020, emissiveIntensity: 0 }); g.add(mesh(cylZ(.0028, .003, 14), m, .064, .009, .008)); live.push(() => { m.emissiveIntensity = on() && (S.ident || S.xpdr == 4 || (S.xpdr > 1 && sin(S.t * 5) > .8)) ? 3 : 0; });
};
xpdrUnit(1.297);
P.add(mesh(rbox(RW, .05, .006, .002), std(0x1d1f21, .7), RX, 1.248, .002)); txt('THIS AIRPLANE IS APPROVED FOR\nUTILITY CATEGORY. SPINS PERMITTED\nWITH FLAPS UP. MANEUVERING 104 KIAS', RX, 1.248, .0065, .0056);

// ---- right side: map compartment, registration plate, ELT, vents
{
  P.add(mesh(rbox(.166, .096, .004, .002, .008), M.black, .366, 1.345, .0));
  const d = at(group(mesh(rbox(.158, .088, .008, .003, .008), std(0x34373a, .7), 0, .044, 0), mesh(rbox(.028, .012, .006, .002), M.chrome, 0, .074, .006)), .366, 1.301, .005); P.add(d);
  const t = label('MAP COMPARTMENT', .006); t.position.set(0, .05, .0045); d.add(t);
  const book = mesh(rbox(.12, .07, .05, .003), std(0x24407c, .6), .366, 1.341, -.03); P.add(book); const bt = label("PILOT'S OPERATING\nHANDBOOK\nCESSNA 152", .009); bt.position.set(.366, 1.341, -.0045); P.add(bt); book.userData.dyn = bt.userData.dyn = true; book.visible = bt.visible = false;
  bind('glove', d, v => { d.rotation.x = 1.75 * v; book.visible = bt.visible = v > .05; });
  const plate = label(REG, .026, { bg: '#121314', font: '700 46px "Arial Narrow",Arial' }); plate.position.set(.345, 1.452, .0035); P.add(plate);
  const e = at(group(), .432, 1.450, 0); P.add(e); e.add(mesh(rbox(.03, .044, .004, .002), M.redPlastic, 0, 0, .002)); rocker('elt', e, 0, 0, M.black, .009, .02, .004); txt('ELT', .432, 1.478, .006, .0045);
  const st = at(group(mesh(cylZ(.004, .02), M.chrome, 0, 0, 0), mesh(cylZ(.009, .008), M.black, 0, 0, .012)), .30, 1.262, .006); P.add(st); bind('altStatic', st, v => { st.position.z = .006 + .02 * v; }); txt('ALT STATIC AIR\nPULL ON', .30, 1.243, .0055);
}

// ---- lower panel: switches, breakers, engine controls
const LY = 1.168, BY = 1.112;
{ // primer: locking pump knob
  const k = at(group(mesh(cylZ(.0035, .05), M.chrome, 0, 0, -.012), mesh(cylZ(.0105, .011, 28), M.black, 0, 0, .017)), -.440, LY, .006); P.add(k, mesh(cylZ(.0085, .006, 6), M.alu, -.440, LY, .003)); bind('primer', k, v => { k.position.z = .006 + .045 * v; }); txt('PRIMER', -.440, LY - .021, .0055);
}
{
  P.add(mesh(rbox(.036, .036, .004, .002), M.plastic, -.392, LY, .001));
  for (const [id, x, t] of [['alt', -.400, 'ALT'], ['batt', -.384, 'BAT']]) { const o = mesh(rbox(.0145, .030, .012, .003), M.redPlastic, x, LY, .005); P.add(o); bind(id, o, v => { o.rotation.x = lerp(.26, -.26, v); }); txt(t, x, LY + .022, .005); }
  txt('MASTER', -.392, LY - .023, .0055);
}
const ignKey = (kx, LY) => {
  const k = at(group(mesh(cylZ(.0075, .006), M.chrome, 0, 0, .003), mesh(rbox(.003, .016, .016, .001), M.brass, 0, 0, .012), mesh(rbox(.020, .003, .022, .0014, .006).rotateZ(PI / 2), M.brass, 0, 0, .028)), kx, LY, .004); P.add(mesh(cylZ(.016, .004, 40), M.black, kx, LY, .002), mesh(ring(.0105, .002), M.chrome, kx, LY, .004), k);
  k.add(mesh(tube([[0, -.006, .032], [.003, -.012, .036], [0, -.018, .034], [-.003, -.012, .036]], .0009, 30, true), M.steel), mesh(rbox(.013, .016, .003, .001), M.red, 0, -.025, .034));
  bind('ign', k, v => { k.rotation.z = -lerp(-60, 75, v / 4) * RD; });
  IGN.forEach((s, i) => { const a = lerp(-60, 75, i / 4); txt(s == 'BOTH' ? 'B' : s == 'START' ? 'S' : s == 'OFF' ? 'OFF' : s, kx + sin(a * RD) * .0225, LY + cos(a * RD) * .0225, .0055); });
  txt('IGNITION', kx, LY - .023, .0055);
};
ignKey(-.338, LY);
[['dome', 'DOME'], ['nav', 'NAV'], ['strobe', 'STROBE'], ['bcn', 'BCN'], ['pitot', 'PITOT HT'], ['taxi', 'TAXI'], ['land', 'LAND']].forEach(([id, t], i) => { const x = -.293 + i * .0275; rocker(id, P, x, LY, M.black, .0125, .024); txt(t, x, LY + .0195, .0048); });
txt('ON', -.306, LY + .0085, .004); txt('OFF', -.306, LY - .0085, .004);
for (const [id, x, t] of [['panelLt', -.088, 'PANEL LT'], ['radioLt', -.058, 'RADIO LT']]) { rKnob(id, P, x, LY, .0095, .014, null, .003); txt(t, x, LY - .018, .0048); }
CONTROLS.filter(c => c.tag).forEach((c, i) => {
  const x = -.296 + i * .0255, b = at(group(mesh(cylZ(.0046, .012, 18), M.black, 0, 0, .004), mesh(cylZ(.0038, .0006, 18), M.ivory, 0, 0, .0103), mesh(cylZ(.0047, .004, 18), M.ivory, 0, 0, -.004)), x, BY, .003);
  P.add(mesh(cylZ(.0068, .003, 6), M.alu, x, BY, .002), b); bind(c.id, b, v => { b.position.z = .003 + .008 * (1 - v); }); txt(c.tag.replace(' ', '\n'), x, BY + .0155, .0042);
});
function pull(id, x, y, travel, knob, tag, lines = 1) {
  const k = at(group(mesh(cylZ(.0042, .13), M.chrome, 0, 0, -.055), knob), x, y, .004); P.add(mesh(cylZ(.012, .005, 6), M.alu, x, y, .002), k); bind(id, k, v => { k.position.z = .006 + travel(v); }); txt(tag, x, y - .026, .0055); return k;
}
const flutes = (r, len, m, n = 14) => { const g = group(mesh(cylZ(r * .92, len, 32), m, 0, 0, .012 + len / 2)); for (let i = 0; i < n; i++) g.add(mesh(cylZ(r * .13, len * .9, 8), m, cos(i / n * 2 * PI) * r * .9, sin(i / n * 2 * PI) * r * .9, .012 + len / 2)); return g; };
pull('carb', -.018, LY, v => .05 * v, group(mesh(rbox(.024, .024, .016, .005), M.black, 0, 0, .018)), 'CARB HEAT\nPULL HOT');
pull('throttle', .045, LY, v => .075 * (1 - v), group(mesh(lathe([[0, 0], [.009, 0], [.017, .008], [.0195, .018], [.017, .027], [.009, .032], [0, .033]], 36).rotateX(PI / 2), M.black, 0, 0, .010), mesh(cylZ(.0125, .008, 24), M.steel, 0, 0, .002)), 'THROTTLE\nPUSH OPEN');
pull('mixture', .108, LY, v => .06 * (1 - v), group(flutes(.0135, .016, M.redPlastic), mesh(cylZ(.005, .003), M.steel, 0, 0, .029)), 'MIXTURE\nPULL LEAN');
{ // flap switch with follow-up pointer
  const x = .178; P.add(mesh(rbox(.046, .086, .004, .003), M.black, x, 1.148, .002)); P.add(mesh(new THREE.BoxGeometry(.004, .066, .001), M.steel, x + .008, 1.148, .0045), mesh(new THREE.BoxGeometry(.002, .066, .001), M.blackMatte, x - .008, 1.148, .0045));
  const Y = d => 1.178 - d / 30 * .06, lev = at(group(mesh(rbox(.004, .006, .03, .001), M.steel, 0, 0, .012), mesh(rbox(.022, .009, .012, .003), M.ivory, 0, 0, .03)), x + .008, 1.178, .004); P.add(lev); bind('flaps', lev, v => { lev.position.y = Y(v * 10); });
  const pt = mesh(new THREE.ShapeGeometry(poly([[0, 0], [-.007, .003], [-.007, -.003]])), orangeMat, x - .0085, 1.178, .0055); P.add(pt); live.push(() => { pt.position.y = Y(S.flapPos); });
  [['UP', 0], ['10', 10], ['20', 20], ['30', 30]].forEach(([s, d]) => txt(s, x - .0005, Y(d), .0055, .0055)); txt('WING FLAPS', x, 1.198, .0055, .0055);
}
pull('heat', .235, LY, v => .04 * v, group(mesh(cylZ(.010, .012, 24), M.black, 0, 0, .016)), 'CABIN HEAT\nPULL ON'); pull('air', .285, LY, v => .04 * v, group(mesh(cylZ(.010, .012, 24), M.black, 0, 0, .016)), 'CABIN AIR\nPULL ON');
{ const k = at(group(mesh(cylZ(.0075, .014, 24), M.black, 0, 0, .005), mesh(cylZ(.0055, .001), M.ivory, 0, 0, .0125)), .335, LY, .004); P.add(mesh(ring(.0095, .002), M.chrome, .335, LY, .003), k); bind('lighter', k, v => { k.position.z = .006 - .005 * v; }); txt('LIGHTER', .335, LY - .021, .0055); }
for (const [x, y] of [[.39, LY], [.42, LY]]) P.add(mesh(cylZ(.005, .004, 6), M.steel, x, y, .003), mesh(cylZ(.0032, .001), M.blackMatte, x, y, .0055)); txt('PHONE    MIC', .405, LY - .017, .005);
{ // parking brake tee under the panel
  const k = at(group(mesh(cylZ(.004, .09), M.chrome, 0, 0, -.03), mesh(rbox(.046, .012, .012, .004), M.black, 0, 0, .02)), -.40, 1.066, .01); P.add(k, mesh(rbox(.03, .025, .03, .004), M.darkSteel, -.40, 1.072, -.01)); bind('pbrk', k, v => { k.position.z = .012 + .045 * v; k.rotation.z = v * PI / 2 * .0; }); const t = label('PARKING BRAKE', .005); t.position.set(0, 0, .0265); k.add(t);
}

// ---- yokes
let yokes = group(); cab.add(yokes);
for (const s of [-1, 1]) {
  const y = at(group(), s * .235, 1.237, .69); yokes.add(y);
  P.add(mesh(cylZ(.021, .012, 32), M.alu, s * .235, 1.237, .006), mesh(cylZ(.016, .014, 32), M.black, s * .235, 1.237, .007));
  const horn = tube([[-.138, .098, .012], [-.146, .055, .008], [-.140, .008, 0], [-.105, -.034, 0], [-.05, -.026, 0], [0, -.012, 0], [.05, -.026, 0], [.105, -.034, 0], [.140, .008, 0], [.146, .055, .008], [.138, .098, .012]], .0125, 120, false, 14);
  y.add(mesh(cylZ(.0125, .34, 24), M.chrome, 0, 0, -.175), mesh(horn, M.black), mesh(rbox(.076, .058, .034, .010, .016), M.black, 0, -.006, 0), mesh(cylZ(.019, .004, 32), M.chrome, 0, -.002, .017));
  const em = label('Cessna', .009, { font: 'italic 700 44px Arial', fg: '#6b1016' }); em.position.set(0, -.002, .0195); y.add(em);
  for (const k of [-1, 1]) { y.add(mesh(ball(.0128), M.black, k * .138, .098, .012)); for (let i = 0; i < 4; i++) y.add(mesh(ring(.0122, .0016, 16), M.blackMatte, k * (.1435 - i * .0004), .03 + i * .013, .006, PI / 2)); }
  if (s < 0) y.add(mesh(cylZ(.005, .006), M.redPlastic, -.138, .092, -.004));
  bind('roll', y, v => { y.rotation.z = -v * 1.2; }); (parts.pitch ??= { objs: [], poses: [] }).poses.push(v => { y.position.z = .69 + .075 * v; });
}
parts.pitch.objs = parts.roll.objs;

// ---- pedals, pedestal, trim, fuel valve, microphone
for (const s of [-1, 1]) for (const k of [-1, 1]) {
  const p = at(group(rod([0, -.012, 0], [0, .12, -.01], .009, M.steel), mesh(rbox(.075, .085, .012, .005), M.blackMatte, 0, .13, -.006, -.35)), s * .235 + k * .062, .755, .20);
  for (let i = -2; i <= 2; i++) p.add(mesh(rbox(.068, .005, .004, .001), M.alu, 0, .132 + i * .015, .003 - i * .0055, -.35)); cab.add(p); bind('rudder', p, v => { p.position.z = .20 + k * -v * .045; });
}
{
  cab.add(mesh(rbox(.135, .34, .15, .015), std(0x383330, .75), .045, .91, .42));
  const w = group(mesh(cylX(.062, .022, 48), M.black)); for (let i = 0; i < 36; i++) w.add(mesh(rbox(.024, .004, .006, .001), M.blackMatte, 0, cos(i * PI / 18) * .062, sin(i * PI / 18) * .062, i * PI / 18)); w.add(mesh(rbox(.0225, .004, .012, .001), M.ivory, 0, .0615, .012, .2));
  at(w, .035, .985, .472); cab.add(w); bind('trim', w, v => { w.rotation.x = v * 2.4; });
  const t = label('ELEVATOR TRIM\nNOSE DN  -  TAKE-OFF  -  NOSE UP', .0055); at(t, .045, 1.066, .4965); cab.add(t);
  const ptr = mesh(new THREE.BoxGeometry(.003, .012, .002), orangeMat, .072, .985, .4965); cab.add(ptr, mesh(new THREE.BoxGeometry(.006, .09, .001), M.blackMatte, .072, .985, .4955)); parts.trim.poses.push(v => { ptr.position.y = .985 + v * -.035; });
  const mic = group(mesh(rbox(.038, .058, .024, .009), M.black), mesh(rbox(.026, .02, .002, .001), M.darkSteel, 0, .012, .012), mesh(rbox(.006, .026, .012, .003), M.plastic, -.021, .004, 0)); cab.add(mic, mesh(tube([[.045, .90, .505], [.05, .80, .56], [.09, .77, .60], [.10, .85, .52], [.085, .95, .49]], .003, 60), M.black));
  bind('mic', mic, v => { mic.position.set(.045 - .12 * v, .925 + .33 * v, .508 + .26 * v); mic.rotation.set(-.3 * v, -.5 * v, 0); });
  const f = at(group(mesh(cyl(.007, .03), M.steel, 0, .01, 0), mesh(rbox(.018, .012, .085, .005), M.redPlastic, 0, .028, .02)), 0, .755, .93); cab.add(mesh(rbox(.09, .012, .13, .005), M.alu, 0, .75, .94), f); bind('fuelValve', f, v => { f.rotation.y = (1 - v) * PI / 2; });
  const l = label('FUEL 24.5 GAL\nON    OFF', .009, { fg: '#1b1b1b' }); at(l, 0, .7575, 1.02, -PI / 2); l.position.z = .992; cab.add(l);
}

const dialCompass = (id, x, y, z, up) => {   // up = 1 hangs from a stalk, -1 stands on the glareshield
  const strip = canvas(2048, 128, (c, W, H) => { c.fillStyle = '#0c0d0e'; c.fillRect(0, 0, W, H); for (let a = 0; a <= 360; a += 5) { const x = (1 - a / 360) * W; c.fillStyle = INK; c.fillRect(x - 1.5, a % 10 ? 88 : 74, 3, 54); if (!(a % 30)) text(c, { 0: 'N', 90: 'E', 180: 'S', 270: 'W' }[a % 360] ?? a / 10, x, 40, 62); } });
  strip.wrapS = THREE.RepeatWrapping; strip.repeat.set(.24, 1);
  const g = at(group(mesh(rbox(.070, .064, .06, .014), M.black), mesh(new THREE.PlaneGeometry(.048, .024), faceMat(strip), 0, .004, .0305), mesh(new THREE.BoxGeometry(.0008, .026, .0006), orangeMat, 0, .004, .0313), mesh(rbox(.056, .032, .003, .001, .006), M.glassLens, 0, .004, .0315), rod([0, .03 * up, -.01], [0, up > 0 ? .16 : -.06, -.02], .004, M.black)), x, y, z);
  CTL[id] = { id, name: 'Magnetic compass', info: 'Liquid-filled. The card stays put while the airplane turns around it, so the numbers run backwards. Trust it only in steady, level flight: it swings when you turn or change speed.', type: 'gauge' }; bind(id, g); let mag = HEADING, was = 0;
  live.push(dt => {   // dip errors, northern hemisphere: lags turning through north, leads through south; on east or west, speeding up swings it north
    const f = live.F, acc = clamp((f.tas - was) / max(dt, .001), -3, 3), h = f.hdg * RD; was = f.tas;
    mag += live.turn(mag, f.hdg - 24 * sin(f.bank * RD) * cos(h) - 4 * acc * sin(h)) * min(1, dt * 1.5);
    strip.offset.x = -mag / 360 - .12 + sin(S.t * 1.7) * .0006 * (S.running ? 4 : 1);
  });
  const cc = label('FOR  N  30  60  E  120 150\nSTEER 0  31  61  91 120 149', .006, { bg: '#eceadf', fg: '#222' }); cc.position.set(0, -.024, .0312); g.add(cc); return g;
};
// ---- overhead: compass, OAT, dome light, visors, wing-root vents, mirror
{
  cab.add(dialCompass('gComp', 0, 1.79, .60, 1));
  const oat = gauge('gOat', 'Outside air temperature', 'Probe pokes through the windshield. 15 °C on the field today, about 2 °C colder for every 1,000 ft.', 0, 0, .020, c => { dark(c, '#e9e7dc'); for (let v = -40; v <= 50; v += 5) line(c, v * 2.6, v % 10 ? .85 : .76, .97, 5, '#1a1a1a'); for (let v = -40; v <= 40; v += 20) text(c, v, ...pol(v * 2.6, .55), 60, '#1a1a1a'); text(c, '°C', 0, 130, 60, '#1a1a1a'); }, 256);
  const on = oat.needle(.8, .04, orangeMat); live.push(() => on((15 - live.F.pos.y * .0065) * 2.6)); oat.hub(); cab.add(at(oat, -.17, 1.86, .66, .25)); cab.add(rod([-.17, 1.86, .65], [-.17, 1.89, .55], .004, M.steel));
  const lens = std(0xf2ead2, .3, 0, { emissive: 0xffe2b0, emissiveIntensity: 0 }), dl = at(group(mesh(rbox(.14, .012, .09, .005), M.plastic), mesh(rbox(.10, .010, .06, .005), lens, 0, -.006, 0)), 0, 1.932, 1.35); cab.add(dl);
  const pl = new THREE.PointLight(0xffdfb0, 0, 3, 1.4); pl.position.set(0, 1.86, 1.35); cab.add(pl); live.push(() => { const o = S.dome && bus('cbInst'); lens.emissiveIntensity = o ? 2.5 : 0; pl.intensity = o ? .8 : 0; });
  const flood = new THREE.PointLight(0xff5a3a, 0, 1.7, 1.2); flood.position.set(0, 1.6, 1.4); cab.add(flood); live.push(() => { flood.intensity = night && bus('cbInst') ? .4 * S.panelLt : 0; });
  for (const s of [-1, 1]) {
    const v = at(group(mesh(rbox(.265, .008, .13, .003, .012), M.headliner, 0, 0, .065), mesh(cylX(.005, .275), M.chrome)), s * .21, 1.931, .79); cab.add(v); bind('visor' + (s < 0 ? 'L' : 'R'), v, k => { v.rotation.x = k * 2.05; });
    cab.add(mesh(rbox(.064, .056, .056, .012), M.vinyl, s * .388, 1.911, .772));   // the housing the vent tube slides in
    const t = at(group(mesh(cylZ(.021, .07, 28), M.black, 0, 0, .02), mesh(ring(.021, .003, 28), M.chrome, 0, 0, .055), mesh(cylZ(.017, .002), M.blackMatte, 0, 0, .056)), s * .388, 1.908, .757); cab.add(t); bind('vent' + (s < 0 ? 'L' : 'R'), t, k => { t.position.z = .757 + .045 * k; });
  }
  cab.add(mesh(rbox(.16, .045, .01, .004, .02), M.chrome, .0, 1.895, .70, .15), rod([0, 1.90, .703], [0, 1.937, .79], .004, M.black));
}
air.add(cab);

// Everything main.js needs to show, move and click an airplane. `solid` = boxes a person on foot cannot walk through: [x0, x1, z0, z1].
const model = (id, o) => MODELS[id] = { id, air, parts, lit, lamps, screens, live: live.list, yokes, prop, propBlur, gauges: Object.fromEntries(Object.keys(parts).filter(k => CTL[k].type == 'gauge').map(k => [k, CTL[k]])), ...o };
model('c152', {
  eye: [.2, 1.68, 1.1], fill: [0, 1.78, 1.25], chase: [[0, 3.6, 13.5], [0, 1.5, 1.6]], centre: [0, 1.4, 1.8], yokeName: 'yokes',
  solid: [[-.55, .55, -1.1, 3], [-.3, .3, 3, 6.25], [-1.55, 1.55, 5, 6], [-1.3, 1.3, .95, 1.5], [-1.75, 1.75, .5, 1]],
  pose(p) {
    const el = -(p.pitch > 0 ? 25 : 18) * p.pitch * RD, r = p.roll;
    for (const e of elevators) e.turn(el); tabs[0].turn(p.trim * 15 * RD);
    surfaces.ailR.turn(-r * (r > 0 ? 20 : 15) * RD); surfaces.ailL.turn(r * (r < 0 ? 20 : 15) * RD); rudder.turn(p.rudder * 23 * RD); nose.rotation.y = -p.rudder * 10 * RD;
    for (const o of surfaces.flaps) o.set(S.flapPos);
  },
  views: {
    walk: { t: 'Walk-around', in: 0, p: [-5.6, 2.35, -5.4], a: [.1, 1.2, 1.9] },
    side: { t: 'Side', in: 0, p: [-10.5, 1.9, 2.6], a: [0, 1.3, 2.6] },
    tail: { t: 'Tail', in: 0, p: [4.2, 2.9, 10.4], a: [0, 1.4, 3.2] },
    engine: { t: 'Engine', in: 0, p: [-1.7, 2.15, -1.9], a: [0, 1.1, -.35] },
    ahead: { t: 'Look ahead', in: 1, p: [-.235, 1.75, 1.36], a: [-.228, 1.61, .5], f: 76 },
    pilot: { t: 'Pilot seat', in: 1, p: [-.235, 1.735, 1.12], a: [-.17, 1.42, .3], f: 66 },
    copilot: { t: 'Right seat', in: 1, p: [.235, 1.735, 1.12], a: [.08, 1.40, .3], f: 66 },
    six: { t: 'Flight instruments', in: 1, p: [-.245, 1.455, .92], a: [-.245, 1.372, .47], f: 46 },
    radios: { t: 'Radios', in: 1, p: [.10, 1.44, .90], a: [.10, 1.375, .47], f: 42 },
    lower: { t: 'Switches', in: 1, p: [-.13, 1.40, .80], a: [-.13, 1.142, .47], f: 58 },
    floor: { t: 'Floor', in: 1, p: [0, 1.66, 1.14], a: [.0, .85, .52], f: 58 },
    overhead: { t: 'Overhead', in: 1, p: [0, 1.66, 1.35], a: [0, 1.86, .66], f: 60 },
  },
});
