// Small shared interactions. Tempo for the whole site: small answers 150-220 ms, interface changes 250-400 ms, headings and pictures 500-750 ms, 40-70 ms between neighbours
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const still = matchMedia('(prefers-reduced-motion:reduce)'), EASE = 'cubic-bezier(.22,.8,.26,1)';
const ka = document.documentElement.lang === 'ka';

// --- headings come up line by line, each behind its own edge. The text is put back as it was afterwards, so it wraps freely on resize
export const lines = h => {
  if (still.matches || !h.animate || [...h.childNodes].some(n => n.nodeType !== 3 && n.nodeName !== 'BR' && n.className !== 'nb')) return;
  const html = h.innerHTML, dt = $('.nb>.dt', h); if (dt) { const nb = dt.parentNode; dt.remove(); nb.replaceWith(...nb.childNodes); h.normalize(); }
  const raw = h.innerHTML;
  h.classList.add('ln-on'); h.innerHTML = raw.replace(/<br\s*\/?>/g, ' <br>').replace(/[^\s<>]+(?![^<]*>)/g, w => `<span>${w}</span>`);
  const rows = []; for (const w of $$('span', h)) { const y = w.offsetTop, r = rows.at(-1); r && Math.abs(r.y - y) < 4 ? r.w.push(w) : rows.push({ y, w: [w] }); }
  h.replaceChildren(...rows.map(r => { const o = document.createElement('span'), i = document.createElement('span'); o.className = 'ln'; i.append(r.w.map(w => w.textContent).join(' ')); o.append(i); return o; }).flatMap((o, i) => i ? [document.createTextNode(' '), o] : [o]));
  if (dt) $$('.ln>span', h).at(-1).append(dt);
  const a = $$('.ln>span', h).map((s, i) => s.animate([{ transform: 'translateY(105%)' }, { transform: 'none' }], { duration: 620, delay: i * 60, easing: EASE, fill: 'backwards' }));
  Promise.allSettled(a.map(x => x.finished)).then(() => { h.innerHTML = html; h.classList.remove('ln-on'); });
};

// --- a price that changes: only the digits that differ roll over. The element keeps plain text for screen readers
export const roll = (el, text) => {
  const was = el.dataset.v ?? el.textContent; el.dataset.v = text; if (was === text && el.textContent === text) return;
  if (still.matches || !el.animate) { el.textContent = text; return; }
  const n = text.length, old = was.padStart(n).slice(-n), up = parseInt(text.replace(/\D/g, '')) >= parseInt(was.replace(/\D/g, '') || 0) ? 1 : -1; let k = 0;
  el.replaceChildren(...[...text].map((c, i) => { const s = document.createElement('span'); s.className = 'rd'; s.textContent = c; if (c !== old[i]) { s.animate([{ transform: `translateY(${up * 70}%)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 220, delay: k++ * 15, easing: EASE, fill: 'backwards' }); } return s; }));
  clearTimeout(el._t); el._t = setTimeout(() => { el.textContent = text; }, 400);
};

// --- the line under the current page in the header slides to the link you point at, and home again
const nav = $('#nav');
if (nav && matchMedia('(hover:hover)').matches) {
  const line = document.createElement('i'), wide = matchMedia('(min-width:1101px)'); line.className = 'nav-i'; line.setAttribute('aria-hidden', 'true');
  let shown = false; const to = a => { if (!wide.matches) return; if (!a) { line.style.opacity = 0; shown = false; return; } if (!shown) line.style.transition = 'opacity .2s'; line.style.transform = `translateX(${a.offsetLeft}px) scaleX(${a.offsetWidth / 100})`; line.style.opacity = 1; if (!shown) { void line.offsetWidth; line.style.transition = ''; shown = true; } };
  const now = $(':scope>a[aria-current]:not(.m)', nav), home = () => to(now); nav.append(line); nav.classList.add('has-i'); document.fonts.ready.then(home); addEventListener('resize', home);
  $$(':scope>a', nav).forEach(a => { a.addEventListener('pointerenter', () => to(a)); a.addEventListener('focus', () => to(a)); a.addEventListener('blur', home); }); nav.addEventListener('pointerleave', home);
}

// --- how far down the page you are, as a ring around the way back up
const top = $('.go-up');
if (top) {
  const ring = $('circle+circle', top); let raf = 0;
  const draw = () => { raf = 0; const h = document.documentElement.scrollHeight - innerHeight, k = h > 0 ? Math.min(1, scrollY / h) : 0; ring.style.strokeDashoffset = 100 - k * 100; const on = scrollY > innerHeight * 1.6; top.classList.toggle('on', on); top.tabIndex = on ? 0 : -1; };
  addEventListener('scroll', () => { raf ||= requestAnimationFrame(draw); }, { passive: true }); addEventListener('resize', draw); draw();
  top.onclick = () => { scrollTo({ top: 0, behavior: still.matches ? 'auto' : 'smooth' }); $('.brand').focus({ preventScroll: true }); };
}

// --- the photo strip: the browser scrolls it (touch, trackpad, keys). A mouse may also take hold of it and throw it
const strip = $('.gal ul');
if (strip) {
  let x0 = 0, s0 = 0, v = 0, last = 0, t = 0, id = null, moved = false, raf = 0;
  const stop = () => { cancelAnimationFrame(raf); raf = 0; };
  strip.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' || e.button) return; stop(); id = e.pointerId; x0 = last = e.clientX; s0 = strip.scrollLeft; t = e.timeStamp; v = 0; moved = false; });
  addEventListener('pointermove', e => {
    if (e.pointerId !== id) return; const dx = e.clientX - x0; if (!moved && Math.abs(dx) < 6) return;
    if (!moved) { moved = true; strip.classList.add('drag'); }
    strip.scrollLeft = s0 - dx; const dt = Math.max(1, e.timeStamp - t); v = v * .7 + (e.clientX - last) / dt * .3; last = e.clientX; t = e.timeStamp;
  });
  const up = e => {
    if (e.pointerId !== id) return; id = null; if (!moved) return; strip.classList.remove('drag'); if (e.timeStamp - t > 80) v = 0;
    let p = performance.now(), at = strip.scrollLeft; if (!still.matches && Math.abs(v) > .05) { const go = n => { const d = Math.min(32, n - p); p = n; at -= v * d; strip.scrollLeft = at; v *= Math.exp(-d / 325); if (Math.abs(v) > .02 && Math.abs(strip.scrollLeft - at) < 2) raf = requestAnimationFrame(go); }; raf = requestAnimationFrame(go); }
  };
  addEventListener('pointerup', up); addEventListener('pointercancel', up); strip.addEventListener('wheel', stop, { passive: true });
  strip.addEventListener('click', e => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true); strip.addEventListener('dragstart', e => e.preventDefault());
}

// --- articles kept for later, in this browser only
const KEY = 'saved', read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } };
export const saved = { has: s => read().includes(s), get n() { return read().length; } };
const MARK = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>';
// a short word that it worked, with the way to the saved list
let note, off; const toast = on => {
  if (!note) { note = document.createElement('div'); note.className = 'tst'; note.setAttribute('role', 'status'); document.body.append(note); note.addEventListener('click', e => { const a = e.target.closest('a'); if (a && $('#grid')) { e.preventDefault(); dispatchEvent(new Event('hub:saved')); note.classList.remove('on'); } }); }
  note.innerHTML = `<span>${MARK}${on ? ka ? 'სტატია შენახულია' : 'Article saved' : ka ? 'შენახულებიდან წაიშალა' : 'Removed from saved'}</span>${on ? `<a href="${ka ? '' : '/en'}/padel-hub?c=saved">${ka ? 'ნახე' : 'View'}</a>` : ''}`; note.classList.toggle('off', !on);
  void note.offsetWidth; note.classList.add('on'); clearTimeout(off); off = setTimeout(() => note.classList.remove('on'), on ? 3600 : 2000);
};
export const saves = after => $$('[data-save]').forEach(host => {
  const s = host.dataset.save, b = document.createElement('button'), word = host.hasAttribute('data-word'); b.type = 'button'; b.className = 'sv-b' + (word ? ' sv-w' : '');
  const draw = () => { const on = saved.has(s); b.setAttribute('aria-pressed', on); b.innerHTML = MARK + (word ? `<span>${on ? ka ? 'შენახულია' : 'Saved' : ka ? 'შეინახე' : 'Save'}</span>` : ''); if (!word) b.setAttribute('aria-label', (ka ? 'შეინახე: ' : 'Save: ') + $('.bc-t', host).textContent); };
  b.onclick = () => { const l = read(), on = l.includes(s); try { localStorage.setItem(KEY, JSON.stringify(on ? l.filter(x => x !== s) : [...l, s])); } catch {} draw(); toast(!on); if (!on && !still.matches) $('.i', b).animate([{ transform: 'translateY(-9px) scale(.7)' }, { transform: 'translateY(2px) scale(1.16)', offset: .6 }, { transform: 'none' }], { duration: 280, easing: 'ease-out' }); after?.(); };
  draw(); host.append(b);
});

// --- the clipboard, with the old way for browsers that refuse the new one. True only if the text is really there
export const put = async (text, host = document.body) => {
  try { await navigator.clipboard.writeText(text); return true; } catch {}
  const was = document.activeElement, t = document.createElement('textarea'); t.value = text; t.readOnly = true; t.style.cssText = 'position:fixed;top:0;left:0;opacity:0'; host.append(t); t.select(); let ok = false; try { ok = document.execCommand('copy'); } catch {} t.remove(); was?.focus?.({ preventScroll: true }); return ok;
};
// --- hand on a link: the phone's own share sheet, or the clipboard
export const share = async (b, url, title) => {
  const say = t => { const s = $('span', b), was = b.dataset.t ||= s.textContent; s.textContent = t; clearTimeout(b._t); b._t = setTimeout(() => { s.textContent = was; }, 2200); };
  if (navigator.share && matchMedia('(pointer:coarse)').matches) { try { await navigator.share({ url, title }); } catch {} return; }
  say(await put(url) ? ka ? 'ბმული დაკოპირდა' : 'Link copied' : url);
};
