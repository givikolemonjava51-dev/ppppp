// "Where would you play?": the fourth tab of the Padel Lab. Fetched only when the tab is opened; words come from /challenge-ka.json or -en.json.
// This file keeps the state of the court (players, ball, lines, targets). Whoever draws reads it: the 3D court if it is running, otherwise flat.js
import { PLAYS, fly } from './plays.js';
import { flat } from './flat.js';

const root = document.documentElement, ka = root.lang === 'ka', still = matchMedia('(prefers-reduced-motion:reduce)').matches, KEY = 'challenge', LET = 'ABC';
const L = ka ? { level: 'სირთულე', levels: ['დამწყები', 'საშუალო', 'გამოცდილი'], notes: ['ბურთი ნელა მოდის, დრო არ იზღუდება', 'ბურთი ჩვეულებრივი სიჩქარით მოდის', 'გადაწყვეტილებისთვის 6 წამი გაქვს'], go: 'დაიწყე', on: 'გააგრძელე', best: 'საუკეთესო შედეგი', tag: ['სარისკოა', 'ესეც გამოდგება', 'საუკეთესო'], late: 'დრო ამოიწურა', better: 'უკეთესია', again: 'კიდევ ერთხელ', slow: 'ნელა', next: 'შემდეგი', res: 'შედეგი', over: 'თავიდან', share: 'გააზიარე', saved: 'სურათი შენახულია', learn: 'რაზე ივარჯიშო', talk: ['საფუძვლებით დაიწყე: სად დადგე და როდის დაელოდო ბურთს.', 'კარგად ხედავ კორტს. რამდენიმე გადაწყვეტილებაღა დარჩა დასახვეწი.', 'მწვრთნელივით კითხულობ თამაშს!'], book: 'ივარჯიშე ჩემთან', sit: 'სიტუაცია', key: ['შენ', 'პარტნიორი', 'მეტოქეები'], card: 'ჩემი შედეგი', dare: 'შენ სად დაარტყამდი?' }
  : { level: 'Difficulty', levels: ['Beginner', 'Intermediate', 'Advanced'], notes: ['The ball comes slowly, no time limit', 'The ball comes at normal speed', 'You have 6 seconds to decide'], go: 'Start', on: 'Continue', best: 'Best result', tag: ['Risky', 'This works too', 'Best'], late: 'Time is up', better: 'Better', again: 'Replay', slow: 'Slow motion', next: 'Next', res: 'Result', over: 'Start again', share: 'Share', saved: 'Picture saved', learn: 'What to work on', talk: ['Start with the basics: where to stand and when to wait for the ball.', 'You see the court well. A few decisions are left to polish.', 'You read the game like a coach!'], book: 'Train with me', sit: 'Situation', key: ['You', 'Partner', 'Opponents'], card: 'My result', dare: 'Where would you play?' };
const el = (tag, cls, text, attrs = {}) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; for (const k in attrs) e.setAttribute(k, attrs[k]); return e; };
const button = (cls, text, on, attrs) => { const b = el('button', cls, text, { type: 'button', ...attrs }); b.onclick = on; return b; };

export async function start(pane) {
  const data = await fetch(`/challenge-${root.lang}.json`).then(r => r.json()), items = data.items, MAX = items.length * 2;
  const ui = pane.querySelector('.pl'), over = pane.querySelector('.pl-t'), paper = pane.querySelector('.flat'), draw2 = flat(paper);
  let mem = {}; try { mem = JSON.parse(localStorage.getItem(KEY)) || {}; } catch {} const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch {} };
  let level = mem.level ?? 0, i = 0, res = [], phase = 'rest', slow = false, chosen = null, queue = [], t = 0, clock = 0;

  // --- the court
  const s = { men: PLAYS['two-net'].at.map(p => [...p]), ball: [0, .12, .6], lines: [], spots: [], busy: false, active: true, place(pr) { tags.forEach(b => { const [x, , z] = b.at, [a, c] = pr(x, .1, z); b.style.transform = `translate(${a}px,${c}px)`; }); } };
  let goals = s.men.map(p => [...p]), tags = [], raf = 0, last = 0, rest = 0;
  document.dispatchEvent(new CustomEvent('court:play', { detail: s })); window.courtPlay = s;
  const play = () => PLAYS[items[i].id], shown = () => root.classList.contains('live') && root.classList.contains('j3d'), rate = () => (slow ? .28 : phase === 'in' ? [.5, .85, .85][level] : .8);
  const poke = () => { rest = 0; s.poke?.(); if (!raf) { last = 0; raf = requestAnimationFrame(tick); } };
  const tick = now => {
    raf = 0; if (pane.hasAttribute('data-off')) return; const dt = Math.min(.05, (now - (last || now)) / 1000); last = now; step(dt); if (!shown()) draw2.draw(s);
    rest = s.busy ? 0 : rest + dt; if (rest < .6) raf = requestAnimationFrame(tick);
  };
  const step = dt => {
    const v = dt * rate(); let move = false;
    s.men.forEach((m, n) => { for (const a of [0, 1]) { const d = goals[n][a] - m[a]; if (Math.abs(d) > .01) { m[a] += still ? d : d * (1 - Math.exp(-v * 3)); move = true; } } });
    s.spots.forEach(p => { p.a += ((p.show ? 1 : 0) - p.a) * (1 - Math.exp(-dt * 9)); });
    if (phase === 'in' || phase === 'out') {
      const l = queue[0]; t += still ? 99 : v; l.k = Math.min(1, t / l.f.time); s.ball = l.f.at(t);
      if (l.k === 1) { queue.shift(); t = 0; if (queue.length) s.lines.push(queue[0]); else if (phase === 'in') ask(); else phase = 'rest'; }
    }
    s.busy = move || phase === 'in' || phase === 'out' || s.spots.some(p => Math.abs((p.show ? 1 : 0) - p.a) > .02);
  };
  const line = (stops, ours) => ({ f: fly(stops), k: 0, ours });
  const run = (p, list) => { phase = p; t = 0; queue = list; s.lines.push(list[0]); poke(); };
  const seat = o => { const p = play(); return items[i].move ? (o.spot.length > 1 ? [(o.to[0] ? o.to[0][0] : p.at[0][0]) / 2 + (o.to[1] ? o.to[1][0] : p.at[1][0]) / 2, ((o.to[0] || p.at[0])[1] + (o.to[1] || p.at[1])[1]) / 2] : o.to[o.spot[0]]) : o.spot; };
  const incoming = () => { const p = play(); s.men = p.at.map(m => [...m]); goals = p.at.map((m, n) => [...(p.walk?.[n] || m)]); s.lines = []; run('in', [line(p.in, !!items[i].move)]); };
  const answer = id => { const p = play(), o = p.opt[id], from = p.at.map((m, n) => p.walk?.[n] || m), order = o.first === 'theirs' || !o.ours ? ['theirs', 'ours'] : ['ours', 'theirs']; if (phase === 'rest' && chosen) s.men = from.map(m => [...m]); s.lines = [Object.assign(line(p.in, !!items[i].move), { k: 1, dim: true })]; goals = from.map((m, n) => [...(o.to[n] || m)]); s.spots.forEach(x => { x.show = x.id === id; x.on = x.id === id; }); run('out', order.filter(k => o[k]).map(k => line(o[k], k === 'ours'))); };

  // --- the words
  const dots = () => { const d = el('ol', 'pl-d', null, { 'aria-hidden': 'true' }); items.forEach((_, n) => d.append(el('li', n < res.length ? 'p' + res[n].points : n === i ? 'now' : ''))); return d; };
  const letters = make => { over.replaceChildren(); tags = []; s.spots = []; if (!make) return; items[i].options.forEach((o, n) => { const [x, z] = seat(play().opt[o.id]), b = button('pl-m', LET[n], () => pick(o.id), { tabindex: -1, 'aria-hidden': 'true' }); b.at = [x, 0, z]; tags.push(b); over.append(b); s.spots.push({ id: o.id, x, z, a: 0, show: true, on: false }); }); };
  const swap = (...n) => { ui.replaceChildren(...n); if (!still) n.forEach((x, k) => x.animate?.([{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }], { duration: 320, delay: k * 50, easing: 'cubic-bezier(.22,.8,.26,1)', fill: 'backwards' })); };
  const ready = () => { const go = [...ui.querySelectorAll('.pl-o button')]; over.classList.toggle('on', phase === 'ask'); go.forEach(b => { b.disabled = phase === 'in'; }); };

  const home = () => {
    clearTimeout(clock); letters(false); phase = 'rest'; s.lines = []; const set = el('fieldset', 'pl-l'), note = el('p', 'pl-n', L.notes[level]); set.append(el('legend', '', L.level));
    L.levels.forEach((n, k) => { const l = el('label'), r = el('input', '', null, { type: 'radio', name: 'level' }); r.checked = k === level; r.onchange = () => { level = k; mem.level = k; keep(); note.textContent = L.notes[k]; }; l.append(r, el('span', '', n)); set.append(l); });
    const row = el('div', 'row'), at = mem.at; row.append(button('btn', L.go, () => begin()));
    if (at?.res?.length && at.res.length < items.length) row.append(button('pl-b', `${L.on} (${at.res.length}/${items.length})`, () => begin(at)));
    swap(set, note, row, ...(mem.best != null ? [el('p', 'pl-n', `${L.best}: ${mem.best}/${MAX}`)] : [])); poke();
  };
  const begin = at => { res = at ? at.res.slice() : []; if (at) level = at.level; i = res.length; if (innerWidth <= 860) scrollTo({ top: over.getBoundingClientRect().top + scrollY + 6, behavior: still ? 'auto' : 'smooth' }); window.gtag?.('event', 'challenge_start', { level }); question(); };
  const question = () => {
    chosen = null; const it = items[i], h = el('h4', '', it.text, { tabindex: -1 }), o = el('div', 'pl-o');
    it.options.forEach((x, n) => { const b = button('', null, () => pick(x.id), { 'data-id': x.id }); b.append(el('b', '', LET[n]), el('span', '', x.label)); o.append(b); });
    const top = el('div', 'pl-h'); top.append(el('p', '', `${L.sit} ${i + 1}/${items.length}`), dots()); swap(top, h, o); h.focus({ preventScroll: true }); letters(false); incoming(); ready();
  };
  const ask = () => {
    phase = 'ask'; letters(true); ready();
    if (level === 2) { const bar = el('i', 'pl-c', null, { 'aria-hidden': 'true' }); ui.querySelector('.pl-h').append(bar); clearTimeout(clock); clock = setTimeout(() => phase === 'ask' && !chosen && pick(null), 6000); }
  };
  const best = () => items[i].options.reduce((a, b) => b.points > a.points ? b : a);
  const pick = id => {
    if (phase === 'in') return; const it = items[i], o = it.options.find(x => x.id === id), top = best();
    if (chosen) { if (id) { explain(o); answer(id); } return; }
    clearTimeout(clock); ui.querySelector('.pl-c')?.remove(); chosen = id || 'late'; res.push({ id: it.id, points: o ? o.points : 0 }); mem.at = { level, res }; keep(); over.classList.remove('on');
    ui.querySelector('.pl-d').replaceWith(dots()); ui.querySelector('h4').remove();
    ui.querySelectorAll('.pl-o button').forEach(b => { const x = it.options.find(x => x.id === b.dataset.id); b.disabled = false; b.classList.add('p' + x.points); b.append(el('small', '', L.tag[x.points])); });
    const w = el('div', 'pl-w', null, { role: 'status' }), row = el('div', 'row pl-r');
    const sl = button('pl-b', L.slow, () => { slow = !slow; sl.setAttribute('aria-pressed', slow); if (phase === 'rest') answer(cur); poke(); }, { 'aria-pressed': slow });
    row.append(button('btn', i + 1 < items.length ? L.next : L.res, () => { slow = false; i++; i < items.length ? question() : finish(); }), button('pl-b', L.again, () => answer(cur)), sl);
    ui.append(w, row); explain(o || top, !o); answer((o || top).id); if (!still) for (const x of [w, row]) x.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.22,.8,.26,1)' });
    row.firstChild.focus({ preventScroll: true }); window.gtag?.('event', 'challenge_answer', { item: it.id, points: o ? o.points : 0 });
  };
  let cur = null;
  const explain = (o, late) => { cur = o.id; const w = ui.querySelector('.pl-w'), top = best(); w.replaceChildren(el('p', '', (late ? `${L.late}. ${L.better}: ${o.label}. ` : '') + o.text)); if (!late && o !== top && o.points === 0) w.append(el('p', 'pl-n', `${L.better}: ${top.label}`)); ui.querySelectorAll('.pl-o button').forEach(b => b.setAttribute('aria-pressed', b.dataset.id === o.id)); };

  const finish = () => {
    letters(false); s.lines = []; poke(); const sum = res.reduce((a, r) => a + r.points, 0), band = sum >= MAX - 2 ? 2 : sum >= MAX / 2 ? 1 : 0; mem.best = Math.max(mem.best ?? 0, sum); delete mem.at; keep();
    const h = el('h4', 'pl-s', null, { tabindex: -1 }); h.append(el('b', '', sum), ` / ${MAX}`); const list = el('ul', 'pl-g'), weak = res.map((r, n) => [r.points, items[n]]).filter(([p]) => p < 2).sort((a, b) => a[0] - b[0]).slice(0, 3);
    weak.forEach(([, it]) => { const li = el('li'), a = el('a', '', it.topic, { href: it.href }); li.append(a); list.append(li); });
    const said = el('span', 'sr', '', { role: 'status' }), row = el('div', 'row pl-r'), book = el('a', 'btn', L.book, { href: data.book }), sh = button('pl-b', L.share, async () => { const r = await card(sum, band); if (r) sh.textContent = said.textContent = r; });
    row.append(book, sh, button('pl-b', L.over, home), said); swap(h, el('p', '', L.talk[band]), ...(weak.length ? [el('p', 'pl-n', L.learn), list] : []), row); h.focus({ preventScroll: true }); window.gtag?.('event', 'challenge_done', { score: sum, level });
  };
  // the picture to share: drawn here, nothing is sent anywhere
  const card = async (sum, band) => {
    const c = document.createElement('canvas'), g = c.getContext('2d'), F = (w, z) => `${w} ${z}px Archivo,"Noto Sans Georgian",sans-serif`; c.width = 1080; c.height = 1350; await Promise.all([document.fonts.load(F(900, 80), 'ა8'), document.fonts.load(F(700, 40), 'ა8')]);
    const poly = (f, ...p) => { g.fillStyle = f; g.beginPath(); p.forEach(q => g.lineTo(...q)); g.fill(); }; g.fillStyle = '#172554'; g.fillRect(0, 0, 1080, 1350); poly('#3455F5', [0, 300], [1080, 120], [1080, 930], [0, 1110]); poly('#2A44D6', [0, 300], [330, 245], [150, 1085], [0, 1110]);
    g.save(); g.globalAlpha = .13; g.translate(520, 80); g.scale(9.5, 9.5); g.strokeStyle = '#fff'; g.lineWidth = 10; g.stroke(new Path2D('M72 20H20V80H80V50H52')); g.restore();
    const text = (t, x, y, z, col = '#F5F5EF', w = 900, max = 940) => { g.fillStyle = col; let k = z; do { g.font = F(w, k); k -= 2; } while (g.measureText(t).width > max && k > 20); g.fillText(t, x, y); };
    text('PADEL WITH GIVIKO', 70, 120, 40, '#DDFB42', 800); text(L.card, 70, 210, 62); text(String(sum), 60, 760, 470, '#DDFB42'); const w = g.measureText(String(sum)).width; text('/ ' + MAX, 90 + w, 760, 170, '#F5F5EF', 900, 940 - w);
    text(L.levels[level], 74, 880, 48, '#F5F5EF', 700); res.forEach((r, n) => { g.beginPath(); g.arc(100 + n * 74, 985, 25, 0, 7); g.fillStyle = r.points === 2 ? '#DDFB42' : r.points ? '#F5F5EF' : 'rgba(13,23,56,.6)'; g.fill(); });
    text(L.dare, 70, 1210, 76); text(location.host + (ka ? '' : '/en'), 70, 1280, 36, '#C9D0E4', 600);
    const file = await new Promise(r => c.toBlob(b => r(new File([b], 'padel-challenge.png', { type: 'image/png' })), 'image/png')), url = location.origin + location.pathname + '#play';
    if (navigator.canShare?.({ files: [file] }) && matchMedia('(pointer:coarse)').matches) { try { await navigator.share({ files: [file], text: `${L.card}: ${sum}/${MAX}. ${L.dare} ${url}` }); } catch {} return ''; }
    const a = el('a', '', '', { href: URL.createObjectURL(file), download: file.name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); return L.saved;
  };

  const key = pane.querySelector('.key'); L.key.forEach((x, n) => { key.children[n].textContent = x; });
  addEventListener('resize', poke); document.addEventListener('court:tab', () => { if (!pane.hasAttribute('data-off')) poke(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { last = 0; } });
  new MutationObserver(poke).observe(root, { attributeFilter: ['class'] });
  // phones: the floating buttons step aside while a situation is on screen
  new IntersectionObserver(es => root.classList.toggle('duel-on', es.at(-1).isIntersecting)).observe(ui);
  home();
}
