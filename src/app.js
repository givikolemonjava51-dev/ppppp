import { enterFrame, watch, watchFrame } from './cards.js';
import { depth } from './depth.js';
import { lines, roll, saved, saves, share } from './micro.js';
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
  const seen = new IntersectionObserver(es => { es.forEach(e => e.isIntersecting ? near.add(e.target) : near.delete(e.target)); set(); }); $$('.final,.s6-e,.post-b aside,.jf,.site-footer,#play').forEach(e => seen.observe(e));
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

// WhatsApp clicks as conversions
document.addEventListener('click', e => { const a = e.target.closest('a[href^="https://wa.me"]'); if (a) track('whatsapp_click', { page: location.pathname }); });

// header: out of the way going down, back as soon as you go up
const bar = $('.nav'); let y0 = scrollY;
addEventListener('scroll', () => { const y = scrollY; bar.classList.toggle('top', y < 40); if (Math.abs(y - y0) > 6) { document.documentElement.classList.toggle('down', y > y0); bar.classList.toggle('away', y > y0 && y > 300 && !nav.classList.contains('open') && !bar.contains(document.activeElement?.matches(':focus-visible') ? document.activeElement : null)); y0 = y; } }, { passive: true });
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
const cfg = $('.cfg');
if (cfg) {
  const O = JSON.parse(cfg.dataset.cfg), val = n => $(`[name=${n}]:checked`, cfg).value, strip = $('.c-bar');
  // phones: while the choices are on screen and the result is below them, a slim strip keeps the price and the button in reach
  const seen = new Map(), look = new IntersectionObserver(es => { es.forEach(e => seen.set(e.target, e.isIntersecting)); strip.hidden = !(seen.get($('.cfg-c', cfg)) && !seen.get($('.cfg-r .btn', cfg))); }); look.observe($('.cfg-c', cfg)); look.observe($('.cfg-r .btn', cfg));
  const run = () => {
    const what = val('what'), k = what === 'month' ? 'month-' + val('month') : `${what}-${val('who')}-${val('when')}`, o = O[k];
    $$('[data-for]', cfg).forEach(f => { const on = f.dataset.for.split(' ').includes(what); f.classList.toggle('off', !on); f.inert = !on; });
    $('.c-any', cfg).classList.toggle('off', !o.any);
    $('.c-line', cfg).textContent = o.line; roll($('.c-n strong', cfg), o.n); $('.c-tag', cfg).textContent = o.tag; cfg.dataset.what = what; $('.cfg-r .btn', cfg).href = o.wa;
    $('.c-ch', cfg).replaceChildren(...o.chips.map(([ic, x]) => { const c = document.createElement('span'), w = document.createElement('span'); w.textContent = x; c.append($(`[data-i="${ic}"] .i`, cfg).cloneNode(true), w); return c; }));
    $$('.c-rows>div', cfg).forEach((d, i) => { const c = o.cells[i]; d.hidden = !c; if (c) { d.firstChild.textContent = c[0]; roll(d.lastChild, c[1]); } });
    const sv = $('.c-save', cfg), [h, all, each] = sv.children, v = o.save; sv.hidden = !v;
    if (v) { h.textContent = v[0]; all.firstChild.textContent = v[1]; all.lastChild.textContent = v[2]; each.hidden = !v[3]; each.firstChild.textContent = v[3]; each.lastChild.textContent = v[4]; }
    $('b', strip).textContent = o.n + ' ₾'; $('span', strip).textContent = o.tag; $('.btn', strip).href = o.wa;
    $$('.c-court circle', cfg).forEach((c, i) => c.classList.toggle('on', [0, 2, 3, 1].indexOf(i) < o.players));
  };
  // the choice lives in the address, so a refresh, a shared link and the other language open the same price. It is also kept for this visit, for coming back from another page
  const KEY = 'cfg', lang = $('.lang'), base = lang.getAttribute('href'), TIME = { day: 'day', evening: 'eve' };
  const set = (n, v) => { const i = v && $(`[name=${n}][value="${CSS.escape(v)}"]`, cfg); if (i) i.checked = true; return !!i; };
  const read = q => { const p = new URLSearchParams(q); set('what', p.get('what')); set('who', p.get('players')); set('when', TIME[p.get('time')]); set('month', p.get('group')); };
  const write = () => new URLSearchParams(val('what') === 'month' ? { what: 'month', group: val('month') } : { what: val('what'), players: val('who'), time: val('when') === 'eve' ? 'evening' : 'day' }).toString();
  const keep = url => { const q = write(); lang.href = `${base}?${q}`; if (url) { try { sessionStorage.setItem(KEY, q); } catch {} const p = new URLSearchParams(location.search); ['what', 'players', 'time', 'group'].forEach(k => p.delete(k)); const rest = p.toString(); history.replaceState(history.state, '', `${location.pathname}?${q}${rest ? '&' + rest : ''}`); } };
  const byHash = () => { if (set('what', location.hash.slice(1))) { run(); keep(); requestAnimationFrame(() => scrollTo({ top: Math.max(0, scrollY + cfg.getBoundingClientRect().top - 96), behavior: 'instant' })); } };
  const inUrl = new URLSearchParams(location.search).has('what');
  if (inUrl) read(location.search); else try { read(sessionStorage.getItem(KEY) || ''); } catch {}
  cfg.onchange = e => { run(); keep(true); track('price_pick', { [e.target.name]: e.target.value }); }; run(); keep(inUrl); byHash(); addEventListener('hashchange', byHash);
  $$('.from .bc-t').forEach(a => a.addEventListener('click', e => { e.preventDefault(); history.replaceState(history.state, '', a.hash); byHash(); }));
}
// service cards: a card grows into a window with everything about that training, and shrinks back into the card.
// Close button, Esc, a click outside, the phone's back button and a pull down on the picture all close it
if (!$('.bk')) $$('.bc,.cfg .pk').forEach(watch);
$$('[data-frame]').forEach(e => { watchFrame(e); enterFrame(e); });
depth($$('.kk .bc,.bk-1 .bc'));
// the footer has the same hollow corner, with the way back up in it. The WhatsApp button leaves the corner free
const foot = $('.ft'); if (foot) { watch(foot); new IntersectionObserver(es => es.forEach(e => document.documentElement.classList.toggle('at-end', e.isIntersecting))).observe($('.bc-go', foot)); $('.bc-go', foot).onclick = e => { e.preventDefault(); scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); $('.brand').focus({ preventScroll: true }); }; }
const kd = $$('.kd');
if (kd.length && kd[0].showModal) {
  const cardOf = id => $(`[data-k="${id}"]`), still = matchMedia('(prefers-reduced-motion:reduce)'), root = document.documentElement;
  let cur = null, leaving = false, next = null; // the way back in history takes a moment: a card pressed meanwhile waits for it
  const set = (id, move = true) => {
    if (id === cur) return;
    const from = cur; cur = id;
    const d = document.getElementById(id || from), a = cardOf(d.id), act = () => {
      if (from) { const w = document.getElementById(from); w.close(); w.style.translate = ''; cardOf(from).classList.remove('out'); $('.bc-t', cardOf(from)).focus({ preventScroll: true }); }
      if (id) { root.classList.toggle('sb', innerWidth > root.clientWidth); d.showModal(); $('.kd-b', d).scrollTop = 0; a.classList.add('out'); }
    };
    const box = a.getBoundingClientRect(), seen = box.bottom > 0 && box.top < innerHeight && box.right > 0 && box.left < innerWidth;
    if (!move || !document.startViewTransition || still.matches || !seen || (id && from)) return act();
    // the same three pieces in both places: blue panel, person, title. The browser moves them from one to the other
    const name = on => [['.bc-s', '.kd-a', 'k-box'], ['.who,.bc-ph img', '.kd-a img', 'k-man'], ['.bc-b', '.kd-a h2', 'k-ttl']].forEach(([x, y, n]) => { $(x, a).style.viewTransitionName = on === 'card' ? n : ''; $(y, d).style.viewTransitionName = on === 'win' ? n : ''; });
    root.classList.add('vt-k'); root.classList.toggle('vt-out', !id); name(id ? 'card' : 'win');
    const v = document.startViewTransition(() => { act(); name(id ? 'win' : 'card'); });
    v.finished.finally(() => { if (cur !== id) return; name(); root.classList.remove('vt-k', 'vt-out'); });
  };
  const show = id => { if (leaving) { next = id; return; } history.pushState({ k: id }, ''); set(id); };
  const bye = () => { if (history.state?.k === cur) { leaving = true; history.back(); } set(null); };
  $$('[data-k]').forEach((a, i) => { a.onclick = e => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.target.closest('.bc-go')) return; e.preventDefault(); show(a.dataset.k); track('service_open', { n: i + 1 }); }; });
  // the pictures inside the windows load once the cards are near, so a window never opens empty
  new IntersectionObserver((es, io) => { if (es.some(e => e.isIntersecting)) { io.disconnect(); $$('.kd-a img').forEach(o => { const i = new Image(); i.sizes = o.sizes; i.srcset = o.srcset; i.src = o.src; o.removeAttribute('loading'); }); } }, { rootMargin: '600px' }).observe($('.kk'));
  kd.forEach(d => {
    d.onclick = e => { if (e.target === d || e.target.closest('.kd-x')) bye(); };
    d.addEventListener('cancel', e => { if (e.target !== d) return; e.preventDefault(); bye(); });
    d.addEventListener('close', () => { if (cur === d.id) { cardOf(d.id).classList.remove('out'); cur = null; if (history.state?.k === d.id) { leaving = true; history.back(); } } });
    // the chosen price goes to the footer and its button, and to the price page if they look there next
    d.addEventListener('change', e => { const o = e.target.dataset; if (!o.wa) return; const f = $('.kd-f', d); $('b', f).textContent = o.n; $('span', f).textContent = o.t; $('.btn', f).href = o.wa; f.classList.remove('go'); void f.offsetWidth; f.classList.add('go'); try { sessionStorage.setItem('cfg', o.q); } catch {} track('price_pick', { window: o.q }); });
    // phones: pull the window down by its picture to close
    const grip = $('.kd-a', d); let y0 = null, dy = 0, t0 = 0;
    grip.addEventListener('pointerdown', e => { if (innerWidth > 860 || e.pointerType === 'mouse') return; y0 = e.clientY; dy = 0; t0 = e.timeStamp; grip.setPointerCapture(e.pointerId); d.classList.add('drag'); });
    grip.addEventListener('pointermove', e => { if (y0 === null) return; dy = Math.max(0, e.clientY - y0); d.style.translate = `0 ${dy}px`; });
    const drop = e => { if (y0 === null) return; y0 = null; d.classList.remove('drag'); if (e.type === 'pointerup' && (dy > 120 || (dy > 30 && dy / (e.timeStamp - t0) > .6))) bye(); else d.style.translate = ''; };
    grip.addEventListener('pointerup', drop); grip.addEventListener('pointercancel', drop);
  });
  addEventListener('popstate', () => { leaving = false; set(history.state?.k || null); if (next) { const id = next; next = null; show(id); } }); if (history.state?.k && document.getElementById(history.state.k)) set(history.state.k, false);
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
  f.onsubmit = e => {
    e.preventDefault();
    const d = new FormData(f), lines = [...new Set(d.keys())].map(k => [k.replace(/[?:]$/, ''), d.getAll(k).filter(Boolean).join(', ')]).filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`);
    track('form_whatsapp', { page: location.pathname });
    const url = wa(f.dataset.waForm + '\n\n' + lines.join('\n'));
    window.open(url, '_blank', 'noopener');
  };
});

// hub search and filter
const grid = $('#grid');
if (grid) {
  const input = $('#q'), chips = $$('.chips button'), cards = $$('[data-cat]', grid);
  let cat = new URLSearchParams(location.search).get('c') || '';
  if (!chips.some(c => c.dataset.f === cat)) cat = '';
  const run = () => {
    const words = input.value.toLowerCase().trim().split(/\s+/).filter(Boolean); let n = 0;
    cards.forEach(c => { const ok = (!cat || (cat === 'saved' ? saved.has(c.dataset.save) : c.dataset.cat === cat)) && words.every(w => c.dataset.text.includes(w)); c.hidden = !ok; n += ok; }); grid.classList.toggle('some', n < cards.length);
    $('#none').hidden = n > 0; chips.forEach(c => c.setAttribute('aria-pressed', c.dataset.f === cat));
  };
  // articles kept for later get their own choice in the row, once there is one
  const mine = document.createElement('button'), kept = () => { const n = cards.filter(c => c.dataset.save && saved.has(c.dataset.save)).length; mine.hidden = !n; mine.textContent = `${document.documentElement.lang === 'ka' ? 'შენახული' : 'Saved'} (${n})`; if (!n && cat === 'saved') cat = ''; run(); };
  mine.type = 'button'; mine.dataset.f = 'saved'; $('.chips').append(mine); chips.push(mine); saves(kept);
  chips.forEach(c => c.onclick = () => { cat = c.dataset.f; run(); });
  input.oninput = run; kept();
} else saves();

// quiz
const quiz = $('#quiz');
if (quiz) {
  const { t, items } = JSON.parse(quiz.dataset.quiz); let i, score; const box = quiz.closest('.q-c'), dot = $('.bc-go', box), step = x => { dot.textContent = x; box.classList.toggle('run', i < items.length); };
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
  const end = () => { const b = el('button', t.again, 'btn'); b.type = 'button'; b.onclick = start; quiz.replaceChildren(el('p', t.result), el('p', `${score}/${items.length}`, 'score'), b); step(''); track('quiz_done', { score }); };
  $('button', quiz).onclick = start;
  dot.onclick = () => { if (!box.matches('.run') && $('.btn', quiz)) start(); };
}


// an activity card ticks itself in the form below
// community form: how many interests are marked; an activity card marks its own one, brings the form into view and lights the chip up for a moment
const ch = $('.jf-i');
if (ch) {
  const boxes = $$('input', ch), out = $('.jf-c', ch), count = () => { const n = boxes.filter(b => b.checked).length; out.textContent = n ? out.dataset.t.replace('{n}', n) : ''; out.classList.toggle('on', !!n); };
  ch.addEventListener('change', count); count(); addEventListener('pageshow', count);
  $$('[data-int]').forEach(a => a.addEventListener('click', e => {
    const b = boxes[+a.dataset.int]; if (!b) return; e.preventDefault(); b.checked = true; count();
    const r = ch.getBoundingClientRect(), calm = matchMedia('(prefers-reduced-motion:reduce)').matches, chip = b.parentNode; let done = 0;
    const show = () => { if (done++) return; chip.classList.remove('hey'); void chip.offsetWidth; chip.classList.add('hey'); b.focus({ preventScroll: true }); };
    history.replaceState(history.state, '', a.hash);
    scrollTo({ top: scrollY + r.top - Math.max(88, (innerHeight - r.height) / 2), behavior: calm ? 'auto' : 'smooth' }); addEventListener('scrollend', show, { once: true }); setTimeout(show, calm ? 50 : 1100);
  }));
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
if (photo && !calm && CSS.supports('animation-timeline:scroll()') && !navigator.connection?.saveData) addEventListener('load', () => (window.requestIdleCallback || setTimeout)(async () => {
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
