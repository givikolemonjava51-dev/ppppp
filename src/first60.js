// "Your first 60 minutes" on the home page. One number drives everything: t, the minute on the clock.
// Choosing a chapter moves t to the end of that chapter; the story lets t run through all five. It never starts by itself and stops when you leave
(() => {
  const root = document.querySelector('.s6'); if (!root) return;
  const $ = s => root.querySelector(s), $$ = s => [...root.querySelectorAll(s)];
  const still = matchMedia('(prefers-reduced-motion:reduce)'), EASE = 'cubic-bezier(.22,.8,.26,1)', EACH = 7000;
  const P = $$('.s6-n').map(b => [+b.dataset.from, +b.dataset.to]), pics = $$('.s6-p'), words = $$('.s6-w>div'), picks = $$('.s6-n'), segs = $$('.s6-seg'), bars = $$('.s6-pr i');
  const arc = $('.s6-arc'), ball = $('.s6-ball'), out = $('.s6-r'), num = $('.s6-k'), go = $('.s6-go'), play = $('.s6-play'), say = root.dataset;
  let cur = 0, t = P[0][1], range = [...P[0]], raf = 0, tween = null, mode = 'idle', k = 0, last = 0, near = false; // mode: idle, play, pause, done
  const mm = v => String(Math.round(v)).padStart(2, '0') + ':00';

  const paint = () => {
    arc.style.strokeDasharray = `${t.toFixed(2)} 60`; ball.style.transform = `rotate(${t * 6}deg)`; ball.firstElementChild.style.transform = `rotate(${t * 26}deg)`;
    out.textContent = `${mm(range[0])}–${mm(range[1])}`;
  };
  const step = now => {
    raf = 0; const d = Math.min(64, now - (last || now)); last = now; let more = false;
    if (tween) { tween.p = Math.min(1, tween.p + d / tween.ms); const e = 1 - (1 - tween.p) ** 3; t = tween.t0 + (tween.t1 - tween.t0) * e; range = tween.r0.map((v, i) => v + (tween.r1[i] - v) * e); if (tween.p === 1) tween = null; else more = true; }
    if (mode === 'play') {
      k += d / EACH; const [a, b] = P[cur]; if (!tween) t = still.matches ? b : a + (b - a) * Math.min(1, k); bars[cur].style.transform = `scaleX(${Math.min(1, k)})`;
      if (k >= 1) { if (cur < P.length - 1) { k = 0; show(cur + 1, 1, P[cur + 1][0]); } else set('done'); } more = mode === 'play' || more;
    }
    paint(); if (more) raf = requestAnimationFrame(step); else last = 0;
  };
  const run = () => { raf ||= requestAnimationFrame(step); };

  // pictures and films: the next one opens over the one before
  const film = () => pics.forEach((p, i) => { const v = p.querySelector('video'); if (!v) return; if (i === cur && near && mode !== 'pause' && !p.dataset.stop && !still.matches) v.play().catch(() => {}); else v.pause(); });
  const show = (n, dir = Math.sign(n - cur) || 1, to = P[n][1]) => {
    const was = cur; cur = n;
    tween = still.matches ? null : { p: 0, ms: 800, t0: t, t1: to, r0: [...range], r1: P[n] }; if (!tween) { t = to; range = [...P[n]]; } run();
    if (was === n) return;
    picks.forEach((b, i) => b.setAttribute('aria-pressed', i === n)); segs.forEach((s, i) => s.classList.toggle('on', i === n)); root.style.setProperty('--n', n); root.classList.toggle('s6-end', n === P.length - 1);
    words.forEach((w, i) => { w.classList.toggle('on', i === n); w.inert = i !== n; }); pics.forEach((p, i) => { p.classList.toggle('was', i === was); p.classList.toggle('on', i === n); }); num.textContent = n + 1; film();
    if (still.matches || !num.animate) return;
    const from = dir > 0 ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0)';
    pics[n].animate([{ clipPath: from }, { clipPath: 'inset(0 0 0 0)' }], { duration: 620, easing: EASE }); pics[n].firstElementChild.animate([{ transform: `translateX(${dir * 9}%) scale(1.08)` }, { transform: 'none' }], { duration: 620, easing: EASE });
    const h = words[was].firstElementChild.firstElementChild, a = words[n].firstElementChild.firstElementChild, p = words[n].lastElementChild;
    words[was].animate([{ visibility: 'visible' }, { visibility: 'visible' }], { duration: 230 }); words[was].lastElementChild.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: 'backwards' });
    h.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(-90%)', opacity: 0 }], { duration: 230, easing: 'ease-in' });
    a.animate([{ transform: 'translateY(105%)' }, { transform: 'none' }], { duration: 440, delay: 140, easing: EASE, fill: 'backwards' }); p.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 400, delay: 260, easing: EASE, fill: 'backwards' });
    num.animate([{ transform: `translateY(${dir * 40}%)`, opacity: 0 }, { transform: 'none' }], { duration: 480, easing: EASE });
  };

  const set = m => {
    mode = m; root.dataset.mode = m; const l = say[m === 'play' ? 'pause' : m === 'done' ? 'again' : m === 'pause' ? 'on' : 'play']; go.setAttribute('aria-label', l); play.lastElementChild.textContent = l;
    $('.s6-w').setAttribute('aria-live', m === 'play' ? 'off' : 'polite'); film(); if (m === 'play') run();
  };
  const reset = n => bars.forEach((b, i) => { b.style.transform = `scaleX(${i < n ? 1 : 0})`; });
  const story = () => {
    if (mode === 'play') return set('pause'); if (mode === 'pause') return set('play');
    k = 0; reset(0); show(0, -1, 0); set('play'); window.gtag?.('event', 'first60_story');
  };
  const pick = (n, focus) => { n = Math.max(0, Math.min(P.length - 1, n)); if (mode !== 'idle') { reset(0); set('idle'); } show(n); if (focus) picks[n].focus(); edge(); };
  const prev = $('.s6-prev'), next = $('.s6-next'), edge = () => { prev.setAttribute('aria-disabled', cur === 0); next.setAttribute('aria-disabled', cur === P.length - 1); };
  new MutationObserver(edge).observe(root, { attributeFilter: ['style'] });

  picks.forEach((b, i) => { b.onclick = () => { pick(i); window.gtag?.('event', 'first60_chapter', { n: i + 1 }); }; b.onkeydown = e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); pick(cur + d, true); } }; });
  segs.forEach((s, i) => { s.onclick = () => pick(i); }); prev.onclick = () => pick(cur - 1); next.onclick = () => pick(cur + 1); go.onclick = play.onclick = story;
  $('.s6-again').onclick = () => { set('idle'); story(); go.focus({ preventScroll: true }); };
  $$('.s6-v').forEach(b => { const p = b.closest('.s6-p'), v = p.querySelector('video'); b.onclick = () => { if (v.paused) { delete p.dataset.stop; v.play().catch(() => {}); } else { p.dataset.stop = 1; v.pause(); } }; v.onplay = v.onpause = () => b.setAttribute('aria-pressed', v.paused); });

  // a sideways swipe over the picture or the words turns the chapter; up and down stays with the page
  let x0 = null, y0 = 0; $$('.s6-m,.s6-w').forEach(e => {
    e.addEventListener('touchstart', v => { x0 = v.touches.length === 1 ? v.touches[0].clientX : null; y0 = v.touches[0].clientY; }, { passive: true });
    e.addEventListener('touchend', v => { if (x0 === null) return; const dx = v.changedTouches[0].clientX - x0, dy = v.changedTouches[0].clientY - y0; x0 = null; if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy) * 1.6) pick(cur + (dx < 0 ? 1 : -1)); }, { passive: true });
  });

  new IntersectionObserver(es => { near = es.at(-1).isIntersecting; if (!near && mode === 'play') set('pause'); else film(); }).observe($('.s6-m'));
  document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'play') set('pause'); });
  // the first look: heading out of its mask, the ring draws itself once
  const head = $('h2'); if (!still.matches && head.getBoundingClientRect().top > innerHeight) {
    head.classList.add('pre'); new IntersectionObserver((es, o) => { if (es.at(-1).isIntersecting) { o.disconnect(); head.classList.remove('pre'); } }, { rootMargin: '0px 0px -8% 0px' }).observe(head);
    new IntersectionObserver((es, o) => { if (es.at(-1).isIntersecting) { o.disconnect(); if (mode === 'idle' && !tween && cur === 0) { t = 0; tween = { p: 0, ms: 900, t0: 0, t1: P[0][1], r0: range, r1: range }; run(); } } }, { threshold: .4 }).observe($('.s6-c'));
  }
  edge(); paint();
})();
