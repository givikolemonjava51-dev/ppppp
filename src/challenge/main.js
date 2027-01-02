// "Where would you play?": the fourth tab of the Padel Lab. Fetched only when the tab is opened; words come from /challenge-ka.json or -en.json.
// This file keeps the state of the court (players, ball, lines, targets). Whoever draws reads it: the 3D court if it is running, otherwise flat.js
import { PLAYS, fly } from './plays.js';
import { flat } from './flat.js';
import { goal } from '../find.js';

const root = document.documentElement, ka = root.lang === 'ka', still = matchMedia('(prefers-reduced-motion:reduce)').matches, KEY = 'challenge', LET = 'ABC';
const L = ka ? { rule: 'მთავარი პრინციპი', top: 'საუკეთესო გადაწყვეტილება', alt: 'დააჭირე სხვა პასუხსაც და ნახე, რა მოხდებოდა', read: 'წაიკითხე', other: 'სხვა სიტუაცია', pickS: 'აირჩიე სიტუაცია', freeN: 'ქულების გარეშე. მოსინჯე ყველა გადაწყვეტილება და ნახე, საით წავა ბურთი', back: 'უკან', of: (a, n) => `${n} სიტუაციიდან ${a}`, strong: 'ძლიერი მხარე', weak: 'გასაუმჯობესებელი', tip: 'გივიკოს რჩევა', goal: 'ამაზე მინდა ვივარჯიშო', fair: 'ეს ტაქტიკური ცოდნის მოკლე შემოწმებაა და არა თამაშის დონის ოფიციალური შეფასება.', level: 'სირთულე', levels: ['დამწყები', 'საშუალო', 'გამოცდილი'], notes: ['ბურთი ნელა მოდის, დრო არ იზღუდება', 'ბურთი ჩვეულებრივი სიჩქარით მოდის', 'გადაწყვეტილებისთვის 6 წამი გაქვს'], go: 'დაიწყე', on: 'გააგრძელე', best: 'საუკეთესო შედეგი', tag: ['სარისკოა', 'ესეც გამოდგება', 'საუკეთესო'], late: 'დრო ამოიწურა', better: 'უკეთესია', again: 'კიდევ ერთხელ', slow: 'ნელა', next: 'შემდეგი', res: 'შედეგი', over: 'თავიდან', share: 'გააზიარე', saved: 'სურათი შენახულია', learn: 'რაზე ივარჯიშო', talk: ['საფუძვლებით დაიწყე: სად დადგე და როდის დაელოდო ბურთს.', 'კარგად ხედავ კორტს. რამდენიმე გადაწყვეტილებაღა დარჩა დასახვეწი.', 'მწვრთნელივით კითხულობ თამაშს!'], book: 'ივარჯიშე ჩემთან', sit: 'სიტუაცია', key: ['შენ', 'პარტნიორი', 'მეტოქეები'], card: 'ჩემი შედეგი', dare: 'შენ სად დაარტყამდი?' }
  : { rule: 'The principle', top: 'Best decisions', alt: 'Tap another answer too and see what would happen', read: 'Read', other: 'Another situation', pickS: 'Choose a situation', freeN: 'No points. Try every decision and see where the ball goes', back: 'Back', of: (a, n) => `${a} of ${n} situations`, strong: 'Your strength', weak: 'To improve', tip: "Giviko's advice", goal: 'I want to work on this', fair: 'This is a short check of tactical knowledge, not an official playing level.', level: 'Difficulty', levels: ['Beginner', 'Intermediate', 'Advanced'], notes: ['The ball comes slowly, no time limit', 'The ball comes at normal speed', 'You have 6 seconds to decide'], go: 'Start', on: 'Continue', best: 'Best result', tag: ['Risky', 'This works too', 'Best'], late: 'Time is up', better: 'Better', again: 'Replay', slow: 'Slow motion', next: 'Next', res: 'Result', over: 'Start again', share: 'Share', saved: 'Picture saved', learn: 'What to work on', talk: ['Start with the basics: where to stand and when to wait for the ball.', 'You see the court well. A few decisions are left to polish.', 'You read the game like a coach!'], book: 'Train with me', sit: 'Situation', key: ['You', 'Partner', 'Opponents'], card: 'My result', dare: 'Where would you play?' };
const el = (tag, cls, text, attrs = {}) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; for (const k in attrs) e.setAttribute(k, attrs[k]); return e; };
const button = (cls, text, on, attrs) => { const b = el('button', cls, text, { type: 'button', ...attrs }); b.onclick = on; return b; };

export async function start(pane) {
  const data = await fetch(`/challenge-${root.lang}.json`).then(r => r.json()), items = data.items, MAX = items.length * 2;
  const ui = pane.querySelector('.pl'), over = pane.querySelector('.pl-t'), paper = pane.querySelector('.flat'), draw2 = flat(paper);
  let mem = {}; try { mem = JSON.parse(localStorage.getItem(KEY)) || {}; } catch {} const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch {} };
  let level = mem.level ?? 0, i = 0, res = [], phase = 'rest', slow = false, chosen = null, queue = [], t = 0, clock = 0, free = false;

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
    free = false; row.append(button('pl-b', data.free, shelf));
    swap(set, note, row, ...(mem.best != null ? [el('p', 'pl-n', `${L.best}: ${mem.best}/${MAX}`)] : [])); poke();
  };
  // the court without points: any situation, every decision, as often as one likes
  const shelf = () => {
    free = true; clearTimeout(clock); letters(false); phase = 'rest'; s.lines = []; const o = el('div', 'pl-o pl-i'), h = el('h4', '', L.pickS, { tabindex: -1 });
    items.forEach((it, n) => { const b = button('', null, () => { i = n; up(); question(); }); b.append(el('b', '', n + 1), el('span', '', it.topic)); o.append(b); });
    const row = el('div', 'row'); row.append(button('pl-b', L.back, home)); swap(h, el('p', 'pl-n', L.freeN), o, row); h.focus({ preventScroll: true }); poke(); window.gtag?.('event', 'court_simulator');
  };
  const up = () => { if (innerWidth <= 860) scrollTo({ top: over.getBoundingClientRect().top + scrollY + 6, behavior: still ? 'auto' : 'smooth' }); };
  const link = (href, text) => { const a = el('a', '', text, { href }); a.addEventListener('click', () => { try { sessionStorage.setItem('lab', '1'); } catch {} }); return a; };
  const begin = at => { res = at ? at.res.slice() : []; if (at) level = at.level; i = res.length; up(); window.gtag?.('event', 'challenge_start', { level }); question(); };
  const question = () => {
    chosen = null; const it = items[i], h = el('h4', '', it.text, { tabindex: -1 }), o = el('div', 'pl-o');
    it.options.forEach((x, n) => { const b = button('', null, () => pick(x.id), { 'data-id': x.id }); b.append(el('b', '', LET[n]), el('span', '', x.label)); o.append(b); });
    const top = el('div', 'pl-h'); top.append(el('p', '', free ? it.topic : `${L.sit} ${i + 1}/${items.length}`), free ? '' : dots()); swap(top, h, o); h.focus({ preventScroll: true }); letters(false); incoming(); ready();
  };
  const ask = () => {
    phase = 'ask'; letters(true); ready();
    if (level === 2 && !free) { const bar = el('i', 'pl-c', null, { 'aria-hidden': 'true' }); ui.querySelector('.pl-h').append(bar); clearTimeout(clock); clock = setTimeout(() => phase === 'ask' && !chosen && pick(null), 6000); }
  };
  const best = () => items[i].options.reduce((a, b) => b.points > a.points ? b : a);
  const pick = id => {
    if (phase === 'in') return; const it = items[i], o = it.options.find(x => x.id === id), top = best();
    if (chosen) { if (id) { explain(o); answer(id); } return; }
    clearTimeout(clock); ui.querySelector('.pl-c')?.remove(); chosen = id || 'late'; if (!free) { res.push({ id: it.id, points: o ? o.points : 0 }); mem.at = { level, res }; keep(); } over.classList.remove('on');
    ui.querySelector('.pl-d')?.replaceWith(dots()); ui.querySelector('h4').remove();
    ui.querySelectorAll('.pl-o button').forEach(b => { const x = it.options.find(x => x.id === b.dataset.id); b.disabled = false; b.classList.add('p' + x.points); b.append(el('small', '', L.tag[x.points])); });
    const w = el('div', 'pl-w', null, { role: 'status' }), row = el('div', 'row pl-r');
    const sl = button('pl-b', L.slow, () => { slow = !slow; sl.setAttribute('aria-pressed', slow); if (phase === 'rest') answer(cur); poke(); }, { 'aria-pressed': slow });
    row.append(button('btn', free ? L.other : i + 1 < items.length ? L.next : L.res, () => { slow = false; if (free) return shelf(); i++; i < items.length ? question() : finish(); }), button('pl-b', L.again, () => answer(cur)), sl);
    ui.append(w, row); explain(o || top, !o); answer((o || top).id); if (!still) for (const x of [w, row]) x.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.22,.8,.26,1)' });
    row.firstChild.focus({ preventScroll: true }); window.gtag?.('event', 'challenge_answer', { item: it.id, points: o ? o.points : 0 });
  };
  let cur = null;
  const explain = (o, late) => { cur = o.id; const w = ui.querySelector('.pl-w'), top = best(); w.replaceChildren(el('p', '', (late ? `${L.late}. ${L.better}: ${o.label}. ` : '') + o.text)); const it = items[i]; if (!late && o !== top && o.points === 0) w.append(el('p', 'pl-n', `${L.better}: ${top.label}`));
    if (it.rule) { const r = el('p', 'pl-k'); r.append(el('small', '', L.rule), it.rule); w.append(r); }
    if (o.points === 0 && it.read) { const r = el('p', 'pl-n pl-g'); r.append(link(it.href, `${L.read}: ${it.read}`)); w.append(r); } else if (i === 0 || free) w.append(el('p', 'pl-n', L.alt)); ui.querySelectorAll('.pl-o button').forEach(b => b.setAttribute('aria-pressed', b.dataset.id === o.id)); };

  // what the answers say. A skill is named only when at least two situations tested it, and always as a count, never a percentage
  const read = () => { const seen = data.skills.map(k => { const l = res.filter(r => items.find(x => x.id === r.id)?.skills.includes(k.id)); return { ...k, n: l.length, best: l.filter(r => r.points === 2).length, avg: l.reduce((a, r) => a + r.points, 0) / (l.length || 1) }; }).filter(k => k.n > 1).sort((a, b) => b.avg - a.avg || b.n - a.n), top = seen[0], low = seen.at(-1); return { strong: top?.avg >= 1.3 && top, weak: low?.avg < 1.7 && low !== top && low }; };
  const finish = back => {
    letters(false); s.lines = []; poke(); const sum = res.reduce((a, r) => a + r.points, 0), band = sum >= MAX - 2 ? 2 : sum >= MAX / 2 ? 1 : 0; mem.best = Math.max(mem.best ?? 0, sum); delete mem.at; mem.end = { level, res }; keep();
    const { strong, weak } = read(), h = el('h4', 'pl-s', null, { tabindex: -1 }); h.append(el('b', '', sum), ` / ${MAX}`);
    const facts = el('dl', 'pl-f'); [[L.top, L.of(res.filter(r => r.points === 2).length, res.length)], strong && [L.strong, strong.title, L.of(strong.best, strong.n)], weak && [L.weak, weak.title, L.of(weak.best, weak.n)]].filter(Boolean).forEach(([a, b, c]) => { const r = el('div'), v = el('dd', '', b); if (c) v.append(el('small', '', c)); r.append(el('dt', '', a), v); facts.append(r); });
    const tip = el('div', 'pl-t2'); if (weak) { tip.append(el('b', '', L.tip), el('p', '', weak.advice)); if (weak.read) { const r = el('p', 'pl-g'); r.append(link(weak.href, `${L.read}: ${weak.read}`)); tip.append(r); } }
    const said = el('span', 'sr', '', { role: 'status' }), row = el('div', 'row pl-r'), book = el('a', 'btn', weak ? L.goal + ' ↗' : L.book, { href: data.book }), sh = button('pl-b', L.share, async () => { const r = await card(sum, band); if (r) sh.textContent = said.textContent = r; });
    // the goal goes along to booking as a note that can be taken off. The training and the price stay as they were
    if (weak) book.dataset.goal = weak.title;
    book.addEventListener('click', () => { if (weak) goal.set(weak.title); window.gtag?.('event', 'challenge_goal', { skill: weak?.id }); }, true);
    row.append(book, sh, button('pl-b', L.over, home), said); swap(h, el('p', '', L.talk[band]), facts, ...(weak ? [tip] : []), row, el('p', 'pl-n', L.fair)); if (!back) h.focus({ preventScroll: true }); if (!back) window.gtag?.('event', 'challenge_done', { score: sum, level });
  };
  // the picture to share: drawn here, nothing is sent anywhere
  const card = async (sum, band) => {
    const c = document.createElement('canvas'), g = c.getContext('2d'), F = (w, z) => `${w} ${z}px "PWG Display",sans-serif`; c.width = 1080; c.height = 1350; await Promise.all([document.fonts.load(F(900, 80), 'ა8'), document.fonts.load(F(700, 40), 'ა8')]);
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
  // back from an article: go on from the same place, or to the same result
  let back = false; try { back = sessionStorage.getItem('lab') === '1'; sessionStorage.removeItem('lab'); } catch {}
  if (back && mem.at?.res?.length) { begin(mem.at); } else if (back && mem.end?.res?.length === items.length) { level = mem.end.level; res = mem.end.res.slice(); i = items.length - 1; finish(true); } else home();
}
