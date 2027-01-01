// Depth of the four training cards (home and booking). The layers of a card lean and slide a little, each by its own amount; the text never moves.
// Mouse: follows the pointer, springs back when it leaves. Touch: the photo drifts with the scroll. One frame loop, only while a card on screen is moving.
const LEAN = 3.4, // degrees, at the edge of the card
  // px at the edge of the card. The photo goes one way, the number and the colour shapes the other
  SHIFT = { '.bc-l': [-3.5, -2.5], '.bc-n': [-7.5, -5], '.who,.bc-ph img': [12, 7], '.b1': [16, 11], '.b2': [-9, -7], '.bc-go': [2.5, 2.5], '.bc-go .i': [2.5, 2.5] }, LATE = /bc-go/;
const spring = (s, to, k, d, dt) => { s.v += (k * (to - s.p) - d * s.v) * dt; s.p += s.v * dt; };
const zero = () => ({ p: 0, v: 0 }), f = v => v.toFixed(2);

export const depth = cards => {
  const still = matchMedia('(prefers-reduced-motion:reduce)'), mouse = matchMedia('(hover:hover) and (pointer:fine)'), live = new Set();
  let raf = 0, last = 0;
  const all = cards.map(c => {
    const o = { c, x: zero(), y: zero(), bx: zero(), by: zero(), tx: 0, ty: 0, at: null, up: 99, seen: false, on: false };
    o.parts = Object.entries(SHIFT).flatMap(([q, [x, y]]) => [...c.querySelectorAll(q)].map(e => ({ e, x, y, late: LATE.test(q), man: e.classList.contains('who') })));
    // these three carry the lean. They share the middle of the card as their centre, so they lean as one plate
    o.plates = ['.bc-s', '.bc-c', '.bc-go'].map(q => c.querySelector(q)).filter(Boolean);
    c.classList.add('dp');
    return o;
  });
  const size = o => {
    const { c } = o, w = c.offsetWidth, h = c.offsetHeight;
    for (const p of o.plates) p.style.transformOrigin = `${f(w / 2 - p.offsetLeft)}px ${f(h / 2 - p.offsetTop)}px`;
    // a person whose feet are cut by the card may rise only as far as the picture goes on below the edge
    const m = c.querySelector('.who'), box = m?.offsetParent; o.up = m ? Math.max(0, m.offsetTop + m.offsetHeight - box.offsetHeight - 2) : 99;
    if (m && c.dataset.p === 'kids') o.up = 99;
  };
  const paint = o => {
    const { x, y, bx, by } = o, lean = `perspective(1100px) rotateX(${f(-y.p * LEAN)}deg) rotateY(${f(x.p * LEAN)}deg)`;
    if (o.flat) for (const p of o.plates) p.style.transform = ''; else for (const p of o.plates) p.style.transform = lean;
    for (const q of o.parts) { const a = q.late ? bx.p : x.p, b = q.late ? by.p : y.p; let dx = q.x * a, dy = q.y * b; if (q.man) { dy = Math.max(-o.up, dy); if (o.c.dataset.p === 'pairs') dx = Math.max(-4, dx); } q.e.style.translate = `${f(dx)}px ${f(dy)}px`; }
  };
  const rest = o => { o.on = false; live.delete(o); o.c.classList.remove('dp-on'); for (const p of o.plates) p.style.transform = ''; for (const q of o.parts) q.e.style.translate = ''; o.x = zero(); o.y = zero(); o.bx = zero(); o.by = zero(); };
  const frame = now => {
    const dt = Math.min(.032, (now - last) / 1000 || .016); last = now; raf = 0;
    for (const o of live) {
      // where it wants to be. Read first, write after
      if (still.matches) { rest(o); continue; }
      if (mouse.matches) {
        if (o.at && !o.c.matches('.exp,.out')) { const r = o.c.getBoundingClientRect(), k = v => Math.max(-1, Math.min(1, v * 2 - 1)); o.tx = k((o.at[0] - r.left) / r.width); o.ty = k((o.at[1] - r.top) / r.height); } else o.tx = o.ty = 0;
        o.flat = false;
      } else { const r = o.c.getBoundingClientRect(); o.tx = 0; o.ty = Math.max(-1, Math.min(1, ((r.top + r.height / 2) / innerHeight - .5) * 2)); o.flat = true; }
    }
    for (const o of live) {
      for (let i = 0; i < 2; i++) { spring(o.x, o.tx, 150, 19, dt / 2); spring(o.y, o.ty, 150, 19, dt / 2); spring(o.bx, o.tx, 90, 13, dt / 2); spring(o.by, o.flat ? 0 : o.ty, 90, 13, dt / 2); }
      const quiet = [[o.x, o.tx], [o.y, o.ty], [o.bx, o.tx], [o.by, o.flat ? 0 : o.ty]].every(([s, t]) => Math.abs(s.p - t) < .003 && Math.abs(s.v) < .02);
      if (quiet && !o.tx && !o.ty && !o.at) { rest(o); continue; }
      paint(o); if (quiet) live.delete(o);
    }
    if (live.size) raf = requestAnimationFrame(frame);
  };
  const wake = o => { if (!o.seen || still.matches) return; if (!o.on) { o.on = true; size(o); o.c.classList.add('dp-on'); } live.add(o); if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };

  const eye = new IntersectionObserver(es => es.forEach(e => { const o = all.find(o => o.c === e.target); o.seen = e.isIntersecting; if (!o.seen) { o.at = null; rest(o); } else if (!mouse.matches) wake(o); }));
  const sized = new ResizeObserver(es => es.forEach(e => { const o = all.find(o => o.c === e.target); if (o.on && o.c.offsetParent) size(o); }));
  for (const o of all) {
    eye.observe(o.c); sized.observe(o.c);
    const see = e => { if (e.pointerType !== 'mouse') return; o.at = [e.clientX, e.clientY]; wake(o); }, away = () => { if (o.at) { o.at = null; wake(o); } };
    o.c.addEventListener('pointerenter', see); o.c.addEventListener('pointermove', see, { passive: true }); o.c.addEventListener('pointerleave', away); o.c.addEventListener('click', () => { if (o.on) wake(o); });
  }
  addEventListener('scroll', () => { for (const o of all) if (o.seen && (!mouse.matches || o.at)) wake(o); }, { passive: true });
  // Safari on phones shows a pressed state only when the page listens for touches
  document.addEventListener('touchstart', () => {}, { passive: true });
};
