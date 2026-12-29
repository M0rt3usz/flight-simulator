// Paste into the page console. Defines AP: an autopilot that flies the real page faster than real time through the real controls.
window.AP = (() => {   // speeds and flaps follow the airplane being flown
  const cl = (v, a, b) => Math.min(b, Math.max(a, v)), dh = h => ((h - F.hdg + 540) % 360) - 180; let I = 0;
  const tick = () => { S.ias = F.ias; step(1 / 60); stepFlight(1 / 60, World); };
  const nose = p => { setCtl('pitch', (p - F.pitch) * .08 - F.omega.x * 1.2 + (I = cl(I + (p - F.pitch) * .0006, -1, 1))); };
  const bank = b => { setCtl('roll', (cl(b, -25, 25) - F.bank) * .035); setCtl('rudder', F.slip * .6); };
  const run = (sec, fn) => { FlightUI.paused = true; let t = 0; for (; t < sec && !F.crashed; t += 1 / 60) { if (fn(t) === false) break; tick(); } dirty = true; return { t: +t.toFixed(1), x: F.pos.x | 0, z: F.pos.z | 0, alt: F.altFt | 0, agl: F.aglFt | 0, ias: F.ias | 0, hdg: F.hdg | 0, vs: F.vs | 0, rpm: S.rpm | 0, crashed: F.crashed }; };
  const takeoff = () => { I = 0; const { id, v } = Plane.now; if (id != 'c152' && has(CTL.flaps)) setCtl('flaps', 1); setCtl('throttle', 1); S.brake = 0; return run(60, () => { if (F.onGround) { setCtl('rudder', dh(130) * .12); if (Plane.now.aerobatic && F.ias > v.rotate - 7) nose(10); else setCtl('pitch', Plane.now.aero.NOSE[2] > 0 ? (F.ias < v.rotate - 7 ? cl((1 - F.pitch) * .06 - F.omega.x * 1.5, -.5, .4) : .7) : F.ias > v.rotate ? .45 : 0);   // a tail wheel comes up first
     setCtl('roll', -F.bank * .03); } else { bank(dh(130) * 1.5); nose(cl(6 + (F.ias - v.climb) * .8, F.aglFt < 100 ? 3 : -5, 12));   // never dives for speed near the ground
      if (F.aglFt > 300) setCtl('flaps', 0); } return F.aglFt < 500; }); };
  const cruise = (hdg, alt, until, sec = 400, ias = 85) => run(sec, () => { bank(dh(hdg) * 1.2); const e = alt - F.altFt; setCtl('throttle', cl(.55 + e * .004 + (ias - F.ias) * .02, 0, 1)); nose(cl(2 + e * .03 - F.vs * .006, -8, 9)); return !until(); });
  const land = () => run(300, () => {
    const d = -500 - F.pos.x, want = max(0, (d + 150) * .0524), err = want - F.pos.y;
    if (F.onGround) { setCtl('throttle', 0); const tail = Plane.now.aero.NOSE[2] > 0; setCtl('pitch', tail && F.gs < 45 ? .8 : .1); setCtl('roll', -F.bank * .03); setCtl('rudder', dh(130) * .1); S.brake = F.gs < 45 ? tail ? .3 : .7 : 0; return F.gs > 20; }
    if (has(CTL.flaps) && F.ias < Plane.now.v.vfe && S.flaps < 2) setCtl('flaps', 2);
    bank(cl((-120 - F.pos.z) * .12, -30, 30) * .8 - F.vel.z * 1.2 + dh(130) * .4);
    if (F.aglFt > 15) { setCtl('throttle', cl(.3 + err * .02 + (-F.vel.y - 1.7) * .08, 0, 1)); nose(cl(3 + (F.ias - Plane.now.v.approach) * .8, -8, 9)); } else { setCtl('throttle', 0); nose(cl(6 + (-F.vel.y - 1) * 4, 2, 9)); }
  });
  return { run, takeoff, cruise, land, nose, bank };
})();
