// The same court without WebGL: a plain canvas in perspective, seen from the same place as the 3D one. Light enough for any phone.
import { lens, VIEW } from './view.js';
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit = v => { const n = Math.hypot(...v); return v.map(x => x / n); };
export const camera = (W, H) => {
  const narrow = W <= 860 ? 1 : 0, k = 1 + narrow * VIEW.w, T = VIEW.t, P = VIEW.p.map((v, i) => T[i] + (v + (VIEW.np[i] - v) * narrow - T[i]) * k), z = unit(P.map((v, i) => v - T[i])), x = unit(cross([0, 1, 0], z)), y = cross(z, x);
  const f = Math.tan((VIEW.f + (VIEW.nf - VIEW.f) * narrow) * Math.PI / 360) * lens(W, H), t = Math.min(f, Math.tan(37 * Math.PI / 180)), sx = VIEW.s[0] + (VIEW.n[0] - VIEW.s[0]) * narrow, sy = VIEW.s[1] + (VIEW.n[1] - VIEW.s[1]) * narrow;
  return (a, b, c) => { const d = [a - P[0], b - P[1], c - P[2]], q = -dot(d, z), u = H / 2 / t / q; return [W / 2 + dot(d, x) * u + sx * W, H / 2 - dot(d, y) * u - sy * H, u]; };
};
export const flat = canvas => {
  const g = canvas.getContext('2d'); let W = 0, H = 0, pr;
  const fit = () => { const d = Math.min(devicePixelRatio || 1, 2); W = canvas.clientWidth; H = canvas.clientHeight; canvas.width = W * d; canvas.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); pr = camera(W, H); };
  const poly = (p, fill, stroke, w = 1.5) => { g.beginPath(); p.forEach((q, i) => { const [x, y] = pr(...q); i ? g.lineTo(x, y) : g.moveTo(x, y); }); if (fill) { g.closePath(); g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = w; g.stroke(); } };
  const ring = (x, z, r, fill, stroke, w) => { const p = []; for (let i = 0; i <= 32; i++) p.push([x + Math.cos(i * Math.PI / 16) * r, .02, z + Math.sin(i * Math.PI / 16) * r]); poly(p, fill, stroke, w); };
  const wall = (x1, z1, x2, z2, h) => poly([[x1, 0, z1], [x2, 0, z2], [x2, h, z2], [x1, h, z1]], 'rgba(160,185,255,.09)', 'rgba(160,185,255,.34)', 1.2);
  const man = (m, i) => { const [x, z] = m, ours = i < 2, [a, b, u] = pr(x, 0, z), [, c] = pr(x, 1.32, z), w = .27 * u; ring(x, z, .5, 'rgba(8,14,44,.35)'); if (i === 0) ring(x, z, .72, null, '#DDFB42', 3); g.fillStyle = ours ? '#DDFB42' : '#F5F5EF'; g.beginPath(); g.moveTo(a - w * .62, b); g.quadraticCurveTo(a, b + w * .4, a + w * .62, b); g.lineTo(a + w, c + w * .7); g.quadraticCurveTo(a + w * .8, c, a, c); g.quadraticCurveTo(a - w * .8, c, a - w, c + w * .7); g.fill(); g.beginPath(); g.arc(a, c - w * .95, w * .74, 0, 7); g.fill(); g.strokeStyle = '#0D1738'; g.lineWidth = 1.2; g.stroke(); };
  return {
    fit, draw(s) {
      if (canvas.clientWidth !== W || canvas.clientHeight !== H) fit(); if (!W) return;
      g.fillStyle = '#0D1738'; g.fillRect(0, 0, W, H); poly([[-5, 0, -10], [5, 0, -10], [5, 0, 10], [-5, 0, 10]], '#3455F5', '#F5F5EF', 2);
      for (const z of [-6.95, 6.95]) poly([[-5, 0, z], [5, 0, z]], null, '#F5F5EF', 2); poly([[0, 0, -7.15], [0, 0, 7.15]], null, '#F5F5EF', 2);
      wall(-5, -10, 5, -10, 3); for (const e of [-5, 5]) { wall(e, -10, e, -6, 3); }
      s.spots.forEach(p => { if (p.a > .01) { g.globalAlpha = p.a; ring(p.x, p.z, .62, p.on ? 'rgba(221,251,66,.55)' : 'rgba(221,251,66,.22)', '#DDFB42', 2.5); g.globalAlpha = 1; } });
      const far = [0, 1, 2, 3].sort((a, b) => s.men[a][1] - s.men[b][1]); far.filter(i => s.men[i][1] < 0).forEach(i => man(s.men[i], i));
      poly([[-5, 0, 0], [5, 0, 0], [5, .92, 0], [-5, .92, 0]], 'rgba(11,18,48,.5)', null); poly([[-5, .92, 0], [5, .92, 0]], null, '#F5F5EF', 3);
      far.filter(i => s.men[i][1] >= 0).forEach(i => man(s.men[i], i));
      for (const l of s.lines) { const n = Math.max(2, Math.ceil(l.k * l.f.pts.length)); g.lineJoin = 'round'; poly(l.f.pts.slice(0, n), null, l.ours ? '#DDFB42' : '#F5F5EF', 3.5); }
      const [x, y, z] = s.ball, [a, b, u] = pr(x, 0, z), [c, d] = pr(x, y, z); g.fillStyle = 'rgba(6,10,36,.5)'; g.beginPath(); g.ellipse(a, b, .2 * u, .1 * u, 0, 0, 7); g.fill(); g.fillStyle = '#DDFB42'; g.beginPath(); g.arc(c, d, Math.max(5, .17 * u), 0, 7); g.fill(); g.strokeStyle = '#0D1738'; g.lineWidth = 1.5; g.stroke();
      s.place(pr);
    }
  };
};
