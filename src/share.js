// Handing a chosen training to a friend: the phone's own share sheet, or a small box with "copy the link" and WhatsApp.
// The message is put together from the same price entry the calculator shows; the link is the calculator's own address. Nothing about the visitor is in it, and nothing is sent by itself
const ka = document.documentElement.lang === 'ka', L = (a, b) => ka ? a : b;
const MARK = { ball: '📅', p1: '👤', p2: '👥', p3: '👥', p4: '👥', kid: '👥', repeat: '🔁', time: '⏱' };
const WORD = { pairs: L('გაუზიარე პარტნიორს', 'Share with your partner'), group: L('გაუზიარე მეგობრებს', 'Share with friends') }, ANY = L('გააზიარე პაკეტი', 'Share this package');
export const message = ({ o, title, url, id }) => {
  const c = new Map(o.chips), line = k => c.has(k) && `${MARK[k]} ${c.get(k)}`, who = ['p1', 'p2', 'p3', 'p4', 'kid'].find(k => c.has(k)), month = id === 'kids' || c.has('repeat'), price = o.n + ' ₾', hours = k => /\d:\d/.test(c.get(k));
  const when = c.has('moon') ? `🌙 ${L('საღამო', 'Evening')} | ${c.get('moon')}` : c.has('sun') && (hours('sun') ? `☀️ ${L('დღე', 'Day')} | ${c.get('sun')}` : `☀️ ${c.get('sun')}`);
  return ['🎾 Padel With Giviko', '', title, '', line(who), month ? L(`${MARK.ball} თვეში ${c.get('ball')}`, line('ball') + ' a month') : line('ball'), line('repeat'), when, c.has('time') && `⏱ ${L('60 წუთი', '60 minutes')}`, '', `${month ? o.tag.replace(/^[a-z]/, c => c.toUpperCase()) : L('სრული ღირებულება', 'Total price')}: ${price}`, ...o.cells.filter(x => x[1] !== price).map(x => x.join(': ')), '', L('ნახე დეტალები:', 'See the details:'), url].filter(x => x !== false && x !== undefined).join('\n');
};
export const handOn = (tv, now) => {
  const $ = s => tv.querySelector(s), pop = $('.c-pop'), copy = pop.querySelector('button'), wa = pop.querySelector('a'), all = [...tv.querySelectorAll('[data-share]')]; let note, off, from, at = 0;
  const say = (t, ok) => { if (!note) { note = document.createElement('div'); note.className = 'tst off'; note.setAttribute('role', 'status'); tv.append(note); } note.textContent = t; note.classList.toggle('bad', !ok); void note.offsetWidth; note.classList.add('on'); clearTimeout(off); off = setTimeout(() => note.classList.remove('on'), 2000); };
  const hide = () => pop.matches('.on') && (pop.hidePopover?.(), pop.classList.remove('on'), from?.setAttribute('aria-expanded', 'false'));
  const open = b => {
    from = b; at = tv.scrollTop; wa.href = 'https://wa.me/?text=' + encodeURIComponent(message(now())); pop.showPopover?.(); pop.classList.add('on'); b.setAttribute('aria-expanded', 'true');
    const r = b.getBoundingClientRect(), w = pop.offsetWidth, h = pop.offsetHeight, top = r.bottom + 10 + h < innerHeight - 12 ? r.bottom + 10 : Math.max(70, r.top - h - 10);
    pop.style.left = Math.max(12, Math.min(document.documentElement.clientWidth - w - 12, r.right - w)) + 'px'; pop.style.top = top + 'px'; copy.focus({ preventScroll: true });
  };
  const put = async text => {
    try { await navigator.clipboard.writeText(text); return true; } catch {}
    const t = document.createElement('textarea'); t.value = text; t.readOnly = true; t.style.cssText = 'position:fixed;top:0;left:0;opacity:0'; tv.append(t); t.select(); let ok = false; try { ok = document.execCommand('copy'); } catch {} t.remove(); return ok;
  };
  all.forEach(b => { b.onclick = async () => {
    if (pop.matches('.on')) return hide();
    const d = now(); d.track('package_share', { training: d.id });
    // the link is part of the text: several apps drop one of the two when they come apart. Closing the sheet is not an error, and is not a success either
    if (navigator.share) try { await navigator.share({ text: message(d) }); return; } catch (e) { if (e.name === 'AbortError') return; }
    open(b);
  }; if (!navigator.share) { b.setAttribute('aria-haspopup', 'dialog'); b.setAttribute('aria-expanded', 'false'); } });
  copy.onclick = async () => { const ok = await put(now().url); hide(); from.focus({ preventScroll: true }); say(ok ? L('ბმული დაკოპირდა ✓', 'Link copied ✓') : L('ბმული ვერ დაკოპირდა', "The link wasn't copied"), ok); };
  wa.addEventListener('click', hide);
  tv.addEventListener('scroll', () => { if (Math.abs(tv.scrollTop - at) > 24) hide(); }, { passive: true }); tv.addEventListener('close', hide); addEventListener('resize', hide);
  tv.addEventListener('pointerdown', e => { if (!pop.contains(e.target) && !e.target.closest('[data-share]')) hide(); });
  tv.addEventListener('keydown', e => { if (e.key === 'Escape' && pop.matches('.on')) { e.preventDefault(); e.stopPropagation(); hide(); from.focus({ preventScroll: true }); } }, true);
  return { name: id => { const w = WORD[id] || ANY; $('.c-sh span').textContent = w; $('.c-si').setAttribute('aria-label', w); } };
};
