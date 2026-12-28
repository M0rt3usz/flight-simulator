# Flyable Cessna 152 and Aero AT-3: contract between the parts

Tests: `node test/systems.test.js`, `node test/flight.test.js`; in the page console: test/pick.js (all controls), test/fly.js (autopilot), test/keys.js (keyboard).

Goal: the existing interactive Cessna 152 (three.js 0.160 UMD, plain classic scripts, no build step) becomes a browser
flight simulator. Original work: take no name, text, code, or asset from any other simulator or website.

Script order: three, planes.js, systems.js, flight.js, geom.js, airframe.js, cockpit.js, at3.js, world.js, flightui.js, flightsound.js, main.js.
Classic scripts share ONE global lexical scope, so a duplicate top-level const/let/function breaks the page. Declare only the
globals listed here at top level; wrap everything else in a block `{ }` or IIFE. geom.js already declares:
PI sin cos abs min max sign sqrt pow hypot clamp lerp smooth V curve surf std M mesh group at tube rod rbox canvas ... (read it).
flight.js loads BEFORE geom.js and also runs in Node: it must not use those names from outside, nor declare them at top level.

## Frame
Metres, seconds, radians unless named otherwise. World axes = the parked airplane's axes: +X right wing, +Y up, -Z nose.
World -Z is heading 040, world +X is heading 130. Heading increases turning right. Ground at the airport is y = 0.
Airplane origin: firewall station, on the ground plane under the parked airplane (wheels touch y = 0). Nose is body -Z.
main.js keeps the airplane at the scene origin and moves the world: world group `land` gets the inverse airplane pose.

## Files and owners (edit ONLY your own files)
| File | Owner | Globals it declares |
|---|---|---|
| js/flight.js, test/flight.test.js | physics | `F`, `stepFlight`, `resetFlight` |
| js/world.js, test/world.html | world | `World` |
| js/flightui.js, css/flight.css | ui | `FlightUI` |
| js/cockpit.js, js/systems.js, test/systems.test.js | instruments | nothing new |
| js/flightsound.js | sound | `FlightSound` |
| js/main.js, index.html, js/geom.js, js/airframe.js | lead | - |

## planes.js and switching airplanes
`PLANES.c152`, `PLANES.at3` = everything that differs in flight and systems; `Plane.now` = the one being flown. Change it only with
`setPlane(id)` (systems.js): it swaps control names and `vals`, and resets `S`. `has(c)` = the current airplane has control c.
`CHECKLIST` is `{ c152: [...], at3: [...] }`. S.rpm is engine speed; the propeller turns S.rpm / Plane.now.gear.

## Controls (existing global `S`, js/systems.js; always write through `setCtl(id, v)`)
S.pitch -1..1 (+ = yoke back, nose up), S.roll -1..1 (+ = right), S.rudder -1..1 (+ = right), S.throttle 0..1, S.mixture, S.carb,
S.trim -1..1 (+ = nose up), S.flaps 0..3 (switch), S.flapPos (actual degrees, up to Plane.now.flaps[3]), S.pbrk 0/1, S.chocks 0/1, S.rpm, S.running,
S.fuelL, S.fuelR (US gal), S.pitotCover, S.doorL/R. New, plain state fields: S.brake 0..1 (toe brakes, written by ui; read by physics),
S.ias (knots, copied from F by main each frame; systems.js uses it so the prop windmills/unloads with speed).

## flight.js
    F = {
      pos:{x,y,z}, vel:{x,y,z} (world m/s), q:{x,y,z,w} (body to world), omega:{x,y,z} (body rad/s),
      ias, tas, gs (knots), altFt (true altitude, ft), aglFt (wheels above terrain), vs (ft/min), pitch, bank, hdg (degrees; bank + = right),
      alpha, beta (degrees), g (load factor), turnRate (deg/s, + = right), slip (-1..1, ball position, + = ball to the right),
      stall (0..1, warning horn from about .3; 1 = fully stalled), onGround (bool), surface ('runway'|'taxi'|'grass'|'water'),
      gear:[nose,left,right] compression 0..1, crashed ('' or a short plain-English reason),
      wind:{x,y,z} world m/s, turbulence 0..1,
      touchdown: null or { fpm, ias, bank, pitch, x, z, surface, t } for the latest landing contact after being airborne >3 s,
      airborneT (seconds since last leaving the ground), t }
    stepFlight(dt, ground)    integrates with fixed internal substeps; ground = { height(x,z), surface(x,z) }. Reads S. No three.js, no DOM.
    resetFlight(where)        'ramp' = origin, hdg 040, parked | 'runway' = lined up on 13 | 'final' = 2 NM out on 13 at 3 deg, 65 kt, trimmed |
                              'air' = 3000 ft over the field, 95 kt level | or { pos, hdg, ias, vs }. Only F (not S). Returns suggested
                              { throttle, trim, flaps, flapPos } for a stable start.
Node: `S` comes from require('./systems.js') when module is defined.

## world.js
    World = { group (THREE.Group; everything static in the world, world frame), height(x,z), surface(x,z),
              runway: { x0, z0, x1, z1, width, hdg: 130, name: '13/31' },     // from the 13 threshold to the 31 threshold
              fields: [{ name, x, z, elev, hdg, length, width }],              // the home field first, then at least one more
              places: [{ name, x, z, kind }],                                 // town, lake, hill, VOR... for map and navigation
              vor: { x, z, mhz: 113.0, name }, ndb: { x, z, khz: 350, name },
              update(dt, camWorldPos, night), setNight(bool) }
Home runway 13/31: centre line z = -120, x from -500 to 500, 23 m wide, at y = 0. The parking apron (72 x 72 m centred on (0, 6)),
hangars and the taxiway link stay near the origin. Flying area at least 24 km square, camera far plane 40 km, fog handled by main.

## flightui.js (needs DOM; appends its own elements to #stage)
    FlightUI = { init({ start, setCam, onPause }), update(dt), mode ('explore'|'fly'), paused (bool) }
start(where, {engine:bool}) is provided by main: resets airplane and systems, sets mode. setCam(name): 'cockpit'|'chase'|'tower'|'free'.
main calls update(dt) every frame, after physics. FlightUI reads F, S, World; writes controls through setCtl.

## flightsound.js
    FlightSound = { init(audioContext, outputNode), update(on, inside) }      // wind, stall horn, tyres, touchdown chirp, crash

## House style
Compact modern JS like the existing files, comments only for a why. Accessible UI (44 px targets, focus visible, aria), honours
prefers-reduced-motion. No new dependency. No network assets. The rest of the page: maroon/gold/cream, Barlow and Barlow Condensed.
