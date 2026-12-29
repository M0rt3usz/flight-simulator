// Flight model: a 6-degree-of-freedom rigid airplane, any of those in planes.js. No DOM or three.js, so test/flight.test.js can run it in Node.
// Body axes: +X right wing, +Y up, -Z nose. World +X is heading 130, world -Z is heading 040.
const F = {
  pos: { x: 0, y: 0, z: 0 }, vel: { x: 0, y: 0, z: 0 }, q: { x: 0, y: 0, z: 0, w: 1 }, omega: { x: 0, y: 0, z: 0 },
  ias: 0, tas: 0, gs: 0, altFt: 0, aglFt: 0, vs: 0, pitch: 0, bank: 0, hdg: 40, alpha: 0, beta: 0, g: 1, turnRate: 0, turnGyro: 0, slip: 0,
  stall: 0, onGround: true, surface: 'taxi', gear: [0, 0, 0], crashed: '', warn: '', wind: { x: 0, y: 0, z: 0 }, turbulence: 0,
  touchdown: null, airborneT: 0, t: 0
};
let stepFlight, resetFlight;
{
  const ctl = typeof module != 'undefined' ? require('./systems.js').S : S;
  const { sin, cos, abs, min, max, sqrt, exp, atan2, asin, PI, hypot, sign } = Math, KT = .514444, FT = .3048, D2 = 180 / PI, G = 9.80665;
  const num = (v, a, b) => v > a ? min(v, b) : v <= a ? a : 0;      // NaN and undefined become 0
  const PL = typeof module != 'undefined' ? require('./planes.js').Plane : Plane;
  // The numbers below come from the airplane's own sheet in planes.js. Wing halves act at the arm that gives the right roll damping;
  // both stall on their own, which is what drops a wing.
  let A, MASS, AREA, SPAN, CHORD, IX, IY, IZ, CG, WING_X, WING_Y, WING_Z, SLOPE, CL0, STALL, SOFT, DIHEDRAL, INDUCED, TAIL_S, TAIL_Z, TAIL_Y, TAIL_A, FIN_S, FIN_Z, FIN_Y, FIN_A, PROP_D, PROP4, DISC, LEGS, HARD, HEFT, REST;
  function fit() {                                                // called when the airplane changes
    if (A === PL.now.aero) return;
    A = PL.now.aero; ({ AREA, SPAN, CHORD, IX, IY, IZ, CG, WING_X, WING_Y, WING_Z, SLOPE, CL0, STALL, SOFT, DIHEDRAL, INDUCED, TAIL_S, TAIL_Z, TAIL_Y, TAIL_A, FIN_S, FIN_Z, FIN_Y, FIN_A, PROP_D, HARD } = A);
    PROP4 = PROP_D ** 4; DISC = PI / 4 * PROP_D ** 2; MASS = A.EMPTY + 60;
    // Contact points: [x, y, z, spring N/m, damper, travel]. At rest the springs already carry the weight, so parked means y = 0.
    // With a tail wheel "level" is not how it rests: up is how high that wheel stands over the others in level flight, REST the angle it sits at.
    const [nx, ny, nz, nt, up = 0] = A.NOSE, [mx, my, mz, mt] = A.MAIN, W = MASS * G, d = HEFT = MASS / 757; REST = up ? atan2(up, nz - mz) : 0;
    const c = cos(REST), along = (y, z) => y * sin(REST) + z * c, share = (along(0, mz) - along(CG[1], CG[2])) / (along(0, mz) - along(up, nz));
    LEGS = [[nx, ny, nz, W * share / (up - ny) / c, 2700 * d, nt], ...[-mx, mx].map(x => [x, my, mz, W * (1 - share) / 2 / -my / c, 3100 * d, mt]), [...A.SKID, 40000 * max(1, d), 2500 * max(1, d), .3]];
  }
  fit();
  const grip = [0, 0, 0, 0].map(() => [0, 0]), gust = [0, 0, 0, 0];
  const f = [0, 0, 0], m = [0, 0, 0], R = new Float64Array(9);
  let stallA = 0, thrust = 0, tooFast = 0;

  const density = y => 1.225 * Math.pow(max(.3, 1 - 2.25577e-5 * y), 4.2559);
  const push = (x, y, z, fx, fy, fz) => {
    f[0] += fx; f[1] += fy; f[2] += fz;
    m[0] += y * fz - z * fy; m[1] += z * fx - x * fz; m[2] += x * fy - y * fx;
  };

  // Air loads in body axes into f and m. v = velocity through the air, w = body rates, high = wing height above the ground.
  function aero(c, vx, vy, vz, wx, wy, wz, rho, high) {
    f[0] = f[1] = f[2] = m[0] = m[1] = m[2] = 0;
    const u = -vz, V = sqrt(vx * vx + vy * vy + vz * vz), qd = .5 * rho * V * V, beta = V > .5 ? asin(num(vx / V, -1, 1)) : 0;
    const top = PL.now.flaps.at(-1), flap = top && num(c.flapPos, 0, top) / top, lift = A.FLAP_CL * Math.pow(flap, .8), aStall = STALL - A.FLAP_STALL * flap;

    // propeller
    const n = num(c.rpm / PL.now.gear, 0, 3000) / 60, J2 = n > 1 ? (max(0, u) / (n * PROP_D)) ** 2 : 99;
    let T;
    if (A.POWER) {   // the governor turns the blades to take whatever the engine gives: the thrust is that power over the speed of the air through the disc. A supercharger holds it up to where the air is as thin as RATED
      const P = (.60 + .20 * num(u / 50, 0, 1)) * A.POWER * num(c.power, 0, 1) * min(1, rho / A.RATED), d = 2 * rho * DISC; let x = max(0, u) + 12;
      for (let i = 0; i < 4; i++) x -= (x * x * (x - max(0, u)) - P / d) / (x * (3 * x - 2 * max(0, u)) + 1e-6);
      T = P / x - .05 * qd * DISC * (1 - num(c.power * 4, 0, 1));
    } else T = max(rho * n * n * PROP4 * (A.PROP[0] - A.PROP[1] * J2 - A.PROP[2] * J2 ** 3) * (1.13 - .13 * 1.225 / rho), -.07 * qd * DISC);   // an engine loses power a little faster than the air thins
    thrust = T;
    push(0, ...A.PROP_AT, 0, 0, -T);
    const wash = max(0, T) * 2 / (rho * DISC), swirl = T - (A.RIG ?? .62) * qd;      // rigged to fly straight at cruise power

    // wing halves
    const ge = (16 * high / SPAN) ** 2, near = ge / (1 + ge), NEG = A.NEG ?? .27, ail = num(c.roll + .12 * num(c.trimRoll, -1, 1), -1, 1), aTwist = A.TWIST * (.7 * ail + .3 * ail ** 3);
    let down = 0, torn = 0; stallA = -1;
    for (const s of [-1, 1]) {
      const uw = u + wy * s * WING_X, ww = -(vy + wz * s * WING_X), q = .5 * rho * AREA / 2 * (uw * uw + ww * ww);
      const a0 = atan2(ww, uw), a = a0 + s * (DIHEDRAL * beta - aTwist) * (abs(a0) < 1 ? 1 : 0);
      // the roots stall first, so ailerons still work into the stall
      const as = a + .8 * s * aTwist, sep = 1 / (1 + exp(-(as - aStall) / SOFT)) + 1 / (1 + exp((a + NEG) / SOFT));
      // a stalled wing is a flat plate: the force stands square to it
      const att = (CL0 + SLOPE * (1.06 - .06 * near) * a + lift) * (1 - sep), cl = att + sep * (A.POST * sin(2 * a) + .3 * lift);
      const cd = .008 + INDUCED * near * att * att + flap * (A.FLAP_CD[0] + A.FLAP_CD[1] * flap) + sep * 2 * A.POST * sin(a) ** 2;
      const L = q * cl, D = q * cd, C = cos(a0), Sn = sin(a0);
      push(s * WING_X, WING_Y, WING_Z + A.AFT * sep, 0, L * C + D * Sn, D * C - L * Sn);
      m[0] += q * CHORD * ((A.CM0 ?? -.035) - A.FLAP_CM * flap);
      down += att / 2; torn += min(1, sep) / 2; stallA = max(stallA, as - aStall, A.NEG ? -A.NEG - as : -1);
    }

    // tail, partly in the propeller's wash
    const back = u > 0 ? 1 : 0, ut = sqrt(u * u + .3 * wash) * (back || -1), eps = .085 * down * (.35 + .65 * near) * back;
    const e = num(c.pitch, -1, 1), feel = 1 / (1 + max(0, qd - 500) / (A.FEEL ?? 1300));      // cable stretch and stick force at speed
    const el = A.ELEV[e > 0 ? 0 : 1] * (.6 * e + .4 * e ** 3) * feel + A.TRIM * num(c.trim, -1, 1);   // tail angle the stick is worth
    const wt = -(vy + wz * 0 - wx * TAIL_Z), at = atan2(wt, ut) - eps - A.TAIL_SET, qt = .5 * rho * TAIL_S * (ut * ut + wt * wt);
    const lt = qt * (abs(at) < .3 ? TAIL_A * at : TAIL_A * .3 * sign(at)) - qt * TAIL_A * el * back * (abs(at) < .3 ? 1 : max(.35, 1 - (abs(at) - .3) * 2.2));   // a stalled tail answers the stick weakly
    push(0, TAIL_Y, TAIL_Z, 0, lt, qt * (.01 + .4 * el * el + .9 * sin(at) ** 2) * back);

    // the stalled wing's wake hides part of the fin, which is what lets a spin develop
    const uf = sqrt(u * u + .5 * wash) * (back || -1), vf = vx + wy * FIN_Z - wz * FIN_Y, bf = atan2(vf, abs(uf)), qf = .5 * rho * FIN_S * (uf * uf + vf * vf);
    const r = num(c.rudder + .2 * num(c.trimYaw, -1, 1), -1, 1);
    push(0, FIN_Y, FIN_Z, -qf * (FIN_A * num(bf, -.35, .35) * (1 - A.BLANKET * torn) + FIN_A * (A.RUD ?? .2) * (.6 * r + .4 * r ** 3) * back), 0, 0);

    // fuselage: drag, side force, and the destabilising moments of a long nose
    const k = .5 * rho * V * AREA;
    push(0, 0, 0, -k * (A.SIDE ?? .34) * vx, -k * .05 * vy, -k * A.BODY * vz);
    const qs = qd * AREA;
    m[0] += qs * CHORD * .30 * (1 - .8 * torn) * num(-vy / max(V, 1), -.4, .4) - k * 1.6 * wx;
    m[1] += qs * SPAN * .035 * beta * back - k * 1.5 * A.YAWD * (1 - A.BLANKET * torn) * wy + swirl * (.03 + .35 * num(-vy / max(u, 15), 0, .3));
    m[2] += .06 * swirl - k * 1.2 * wz + qs * SPAN * (A.SNAP ?? 0) * beta * num(-vy / max(V, 1), -.6, .6) * back;   // SNAP: the more a wing lifts, the more a sideslip rolls it. Pull, kick the rudder, and it snaps round
    const spin = (A.GYRO ?? 0) * n * 2 * PI; m[0] += spin * wy; m[1] -= spin * wx;      // the propeller is a gyroscope: this is what tumbles an aerobatic airplane
  }

  const setR = () => {
    const { x, y, z, w } = F.q;
    R[0] = 1 - 2 * (y * y + z * z); R[1] = 2 * (x * y - w * z); R[2] = 2 * (x * z + w * y);
    R[3] = 2 * (x * y + w * z); R[4] = 1 - 2 * (x * x + z * z); R[5] = 2 * (y * z - w * x);
    R[6] = 2 * (x * z - w * y); R[7] = 2 * (y * z + w * x); R[8] = 1 - 2 * (x * x + y * y);
  };

  // Ground under the airplane as a plane, sampled once per frame.
  const land = { x: 0, z: 0, h: 0, gx: 0, gz: 0, n: [0, 1, 0], s: 'taxi' };
  function survey(ground) {
    const { x, y, z } = F.pos, H = (a, b) => { const h = ground?.height(a, b); return isFinite(h) ? h : 0; };
    Object.assign(land, { x, z, h: H(x, z), gx: 0, gz: 0, s: ground?.surface(x, z) ?? 'grass' });
    if (y - land.h < 15) { land.gx = num((H(x + 2, z) - H(x - 2, z)) / 4, -1.5, 1.5); land.gz = num((H(x, z + 2) - H(x, z - 2)) / 4, -1.5, 1.5); }
    const l = hypot(land.gx, 1, land.gz); land.n = [-land.gx / l, 1 / l, -land.gz / l];
  }

  function crash(why) {
    F.crashed = why; F.vel = { x: 0, y: 0, z: 0 }; F.omega = { x: 0, y: 0, z: 0 };
    Object.assign(F, { warn: '', ias: 0, tas: 0, gs: 0, vs: 0, g: 1, turnRate: 0, turnGyro: 0, slip: 0, stall: 0, onGround: true, surface: land.s, aglFt: max(0, (F.pos.y - land.h) / FT) });
  }

  // Adds wheel and airframe contact to f and m (body axes). Returns a crash reason or ''.
  function contact(cg, h) {
    const N = land.n, { vel: v, omega: w } = F, firm = land.s != 'grass', speed = hypot(v.x, v.z);
    const brake = max(num(ctl.brake, 0, 1), ctl.pbrk ? 1 : 0), chocked = ctl.chocks && speed < .5;
    const depth = (px, py, pz) => (land.h + land.gx * (px - land.x) + land.gz * (pz - land.z) - py) * N[1];
    let why = ''; F.onGround = false;
    const point = p => {
      const x = p[0] - CG[0], y = p[1] - CG[1], z = p[2] - CG[2];
      return [x, y, z, cg[0] + R[0] * x + R[1] * y + R[2] * z, cg[1] + R[3] * x + R[4] * y + R[5] * z, cg[2] + R[6] * x + R[7] * y + R[8] * z];
    };
    LEGS.forEach((L, i) => {
      const [x, y, z, px, py, pz] = point(L), pen = depth(px, py, pz), g = grip[i];
      if (i < 3) F.gear[i] = num(pen / L[5], 0, 1);
      if (pen <= 0) { g[0] = g[1] = 0; return; }
      if (land.s == 'water') { why ||= 'Landed in water.'; return; }
      const bx = w.y * z - w.z * y, by = w.z * x - w.x * z, bz = w.x * y - w.y * x;
      const vx = v.x + R[0] * bx + R[1] * by + R[2] * bz, vy = v.y + R[3] * bx + R[4] * by + R[5] * bz, vz = v.z + R[6] * bx + R[7] * by + R[8] * bz;
      const close = -(vx * N[0] + vy * N[1] + vz * N[2]);
      if (close > 4.2 || pen > .8) { why ||= 'Hit the ground too hard.'; return; }
      F.onGround = true;
      const load = num(L[3] * pen + L[4] * close * (close < 0 ? 1.5 : 1) + 2e5 * HEFT * max(0, pen - L[5]), 0, 6e4 * HEFT);
      // wheel heading along the ground; steering fades with speed so a tap at 40 kt does not swerve
      const st = i || ctl.tailLock ? 0 : num(ctl.rudder, -1, 1) * min(.35, .01 + 5 / max(1, speed * speed)) * (REST ? -1 : 1), a = sin(st), b = -cos(st);
      let lx = R[0] * a + R[2] * b, ly = R[3] * a + R[5] * b, lz = R[6] * a + R[8] * b;
      const d = lx * N[0] + ly * N[1] + lz * N[2]; lx -= d * N[0]; ly -= d * N[1]; lz -= d * N[2];
      const l = hypot(lx, ly, lz) || 1; lx /= l; ly /= l; lz /= l;
      const sx = ly * N[2] - lz * N[1], sy = lz * N[0] - lx * N[2], sz = lx * N[1] - ly * N[0];
      const vl = vx * lx + vy * ly + vz * lz, vs = vx * sx + vy * sy + vz * sz;
      // Tyres are springs that slip at a limit, so a parked airplane holds instead of creeping.
      const main = i == 1 || i == 2, K = 7e4 * HEFT, C = 4200 * HEFT / (1 + abs(vl));
      const muL = i == 3 ? .3 : (firm ? .02 : .05) + (main ? (firm ? .5 : .35) * brake + (chocked ? 2 : 0) : 0), muS = i == 3 ? .3 : firm ? .65 : .5;
      const Ll = load * muL, Ls = load * muS;
      g[0] = num(g[0] + vl * h, -Ll / K, Ll / K);
      g[1] = num((g[1] + vs * h) / (1 + abs(vl) * h / .4), -Ls / K, Ls / K);
      const fl = -num(K * g[0] + C * vl, -Ll, Ll), fs = -num(K * g[1] + C * vs, -Ls, Ls);
      const X = N[0] * load + lx * fl + sx * fs, Y = N[1] * load + ly * fl + sy * fs, Z = N[2] * load + lz * fl + sz * fs;
      push(x, y, z, R[0] * X + R[3] * Y + R[6] * Z, R[1] * X + R[4] * Y + R[7] * Z, R[2] * X + R[5] * Y + R[8] * Z);
    });
    if (!why) for (const p of HARD) {
      const [, , , px, py, pz] = point(p);
      if (depth(px, py, pz) > 0) { why = land.s == 'water' ? 'Landed in water.' : -(v.x * N[0] + v.y * N[1] + v.z * N[2]) > 6 ? 'Flew into the ground.' : p[3]; break; }
    }
    return why;
  }

  const ease = (a, b, h, tau) => a + (b - a) * (1 - exp(-h / tau));

  function derive(rho) {
    const { vel: v, wind: w } = F, ax = v.x - w.x, ay = v.y - w.y, az = v.z - w.z, V = hypot(ax, ay, az);
    const u = -(R[2] * ax + R[5] * ay + R[8] * az), up = R[1] * ax + R[4] * ay + R[7] * az, side = R[0] * ax + R[3] * ay + R[6] * az;
    F.tas = V / KT; F.ias = u > 0 ? V * sqrt(rho / 1.225) / KT : 0; F.gs = hypot(v.x, v.z) / KT; F.vs = v.y / FT * 60;
    F.alpha = V > 3 ? atan2(-up, u) * D2 : 0; F.beta = V > 3 ? asin(num(side / V, -1, 1)) * D2 : 0;
    F.altFt = F.pos.y / FT; F.aglFt = max(0, F.pos.y - land.h) / FT; F.surface = land.s;
    F.pitch = asin(num(-R[5], -1, 1)) * D2; F.bank = atan2(-R[3], R[4]) * D2; F.hdg = (40 + atan2(-R[2], R[8]) * D2 + 360) % 360;
    F.turnRate = -(R[3] * F.omega.x + R[4] * F.omega.y + R[5] * F.omega.z) * D2;
    F.turnGyro = -(F.omega.y + F.omega.z * .577) * D2 / .966;   // turn coordinator: gimbal tilted 30°, so it feels yaw and some roll; true at 15° of bank
  }

  stepFlight = function (dt, ground) {
    if (!(dt > 0)) return;
    dt = min(dt, .1); F.t += dt; fit();
    if (F.crashed) return;
    survey(ground);
    const n = max(1, Math.round(dt * 240)), h = dt / n, { pos: p, vel: v, omega: w, q } = F, good = [p, v, w, q].map(o => ({ ...o }));
    MASS = A.EMPTY + 2.72 * num(ctl.fuelL + ctl.fuelR, 0, 400);         // US gallons of petrol to kg
    const near = .6 + .4 * num((p.y - land.h) / 150, 0, 1), windX = F.wind.x * near, windZ = F.wind.z * near;   // the ground slows the wind
    const rho = density(p.y), calm = num((p.y - land.h) / 25, .1, 1) * num(F.turbulence, 0, 1);
    setR();
    const cg = [0, 3, 6].map((r, i) => [p.x, p.y, p.z][i] + R[r] * CG[0] + R[r + 1] * CG[1] + R[r + 2] * CG[2]);
    for (let i = 0; i < n; i++) {
      for (let k = 0; k < 4; k++) gust[k] = ease(gust[k], 0, h, .9) + (Math.random() - .5) * 5.2 * sqrt(h);
      const ax = v.x - windX - gust[0] * calm * 1.6, ay = v.y - F.wind.y - gust[1] * calm * 1.3, az = v.z - windZ - gust[2] * calm * 1.6;
      aero(ctl, R[0] * ax + R[3] * ay + R[6] * az, R[1] * ax + R[4] * ay + R[7] * az, R[2] * ax + R[5] * ay + R[8] * az, w.x, w.y, w.z + gust[3] * calm * .12, rho, max(.5, cg[1] + WING_Y - land.h));
      const sink = v.y, why = p.y - land.h < 15 ? contact(cg, h) : (F.onGround = false, F.gear.fill(0), '');
      if (why) { setR(); derive(rho); return crash(why); }
      if (F.onGround) {
        if (F.airborneT > 3) { derive(rho); F.touchdown = { fpm: max(0, -sink / FT * 60), ias: F.ias, bank: F.bank, pitch: F.pitch, x: p.x, z: p.z, surface: land.s, t: F.t }; }
        F.airborneT = 0;
      } else F.airborneT += h;
      F.g = ease(F.g, f[1] / MASS / G, h, .06);
      if (!F.onGround && (F.g > PL.now.gMax || F.g < PL.now.gMin)) { setR(); derive(rho); return crash('Pulled too hard: the wing failed.'); }
      F.slip = ease(F.slip, num(-f[0] / max(abs(f[1]), MASS * 3) / .17, -1, 1), h, .25);
      v.x += (R[0] * f[0] + R[1] * f[1] + R[2] * f[2]) / MASS * h;
      v.y += ((R[3] * f[0] + R[4] * f[1] + R[5] * f[2]) / MASS - G) * h;
      v.z += (R[6] * f[0] + R[7] * f[1] + R[8] * f[2]) / MASS * h;
      const wx = w.x, wy = w.y, wz = w.z;
      w.x = num(wx + (m[0] + (IY - IZ) * wy * wz) / IX * h, -9, 9);
      w.y = num(wy + (m[1] + (IZ - IX) * wz * wx) / IY * h, -9, 9);
      w.z = num(wz + (m[2] + (IX - IY) * wx * wy) / IZ * h, -9, 9);
      const a = w.x * h / 2, b = w.y * h / 2, c = w.z * h / 2, { x, y, z, w: s } = q;
      q.x += s * a + y * c - z * b; q.y += s * b + z * a - x * c; q.z += s * c + x * b - y * a; q.w += -x * a - y * b - z * c;
      const l = hypot(q.x, q.y, q.z, q.w); q.x /= l; q.y /= l; q.z /= l; q.w /= l;
      cg[0] += v.x * h; cg[1] += v.y * h; cg[2] += v.z * h;
      setR();
      p.x = cg[0] - R[0] * CG[0] - R[1] * CG[1] - R[2] * CG[2]; p.y = cg[1] - R[3] * CG[0] - R[4] * CG[1] - R[5] * CG[2]; p.z = cg[2] - R[6] * CG[0] - R[7] * CG[1] - R[8] * CG[2];
    }
    if (![p.x, p.y, p.z, v.x, v.y, v.z, w.x, w.y, w.z, q.x, q.y, q.z, q.w].every(isFinite) || hypot(v.x, v.y, v.z) > 200) {
      [p, v, w, q].forEach((o, i) => Object.assign(o, good[i])); w.x = w.y = w.z = 0; F.g = 1; F.slip = 0; setR();
    }
    derive(rho);
    const lim = PL.now.v; tooFast = F.ias > lim.vne * 1.1 ? tooFast + dt : 0;
    if (tooFast > 1.5) return crash(`Broke up: far beyond the ${lim.vne} kt limit.`);
    F.warn = F.ias > lim.vne ? 'Too fast: throttle back, ease the nose up' : ctl.flapPos > 1 && F.ias > lim.vfe + 3 ? `Flaps are limited to ${lim.vfe} kt` : '';
    F.stall = num(.94 + stallA * 5, 0, 1) * num((F.tas - 15) / 10, 0, 1);
  };

  // Steady straight flight: relax angle of attack, trim and rpm until nothing accelerates.
  function balance(V, climb, flapPos, rho) {
    const c = { pitch: 0, roll: 0, rudder: 0, trim: 0, flapPos, rpm: 2000 * PL.now.gear, power: .4 }; let a = .05;
    const load = () => aero(c, 0, -V * sin(a), -V * cos(a), 0, 0, 0, rho, 1e3), qs = .5 * rho * V * V;
    for (let i = 0; i < 200; i++) {
      load();
      const th = climb + a, up = f[1] - MASS * G * cos(th), ahead = -f[2] - MASS * G * sin(th);
      a = num(a - up / (qs * AREA * SLOPE) * .6, -.2, .35);
      if (A.POWER) c.power = num(c.power - ahead * .4 * V / A.POWER, 0, 1); else c.rpm = num(c.rpm - ahead * .3 * PL.now.gear * 757 / MASS, PL.now.rpm.idle, PL.now.rpm.full * 1.14);
      c.trim = num(c.trim - m[0] / (qs * TAIL_S * TAIL_A * A.TRIM * TAIL_Z) * .5, -1, 1);
    }
    return { a, trim: c.trim, rpm: A.POWER ? PL.now.rpm.governor[1] : c.rpm, power: c.power };
  }

  resetFlight = function (where = 'ramp') {
    fit(); const NM = 1852, deg = PL.now.flaps, slope = 3 * PI / 180;
    const w = typeof where == 'object' ? where : {
      runway: { pos: { x: -480, y: 0, z: -120 }, hdg: 130 },
      final: { pos: { x: -500 - 2 * NM, y: (2 * NM + 150) * Math.tan(slope), z: -120 }, hdg: 130, ias: PL.now.v.approach + 3, vs: -(PL.now.v.approach + 3) * KT * sin(slope) / FT * 60, flaps: 2 },
      air: { pos: { x: 0, y: 3000 * FT, z: 0 }, hdg: 130, ias: PL.now.v.air ?? 95, vs: 0 }
    }[where] || { pos: { x: 0, y: 0, z: 0 }, hdg: 40 };
    const pos = { x: 0, y: 0, z: 0, ...w.pos }, rho = density(pos.y), V = num(w.ias, 0, max(150, PL.now.v.vne)) * KT / sqrt(rho / 1.225), flaps = min(w.flaps ?? 0, deg.length - 1);
    const climb = V > 15 ? asin(num((w.vs || 0) * FT / 60 / V, -.5, .5)) : 0, b = V > 15 ? balance(V, climb, deg[flaps], rho) : { a: 0, trim: 0, rpm: 0 };
    const yaw = -((w.hdg ?? 40) - 40) / D2, th = V > 15 ? climb + b.a : REST, [cy, sy, cp, sp] = [cos(yaw / 2), sin(yaw / 2), cos(th / 2), sin(th / 2)];
    const h0 = pos.y; if (V <= 15) pos.y += A.MAIN[2] * sin(REST);
    F.pos = pos; F.q = { x: cy * sp, y: sy * cp, z: -sy * sp, w: cy * cp }; F.omega = { x: 0, y: 0, z: 0 };
    F.vel = { x: -V * cos(climb) * sin(yaw) + (V ? F.wind.x : 0), y: V * sin(climb), z: -V * cos(climb) * cos(yaw) + (V ? F.wind.z : 0) };
    const air = V > 15; if (where == 'runway') b.trim = balance(PL.now.v.climb * KT, .08, 0, rho).trim;   // trimmed for the climb before take-off
    Object.assign(F, { g: 1, slip: 0, stall: 0, onGround: !air, gear: air ? [0, 0, 0] : LEGS.slice(0, 3).map((l, i) => ((i ? 0 : A.NOSE[4] || 0) - l[1]) / l[5]), crashed: '', warn: '', touchdown: null, airborneT: air ? 10 : 0, t: 0 }); tooFast = 0;
    for (const g of grip) g[0] = g[1] = 0;
    gust.fill(0); Object.assign(land, { x: pos.x, z: pos.z, h: air ? 0 : h0, gx: 0, gz: 0, n: [0, 1, 0], s: air ? 'grass' : where == 'runway' ? 'runway' : 'taxi' });
    setR(); derive(rho);
    return { throttle: !air ? 0 : A.POWER ? b.power ** (4 / 3) : throttleFor(b.rpm), trim: b.trim, flaps, flapPos: deg[flaps], rpm: b.rpm, power: air ? b.power : 0 };
  };
  const throttleFor = rpm => num((rpm - PL.now.rpm.idle) / (PL.now.rpm.full - PL.now.rpm.idle), 0, 1) ** (4 / 3);

  resetFlight('ramp');
}
if (typeof module != 'undefined') module.exports = { F, stepFlight, resetFlight };
