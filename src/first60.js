// "Your first 60 minutes" on the home page. One clock drives everything in one frame: the ring and the ball (t, the minute), and the crossfade of photos, words and time labels (w, how much of each chapter shows).
// Choosing a chapter fills it; the story runs through all five, 7 seconds each. It never starts by itself, stops when you leave, and every change starts from what is on screen, so quick switching never jumps
(() => {
  const root = document.querySelector('.s6'); if (!root) return;
  const $ = s => root.querySelector(s), $$ = s => [...root.querySelectorAll(s)], kids = s => [...$(s).children];
  const still = matchMedia('(prefers-reduced-motion:reduce)'), EACH = 7000, TURN = 620;
  const picks = $$('.s6-n'), P = picks.map(b => [+b.dataset.from, +b.dataset.to]), N = P.length, pics = $$('.s6-p'), words = kids('.s6-w'), segs = $$('.s6-seg'), fills = $$('.s6-fill'), bars = $$('.s6-n i i'), balls = $$('.s6-ball'), spin = $('.s6-ball image'), rolls = [kids('.s6-r'), kids('.s6-ch>span')], big = kids('.s6-k'), go = $('.s6-go'), say = root.dataset;
  const films = pics.map(p => p.querySelector('video')), clamp = v => Math.max(0, Math.min(1, v));
  let cur = 0, t = P[0][1], mode = 'idle', k = 0, tw = null, raf = 0, last = 0, near = false, used = false; // mode: idle, play, pause, done; k: how much of the chapter has been told
  let w = P.map((_, i) => +!i), y = P.map((_, i) => Math.sign(i)); // y: where a label stands in its mask, -1 above, 0 in place, 1 below

  // photos drift slowly while they show: a small scale and a small move, each its own way
  const WAY = [[1.02, 0, 0, 1.09, -1.4, -1], [1.09, 1.4, 0, 1.03, -1, 0], [1.02, 0, .8, 1.1, 1.6, -1], [1.1, 0, 1.6, 1.03, 0, -1], [1.02, 1, 0, 1.09, -1.4, .6]], pose = (s, x, y) => ({ transform: `scale(${s}) translate(${x}%,${y}%)` });
  const drift = pics.map((p, i) => { const im = p.querySelector('img'); if (still.matches || !im.animate) return null; const a = im.animate([pose(...WAY[i % 5].slice(0, 3)), pose(...WAY[i % 5].slice(3))], { duration: EACH + TURN, easing: 'cubic-bezier(.35,.2,.5,1)', fill: 'both' }); a.pause(); return a; });
  const move = () => { const on = near && mode !== 'pause'; pics.forEach((_, i) => {
    const a = drift[i], v = films[i], live = on && (i === cur || (tw && w[i] > 0));
    if (a) { if (live && a.playState !== 'finished') a.play(); else if (!live && a.playState === 'running') a.pause(); }
    if (v) { if (on && i === cur && used && !still.matches && !v.ended) v.play().catch(() => {}); else if (i !== cur || !on) v.pause(); }
  }); };
  films.forEach(v => { if (!v) return; v.addEventListener('playing', () => v.classList.add('live')); v.addEventListener('error', () => v.classList.remove('live')); });
  const rewind = i => { if (drift[i]) { drift[i].pause(); drift[i].currentTime = 0; } if (films[i]?.readyState) films[i].currentTime = 0; };

  let slide = false; // true while a swipe is under way: pictures and words also move sideways
  const paint = () => {
    let sum = 0; for (let i = 0; i < N; i++) {
      const [a, b] = P[i], f = clamp((t - a) / (b - a)), on = w[i] > .001; fills[i].style.strokeDasharray = `${(f * (b - a - .7)).toFixed(3)} 60`; bars[i].style.transform = `scaleX(${f.toFixed(4)})`;
      sum += w[i]; pics[i].classList.toggle('on', on); pics[i].style.opacity = on ? w[i] / sum : 0; pics[i].style.translate = slide ? `${(y[i] * 5).toFixed(2)}%` : ''; // layers lie on each other: this share makes a true mix, with no dark dip
      big[i].classList.toggle('on', on); big[i].style.opacity = w[i];
      const o = clamp(w[i] * 2 - 1); words[i].classList.toggle('on', on); words[i].style.translate = slide ? `${(y[i] * 36).toFixed(1)}px` : ''; words[i].lastElementChild.style.opacity = o; words[i].lastElementChild.style.transform = `translateY(${((1 - o) * 8).toFixed(2)}px)`;
      for (const e of [...rolls.map(r => r[i]), words[i].firstElementChild.firstElementChild]) { e.classList.toggle('on', on); e.style.transform = `translateY(${(y[i] * 105).toFixed(2)}%)`; e.style.opacity = clamp(w[i] * 2.4); }
    }
    balls.forEach(b => { b.style.transform = `rotate(${(t * 6).toFixed(3)}deg)`; }); spin.style.transform = `rotate(${(t * 26).toFixed(2)}deg)`;
  };
  const aim = () => mode === 'play' || mode === 'pause' ? P[cur][0] + (P[cur][1] - P[cur][0]) * clamp(k) : P[cur][1];
  const step = now => {
    raf = 0; const d = Math.min(200, now - (last || now)); last = now;
    if (mode === 'play') { k += d / EACH; if (k >= 1) { if (cur < N - 1) { show(cur + 1, 0); } else { k = 1; set('done'); } } }
    if (tw) {
      const p = tw.p = Math.min(1, tw.p + d / TURN), e = 1 - (1 - p) ** 3, s = p * p * (3 - 2 * p); w = tw.w.map((v, i) => v + ((i === cur) - v) * s); y = tw.y.map((v, i) => v + (Math.sign(i - cur) - v) * e); t = tw.t + (aim() - tw.t) * e;
      if (p === 1) { tw = null; slide = false; move(); }
    } else t = aim();
    paint(); if (tw || mode === 'play') raf = requestAnimationFrame(step); else last = 0;
  };
  const run = () => { raf ||= requestAnimationFrame(step); };

  const show = (n, from = null) => {
    const same = n === cur; k = from ?? 1; cur = n;
    if (!same) {
      if (w[n] < .001) { rewind(n); y[n] = Math.sign(n - w.indexOf(Math.max(...w))) || 1; } used = true;
      picks.forEach((b, i) => b.setAttribute('aria-pressed', i === n)); segs.forEach((s, i) => s.classList.toggle('on', i === n)); fills.forEach((s, i) => s.classList.toggle('done', i < n)); words.forEach((e, i) => { e.inert = i !== n; });
      const f = films[n + 1]; if (f && !navigator.connection?.saveData) f.preload = 'auto';
    }
    if (still.matches) { tw = null; w = P.map((_, i) => +(i === n)); y = P.map((_, i) => Math.sign(i - n)); t = aim(); paint(); } else tw = { p: 0, w: [...w], y: [...y], t };
    arrows.forEach(b => { b.disabled = !picks[n + +b.dataset.d]; }); move(); run();
  };
  const set = m => {
    mode = m; say.mode = m; const l = say[m === 'play' ? 'pause' : m === 'done' ? 'again' : m === 'pause' ? 'on' : 'play']; go.setAttribute('aria-label', l); if (m !== 'play') go.lastElementChild.textContent = l;
    $('.s6-w').setAttribute('aria-live', m === 'play' ? 'off' : 'polite'); move(); if (m === 'play') run();
  };
  // the one button: play, pause, go on, watch again. The story always starts from the first minute
  go.onclick = () => {
    if (mode === 'play') return set('pause'); if (mode === 'pause') return set('play');
    used = true; if (cur === 0) rewind(0); mode = 'play'; show(0, 0); set('play'); window.gtag?.('event', 'first60_story');
  };
  const pick = (n, focus) => { n = Math.max(0, Math.min(N - 1, n)); if (mode !== 'idle') set('idle'); show(n); if (focus) picks[n].focus(); };
  picks.forEach((b, i) => { b.onclick = () => { pick(i); window.gtag?.('event', 'first60_chapter', { n: i + 1 }); }; b.onkeydown = e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); pick(cur + d, true); } }; });
  segs.forEach((s, i) => { s.onclick = () => pick(i); });

  // phones: the chapters follow the finger sideways, clock, picture and words together. Up and down stays with the page
  let g = null, wait = 0; const wide = () => root.clientWidth * .8;
  const drag = dx => {
    let f = Math.max(-1, Math.min(1, -dx / wide())); const to = cur + Math.sign(f); if (to < 0 || to >= N) f *= .18; g.f = f; const a = to < 0 || to >= N ? 0 : Math.abs(f);
    if (a && w[to] < .001) rewind(to); w = P.map((_, i) => i === cur ? 1 - a : i === to ? a : 0); y = P.map((_, i) => i === cur || i === to ? Math.max(-1, Math.min(1, i - cur - f)) : Math.sign(i - cur)); t = P[cur][1] + (a ? (P[to][1] - P[cur][1]) * a : 0);
    slide = true; wait ||= requestAnimationFrame(() => { wait = 0; if (g?.on) paint(); });
  };
  const drop = v => {
    if (!g) return; const { on, x, f = 0, t0 } = g; g = null; if (!on) return; cancelAnimationFrame(wait); wait = 0; const dx = v?.changedTouches ? v.changedTouches[0].clientX - x : 0, quick = Math.abs(dx) / Math.max(1, performance.now() - t0) > .45 && Math.abs(dx) > 24;
    const n = cur + (v?.type === 'touchend' && (Math.abs(f) > .2 || quick) ? -Math.sign(dx) : 0); show(Math.max(0, Math.min(N - 1, n)));
  };
  $$('.s6-m,.s6-c,.s6-w').forEach(e => {
    e.addEventListener('touchstart', v => { if (v.touches.length > 1) return drop(); g = { x: v.touches[0].clientX, y: v.touches[0].clientY, t0: performance.now(), on: false }; }, { passive: true });
    e.addEventListener('touchmove', v => {
      if (!g) return; const dx = v.touches[0].clientX - g.x, dy = v.touches[0].clientY - g.y;
      if (!g.on) { if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { g = null; return; } if (Math.abs(dx) < 10 || Math.abs(dx) < Math.abs(dy) * 1.4) return; g.on = true; g.x += Math.sign(dx) * 10; used = true; tw = null; if (mode !== 'idle') set('idle'); k = 1; }
      if (!still.matches) drag(v.touches[0].clientX - g.x); else g.f = -dx / wide();
    }, { passive: true });
    e.addEventListener('touchend', drop, { passive: true }); e.addEventListener('touchcancel', drop, { passive: true });
  });
  const arrows = $$('.s6-a button'); arrows.forEach(b => { b.onclick = () => pick(cur + +b.dataset.d); });

  new IntersectionObserver(es => { near = es.at(-1).intersectionRatio >= .15; if (!near && mode === 'play') set('pause'); else move(); }, { threshold: [0, .15, .3] }).observe($('.s6-g'));
  document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'play') set('pause'); });
  // the first look: heading out of its mask, the ring draws itself once
  const head = $('h2'); if (!still.matches && head.getBoundingClientRect().top > innerHeight) {
    head.classList.add('pre'); new IntersectionObserver((es, o) => { if (es.at(-1).isIntersecting) { o.disconnect(); head.classList.remove('pre'); } }, { rootMargin: '0px 0px -8% 0px' }).observe(head);
    new IntersectionObserver((es, o) => { if (es.at(-1).isIntersecting) { o.disconnect(); if (mode === 'idle' && !tw && cur === 0) { t = 0; tw = { p: 0, w: [...w], y: [...y], t }; run(); } } }, { threshold: .4 }).observe($('.s6-c'));
  }
  paint();
})();
