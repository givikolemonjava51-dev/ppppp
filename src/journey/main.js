// Ties the 3D court to the page: scroll moves the camera, the buttons in the text drive the scene.
// Loaded after the page is usable. All copy, links and buttons live in the HTML and work without this file.
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { createStage } from './stage.js';

const $$ = (s, r = document) => [...r.querySelectorAll(s)], root = document.documentElement;

export async function start({ fail }) {
  gsap.registerPlugin(ScrollTrigger);
  const canvas = document.getElementById('court'), chapters = $$('.ch'), words = JSON.parse(document.body.dataset.words), phone = matchMedia('(pointer:coarse)').matches || innerWidth < 860;
  await Promise.race([Promise.all(['900 40px Archivo', '900 40px "Noto Sans Georgian"'].map(f => document.fonts.load(f, words.learn + 'GIVIKO123'))), new Promise(r => setTimeout(r, 2500))]);

  let stage; try { stage = createStage(canvas, { words, lite: phone, onLoad: () => root.classList.add('live') }); } catch (e) { return fail(); }
  window.__court = stage;
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); stop(); fail(); });

  // smooth wheel only where there is a wheel; touch keeps its native feel
  let lenis = null;
  if (!phone && matchMedia('(hover:hover)').matches) { lenis = new Lenis({ autoRaf: false, lerp: .11, anchors: { offset: 0 } }); lenis.on('scroll', ScrollTrigger.update); }

  // chapters taller than the screen stick by their bottom edge, so nothing is ever cut off
  const fit = () => { chapters.forEach(c => { const i = c.querySelector('.ch-in'); i.style.top = Math.min(0, innerHeight - i.offsetHeight) + 'px'; }); const b = canvas.parentElement; stage.resize(b.clientWidth, b.clientHeight); };
  fit(); let wide = innerWidth, tall = innerHeight; addEventListener('resize', () => { if (innerWidth === wide && Math.abs(innerHeight - tall) < 120 && phone) return; wide = innerWidth; tall = innerHeight; fit(); ScrollTrigger.refresh(); });

  // progress: whole numbers are chapters, fractions are the camera moves between them
  let goalP = 0, goalQ = 0, p = null, seen = true;
  const read = () => {
    const H = innerHeight; seen = false;
    for (let i = 0; i < chapters.length; i++) {
      const r = chapters[i].getBoundingClientRect(); if (r.bottom <= 0 || r.top >= H) continue; seen = true;
      const next = chapters[i + 1], last = i === chapters.length - 1;
      if (r.bottom >= H) { if (r.top > 0) { if (last) { goalP = i - .5 + .5 * (1 - r.top / H); goalQ = 0; return; } continue; } goalP = i; goalQ = r.height > H ? -r.top / (r.height - H) : 0; return; }
      if (next && Math.abs(next.getBoundingClientRect().top - r.bottom) < 4) { goalP = i + 1 - r.bottom / H; goalQ = 0; return; }
      goalP = i; goalQ = 1; return;
    }
  };

  // type: title words rise into place; the hero figure and headline sit on different depths
  $$('[data-split]').forEach(h => {
    h.innerHTML = h.textContent.trim().split(/\s+/).map(w => `<span class="w"><span>${w.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</span></span>`).join(' ');
    gsap.from(h.querySelectorAll('.w>span'), { yPercent: 112, rotate: 3, duration: .8, stagger: .07, ease: 'power3.out', scrollTrigger: { trigger: h, start: 'top 86%', toggleActions: 'play none none reverse' } });
  });
  $$('.ch-t').forEach(t => gsap.from([...t.children].filter(x => x.tagName !== 'H2'), { y: 26, opacity: 0, duration: .6, stagger: .06, ease: 'power2.out', clearProps: 'transform,opacity', scrollTrigger: { trigger: t, start: 'top 80%', once: true } }));
  const hero = chapters[0], sc = { trigger: hero, start: 'top top', end: 'bottom bottom', scrub: .4 };
  gsap.to('.hero-figure', { yPercent: 104, ease: 'power1.in', scrollTrigger: sc }); gsap.to('.hero .h-big', { yPercent: -34, scale: 1.05, transformOrigin: '0 50%', ease: 'none', scrollTrigger: sc });

  // buttons and dragging
  const onPick = e => stage.select(e.detail.kind, e.detail.v); document.addEventListener('court:pick', onPick);
  $$('[data-kind][aria-pressed=true],[data-kind][aria-selected=true]').forEach(b => stage.select(b.dataset.kind, b.dataset.v));
  const grab = document.querySelector('.grab'); let x0 = null;
  grab?.addEventListener('pointerdown', e => { x0 = e.clientX; grab.setPointerCapture(e.pointerId); });
  grab?.addEventListener('pointermove', e => { if (x0 === null) return; stage.drag(e.clientX - x0, true); x0 = e.clientX; });
  for (const n of ['pointerup', 'pointercancel']) grab?.addEventListener(n, () => { x0 = null; stage.drag(0, false); });
  if (!phone) addEventListener('pointermove', e => stage.pointer(e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1), { passive: true });

  // draw only while the court is on screen; lower the resolution, then give up, if the device can't keep pace
  let last = 0, slow = 0, count = 0, on = true;
  const tick = now => {
    if (!on) return; requestAnimationFrame(tick); lenis?.raf(now); const gapMs = now - last, dt = Math.min(gapMs / 1000, .05); last = now; read();
    if (!seen || document.hidden) return;
    p = p === null || Math.abs(goalP - p) > 1.6 ? goalP : p + (goalP - p) * (1 - Math.exp(-dt * (phone ? 14 : 10))); if (Math.abs(goalP - p) < .0004) p = goalP;
    stage.progress(p, goalQ); stage.frame(dt);
    if (gapMs < 400) { count++; if (gapMs > 34) slow++; }
    if (count >= 80) { if (slow > 48) { if (stage.dpr() > 1) stage.dpr(Math.max(1, stage.dpr() - .4)); else if (!root.dataset.keep3d) { stop(); fail(); } } count = slow = 0; }
  };
  const stop = () => { on = false; lenis?.destroy(); ScrollTrigger.getAll().forEach(t => t.kill(true)); gsap.set('.hero-figure,.hero .h-big,.ch-t>*,.w>span', { clearProps: 'all' }); document.removeEventListener('court:pick', onPick); chapters.forEach(c => { c.querySelector('.ch-in').style.top = ''; }); };
  requestAnimationFrame(t => { last = t; tick(t); }); ScrollTrigger.refresh();
  return () => { stop(); stage.dispose(); };
}
