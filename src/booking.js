// The booking page. One state, three steps. The state lives in the address, so back, refresh, a shared link and the other language all keep it.
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const bk = $('.bk'); if (!bk) return;
  const X = JSON.parse(bk.dataset.bk), form = $('.bk-c'), sum = $('.bk-s'), bar = $('.bk-bar'), h1 = $('.bk-h h1'), lang = $('.lang'), langBase = lang.getAttribute('href'), phone = document.body.dataset.wa;
  const TIME = { day: 'day', evening: 'eve' }, PLAYERS = { individual: '1', pairs: '2' }, ids = $$('.bc').map(c => c.dataset.p);
  const S = { program: null, what: 'single', when: 'day', fmt: 'month', kid: $('[name=kid]').value, days: [], step: 1 };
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
    if (prog === 'group') S.fmt = what !== 'month' && has('fmt', players) ? players : 'month';
    if (prog === 'kids' && has('kid', group)) S.kid = group;
    S.days = (p.get('days') || '').split('.').filter(d => /^[1-7]$/.test(d));
    const n = +p.get('step');
    S.step = !prog ? 1 : n >= 1 && n <= 3 ? n : what ? 3 : 2;
  };
  const monthly = () => S.program === 'kids' || (S.program === 'group' && S.fmt === 'month');
  const players = () => PLAYERS[S.program] || S.fmt;
  const key = (what = S.what) => S.program === 'kids' ? 'month-' + S.kid : monthly() ? Object.keys(X.deals).find(k => k.startsWith('month-group')) : `${what}-${players()}-${S.when}`;
  const priceQuery = () => monthly() ? { what: 'month', group: key().slice(6) } : { what: S.what, players: players(), time: S.when === 'eve' ? 'evening' : 'day' };
  const query = (step = S.step) => S.program ? new URLSearchParams({ program: S.program, ...priceQuery(), ...(S.days.length && { days: S.days.join('.') }), step }).toString() : '';
  const save = push => {
    const q = query(), url = location.pathname + (q ? '?' + q : '');
    history[push ? 'pushState' : 'replaceState']({ bk: 1 }, '', url); lang.href = langBase + (q ? '?' + q : '');
    try { if (q) { sessionStorage.setItem('bk', q); sessionStorage.setItem('cfg', new URLSearchParams(priceQuery()).toString()); } } catch {}
  };

  const el = (tag, text, c) => { const e = document.createElement(tag); if (text) e.textContent = text; if (c) e.className = c; return e; };
  const card = () => $(`.bc[data-p="${S.program}"]`);
  const draw = change => {
    bk.dataset.step = S.step;
    h1.textContent = X.heads[S.step][0]; $('.bk-h .lead').textContent = X.heads[S.step][1];
    $$('.bk-n button').forEach((b, i) => { b.disabled = i > 0 && !S.program; b.toggleAttribute('data-done', i + 1 < S.step); i + 1 === S.step ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current'); });
    $('.bk-1').hidden = S.step !== 1; $('.bk-2').hidden = S.step === 1; $('.bk-q').hidden = S.step !== 1; form.hidden = S.step !== 2;
    $$('.bc').forEach(c => c.classList.toggle('on', c.dataset.p === S.program));
    if (!S.program) { bar.hidden = true; return; }
    const o = X.deals[key()], pic = card().dataset.ph, title = $('.bc-t', card()).textContent;
    // step 2: only what belongs to this training
    const show = { fmt: S.program === 'group', kid: S.program === 'kids', what: !monthly(), when: !monthly(), days: true };
    $$('fieldset', form).forEach(f => { f.hidden = f.disabled = !show[f.dataset.f]; });
    for (const n of ['what', 'when', 'fmt', 'kid']) $$(`[name=${n}]`, form).forEach(i => { i.checked = i.value === S[n]; });
    $$('[name=days]', form).forEach(i => { i.checked = S.days.includes(i.value); });
    if (!monthly()) $$('[name=what]', form).forEach(i => {
      const d = X.deals[key(i.value)], s = i.nextElementSibling, m = d.money, sv = m.find(x => x[2]), P = +players();
      $('b', s).textContent = d.n + ' ₾';
      s.querySelector(':scope > small').textContent = P > 1 ? X.each.replace('{x}', m[0][1]) : i.value === 'pack' ? X.lesson.replace('{x}', m[0][1]) : '';
      if (sv) $('em', s).textContent = X.save.replace('{x}', sv[1]);
    });
    for (const im of [$('.bk-p img'), $('.bk-i img')]) if (im.getAttribute('src') !== pic) im.src = pic;
    $('.bk-p b').textContent = $('h2', sum).textContent = title;
    // the summary
    const days = S.days.map(d => X.days[d - 1]);
    $('.bk-l', sum).replaceChildren(...o.facts.map(x => el('li', x)), ...(days.length ? [el('li', days.join(', '))] : []));
    $('.bk-tt span', sum).textContent = o.total; $('.bk-tt b', sum).textContent = o.n + ' ₾';
    $('dl', sum).replaceChildren(...o.money.map(([a, b, s]) => { const d = el('div', '', s ? 'sv' : ''); d.append(el('dt', a), el('dd', b)); return d; }));
    const href = `https://wa.me/${phone}?text=${encodeURIComponent(o.msg.replace('{d}', days.length ? X.dayLine + days.join(', ') + '\n' : ''))}`;
    $$('.bk-w').forEach(a => { a.href = href; a.hidden = S.step !== 3; });
    $$('.btn[data-go="3"]').forEach(b => { b.hidden = S.step !== 2; });
    $('.bk-x', sum).hidden = $('.bk-o', sum).hidden = S.step !== 3;
    $('b', bar).textContent = o.n + ' ₾'; $('span', bar).textContent = +o.players > 1 && !monthly() ? X.each.replace('{x}', o.money[0][1]) : o.total;
    bar.hidden = S.step === 1 || (S.step === 3 && seen);
    if (change) for (const x of [$('.bk-m', sum), bar]) { x.classList.remove('go'); void x.offsetWidth; x.classList.add('go'); }
  };
  // step 3: the strip steps aside while the real button is on screen
  let seen = false; new IntersectionObserver(es => { seen = es.at(-1).isIntersecting; if (S.step === 3) bar.hidden = seen; }).observe($('.bk-a', sum));

  const still = matchMedia('(prefers-reduced-motion:reduce)');
  const move = (fn, back) => {
    const act = () => { fn(); const top = bk.getBoundingClientRect().top + scrollY; if (scrollY > top) scrollTo({ top, behavior: 'instant' }); };
    if (!document.startViewTransition || still.matches) return act();
    document.documentElement.classList.add('vt-b'); document.documentElement.classList.toggle('vt-back', !!back);
    const v = document.startViewTransition(act); v.finished.finally(() => document.documentElement.classList.remove('vt-b', 'vt-back'));
  };
  const go = n => { if (n === S.step || (n > 1 && !S.program)) return; const back = n < S.step; move(() => { S.step = n; save(true); draw(); h1.focus({ preventScroll: true }); }, back); track('booking_step', { step: n, program: S.program }); };

  $$('[data-go]').forEach(b => { b.onclick = () => go(+b.dataset.go); });
  $$('[data-pick]').forEach(a => { a.onclick = e => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); S.program = a.dataset.pick; go(2); track('booking_program', { program: S.program }); }; });
  // the shape of a card: every corner is drawn, so it stays exact at any size. Bottom right is hollowed out around the round button.
  // Closed and open use the same commands with other numbers, so one flows into the other
  const CUT = { 1: { tl: 30, tr: -46, bl: 30, dy: 0 }, 2: { tl: -40, tr: 30, bl: 30, dy: 0 }, 3: { tl: 30, tr: 30, bl: 30, dy: .055 }, 4: { tl: 30, tr: 104, bl: 30, dy: 0 } }, GAP = 7;
  const shape = c => {
    const w = c.offsetWidth, h = c.offsetHeight; if (!w) return;
    const n = [...c.parentNode.querySelectorAll('.bc')].indexOf(c) + 1, D = $('.bc-go', c).offsetWidth, on = c.classList.contains('exp'), joined = on && matchMedia('(max-width:639px)').matches, k = .5523, K = { ...CUT[n] };
    if (on) for (const p in K) if (K[p] < 0) K[p] = K[p] * .55; if (joined) K.bl = 0;
    const up = parseFloat(getComputedStyle(c).getPropertyValue('--pop')) || 0, m = D / 2 + GAP, s = D * .42, sb = joined ? 0 : s, f = v => +v.toFixed(2);
    // a corner from a to b around the corner point p: round (r > 0) or cut straight with softened ends (r < 0)
    const corner = (p, a, b, r) => {
      const R = Math.abs(r), z = .24, at = (d, t) => [p[0] + d[0] * R * t, p[1] + d[1] * R * t], j = (...v) => v.flat().map(f).join(' '), A = at(a, 1), B = at(b, 1), mid = (P, Q) => [P[0] + (Q[0] - P[0]) * z, P[1] + (Q[1] - P[1]) * z];
      return r >= 0 ? `L${j(A)}C${j(at(a, 1 - k), at(b, 1 - k), B)}L${j(B)}C${j(B, B, B)}` : `L${j(at(a, 1 + z))}C${j(A, A, mid(A, B))}L${j(mid(B, A))}C${j(B, B, at(b, 1 + z))}`;
    };
    const path = top => {
      const y = v => v + top; let d = `M0 ${f(y(h / 2))}`;
      const dy = w * K.dy * (on ? .4 : 1); d += corner([0, y(0)], [0, 1], [1, dy / w], K.tl) + corner([w, y(dy)], [-1, -dy / w], [0, 1], K.tr);
      // down the right side, a round shoulder, the hollow around the button, a round foot
      const t = h - D - GAP, l = w - D - GAP, cx = w - D / 2, cy = h - D / 2;
      d += `L${w} ${f(y(t - s))}C${w} ${f(y(t - s + s * k))} ${f(w - s + s * k)} ${f(y(t))} ${f(w - s)} ${f(y(t))}L${f(cx)} ${f(y(t))}C${f(cx - m * k)} ${f(y(t))} ${f(l)} ${f(y(cy - m * k))} ${f(l)} ${f(y(cy))}L${f(l)} ${f(y(h - sb))}C${f(l)} ${f(y(h - sb + sb * k))} ${f(l - sb + sb * k)} ${f(y(h))} ${f(l - sb)} ${f(y(h))}`;
      return d + corner([0, y(h)], [1, 0], [0, -1], K.bl) + 'Z';
    };
    $('.bc-s', c).style.borderRadius = 0; $('.bc-s', c).style.clipPath = `path("${path(0)}")`;
    // the person may stand out of the top edge, but follows the same shape at the sides and below
    const o = $('.bc-c', c); if (o) { const p = path(up); o.style.clipPath = `path("M0 -40L${w} -40${p.slice(p.indexOf(`L${w} ${f(h - D - GAP - s + up)}`)).replace('Z', '')}Z")`; }
  };
  const cardsRO = new ResizeObserver(es => es.forEach(e => shape(e.target))); $$('.bc').forEach(c => cardsRO.observe(c));

  // the cards: one open at a time. Opening is only looking, the button inside is what chooses
  const panel = c => c.nextElementSibling, EASE = 480; let ride = 0;
  $$('.bx').forEach(x => { x.inert = true; });
  const set = (c, on) => { const x = panel(c); c.classList.toggle('exp', on); x.classList.toggle('open', on); x.inert = !on; $('.bc-t', c).setAttribute('aria-expanded', on); shape(c); };
  // while one closes above and another opens, the header you pressed stays where your finger is; it only glides up if the details would open off screen
  const hold = (c, on) => {
    cancelAnimationFrame(ride); const from = c.getBoundingClientRect().top, t0 = performance.now(), calm = still.matches; let to = from;
    if (on) { const h = c.offsetHeight, room = innerHeight - (from + h); if (room < 280) to = Math.max(76, Math.min(from, innerHeight - h - 280)); } if (from < 76) to = 76;
    const step = now => { const k = calm ? 1 : Math.min(1, (now - t0) / EASE), e = 1 - (1 - k) ** 3, d = c.getBoundingClientRect().top - (from + (to - from) * e); if (Math.abs(d) > .5) scrollBy({ top: d, behavior: 'instant' }); if (k < 1) ride = requestAnimationFrame(step); };
    ride = requestAnimationFrame(step);
  };
  for (const e of ['wheel', 'touchmove']) addEventListener(e, () => cancelAnimationFrame(ride), { passive: true });
  $$('.bc').forEach(c => { c.onclick = () => { const on = !c.classList.contains('exp'); hold(c, on); $$('.bc.exp').forEach(o => o !== c && set(o, false)); set(c, on); if (on) track('booking_details', { program: c.dataset.p }); }; });

  form.onchange = e => { const { name, value } = e.target; if (name === 'days') S.days = $$('[name=days]:checked', form).map(i => i.value); else S[name] = value; save(); draw(name !== 'days'); track('price_pick', { [name]: value }); };
  $$('.bk-w').forEach(a => a.addEventListener('click', () => track('booking_whatsapp', { choice: key() })));
  addEventListener('popstate', () => { const was = S.step; const f = () => { if (location.search) read(location.search); else S.step = 1; lang.href = langBase + location.search; draw(); }; move(f, true); });

  if (location.search && /[?&](program|what|players)=/.test(location.search)) { read(location.search); if (S.program) save(); }
  // a plain link to booking starts with nothing chosen
  draw(); delete bk.dataset.wait;
})();
