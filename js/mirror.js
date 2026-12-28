// Planar reflections. The scene is drawn once more from under the surface, half size, and the surface's own shader lays that picture over it (shine() in world.js).
const Mirror = (() => {
  const { mirror } = World, eye = new THREE.PerspectiveCamera(), n = V(0, 0, 0), p = V(0, 0, 0), f = V(0, 0, 0), q = new THREE.Vector4(), clip = new THREE.Vector4(), plane = new THREE.Plane(), s = new THREE.Vector2(), bias = new THREE.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1);
  let R;
  function draw(inside) {
    const { x, y, z } = camW, apron = Fx.rich && y < 40 && max(abs(x), abs(z - 6)) < 150, lake = Fx.rich && !apron && y < 700 && World.waterD(x, z) < 400 + y * 8, level = apron ? 0 : -2;
    mirror.apron.value = +apron; mirror.lake.value = lake ? 1 - smooth(450, 700, y) : 0; if (!apron && !lake || y - level < .05) return;
    renderer.getDrawingBufferSize(s); const w = max(1, s.x >> 1), h = max(1, s.y >> 1);
    if (R?.width != w || R.height != h) { R?.dispose(); R = new THREE.WebGLRenderTarget(w, h, { colorSpace: THREE.SRGBColorSpace }); R.texture.internalFormat = 'RGBA8'; R.isXRRenderTarget = true; mirror.mir.value = R.texture; }   // tone-mapped like Fx's own pictures
    cam.updateMatrixWorld(); n.set(0, 1, 0).applyQuaternion(QI); p.copy(cam.position).addScaledVector(n, level - y);
    eye.position.copy(cam.position).addScaledVector(n, 2 * (level - y)); eye.up.set(0, 1, 0).applyQuaternion(cam.quaternion).reflect(n); eye.lookAt(cam.getWorldDirection(f).reflect(n).add(eye.position));
    Object.assign(eye, { fov: cam.fov, aspect: cam.aspect, near: .3, far: 4e4 }).updateProjectionMatrix(); eye.updateMatrixWorld(); mirror.mirM.value.copy(bias).multiply(eye.projectionMatrix).multiply(eye.matrixWorldInverse).multiply(cam.matrixWorld);
    // the near plane is laid onto the surface, so nothing below it gets into the picture (Lengyel, Oblique View Frustum Depth Projection and Clipping)
    const e = eye.projectionMatrix.elements; plane.setFromNormalAndCoplanarPoint(n, p).applyMatrix4(eye.matrixWorldInverse); clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
    q.set((sign(clip.x) + e[8]) / e[0], (sign(clip.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); clip.multiplyScalar(2 / clip.dot(q)); e[2] = clip.x; e[6] = clip.y; e[10] = clip.z + 1; e[14] = clip.w;
    eye.layers.set(0); if (!inside) eye.layers.enable(1);
    const seen = mirror.hide.map(o => o.visible); for (const o of mirror.hide) o.visible = false; sky.position.copy(eye.position);
    renderer.setRenderTarget(R); renderer.autoClear = true; renderer.render(scene, eye);
    mirror.hide.forEach((o, i) => { o.visible = seen[i]; }); sky.position.copy(cam.position);
  }
  return { draw };
})();
