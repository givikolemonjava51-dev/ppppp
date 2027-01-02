import { enterFrame, watch, watchFrame } from './cards.js';
import { depth } from './depth.js';
import { calculator } from './calc.js';
import { trainings } from './training.js';
import { kept, keepChoice } from './find.js';
import { lines, saved, saves, share } from './micro.js';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const track = (name, data) => window.gtag && gtag('event', name, data);
const wa = text => `https://wa.me/${document.body.dataset.wa}?text=${encodeURIComponent(text)}`;

// menu
const burger = $('.burger'), nav = $('#nav');
// full screen: the page behind it can't be reached while it is open
const skin = $('meta[name=theme-color]'), skin0 = skin?.content;
const menu = open => { if (open) { const b = burger.getBoundingClientRect(); nav.style.setProperty('--mx', b.left + b.width / 2 + 'px'); nav.style.setProperty('--my', b.top + b.height / 2 + 'px'); } if (skin) skin.content = open ? '#0D1738' : skin0; burger.setAttribute('aria-expanded', open); nav.classList.toggle('open', open); $('.nav').classList.toggle('menu', open); $$('main,footer,body>aside').forEach(x => { x.inert = open; }); };
matchMedia('(min-width:1101px)').addEventListener('change', e => e.matches && menu(false));
burger.onclick = () => menu(burger.getAttribute('aria-expanded') !== 'true');
nav.onclick = e => e.target.closest('a') && menu(false);
addEventListener('keydown', e => {
  if (!nav.classList.contains('open')) return;
  if (e.key === 'Escape') { menu(false); burger.focus(); }
  // Tab goes round inside the menu: logo, links, language, close button
  if (e.key === 'Tab') { const f = $$('.nav a,.nav button').filter(x => x.checkVisibility ? x.checkVisibility() : x.offsetParent), i = f.indexOf(document.activeElement), n = i < 0 ? 0 : (i + (e.shiftKey ? -1 : 1) + f.length) % f.length; e.preventDefault(); f[n].focus({ preventScroll: true }); }
});
// a page kept by the browser for the back button must not come back with the menu open
addEventListener('pagehide', () => nav.classList.contains('open') && menu(false));

// phones: one floating booking bar. It comes once the main button of the first screen is above the view and steps aside wherever the page has its own booking step or a form
const sb = $('.sb');
if (sb) {
  const first = $('.h-c .cta'), near = new Set(), flat = matchMedia('(max-width:860px)'), root = document.documentElement; let past = false;
  const set = () => { const on = flat.matches && past && !near.size; sb.inert = !on; root.classList.toggle('sb-on', on); };
  const seen = new IntersectionObserver(es => { es.forEach(e => e.isIntersecting ? near.add(e.target) : near.delete(e.target)); set(); }); $$('.final,.s6-e,.post-b aside,.jf,.am-n,.site-footer,#play,.k1,.ch-t,.pn .btn').forEach(e => seen.observe(e));
  if (first) new IntersectionObserver(es => { const e = es.at(-1); past = !e.isIntersecting && e.boundingClientRect.bottom < 80; set(); }, { rootMargin: '-56px 0px 0px 0px' }).observe(first);
  else { const look = () => { const p = scrollY > 160; if (p !== past) { past = p; set(); } }; addEventListener('scroll', look, { passive: true }); look(); }
  flat.addEventListener('change', set);
}

// reveal
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { io.unobserve(e.target); if (e.target.hasAttribute('data-split')) lines(e.target); e.target.classList.add('in'); } }), { rootMargin: '0px 0px -4% 0px' });
$$('[data-reveal],[data-mask],[data-split],.in4-m,.loc,.jr ol').forEach(el => io.observe(el));

// questions: one answer open at a time, the open one can close too
$$('.fqs').forEach(box => {
  const all = $$('.fq button', box), set = (b, on) => { b.setAttribute('aria-expanded', on); b.closest('.fq').classList.toggle('open', on); b.closest('.fq').lastElementChild.inert = !on; };
  all.forEach((b, i) => {
    set(b, false); b.onclick = () => { const on = b.getAttribute('aria-expanded') !== 'true'; all.forEach(o => set(o, o === b && on)); if (on) track('faq_open', { n: i + 1 }); };
    b.onkeydown = e => { const n = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: all.length - 1 }[e.key]; if (n !== undefined) { e.preventDefault(); all[(n + all.length) % all.length].focus(); } };
  });
});

// the picture you click becomes the picture of the next page (cross-document view transition)
document.addEventListener('click', e => { const a = e.target.closest('.ix,.lead-a'), p = a && $('.ph', a); if (p && !e.metaKey && !e.ctrlKey) { $$('.shot').forEach(x => x.classList.remove('shot')); p.classList.add('shot'); } });

// the signature way to the next page: a main button (or the round lime one) leaves a note of where it is, and the next page opens from there as a circle.
// From a training card its picture and title travel along to the head of the booking page
document.addEventListener('click', e => {
  const a = e.target.closest('a.cta,a.bc-go,.nav-actions .btn,.sb .btn'); if (!a || a.target || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.origin !== location.origin || a.pathname === location.pathname) return;
  const r = ($('.cta-o', a) || a).getBoundingClientRect(), c = a.closest('.bc[data-p]'), p = c && a.search.includes('program=');
  if (p) { const n = [['.bc-s', 'p-box'], ['.who,.bc-ph img', 'p-pic'], ['.bc-t', 'p-ttl']].map(([q, v]) => { const x = $(q, c); x.style.viewTransitionName = v; return x; }), off = () => n.forEach(x => { x.style.viewTransitionName = ''; }); addEventListener('pageshow', off, { once: true }); setTimeout(off, 4000); }
  try { sessionStorage.setItem('go', JSON.stringify({ x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2), t: Date.now(), u: a.pathname, p: p ? 1 : 0 })); } catch {}
});

// a link to a place on this page glides there; everything else scrolls the browser's own way
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
document.addEventListener('click', e => { const a = e.target.closest('a[href*="#"]'); if (calm || !a || e.defaultPrevented || a.pathname !== location.pathname || !a.hash) return; const h = document.documentElement; h.style.scrollBehavior = 'smooth'; setTimeout(() => { h.style.scrollBehavior = ''; }, 900); });

// the line under a row of choices slides to the chosen one
$$('.tabs,.opts[role=group],.chips').forEach(row => {
  const line = document.createElement('i'); line.className = 'ind'; line.setAttribute('aria-hidden', 'true');
  const move = () => { const b = $('[aria-selected=true],[aria-pressed=true]', row); if (!b?.offsetWidth) return; line.style.transform = `translate(${b.offsetLeft}px,${b.offsetTop + b.offsetHeight - row.offsetHeight}px) scaleX(${b.offsetWidth / 100})`; };
  row.append(line); move(); new MutationObserver(move).observe(row, { subtree: true, attributeFilter: ['aria-selected', 'aria-pressed'] }); new ResizeObserver(move).observe(row);
});

// mouse only: the ball takes the cursor's place over pictures that open something, main buttons lean towards the pointer
if (!calm && matchMedia('(hover:hover) and (pointer:fine)').matches) {
  const ball = document.createElement('div'), M = '.ix .ph,.lead-a .ph,.reel-g .ph,.gal li .ph'; ball.className = 'ball'; ball.setAttribute('aria-hidden', 'true');
  ball.innerHTML = '<svg viewBox="0 0 56 56"><circle cx="28" cy="28" r="26"/><path class="go" d="M8 13c11 6 11 24 0 30M48 13c-11 6-11 24 0 30M23 33l10-10M25 23h8v8"/><path class="lr" d="M22 21l-7 7 7 7M34 21l7 7-7 7M16 28h24"/></svg>';
  document.body.append(ball); document.documentElement.classList.add('has-ball');
  let x = 0, y = 0, px = 0, py = 0, on = false, raf = 0, btn = null;
  const step = () => { px += (x - px) * .3; py += (y - py) * .3; ball.style.transform = `translate(${px}px,${py}px)`; raf = on || Math.abs(x - px) + Math.abs(y - py) > .5 ? requestAnimationFrame(step) : 0; };
  const drop = () => { if (btn) { btn.style.setProperty('--x', '0px'); btn.style.setProperty('--y', '0px'); btn = null; } };
  addEventListener('pointermove', e => {
    x = e.clientX; y = e.clientY; const spot = e.target.closest?.(M), over = !!spot, b = e.target.closest?.('.btn:not(.line)');
    if (over !== on) { on = over; ball.classList.toggle('on', on); if (on) ball.classList.toggle('drag', !!spot.closest('.gal')); if (on && !raf) { px = x; py = y; } } if (on && !raf) raf = requestAnimationFrame(step);
    if (b !== btn) drop(); if (b) { btn = b; b.classList.add('pull'); const r = b.getBoundingClientRect(); b.style.setProperty('--x', ((x - r.left) / r.width - .5) * 8 + 'px'); b.style.setProperty('--y', ((y - r.top) / r.height - .5) * 6 + 'px'); }
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { on = false; ball.classList.remove('on'); drop(); });
}

// photos fade in over their placeholder once they are really there
$$('.ph img[loading=lazy],.cv-i img,.loc-v img').forEach(i => { if (i.complete) return; i.classList.add('wait'); const ok = () => i.classList.remove('wait'); i.addEventListener('load', ok, { once: true }); i.addEventListener('error', ok, { once: true }); });
// WhatsApp clicks as conversions
document.addEventListener('click', e => { const a = e.target.closest('a[href^="https://wa.me"]'); if (a) track('whatsapp_click', { page: location.pathname }); });

// header: out of the way going down, back as soon as you go up
// It turns only after a clear move (24 px down, 10 px up), so a resting thumb cannot make it flicker
const bar = $('.nav'); let y0 = scrollY, down = false;
addEventListener('scroll', () => { const y = scrollY; bar.classList.toggle('top', y < 40); if (down ? y > y0 : y < y0) { y0 = y; } else if (down ? y0 - y > 10 || y < 40 : y - y0 > 24) { down = !down; y0 = y; document.documentElement.classList.toggle('down', down); }
  bar.classList.toggle('away', down && y > 300 && !nav.classList.contains('open') && !bar.contains(document.activeElement?.matches(':focus-visible') ? document.activeElement : null)); }, { passive: true });
bar.classList.toggle('top', scrollY < 40); bar.addEventListener('focusin', () => bar.classList.remove('away'));

// buttons that change what the court shows (they swap the text on their own if the 3D court is off)
$$('.opts[role=group]').forEach(g => $$('button', g).forEach(b => b.onclick = () => {
  $$('button', g).forEach(x => x.setAttribute('aria-pressed', x === b));
  $$('p', g.nextElementSibling).forEach(p => p.classList.toggle('off', p.dataset.for !== b.dataset.v));
  document.dispatchEvent(new CustomEvent('court:pick', { detail: { kind: b.dataset.kind, v: b.dataset.v } })); track('court_explore', { kind: b.dataset.kind, item: b.dataset.v });
}));

// tabs: the price list and the court lessons. Arrow keys move between them, a #link opens one
$$('[role=tablist]').forEach(list => {
  const bs = $$('[role=tab]', list), court = !!list.closest('.court');
  const pickTab = (b, focus) => { bs.forEach(x => { const on = x === b, p = document.getElementById(x.getAttribute('aria-controls')); x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1; court ? p.toggleAttribute('data-off', !on) : p.hidden = !on; }); if (focus) b.focus(); if (court) document.dispatchEvent(new CustomEvent('court:tab', { detail: bs.indexOf(b) })); };
  bs.forEach((b, i) => { b.onclick = () => { pickTab(b); track('tab_open', { tab: b.id.slice(2) }); }; b.onkeydown = e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); pickTab(bs[(i + d + bs.length) % bs.length], true); } }; });
  pickTab(bs[0]);
});
// price configurator: three choices, one price, one button
const cfg = $('.cfg:not(.cfg-t)');
if (cfg) {
  // the choice lives in the address, so a refresh, a shared link and the other language open the same price. It is also kept for this visit, for coming back from another page
  const { run, read, write, set } = calculator(cfg, $('.c-bar')), lang = $('.lang'), base = lang.getAttribute('href');
  const keep = url => { const q = write(); lang.href = `${base}?${q}`; if (url) { keepChoice(q); const p = new URLSearchParams(location.search); ['what', 'players', 'time', 'group'].forEach(k => p.delete(k)); const rest = p.toString(); history.replaceState(history.state, '', `${location.pathname}?${q}${rest ? '&' + rest : ''}`); } };
  const byHash = () => { if (set('what', location.hash.slice(1))) { run(); keep(); requestAnimationFrame(() => scrollTo({ top: Math.max(0, scrollY + cfg.getBoundingClientRect().top - 96), behavior: 'instant' })); } };
  const inUrl = new URLSearchParams(location.search).has('what');
  if (inUrl) read(location.search); else read(kept());
  cfg.onchange = e => { run(); keep(true); track('price_pick', { [e.target.name]: e.target.value }); }; run(); keep(inUrl); byHash(); addEventListener('hashchange', byHash);
  $$('.from .bc-t').forEach(a => a.addEventListener('click', e => { e.preventDefault(); read(a.search); history.replaceState(history.state, '', a.hash); byHash(); keep(true); }));
}
// the full price list: closed on phones until it is asked for
const ab = $('.all-b'); if (ab) { const x = $('.all-x'), put = on => { ab.setAttribute('aria-expanded', on); ab.closest('.all').classList.toggle('shut', !on); x.inert = !on; }; ab.onclick = () => put(ab.getAttribute('aria-expanded') !== 'true'); put(!matchMedia('(max-width:860px)').matches); }
if (!$('.bk')) $$('.bc,.cfg .pk').forEach(watch);
$$('[data-frame]').forEach(e => { watchFrame(e); enterFrame(e); });
depth($$('.sg-c'));
// the footer has the same hollow corner, with the way back up in it. The WhatsApp button leaves the corner free
const foot = $('.ft'); if (foot) { watch(foot); new IntersectionObserver(es => es.forEach(e => document.documentElement.classList.toggle('at-end', e.isIntersecting))).observe($('.bc-go', foot)); $('.bc-go', foot).onclick = e => { e.preventDefault(); scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); $('.brand').focus({ preventScroll: true }); }; }
trainings(track);

// student stories: the browser scrolls the row, the arrows move it by one card, the line and the number follow
const rail = $('.sts-r');
if (rail) {
  const li = $$('.st', rail), box = $('.sts-n'), [back, on] = $$('button', box), draw = () => { const m = rail.scrollWidth - rail.clientWidth, k = m > 0 ? Math.min(1, Math.max(0, rail.scrollLeft / m)) : 1; box.hidden = m < 4; $('b', box).textContent = Math.round(k * (li.length - 1)) + 1; $('i>i', box).style.transform = `scaleX(${(1 / li.length + k * (1 - 1 / li.length)).toFixed(3)})`; back.disabled = rail.scrollLeft < 4; on.disabled = rail.scrollLeft > m - 4; };
  rail.addEventListener('scroll', draw, { passive: true }); new ResizeObserver(draw).observe(rail); draw();
  [back, on].forEach(b => { b.onclick = () => rail.scrollBy({ left: b.dataset.d * (li[1] ? li[1].offsetLeft - li[0].offsetLeft : rail.clientWidth), behavior: calm ? 'auto' : 'smooth' }); });
}

// films: the first press loads and plays, then the browser's own controls are there. One plays at a time, and it stops when it leaves the screen
const films = $$('.film');
if (films.length) {
  const away = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) $('video', e.target).pause(); }));
  films.forEach(f => { const v = $('video', f), b = $('.film-b', f); away.observe(f); b.onclick = () => { films.forEach(o => o !== f && $('video', o).pause()); v.controls = true; f.classList.add('on'); v.play().catch(() => {}); v.focus(); track('film_play', { film: v.getAttribute('aria-label') }); }; });
}
$$('.ba input').forEach(i => { i.oninput = () => i.parentElement.style.setProperty('--x', i.value + '%'); });

// photo wall: one picture at a time, arrows and Esc work
const gd = $('.gal-d');
if (gd?.showModal) {
  const all = $$('[data-g]'), pic = $('img', gd); let at = 0;
  const put = i => { at = (i + all.length) % all.length; pic.src = all[at].dataset.src; pic.alt = $('img', all[at]).alt; };
  all.forEach((b, i) => { b.onclick = () => { put(i); gd.showModal(); }; });
  gd.onclick = e => { const n = e.target.closest('.gal-n'); if (n) put(at + +n.dataset.d); else gd.close(); };
  gd.onkeydown = e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) put(at + d); };
  gd.addEventListener('close', () => all[at].focus({ preventScroll: true }));
}

// 3D court: fetched when the visitor is about to reach it. Without it the same chapters stand on still frames.
const root = document.documentElement, t3d = $('#t3d');
if (t3d && root.classList.contains('can3d')) {
  let end = null; const box = $('.court');
  const keep = change => change();
  const show = () => { const on = root.classList.contains('j3d'); t3d.setAttribute('aria-pressed', on); t3d.setAttribute('aria-label', '3D: ' + t3d.dataset[on ? 'on' : 'off']); t3d.title = t3d.dataset[on ? 'on' : 'off']; };
  const off = () => keep(() => { root.classList.remove('live', 'j3d'); end?.(); end = null; show(); });
  const on = () => { const w = new IntersectionObserver(es => { if (!es.some(e => e.isIntersecting)) return; w.disconnect(); import('/journey.js').then(m => { end = m.start({ fail: off }) || null; }).catch(off); }, { rootMargin: matchMedia('(pointer:coarse)').matches ? '50% 0px' : '150% 0px' }); w.observe(box); };
  const save = v => { try { localStorage.setItem('court3d', v); } catch (e) {} };
  t3d.hidden = false; show();
  t3d.onclick = () => { if (root.classList.contains('j3d')) { save('0'); off(); } else { save('1'); keep(() => { root.classList.add('j3d'); show(); }); on(); } };
  if (root.classList.contains('j3d')) on();
}

// "I want to work on this" on an article: the topic goes along to booking as a note that can be taken off (src/find.js, goal)
$$('a[data-goal]').forEach(a => a.addEventListener('click', () => { try { sessionStorage.setItem('goal', a.dataset.goal); } catch {} }));
// an article opened from the challenge offers the way back to it
const labB = $('.lab-b'); if (labB) try { labB.hidden = sessionStorage.getItem('lab') !== '1'; } catch {}
// the challenge tab brings its own code and words when it is opened (or about to be)
const duel = $('#play');
if (duel) {
  let got = null; const load = () => got ||= import('/challenge.js').then(m => m.start(duel)).catch(() => { got = null; }), tab = $('#t-play');
  document.addEventListener('court:tab', () => { if (!duel.hasAttribute('data-off')) load(); });
  if (location.hash === '#play') { tab.click(); requestAnimationFrame(() => $('.court').scrollIntoView({ behavior: 'instant' })); }
}

// forms -> prefilled WhatsApp message
$$('[data-wa-form]').forEach(f => {
  const q = new URLSearchParams(location.search);
  $$('[data-param]', f).forEach(s => { const o = [...s.options].find(o => o.dataset.id === q.get(s.dataset.param)); if (o) { o.selected = true; const x = s.closest('details'); if (x) x.open = true; } });
  // an empty name is explained under the field, not in a browser bubble
  const name = $('.jf-n input', f), note = name && $('em', name.parentNode), bad = on => { name.parentNode.classList.toggle('bad', on); name.setAttribute('aria-invalid', on); note.textContent = on ? note.dataset.t : ''; };
  if (name) { f.noValidate = true; name.addEventListener('input', () => bad(false)); }
  f.onsubmit = e => {
    e.preventDefault(); if (name && !name.value.trim()) { bad(true); name.focus(); return; }
    const d = new FormData(f), lines = [...new Set(d.keys())].map(k => [k.replace(/[?:]$/, ''), d.getAll(k).filter(Boolean).join(', ')]).filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`);
    track('form_whatsapp', { page: location.pathname });
    const url = wa(f.dataset.waForm + '\n\n' + lines.join('\n'));
    window.open(url, '_blank', 'noopener');
  };
});

// Padel Hub: search, categories and saved articles. The choice stays in the address, so coming back from an article finds the same list
const grid = $('#grid');
if (grid) {
  const input = $('#q'), clear = $('.q-x'), row = $('.hc>div'), all = $$('[data-f]'), mine = $('.sv-a'), cards = $$('[data-cat]', grid), none = $('#none'), empty = $('#empty'), said = $('#hn'), lang = $('.lang'), base = lang.getAttribute('href'), from = new URLSearchParams(location.search);
  let cat = from.get('c') || '', was = ''; if (!all.some(c => c.dataset.f === cat)) cat = ''; input.value = from.get('q') || '';
  const pill = document.createElement('i'); pill.setAttribute('aria-hidden', 'true'); row.prepend(pill);
  // the navy pill slides to the chosen category, and the row brings it into view
  const slide = () => { const b = $('[aria-pressed=true]', row); pill.style.opacity = b ? 1 : 0; if (!b) return; pill.style.transform = `translate(${b.offsetLeft}px,${b.offsetTop}px)`; pill.style.width = b.offsetWidth + 'px'; pill.style.height = b.offsetHeight + 'px'; if (row.scrollWidth > row.clientWidth) row.scrollTo({ left: b.offsetLeft - (row.clientWidth - b.offsetWidth) / 2, behavior: calm ? 'auto' : 'smooth' }); };
  const edges = () => { row.parentElement.classList.toggle('l', row.scrollLeft > 6); row.parentElement.classList.toggle('r', row.scrollLeft < row.scrollWidth - row.clientWidth - 6); };
  const run = first => {
    const text = input.value.toLowerCase().trim(), words = text.split(/\s+/).filter(Boolean), q = new URLSearchParams(location.search); let n = 0;
    const show = cards.map(c => (!cat || (cat === 'saved' ? saved.has(c.dataset.save) : c.dataset.cat === cat)) && words.every(w => c.dataset.text.includes(w)));
    cards.forEach((c, i) => { c.hidden = !show[i]; n += show[i]; }); grid.classList.toggle('some', n < cards.length); grid.classList.toggle('odd', n % 2 > 0);
    const kept = cards.some(c => saved.has(c.dataset.save)), nil = cat === 'saved' && !kept && !words.length; empty.hidden = n > 0 || !nil; none.hidden = n > 0 || nil;
    all.forEach(c => c.setAttribute('aria-pressed', c.dataset.f === cat)); clear.hidden = !input.value; slide(); said.textContent = first === true ? '' : said.dataset.t.replace('{n}', n);
    cat ? q.set('c', cat) : q.delete('c'); text ? q.set('q', text) : q.delete('q'); const s = q.toString() ? '?' + q : ''; if (first !== true) history.replaceState(history.state, '', location.pathname + s); lang.href = base + s;
    const now = show.join(); if (first !== true && now !== was && !calm) cards.forEach((c, i) => show[i] && c.animate([{ opacity: 0, translate: '0 10px' }, { opacity: 1, translate: '0 0' }], { duration: 240, easing: 'ease-out' })); was = now;
  };
  const go = f => { cat = f; run(); }, count = () => { const n = cards.filter(c => saved.has(c.dataset.save)).length; $('b', mine).textContent = n; mine.classList.toggle('has', n > 0); };
  all.forEach(c => { c.onclick = () => go(c === mine && cat === 'saved' ? '' : c.dataset.f); });
  input.oninput = () => run(); clear.onclick = () => { input.value = ''; run(); input.focus(); }; input.onkeydown = e => { if (e.key === 'Escape' && input.value) { e.preventDefault(); clear.onclick(); } };
  $$('.nil .btn').forEach(b => { b.onclick = () => { input.value = ''; go(''); $('button', row).focus({ preventScroll: true }); }; });
  addEventListener('hub:saved', () => { go('saved'); $('.hub').scrollIntoView({ behavior: calm ? 'auto' : 'smooth' }); });
  saves(() => { count(); run(); }); count(); run(true); edges(); document.fonts?.ready.then(() => { pill.style.transition = 'none'; slide(); void pill.offsetWidth; pill.style.transition = ''; }); row.addEventListener('scroll', edges, { passive: true }); new ResizeObserver(() => { slide(); edges(); }).observe(row);
} else saves();

// an article: a thin line at the top shows how much of it is read
const rp = $('.rp');
if (rp) { const text = $('.post .prose'); let due = 0; const draw = () => { due = 0; const r = text.getBoundingClientRect(); rp.style.transform = `scaleX(${Math.min(1, Math.max(0, scrollY / Math.max(1, r.bottom + scrollY - innerHeight * .8))).toFixed(4)})`; }; addEventListener('scroll', () => { due ||= requestAnimationFrame(draw); }, { passive: true }); draw(); }

// quiz
const quiz = $('#quiz');
if (quiz) {
  const { t, items } = JSON.parse(quiz.dataset.quiz); let i, score; const box = quiz.closest('.q-c'), dot = $('.bc-go', box), arrow = [...dot.childNodes], step = x => { dot.textContent = x; box.classList.toggle('run', i < items.length); };
  const el = (tag, text, cls) => { const n = document.createElement(tag); if (text != null) n.textContent = text; if (cls) n.className = cls; return n; };
  const ask = () => {
    const it = items[i], h = el('h3', it.q), opts = el('div', null, 'opts'); h.tabIndex = -1;
    it.o.forEach((o, n) => {
      const b = el('button', o); b.type = 'button';
      b.onclick = () => {
        [...opts.children].forEach((x, m) => { x.disabled = true; if (m === it.c) x.classList.add('ok'); else if (m === n) x.classList.add('no'); });
        score += n === it.c;
        const w = el('p', it.w, 'why'); w.setAttribute('role', 'status');
        const go = el('button', i + 1 < items.length ? t.next : t.result, 'btn'); go.type = 'button'; go.onclick = () => { i++; i < items.length ? ask() : end(); };
        quiz.append(w, go); go.focus({ preventScroll: true });
      };
      opts.append(b);
    });
    quiz.replaceChildren(el('p', `${i + 1} / ${items.length}`), h, opts); if (i) h.focus({ preventScroll: true }); step(`${i + 1}/${items.length}`);
  };
  const start = () => { i = 0; score = 0; ask(); };
  const end = () => {
    const b = el('button', t.again, 'btn'), r = el('p', `${score}/${items.length}`, 'score'), m = score < items.length && t.read || t.lab, a = el('a', m[1], 'more');
    b.type = 'button'; b.onclick = start; r.tabIndex = -1; a.href = m[0]; step(''); dot.replaceChildren(...arrow);
    const w = el('div', null, 'q-e'); w.append(b, a); quiz.replaceChildren(el('p', t.result), r, w); r.focus({ preventScroll: true }); track('quiz_done', { score });
  };
  $('button', quiz).onclick = start;
  dot.onclick = () => { if (!box.matches('.run') && $('.btn', quiz)) start(); };
}


// community: an activity card and its interest in the form are one choice, whichever of the two is pressed
const ch = $('.jf-i');
if (ch) {
  const boxes = $$('input', ch), cards = $$('[data-int]'), next = $('.am-n'), out = $('.jf-c', ch), say = $('p', next), count = () => {
    const n = boxes.filter(b => b.checked).length, x = n ? out.dataset.t.replace('{n}', n) : ''; out.textContent = x; if (n) say.textContent = x; out.classList.toggle('on', !!n); next.classList.toggle('on', !!n); next.inert = !n;
    cards.forEach(c => c.setAttribute('aria-pressed', boxes[+c.dataset.int].checked)); };
  // somebody who has already chosen sees one line with the choice; the full list opens on "change"
  const short = $('.jf-s', ch), list = $('.jf-x', ch), edit = $('button', short), fold = on => { const l = boxes.filter(b => b.checked).map(b => b.value); on &&= l.length > 0; short.hidden = !on; list.hidden = on; $('b', short).textContent = l.join(', '); edit.setAttribute('aria-expanded', !on); };
  edit.onclick = () => { fold(false); (boxes.find(b => b.checked) || boxes[0]).focus({ preventScroll: true }); };
  ch.addEventListener('change', count); count(); fold(true); addEventListener('pageshow', () => { count(); if (!ch.contains(document.activeElement)) fold(true); });
  cards.forEach(c => c.addEventListener('click', () => { const b = boxes[+c.dataset.int]; b.checked = !b.checked; count(); fold(true); }));
}

// the gift card leans a little towards the pointer
const gift = $('.gf'); if (gift && matchMedia('(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)').matches) {
  const c = $('.gf-3', gift), set = (x, y) => { c.style.setProperty('--ry', x * 12 + 'deg'); c.style.setProperty('--rx', y * -9 + 'deg'); };
  gift.addEventListener('pointermove', e => { const r = gift.getBoundingClientRect(); set((e.clientX - r.left) / r.width - .5, (e.clientY - r.top) / r.height - .5); });
  gift.addEventListener('pointerleave', () => set(0, 0));
}

// the hero photo in depth: once the page has loaded, the people are laid over the photo as a layer of their own, exactly in place, so nothing changes until the page scrolls.
// Left out where the browser has no scroll-driven animation, with reduced motion, or on a saving connection: the plain photo is complete by itself
const photo = $('.h-bg picture');
if (photo && !photo.parentElement.hasAttribute('data-plain') && !calm && CSS.supports('animation-timeline:scroll()') && !navigator.connection?.saveData) addEventListener('load', () => (window.requestIdleCallback || setTimeout)(async () => {
  const at = matchMedia('(max-width:600px)').matches ? 'm' : matchMedia('(max-width:1100px) and (max-aspect-ratio:13/10)').matches ? 't' : 'd', get = src => { const i = new Image(); i.src = src; return i.decode().then(() => i); };
  try {
    const near = photo.cloneNode(true), rim = document.createElement('picture'), im = $('img', near); near.className = 'h-near'; rim.className = 'h-rim';
    rim.innerHTML = '<source media="(max-width:600px)" srcset="/img/hero/m-plate.webp"><source media="(max-width:1100px) and (max-aspect-ratio:13/10)" srcset="/img/hero/t-plate.webp"><img src="/img/hero/d-plate.webp" alt="">';
    for (const x of [near, rim]) { x.setAttribute('aria-hidden', 'true'); $('img', x).alt = ''; $('img', x).removeAttribute('fetchpriority'); }
    await Promise.all([get(`/img/hero/${at}-mask.webp`), get(`/img/hero/${at}-plate.webp`), im.decode()]); photo.after(rim, near);
  } catch {}
}), { once: true });
// copy the address
$$('[data-copy]').forEach(b => { const s = $('span', b), was = s.textContent; let t; b.onclick = async () => {
  try { await navigator.clipboard.writeText(b.dataset.copy); } catch { const f = document.createElement('textarea'); f.value = b.dataset.copy; f.style.cssText = 'position:fixed;opacity:0'; document.body.append(f); f.select(); document.execCommand('copy'); f.remove(); b.focus(); }
  b.classList.add('ok'); s.textContent = b.dataset.done; clearTimeout(t); t = setTimeout(() => { b.classList.remove('ok'); s.textContent = was; }, 2200);
}; });

// the other language opens the same part of the page
$$('.lang').forEach(a => a.addEventListener('click', () => { if (location.hash && !a.hash) a.hash = location.hash; }));
// a page change cut short by the browser (turned phone, resized window) is not an error
for (const n of ['pagereveal', 'pageswap']) addEventListener(n, e => e.viewTransition?.ready.catch(() => {}));
