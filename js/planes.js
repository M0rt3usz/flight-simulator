// What makes each airplane different: weights, aerodynamics, engine and systems. No DOM or three.js, so the tests can run it in Node.
// AT-3 sizes, weights, speeds, flap and tail angles are from the EASA data sheet A.021; the coefficients are fitted to its published speeds and climb.
const PLANES = {
  c152: {
    id: 'c152', name: 'Cessna 152', gear: 1, flaps: [0, 10, 20, 30], flapRate: 4, flapBus: 'cbFlap',
    fuel: [10.5, 11.5], tank: 13, volts: 28,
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
    fuel: [15, 0], tank: 17.2, volts: 14,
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
};
const Plane = { now: PLANES.c152 };   // the one being flown; change it with setPlane() in systems.js
if (typeof module != 'undefined') module.exports = { PLANES, Plane };
