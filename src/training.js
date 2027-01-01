// A training card on the home page or on the first step of booking opens into its own view: the same card, smaller, and under it the price calculator with this training already chosen.
// The view has an address (/?training=pairs&what=pack…), so it can be shared, and the phone's back button closes it
import { calculator } from './calc.js';
import { handOn } from './share.js';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const trainings = track => {
  const tv = $('.tv'); if (!tv?.showModal) return;
  const cfg = $('.cfg', tv), strip = $('.c-bar', tv), lang = $$('.lang,.tv-en'), base = lang[0].getAttribute('href'), still = matchMedia('(prefers-reduced-motion:reduce)'), root = document.documentElement, pick = $('.tv-ch', tv), list = $('.tv-l', tv);
  const head = id => $(`.tv-c[data-c="${id}"]`, tv), cardOf = id => $(`:is(.kk,.bk-1) [data-p="${id}"]`), ids = $$('.tv-c', tv).map(c => c.dataset.c), rest = new URLSearchParams(location.search), asked = rest.get('training');
  ['training', 'what', 'players', 'time', 'group', 'program', 'step', 'days', 'date', 'at'].forEach(k => rest.delete(k));
  const plain = location.pathname + (rest.size ? '?' + rest : '');
  // the line under the name follows the choice: how many play
  const calc = calculator(cfg, strip, o => { const who = o.chips.find(c => /^p\d|^kid/.test(c[0])), m = $('.bc-m span', head(cfg.dataset.t)); if (who && m) m.textContent = who[1]; });
  const hand = handOn(tv, () => ({ o: calc.deal(), title: $('h2', head(cur)).textContent, url: `${location.origin}${tv.dataset.home}?${query()}`, id: cur, track }));
  let y0 = history.state?.y ?? null, held = null, cur = null, leaving = false, next = null, on = 0; // the way back in history takes a moment: a card pressed meanwhile waits for it
  const query = () => `training=${cfg.dataset.t}&${calc.write()}`, link = q => { if (q && !held) held = lang.map(a => a.getAttribute('href')); lang.forEach((a, i) => { a.href = q ? `${base}?${q}` : held?.[i] || base; }); if (!q) held = null; };
  const address = () => { const q = query(); link(q); history.replaceState(history.state, '', `${location.pathname}?${q}${rest.size ? '&' + rest : ''}`); };
  const fill = id => { cfg.dataset.t = id; $$('.tv-c', tv).forEach(c => { c.hidden = c.dataset.c !== id; }); $$('[data-to]', list).forEach(b => b.dataset.to === id ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current')); tv.setAttribute('aria-label', $('h2', head(id)).textContent); calc.run(); hand.name(id); };
  const menu = open => { list.classList.toggle('open', open); list.inert = !open; pick.setAttribute('aria-expanded', open); };
  // the same pieces in both places: panel with the number, person, text. The browser moves them from one to the other and back
  const names = (e, v) => [['.bc-s', 'k-box'], ['.bc-c', 'k-man'], ['.bc-b', 'k-ttl']].forEach(([s, n]) => { const x = $(s, e); if (x) x.style.viewTransitionName = v ? n : ''; });
  // closing leaves the page exactly where it was. The browser puts its own remembered place after popstate, so this looks once more a frame later
  const back = () => { if (y0 === null) return; const y = y0, go = () => scrollTo({ top: y, behavior: 'instant' }); go(); requestAnimationFrame(go); };
  const set = (id, move = true) => {
    if (id === cur) return;
    const from = cur, a = cardOf(id || from), t = ++on; cur = id;
    const act = () => {
      if (id) { menu(false); fill(id); if (!tv.open) root.style.setProperty('--sw', innerWidth - root.clientWidth + 'px'); if (!tv.open) tv.showModal(); tv.scrollTop = 0; tv.focus({ preventScroll: true }); }
      else { tv.close(); link(''); $('.bc-t', a).focus({ preventScroll: true }); back(); }
    };
    const box = a.getBoundingClientRect(), seen = box.bottom > 0 && box.top < innerHeight && box.width;
    if (!move || !document.startViewTransition || still.matches || !seen || (id && from)) return act();
    const h = head(id || from);
    root.classList.add('vt-k'); root.classList.toggle('vt-out', !id); names(id ? a : h, 1);
    // the animation is only decoration: if the browser refuses it, skips it or stalls, the view still opens and nothing stays half-drawn
    let done = false; const once = () => { if (!done) { done = true; act(); } }, clean = () => { if (t !== on) return; names(a); names(h); root.classList.remove('vt-k', 'vt-out'); };
    try {
      const v = document.startViewTransition(() => { once(); names(id ? a : h); names(id ? h : a, 1); });
      v.ready.catch(() => {}); v.finished.then(clean, clean); setTimeout(() => { if (t !== on) return; once(); if (root.classList.contains('vt-k')) v.skipTransition(); clean(); }, 1500);
    } catch { once(); clean(); }
  };
  const show = id => { if (leaving) { next = id; return; } y0 = scrollY; history.pushState({ k: id, y: y0 }, ''); dispatchEvent(new Event('tv:open')); calc.start(id); address(); set(id); };
  // an address may ask for another number of people than the training it names: the number wins
  const load = id => { calc.start(id); calc.read(location.search); return cfg.dataset.t = calc.training(); };
  // opened from a shared link there is no page to go back to: the view just closes
  const bye = () => { if (history.state?.k) { leaving = true; history.back(); } else history.replaceState(null, '', plain); set(null); };
  $$(':is(.kk,.bk-1) [data-p]').forEach((a, i) => { a.onclick = e => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); show(a.dataset.p); track('service_open', { n: i + 1 }); }; });
  tv.addEventListener('cancel', e => { if (e.target !== tv) return; e.preventDefault(); list.classList.contains('open') ? (menu(false), pick.focus()) : bye(); });
  tv.addEventListener('close', () => { if (cur) { const id = cur; cur = null; link(''); if (history.state?.k) { leaving = true; history.back(); } else history.replaceState(null, '', plain); $('.bc-t', cardOf(id)).focus({ preventScroll: true }); } });
  $('.tv-x', tv).onclick = bye;
  pick.onclick = () => menu(!list.classList.contains('open'));
  tv.addEventListener('pointerdown', e => { if (list.classList.contains('open') && !e.target.closest('.tv-b')) menu(false); });
  // another training: the package and the time already chosen stay, the card changes
  $$('[data-to]', list).forEach(b => { b.onclick = () => { const id = b.dataset.to, go = () => { cur = id; calc.start(id); fill(id); menu(false); tv.scrollTop = 0; if (history.state?.k) history.replaceState({ ...history.state, k: id }, ''); address(); pick.focus({ preventScroll: true }); }; if (id === cur) return menu(false); track('training_change', { to: id }); document.startViewTransition && !still.matches ? document.startViewTransition(go) : go(); }; });
  cfg.onchange = e => {
    if (e.target.name === 'fmt') calc.way(e.target.value);
    const id = calc.training();
    if (id !== cur) { cur = id; fill(id); const h = head(id); h.classList.remove('sw'); void h.offsetWidth; h.classList.add('sw'); if (history.state?.k) history.replaceState({ ...history.state, k: id }, ''); } else calc.run();
    address(); try { sessionStorage.setItem('cfg', calc.write()); } catch {} track('price_pick', { [e.target.name]: e.target.value }); };
  addEventListener('popstate', () => { leaving = false; y0 = history.state?.y ?? y0; const p = new URLSearchParams(location.search), got = p.get('training'), id = ids.includes(got) ? load(got) : null; set(id); if (id) calc.run(); if (id) address(); if (next) { const n = next; next = null; show(n); } });
  if (ids.includes(asked)) { set(load(asked), false); address(); }
};
