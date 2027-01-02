// The training finder: one screen where the visitor says who plays and how many, and gets the training, the packages and the price. It is the calculator (calc.js) in a full-screen view, on the home page and on /booking.
// Every general booking link leads here. On these two pages it opens in place; from any other page the link goes to /booking, which opens it at once.
// The view has an address (/?training=pairs&what=pack…), so it can be shared, and the phone's back button closes it
import { calculator } from './calc.js';
import { dayName } from './say.js';
import { handOn } from './share.js';
import { wants, kept, keepChoice, lately, forget, remember, goal } from './find.js';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const ka = document.documentElement.lang === 'ka', L = (a, b) => ka ? a : b, KEYS = ['training', 'what', 'players', 'time', 'group', 'program', 'step', 'days', 'date', 'at'];
export const trainings = track => {
  const tv = $('.tv'); if (!tv?.showModal) { document.documentElement.classList.add('no-tv'); return; }
  const cfg = $('.cfg', tv), strip = $('.c-bar', tv), lang = $$('.lang,.tv-en'), base = lang[0].getAttribute('href'), still = matchMedia('(prefers-reduced-motion:reduce)'), root = document.documentElement, card = $('.sg-c'), booking = !!$('.bk');
  const heads = $$('.tv-c', tv), head = id => heads.find(c => c.dataset.c === id), ids = heads.map(c => c.dataset.c), rest = new URLSearchParams(location.search);
  KEYS.forEach(k => rest.delete(k));
  const plain = location.pathname + (rest.size ? '?' + rest : '');
  // the line under the name follows the choice. A group of your own and the group one joins must never look the same
  const GM = L('ჯგუფური აბონემენტი', 'Monthly group');
  const calc = calculator(cfg, strip, o => { const t3 = $('h2', head('group')); t3.dataset.t ??= t3.textContent; t3.textContent = cfg.dataset.t === 'group' && calc.joins() ? GM : t3.dataset.t; tv.classList.toggle('gm', calc.joins()); const who = o.chips.find(c => /^p\d|^kid/.test(c[0]))?.[1], id = cfg.dataset.t, m = $('.bc-m span', head(id)); if (who && m) m.textContent = id === 'kids' ? L('ჯგუფში ', '') + who + L('', ' in a group') : id !== 'group' ? who : calc.joins() ? L('თვიური, ', 'Monthly, ') + who : L('საკუთარი, ', 'Your own, ') + who; });
  const hand = handOn(tv, () => ({ o: calc.deal(), title: $('h2', head(cur)).textContent + (cur !== 'group' ? '' : calc.joins() ? '' : L(', საკუთარი ჯგუფი', ', your own group')), url: `${location.origin}${tv.dataset.home}?${query()}`, id: cur, track }));
  let was = false, y0 = history.state?.y ?? null, held = null, cur = null, leaving = false, next = null, on = 0, src = null; // the way back in history takes a moment: a card pressed meanwhile waits for it
  const query = () => `training=${cfg.dataset.t}&${calc.write()}`, link = q => { if (q && !held) held = lang.map(a => a.getAttribute('href')); lang.forEach((a, i) => { a.href = q ? `${base}?${q}` : held?.[i] || base; }); if (!q) held = null; };
  const address = () => { const q = query(); link(q); history.replaceState(history.state, '', `${location.pathname}?${q}${rest.size ? '&' + rest : ''}`); };
  // the four original cards lie on one another and only the one that fits is seen; style.css moves from one to the next
  // a goal brought from Padel Lab is shown above the choice and can be taken off. It changes neither the training nor the price
  const aim = $('.gl', tv), showAim = () => { const g = goal.get(); aim.hidden = !g; $('b', aim).textContent = g; }; $('button', aim).onclick = () => { goal.set(''); showAim(); $('input,button', cfg)?.focus({ preventScroll: true }); };
  const fill = id => { cfg.dataset.t = id; heads.forEach(c => { c.hidden = c.dataset.c !== id; }); calc.run(); hand.name(id); };
  const name = (e, v) => { const x = e && $('.bc-s', e); if (x) x.style.viewTransitionName = v ? 'k-box' : ''; };
  // closing leaves the page exactly where it was. The browser puts its own remembered place after popstate, so this looks once more a frame later
  const back = () => { if (y0 === null) return; const y = y0, go = () => scrollTo({ top: y, behavior: 'instant' }); go(); requestAnimationFrame(go); };
  const set = (id, move = true) => {
    if (id === cur) return;
    const from = cur, t = ++on; cur = id;
    const act = () => {
      if (id) { showAim(); fill(id); was = calc.joins(); if (!tv.open) { root.style.setProperty('--sw', innerWidth - root.clientWidth + 'px'); tv.showModal(); } tv.scrollTop = 0; tv.focus({ preventScroll: true }); }
      else { tv.close(); link(''); (src?.isConnected ? src : card && $('.bc-t', card) || $('.bk h1'))?.focus({ preventScroll: true }); back(); }
    };
    // from the big card the panel travels into the view and back; from a plain button the view just slides in
    const a = card && (!src || card.contains(src)) ? card : null, box = a?.getBoundingClientRect();
    if (!move || !a || !document.startViewTransition || still.matches || box.bottom < 0 || box.top > innerHeight || (id && from)) return act();
    const h = head(id || from);
    root.classList.add('vt-k'); root.classList.toggle('vt-out', !id); name(id ? a : h, 1);
    // the animation is only decoration: if the browser refuses it, skips it or stalls, the view still opens and nothing stays half-drawn
    let done = false; const once = () => { if (!done) { done = true; act(); } }, clean = () => { if (t !== on) return; name(a); name(h); root.classList.remove('vt-k', 'vt-out'); };
    try {
      const v = document.startViewTransition(() => { once(); name(id ? a : h); name(id ? h : a, 1); });
      v.ready.catch(() => {}); v.finished.then(clean, clean); setTimeout(() => { if (t !== on) return; once(); if (root.classList.contains('vt-k')) v.skipTransition(); clean(); }, 1500);
    } catch { once(); clean(); }
  };
  // what an address asks for. Links to the booking page say "program", links to the finder say "training"; the number of people wins over the name
  // An address that asks for nothing brings back the private training chosen earlier in this visit
  const load = q => { if (!['training', 'program', 'what', 'players', 'group'].some(k => new URLSearchParams(q).has(k))) q = kept(); const p = new URLSearchParams(q), w = p.get('what'), g = p.get('group') || '', n = p.get('players'), id = [p.get('training'), p.get('program'), w === 'month' && g.split('-')[0], { 1: 'individual', 2: 'pairs', 3: 'group', 4: 'group' }[n]].find(x => ids.includes(x)) || 'individual'; const d = p.get('days') || ''; cfg.dataset.days = /^[1-7](\.[1-7])*$/.test(d) ? d : ''; calc.start(id); calc.read(q); return cfg.dataset.t = calc.training(); };
  const show = (q, el) => { if (cur) return; if (leaving) { next = [q, el]; return; } src = el || null; y0 = scrollY; history.pushState({ k: 1, y: y0 }, ''); dispatchEvent(new Event('tv:open')); const id = load(q); address(); set(id); };
  // Back. Opened on this page: one step back in history. Opened by a link from another page of the site: back to that page. Opened from outside: the home page
  const bye = () => {
    if (history.state?.k) { leaving = true; history.back(); return set(null); }
    if (!booking) { history.replaceState(null, '', plain); return set(null); }
    const home = () => { location.href = tv.dataset.home; }; let here = false; try { here = new URL(document.referrer).origin === location.origin; } catch {}
    if (!here || history.length < 2) return home();
    let gone = false; addEventListener('pagehide', () => { gone = true; }, { once: true }); history.back(); setTimeout(() => { if (!gone && tv.open) home(); }, 900);
  };
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href]'); if (!a || tv.contains(a) || a.target || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.origin !== location.origin || a.pathname !== tv.dataset.book || !wants(a.search)) return;
    if (a.dataset.goal) goal.set(a.dataset.goal);
    e.preventDefault(); e.stopPropagation(); if ($('#nav.open')) $('.burger').click(); show(a.search || (booking ? location.search : ''), a); track('service_open', { from: card?.contains(a) ? 'card' : 'button' });
  }, true);
  // a compact card under the two cards for somebody who chose something before. It opens the summary of that choice, where everything can be changed; the cross forgets it. The price is today's, never a stored one
  const cont = $('.cont'), again = () => {
    if (!cont) return; const q = lately(), p = new URLSearchParams(q), month = p.get('what') === 'month', k = month ? 'month-' + p.get('group') : `${p.get('what')}-${p.get('players')}-${p.get('time') === 'evening' ? 'eve' : 'day'}`, o = q && JSON.parse(cfg.dataset.cfg)[k]; cont.hidden = !o; if (!o) return;
    const c = new Map(o.chips), who = o.chips.find(x => /^p\d|^kid/.test(x[0]))?.[1], days = (p.get('days') || '').split('.').filter(Boolean).map(d => dayName(d, ka));
    $('small', cont).textContent = [month ? p.get('program') === 'kids' ? L('ბავშვები', 'Children') : L('თვიური ჯგუფი', 'Monthly group') : who, c.get('ball'), days.length > 2 ? L(`${days.length} დღე`, `${days.length} days`) : days.join(', '), month ? '' : p.get('time') === 'evening' ? L('საღამო', 'evening') : L('დღე', 'daytime')].filter(Boolean).join(' · ');
    $('.cont-n', cont).textContent = o.n + ' ₾'; $('a', cont).href = `${tv.dataset.book}?${q}&step=3`;
  };
  if (cont) { again(); $('button', cont).onclick = () => { forget(); cont.hidden = true; $('.bc-t', card)?.focus({ preventScroll: true }); }; addEventListener('pageshow', again); tv.addEventListener('close', again); }
  addEventListener('find', e => show(e.detail, document.activeElement)); // "change" on the booking page: src/booking.js
  tv.addEventListener('cancel', e => { if (e.target !== tv) return; e.preventDefault(); bye(); });
  tv.addEventListener('close', () => { if (cur) { cur = null; link(''); bye(); } });
  $('.tv-x', tv).onclick = bye;
  // the other language takes the place of this one, so Back still leads out of the finder
  $('.tv-en', tv).onclick = e => { if (e.metaKey || e.ctrlKey || e.shiftKey || history.state?.k) return; e.preventDefault(); location.replace(e.currentTarget.href); };
  const turn = () => { const j = calc.joins(); if (j === was) return; was = j; const up = () => tv.scrollTo({ top: 0, behavior: 'instant' }); tv.style.overflowAnchor = 'none'; up(); requestAnimationFrame(() => { up(); requestAnimationFrame(() => { tv.style.overflowAnchor = ''; }); }); $(j ? '.c-gm' : '[name=who]:checked', cfg)?.focus({ preventScroll: true }); };
  cfg.onchange = e => {
    const id = calc.training(); if (id !== cur) { cur = id; fill(id); } else calc.run(); turn();
    address(); keepChoice(calc.write()); remember(calc.write() + (cfg.dataset.days ? '&days=' + cfg.dataset.days : '')); track('price_pick', { [e.target.name]: e.target.value }); };
  addEventListener('popstate', () => { leaving = false; y0 = history.state?.y ?? y0; const q = location.search, id = ids.includes(new URLSearchParams(q).get('training')) ? load(q) : null; if (id && id === cur) fill(id); set(id); if (id) address(); if (next) { const n = next; next = null; show(...n); } });
  const q = location.search; if (booking ? wants(q) : ids.includes(new URLSearchParams(q).get('training'))) { set(load(q), false); address(); }
};
