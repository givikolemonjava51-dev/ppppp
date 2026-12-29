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
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .12 });
$$('[data-reveal]').forEach(el => io.observe(el));

// WhatsApp clicks as conversions
document.addEventListener('click', e => { const a = e.target.closest('a[href^="https://wa.me"]'); if (a) track('whatsapp_click', { page: location.pathname }); });

// journey finder
const tabs = $$('.j-tabs button');
const pick = (i, focus) => { tabs.forEach((t, n) => { t.setAttribute('aria-selected', n === i); t.tabIndex = n === i ? 0 : -1; $('#jp' + n).hidden = n !== i; }); if (focus) tabs[i].focus(); };
tabs.forEach((t, i) => {
  t.onclick = () => { pick(i); track('journey_select', { option: i }); if (matchMedia('(max-width:860px)').matches) $('.j-panels').scrollIntoView({ block: 'nearest' }); };
  t.onkeydown = e => { const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); pick((i + d + tabs.length) % tabs.length, true); } };
});

// forms -> prefilled WhatsApp message
$$('[data-wa-form]').forEach(f => {
  const q = new URLSearchParams(location.search);
  $$('[data-param]', f).forEach(s => { const o = [...s.options].find(o => o.dataset.id === q.get(s.dataset.param)); if (o) o.selected = true; });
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
  const input = $('#q'), chips = $$('.chips button'), cards = $$('.card', grid);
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
        const go = el('button', i + 1 < items.length ? t.next : t.result, 'btn lime'); go.type = 'button'; go.onclick = () => { i++; i < items.length ? ask() : end(); };
        quiz.append(w, go); go.focus({ preventScroll: true });
      };
      opts.append(b);
    });
    quiz.replaceChildren(el('p', `${i + 1} / ${items.length}`), h, opts); if (i) h.focus({ preventScroll: true });
  };
  const start = () => { i = 0; score = 0; ask(); };
  const end = () => { const b = el('button', t.again, 'btn lime'); b.type = 'button'; b.onclick = start; quiz.replaceChildren(el('p', t.result), el('p', `${score}/${items.length}`, 'score'), b); track('quiz_done', { score }); };
  $('button', quiz).onclick = start;
}

// package calculator
const calc = $('#calc');
if (calc) {
  const c = JSON.parse(calc.dataset.calc), out = k => $(`[data-o=${k}]`, calc), money = n => c.c === '₾' ? `${Math.round(n)} ₾` : `$${Math.round(n)}`; let days = 4;
  const run = () => {
    const n = +$('[name=n]:checked', calc).value, h = +$('[name=h]:checked', calc).value, full = c.p.find(p => p[0] === n)[1] * days * h, total = Math.round(full * (1 - (days > 3 ? c.b : c.a) / 100));
    $('output', calc).textContent = days; out('t').textContent = money(total); out('w').textContent = money(full); out('s').textContent = money(full - total);
    out('b').href = wa(`${c.hello}\n\n${c.l[0]}: ${n}\n${c.l[1]}: ${days}\n${c.l[2]}: ${h}\n${c.l[3]}: ${money(total)}`);
  };
  $$('[data-d]', calc).forEach(b => b.onclick = () => { days = Math.min(21, Math.max(2, days + +b.dataset.d)); run(); });
  calc.onchange = run; run();
}
