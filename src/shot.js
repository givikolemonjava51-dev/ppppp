// Three section openings of the home page: a court line draws itself, a ball is played off it and lands as the full stop of the heading.
// Each plays once, when the heading comes into view. Nothing follows the scroll, nothing is pinned, nothing can be pressed.
// Without scripts or with reduced motion the lines and the full stops are simply there.
(() => {
  const main = document.querySelector('main');
  if (!main || !Element.prototype.animate || matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  const NS = 'http://www.w3.org/2000/svg', FLY = 860, EASE = 'cubic-bezier(.45,.05,.3,1)';
  const el = (n, a, to) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); to?.append(e); return e; };

  const play = (sec, dot, line) => {
    const m = main.getBoundingClientRect(), d = dot.getBoundingClientRect(), l = line.getBoundingClientRect(), phone = innerWidth <= 860;
    const r = d.width / 2, x1 = d.left - m.left + r, y1 = d.top - m.top + r, big = phone ? 7 : 9;
    // wide screens: a lob off the line, or from a little above the heading when the line is far. Phones: a flat drive along the last line, where there are no words
    const right = l.right - m.left - big, flat = phone && right - x1 > 90, x0 = Math.min(x1 + (flat ? 230 : 460), right), dx = x0 - x1;
    const y0 = flat ? y1 - 4 : Math.max(l.top - m.top, y1 - (phone ? 190 : 340)), dy = y1 - y0, up = flat ? parseFloat(getComputedStyle(dot.parentElement).fontSize) * .55 : dx < 160 ? 18 : 48;
    const svg = el('svg', { class: sec.matches('.on-dark') || (flat && sec.matches('.meet')) ? 'shot lit' : 'shot', 'aria-hidden': 'true', width: m.width, height: 1 });
    const way = el('path', { class: 'shot-w', d: `M${x0} ${y0}C${x0 - dx * .35} ${y0 - up} ${x1 + dx * .42} ${flat ? y1 - up : y1 - dy * .5} ${x1} ${y1}` }, svg);
    const ball = el('g', { class: 'shot-b' }, svg), turn = el('g', {}, ball);
    el('circle', { r: 10 }, turn); el('path', { d: 'M-8.2-5.6C-3.6-3.4-1.2 1.6-2.6 9.6M8.2 5.6C3.6 3.4 1.2-1.6 2.6-9.6' }, turn);
    main.append(svg);
    const n = way.getTotalLength(), K = 24, s0 = big / 10, s1 = r / 10.6;
    const at = k => { const p = way.getPointAtLength(n * k), s = k < .7 ? s0 : s0 + (s1 - s0) * (k - .7) / .3; return `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px) scale(${s.toFixed(3)})`; };
    way.style.strokeDasharray = n;
    way.animate([{ strokeDashoffset: n }, { strokeDashoffset: 0 }], { duration: FLY, easing: EASE, fill: 'both' });
    turn.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(-300deg)' }], { duration: FLY, easing: EASE, fill: 'both' });
    ball.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 120, fill: 'both' });
    ball.animate(Array.from({ length: K + 1 }, (_, i) => ({ transform: at(i / K) })), { duration: FLY, easing: EASE, fill: 'both' }).finished.then(() => {
      sec.classList.add('shot-in'); svg.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 420, delay: 80, easing: 'ease-out', fill: 'both' }).finished.then(() => svg.remove());
    });
  };

  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return; io.unobserve(e.target);
    const sec = e.target.closest('section'), line = sec.querySelector('.ctl'); line.classList.add('in');
    // wait until the words have risen to where they stay
    let y = null, still = 0; const t0 = performance.now(), see = now => { const dot = sec.querySelector('h2 .dt'), k = dot.getBoundingClientRect().top + scrollY; still = y !== null && Math.abs(k - y) < .2 ? still + 1 : 0; y = k; if ((still > 5 && now - t0 > 360) || now - t0 > 2000) play(sec, dot, line); else requestAnimationFrame(see); };
    requestAnimationFrame(see);
  }), { rootMargin: '0px 0px -16% 0px' });
  for (const s of ['.meet', '.s6', '.crew']) { const sec = main.querySelector(s), h = sec?.querySelector('h2'); if (!h?.querySelector('.dt') || !sec.querySelector('.ctl')) continue; sec.classList.add('shot-on'); io.observe(h); }
})();
