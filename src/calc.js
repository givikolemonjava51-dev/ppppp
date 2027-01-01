// The price calculator: one component for the price page and for the training view on the home page (calc() in build.mjs draws it).
// Every price comes ready from build.mjs in data-cfg; this file only finds the one that was chosen.
// In the training view the form carries data-t, the training: it fixes the number of players and hides what does not belong to it
import { roll } from './micro.js';
const TIME = { day: 'day', evening: 'eve' }, PLAYERS = { individual: '1', pairs: '2' };
export const calculator = (cfg, strip, changed = () => {}) => {
  const $ = (s, r = cfg) => r.querySelector(s), $$ = (s, r = cfg) => [...r.querySelectorAll(s)];
  const O = JSON.parse(cfg.dataset.cfg), val = n => $(`[name=${n}]:checked`)?.value, T = () => cfg.dataset.t;
  const group = () => T() === 'kids' ? val('month') : T() === 'group' ? (/-/.test(val('fmt')) ? val('fmt') : '') : !T() && val('what') === 'month' ? val('month') : '';
  const players = () => T() ? PLAYERS[T()] || val('fmt') : val('who');
  const key = () => group() ? 'month-' + group() : `${val('what')}-${players()}-${val('when')}`;
  // phones: while the choices are on screen and the result is below them, a slim strip keeps the price and the button in reach
  const seen = new Map(), act = $('.cfg-r .btn'), look = new IntersectionObserver(es => { es.forEach(e => seen.set(e.target, e.isIntersecting)); strip.hidden = !(seen.get($('.cfg-c')) && !seen.get(act)); }); look.observe($('.cfg-c')); look.observe(act);
  // the same words the booking page reads, so the whole choice travels in a link
  const write = () => new URLSearchParams(group() ? { what: 'month', group: group() } : { what: val('what'), players: players(), time: val('when') === 'eve' ? 'evening' : 'day' }).toString();
  const set = (n, v) => { const i = v && $(`[name=${n}][value="${CSS.escape(v)}"]`); if (i) i.checked = true; return !!i; };
  const read = q => { const p = new URLSearchParams(q), w = p.get('what'); set('what', w); set('who', p.get('players')); set('when', TIME[p.get('time')]); set('month', p.get('group')); set('fmt', w === 'month' ? p.get('group') : p.get('players')); };
  const run = () => {
    const o = O[key()], g = group();
    $$('[data-for]').forEach(f => { const on = T() ? f.dataset.for.split(' ').includes(T()) && !(g && f.dataset.one) : f.dataset.for.split(' ').includes(val('what')); f.classList.toggle('off', !on); f.inert = !on; });
    $('.c-any').classList.toggle('off', !o.any);
    $('.c-line').textContent = o.line; roll($('.c-n strong'), o.n); $('.c-tag').textContent = o.tag; cfg.dataset.what = g ? 'month' : val('what');
    $('.c-ch').replaceChildren(...o.chips.map(([ic, x]) => { const c = document.createElement('span'), w = document.createElement('span'); w.textContent = x; c.append($(`[data-i="${ic}"] .i`).cloneNode(true), w); return c; }));
    $$('.c-rows>div').forEach((d, i) => { const c = o.cells[i]; d.hidden = !c; if (c) { d.firstChild.textContent = c[0]; roll(d.lastChild, c[1]); } });
    const sv = $('.c-save'), [h, all, each] = sv.children, v = o.save; sv.hidden = !v;
    if (v) { h.textContent = v[0]; all.firstChild.textContent = v[1]; all.lastChild.textContent = v[2]; each.hidden = !v[3]; each.firstChild.textContent = v[3]; each.lastChild.textContent = v[4]; }
    $('b', strip).textContent = o.n + ' ₾'; $('span', strip).textContent = o.tag;
    // the price page writes on WhatsApp; the training view goes on to the booking page with everything already chosen
    act.href = $('.btn', strip).href = T() ? `${cfg.dataset.book}?program=${T()}&${write()}` : o.wa;
    $$('.c-court circle').forEach((c, i) => c.classList.toggle('on', [0, 2, 3, 1].indexOf(i) < o.players));
    changed(o);
  };
  return { run, read, write, set };
};
