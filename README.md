# Cessna 152, AT-3, An-2 and Extra 300 flight simulator

A flight simulator that runs in the browser, with four airplanes: a Cessna 152, an Aero AT-3, the Antonov An-2 SP-DLA, painted as it was for the first An-2 flight round the world in 1997, and the Extra 300L, an aerobatic airplane that loops, rolls, spins, tumbles and flies upside down. Every switch, lever and knob in the cockpits works. A start menu lets you choose the airplane, the time of day, the wind and the flight. You can start the engine by the checklist, fly a circuit, or walk round the parked airplane.

## Run it

Serve the folder and open the page (three.js and the fonts load from the internet):

```
python -m http.server 8152
```

Then go to http://localhost:8152/

## Keys

| Key | Does |
|---|---|
| X | Mouse steering on and off: the airplane banks and tilts to where the pointer is, scroll for power |
| Arrows | Pitch and bank |
| W, S | Power |
| A, D | Rudder and ground steering |
| F, Shift F | Flaps down, flaps up |
| T, G | Trim |
| B or Space | Brakes |
| C | Next camera |
| I | Descriptions of controls on and off, when parked |
| M | Map |
| U | Clear the screen, and back |
| Esc | Menu |
| V | Free camera on and off: W A S D to move, E and Q up and down, Shift for speed, drag to look |

Choose **Get out and walk** under the camera icon when stopped: W A S D to walk, Shift to run, E to get back in.

## Aerobatics

Choose the Extra 300L and **Practise aerobatics**: it goes through the figures one by one and waits until each is done. With the keys, hold the down arrow for a loop and left or right for a roll; let go upside down and it stays upside down. An arrow and a rudder key together make a snap roll or a spin. Stop a spin with the opposite rudder key. The strip at the bottom shows the g; the G-meter on the panel also keeps the highest and lowest, until its red button is pressed.

## Tests

```
node test/systems.test.js
node test/flight.test.js
node test/walk.test.js
```

Paste `test/pick.js`, `test/keys.js`, `test/mouse.js` and `test/ui.js` into the page's console, once for each airplane: they answer `ok`, `FAIL` or a list of what is bad. `test/loose.js` lists parts of the airplane that touch nothing (about half a minute). `test/perf.js` measures how long a picture takes in each airplane. `test/aero.js` flies the Extra's whole aerobatics lesson. `test/fly.js` is an autopilot to fly with from the console.

## How it is put together

Plain scripts, no build step. `planes.js` holds each airplane's numbers, `systems.js` the engine and electrics, `flight.js` the flight model, `airframe.js` and `cockpit.js` the Cessna, `at3.js` and `at3wing.js` the AT-3, `an2.js`, `an2wing.js` and `an2cab.js` the An-2, `e300.js` and `e300cab.js` the Extra, `world.js` the scenery, `walk.js` walking, `freecam.js` the free camera, `light.js` the sun and shadows, `mirror.js` the reflections in puddles and water, `fx.js` ambient occlusion, motion blur, bloom and light beams, `main.js` the camera and controls.

`tex/` holds photographed surfaces from [Poly Haven](https://polyhaven.com) (CC0, free for any use), evened out and packed: `_c` is colour, `_n` bumps in red and green and roughness in blue. The pictures of the airplanes in the menu were taken in the simulator itself.

This is a game, not a training device. It is not connected with Cessna, Aero, Antonov, PZL Mielec, Extra or the sponsors whose names were on SP-DLA.
