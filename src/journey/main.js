// The one 3D moment on the page: three short chapters on a live court. Fetched only when the visitor gets close to it.
// All copy, links and buttons live in the HTML and work without this file.
import { createStage } from './stage.js';

export function start({ fail }) {
  const root = document.documentElement, canvas = document.getElementById('court'), box = canvas.closest('.court'), chapters = [...box.querySelectorAll('.ch')], phone = matchMedia('(pointer:coarse)').matches || innerWidth < 860;
  let stage; try { stage = createStage(canvas, { lite: phone }); } catch (e) { return fail(); }

  const fit = () => { stage.resize(canvas.clientWidth, canvas.clientHeight); stage.wake(); }; fit(); addEventListener('resize', fit);

  // 1, 2 and 3 are the lessons; the camera travels between them when a tab is chosen
  const onPlay = e => { stage.play(e.detail); e.detail.poke = () => stage.wake(); }; document.addEventListener('court:play', onPlay); if (window.courtPlay) onPlay({ detail: window.courtPlay });
  const open = () => Math.max(0, chapters.findIndex(c => !c.hasAttribute('data-off'))) + 1;
  let hurry = 1, goalP = open(), goalQ = 0, p = goalP, seen = false; const onTab = () => { goalP = open(); fit(); hurry = Math.max(1, Math.abs(goalP - p) * .8); stage.select('wake'); if (goalP === 2) stage.select('shot', box.querySelector('.improve .opts [aria-pressed=true]').dataset.v); if (goalP === 3) stage.select('form', box.querySelector('.compete .opts [aria-pressed=true]').dataset.v); }; document.addEventListener('court:tab', onTab);
  const read = () => { const b = box.getBoundingClientRect(); seen = b.top < innerHeight && b.bottom > 0; };

  const onPick = e => stage.select(e.detail.kind, e.detail.v), onMove = e => { if (!seen) return; stage.pointer(e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1); stage.wake(); };
  document.addEventListener('court:pick', onPick); if (!phone) addEventListener('pointermove', onMove, { passive: true });
  const grab = box.querySelector('.grab'); let x0 = null, y0 = 0;
  grab.onpointerdown = e => { grab.classList.add('used'); x0 = e.clientX; y0 = e.clientY; grab.setPointerCapture(e.pointerId); };
  grab.onpointermove = e => { if (x0 === null) return; stage.drag(e.clientX - x0, e.pointerType === 'touch' ? 0 : e.clientY - y0, true); x0 = e.clientX; y0 = e.clientY; };
  grab.onpointerup = grab.onpointercancel = () => { x0 = null; stage.drag(0, 0, false); };
  box.querySelectorAll('.improve [aria-pressed=true],.compete [aria-pressed=true]').forEach(b => stage.select(b.dataset.kind, b.dataset.v));
  // markers on the racket: the same choices as the row of buttons, placed on the part itself
  const spots = new Map([...box.querySelectorAll('.spot')].map(b => [b.dataset.v, b])), reset = box.querySelector('[data-act=reset]'), replay = box.querySelector('[data-act=replay]');
  spots.forEach((b, v) => { b.onclick = () => box.querySelector(`.learn .opts [data-v=${v}]`).click(); });
  if (reset) reset.onclick = () => stage.select('part', 'home'); if (replay) replay.onclick = () => stage.select('shot', box.querySelector('.improve .opts [aria-pressed=true]').dataset.v);
  const place = () => { const on = p === 1 && goalP === 1; stage.spots().forEach(([id, x, y, front]) => { const b = spots.get(id); if (!b) return; b.style.transform = `translate(${x}px,${y}px)`; b.classList.toggle('off', !on || !front); }); if (reset) reset.classList.toggle('off', !stage.turned()); };

  // draw only while the court is on screen; lower the resolution, then give up, if the device can't keep pace
  let last = performance.now(), slow = 0, count = 0, on = true, near = true, asleep = false;
  // off screen, or in a hidden tab, the loop itself stops
  const rouse = () => { if (on && asleep && near && !document.hidden) { asleep = false; last = performance.now(); requestAnimationFrame(tick); } }, eye = new IntersectionObserver(es => { near = es.at(-1).isIntersecting; rouse(); }, { rootMargin: '80px 0px' }); eye.observe(box); document.addEventListener('visibilitychange', rouse);
  const stop = () => { on = false; eye.disconnect(); document.removeEventListener('visibilitychange', rouse); removeEventListener('resize', fit); document.removeEventListener('court:tab', onTab); removeEventListener('pointermove', onMove); document.removeEventListener('court:play', onPlay); document.removeEventListener('court:pick', onPick); };
  const tick = now => {
    if (!on) return; if (!near || document.hidden) { asleep = true; return; } requestAnimationFrame(tick); if (phone && now - last < 14) return; const ms = now - last, dt = Math.min(ms / 1000, .05); last = now; read(); if (!seen) return;
    if (p === goalP && !stage.busy()) return; // everything is at rest: nothing to draw
    p += Math.sign(goalP - p) * Math.min(Math.abs(goalP - p), dt * 1.1 * hurry); if (Math.abs(goalP - p) < .0004) p = goalP;
    stage.progress(p, goalQ); stage.frame(dt); place(); root.classList.add('live');
    if (ms < 400) { count++; if (ms > 34) slow++; }
    if (count >= 80) { if (slow > 48) { if (stage.dpr() > 1) stage.dpr(Math.max(1, stage.dpr() - .4)); else if (!root.dataset.keep3d) { stop(); fail(); } } count = slow = 0; }
  };
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); stop(); fail(); });
  stage.frame(0); requestAnimationFrame(tick);
  return () => { stop(); stage.dispose(); };
}
