// Aircraft state + systems logic. No DOM or three.js here, so test/systems.test.js can run it in Node.
const planes = typeof module != 'undefined' ? require('./planes.js') : { PLANES, Plane }, spec = () => planes.Plane.now;
const IGN = ['OFF', 'R', 'L', 'BOTH', 'START'];
const pct = v => Math.round(v * 100) + '%';
const deg3 = v => String(Math.round(v) % 360 || 360).padStart(3, '0') + '°';
const onoff = ['Off', 'On'];

// type: sw = two-position, sel = detents, rng = continuous, push = momentary
// where: in = cockpit, out = exterior
const CONTROLS = [
  // --- engine and fuel
  { id: 'throttle', grp: 'Engine', name: 'Throttle', type: 'rng', min: 0, max: 1, step: .05, init: 0, fmt: v => pct(v) + ' open', info: 'Push in for power. Static full-throttle RPM is about 2,300.' },
  { id: 'mixture', grp: 'Engine', name: 'Mixture', type: 'rng', min: 0, max: 1, step: .1, init: 0, tog: 1, fmt: v => v > .97 ? 'Full rich' : v < .03 ? 'Idle cut-off' : pct(v), info: 'Red vernier knob. In is rich, fully out shuts the engine down.' },
  { id: 'carb', grp: 'Engine', name: 'Carburettor heat', type: 'rng', min: 0, max: 1, step: .25, init: 0, tog: 1, fmt: v => v > .97 ? 'Hot' : v < .03 ? 'Cold' : pct(v) + ' hot', info: 'Pull for heated, unfiltered air. RPM drops slightly.' },
  { id: 'propRpm', only: 'an2 e300', grp: 'Engine', name: 'Propeller lever', type: 'rng', min: 0, max: 1, step: .1, init: 1, fmt: v => { const [a, b] = spec().rpm.governor || [1500, 2200]; return (a + (b - a) * v).toFixed(0) + ' RPM'; }, info: 'Blue. Sets the engine speed the governor holds by turning the four blades: fully forward for take-off and landing, about 1,800 for cruise.' },
  { id: 'gills', only: 'an2', grp: 'Engine', name: 'Cowl flaps', type: 'rng', min: 0, max: 1, step: .25, init: 1, fmt: v => v < .03 ? 'Closed' : pct(v) + ' open', info: 'The ring of flaps behind the cowling lets the cooling air out. Open on the ground and in the climb, nearly closed in cruise.' },
  { id: 'oilCool', only: 'an2', grp: 'Engine', name: 'Oil cooler flap', type: 'rng', min: 0, max: 1, step: .25, init: .5, fmt: v => v < .03 ? 'Closed' : pct(v) + ' open', info: 'Flap at the back of the oil cooler under the nose.' },
  { id: 'choke', only: 'at3', grp: 'Engine', name: 'Choke', type: 'rng', min: 0, max: 1, step: .25, init: 0, tog: 1, fmt: v => v < .03 ? 'Off' : pct(v), info: 'Pull for a cold start with the throttle closed. Push it back in once the engine runs smoothly, or it costs power.' },
  { id: 'pump', only: 'at3 e300', grp: 'Engine', name: 'Electric fuel pump', type: 'sw', init: 0, info: 'Backs up the engine pump. On for start, take-off and landing.' },
  { id: 'primer', grp: 'Engine', name: 'Primer', type: 'push', info: 'Each click is one stroke of raw fuel into the cylinders. A cold engine needs 1 to 3.' },
  { id: 'ign', grp: 'Engine', name: 'Ignition switch', type: 'sel', vals: IGN, init: 0, info: 'Key switch. Click past BOTH for START; it springs back by itself. Right-click goes back one position.' },
  { id: 'fuelValve', grp: 'Engine', name: 'Fuel shutoff valve', type: 'sw', vals: ['Off', 'On'], init: 1, info: 'Red handle on the floor. The 152 has no tank selector: both tanks feed together.' },
  // --- electrical
  { id: 'batt', grp: 'Electrical', name: 'Master switch, BAT', type: 'sw', init: 0, info: 'Right half of the red split rocker. Connects the 24 V battery to the bus.' },
  { id: 'alt', grp: 'Electrical', name: 'Master switch, ALT', type: 'sw', init: 0, info: 'Left half of the red split rocker. Turns on the 28 V alternator field.' },
  { id: 'dome', grp: 'Lights', name: 'Dome light', type: 'sw', init: 0, info: 'Overhead cabin light.' },
  { id: 'nav', grp: 'Lights', name: 'Navigation lights', type: 'sw', init: 0, info: 'Red left, green right, white tail.' },
  { id: 'strobe', grp: 'Lights', name: 'Strobe lights', type: 'sw', init: 0, info: 'White wing-tip anti-collision strobes.' },
  { id: 'bcn', grp: 'Lights', name: 'Beacon', type: 'sw', init: 0, info: 'Flashing red light on top of the fin. On before engine start.' },
  { id: 'taxi', grp: 'Lights', name: 'Taxi light', type: 'sw', init: 0, info: 'Lower lamp angle, in the nose cowl.' },
  { id: 'land', grp: 'Lights', name: 'Landing light', type: 'sw', init: 0, info: 'Bright lamp in the nose cowl.' },
  { id: 'pitot', grp: 'Electrical', name: 'Pitot heat', type: 'sw', init: 0, info: 'Heats the pitot tube under the left wing. Watch the ammeter.' },
  { id: 'panelLt', grp: 'Lights', name: 'Panel light dimmer', type: 'rng', min: 0, max: 1, step: .1, init: .7, fmt: pct, info: 'Instrument lighting. Needs battery power; most visible at night.' },
  { id: 'radioLt', grp: 'Lights', name: 'Radio light dimmer', type: 'rng', min: 0, max: 1, step: .1, init: .9, fmt: pct, info: 'Brightness of the radio digits.' },
  // --- flight controls
  { id: 'roll', grp: 'Flight controls', name: 'Control yoke, roll', type: 'rng', min: -1, max: 1, step: .2, init: 0, centre: 1, fmt: v => Math.abs(v) < .03 ? 'Neutral' : pct(Math.abs(v)) + (v < 0 ? ' left' : ' right'), info: 'Drag the yoke sideways for ailerons, up and down for elevator. Click to centre.' },
  { id: 'pitch', grp: 'Flight controls', name: 'Control yoke, pitch', type: 'rng', min: -1, max: 1, step: .2, init: 0, centre: 1, fmt: v => Math.abs(v) < .03 ? 'Neutral' : pct(Math.abs(v)) + (v < 0 ? ' forward' : ' back'), info: 'Moves the elevator.' },
  { id: 'rudder', grp: 'Flight controls', name: 'Rudder pedals', type: 'rng', min: -1, max: 1, step: .25, init: 0, centre: 1, fmt: v => Math.abs(v) < .03 ? 'Neutral' : pct(Math.abs(v)) + (v < 0 ? ' left' : ' right'), info: 'Moves the rudder and steers the nose wheel. Drag sideways, click to centre.' },
  { id: 'trim', grp: 'Flight controls', name: 'Elevator trim wheel', type: 'rng', min: -1, max: 1, step: .1, init: 0, fmt: v => Math.abs(v) < .03 ? 'Take-off' : pct(Math.abs(v)) + (v < 0 ? ' nose down' : ' nose up'), info: 'Moves the tab on the right elevator.' },
  { id: 'flaps', grp: 'Flight controls', name: 'Wing flap switch', type: 'sel', vals: ['Up', '10°', '20°', '30°'], init: 0, info: 'Electric flaps. Needs battery power and the FLAP breaker; watch them travel outside.' },
  { id: 'trimRoll', only: 'an2', grp: 'Flight controls', name: 'Aileron trim switch', type: 'rng', min: -1, max: 1, step: .1, init: 0, fmt: v => Math.abs(v) < .03 ? 'Neutral' : pct(Math.abs(v)) + (v < 0 ? ' left' : ' right'), info: '' },
  { id: 'trimYaw', only: 'an2', grp: 'Flight controls', name: 'Rudder trim switch', type: 'rng', min: -1, max: 1, step: .1, init: 0, fmt: v => Math.abs(v) < .03 ? 'Neutral' : pct(Math.abs(v)) + (v < 0 ? ' left' : ' right'), info: 'Electric tab on the rudder.' },
  { id: 'tailLock', only: 'an2', grp: 'Flight controls', name: 'Tail wheel lock', type: 'sw', vals: ['Free', 'Locked'], init: 0, info: 'Holds the tail wheel straight for take-off and landing. Free it to turn while taxiing.' },
  { id: 'pbrk', grp: 'Flight controls', name: 'Parking brake', type: 'sw', vals: ['Released', 'Set'], init: 1, info: 'Pull handle under the left panel.' },
  // --- instruments
  { id: 'baro', grp: 'Instruments', name: 'Altimeter setting', type: 'rng', min: 28.1, max: 31, step: .01, init: 29.92, fmt: v => v.toFixed(2) + ' inHg', info: 'Sets the pressure window. One inch moves the hands about 1,000 ft.' },
  { id: 'dgSet', grp: 'Instruments', name: 'Heading indicator set', type: 'rng', min: 0, max: 360, step: 5, wrap: 1, init: 0, fmt: deg3, info: 'Sets the gyro to the magnetic compass. It then follows your turns, but creeps off slowly, so check it now and then.' },
  { id: 'aiAdj', grp: 'Instruments', name: 'Attitude symbol adjust', type: 'rng', min: -5, max: 5, step: 1, init: 0, fmt: v => (v > 0 ? '+' : '') + Math.round(v) + '°', info: 'Raises or lowers the miniature airplane.' },
  { id: 'asiTas', grp: 'Instruments', name: 'True airspeed ring', type: 'rng', min: -30, max: 30, step: 5, init: 0, fmt: v => Math.round(v) + '° turned', info: 'Rotates the TAS scale against pressure altitude and temperature.' },
  { id: 'obs1', grp: 'Instruments', name: 'NAV 1 course selector', type: 'rng', min: 0, max: 360, step: 5, wrap: 1, init: 360, fmt: deg3, info: 'Turns the VOR course card. Tune NAV 1 to 108.00, a VOR test signal, and it centres on 360° FROM. Tune a real VOR and the needle shows your course line, full scale at 10°.' },
  { id: 'adfCard', grp: 'Instruments', name: 'ADF card', type: 'rng', min: 0, max: 360, step: 5, wrap: 1, init: 0, fmt: deg3, info: 'Turns the azimuth card by hand.' },
  { id: 'altStatic', grp: 'Instruments', name: 'Alternate static source', type: 'sw', vals: ['Closed', 'Open'], init: 0, info: 'Pull for cabin static pressure if the outside port is blocked. Altimeter reads slightly high.' },
  { id: 'gReset', only: 'e300', grp: 'Instruments', name: 'G-meter reset', type: 'push', info: 'Puts the two pointers that remember the highest and lowest g back to where the airplane is now.' },
  // --- radios
  { id: 'spk', grp: 'Radios', name: 'Speaker / phone', type: 'sel', vals: ['Speaker', 'Off', 'Phone'], init: 1, info: 'Audio panel output switch.' },
  { id: 'xmit', grp: 'Radios', name: 'Transmitter selector', type: 'sel', vals: ['COM 1', 'COM 2'], init: 0, info: 'Which radio the microphone uses.' },
  { id: 'mkr', grp: 'Radios', name: 'Marker beacon test', type: 'push', info: 'Lights the blue, amber and white marker lamps.' },
  ...[1, 2].flatMap(n => [
    { id: 'vol' + n, grp: 'Radios', name: `NAV/COM ${n} power and volume`, type: 'rng', min: 0, max: 1, step: .2, init: 0, tog: 1, fmt: v => v < .05 ? 'Off' : 'On, volume ' + pct(v), info: 'Off at the counter-clockwise stop.' },
    { id: 'cmhz' + n, grp: 'Radios', name: `COM ${n} MHz`, type: 'rng', min: 118, max: 136, step: 1, wrap: 1, init: n == 1 ? 122 : 121, fmt: v => Math.round(v) + ' MHz', info: 'Whole megahertz, 118 to 135.' },
    { id: 'ckhz' + n, grp: 'Radios', name: `COM ${n} kHz`, type: 'rng', min: 0, max: 1000, step: 25, wrap: 1, init: n == 1 ? 800 : 500, fmt: v => '.' + String(Math.round(v)).padStart(3, '0'), info: '25 kHz steps.' },
    { id: 'nmhz' + n, grp: 'Radios', name: `NAV ${n} MHz`, type: 'rng', min: 108, max: 118, step: 1, wrap: 1, init: n == 1 ? 108 : 113, fmt: v => Math.round(v) + ' MHz', info: 'Whole megahertz, 108 to 117.' },
    { id: 'nkhz' + n, grp: 'Radios', name: `NAV ${n} kHz`, type: 'rng', min: 0, max: 100, step: 5, wrap: 1, init: 0, fmt: v => '.' + String(Math.round(v)).padStart(2, '0'), info: '50 kHz steps.' }]),
  { id: 'adfOn', grp: 'Radios', name: 'ADF function', type: 'sel', vals: ['OFF', 'REC', 'ADF', 'TEST'], init: 0, info: 'ADF points the needle at the tuned beacon. REC only listens. TEST swings the needle.' },
  ...[100, 10, 1].map((k, i) => ({ id: 'adf' + k, grp: 'Radios', name: `ADF ${['hundreds', 'tens', 'ones'][i]}`, type: 'rng', min: i ? 0 : 2, max: i ? 10 : 18, step: 1, wrap: 1, init: [3, 5, 0][i], fmt: v => String(Math.round(v)), info: 'Tunes the ADF, 200 to 1799 kHz.' })),
  { id: 'xpdr', grp: 'Radios', name: 'Transponder function', type: 'sel', vals: ['OFF', 'SBY', 'ON', 'ALT', 'TST'], init: 0, info: 'ALT sends altitude with the code.' },
  ...[0, 1, 2, 3].map(i => ({ id: 'sq' + i, grp: 'Radios', name: `Transponder digit ${i + 1}`, type: 'rng', min: 0, max: 8, step: 1, wrap: 1, init: [1, 2, 0, 0][i], fmt: v => String(Math.round(v)), info: 'Octal, 0 to 7. 1200 is VFR in the US.' })),
  { id: 'ident', grp: 'Radios', name: 'Transponder IDENT', type: 'push', info: 'Makes your radar return stand out.' },
  { id: 'elt', grp: 'Radios', name: 'Emergency locator switch', type: 'sel', vals: ['ON', 'AUTO', 'RESET'], init: 1, info: 'Guarded remote switch. Leave in AUTO.' },
  { id: 'mic', grp: 'Cabin', name: 'Hand microphone', type: 'sw', vals: ['Hung up', 'In use'], init: 0, info: 'Hangs on the centre pedestal.' },
  // --- breakers
  ...[['cbAlt', 'ALT FIELD', 'Alternator field'], ['cbFlap', 'FLAP', 'Wing flap motor'], ['cbInst', 'INST LT', 'Fuel and oil gauges, panel lights, dome'], ['cbLand', 'LAND LT', 'Landing and taxi lights'], ['cbNav', 'NAV LT', 'Navigation lights'], ['cbStrb', 'STRB BCN', 'Strobes and beacon'], ['cbPitot', 'PITOT HT', 'Pitot heat'], ['cbTurn', 'TURN C', 'Turn coordinator'], ['cbR1', 'RADIO 1', 'NAV/COM 1 and audio panel'], ['cbR2', 'RADIO 2', 'NAV/COM 2'], ['cbR3', 'RADIO 3', 'ADF and transponder']]
    .map(([id, tag, d]) => ({ id, tag, grp: 'Circuit breakers', name: `Breaker, ${tag}`, type: 'sw', vals: ['Pulled', 'In'], init: 1, info: `Protects: ${d.toLowerCase()}. Click to pull or reset.` })),
  // --- cabin
  { id: 'heat', grp: 'Cabin', name: 'Cabin heat', type: 'rng', min: 0, max: 1, step: .25, init: 0, tog: 1, fmt: v => v < .03 ? 'Off' : pct(v), info: 'Pull for warm air from the exhaust shroud.' },
  { id: 'air', grp: 'Cabin', name: 'Cabin air', type: 'rng', min: 0, max: 1, step: .25, init: 0, tog: 1, fmt: v => v < .03 ? 'Off' : pct(v), info: 'Pull for fresh air.' },
  { id: 'lighter', grp: 'Cabin', name: 'Cigar lighter', type: 'sw', vals: ['Out', 'Pushed in'], init: 0, info: 'Very 1978.' },
  { id: 'glove', grp: 'Cabin', name: 'Map compartment', type: 'sw', vals: ['Closed', 'Open'], init: 0, info: 'Holds the handbook.' },
  { id: 'ventL', grp: 'Cabin', name: 'Left wing-root vent', type: 'rng', min: 0, max: 1, step: .5, init: 0, tog: 1, fmt: v => v < .03 ? 'Closed' : pct(v) + ' open', info: 'Pull tube for ram air from the wing leading edge.' },
  { id: 'ventR', grp: 'Cabin', name: 'Right wing-root vent', type: 'rng', min: 0, max: 1, step: .5, init: 0, tog: 1, fmt: v => v < .03 ? 'Closed' : pct(v) + ' open', info: 'Pull tube for ram air from the wing leading edge.' },
  { id: 'visorL', grp: 'Cabin', name: 'Left sun visor', type: 'sw', vals: ['Up', 'Down'], init: 0, info: 'Swings down.' },
  { id: 'visorR', grp: 'Cabin', name: 'Right sun visor', type: 'sw', vals: ['Up', 'Down'], init: 0, info: 'Swings down.' },
  { id: 'seatL', grp: 'Cabin', name: 'Left seat position', type: 'rng', min: 0, max: 1, step: .2, init: .5, fmt: v => pct(v) + ' forward', info: 'Slides on floor rails.' },
  { id: 'seatR', grp: 'Cabin', name: 'Right seat position', type: 'rng', min: 0, max: 1, step: .2, init: .5, fmt: v => pct(v) + ' forward', info: 'Slides on floor rails.' },
  { id: 'doorL', grp: 'Cabin', name: 'Left door', type: 'sw', vals: ['Closed', 'Open'], init: 0, info: 'Click the inside handle or the door itself.' },
  { id: 'doorR', grp: 'Cabin', name: 'Right door', type: 'sw', vals: ['Closed', 'Open'], init: 0, info: 'Click the inside handle or the door itself.' },
  { id: 'winL', grp: 'Cabin', name: 'Left window', type: 'sw', vals: ['Closed', 'Open'], init: 0, info: 'Hinged at the top, swings outward.' },
  { id: 'winR', grp: 'Cabin', name: 'Right window', type: 'sw', vals: ['Closed', 'Open'], init: 0, info: 'Hinged at the top, swings outward.' },
  { id: 'cargo', only: 'an2', grp: 'Cabin', name: 'Cargo door', type: 'sw', vals: ['Closed', 'Open'], init: 0, info: 'The whole panel swings up, 1.5 m wide, to load freight. The passenger door sits inside it.' },
  { id: 'cabDoor', only: 'an2', grp: 'Cabin', name: 'Cockpit door', type: 'sw', vals: ['Closed', 'Open'], init: 1, info: 'Between the cockpit and the passenger cabin.' },
  { id: 'jump', only: 'an2', grp: 'Cabin', name: 'Folding seat', type: 'sw', vals: ['Folded', 'Down'], init: 0, info: 'The third seat in the doorway. On the flight round the world it was the mechanic’s.' },
  { id: 'table', only: 'an2', grp: 'Cabin', name: 'Cabin table', type: 'sw', vals: ['Folded', 'Set up'], init: 1, info: 'Folds down against the cabin wall.' },
  { id: 'canopy', only: 'at3 e300', grp: 'Cabin', name: 'Canopy', type: 'rng', min: 0, max: 1, step: .5, init: 0, tog: 1, fmt: v => v < .03 ? 'Closed and latched' : v > .97 ? 'Open' : 'Part open', info: 'One piece with the windshield. Hinged at the front, held up by two gas struts.' },
  // --- exterior
  { id: 'cowl', grp: 'Exterior', where: 'out', name: 'Upper cowl', type: 'sw', vals: ['Fitted', 'Removed'], init: 0, info: 'Lifts off to show the Lycoming O-235.' },
  { id: 'oilDoor', grp: 'Exterior', where: 'out', name: 'Oil access door', type: 'sw', vals: ['Closed', 'Open'], init: 0, info: 'For checking the dipstick on the walk-around. Minimum 4 quarts.' },
  { id: 'capL', grp: 'Exterior', where: 'out', name: 'Left fuel cap', type: 'sw', vals: ['On', 'Off'], init: 0, info: '13 US gallons per tank, 100LL.' },
  { id: 'capR', grp: 'Exterior', where: 'out', name: 'Right fuel cap', type: 'sw', vals: ['On', 'Off'], init: 0, info: '13 US gallons per tank, 100LL.' },
  { id: 'pitotCover', grp: 'Exterior', where: 'out', name: 'Pitot cover', type: 'sw', vals: ['Removed', 'Fitted'], init: 0, info: 'Remove before flight.' },
  { id: 'chocks', grp: 'Exterior', where: 'out', name: 'Wheel chocks', type: 'sw', vals: ['Removed', 'In place'], init: 1, info: 'Wooden chocks at the left main wheel.' },
  { id: 'prop', grp: 'Exterior', where: 'out', name: 'Propeller', type: 'push', info: 'Pulls the blades through by hand, with the engine off. McCauley, 69 in.' },
];
// Controls the AT-3 has, and what differs there. Everything else belongs to the 152 alone.
const AT3 = {
  throttle: { info: 'Push in for power. The Rotax turns up to 5,800 RPM; a gearbox slows the propeller to about 2,400.' }, choke: {}, pump: {}, carb: {}, ign: { info: 'Key switch for two electronic ignitions. Click past BOTH for START; it springs back by itself. Right-click goes back one position.' }, fuelValve: { info: 'Red valve on the pedestal. One tank in the fuselage feeds the engine.' },
  batt: { name: 'Battery switch', info: 'Connects the 12 V battery to the bus. The gyros are electric, so they need it too.' }, alt: { name: 'Generator switch', info: 'Connects the Rotax’s built-in generator.' }, nav: {}, strobe: {}, bcn: {}, taxi: {}, land: { info: 'Bright lamp in the left wing’s leading edge.' }, panelLt: {}, radioLt: {},
  roll: { name: 'Control stick, roll', info: 'Drag the stick sideways for ailerons, up and down for the tail. Click to centre.' }, pitch: { name: 'Control stick, pitch', info: 'Tilts the whole horizontal tail, 12° up and 10° down.' }, rudder: {}, trim: { name: 'Pitch trim lever', info: 'Moves the tab along the back of the all-moving tail.' },
  flaps: { name: 'Flap lever', vals: ['Up', '15°', '30°', '40°'], info: 'Hand lever between the seats, no motor. 15° for take-off, 30° or 40° for landing, below 85 kt.' }, pbrk: { info: 'Lever on the pedestal that holds the brake pressure.' },
  baro: {}, dgSet: {}, aiAdj: {}, vol1: { name: 'COM power and volume' }, cmhz1: { name: 'COM MHz' }, ckhz1: { name: 'COM kHz' }, xpdr: {}, sq0: {}, sq1: {}, sq2: {}, sq3: {}, ident: {}, heat: { info: 'Pull for warm air from the radiator.' }, canopy: {},
  oilDoor: { info: 'For checking the oil tank and coolant bottle on the walk-around.' }, capL: { name: 'Fuel cap', info: '65 litres usable in the fuselage tank. Car petrol or 100LL.' }, pitotCover: {}, chocks: { info: 'Yellow chocks at the left main wheel.' }, prop: { info: 'Pulls the blades through by hand, with the engine off. Three composite blades, 1.73 m across.' },
};
// The same for the An-2. Its panel is labelled in Polish, so the names here say what each thing is.
const AN2 = {
  throttle: { name: 'Throttle lever', info: 'ГАЗ on the drum. Forward for power: 1,050 mm of boost and 1,000 hp for take-off, about 700 mm in cruise.' }, mixture: { name: 'Mixture lever', info: 'Altitude corrector. Forward is rich; fully back shuts the engine down.' }, propRpm: {}, gills: {}, oilCool: {}, carb: { info: 'Lever for heated air to the carburettor, against ice.' },
  primer: { info: 'Hand pump for raw petrol into the cylinders. A cold ASz-62 needs 1 to 3 strokes here, more in winter.' }, ign: { name: 'Magnetos and starter', vals: ['0', '1', '2', '1+2', 'START'], info: 'Click past 1+2 to pull the starter handle: a small flywheel winds up and then turns the engine. Right-click goes back one position.' }, fuelValve: { name: 'Fuel tank selector', info: 'Six tanks in the upper wing, 1,200 litres, feed down by gravity.' },
  batt: { name: 'Battery switch', info: 'AKUMULATOR. Connects the 24 V battery to the bus.' }, alt: { name: 'Generator switch', info: 'PRĄDNICA. Connects the 28 V generator.' }, dome: { name: 'Cabin lights', info: 'OŚWIETLENIE KABINY.' }, nav: { info: 'Red left, green right on the upper wing tips, white on the tail.' }, bcn: { info: 'Flashing red light on top of the fin.' }, taxi: { name: 'Taxi light', info: 'REFLEKTOR LEWY: the inner lamp in the left lower wing.' }, land: { name: 'Landing light', info: 'REFLEKTOR PRAWY: the outer lamp in the left lower wing.' }, pitot: { info: 'Heats the pitot tubes on the left strut.' }, panelLt: {}, radioLt: {},
  roll: { name: 'Control column, roll' , info: 'Drag the wheel sideways for ailerons, up and down for elevator. Click to centre.' }, pitch: { name: 'Control column, pitch' }, rudder: { info: 'Moves the rudder and steers the tail wheel. Drag sideways, click to centre.' }, trim: { name: 'Elevator trim switch', info: 'Electric tab on the left elevator.' }, trimRoll: { info: 'Electric tab on the left upper aileron.' }, trimYaw: {}, tailLock: {},
  flaps: { name: 'Flap buttons', vals: ['Up', '15°', '30°', '40°'], info: 'KLAPY. Electric slotted flaps on both wings; the upper ailerons droop with them. 15° for take-off, 30° for landing, below 84 kt.' }, pbrk: { info: 'Catch on the left column that holds the air brakes on.' },
  baro: {}, dgSet: {}, aiAdj: {}, obs1: { info: 'Turns the course ring of the KI-209. Tune a VOR and the needle shows your course line, full scale at 10°.' },
  ...Object.fromEntries(['vol1', 'cmhz1', 'ckhz1', 'nmhz1', 'nkhz1', 'vol2', 'cmhz2', 'ckhz2', 'adfOn', 'adf100', 'adf10', 'adf1', 'xpdr', 'sq0', 'sq1', 'sq2', 'sq3', 'ident'].map(k => [k, {}])),
  ...Object.fromEntries(Object.entries({ cbAlt: 'PRĄDNICA', cbFlap: 'KLAPY', cbInst: 'PRZYRZĄDY', cbLand: 'REFLEKTORY', cbNav: 'ŚW. NAWIG.', cbStrb: 'ŚW. BŁYSK.', cbPitot: 'PITOT', cbTurn: 'ZAKRĘTOM.', cbR1: 'RADIO 1', cbR2: 'RADIO 2', cbR3: 'ARK, SSR' }).map(([k, t]) => [k, { name: 'Switch-breaker, ' + t, vals: ['Off', 'On'] }])),
  heat: { info: 'Warm air from the heater on the exhaust pipe.' }, seatL: {}, seatR: {}, jump: {}, cabDoor: {}, table: {}, doorL: { name: 'Passenger door', info: 'Opens inward, inside the cargo door.' }, cargo: {}, winL: { name: 'Left sliding window', info: 'Slides back.' }, winR: { name: 'Right sliding window', info: 'Slides back.' },
  cowl: { name: 'Engine cowling', vals: ['Closed', 'Open'], info: 'Side panels hinge up to show the nine-cylinder ASz-62IR.' }, oilDoor: { name: 'Oil tank door', info: 'On top of the nose. The tank holds 120 litres; the engine likes about 60 for a flight like this.' }, capL: { info: '600 litres a side in three tanks. 100LL or B-91/115.' }, capR: { info: '600 litres a side in three tanks. 100LL or B-91/115.' }, pitotCover: {}, chocks: { info: 'At the left main wheel.' }, prop: { info: 'Pulls the blades through by hand, with the engine off: done before every first start, to clear oil out of the bottom cylinders. AW-2, four blades, 3.6 m.' },
};
// And for the Extra: the standard cockpit of the handbook, with the five switches of its parts list. The pilot sits in the back.
const E300 = {
  throttle: { name: 'Throttle lever', info: 'On the left wall. Forward for power: 300 hp at 2,700 RPM, about 29 inches of manifold pressure on the ground.' }, propRpm: { name: 'Propeller knob', info: 'Blue vernier. Sets the engine speed the governor holds by turning the three blades: fully in for take-off and aerobatics, 2,400 RPM in cruise.' }, mixture: { info: 'Red vernier knob. In is rich, fully out shuts the engine down.' },
  pump: { name: 'Boost pump', info: 'Electric fuel pump. With the mixture rich it squirts fuel into the cylinders for a cold start. On for take-off and landing too.' }, ign: { info: 'Key switch for two magnetos. Click past BOTH for START; it springs back by itself. Right-click goes back one position.' },
  fuelValve: { name: 'Fuel selector', vals: ['Off', 'Acro and centre', 'Wing tanks'], info: 'On the right. The 45 litres in the acro and centre tank feed the engine upside down too. The wing tanks are empty here, as they must be for aerobatics.' },
  batt: { name: 'Master switch', info: 'Connects the 12 V battery and the alternator to the bus.' }, nav: {}, strobe: {}, land: { info: 'Lamp in the left wing’s leading edge.' },
  roll: { name: 'Control stick, roll', info: 'Drag the stick sideways for ailerons, up and down for elevator. Click to centre. Full stick rolls it more than once a second.' }, pitch: { name: 'Control stick, pitch', info: 'Moves the elevator, 25° up and down.' }, rudder: { info: 'Moves the rudder and steers the tail wheel. Drag sideways, click to centre.' }, trim: { name: 'Pitch trim lever', info: 'On the right wall. Moves the tab on the right elevator.' },
  pbrk: { info: 'Holds the brakes so it stays put while you walk round. The real parts list has none: there it is chocks.' }, baro: {}, gReset: {}, vol1: { name: 'COM power and volume' }, cmhz1: { name: 'COM MHz' }, ckhz1: { name: 'COM kHz' },
  ...Object.fromEntries(['cbAlt', 'cbInst', 'cbLand', 'cbNav', 'cbStrb', 'cbR1'].map(k => [k, {}])), cbStrb: { name: 'Breaker, STROBE', info: 'Protects: strobe lights. Click to pull or reset.' }, cbR1: { name: 'Breaker, COM', info: 'Protects: the radio. Click to pull or reset.' }, cbInst: { name: 'Breaker, INSTR', info: 'Protects: the electric gauges and panel lights. Click to pull or reset.' },
  ventL: { name: 'Left air vent', info: 'Eyeball vent beside the rear seat. Turn it for fresh air.' }, ventR: { name: 'Right air vent', info: 'Eyeball vent beside the rear seat. Turn it for fresh air.' }, winL: { name: 'Clear-view window', info: 'Small window in the canopy. From outside you reach in through it to unlock the canopy.' }, canopy: { info: 'One piece over both seats. It swings open to the right, held by a strap. Keep it locked while taxiing.' },
  cowl: { info: 'Lifts off to show the six-cylinder Lycoming AEIO-540.' }, oilDoor: { info: 'For checking the dipstick on the walk-around. At least 12 quarts for aerobatics.' }, capL: { info: '60 litres in the wing, 100LL. Empty for aerobatics.' }, capR: { info: '60 litres in the wing, 100LL. Empty for aerobatics.' }, pitotCover: {}, chocks: {}, prop: { info: 'Pulls the blades through by hand, with the engine off. MT-Propeller, three wooden composite blades, 2 m across.' },
};
const OWN = { at3: AT3, an2: AN2, e300: E300 }, has = (c, id = spec().id) => c.only ? c.only.split(' ').includes(id) : id == 'c152' || c.id in OWN[id];
for (const c of CONTROLS) { c.c152 = { name: c.name, info: c.info, vals: c.vals }; for (const id in OWN) c[id] = { ...c.c152, ...OWN[id][c.id] }; }
const CTL = Object.fromEntries(CONTROLS.map(c => [c.id, c]));

const S = {
  rpm: 0, running: false, crank: 0, pulled: 0, primed: 0, bowl: 1, oilP: 0, oilT: 15, fuelL: 10.5, fuelR: 11.5, power: 0, boost: 760, cylT: 15,
  suction: 0, gyro: 0, amps: 0, flapPos: 0, dgDrift: 0, dgWas: 0, dgHdg: 0, ias: 0, brake: 0, hobbs: 4152.3, propAngle: .5, t: 0, note: ''
};
for (const c of CONTROLS) S[c.id] = c.init ?? 0;

// Swaps the airplane: control names, positions and switches start over, everything it does not have sits where it does no harm.
function setPlane(id) {
  planes.Plane.now = planes.PLANES[id];
  for (const c of CONTROLS) Object.assign(c, c[id]);
  resetSystems();
}
function resetSystems() {
  for (const c of CONTROLS) if (!/^(seat|visor)/.test(c.id)) { S[c.id] = c.init ?? 0; c.until = 0; }
  if (spec().id == 'e300') S.alt = 1;                             // one switch for battery and alternator
  if (spec().id == 'at3') S.mixture = 1;                          // the Rotax's carburettors set their own mixture
  const [fuelL, fuelR] = spec().fuel;
  Object.assign(S, { rpm: 0, running: false, crank: 0, pulled: 0, primed: 0, bowl: 1, oilP: 0, oilT: 15, fuelL, fuelR, suction: 0, gyro: 0, amps: 0, alternator: false, flapPos: 0, power: 0, boost: 760, cylT: 15, dgDrift: 0, dgWas: 0, dgHdg: HEADING, note: '', brake: 0, ias: 0 });
}

const bus = cb => !!S.batt && (!cb || !!S[cb]);
const HEADING = 40;

function fmtCtl(c) {
  if (c.type == 'push') return 'Press';
  return c.fmt ? c.fmt(S[c.id]) : (c.vals || onoff)[S[c.id]];
}

function setCtl(id, v) {
  const c = CTL[id];
  if (c.type == 'push') {
    S[id] = 1;
    c.until = S.t + .25;
    if (id == 'primer') {
      if (S.fuelValve) S.primed = Math.min(8, S.primed + 1);
      else S.note = 'Nothing to prime with: the fuel shutoff valve is off.';
    }
    if (id == 'prop' && !S.running) { S.propAngle += Math.PI / 4; S.pulled++; }
    return;
  }
  const lo = c.min ?? 0, hi = c.max ?? (c.vals || onoff).length - 1;
  if (c.wrap) v = lo + (((v - lo) % (hi - lo)) + hi - lo) % (hi - lo);
  S[id] = Math.min(hi, Math.max(lo, c.type == 'rng' ? Math.round(v * 1e4) / 1e4 : Math.round(v)));
  if (id == 'ign' && S.ign == 4) { S.crank = 0; S.note = ''; }
}

// dir = +1 for click or plus, -1 for right-click or minus
function nudge(id, dir) {
  const c = CTL[id], v = S[id];
  if (c.type == 'push') return setCtl(id);
  if (c.type == 'rng') return setCtl(id, v + dir * c.step);
  if (id == 'ign') return setCtl(id, v + dir);
  const n = (c.vals || onoff).length;
  setCtl(id, (v + dir + n) % n);
}

function clickCtl(id, dir) {
  const c = CTL[id];
  if (c.centre) return setCtl(id, 0);
  if (c.tog && dir > 0) return setCtl(id, S[id] > (c.min + c.max) / 2 ? c.min : c.max);
  nudge(id, dir);
}

// what the engine can draw on: both tanks together, or in the Extra the one that is selected
const fuelIn = () => spec().id == 'e300' ? S.fuelValve == 2 ? S.fuelR : S.fuelL : S.fuelL + S.fuelR;
function whyNoStart() {
  const { id } = spec(), at3 = id == 'at3';
  if (!S.batt) return `Nothing happens: the battery switch${id != 'c152' ? '' : ', BAT,'} is off.`;
  if (S.bowl <= 0 || fuelIn() <= .1) return `Cranks but will not fire: no fuel. Check the ${{ at3: 'red valve on the pedestal', an2: 'tank selector on the pedestal', e300: 'fuel selector on the right: the acro and centre tank has the fuel' }[id] || 'shutoff valve on the floor'}.`;
  if (at3) return S.oilT > 25 ? '' : S.choke < .5 ? 'Cranks but will not fire: the engine is cold. Pull the choke.' : S.throttle > .2 ? 'Cranks but will not fire: the choke only works with the throttle closed.' : '';
  if (S.mixture < .5) return 'Cranks but will not fire: push the mixture to full rich.';
  if (S.throttle > .6) return 'Cranks but will not fire: throttle is too far open. Try about 15%.';
  if (S.primed < .9 && S.oilT < 25) return 'Cranks but will not fire: the engine is cold. ' + (id == 'e300' ? 'Switch the boost pump on for a few seconds with the mixture rich.' : 'Give it 1 to 3 strokes of primer.');
  return '';
}

function step(dt) {
  const { rpm: R, flaps, flapRate, flapBus, gear, id } = spec();
  S.t += dt;
  for (const c of CONTROLS) if (c.until && S.t > c.until) { S[c.id] = 0; c.until = 0; }
  const ease = (k, to, rate) => { S[k] += (to - S[k]) * (1 - Math.exp(-dt * rate)); };

  const fuel = fuelIn() > .1 && S.fuelValve;
  S.bowl = Math.min(1, Math.max(0, S.bowl + (fuel ? dt : -dt * S.rpm / gear / 8000)));
  S.primed = Math.max(0, S.primed - dt * .01);
  if (id == 'e300' && S.pump && S.batt && fuel && S.mixture > .5) S.primed = Math.min(4, S.primed + dt * .5);   // the pump sprays through the injectors

  const cranking = S.ign == 4 && !S.running;
  if (S.ign == 4) {
    S.crank += dt;
    const why = whyNoStart();
    if (cranking && S.crank > 1.1 && !why) S.running = true;
    if (S.running || S.crank > 2.6 || !S.batt) { S.note = S.running ? '' : why; S.ign = 3; }
  }
  if (S.running && (!S.ign || S.mixture < .12 || S.bowl <= 0)) S.running = false;
  const ias = Math.max(0, S.ias);
  // a turning prop keeps windmilling down to about 40 kt; a stopped one needs a dive to break compression
  const windmill = ias > (S.rpm / gear > 150 ? 40 : 100) ? 11 * gear * ias : 0;
  if (!S.running && windmill && S.rpm / gear > 400 && S.ign && S.mixture > .3 && S.bowl > .2) { S.running = true; S.note = ''; }

  let target = Math.max(windmill, cranking && S.batt ? R.crank : 0);
  if (S.running) {
    // fixed-pitch prop: throttle sets the static rpm, airspeed unloads the blades (fitted: 2,280 static, 2,515 at 105 kt, about 1,000 at idle on approach)
    target = Math.pow(Math.pow(R.idle + (R.full - R.idle) * Math.pow(S.throttle, .75), 2.6) + Math.pow(R.unload * ias, 2.6), 1 / 2.6);
    const load = .35 + .65 * S.throttle;
    if (S.ign == 1 || S.ign == 2) target -= 110 * gear * load;
    target -= 140 * gear * load * S.carb;
    if (id == 'at3') target += (S.choke * 500 - S.choke * S.throttle * 1100) * (S.oilT > 40 ? .4 : 1);   // choke lifts a cold idle and costs some power on an open throttle
    if (S.mixture < .5) target *= 1 - (.5 - S.mixture) * .9;
    if (R.governor) target = Math.min(target, R.governor[0] + (R.governor[1] - R.governor[0]) * S.propRpm);
    const burn = dt / 3600 * (R.burn[0] + R.burn[1] * (R.governor ? S.power : Math.pow(S.rpm / R.burn[2], 2))) * (.75 + .25 * S.mixture), left = Math.max(0, 1 - burn / (fuelIn() || 1));
    if (id != 'e300' || S.fuelValve != 2) S.fuelL *= left;
    if (id != 'e300' || S.fuelValve == 2) S.fuelR *= left;
    S.hobbs += dt / 3600;
  }
  ease('rpm', target, S.running ? 2.6 : cranking ? 5 : 1.5);
  if (S.rpm < 1) S.rpm = 0;
  if (R.governor) {   // behind a governed propeller it is the boost that tells the power, in mm of mercury; at rest it shows the outside air
    S.power = S.running ? Math.pow(S.throttle, .75) * Math.min(1, S.rpm / R.governor[1]) * (S.ign == 3 ? 1 : .94) * (1 - .06 * S.carb) * Math.min(1, .4 + S.mixture * 1.2) : 0;
    ease('boost', S.running ? R.boost[0] + R.boost[1] * Math.pow(S.throttle, .75) : 760, 4);
    ease('cylT', S.running ? 120 + 110 * S.power + 50 * (1 - S.gills) - .3 * Math.min(120, ias) : 15, S.running ? 1 / 60 : 1 / 400);
  }

  ease('oilT', S.running ? 60 + 35 * S.throttle + (R.governor ? 12 - 24 * S.oilCool : 0) : 15, S.running ? 1 / 300 : 1 / 900);
  ease('oilP', S.rpm > 300 * gear ? 42 + Math.min(38, S.rpm / gear / 45) - (S.oilT - 15) * .12 : 0, 1.2);
  ease('suction', id != 'c152' ? 5 * S.batt : Math.min(5.1, S.rpm / 330), 1.5);   // only the Cessna's gyros run on air
  ease('gyro', S.suction > 1.5 ? 1 : 0, S.suction > 1.5 ? .35 : .02);
  // dgSet is what the heading indicator reads. A spinning gyro carries it through turns, unless someone has just set it.
  const hdg = typeof F != 'undefined' ? F.hdg : HEADING;
  if (S.gyro > .5 && S.dgSet === S.dgWas) {
    const d = ((hdg - S.dgHdg + 540) % 360 + 360) % 360 - 180 + dt * .004;
    S.dgDrift += d;
    S.dgSet = ((S.dgSet + d) % 360 + 360) % 360;
  }
  S.dgWas = S.dgSet; S.dgHdg = hdg;

  S.alternator = bus('cbAlt') && !!S.alt && S.rpm > R.alternator;
  const load = S.batt * 2 + (bus('cbLand') ? 9 * S.land + 9 * S.taxi : 0) + (bus('cbNav') ? 5 * S.nav : 0) +
    (bus('cbStrb') ? 3 * S.strobe + 4 * S.bcn : 0) + (bus('cbPitot') ? 6 * S.pitot : 0) +
    (bus('cbR1') && S.vol1 > .05 ? 2 : 0) + (bus('cbR2') && S.vol2 > .05 ? 2 : 0);
  ease('amps', !S.batt ? 0 : cranking ? -55 : S.alternator ? 6 : -load, 6);

  if (!flapBus || bus(flapBus)) {
    const d = flaps[S.flaps] - S.flapPos;
    S.flapV = d ? Math.min((S.flapV || 0) + dt * flapRate * 3, flapRate * Math.min(1, .25 + Math.abs(d) / flapRate * 3)) : 0;   // gathers speed, then slows into the stop
    S.flapPos += Math.sign(d) * Math.min(Math.abs(d), dt * S.flapV);
  }
}

const LIST_152 = [
  ['Doors closed', 'doorL', () => !S.doorL && !S.doorR],
  ['Parking brake set', 'pbrk', () => S.pbrk],
  ['Fuel shutoff valve on', 'fuelValve', () => S.fuelValve],
  ['Mixture full rich', 'mixture', () => S.mixture > .95],
  ['Carburettor heat cold', 'carb', () => S.carb < .05],
  ['Prime, 1 to 3 strokes', 'primer', () => S.primed >= .9 || S.oilT > 25 || S.running],
  ['Throttle open about 15%', 'throttle', () => S.running || (S.throttle >= .08 && S.throttle <= .35)],
  ['Master on, BAT', 'batt', () => S.batt],
  ['Beacon on', 'bcn', () => S.bcn],
  ['Ignition to START', 'ign', () => S.running],
  ['Master on, ALT', 'alt', () => S.alt],
  ['Oil pressure in the green', 'gOilP', () => S.oilP >= 25],
  ['NAV/COM 1 on', 'vol1', () => S.vol1 > .05],
  ['Transponder to standby', 'xpdr', () => S.xpdr > 0],
  ['Set heading to match compass', 'dgSet', () => Math.cos((S.dgSet - (typeof F != 'undefined' ? F.hdg : HEADING)) * Math.PI / 180) > .9986],   // within 3°
];

const same = id => LIST_152.find(l => l[1] == id);
const CHECKLIST = {
  c152: LIST_152,
  at3: [
    ['Canopy closed', 'canopy', () => S.canopy < .03], same('pbrk'), ['Fuel valve on', 'fuelValve', () => S.fuelValve], ['Battery on', 'batt', () => S.batt], ['Fuel pump on', 'pump', () => S.pump], same('bcn'),
    ['Throttle closed', 'throttle', () => S.running || S.throttle < .05], ['Choke out, engine cold', 'choke', () => S.choke > .5 || S.oilT > 25 || S.running], same('ign'),
    ['Generator on', 'alt', () => S.alt], same('gOilP'), ['Choke in', 'choke', () => S.running && S.choke < .05], ['COM radio on', 'vol1', () => S.vol1 > .05], same('xpdr'), same('dgSet')],
  an2: [
    ['Cabin doors closed', 'cargo', () => !S.doorL && !S.cargo], same('pbrk'), ['Pull the propeller through', 'prop', () => S.pulled > 1 || S.running || S.oilT > 25], ['Fuel tank selector on', 'fuelValve', () => S.fuelValve], ['Mixture rich', 'mixture', () => S.mixture > .95], ['Propeller lever forward', 'propRpm', () => S.propRpm > .95], ['Cowl flaps open', 'gills', () => S.gills > .95],
    same('primer'), ['Throttle open about 15%', 'throttle', () => S.running || (S.throttle >= .08 && S.throttle <= .35)], ['Battery on', 'batt', () => S.batt], same('bcn'), ['Magnetos 1+2, then START', 'ign', () => S.running], ['Generator on', 'alt', () => S.alt], ['Oil pressure up', 'gOil', () => S.oilP >= 25], same('vol1'), same('xpdr'), same('dgSet')],
  e300: [
    ['Canopy closed and locked', 'canopy', () => S.canopy < .03], same('pbrk'), ['Fuel selector to acro and centre', 'fuelValve', () => S.fuelValve == 1], ['Propeller knob fully in', 'propRpm', () => S.propRpm > .95], same('mixture'), same('throttle'),
    ['Master on', 'batt', () => S.batt], ['Boost pump on to prime', 'pump', () => S.primed >= .9 || S.oilT > 25 || S.running], same('ign'), ['Oil pressure in the green', 'gOil', () => S.oilP >= 25], ['Strobes on', 'strobe', () => S.strobe], ['COM radio on', 'vol1', () => S.vol1 > .05]],
};
if (typeof module != 'undefined') module.exports = { S, CONTROLS, CTL, CHECKLIST, has, setPlane, resetSystems, step, setCtl, nudge, clickCtl, fmtCtl };
