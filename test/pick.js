// Paste into the page console, once for each airplane: flies to every control and checks that a real pointer click at its centre reaches it.
(async () => {
  document.querySelector('#fdlg').close(); await new Promise(r => setTimeout(r, 100));   // the start menu
  const bad = [], all = CONTROLS.filter(c => has(c));
  for (const c of all) {
    if (c.id == 'pitch') continue; // shares the yoke with roll
    focusCtl(c.id); C.anim = null; place(); cam.updateMatrixWorld(); ship.air.updateMatrixWorld(true);
    const o = parts[c.id].objs[0], r = cv.getBoundingClientRect(), hits = new Set();
    o.traverse(m => { if (!m.isMesh) return; const p = new THREE.Box3().setFromObject(m).getCenter(V(0, 0, 0)); if (c.id == 'chocks') p.fromBufferAttribute(m.geometry.attributes.position, 0).applyMatrix4(m.matrixWorld); p.project(cam); hits.add(pick({ clientX: r.left + (p.x + 1) / 2 * r.width, clientY: r.top + (1 - p.y) / 2 * r.height, pointerType: 'mouse' })); });
    const before = S[c.id]; if (!hits.has(c.id)) { bad.push([c.id, ...hits]); continue; }
    act(c.id, 1, true); if (c.type != 'push' && !c.centre && S[c.id] === before) bad.push([c.id, 'no change']);
    if (/undefined|NaN/.test(fmtCtl(c))) bad.push([c.id, fmtCtl(c)]);
  }
  return { plane: ship.id, tested: all.length - 1, bad };
})()
