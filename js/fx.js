// Drawing in steps, for motion blur and ambient occlusion:
//   world -> A;  A blurred along its motion -> B;  airplane on top of it in B, sharp, since the camera travels with it;  occlusion from B's depth;  both -> screen.
// Colours in A and B are already tone-mapped screen values, exactly what three would have drawn on the canvas.
const Fx = (() => {
  const fx = { size, draw, cut, ao: true, blur: !matchMedia('(prefers-reduced-motion: reduce)').matches };   // blur stays off for people who ask for reduced motion
  let A, B, O, was = null, wasP = null, mode = '';
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), qs = new THREE.Scene(), qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); quad.frustumCulled = false; qs.add(quad);
  const nobody = new THREE.PerspectiveCamera(); nobody.position.y = 1e7; nobody.layers.set(1);   // sees nothing, so a render with it only refreshes the airplane's shadow
  const mat = (uniforms, fragmentShader) => new THREE.ShaderMaterial({ uniforms: Object.fromEntries(Object.entries(uniforms).map(([k, v]) => [k, { value: v }])), depthTest: false, depthWrite: false, toneMapped: false,
    vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 v;\n' + fragmentShader });

  const blurM = mat({ col: null, dep: null, M: new THREE.Matrix4(), k: 0, ratio: 1, solid: 0 }, `uniform sampler2D col,dep;uniform mat4 M;uniform float k,ratio,solid;
    void main(){float d=texture2D(dep,v).r;vec4 c=texture2D(col,v);gl_FragDepth=solid>.5?d:1.;gl_FragColor=vec4(c.rgb,1.);
      if(k<=0.)return;vec4 p=M*vec4(vec3(v,d)*2.-1.,1.);if(p.w<=0.)return;
      vec2 s=(v-(p.xy/p.w*.5+.5))*k;float l=length(s*vec2(ratio,1.));if(l<.0008)return;s*=min(1.,.05/l);
      float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));vec3 a=vec3(0.);
      for(int i=0;i<12;i++){vec3 q=texture2D(col,v+s*((float(i)+j)/12.-.5)).rgb;a+=q*q;}
      gl_FragColor.rgb=sqrt(a/12.);}`);
  Object.assign(blurM, { depthTest: true, depthWrite: true, depthFunc: THREE.AlwaysDepth });   // hands the world's depth on, so hangars still hide the airplane

  // Occlusion is measured over a fixed share of the picture, so it works for a switch and for a hangar alike, up to 3 m.
  const aoM = mat({ dep: null, pj: new THREE.Vector4(), px: new THREE.Vector2() }, `uniform sampler2D dep;uniform vec4 pj;uniform vec2 px;
    vec3 P(vec2 u){float n=texture2D(dep,u).r*2.-1.,z=pj.w/(n+pj.z);return vec3((u*2.-1.)/pj.xy*z,-z);}
    void main(){float d=texture2D(dep,v).r;if(d>=1.){gl_FragColor=vec4(1.,6e4,0.,1.);return;}
      vec3 p=P(v),l=p-P(v-vec2(px.x,0.)),r=P(v+vec2(px.x,0.))-p,b=p-P(v-vec2(0.,px.y)),t=P(v+vec2(0.,px.y))-p;
      vec3 n=normalize(cross(abs(l.z)<abs(r.z)?l:r,abs(b.z)<abs(t.z)?b:t));float z=-p.z,R=min(.24*z/pj.y,3.),rs=R*pj.y/z*.5;
      vec2 g=mod(floor(gl_FragCoord.xy),4.);float j=mod((g.x*4.+g.y)*7.+g.y*2.,16.)/16.,a=0.;
      for(int i=0;i<16;i++){float q=(float(i)+.5+j*.5)/16.,w=(float(i)+j)*2.399963;vec3 e=P(v+vec2(cos(w)*px.x/px.y,sin(w))*q*rs)-p;float m=dot(e,e)+1e-9;
        a+=max(0.,dot(e,n)/sqrt(m)-.1)*max(0.,1.-m/(R*R));}
      gl_FragColor=vec4(mix(clamp(1.-a/16.*5.,0.,1.),1.,smoothstep(200.,500.,z)),min(z,6e4),0.,1.);}`);

  const outM = mat({ col: null, occ: null, dep: null, pj: aoM.uniforms.pj.value, px: new THREE.Vector2(), on: 1 }, `uniform sampler2D col,occ,dep;uniform vec4 pj;uniform vec2 px;uniform float on;
    void main(){vec3 c=texture2D(col,v).rgb;
      float d=texture2D(dep,v).r;if(on>.5&&d<1.){float z=pj.w/(d*2.-1.+pj.z),a=0.,s=0.;for(int y=0;y<4;y++)for(int x=0;x<4;x++){vec2 q=texture2D(occ,v+(vec2(x,y)-1.5)*px).rg;float w=1./(1e-3+pow(abs(q.g-z)/z,2.)*40.);a+=q.r*w;s+=w;}
        float lum=dot(c,vec3(.3,.59,.11));c*=mix(a/s,1.,lum*lum*.4);}   // direct sun and lit screens are not ambient light
      gl_FragColor=vec4(c,1.);}`);

  function target(w, h) {
    const t = new THREE.WebGLRenderTarget(w, h, { samples: w * h > 3e6 ? 2 : 4, depthTexture: new THREE.DepthTexture(w, h, THREE.UnsignedIntType), colorSpace: THREE.SRGBColorSpace });
    t.texture.internalFormat = 'RGBA8'; t.isXRRenderTarget = true;    // makes three tone-map into it as it would on the canvas
    return t;
  }
  function size() {
    const s = renderer.getDrawingBufferSize(new THREE.Vector2()); if (A && A.width == s.x && A.height == s.y) return;
    for (const t of [A, B, O]) { t?.depthTexture?.dispose(); t?.dispose(); }
    A = target(s.x, s.y); B = target(s.x, s.y); O = new THREE.WebGLRenderTarget(max(1, s.x >> 1), max(1, s.y >> 1), { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    blurM.uniforms.col.value = A.texture; blurM.uniforms.dep.value = A.depthTexture; aoM.uniforms.dep.value = B.depthTexture; outM.uniforms.col.value = B.texture; outM.uniforms.occ.value = O.texture; outM.uniforms.dep.value = B.depthTexture;
    aoM.uniforms.px.value.set(1 / s.x, 1 / s.y); outM.uniforms.px.value.set(1 / O.width, 1 / O.height); blurM.uniforms.ratio.value = s.x / s.y; cut();
  }
  function cut() { was = null; }                                      // the next picture has nothing to do with the last one
  function full(m, to) { renderer.setRenderTarget(to); quad.material = m; renderer.autoClear = false; renderer.render(qs, qc); }
  function layer(n, near, far, clear) { cam.layers.set(n); cam.near = near; cam.far = far; cam.updateProjectionMatrix(); renderer.autoClear = clear; renderer.render(scene, cam); }

  const eye = new THREE.Matrix4(), M = new THREE.Matrix4();
  function draw(inside, dt) {
    if (!A) return;                                                   // a hidden page has no size yet
    if (renderer.shadowMap.needsUpdate) { renderer.setRenderTarget(null); renderer.autoClear = false; renderer.render(scene, nobody); }
    const near = inside ? .4 : clamp(cam.position.length() * .05, .06, .5);
    renderer.setRenderTarget(A); layer(0, near, 4e4, true);
    // Where was this point of the world one frame ago? From the seat only the airplane's own movement counts, so looking around keeps the view clear.
    const now = inside ? 'in' : camMode; eye.copy(cam.matrixWorldInverse); if (now != mode || C.anim || wasP && wasP.distanceTo(P0) > 12) cut(); mode = now;
    const go = fx.blur && was && dt > 0 && FlightUI.mode == 'fly' && !FlightUI.paused && !Walk.on; blurM.uniforms.k.value = go ? min(2, .02 / dt) : 0;   // a shutter open for 1/50 s at any frame rate
    if (go) M.copy(cam.projectionMatrix).multiply(inside ? eye : was.eye).multiply(was.land).multiply(tmpM.copy(eye).multiply(land.matrixWorld).invert()).multiply(cam.projectionMatrixInverse), blurM.uniforms.M.value.copy(M);
    was ||= { eye: new THREE.Matrix4(), land: new THREE.Matrix4() }; was.eye.copy(eye); was.land.copy(land.matrixWorld); (wasP ||= V(0, 0, 0)).copy(P0);
    blurM.uniforms.solid.value = +!inside; full(blurM, B);
    if (inside) { renderer.clearDepth(); layer(1, .03, 80, false); } else layer(1, near, 4e4, false);
    if (fx.ao) { const e = cam.projectionMatrix.elements; aoM.uniforms.pj.value.set(e[0], e[5], e[10], e[14]); full(aoM, O); }
    outM.uniforms.on.value = +fx.ao; full(outM, null);
  }
  const tmpM = new THREE.Matrix4();
  return fx;
})();
