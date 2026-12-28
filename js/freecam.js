// Free camera: leaves the airplane and flies anywhere in the world. Near an airplane in flight it travels along with it, farther out it is on its own.
const Free = (() => {
  const KEYS = { KeyW: [0, 0, -1], KeyS: [0, 0, 1], KeyA: [-1, 0, 0], KeyD: [1, 0, 0], KeyE: [0, 1, 0], KeyQ: [0, -1, 0], ShiftLeft: [0, 0, 0], ShiftRight: [0, 0, 0] };
  const f = { on: false, pos: V(0, 0, 0), yaw: 0, pitch: 0, fov: 50, init, start, stop, update, look, zoom, aim }, down = new Set(), vel = V(0, 0, 0), to = V(0, 0, 0), was = V(0, 0, 0), e = new THREE.Euler(0, 0, 0, 'YXZ');
  function init() {
    // capture phase, as for walking: these keys must not reach the flight controls. The arrows still do, so the airplane can be flown from out here.
    addEventListener('keydown', k => {
      if (!f.on || !KEYS[k.code] || k.ctrlKey || k.metaKey || k.altKey || /INPUT|SELECT|TEXTAREA/.test(k.target.tagName) || document.querySelector('dialog[open]')) return;
      down.add(k.code); if (k.key != 'Shift') { k.preventDefault(); k.stopImmediatePropagation(); }
    }, true);
    addEventListener('keyup', k => down.delete(k.code)); addEventListener('blur', () => down.clear());
  }
  function start() {                                                 // from where the eye is now, or from behind the airplane when it is in the cockpit
    if (f.on) return; if (C.in) { setCam('chase'); C.anim = null; place(); }
    f.pos.copy(cam.position).applyQuaternion(Q).add(P0); to.set(0, 0, -1).applyQuaternion(cam.quaternion).applyQuaternion(Q); f.yaw = Math.atan2(-to.x, -to.z); f.pitch = Math.asin(clamp(to.y, -1, 1));
    Walk.stop(); f.on = true; f.fov = 50; C.anim = null; C.view = ''; vel.set(0, 0, 0); was.copy(P0); hover(null); mark('free'); show();
  }
  function stop() { if (!f.on) return; f.on = false; down.clear(); show(); }
  function show() {
    document.body.classList.toggle('free', f.on); if (!f.on) return say('');
    say(document.body.classList.contains('touch') ? 'Stick to move, drag to look, pinch to zoom' : `W A S D to move, E up, Q down, Shift faster. ${FlightUI.mode == 'fly' ? 'Arrows fly the airplane. ' : ''}V goes back.`);
  }
  function update(dt) {
    if (!f.on) return;
    f.pos.addScaledVector(to.copy(P0).sub(was), 1 - smooth(150, 400, f.pos.distanceTo(was))); was.copy(P0);
    let x = Walk.stick.x, y = 0, z = Walk.stick.y; for (const k of down) { x += KEYS[k][0]; y += KEYS[k][1]; z += KEYS[k][2]; }
    // slow and exact close to the ground or the airplane, quick over open country
    const v = clamp(min(f.pos.y - World.height(f.pos.x, f.pos.z), f.pos.distanceTo(P0)) * .9, 4, 150) * (down.has('ShiftLeft') || down.has('ShiftRight') ? 4 : 1);
    to.set(x, 0, z).applyEuler(e.set(f.pitch, f.yaw, 0)); to.y += y; if (to.length() > 1) to.normalize();
    vel.lerp(to.multiplyScalar(v), 1 - Math.exp(-dt * 6)); f.pos.addScaledVector(vel, dt); f.pos.y = max(f.pos.y, World.height(f.pos.x, f.pos.z) + .3);
  }
  function look(dx, dy) { const k = f.fov / cv.clientHeight * RD * 1.2; f.yaw += dx * k; f.pitch = clamp(f.pitch + dy * k, -1.55, 1.55); }
  function zoom(k) { f.fov = clamp(f.fov * k, 8, 90); }
  function aim() { cam.position.copy(f.pos).sub(P0).applyQuaternion(QI); cam.rotation.set(f.pitch, f.yaw, 0, 'YXZ'); cam.quaternion.premultiply(QI); return f.fov; }
  return f;
})();
