// Drawing in steps, for motion blur and ambient occlusion:
//   world -> A;  A blurred along its motion -> B;  airplane on top of it in B, sharp, since the camera travels with it;  occlusion and lit air from the depths;  bloom from B;  all -> screen.
// Colours in A and B are already tone-mapped screen values, exactly what three would have drawn on the canvas. Their alpha is 1 less the glow: what a surface sends out itself, not what the sun does to it.
for (const k of ['standard', 'physical']) THREE.ShaderLib[k].fragmentShader = THREE.ShaderLib[k].fragmentShader.replace('#include <opaque_fragment>', `#include <opaque_fragment>
  #ifdef OPAQUE
  gl_FragColor.a=1.-min(1.,dot(totalEmissiveRadiance,vec3(.3,.59,.11))*.35);
  #endif`);
const Fx = (() => {
  const fx = { size, draw, cut, warm, rich: true, blur: !matchMedia('(prefers-reduced-motion: reduce)').matches };   // blur stays off for people who ask for reduced motion
  let A, B, O, D = [], was = null, wasP = null, mode = '';
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), qs = new THREE.Scene(), qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); quad.frustumCulled = false; qs.add(quad);
  const mat = (uniforms, fragmentShader) => new THREE.ShaderMaterial({ uniforms: Object.fromEntries(Object.entries(uniforms).map(([k, v]) => [k, { value: v }])), depthTest: false, depthWrite: false, toneMapped: false,
    vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 v;\n' + fragmentShader });

  const blurM = mat({ col: null, dep: null, M: new THREE.Matrix4(), k: 0, ratio: 1, solid: 0 }, `uniform sampler2D col,dep;uniform mat4 M;uniform float k,ratio,solid;
    void main(){float d=texture2D(dep,v).r;vec4 c=texture2D(col,v);gl_FragDepth=solid>.5?d:1.;gl_FragColor=c;
      if(k<=0.)return;vec4 p=M*vec4(vec3(v,d)*2.-1.,1.);if(p.w<=0.)return;
      vec2 s=(v-(p.xy/p.w*.5+.5))*k;float l=length(s*vec2(ratio,1.));if(l<.0008)return;s*=min(1.,.05/l);
      float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));vec4 a=vec4(0.);
      for(int i=0;i<12;i++){vec4 q=texture2D(col,v+s*((float(i)+j)/12.-.5));q.rgb*=q.rgb;a+=q/12.;}
      gl_FragColor=vec4(sqrt(a.rgb),a.a);}`);
  Object.assign(blurM, { depthTest: true, depthWrite: true, depthFunc: THREE.AlwaysDepth });   // hands the world's depth on, so hangars still hide the airplane

  // Occlusion is measured over a fixed share of the picture, so it works for a switch and for a hangar alike, up to 3 m.
  // In the cockpit B's depth holds only the airplane, so behind that Z() looks up the world's own, which has another near and far.
  const Z = `uniform sampler2D dep,wdep;uniform vec4 pj,pw;
    float Z(vec2 u){float d=texture2D(dep,u).r;if(d<1.)return pj.w/(d*2.-1.+pj.z);d=texture2D(wdep,u).r;return d<1.?pw.w/(d*2.-1.+pw.z):6e4;}`, zs = () => ({ dep: null, wdep: null, pj: new THREE.Vector4(), pw: new THREE.Vector4() }), V4 = () => [new THREE.Vector4(), new THREE.Vector4()];
  // It runs at half size on every second pixel exactly: a sample between two pixels rounds either way and leaves stripes.
  // The same pass lights the air: .b = sunlight on its way through both shadow maps, .a = the beams of the landing and taxi lights.
  const aoM = mat({ ...zs(), px: new THREE.Vector2(), sA: null, sB: null, mA: Light.sun.shadow.matrix, mB: Light.far.shadow.matrix, eye: new THREE.Matrix4(), sun: Light.dir, air: 0, lamp: V4(), aim: V4() }, `#include <packing>
    ${Z}uniform vec2 px;uniform sampler2D sA,sB;uniform mat4 mA,mB,eye;uniform vec3 sun;uniform float air;uniform vec4 lamp[2],aim[2];
    float lit(sampler2D m,mat4 M,vec3 p){vec3 c=(M*vec4(p,1.)).xyz;return any(greaterThan(abs(c-.5),vec3(.5)))?1.:step(c.z-.001,unpackRGBAToDepth(textureLod(m,c.xy,0.)));}
    vec2 light(float z,float j){vec3 o=eye[3].xyz,r=mat3(eye)*vec3((v*2.-1.)/pj.xy,-1.);float l=length(r),T=min(z*l,80.),s=0.,b=0.;r/=l;
      if(air>0.){for(int i=0;i<14;i++){float q=(float(i)+j)/14.;vec3 p=o+r*T*q*q;s+=lit(sA,mA,p)*lit(sB,mB,p)/14.;}
        s=(s-.35)*(1.-exp(-T*air))*.2/pow(1.36-1.2*dot(r,sun),1.5);}   // air sends light mostly onward, so the shafts show toward the sun. Near steps count as much as far ones, or a wing's shadow would drown in the haze. The sky has its haze already, so air in shadow turns darker by a part of it
      for(int k=0;k<2;k++)if(lamp[k].w>0.){vec3 L=lamp[k].xyz-o;float t=dot(L,r),d=max(length(L-r*t),.3),a=atan(-t/d),e=atan((T-t)/d);   // steps of equal angle seen from the lamp: most of them where it is bright
        for(int i=0;i<8;i++){vec3 p=r*(t+d*tan(mix(a,e,(float(i)+j)/8.)))-L;float m=length(p);b+=smoothstep(aim[k].w,mix(aim[k].w,1.,.6),dot(p/m,aim[k].xyz))*exp(-m/60.)*(e-a)/d*lamp[k].w/8.;}}
      return vec2(s,b);}
    vec3 P(vec2 u){u=(floor(u/px)+.5)*px;float n=textureLod(dep,u,0.).r*2.-1.,z=pj.w/(n+pj.z);return vec3((u*2.-1.)/pj.xy*z,-z);}
    void main(){vec2 v=(floor(gl_FragCoord.xy)*2.+.5)*px;float d=texture2D(dep,v).r;vec2 g=mod(floor(gl_FragCoord.xy),4.);float j=mod((g.x*4.+g.y)*7.+g.y*2.,16.)/16.,a=0.,far=Z(v);vec2 li=light(far,j+.03);
      if(d>=1.){gl_FragColor=vec4(1.,far,li);return;}
      vec3 p=P(v),l=p-P(v-vec2(px.x,0.)),r=P(v+vec2(px.x,0.))-p,b=p-P(v-vec2(0.,px.y)),t=P(v+vec2(0.,px.y))-p;
      vec3 n=normalize(cross(abs(l.z)<abs(r.z)?l:r,abs(b.z)<abs(t.z)?b:t));float z=-p.z,R=min(.24*z/pj.y,3.),rs=R*pj.y/z*.5;
      for(int i=0;i<16;i++){float q=(float(i)+.5+j*.5)/16.,w=(float(i)+j)*2.399963;vec3 e=P(v+vec2(cos(w)*px.x/px.y,sin(w))*q*rs)-p;float m=dot(e,e)+1e-9;
        a+=max(0.,dot(e,n)/sqrt(m)-.1)*max(0.,1.-m/(R*R));}
      gl_FragColor=vec4(mix(clamp(1.-a/16.*5.,0.,1.),1.,smoothstep(200.,500.,z)),far,li);}`);

  // bloom: glowing light only, five sizes smaller and back
  const downM = mat({ col: null, px: new THREE.Vector2(), first: 0 }, `uniform sampler2D col;uniform vec2 px;uniform float first;
    vec3 q(vec2 o){vec4 c=texture2D(col,v+o*px);return first>.5?c.rgb*c.rgb*(1.-c.a):c.rgb;}
    void main(){gl_FragColor=vec4((q(vec2(-1.,-1.))+q(vec2(1.,-1.))+q(vec2(-1.,1.))+q(vec2(1.,1.)))*.25,1.);}`);
  const upM = mat({ col: null, px: new THREE.Vector2() }, `uniform sampler2D col;uniform vec2 px;
    void main(){vec3 s=vec3(0.);for(int y=-1;y<2;y++)for(int x=-1;x<2;x++)s+=texture2D(col,v+vec2(x,y)*px).rgb*float((2-abs(x))*(2-abs(y)))/16.;gl_FragColor=vec4(s,1.);}`);
  Object.assign(upM, { transparent: true, blending: THREE.AdditiveBlending });
  const pass = (m, from, to) => { m.uniforms.col.value = from.texture; m.uniforms.px.value.set(1 / from.width, 1 / from.height); full(m, to); };

  const outM = mat({ col: null, occ: null, blo: null, ...zs(), px: new THREE.Vector2(), glow: 0 }, `uniform sampler2D col,occ,blo;${Z}uniform vec2 px;uniform float glow;
    void main(){vec3 c=texture2D(col,v).rgb;
      float z=Z(v);vec3 a=vec3(0.),s=a;for(int y=0;y<4;y++)for(int x=0;x<4;x++){vec4 q=texture2D(occ,(floor(gl_FragCoord.xy*.5)+vec2(x,y)-1.5)*px);float e=pow(abs(q.g-z)/z,2.)*40.;vec3 w=vec3(1./(1e-3+e),vec2(1./(.5+e)));a+=q.rba*w;s+=w;}   // light in the air is smoothed more loosely, or it gets stripes over flat ground
      a/=s;float lum=dot(c,vec3(.3,.59,.11));c*=mix(a.r,1.,lum*lum*.4);   // direct sun and lit screens are not ambient light
      c=1.-(1.-c*exp(min(a.g,0.)))*exp(-max(a.g,0.)*vec3(1.,.9,.72)-a.b*vec3(1.,.93,.8));if(glow>0.)c=sqrt(c*c+texture2D(blo,v).rgb*glow);
      gl_FragColor=vec4(min(c,1.),1.);}`);

  function target(w, h) {
    const t = new THREE.WebGLRenderTarget(w, h, { samples: w * h > 3e6 ? 2 : 4, depthTexture: new THREE.DepthTexture(w, h, THREE.UnsignedIntType), colorSpace: THREE.SRGBColorSpace });
    t.texture.internalFormat = 'RGBA8'; t.isXRRenderTarget = true;    // makes three tone-map into it as it would on the canvas
    return t;
  }
  function size() {
    const s = renderer.getDrawingBufferSize(new THREE.Vector2()); if (A && A.width == s.x && A.height == s.y) return;
    for (const t of [A, B, O, ...D]) { t?.depthTexture?.dispose(); t?.dispose(); }
    A = target(s.x, s.y); B = target(s.x, s.y); O = new THREE.WebGLRenderTarget(max(1, s.x >> 1), max(1, s.y >> 1), { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    D = [1, 2, 3, 4, 5].map(i => new THREE.WebGLRenderTarget(max(1, s.x >> i), max(1, s.y >> i), { type: THREE.HalfFloatType, depthBuffer: false }));
    blurM.uniforms.col.value = A.texture; blurM.uniforms.dep.value = A.depthTexture; aoM.uniforms.dep.value = B.depthTexture; outM.uniforms.col.value = B.texture; outM.uniforms.occ.value = O.texture; outM.uniforms.dep.value = B.depthTexture; aoM.uniforms.wdep.value = outM.uniforms.wdep.value = A.depthTexture; outM.uniforms.blo.value = D[0].texture;
    aoM.uniforms.px.value.set(1 / s.x, 1 / s.y); outM.uniforms.px.value.set(1 / O.width, 1 / O.height); blurM.uniforms.ratio.value = s.x / s.y; cut();
  }
  // Every shader is handed to the graphics driver at once, so it works on them side by side instead of one after another while the first picture waits
  function warm() {
    const jobs = [[scene, cam, A], ...[[blurM, B], [aoM, O], [downM, D[0]], [upM, D[0]], [outM, null]].map(([m, to]) => [qs, qc, to, m])].map(([s, c, to, m]) => { if (m) quad.material = m; renderer.setRenderTarget(to); return renderer.compileAsync(s, c); });
    renderer.setRenderTarget(null); return Promise.all(jobs);
  }
  function cut() { was = null; }                                      // the next picture has nothing to do with the last one
  function full(m, to) { renderer.setRenderTarget(to); quad.material = m; renderer.autoClear = false; renderer.render(qs, qc); }
  const close = () => C.in && !Walk.on || cam.position.distanceTo(tmpV.set(...ship.centre)) * Math.tan(cam.fov * RD / 2) < 2.9, tmpV = V(0, 0, 0);   // near enough to make out a knob: 8 m, or farther through a longer lens
  function layer(n, near, far, clear) { cam.layers.set(n); if (n && close()) cam.layers.enable(4); cam.near = near; cam.far = far; cam.updateProjectionMatrix(); renderer.autoClear = clear; renderer.render(scene, cam); }

  const eye = new THREE.Matrix4(), M = new THREE.Matrix4();
  function draw(inside, dt) {
    if (!A) return;                                                   // a hidden page has no size yet
    Light.shadows(); Mirror.draw(inside);
    const near = inside ? .4 : clamp(cam.position.length() * .05, .06, .5);
    // Where was this point of the world one frame ago? From the seat only the airplane's own movement counts, so looking around keeps the view clear.
    const now = inside ? 'in' : Free.on ? 'free' : camMode; if (now != mode || C.anim || wasP && wasP.distanceTo(P0) > 12) cut(); mode = now;
    // Standing still there is nothing to smear, so from outside world and airplane go straight into one picture
    const go = fx.blur && was && dt > 0 && FlightUI.mode == 'fly' && !FlightUI.paused && !Walk.on; blurM.uniforms.k.value = go ? min(2, .02 / dt) : 0;   // a shutter open for 1/50 s at any frame rate
    const one = !go && !inside; aoM.uniforms.wdep.value = outM.uniforms.wdep.value = (one ? B : A).depthTexture; renderer.setRenderTarget(one ? B : A); layer(0, near, 4e4, true); lens(aoM.uniforms.pw.value); eye.copy(cam.matrixWorldInverse);
    if (go) M.copy(cam.projectionMatrix).multiply(inside ? eye : was.eye).multiply(was.land).multiply(tmpM.copy(eye).multiply(land.matrixWorld).invert()).multiply(cam.projectionMatrixInverse), blurM.uniforms.M.value.copy(M);
    was ||= { eye: new THREE.Matrix4(), land: new THREE.Matrix4() }; was.eye.copy(eye); was.land.copy(land.matrixWorld); (wasP ||= V(0, 0, 0)).copy(P0);
    blurM.uniforms.solid.value = +!inside; if (!one) full(blurM, B);
    if (inside) { renderer.clearDepth(); layer(1, .03, 80, false); } else layer(1, near, 4e4, false);
    lens(aoM.uniforms.pj.value); lightAir(); full(aoM, O); outM.uniforms.pj.value.copy(aoM.uniforms.pj.value); outM.uniforms.pw.value.copy(aoM.uniforms.pw.value);
    outM.uniforms.glow.value = fx.rich ? .9 : 0; if (fx.rich) { D.forEach((t, i) => { downM.uniforms.first.value = +!i; pass(downM, i ? D[i - 1] : B, t); }); for (let i = D.length - 1; i > 0; i--) pass(upM, D[i], D[i - 1]); }
    full(outM, null);
  }
  const tmpM = new THREE.Matrix4(), lens = v => { const e = cam.projectionMatrix.elements; v.set(e[0], e[5], e[10], e[14]); };
  function lightAir() {
    const u = aoM.uniforms, { sun, far } = Light; u.eye.value.copy(cam.matrixWorld); u.sA.value = sun.shadow.map?.texture; u.sB.value = far.shadow.map?.texture;
    u.air.value = fx.rich && !night && u.sA.value && u.sB.value ? .012 * Math.exp(-max(0, camW.y) / 600) : 0;
    ['land', 'taxi'].forEach((id, i) => { const s = lamps[id]?.[0].spot, p = u.lamp.value[i], a = u.aim.value[i]; p.w = 0; if (!s) return;
      const at = s.getWorldPosition(V(0, 0, 0)), to = s.target.getWorldPosition(V(0, 0, 0)).sub(at).normalize(); p.set(...at, fx.rich ? s.intensity * 2.5e-3 : 0); a.set(...to, cos(s.angle)); });
  }
  return fx;
})();
