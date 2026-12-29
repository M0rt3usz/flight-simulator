const assert = require('assert');
const { S, CONTROLS, CTL, CHECKLIST, has, setPlane, step, setCtl, nudge, clickCtl, fmtCtl } = require('../js/systems.js'), { Plane, PLANES } = require('../js/planes.js');
const run = s => { for (let i = 0; i < s * 60; i++) step(1 / 60); };
const start = () => { setCtl('ign', 3); nudge('ign', 1); run(4); };

for (const c of CONTROLS) assert(fmtCtl(c) !== undefined && !/undefined|NaN/.test(fmtCtl(c)), c.id);
start(); assert(!S.running && /BAT/.test(S.note) && S.ign === 3);
setCtl('batt', 1); start(); assert(/mixture/.test(S.note));
clickCtl('mixture', 1); start(); assert(/primer/.test(S.note));
nudge('primer', 1); nudge('primer', 1); setCtl('throttle', .15); start();
assert(S.running && S.rpm > 900 && S.rpm < 1300, S.rpm);
assert(S.amps < 0); setCtl('alt', 1); run(3); assert(S.amps > 0);
setCtl('throttle', 1); run(5); const full = S.rpm; assert(full > 2250 && full < 2400, full);
setCtl('ign', 2); run(3); assert(full - S.rpm > 50 && full - S.rpm < 150); setCtl('ign', 3);
setCtl('cbFlap', 0); setCtl('flaps', 3); run(10); assert(S.flapPos === 0);
setCtl('cbFlap', 1); run(10); assert.equal(Math.round(S.flapPos), 30);
const near = (v, lo, hi, what) => assert(v >= lo && v <= hi, `${what}: ${v}`);
// fixed-pitch prop
S.ias = 105; run(5); near(S.rpm, 2480, 2550, 'full throttle at 105 kt');
setCtl('throttle', 0); for (const v of [60, 65]) { S.ias = v; run(8); near(S.rpm, 700, 1100, 'idle on approach'); }
S.ias = 0; run(8); near(S.rpm, 600, 700, 'idle on the ground');
// oil: green (38 C) within a few minutes, not within one
S.oilT = 15; run(45); assert(S.oilT < 38); run(255); near(S.oilT, 38, 118, 'oil after 5 min at idle'); assert(S.gyro > .9, 'gyros hold at idle');
// cruise fuel, both tanks
setCtl('throttle', .8); S.ias = 95; run(5); const f0 = S.fuelL + S.fuelR; run(360); near((f0 - S.fuelL - S.fuelR) * 10, 5, 7, 'gal/h');
S.fuelL = 0; { const r = S.fuelR; run(360); near((r - S.fuelR) * 10, 5, 7, 'gal/h on one tank'); } S.fuelL = 10;
// heading indicator: carried through turns, drifts slowly, survives a jump when main sets it
global.F = { hdg: 350 }; setCtl('dgSet', 350); run(1);
for (let i = 0; i < 40; i++) { F.hdg = (F.hdg + 1) % 360; step(1 / 60); } near(S.dgSet, 29.5, 30.5, 'heading through north');
const hdgOk = CHECKLIST.c152.at(-1)[2]; assert(hdgOk()); F.hdg = 200; S.dgSet = 200; step(1 / 60); assert.equal(S.dgSet, 200); assert(hdgOk());
setCtl('dgSet', 210); assert(!hdgOk()); F.hdg = 359; S.dgSet = 1; assert(hdgOk()); delete global.F;
// engine failure in flight: windmills with speed, relights only when fuel, spark and mixture are all back
S.ias = 80; setCtl('fuelValve', 0); run(20); assert(!S.running, 'starves with valve off'); const w80 = S.rpm; near(w80, 600, 1100, 'windmill');
S.ias = 60; run(5); assert(S.rpm < w80 && S.rpm > 400); setCtl('ign', 0); setCtl('fuelValve', 1); run(3); assert(!S.running, 'no spark');
setCtl('mixture', 0); setCtl('ign', 3); run(3); assert(!S.running, 'no mixture'); setCtl('mixture', 1); run(1); assert(S.running, 'relights');
setCtl('fuelValve', 0); run(20); S.ias = 35; run(8); assert.equal(S.rpm, 0); S.ias = 70; setCtl('fuelValve', 1); run(5); assert(!S.running && S.rpm === 0, 'a stopped prop stays stopped');
start(); assert(S.running, 'starter works in flight, engine warm'); S.ias = 0;
setCtl('fuelValve', 0); run(20); assert(!S.running && S.rpm === 0, 'starves on the ground');
setCtl('dgSet', -5); assert.equal(S.dgSet, 355);
nudge('sq0', -1); nudge('sq0', -1); assert.equal(S.sq0, 7);
setCtl('ckhz1', 1000); assert.equal(S.ckhz1, 0);

// ---- the AT-3
{
  const snap = () => JSON.stringify([CONTROLS.map(c => [c.id, c.name, c.info, c.vals, S[c.id]]), Object.entries(S).filter(([k]) => !/^(t|hobbs|propAngle|seat|visor)/.test(k)).sort()]);
  setPlane('c152'); const clean = snap();
  setPlane('at3'); const fresh = snap();
  assert.equal(CTL.flaps.name, 'Flap lever'); assert.deepEqual(CTL.flaps.vals, ['Up', '15°', '30°', '40°']); assert.equal(CTL.batt.name, 'Battery switch'); assert.equal(CTL.roll.name, 'Control stick, roll');
  assert(has(CTL.choke) && has(CTL.pump) && has(CTL.canopy) && !has(CTL.mixture) && !has(CTL.primer) && !has(CTL.cowl)); assert(!has(CTL.choke, 'c152') && has(CTL.mixture, 'c152'));
  for (const c of CONTROLS.filter(c => has(c))) for (const v of c.type == 'rng' ? [c.min, c.init, (c.min + c.max) / 2, c.max] : c.vals ? c.vals.map((_, i) => i) : [0, 1]) { S[c.id] = v; const t = fmtCtl(c); assert(t && !/undefined|NaN/.test(t + c.name + c.info), c.id + ' ' + t); }
  for (const [, id] of CHECKLIST.at3) assert(!CTL[id] || has(CTL[id]), 'checklist asks for a missing control: ' + id);
  setPlane('at3'); assert(snap() === fresh, 'choosing it again starts over');

  start(); assert(!S.running && /battery/i.test(S.note), S.note);
  setCtl('batt', 1); start(); assert(!S.running && /choke/.test(S.note), S.note);
  setCtl('choke', 1); setCtl('throttle', .5); start(); assert(!S.running && /throttle closed/.test(S.note), S.note);
  setCtl('throttle', 0); setCtl('fuelValve', 0); start(); assert(S.running, 'fires on what the carburettors hold'); run(30); start(); assert(!S.running && /fuel/.test(S.note) && !/floor/.test(S.note), S.note);
  setPlane('at3');
  // its own checklist, top to bottom: each step must do what the next one needs
  const DO = { canopy: 0, pbrk: 1, fuelValve: 1, batt: 1, pump: 1, bcn: 1, throttle: 0, alt: 1, vol1: .6, xpdr: 1, dgSet: 40 }; let choked = false;
  for (const [name, id, ok] of CHECKLIST.at3) {
    if (id == 'ign') start(); else if (id == 'choke') { setCtl('choke', choked ? 0 : 1); choked = true; } else if (id == 'gOilP') run(6); else setCtl(id, DO[id]);
    run(.5); assert(ok(), 'checklist step not met: ' + name + ' ' + S.note);
  }
  assert(CHECKLIST.at3.every(l => l[2]()), 'all steps hold at the end');
  run(8); near(S.rpm, 1400, 1700, 'AT-3 idle'); assert(S.gyro > .9, 'electric gyros');
  setCtl('throttle', 1); run(6); near(S.rpm, 4950, 5150, 'AT-3 static full throttle'); near(S.rpm / Plane.now.gear, 2040, 2120, 'AT-3 propeller'); assert(S.alternator && S.amps > 0);
  S.ias = 110; run(5); near(S.rpm, 5300, 5800, 'AT-3 full throttle at 110 kt'); S.ias = 123; run(5); near(S.rpm, 5300, 5900, 'AT-3 at the red line');
  { const clear = S.rpm; setCtl('choke', 1); run(4); near(clear - S.rpm, 100, 700, 'rpm a forgotten choke costs'); setCtl('choke', 0); }
  setCtl('throttle', .7); S.ias = 100; run(5); const f0 = S.fuelL; run(360); near((f0 - S.fuelL) * 10 * 3.785, 14, 24, 'AT-3 litres/h'); assert.equal(S.fuelR, 0);
  setCtl('throttle', 0); S.ias = 62; run(8); near(S.rpm, 1500, 2600, 'AT-3 idle on approach');
  // hand lever: no battery needed, and it moves at once
  setCtl('batt', 0); S.flapPos = 0; for (const i of [1, 2, 3, 0]) { setCtl('flaps', i); run(2); assert.equal(S.flapPos, PLANES.at3.flaps[i]); }
  // engine out: windmills, relights when fuel is back, warm restart without choke
  S.ias = 80; setCtl('batt', 1); setCtl('fuelValve', 0); run(25); assert(!S.running); near(S.rpm / 2.43, 500, 1100, 'AT-3 windmill'); setCtl('fuelValve', 1); run(2); assert(S.running);
  S.ias = 0; setCtl('ign', 0); run(8); assert(!S.running && S.rpm === 0, S.rpm); start(); assert(S.running, 'warm start ' + S.note);

  setPlane('c152'); assert(snap() === clean, 'the 152 comes back as it was'); assert.equal(CTL.flaps.name, 'Wing flap switch');
  for (let i = 0; i < 5; i++) { setPlane('at3'); assert(snap() === fresh); setPlane('c152'); assert(snap() === clean); }
}
// ---- the An-2
{
  setPlane('an2'); assert(has(CTL.propRpm) && has(CTL.mixture) && !has(CTL.choke) && !has(CTL.canopy) && !has(CTL.propRpm, 'c152')); assert.equal(CTL.ign.vals[3], '1+2');
  for (const c of CONTROLS.filter(c => has(c))) for (const v of c.type == 'rng' ? [c.min, c.max] : c.vals ? c.vals.map((_, i) => i) : [0, 1]) { S[c.id] = v; const t = fmtCtl(c); assert(t && c.info && !/undefined|NaN/.test(t + c.name + c.info), c.id + ' ' + t); }
  for (const [, id] of CHECKLIST.an2) assert(!CTL[id] || has(CTL[id]), 'checklist asks for a missing control: ' + id);
  setPlane('an2'); near(S.boost, 755, 765, 'boost gauge at rest shows the air outside');
  const DO = { cargo: 0, pbrk: 1, fuelValve: 1, mixture: 1, propRpm: 1, gills: 1, batt: 1, bcn: 1, throttle: .15, alt: 1, vol1: .6, xpdr: 1, dgSet: 40 };
  for (const [name, id, ok] of CHECKLIST.an2) { if (id == 'ign') start(); else if (id == 'gOil') run(6); else if (id == 'prop' || id == 'primer') { nudge(id, 1); nudge(id, 1); } else setCtl(id, DO[id]); run(.5); assert(ok(), 'checklist step not met: ' + name + ' ' + S.note); }
  setCtl('throttle', 1); run(8); near(S.rpm, 2150, 2210, 'take-off rpm'); near(S.boost, 1030, 1060, 'take-off boost'); near(S.power, .97, 1.01, 'full power');
  setCtl('propRpm', .43); run(5); near(S.rpm, 1780, 1820, 'the governor holds the lever setting'); S.ias = 110; run(5); near(S.rpm, 1780, 1820, 'at any airspeed');
  setCtl('mixture', 0); run(8); assert(!S.running && S.power === 0); near(S.boost, 750, 765, 'boost with the engine stopped');
}
// ---- the Extra: one switch for battery and alternator, primed by the pump, three-way fuel selector, constant-speed propeller
{
  setPlane('e300'); assert(has(CTL.propRpm) && has(CTL.pump) && has(CTL.canopy) && has(CTL.gReset) && !has(CTL.flaps) && !has(CTL.primer) && !has(CTL.gReset, 'at3'));
  for (const c of CONTROLS.filter(c => has(c))) for (const v of c.type == 'rng' ? [c.min, c.max] : c.vals ? c.vals.map((_, i) => i) : [0, 1]) { S[c.id] = v; const t = fmtCtl(c); assert(t && c.info && !/undefined|NaN/.test(t + c.name + c.info), c.id + ' ' + t); }
  setPlane('e300'); const DO = { canopy: 0, pbrk: 1, fuelValve: 1, propRpm: 1, mixture: 1, throttle: .15, batt: 1, pump: 1, strobe: 1, vol1: .6 };
  for (const [name, id, ok] of CHECKLIST.e300) { assert(!CTL[id] || has(CTL[id]), 'checklist asks for a missing control: ' + id); if (id == 'ign') start(); else if (id == 'gOil') run(6); else setCtl(id, DO[id]); run(id == 'pump' ? 4 : .5); assert(ok(), 'checklist step not met: ' + name + ' ' + S.note); }
  setCtl('throttle', 1); run(8); near(S.rpm, 2650, 2710, 'take-off rpm'); near(S.boost / 25.4, 27, 30, 'take-off manifold pressure'); setCtl('propRpm', .7); run(5); near(S.rpm, 2350, 2390, 'the governor holds the lever setting');
  const [l, r] = [S.fuelL, S.fuelR]; run(20); assert(S.fuelL < l && S.fuelR === r, 'burns from the fuselage tank'); setCtl('fuelValve', 2); run(30); assert(!S.running, 'empty wing tanks stop the engine');
}
console.log('systems ok');
