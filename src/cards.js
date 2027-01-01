// Any other piece gives its own corners in data-cut="top left,top right,bottom left[,slope]": plus is round, minus is cut straight. On phones data-cut-s wins.
// The brand's card outline, shared by the booking page and the home page. Looks: .bc in style.css, markup: tcard() in build.mjs
// the shape of a card: every corner is drawn, so it stays exact at any size. Bottom right is hollowed out around the round button.
// Closed and open use the same commands with other numbers, so one flows into the other
const $ = (s, r) => r.querySelector(s);
const CUT = { 1: { tl: 30, tr: -46, bl: 30, dy: 0 }, 2: { tl: -40, tr: 30, bl: 30, dy: 0 }, 3: { tl: 30, tr: 30, bl: 30, dy: .055 }, 4: { tl: 30, tr: 104, bl: 30, dy: 0 } }, GAP = 7;
// a corner from a to b around the corner point p: round (r > 0) or cut straight with softened ends (r < 0)
const k = .5523, f = v => +v.toFixed(2);
const corner = (p, a, b, r) => {
  const R = Math.abs(r), z = .24, at = (d, t) => [p[0] + d[0] * R * t, p[1] + d[1] * R * t], j = (...v) => v.flat().map(f).join(' '), A = at(a, 1), B = at(b, 1), mid = (P, Q) => [P[0] + (Q[0] - P[0]) * z, P[1] + (Q[1] - P[1]) * z];
  return r >= 0 ? `L${j(A)}C${j(at(a, 1 - k), at(b, 1 - k), B)}L${j(B)}C${j(B, B, B)}` : `L${j(at(a, 1 + z))}C${j(A, A, mid(A, B))}L${j(mid(B, A))}C${j(B, B, at(b, 1 + z))}`;
};
export const shape = c => {
  const w = c.offsetWidth, h = c.offsetHeight; if (!w) return;
  const own = (matchMedia('(max-width:860px)').matches && c.dataset.cutS || c.dataset.cut)?.split(',').map(Number), go = $('.bc-go', c), D = go?.offsetWidth || 0, on = c.classList.contains('exp'), joined = on && matchMedia('(max-width:639px)').matches, K = own ? { tl: own[0], tr: own[1], bl: own[2], dy: own[3] || 0 } : { ...CUT[c.className.match(/bc-(\d)/)[1]] };
  if (on) for (const p in K) if (K[p] < 0) K[p] = K[p] * .55; if (joined) K.bl = 0;
  const up = parseFloat(getComputedStyle(c).getPropertyValue('--pop')) || 0, m = D / 2 + GAP, s = D * .42, sb = joined ? 0 : s;
  if (!go) { K.br = 30; if (h < 150) for (const q in K) if (q !== 'dy') K[q] *= .8; }
  const path = top => {
    const y = v => v + top; let d = `M0 ${f(y(h / 2))}`;
    const dy = w * K.dy * (on ? .4 : 1); d += corner([0, y(0)], [0, 1], [1, dy / w], K.tl) + corner([w, y(dy)], [-1, -dy / w], [0, 1], K.tr);
    // down the right side, a round shoulder, the hollow around the button, a round foot
    if (!go) return d + corner([w, y(h)], [0, -1], [-1, 0], K.br) + corner([0, y(h)], [1, 0], [0, -1], K.bl) + 'Z'; // a card without a button: a plain corner
    const t = h - D - GAP, l = w - D - GAP, cx = w - D / 2, cy = h - D / 2;
    d += `L${w} ${f(y(t - s))}C${w} ${f(y(t - s + s * k))} ${f(w - s + s * k)} ${f(y(t))} ${f(w - s)} ${f(y(t))}L${f(cx)} ${f(y(t))}C${f(cx - m * k)} ${f(y(t))} ${f(l)} ${f(y(cy - m * k))} ${f(l)} ${f(y(cy))}L${f(l)} ${f(y(h - sb))}C${f(l)} ${f(y(h - sb + sb * k))} ${f(l - sb + sb * k)} ${f(y(h))} ${f(l - sb)} ${f(y(h))}`;
    return d + corner([0, y(h)], [1, 0], [0, -1], K.bl) + 'Z';
  };
  $('.pk-e path', c)?.setAttribute('d', path(0)); // a thin edge, where a card has one
  $('.bc-s', c).style.borderRadius = 0; $('.bc-s', c).style.clipPath = `path("${path(0)}")`;
  // the person may stand out of the top edge, but follows the same shape at the sides and below
  const o = $('.bc-c', c); if (o) { const p = path(up); if (!go) { o.style.clipPath = `path("M0 -40L${w} -40${corner([w, h + up], [0, -1], [-1, 0], K.br)}${corner([0, h + up], [1, 0], [0, -1], K.bl)}Z")`; return; } o.style.clipPath = `path("M0 -40L${w} -40${p.slice(p.indexOf(`L${w} ${f(h - D - GAP - s + up)}`)).replace('Z', '')}Z")`; }
};
const sized = new ResizeObserver(es => es.forEach(e => shape(e.target)));
export const watch = c => sized.observe(c);
// the same corners for a piece without a button: data-frame="top left,top right,bottom right,bottom left", plus is round, minus is cut straight
const frame = e => { const p = outline(e); if (p) { e.style.borderRadius = 0; e.style.clipPath = p; } };
const outline = (e, part = 1) => {
  const w = e.offsetWidth, h = e.offsetHeight * part; if (!w) return; const small = matchMedia('(max-width:860px)').matches, [a, b, c, d] = e.dataset.frame.split(',').map(v => v * (small ? .72 : 1) * Math.min(1, part * 2));
  return `path("M0 ${f(h / 2)}${corner([0, 0], [0, 1], [1, 0], a)}${corner([w, 0], [-1, 0], [0, 1], b)}${corner([w, h], [0, -1], [-1, 0], c)}${corner([0, h], [1, 0], [0, -1], d)}Z")`;
};
const framed = new ResizeObserver(es => es.forEach(e => frame(e.target)));
export const watchFrame = e => framed.observe(e);
// a photo in a frame opens downwards in its own shape, corners included
const seen = new IntersectionObserver(es => es.forEach(({ isIntersecting: on, target: e }) => {
  if (!on) return; seen.unobserve(e); const a = outline(e, .12), b = outline(e), im = e.querySelector('img'), ease = 'cubic-bezier(.22,.8,.26,1)'; if (!a || matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  e.animate([{ clipPath: a }, { clipPath: b }], { duration: 680, easing: ease }); im.animate([{ transform: 'scale(1.07)' }, { transform: 'none' }], { duration: 750, easing: ease });
}), { rootMargin: '0px 0px -4% 0px' });
export const enterFrame = e => { if (e.querySelector('img') && e.animate) seen.observe(e); };
