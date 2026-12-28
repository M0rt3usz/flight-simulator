// Aero AT-3: wing, landing gear, tail and the things fitted to them. Called by buildAT3() in at3.js, which hands over the body's shape and paint
// and moves the parts returned here.
function at3Wing({ BLUE, YEL, white, blue, gloss, half, uv, sec, top, H }) {
  // ---- wing: one straight panel each side, fixed tips
  const wingTex = canvas(4096, 1400, (c, W, Hh) => {
    const X = x => x / 3.9 * W, Z = z => (z - .5) / 1.35 * Hh; c.fillStyle = '#f5f5f2'; c.fillRect(0, 0, W, Hh);
    c.fillStyle = BLUE; c.fillRect(0, 0, W, Z(.70)); c.fillStyle = YEL; c.fillRect(0, Z(.725), W, 16); c.fillStyle = BLUE; c.fillRect(X(3.45), 0, W, Hh); c.fillStyle = YEL; c.fillRect(X(3.41), 0, 20, Hh);
    const dots = (x0, z0, x1, z1) => { const n = hypot(x1 - x0, z1 - z0) / .03 | 0; for (let i = 0; i <= n; i++) { c.fillStyle = 'rgba(60,64,72,.4)'; c.beginPath(); c.arc(X(lerp(x0, x1, i / n)), Z(lerp(z0, z1, i / n)), 2.4, 0, 7); c.fill(); } };
    for (let x = .55; x < 3.7; x += .315) dots(x, .56, x, 1.45); dots(.45, .86, 3.7, .86); dots(.45, 1.43, 3.7, 1.43); c.strokeStyle = 'rgba(60,64,70,.5)'; c.lineWidth = 3; for (const x of [1.18, 2.44]) { c.beginPath(); c.moveTo(X(x), 0); c.lineTo(X(x), Z(1.45)); c.stroke(); }
  });
  const wingAt = x => ({ p: [x, .565 + .068 * (x - .42), .55], ch: 1.23, t: .15, m: .02 }), span = (a, b) => t => wingAt(lerp(a, b, t)), upper = (x, c) => wingAt(x).p[1] + 1.23 * (camb(c, .02) + naca(c, .15)), lower = (x, c) => wingAt(x).p[1] + 1.23 * (camb(c, .02) - naca(c, .15));
  const wmat = gloss({ map: wingTex }), WO = { uvf: (x, y, z) => [x / 3.9, 1 - (z - .5) / 1.35] }, flaps = [], ail = {}, wing = {};
  for (const s of [-1, 1]) {
    const w = group(), side = s < 0 ? 'L' : 'R'; w.scale.x = s; air.add(w); wing[side] = w;
    w.add(foil(span(.40, 3.72), 0, .74, wmat, { ...WO, ns: 40, nc: 64 }), foil(span(.40, .555), .74, 1, wmat, WO), foil(span(3.625, 3.72), .74, 1, wmat, WO));
    const move = (a, b, c, dy) => { const p = wingAt(a), q = wingAt(b), P0 = [a, p.p[1] + dy, .55 + c * 1.23]; return hinge(foil(span(a, b), .745, 1, wmat, { ...WO, ns: 60 }), P0, [b - a, q.p[1] - p.p[1], 0]); };
    const f = move(.565, 1.955, .76, -.045), a = move(1.98, 3.615, .77, .015); w.add(f, a); flaps.push(f); ail[side] = a;
    for (const x of [.75, 1.75]) w.add(mesh(rbox(.012, .05, .12, .004), white, x, lower(x, .74) - .012, 1.45));
    for (const x of [2.1, 2.8, 3.5]) w.add(mesh(rbox(.01, .025, .07, .003), M.alu, x, lower(x, .76) - .008, 1.49));
    w.add(foil(u => { const k = sqrt(1 - (.75 * u) ** 2), q = wingAt(3.72); return { p: [3.72 + .055 * u, q.p[1], .55 + (1 - k) * .45], ch: 1.23 * lerp(1, k, .8), t: .15 * lerp(1, .55, u * u), m: .02 }; }, 0, 1, blue, { ns: 10, nc: 64 }));
    const ty = wingAt(3.77).p[1] + .02; w.add(mesh(rbox(.012, .035, .20, .006), M.black, 3.772, ty, .82)); lamp('nav', w, ball(.018).scale(.8, .8, 1.6), 3.782, ty, .76, s < 0 ? 0xff2a1c : 0x18ff6a, 2, .5); lamp('strobe', w, ball(.017).scale(.8, 1, 1.4), 3.782, ty, .87, 0xffffff, 9, 1.6);
    // walkway and step, following the wing skin
    w.add(mesh(surf((u, v) => { const x = lerp(.60, .86, u), c = lerp(.22, .735, v); return [x, upper(x, c) + .002, .55 + c * 1.23]; }, 6, 24, { flip: true }), M.blackMatte), mesh(ring(.016, .004, 18), M.steel, 2.5, lower(2.5, .3) - .012, .92));
    // fillet between wing and body, dying out behind the trailing edge
    const TE = 1.78, END = 2.2, q = z => { const c = clamp((z - .55) / 1.23), k = smooth(TE, END, z), r = lerp(.03, .11, smooth(.7, TE, z)) * smooth(.54, .66, z) * (1 - k) + .001, y = z < TE ? upper(.5, c) : lerp(upper(.5, 1), .56, k); return { r, y, w: half(z, y + r) - .003 }; };
    air.add(mesh(surf((u, v) => { const z = lerp(.55, END, u), e = q(z), t = v * H; return [s * (e.w + e.r * (1 - cos(t))), e.y + e.r * (1 - sin(t)) - .002, z]; }, 70, 12, { flip: s > 0, uvf: uv(s) }), white));
    // main gear: leaf leg in a fairing, wheel in its spat
    const A = V(s * .40, .55, 1.19), B = V(s * .955, .27, 1.20), leg = mesh(cyl(.020, A.distanceTo(B), 20).scale(1, 1, 3), white); leg.position.copy(A).lerp(B, .5); leg.quaternion.setFromUnitVectors(UPY, B.clone().sub(A).normalize()); air.add(leg);
    air.add(at(wheel(.18, .125), s * .98, .18, 1.20), at(spat(.76, .19, .31), s * .98, .235, .965));
  }
  function spat(l, w, h) { return group(mesh(surf((u, v) => { const a = v * 2 * PI, k = naca(u, .2) / .1; return [w / 2 * k * cos(a), h / 2 * k * sin(a) * (sin(a) < 0 ? .8 : 1), l * u]; }, 48, 32, { flip: true }), white), mesh(surf((u, v) => { const a = lerp(.12, -.12, v) + 0, k = naca(lerp(.08, .92, u), .2) / .1 * 1.012, z = lerp(.08, .92, u); return [w / 2 * k * cos(a), h / 2 * k * sin(a), l * z]; }, 30, 2), blue), mesh(surf((u, v) => { const a = PI + lerp(.12, -.12, v), z = lerp(.08, .92, u), k = naca(z, .2) / .1 * 1.012; return [w / 2 * k * cos(a), h / 2 * k * sin(a), l * z]; }, 30, 2), blue)); }
  blue.side = THREE.DoubleSide;
  const nose = at(group(), 0, 0, -.29); nose.userData.dyn = true; {
    const w = wheel(.16, .11); w.position.y = .16; nose.add(w, at(spat(.66, .17, .28), 0, .21, -.20)); const leg = mesh(cyl(.02, .30, 20).scale(1, 1, 2.6), white, 0, .47, .02, .06); nose.add(leg); air.add(nose, mesh(rbox(.10, .05, .16, .02), blue, 0, .575, -.27));
  }
  const chocks = group(); for (const z of [-1, 1]) chocks.add(mesh(extrude(poly([[-.09, 0], [.09, 0], [.05, .08], [-.01, .09]]), .22).rotateY(z > 0 ? H : -H), M.yellow, -.98 + (z > 0 ? -.11 : .11), 0, 1.20 + z * .205)); chocks.add(mesh(tube([[-1.10, .05, 1.02], [-1.22, .012, 1.1], [-1.20, .012, 1.32], [-1.10, .05, 1.38]], .006, 24), M.black)); air.add(chocks); bind('chocks', chocks, v => { chocks.position.x = -.9 * (1 - v); });
  // left wing: landing and taxi lamps in the leading edge, pitot tube with its cover
  for (const [id, x] of [['land', -2.30], ['taxi', -2.44]]) { const y = wingAt(-x).p[1] + .006; air.add(mesh(cylZ(.05, .04, 28), M.chrome, x, y, .568)); lamp(id, air, cylZ(.044, .008, 28), x, y, .546, 0xfff3d6, 0, 1.1, 0xffffff); beam(id, [x, y, .48], [x * .8, id == 'land' ? -.4 : -.8, -14]); }
  {
    const w = wing.L, x = 2.75, y = lower(x, .3) - .10; w.add(mesh(rbox(.016, .12, .05, .007), white, x, y + .05, .93), rod([x, y, .96], [x, y, .71], .008, M.alu));
    const cover = group(mesh(rbox(.03, .03, .16, .01), M.redPlastic, x, y, .77), mesh(rbox(.045, .22, .003, .001), M.redPlastic, x, y - .13, .82)); w.add(cover); const t = label('REMOVE BEFORE FLIGHT', .019, { fg: '#fff' }); at(t, x, y - .13, .8175, 0, PI, H); t.scale.y = -1; cover.add(t);
    bind('pitotCover', cover, v => { cover.position.set(0, -.4 * (1 - v), -.25 * (1 - v)); cover.visible = v > .02; }); for (const m of w.children.slice(-3, -1)) bind('pitotCover', m);
  }
  // fuel filler on the left side behind the canopy
  { const z = 2.17, th = .72, p = sec(z, th), e = .01, a = sec(z, th + e), n = V(-(a[1] - p[1]), -(p[0] - a[0]), 0).normalize().multiplyScalar(-1); n.x = -abs(n.x); n.y = abs(n.y); const h = at(group(mesh(cyl(.05, .006, 32), M.darkSteel)), -p[0], p[1], z), cap = group(mesh(cyl(.042, .012, 32), M.alu, 0, .008, 0), mesh(rbox(.06, .012, .012, .003), M.redPlastic, 0, .018, 0)); h.quaternion.setFromUnitVectors(UPY, n); h.add(cap); air.add(h); bind('capL', cap, v => { cap.position.y = .10 * sin(min(1, v) * PI) + .012 * v; cap.position.z = .11 * v; cap.rotation.y = 3 * v; });
    const l = label('FUEL 70 L\nMOGAS / 100LL', .016, { bg: '#f5f5f2', fg: '#a01818' }); l.position.set(0, .004, .078); l.rotation.set(-H, 0, 0); h.add(l); }

  // ---- tail
  const tailTex = canvas(1024, 1024, (c, W, Hh) => { const X = z => (z - 3.4) / 1.6 * W, Y = y => Hh - (y - 1) / 1.25 * Hh; c.fillStyle = '#f5f5f2'; c.fillRect(0, 0, W, Hh); const st = (col, y) => { c.fillStyle = col; c.beginPath(); c.moveTo(0, Y(y - .30)); c.lineTo(W, Y(y + .32)); c.lineTo(W, 0); c.lineTo(0, 0); c.fill(); }; st(YEL, 1.62); st('#f5f5f2', 1.64); st(BLUE, 1.68); c.fillStyle = 'rgba(60,64,72,.4)'; for (const y of [1.3, 1.5, 1.7, 1.9, 2.1]) for (let z = 3.6; z < 5; z += .028) { c.beginPath(); c.arc(X(z), Y(y), 2, 0, 7); c.fill(); } });
  const FO = { up: [1, 0, 0], flip: true, ns: 40, uvf: (x, y, z) => [(z - 3.4) / 1.6, (y - 1) / 1.25] }, finLE = curve([[1.02, 3.42], [1.10, 3.60], [1.28, 3.80], [2.14, 4.54], [2.19, 4.62]]), hz = y => lerp(4.42, 4.74, (y - 1.04) / 1.15), rTE = curve([[1.05, 4.78], [1.14, 4.86], [2.1, 4.915], [2.19, 4.90]]);
  air.add(foil(t => { const y = lerp(1.02, 2.19, t), l = finLE(y), c = hz(y) - l; return { p: [0, y, l], ch: c / .62, t: .085 * min(1, .6 / c), m: 0 }; }, 0, .61, gloss({ map: tailTex }), FO));
  const rudder = hinge(foil(t => { const y = lerp(1.055, 2.19, t), h = hz(y), ch = (rTE(y) - h) / .38; return { p: [0, y, h - .62 * ch], ch, t: .085, m: 0 }; }, .625, 1, beaded(tailTex, 1), FO), [0, 1.04, 4.425], [0, 1.15, .32]); air.add(rudder);
  lamp('bcn', air, lathe([[.028, 0], [.026, .025], [.016, .04], [0, .044]]), 0, 2.195, 4.70, 0xff1a10, 6, 1.3); air.add(mesh(cyl(.03, .012), M.alu, 0, 2.192, 4.70)); lamp('nav', rudder, ball(.016), 0, .16, .443, 0xffffff, 1, .35);
  const stAt = x => ({ p: [x, .99, lerp(3.97, 4.06, x / 1.2)], ch: lerp(.76, .64, x / 1.2), t: .09, m: 0 }), stSpan = (a, b) => t => stAt(lerp(a, b, t)), tail = group(), tabs = [];
  for (const s of [-1, 1]) {
    const t = group(); t.scale.x = s; tail.add(t); t.add(foil(stSpan(0, 1.2), 0, .85, white, { ns: 24 }), foil(stSpan(1.085, 1.2), .85, 1, white, { ns: 4 }));
    const a = stAt(.10), b = stAt(1.08), O = [.10, .99, a.p[2] + .86 * a.ch], tb = hinge(foil(stSpan(.10, 1.08), .86, 1, white, { ns: 20 }), O, [.98, 0, b.p[2] + .86 * b.ch - O[2]]); t.add(tb); tabs.push(tb);
    t.add(foil(u => { const q = stAt(1.2), k = sqrt(1 - (.8 * u) ** 2); return { p: [1.2 + .035 * u, .99, q.p[2] + (1 - k) * .25], ch: q.ch * lerp(1, k, .7), t: .09 * lerp(1, .5, u), m: 0 }; }, 0, 1, blue, { ns: 8 }));
  }
  const stab = hinge(tail, [0, .99, 4.17], [1, 0, 0]); air.add(stab);
  air.add(mesh(rbox(.02, .06, .12, .008), M.darkSteel, 0, .735, 4.33), rod([0, top(2.35) - .01, 2.35], [.0, top(2.35) + .42, 2.50], .0035, M.black, .0015), rod([0, top(2.85) - .01, 2.85], [0, top(2.85) + .24, 2.92], .003, M.black, .0015), mesh(ball(.035).scale(1, .35, 1.3), white, 0, top(2.1), 2.1), rod([-.12, .56, 2.2], [-.12, .40, 2.28], .003, M.steel));

  return { flaps, ail, nose, rudder, stab, tabs };
}
