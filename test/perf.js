// Where a picture's time goes. In the browser console:  (0,eval)(await (await fetch('test/perf.js')).text())  and then read window.PERF.
(async () => {
  const gl = renderer.getContext(), px = new Uint8Array(4), W = ms => new Promise(r => setTimeout(r, ms)), out = window.PERF = {}, ku = keepUp; keepUp = () => {}; Fx.rich = true; renderer.setPixelRatio(1); Fx.size();
  const med = a => a.sort((x, y) => x - y)[a.length >> 2], sync = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
  async function shot(name) {
    await W(700); const cpu = [], all = []; renderer.info.autoReset = false; let calls; const raf = requestAnimationFrame; window.requestAnimationFrame = f => f == frame ? 0 : raf(f); await W(60);
    for (let i = 0; i < 90; i++) { sync(); renderer.info.reset(); const a = performance.now(); frame(tl + 16); const b = performance.now(); sync(); const c = performance.now(); if (i > 29) cpu.push(b - a), all.push(c - a); ({ calls } = renderer.info.render); }
    window.requestAnimationFrame = raf; renderer.info.autoReset = true; raf(frame); const f = x => +x.toFixed(1); out[name] = { cpu: f(med(cpu)), all: f(med(all)), calls };
  }
  const menu = (id, button) => { FlightUI.menu(); document.querySelector(`#fdlg [data-a=explore]`)?.click(); FlightUI.menu(); use(id); document.querySelector(`#fdlg ${button}`).click(); };
  out.size = [cv.width, cv.height];
  for (const id of window.PERF_IDS || Object.keys(PLANES)) {
    menu(id, '[data-a=close]'); setCam('chase'); C.anim = null; await shot(id + ' parked, outside'); go('ahead'); C.anim = null; await shot(id + ' parked, cockpit');
    menu(id, '[data-f=takeoff]'); await shot(id + ' runway, engine on, cockpit'); setCam('chase'); C.anim = null; await shot(id + ' runway, engine on, outside');
  }
  keepUp = ku; out.done = 1;
})();
