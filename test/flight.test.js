// Flies the airplanes with a simple autopilot and compares them with handbook-like numbers. Run: node test/flight.test.js
const { S, setPlane, step } = require('../js/systems.js'), { Plane } = require('../js/planes.js'), { F, stepFlight, resetFlight } = require('../js/flight.js');
const H = 1 / 60, flat = { height: () => 0, surface: () => 'runway' }, bad = [];
const check = (what, v, lo, hi) => { const ok = v >= lo && v <= hi; console.log((ok ? 'ok   ' : 'FAIL ') + Plane.now.id + ' ' + what + ': ' + (+v).toFixed(2) + `  (${lo} to ${hi})`); if (!ok) bad.push(Plane.now.id + ' ' + what); };
const cl = (v, a, b) => Math.min(b, Math.max(a, v));
// engine speed for a throttle setting, the same curve systems.js eases toward
const eng = (thr, ias = F.ias) => { const R = Plane.now.rpm; return ((R.idle + (R.full - R.idle) * thr ** .75) ** 2.6 + (R.unload * ias) ** 2.6) ** (1 / 2.6); };
const ctl = o => Object.assign(S, { pitch: 0, roll: 0, rudder: 0, trim: 0, flaps: 0, flapPos: 0, brake: 0, pbrk: 0, chocks: 0, rpm: eng(1, 0) }, o);
const run = (s, fn) => { for (let i = 0; i < s / H; i++) { if (fn && fn(i * H) === false) return i * H; stepFlight(H, flat); if (F.crashed) return i * H; } return s; };
const level = () => { S.roll = cl(-F.bank * .03 - 0, -1, 1); S.rudder = cl(F.slip * (Plane.now.aerobatic ? .15 : .8), -1, 1); };
let I = 0, hp = 4; const holdPitch = p => { S.pitch = cl((p - F.pitch) * .08 - F.omega.x * 1.2 + I, -1, 1); I = cl(I + (p - F.pitch) * .0006, -1, 1); };
const holdIas = v => { if (F.ias) hp = cl(hp + (F.ias - v) * .012, -6, 14); holdPitch(cl(hp + (F.ias - v) * .9, -12, 16)); };
const air = (ias, o = {}, alt = 300) => { I = 0; ctl(o); const r = resetFlight({ pos: { x: 0, y: alt, z: 0 }, hdg: 40, ias, vs: 0, flaps: Plane.now.flaps.indexOf(o.flapPos || 0) }); S.trim = r.trim; return r; };

function suite(id, n) {
setPlane(id); n.v = Plane.now.v; F.wind = { x: 0, y: 0, z: 0 }; F.turbulence = 0;
ctl({ rpm: 0, pbrk: 1 }); resetFlight('ramp'); run(30); check('parked creep, cm', 100 * Math.hypot(F.pos.x, F.pos.y, F.pos.z), 0, 2); check('parked pitch', F.pitch, -2, 3);

ctl(id == 'at3' ? { flaps: 1, flapPos: 15 } : {}); resetFlight('runway'); let roll = 0;
run(60, () => { S.rudder = cl((130 - F.hdg) * .12 - F.omega.y * -0, -1, 1); S.pitch = F.ias > n.v.rotate ? .5 : 0; S.roll = cl(-F.bank * .03, -1, 1); S.rpm = eng(1); if (F.aglFt > 1.5 && !roll) roll = F.pos.x + 480; return F.aglFt < 40; });
check('ground run, m', roll, ...n.run); check('lift-off centre-line error, m', Math.abs(F.pos.z + 120), 0, 8); check('no crash on take-off', F.crashed ? 1 : 0, 0, 0);

air(67, { rpm: eng(1, 67) }, 30); run(25, () => { level(); holdIas(67); }); let a0 = F.altFt; run(20, () => { level(); holdIas(67); }); check('climb at 67 kt, fpm', (F.altFt - a0) * 3, ...n.climb); check('climb speed', F.ias, 63, 71);

air(100, { rpm: eng(1, 100) }, 20); { let z = F.altFt; run(90, () => { S.rpm = eng(1); level(); holdPitch(cl((z - F.altFt) * .06 - F.vs * .006, -10, 10)); }); } check('full-power level speed', F.ias, ...n.top);

for (const [fl, lo, hi] of [[0, ...n.vs], [Plane.now.flaps[3], ...n.vs0]]) { const r = air(60, { flapPos: fl, rpm: eng(0, 50) }, 900); let v = 99, horn = 0, drop = 0; run(60, t => { level(); I = 0; S.pitch = cl(t * .04, 0, 1); if (F.stall > .3 && !horn) horn = F.ias; v = Math.min(v, F.ias); if (F.stall > .95) drop = t; return !drop; }); if (drop) run(3, () => { S.pitch = 1; }); check(`slowest speed, flaps ${fl}`, v, lo, hi); check(`horn, flaps ${fl}`, horn, lo, hi + 14); S.pitch = -.25; run(6, level); S.pitch = 0; run(10, level); check(`recovers, flaps ${fl}`, F.stall, 0, .3); }

air(60, { rpm: eng(0, 60) }, 900); run(15, () => { level(); holdIas(60); }); a0 = F.pos.y; { const z0 = F.pos.z; run(30, () => { level(); holdIas(60); }); check('glide ratio at 60 kt', (z0 - F.pos.z) / (a0 - F.pos.y), 7.5, 10.5); }

{ const r = resetFlight('air'); ctl({ rpm: r.rpm, trim: r.trim }); let lo = 999, hi = 0; run(60, () => { lo = Math.min(lo, F.ias); hi = Math.max(hi, F.ias); }); check('hands off, slowest', lo, 80, 95); check('hands off, fastest', hi, 94, 112); check('hands off, bank after 60 s', Math.abs(F.bank), 0, 25); }
{ const r = air(90, {}); S.rpm = r.rpm; let p = 0; S.roll = 1; run(1.2, () => { p = Math.max(p, -F.omega.z * 57.3); }); check('roll rate at 90 kt', p, ...n.roll); check('roll goes right', F.bank, 20, 90); }
{ const r = air(90, {}); S.rpm = r.rpm * 1.03; const h = F.hdg; run(20, () => { S.roll = cl((30 - F.bank) * .03, -1, 1); S.rudder = cl(F.slip * .8, -1, 1); holdPitch(cl(3 - F.vs * .006, -5, 9)); }); check('turn rate at 30 bank', F.turnRate, 5.2, 8.2); }
{ // turn coordinator: true in a standard-rate turn either way, leads with the roll, still when level
  for (const d of [1, -1]) { const r = air(90, {}); S.rpm = r.rpm * 1.01; let n = 0, g = 0, w = 0, lead = 0; run(30, t => { S.roll = cl((d * 14.5 - F.bank) * .03, -1, 1); S.rudder = cl(F.slip * .8, -1, 1); holdPitch(cl(3 - F.vs * .006, -5, 9)); if (t < .5) lead = Math.max(lead, d * (F.turnGyro - F.turnRate)); if (t > 20) { n++; g += F.turnGyro; w += F.turnRate; } }); check('turn needle against true rate', g / w, .93, 1.07); check('standard rate held', d * w / n, 2.7, 3.3); check('needle leads with the roll', lead, 3, 40); }
  const r = air(90, {}); S.rpm = r.rpm; run(10, level); check('turn needle level', Math.abs(F.turnGyro), 0, .4); }
{ const r = air(90, {}); S.rpm = r.rpm; S.pitch = .3; let g = 0; run(2, () => { level(); g = Math.max(g, F.g); }); check('g from 30 % pull at 90 kt', g, 1.2, 2.6); check('pull raises the nose', F.pitch, 4, 40); S.pitch = 0; const h = F.hdg; S.rudder = 1; run(1.5); check('right rudder yaws right', ((F.hdg - h + 540) % 360) - 180, 3, 40); }

{ ctl({ rpm: eng(0, 0) }); resetFlight({ pos: { x: -480, y: 0, z: -120 }, hdg: 130, ias: 0 }); F.vel = { x: 25.7, y: 0, z: 0 }; S.brake = 1; stepFlight(H, flat); const x = F.pos.x; run(30, () => { S.rudder = cl((130 - F.hdg) * .1, -1, 1); return F.gs > .5; }); check('stop from 50 kt, m', F.pos.x - x, 40, 200); }

// approach and landing with a keyboard-like pilot: two flap stages, 62 kt, flare from 5 m
{ const r = resetFlight('final'); ctl({ flaps: 2, flapPos: Plane.now.flaps[2], trim: r.trim, rpm: r.rpm }); I = 0; let rpm = r.rpm;
  run(240, () => { const d = -500 - F.pos.x, want = Math.max(0, (d + 150) * .0524), err = want - F.pos.y; S.rudder = cl(F.slip * .5 + (F.onGround ? (130 - F.hdg) * .1 : 0), -1, 1); S.roll = cl((cl((-120 - F.pos.z) * .2 + F.vel.z * -1.2 + (130 - F.hdg) * .3, -12, 12) - F.bank) * .04, -1, 1);
    if (F.onGround) { S.rpm = eng(0, 0); S.brake = F.gs < 45 ? .7 : 0; S.pitch = .1; return F.gs > 1; }
    if (F.pos.y > 4.5) { S.rpm = cl(rpm + (err * 40 + (-F.vel.y - 1.7) * 120) * Plane.now.gear, eng(0), eng(1)); holdIas(62); } else { S.rpm = eng(0); holdPitch(cl(6 + (-F.vel.y - 1) * 4, 2, 9)); } });
  check('landing crash', F.crashed ? 1 : 0, 0, 0); if (F.crashed) console.log(F.crashed, F.touchdown); check('touchdown, fpm', F.touchdown?.fpm ?? 9999, 0, 350); check('touchdown x', F.touchdown?.x ?? 9999, -500, 100); check('stopped', F.gs, 0, 1.2); }

{ resetFlight('ramp'); let t = process.hrtime.bigint(), n = 0, nan = 0; F.turbulence = 1; F.wind = { x: 5, y: 0, z: 3 };
  for (let i = 0; i < 36000; i++) { if (i % 40 == 0) ctl({ pitch: Math.random() * 2 - 1, roll: Math.random() * 2 - 1, rudder: Math.random() * 2 - 1, trim: Math.random() * 2 - 1, flapPos: Math.random() * 30, rpm: Math.random() * 2500 * Plane.now.gear }); if (F.crashed || i % 1500 == 0) { resetFlight('air'); n++; } stepFlight(H, flat); if (![F.pos.x, F.pos.y, F.pos.z, F.ias, F.pitch, F.bank, F.hdg, F.g, F.stall, F.turnRate, F.slip].every(isFinite)) nan++; }
  check('NaN frames', nan, 0, 0); check('ms per frame', Number(process.hrtime.bigint() - t) / 1e6 / 36000, 0, .3); }
F.wind = { x: 0, y: 0, z: 0 }; F.turbulence = 0;
// spin: full back stick and full rudder at the stall winds up, opposite rudder and stick forward stops it
{ air(55, { rpm: eng(0, 50) }, 2500); run(6, t => { S.pitch = cl(t * .2, 0, 1); }); let w = 0, turned = 0, h = F.hdg; run(10, () => { S.pitch = 1; S.rudder = 1; w = Math.max(w, Math.abs(F.turnRate)); turned += Math.abs(F.turnRate) * H; }); check('spin, fastest turn, deg/s', w, 60, 320); check('spin, degrees turned', turned, 270, 2200);
  const t = run(12, () => { S.rudder = F.turnRate > 8 ? -1 : 0; S.pitch = -.5; return !(Math.abs(F.turnRate) < 10 && F.stall < .2); }); check('spin recovery, s', t, 0, 6); run(8, () => { level(); holdPitch(2); S.pitch = cl(S.pitch, -1, .45); }); check('flies away from the spin', F.crashed ? 1 : 0, 0, 0); }
// limits: a long dive or a hard pull breaks it, ordinary flying does not
{ air(110, { rpm: eng(1, 110) }, 3000); run(40, () => { level(); holdPitch(-35); }); check('dive past the red line breaks it', /limit/.test(F.crashed) ? 1 : 0, 1, 1); air(100, { rpm: eng(.6, 100), flapPos: Plane.now.flaps[1] }, 900); run(1); check('flap speed warning', /Flaps/.test(F.warn) ? 1 : 0, 1, 1); }
// wind: slower near the ground, full strength above
{ F.wind = { x: -6, y: 0, z: 0 }; F.turbulence = 0; air(80, { rpm: eng(.6, 80) }, 600); run(1); const up = Math.abs(F.tas * .514 - Math.hypot(F.vel.x, F.vel.y, F.vel.z)); F.wind = { x: 0, y: 0, z: 0 }; check('has wind aloft', up, .2, 7); }

// taxi: a little power rolls it, idle does not run away, the pedals turn it in both directions, brakes hold full power
{ ctl({ rpm: eng(0, 0) }); resetFlight('ramp'); run(60); check('idle taxi speed, kt', F.gs, 0, 12); ctl({ rpm: eng(.25, 0) }); resetFlight('ramp'); run(40, () => { S.brake = F.gs > 10 ? .3 : 0; S.rudder = 0; }); check('taxi at quarter power, kt', F.gs, 4, 14); check('taxi straight, heading change', Math.abs(((F.hdg - 40 + 540) % 360) - 180), 0, 6);
  for (const s of [1, -1]) { const h = F.hdg; run(3, () => { S.rudder = s; S.brake = F.gs > 10 ? .3 : 0; }); S.rudder = 0; check(`taxi turn ${s > 0 ? 'right' : 'left'}, deg`, s * (((F.hdg - h + 540) % 360) - 180), 15, 170); check('taxi turn stays upright', Math.abs(F.bank), 0, 5); run(3, () => { S.brake = F.gs > 10 ? .3 : 0; }); }
  ctl({ rpm: eng(1, 0), brake: 1 }); resetFlight('ramp'); run(10); check('brakes hold full power, m', Math.hypot(F.pos.x, F.pos.z), 0, 1); }
// 10 kt straight across the runway, from both sides
for (const w of [5.1, -5.1]) { F.wind = { x: 0, y: 0, z: w }; ctl(id == 'at3' ? { flaps: 1, flapPos: 15 } : {}); resetFlight('runway'); let off = 0;
  run(60, () => { const z = F.pos.z + 120; S.rpm = eng(1); if (F.onGround) { off = Math.max(off, Math.abs(z)); S.rudder = cl((130 - F.hdg - z * .8 - F.vel.z * 1.5) * .12, -1, 1); S.roll = cl(-w * .1 - F.bank * .03, -1, 1); S.pitch = F.ias > n.v.rotate + 4 ? .5 : 0; } else { level(); holdPitch(7); } return F.aglFt < 40; }); check('crosswind take-off, off the centre line, m', off, 0, 9); check('crosswind take-off survives', F.crashed ? 1 : 0, 0, 0); if (F.crashed) console.log(F.crashed);
  // approach tracks the centre line with the nose into the wind, then lands in that attitude
  const r = resetFlight('final'); F.wind = { x: 0, y: 0, z: w }; ctl({ flaps: 2, flapPos: Plane.now.flaps[2], trim: r.trim, rpm: r.rpm }); I = 0; hp = 4; let rpm = r.rpm, miss = 0;
  run(240, () => { const d = -500 - F.pos.x, want = Math.max(0, (d + 150) * .0524), err = want - F.pos.y, z = F.pos.z + 120; if (F.pos.x > -500) miss = Math.max(miss, Math.abs(z));
    if (F.onGround) { S.rpm = eng(0, 0); S.brake = F.gs < 45 ? .7 : 0; S.pitch = .1; S.roll = cl(-w * .1 - F.bank * .03, -1, 1); S.rudder = cl((130 - F.hdg - z * .4 - F.vel.z * 1.5) * .1, -1, 1); return F.gs > 1; }
    S.rudder = cl(F.slip * .5, -1, 1); S.roll = cl((cl(-z * .12 - F.vel.z * 1.6, -15, 15) * 1 - F.bank) * .04, -1, 1);
    if (F.pos.y > 4.5) { S.rpm = cl(rpm + (err * 40 + (-F.vel.y - 1.7) * 120) * Plane.now.gear, eng(0), eng(1)); holdIas(65); } else { S.rpm = eng(0); holdPitch(cl(6 + (-F.vel.y - 1) * 4, 2, 9)); } });
  check('crosswind landing survives', F.crashed ? 1 : 0, 0, 0); if (F.crashed) console.log(F.crashed, F.touchdown); check('crosswind landing, off the centre line, m', miss, 0, 11); F.wind = { x: 0, y: 0, z: 0 }; }
// slow and fast screens fly the same
{ const fly = h => { ctl({ rpm: eng(1, 60) }); const r = resetFlight({ pos: { x: 0, y: 500, z: 0 }, hdg: 40, ias: 80 }); S.trim = r.trim; for (let t = 0; t < 20 - 1e-9; t += h) { S.pitch = t > 2 && t < 4 ? .3 : 0; S.roll = t > 6 && t < 7 ? .4 : 0; stepFlight(h, flat); } return [F.ias, F.altFt, F.bank, F.hdg]; }, a = fly(1 / 20), b = fly(1 / 144); check('20 against 144 Hz, kt', Math.abs(a[0] - b[0]), 0, 1.5); check('20 against 144 Hz, ft', Math.abs(a[1] - b[1]), 0, 25); check('20 against 144 Hz, bank', Math.abs(a[2] - b[2]), 0, 4); }
// the trim wheel can hold every normal speed by itself, with something left over
for (const [what, ias, fl, vs] of [['climb', n.v.climb, 0, 600], ['approach', n.v.approach, 2, -330], ['full flaps', n.v.approach - 4, 3, -400], ['glide', n.v.glide, 0, -700], ['fast cruise', 105, 0, 0]]) { const r = resetFlight({ pos: { x: 0, y: 500, z: 0 }, hdg: 40, ias, vs, flaps: fl }); check('trim for ' + what, r.trim, -.9, .9); }
// flaps out at approach speed: the nose moves, but one hand can hold it
{ const r = air(75, {}); S.rpm = r.rpm; const h0 = F.altFt; let g = 0; run(6, t => { S.flapPos = Math.min(Plane.now.flaps[1], S.flapPos + Plane.now.flapRate * H); level(); g = Math.max(g, F.g); }); check('first flaps, balloon in 6 s, ft', F.altFt - h0, -30, 140); check('first flaps, g', g, .9, 1.6); }
// engine out at 1,000 ft: glides about a mile and a half at best glide speed and can be flared
{ air(n.v.glide, { rpm: 0 }, 305); S.rpm = 0; const z0 = F.pos.z; run(150, () => { level(); S.rpm = F.ias > 40 ? 11 * Plane.now.gear * F.ias : 0; F.pos.y > 7 ? holdIas(n.v.glide) : holdPitch(cl(5 + (-F.vel.y - 1) * 4, 2, 10)); return !F.onGround; }); check('engine out, glide from 1,000 ft, km', (z0 - F.pos.z) / 1000, 1.9, 3.4); check('engine out, touchdown, fpm', F.touchdown?.fpm ?? 9999, 0, 450); check('engine out, survives', F.crashed ? 1 : 0, 0, 0); }
// full fuel against nearly empty: lighter climbs better
{ const climb = l => { S.fuelL = l; S.fuelR = 0; air(67, { rpm: eng(1, 67) }, 30); run(20, () => { level(); holdIas(67); }); const a = F.altFt; run(20, () => { level(); holdIas(67); }); return (F.altFt - a) * 3; }, heavy = climb(Plane.now.fuel[0] + Plane.now.fuel[1]), light = climb(1); [S.fuelL, S.fuelR] = Plane.now.fuel; check('climb gained by burning the fuel off, fpm', light - heavy, 10, 150); }
}
// a forgotten choke on a cold engine makes the AT-3's run longer, but it still flies
{ setPlane('at3'); resetFlight('runway'); Object.assign(S, { batt: 1, running: true, ign: 3, pbrk: 0, chocks: 0, choke: 1, oilT: 15, throttle: 1, rpm: 1500 }); let r = 0; run(40, () => { S.ias = F.ias; step(H); S.rudder = cl((130 - F.hdg) * .12, -1, 1); S.roll = cl(-F.bank * .03, -1, 1); S.pitch = F.ias > 48 ? .35 : 0; r = F.pos.x + 480; return F.aglFt < 5; }); check('ground run with the choke out, m', r, 200, 400); }
suite('c152', { run: [170, 330], climb: [640, 800], top: [102, 113], vs: [37, 44], vs0: [31, 39], roll: [38, 65] });
suite('at3', { run: [110, 230], climb: [730, 950], top: [112, 121], vs: [44, 53], vs0: [39, 46], roll: [48, 100] });   // published: 160 m, 730 to 906 fpm, 116 to 119 kt, 45 kt
// The An-2 and the Extra have a tail wheel and a governed propeller, so they are flown through their own levers: throttle in, boost and thrust out
const TAIL = {
  an2: { sits: [11, 13.5], run: [110, 220], climb: [800, 1250], top: [126, 142], slow: [[0, 38, 50], [3, 30, 42]], glide: [6, 10], hands: 95, roll: [14, 35], trims: [['approach', 'approach', 2, -330], ['full flaps', -4, 3, -400], ['fast cruise', 120, 0, 0]], flare: [18, 5, 9], taxi: .15, runup: .55, lift: 6, k: .5 },
  e300: { sits: [9.5, 10.5], run: [90, 320], climb: [2400, 3200], top: [170, 185], slow: [[0, 53, 58]], glide: [6, 11], hands: 120, roll: [360, 420], trims: [['approach', 'approach', 0, -400], ['fast cruise', 170, 0, 0], ['dive', 215, 0, -2000]], flare: [14, 7, 11], taxi: .12, runup: .4, lift: 10, k: .15 },   // published: 2,320 fpm at 870 kg to 3,200, 400° a second, stall 55 to 57
};
for (const id of ['an2', 'e300']) {
  const n = TAIL[id]; setPlane(id); const v = Plane.now.v, tick = () => { S.ias = F.ias; step(H); stepFlight(H, flat); }, fly = (s, fn) => { let t = 0; for (; t < s && !F.crashed; t += H) { if (fn?.(t) === false) break; tick(); } return t; };
  const on = o => { setPlane(id); I = 0; Object.assign(S, { batt: 1, alt: 1, ign: 3, mixture: 1, running: true, oilT: 70, rpm: 700, pbrk: 0, chocks: 0 }, o); };
  const up = (ias, o = {}, alt = 600, vs = 0) => { on(); const r = resetFlight({ pos: { x: 0, y: alt, z: 0 }, hdg: 40, ias, vs, flaps: o.flaps || 0 }); Object.assign(S, r, o); return r; };
  const keep = h => { level(); holdPitch(cl((h - F.altFt) * .06 - F.vs * .006, -10, 10)); };
  setPlane(id); resetFlight('ramp'); const y0 = F.pos.y; run(30); check('parked creep, cm', 100 * Math.hypot(F.pos.x, F.pos.y - y0, F.pos.z), 0, 3); check('sits tail down', F.pitch, ...n.sits);
  const takeoff = (w = 0) => { on({ flaps: 1, flapPos: 15, throttle: 1 }); F.wind = { x: 0, y: 0, z: w }; resetFlight('runway'); let roll = 0, off = 0; fly(60, () => { const z = F.pos.z + 120; if (F.onGround) { off = Math.max(off, Math.abs(z)); S.rudder = cl((130 - F.hdg - z * .8 - F.vel.z * 1.5) * .1 - F.turnRate * .05, -1, 1); S.roll = cl(-w * .1 - F.bank * .03, -1, 1); S.pitch = F.ias < 25 ? .1 : F.ias < v.rotate - 7 ? -.25 : .7; } else { level(); holdPitch(n.lift); } if (F.aglFt > 4 && !roll) roll = F.pos.x + 480; return F.aglFt < 60; }); return { roll, off }; };
  { const t = takeoff(); check('ground run, m', t.roll, ...n.run); check('off the centre line, m', t.off, 0, 5); check('take-off survives', F.crashed ? 1 : 0, 0, 0); if (F.crashed) console.log(F.crashed);
    on({ throttle: 1 }); resetFlight('runway'); let low = 99; fly(15, () => { S.rudder = cl((130 - F.hdg) * .1 - F.turnRate * .05, -1, 1); S.pitch = -.6; low = F.pitch; return F.pitch > 3; }); check('stick forward lifts the tail', low, -2, 3.1); check('tail up, still on the ground', F.onGround ? 1 : 0, 1, 1); }   // published: 150 to 180 m
  up(v.climb, { throttle: 1 }, 30); fly(25, () => { level(); holdIas(v.climb); }); let a = F.altFt; fly(20, () => { level(); holdIas(v.climb); }); check('climb, fpm', (F.altFt - a) * 3, ...n.climb);   // published 3.5 m/s at 5,500 kg on climb power; this one weighs 4.3 t and has full take-off power
  up(n.top[0] - 6, { throttle: 1 }, 20); a = F.altFt; fly(120, () => keep(a)); check('top speed', F.ias, ...n.top);
  if (id == 'an2') { up(100, { throttle: .45, propRpm: .43 }, 600); a = F.altFt; fly(120, () => keep(a)); check('cruise at 1,800 rpm, kt', F.ias, 92, 112); check('cruise boost, mm', S.boost, 620, 800); { const f = S.fuelL + S.fuelR; fly(36, () => keep(a)); check('cruise litres an hour', (f - S.fuelL - S.fuelR) * 378.5, 130, 200); } }
  for (const [fl, lo, hi] of n.slow) { up(id == 'e300' ? 75 : 62, { throttle: 0, flaps: fl, flapPos: Plane.now.flaps[fl] }, 900); let m = 99, drop = 0; fly(60, t => { level(); I = 0; S.pitch = cl(t * .04, 0, 1); m = Math.min(m, id == 'e300' ? F.ias / Math.sqrt(Math.max(.5, F.g)) : F.ias); if (F.stall > .95) drop = 1; return !drop; }); check('slowest speed, flaps ' + fl, m, lo, hi); S.pitch = -.25; fly(8, level); S.pitch = 0; fly(10, level); check('recovers, flaps ' + fl, F.stall, 0, .3); }
  up(v.glide, { throttle: 0 }, 900); fly(15, () => { level(); holdIas(v.glide); }); { const y = F.pos.y, z = F.pos.z; fly(30, () => { level(); holdIas(v.glide); }); check('glide ratio', (z - F.pos.z) / (y - F.pos.y), ...n.glide); }
  { resetFlight('air'); const r = up(n.hands, {}, 900); let lo = 999, hi = 0; fly(60, () => { lo = Math.min(lo, F.ias); hi = Math.max(hi, F.ias); }); check('hands off, slowest', lo, n.hands - 17, n.hands + 2); check('hands off, fastest', hi, n.hands - 2, n.hands + 19); check('hands off, bank', Math.abs(F.bank), 0, 25); check('trim', r.trim, -.9, .9); }
  { up(id == 'e300' ? 158 : 95, {}); let p = 0; S.roll = 1; fly(1.5, () => { p = Math.max(p, -F.omega.z * 57.3); }); check('roll rate, deg/s', p, ...n.roll); up(95, {}); S.rudder = 1; const h = F.hdg; fly(2); check('right rudder yaws right', ((F.hdg - h + 540) % 360) - 180, 3, 40); }
  for (const [what, ias, fl, vs] of [['climb', v.climb, 0, 600], ...n.trims]) check('trim for ' + what, resetFlight({ pos: { x: 0, y: 500, z: 0 }, hdg: 40, ias: ias == 'approach' ? v.approach : ias < 0 ? v.approach + ias : ias, vs, flaps: fl }).trim, -.9, .9);
  for (const w of [0, 5.1, -5.1]) {
    if (w) { const t = takeoff(w); check('crosswind take-off, off the line, m', t.off, 0, 9); check('crosswind take-off survives', F.crashed ? 1 : 0, 0, 0); if (F.crashed) console.log(F.crashed); }
    on(); F.wind = { x: 0, y: 0, z: w }; const r = resetFlight('final'); Object.assign(S, r, { flapPos: 30 }); let miss = 0; hp = 0;
    fly(240, () => { const d = -500 - F.pos.x, err = Math.max(0, (d + 150) * .0524) - F.pos.y, z = F.pos.z + 120; if (F.pos.x > -500) miss = Math.max(miss, Math.abs(z));
      if (F.onGround) { S.throttle = 0; S.brake = F.gs < 40 ? .3 : 0; S.pitch = F.gs < 35 ? .8 : .15; S.roll = cl(-w * .1 - F.bank * .03, -1, 1); S.rudder = cl((130 - F.hdg - z * .4 - F.vel.z * 1.5) * .1 - F.turnRate * .05, -1, 1); return F.gs > 1; }
      S.rudder = cl(F.slip * n.k, -1, 1); S.roll = cl((cl(-z * .12 - F.vel.z * 1.6, -15, 15) - F.bank) * .04, -1, 1);
      if (F.aglFt > n.flare[0]) { S.throttle = cl(r.throttle + err * .03 + (-F.vel.y - 1.8) * .08, 0, 1); holdIas(v.approach); } else { S.throttle = 0; holdPitch(cl(n.flare[1] + (-F.vel.y - 1) * 4, 1, n.flare[2])); } });
    check('landing survives, wind ' + w, F.crashed ? 1 : 0, 0, 0); if (F.crashed) console.log(F.crashed, F.touchdown); check('touchdown, fpm', F.touchdown?.fpm ?? 9999, 0, 450); check('off the centre line, m', miss, 0, 15); check('stopped', F.gs, 0, 1.2);
  } F.wind = { x: 0, y: 0, z: 0 };
  on({ throttle: n.taxi }); resetFlight('ramp'); fly(30, () => { S.brake = F.gs > 10 ? .3 : 0; S.rudder = -F.turnRate * .09; }); check('taxi, kt', F.gs, 4, 14); check('taxi straight', Math.abs(((F.hdg - 40 + 540) % 360) - 180), 0, 8);
  for (const s of [1, -1]) { const h = F.hdg; fly(4, () => { S.rudder = s; S.brake = F.gs > 10 ? .3 : 0; }); check(`taxi turn ${s > 0 ? 'right' : 'left'}`, s * (((F.hdg - h + 540) % 360) - 180), 15, 170); check('stays upright', Math.abs(F.bank), 0, 6); }
  on({ throttle: n.runup, brake: 1 }); resetFlight('ramp'); fly(10, () => { S.pitch = 1; }); check('brakes hold the run-up, m', Math.hypot(F.pos.x, F.pos.z), 0, 1); check('no nose-over', F.crashed ? 1 : 0, 0, 0);
  let nan = 0; F.turbulence = 1; for (let i = 0; i < 18000; i++) { if (i % 40 == 0) for (const k of ['pitch', 'roll', 'rudder', 'trim', 'throttle']) S[k] = Math.random() * 2 - (k == 'throttle' ? 0 : 1); if (F.crashed || i % 1500 == 0) resetFlight('air'); tick(); if (![F.pos.y, F.ias, F.pitch, F.g, F.slip, S.rpm, S.boost].every(isFinite)) nan++; } check('NaN frames', nan, 0, 0); F.turbulence = 0;
}
// Every aerobatic figure in the Extra, flown on the stick alone
{
  setPlane('e300'); const tick = () => { S.ias = F.ias; step(H); stepFlight(H, flat); }, fly = (s, fn) => { let t = 0; for (; t < s && !F.crashed; t += H) { if (fn?.(t) === false) break; tick(); } return t; };
  const up = (ias, throttle = 1, alt = 900) => { setPlane('e300'); Object.assign(S, { batt: 1, alt: 1, ign: 3, mixture: 1, running: true, oilT: 70, rpm: 2700, pbrk: 0, chocks: 0 }, resetFlight({ pos: { x: 0, y: alt, z: 0 }, hdg: 40, ias, vs: 0 }), { throttle }); };
  const look = () => { const { x, y, z, w } = F.q; return { up: 1 - 2 * (x * x + z * z), nose: 2 * (w * x - y * z), wing: 2 * (x * y + w * z) }; };   // how far the roof, the nose and the right wing point at the sky
  const pull = a => { S.pitch = cl(a * .044 + (a - F.alpha) * .05 - F.omega.x * .15 + .1, -1, 1); }, still = () => { S.roll = cl(F.omega.z * .3, -1, 1); }, rate = () => Math.hypot(F.omega.x, F.omega.y, F.omega.z), alive = what => check(what + ': still flying', F.crashed ? 1 : 0, 0, 0);
  const vertical = () => { up(160); fly(9, () => { still(); pull(9); return look().nose < .99; }); };
  { up(160); const h = F.altFt; let top = 0, g = 0, slow = 999, over = 0; fly(25, t => { const u = look(); S.roll = cl((Math.abs(u.nose) < .8 ? u.wing * Math.sign(u.up) * 2 : 0) + F.omega.z * .3, -1, 1); pull(8.5); top = Math.max(top, F.altFt); g = Math.max(g, F.g); slow = Math.min(slow, F.ias); if (u.up < -.95) over = 1; return !(over && u.up > .97); });
    check('loop, height ft', top - h, 700, 1300); check('loop ends where it began, ft', F.altFt - h, -120, 120); check('loop, g', g, 3.5, 6); check('loop, slowest', slow, 60, 95); alive('loop'); }
  { up(150); let a = 0; S.roll = 1; const t = fly(9, () => (a -= F.omega.z * H) < 6 * Math.PI); check('three rolls, s', t, 2.4, 3.6); S.roll = 0; check('roll stops, s', fly(2, () => rate() > .3), 0, .5); }
  { up(150, .8); fly(3, () => { S.roll = 1; return look().up > -.9; }); const h = F.altFt; let i = 0, off = 0; fly(60, t => { const e = cl((h - F.altFt) * .06 - F.vs * .006, -10, 10); i = cl(i - e * .0004, -1, 1); S.roll = cl(-look().wing * 2 + F.omega.z * .2, -1, 1); S.pitch = cl((F.pitch - 3 - e) * .05 - F.omega.x * .6 + i, -1, 1); if (t > 10) off = Math.max(off, Math.abs(F.altFt - h)); });
    check('a minute upside down, off height ft', off, 0, 30); check('upside down', look().up, -1, -.98); check('hangs in the straps, g', F.g, -1.1, -.9); check('engine runs upside down', S.running ? S.rpm : 0, 2600, 2750); }
  { up(165); fly(2, () => { S.roll = .7; return F.bank < 85; }); const h = F.altFt; fly(10, () => { S.roll = cl((90 - F.bank) * .03, -1, 1); S.rudder = cl((F.pitch - 8) * .12 - .4, -1, 1); S.pitch = cl(-F.alpha * .03, -.3, .3); }); check('ten seconds on the knife edge, ft', F.altFt - h, -300, 200); check('knife edge, bank', F.bank, 85, 95); }
  for (const s of [1, -1]) { up(100, .8); let a = 0, broke = 0; S.pitch = 1; S.rudder = s; const t = fly(3, () => { a -= F.omega.z * H; if (F.alpha > 17) S.pitch = .3; broke = Math.max(broke, F.stall); return s * a < 5.6; }); check('snap roll, s', t, .8, 2); check('snap roll, stalled', broke, .95, 1); S.pitch = S.rudder = 0; check('snap roll stops, s', fly(3, () => rate() > .6 || F.stall > .5), 0, 1.6); }
  for (const s of [1, -1]) { const what = s > 0 ? 'spin' : 'inverted spin'; up(65, 0, 1800); if (s < 0) { fly(3, () => { S.roll = 1; return look().up > -.95; }); S.roll = 0; } fly(8, t => { S.pitch = s * cl(t * .4, 0, 1); return F.stall < .95; }); S.pitch = s; S.rudder = 1; fly(3); let a = 0; const h = F.altFt; fly(8, () => { a += rate() * H; }); a /= 2 * Math.PI;
    check(what + ', turns in 8 s', a, 3, 7); check(what + ', ft a turn', (h - F.altFt) / a, 150, 400); check(what + ', stalled', F.stall, .95, 1); check(what + ', nose below the horizon', F.pitch, -80, -20); S.rudder = -1; S.pitch = -s * .3; a = 0; fly(5, () => { a += rate() * H; return F.omega.y < -.4; }); check(what + ' stops, turns', a / 2 / Math.PI, 0, 1.3); S.pitch = S.rudder = 0; fly(1.5); check(what + ', flying again', F.stall, 0, .3); }
  { vertical(); fly(25, () => { still(); S.pitch = cl(look().up * 2 - F.omega.x * .8, -1, 1); S.rudder = cl(F.omega.y * .6, -1, 1); return F.vs > 1800; }); const h = F.altFt; check('hammerhead, straight up', look().nose, .97, 1); S.rudder = -1; const t = fly(6, () => { S.pitch = cl(-F.omega.x * .5, -1, 1); S.roll = cl(F.omega.z * .8, -1, 1); return look().nose > -.9; }); check('hammerhead, turns over in s', t, 1, 4); check('hammerhead, on the spot, ft', F.altFt - h, -200, 100); S.rudder = 0; fly(3, still); fly(8, () => { still(); pull(8); return F.pitch < 0; }); alive('hammerhead'); }
  { vertical(); S.throttle = 0; let back = 0; fly(16, () => { const u = look(); still(); S.pitch = back < 4 ? cl(u.up * 2 - F.omega.x * .6, -1, 1) : 1; if (u.nose > .7) back = Math.max(back, -F.vel.y); return u.nose > -.8; }); check('tailslide, backwards m/s', back, 4, 30); check('tailslide, nose falls through', look().nose, -1, -.75); S.pitch = 0; fly(3); check('tailslide, flying again', F.stall, 0, .3); alive('tailslide'); }
  { up(130); fly(9, () => { still(); pull(8); return F.pitch < 60; }); fly(9, () => { S.pitch = cl((60 - F.pitch) * .03 - F.omega.x * .6, -1, 1); still(); return F.ias > 110; }); S.pitch = -1; S.rudder = S.roll = 1; let a = 0, g = 0; fly(4, () => { a += rate() * H; g = Math.min(g, F.g); }); check('tumble, turns in 4 s', a / 2 / Math.PI, 1.5, 6); check('tumble, g', g, -8, -1); S.pitch = S.rudder = S.roll = S.throttle = 0; check('tumble stops by itself, s', fly(10, () => F.stall > .2 || rate() > .6), 0, 6); alive('tumble'); }
  for (const s of [1, -1]) { up(158); let g = 0; S.pitch = s; fly(1.5, () => { g = Math.max(g, s * F.g); }); check('full stick at 158 kt, g', g, 6.5, 10); alive('full stick'); }
}
if (bad.length) { console.log(bad.length + ' failed'); process.exitCode = 1; } else console.log('flight ok');
