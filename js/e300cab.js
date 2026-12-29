// Extra 300L cockpit: two seats in a row, the pilot in the rear one. Panel laid out from the drawing in the parts catalogue: x and y are metres on the board, y counted from the ground
function e300Cab({ cab, sec, half, ang, patch, sillA, top, bot, trim, trimDk, glass, H, REG }) {
  const FL = .87, G = '#2fa84a', YY = '#efc41a', RR = '#e3211c', on = () => bus('cbInst'), felt = std(0x17191b, .95, 0, { side: THREE.DoubleSide }), leather = upholster(std(0x23262b, .7), 'leather', .5), shell = std(0xd9dbd8, .4, 0, { side: THREE.DoubleSide }), boardM = std(0x2e3338, .7), cream = std(0xdfe0db, .5);
  // ---- shell: floor, bulkheads, and the welded steel tubes left in sight along both walls
  const flat = (y, z0, z1, m, off = .022) => mesh(surf((u, v) => { const z = lerp(z0, z1, u); return [lerp(-1, 1, v) * (half(z, y) - off), y, z]; }, 30, 2), m);
  const wallAt = (z, y0, y1, m) => mesh(surf((u, v) => { const y = lerp(y0, y1, v); return [lerp(-1, 1, u) * max(.01, half(z, y) - .022), y, z]; }, 12, 30), m);
  cab.add(flat(FL, .11, 2.52, std(0x4a4f55, .8, 0, { side: THREE.DoubleSide })), wallAt(.105, .80, 1.57, trimDk), wallAt(2.52, .87, 1.53, trim), flat(1.53, 2.52, 2.72, trim, .014), wallAt(2.72, 1.52, 1.915, trim), mesh(rbox(.74, .13, .11, .015), trimDk, 0, .93, .60));
  { const l = label('NO BAGGAGE  -  NO SMOKING', .013, { fg: '#222' }); at(l, 0, 1.45, 2.517, 0, PI); cab.add(l); }
  for (const s of [-1, 1]) {
    const Z = [.16, .70, 1.30, 1.92, 2.48], p = (z, y) => [s * (half(z, y) - .042), y, z];
    for (let i = 0; i < 4; i++) { cab.add(rod(p(Z[i], 1.40), p(Z[i + 1], 1.40), .011, cream), rod(p(Z[i], .92), p(Z[i + 1], .92), .011, cream), i % 2 ? rod(p(Z[i], .92), p(Z[i + 1], 1.40), .008, cream) : rod(p(Z[i], 1.40), p(Z[i + 1], .92), .008, cream)); }
    for (const z of Z) cab.add(rod(p(z, .92), p(z, 1.40), .009, cream));
  }
  // side consoles hide the ends of the wing
  const inner = (z, y) => min(.36, half(z, y) - .024);
  for (const s of [-1, 1]) cab.add(mesh(surf((u, v) => { const z = lerp(.25, 2.30, u), y = lerp(FL, 1.15, v); return [s * inner(z, y), y, z]; }, 40, 6), trim), mesh(surf((u, v) => { const z = lerp(.25, 2.30, u); return [s * lerp(inner(z, 1.15), half(z, 1.15) - .02, v), 1.15, z]; }, 40, 2), trim), mesh(surf((u, v) => { const y = lerp(FL, 1.15, v); return [s * lerp(inner(2.30, y), half(2.30, y) - .02, u), y, 2.30]; }, 2, 6), trim));
  // roll bar behind the rear pilot
  cab.add(mesh(tube([[-.24, 1.0, 2.44], [-.25, 1.35, 2.44], [-.20, 1.70, 2.44], [-.09, 1.865, 2.44], [.09, 1.865, 2.44], [.20, 1.70, 2.44], [.25, 1.35, 2.44], [.24, 1.0, 2.44]], .016, 80), cream), rod([.17, 1.76, 2.44], [.10, 1.53, 2.70], .012, cream), rod([-.17, 1.76, 2.44], [-.10, 1.53, 2.70], .012, cream));

  // ---- two moulded seats with a double lap belt, shoulder belts and the strap between the legs that holds against negative g
  const py = curve([[0, .03], [.18, 0], [.38, 0], [.50, .055], [.68, .25], [.90, .54], [1, .68]]), pz = curve([[0, -.26], [.18, -.12], [.38, .07], [.50, .16], [.68, .24], [.90, .35], [1, .39]]);
  const bucket = (x, v, d) => { const a = max(0, v - .01), b = min(1, v + .01), dy = py(b) - py(a), dz = pz(b) - pz(a), n = hypot(dy, dz), k = abs(x) ** 4 * .055 * smooth(-.04, .14, v) * smooth(1.04, .80, v) + d; return [x * lerp(.215, .19, v), py(v) + dz / n * k, pz(v) - dy / n * k]; };
  for (const [z, front] of [[1.10, true], [1.98, false]]) {
    const st = at(group(), 0, .985, z); cab.add(st);
    st.add(mesh(surf((u, v) => bucket(lerp(-1, 1, u), v, 0), 28, 50), shell), mesh(surf((u, v) => bucket(lerp(-.80, .80, u), lerp(.03, .97, v), .035 * pow(max(0, 1 - (2 * u - 1) ** 8), .5) * pow(max(0, 1 - (2 * v - 1) ** 30), .5)), 28, 50), both2(leather)));
    if (!front) st.add(mesh(rbox(.24, .15, .06, .025, .05), leather, 0, .70, .375, .32));   // none in front, the pilot looks over that seat
    for (const x of [-.12, .12]) st.add(rod([x, 0, -.10], [x, FL - .985, -.14], .010, cream), rod([x, .02, .15], [x, FL - .985, .20], .010, cream));
    for (const k of [-1, 1]) {
      st.add(strap([[k * .085, .50, .385], [k * .085, .64, .425], [k * .09, .72, .395], [k * .095, .66, .325], [k * .085, .42, .235], [k * .06, .20, .095], [k * .035, .13, .02]], .046, [0, .3, -1], M.belt));
      for (const [a, b] of [[0, 0], [.032, .02]]) st.add(strap([[k * .205, .06 + a, .12 + b], [k * .17, .10 + a, .05 + b], [k * .10, .115 + a, -.005 + b], [k * .03, .118 + a, -.015 + b]], .046, [k * .25, 1, -.2], M.belt));
    }
    st.add(strap([[0, .055, -.20], [0, .085, -.12], [0, .125, -.03]], .040, [0, 1, 0], M.belt), mesh(rbox(.075, .022, .06, .008), M.chrome, 0, .135, -.005, .2), mesh(rbox(.04, .010, .035, .004), M.redPlastic, 0, .148, -.005, .2));
    // stick and pedals, joined to the other seat's
    const sz = front ? .79 : 1.665, sk = at(group(rod([0, 0, 0], [0, .17, 0], .012, M.steel), rod([0, .17, 0], [0, .30, .035], .012, M.steel), mesh(lathe([[0, 0], [.015, 0], [.018, .02], [.0165, .05], [.019, .085], [.018, .118], [.008, .13], [0, .13]], 24), M.black, 0, .285, .032, .20), mesh(cylZ(.006, .008), M.redPlastic, 0, .385, .031, .2)), 0, FL + .01, sz); yokes.add(sk);
    cab.add(mesh(lathe([[.052, 0], [.047, .02], [.022, .05], [.013, .06]], 24), M.rubber, 0, FL, sz)); bind('roll', sk, v => { sk.rotation.z = -v * .30; }); (parts.pitch ??= { objs: [], poses: [] }).poses.push(v => { sk.rotation.x = .24 * v; });
    for (const k of [-1, 1]) { const q = front ? [k * .13, .24] : [k * .285, 1.26], p = at(group(rod([0, -.02, 0], [0, .15, -.012], .009, M.steel), mesh(rbox(.085, .095, .012, .005), M.blackMatte, 0, .16, -.008, -.35), mesh(rbox(.10, .010, .05, .004), M.alu, 0, .105, .018)), q[0], FL + .005, q[1]); for (let i = -2; i <= 2; i++) p.add(mesh(rbox(.078, .005, .004, .001), M.alu, 0, .162 + i * .016, .001 - i * .0058, -.35)); cab.add(p); bind('rudder', p, v => { p.position.z = q[1] - k * v * .06; }); }
  }
  function both2(m) { const k = m.clone(); k.side = THREE.DoubleSide; return k; }
  yokes.add(rod([0, FL - .010, .79], [0, FL - .010, 1.665], .014, M.steel)); cab.add(yokes); parts.pitch.objs = parts.roll.objs;

  // ---- front panel: only what the passenger needs
  P = at(group(), 0, 0, .87); cab.add(P);
  { const b = [[-.33, 1.44], [.33, 1.44]]; for (let i = 0; i <= 30; i++) { const x = lerp(.35, -.35, i / 30); b.push([x, 1.475 + .125 * (1 - pow(abs(x) / .36, 2.4))]); } P.add(mesh(extrude(poly(b), .006, .001).translate(0, 0, -.007), boardM));
    const hood = (z, v) => [v * (half(z, 1.47) - .016), 1.47 + (lerp(top(.70) - .022, 1.606, smooth(.69, .88, z)) - 1.47) * (1 - pow(abs(v), 2.4)), z - .87]; P.add(mesh(surf((u, v) => hood(lerp(.69, .89, u), lerp(-1, 1, v)), 16, 48), felt), mesh(tube(Array.from({ length: 41 }, (_, i) => hood(.89, lerp(-1, 1, i / 40))), .008, 80, false, 8), M.rubber)); }
  const ias = () => S.pitotCover ? 0 : max(0, live.F.ias), asi = (id, info, x, y, r) => dialNeedle(id, 'Airspeed indicator', info, x, y, r, 0, 345, 0, 240, 10, 20, [[60, 158, G], [158, 220, YY], [220, 220, RR]], 'AIRSPEED', 'KNOTS', ias);
  asi('gAsi2', 'The front seat’s airspeed indicator, on the same pitot tube.', -.075, 1.530, .0375); dialAlt('gAlt2', .075, 1.530, .0375); { const l = label('SOLO FLIGHT FROM REAR SEAT ONLY', .0085, { bg: '#c4141c', fg: '#fff' }); l.position.set(0, 1.468, .002); P.add(l); }

  for (const s of [-1, 1]) cab.add(rod([s * .30, 1.455, .864], [s * (half(.86, 1.40) - .042), 1.40, .85], .009, cream));
  // ---- rear panel: a board with cut shoulders and a narrow tray for switches and breakers
  const PF = 1.62; P = at(group(), 0, 0, PF); cab.add(P);
  const line2 = [[-.1326, 1.605], [-.326, 1.482], [-.3276, 1.405], [-.226, 1.405], [-.235, 1.372], [-.197, 1.319], [.197, 1.319], [.235, 1.372], [.226, 1.405], [.3276, 1.405], [.326, 1.482], [.1326, 1.605]];
  P.add(mesh(extrude(poly(line2), .006, .0015).translate(0, 0, -.0075), boardM), mesh(tube(Array.from({ length: 41 }, (_, i) => { const x = lerp(-.332, .332, i / 40); return [x, 1.608 - .636 * max(0, abs(x) - .1326), .012]; }), .0085, 120, false, 10), M.rubber), mesh(rbox(.36, .16, .075, .015), M.blackMatte, 0, 1.50, -.047), mesh(rbox(.24, .022, .07, .008), felt, 0, 1.600, -.040));
  for (const s of [-1, 1]) cab.add(rod([s * .315, 1.44, PF - .012], [s * (half(PF, 1.40) - .042), 1.40, PF - .02], .009, cream), rod([s * .20, 1.335, PF - .012], [s * .22, .92, 1.52], .009, cream));
  for (const [x, y] of [[-.315, 1.415], [.315, 1.415], [-.185, 1.327], [.185, 1.327], [-.125, 1.599], [.125, 1.599]]) P.add(screw(x, y));

  // two needles in one case, the left scale for one thing and the right one for another
  const duo = (id, name, info, x, y, r, ...sides) => {
    const A = (q, i, v) => (i ? 1 : -1) * lerp(160, 22, (v - q.lo) / (q.hi - q.lo));
    const g = gauge(id, name, info, x, y, r, c => { dark(c); line(c, 0, .55, .95, 3); line(c, 180, .55, .95, 3); sides.forEach((q, i) => { for (const [a, b, col] of q.arcs) a == b ? line(c, A(q, i, a), .76, 1, 10, col) : arc(c, ...[A(q, i, a), A(q, i, b)].sort((m, n) => m - n), .93, 18, col); for (let v = q.lo; v <= q.hi + 1e-6; v += q.step) { const big = !(Math.round((v - q.lo) / q.step) % 2); line(c, A(q, i, v), big ? .74 : .82, .97, big ? 7 : 4); if (big) text(c, v / (q.div || 1), ...pol(A(q, i, v), .56), 40); } text(c, q.t, i ? 62 : -62, -14, 25); text(c, q.u, i ? 62 : -62, 16, 20); }); });
    sides.forEach((q, i) => { const n = g.needle(.86, .035, i ? needleMat : orangeMat, .003 + i * .0008); let v = q.lo; live.push(dt => { v += (clamp(q.val(), q.lo - (q.hi - q.lo) * .02, q.hi * 1.02) - v) * min(1, dt * 5); n(A(q, i, v)); }); }); g.hub(); return g;
  };
  const Y1 = 1.555, Y2 = 1.4708, R = .0375, F_ = c => c * 9 / 5 + 32;
  let egt = 60, cht = 60; live.push(dt => { egt += ((S.running ? 900 + 520 * S.throttle * (1.25 - .35 * S.mixture) : 60) - egt) * min(1, dt * .5); cht += ((S.running ? 270 + 150 * S.throttle - clamp(live.F.ias, 0, 200) * .22 : F_(15)) - cht) * min(1, dt * .03); });
  asi('gAsi', 'Knots. Green 60 to 158, yellow 158 to 220 in smooth air with small stick movements, red line 220. No white arc: there are no flaps. Reads zero with the pitot cover on.', -.0944, Y1, R);
  { const c = dialCompass('gComp', 0, 1.560, -.012, -1); c.scale.setScalar(.8); P.add(c); }
  duo('gOil', 'Oil pressure and temperature', 'Left: pressure, green 55 to 90 psi, red 25 and 100. Right: temperature, green 140 to 210 °F, red 245. Pressure must show within 30 seconds of starting. It stays up upside down: the oil system has a second pick-up on top.', .0936, Y1, R, { lo: 0, hi: 120, step: 10, arcs: [[55, 90, G], [25, 55, YY], [90, 100, YY], [25, 25, RR], [100, 100, RR]], t: 'OIL', u: 'PSI', val: () => on() ? S.oilP : 0 }, { lo: 60, hi: 260, step: 20, div: 10, arcs: [[140, 210, G], [210, 245, YY], [245, 245, RR]], t: 'OIL', u: '×10 °F', val: () => on() ? F_(S.oilT) : 0 });
  duo('gEgt', 'Exhaust and cylinder temperature', 'Left: exhaust gas. Lean until it peaks, then a little richer. Right: cylinder heads, green 150 to 435 °F, red line 500.', .170, 1.530, .0265, { lo: 800, hi: 1600, step: 100, div: 100, arcs: [], t: 'EGT', u: '×100 °F', val: () => on() ? egt : 0 }, { lo: 100, hi: 500, step: 50, div: 100, arcs: [[150, 435, G], [435, 500, YY], [500, 500, RR]], t: 'CHT', u: '×100 °F', val: () => on() ? cht : 0 });
  dialAlt('gAlt', -.0944, Y2, R);
  duo('gBoost', 'Manifold pressure and fuel flow', 'Left: pressure in the intake pipe, inches of mercury. Full throttle near the ground shows about 29, cruise 23. Right: US gallons an hour, red line 35.', 0, Y2, R, { lo: 10, hi: 30, step: 2.5, arcs: [[10, 25, G], [25, 29.5, YY]], t: 'MAN', u: 'IN HG', val: () => S.boost / 25.4 }, { lo: 0, hi: 40, step: 5, arcs: [[0, 35, G], [35, 35, RR]], t: 'FUEL', u: 'GAL/H', val: () => S.running ? lerp(1.5, 22, S.power) : 0 });
  { // accelerometer: one live needle and two that stay at the highest and lowest reading
    const gx = v => -90 + v * 16.5, g = dialNeedle('gG', 'G-meter', 'How many times its weight the wings carry. The two orange needles stay at the most and the least since the last reset. Limits: ±10 with one pilot, ±8 with two.', .0936, Y2, R, gx(-10), gx(10), -10, 10, 1, 2, [[-10, -10, RR], [10, 10, RR], [8, 10, YY], [-10, -8, YY]], 'G', 'UNITS', () => live.F.g);
    const hi = g.needle(.80, .022, orangeMat, .0022), lo = g.needle(.80, .022, orangeMat, .0024); let a = 1, b = 1, was = 1; live.push(dt => { const v = clamp(live.F.g, -10.4, 10.4); if (S.gReset) a = b = v; if (abs(v - was) < 40 * dt + .3) { a = max(a, v); b = min(b, v); } was = v; hi(gx(a)); lo(gx(b)); });
    const k = group(mesh(cylZ(.0055, .012, 18), M.redPlastic, 0, 0, .006)); at(k, -R * .80, -R * .80, .006); g.add(k); bind('gReset', k, v => { k.position.z = .006 - .004 * v; });
  }
  dialTach('gTach', 'Engine speed, which the propeller lever sets: green 700 to 2,400 RPM for as long as you like, yellow to 2,700 for take-off and figures, red line 2,700. The drums count engine hours.', .188, 1.456, R, 3500, 500, [700, 2400, 2700]);
  quad('gAmp', 'Ammeter', 'Battery current. Right of centre is charging, left is discharging.', 1.530, 'AMP', '', [[0, '–60'], [.5, '0'], [1, '+60']], [], () => .5 + S.amps / 120, -.170, .0225);
  quad('gFuelL', 'Wing tank gauge', 'Both wing tanks together, 120 litres when full. For cruising only: they must be empty for aerobatics.', 1.456, 'WING', 'LITRES', [[0, '0'], [.5, '60'], [1, '120']], [[0, .03, RR]], () => on() ? (S.fuelR + live.slosh(-1, S.fuelR)) * 3.785 / 120 : -.04, -.279, .0235);
  quad('gFuelR', 'Acro and centre tank gauge', 'The tanks in the fuselage, 45 litres you can use. The small acro tank keeps feeding the engine upside down.', 1.456, 'ACRO', 'LITRES', [[0, '0'], [.5, '25'], [1, '50']], [[0, .1, RR]], () => on() ? (S.fuelL + live.slosh(1, S.fuelL)) * 3.785 / 50 : -.04, -.192, .0235);
  { // COM radio in a round-dial sized case
    const com = () => bus('cbR1') && S.vol1 > .05, g = unit(1.456, .056, (c, X, Y, k) => { win(c, X, Y, k, 0, .014, .052, .017, S.cmhz1 + '.' + String(S.ckhz1).padStart(3, '0'), 210, com()); [['VOL', -.019], ['MHz', 0], ['kHz', .019]].forEach(([s, x]) => rt(c, s, X(x), Y(-.0232), 62)); }, com, .2785, .058); rKnob('vol1', g, -.019, -.011, .0062); rKnob('cmhz1', g, 0, -.011, .0072); rKnob('ckhz1', g, .019, -.011, .0072); txt('COM', .2785, 1.4925, .0055);
  }
  ignKey(-.2356, 1.503);
  // toggle switches, warning light, breakers
  const toggle = (id, x, y, t, red) => { P.add(mesh(cylZ(.0068, .004, 6), M.alu, x, y, .001)); const k = at(group(mesh(lathe([[.0022, 0], [.0032, .010], [.0042, .018], [.003, .0205], [0, .021]], 16).rotateX(H), red ? M.redPlastic : M.alu)), x, y, .002); P.add(k); bind(id, k, v => { k.rotation.x = lerp(.42, -.42, v); }); txt(t, x, y - .024, .0046); };
  [['batt', 'MASTER', 1], ['pump', 'BOOST\nPUMP'], ['nav', 'NAV'], ['strobe', 'STROBE'], ['land', 'LANDING']].forEach(([id, t, r], i) => toggle(id, -.110 + i * .034, 1.4125, t, r));
  { const m = std(0x5c0f0c, .3, 0, { emissive: 0xff2010, emissiveIntensity: 0 }), g = at(group(mesh(ball(.0045), m), mesh(ring(.005, .0012, 24), M.chrome)), .080, 1.4125, .002); P.add(g); CTL.gLowV = { id: 'gLowV', name: 'Low voltage light', info: 'On when the battery is feeding the bus alone.', type: 'gauge' }; bind('gLowV', g); txt('LOW\nVOLT', .080, 1.398, .0046); live.push(() => { m.emissiveIntensity = S.batt && !S.alternator ? 3 : 0; }); }
  [['cbAlt', 'ALT', 40], ['cbInst', 'INSTR', 5], ['cbLand', 'LANDING', 10], ['cbNav', 'NAV', 5], ['cbStrb', 'STROBE', 5], ['cbR1', 'COM', 5]].forEach(([id, t, a], i) => { const x = -.125 + i * .05, k = group(mesh(cylZ(.0045, .009, 18), M.black, 0, 0, .0045), mesh(cylZ(.0036, .0006, 18), M.ivory, 0, 0, .0093)); k.position.set(x, 1.350, 0); P.add(mesh(cylZ(.0066, .003, 6), M.alu, x, 1.350, .001), k); bind(id, k, v => { k.position.z = .006 * (1 - v); }); txt(t + '  ' + a, x, 1.3365, .0046); });
  txt('ACROBATIC  ±10 G  1 PILOT     ±8 G  2 PILOTS     NORMAL  +6 / –3 G', 0, 1.371, .0050); { const l = label(REG, .013, { bg: '#121314', font: '700 46px "Arial Narrow",Arial' }); l.position.set(.124, 1.396, .0005); P.add(l); }

  // ---- left: throttle for both seats, below it the blue propeller and red mixture knobs. Right: trim, fuel selector, parking brake
  const plate = (s, x, y, z, h) => { const l = label(s, h, { bg: '#17191b', fg: '#f2f2ee' }); at(l, x, y, z, 0, x < 0 ? H : -H); cab.add(l); };
  for (const z of [1.0, 1.86]) {
    const l = at(group(rod([0, 0, 0], [0, .17, 0], .008, M.steel, .007), mesh(cylX(.019, .034, 28), M.black, .004, .18, 0)), -.352, 1.13, z); cab.add(l, mesh(rbox(.030, .055, .24, .010), trimDk, -.357, 1.125, z)); bind('throttle', l, v => { l.rotation.x = lerp(.55, -.55, v); });
  }
  cab.add(rod([-.357, 1.125, 1.0], [-.357, 1.125, 1.86], .007, M.steel)); plate('THROTTLE\nOPEN  <      >  CLOSE', -.341, 1.127, 1.86, .010);
  const flute = m => group(mesh(cylZ(.0135, .022, 32), m, 0, 0, .024), mesh(cylZ(.0155, .004, 32), m, 0, 0, .034), mesh(cylZ(.006, .004, 20), M.steel, 0, 0, .037));
  P.add(mesh(rbox(.118, .060, .005, .002), boardM, -.285, 1.366, -.002), mesh(rbox(.10, .014, .03, .003), trimDk, -.285, 1.398, -.018)); pull('propRpm', -.312, 1.372, v => .05 * (1 - v), flute(std(0x1d4fb0, .35)), 'PROP\nIN: HIGH RPM'); pull('mixture', -.258, 1.372, v => .05 * (1 - v), flute(M.redPlastic), 'MIXTURE\nIN: RICH');
  P.add(mesh(rbox(.075, .060, .005, .002), boardM, .285, 1.366, -.002), mesh(rbox(.06, .014, .03, .003), trimDk, .285, 1.398, -.018)); pull('pbrk', .285, 1.372, v => .035 * v, group(mesh(rbox(.05, .013, .013, .005), M.black, 0, 0, .020)), 'PARKING BRAKE\nPULL');
  { const l = at(group(rod([0, 0, 0], [0, .12, 0], .006, M.steel), mesh(ball(.014), M.ivory, 0, .125, 0)), .352, 1.13, 1.90); cab.add(l, mesh(rbox(.030, .050, .19, .010), trimDk, .357, 1.125, 1.90)); bind('trim', l, v => { l.rotation.x = .55 * v; }); plate('NOSE DOWN  -  NEUTRAL  -  NOSE UP', .341, 1.127, 1.90, .007); }
  { const g = at(group(), .345, 1.265, 1.72, 0, -H), v = group(mesh(cylZ(.011, .02), M.steel, 0, 0, .010), mesh(rbox(.018, .070, .014, .005), M.redPlastic, 0, .014, .022)); g.add(mesh(rbox(.13, .12, .012, .006), boardM, 0, 0, -.006), mesh(cylZ(.030, .003, 32), M.alu, 0, 0, .001), v); cab.add(g, rod([.345, 1.265, 1.72], [half(1.72, 1.265) - .02, 1.265, 1.72], .012, M.steel));
    bind('fuelValve', v, k => { v.rotation.z = (1 - k) * H; }); for (const [s, x, y] of [['OFF', -.045, 0], ['ACRO & CENTRE', 0, .050], ['WING', .046, 0]]) { const l = label(s, .008, { fg: '#fff' }); l.position.set(x, y, .001); g.add(l); } const l = label('FUEL', .008, { fg: '#fff' }); l.position.set(0, -.045, .001); g.add(l); }
  for (const s of [-1, 1]) { const x = s * (half(1.80, 1.385) - .034), b = at(group(mesh(ball(.021, 24), M.black), mesh(cylX(.010, .004, 20), M.steel, -s * .0195, 0, 0)), x, 1.385, 1.80); b.userData.dyn = true; cab.add(b, mesh(ring(.023, .005, 28), M.black, x - s * .004, 1.385, 1.80, 0, H)); bind('vent' + (s < 0 ? 'L' : 'R'), b, v => { b.rotation.set(0, s * .55 * v, -s * .25 * v); }); }
  const flood = new THREE.PointLight(0xff5a3a, 0, 1.3, 1.2); flood.position.set(0, 1.66, 1.98); cab.add(flood); live.push(() => { flood.intensity = night && on() ? .45 : 0; glass.color.set(night ? 0 : 0x9b9a9a); glass.opacity = night ? .1 : .26; });   // as in the AT-3, the red lamp must not colour the view
}
