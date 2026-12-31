// Free hours of the coach, from the club's system (Book&Go): working hours minus booked sessions, minus group hours, minus what has already passed.
// Same reading of the answers as Giviko's other site (givikolemonjava51-dev/giviko, apps-script/Code.gs). Only hours leave this file: never names, types or places of sessions
const API = 'https://docsapi.bookandgo.app/api/coach/', TZ = 'Asia/Tbilisi', LEN = 60;
export const DAYS = 28;
const pad = n => String(n).padStart(2, '0'), isDate = v => /^\d{4}-\d\d-\d\d$/.test(v), mins = s => +s.slice(0, 2) * 60 + +s.slice(3, 5), hhmm = m => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
const clock = v => { const m = /(?:^|T|\s)(\d{1,2}):(\d\d)/.exec(String(v ?? '')); return m && +m[1] <= 24 ? `${pad(m[1])}:${m[2]}` : ''; };
export const addDays = (d, n) => new Date(Date.parse(d + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10), weekday = d => new Date(d + 'T00:00:00Z').getUTCDay();
export const here = (now = new Date()) => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(now).map(x => [x.type, x.value])); return { date: `${p.year}-${p.month}-${p.day}`, min: +p.hour * 60 + +p.minute }; };
const merge = l => { const out = []; [...l].sort((a, b) => a[0] - b[0]).forEach(([a, b]) => { const p = out.at(-1); if (p && a <= p[1]) p[1] = Math.max(p[1], b); else out.push([a, b]); }); return out; };
const minus = (w, busy) => merge(busy).reduce((out, [a, b]) => out.flatMap(([x, y]) => b <= x || a >= y ? [[x, y]] : [...(a > x ? [[x, a]] : []), ...(b < y ? [[b, y]] : [])]), merge(w));

// the shape of the working-hours answer is not documented, so it is read by meaning. Nothing recognised = null = no calendar, never a guess
const NAMES = { sun: 0, mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6 };
export const hours = json => {
  const weekly = {}, special = {}, off = new Set(), pick = (o, ks) => ks.map(k => o[k]).find(v => v !== undefined && v !== null), add = (m, k, v) => (m[k] ??= []).push(v);
  const span = o => { const a = clock(pick(o, ['start_time_local', 'start_time', 'start', 'from', 'open', 'opens_at', 'time_from'])), b = clock(pick(o, ['end_time_local', 'end_time', 'end', 'to', 'close', 'closes_at', 'time_to'])); return a && b ? [mins(a), mins(b) > mins(a) ? mins(b) : 1440] : null; };
  const dayOf = o => { const v = pick(o, ['weekday', 'day_of_week', 'dayOfWeek', 'day', 'dow', 'week_day']); if (v === undefined || v === '') return; return typeof v === 'string' && isNaN(+v) ? NAMES[v.trim().slice(0, 3).toLowerCase()] : +v === 7 ? 0 : +v; };
  const breaks = o => Object.keys(o).filter(k => /break/i.test(k) && Array.isArray(o[k])).flatMap(k => o[k].map(span).filter(Boolean));
  const walk = (o, hint) => {
    if (Array.isArray(o)) return o.forEach(x => walk(x, hint)); if (!o || typeof o !== 'object') return;
    const date = isDate(String(o.date || '').slice(0, 10)) ? String(o.date).slice(0, 10) : '', day = dayOf(o) ?? hint, w = span(o), shut = o.unavailable === true || o.is_day_off === true || o.closed === true;
    if (date) { if (shut) off.add(date); else if (w) minus([w], breaks(o)).forEach(x => add(special, date, x)); } else if (w && day >= 0 && day <= 6 && !shut) minus([w], breaks(o)).forEach(x => add(weekly, day, x));
    for (const k in o) if (!/break/i.test(k) && o[k] && typeof o[k] === 'object') walk(o[k], /^[a-z]{3,}$/i.test(k) && NAMES[k.slice(0, 3).toLowerCase()] !== undefined ? NAMES[k.slice(0, 3).toLowerCase()] : day);
  };
  walk(json); off.forEach(d => { special[d] ??= []; }); return Object.keys(weekly).length ? { weekly, special } : null;
};

export const compute = (sched, work, groups, now) => {
  const h = hours(work); if (!h || !Array.isArray(sched?.sessions)) return null;
  const t = here(now), busy = {}, days = {};
  for (const s of sched.sessions) {
    const a = clock(s.start_time_local), b = clock(s.end_time_local); if (!isDate(s.date) || !a || !b) return null; // a session that can't be read: better no calendar than a wrong one
    const x = mins(a), y = mins(b); (busy[s.date] ??= []).push([x, y > x ? y : 1440]); if (y <= x && y) (busy[addDays(s.date, 1)] ??= []).push([0, y]);
  }
  for (let i = 0; i < DAYS; i++) {
    const d = addDays(t.date, i), open = merge(h.special[d] || h.weekly[weekday(d)] || []), taken = [...(busy[d] || []), ...groups.filter(g => g.days.includes(weekday(d))).flatMap(g => g.times.map(x => [mins(x), mins(x) + 60])), ...(i ? [] : [[0, t.min + 1]])], left = minus(open, taken), fits = (l, m) => l.some(([a, b]) => m >= a && m + LEN <= b);
    const all = []; for (let m = 0; m < 1440; m += 60) if (fits(open, m) && (i || m > t.min)) all.push(m);
    days[d] = { free: all.filter(m => fits(left, m)).map(hhmm), taken: all.filter(m => !fits(left, m)).map(hhmm) };
  }
  return days;
};

let kept = null;
export const free = async (groups, key = process.env.BOOKANDGO_KEY, get = fetch) => {
  if (!key) return null; if (kept && Date.now() - kept.at < 15e3) return kept.days; // many visitors at once are one question to the club
  const t = here().date, ask = async p => { const r = await get(API + p, { headers: { Authorization: 'Bearer ' + key.trim() }, signal: AbortSignal.timeout(6000) }); if (!r.ok) throw new Error(`club ${p.split('?')[0]} ${r.status}`); return r.json(); };
  // one day earlier too: a session that began yesterday may run past midnight
  const [s, w] = await Promise.all([ask(`schedule?start_date=${addDays(t, -1)}&end_date=${addDays(t, DAYS)}`), ask('working-hours')]), days = compute(s, w, groups); if (days) kept = { at: Date.now(), days }; return days;
};
