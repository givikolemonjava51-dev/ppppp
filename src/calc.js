// The price calculator: one component for the price page and for the training view on the home page (calc() in build.mjs draws it).
// Every price comes ready from build.mjs in data-cfg; this file only finds the one that was chosen.
// In the training view the form carries data-t, the training. The number of players decides it (1 individual, 2 pairs, 3 and 4 group); the children's academy has its own groups
import { roll } from './micro.js';
const TIME = { day: 'day', evening: 'eve' }, PLAYERS = { individual: '1', pairs: '2', group: '4' };
export const calculator = (cfg, strip, changed = () => {}) => {
  const $ = (s, r = cfg) => r.querySelector(s), $$ = (s, r = cfg) => [...r.querySelectorAll(s)];
  const O = JSON.parse(cfg.dataset.cfg), val = n => $(`[name=${n}]:checked`)?.value, T = () => cfg.dataset.t;
  const group = () => T() === 'kids' ? val('month') : val('what') !== 'month' ? '' : T() ? cfg.dataset.m : val('month');
  const players = () => val('who'), training = () => T() === 'kids' ? 'kids' : ({ 1: 'individual', 2: 'pairs' })[players()] || 'group';
  const key = () => group() ? 'month-' + group() : `${val('what')}-${players()}-${val('when')}`;
  // one booking button at a time. The bar with the price stays while the main button is off screen and leaves once all of it is visible.
  // It comes back only when more than half of the button is gone, so it cannot flicker on the edge. On the price page it also needs the choices on screen
  const act = $('.cfg-r .btn'), box = strip.closest('.tv'); let main = false, near = !!box, typing = false;
  const bar = () => { const on = near && !main && !typing; strip.classList.toggle('on', on); strip.inert = !on; };
  new IntersectionObserver(es => { const r = es.at(-1).intersectionRatio; main = main ? r > .5 : r > .98; bar(); }, { root: box, rootMargin: box ? '-54px 0px 0px' : '0px', threshold: [0, .25, .5, .75, .981, 1] }).observe(act);
  if (!box) new IntersectionObserver(es => { near = es.at(-1).isIntersecting; bar(); }).observe($('.cfg-c'));
  // a keyboard on a phone leaves little room: no bar over it
  window.visualViewport?.addEventListener('resize', () => { const v = visualViewport, was = typing; typing = v.scale < 1.05 && innerHeight - v.height > 160; if (was !== typing) bar(); });
  // the same words the booking page reads, so the whole choice travels in a link
  const write = () => new URLSearchParams(group() ? { what: 'month', group: group() } : { what: val('what'), players: players(), time: val('when') === 'eve' ? 'evening' : 'day' }).toString();
  const set = (n, v) => { const i = v && $(`[name=${n}][value="${CSS.escape(v)}"]`); if (i) i.checked = true; return !!i; };
  const read = q => { const p = new URLSearchParams(q), w = p.get('what'); set('what', w); set('who', p.get('players')); set('when', TIME[p.get('time')]); set('month', p.get('group')); fit(); };
  // the monthly group is for four: with fewer people it gives way to what was chosen before it. Joining a group and the monthly price are one choice, seen from two sides
  let own = 'single'; const fit = () => { if (!T() || T() === 'kids') return; if (players() !== '4' && val('what') === 'month') set('what', own); if (val('what') !== 'month') own = val('what'); set('fmt', val('what') === 'month' ? 'join' : 'own'); };
  const way = v => { if (v === 'join') { set('who', '4'); set('what', 'month'); } else if (val('what') === 'month') set('what', own); };
  // a card opens on its own number of players, the group card on the monthly group
  const start = id => { cfg.dataset.t = id; if (id === 'kids') return; set('who', PLAYERS[id]); if (id === 'group') set('what', 'month'); fit(); };
  // the two offers for the same people and the same hours, and what the package saves against single lessons
  const pc = $('.c-pc'), sv = $('.c-sv'); let was = null;
  const offers = () => {
    const at = k => O[`${k}-${players()}-${val('when')}`], one = at('single'), pack = at('pack'), v = pack.save;
    for (const [k, o] of [['single', one], ['pack', pack]]) { const p = $(`[data-k=${k}]`), u = p.nextElementSibling, c = k === 'pack' ? o.cells.at(-1) : o.players > 1 && o.cells[0]; roll($('b', p), o.n + ' ₾'); u.hidden = !c; if (c) { roll($('b', u), c[1]); const w = u.lastElementChild; w.textContent = o.players > 1 ? w.dataset.more : w.dataset.one; } }
    pc.hidden = !v; if (v) { const t = `−${v[5]}%`; if (was !== t) { pc.textContent = t; if (was !== null) { pc.classList.remove('pop'); void pc.offsetWidth; pc.classList.add('pop'); } was = t; } }
    const on = !!v && val('what') === 'pack'; sv.classList.toggle('on', on); sv.inert = !on;
    if (v) { const [all, each] = $$('b', sv); roll(all, v[1]); each.parentNode.hidden = !v[3]; roll(each, v[3] || ''); each.nextElementSibling.textContent = v[4]; }
  };
  const run = () => {
    fit();
    const o = O[key()], g = group();
    $$('[data-for]').forEach(f => { const on = T() ? f.dataset.for.split(' ').includes(T()) && !(g && f.dataset.one) : f.dataset.for.split(' ').includes(val('what')); f.classList.toggle('off', !on); f.inert = !on; });
    $('.c-any').classList.toggle('off', !o.any);
    $('.c-line').textContent = o.line; roll($('.c-n strong'), o.n); $('.c-tag').textContent = o.tag; cfg.dataset.what = g ? 'month' : val('what');
    $('.c-ch').replaceChildren(...o.chips.map(([ic, x]) => { const c = document.createElement('span'), w = document.createElement('span'); w.textContent = x; c.append($(`[data-i="${ic}"] .i`).cloneNode(true), w); return c; }));
    $$('.c-rows>div').forEach((d, i) => { const c = o.cells[i]; d.hidden = !c; if (c) { d.firstChild.textContent = c[0]; roll(d.lastChild, c[1]); } });
    offers();
    $('b', strip).textContent = o.n + ' ₾'; $('span', strip).textContent = o.tag;
    // the price page writes on WhatsApp; the training view goes on to the booking page with everything already chosen
    act.href = $('.btn', strip).href = T() ? `${cfg.dataset.book}?program=${T()}&${write()}` : o.wa;
    $$('.c-court circle').forEach((c, i) => c.classList.toggle('on', [0, 2, 3, 1].indexOf(i) < o.players));
    changed(o);
  };
  return { run, read, write, set, start, training, way, deal: () => O[key()] };
};
