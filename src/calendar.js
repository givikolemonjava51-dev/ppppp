// Free hours on the booking page: a week of days, the hours of the chosen day by daytime and evening. Everything shown comes from /api/free.
// If that has no answer, nothing is shown and the page keeps asking for preferred days
const ka = document.documentElement.lang === 'ka';
const M = ka ? ['იანვარი', 'თებერვალი', 'მარტი', 'აპრილი', 'მაისი', 'ივნისი', 'ივლისი', 'აგვისტო', 'სექტემბერი', 'ოქტომბერი', 'ნოემბერი', 'დეკემბერი'] : ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const D = ka ? ['კვირა', 'ორშაბათი', 'სამშაბათი', 'ოთხშაბათი', 'ხუთშაბათი', 'პარასკევი', 'შაბათი'] : ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const day = d => new Date(d + 'T00:00:00Z'), num = d => day(d).getUTCDate(), mon = d => M[day(d).getUTCMonth()], wd = d => D[day(d).getUTCDay()];
export const say = (d, at) => `${wd(d)}, ${num(d)} ${mon(d)}, ${at}`;

export const calendar = (box, { evening, price, picked, pick }) => {
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }, $ = s => box.querySelector(s);
  let days = null, at = 0, week = 0, cur = null, wait = null;
  // asked again when older than half a minute
  const load = fresh => { if (!fresh && days && Date.now() - at < 3e4) return Promise.resolve(days); return wait ||= fetch('/api/free', { cache: 'no-store' }).then(r => r.ok ? r.json() : {}).then(j => { days = j.ok && Object.values(j.days).some(d => d.free.length) ? j.days : null; at = Date.now(); }).catch(() => { days = null; }).then(() => { wait = null; return days; }); };
  const list = () => Object.keys(days);
  const draw = focus => {
    if (!days) return; const all = list(), sl = picked(); if (!cur || !days[cur]) { cur = sl && days[sl.date] ? sl.date : all.find(d => days[d].free.length); week = Math.floor(all.indexOf(cur) / 7); }
    const w = all.slice(week * 7, week * 7 + 7), a = w[0], b = w.at(-1); $('.cal-w').textContent = mon(a) === mon(b) ? (ka ? `${num(a)}-${num(b)} ${mon(b)}` : `${num(a)}-${num(b)} ${mon(b)}`) : `${num(a)} ${mon(a)} - ${num(b)} ${mon(b)}`;
    $('.cal-p').disabled = !week; $('.cal-n').disabled = (week + 1) * 7 >= all.length;
    $('.cal-d').replaceChildren(...w.map(d => { const n = days[d].free.length, x = el('button', n ? '' : 'none'); x.type = 'button'; x.disabled = !n; x.dataset.d = d; x.setAttribute('aria-pressed', d === cur); x.setAttribute('aria-label', `${wd(d)}, ${num(d)} ${mon(d)}: ${n ? (ka ? `${n} თავისუფალი საათი` : `${n} free hours`) : (ka ? 'თავისუფალი დრო არ არის' : 'no free hours')}`); x.append(el('small', '', ka ? wd(d).slice(0, 3) : wd(d).slice(0, 3)), el('b', '', num(d))); x.onclick = () => { cur = d; draw('.cal-d [aria-pressed=true]'); }; return x; }));
    const { free, taken } = days[cur], part = (eve, name) => { const l = [...free, ...taken].filter(t => (t >= evening) === eve).sort(); if (!l.length) return ''; const g = el('div', 'cal-g'), h = el('p'), r = el('div', 'cal-r'); h.append(el('b', '', name), el('span', '', price(eve ? 'eve' : 'day'))); r.setAttribute('role', 'group'); r.setAttribute('aria-label', name);
      l.forEach(t => { const x = el('button', '', t), ok = free.includes(t), on = sl && sl.date === cur && sl.at === t; x.type = 'button'; x.disabled = !ok; x.setAttribute('aria-pressed', !!on); if (!ok) x.setAttribute('aria-label', `${t}, ${ka ? 'დაკავებულია' : 'taken'}`); x.onclick = () => { pick(on ? null : { date: cur, at: t }, eve ? 'eve' : 'day'); draw(`.cal-r button[data-t="${t}"]`); }; x.dataset.t = t; r.append(x); }); g.append(h, r); return g; };
    $('.cal-t').replaceChildren(part(false, ka ? 'დღე' : 'Daytime'), part(true, ka ? 'საღამო' : 'Evening')); if (focus) $(focus)?.focus({ preventScroll: true });
  };
  const turn = n => { week += n; cur = list().slice(week * 7, week * 7 + 7).find(d => days[d].free.length) || list()[week * 7]; draw(); };
  $('.cal-p').onclick = () => turn(-1); $('.cal-n').onclick = () => turn(1);
  let x0 = 0, y0 = 0; const s = $('.cal-d'); s.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true }); s.addEventListener('touchend', e => { const dx = e.changedTouches[0].clientX - x0, b = $(dx < 0 ? '.cal-n' : '.cal-p'); if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(e.changedTouches[0].clientY - y0) * 1.6 && !b.disabled) b.click(); }, { passive: true });
  return { load, draw, get live() { return !!days; }, has: x => !!days?.[x.date]?.free.includes(x.at) };
};
