const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const track = (name, data) => window.gtag && gtag('event', name, data);
const wa = text => `https://wa.me/${document.body.dataset.wa}?text=${encodeURIComponent(text)}`;

// menu
const burger = $('.burger'), nav = $('#nav');
const menu = open => { burger.setAttribute('aria-expanded', open); nav.classList.toggle('open', open); };
burger.onclick = () => menu(burger.getAttribute('aria-expanded') !== 'true');
nav.onclick = e => e.target.closest('a') && menu(false);
addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { menu(false); burger.focus(); } });

// reveal
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -4% 0px' });
$$('[data-reveal],[data-mask],[data-split]').forEach(el => io.observe(el));

// the picture you click becomes the picture of the next page (cross-document view transition)
document.addEventListener('click', e => { const a = e.target.closest('.ix,.lead-a'), p = a && $('.ph', a); if (p && !e.metaKey && !e.ctrlKey) { $$('.shot').forEach(x => x.classList.remove('shot')); p.classList.add('shot'); } });

// WhatsApp clicks as conversions
document.addEventListener('click', e => { const a = e.target.closest('a[href^="https://wa.me"]'); if (a) track('whatsapp_click', { page: location.pathname }); });

// header: out of the way going down, back as soon as you go up
const bar = $('.nav'); let y0 = scrollY;
addEventListener('scroll', () => { const y = scrollY; bar.classList.toggle('top', y < 40); if (Math.abs(y - y0) > 6) { bar.classList.toggle('away', y > y0 && y > 300 && !nav.classList.contains('open') && !bar.contains(document.activeElement?.matches(':focus-visible') ? document.activeElement : null)); y0 = y; } }, { passive: true });
bar.classList.toggle('top', scrollY < 40);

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
  const O = JSON.parse(cfg.dataset.cfg), val = n => $(`[name=${n}]:checked`, cfg).value, out = $('.c-out', cfg);
  const run = () => {
    const what = val('what'), k = what === 'month' ? 'month-' + val('month') : `${what}-${val('who')}-${val('when')}`, o = O[k];
    $$('[data-for]', cfg).forEach(f => { f.hidden = !f.dataset.for.split(' ').includes(what); });
    $('.c-any', cfg).hidden = !o.any; $('.c-when', cfg).classList.toggle('same', !!o.any); cfg.classList.toggle('eve', what !== 'month' && !o.any && val('when') === 'eve');
    $('.c-line', cfg).textContent = o.line; $('.c-n strong', cfg).textContent = o.n; $('.c-note', cfg).textContent = o.note; $('.cfg-r .btn', cfg).href = o.wa;
    $$('.c-court circle', cfg).forEach((c, i) => c.classList.toggle('on', [0, 2, 3, 1].indexOf(i) < o.players));
    out.classList.remove('go'); void out.offsetWidth; out.classList.add('go');
  };
  const byHash = () => { const h = location.hash.slice(1), i = $(`[name=what][value="${CSS.escape(h)}"]`, cfg); if (i) { i.checked = true; run(); requestAnimationFrame(() => scrollTo({ top: Math.max(0, scrollY + cfg.getBoundingClientRect().top - 96), behavior: 'instant' })); } };
  cfg.onchange = e => { run(); track('price_pick', { [e.target.name]: e.target.value }); }; run(); byHash(); addEventListener('hashchange', byHash);
}
// service cards: a card opens a window with everything about that training. Close button, Esc, a click outside and the phone's back button all close it
const kd = $$('.kd');
if (kd.length && kd[0].showModal) {
  const sync = () => { const id = history.state?.k; kd.forEach(d => { if (d.id !== id && d.open) d.close(); else if (d.id === id && !d.open) { d.showModal(); $('.kd-b', d).scrollTop = 0; } }); };
  let leaving = false, next = null; // the way back takes a moment: a card pressed meanwhile waits for it
  const show = id => { if (leaving) { next = id; return; } history.pushState({ k: id }, ''); sync(); };
  $$('[data-k]').forEach((a, i) => { a.onclick = e => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); show(a.dataset.k); track('service_open', { n: i + 1 }); }; });
  kd.forEach(d => {
    d.onclick = e => { if (e.target === d || e.target.closest('.kd-x')) d.close(); };
    d.addEventListener('close', () => { if (history.state?.k === d.id) { leaving = true; history.back(); }; });
  });
  addEventListener('popstate', () => { leaving = false; sync(); if (next) { const id = next; next = null; show(id); } }); if (history.state?.k) sync();
}

// 3D court: fetched when the visitor is about to reach it. Without it the same chapters stand on still frames.
const root = document.documentElement, t3d = $('#t3d');
if (t3d && root.classList.contains('can3d')) {
  let end = null; const box = $('.court');
  const keep = change => change();
  const show = () => { const on = root.classList.contains('j3d'); t3d.setAttribute('aria-pressed', on); t3d.setAttribute('aria-label', '3D: ' + t3d.dataset[on ? 'on' : 'off']); t3d.title = t3d.dataset[on ? 'on' : 'off']; };
  const off = () => keep(() => { root.classList.remove('live', 'j3d'); end?.(); end = null; show(); });
  const on = () => { const w = new IntersectionObserver(es => { if (!es.some(e => e.isIntersecting)) return; w.disconnect(); import('/journey.js').then(m => { end = m.start({ fail: off }) || null; }).catch(off); }, { rootMargin: '150% 0px' }); w.observe(box); };
  const save = v => { try { localStorage.setItem('court3d', v); } catch (e) {} };
  t3d.hidden = false; show();
  t3d.onclick = () => { if (root.classList.contains('j3d')) { save('0'); off(); } else { save('1'); keep(() => { root.classList.add('j3d'); show(); }); on(); } };
  if (root.classList.contains('j3d')) on();
}

// training finder: four questions, one recommendation
const fq = $('#fq');
if (fq) {
  const d = JSON.parse(fq.dataset.finder); let picks = [];
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  const link = (cls, href, text) => { const a = el('a', cls, text); a.href = href; return a; };
  const swap = (nodes, focus) => { const n = el('div', 'f-s'); n.append(...nodes); fq.replaceChildren(n); if (focus) { const h = $('h3', n); h.tabIndex = -1; h.focus({ preventScroll: true }); const r = fq.getBoundingClientRect(); if (r.top < 60 || r.top > innerHeight * .6) scrollTo({ top: scrollY + r.top - 110, behavior: 'instant' }); } };
  const nav2 = () => { const b = el('button', 'f-back', d.back); b.type = 'button'; b.onclick = () => { picks.pop(); ask(true); }; return b; };
  const ask = focus => {
    const i = picks.length, x = d.items[i], n = el('p', 'f-n f-t', `${i + 1} / ${d.items.length}`), ul = el('div', 'f-o');
    x.o.forEach(o => { const b = el('button', '', o.l); b.type = 'button'; b.onclick = () => { picks.push(o); track('finder_answer', { step: i + 1, answer: o.l }); o.f || picks.length === d.items.length ? result() : ask(true); }; ul.append(b); });
    n.style.setProperty('--p', i / (d.items.length - 1));
    swap([n, el('h3', '', x.q), ul, ...(i ? [nav2()] : [])], focus);
  };
  const result = () => {
    const pts = {}, no = picks.flatMap(o => o.n || []); picks.forEach((o, i) => { if (o.b) pts[o.b] = (pts[o.b] || 0) + (o.f ? 99 : [2, 3, 5][i]); // the goal counts most
      o.a.forEach(k => { pts[k] = (pts[k] || 0) + 1; }); });
    const [a, b] = Object.keys(pts).filter(k => d.p[k] && (pts[k] > 90 || !no.includes(k))).sort((x, y) => pts[y] - pts[x]), p = d.p[a], level = picks[1] ? '&level=' + d.items[1].o.indexOf(picks[1]) : '';
    track('finder_result', { program: a });
    const pic = el('div', 'ph f-p'), im = el('img'); im.src = p.i; im.alt = ''; pic.append(im);
    const t = el('div', 'f-r'), weekly = picks.some(o => o.w) && p.k, why = el('ul', 'f-y'), dl = el('dl', 'f-d');
    picks.filter(o => o.y && (o.w ? p.k : !(o.b || o.a.length) || o.b === a || o.a.includes(a))).forEach(o => why.append(el('li', '', o.y)));
    const fact = (k, rows) => { const x = el('div'); x.append(el('dt', '', k)); rows.forEach(r => x.append(el('dd', '', r))); dl.append(x); };
    fact(weekly ? d.packL : d.priceL, weekly ? p.k : p.r); if (p.d) fact(d.durL, [weekly ? d.packD : p.d]);
    const msg = [d.hello + p.t + (weekly ? ` (${d.packL})` : ''), picks[1] && `${d.exp}: ${picks[1].l}`, picks[2] && `${d.goal}: ${picks[2].l}`].filter(Boolean).join('\n'), go = link('btn big-b', wa(msg), d.book); go.target = '_blank'; go.rel = 'noopener'; // WhatsApp opens with the answers already written
    go.onclick = () => track('finder_book', { program: a });
    const foot = el('div', 'f-e'), again = el('button', 'f-back', d.again); again.type = 'button'; again.onclick = () => { picks = []; ask(true); };
    foot.append(link('', `${d.coaching}#${a}`, d.more)); if (b && !picks.some(o => o.f)) foot.append(link('', `${d.coaching}#${b}`, `${d.or}: ${d.p[b].t}`)); foot.append(again);
    t.append(el('p', 'f-n', d.yours), el('h3', '', p.t), el('p', 'f-x', p.s), el('h4', '', d.whyL), why, dl, go, el('p', 'f-w', d.waL), foot);
    swap([pic, t], true);
  };
  ask();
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
  const input = $('#q'), chips = $$('.chips button'), cards = $$('.ix', grid);
  let cat = new URLSearchParams(location.search).get('c') || '';
  if (!chips.some(c => c.dataset.f === cat)) cat = '';
  const run = () => {
    const words = input.value.toLowerCase().trim().split(/\s+/).filter(Boolean); let n = 0;
    cards.forEach(c => { const ok = (!cat || c.dataset.cat === cat) && words.every(w => c.dataset.text.includes(w)); c.hidden = !ok; n += ok; });
    $('#none').hidden = n > 0; chips.forEach(c => c.setAttribute('aria-pressed', c.dataset.f === cat));
  };
  chips.forEach(c => c.onclick = () => { cat = c.dataset.f; run(); });
  input.oninput = run; run();
}

// quiz
const quiz = $('#quiz');
if (quiz) {
  const { t, items } = JSON.parse(quiz.dataset.quiz); let i, score;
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
    quiz.replaceChildren(el('p', `${i + 1} / ${items.length}`), h, opts); if (i) h.focus({ preventScroll: true });
  };
  const start = () => { i = 0; score = 0; ask(); };
  const end = () => { const b = el('button', t.again, 'btn'); b.type = 'button'; b.onclick = start; quiz.replaceChildren(el('p', t.result), el('p', `${score}/${items.length}`, 'score'), b); track('quiz_done', { score }); };
  $('button', quiz).onclick = start;
}

