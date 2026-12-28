// Paste into the page console: banks left and right in the open airplane, by mouse and by keys, and looks at the bank, the stick you see and the ailerons.
(async () => {
  const W = ms => new Promise(r => setTimeout(r, ms)), st = document.querySelector('#stage').getBoundingClientRect(), log = [], bad = [];
  const at = (x, y) => dispatchEvent(new PointerEvent('pointermove', { pointerType: 'mouse', clientX: st.left + st.width / 2 + x * st.height * .45, clientY: st.top + st.height / 2 + y * st.height * .45 })), K = (t, c) => document.body.dispatchEvent(new KeyboardEvent(t, { code: c, key: c, bubbles: true }));
  const run = s => { for (let i = 0; i < s * 60; i++) { FlightUI.paused = false; S.ias = F.ias; step(1 / 60); stepFlight(1 / 60, World); pose(1 / 60); FlightUI.update(1 / 60); } }, stick = () => -yokes.children[0].rotation.z;
  for (const mouse of [true, false]) {
    document.querySelector('#flyBtn').click(); await W(200); const c = document.querySelector('[name=mouse]'); if (c.checked != mouse) c.click(); document.querySelector('[data-f=sight]').click(); await W(200);
    for (const s of [1, -1]) {
      if (mouse) at(s, 0); else K('keydown', s > 0 ? 'ArrowRight' : 'ArrowLeft'); run(mouse ? 4 : 1.5);
      const b = F.bank, r = stick(); if (s * b < 15 || s * r < .1) bad.push([mouse, s]); log.push(`${mouse ? 'mouse' : 'keys'} ${s > 0 ? 'right' : 'left'}: bank ${b.toFixed(1)}, stick turned ${(r * 57.3).toFixed(0)}°`);
      if (mouse) at(0, 0); else K('keyup', s > 0 ? 'ArrowRight' : 'ArrowLeft'); if (mouse) run(4); else { document.querySelector('#flyBtn').click(); document.querySelector('[data-f=sight]').click(); await W(200); }
    }
  }
  return [Plane.now.id, bad.length ? 'FAIL' : 'ok', ...log].join('\n');
})()
