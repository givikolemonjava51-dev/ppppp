// The one 3D moment on the page: three short chapters on a live court. Fetched only when the visitor gets close to it.
// All copy, links and buttons live in the HTML and work without this file.
import { createStage } from './stage.js';

export function start({ fail }) {
  const root = document.documentElement, canvas = document.getElementById('court'), box = canvas.closest('.court'), chapters = [...box.querySelectorAll('.ch')], phone = matchMedia('(pointer:coarse)').matches || innerWidth < 860;
  let stage; try { stage = createStage(canvas, { lite: phone }); } catch (e) { return fail(); }

  // chapters taller than the screen stick by their bottom edge, so nothing is ever cut off
  const fit = () => { chapters.forEach(c => { const i = c.querySelector('.ch-in'); i.style.top = Math.min(0, innerHeight - i.offsetHeight) + 'px'; }); stage.resize(canvas.clientWidth, canvas.clientHeight); };
  fit(); let wide = innerWidth, tall = innerHeight; const onSize = () => { if (phone && innerWidth === wide && Math.abs(innerHeight - tall) < 120) return; wide = innerWidth; tall = innerHeight; fit(); }; addEventListener('resize', onSize);

  // progress: 0 on the way in, 1, 2 and 3 are the chapters, fractions are the camera moves between them
  let goalP = 0, goalQ = 0, p = null, seen = false;
  const read = () => {
    const H = innerHeight, b = box.getBoundingClientRect(); seen = b.top < H && b.bottom > 0; if (!seen) return;
    let n = -1, r; goalQ = 0;
    chapters.forEach((c, i) => { const q = c.getBoundingClientRect(); if (q.top <= 0) { n = i; r = q; } });
    if (n < 0) goalP = 1 - chapters[0].getBoundingClientRect().top / H;
    else if (r.bottom >= H || n === chapters.length - 1) { goalP = n + 1; goalQ = r.height > H ? Math.min(1, -r.top / (r.height - H)) : 0; }
    else goalP = n + 2 - r.bottom / H;
  };

  const onPick = e => stage.select(e.detail.kind, e.detail.v), onMove = e => stage.pointer(e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1);
  document.addEventListener('court:pick', onPick); if (!phone) addEventListener('pointermove', onMove, { passive: true });
  const grab = box.querySelector('.grab'); let x0 = null;
  grab.onpointerdown = e => { x0 = e.clientX; grab.setPointerCapture(e.pointerId); };
  grab.onpointermove = e => { if (x0 === null) return; stage.drag(e.clientX - x0, true); x0 = e.clientX; };
  grab.onpointerup = grab.onpointercancel = () => { x0 = null; stage.drag(0, false); };
  box.querySelectorAll('[data-kind][aria-pressed=true]').forEach(b => stage.select(b.dataset.kind, b.dataset.v));

  // draw only while the court is on screen; lower the resolution, then give up, if the device can't keep pace
  let last = performance.now(), slow = 0, count = 0, on = true;
  const stop = () => { on = false; removeEventListener('resize', onSize); removeEventListener('pointermove', onMove); document.removeEventListener('court:pick', onPick); chapters.forEach(c => { c.querySelector('.ch-in').style.top = ''; }); };
  const tick = now => {
    if (!on) return; requestAnimationFrame(tick); const ms = now - last, dt = Math.min(ms / 1000, .05); last = now; read(); if (!seen || document.hidden) { p = null; return; }
    p = p === null ? goalP : p + (goalP - p) * (1 - Math.exp(-dt * (phone ? 14 : 10))); if (Math.abs(goalP - p) < .0004) p = goalP;
    stage.progress(p, goalQ); stage.frame(dt); root.classList.add('live');
    if (ms < 400) { count++; if (ms > 34) slow++; }
    if (count >= 80) { if (slow > 48) { if (stage.dpr() > 1) stage.dpr(Math.max(1, stage.dpr() - .4)); else if (!root.dataset.keep3d) { stop(); fail(); } } count = slow = 0; }
  };
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); stop(); fail(); });
  stage.frame(0); requestAnimationFrame(tick);
  return () => { stop(); stage.dispose(); };
}
