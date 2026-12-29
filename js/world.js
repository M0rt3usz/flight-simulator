// Countryside, airfields, weather and night lights. main.js moves World.group around a stationary airplane.
const World = (() => {
  const SIZE = 28000, N = 280, CELL = SIZE / N, HALF = SIZE / 2, WATER = -2, g = new THREE.Group(), night0 = [], PLAIN = -9, beyond = (x, z) => max(abs(x), abs(z)) > HALF;   // past the map there is only a plain sheet
  const seeded = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };   // mulberry32: simpler generators leave a visible lattice in the ground
  const hash = (x, z) => { const s = sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
  const noise = (x, z) => { const i = Math.floor(x), j = Math.floor(z), u = smooth(0, 1, x - i), v = smooth(0, 1, z - j); return lerp(lerp(hash(i, j), hash(i + 1, j), u), lerp(hash(i, j + 1), hash(i + 1, j + 1), u), v); };
  const fbm = (x, z, o = 4) => { let s = 0, a = .5; for (let i = 0; i < o; i++) { s += a * noise(x, z); x = x * 2.03 + 17; z = z * 2.03 + 9; a *= .5; } return s; };

  const fields = [{ name: 'Larkfield', x: 0, z: -120, elev: 0, hdg: 130, length: 1000, width: 23, nums: ['13', '31'] }, { name: 'Brackenhill', x: 6200, z: -6400, elev: 85, hdg: 70, length: 760, width: 18, nums: ['07', '25'] }];
  const towns = [{ name: 'Larkfield', x: 1900, z: 1500, n: 150, r: 420 }, { name: 'Osmere', x: -4300, z: 5000, n: 210, r: 520 }, { name: 'Harrow Mill', x: 2600, z: -4700, n: 120, r: 380 }, { name: 'Thornby', x: -6900, z: -3800, n: 100, r: 340 }, { name: 'Cold Aston', x: 7900, z: 2900, n: 110, r: 360 }];
  const lake = { name: 'Osmere Lake', x: -6100, z: 3700 };
  const riverX = z => -3000 + 900 * sin(z / 2400) + 350 * sin(z / 900 + 1);
  const lakeD = (x, z) => { const a = Math.atan2(z - lake.z, x - lake.x); return hypot(x - lake.x, z - lake.z) - 950 - 190 * sin(a * 3 + 1) - 90 * sin(a * 5); };
  const shore = []; for (let i = 0; i < 126; i++) { const a = i / 126 * 2 * PI; let r = 500; while (lakeD(lake.x + cos(a) * r, lake.z + sin(a) * r) < 0) r += 4; shore.push([lake.x + cos(a) * r, lake.z + sin(a) * r]); }
  const waterD = (x, z) => min(lakeD(x, z), abs(x - riverX(z)) * .93 - 75);   // metres from the shore, negative over water
  const local = (f, x, z) => { const a = (f.hdg - 130) * RD, dx = x - f.x, dz = z - f.z; return [dx * cos(a) + dz * sin(a), -dx * sin(a) + dz * cos(a)]; };   // along the runway, and to its right

  function raw(x, z) {
    const r = hypot(x, z + 120), far = smooth(1700, 8500, r), corridor = 1 - .75 * (1 - smooth(900, 2600, abs(z + 120))) * (1 - smooth(9000, 12000, abs(x)));
    let h = smooth(1300, 3500, r) * 34 * fbm(x / 1500, z / 1500) + far * corridor * 760 * pow(max(0, fbm(x / 5200 + 5, z / 5200 + 2, 5) - .36), 1.35) * 1.6;
    h *= 1 - smooth(11000, 13800, max(abs(x), abs(z))) * .96;
    for (const t of towns) h = lerp(lerp(h, 14, .75), h, smooth(t.r, t.r * 3, hypot(x - t.x, z - t.z)));
    const b = fields[1], [u, v] = local(b, x, z); h = lerp(b.elev, h, smooth(0, 900, max(abs(u) - 620, abs(v) - 260)));
    h = min(h, b.elev + max(0, abs(u) - 600) * .028 + max(0, abs(v) - 160) * .4);   // keeps its approaches clear
    const w = waterD(x, z); return lerp(WATER - .5, h, smooth(170, 800, w));   // flat banks, wider than a grid cell, so the shoreline is the water's own outline
  }
  const hs = new Float32Array((N + 1) ** 2); for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) hs[j * (N + 1) + i] = raw(i * CELL - HALF, j * CELL - HALF);
  const H = (i, j) => hs[clamp(j, 0, N) * (N + 1) + clamp(i, 0, N)];
  // the same two triangles per cell as the mesh, so wheels meet what is drawn
  function ground(x, z) {
    const a = clamp((x + HALF) / CELL, 0, N - 1e-6), b = clamp((z + HALF) / CELL, 0, N - 1e-6), i = Math.floor(a), j = Math.floor(b), u = a - i, v = b - j;
    return u + v <= 1 ? H(i, j) + u * (H(i + 1, j) - H(i, j)) + v * (H(i, j + 1) - H(i, j)) : H(i + 1, j + 1) + (1 - u) * (H(i, j + 1) - H(i + 1, j + 1)) + (1 - v) * (H(i + 1, j) - H(i + 1, j + 1));
  }
  const height = (x, z) => beyond(x, z) ? PLAIN : max(ground(x, z), WATER);
  function surface(x, z) {
    for (const f of fields) { const [u, v] = local(f, x, z); if (abs(u) <= f.length / 2 && abs(v) <= f.width / 2) return 'runway'; }
    if ((abs(x) < 36 && abs(z - 6) < 36) || (abs(x) < 5.5 && z < 0 && z > -120)) return 'taxi';
    return waterD(x, z) < 0 && !beyond(x, z) ? 'water' : 'grass';
  }

  // ---- ground picture: crops, woods, roads and banks painted once, plus a fine detail texture in the shader
  const roads = [[[1900, 1500], [900, 900], [300, 260], [120, 60], [60, 40]], [[1900, 1500], [4200, 1900], [7900, 2900]], [[1900, 1500], [-900, 3300], [-4300, 5000]], [[1900, 1500], [2500, -1500], [2600, -4700], [4500, -5600], [6000, -5900]], [[2600, -4700], [-1800, -5200], [-6900, -3800]], [[-6900, -3800], [-8200, 900], [-7300, 5400], [-4300, 5000]], [[7900, 2900], [9300, 8000], [6000, 13500]], [[-4300, 5000], [-2500, 9000], [-3100, 13800]]];
  const LAT = 360, cells = Math.ceil(SIZE / LAT), jit = (i, j) => [(i + (hash(i, j) - .5) * .62) * LAT - HALF, (j + (hash(j + 40, i) - .5) * .62) * LAT - HALF], clear = (x, z, m = 0) => fields.every(f => { const [u, v] = local(f, x, z); return abs(u) > f.length / 2 + 900 + m || abs(v) > 260 + m; });
  const woods = [], PX = innerWidth < 800 ? 2048 : 4096;
  const paint = canvas(PX, PX, (c, W) => {
    const k = W / SIZE, P = ([x, z]) => [(x + HALF) * k, (z + HALF) * k], crops = ['#7d8c45', '#8f9a4e', '#a89d58', '#b7a462', '#6b7f3c', '#87954a', '#9c8a5a', '#728a41', '#c0ae6c', '#5f7638'];
    c.fillStyle = '#71823f'; c.fillRect(0, 0, W, W);
    for (let j = 0; j < cells; j++) for (let i = 0; i < cells; i++) {
      const q = [jit(i, j), jit(i + 1, j), jit(i + 1, j + 1), jit(i, j + 1)], x = (q[0][0] + q[2][0]) / 2, z = (q[0][1] + q[2][1]) / 2, h = ground(x, z), r = hash(i + 3, j + 8), n = fbm(x / 2300 + 30, z / 2300, 3);
      const wet = waterD(x, z), inTown = towns.some(t => hypot(x - t.x, z - t.z) < t.r + 150), wood = clear(x, z) && !inTown && wet > 260 && (n > .53 || (h > 170 && r > .35) || r > .95);
      if (wood) woods.push(q);
      const edge = new Path2D(); q.forEach((p, m) => edge[m ? 'lineTo' : 'moveTo'](...P(p))); edge.closePath();   // kept, since the furrows below start a path of their own
      c.fillStyle = wood ? '#42562c' : hypot(x, z) < 900 ? '#75863f' : h > 260 ? ['#7a7a48', '#83804f', '#6d7442'][r * 3 | 0] : crops[r * 10 | 0]; c.fill(edge);
      if (!wood && hypot(x, z) > 900) {
        c.save(); c.clip(edge); c.globalAlpha = .1; c.strokeStyle = r > .5 ? '#3f4a20' : '#e6dca0'; c.lineWidth = 1; const a = r * 6.3, o = P([x, z]); c.translate(...o); c.rotate(a); c.beginPath(); for (let s = -50; s < 50; s += 5) { c.moveTo(-60, s); c.lineTo(60, s); } c.stroke(); c.restore();
        c.strokeStyle = 'rgba(58,76,36,.75)'; c.lineWidth = W / 3400; c.stroke(edge);
      }
    }
    // relief: shade by slope, since the sun alone reads flat from high up
    const R = N, sh = document.createElement('canvas'); sh.width = sh.height = R; const x2 = sh.getContext('2d'), im = x2.createImageData(R, R);
    for (let j = 0; j < R; j++) for (let i = 0; i < R; i++) { const s = (H(i + 1, j) - H(i, j) + H(i, j + 1) - H(i, j)) / CELL, o = (j * R + i) * 4, d = s > 0 ? 255 : 0; im.data[o] = im.data[o + 1] = im.data[o + 2] = d; im.data[o + 3] = min(70, abs(s) * 190); }
    x2.putImageData(im, 0, 0); c.imageSmoothingEnabled = true; c.drawImage(sh, 0, 0, W, W);
    const line = (pts, col, w) => { c.strokeStyle = col; c.lineWidth = max(1, w * k); c.lineJoin = c.lineCap = 'round'; c.beginPath(); pts.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](...P(p))); c.stroke(); };
    const rv = []; for (let z = -HALF; z <= HALF; z += 100) rv.push([riverX(z), z]); line(rv, '#8b8a55', 250); line(rv, '#4f6b67', 170);
    line([...shore, shore[0]], '#a39a68', 90);
    for (const r of roads) { line(r, '#5a5c4a', 16); line(r, '#b3ada0', 9); }
    for (const t of towns) { const [x, y] = P([t.x, t.z]), rr = t.r * 1.2 * k, gr = c.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, 'rgba(150,143,128,.8)'); gr.addColorStop(.6, 'rgba(134,136,100,.5)'); gr.addColorStop(1, 'rgba(134,136,100,0)'); c.fillStyle = gr; c.fillRect(x - rr, y - rr, rr * 2, rr * 2); for (const R of [.36, .74]) line(Array.from({ length: 41 }, (_, i) => [t.x + cos(i / 20 * PI) * t.r * R * (1 + .16 * sin(i / 10 * PI + t.x)), t.z + sin(i / 20 * PI) * t.r * R]), '#aaa499', 8); line([[t.x - t.r * .8, t.z + 60], [t.x, t.z + 14], [t.x + t.r * .85, t.z - 50]], '#aaa499', 9); }
  });
  const detail = canvas(512, 512, (c, W) => { const r = seeded(11); c.fillStyle = '#808080'; c.fillRect(0, 0, W, W); for (let i = 0; i < 15000; i++) { const v = 70 + r() * 125 | 0; c.fillStyle = `rgba(${v},${v},${v * .93 | 0},.55)`; c.fillRect(r() * W, r() * W, 1 + r() * 2, 2 + r() * 5); } }, { srgb: false }); detail.wrapS = detail.wrapT = THREE.RepeatWrapping;
  // Close-up surface detail without big pictures: GLSL that changes the colour and may set hgt (metres), which bends the light like a real bump.
  // lp = point on the part, wp = the same with an instance's own place and size, wn = its normal, far = metres from the eye. nz: r fine grain, g broad patches, b small patches, all averaging .5
  const nz = (() => {
    const W = 512, r = seeded(3), grid = n => { const a = Float32Array.from({ length: n * n }, r); return [a.map(t => cos(t * 6.2832)), a.map(t => sin(t * 6.2832))]; }, im = document.createElement('canvas'); im.width = im.height = W; const c = im.getContext('2d'), d = c.createImageData(W, W), oct = [4, 8, 16, 32, 64, 128].map(n => [n, ...grid(n)]);
    const val = ([n, gx, gy], x, y) => { const u = x / W * n, v = y / W * n, i = u | 0, j = v | 0, a = u - i, b = v - j, i1 = (i + 1) % n, j0 = j * n, j1 = (j + 1) % n * n, e = a * a * (3 - 2 * a), f = b * b * (3 - 2 * b), k = j0 + i, l = j0 + i1, m = j1 + i, o = j1 + i1, s = gx[k] * a + gy[k] * b, t = gx[m] * a + gy[m] * (b - 1); return .5 + (s + (gx[l] * (a - 1) + gy[l] * b - s) * e) * (1 - f) + (t + (gx[o] * (a - 1) + gy[o] * (b - 1) - t) * e) * f; };   // gradient noise: its grid does not show, that of plain value noise does
    const sum = (from, x, y) => { let s = 0, a = .5; for (let k = from; k < 6; k++) { s += a * (val(oct[k], x, y) - .5); a *= .6; } return clamp(.5 + s * 1.25) * 255; };
    for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) { const o = (y * W + x) * 4; d.data[o] = 128 + (r() + r() - 1) * 120; d.data[o + 1] = sum(0, x, y); d.data[o + 2] = sum(2, x, y); d.data[o + 3] = 255; }
    c.putImageData(d, 0, 0); const t = new THREE.CanvasTexture(im); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
  })(), clock = { value: 0 };
  const shots = Object.fromEntries(['grass', 'asphalt', 'concrete', 'iron', 'plaster', 'tiles'].flatMap(n => [[n + 'C', { value: photo(n, true) }], [n + 'N', { value: photo(n) }]]));
  const pbr = (n, uv, k = 1, bump = 1) => `{pU=${uv};float k=float(${k});vec3 t=texture2D(${n}N,pU).rgb;diffuseColor.rgb*=mix(vec3(1.),texture2D(${n}C,pU).rgb*2.,k);pN=(t.xy*2.-1.)*k*${bump.toFixed(1)};pR=mix(1.,t.b*2.,k);}`;
  // one flat mirror at a time, the apron's puddles or the water: mirror.js draws the picture. wet = how much of the surface is water
  const mirror = { mir: { value: null }, mirM: { value: new THREE.Matrix4() }, apron: { value: 0 }, lake: { value: 0 }, hide: [] };
  const shine = (on, wave) => `if(${on}*wet>0.){vec4 r=mirM*vec4(-vViewPosition,1.);vec2 u=r.xy/r.w+(normal-normalize(vNormal)).xy*${wave};float F=.03+.97*pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),4.);
    vec3 a=gl_FragColor.rgb,b=texture2D(mir,u).rgb;gl_FragColor.rgb=sqrt(mix(a*a,b*b,F*wet*${on}));}
    `;
  const matte = THREE.ShaderChunk.lights_fragment_maps.replace(/\n\s*radiance \+= [^;]*;/g, ''); console.assert(matte.length < THREE.ShaderChunk.lights_fragment_maps.length, 'three changed its light code');   // the sky's mirror image, which nobody sees in grass
  function dress(mat, code, after = '', last = '') {
    mat.onBeforeCompile = s => {
      Object.assign(s.uniforms, { nz: { value: nz }, det: { value: detail }, clock, ...shots, mir: mirror.mir, mirM: mirror.mirM, apron: mirror.apron, lake: mirror.lake });
      s.vertexShader = 'varying vec3 lp,wp,wn;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        lp=wp=position;wn=normal;
        #ifdef USE_INSTANCING
        wp=(instanceMatrix*vec4(position,1.)).xyz;wn=normalize(mat3(instanceMatrix)*normal);
        #endif`);
      s.fragmentShader = s.fragmentShader.replace('varying vec3 vViewPosition;', `varying vec3 vViewPosition,lp,wp,wn;uniform sampler2D nz,det,mir,${Object.keys(shots)};uniform float clock,apron,lake;uniform mat4 mirM;
        vec3 tri(vec3 p,vec3 n){vec3 a=abs(n);return texture2D(nz,a.y>a.x&&a.y>a.z?p.xz:a.x>a.z?p.zy:p.xy).rgb;}
        vec3 bend(vec3 N,float h){vec3 x=dFdx(-vViewPosition),y=dFdy(-vViewPosition),a=cross(y,N),b=cross(N,x);float k=dot(x,a);return normalize(abs(k)*N-sign(k)*(dFdx(h)*a+dFdy(h)*b));}
        vec3 tilt(vec3 N,vec2 u,vec2 n){vec3 x=dFdx(-vViewPosition),y=dFdy(-vViewPosition),p=cross(y,N),q=cross(N,x);vec2 a=dFdx(u),b=dFdy(u);vec3 T=p*a.x+q*b.x,B=p*a.y+q*b.y;return normalize((T*n.x+B*n.y)*inversesqrt(max(max(dot(T,T),dot(B,B)),1e-20))+N*sqrt(max(.05,1.-dot(n,n))));}
      `).replace('#include <color_fragment>', `#include <color_fragment>
        float hgt=0.,win=0.,wet=0.,pR=1.,dull=0.,far=length(vViewPosition);vec2 pU=vec2(0.),pN=vec2(0.);{${code}}`).replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor=clamp(roughnessFactor*pR,.04,1.);${after}`).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        ${code.includes('pN=') ? 'normal=tilt(normal,pU,pN);' : ''}normal=bend(normal,hgt);`).replace('#include <lights_fragment_begin>', 'material.specularColor*=1.-dull;\n#include <lights_fragment_begin>').replace('#include <lights_fragment_maps>', code.includes('dull=') ? matte : '#include <lights_fragment_maps>').replace('#include <fog_fragment>', last + '#include <fog_fragment>');
    };
    mat.customProgramCacheKey = () => code + after + last; return mat;
  }
  const grit = (mat, bump, name, size, more = '', after, last) => dress(mat, `vec2 q=lp.xz;${pbr(name, 'q/' + size.toFixed(1))}float a=texture2D(nz,q*.9).r,b=texture2D(nz,q*.11).b,c=texture2D(nz,q*.013+.3).g,e=texture2D(nz,q*3.1).b;
    diffuseColor.rgb*=(.72+.28*a+.28*e)*(.84+.32*b)*(.76+.48*c);hgt=(a*.5+e)*${bump}*(1.-smoothstep(4.,22.,far));${more}`, after, last);
  const earth = dress(new THREE.MeshStandardMaterial({ map: paint, roughness: 1 }), `
    float dA=texture2D(det,vMapUv*${(SIZE / 7).toFixed(1)}).g,dB=texture2D(det,mat2(.8,.6,-.6,.8)*vMapUv*${(SIZE / 1700).toFixed(1)}+.3).g,dC=texture2D(nz,lp.xz/530.).g,dD=texture2D(nz,lp.xz/61.).g,dE=texture2D(nz,mat2(.6,.8,-.8,.6)*lp.xz/213.).b;
    float gr=smoothstep(.88,1.05,diffuseColor.g/max(diffuseColor.r,.001))*(1.-smoothstep(30.,160.,far));
    ${pbr('grass', 'mat2(.8,.6,-.6,.8)*lp.xz/2.', 'gr', .8)}
    diffuseColor.rgb*=(.53+dA*.6+dB*.09+dC*.25)*(1.+(dD-.5)*.24*(1.-smoothstep(40.,220.,far)))*(1.+(dE-.5)*.3*(1.-smoothstep(150.,700.,far)))*1.08;   // the small patches repeat, so they fade before the repeat shows
    diffuseColor.rgb*=mix(vec3(1.),vec3(.7,.76,.62),gr);dull=.85;`);
  const put = (o, order = 0) => { o.matrixAutoUpdate = false; o.updateMatrix(); o.renderOrder = order; g.add(o); return o; }, C8 = 8, K = N / C8;
  const slope = (i, j) => V(H(i - 1, j) - H(i + 1, j), 2 * CELL, H(i, j - 1) - H(i, j + 1)).normalize();
  for (let cj = 0; cj < C8; cj++) for (let ci = 0; ci < C8; ci++) {
    const p = [], n = [], uv = [], ix = [];
    for (let j = 0; j <= K; j++) for (let i = 0; i <= K; i++) {
      const a = ci * K + i, b = cj * K + j, s = slope(a, b); p.push(a * CELL - HALF, H(a, b), b * CELL - HALF); n.push(s.x, s.y, s.z); uv.push(a / N, 1 - b / N);
      if (i < K && j < K) { const o = j * (K + 1) + i, q = o + K + 1; ix.push(o, q, o + 1, o + 1, q, q + 1); }
    }
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); G.setIndex(ix);
    const m = new THREE.Mesh(G, earth); m.receiveShadow = true; put(m, -6);
  }
  { const far = new THREE.Mesh(new THREE.RingGeometry(HALF * .98, 60000, 4, 1, PI / 4).rotateX(-PI / 2), std(0x66753f, 1)); far.position.y = PLAIN; far.scale.set(1.414, 1, 1.414); put(far, -7); }

  // ---- water
  {
    const m = dress(std(0x2f5666, .07, .1, { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -12, depthWrite: false }), `vec2 q=lp.xz;float a=texture2D(nz,q*.021+clock*vec2(.006,.004)).b,b=texture2D(nz,q*.083-clock*vec2(.011,.017)).b,c=texture2D(nz,q*.0023).g;hgt=(a*1.1+b*.28)*.8*(1.-smoothstep(250.,2200.,far));diffuseColor.rgb*=.7+.6*c;wet=1.;`, '', shine('lake', '.35')), p = [], ix = [], n = 560, W = 75 / .93;
    for (let i = 0; i <= n; i++) { const z = i / n * SIZE - HALF, x = riverX(z); p.push(x - W, WATER, z, x + W, WATER, z); if (i < n) { const o = i * 2; ix.push(o, o + 2, o + 1, o + 1, o + 2, o + 3); } }
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); G.setIndex(ix); G.computeVertexNormals(); mirror.hide.push(put(new THREE.Mesh(G, m), -5),
    put(new THREE.Mesh(new THREE.ShapeGeometry(poly(shore.map(([x, z]) => [x, -z]))).rotateX(-PI / 2).translate(0, WATER, 0), m), -5));
  }

  // ---- paving. Drawn after the terrain with a depth offset, so nothing flickers from far away
  const over = o => Object.assign({ polygonOffset: true, polygonOffsetFactor: -1 - o, polygonOffsetUnits: -10 * o, depthWrite: false }), slab = (w, d, mat, x, y, z, order, ry = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-PI / 2), mat); m.position.set(x, y, z); m.rotation.y = ry; m.receiveShadow = true; return put(m, order); };
  const conc = canvas(2048, 2048, (c, W) => {
    const r = seeded(7), q = W / 4; c.fillStyle = '#9a9892'; c.fillRect(0, 0, W, W);
    for (let i = 0; i < 16; i++) { c.fillStyle = r() > .5 ? `rgba(255,252,240,${r() * .08})` : `rgba(60,58,54,${r() * .09})`; c.fillRect(i % 4 * q, (i >> 2) * q, q, q); }                       // every slab was poured on its own day
    c.globalAlpha = .05; c.strokeStyle = '#3a3833'; c.lineWidth = 1; for (let i = 0; i < 16; i++) for (let k = 4; k < q; k += 5 + r() * 5) { c.beginPath(); c.moveTo(i % 4 * q, (i >> 2) * q + k); c.lineTo(i % 4 * q + q, (i >> 2) * q + k + r() * 3); c.stroke(); } c.globalAlpha = 1;   // broom marks
    for (let i = 0; i < 5; i++) { let x = (r() * 4 | 0) * q + 8, y = r() * W; const e = x + q - 16; c.strokeStyle = 'rgba(52,48,42,.6)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x, y); while (x < e) { x += 8 + r() * 26; y += (r() - .5) * 34; c.lineTo(min(x, e), y); } c.stroke(); }   // cracks
    for (let i = 0; i < 4; i++) for (const a of [0, 1]) { const o = i * q; c.fillStyle = 'rgba(70,66,58,.28)'; a ? c.fillRect(0, o - 9, W, 18) : c.fillRect(o - 9, 0, 18, W); c.fillStyle = '#4b4842'; a ? c.fillRect(0, o - 3, W, 6) : c.fillRect(o - 3, 0, 6, W); }
  }); conc.wrapS = conc.wrapT = THREE.RepeatWrapping; conc.repeat.set(6, 6); conc.anisotropy = 16;
  const tar = grit(std(0x5a5a57, .95, 0, over(1)), .003, 'asphalt', 4), yl = std(0xd9a514, .8, 0, over(3));
  slab(11, 82, tar, 0, .01, -69, -4); 
  mirror.hide.push(slab(72, 72, grit(new THREE.MeshStandardMaterial({ map: conc, roughness: .88, ...over(2) }), .003, 'concrete', 3, `float pd=textureLod(nz,vec2(.498+dot(q,vec2(.8,.6))*.0137,-.009-dot(q,vec2(-.6,.8))*.0137),1.).g+(textureLod(nz,vec2(q.x,-q.y)*.05,1.).b-.5)*.3;wet=smoothstep(.677,.686,pd);diffuseColor.rgb*=.9*mix(1.,.5,smoothstep(.662,.684,pd));pN*=1.-wet;hgt*=1.-wet;`, 'roughnessFactor=mix(roughnessFactor,.05,wet);', shine('apron', '.2')), 0, 0, 6, -3));   // shallow puddles where the slabs have sunk
  // what airplanes leave behind where they park: oil under the engine, rubber where they turn
  const stain = canvas(512, 512, (c, W) => { const r = seeded(9); for (let i = 0; i < 34; i++) { const a = r() * 6.28, R = pow(r(), 1.6) * 34, x = 256 + cos(a) * R, y = 170 + sin(a) * R, q = 1.5 + r() * r() * 20, G = c.createRadialGradient(x, y, 0, x, y, q); G.addColorStop(0, 'rgba(24,20,16,.26)'); G.addColorStop(.7, 'rgba(24,20,16,.16)'); G.addColorStop(1, 'rgba(24,20,16,0)'); c.fillStyle = G; c.fillRect(x - q, y - q, q * 2, q * 2); }
    c.lineWidth = 11; for (let i = 0; i < 7; i++) { c.strokeStyle = `rgba(26,25,24,${.05 + r() * .09})`; c.beginPath(); c.arc(256 + (r() - .5) * 500, 420 + r() * 300, 180 + r() * 220, 3.5 + r(), 5 + r()); c.stroke(); } });
  slab(8, 8, new THREE.MeshStandardMaterial({ map: stain, transparent: true, roughness: .55, ...over(2.5) }), 0, .002, .9, -2.5);
  slab(.16, 112, yl, 0, .004, -52, -2); slab(9, .14, yl, 0, .004, 1.23, -2); for (const s of [-1, 1]) slab(.14, 3, yl, s * 4.5, .004, 1.23, -2);
  for (const d of [0, .5]) slab(11, .16, yl, 0, .012, -101 - d, -2);
  for (const f of fields) {
    const L = f.length, w = f.width, X = 4096, Y = 256, sx = X / L, sy = Y / w;
    const t = canvas(X, Y, c => {
      const r = seeded(5); c.fillStyle = '#4c4c49'; c.fillRect(0, 0, X, Y); for (let i = 0; i < 9000; i++) { c.fillStyle = `rgba(${r() > .5 ? '210,205,195' : '15,15,15'},${r() * .12})`; c.fillRect(r() * X, r() * Y, 2 + r() * 16, 1 + r() * 2); }
      for (const e of [0, 1]) { const G = c.createLinearGradient(e ? X : 0, 0, e ? X - 300 * sx : 300 * sx, 0); G.addColorStop(0, 'rgba(20,20,20,0)'); G.addColorStop(.35, 'rgba(20,20,20,.42)'); G.addColorStop(1, 'rgba(20,20,20,0)'); c.fillStyle = G; c.fillRect(0, Y * .28, X, Y * .44); }
      c.fillStyle = '#ecebe2'; for (const y of [.35, w - .8]) c.fillRect(0, y * sy, X, .45 * sy); for (let x = 70; x < L - 80; x += 50) c.fillRect(x * sx, (w / 2 - .25) * sy, 30 * sx, .5 * sy);
      for (const e of [0, 1]) {
        for (let i = 0; i < 4; i++) for (const s of [-1, 1]) c.fillRect((e ? L - 26 : 6) * sx, (w / 2 + s * (1.8 + i * 2.1) - .75) * sy, 20 * sx, 1.5 * sy);
        for (const s of [-1, 1]) c.fillRect((e ? L - 180 : 150) * sx, (w / 2 + s * 4.6 - 1.2) * sy, 30 * sx, 2.4 * sy);
        c.save(); c.translate((e ? L - 42 : 42) * sx, Y / 2); c.scale(sx, sy); c.rotate(e ? -PI / 2 : PI / 2); c.scale(.62, 1); c.font = '700 17px "Arial Narrow",Arial,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(f.nums[e], 0, 0); c.restore();
      }
    }); t.anisotropy = 16;
    slab(L, w, grit(new THREE.MeshStandardMaterial({ map: t, roughness: .95, ...over(2) }), .003, 'asphalt', 4), f.x, f.elev + .012, f.z, -3, -(f.hdg - 130) * RD);
  }

  // ---- merged boxes for buildings: [x, y, z, w, h, d, colour, ry]
  function block(list) {
    const P = [], NN = [], CC = [], c = new THREE.Color();
    for (const [G, x, y, z, col, ry = 0] of list) { const q = (G.index ? G.toNonIndexed() : G).clone(); q.rotateY(ry); q.translate(x, y, z); q.computeVertexNormals(); P.push(...q.attributes.position.array); NN.push(...q.attributes.normal.array); c.set(col); for (let i = 0; i < q.attributes.position.count; i++) CC.push(c.r, c.g, c.b); }
    const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(NN, 3)); o.setAttribute('color', new THREE.Float32BufferAttribute(CC, 3)); return o;
  }
  const flatMat = dress(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85 }), `vec3 a=tri(wp*.13,wn),b=tri(wp*1.7,wn);diffuseColor.rgb*=(.86+.28*a.g)*(.92+.16*b.b);`),
    run = 'vec2 h=vec2(-wn.z,wn.x);float s=dot(lp.xz,h/max(length(h),1e-3)),up=abs(wn.y),st=texture2D(nz,vec2(dot(wp.xz,h)*.31,wp.y*.021)).b,dn=up>.3?-dot(wp.xz,normalize(wn.xz+1e-4)):wp.y;',   // s runs along a wall or along a roof's ridge, dn down it, st is what rain leaves on a wall
    metal = dress(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5, metalness: .25 }), run + `${pbr('iron', 'vec2(s,dn)/2.7')}vec3 a=tri(wp*.09,wn);
      diffuseColor.rgb*=(.66+.68*(up>.5?a.g:st))*(.84+.32*a.b);diffuseColor.rgb*=mix(vec3(1.),vec3(.78,.6,.46),smoothstep(.62,.8,a.g*.6+st*.45)*.7);if(up<.5)diffuseColor.rgb*=mix(.6,1.,smoothstep(0.,.9,wp.y));`),
    plaster = dress(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9 }), run + `${pbr('plaster', 'vec2(s,dn)/2.')}vec3 a=tri(wp*.6,wn);diffuseColor.rgb*=(.78+.44*a.b)*(.8+.4*st)*mix(.72,1.,smoothstep(.3,1.1,lp.y));
      vec2 c=vec2(fract(s/2.7+.5)-.5,0.)*2.7,q=vec2(abs(c.x),abs(lp.y-1.95));if(up<.5&&abs(s)<4.6){win=step(q.x,.46)*step(q.y,.58);float fr=step(q.x,.56)*step(q.y,.68)-win;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.55),fr);float bar=step(q.x,.03);diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.02,.027,.035),vec3(.5),bar),win);win*=1.-bar;}`, 'roughnessFactor=mix(roughnessFactor,.08,win);'),
    tiles = dress(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85 }), run + `vec3 a=tri(wp*.35,wn);${pbr('tiles', 'vec2(s,dn)/2.5', 'step(.3,up)')}diffuseColor.rgb*=.7+.6*a.b;`), box = (w, h, d) => new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0);
  const gable = (w, h, d, r) => new THREE.ExtrudeGeometry(poly([[-w / 2, 0], [w / 2, 0], [w / 2, h], [0, h + r], [-w / 2, h]]), { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2);
  const roof = (w, h, d, r) => new THREE.ExtrudeGeometry(poly([[-w / 2 - .4, h - .3], [w / 2 + .4, h - .3], [0, h + r + .25]]), { depth: d + .7, bevelEnabled: false }).translate(0, 0, -d / 2 - .35);
  {
    const wall = canvas(256, 64, c => { for (let i = 0; i < 64; i++) { c.fillStyle = i % 2 ? '#c9c5b8' : '#b4b0a3'; c.fillRect(i * 4, 0, 4, 64); } }); wall.wrapS = THREE.RepeatWrapping; wall.repeat.set(4, 1);
    const L = [], Lm = [], Lp = [], Lt = []; for (const [x, z, w] of [[-26, 62, 26], [12, 64, 32], [48, 60, 24]]) { Lm.push([gable(w, 5, 20, 3), x, 0, z, 0xc4c0b3], [roof(w, 5, 20, 3).scale(1, 1.004, 1), x, 0, z, 0x9aa1a3]); L.push([box(w * .72, .3, .2), x, 4.6, z - 10.05, 0x9e1b22]); put(mesh(new THREE.PlaneGeometry(w * .7, 4.4), new THREE.MeshStandardMaterial({ map: wall, roughness: .7 }), x, 2.2, z - 10.03, 0, PI)); }
    // tower, club house, fuel pump, and the VOR and NDB huts
    L.push([box(7, 9, 7), 62, 0, -82, 0xd8d3c4], [box(8.6, .4, 8.6), 62, 9, -82, 0x8d1a20], [box(7.4, 2.6, 7.4), 62, 9.4, -82, 0x2a3a42], [box(9, .4, 9), 62, 12, -82, 0xe9e4d4], [new THREE.CylinderGeometry(.06, .06, 4), 62, 14.4, -82, 0x333333],
      [box(1.1, 1.7, .7), -31, 0, 24, 0xb3202a], [box(3, .25, 2.4), -31, 0, 24, 0xc8c5ba], [new THREE.CylinderGeometry(1.3, 1.3, 5).rotateZ(PI / 2), -31, 1.6, 30, 0xe7e4d8]);
    Lp.push([gable(12, 3.2, 8, 2), 70, 0, 22, 0xe2dbc6]); Lt.push([roof(12, 3.2, 8, 2), 70, 0, 22, 0x7d2a22]);
    for (const [x, z] of [[-700, 620], [6900, -6050]]) { const y = height(x, z); L.push([box(6, 3, 6), x, y, z, 0xf1efe6], [new THREE.CylinderGeometry(5, 5, .3, 24), x, y + 3.1, z, 0xd9d5c8], [new THREE.ConeGeometry(1.2, 4, 16), x, y + 5.2, z, 0xc23a30]); }
    { const b = fields[1]; L.push([gable(18, 4.5, 16, 2.6), b.x + 60, b.elev, b.z + 75, 0xb9c0bd, .9], [gable(9, 3, 7, 1.8), b.x + 95, b.elev, b.z + 50, 0xe2dbc6, .9], [roof(9, 3, 7, 1.8), b.x + 95, b.elev, b.z + 50, 0x4e5a5e, .9]); }
    // two parked airplanes, low detail
    for (const [x, z, ry, col] of [[-23, 24, .25, 0x2d5f8c], [25, 26, -.2, 0x3f7a4c]]) { const q = [[new THREE.CapsuleGeometry(.55, 3.4, 4, 10).rotateX(PI / 2), 0, 1.25, 1, 0xf0eee6], [new THREE.ConeGeometry(.42, 3.6, 10).rotateX(PI / 2), 0, 1.35, 4.5, 0xf0eee6], [box(10, .16, 1.5), 0, 2.05, 1.2, 0xf0eee6], [box(3, .08, .9), 0, 1.4, 5.7, 0xf0eee6], [box(.1, 1.3, 1), 0, 1.4, 5.8, col], [box(1.14, .3, 3.6), 0, 1.05, 1, col], [box(.95, .5, 1.3), 0, 1.6, .7, 0x2a3a42]]; for (const s of [-1, 1]) q.push([new THREE.CylinderGeometry(.2, .2, .14, 14).rotateZ(PI / 2), s * 1.1, .2, 1.4, 0x18181a]); q.push([new THREE.CylinderGeometry(.17, .17, .12, 14).rotateZ(PI / 2), 0, .17, -.7, 0x18181a]); const C = block(q); C.rotateY(ry); C.translate(x, 0, z); put(mesh(C, flatMat)); }
    // churches
    for (const t of towns) { const y = height(t.x, t.z); L.push([gable(9, 7, 20, 4), t.x, y - 1, t.z, 0xcfc4a8], [roof(9, 7, 20, 4), t.x, y - 1, t.z, 0x5b4a42], [box(5.5, 17, 5.5), t.x, y - 1, t.z - 12, 0xcfc4a8], [new THREE.ConeGeometry(4, 9, 4, 1, false, PI / 4), t.x, y + 20.5, t.z - 12, 0x4c5a55]); if (t.n > 100) for (let i = 0; i < 3; i++) L.push([new THREE.CylinderGeometry(4, 4, 18, 14), t.x + t.r + 60 + i * 9, y + 8, t.z + 60, 0xbfc3c2]); }
    for (const [l, m] of [[L, flatMat], [Lm, metal], [Lp, plaster], [Lt, tiles]]) put(mesh(block(l), m));
    for (const s of [-1, 1]) put(mesh(ring(.06, .012, 20), M.darkSteel, s * 2.2, .02, 1.0, PI / 2));
  }

  // ---- houses and trees
  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), UPV = V(0, 1, 0), tint = new THREE.Color(), detailObjs = [], lampPts = [];
  const join = gs => { const P = [], NN = []; for (const G of gs) { const q = G.index ? G.toNonIndexed() : G; P.push(...q.attributes.position.array); NN.push(...q.attributes.normal.array); } const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(NN, 3)); return o; };
  const scatter = (G, mat, list, cx = 0, cz = 0) => { const o = new THREE.InstancedMesh(G, mat, list.length); list.forEach(([x, y, z, sx, sy, sz, ry, col], i) => { m4.compose(V(x - cx, y, z - cz), q4.setFromAxisAngle(UPV, ry), V(sx, sy, sz)); o.setMatrixAt(i, m4); if (col) o.setColorAt(i, tint.set(col)); }); o.castShadow = o.receiveShadow = true; o.position.set(cx, 0, cz); o.computeBoundingSphere(); return put(o); };   // a middle of its own, so three draws near groups first and what stands behind them costs little
  {
    const house = block([[gable(8, 4.6, 11, 3), 0, 0, 0, 0xffffff]]), top = block([[roof(8, 4.6, 11, 3), 0, 0, 0, 0xffffff], [box(.9, 2.2, .9), 2, 5.6, 3, 0xffffff]]), r = seeded(21);
    for (const t of towns) {
      const w = [], tops = []; for (let i = 0; i < t.n; i++) { const a = r() * 6.28, R = 26 + pow(r(), .7) * t.r, x = t.x + cos(a) * R, z = t.z + sin(a) * R, ry = Math.round(a * 2) * .8, k = .85 + r() * .5, y = height(x, z) - .5; w.push([x, y, z, k, k, k, ry, ['#e9e1cd', '#d9c7a4', '#f0ede4', '#c9a88a', '#b7705a'][r() * 5 | 0]]); tops.push([x, y, z, k, k, k, ry, ['#8a3f2e', '#6b4a3c', '#54565a', '#9a4c34'][r() * 4 | 0]]); lampPts.push(x + 5, y + 4, z + 5); if (r() > .4) lampPts.push(x - 7, y + 6, z + 2); }
      for (const o of [scatter(house, plaster, w), scatter(top, tiles, tops)]) detailObjs.push({ o, x: t.x, z: t.z, d: 9000 });
    }
    const chunk = new Map(), add = (x, z, k, cone) => { const key = Math.floor((x + HALF) / 2000) + '_' + Math.floor((z + HALF) / 2000); let c = chunk.get(key); if (!c) chunk.set(key, c = [[], [], x, z]); const v = r(); c[+cone].push([x, height(x, z) - .4, z, k, k * (1 + v * .4), k, v * 6, cone ? ['#2f4a2c', '#38522f', '#294327'][v * 3 | 0] : ['#4a6230', '#56703a', '#3f5729', '#64783c'][v * 4 | 0]]); };
    for (const q of woods) for (let i = 0; i < (innerWidth < 800 ? 45 : 95); i++) { const u = r(), v = r(), L = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)], [x, z] = L(L(q[0], q[1], u), L(q[3], q[2], u), v); if (waterD(x, z) > 80) add(x, z, 5.5 + r() * 5, ground(x, z) > 150 ? r() > .25 : r() > .8); }
    for (let i = 0; i < 9000; i++) { const a = r() * cells | 0, b = r() * cells | 0, p = jit(a, b), n = r() > .5 ? jit(a + 1, b) : jit(a, b + 1), t = r(), x = lerp(p[0], n[0], t), z = lerp(p[1], n[1], t); if (clear(x, z) && waterD(x, z) > 60 && abs(x) < HALF && abs(z) < HALF) add(x, z, 3 + r() * 4, false); }
    const close = []; for (let i = 0; i < 420; i++) { const a = r() * 6.28, R = 230 + r() * 150, x = cos(a) * R * 1.35, z = sin(a) * R, v = r(); if (abs(z + 120) > 95 && abs(x) < 480 || abs(z + 120) > 240) { const k = 5 + r() * 5; close.push([x, height(x, z) - .1, z, k, k * (.95 + v * .3), k, v * 6, ['#4a6230', '#56703a', '#3f5729', '#64783c'][v * 4 | 0]]); } }
    const round = new THREE.IcosahedronGeometry(1, 1).translate(0, .85, 0), dot = new THREE.IcosahedronGeometry(1, 0); dot.setAttribute('normal', dot.attributes.position.clone()); dot.translate(0, .85, 0); const cone = join([0, 1, 2].map(i => new THREE.ConeGeometry(.66 - i * .15, 1.15, 7, 1, true).translate(0, .75 + i * .66, 0))), leaf = dress(std(0xffffff, 1), `float t=1.-smoothstep(250.,1400.,far);vec3 a=tri(wp*.11,wn),b=tri(wp*.43+.2,wn);float v=a.b*.55+b.b*.45;
      if(length(lp.xz)<.085&&lp.y<.62)diffuseColor.rgb=vec3(.075,.055,.04)*(.6+.9*b.r);else{float rim=abs(dot(normalize(vNormal),normalize(vViewPosition)));if(t>.02&&rim<(v-.36)*1.3*t)discard;
      diffuseColor.rgb*=mix(1.15,.42+1.35*v,.35+.65*t)*mix(.74,1.18,smoothstep(.2,1.7,lp.y));diffuseColor.rgb*=mix(vec3(1.),vec3(1.18,1.05,.72),smoothstep(.45,.65,a.g)*.6);hgt=v*1.1*t;}`);
    // the trees around the airfield are seen from close by, so they get a trunk and a crown of many clumps
    const clump = [[0, 1.12, 0, .62], ...Array.from({ length: innerWidth < 800 ? 5 : 9 }, (_, i) => { const a = i * 2.4, y = .72 + (i % 3) * .34; return [cos(a) * (.52 - abs(y - 1) * .3), y, sin(a) * (.52 - abs(y - 1) * .3), .36 + (i * 7 % 5) * .035]; })];
    const oak = join([...clump.map(([x, y, z, q]) => new THREE.IcosahedronGeometry(q, 1).translate(x, y, z)), new THREE.CylinderGeometry(.04, .075, .75, 7, 1, true).translate(0, .33, 0)]); for (let i = 0; i < 10; i++) { const l = close.filter(([x, , z]) => Math.floor((Math.atan2(z, x) / PI + 1) * 4.9999) == i); if (l.length) scatter(oak, leaf, l, l[0][0], l[0][2]); }   // by direction, so those behind the eye are skipped
    for (const [k, c] of chunk) { const [cx, cz] = k.split('_').map(n => n * 2000 - HALF + 1000); [round, cone].forEach((G, i) => { if (c[i].length) detailObjs.push({ o: scatter(G, leaf, c[i], cx, cz), x: cx, z: cz, d: 6200, far: !i && dot, near: G }); }); }
  }

  // ---- wind turbines, windsock
  const rotors = []; { const b = block([0, 1, 2].map(i => [new THREE.BoxGeometry(1.7, 30, .5).translate(0, 16, 0).rotateZ(i * PI * 2 / 3), 0, 0, 0, 0xf1f1ee])), tw = []; for (let i = 0; i < 6; i++) { const x = 9300 + (i % 3) * 420, z = -1700 + (i / 3 | 0) * 520 + (i % 3) * 90, y = height(x, z); tw.push([new THREE.CylinderGeometry(1.1, 2, 66, 12), x, y + 32, z, 0xf1f1ee], [box(3, 3, 7), x, y + 64, z, 0xf1f1ee]); const m = new THREE.Mesh(b, flatMat); m.position.set(x, y + 65.5, z - 4.3); g.add(m); rotors.push(m); } put(new THREE.Mesh(block(tw), flatMat)); }
  const sock = group(mesh(new THREE.CylinderGeometry(.18, .45, 3.2, 14, 4, true).rotateX(PI / 2).translate(0, 0, 1.7), std(0xe06a1c, .9, 0, { side: THREE.DoubleSide }))); sock.position.set(26, 6, -84); g.add(sock); put(mesh(cyl(.05, 6), M.white, 26, 3, -84));

  // ---- lights. Points, so they cost nothing and never shrink away
  const pts = (list, cols, size, on = 0) => { const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(list, 3)); G.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); const o = new THREE.Points(G, new THREE.PointsMaterial({ size: size * min(devicePixelRatio, 2), sizeAttenuation: false, vertexColors: true, map: glowT, transparent: true, depthWrite: false, ...GLOW, toneMapped: false })); o.visible = !!on; if (!on) night0.push(o); return put(o, 5); };
  const glowT = canvas(64, 64, (c, W) => { const G = c.createRadialGradient(32, 32, 0, 32, 32, 32); G.addColorStop(0, '#fff'); G.addColorStop(.35, 'rgba(255,255,255,.75)'); G.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = G; c.fillRect(0, 0, W, W); });
  {
    const p = [], c = []; for (const f of fields) { const a = (f.hdg - 130) * RD, L = f.length / 2, W = f.width / 2 + 1, add = (u, v, col) => { p.push(f.x + u * cos(a) - v * sin(a), f.elev + .5, f.z + u * sin(a) + v * cos(a)); c.push(...col); }; for (let u = -L; u <= L; u += 50) for (const s of [-1, 1]) add(u, s * W, [1, .86, .6]); for (const e of [-1, 1]) for (let i = -3; i <= 3; i++) { add(e * (L + 2), i * W / 3, [.1, 1, .35]); add(e * (L + 60), i * 2, [1, .9, .7]); } }
    for (let z = -100; z < -30; z += 14) for (const s of [-1, 1]) { p.push(s * 6.5, .3, z); c.push(.15, .35, 1); }
    pts(p, c, 4); const w = []; for (let i = 0; i < lampPts.length; i += 3) w.push(1, .72 + hash(i, 3) * .2, .36); pts(lampPts, w, 2.6);
  }
  const PX0 = -350, papi = pts([0, 1, 2, 3].flatMap(i => [PX0, .8, -120 - 11.5 - 9 - (3 - i) * 7]), Array(12).fill(1), 9, 1), papiA = [2.5, 2.83, 3.17, 3.5];   // nearest the runway is set highest, so it turns red first
  papi.visible = true;

  // ---- clouds: soft billboards that keep the horizon's up
  const cl = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { map: { value: glowT }, night: { value: 0 } },
    vertexShader: `attribute vec4 at;varying vec2 u;varying float d;void main(){u=uv;vec3 up=(modelViewMatrix*vec4(0.,1.,0.,0.)).xyz;vec2 y=length(up.xy)>.05?normalize(up.xy):vec2(0.,1.),x=vec2(y.y,-y.x);
      vec4 p=modelViewMatrix*vec4(at.xyz,1.);d=length(p.xyz);p.xy+=(x*position.x*1.5+y*position.y)*at.w;gl_Position=projectionMatrix*p;}`,
    fragmentShader: `uniform sampler2D map;uniform float night;varying vec2 u;varying float d;void main(){float a=texture2D(map,u).r*texture2D(map,u).a;vec3 c=mix(vec3(.72,.76,.82),vec3(1.05),smoothstep(.2,.75,u.y))*mix(1.,.05,night);
      gl_FragColor=vec4(c,a*.42*smoothstep(40.,500.,d)*(1.-smoothstep(9000.,17000.,d)));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` });
  { const r = seeded(77), at4 = []; for (let i = 0; i < 46; i++) { const x = (r() - .5) * 26000, z = (r() - .5) * 26000, y = 1250 + r() * 450, s = 260 + r() * 420; for (let k = 0; k < 15; k++) { const a = r() * 6.28, R = sqrt(r()) * s; at4.push(x + cos(a) * R * 1.3, y + (1 - R / s) * s * .32 * r(), z + sin(a) * R, s * (.45 + r() * .4) * (1.25 - R / s * .6)); } }
    const G = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(2, 2)); G.setAttribute('at', new THREE.InstancedBufferAttribute(new Float32Array(at4), 4)); const o = new THREE.Mesh(G, cl); o.frustumCulled = false; put(o, 4); }

  // ---- grass: one small tuft drawn many times. The graphics card works out the place, height and colour of each on a grid that follows the eye
  const lawn = (() => {
    const n = innerWidth < 800 ? 110 : 230, C = .18, r = seeded(4), P = [], L = [], S2 = [], G = new THREE.InstancedBufferGeometry(), eye = { value: V(0, 0, 0) }, mid = { value: new THREE.Vector2() }, wind = { value: new THREE.Vector2() }, f1 = v => v.toFixed(4);
    for (let i = 0; i < 8; i++) { const x = r() * C * 1.5, z = r() * C * 1.5, a = r() * 6.28, b = r() * 6.28, q = .15 + r() * .6; for (const [t, s] of [[0, -1], [0, 1], [1, 0]]) { P.push(x, t, z); L.push(cos(b) * q * t, sin(b) * q * t); S2.push(cos(a) * s, sin(a) * s); } }
    G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('lean', new THREE.Float32BufferAttribute(L, 2)); G.setAttribute('side', new THREE.Float32BufferAttribute(S2, 2)); G.instanceCount = n * n;
    const hts = new THREE.DataTexture(hs, N + 1, N + 1, THREE.RedFormat, THREE.FloatType); hts.needsUpdate = true;
    const uni = { hts: { value: hts }, paint: { value: paint }, eye, mid, wind, clock, sM: { value: new THREE.Matrix4() }, sT: { value: null }, lit: { value: new THREE.Color() } };
    // lit once per corner, not per pixel: thin blades cost very little that way
    const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: uni, vertexShader: `#include <packing>
      attribute vec2 lean,side;uniform sampler2D hts,paint,sT;uniform vec3 eye,lit;uniform vec2 wind,mid;uniform float clock;uniform mat4 sM;varying vec3 gc;void main(){
        vec2 cell=floor(mid/${f1(C)})+vec2(gl_InstanceID%${n},gl_InstanceID/${n})-${f1(n / 2)};vec3 h=fract(sin(dot(mod(cell,977.),vec2(12.9898,78.233)))*vec3(43758.5453,22578.1459,19642.3490));
        vec2 p=(cell+h.xy)*${f1(C)},a=(p+${f1(HALF)})/${f1(CELL)},f=fract(a);ivec2 i=ivec2(a);
        float h00=texelFetch(hts,i,0).r,h10=texelFetch(hts,i+ivec2(1,0),0).r,h01=texelFetch(hts,i+ivec2(0,1),0).r,h11=texelFetch(hts,i+ivec2(1),0).r,y=f.x+f.y<=1.?h00+f.x*(h10-h00)+f.y*(h01-h00):h11+(1.-f.x)*(h01-h11)+(1.-f.y)*(h10-h11);
        vec3 c=textureLod(paint,vec2(a.x,${N}.-a.y)/${N}.,0.).rgb;float d=distance(vec3(p.x,y,p.y),eye),k=smoothstep(.95,1.1,c.g/max(c.r,.001))*(1.-smoothstep(.45,1.,length(p-mid)/${f1(n * C / 2)}))*step(${f1(WATER + .2)},y),tall=1.;
        ${fields.map(f => { const q = (f.hdg - 130) * RD; return `{vec2 e=p-vec2(${f1(f.x)},${f1(f.z)}),l=abs(vec2(e.x*${f1(cos(q))}+e.y*${f1(sin(q))},e.y*${f1(cos(q))}-e.x*${f1(sin(q))}));k*=step(0.,max(l.x-${f1(f.length / 2 + .2)},l.y-${f1(f.width / 2 + .2)}));tall*=smoothstep(0.,60.,max(l.x-${f1(f.length / 2 + 60)},l.y-70.));}`; }).join('')}
        k*=step(0.,max(abs(p.x)-36.2,abs(p.y-6.)-36.2))*step(0.,max(abs(p.x)-5.7,abs(p.y+69.)-41.));tall*=smoothstep(45.,90.,max(abs(p.x),abs(p.y)));   // no grass on the paving, short grass round it
        float t=position.y,z=mix(.06,.2,tall)*(.6+.8*h.x);vec2 sway=wind*(.6+.4*sin(clock*2.6+p.x*.35+p.y*.21))*z*t;
        vec3 transformed=vec3(p.x,y,p.y);if(k>h.z)transformed+=vec3(position.x+side.x*(.003+d*.0007)+lean.x*z+sway.x,t*z,position.z+side.y*(.003+d*.0007)+lean.y*z+sway.y);
        gc=c*vec3(.95,1.05,.7)*mix(mix(1.05,.7,tall),1.75,t)*(.8+.45*h.y);if(h.x>.985)gc=mix(gc,vec3(.85,.62,.05),t*tall);   // a few flowers in the long grass
        vec4 q=sM*vec4(p.x,y+.1,p.y,1.);float sun=0.;for(int e=0;e<4;e++)sun+=step(q.z-.0004,unpackRGBAToDepth(textureLod(sT,q.xy+(vec2(e&1,e>>1)-.5)*.0012,0.)))*.25;
        gc*=vec3(.42,.46,.54)+lit*sun;gl_Position=projectionMatrix*modelViewMatrix*vec4(transformed,1.);}`, fragmentShader: `varying vec3 gc;void main(){gl_FragColor=vec4(gc,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
    const o = new THREE.Mesh(G, m), f = V(0, 0, 0); o.frustumCulled = false; mirror.hide.push(put(o));
    o.onBeforeRender = () => { const { far, sun } = Light; uni.sT.value = far.shadow.map.texture; uni.sM.value.multiplyMatrices(far.shadow.matrix, g.matrixWorld); uni.lit.value.copy(sun.color).multiplyScalar(sun.intensity * SUN.y / PI); };
    // the patch lies ahead of the eye. shortcut: by day only, since these blades don't know the landing light; light them too if night grass is wanted
    return at => { o.visible = Fx.rich && !night && at.y - height(at.x, at.z) < 40; if (!o.visible) return; eye.value.copy(at); cam.getWorldDirection(f).applyQuaternion(Q); f.y = 0; f.normalize().multiplyScalar(n * C * .36); mid.value.set(at.x + f.x, at.z + f.z); wind.value.set(-F.wind.x, -F.wind.z).multiplyScalar(.12); };
  })();

  let since = 1; const cW = [1, .97, .9], cR = [1, .06, .03];
  function update(dt, cam, night) {
    clock.value += dt;
    for (const r of rotors) r.rotation.z += dt * 1.1;
    const w = typeof F != 'undefined' ? F.wind : { x: 0, z: 0 }, s = hypot(w.x, w.z); sock.rotation.set((1 - clamp(s / 7)) * 1.25, s > .2 ? Math.atan2(w.x, w.z) + sin(cam.x + since * 3) * .02 : .6, 0, 'YXZ');
    lawn(cam);
    const a = Math.atan2(cam.y - .8, hypot(cam.x - PX0, cam.z + 141)) / RD, ap = cam.x < PX0 && abs(cam.z + 120) < (PX0 - cam.x) * .4 + 20, col = papi.geometry.attributes.color; papi.visible = ap; if (ap) { papiA.forEach((t, i) => col.setXYZ(i, ...(a > t ? cW : cR))); col.needsUpdate = true; }
    if ((since += dt) > .5) { since = 0; for (const d of detailObjs) { const m = hypot(cam.x - d.x, cam.z - d.z, cam.y); d.o.visible = m < d.d; if (d.far) d.o.geometry = m > 2600 ? d.far : d.near; } }
  }
  const setNight = n => { for (const o of night0) o.visible = n; cl.uniforms.night.value = +n; };
  const places = [...towns.map(t => ({ name: t.name, x: t.x, z: t.z, kind: 'town' })), { ...lake, kind: 'lake' }, { name: 'Turbines', x: 9700, z: -1450, kind: 'mark' }];
  // what a person on foot cannot walk through: centre, half sizes, turn. u, v = offset of the box from the turning point
  const solids = [[-26, 62, 13, 10], [12, 64, 16, 10], [48, 60, 12, 10], [62, -82, 3.5, 3.5], [70, 22, 6, 4], [-31, 24, 1.5, 1.2], [-31, 30, 2.5, 1.3], [-700, 620, 3, 3], [6900, -6050, 3, 3],
    [fields[1].x + 60, fields[1].z + 75, 9, 8, .9], [fields[1].x + 95, fields[1].z + 50, 4.5, 3.5, .9],
    ...[[-23, 24, .25], [25, 26, -.2]].flatMap(([x, z, ry]) => [[x, z, .6, 4, ry, 2.3], [x, z, 1.2, .3, ry, 1.4], [x, z, 1.5, .45, ry, 5.7]])]
    .map(([x, z, hx, hz, ry = 0, v = 0]) => ({ x: x + v * sin(ry), z: z + v * cos(ry), hx, hz, ry }));
  return { group: g, height, surface, waterD, mirror, solids, fields, places, riverX, vor: { x: -700, z: 620, mhz: 113, name: 'Larkfield VOR' }, ndb: { x: 6900, z: -6050, khz: 350, name: 'Brackenhill NDB' }, update, setNight };
})();
