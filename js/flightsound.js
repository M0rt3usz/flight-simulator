// Airframe sounds in flight: air, stall horn, tyres, touchdown, crash. The engine synth lives in main.js.
const FlightSound = (() => {
  let ac = null, n = null, noise = null, landed = null, wrecked = false;
  const last = new Map(), num = v => Number.isFinite(v) ? v : 0;
  const state = () => typeof F == 'undefined' ? null : F;
  const TYRE = { runway: [150, 5, .34], taxi: [140, 5, .37], grass: [90, 3, .7], water: [900, 12, .25] }; // cutoff Hz, Hz per knot, level

  // unchanged targets are skipped so a silent airplane schedules nothing
  function set(p, v, tc = .06) { if (last.get(p) === v) return; last.set(p, v); p.setTargetAtTime(v, ac.currentTime, tc); }
  const gain = (v, to) => { const g = ac.createGain(); g.gain.value = v; g.connect(to); return g; };
  const filter = (type, f, q, to) => { const b = ac.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(to); return b; };
  const osc = (type, f, to) => { const o = ac.createOscillator(); o.type = type; o.frequency.value = f; o.connect(to); return o; };

  function init(audioContext, outputNode) {
    ac = audioContext; last.clear(); n = {};
    noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // the compressor adds about 6 dB of make-up gain by itself; the trim after it takes that back
    const trim = gain(.5, outputNode), comp = ac.createDynamicsCompressor(); comp.connect(trim);
    comp.threshold.value = -12; comp.knee.value = 6; comp.ratio.value = 12; comp.attack.value = .002; comp.release.value = .2;
    n.out = gain(0, comp);
    const src = ac.createBufferSource(); src.buffer = noise; src.loop = true;

    n.wind = gain(0, n.out); n.muffle = filter('lowpass', 500, .5, n.wind); n.air = filter('bandpass', 300, .5, n.muffle); src.connect(n.air);
    n.tyre = gain(0, n.out); n.road = filter('lowpass', 150, .8, n.tyre); src.connect(n.road);
    n.squeal = gain(0, n.out); n.brake = filter('bandpass', 1500, 35, n.squeal); src.connect(n.brake);

    // reed horn: two slightly detuned buzzy oscillators through a nasal resonance; the slow sines make the pitch waver
    n.horn = gain(0, n.out); const nose = filter('bandpass', 1250, 1.4, n.horn), reed = gain(.5, nose);
    n.reeds = [osc('sawtooth', 520, reed), osc('square', 523, reed)];
    const waver = [osc('sine', 5.7, gain(22, n.reeds[0].detune)), osc('sine', 1.3, gain(16, n.reeds[0].detune))];
    const g2 = gain(1, n.reeds[1].detune); waver[0].connect(gain(22, g2)); waver[1].connect(gain(16, g2));
    for (const s of [src, ...n.reeds, ...waver]) s.start();

    // a landing or crash from before the sound was switched on stays silent
    landed = state()?.touchdown ?? null; wrecked = !!state()?.crashed;
  }

  // one decaying hit: filtered noise, or a sine when type is empty; pitch slides from f0 to f1
  function hit(type, f0, f1, q, level, dur, wait = 0) {
    const t = ac.currentTime + wait, g = gain(0, n.out); let s, p;
    if (type) { s = ac.createBufferSource(); s.buffer = noise; s.loop = true; const b = filter(type, f0, q, g); s.connect(b); p = b.frequency; }
    else { s = osc('sine', f0, g); p = s.frequency; }
    p.setValueAtTime(f0, t); p.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(level, t + .006); g.gain.exponentialRampToValueAtTime(.0005, t + dur);
    s.onended = () => g.disconnect(); s.start(t); s.stop(t + dur + .02);
  }

  function touchdown(td, inside) {
    const k = clamp(Math.abs(num(td.fpm)) / 600, .08, 1), hard = td.surface == 'runway' || td.surface == 'taxi';
    if (hard) for (const wait of [0, .07]) hit('bandpass', 1900, 1100, 9, (inside ? .35 : .6) * (.4 + .6 * k), .13, wait);
    if (td.surface == 'water') hit('lowpass', 2500, 300, .7, .5, .8);
    hit('', 95, 42, 0, .12 + .5 * k, .2); hit('lowpass', 420, 90, .7, .6 * k, .22);
  }
  function crash() {
    hit('', 80, 26, 0, 1.1, .8); hit('lowpass', 3800, 120, .7, 1.4, 1.5);
    [[2300, .05], [1450, .17], [3100, .31], [980, .48]].forEach(([f, wait]) => hit('bandpass', f, f * .85, 22, 1.6, .35, wait));
  }

  function update(on, inside) {
    const f = state(); if (!ac || !n || !f) return;
    const live = !!on && !(typeof FlightUI != 'undefined' && FlightUI.paused), dead = !!f.crashed, td = f.touchdown ?? null;
    set(n.out.gain, live ? 1 : 0, .03);
    if (td !== landed) { landed = td; if (td && live) touchdown(td, inside); }
    if (dead !== wrecked) { wrecked = dead; if (dead && live) crash(); }
    const run = live && !dead, tas = clamp(num(f.tas), 0, 200), gs = clamp(Math.abs(num(f.gs)), 0, 120);

    const open = clamp(.6 * (num(S.winL) + num(S.winR)) + .8 * (num(S.doorL) + num(S.doorR)) + num(S.canopy), 0, 1);
    const dirty = 1 + .6 * num(S.flapPos) / 40 + .8 * clamp(Math.abs(num(f.beta)) / 15, 0, 1) + (inside ? 1.2 * open : 0);
    const roar = .3 * (tas / 100) ** 2 * dirty; // levels off instead of clipping in a dive
    set(n.wind.gain, run ? 1.9 * roar / (1 + roar) : 0, .12);
    set(n.air.frequency, 220 + tas * 4, .12); set(n.muffle.frequency, inside ? 450 + 2600 * open : 5000, .12);

    const early = Plane.now.aerobatic ? .7 : .3, warn = clamp((num(f.stall) - early) / (1 - early), 0, 1), flow = f.onGround ? clamp((num(f.ias) - 25) / 10, 0, 1) : 1;
    set(n.horn.gain, run && warn ? (.1 + .22 * warn) * flow * (inside ? 1 : .4) : 0, .04);
    n.reeds.forEach((o, i) => set(o.frequency, (500 + 190 * warn) * (1 + i * .006), .08));

    const [f0, df, lv] = TYRE[f.surface] ?? TYRE.grass, roll = run && f.onGround ? clamp(gs / 55, 0, 1) : 0;
    set(n.tyre.gain, lv * roll * (inside ? 1 : .7)); set(n.road.frequency, f0 + df * gs);
    const paved = f.surface == 'runway' || f.surface == 'taxi', bite = clamp(num(S.brake), 0, 1) * clamp((gs - 1) / 4, 0, 1) * clamp((30 - gs) / 15, 0, 1);
    set(n.squeal.gain, roll && paved ? .12 * bite : 0); set(n.brake.frequency, 1350 + 12 * gs);
  }
  return { init, update };
})();
