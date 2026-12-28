// On foot: a person walks round the stopped airplane in world coordinates; place() hands the camera over in the airplane's frame.
const Walk = (() => {
  const EYE = 1.68, R = .28, SLOW = 1.9, RUN = 4.6, FOV = 62, DEG = Math.PI / 180;
  const w = { on: false, x: 0, z: 0, yaw: 0, pitch: 0, dist: 0, init, can, start, stop, update, look, place, move, spot, boxes };
  const down = new Set(), stick = { x: 0, y: 0 }; let api, btn, hint;

  // ---- movement, plain numbers. A solid is an upright box: centre x, z, half sizes hx, hz, turned by ry like three.js rotation.y
  function boxes(list, x, z, hdg) {                                  // an airplane's own boxes, set down in the world
    const ry = (40 - hdg) * DEG, c = Math.cos(ry), s = Math.sin(ry);
    return list.map(([x0, x1, z0, z1]) => { const u = (x0 + x1) / 2, v = (z0 + z1) / 2; return { x: x + u * c + v * s, z: z - u * s + v * c, hx: (x1 - x0) / 2, hz: (z1 - z0) / 2, ry }; });
  }
  function clear(p, solids) {                                        // pushes p out of every solid; false when squeezed between two
    for (let pass = 0; pass < 8; pass++) {
      let hit = false;
      for (const b of solids) {
        const c = Math.cos(b.ry), s = Math.sin(b.ry), dx = p.x - b.x, dz = p.z - b.z; let u = dx * c - dz * s, v = dx * s + dz * c;
        const cu = Math.min(b.hx, Math.max(-b.hx, u)), cv = Math.min(b.hz, Math.max(-b.hz, v)), d = Math.hypot(u - cu, v - cv);
        if (d >= R - 1e-6) continue;
        hit = true;
        if (d > 1e-9) { u = cu + (u - cu) / d * R; v = cv + (v - cv) / d * R; }
        else if (b.hx - Math.abs(u) < b.hz - Math.abs(v)) u = (u < 0 ? -1 : 1) * (b.hx + R); else v = (v < 0 ? -1 : 1) * (b.hz + R);
        p.x = b.x + u * c + v * s; p.z = b.z - u * s + v * c;
      }
      if (!hit) return true;
    }
    return false;
  }
  function move(p, dx, dz, solids, wet = () => false) {              // small steps, so a slow frame cannot jump through a wing
    const n = Math.ceil(Math.hypot(dx, dz) / .1); dx /= n; dz /= n;
    for (let i = 0; i < n; i++) for (const [a, b] of [[dx, dz], [dx, 0], [0, dz]]) {
      const q = { x: p.x + a, z: p.z + b }; if (clear(q, solids) && !wet(q.x, q.z)) { p.x = q.x; p.z = q.z; break; }
    }
    return p;
  }
  function spot(x, z, hdg, solids, wet = () => false) {              // front left if it is free, else the next corner
    const ry = (40 - hdg) * DEG, c = Math.cos(ry), s = Math.sin(ry), all = [[-3.6, -3.4], [3.6, -3.4], [-3.6, 6.8], [3.6, 6.8]].map(([u, v]) => ({ x: x + u * c + v * s, z: z - u * s + v * c }));
    return all.find(p => { const q = { ...p }; return clear(q, solids) && Math.hypot(q.x - p.x, q.z - p.z) < 1e-6 && !wet(p.x, p.z); }) || all[0];
  }

  // ---- page
  const wet = (x, z) => World.surface(x, z) == 'water', solids = () => [...World.solids, ...boxes(ship.solid, F.pos.x, F.pos.z, F.hdg)];
  const KEYS = { KeyW: [0, 1], ArrowUp: [0, 1], KeyS: [0, -1], ArrowDown: [0, -1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0], ShiftLeft: [0, 0], ShiftRight: [0, 0] };
  function can() { return F.onGround && F.gs < 1 && !F.crashed; }
  function init(a) {
    api = a; const touch = matchMedia('(pointer: coarse)').matches, stage = document.getElementById('stage');
    btn = document.getElementById('walkBtn'); btn.onclick = () => w.on ? api.getIn() : start();
    hint = document.createElement('section'); hint.id = 'walkHint'; hint.hidden = true; hint.setAttribute('aria-label', 'On foot');
    hint.innerHTML = `<p>${touch ? 'Stick to walk, drag to look around.' : 'W A S D or arrows to walk, Shift to run, drag to look. E gets you back in.'}</p><button>Get in</button>`;
    hint.lastChild.onclick = () => api.getIn(); stage.append(hint);
    if (touch) {
      const st = document.createElement('div'); st.id = 'walkStick'; st.setAttribute('role', 'application'); st.setAttribute('aria-label', 'Walking stick'); st.innerHTML = '<i></i>'; stage.append(st);
      const set = (x, y) => { stick.x = x; stick.y = y; st.firstChild.style.transform = `translate(${x * 38}px,${y * 38}px)`; };
      const mv = e => { const r = st.getBoundingClientRect(), x = (e.clientX - r.left - r.width / 2) / 46, y = (e.clientY - r.top - r.height / 2) / 46, l = Math.max(1, Math.hypot(x, y)); set(x / l, y / l); };
      st.onpointerdown = e => { st.setPointerCapture(e.pointerId); mv(e); }; st.onpointermove = e => { if (st.hasPointerCapture(e.pointerId)) mv(e); }; st.onpointerup = st.onpointercancel = () => set(0, 0); st.oncontextmenu = e => e.preventDefault();
    }
    // capture phase: while walking these keys must not reach the flight controls
    addEventListener('keydown', e => {
      if (!w.on || e.ctrlKey || e.metaKey || e.altKey || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName) || document.querySelector('dialog[open]')) return;
      if (KEYS[e.code]) down.add(e.code); else if (e.code == 'KeyE' && !e.repeat) api.getIn(); else return;
      e.preventDefault(); e.stopImmediatePropagation();
    }, true);
    addEventListener('keyup', e => down.delete(e.code)); addEventListener('blur', () => down.clear());
  }
  function start() {
    if (w.on || !can()) return; api.begin();
    const p = spot(F.pos.x, F.pos.z, F.hdg, solids(), wet), t = new THREE.Vector3(...ship.centre).applyQuaternion(Q).add(P0), y = World.height(p.x, p.z) + EYE;
    Object.assign(w, p, { on: true, dist: 0, yaw: Math.atan2(p.x - t.x, p.z - t.z), pitch: Math.atan2(t.y - y, Math.hypot(t.x - p.x, t.z - p.z)) }); show();
  }
  function stop() { if (!w.on) return; w.on = false; down.clear(); show(); }
  function show() { document.body.classList.toggle('walking', w.on); hint.hidden = !w.on; btn.setAttribute('aria-pressed', w.on); }
  function update(dt) {
    const ok = w.on || can(); if (btn.disabled == ok) { btn.disabled = !ok; btn.title = ok ? '' : 'Stop the airplane on the ground first'; }
    if (!w.on) return;
    let x = stick.x, f = -stick.y; for (const k of down) { x += KEYS[k][0]; f += KEYS[k][1]; }
    const l = Math.hypot(x, f); if (l < .1) return;
    // the stick runs only when pushed right to its edge
    const v = (down.has('ShiftLeft') || down.has('ShiftRight') || Math.hypot(stick.x, stick.y) > .98 ? RUN : SLOW) * Math.min(1, l) / l * dt, c = Math.cos(w.yaw), s = Math.sin(w.yaw), wx = w.x, wz = w.z;
    move(w, (x * c - f * s) * v, (-x * s - f * c) * v, solids(), wet); w.dist += Math.hypot(w.x - wx, w.z - wz);
  }
  function look(dx, dy) { const k = FOV / document.getElementById('stage').clientHeight * DEG * 1.2; w.yaw += dx * k; w.pitch = Math.min(1.4, Math.max(-1.4, w.pitch + dy * k)); }
  function place() {
    const bob = calm ? 0 : Math.sin(w.dist * 4.2) * .018;             // tied to distance, so it rests when the walker does
    cam.position.set(w.x, World.height(w.x, w.z) + EYE + bob, w.z).sub(P0).applyQuaternion(QI);
    cam.rotation.set(w.pitch, w.yaw, 0, 'YXZ'); cam.quaternion.premultiply(QI); cam.fov = FOV; cam.updateProjectionMatrix();
  }
  return w;
})();
if (typeof module != 'undefined') module.exports = Walk;
