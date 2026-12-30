# How the parts talk to each other

Plain scripts share ONE global scope, so a second top-level const, let or function of the same name breaks the page: wrap new code in a block or a function.
`planes.js`, `systems.js`, `flight.js` and `walk.js` also run in Node for the tests, so they must not use names from `geom.js` while loading.

## Frame
Metres, seconds, radians unless named otherwise. World axes = the parked airplane's axes: +X right wing, +Y up, -Z nose.
World -Z is heading 040, world +X is heading 130. Heading increases turning right. Ground at the airport is y = 0.
Airplane origin: firewall station, on the ground plane under the parked airplane (wheels touch y = 0). Nose is body -Z.
main.js keeps the airplane at the scene origin and moves the world: world group `land` gets the inverse airplane pose.

## planes.js and switching airplanes
`PLANES.c152`, `PLANES.at3`, `PLANES.an2`, `PLANES.e300` = everything that differs in flight and systems; `Plane.now` = the one being flown. Change it only with
`setPlane(id)` (systems.js): it swaps control names and `vals`, and resets `S`. `has(c)` = the current airplane has control c.
`CHECKLIST` is `{ c152: [...], at3: [...], an2: [...], e300: [...] }`. S.rpm is engine speed; the propeller turns S.rpm / Plane.now.gear.

## Controls (existing global `S`, js/systems.js; always write through `setCtl(id, v)`)
S.pitch -1..1 (+ = yoke back, nose up), S.roll -1..1 (+ = right), S.rudder -1..1 (+ = right), S.throttle 0..1, S.mixture, S.carb,
S.trim -1..1 (+ = nose up), S.flaps 0..3 (switch), S.flapPos (actual degrees, up to Plane.now.flaps[3]), S.pbrk 0/1, S.chocks 0/1, S.rpm, S.running,
S.fuelL, S.fuelR (US gal), S.pitotCover, S.doorL/R. Plain state fields: S.brake 0..1 (toe brakes, written by ui; read by physics),
S.ias (knots, copied from F by main each frame; systems.js uses it so the prop windmills/unloads with speed).

## flight.js
    F = {
      pos:{x,y,z}, vel:{x,y,z} (world m/s), q:{x,y,z,w} (body to world), omega:{x,y,z} (body rad/s),
      ias, tas, gs (knots), altFt (true altitude, ft), aglFt (wheels above terrain), vs (ft/min), pitch, bank, hdg (degrees; bank + = right),
      alpha, beta (degrees), g (load factor), turnRate (deg/s, + = right), slip (-1..1, ball position, + = ball to the right),
      stall (0..1, warning horn from about .3, in the Extra .7; 1 = fully stalled), onGround (bool), surface ('runway'|'taxi'|'grass'|'water'),
      gear:[nose,left,right] compression 0..1, crashed ('' or a short plain-English reason),
      wind:{x,y,z} world m/s, turbulence 0..1,
      touchdown: null or { fpm, ias, bank, pitch, x, z, surface, t } for the latest landing contact after being airborne >3 s,
      airborneT (seconds since last leaving the ground), t }
    stepFlight(dt, ground)    integrates with fixed internal substeps; ground = { height(x,z), surface(x,z) }. Reads S. No three.js, no DOM.
    resetFlight(where)        'ramp' = origin, hdg 040, parked | 'runway' = lined up on 13 | 'final' = 2 NM out on 13 at 3 deg, approach speed, trimmed |
                              'air' = 3000 ft over the field, 95 kt level | or { pos, hdg, ias, vs }. Only F (not S). Returns suggested
                              { throttle, trim, flaps, flapPos, rpm } for a stable start.
Node: `S` comes from require('./systems.js') when module is defined.
