// Aero AT-3: wing, landing gear, tail and the things fitted to them. Called by buildAT3() in at3.js, which hands over the body's shape and paint
// and moves the parts returned here. Span, tyres and overall sizes are from the EASA data sheet A.021; positions were solved from six
// photographs at once, to within a few centimetres.
function at3Wing({ BLUE, YEL, white, blue, gloss, half, uv, sec, top, H }) {
  const both = m => { const k = m.clone(); k.side = THREE.DoubleSide; return k; }, white2 = both(white), blue2 = both(blue), dark = M.blackMatte;
  const dot = (c, x, y, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
  // flat-cut tip: the end face is the wing section itself, raked outboard towards the trailing edge, with a rounded front corner
  function tip(q, x0, a, b, slope, mat, nc = 64) {
    const X = c => x0 + lerp(a, b, c) - (a + .05) * pow(max(0, 1 - c / .14), 2.2), half2 = (c, u) => q.ch * max(naca(c, q.t), .0012) * (u > .7 ? sqrt(1 - .4 * ((u - .7) / .3) ** 2) : 1);
    const pt = (u, c, sg) => { const x = lerp(x0, X(c), u); return [x, q.p[1] + slope * (x - x0) + q.ch * camb(c, q.m) + sg * half2(c, u), q.p[2] + c * q.ch]; };
    return { pt, g: group(mesh(surf((u, v) => { const k = 2 * v - 1; return pt(u, k * k, k < 0 ? 1 : -1); }, 14, nc), mat), mesh(surf((u, v) => pt(1, u * u, 1 - 2 * v), 40, 6), mat)) };
  }

  // ---- wing: one straight panel each side, no taper
  const LE = .47, CH = 1.23, RIB = 3.56, SPLIT = 2.40, DIH = .045;
  // painted as if the leading edge were at z .55; the uvf below shifts it
  const wingTex = canvas(4096, 1400, (c, W, Hh) => {
    const X = x => x / 3.9 * W, Z = z => (z - .5) / 1.35 * Hh; c.fillStyle = '#f5f5f2'; c.fillRect(0, 0, W, Hh);
    c.fillStyle = BLUE; c.fillRect(0, 0, W, Z(.72)); c.fillRect(X(3.44), 0, W, Hh); c.beginPath(); c.moveTo(X(3.30), Z(.70)); c.quadraticCurveTo(X(3.44), Z(.72), X(3.44), Z(.95)); c.lineTo(X(3.5), Z(.7)); c.fill();
    c.strokeStyle = YEL; c.lineWidth = 15; c.beginPath(); c.moveTo(0, Z(.732)); c.lineTo(X(3.24), Z(.732)); c.quadraticCurveTo(X(3.425), Z(.74), X(3.425), Z(1.0)); c.lineTo(X(3.425), Hh); c.stroke();
    const dots = (x0, z0, x1, z1) => { const n = hypot(x1 - x0, z1 - z0) / .03 | 0; for (let i = 0; i <= n; i++) dot(c, X(lerp(x0, x1, i / n)), Z(lerp(z0, z1, i / n)), 2.4, 'rgba(60,64,72,.4)'); };
    for (let x = .62; x < 3.5; x += .29) dots(x, .56, x, 1.44); dots(.45, .86, 3.5, .86); dots(.45, 1.42, 3.5, 1.42); dots(SPLIT, 1.49, 3.52, 1.49);
    c.strokeStyle = 'rgba(60,64,70,.5)'; c.lineWidth = 3; for (const x of [1.2, 2.36, RIB - .02]) { c.beginPath(); c.moveTo(X(x), 0); c.lineTo(X(x), Z(1.45)); c.stroke(); }
    c.strokeStyle = 'rgba(60,64,70,.45)'; c.beginPath(); c.arc(X(2.9), Z(1.12), 26, 0, 7); c.stroke();                    // inspection cover
  });
  const wingAt = x => ({ p: [x, .565 + DIH * (x - .42), LE], ch: CH, t: .15, m: .02 }), span = (a, b) => t => wingAt(lerp(a, b, t)), upper = (x, c) => wingAt(x).p[1] + CH * (camb(c, .02) + naca(c, .15)), lower = (x, c) => wingAt(x).p[1] + CH * (camb(c, .02) - naca(c, .15));
  // at the root the leading edge curves back into the body
  const rootAt = t => { const x = lerp(.40, .72, t), d = .15 * (1 - sqrt(1 - ((.72 - x) / .32) ** 2)), k = (.74 * CH - d) / .74 / CH, q = wingAt(x); return { p: [x, q.p[1], LE + d], ch: CH * k, t: .15 / k, m: .02 / k }; };
  const wmat = gloss({ map: wingTex }), WO = { uvf: (x, y, z) => [x / 3.9, 1 - (z - LE + .05) / 1.35] }, flaps = [], ail = {}, wing = {}, WIN = [3.08, 3.38], TR = 1.16, MZ = .97;
  // wheel fairing: blunt nose, thickest a third back, tapering to a small flat end
  function spat(l, w, h) {
    const k = u => u < .36 ? sqrt(max(0, 1 - pow((.36 - u) / .36, 2.3))) : 1 - .84 * pow((u - .36) / .64, 1.75), n = 2.5;
    const pt = (u, a, o = 1) => { const C = cos(a), N = sin(a), e = k(u) * o; return [w / 2 * e * Math.sign(C) * pow(abs(C), 2 / n), h / 2 * e * Math.sign(N) * pow(abs(N), 2 / n) + .018 * u * u, l * u]; };
    const sweep = side => mesh(surf((u, v) => { const t = lerp(.16, .97, u), a = -.55 + .75 * t + lerp(-.10, .10, v) * sin(PI * min(1, u * 1.15)); return pt(t, side > 0 ? a : PI - a, 1.012); }, 40, 3), blue2);
    return group(mesh(surf((u, v) => pt(u * u * (3 - 2 * u) * .35 + u * .65, v * 2 * PI), 56, 48), white2), mesh(surf((u, v) => { const p = pt(1, v * 2 * PI); return [p[0] * u, .018 + (p[1] - .018) * u, l]; }, 2, 32), white2), sweep(1), sweep(-1));
  }
  for (const s of [-1, 1]) {
    const w = group(), side = s < 0 ? 'L' : 'R'; w.scale.x = s; air.add(w); wing[side] = w;
    w.add(foil(rootAt, 0, .74, wmat, { ...WO, ns: 16, nc: 64 }));
    // the left wing has a window in its leading edge for the landing and taxi lamps
    for (const [a, b, c0] of s < 0 ? [[.72, WIN[0], 0], [WIN[0], WIN[1], .10], [WIN[1], RIB, 0]] : [[.72, RIB, 0]]) w.add(foil(span(a, b), c0, .74, wmat, { ...WO, ns: 30, nc: 64 }));
    w.add(foil(span(.40, .555), .74, 1, wmat, WO), foil(span(3.535, RIB), .74, 1, wmat, WO));
    const move = (a, b, c, dy) => { const p = wingAt(a), q = wingAt(b); return hinge(foil(span(a, b), .745, 1, wmat, { ...WO, ns: 60 }), [a, p.p[1] + dy, LE + c * CH], [b - a, q.p[1] - p.p[1], 0]); };
    const { fixed, f } = slotFlap(.565, SPLIT - .012, wingAt, wmat, wmat, { ...WO, lip: .815, aft: .045, down: .026, full: 40, arms: [.8, 1.5, 2.2] }), a = move(SPLIT + .012, 3.525, .77, .015); w.add(fixed, f, a); flaps.push(f); ail[side] = a;
    for (const x of [2.5, 2.97, 3.44]) w.add(mesh(rbox(.01, .025, .07, .003), M.alu, x, lower(x, .76) - .008, LE + .94));
    // tip with its lamps in one small housing on the end face
    const T = tip(wingAt(RIB), RIB, .045, .215, DIH, blue2); w.add(T.g, mesh(ball(1).scale(.020, .026, .085), white, ...T.pt(1, .40, 0)));
    for (const [id, c, r, col, p, g] of [['nav', .35, .017, s < 0 ? 0xff2a1c : 0x18ff6a, 2, .5], ['strobe', .395, .019, 0xffffff, 9, 1.6], ['nav', .44, .013, 0xffffff, .6, .3]]) { const m = T.pt(1, c, 0); lamp(id, w, ball(r).scale(1, 1, 1.25), m[0] + .014, m[1], m[2], col, p, g); }
    w.add(mesh(ring(.017, .0045, 18), M.yellow, 3.47, lower(3.47, .3) - .013, LE + .3 * CH));                       // tie-down
    // black walkway beside the root, following the wing skin
    w.add(mesh(surf((u, v) => { const c = lerp(.16, .74, v), x = lerp(.585 + .05 * sin(v * PI), .83, u); return [x, upper(x, c) + .002, LE + c * CH]; }, 6, 24, { flip: true }), dark));
    // fillet between wing and body, dying out behind the trailing edge
    const TE = LE + CH, END = LE + 1.69, q = z => { const c = clamp((z - LE) / CH), k = smooth(TE, END, z), r = lerp(.035, .12, smooth(LE + .15, TE, z)) * smooth(LE + .03, LE + .19, z) * (1 - k) + .001, y = z < TE ? upper(.5, c) : lerp(upper(.5, 1), .56, k); return { r, y, w: half(z, y + r) - .003 }; };
    air.add(mesh(surf((u, v) => { const z = lerp(LE + .03, END, u), e = q(z), t = v * H; return [s * (e.w + e.r * (1 - cos(t))), e.y + e.r * (1 - sin(t)) - .002, z]; }, 70, 12, { flip: s > 0, uvf: uv(s) }), white));
    // main gear: slim spring leg with a fairing where it leaves the wing, wheel in its spat
    const leg = (x0, y0, x1, y1, c0, c1, th, m) => mesh(surf((u, v) => { const a = v * 2 * PI; return [s * (lerp(x0, x1, u) + th * cos(a) * .5), lerp(y0, y1, u) + th * cos(a), MZ + .02 + lerp(c0, c1, u) * sin(a) / 2]; }, 10, 24), both(m));
    air.add(leg(.42, .555, TR - .10, .265, .13, .085, .013, M.darkSteel), leg(.42, .555, .60, .475, .20, .13, .024, white));
    air.add(at(wheel(.19, .15), s * TR, .19, MZ), at(spat(.88, .235, .315), s * TR, .240, MZ - .30));
  }
  // ---- nose gear: a wide forward-swept fairing under the cowling, then the turning fork with wheel and spat
  const NZ = -.38, nose = at(group(), 0, 0, NZ); nose.userData.dyn = true; nose.add(at(wheel(.165, .125), 0, .165, 0), at(spat(.82, .20, .27), 0, .245, -.35)); air.add(nose);
  air.add(mesh(surf((u, v) => { const y = lerp(.355, .66, u), z0 = lerp(-.66, -.555, u), z1 = lerp(-.40, -.13, u), k = 2 * v - 1, c = k * k; return [(k < 0 ? 1 : -1) * naca(c, 1) * lerp(.075, .11, u), y, lerp(z0, z1, c)]; }, 12, 48), blue2), mesh(cyl(.028, .10), M.steel, 0, .37, NZ - .12));

  const chocks = group(); for (const z of [-1, 1]) chocks.add(mesh(extrude(poly([[-.09, 0], [.09, 0], [.05, .08], [-.01, .09]]), .22).rotateY(z > 0 ? H : -H), M.yellow, -TR + (z > 0 ? -.11 : .11), 0, MZ + z * .21)); chocks.add(mesh(tube([[-TR - .12, .05, MZ - .18], [-TR - .24, .012, MZ - .1], [-TR - .22, .012, MZ + .12], [-TR - .12, .05, MZ + .18]], .006, 24), M.black)); air.add(chocks); bind('chocks', chocks, v => { chocks.position.x = -.9 * (1 - v); });
  // landing and taxi lamps behind the window in the left wing
  {
    const xm = (WIN[0] + WIN[1]) / 2, y = wingAt(xm).p[1], glass = new THREE.MeshPhysicalMaterial({ color: 0xdfe8ee, transparent: true, opacity: .42, roughness: .04, side: THREE.DoubleSide, depthWrite: false });
    air.add(mesh(rbox(WIN[1] - WIN[0], .125, .006, .002), std(0x5a5f66, .6), -xm, y + .004, LE + .117));
    air.add(mesh(surf((u, v) => { const x = lerp(...WIN, u), k = lerp(-.324, .324, v), c = k * k; return [-x, k > 0 ? upper(x, c) : lower(x, c), LE + c * CH]; }, 2, 30), glass));
    for (const [id, x] of [['land', -3.305], ['taxi', -3.155]]) { air.add(mesh(cylZ(.047, .05, 28), M.chrome, x, y + .004, LE + .088)); lamp(id, air, cylZ(.042, .008, 28), x, y + .004, LE + .060, 0xfff3d6, 0, 1.1, 0xffffff); beam(id, [x, y, LE - .07], [x * .8, id == 'land' ? -.4 : -.8, -14]); }
  }
  // pitot and static tubes on a bent mast under the left wing
  {
    const w = wing.L, x = 2.95, y = lower(x, .34), z = LE + .34 * CH, yp = y - .24, tubes = [mesh(tube([[x, y + .01, z], [x, y - .15, z - .015], [x, yp, z - .03], [x, yp - .004, z - .07], [x, yp - .004, z - .22]], .0065, 30), M.alu), rod([x, yp + .035, z - .02], [x, yp + .035, z - .15], .005, M.alu)]; w.add(...tubes);
    const cover = group(mesh(rbox(.03, .03, .14, .01), M.redPlastic, x, yp - .004, z - .17), mesh(rbox(.045, .20, .003, .001), M.redPlastic, x, yp - .115, z - .12)), t = label('REMOVE BEFORE FLIGHT', .017, { fg: '#fff' }); at(t, x, yp - .115, z - .1225, 0, PI, H); t.scale.y = -1; cover.add(t); w.add(cover);
    bind('pitotCover', cover, v => { cover.position.set(0, -.4 * (1 - v), -.25 * (1 - v)); cover.visible = v > .02; }); for (const m of tubes) bind('pitotCover', m);
  }
  { const z = 2.17, th = .72, p = sec(z, th), e = .01, d = (a, b) => V(...a).sub(V(...b)), n = d(sec(z, th + e), p).cross(d(sec(z + e, th), p)).normalize(); if (n.y < 0) n.negate(); n.x = -n.x; const h = at(group(mesh(cyl(.05, .006, 32), M.darkSteel)), -p[0], p[1], z), cap = group(mesh(cyl(.042, .012, 32), M.alu, 0, .008, 0), mesh(rbox(.06, .012, .012, .003), M.redPlastic, 0, .018, 0)); h.quaternion.setFromUnitVectors(UPY, n); h.add(cap); air.add(h); bind('capL', cap, v => { cap.position.y = .10 * sin(min(1, v) * PI) + .012 * v; cap.position.z = .11 * v; cap.rotation.y = 3 * v; });
    const l = label('FUEL 70 L\nMOGAS / 100LL', .016, { bg: '#f5f5f2', fg: '#a01818' }); l.position.set(0, .004, .078); l.rotation.set(-H, 0, 0); h.add(l); }

  // ---- tail. Heights hang from the top of the body at the rudder hinge, so the tail follows the body's shape
  const Y0 = top(4.16), HC = Y0 + .97, YT = Y0 + 1.16;                     // hinge foot, foot of the balance horn, top
  const finLE = curve([[top(3.5) - .05, 3.44], [Y0 + .10, 3.62], [HC, 4.445], [YT - .07, 4.53], [YT - .02, 4.585], [YT, 4.66]]), hz = y => 4.165 + (y - Y0) / .97 * .43, rTE = y => y < Y0 + .19 ? lerp(hz(y) + .05, 4.95, clamp((y - Y0 - .012) / .178)) : y < Y0 + .56 ? 4.95 : 4.922 + .012 * (y - Y0 - .56);
  const TH = y => lerp(.105, .062, clamp((y - Y0) / 1.16));                // thickness of the fin and rudder together
  const tailTex = right => canvas(1024, 1024, (c, W, Hh) => {
    const X = z => right ? W - (z - 3.4) / 1.6 * W : (z - 3.4) / 1.6 * W, Y = y => Hh - (y - Y0 + .1) / 1.35 * Hh; c.fillStyle = '#f5f5f2'; c.fillRect(0, 0, W, Hh);
    const swoosh = (col, d, w) => { c.fillStyle = col; c.beginPath(); c.moveTo(X(3.40), Y(Y0 - .06 + d)); c.bezierCurveTo(X(3.95), Y(Y0 + .12 + d), X(4.35), Y(Y0 + .40 + d), X(4.90), Y(Y0 + .74 + d)); c.bezierCurveTo(X(4.40), Y(Y0 + .34 + d), X(4.10), Y(Y0 + .02 + d - w), X(3.40), Y(Y0 - .06 + d - w)); c.fill(); }; swoosh(YEL, -.075, .10); swoosh(BLUE, 0, .16);
    for (const y of [.18, .40, .62, .84, 1.0]) for (let z = 3.5; z < 5; z += .028) dot(c, X(z), Y(Y0 + y), 1.9, 'rgba(60,64,72,.38)');
    c.save(); c.translate(X(4.27), Y(Y0 + .66)); c.rotate(right ? .80 : -.80); c.fillStyle = '#7d838a'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = 'italic 700 92px Arial,sans-serif'; c.fillText('AT-3', 0, 0); c.font = '400 38px Arial,sans-serif'; c.fillText('R100', right ? -158 : 158, 4); c.restore();
  });
  const fmat = [false, true].map(r => gloss({ map: tailTex(r), side: THREE.DoubleSide }));
  // part of the fin section between two edges, closed underneath and on top; round = blunt front edge behind a gap
  function slab(y0, y1, za, zb, round, ny) {
    const g = group(), pt = (y, k, sg) => { const L = finLE(y), C = rTE(y) - L, z = lerp(za(y), zb(y), k), c = clamp((z - L) / C); return [sg * max(naca(c, 1) * TH(y), .0016) * (round ? sqrt(clamp(k / .06)) : 1), y, z]; };
    for (const i of [0, 1]) { const uvf = (x, y, z) => { const u = (z - 3.4) / 1.6; return [i ? 1 - u : u, (y - Y0 + .1) / 1.35]; }; g.add(mesh(surf((u, v) => pt(lerp(y0, y1, u), v * v, i ? 1 : -1), ny, 26, { flip: !i, uvf }), fmat[i])); }
    for (const y of [y0, y1]) g.add(mesh(surf((u, v) => pt(y, u, lerp(-1, 1, v)), 20, 2), white2)); return g;
  }
  air.add(slab(top(3.5) - .05, HC, finLE, y => max(finLE(y) + .02, hz(max(y, Y0)) - .008), false, 40));
  const R = group(slab(Y0 + .012, Y0 + .19, hz, rTE, true, 14), slab(Y0 + .19, Y0 + .56, hz, () => 4.95, true, 8), slab(Y0 + .5601, HC + .001, hz, rTE, true, 10), slab(HC + .001, HC + .008, hz, rTE, true, 1), slab(HC + .008, YT, finLE, rTE, false, 24), mesh(cyl(.022, .012), M.black, 0, YT - .008, 4.66));
  lamp('bcn', R, lathe([[.021, 0], [.025, .02], [.025, .05], [.018, .07], [0, .076]]), 0, YT - .004, 4.66, 0xff1a10, 6, 1.3);
  for (const d of [.10, .46, .84]) { const y = Y0 + d, z = hz(y) - .004, L = finLE(y), w = naca((z - L) / (rTE(y) - L), 1) * TH(y); air.add(rod([-w, y, z], [w, y, z], .010, M.steel)); }   // hinge pins across the gap
  const rudder = hinge(R, [0, Y0, 4.165], [0, .97, .43]); air.add(rudder);
  for (const s of [-1, 1]) air.add(rod([s * .018, HC - .01, 4.56], [s * .19, HC - .005, 5.06], .0028, M.black, .0018));      // VOR aerial
  // all-moving tailplane: straight, with the same flat-cut tips and a full-width anti-servo tab
  const SY = Y0 - .08, SZ = 3.95, SC = .76, SR = 1.17, stSpan = (a, b) => t => ({ p: [lerp(a, b, t), SY, SZ], ch: SC, t: .10, m: 0 }), tail = group(), tabs = [];
  for (const s of [-1, 1]) {
    const t = group(); t.scale.x = s; tail.add(t); t.add(foil(stSpan(0, SR), 0, .85, white, { ns: 24 }), foil(stSpan(1.02, SR), .85, 1, white, { ns: 4 }), tip(stSpan(SR, SR)(0), SR, .035, .115, 0, blue2, 48).g);
    const tb = hinge(foil(stSpan(.10, 1.01), .86, 1, white, { ns: 20 }), [.10, SY, SZ + .86 * SC], [1, 0, 0]); t.add(tb, rod([.11, SY, SZ + .855 * SC], [1.0, SY, SZ + .855 * SC], .0055, M.steel)); tabs.push(tb);
  }
  const stab = hinge(tail, [0, SY, SZ + .27 * SC], [1, 0, 0]); air.add(stab);
  // aerials behind the canopy, tail tie-down hook, drain
  const belly = z => sec(z, -H)[1];
  air.add(rod([0, top(2.40) - .01, 2.40], [0, top(2.40) + .33, 2.82], .0085, white, .005), mesh(rbox(.035, .03, .11, .008), white, 0, top(2.41) + .004, 2.41), rod([0, top(2.24) - .01, 2.24], [0, top(2.24) + .43, 2.36], .002, M.black, .0012),
    mesh(tube([[0, belly(4.0) + .01, 4.0], [0, belly(4.0) - .03, 4.05], [0, belly(4.0) - .05, 4.12]], .007, 12), M.darkSteel), rod([-.12, belly(2.2) + .02, 2.2], [-.12, belly(2.2) - .10, 2.28], .003, M.steel));

  return { flaps, ail, nose, rudder, stab, tabs };
}
