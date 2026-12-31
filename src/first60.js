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

  const paint = () => {
    let sum = 0; for (let i = 0; i < N; i++) {
      const [a, b] = P[i], f = clamp((t - a) / (b - a)), on = w[i] > .001; fills[i].style.strokeDasharray = `${(f * (b - a - .7)).toFixed(3)} 60`; bars[i].style.transform = `scaleX(${f.toFixed(4)})`;
      sum += w[i]; pics[i].classList.toggle('on', on); pics[i].style.opacity = on ? w[i] / sum : 0; // layers lie on each other: this share makes a true mix, with no dark dip
      big[i].classList.toggle('on', on); big[i].style.opacity = w[i];
      const o = clamp(w[i] * 2 - 1); words[i].classList.toggle('on', on); words[i].lastElementChild.style.opacity = o; words[i].lastElementChild.style.transform = `translateY(${((1 - o) * 8).toFixed(2)}px)`;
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
      if (p === 1) { tw = null; move(); }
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
    move(); run();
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

  // a sideways swipe over the picture or the words turns the chapter; up and down stays with the page
  let x0 = null, y0 = 0; $$('.s6-m,.s6-w').forEach(e => {
    e.addEventListener('touchstart', v => { x0 = v.touches.length === 1 ? v.touches[0].clientX : null; y0 = v.touches[0].clientY; }, { passive: true });
    e.addEventListener('touchend', v => { if (x0 === null) return; const dx = v.changedTouches[0].clientX - x0, dy = v.changedTouches[0].clientY - y0; x0 = null; if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy) * 1.6) pick(cur + (dx < 0 ? 1 : -1)); }, { passive: true });
  });

  new IntersectionObserver(es => { near = es.at(-1).intersectionRatio >= .15; if (!near && mode === 'play') set('pause'); else move(); }, { threshold: [0, .15, .3] }).observe($('.s6-g'));
  document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'play') set('pause'); });
  // the first look: heading out of its mask, the ring draws itself once
  const head = $('h2'); if (!still.matches && head.getBoundingClientRect().top > innerHeight) {
    head.classList.add('pre'); new IntersectionObserver((es, o) => { if (es.at(-1).isIntersecting) { o.disconnect(); head.classList.remove('pre'); } }, { rootMargin: '0px 0px -8% 0px' }).observe(head);
    new IntersectionObserver((es, o) => { if (es.at(-1).isIntersecting) { o.disconnect(); if (mode === 'idle' && !tw && cur === 0) { t = 0; tw = { p: 0, w: [...w], y: [...y], t }; run(); } } }, { threshold: .4 }).observe($('.s6-c'));
  }
  paint();
})();
