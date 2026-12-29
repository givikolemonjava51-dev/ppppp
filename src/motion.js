// Motion for every page. Nothing here is needed to read or use the site; with reduced motion the file does nothing.
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

const $$ = (s, r = document) => [...r.querySelectorAll(s)], esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
if (!matchMedia('(prefers-reduced-motion:reduce)').matches) (document.fonts?.ready ?? Promise.resolve()).then(() => {
  gsap.registerPlugin(ScrollTrigger); const wide = matchMedia('(min-width:861px)').matches && !matchMedia('(pointer:coarse)').matches;
  if (wide) { const lenis = new Lenis({ autoRaf: false, lerp: .12, anchors: true }); lenis.on('scroll', ScrollTrigger.update); gsap.ticker.add(t => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0); }

  // headlines: words rise out of a mask, one after another
  $$('[data-split]').forEach(h => {
    const above = h.getBoundingClientRect().top < innerHeight * .9;
    h.innerHTML = h.textContent.trim().split(/\s+/).map(w => `<span class="w"><span>${esc(w)}</span></span>`).join(' ');
    gsap.from(h.querySelectorAll('.w>span'), { yPercent: 110, duration: 1, stagger: .08, ease: 'expo.out', ...(above ? {} : { scrollTrigger: { trigger: h, start: 'top 88%', once: true } }) });
  });
  // the statement fills in as you read it
  $$('[data-words]').forEach(p => { p.innerHTML = p.textContent.trim().split(/\s+/).map(w => `<span>${esc(w)}</span>`).join(' '); gsap.fromTo(p.children, { opacity: .55 }, { opacity: 1, stagger: .1, ease: 'none', scrollTrigger: { trigger: p, start: 'top 78%', end: 'bottom 48%', scrub: .4 } }); });

  // pictures sit a little deeper than the page
  $$('.bg img').forEach(i => gsap.fromTo(i, { yPercent: i.closest('.hero') ? 0 : -12 }, { yPercent: i.closest('.hero') ? 8 : 0, ease: 'none', scrollTrigger: { trigger: i.closest('section'), start: i.closest('.hero') ? 'top top' : 'top bottom', end: 'bottom top', scrub: true } }));
  $$('.band img,.st-g .ph img,.say .ph img').forEach(i => gsap.fromTo(i, { yPercent: -5, scale: 1.12 }, { yPercent: 5, scale: 1.12, ease: 'none', scrollTrigger: { trigger: i.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } }));
  $$('.giant').forEach(g => gsap.fromTo(g, { xPercent: g.closest('.about-hero') ? 0 : 4 }, { xPercent: -3, ease: 'none', scrollTrigger: { trigger: g.closest('section'), start: g.closest('.about-hero') ? 'top top' : 'top bottom', end: 'bottom top', scrub: .5 } }));
  // full-bleed scenes open up like a shutter as they arrive
  $$('.court,.crew').forEach(s => gsap.fromTo(s, { clipPath: wide ? 'inset(9% 7% 0% 7%)' : 'inset(6% 5% 0% 5%)' }, { clipPath: 'inset(0% 0% 0% 0%)', ease: 'none', scrollTrigger: { trigger: s, start: 'top 92%', end: 'top 12%', scrub: true } }));
  // one ball crosses the opening statement; its flight is drawn by your scroll
  $$('.arc').forEach(a => { const line = a.querySelector('path'), ball = a.querySelector('circle'), n = line.getTotalLength(), o = { t: 0 };
    line.style.strokeDashoffset = 1;
    gsap.to(o, { t: 1, ease: 'none', scrollTrigger: { trigger: a.parentElement, start: 'top 70%', end: 'bottom 55%', scrub: .5 }, onUpdate: () => { const p = line.getPointAtLength(o.t * n); line.style.strokeDashoffset = 1 - o.t; ball.setAttribute('cx', p.x); ball.setAttribute('cy', p.y); } }); });
  $$('.ticker>div').forEach(t => gsap.fromTo(t, { x: () => innerWidth * .12 }, { x: () => Math.min(0, innerWidth * .9 - t.scrollWidth), ease: 'none', scrollTrigger: { trigger: t.parentElement, start: 'top bottom', end: 'bottom top', scrub: .5, invalidateOnRefresh: true } }));

  // programs: the page scrolls down, the row travels sideways. Touch screens and small windows get a normal swipe instead
  const show = document.querySelector('.show');
  if (show && wide && innerHeight > 620) {
    const track = show.querySelector('.track'), dist = () => Math.max(0, track.scrollWidth - innerWidth); show.classList.add('run');
    const size = () => { show.style.height = innerHeight + dist() + 'px'; }; size(); ScrollTrigger.addEventListener('refreshInit', size);
    gsap.to(track, { x: () => -dist(), ease: 'none', scrollTrigger: { trigger: show, start: 'top top', end: 'bottom bottom', scrub: true, invalidateOnRefresh: true } });
    // keyboard: bring the focused programme into view
    track.addEventListener('focusin', e => { const a = e.target.closest('.slide'); show.querySelector('.show-in').scrollLeft = 0; if (a && a.matches(':focus-visible')) scrollTo({ top: show.offsetTop + Math.min(dist(), Math.max(0, a.offsetLeft - innerWidth * .3)), behavior: 'instant' }); });
  }
  addEventListener('load', () => ScrollTrigger.refresh()); document.addEventListener('layout', () => ScrollTrigger.refresh());
});
