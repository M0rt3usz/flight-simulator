// Antonov An-2: both wings with their slats, flaps and ailerons, struts and wires, landing gear, tail and aerials. Called by buildAn2() in an2.js.
function an2Wing({ BLUE, RED, INKY, REG, gloss, white, blue, black, dark2, half, sec, top, bot, rear, H, END }) {
  const both = m => { const k = m.clone(); k.side = THREE.DoubleSide; return k; }, red = gloss({ color: new THREE.Color(RED), side: THREE.DoubleSide }), wires = std(0x5b6066, .5, .6), hingeAlu = std(0x9a9fa3, .5, .7);
  // fabric over ribs: one picture for a wing's upper and lower skin, leading edges meeting in the middle
  const cloth = (X1, LE, CH, upCol, loCol, tipX) => {
    const D = CH + .1, map = canvas(2048, 1024, (c, W, Hh) => {
      const X = x => x / X1 * W, Y = (z, up) => Hh * (.5 + (up ? -.5 : .5) * z / D);
      for (const up of [true, false]) {
        c.fillStyle = up ? upCol : loCol; c.fillRect(0, up ? 0 : Hh / 2, W, Hh / 2); const y0 = min(Y(0, up), Y(D, up));
        for (let x = 0; x < X1; x += .30) { const g = c.createLinearGradient(X(x), 0, X(x + .30), 0); g.addColorStop(0, 'rgba(255,255,255,.10)'); g.addColorStop(.08, 'rgba(0,0,0,.02)'); g.addColorStop(.5, 'rgba(0,0,0,.075)'); g.addColorStop(.92, 'rgba(0,0,0,.02)'); g.addColorStop(1, 'rgba(255,255,255,.10)'); c.fillStyle = g; c.fillRect(X(x), y0, X(.30), Hh / 2); c.fillStyle = 'rgba(40,44,52,.16)'; c.fillRect(X(x) - 1.5, y0, 1, Hh / 2); c.fillRect(X(x) + 7, y0, 1, Hh / 2); }
        c.fillStyle = 'rgba(40,44,52,.4)'; for (const z of [.30, .66 * CH, .765 * CH]) c.fillRect(0, Y(z, up) - 1, W, 2);
        c.fillStyle = INKY; c.fillRect(0, min(Y(0, up), Y(.17, up)), W, abs(Y(.17, up) - Y(0, up)) + 1);
        if (tipX) { c.fillStyle = RED; c.fillRect(X(tipX), y0, W, Hh / 2); }
      }
    }), m = gloss({ map, roughness: .5, clearcoat: .25 }); return { m, O: { uvf: (x, y, z, u, v = 0) => [x / X1, .5 + (v <= .5 ? .5 : -.5) * clamp((z - LE) / D)] } };
  };
  const wing = { L: group(), R: group() }; wing.L.scale.x = -1; air.add(wing.L, wing.R);
  const flaps = [], slats = [], ail = {}, tabs = {}, elev = [];
  const bracket = (o, x, y, z, m, l = .60, d = .17) => o.add(mesh(extrude((() => { const s = new THREE.Shape(); s.moveTo(0, .03); s.quadraticCurveTo(l * .22, -d * 1.25, l * .98, -d * .42); s.lineTo(l, -d * .20); s.quadraticCurveTo(l * .52, -d * .55, l * .30, .03); return s; })(), .035, .004).translate(0, 0, -.0175).rotateY(-H), m, x, y, z));

  // ---- upper wing: one piece over the cabin, slats along nearly the whole span, flaps inside, ailerons outside
  const U = { LE: 1.42, CH: 2.41, t: .145, m: .02, DI: .0507, TIP: 8.5, END: 9.07 };
  const upAt = x => ({ p: [x, 3.70 + U.DI * max(0, x - .92), U.LE], ch: U.CH, t: U.t, m: U.m }), loAt = x => ({ p: [x, 1.615 + .07 * (x - 1.35), 1.53], ch: 2.09, t: .12, m: .02 });
  const sp = (at, a, b) => t => at(lerp(a, b, t)), skinY = (at, x, c, s) => { const q = at(x); return q.p[1] + q.ch * (camb(c, q.m) + s * naca(c, q.t)); };
  // rounded tip: both edges run in along an ellipse
  const tipOf = (at, x0, x1, back) => t => { const a = t * H * .985, q = at(x0 + (x1 - x0) * sin(a)), k = cos(a); return { p: [q.p[0], q.p[1], q.p[2] + q.ch * back * (1 - k)], ch: q.ch * max(.06, k), t: q.t, m: q.m }; };
  const up = cloth(9.2, U.LE, U.CH, '#eef0ee', '#eceeec', 0), lo = cloth(7.4, 1.53, 2.09, '#eef0ee', BLUE, 0);
  // the same nose, sunk a little: what shows when the slat has moved off it
  const under = (at, a, b, m) => mesh(surf((u, v) => { const q = at(lerp(a, b, u)), k = 2 * v - 1, c = lerp(.022, .125, k * k), d = .012 * (1 - smooth(.09, .125, c)); return [q.p[0], q.p[1] + q.ch * camb(c, q.m) + (k < 0 ? 1 : -1) * (q.ch * naca(c, q.t) - d), q.p[2] + c * q.ch]; }, 40, 20), m);
  const slatAt = (a, b) => mesh(surf((u, v) => { const q = upAt(lerp(a, b, u)), c = v < .72 ? .118 * ((.72 - v) / .72) ** 2 : .04 * ((v - .72) / .28) ** 2; return [q.p[0], q.p[1] + q.ch * camb(c, q.m) + (v < .72 ? 1 : -1) * q.ch * naca(c, q.t), q.p[2] + c * q.ch]; }, 50, 30), both(black));
  for (const s of [-1, 1]) {
    const w = wing[s < 0 ? 'L' : 'R'], side = s < 0 ? 'L' : 'R', body = (at, a, b, c0, o) => w.add(foil(sp(at, a, b), c0, .74, o.m, { ...o.O, ns: 30, nc: 48 }));
    body(upAt, 0, .92, 0, up); body(upAt, .92, 8.47, .12, up); w.add(under(upAt, .92, 8.47, both(black))); body(upAt, 8.47, U.TIP, 0, up);
    w.add(foil(sp(upAt, 0, .95), .74, 1, up.m, up.O), foil(sp(upAt, 8.45, U.TIP), .74, 1, up.m, up.O), foil(tipOf(upAt, U.TIP, U.END, .42), 0, 1, red, { ns: 20 }));
    const sl = group(slatAt(.93, 3.4), slatAt(3.41, 5.9), slatAt(5.91, 8.46)); for (const x of [1.6, 3.0, 4.6, 6.2, 7.8]) sl.add(mesh(rbox(.02, .03, .22, .006), hingeAlu, x, upAt(x).p[1] + .02, U.LE + .16)); const slat = group(sl); slat.userData.dyn = true; w.add(slat); slats.push(slat);
    const uf = slotFlap(.96, 4.42, upAt, up.m, up.m, { ...up.O, lip: .80, aft: .13, down: .06, full: 40, arms: [] }); w.add(uf.fixed, uf.f); flaps.push(uf.f);
    // aileron hangs from its own hinges and droops with the flaps
    const P = upAt(4.46), Q = upAt(8.44), a = hinge(foil(sp(upAt, 4.46, 8.44), .765, 1.035, up.m, { ...up.O, ns: 60 }), [4.46, P.p[1] - .01, U.LE + .80 * U.CH], [Q.p[0] - P.p[0], Q.p[1] - P.p[1], 0]); w.add(a); ail[side] = a;
    if (s < 0) { const t = hinge(mesh(surf((u, v) => { const q = upAt(lerp(5.2, 6.4, u)), k = 2 * v - 1; return [q.p[0], q.p[1] + .012 * abs(k) * (k < 0 ? 1 : -1) + .002, U.LE + U.CH * (1.03 + .055 * (1 - abs(k)))]; }, 8, 6), white), [5.2, upAt(5.2).p[1], U.LE + 1.035 * U.CH], [1.2, 1.2 * U.DI, 0]); a.children[0].add(t); tabs.ail = t; }
    for (const x of [1.55, 2.75, 3.95, 4.85, 5.95, 7.2, 8.35]) bracket(w, x, skinY(upAt, x, .62, -1) - .005, U.LE + .62 * U.CH, white);
    // lower wing: slotted flap over the whole span
    const L0 = .60, L1 = 6.86, WIN = [[5.44, 5.76], [5.99, 6.31]];
    for (const [p, q, c0] of s < 0 ? [[L0, WIN[0][0], 0], [...WIN[0], .11], [WIN[0][1], WIN[1][0], 0], [...WIN[1], .11], [WIN[1][1], L1, 0]] : [[L0, L1, 0]]) body(loAt, p, q, c0, lo);
    w.add(foil(sp(loAt, L0, 1.32), .74, 1, lo.m, lo.O), foil(tipOf(loAt, L1, 7.2, .40), 0, 1, lo.m, { ...lo.O, ns: 16 }));
    const lf = slotFlap(1.34, L1 - .015, loAt, lo.m, lo.m, { ...lo.O, lip: .80, aft: .11, down: .05, full: 40, arms: [] }); w.add(lf.fixed, lf.f, foil(sp(loAt, L1 - .012, L1), .74, 1, lo.m, lo.O)); flaps.push(lf.f);
    for (const x of [1.8, 3.0, 4.2, 5.0, 5.75, 6.65]) bracket(w, x, skinY(loAt, x, .62, -1) - .005, 1.53 + .62 * 2.09, blue, .56, .15);
    // fillets where the wings meet the body: the lower wing's upper side, and the upper wing's lower side
    const fil = (at, sg, x, Zend) => { const LE = at(1).p[2], CH = at(1).ch, q = z => { const c = clamp((z - LE) / CH), k = smooth(LE + CH, Zend, z), r = lerp(sg > 0 ? .10 : .05, sg > 0 ? .30 : .12, smooth(LE + .2, LE + CH, z)) * smooth(LE - .02, LE + .35, z) * (1 - k) + .002; return { r, y: skinY(at, x, min(c, 1), sg) }; }; return mesh(surf((u, v) => { const z = lerp(LE + .01, Zend, u), e = q(z), t = v * H; return [half(z, e.y + sg * e.r) - .004 + e.r * (1 - cos(t)), e.y + sg * (e.r * (1 - sin(t)) - .003), z]; }, 60, 10), white); };
    w.add(fil(loAt, 1, .95, 4.1), fil(upAt, -1, .95, 3.9));

    // I-strut between the wings, spread wide at both ends, and the double bracing wires with their spacer
    const strut = mesh(surf((u, v) => { const e = pow(abs(2 * u - 1), 5), ch = lerp(.25, .80, e), a = v * 2 * PI, zc = lerp(2.40, 2.44, u) + (ch - .25) * .06, th = lerp(.075, .11, e); return [lerp(5.25, 5.60, u) + th / 2 * sin(a) * (1 - .35 * cos(a)), lerp(skinY(loAt, 5.25, .4, 1) - .02, skinY(upAt, 5.6, .4, -1) + .02, u), zc - ch / 2 * cos(a)]; }, 40, 28), white); w.add(strut);
    const wire = (p, q) => { for (const dz of [-.05, .05]) w.add(rod([p[0], p[1], p[2] + dz], [q[0], q[1], q[2] + dz], .0065, wires, .0065, 8)); w.add(mesh(rbox(.05, .05, .16, .012), hingeAlu, ...p), mesh(rbox(.05, .05, .16, .012), hingeAlu, ...q)); }, F1 = [5.16, skinY(loAt, 5.16, .35, 1) + .03, 2.32], F2 = [5.50, skinY(upAt, 5.5, .38, -1) - .03, 2.36];
    wire([.98, 3.56, 2.10], F1); wire([1.18, skinY(loAt, 1.18, .3, 1) + .04, 2.12], F2); w.add(rod([3.18, 2.80, 1.92], [3.18, 2.80, 2.62], .016, white, .012));

    // lamps in the tips
    lamp('nav', w, ball(.035).scale(1.4, .8, 1.6), 9.03, upAt(9.03).p[1] + .02, U.LE + .55 * U.CH, s < 0 ? 0xff2a1c : 0x18ff6a, 2, .6); w.add(mesh(ring(.020, .005, 18), M.steel, 5.0, skinY(loAt, 5, .5, -1) - .016, 2.57));

    // ---- main gear: blue shock strut from the wing root, two braces, big low-pressure tyre
    const WX = 1.76, wy = .405, wh = wheel(.40, .26); wh.children[1].material = blue; for (let i = 0; i < 12; i++) wh.add(mesh(cylX(.012, .02, 6), M.steel, .055, sin(i * PI / 6) * .165, cos(i * PI / 6) * .165)); for (const k of [-1, 1]) wh.add(mesh(cylX(.075, .04, 28), blue, k * .10, 0, 0), mesh(ring(.215, .006, 40), M.steel, k * .086, 0, 0, 0, H)); for (const a of [1.1, -2.0]) wh.add(mesh(rbox(.003, .055, .035, .001), red, .119, sin(a) * .245, cos(a) * .245, -a));
    at(wh, WX, wy, 1.19, 0, 0, -.09); w.add(wh);
    w.add(rod([1.22, 1.62, 1.62], [1.45, .86, 1.28], .078, blue, .070, 24), rod([1.45, .86, 1.28], [1.555, .52, 1.20], .050, M.chrome, .050, 20), mesh(ring(.074, .010, 28), M.steel, 1.448, .87, 1.285, 1.15, 0, .3), mesh(rbox(.10, .20, .13, .03), blue, 1.57, .44, 1.19, 0, 0, .15), mesh(cylX(.035, .24, 20), M.steel, 1.66, .41, 1.19), mesh(lathe([[.16, 0], [.13, -.05], [.085, -.12], [.08, -.16]], 28), blue, 1.205, 1.665, 1.64, .38, 0, .28));
    w.add(rod([.24, 1.55, 1.12], [1.54, .44, 1.13], .042, blue, .036, 18), rod([.24, 1.54, 1.90], [1.50, .56, 1.30], .036, blue, .030, 18), rod([1.555, .48, 1.27], [1.50, 1.02, 1.42], .010, M.black), mesh(tube([[1.30, 1.45, 1.40], [1.42, 1.1, 1.36], [1.52, .7, 1.29], [1.60, .50, 1.22]], .008, 20, false, 6), M.black)); for (const [x, y, z] of [[.24, 1.55, 1.12], [.24, 1.54, 1.90]]) w.add(mesh(rbox(.09, .07, .10, .02), blue, x, y, z));
  }
  // fairing on top between the wing halves and into the back of the canopy
  { const fw = curve([[1.42, .56], [2.0, .30], [3.0, .36], [4.05, .60]]), ft = curve([[1.42, 3.875], [2.0, 3.955], [3.0, 3.945], [3.7, 3.90], [4.3, 3.848]]), yb = z => { const c = (z - U.LE) / U.CH; return c < .5 ? max(3.85, skinY(upAt, 0, clamp(c), 1) - .01) : c < 1 ? max(3.78, skinY(upAt, 0, c, 1) - .01) : 3.78; }; air.add(mesh(surf((u, v) => { const z = lerp(1.42, 4.3, u), a = v * PI, y = yb(z); return [fw(z) * cos(a), y + max(0, ft(z) - y) * pow(sin(a), .7), z]; }, 40, 28, { flip: true }), white)); }
  // registration: on top of the right upper wing and under the left lower one
  const decal = (parent, at, x0, x1, c0, c1, sg, col, flipX) => { const t = canvas(1024, 256, (c, W, h) => { c.clearRect(0, 0, W, h); c.fillStyle = col; c.font = '600 268px "Arial Narrow",Arial,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(REG, W / 2, h / 2 + 12, W * .98); }), m = std(0xffffff, .5, 0, { map: t, alphaTest: .5 }), o = mesh(surf((u, v) => { const x = lerp(x0, x1, u), c = lerp(c0, c1, v); return [x, skinY(at, x, c, sg) + sg * .004, at(x).p[2] + c * at(x).ch]; }, 30, 10, { flip: sg > 0, uvf: (x, y, z, u, v) => [flipX ? 1 - u : u, 1 - v] }), m); o.castShadow = false; parent.add(o); };
  decal(wing.R, upAt, 4.9, 7.9, .18, .62, 1, INKY, false); decal(wing.L, loAt, 2.3, 5.1, .16, .64, -1, '#ffffff', false);

  // landing and taxi lamps behind windows in the left lower wing's leading edge
  { const glass = new THREE.MeshPhysicalMaterial({ color: 0xdfe8ee, transparent: true, opacity: .40, roughness: .04, side: THREE.DoubleSide, depthWrite: false });
    for (const [id, x] of [['taxi', 5.60], ['land', 6.15]]) { const y = loAt(x).p[1]; air.add(mesh(rbox(.32, .20, .006, .002), std(0x5a5f66, .6), -x, y + .02, 1.76)); wing.L.add(mesh(surf((u, v) => { const X = lerp(x - .16, x + .16, u), k = lerp(-.332, .332, v), c = k * k; return [X, skinY(loAt, X, c, k > 0 ? 1 : -1), 1.53 + c * 2.09]; }, 3, 24), glass)); air.add(mesh(lathe([[.03, .07], [.06, .04], [.085, 0]], 32).rotateX(-H), M.chrome, -x, y + .02, 1.68)); lamp(id, air, cylZ(.080, .008, 32), -x, y + .02, 1.672, 0xfff3d6, 0, 1.5, 0xffffff); beam(id, [-x, y, 1.48], [-x * .8, y + (id == 'land' ? .4 : -.4), -14]); } }
  // chocks under the left main wheel, set down on the ground as the parked airplane stands on it
  { const c = group(), g = at(group(c), -1.76, .009, 1.277, -.2135); for (const k of [-1, 1]) { c.add(mesh(extrude(poly([[-.16, 0], [.16, 0], [.03, .15], [-.03, .15]]), .30).rotateY(k * H), red, k * -.15, 0, k * .36)); c.add(mesh(rbox(.34, .012, .10, .004), hingeAlu, 0, .006, k * .36)); } c.add(mesh(tube([[-.20, .03, -.36], [-.30, .012, -.1], [-.29, .012, .15], [-.20, .03, .36]], .010, 24), M.black)); air.add(g); bind('chocks', g, v => { g.position.x = -1.76 - 1.1 * (1 - v); }); }

  // fuel fillers on top of the upper wing
  for (const [id, s] of [['capL', -1], ['capR', 1]]) { const x = 1.75, y = skinY(upAt, x, .36, 1), h = at(group(mesh(cyl(.075, .006, 32), M.darkSteel, 0, .001, 0)), s * x, y, U.LE + .36 * U.CH, 0, 0, s * U.DI), cap = group(mesh(cyl(.062, .016, 32), M.alu, 0, .010, 0), mesh(rbox(.09, .016, .018, .004), M.redPlastic, 0, .024, 0)); h.add(cap); air.add(h); bind(id, cap, v => { cap.position.set(0, .14 * sin(min(1, v) * PI) + .014 * v, .16 * v); cap.rotation.y = 3 * v; }); const l = label('PALIWO  B-91/115\n600 L', .030, { fg: '#a01818' }); l.position.set(0, .004, .135); l.rotation.x = -H; h.add(l); }
  // two pitot tubes on the left strut
  { const w = wing.L, y = 3.02, x = 5.44, tubes = [mesh(rbox(.035, .05, .16, .01), hingeAlu, x, y, 2.30)]; for (const k of [-1, 1]) tubes.push(rod([x + k * .035, y, 2.26], [x + k * .035, y, 1.78], .011, hingeAlu, .011, 12), mesh(cylZ(.0065, .07, 12), M.steel, x + k * .035, y, 1.75)); w.add(...tubes);
    const cover = group(mesh(rbox(.12, .05, .26, .015), M.redPlastic, x, y, 1.84), mesh(rbox(.07, .30, .003, .001), M.redPlastic, x, y - .17, 1.90)), t = label('REMOVE BEFORE FLIGHT', .026, { fg: '#fff' }); at(t, x, y - .17, 1.8975, 0, PI, H); t.scale.y = -1; cover.add(t); w.add(cover); bind('pitotCover', cover, v => { cover.position.set(0, -.7 * (1 - v), -.4 * (1 - v)); cover.visible = v > .02; }); for (const m of tubes) bind('pitotCover', m); }

  // ---- tail: fin, rudder with its horn balance, high tailplane on struts
  const finLE = curve([[3.60, 7.3], [3.78, 7.65], [3.92, 7.9], [4.2, 8.0], [4.9, 8.3], [5.5, 8.6], [5.82, 8.9], [5.96, 9.2], [5.99, 9.45]]), hz = y => y < 5.5 ? lerp(END, 9.75, (y - 2.65) / 2.85) : lerp(9.75, 9.68, (y - 5.5) / .45), rTE = curve([[2.675, 10.12], [2.84, 10.5], [3.1, 10.84], [3.5, 10.88], [4.0, 10.84], [4.45, 10.74], [5.0, 10.55], [5.3, 10.3], [5.75, 10.0], [5.95, 9.70]]);
  const HO = [4.45, 5.48], horn = 9.53, TH = y => lerp(.23, .10, clamp((y - 3.2) / 2.7)), T = (y, z) => { const L = min(finLE(max(y, 3.6)), 8.2), c = clamp((z - L) / (rTE(y) - L)); return max(.0015, naca(c, 1) * TH(y)); };
  const fm = [rear[-1], rear[1]], uvT = (x, y, z, s) => rear[s].userData.uv(s)(x, y, z), slab = (y0, y1, za, zb, o) => tailPiece(T, y0, y1, za, zb, fm, uvT, o);
  const k0 = y => clamp((z => z)(max(finLE(y), 7.3)), 7.3, 9.6);
  air.add(slab(3.62, HO[0], k0, y => hz(y) - .012, { le: true }), slab(HO[0], HO[1], k0, () => horn - .012, { le: true }), slab(HO[1], 5.985, k0, y => max(k0(y) + .02, hz(y) - .012), { le: true, ny: 30 }));
  const tabZ = 10.62, R = group(slab(2.68, 3.5, hz, rTE, { nose: true }), slab(3.5, 4.4, hz, () => tabZ, { nose: true }), slab(4.4, HO[0], hz, rTE, { nose: true, ny: 4 }), slab(HO[0] + .003, HO[1] - .003, () => horn, rTE, { nose: true }), slab(HO[1], 5.94, hz, rTE, { nose: true }));
  const rt = hinge(tailPiece((y, z) => max(.002, T(y, tabZ) * (rTE(y) - z) / (rTE(y) - tabZ)), 3.51, 4.39, () => tabZ + .006, rTE, [white, white], undefined, {}), [0, 3.5, tabZ], [0, 1, 0]); R.add(rt); tabs.rud = rt;
  lamp('nav', R, ball(.024), 0, 3.46, 10.90, 0xffffff, .6, .4); const rudder = hinge(R, [0, 2.65, hz(2.65)], [0, 1, (hz(5.5) - hz(2.65)) / 2.85]); air.add(rudder);
  lamp('bcn', air, lathe([[.045, 0], [.05, .03], [.048, .09], [.03, .13], [0, .145]]), 0, 5.975, 9.40, 0xff1a10, 7, 1.6); air.add(mesh(cyl(.055, .03, 24), M.black, 0, 5.975, 9.40)); for (const y of [2.95, 4.2, 5.52]) air.add(mesh(cyl(.02, .06, 14), M.steel, 0, y, hz(y) - .004));
  { // tailplane pieces are the same slabs lying down: y is the span, x the thickness
    const SY = 4.06, HZ2 = 9.52, SP = 3.6, e = y => sqrt(max(0, 1 - pow(clamp((y - 2.5) / (SP - 2.5)), 2.4))), LE = y => HZ2 - max(.03, (HZ2 - 8.45) * e(y)), TE = y => HZ2 + max(.03, .75 * e(y) * (y < .55 ? lerp(.12, 1, smooth(.10, .55, y)) : 1)), TS = (y, z) => { const c = clamp((z - 8.45) / 1.82), l = LE(y), t = TE(y); return max(.0015, naca(c, .075) * 1.82 * sqrt(clamp((z - l) / .25)) * smooth(0, .12, t - z + .01)) * lerp(1, .55, clamp(y / SP)); };
    const tex = canvas(1024, 512, (c, W, h) => { c.fillStyle = '#eef0ee'; c.fillRect(0, 0, W, h); const X = y => y / 3.7 * W, Y = z => (z - 8.4) / 1.95 * h; for (let y = .1; y < 3.6; y += .28) { const g = c.createLinearGradient(X(y), 0, X(y + .28), 0); g.addColorStop(0, 'rgba(255,255,255,.1)'); g.addColorStop(.5, 'rgba(0,0,0,.08)'); g.addColorStop(1, 'rgba(255,255,255,.1)'); c.fillStyle = g; c.fillRect(X(y), 0, X(.28), h); } c.fillStyle = INKY; c.fillRect(0, 0, X(2.7), Y(8.56)); c.fillStyle = RED; c.fillRect(X(3.12), 0, W, h); });
    const tm = gloss({ map: tex, side: THREE.DoubleSide }), uv2 = (x, y, z) => [y / 3.7, 1 - (z - 8.4) / 1.95], lay = (o, s) => at(group(o), 0, SY, 0, 0, 0, -s * H), pc = (y0, y1, a, b, o) => tailPiece(TS, y0, y1, a, b, [tm, tm], uv2, o), hzl = () => HZ2;
    for (const s of [-1, 1]) {
      air.add(lay(pc(.0, SP - .02, LE, () => HZ2 - .012, { le: true, ny: 50 }), s)); const g = group(), tz = 10.12; if (s < 0) { g.add(lay(pc(.12, .95, hzl, TE, { nose: true }), s), lay(pc(.95, 1.95, hzl, () => tz, { nose: true }), s), lay(pc(1.95, SP - .02, hzl, TE, { nose: true, ny: 40 }), s)); const t = hinge(group(lay(tailPiece((y, z) => max(.002, TS(y, tz) * (TE(y) - z) / (TE(y) - tz)), .955, 1.945, () => tz + .005, TE, [white, white], undefined, {}), s)), [0, SY, tz], [1, 0, 0]); g.add(t); tabs.elev = t; } else g.add(lay(pc(.12, SP - .02, hzl, TE, { nose: true, ny: 60 }), s));
      const E2 = hinge(g, [0, SY, HZ2], [1, 0, 0]); air.add(E2); elev.push(E2);
      // blue strut from the body's end, broad where it meets the tailplane
      air.add(mesh(surf((u, v) => { const a = v * 2 * PI, ch = lerp(.14, .52, pow(u, 2.2)), th = lerp(.045, .06, u); return [s * (lerp(.09, 1.62, u) + th / 2 * sin(a)), lerp(3.02, SY - .05, u), lerp(9.62, 9.18, u) - ch / 2 * cos(a)]; }, 24, 24), blue));
    }
  }
  // ---- tail wheel in its fork, turned by the pedals unless locked
  const tail = at(group(), 0, 0, 9.13); tail.userData.dyn = true; { const wh = wheel(.235, .19); wh.children[1].material = blue; tail.add(at(wh, 0, 1.965, .06), mesh(cyl(.045, .16, 20), M.steel, 0, 2.38, -.06), mesh(rbox(.27, .05, .10, .02), blue, 0, 2.27, -.02)); for (const k of [-1, 1]) tail.add(rod([k * .125, 2.27, -.02], [k * .125, 1.965, .06], .022, blue, .020, 14)); tail.add(mesh(cylX(.016, .28, 14), M.steel, 0, 1.965, .06)); air.add(tail); }

  // ---- aerials: white mast with the wire to the fin, blade masts, boxes under the tail
  const mast = [.0, 3.92, 1.86]; air.add(rod(mast, [0, 4.72, 1.74], .032, white, .020, 16), mesh(rbox(.05, .05, .09, .012), M.black, 0, 4.73, 1.76), rod([0, 4.73, 1.80], [0, 5.90, 9.05], .0035, wires, .0035, 6), mesh(tube([[0, 4.70, 1.75], [-.05, 4.45, 1.62], [-.18, 4.05, 1.62], [-.22, 3.88, 1.66]], .0035, 20, false, 5), wires), rod([0, 3.82, 5.42], [0, 4.36, 5.62], .022, white, .012, 14), mesh(rbox(.05, .03, .16, .01), white, 0, 3.845, 5.42), rod([0, 4.33, 5.61], [0, 5.55, 8.67], .003, wires, .003, 6));
  for (const [z, l, w] of [[5.0, .34, .22], [6.35, .30, .20], [7.35, .24, .17]]) air.add(mesh(rbox(w, .10, l, .03), white, 0, bot(z) - .03, z, -.10)); air.add(rod([.30, bot(4.2) + .02, 4.2], [.30, bot(4.2) - .26, 4.32], .010, white, .006), mesh(tube([[-.25, 1.55, 2.7], [-.25, 1.40, 2.72], [-.25, 1.38, 2.95], [-.25, 1.52, 3.05]], .010, 24), M.steel));
  // boarding step under the passenger door
  air.add(rod([-.70, 1.66, 4.62], [-.98, 1.36, 4.62], .014, M.steel), rod([-.66, 1.64, 4.96], [-.94, 1.36, 4.96], .014, M.steel), mesh(rbox(.10, .02, .40, .006), M.steel, -.98, 1.355, 4.79));
  return { flaps, slats, ail, tabs, rudder, elev, tail };
}
