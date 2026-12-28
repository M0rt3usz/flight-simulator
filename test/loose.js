// Finds parts of the airplane that touch nothing. Run in the page, parked with everything closed:
// await (0, eval)(await (await fetch('test/loose.js')).text())   -> { parts, loose: [[size, centre, material colour, pieces, gap in mm to the nearest part], ...] }
// A part that sits wholly inside another one is listed too, so look before fixing.
(async () => {
  const REACH = .004, T = [], v = [V(0, 0, 0), V(0, 0, 0), V(0, 0, 0)], up = []; scene.updateMatrixWorld(true);
  const root = (p, i) => { while (p[i] != i) i = p[i] = p[p[i]]; return i; };
  (function each(o) {
    if (!o.visible) return; o.children.forEach(each); if (!o.isMesh || o.userData.shade || o.material.opacity == 0) return;
    // baked meshes hold many parts: triangles that share a corner belong together
    const P = o.geometry.attributes.position, ix = o.geometry.index, n = ix ? ix.count : P.count, tri = new Float32Array(n * 3), seen = new Map(), own = [], id = [];
    for (let i = 0; i < n; i++) {
      const q = v[0].fromBufferAttribute(P, ix ? ix.getX(i) : i).applyMatrix4(o.matrixWorld), key = `${Math.round(q.x * 1e4)},${Math.round(q.y * 1e4)},${Math.round(q.z * 1e4)}`; tri.set([q.x, q.y, q.z], i * 3);
      if (!seen.has(key)) { seen.set(key, own.length); own.push(own.length); } id[i] = seen.get(key); if (i % 3) own[root(own, id[i])] = root(own, id[i - 1]);
    }
    const sets = new Map(); for (let i = 0; i < n; i += 3) { const r = root(own, id[i]); if (!sets.has(r)) sets.set(r, []); sets.get(r).push(...tri.subarray(i * 3, i * 3 + 9)); }
    for (const s of sets.values()) { const f = new Float32Array(s), b = new THREE.Box3().setFromArray(f); T.push({ o, tri: f, n: f.length / 9, b, d: b.getSize(V(0, 0, 0)).length() }); }
  })(air);
  T.sort((a, b) => a.d - b.d).forEach((t, i) => up[i] = i);
  const t = new THREE.Triangle(), q = V(0, 0, 0), s = V(0, 0, 0), near = new THREE.Box3(), tb = new THREE.Box3();
  function gap(A, B, far) {                                  // points of A against the triangles of B
    near.copy(A.b).expandByScalar(far); if (!near.intersectsBox(B.b)) return Infinity;
    const L = [], zone = B.b.clone().expandByScalar(far), step = max(.004, min(A.d, B.d) / 50); let best = Infinity;
    for (let i = 0; i < B.n; i++) { tb.setFromArray(B.tri.subarray(i * 9, i * 9 + 9)); if (tb.intersectsBox(near)) L.push(i, tb.min.x - far, tb.max.x + far, tb.min.z - far, tb.max.z + far); }
    if (L.length) for (let i = 0; i < A.n; i++) {
      tb.setFromArray(A.tri.subarray(i * 9, i * 9 + 9)); if (!tb.intersectsBox(zone)) continue;
      const a = v[0].fromArray(A.tri, i * 9), b = v[1].fromArray(A.tri, i * 9 + 3), c = v[2].fromArray(A.tri, i * 9 + 6), k = min(16, Math.ceil(max(a.distanceTo(b), b.distanceTo(c), a.distanceTo(c)) / step)) || 1;
      for (let x = 0; x <= k; x++) for (let y = 0; y <= k - x; y++) {
        q.copy(a).multiplyScalar(1 - (x + y) / k).addScaledVector(b, x / k).addScaledVector(c, y / k); if (!zone.containsPoint(q)) continue;
        for (let m = 0; m < L.length; m += 5) {
          if (q.x < L[m + 1] || q.x > L[m + 2] || q.z < L[m + 3] || q.z > L[m + 4]) continue; const j = L[m] * 9;
          t.a.fromArray(B.tri, j); t.b.fromArray(B.tri, j + 3); t.c.fromArray(B.tri, j + 6); t.closestPointToPoint(q, s); const d = s.distanceTo(q); if (d < best) { best = d; if (d < REACH) return d; }
        }
      }
    }
    return best;
  }
  const chan = new MessageChannel(), rest = () => new Promise(r => { chan.port1.onmessage = r; chan.port2.postMessage(0); }); let tick = performance.now();   // lets the page breathe, also when it is hidden
  for (let i = 0; i < T.length; i++) for (let j = i + 1; j < T.length; j++) {
    if (!T[i].b.intersectsBox(near.copy(T[j].b).expandByScalar(REACH)) || root(up, i) == root(up, j)) continue;
    if (gap(T[i], T[j], REACH) < REACH || gap(T[j], T[i], REACH) < REACH) up[root(up, i)] = root(up, j);
    if (performance.now() - tick > 200) { await rest(); tick = performance.now(); }
  }
  const sets = {}; T.forEach((o, i) => (sets[root(up, i)] ??= []).push(o));
  const mm = b => b.toArray().map(x => +x.toFixed(3)).join(' ');
  return { parts: T.length, loose: Object.values(sets).sort((a, b) => b.length - a.length).slice(1).map(g => {
    const b = new THREE.Box3(); let d = Infinity; g.forEach(o => b.union(o.b)); for (const o of g) for (const w of T) if (!g.includes(w)) d = min(d, gap(o, w, .06));
    return [mm(b.getSize(V(0, 0, 0))), mm(b.getCenter(V(0, 0, 0))), g[0].o.material.color?.getHexString(), g.length, d < 1 ? Math.round(d * 1000) : '>60'];
  }) };
})()
