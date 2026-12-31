// The brand's lime ball on the home page. It leaves the hero, bounces from section to section and settles as the full stop of the community heading.
// Its place depends only on how far the page is scrolled: nothing moves on its own, nothing is pinned, nothing can be pressed.
// If its way would cross text or a button on this screen, it is not shown at all.
(() => {
  const $ = (s, r = document) => r.querySelector(s), main = $('main'), hero = $('.hero'), lab = $('.crew h2'), meet = $('.meet .bc'), cards = [...document.querySelectorAll('.kk .bc')];
  if (!hero || !lab || !meet || cards.length < 3 || matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  const cv = document.createElement('canvas'), cx = cv.getContext('2d'); cv.className = 'pb'; cv.setAttribute('aria-hidden', 'true'); cv.hidden = true; main.append(cv);

  // --- the ball: a lit sphere with felt and a seam that turns with it
  let R = 20, N = 0, px = [], im;
  const size = r => {
    const d = Math.min(devicePixelRatio || 1, 3); R = r; N = Math.round(r * 2 * d) + 2; cv.width = cv.height = N; cv.style.width = cv.style.height = N / d + 'px'; im = cx.createImageData(N, N); px = [];
    const c = (N - 1) / 2, q = r * d;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const x = (i - c) / q, y = (j - c) / q, l = x * x + y * y; if (l > 1.06) continue;
      const z = Math.sqrt(Math.max(0, 1 - l)), lit = Math.max(0, -.45 * x - .68 * y + .58 * z), edge = Math.min(1, Math.max(0, (1 - Math.sqrt(l)) * q + .6));
      px.push([(j * N + i) * 4, x, y, z, .5 + .56 * lit - .14 * Math.max(0, y) * (1 - z), Math.pow(lit, 9) * .16, edge]);
    }
  };
  const A = (() => { const v = [.42, -.25, .87], n = Math.hypot(...v); return v.map(k => k / n); })();
  const paint = a => {
    const c = Math.cos(a), s = Math.sin(a), t = 1 - c, [u, v, w] = A, D = im.data;
    const m = [t * u * u + c, t * u * v + s * w, t * u * w - s * v, t * u * v - s * w, t * v * v + c, t * v * w + s * u, t * u * w + s * v, t * v * w - s * u, t * w * w + c];
    for (const [i, x, y, z, l, h, e] of px) {
      const X = m[0] * x + m[1] * y + m[2] * z, Y = m[3] * x + m[4] * y + m[5] * z, Z = m[6] * x + m[7] * y + m[8] * z;
      const f = Math.abs(Z - 2.8 * X * Y) / Math.hypot(1, 2.8 * X, 2.8 * Y), k = Math.max(0, Math.min(1, (.085 - f) / .045));
      const g = ((Math.sin(Math.round(X * 11) * 127.1 + Math.round(Y * 11) * 311.7 + Math.round(Z * 11) * 74.7) * 43758.5) % 1), q = l * (1 + g * .1 * (1 - k)) ;
      D[i] = (221 + 25 * k) * q + 255 * h; D[i + 1] = (251 - 3 * k) * q + 255 * h; D[i + 2] = (66 + 160 * k) * q + 190 * h; D[i + 3] = 255 * e;
    }
    cx.putImageData(im, 0, 0);
  };

  // --- the way, in page coordinates. Every leg is a throw: x moves evenly, y falls like a real ball. s = scroll position at which the point is reached
  let legs = [], end = 0, on = false, slim = false, now = null, why = '';
  // (the words of the hero lift a little while scrolling: measured as if they had not)
  const lift = e => { const w = $('.h-w'); return e && w?.contains(e) ? new DOMMatrix(getComputedStyle(w).transform).m42 : 0; };
  const box = (e, r = e.getBoundingClientRect(), t = main.getBoundingClientRect()) => { const k = t.top + lift(e); return { l: r.left - t.left, r: r.right - t.left, t: r.top - k, b: r.bottom - k }; };
  // the text itself, where it will stand once its reveal is over
  const words = e => { const g = document.createRange(); g.selectNodeContents(e); const b = box(null, g.getBoundingClientRect()), m = e.closest('[data-split]'), y = (m ? new DOMMatrix(getComputedStyle(m).transform).m42 : 0) + lift(e); b.t -= y; b.b -= y; return b; };
  // the last line of a heading
  const tail = e => { const b = words(e), g = document.createRange(); g.selectNodeContents(e); const l = [...g.getClientRects()].at(-1), all = g.getBoundingClientRect(); return { l: b.l, r: b.l + l.right - all.left, t: b.b - (all.bottom - l.top), b: b.b }; };
  // two ways: across the cards on a wide screen, down the right side on a narrow one
  const plan = () => { const W = main.clientWidth; on = (W > 860 && lay(W, false)) || (W <= 1100 && lay(W, true)); cv.hidden = !on; main.classList.toggle('pb-on', on); main.classList.toggle('pb-n', on && slim); now = was = null; if (on) go(); };
  const lay = (W, phone) => {
    slim = phone; const H = innerHeight, top = main.getBoundingClientRect().top + scrollY;
    size(W <= 860 ? 13 : Math.max(17, Math.min(22, W * .0145)));
    const h = box(hero), m = box(meet), t = tail(lab), C = cards.map(c => box(c)), f = $('.s6') && box($('.s6')), p = [], at = (x, y, view, up, bend = 1) => { const last = p.at(-1), s = y + top - H * view; p.push({ x, y, s: last ? Math.max(s, last.s + 90) : 0, up, bend }); };
    // the ball becomes the full stop of the title (its own round dot is hidden while the ball is on)
    const fs = parseFloat(getComputedStyle(lab).fontSize), dt = $('.dt', lab), X = dt ? box(dt).l + R : t.r + R + fs * .12, Y = (t.t + t.b) / 2 + fs * .34 - R;
    if (phone) {
      const c = C[0], hd = words($('.k-h h2')), ln = words($('.k-h .cta')), gaps = C.slice(1).map((n, i) => (C[i].r + n.l) / 2).filter((x, i) => C[i + 1].l > C[i].r && x < W - R), land = gaps.find(x => x > hd.r + R + 8 && (x + R + 8 < ln.l || ln.t > hd.b - 4)) || (ln.t < hd.b - 4 ? (hd.r + ln.l) / 2 : hd.r + R + 10), hide = land - R * 4;
      p.push({ x: Math.min(W - 24 - R, W > 600 ? land + 40 : W), y: h.b - R, s: 0 });
      at(land, c.t - R, .66, 0, 2); at(hide, c.t + R * 4, .6, 34);
      at(W - R - 12, m.t - R, .72, 0); at(W * .6, m.t + R * 4, .62, 30);
      if (f) { at(W * .6, m.b - R * 5, .8, 0); at(X + 34, f.b - R * 5, .86, 0); } else p.push({ x: X + 34, y: m.b - R * 2, s: Math.max(p.at(-1).s + 90, m.b + top - H * .86), up: 0, bend: 1 }); at(X + 6, Y, .62, 0, .8); at(X, Y, .58, 7);
    } else {
      const d = box($('.hero h1 .dt')), k = C[1], w = k.r - k.l, link = box($('.h-c').lastElementChild), lane = m.l + (m.r - m.l) * .72;
      p.push({ x: d.l + R, y: d.b - R, s: 0 });
      at(Math.max(d.r + R * .4, link.r + R + 22), h.b - R, .66, 0, .34); at(k.l + w * .16, k.t - R, .62, 74); at(k.l + w * .3, k.t + R * 3, .58, 48);
      at(Math.max(lane + 60, k.l), m.t - R, .66, 0); at(m.l + (m.r - m.l) * .5, m.b - R * 4, .74, 96); if (f) at(X + 40, f.b - R * 5, .86, 0); // behind the section with the clock
      at(X + 10, Y, .62, 0, .8); at(X, Y, .56, 9);
    }
    legs = p.slice(1).map((b, i) => ({ a: p[i], b })); end = p.at(-1).s;
    return free(phone);
  };
  const place = s => {
    const g = legs.find(g => s <= g.b.s) || legs.at(-1), k = Math.max(0, Math.min(1, (s - g.a.s) / (g.b.s - g.a.s))), dy = g.b.y - g.a.y, up = g.b.up || 0;
    // a throw that rises by "up" and then falls: time of the top follows from the two heights
    const T = up ? Math.sqrt(up) / (Math.sqrt(up) + Math.sqrt(Math.max(0, up + dy))) : 0, y = up ? g.a.y - up + up * ((k - T) / T) ** 2 : g.a.y + dy * k * k;
    return [g.a.x + (g.b.x - g.a.x) * k ** g.b.bend, y];
  };
  // nothing readable or pressable may lie under it. The training cards and Giviko's poster are painted above it
  const free = phone => {
    const list = [...hero.querySelectorAll('h1>span>i,p,.cta,.more'), ...document.querySelectorAll('.k-h h2,.k-h .cta,.k-p span,.k-p .more,.crew h2,.crew-t p,.crew-t .cta' )].map(e => { const b = words(e); const dt = $('.dt', e); if (dt) b.r = box(dt).l; b.e = e; return b; }), last = place(end);
    if (last[0] + R > main.clientWidth - 12) return false;
    for (let s = 40; s <= end; s += 6) { const [x, y] = place(s); const hit = list.find(b => x + R - 1 > b.l && x - R + 1 < b.r && y + R - 1 > b.t && y - R + 1 < b.b); if (hit) { why = `${s} ${hit.e.className || hit.e.tagName} ${hit.e.textContent.slice(0, 20)}`; return false; } }
    return true;
  };

  // --- follow the scroll with a little weight, then stop
  let raf = 0, turn = 0, was = null;
  const draw = () => {
    raf = 0; if (!on) return; const want = Math.max(0, Math.min(end, scrollY)); now = now === null || Math.abs(want - now) > innerHeight * 2 ? want : now + (want - now) * .22; if (Math.abs(want - now) < .3) now = want;
    const [x, y] = place(now); if (was) turn += (x - was[0] + (y - was[1]) * .35 * Math.sign(x - was[0] || 1)) / R * .6; was = [x, y];
    const n = parseFloat(cv.style.width) / 2, grow = !slim ? Math.min(1, now / 60) : 1; paint(turn);
    cv.style.transform = `translate(${x - n}px,${y - n}px) scale(${.6 + .4 * grow})`; cv.style.opacity = !slim ? Math.min(1, now / 24) : 1;
    if (now !== want) go();
  };
  const go = () => { raf ||= requestAnimationFrame(draw); };
  addEventListener('scroll', () => { if (on && (now === null || scrollY < end + 400 || now < end)) go(); }, { passive: true });
  let wait; new ResizeObserver(() => { clearTimeout(wait); wait = setTimeout(plan, 120); }).observe(main);
  // the first look only when the letters are there and the entrance of the hero is over
  document.fonts.ready.then(() => Promise.allSettled(hero.getAnimations({ subtree: true }).filter(a => a.timeline === document.timeline).map(a => a.finished))).then(plan);
  if (location.hash === '#trail-test') window.trail = { place, get end() { return end; }, get on() { return on; }, get R() { return R; }, get legs() { return legs; }, get why() { return why; } };
})();
