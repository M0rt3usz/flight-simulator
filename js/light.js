// Sun and shadows. Two shadow maps share one sun: a sharp one that follows the airplane, and a wide one for buildings, trees and houses.
const SUN = V(-.60, .56, -.57).normalize();   // where the sun stands over the runway frame; the sky, both shadow maps and the light use it
{ // one filter for both maps: edges get softer with the distance to whatever casts the shadow, as they do under the real sun
  const C = THREE.ShaderChunk, n = innerWidth < 800 ? [6, 8] : [8, 12], a = C.shadowmap_pars_fragment.indexOf('float getShadow('), b = C.shadowmap_pars_fragment.indexOf('vec2 cubeToUV');
  console.assert(a > 0 && b > a, 'three changed its shadow code');
  C.shadowmap_pars_fragment = C.shadowmap_pars_fragment.slice(0, a) + `
  vec2 disc(int i,float n,float j){float r=sqrt((float(i)+.5)/n),t=float(i)*2.399963+j;return r*vec2(cos(t),sin(t));}
  // radius: how wide the edge gets, as a share of the map, for one map depth between the caster and the surface
  float getShadow(sampler2D m,vec2 size,float bias,float radius,vec4 c){
    c.xyz/=c.w;c.z+=bias;vec2 e=abs(c.xy-.5);float edge=max(e.x,e.y);if(edge>=.5||c.z<=0.)return 1.;
    float z=min(c.z,.9995),j=6.2832*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),px=1./size.x,s=min(6.*px+max(0.,c.z-.6)*radius,.05),b=0.,k=0.,l=0.;   // past the map's far end the ground is still in shadow, only softer
    for(int i=0;i<${n[0]};i++){float d=unpackRGBAToDepth(textureLod(m,c.xy+disc(i,${n[0]}.,j)*s,0.));if(d<z){b+=d;k+=1.;}}
    if(k<.5)return 1.;
    float w=clamp((c.z-b/k)*radius,1.3*px,.05);if(k>${n[0]}.-.5&&w<=s)return 0.;   // every sample blocked over a circle as wide as the soft edge: full shade
    for(int i=0;i<${n[1]};i++)l+=step(z,unpackRGBAToDepth(textureLod(m,c.xy+disc(i,${n[1]}.,j)*w,0.)));
    return mix(l/${n[1]}.,1.,smoothstep(.42,.5,edge));}
  ` + C.shadowmap_pars_fragment.slice(b);
  // the second sun gives no light of its own, it only lends its shadow to the first
  const loop = 'for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {', get = 'getDirectionalLightInfo( directionalLight, directLight );'; console.assert(C.lights_fragment_begin.includes(loop) && C.lights_fragment_begin.includes(get), 'three changed its light code');
  C.lights_fragment_begin = C.lights_fragment_begin.replace('( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap', '( directLight.visible && receiveShadow && dot( geometryNormal, directLight.direction ) > 0.0 ) ? getShadow( directionalShadowMap').replace(loop, 'for ( int i = 0; i < 1; i ++ ) {').replace(get, get + `
		#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 1
		if(receiveShadow&&dot(geometryNormal,directLight.direction)>0.)directLight.color*=getShadow(directionalShadowMap[1],directionalLightShadows[1].shadowMapSize,directionalLightShadows[1].shadowBias,directionalLightShadows[1].shadowRadius,vDirectionalShadowCoord[1]);
		#endif`);
  // a lamp that is off costs nothing
  C.lights_fragment_begin = C.lights_fragment_begin.replaceAll('RE_Direct( directLight,', 'if(directLight.visible)RE_Direct( directLight,');
  // lamps with a short reach hang in the cabin: they stop at its walls and ceiling, or they would shine through onto the wing. A reach of 4 to 5 m means the An-2's larger cabin, one just over 3 m the Extra's tall canopy. The airplane never moves in the scene, so the box stays put
  const lamp = 'getPointLightInfo( pointLight, geometryPosition, directLight );'; console.assert(C.lights_fragment_begin.includes(lamp), 'three changed its light code');
  C.lights_fragment_begin = C.lights_fragment_begin.replace(lamp, 'directLight.visible=false;if(pointLight.color!=vec3(0.)){' + lamp + 'if(pointLight.distance<5.){vec3 p=(geometryPosition-viewMatrix[3].xyz)*mat3(viewMatrix);bool big=pointLight.distance>=4.;if(abs(p.x)>(big?.94:.6)||p.y>(big?3.56+max(0.,1.45-p.z):pointLight.distance>3.?2.2:1.955))directLight.color=vec3(0.);}}');
}
const Light = (() => {
  const RES = innerWidth < 800 ? 2048 : 4096, SOFT = .0047 * 1.5;   // half the sun's width in the sky, a little exaggerated
  const sun = new THREE.DirectionalLight(0xffffff, 1), far = new THREE.DirectionalLight(0, 0), nobody = new THREE.PerspectiveCamera(); nobody.position.y = 1e7;   // sees nothing, so a render with it only refreshes a shadow
  for (const l of [sun, far]) { l.castShadow = true; l.shadow.autoUpdate = false; l.shadow.mapSize.set(RES, RES); l.layers.enableAll(); }
  sun.shadow.bias = -.0002; sun.shadow.radius = 32 * SOFT / 14;
  const at = V(0, -1e9, 0), K = new THREE.Matrix4(), inv = new THREE.Matrix4(), dir = V(0, 0, 0), drawn = V(0, 0, 0); let E = 0;
  let size = 1, mid = [0, 1, 2]; function fit(k = 1, at) { size = k; mid = k == 1 ? [0, 1, 2] : at; Object.assign(sun.shadow.camera, { left: -7 * k, right: 7 * k, top: 6 * k, bottom: -6 * k, near: 2 * k, far: 34 * k }); sun.shadow.camera.updateProjectionMatrix(); sun.shadow.normalBias = .012 * k; }   // k = 1 holds the two small airplanes
  function render(l, layer) { l.shadow.needsUpdate = renderer.shadowMap.needsUpdate = true; nobody.layers.set(layer); renderer.setRenderTarget(null); renderer.autoClear = false; renderer.render(scene, nobody); }
  // the airplane stays put and the world turns around it, so the sun turns too
  function aim() { dir.copy(SUN).applyQuaternion(QI); sun.target.position.set(...mid); sun.position.copy(dir).multiplyScalar(17.5 * size).add(sun.target.position); }
  function shadows() {
    if (renderer.shadowMap.needsUpdate) { render(sun, 3); drawn.copy(dir); }
    // the wide map covers more ground the higher the eye is, and is drawn again only when the eye has moved a quarter of the way out
    const h = camW.y - World.height(camW.x, camW.z), e = h < (E == 220 ? 60 : 40) ? 220 : h < (E == 700 ? 260 : 200) ? 700 : 2000;
    if (e != E || hypot(camW.x - at.x, camW.z - at.z) > E * .25) {
      E = e; at.set(camW.x, World.height(camW.x, camW.z), camW.z); const D = E * 1.6 + 300;
      Object.assign(far.shadow.camera, { left: -E, right: E, top: E, bottom: -E, near: 1, far: 2 * D }); far.shadow.camera.updateProjectionMatrix(); Object.assign(far.shadow, { bias: -.35 / D, normalBias: E / 900, radius: 2 * D * SOFT / (2 * E) });
      far.target.position.copy(at).sub(P0).applyQuaternion(QI); far.position.copy(dir).multiplyScalar(D).add(far.target.position); render(far, 0); K.multiplyMatrices(far.shadow.matrix, land.matrixWorld);
    }
    far.shadow.matrix.multiplyMatrices(K, inv.copy(land.matrixWorld).invert());
  }
  fit(); return { sun, far, dir, aim, fit, shadows, turned: () => dir.distanceToSquared(drawn) > 4e-6 };
})();
