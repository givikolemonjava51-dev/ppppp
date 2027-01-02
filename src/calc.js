// The price calculator: one component for the price page and for the training view on the home page (calc() in build.mjs draws it).
// Every price comes ready from build.mjs in data-cfg; this file only finds the one that was chosen.
// In the training finder the form carries data-t, the training, and nobody picks it by name: the audience and the number of players decide (1 individual, 2 pairs, 3 and 4 a group of your own).
// "join" is the fifth answer to "how many of you": one person looking for the monthly group. The children's academy has its own two groups
import { roll } from './micro.js';
const TIME = { day: 'day', evening: 'eve' }, PLAYERS = { individual: '1', pairs: '2', group: 'join' };
export const calculator = (cfg, strip, changed = () => {}) => {
  const $ = (s, r = cfg) => r.querySelector(s), $$ = (s, r = cfg) => [...r.querySelectorAll(s)];
  const O = JSON.parse(cfg.dataset.cfg), val = n => $(`[name=${n}]:checked`)?.value, T = () => cfg.dataset.t;
  const joins = () => val('who') === 'join' && val('aud') !== 'kids', group = () => T() === 'kids' ? val('month') : T() ? joins() ? cfg.dataset.m : '' : val('what') === 'month' ? val('month') : '';
  const players = () => val('who') === 'join' ? '4' : val('who'), training = () => val('aud') === 'kids' ? 'kids' : ({ 1: 'individual', 2: 'pairs' })[val('who')] || 'group';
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
  const read = q => {
    const p = new URLSearchParams(q), w = p.get('what'), g = p.get('group'); set('what', w); set('who', p.get('players')); set('when', TIME[p.get('time')]); set('month', g);
    if (T() && w === 'month') g?.startsWith('kids') ? set('aud', 'kids') : T() !== 'kids' && set('who', 'join');
  };
  // where a link for one training starts. The group training without more details is the monthly group
  // it always starts from one lesson in the daytime, so a card never opens on something chosen earlier
  const plain = () => { set('what', 'single'); set('when', 'day'); const m = $('[name=month]'); if (m) m.checked = true; };
  const start = id => { plain(); cfg.dataset.t = id; set('aud', id === 'kids' ? 'kids' : 'adult'); set('who', PLAYERS[id]); };
  // the two offers for the same people and the same hours, and what the package saves against single lessons
  const pc = $('.c-pc'), sv = $('.c-sv'); let was = null;
  const offers = () => {
    const at = k => O[`${k}-${players()}-${val('when')}`], one = at('single'), pack = at('pack'), v = pack.save;
    for (const [k, o] of [['single', one], ['pack', pack]]) { const p = $(`[data-k=${k}]`), u = p.nextElementSibling, c = o.cells[0]; roll($('b', p), o.n + ' ₾'); u.hidden = !c; if (c) { roll($('b', u), c[1]); const w = u.lastElementChild; w.textContent = o.players > 1 ? w.dataset.more : w.dataset.one; } }
    pc.hidden = !v; if (v) { const t = `−${v[5]}%`; if (was !== t) { pc.textContent = t; if (was !== null) { pc.classList.remove('pop'); void pc.offsetWidth; pc.classList.add('pop'); } was = t; } }
    const on = !!v && val('what') === 'pack'; sv.classList.toggle('on', on); sv.inert = !on;
    if (v) { const [all, each] = $$('b', sv); roll(all, v[1]); each.parentNode.hidden = !v[3]; roll(each, v[3] || ''); each.nextElementSibling.textContent = v[4]; }
  };
  // back to the first answers: the form reports it like any other change
  const rs = $('.c-rs'); rs.onclick = () => { plain(); set('aud', 'adult'); set('who', '1'); cfg.dispatchEvent(new Event('change')); $('input', $('.cfg-c')).focus({ preventScroll: true }); };
  // the monthly group under the 1-4 choice: its button opens and closes it. Once it is chosen the whole view is about the group, and .gm-b leads back to the 1-4 choice
  const jo = $('.c-jo'), jb = $('.jo-h'); let whoWas = null, solo = '1'; const unfold = on => { jo.classList.toggle('open', on); jb.setAttribute('aria-expanded', on); $('.jo-x').inert = !on; if (typeof vs !== 'undefined' && vs) groups(); }; if (jo) { jb.onclick = () => unfold(!jo.classList.contains('open')); $('.gm-b').onclick = () => { set('who', solo); cfg.dispatchEvent(new Event('change')); }; }
  // the two kinds of group compared: offered only while somebody looks at groups, and each side sets the whole calculator
  const vs = $('.vs'), vh = vs && $('.vs-h', vs), spread = on => { vs.classList.toggle('open', on); vh.setAttribute('aria-expanded', on); $('.vs-x', vs).inert = !on; }, groups = () => { const on = T() === 'group' || jo.classList.contains('open') && T() !== 'kids'; if (!on) spread(false); vs.hidden = !on; };
  if (vs) { vh.onclick = () => spread(!vs.classList.contains('open')); $$('[data-pick]', vs).forEach(b => { b.onclick = () => { const w = b.dataset.pick; spread(false); set('aud', 'adult'); set('who', w === 'join' ? w : T() === 'group' && !joins() ? players() : w); cfg.dispatchEvent(new Event('change')); if (w !== 'join') { const i = $('[name=who]:checked'); i.focus({ preventScroll: true }); i.closest('fieldset').scrollIntoView({ block: 'nearest', behavior: 'instant' }); } }; }); }
  // the price page: a monthly group stays a monthly group until its own button is pressed. The private answers wait under the note as they were, with the package chosen before
  const pv = $('.c-pv'); let own = 'single'; if (pv) $('button', pv).onclick = () => { set('what', own); cfg.dispatchEvent(new Event('change')); $('[name=who]:checked').focus({ preventScroll: true }); };
  const run = () => {
    const o = O[key()], g = group(); if (val('who') !== 'join') solo = val('who'); if (val('what') !== 'month') own = val('what'); if (pv) pv.hidden = !g;
    $$('[data-for]').forEach(f => { const on = T() ? f.dataset.for.split(' ').includes(T()) && !(g && f.dataset.one) && !(joins() ? f.dataset.solo : f.dataset.join) : f.dataset.for.split(' ').includes(val('what')); f.classList.toggle('off', !on); f.inert = !on; });
    $('.c-any').classList.toggle('off', !o.any);
    $('.c-line').textContent = o.line; roll($('.c-n strong'), o.n); $('.c-tag').textContent = o.tag; cfg.dataset.what = g ? 'month' : val('what');
    $('.c-ch').replaceChildren(...o.chips.map(([ic, x]) => { const c = document.createElement('span'), w = document.createElement('span'); w.textContent = x; c.append($(`[data-i="${ic}"] .i`).cloneNode(true), w); return c; }));
    $$('.c-rows>div').forEach((d, i) => { const c = o.cells[i]; d.hidden = !c; if (c) { d.firstChild.textContent = c[0]; roll(d.lastChild, c[1]); } });
    cfg.classList.toggle('gm', joins()); if (jo && whoWas !== val('who')) { whoWas = val('who'); unfold(false); } if (vs) groups();
    offers(); rs.hidden = pv && !!g || write() === 'what=single&players=1&time=day';
    roll($('b', strip), o.n + ' ₾'); $('p>span', strip).textContent = o.tag;
    // the price page writes on WhatsApp; the training view goes on to the booking page with everything already chosen
    act.href = $('.btn', strip).href = T() ? `${cfg.dataset.book}?program=${T()}&${write()}${cfg.dataset.days ? '&days=' + cfg.dataset.days : ''}` : o.wa;
    $$('.c-court circle').forEach((c, i) => c.classList.toggle('on', [0, 2, 3, 1].indexOf(i) < o.players));
    changed(o);
  };
  return { run, read, write, set, start, training, joins, deal: () => O[key()] };
};
