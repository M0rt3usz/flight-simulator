// What makes each airplane different: weights, aerodynamics, engine and systems. No DOM or three.js, so the tests can run it in Node.
// An-2 sizes and weights are the maker's; rpm, boost and gear ratio are the ASz-62IR's; the coefficients are fitted to its published climb, cruise and top speed.
// Extra 300L sizes, weights, speeds and limits are from its handbook and type certificate; the coefficients are fitted to its published climb, top speed, stall and roll rate.
// AT-3 sizes, weights, speeds, flap and tail angles are from the EASA data sheet A.021; the coefficients are fitted to its published speeds and climb.
const PLANES = {
  c152: {
    id: 'c152', name: 'Cessna 152', gear: 1, flaps: [0, 10, 20, 30], flapRate: 4, flapBus: 'cbFlap',
    fuel: [10.5, 11.5],
    v: { rotate: 50, climb: 67, approach: 62, glide: 60, vfe: 85, vne: 149 }, gMax: 6.6, gMin: -2.6,
    rpm: { idle: 640, full: 2280, unload: 13.5, burn: [.8, 5.6, 2350], alternator: 700, crank: 170 },
    aero: {
      EMPTY: 697, AREA: 14.9, SPAN: 10.2, CHORD: 1.47, IX: 1250, IY: 2000, IZ: 950, CG: [0, 1.15, .90],
      WING_X: 2.3, WING_Y: .9, WING_Z: .15, SLOPE: 5.2, CL0: .30, STALL: .40, SOFT: .042, DIHEDRAL: .062, INDUCED: .061, BODY: .026,
      FLAP_CL: .72, FLAP_CD: [.018, .042], FLAP_CM: .11, FLAP_STALL: .055, POST: .8, BLANKET: .45, AFT: .3, YAWD: 2, TWIST: .041,
      TAIL_S: 2.65, TAIL_Z: 4.4, TAIL_Y: .23, TAIL_A: 3.9, ELEV: [.37, .16], TRIM: .075, TAIL_SET: .035, FIN_S: 1.4, FIN_Z: 4.65, FIN_Y: .6, FIN_A: 2.7,
      PROP_D: 1.75, PROP: [.0977, .05, .06], PROP_AT: [.03, -1.8],
      NOSE: [0, -.05, -.27, .18], MAIN: [1.155, -.07, 1.23, .22], SKID: [0, 1.1, 5.62],
      HARD: [[-5.1, 2.1, 1.25, 'A wing tip hit the ground.'], [5.1, 2.1, 1.25, 'A wing tip hit the ground.'], [0, .3, -.93, 'The propeller hit the ground.'],
        [0, 2.15, 1.3, 'The airplane turned over.'], [0, 2.56, 6, 'The airplane turned over.'], [0, .6, .9, 'The belly hit the ground.']],
    },
  },
  at3: {
    id: 'at3', name: 'Aero AT-3', gear: 2.43, flaps: [0, 15, 30, 40], flapRate: 26, flapBus: null,   // hand lever, no motor
    fuel: [15, 0],
    v: { rotate: 48, climb: 67, approach: 62, glide: 65, vfe: 85, vne: 123 }, gMax: 5.7, gMin: -2.25,
    rpm: { idle: 1500, full: 5050, unload: 28.4, burn: [1, 5.4, 5500], alternator: 1650, crank: 420 },
    aero: {
      EMPTY: 535, AREA: 9.3, SPAN: 7.55, CHORD: 1.23, IX: 720, IY: 1080, IZ: 470, CG: [0, .95, .77],
      WING_X: 1.75, WING_Y: -.32, WING_Z: .01, SLOPE: 4.7, CL0: .28, STALL: .36, SOFT: .045, DIHEDRAL: .075, INDUCED: .068, BODY: .031,
      FLAP_CL: .70, FLAP_CD: [.022, .05], FLAP_CM: .09, FLAP_STALL: .05, POST: .8, BLANKET: .2, AFT: .5, YAWD: 2, TWIST: .040,
      TAIL_S: 1.8, TAIL_Z: 3.45, TAIL_Y: .0, TAIL_A: 3.7, ELEV: [.27, .175], TRIM: .06, TAIL_SET: .045, FIN_S: .95, FIN_Z: 3.6, FIN_Y: .65, FIN_A: 2.5,
      PROP_D: 1.73, PROP: [.120, .068, 0], PROP_AT: [.25, -1.83],
      NOSE: [0, -.05, -.38, .165], MAIN: [1.16, -.06, .97, .19], SKID: [0, .72, 4.35],
      HARD: [[-3.77, .72, 1.1, 'A wing tip hit the ground.'], [3.77, .72, 1.1, 'A wing tip hit the ground.'], [0, .335, -1.06, 'The propeller hit the ground.'],
        [0, 1.63, 1.28, 'The airplane turned over.'], [0, 2.2, 4.7, 'The airplane turned over.'], [0, .53, .9, 'The belly hit the ground.']],
    },
  },
  an2: {
    id: 'an2', name: 'Antonov An-2', gear: 16 / 11, flaps: [0, 15, 30, 40], flapRate: 5, flapBus: 'cbFlap',
    fuel: [110, 110],   // US gallons, of 158 a side
    v: { rotate: 45, climb: 76, approach: 68, glide: 75, vfe: 84, vne: 162 }, gMax: 5.5, gMin: -2,
    rpm: { idle: 600, full: 2500, unload: 14.5, burn: [4, 78], alternator: 1000, crank: 90, governor: [1500, 2200], boost: [330, 720] },   // full: with the blades fully fine. The governor holds what the propeller lever asks for. boost: mm of mercury at idle, and what full throttle adds
    aero: {
      EMPTY: 3700, AREA: 71.5, SPAN: 18.17, CHORD: 2.27, IX: 20400, IY: 34800, IZ: 17200, CG: [0, 2.4, 2.03],   // both wings as one: area together, span of the upper
      WING_X: 4.1, WING_Y: .75, WING_Z: .16, SLOPE: 4.3, CL0: .38, STALL: .41, SOFT: .045, DIHEDRAL: .05, INDUCED: .098, BODY: .021,
      FLAP_CL: .95, FLAP_CD: [.03, .06], FLAP_CM: .21, FLAP_STALL: .05, POST: .8, BLANKET: .3, AFT: .5, YAWD: 2, TWIST: .044,
      TAIL_S: 12.3, TAIL_Z: 7.0, TAIL_Y: 1.6, TAIL_A: 3.7, ELEV: [.37, .18], TRIM: .085, TAIL_SET: .012, FIN_S: 5.85, FIN_Z: 7.6, FIN_Y: 2, FIN_A: 2.5,
      PROP_D: 3.6, POWER: 746000, RATED: 1.058, RIG: 3.4, PROP_AT: [.04, -3.35],
      NOSE: [0, 1.63, 9.13, .24, 1.73], MAIN: [1.78, -.12, 1.19, .30], SKID: [0, 2.4, 10.3],   // NOSE is the tail wheel; its last number is how high it stands above the main wheels when the airplane is level
      HARD: [[-7.15, 1.95, 2.5, 'A wing tip hit the ground.'], [7.15, 1.95, 2.5, 'A wing tip hit the ground.'], [-9, 4.05, 2.6, 'A wing tip hit the ground.'], [9, 4.05, 2.6, 'A wing tip hit the ground.'], [0, .64, -1.32, 'The propeller hit the ground.'],
        [0, 4.3, 2.4, 'The airplane turned over.'], [0, 6, 9.5, 'The airplane turned over.'], [0, 1.53, 2, 'The belly hit the ground.']],
    },
  },
  e300: {
    id: 'e300', name: 'Extra 300L', gear: 1, flaps: [0], flapRate: 1, flapBus: null, aerobatic: true,   // aerobatic: the keys, the mouse and the camera let it go all the way round
    fuel: [12, 0],   // US gallons: the aerobatic and centre tank, then the wing tanks, which stay empty for aerobatics
    v: { rotate: 62, climb: 90, approach: 80, glide: 80, vfe: 999, vne: 220, air: 150 }, gMax: 15, gMin: -15,   // breaks at one and a half times the 10 g it is allowed
    rpm: { idle: 700, full: 3000, unload: 13, burn: [1.5, 22], alternator: 900, crank: 160, governor: [1600, 2700], boost: [250, 490] },
    aero: {
      EMPTY: 765, AREA: 10.7, SPAN: 8, CHORD: 1.4, IX: 1150, IY: 1600, IZ: 560, CG: [0, 1.2, .76],
      WING_X: 1.75, WING_Y: -.15, WING_Z: -.08, SLOPE: 4.6, CL0: 0, STALL: .385, NEG: .385, SOFT: .02, DIHEDRAL: 0, INDUCED: .068, BODY: .021, CM0: 0, SIDE: .8,   // a symmetric wing without dihedral flies the same either way up
      FLAP_CL: 0, FLAP_CD: [0, 0], FLAP_CM: 0, FLAP_STALL: 0, POST: .8, BLANKET: .2, AFT: .6, YAWD: 4, SNAP: .6, TWIST: .155,
      TAIL_S: 2.56, TAIL_Z: 3.65, TAIL_Y: .34, TAIL_A: 3.7, ELEV: [.32, .32], TRIM: .1, TAIL_SET: 0, FEEL: 9000, FIN_S: 1.6, FIN_Z: 4.1, FIN_Y: .6, FIN_A: 2.6, RUD: .3,
      PROP_D: 2, POWER: 224000, RATED: 1.225, RIG: .5, GYRO: 1.1, PROP_AT: [.11, -1.93],
      NOSE: [0, .88, 5.49, .1, .91], MAIN: [.9, -.05, .3, .16], SKID: [0, 1.0, 5.3],
      HARD: [[-4, 1.05, 1, 'A wing tip hit the ground.'], [4, 1.05, 1, 'A wing tip hit the ground.'], [0, .31, -1.17, 'The propeller hit the ground.'],
        [0, 2.0, 1.8, 'The airplane turned over.'], [0, 2.55, 5, 'The airplane turned over.'], [0, .78, .5, 'The belly hit the ground.']],
    },
  },
};
const Plane = { now: PLANES.c152 };   // the one being flown; change it with setPlane() in systems.js
if (typeof module != 'undefined') module.exports = { PLANES, Plane };
