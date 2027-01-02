// The booking page. One state, three steps. The state lives in the address, so back, refresh, a shared link and the other language all keep it.
import { shape, watch, watchFrame } from './cards.js';
import { calendar, say } from './calendar.js';
import { roll, share, put } from './micro.js';
import { compose, dayName } from './say.js';
import { wants, keepChoice, remember, goal } from './find.js';
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const bk = $('.bk'); if (!bk) return;
  const X = JSON.parse(bk.dataset.bk), form = $('.bk-c'), sum = $('.bk-s'), bar = $('.bk-bar'), h1 = $('.bk-h h1'), lang = $('.lang'), langBase = lang.getAttribute('href'), phone = document.body.dataset.wa;
  const TIME = { day: 'day', evening: 'eve' }, PLAYERS = { individual: '1', pairs: '2' }, ids = $$('.bk-1 .bc').map(c => c.dataset.p);
  const S = { program: null, what: 'single', when: 'day', fmt: 'month', kid: $('[name=kid]').value, days: [], step: 1, slot: null, flex: false };
  let own = '', E = null; // own = the size of the visitor's own group, kept while they look at the monthly one. E = the preferred time while it is being edited in the summary; S changes only on Save
  const has = (n, v) => $$(`[name=${n}]`, form).some(i => i.value === v), track = (n, d) => window.gtag?.('event', n, d);

  // address <-> state. Same words as the price page: what, players, time, group
  const read = q => {
    const p = new URLSearchParams(q), what = p.get('what'), players = p.get('players'), group = p.get('group');
    let prog = p.get('program');
    if (!ids.includes(prog)) prog = what === 'month' ? (group || '').split('-')[0] : players === '1' ? 'individual' : players === '2' ? 'pairs' : players ? 'group' : null;
    if (!ids.includes(prog)) prog = null;
    S.program = prog;
    if (what === 'single' || what === 'pack') S.what = what;
    if (TIME[p.get('time')]) S.when = TIME[p.get('time')];
    if (prog === 'group') S.fmt = what !== 'month' && has('fmt', players) ? own = players : 'month';
    if (prog === 'kids' && has('kid', group)) S.kid = group;
    S.days = (p.get('days') || '').split('.').filter(d => /^[1-7]$/.test(d));
    const dt = p.get('date'), at = p.get('at'); S.slot = /^\d{4}-\d\d-\d\d$/.test(dt || '') && /^\d\d:00$/.test(at || '') && !monthly() ? { date: dt, at } : null; if (S.slot) S.when = at >= X.evening ? 'eve' : 'day';
    const n = +p.get('step');
    S.step = !prog ? 1 : n >= 1 && n <= 3 ? n : what ? 3 : 2;
  };
  const monthly = () => S.program === 'kids' || (S.program === 'group' && S.fmt === 'month');
  const players = () => PLAYERS[S.program] || S.fmt;
  const key = (what = S.what) => S.program === 'kids' ? 'month-' + S.kid : monthly() ? Object.keys(X.deals).find(k => k.startsWith('month-group')) : `${what}-${players()}-${S.when}`;
  const priceQuery = () => monthly() ? { what: 'month', group: key().slice(6) } : { what: S.what, players: players(), time: S.when === 'eve' ? 'evening' : 'day' };
  const query = (step = S.step) => S.program ? new URLSearchParams({ program: S.program, ...priceQuery(), ...(S.slot && !monthly() ? { date: S.slot.date, at: S.slot.at } : S.days.length && { days: S.days.join('.') }), step }).toString() : '';
  const save = push => {
    const q = query(), url = location.pathname + (q ? '?' + q : '');
    history[push ? 'pushState' : 'replaceState']({ bk: 1 }, '', url); lang.href = langBase + (q ? '?' + q : '');
    try { if (q) { sessionStorage.setItem('bk', q); keepChoice(new URLSearchParams(priceQuery()).toString()); remember(q); } } catch {}
  };

  const el = (tag, text, c) => { const e = document.createElement(tag); if (text) e.textContent = text; if (c) e.className = c; return e; };
  const card = () => $(`.bc[data-p="${S.program}"]`);
  // free hours, if the club's calendar answers. A chosen hour is only a wish until I confirm it
  const slot = () => cal.live && !monthly() ? S.slot : null;
  const cal = calendar($('.cal'), { evening: X.evening, picked: () => (E || S).slot, price: w => X.deals[`${S.what}-${players()}-${w}`].n + ' ₾', pick: (s, w) => { if (E) { E.slot = s; E.when = w; return show(); } S.slot = s; S.when = w; S.flex = false; $('.cal-x').hidden = true; save(); draw(true); track('booking_slot', { on: !!s }); } });
  const check = async fresh => { if (!S.program || monthly()) return true; await cal.load(fresh); const lost = S.slot && cal.live && !cal.has(S.slot); if (lost) S.slot = null; $('.cal-x').hidden = !lost; $('.cal-x').textContent = lost ? X.gone : ''; if (lost) { S.step = 2; save(); } draw(); if (lost) $('.cal').scrollIntoView({ block: 'center', behavior: 'instant' }); return !lost; };
  // the days are one row that opens
  const dx = $('.bk-dx'), unfold = on => { dx.setAttribute('aria-expanded', on); $('.bk-d').classList.toggle('open', on); $('.bk-dd').inert = !on; }; dx.onclick = () => unfold(dx.getAttribute('aria-expanded') !== 'true');
  const draw = change => {
    bk.dataset.step = S.step;
    { const h = X.heads[S.step][0], w = h.replace(/\.$/, '').split(' '), nb = document.createElement('span'), dt = document.createElement('i'); nb.className = 'nb'; dt.className = 'dt'; dt.setAttribute('aria-hidden', 'true'); nb.append(w.pop(), dt); h1.replaceChildren(w.join(' ') + ' ', nb); } $('.bk-h .lead').textContent = X.heads[S.step][1];
    $$('.bk-n button').forEach((b, i) => { b.disabled = i > 0 && !S.program; b.toggleAttribute('data-done', i + 1 < S.step); i + 1 === S.step ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current'); });
    $('.bk-1').hidden = S.step !== 1; $('.bk-2').hidden = S.step === 1; $('.bk-q').hidden = S.step !== 1; form.hidden = S.step !== 2;
    $$('.bk-1 .bc').forEach(c => c.classList.toggle('on', c.dataset.p === S.program));
    if (!S.program) { bar.hidden = true; return; }
    const o = X.deals[key()], pic = card().dataset.ph, title = S.program === 'group' ? (monthly() ? X.monthly : X.own) : $('.bc-t', card()).textContent;
    // step 2: only what belongs to this training
    const on = { fmt: S.program === 'group', kid: S.program === 'kids', what: !monthly(), when: !monthly(), cal: cal.live && !monthly(), days: !cal.live || monthly() || S.flex };
    $$('fieldset[data-f]', form).forEach(f => { f.hidden = f.disabled = !on[f.dataset.f]; });
    // the monthly group and a group of your own are two products: only the cards of the chosen one are here, and a button leads to the other
    $$('[name=fmt]', form).forEach(i => { i.closest('.pk').hidden = (i.value === 'month') !== monthly(); }); $$('[data-to]', form).forEach(b => { b.hidden = (b.dataset.to === 'month') === monthly(); });
    for (const n of ['what', 'when', 'fmt', 'kid']) $$(`[name=${n}]`, form).forEach(i => { i.checked = i.value === S[n]; });
    $$('[name=days]', form).forEach(i => { i.checked = S.days.includes(i.value); });
    if (!monthly()) $$('[name=what]', form).forEach(i => {
      const d = X.deals[key(i.value)], c = i.nextElementSibling, m = d.money, sv = m.find(x => x[2]), P = +players(), who = X.people[P], tag = $('.pk-m>span:last-child', c);
      if (c.dataset.n !== String(P)) { c.dataset.n = P; $('.pk-n', c).innerHTML = who.men; $('.pk-n', c).append(el('span', who.who)); }
      roll($('b', c), d.n + ' ₾'); $('.pk-p small', c).textContent = who.unit;
      $('em', c).textContent = P > 1 ? X.each.replace('{x}', m[0][1]) : i.value === 'pack' ? X.lesson.replace('{x}', m[0][1]) : '';
      tag.hidden = !sv; tag.className = 'sv'; tag.textContent = sv ? X.save.replace('{x}', sv[1]) : '';
    });
    $('small', dx).textContent = S.days.length ? S.days.map(d => $(`[name=days][value="${d}"]+span`).textContent).join(', ') : dx.dataset.none; dx.classList.toggle('has', S.days.length > 0); if (S.flex) unfold(true);
    if (on.cal && !E) { const pk = S.what === 'pack'; $('.cal legend').textContent = pk ? X.pickFirst : X.pickOne; $('.cal .hint').textContent = pk ? X.notePack : X.noteOne; $('.cal-o').hidden = S.flex; cal.draw(); }
    const art = $('.who,.bc-ph img', card()).getAttribute('src'), th = $('.bk-th'); th.dataset.p = S.program;
    for (const [im, v] of [[$('.bk-p img'), art], [$('.bk-i img'), pic]]) if (im.getAttribute('src') !== v) im.src = v;
    $('.bk-p b').textContent = $('h2', sum).textContent = title;
    // the summary
    const sl = slot(), pk = S.what === 'pack', P = monthly() ? 0 : +players();
    if (sl && S.step === 3) $('.bk-h .lead').textContent = X.free;
    $('.bk-l', sum).replaceChildren(...o.facts.filter(f => f[2] !== 't').map(([k, v]) => { const d = el('div'); d.append(el('dt', k), el('dd', v)); return d; }));
    $('.wh-r b', sum).textContent = wish(); $('.wh', sum).classList.toggle('has', !!sl || S.days.length > 0);
    const g = goal.get(), gl = $('.gl', sum); gl.hidden = !g || S.step !== 3; $('b', gl).textContent = g;
    $('.bk-tt>span', sum).textContent = o.total; roll($('.bk-tt b', sum), o.n + ' ₾');
    // shared by several players: what each one pays, beside one figure per player. A monthly price is already for one person and is never divided
    const split = P > 1 ? o.money.filter(m => !m[2]) : [], sp = $('.sp', sum); sp.hidden = !split.length;
    if (split.length) { const m = el('span', '', 'sp-m'); m.innerHTML = X.people[P].men; sp.replaceChildren(m, ...split.map(([a, b]) => { const d = el('p'); d.append(el('b', b), el('span', a)); return d; })); }
    $('.bk-m dl', sum).replaceChildren(...o.money.filter(m => m[2] || !split.length).map(([a, b, s]) => { const d = el('div', '', s ? 'sv' : ''); d.append(el('dt', a), el('dd', b)); return d; }));
    const href = `https://wa.me/${phone}?text=${encodeURIComponent(compose(o.m, { days: sl ? [] : S.days, slot: sl ? (pk ? X.slot1 : X.slot).replace('{t}', say(sl.date, sl.at)) : '', goal: g }))}`;
    $$('.bk-w').forEach(a => { a.href = href; a.hidden = S.step !== 3; });
    $$('.btn[data-go="3"]').forEach(b => { b.hidden = S.step !== 2; });
    $('.bk-x', sum).hidden = $('.bk-o', sum).hidden = $('.bk-k', sum).hidden = S.step !== 3;
    $('.wh', sum).hidden = S.step !== 3 && !S.days.length && !sl;
    if (S.step !== 3 && E) edit(false);
    roll($('b', bar), o.n + ' ₾'); $('small', bar).textContent = monthly() ? X.monthFee : X.sum; $('p>span', bar).textContent = S.step === 3 ? '' : monthly() ? o.total : +o.players > 1 ? X.each.replace('{x}', o.money[0][1]) : o.pack;
    bar.hidden = S.step === 1 || (S.step === 3 && seen);
    if (change) for (const x of [$('.bk-m', sum), bar]) { x.classList.remove('go'); void x.offsetWidth; x.classList.add('go'); }
  };
  // what the visitor would like, in one line: "Tuesday · evening". A wish, never an appointment
  const wish = (x = S) => { const sl = cal.live && !monthly() ? x.slot : null; if (sl) return `${S.what === 'pack' ? X.first + ': ' : ''}${say(sl.date, sl.at)}`; return [x.days.map(d => dayName(d, X.ka)).join(', ') || X.unsure, monthly() ? '' : X.part[x.when]].filter(Boolean).join(' · '); };
  // the preferred time is changed right here in the summary. Nothing else of the choice is touched, and nothing changes before Save
  const wh = $('.wh', sum), home = $('.cal').nextSibling, show = () => {
    const live = cal.live && !monthly() && !E.flex; $('.wh-d', wh).hidden = live; $('.wh-t', wh).hidden = live || monthly(); $('.wh-c', wh).hidden = !live;
    $$('[name=wd]', wh).forEach(i => { i.checked = E.days.includes(i.value); }); $('[name=wn]', wh).checked = !E.days.length; $$('[name=ww]', wh).forEach(i => { i.checked = i.value === E.when; });
    const was = X.deals[key()].n, now = monthly() ? was : X.deals[`${S.what}-${players()}-${E.when}`].n, p = $('.wh-p', wh); p.classList.toggle('new', was !== now); p.replaceChildren(...was === now ? [X.priceSame] : [X.priceNew + ': ', el('s', was + ' ₾'), el('b', now + ' ₾')]);
  };
  const edit = on => {
    const b = $('.wh-b', wh), box = $('.cal'); wh.classList.toggle('open', on); b.setAttribute('aria-expanded', on); $('.wh-x', wh).inert = !on;
    if (on) { E = { days: [...S.days], when: S.when, slot: S.slot, flex: S.flex }; if (cal.live && !monthly()) { $('.wh-c', wh).append(box); box.hidden = box.disabled = false; cal.draw(); } show(); }
    else { E = null; if (wh.contains(box)) { home.before(box); } }
  };
  $('.wh-b', wh).onclick = () => { const on = !E; edit(on); if (on) $('.wh-x input:not([hidden])', wh)?.focus({ preventScroll: true }); };
  $('.wh-q', wh).onclick = () => { edit(false); $('.wh-b', wh).focus({ preventScroll: true }); };
  $('.wh-s', wh).onclick = () => { const { days, when, slot: sl, flex } = E; Object.assign(S, { days, when, slot: flex ? null : sl, flex }); edit(false); save(); draw(true); wh.classList.add('done'); setTimeout(() => wh.classList.remove('done'), 900); $('.wh-b', wh).focus({ preventScroll: true }); track('booking_time', { days: days.length, when }); };
  wh.onchange = e => { const { name, value, checked } = e.target; if (name === 'wd') E.days = $$('[name=wd]:checked', wh).map(i => i.value); else if (name === 'wn') E.days = []; else if (name === 'ww') E.when = value; else return; if (name === 'wn' && !checked) return void (e.target.checked = true); show(); };
  wh.onkeydown = e => { if (e.key === 'Escape' && E) { e.stopPropagation(); $('.wh-q', wh).click(); } };
  $('.gl button', sum).onclick = () => { goal.set(''); draw(); $('.wh-b', wh).focus({ preventScroll: true }); };
  // the other kind of group, only when asked for. The size of the own group and the days come along
  $$('[data-to]', form).forEach(b => { b.onclick = () => { S.fmt = b.dataset.to === 'month' ? 'month' : own || $$('[name=fmt]', form).find(i => i.value !== 'month').value; save(); check(); draw(true); $('[name=fmt]:checked', form).focus({ preventScroll: true }); track('price_pick', { fmt: S.fmt }); }; });

  // step 3: the strip steps aside while the real button is on screen
  let seen = false; new IntersectionObserver(es => { seen = es.at(-1).isIntersecting; if (S.step === 3) bar.hidden = seen; }).observe($('.bk-a', sum));

  const still = matchMedia('(prefers-reduced-motion:reduce)');
  // the chosen card and the head of step 2 are the same thing: panel, picture and title travel between them
  const pair = on => { const c = S.program && card(), h = $('.bk-p'); if (!c) return; [['.bc-s', '.bk-th', 'p-box'], ['.who,.bc-ph img', '.bk-th img', 'p-pic'], ['.bc-t', 'b', 'p-ttl']].forEach(([x, y, n]) => { $(x, c).style.viewTransitionName = on === 1 ? n : ''; $(y, h).style.viewTransitionName = on === 2 ? n : ''; }); };
  const move = (fn, back) => {
    let was = S.step; const act = () => { fn(); const top = bk.getBoundingClientRect().top + scrollY; if (scrollY > top) scrollTo({ top: Math.max(0, top - $('.nav').offsetHeight), behavior: 'instant' }); };
    if (!document.startViewTransition || still.matches) return act();
    document.documentElement.classList.add('vt-b'); document.documentElement.classList.toggle('vt-back', !!back);
    const near = () => { const r = card()?.getBoundingClientRect(); return r && r.bottom > 0 && r.top < innerHeight; }, to = n => n === 3 ? 0 : n;
    if (was < 3 && (was > 1 || near())) pair(was);
    const clean = () => { pair(0); document.documentElement.classList.remove('vt-b', 'vt-back'); };
    try { const v = document.startViewTransition(() => { act(); pair(was < 3 && S.step < 3 ? to(S.step) : 0); }); v.ready.catch(() => {}); v.finished.then(clean, clean); } catch { act(); clean(); }
  };
  // the first step is the training finder (src/training.js), opened on what is chosen now
  const go = n => { if (n === 1) return dispatchEvent(new CustomEvent('find', { detail: '?' + query() })); if (n === S.step || (n > 1 && !S.program)) return; const back = n < S.step; move(() => { S.step = n; save(true); draw(); h1.focus({ preventScroll: true }); }, back); if (n > 1) check(); track('booking_step', { step: n, program: S.program }); };

  $$('[data-go]').forEach(b => { b.onclick = () => go(+b.dataset.go); });
  $$('.bc,.pk').forEach(watch); watchFrame($('.bk-p'));

  // the address already holds the whole choice, so sharing it is sharing the choice
  // or a picture of it: src/pass/main.js is fetched on the first press, and a picture once drawn is kept until the choice changes
  const im = $('.bk-im'), sh = $('.bk-sh'); let had = '', made = null;
  const tell = (b, t, stay) => { const s = $('span', b), was = b.dataset.t ||= s.textContent; clearTimeout(b._t); s.textContent = t || was; if (t && !stay) b._t = setTimeout(() => { s.textContent = was; }, 2600); };
  const pass = async () => { const o = X.deals[key()], id = location.search; if (had === id && made) return made; const m = await import('/pass.js'), q = s => $(s, sum).textContent;
    const f = await m.draw({ ...X.pass, title: q('h2'), facts: [...o.facts.filter(f => f[2] !== 't').slice(0, 3).map(f => f.slice(0, 2)), [X.wish[0], wish()]], total: o.total, n: o.n, money: o.money, incl: q('.in4 p'), items: $$('.in4 li', sum).map(l => l.textContent.trim()).join(', ').toLowerCase(), host: location.host, photo: $('.bk-i img').src });
    had = id; return made = { m, f: new File([f], `${X.pass.file}-${key()}.png`, { type: 'image/png' }) }; };
  const words = () => [$('h2', sum).textContent, X.deals[key()].facts.filter(f => f[2] !== 't').slice(0, 2).map(f => f[1]).concat(wish()).join(' · '), `${X.deals[key()].total}: ${X.deals[key()].n} ₾`, location.href].join('\n');
  const act = async (b, go) => { if (b.getAttribute('aria-busy') === 'true') return; b.setAttribute('aria-busy', 'true'); const slow = made && had === location.search ? 0 : setTimeout(() => tell(b, X.pass.busy, 1), 150); let r; try { const x = await pass(); r = await go(x.m, x.f); } catch { r = 'bad'; } clearTimeout(slow); b.removeAttribute('aria-busy'); tell(b, { saved: X.pass.saved, shared: X.pass.shared, again: X.pass.again, bad: X.pass.bad }[r]); b.classList.toggle('ok', r === 'saved' || r === 'shared'); setTimeout(() => b.classList.remove('ok'), 2600); return r; };
  im.onclick = () => { act(im, (m, f) => m.save(f)); track('pass_save', { choice: key() }); };
  // a browser that cannot send pictures shares the address, as before
  sh.onclick = async () => { track('booking_share', { choice: key() }); const phone = navigator.share && matchMedia('(pointer:coarse)').matches; if (!phone || !navigator.canShare) return share(sh, location.href, document.title); const r = await act(sh, (m, f) => m.send(f, words())); if (r === 'link' || r === 'bad') share(sh, location.href, document.title); };
  // "copied" is said only after the clipboard has really taken it
  $('.bk-cp').onclick = async e => { const b = e.currentTarget, ok = await put(location.href); tell(b, ok ? X.copied : X.notCopied); b.classList.toggle('ok', ok); setTimeout(() => b.classList.remove('ok'), 2600); track('booking_copy', { ok }); };
  form.onchange = e => { const { name, value } = e.target; if (name === 'days') S.days = $$('[name=days]:checked', form).map(i => i.value); else S[name] = value; if (name === 'fmt' && value !== 'month') own = value; if (name === 'when' && S.slot && (S.slot.at >= X.evening ? 'eve' : 'day') !== value) S.slot = null; save(); if (name === 'fmt') check(); draw(name !== 'days'); track('price_pick', { [name]: value }); };
  $('.cal-o').onclick = () => { S.flex = true; S.slot = null; save(); draw(true); $('.bk-d input').focus({ preventScroll: true }); $('.bk-d').scrollIntoView({ block: 'nearest', behavior: still.matches ? 'auto' : 'smooth' }); };
  // the chosen hour is asked about once more right before WhatsApp opens
  let sure = 0; $$('.bk-w').forEach(a => a.addEventListener('click', async e => {
    track('booking_whatsapp', { choice: key() }); if (!slot() || Date.now() - sure < 2e4) return;
    e.preventDefault(); if (a.getAttribute('aria-busy') === 'true') return; a.setAttribute('aria-busy', 'true'); const ok = await check(true); a.removeAttribute('aria-busy'); if (!ok) return; sure = Date.now(); location.href = a.href;
  }));
  // while the finder is open the address is its own (?training=), and closing it changes nothing here
  const finder = () => /[?&]training=/.test(location.search); let over = finder();
  addEventListener('tv:open', () => { over = true; });
  addEventListener('popstate', () => { const mine = over; over = finder(); if (over || mine && (!S.program || location.search === '?' + query())) { if (!over) lang.href = langBase + location.search; return; } const f = () => { if (location.search) read(location.search); else S.step = 1; lang.href = langBase + location.search; draw(); if (S.step > 1) check(); }; move(f, true); });

  if (!over && !wants(location.search)) { read(location.search); if (S.program && S.step > 1) save(); }
  // a plain link to booking starts with nothing chosen
  draw(); delete bk.dataset.wait; if (S.step > 1) check();
})();
