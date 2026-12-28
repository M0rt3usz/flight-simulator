// Shared geometry, material and canvas helpers. Units are metres: nose -Z, right wing +X, up +Y, firewall z=0, ground y=0.
const { PI, sin, cos, abs, min, max, sign, sqrt, pow, hypot } = Math;
const clamp = (v, a = 0, b = 1) => min(b, max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// Monotone cubic through [x, y] points, so lofts never bulge between stations.
function curve(pts) {
  const n = pts.length, d = [], m = [];
  for (let i = 0; i < n - 1; i++) d[i] = (pts[i + 1][1] - pts[i][1]) / (pts[i + 1][0] - pts[i][0]);
  for (let i = 0; i < n; i++) m[i] = i == 0 ? d[0] : i == n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]);
  return x => {
    x = clamp(x, pts[0][0], pts[n - 1][0]);
    let i = 0; while (i < n - 2 && x > pts[i + 1][0]) i++;
    const h = pts[i + 1][0] - pts[i][0], t = (x - pts[i][0]) / h, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * pts[i][1] + (t3 - 2 * t2 + t) * h * m[i] + (3 * t2 - 2 * t3) * pts[i + 1][1] + (t3 - t2) * h * m[i + 1];
  };
}

// Parametric surface f(u,v) -> [x,y,z], front face along dU x dV. uvf(x,y,z,u,v), optional second set uv1f.
function surf(f, nu, nv, { flip = false, uvf, uv1f } = {}) {
  const P = [], N = [], U = [], U1 = [], I = [], e = 1e-3;
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
    const u = i / nu, v = j / nv, p = f(u, v), uc = clamp(u, e, 1 - e), vc = clamp(v, e, 1 - e);
    const a = V(...f(uc + e, vc)).sub(V(...f(uc - e, vc))), b = V(...f(uc, vc + e)).sub(V(...f(uc, vc - e)));
    const n = a.cross(b).normalize(); if (flip) n.negate();
    P.push(...p); N.push(n.x, n.y, n.z);
    U.push(...(uvf ? uvf(...p, u, v) : [u, v])); if (uv1f) U1.push(...uv1f(...p, u, v));
    if (i < nu && j < nv) {
      const k = i * (nv + 1) + j, r = k + nv + 1;
      flip ? I.push(k, k + 1, r, r, k + 1, r + 1) : I.push(k, r, k + 1, r, r + 1, k + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  if (uv1f) g.setAttribute('uv1', new THREE.Float32BufferAttribute(U1, 2));
  g.setIndex(I);
  return g;
}

// lights that add up. In alpha they take away: 1 is no glow, less is light that fx.js spreads as bloom
const GLOW = { blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneFactor, blendEquationAlpha: THREE.ReverseSubtractEquation, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor };
const std = (color, roughness = .6, metalness = 0, o = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...o });
const M = {
  white: new THREE.MeshPhysicalMaterial({ color: 0xf4f3ee, roughness: .32, clearcoat: .7, clearcoatRoughness: .12 }),
  red: new THREE.MeshPhysicalMaterial({ color: 0x9e1b22, roughness: .35, clearcoat: .7, clearcoatRoughness: .12 }),
  alu: std(0xb9bdc2, .38, .9), chrome: std(0xe8eaec, .08, 1), steel: std(0x7d8288, .45, .85), darkSteel: std(0x3a3d40, .55, .7),
  rubber: std(0x17181a, .92), black: std(0x131416, .5), blackMatte: std(0x1b1c1e, .9), plastic: std(0x26282b, .62),
  exhaust: std(0x6b5a4c, .7, .6), redPlastic: std(0xc21d1d, .4), orange: std(0xd9641a, .55), ivory: std(0xe9e4d2, .5),
  cloth: std(0x7a2b26, .95), clothDark: std(0x55524b, .95), vinyl: std(0xb8a88c, .75), carpet: std(0x5b2622, 1), headliner: std(0xd9d2c1, .95),
  zinc: std(0x9aa06a, .7, .2), yellow: std(0xe7b416, .5), wood: std(0x9a6b3a, .8), glassLens: std(0xffffff, .05, 0, { transparent: true, opacity: .28 }),
  bezel: std(0x44484c, .3, .45), foam: std(0x4c6b45, .7), bungee: std(0x9d968a, .9), brass: std(0xb08d3e, .35, .9), belt: std(0x2b2a28, .85), copper: std(0xa5603a, .4, .8), engGrey: std(0x6d7276, .6, .5),
};

function mesh(g, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const o = new THREE.Mesh(g, m);
  o.position.set(x, y, z); o.rotation.set(rx, ry, rz);
  o.castShadow = o.receiveShadow = true;
  return o;
}
const group = (...kids) => { const g = new THREE.Group(); if (kids.length) g.add(...kids); return g; };
const at = (o, x, y, z, rx = 0, ry = 0, rz = 0) => { o.position.set(x, y, z); o.rotation.set(rx, ry, rz); return o; };
const cyl = (r, h, seg = 24, r2 = r) => new THREE.CylinderGeometry(r, r2, h, seg);
const cylZ = (r, h, seg = 24, r2 = r) => cyl(r, h, seg, r2).rotateX(PI / 2);   // r is the +Z end
const cylX = (r, h, seg = 24) => cyl(r, h, seg).rotateZ(PI / 2);
const ball = (r, s = 20) => new THREE.SphereGeometry(r, s, s >> 1);
const ring = (R, r, s = 32) => new THREE.TorusGeometry(R, r, 10, s);
function tube(pts, r, seg = 40, closed = false, rs = 10) {
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => Array.isArray(p) ? V(...p) : p), closed, 'centripetal'), seg, r, rs, closed);
}
function rod(a, b, r, m, r2 = r, seg = 12) {
  a = V(...a); b = V(...b);
  const o = mesh(cyl(r2, a.distanceTo(b), seg, r), m);
  o.position.copy(a).lerp(b, .5); o.quaternion.setFromUnitVectors(V(0, 1, 0), b.sub(a).normalize());
  return o;
}
// Flat webbing of width w along a path; n is the direction the strap faces.
function strap(pts, w, n, m) {
  const c = new THREE.CatmullRomCurve3(pts.map(p => V(...p)), false, 'centripetal'), N = V(...n);
  return mesh(surf((u, v) => { const p = c.getPoint(u), s = c.getTangent(u).cross(N).normalize(); return p.addScaledVector(s, (v - .5) * w).toArray(); }, 40, 2), m);
}
function rrect(w, h, r) {
  const s = new THREE.Shape(), x = w / 2, y = h / 2; r = min(r, x, y);
  s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -PI / 2, 0);
  s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, PI / 2); s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, PI / 2, PI);
  s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, PI, PI * 1.5);
  return s;
}
// Rounded box centred on the origin.
function rbox(w, h, d, r = .005, corner = r) {
  const b = min(r, d / 2.01, w / 2.01, h / 2.01), g = new THREE.ExtrudeGeometry(rrect(w - 2 * b, h - 2 * b, max(corner - b, b * .3)), { depth: d - 2 * b, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 3, curveSegments: 6 });
  return g.translate(0, 0, -d / 2 + b);
}
const extrude = (shape, d, bevel = 0) => new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: !!bevel, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 16 });
const poly = pts => new THREE.Shape(pts.map(p => new THREE.Vector2(...p)));
const lathe = (pts, seg = 48) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), seg);

function canvas(w, h, draw, { srgb = true, channel = 0 } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const ctx = c.getContext('2d'), t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8; t.channel = channel;
  t.redraw = () => { ctx.save(); draw(ctx, w, h); ctx.restore(); t.needsUpdate = true; };
  t.redraw();
  return t;
}
// Flat text plate; mpp = metres per canvas pixel.
function label(text, h, { bg = null, fg = '#f2f2ee', font = '600 44px "Arial Narrow",Arial,sans-serif', pad = 8 } = {}) {
  const lines = String(text).split('\n'), probe = document.createElement('canvas').getContext('2d'); probe.font = font;
  const w = Math.ceil(max(...lines.map(l => probe.measureText(l).width))) + pad * 2, H = 50 * lines.length + pad;
  const t = canvas(w, H, c => {
    if (bg) { c.fillStyle = bg; c.fillRect(0, 0, w, H); }
    c.fillStyle = fg; c.font = font; c.textAlign = 'center'; c.textBaseline = 'middle';
    lines.forEach((l, i) => c.fillText(l, w / 2, pad / 2 + 50 * i + 27));
  });
  const k = h * lines.length / H, m = new THREE.Mesh(new THREE.PlaneGeometry(w * k, H * k), new THREE.MeshStandardMaterial({ map: t, transparent: !bg, roughness: .7, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  m.receiveShadow = true; m.userData.plate = true;
  return m;
}
function roundPoly(c, pts, r) {
  c.beginPath();
  pts.forEach((p, i) => {
    const q = pts[(i + 1) % pts.length], o = pts[(i + pts.length - 1) % pts.length];
    if (!i) c.moveTo((o[0] + p[0]) / 2, (o[1] + p[1]) / 2);
    c.arcTo(p[0], p[1], q[0], q[1], r);
  });
  c.closePath();
}

// Interaction registry: controls register their 3D object plus an optional pose(v) that follows the state.
let parts = {};        // id -> { objs, poses }. This, lit, lamps, screens and the panel P point at the airplane being built or flown
const MODELS = {};     // airplane id -> everything main.js needs to show and move it
let lit = [];        // panel-lit materials, brightness follows the dimmer
function bind(id, obj, pose) {
  const p = parts[id] ??= { objs: [], poses: [] };
  p.objs.push(obj); if (pose) p.poses.push(pose);
  obj.userData.ctl = id; obj.userData.dyn = true;
  return obj;
}
// Photographed surfaces from tex/. _c is colour, evened out to a mean of .5 so every part keeps its own colour; _n holds the bumps in red and green and the roughness, mean .5, in blue.
// Plain grey until the picture is there, or for good if it can't be loaded.
const photo = (name, srgb) => {
  const t = canvas(1, 1, c => { c.fillStyle = srgb ? '#bcbcbc' : '#808080'; c.fillRect(0, 0, 1, 1); }, { srgb }), i = new Image(); t.wrapS = t.wrapT = THREE.RepeatWrapping;
  i.crossOrigin = 'anonymous'; i.onload = () => { t.dispose(); t.image = i; t.needsUpdate = true; }; i.src = `tex/${name}_${srgb ? 'c.webp' : 'n.jpg'}`; return t;
};
{ const C = THREE.ShaderChunk, n = 'vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;', r = 'roughnessFactor *= texelRoughness.g;'; console.assert(C.normal_fragment_maps.includes(n) && C.roughnessmap_fragment.includes(r), 'three changed its texture code');
  C.normal_fragment_maps = C.normal_fragment_maps.replace(n, n + 'mapN.z=sqrt(max(0.,1.-dot(mapN.xy,mapN.xy)));'); C.roughnessmap_fragment = C.roughnessmap_fragment.replace(r, 'roughnessFactor*=texelRoughness.b*2.;'); }
const photos = {}, upholster = (m, name, size) => {   // size: how many metres the picture shows
  const [c, n] = photos[name] ??= [1, 0].map(k => { const t = photo(name, !!k); t.repeat.set(1 / size, 1 / size); return t; });
  m.color.multiplyScalar(2); return Object.assign(m, { map: c, normalMap: n, roughnessMap: n });
};
// Fabric and vinyl surfaces: bake() gives these box-projected UVs in metres so the weave has one scale everywhere.
const grain = (size, draw) => { const t = canvas(256, 256, draw, { srgb: false }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / size, 1 / size); return t; };
const speck = (n, r) => c => { c.fillStyle = '#888'; c.fillRect(0, 0, 256, 256); for (let i = 0; i < n; i++) { const v = Math.random() * 255 | 0, x = Math.random() * 256, y = Math.random() * 256; c.fillStyle = `rgba(${v},${v},${v},.5)`; for (const a of [0, -256]) for (const b of [0, -256]) { c.beginPath(); c.arc(x + a, y + b, r * (.5 + Math.random()), 0, 7); c.fill(); } } };
const weave = c => { for (let i = 0; i < 32; i++) for (let j = 0; j < 32; j++) { const g = (i + j) % 2 ? c.createLinearGradient(i * 8, 0, i * 8 + 8, 0) : c.createLinearGradient(0, j * 8, 0, j * 8 + 8); g.addColorStop(0, '#444'); g.addColorStop(.5, '#eee'); g.addColorStop(1, '#444'); c.fillStyle = g; c.fillRect(i * 8, j * 8, 8, 8); } };
const gVinyl = grain(.06, speck(1500, 4)), gCloth = grain(.05, weave);
for (const [k, t, s] of [['vinyl', 'leather', .3], ['clothDark', 'leather', .3], ['cloth', 'linen', .27], ['headliner', 'linen', .27], ['carpet', 'carpet', .6]]) upholster(M[k], t, s);
M.belt.side = M.headliner.side = THREE.DoubleSide; Object.assign(M.belt, { bumpMap: gCloth, bumpScale: 1 });
// Every plain palette colour in one material: colour, roughness and metalness travel with the corners, so a knob of five colours is one draw call.
const PAINT = std(0xffffff, 1, 1, { vertexColors: true });
const PAINT2 = PAINT.clone(); PAINT2.side = THREE.DoubleSide;
PAINT.onBeforeCompile = PAINT2.onBeforeCompile = s => {
  s.vertexShader = 'attribute vec2 rm;varying vec2 vRm;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvRm=rm;');
  s.fragmentShader = 'varying vec2 vRm;\n' + s.fragmentShader.replace('#include <roughnessmap_fragment>', 'float roughnessFactor=vRm.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vRm.y;');
};
// What casts the shadow: bare shapes on layer 3, which only the shadow camera sees
const CAST = [THREE.FrontSide, THREE.BackSide, THREE.DoubleSide].map(side => new THREE.MeshBasicMaterial({ side }));
// All label() plates of an airplane on one sheet, so they draw together. lit ones follow the panel light
function sheet(root) {
  const W = 2048, all = []; root.traverse(o => { const m = o.material; if (o.userData.plate && !o.children.length && m.opacity == 1 && m.color.getHex() == 0xffffff && !m.alphaTest) all.push(o); });
  if (all.length < 2) return;
  let x = 0, y = 0, row = 0; const put = [], t = m => m.map.image;
  for (const o of all.sort((a, b) => t(b.material).height - t(a.material).height)) { const { width: w, height: h } = t(o.material); if (w > W) continue; if (x + w > W) { x = 0; y += row + 2; row = 0; } if (y + h > W) break; put.push([o, x, y, w, h]); x += w + 2; row = max(row, h); }
  const H = y + row > 1024 ? 2048 : y + row > 512 ? 1024 : 512, map = canvas(W, H, c => { for (const [o, x, y] of put) c.drawImage(t(o.material), x, y); }), base = { map, transparent: true, roughness: .7, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 };
  const mats = [new THREE.MeshStandardMaterial(base), new THREE.MeshStandardMaterial({ ...base, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0 })], isLit = new Set(lit), gone = new Set(); lit.push(mats[1]);
  for (const [o, x, y, w, h] of put) { const k = o.material, uv = o.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (x + uv.getX(i) * w) / W, 1 - (y + (1 - uv.getY(i)) * h) / H); o.material = mats[+isLit.has(k)]; gone.add(k); k.map.dispose(); }
  const keep = lit.filter(m => !gone.has(m)); lit.length = 0; lit.push(...keep); return mats;
}
// Merge static meshes that share a material, stopping at anything that moves.
// Materials that look the same are taken for one. Anything that glows, is lit by the panel light or lets light through may change, so it stays by itself.
function bake(root, plates = sheet(root) || [], looks = new Map()) {
  const inv = root.updateWorldMatrix(true, true) || root.matrixWorld.clone().invert(), by = new Map(), shadow = [[], [], []], grainy = new Set(Object.values(M)), isLit = new Set(lit), id = t => t ? t.uuid : '';
  const target = m => {
    if (plates.includes(m)) return m; if (m.transparent || m.polygonOffset || isLit.has(m) || !m.emissive || m.emissive.getHex() || m.alphaTest && !m.map) return null;
    if (m.type == 'MeshStandardMaterial' && !m.map && !m.bumpMap && !m.normalMap && !m.roughnessMap && m.side != THREE.BackSide) return m.side ? PAINT2 : PAINT;
    const k = [m.type, id(m.map), id(m.normalMap), id(m.bumpMap), id(m.roughnessMap), m.color.getHex(), m.roughness, m.metalness, m.clearcoat, m.clearcoatRoughness, m.side, m.alphaTest, m.bumpScale, m.normalScale.x, m.envMapIntensity, m.depthWrite].join(); if (!looks.has(k)) looks.set(k, m); return looks.get(k);
  };
  const walk = o => { for (const c of [...o.children]) {
    if (c.userData.dyn) { bake(c, plates, looks); continue; }
    walk(c); if (!c.isMesh) continue; const m = c.material, g = c.geometry;
    if (c.castShadow && !m.transparent && !isLit.has(m)) { g.boundingSphere || g.computeBoundingSphere(); if (g.boundingSphere.radius * c.matrixWorld.getMaxScaleOnAxis() > .015) shadow[m.side].push([g, c.matrixWorld.clone()]); }
    c.castShadow = false; if (c.children.length) continue;
    const to = target(m); if (!to) continue; const own = grainy.has(m) || !g.attributes.uv ? 0 : 1, k = to.uuid + own; if (!by.has(k)) by.set(k, { m: to, own, list: [] }); by.get(k).list.push(c);
  } };
  if (root.isMesh) { const m = root.material, g = root.geometry; if (root.castShadow && !m.transparent) { g.computeBoundingSphere(); if (g.boundingSphere.radius > .015) shadow[m.side].push([g, root.matrixWorld.clone()]); } root.castShadow = false; }
  walk(root);
  const v = new THREE.Vector3(), mat = new THREE.Matrix4(), nm = new THREE.Matrix3();
  const add = (g, w, P, I, N) => {   // one shape's corners in the root's own frame
    const p = g.attributes.position, n = g.attributes.normal, base = P.length / 3, k = g.index ? g.index.count : p.count, ix = i => base + (g.index ? g.index.getX(i) : i);
    mat.multiplyMatrices(inv, w); nm.getNormalMatrix(mat); const f = mat.determinant() < 0;
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(mat); P.push(v.x, v.y, v.z); if (N) { v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); N.push(v.x, v.y, v.z); } }
    for (let i = 0; i < k; i += 3) f ? I.push(ix(i), ix(i + 2), ix(i + 1)) : I.push(ix(i), ix(i + 1), ix(i + 2));
    return p.count;
  };
  const geo = (P, I, more = {}) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); for (const k in more) g.setAttribute(k, new THREE.Float32BufferAttribute(more[k], k == 'normal' || k == 'color' ? 3 : 2)); g.setIndex(I); return g; };
  for (const { m, own, list } of by.values()) {
    const P = [], N = [], I = [], U = [], K = [], R = [], tex = m.map || m.bumpMap || m.normalMap || m.roughnessMap, paint = m == PAINT || m == PAINT2; if (list.length < 2 && !paint && (own || !tex)) continue;
    for (const o of list) {
      const n = add(o.geometry, o.matrixWorld, P, I, N), q = o.material; if (paint) for (let i = 0; i < n; i++) { K.push(q.color.r, q.color.g, q.color.b); R.push(q.roughness, q.metalness); }
      if (tex && own) { const uv = o.geometry.attributes.uv; for (let i = 0; i < n; i++) U.push(uv.getX(i), uv.getY(i)); } o.removeFromParent();
    }
    if (tex && !own) for (let i = 0; i < P.length; i += 3) { const x = abs(N[i]), y = abs(N[i + 1]), z = abs(N[i + 2]); x > y && x > z ? U.push(P[i + 2], P[i + 1]) : y > z ? U.push(P[i], P[i + 2]) : U.push(P[i], P[i + 1]); }
    const o = mesh(geo(P, I, { normal: N, ...U.length && { uv: U }, ...K.length && { color: K, rm: R } }), m); o.castShadow = false; root.add(o);
  }
  shadow.forEach((l, side) => { if (!l.length) return; const P = [], I = []; for (const [g, w] of l) add(g, w, P, I); const o = new THREE.Mesh(geo(P, I), CAST[side]); o.castShadow = true; o.userData.shade = true; o.raycast = () => {}; o.layers.set(3); root.add(o); });
}
