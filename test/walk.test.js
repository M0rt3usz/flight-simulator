// Walking and bumping into things. Run: node test/walk.test.js
const assert = require('assert'), Walk = require('../js/walk.js'), fs = require('fs');
const list = f => eval(fs.readFileSync(__dirname + '/../js/' + f, 'utf8').match(/^\s*solid: (\[\[.*\]\]),$/m)[1]);   // the real boxes, so they cannot drift apart
const planes = { c152: list('cockpit.js'), at3: list('at3.js'), an2: list('an2.js'), e300: list('e300.js') }, hangar = { x: 30, z: 60, hx: 13, hz: 10, ry: .9 };
const gap = (p, b) => { const c = Math.cos(b.ry), s = Math.sin(b.ry), dx = p.x - b.x, dz = p.z - b.z; return Math.hypot(Math.max(0, Math.abs(dx * c - dz * s) - b.hx), Math.max(0, Math.abs(dx * s + dz * c) - b.hz)); };
const free = (p, all, what) => { for (const b of all) assert(gap(p, b) > .27, `${what} at ${p.x.toFixed(2)}, ${p.z.toFixed(2)}`); };

for (const id in planes) for (const hdg of [40, 130, 287]) {
  const all = [...Walk.boxes(planes[id], 5, 6, hdg), hangar], st = Walk.spot(5, 6, hdg, all, undefined, id == 'an2' ? 1.7 : 1); free(st, all, id + ' start');
  const side = Math.hypot(st.x - 5, st.z - 6); assert(side > 3 && side < 14);
  // from every direction, at 60 and at 8 frames a second, straight at the airplane and at the hangar
  for (const goal of [[5, 6], [30, 60]]) for (let a = 0; a < 360; a += 5) for (const step of [.03, .57]) {
    const p = { x: goal[0] + 30 * Math.cos(a), z: goal[1] + 30 * Math.sin(a) }; if (all.some(b => gap(p, b) < .5)) continue;
    for (let i = 0; i < 60 / step; i++) { const dx = goal[0] - p.x, dz = goal[1] - p.z, d = Math.hypot(dx, dz) || 1; Walk.move(p, dx / d * step, dz / d * step, all); }
    free(p, all, id);
  }
  // wandering about never gets inside and never gets stuck
  const p = { ...st }; let s = 7; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 3000; i++) { const a = rnd() * 7; for (let k = 0; k < 5; k++) Walk.move(p, Math.cos(a) * .2, Math.sin(a) * .2, all); free(p, all, id + ' wander'); if (Math.hypot(p.x - 5, p.z - 6) > 16) Object.assign(p, st); }
  const far = [0, 1, 2, 3, 4, 5, 6, 7].map(k => { const q = { ...p }; Walk.move(q, Math.cos(k * .785) * .3, Math.sin(k * .785) * .3, all); return Math.hypot(q.x - p.x, q.z - p.z); }); assert(Math.max(...far) > .25, 'stuck');
}
{ // heading 130 puts the nose along +x
  const [b] = Walk.boxes([[-1, 1, -10, -8]], 0, 0, 130); assert(Math.abs(b.x - 9) < 1e-9 && Math.abs(b.z) < 1e-9); }
{ // slides along a wall
  const wall = [{ x: 0, z: 0, hx: 10, hz: 1, ry: 0 }], p = { x: -5, z: 2 }; for (let i = 0; i < 100; i++) Walk.move(p, .05, -.05, wall); assert(Math.abs(p.x) < .01 && Math.abs(p.z - 1.28) < .01, JSON.stringify(p)); }
{ // same distance at any frame rate, and water is a shore you can follow
  const a = { x: 0, z: 0 }, b = { x: 0, z: 0 }; for (let i = 0; i < 120; i++) Walk.move(a, 1.9 / 120, 0, []); for (let i = 0; i < 10; i++) Walk.move(b, .19, 0, []); assert(Math.abs(a.x - 1.9) < 1e-9 && Math.abs(b.x - 1.9) < 1e-9);
  const p = { x: 0, z: 0 }; for (let i = 0; i < 100; i++) Walk.move(p, .05, .05, [], (x, z) => z > 1); assert(p.z <= 1 && p.x > 4.9); }
console.log('walk ok');
