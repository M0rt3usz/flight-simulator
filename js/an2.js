// Antonov An-2, built by PZL Mielec: SP-DLA in the paint of the first An-2 flight round the world, 22 July to 31 August 1997.
// Heights and stations were scaled from a three-view drawing against the 12.4 m length and 18.17 m span, colours and lettering from photographs of the
// airplane itself. Built the first time it is chosen; wings, landing gear and tail are in an2wing.js, cockpit and cabin in an2cab.js.
function buildAn2() {
  air = group(); parts = {}; lit = [needleMat, orangeMat]; lamps = {}; screens = []; live.list = []; yokes = group();
  const cab = group(), H = PI / 2, WY = 2.44, BLUE = '#1257a6', RED = '#d3222b', INKY = '#15171b', REG = 'SP-DLA', END = 10.08;   // WY = propeller axis

  // ---- body: round at the engine, a box with rounded shoulders along the cabin, a narrow wedge at the rudder
  const top = curve([[-1.17, 3.105], [-1.05, 3.17], [-.6, 3.235], [0, 3.265], [.12, 3.285], [.3, 3.42], [.65, 3.70], [1.2, 3.80], [3.9, 3.85], [6, 3.83], [7.6, 3.78], [8.6, 3.74], [END, 3.70]]);
  const bot = curve([[-1.17, 1.775], [-1.05, 1.71], [-.6, 1.65], [0, 1.62], [.5, 1.555], [1.5, 1.53], [2.3, 1.525], [3.8, 1.56], [4.5, 1.62], [5.85, 1.76], [7, 1.94], [8, 2.13], [8.7, 2.29], [9.5, 2.5], [END, 2.65]]);
  const wid = curve([[-1.17, .665], [-1.05, .73], [-.6, .795], [0, .82], [.2, .845], [.65, .91], [1.4, .91], [4, .89], [5, .82], [6, .72], [7, .605], [8.45, .42], [9.5, .21], [END, .115]]);
  const mid = curve([[-1.17, WY], [0, WY], [.65, 2.52], [2, 2.65], [5, 2.7], [7, 2.85], [8.5, 3.0], [END, 3.15]]);
  const nT = curve([[-1.17, 2], [0, 2], [.2, 2.1], [.65, 3.6], [1.2, 4.5], [5, 4.3], [7, 3.2], [8.5, 2.6], [END, 2.2]]), nB = curve([[-1.17, 2], [0, 2.05], [.5, 3.6], [1.2, 6.5], [5, 6.5], [7, 4.2], [8.5, 2.8], [END, 2.2]]);
  const { sec, half, ang, patch } = hullOf({ top, bot, wid, mid, nT, nB, z0: -1.17, z1: END, uv: (s, m) => m.userData.uv ? m.userData.uv(s) : undefined });
  const Z0 = .12, Z1 = 1.87, sill = curve([[Z0, top(Z0)], [.13, 3.235], [.155, 3.12], [.19, 3.0], [.3, 2.955], [.65, 2.92], [1.45, 2.97], [Z1, 3.17]]), sillA = z => ang(z, sill(z));   // where the canopy stands on the body
  const D = { z0: 3.91, z1: 5.44, y0: 1.77, y1: 3.43 }, E = { z0: 4.39, z1: 5.20, y0: 1.86, y1: 3.29 };   // cargo door, and the passenger door inside it
  const PORT = [2.10, 2.57, 3.05, 3.52].map(z => [z, 2.845]), WR = .165, HOLES = { '-1': [...PORT, [4.73, 2.86]], 1: [...PORT, [4.12, 2.86]] };

  // ---- paint, one picture for each side of the front and of the rear half, drawn in metres
  const bandT = curve([[-1.2, 2.965], [.5, 2.93], [2, 3.0], [3.6, 3.0], [6, 3.05], [8, 3.17], [9.5, 3.38], [10.95, 3.55]]), bandB = curve([[-1.2, 2.68], [.5, 2.655], [2, 2.70], [3.6, 2.70], [6, 2.77], [8, 2.95], [9.5, 3.21], [10.95, 3.41]]);
  const belly = curve([[-1.2, 1.90], [0, 1.86], [2, 1.80], [4, 1.84], [6, 2.06], [7.5, 2.38], [9, 2.82], [10.1, 3.14], [10.95, 3.32]]);
  const paint = right => (z0, z1, y0, y1, W) => {
    const k = W / (z1 - z0), Hh = Math.round((y1 - y0) * k), X = z => right ? W - (z - z0) * k : (z - z0) * k, Y = y => Hh - (y - y0) * k;
    const map = canvas(W, Hh, c => {
      const area = (col, up, lo, a, b) => { c.fillStyle = col; c.beginPath(); for (let i = 0; i <= 80; i++) { const z = lerp(a, b, i / 80); c.lineTo(X(z), Y(up(z))); } for (let i = 80; i >= 0; i--) { const z = lerp(a, b, i / 80); c.lineTo(X(z), Y(lo(z))); } c.fill(); };
      const T = (s, z, y, h, col, font = '700', fam = '"Arial Narrow",Arial,sans-serif', sq = 1) => { c.save(); c.translate(X(z), Y(y)); c.scale(sq, 1); c.fillStyle = col; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `${font} ${h * 1.38 * k}px ${fam}`; c.fillText(s, 0, 0); c.restore(); };
      const box = (z, y, w, h, col, r = .01) => { c.fillStyle = col; c.beginPath(); c.roundRect(X(z) - w * k / 2, Y(y) - h * k / 2, w * k, h * k, r * k); c.fill(); }, oval = (z, y, a, b, col, w) => { c.beginPath(); c.ellipse(X(z), Y(y), a * k, b * k, 0, 0, 7); if (w) { c.strokeStyle = col; c.lineWidth = w * k; c.stroke(); } else { c.fillStyle = col; c.fill(); } };
      c.fillStyle = '#f3f4f2'; c.fillRect(0, 0, W, Hh);
      area('#e9ebea', () => 9, () => 1, 9.0, 10.95);
      // band, white gap and thin stripe; both stop for the registration
      for (const [a, b] of [[-1.2, 6.18], [8.42, 10.95]]) { area(BLUE, bandT, bandB, a, b); area(BLUE, z => bandB(z) - .05, z => bandB(z) - .105, a, b); }
      area(BLUE, belly, () => 1, -1.2, 10.95);
      area(INKY, () => 9, z => bandT(z) + .004, -1.2, .16); area(INKY, () => 9, () => 1, -1.2, -1.075);                                   // black top of the nose against glare, and the front ring
      const seam = (z, a, b) => { c.strokeStyle = 'rgba(50,56,64,.55)'; c.lineWidth = .005 * k; c.beginPath(); c.moveTo(X(z), Y(a)); c.lineTo(X(z), Y(b)); c.stroke(); }, rivets = (za, ya, zb, yb, d = .04) => { const n = hypot(zb - za, yb - ya) / d | 0; for (let i = 0; i <= n; i++) { const x = X(lerp(za, zb, i / n)), y = Y(lerp(ya, yb, i / n)); c.fillStyle = 'rgba(40,46,54,.33)'; c.beginPath(); c.arc(x, y, .0042 * k, 0, 7); c.fill(); c.fillStyle = 'rgba(255,255,255,.4)'; c.beginPath(); c.arc(x - .7, y - .8, .0018 * k, 0, 7); c.fill(); } };
      for (let z = -.02; z < 9.7; z += .485) { rivets(z, bot(max(z, -1)), z, top(z)); if (Math.round(z / .485) % 2 == 0) { seam(z + .02, 1.4, 3.9); rivets(z + .04, bot(max(z, -1)), z + .04, top(z)); } }
      for (const q of [.16, .36, .62, .84]) for (let z = -.02; z < 9.5; z += 1) rivets(z, lerp(bot(z), top(z), q), z + 1, lerp(bot(z + 1), top(z + 1), q));
      for (const y of [2.05, 2.6]) { c.strokeStyle = 'rgba(50,56,64,.4)'; c.lineWidth = .004 * k; c.beginPath(); c.moveTo(X(.1), Y(y)); c.lineTo(X(6), Y(y + .1)); c.stroke(); }
      { const g = c.createLinearGradient(0, Y(1.5), 0, Y(2.3)); g.addColorStop(0, 'rgba(60,52,40,.22)'); g.addColorStop(1, 'rgba(60,52,40,0)'); c.fillStyle = g; c.fillRect(0, Y(2.3), W, Hh); }   // dust and oil low down

      // lettering of the flight
      T('ROUND-THE-WORLD FLIGHT', 3.12, 3.40, .115, RED, '600', FONT, 1.02); T('22 JULY TO 31 AUGUST 1997', 3.12, 3.20, .115, RED, '600', FONT, .98);
      T('AN-2', .55, 2.80, .155, '#fff', '700', 'Arial,sans-serif'); T('PZL-MIELEC', -.68, 2.485, .062, BLUE, '700'); T('PZL-KALISZ', -.68, 2.37, .062, BLUE, '700'); T('PZL-OKĘCIE', -.68, 2.255, .062, BLUE, '700');
      T(REG, 7.30, 2.86, .43, INKY, '600', '"Arial Narrow",Arial,sans-serif', .98); T('1G178-08', 9.05, 3.50, .045, INKY, '600');
      { const z = 1.45, y = 2.835, w = (a, b) => { c.beginPath(); c.moveTo(X(z), Y(y - .012)); c.quadraticCurveTo(X(z + a * .10), Y(y + .05), X(z + a * .19), Y(y + b)); c.quadraticCurveTo(X(z + a * .10), Y(y - .02), X(z), Y(y - .035)); c.fill(); }; c.fillStyle = '#e8bd2f'; w(1, .03); w(-1, .03); oval(z, y - .008, .035, .035, '#e8bd2f'); oval(z, y - .008, .018, .018, RED); }   // pilot's wings badge
      // bird in a ring, the mark of PZL Mielec
      const bird = (z, y, r, col, ring = true) => { if (ring) oval(z, y, r, r, col, r * .13); c.fillStyle = col; c.beginPath(); const q = right ? -1 : 1, P = (a, b) => [X(z) + q * a * r * k, Y(y) - b * r * k]; c.moveTo(...P(-.92, -.10)); c.quadraticCurveTo(...P(-.40, .12), ...P(-.22, .02)); c.quadraticCurveTo(...P(-.10, .62), ...P(.52, .78)); c.quadraticCurveTo(...P(.22, .45), ...P(.20, .08)); c.quadraticCurveTo(...P(.48, .02), ...P(.86, .22)); c.quadraticCurveTo(...P(.62, -.18), ...P(.16, -.22)); c.quadraticCurveTo(...P(.02, -.62), ...P(-.42, -.82)); c.quadraticCurveTo(...P(-.22, -.50), ...P(-.26, -.20)); c.quadraticCurveTo(...P(-.55, -.18), ...P(-.92, -.10)); c.fill(); };
      bird(9.32, 5.12, .20, BLUE); T('PZL MIELEC', 9.32, 4.85, .035, BLUE);
      // flag on the rudder
      { const f = (y, h, col) => { c.fillStyle = col; const a = X(9.80), b = X(10.9); c.fillRect(min(a, b), Y(y + h / 2), abs(b - a), h * k); }; f(5.02, .17, RED); f(5.36, .022, RED); T('POLAND', 10.21, 4.83, .095, RED, '700', 'Arial,sans-serif'); }

      // stickers of the 1997 flight as they sit on this side, set as plain lettering
      const arms = (z, y, a, b) => { c.beginPath(); const w = .085, h = .22; c.moveTo(X(z) - w * k, Y(y + h / 2)); c.lineTo(X(z) + w * k, Y(y + h / 2)); c.lineTo(X(z) + w * k, Y(y - .02)); c.quadraticCurveTo(X(z) + w * k, Y(y - h * .45), X(z), Y(y - h * .6)); c.quadraticCurveTo(X(z) - w * k, Y(y - h * .45), X(z) - w * k, Y(y - .02)); c.closePath(); c.fillStyle = a; c.fill(); c.strokeStyle = b; c.lineWidth = .014 * k; c.stroke(); };
      const digital = (z, y) => { for (let i = 0; i < 7; i++) { const q = z + (right ? -1 : 1) * (i - 3) * .112; box(q, y, .104, .15, '#a8154c', 0); T('digital'[i], q, y + .005, .078, '#fff', '700', 'Arial,sans-serif'); } }, petrolot = (z, y) => { box(z + (right ? -.04 : .04), y + .05, .46, .15, '#1b2f86', 0); T('PETROLOT', z, y - .075, .078, '#e6b400', '700', 'Arial,sans-serif'); T('Fuel Services Ltd.', z, y - .175, .045, '#1b2f86', 'italic 600', 'Arial,sans-serif'); };
      const zua = (z, y) => { T('call to', z, y + .10, .055, RED, 'italic 700', 'Georgia,serif'); T('ZUA', z, y, .10, RED, '800', 'Arial,sans-serif'); T('FIRE FIGHTING', z, y - .09, .034, '#2a4d9c'); T('AGRICULTURAL SERVICES', z, y - .135, .026, '#2a4d9c'); }, bose = (z, y) => { oval(z, y, .30, .13, '#6b6f76', .008); T('BOSE', z, y + .02, .082, '#4b4f56', 'italic 900', 'Arial,sans-serif'); T('AVIATION HEADSET', z, y - .062, .024, '#6b6f76'); }, air4 = (z, y) => { T('4', z, y + .05, .09, INKY, 'italic 800', 'Arial,sans-serif'); T('AIR', z, y - .05, .08, RED, 'italic 800', 'Arial,sans-serif'); };
      arms(2.02, 2.42, '#1c62b5', '#e6b400'); T('★', 2.02, 2.43, .07, '#e6b400'); arms(2.50, 2.42, '#5573a8', '#e9ecf2'); T('✚', 2.50, 2.43, .07, '#e9ecf2'); air4(2.93, 2.42);
      if (right) {
        oval(4.60, 3.30, .17, .075, RED, .012); T('DUPONT', 4.60, 3.30, .062, RED, '800', 'Arial,sans-serif'); box(4.60, 3.13, .32, .13, '#f2c417'); T('Eurofolia', 4.60, 3.13, .055, RED, 'italic 800', 'Arial,sans-serif');
        T('AN', 5.78, 3.16, .11, '#9aa0a8', '700', 'Georgia,serif'); T('BEST', 5.42, 3.16, .11, INKY, '900', 'Georgia,serif'); bird(5.55, 3.46, .15, '#1c4fa3', false); T('EURO-PARK MIELEC', 5.55, 3.28, .030, '#1c4fa3');
        digital(7.35, 3.32); T('Autodesk', 5.35, 2.40, .13, INKY, '700', 'Georgia,serif'); box(5.83, 2.40, .15, .16, INKY, 0); T('A', 5.83, 2.40, .11, '#fff', '900', 'Georgia,serif'); petrolot(3.72, 2.32); zua(6.55, 2.38); bose(8.35, 2.62);
        for (const [z, t] of [[4.95, 'PZL'], [5.70, 'AE'], [6.02, 'LOT']]) { oval(z, bandB(z) + .14, .085, .085, '#fff', .010); T(t, z, bandB(z) + .14, .052, '#fff'); } bird(8.62, 3.45, .10, '#1c5fae', false); T('PROMLOT', 8.62, 3.34, .032, '#1c5fae'); T('WARTA', 7.42, 3.58, .10, '#1c3f94', '900', 'Arial,sans-serif', 1.2); T('DAEWOO', 4.72, 2.30, .075, '#1b2f86', '900', 'Arial,sans-serif', 1.2);
      } else {
        T('AntonAir', 5.85, 3.36, .13, '#1c4fa3', 'italic 700', 'Georgia,serif'); T('WARTA', 8.45, 3.62, .12, '#1c3f94', '900', 'Arial,sans-serif', 1.25); oval(9.05, 3.35, .22, .09, '#6b6f76', .007); T('BOSE', 9.05, 3.36, .062, '#4b4f56', 'italic 900', 'Arial,sans-serif'); T('BEST', 5.80, 3.18, .10, INKY, '900', 'Georgia,serif');
        digital(7.05, 3.40); bird(7.85, 3.42, .11, '#1c5fae', false); T('PROMLOT', 7.85, 3.29, .034, '#1c5fae'); box(8.72, 2.98, .30, .15, RED); T('welcome', 8.72, 2.98, .06, '#fff', 'italic 700', 'Georgia,serif');
        T('DAEWOO', 3.48, 2.40, .085, '#1b2f86', '900', 'Arial,sans-serif', 1.2); petrolot(5.72, 2.42); T('JEPPESEN', 6.95, 2.42, .075, '#1b2f86', '700', 'Arial,sans-serif'); T('WARTA', 4.20, 2.38, .09, '#1c3f94', '900', 'Arial,sans-serif', 1.2); zua(4.78, 2.40);
      }
      // cooling slots, inspection covers and the emergency hatch
      for (const [z, y] of [[.62, 2.2], [1.5, 2.1], [6.4, 2.2], [8.9, 3.0]]) { c.strokeStyle = 'rgba(50,56,64,.5)'; c.lineWidth = .004 * k; c.beginPath(); c.arc(X(z), Y(y), .055 * k, 0, 7); c.stroke(); }
      if (right) { c.strokeStyle = 'rgba(30,34,40,.75)'; c.lineWidth = .009 * k; c.beginPath(); c.roundRect(X(4.12) - .27 * k, Y(3.13), .54 * k, .54 * k, .07 * k); c.stroke(); T('EMERGENCY EXIT', 4.12, 3.17, .03, RED); }
      c.globalCompositeOperation = 'destination-out'; for (const [z, y] of HOLES[right ? 1 : -1]) { c.beginPath(); c.arc(X(z), Y(y), WR * k, 0, 7); c.fill(); }
    });
    const m = gloss({ map, side: THREE.DoubleSide, alphaTest: .5 }); m.userData.uv = s => (x, y, z) => { const u = (z - z0) / (z1 - z0); return [s > 0 ? 1 - u : u, (y - y0) / (y1 - y0)]; }; return m;
  };
  const gloss = o => new THREE.MeshPhysicalMaterial({ roughness: .36, clearcoat: .55, clearcoatRoughness: .18, ...o }), white = gloss({ color: 0xf3f4f2, side: THREE.DoubleSide }), blue = gloss({ color: new THREE.Color(BLUE), side: THREE.DoubleSide }), black = gloss({ color: 0x15171b, side: THREE.DoubleSide, roughness: .5 });
  const PW = innerWidth < 800 ? 1536 : 2560, skins = [false, true].map(r => { const p = paint(r); return [p(-1.2, D.z0, 1.48, 3.92, PW), p(D.z0, 10.95, 1.5, 6.05, PW)]; }), [fr, re] = [0, 1].map(i => ({ '-1': skins[0][i], 1: skins[1][i] }));
  const pane = new THREE.MeshPhysicalMaterial({ color: 0x9aa3a6, transparent: true, opacity: .26, roughness: .03, envMapIntensity: 1.5, side: THREE.DoubleSide, depthWrite: false }); live.push(() => { pane.color.set(night ? 0 : 0x9aa3a6); pane.opacity = night ? .1 : .26; });
  const dark2 = M.blackMatte.clone(); dark2.side = THREE.DoubleSide; const grey = std(0x9aa3a8, .7, 0, { side: THREE.DoubleSide }), alu2 = std(0xa9adb0, .5, .7, { side: THREE.DoubleSide });
  const lining = [1, -1].reduce((o, s) => { const z0 = 1.8, z1 = 6.1, y0 = 1.5, y1 = 3.92, W = 1024, k = W / (z1 - z0), map = canvas(W, Math.round((y1 - y0) * k), (c, w, h) => {
    c.fillStyle = '#d6c8a8'; c.fillRect(0, 0, w, h); const Y = y => h - (y - y0) * k, X = z => (z - z0) * k; c.fillStyle = '#c4b48f'; c.fillRect(0, Y(2.42), w, h);
    c.strokeStyle = 'rgba(90,76,48,.5)'; c.lineWidth = 2; for (let z = 1.87; z < 6; z += .47) { c.beginPath(); c.moveTo(X(z - .04), 0); c.lineTo(X(z - .04), h); c.stroke(); for (let y = 1.9; y < 3.6; y += .12) { c.fillStyle = 'rgba(80,66,40,.5)'; c.beginPath(); c.arc(X(z - .04), Y(y), 2.2, 0, 7); c.fill(); } } c.beginPath(); c.moveTo(0, Y(2.42)); c.lineTo(w, Y(2.42)); c.stroke();
    c.globalCompositeOperation = 'destination-out'; for (const [z, y] of HOLES[s]) { c.beginPath(); c.arc(X(z), Y(y), WR * k, 0, 7); c.fill(); } }), m = std(0xffffff, .85, 0, { map, alphaTest: .5 }); m.userData.uv = () => (x, y, z) => [(z - z0) / (z1 - z0), (y - y0) / (y1 - y0)]; o[s] = m; return o; }, {});

  // ---- skin. The cowling's side panels, the ring of cowl flaps and the doors are parts of their own
  const C0 = -.95, C1 = -.21, G1 = -.03, CA = -.50, CB = 1.0, cowls = [];
  const cowlHinge = s => { const a = sec(C0, CB), b = sec(C1, CB); return [[s * a[0], a[1], C0], [s * (b[0] - a[0]), b[1] - a[1], C1 - C0]]; };
  for (const s of [-1, 1]) {
    const F = fr[s], R = re[s], a0 = ang;
    air.add(patch(s, -1.17, C0, -H, H, 14, 60, F, 0, false, 1.6), patch(s, C0, C1, -H, CA, 14, 20, F), patch(s, C0, C1, CB, H, 14, 12, F), patch(s, G1, Z0, -H, H, 6, 60, F), patch(s, C1, G1, 1.18, H, 3, 10, F), patch(s, C1, G1, -H, -1.05, 3, 10, F));
    const liner = (o, a, b, c, d) => o.add(patch(s, a, b, c, d, 8, 30, dark2, .014, true)); liner(air, -1.12, C0, -H, H); liner(air, C0, C1, -H, CA); liner(air, C0, C1, CB, H);
    const panel = hinge(group(patch(s, C0 + .004, C1 - .004, CA + .006, CB - .006, 14, 30, F, -.002)), ...cowlHinge(s)); liner(panel.children[0], C0 + .01, C1 - .01, CA + .01, CB - .01); air.add(panel); cowls.push([panel, s]);
    for (const [z, a] of [[C0 + .06, CA + .05], [C1 - .06, CA + .05], [(C0 + C1) / 2, CA + .05]]) { const p = sec(z, a, -.004); panel.children[0].add(mesh(cylX(.014, .010, 14), M.steel, s * p[0], p[1], z, 0, 0, s * a)); }
    // cowl flaps: five hinged pieces a side, each of three leaves that overlap a little
    for (let i = 0; i < 5; i++) {
      const a = lerp(-1.05, 1.18, i / 5), b = lerp(-1.05, 1.18, (i + 1) / 5), m = (a + b) / 2, p = sec(C1, m), g = group(); for (let j = 0; j < 3; j++) g.add(patch(s, C1, G1 + .015, lerp(a, b, j / 3) + .008, lerp(a, b, (j + 1) / 3) + .004, 3, 6, F, -.004 - j % 2 * .003), patch(s, C1, G1 + .015, lerp(a, b, j / 3) + .008, lerp(a, b, (j + 1) / 3) + .004, 3, 6, alu2, .002, true));
      const f = hinge(g, [s * p[0], p[1], C1], [s * -sin(m), cos(m), 0]); air.add(f); bind('gills', f, v => { f.turn(s * (.03 + .52 * v)); });
    }
    air.add(patch(s, Z0, Z1, -H, sillA, 60, 44, F, 0, false, 0), patch(s, Z1, D.z0, -H, H, 24, 56, F));
    if (s > 0) air.add(patch(s, D.z0, END, -H, H, 60, 56, R)); else air.add(patch(s, D.z0, D.z1, -H, z => a0(z, D.y0), 12, 14, R), patch(s, D.z0, D.z1, z => a0(z, D.y1), H, 12, 20, R), patch(s, D.z1, END, -H, H, 44, 56, R));
    // round windows: glass, a rubber ring outside and a white one inside. The rear one on the left sits in the passenger door
    for (const [z, y] of HOLES[s].slice(0, s < 0 ? 4 : 5)) air.add(porthole(s, z, y));
    cab.add(patch(s, .15, Z1, -H, sillA, 30, 40, grey, .03, true, 0), patch(s, Z1, D.z0, -H, H, 12, 40, lining[s], .035, true));
    if (s > 0) cab.add(patch(s, D.z0, 6, -H, H, 14, 40, lining[s], .035, true)); else cab.add(patch(s, D.z0, D.z1, z => a0(z, D.y1), H, 8, 14, lining[s], .035, true), patch(s, D.z1, 6, -H, H, 6, 40, lining[s], .035, true));
  }
  function porthole(s, z, y) {
    const n = V(...sec(z, ang(z, y + .05))).sub(V(...sec(z, ang(z, y - .05)))).cross(V(half(z + .05, y) - half(z - .05, y), 0, .1)).normalize(); if (n.x < 0) n.negate();
    const g = at(group(mesh(new THREE.CircleGeometry(WR + .004, 40), pane, 0, 0, -.006), mesh(ring(WR + .006, .009, 40), M.rubber, 0, 0, .001), mesh(ring(WR + .012, .014, 40), M.ivory, 0, 0, -.036), mesh(new THREE.CylinderGeometry(WR + .003, WR + .003, .034, 40, 1, true).rotateX(H), std(0xe9e4d2, .5, 0, { side: THREE.BackSide }), 0, 0, -.018)), s * half(z, y), y, z); g.quaternion.setFromUnitVectors(V(0, 0, 1), V(s * n.x, n.y, n.z)); return g;
  }
  for (const [g, s] of cowls) {   // out and up, like a gull's wings, each held by a stay from the front ring
    const mir = p => V(s * p[0], p[1], p[2]), foot = mir(sec(C0 + .03, -.30, .05)), pin = mir(sec(C0 + .12, -.10, .03)).sub(g.position), stay = mesh(cyl(.007, 1, 10), M.steel), tip = V(0, 0, 0); stay.userData.dyn = true; air.add(stay);
    bind('cowl', g, v => { g.turn(s * 1.3 * v); tip.copy(pin).applyQuaternion(g.quaternion).add(g.position); stay.position.copy(foot).lerp(tip, .5); stay.scale.y = foot.distanceTo(tip); stay.quaternion.setFromUnitVectors(V(0, 1, 0), tip.clone().sub(foot).normalize()); });
  }
  // front lip and the inside of the cowling
  air.add(mesh(lathe([[.665, -1.17], [.650, -1.192], [.615, -1.203], [.575, -1.195], [.548, -1.17], [.540, -1.13], [.56, -1.02]], 72).rotateX(H), black, 0, WY, 0));
  air.add(mesh(new THREE.CircleGeometry(.80, 48), dark2, 0, WY, -.24), mesh(surf((u, v) => { const z = lerp(G1, -.24, u), a = v * 2 * PI, r = lerp(.80, .66, u); return [r * cos(a), WY + r * sin(a), z]; }, 2, 48), dark2));

  // ---- ASz-62IR: nine finned cylinders round a crankcase, the reduction gear in front, exhaust ring behind
  {
    const eg = at(group(), 0, WY, -.70); air.add(eg); const fins = []; for (let i = 0; i < 15; i++) { const y = .235 + i * .0145; fins.push([.066, y], [.092, y + .003], [.092, y + .006], [.066, y + .009]); } for (let i = 0; i < 8; i++) { const y = .455 + i * .0165; fins.push([.082, y], [.108, y + .003], [.108, y + .007], [.082, y + .010]); } fins.push([.06, .592], [0, .600]);
    const cylG = lathe(fins, 20);
    eg.add(mesh(cylZ(.255, .34, 36), M.engGrey), mesh(lathe([[.255, 0], [.25, .03], [.20, .09], [.17, .19], [.13, .26], [.10, .30], [.10, .42]], 40).rotateX(-H), M.engGrey, 0, 0, -.17), mesh(ring(.245, .012, 40), M.steel, 0, 0, -.175), mesh(ring(.60, .013, 60), M.brass, 0, 0, -.13), mesh(ring(.52, .048, 60), M.exhaust, 0, 0, .27));
    for (let i = 0; i < 9; i++) {
      const g = group(mesh(cylG, M.engGrey)); g.rotation.z = -i * PI * 2 / 9; eg.add(g);
      for (const k of [-1, 1]) g.add(rod([k * .038, .23, -.115], [k * .062, .53, -.105], .0095, M.black), mesh(rbox(.055, .06, .10, .014), M.engGrey, k * .062, .565, -.06, 0, 0, k * -.25), mesh(cylZ(.008, .02, 6), M.steel, k * .062, .565, -.115), mesh(tube([[k * .03, .60, -.13], [k * .05, .57, -.14], [k * .055, .50, -.12], [k * .075, .49, -.09]], .005, 10, false, 6), M.black));
      g.add(mesh(tube([[.05, .54, .06], [.05, .57, .16], [.02, .53, .25]], .032, 14, false, 10), M.exhaust), mesh(tube([[-.05, .52, .06], [-.06, .46, .17], [-.05, .24, .19]], .026, 14, false, 10), M.alu)); for (let j = 0; j < 2; j++) g.add(mesh(cylZ(.008, .012, 6), M.steel, -.11 + j * .22, .21, -.172));
    }
    for (let i = 0; i < 12; i++) eg.add(mesh(cylZ(.009, .012, 6), M.steel, .203 * cos(i * PI / 6), .203 * sin(i * PI / 6), -.258));
    eg.add(mesh(rbox(.10, .12, .10, .015), M.black, 0, .20, -.22), mesh(cylZ(.035, .10), M.brass, -.12, -.20, -.21));   // governor and oil sump pump on the nose case
  }
  // carburettor scoop on top, oil cooler under the chin, exhaust pipe and its small scoops on the right
  {
    const w = curve([[-1.06, .185], [-.6, .19], [-.24, .13]]), t = curve([[-1.06, 3.30], [-.8, 3.315], [-.24, 3.25]]), loop = z => a => { const C = cos(a), N = sin(a); return [w(z) * sign(C) * pow(abs(C), .45), 3.02 + (t(z) - 3.02) * pow(max(0, N), .45), z]; };
    air.add(mesh(surf((u, v) => loop(lerp(-1.06, -.24, u))(v * PI), 20, 32), black), mesh(surf((u, v) => { const p = loop(-1.05)(v * PI); return [p[0] * (1 - u), lerp(p[1], 3.2, u), -1.05 + .02 * u]; }, 2, 32), dark2), mesh(tube(Array.from({ length: 25 }, (_, i) => loop(-1.06)(i / 24 * PI)), .010, 60, false, 8), black));
    const ow = curve([[-.42, .20], [-.3, .22], [.1, .21], [.30, .13]]), ot = 1.72, ob = curve([[-.42, 1.37], [-.3, 1.335], [.08, 1.35], [.30, 1.50]]), ol = (z, k = 1) => a => { const C = cos(a), N = sin(a), c = (ot + ob(z)) / 2, h = (ot - ob(z)) / 2; return [k * ow(z) * sign(C) * pow(abs(C), .5), c + k * h * sign(N) * pow(abs(N), .5), z]; };
    air.add(mesh(surf((u, v) => ol(lerp(-.42, .30, u))(v * 2 * PI), 24, 48), blue), mesh(surf((u, v) => ol(-.42 + .05 * u, .96)(v * 2 * PI), 2, 48), dark2), mesh(rbox(.36, .26, .01, .004), M.brass, 0, 1.52, -.375), mesh(tube(Array.from({ length: 48 }, (_, i) => ol(-.42, .985)(i / 48 * 2 * PI)), .009, 96, true, 8), blue)); for (let i = 0; i < 24; i++) air.add(mesh(rbox(.002, .25, .006, .0005), M.darkSteel, -.168 + i * .0146, 1.52, -.382));
    const flap = hinge(group(mesh(rbox(.30, .008, .16, .003), blue, 0, 1.405, .20)), [0, 1.40, .12], [1, 0, 0]); air.add(flap); bind('oilCool', flap, v => { flap.turn(-.35 + .75 * v); });
    air.add(mesh(tube([[.60, 2.30, -.30], [.86, 2.30, -.10], [1.0, 2.31, .10], [1.025, 2.33, .56]], .105, 40, false, 20), alu2), mesh(tube([[1.025, 2.33, .54], [1.015, 2.325, .30]], .088, 6, false, 20), std(0x14100d, 1, 0, { side: THREE.DoubleSide })), mesh(ring(.097, .010, 32), M.exhaust, 1.025, 2.33, .56), mesh(rbox(.10, .11, .20, .03), white, .93, 2.10, .44), mesh(rbox(.07, .07, .01, .003), M.blackMatte, .93, 2.10, .337), mesh(rbox(.05, .06, .13, .02), white, .85, 2.62, -.10));
    air.add(mesh(cyl(.032, .06, 18), M.redPlastic, -.30, 1.60, .62), mesh(tube([[-.25, 1.62, .15], [-.27, 1.52, .22], [-.27, 1.47, .34]], .012, 14), M.steel));
  }
  // oil tank door on top of the nose
  {
    const f = d => (u, v) => { const p = sec(lerp(-.02, .105, u), lerp(1.12, 1.40, v)); return [-(p[0] + d * .4), p[1] + d, p[2]]; }, h = sec(.04, 1.40), oilCap = mesh(cyl(.045, .02), M.yellow, -sec(.04, 1.26)[0], sec(.04, 1.26)[1] + .006, .04, 0, 0, .3); oilCap.userData.dyn = true;
    const d = hinge(group(mesh(surf(f(.004), 8, 8), black)), [-h[0], h[1] + .004, 0], [0, 0, 1]); air.add(mesh(surf(f(.0015), 8, 8), M.blackMatte), d, oilCap); bind('oilDoor', d, v => { d.turn(-1.7 * v); oilCap.visible = v > .05; });
  }

  // ---- propeller AW-2: four black blades with yellow tips, blue hub with counterweights
  prop = at(group(), 0, WY, -1.32); propBlur = mesh(new THREE.RingGeometry(.22, 1.8, 72), new THREE.MeshBasicMaterial({ color: 0x23262a, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }), 0, WY, -1.322); propBlur.castShadow = false;
  {
    prop.add(mesh(lathe([[0, -.235], [.045, -.23], [.066, -.20], [.070, -.10], [.105, -.08], [.12, -.03], [.12, .06], [.09, .10], [.085, .28]], 40).rotateX(H), blue), mesh(cylZ(.022, .03, 6), M.steel, 0, 0, -.24));
    const btex = canvas(512, 32, (c, W, Hh) => { const X = r => (r - .1) / 1.7 * W; c.fillStyle = '#17181a'; c.fillRect(0, 0, W, Hh); c.fillStyle = '#e9b91b'; c.fillRect(X(1.62), 0, W, Hh); c.fillStyle = '#54585d'; c.fillRect(X(.28), 0, W * .42, 3); });
    const blade = bladeGeo(.1, 1.8, curve([[.1, .11], [.24, .11], [.5, .215], [.95, .255], [1.4, .235], [1.7, .185], [1.8, .07]]), curve([[.1, .11], [.24, .10], [.5, .055], [1.0, .028], [1.8, .008]]), curve([[.1, 1.05], [.4, .82], [.9, .56], [1.4, .42], [1.8, .35]]));
    for (let k = 0; k < 4; k++) { const b = mesh(blade, new THREE.MeshStandardMaterial({ map: btex, roughness: .5, metalness: .1, side: THREE.DoubleSide })); b.rotation.z = k * H; const arm = group(mesh(cyl(.072, .13, 24), M.darkSteel, 0, .165, 0), mesh(ring(.074, .010, 28), M.steel, 0, .22, 0, H), mesh(rbox(.05, .05, .15, .014), M.darkSteel, .075, .17, .02), mesh(cylZ(.036, .045, 20), M.darkSteel, .085, .17, .105)); arm.rotation.z = k * H; prop.add(b, arm); }
    bind('prop', prop); air.add(prop, propBlur);
  }

  // ---- cargo door that swings up, with the passenger door in it that opens inward
  {
    const R = re[-1], p = sec(D.z0, ang(D.z0, D.y1)), q = sec(D.z1, ang(D.z1, D.y1)), A = (z, y) => ang(z, y), g = group(), pass = group();
    const sheetOf = (o, z0, z1, y0, y1, nz, na) => o.add(patch(-1, z0, z1, z => A(z, y0), z => A(z, y1), nz, na, R, -.001), patch(-1, z0, z1, z => A(z, y0), z => A(z, y1), nz, na, lining[-1], .035, true));
    sheetOf(g, D.z0 + .004, E.z0, D.y0 + .004, D.y1 - .004, 4, 20); sheetOf(g, E.z1, D.z1 - .004, D.y0 + .004, D.y1 - .004, 3, 20); sheetOf(g, E.z0, E.z1, D.y0 + .004, E.y0, 6, 3); sheetOf(g, E.z0, E.z1, E.y1, D.y1 - .004, 6, 5); sheetOf(pass, E.z0 + .004, E.z1 - .004, E.y0 + .004, E.y1 - .004, 8, 20); pass.add(porthole(-1, 4.73, 2.86));
    const rim = (d, off) => { const out = [], P = (z, y) => { const p = sec(z, A(z, y), off); out.push([-p[0], p[1], z]); }; for (let i = 0; i < 16; i++) P(lerp(d.z0, d.z1, i / 16), d.y0); for (let i = 0; i < 16; i++) P(d.z1, lerp(d.y0, d.y1, i / 16)); for (let i = 0; i < 16; i++) P(lerp(d.z1, d.z0, i / 16), d.y1); for (let i = 0; i < 16; i++) P(d.z0, lerp(d.y1, d.y0, i / 16)); return tube(out, .006, 160, true, 6); };
    air.add(mesh(rim(D, 0), M.rubber), mesh(rim(D, .03), dark2)); g.add(mesh(rim(E, 0), M.rubber), mesh(rim(E, .03), dark2));
    const hx = half(5.05, 2.5), handle = group(mesh(cylX(.026, .03, 20), M.steel, -hx - .01, 2.45, 5.08), rod([-hx - .03, 2.45, 5.08], [-hx - .025, 2.45, 4.93], .009, M.chrome), rod([-hx + .06, 2.45, 5.08], [-hx + .06, 2.45, 4.95], .010, M.chrome)); pass.add(handle); for (const y of [2.1, 3.0]) pass.add(mesh(cyl(.012, .09, 12), M.steel, -half(E.z0, y) - .004, y, E.z0 + .004)); for (const z of [4.05, 4.67, 5.3]) g.add(mesh(cylZ(.013, .10, 12), M.steel, -half(z, D.y1) - .004, D.y1 - .004, z)); for (const z of [4.0, 5.36]) g.add(mesh(rbox(.02, .035, .09, .006), M.steel, -half(z, 1.84) - .008, 1.84, z));
    const pd = hinge(pass, [-half(E.z0, 2.6), 2.6, E.z0], [0, 1, 0]); g.add(pd); const cd = hinge(g, [-p[0], p[1], D.z0], [-(q[0] - p[0]), q[1] - p[1], D.z1 - D.z0]); air.add(cd);
    bind('cargo', cd, v => { cd.turn(-1.75 * v); }); bind('doorL', pd, v => { pd.turn(1.42 * v); }); parts.doorL.out = parts.doorL.objs; parts.cargo.out = parts.cargo.objs;
  }

  // ---- canopy: flat panes in a frame of bars, bulged out past the body so the pilots can look down
  {
    const B = [[.27, 3.56, .37], [.575, 3.545, .45], [.83, 3.60, .80], [.87, 3.62, 1.36], [.83, 3.56, Z1]], T0 = [.26, 3.815, .84], T1 = [.55, 3.785, .88], R0 = [.26, 3.90, 1.46], R1 = [.56, 3.86, 1.46], foot = z => [half(z, sill(z)), sill(z), z], F0 = [.27, 3.228, .13], cuts = [.19, .65, 1.36, Z1];
    const mir = (p, s) => [s * p[0], p[1], p[2]], bar = std(0xd4d7d8, .5, .2), side = (a, b, p, q) => (u, v) => { const lo = foot(lerp(a, b, u)); return [0, 1, 2].map(i => lerp(lo[i], lerp(p[i], q[i], u), v)); };
    const quad4 = (s, a, b, c, d, m = pane) => mesh(surf((u, v) => mir([0, 1, 2].map(i => lerp(lerp(a[i], b[i], u), lerp(d[i], c[i], u), v)), s), 2, 2, { flip: m == pane == s < 0 }), m);
    const line2 = (o, r, ...pts) => { for (let i = 1; i < pts.length; i++) o.add(rod(pts[i - 1], pts[i], r, bar, r, 8)); for (const p of pts) o.add(mesh(ball(r * 1.02, 10), bar, ...p)); };
    air.add(quad4(1, [-.27, F0[1], F0[2]], F0, B[0], [-.27, B[0][1], B[0][2]]), quad4(1, [-.27, B[0][1], B[0][2]], B[0], T0, [-.26, T0[1], T0[2]])); line2(air, .013, [0, 3.27, .125], [0, B[0][1], B[0][2]], [0, T0[1], T0[2]]); line2(air, .017, mir(B[0], -1), B[0]); line2(air, .017, mir(T0, -1), T0);
    air.add(mesh(surf((u, v) => { const x = lerp(-1, 1, v), z = lerp(.84, 1.75, u); return [x * lerp(.26, .30, u), lerp(3.815, 3.91, min(1, u * 1.5)) + .012 * (1 - x * x), z]; }, 8, 8, { flip: false }), white));
    for (const s of [-1, 1]) {
      const g = air, corner = (u, v) => { const lo = foot(lerp(.13, .19, u)); return mir([0, 1, 2].map(i => lerp(lo[i], lerp(B[0][i], B[1][i], u), v)), s); };
      g.add(mesh(surf(corner, 8, 2, { flip: s < 0 }), pane), quad4(s, B[0], B[1], T1, T0), mesh(surf((u, v) => mir([0, 1, 2].map(i => lerp(lerp(B[1][i], B[2][i], u), T1[i], v)), s), 3, 3, { flip: s < 0 }), pane), quad4(s, B[2], B[3], R1, T1), quad4(s, T0, T1, R1, R0, white), quad4(s, B[3], B[4], [.60, 3.86, Z1], R1, white));
      for (const [i, a, b] of [[1, .19, .65], [3, 1.36, Z1]]) g.add(mesh(surf((u, v) => mir(side(a, b, B[i], B[i + 1])(u, v), s), 10, 2, { flip: s < 0 }), pane));
      line2(g, .014, ...B.map(p => mir(p, s))); line2(g, .012, mir(B[0], s), mir(T0, s)); line2(g, .012, mir(B[1], s), mir(T1, s)); line2(g, .012, mir(B[2], s), mir(T1, s), mir(R1, s)); line2(g, .012, mir(T0, s), mir(T1, s)); line2(g, .014, mir(T0, s), mir(R0, s)); line2(g, .016, mir(F0, s), mir(B[0], s));
      cuts.forEach((z, i) => line2(g, .016, mir(foot(z), s), mir(B[i + 1], s))); const lowBar = (o, a, b, p, q) => { const f = side(a, b, p, q), pts = []; for (let i = 0; i <= 10; i++) pts.push(mir(f(i / 10, .36), s)); o.add(mesh(tube(pts, .012, 20, false, 8), bar)); }; lowBar(g, .19, .65, B[1], B[2]); lowBar(g, 1.36, Z1, B[3], B[4]);
      const rim = []; for (let i = 0; i <= 80; i++) { const u = i / 80, z = lerp(.122, Z1, u - .93 * sin(2 * PI * u) / (2 * PI)), p = foot(z); rim.push(mir([p[0] + .004, p[1], z], s)); } g.add(mesh(tube(rim, .016, 160, false, 8), bar));
      // side window slides back outside the rear pane
      const w = group(mesh(surf((u, v) => mir(side(.665, 1.345, B[2], B[3])(u, v), s), 8, 2, { flip: s < 0 }), pane)); lowBar(w, .665, 1.345, B[2], B[3]); const f = side(.665, 1.345, B[2], B[3]), eg = []; for (let i = 0; i <= 10; i++) eg.push(mir(f(i / 10, .025), s)); for (let i = 1; i <= 6; i++) eg.push(mir(f(1, .025 + .95 * i / 6), s)); for (let i = 1; i <= 10; i++) eg.push(mir(f(1 - i / 10, .975), s)); for (let i = 1; i < 6; i++) eg.push(mir(f(0, .975 - .95 * i / 6), s)); w.add(mesh(tube(eg, .010, 120, true, 8), alu2), mesh(rbox(.014, .035, .02, .004), M.black, s * (f(.06, .5)[0] - .010), f(.06, .5)[1], f(.06, .5)[2])); w.userData.dyn = true; cab.add(w); const id = s < 0 ? 'winL' : 'winR'; bind(id, w, v => { w.position.set(s * (.03 * min(1, v * 6) - .035 * v), .05 * v, .46 * v); });
    }
    air.add(mesh(rbox(.04, .012, .05, .004), M.black, .33, 3.262, .10), rod([.33, 3.265, .10], [.10, 3.47, .292], .005, M.black), rod([.04, 3.33, .185], [.16, 3.56, .345], .006, M.rubber), mesh(rbox(.04, .012, .05, .004), M.black, -.33, 3.262, .10), rod([-.33, 3.265, .10], [-.10, 3.47, .292], .005, M.black), rod([-.04, 3.33, .185], [-.16, 3.56, .345], .006, M.rubber));   // wipers
  }

  const W = an2Wing({ BLUE, RED, INKY, REG, gloss, white, blue, black, dark2, half, sec, top, bot, rear: re, H, END });   // js/an2wing.js
  an2Cab({ cab, half, sec, ang, patch, sill, grey, lining, Z1, H });                                                      // js/an2cab.js
  air.add(cab);

  return model('an2', {
    eye: [.38, 3.36, 1.15], fill: [0, 3.35, 1.25, 4.5], cabin: [0, 3.15, 1.95], size: 1.7, chase: [[0, 6.4, 23], [0, 2.9, 3]], centre: [0, 2.9, 3.6], yokeName: 'control columns',
    solid: [[-.95, .95, -1.33, 6], [-.6, .6, 6, 10.3], [-7.3, 7.3, 1.45, 3.75], [-2.0, 2.0, .7, 1.7], [-1.8, 1.8, -1.45, -1.2]],
    pose(p) {
      const r = p.roll, droop = 16 * smooth(0, 40, S.flapPos), out = F.onGround && F.ias < 30 ? 1 : smooth(8, 14, F.alpha);   // the slats hang out by themselves until the air pushes them in
      W.ail.R.turn(-r * (r > 0 ? 30 : 14) * RD + droop * RD); W.ail.L.turn(r * (r < 0 ? 30 : 14) * RD + droop * RD); W.tabs.ail.turn(p.trimRoll * 14 * RD); W.rudder.turn(p.rudder * 28 * RD); W.tabs.rud.turn(-p.trimYaw * 14 * RD);
      for (const e of W.elev) e.turn(-(p.pitch > 0 ? 35 : 22) * p.pitch * RD); W.tabs.elev.turn(p.trim * 14 * RD); for (const f of W.flaps) f.set(S.flapPos); W.tail.rotation.y = S.tailLock ? 0 : p.rudder * 35 * RD; for (const s of W.slats) s.position.set(0, -.055 * out, -.10 * out);
    },
    views: {
      walk: { t: 'Walk-around', in: 0, p: [-10.4, 3.4, -9.2], a: [.2, 2.7, 3.2] },
      side: { t: 'Side', in: 0, p: [-17.5, 3.2, 4.4], a: [0, 2.9, 4.4] },
      tail: { t: 'Tail', in: 0, p: [8.4, 5.6, 17], a: [0, 3.0, 4.6] },
      engine: { t: 'Engine', in: 0, p: [-3.1, 3.6, -3.4], a: [0, 2.4, -.7] },
      ahead: { t: 'Look ahead', in: 1, p: [-.385, 3.37, 1.24], a: [-.36, 3.13, .3], f: 80 },
      pilot: { t: 'Pilot seat', in: 1, p: [-.385, 3.36, 1.16], a: [-.22, 2.95, .4], f: 72 },
      copilot: { t: 'Right seat', in: 1, p: [.385, 3.36, 1.16], a: [.22, 2.95, .4], f: 72 },
      six: { t: 'Flight instruments', in: 1, p: [-.42, 3.02, 1.02], a: [-.42, 2.86, .47], f: 50 },
      radios: { t: 'Centre panel', in: 1, p: [0, 3.05, 1.0], a: [0, 2.86, .47], f: 50 },
      lower: { t: 'Pedestal', in: 1, p: [0, 3.12, 1.25], a: [0, 2.60, .62], f: 52 },
      radio: { t: 'Radios', in: 1, p: [-.36, 3.04, .84], a: [-.76, 2.72, .85], f: 50 },
      cabin: { t: 'Cabin', in: 1, p: [-.05, 3.18, 2.15], a: [0, 2.62, 4.6], f: 78 },
    },
  });
}
