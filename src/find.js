// Does this address ask for the training finder? A link that names a training but no package leaves the choice open; one with a package goes straight to the last step of booking
export const IDS = ['individual', 'pairs', 'group', 'kids'];
export const wants = q => { const p = new URLSearchParams(q); return IDS.includes(p.get('training')) || p.get('step') === '1' || !p.has('what') && !p.has('players') && !(p.has('step') && IDS.includes(p.get('program'))); };
// The same choice for the next visit, for 30 days: the training, how many, the package, the time of day and the days. Never a price (it is looked up again) and never anything about the person.
// Only an offer on the home page ("continue your choice"): an address that names a choice always wins over it, and a monthly group is never opened by itself
const KEEP = 30 * 864e5, OK = { program: /^(individual|pairs|group|kids)$/, what: /^(single|pack|month)$/, players: /^[1-4]$/, group: /^[a-z]+-\d(-\d)?$/, time: /^(day|evening)$/, days: /^[1-7](\.[1-7])*$/ };
const clean = q => { const p = new URLSearchParams(q), r = new URLSearchParams(); for (const k in OK) if (OK[k].test(p.get(k) || '')) r.set(k, p.get(k)); return r; };
const whole = r => r.get('what') === 'month' ? r.has('group') : r.has('what') && r.has('players') && r.has('time');
export const remember = q => { const r = clean(q); try { if (!whole(r)) return; if (!r.has('program')) r.set('program', r.get('what') === 'month' ? r.get('group').split('-')[0] : ['individual', 'pairs', 'group', 'group'][r.get('players') - 1]); if (!r.has('days') && r.get('what') === 'single' && r.get('players') === '1' && r.get('time') === 'day') return localStorage.removeItem('last'); localStorage.setItem('last', JSON.stringify({ q: r.toString(), t: Date.now() })); } catch {} };
export const lately = () => { try { const x = JSON.parse(localStorage.getItem('last')), r = x && clean(x.q); return r && Date.now() - x.t < KEEP && whole(r) && r.has('program') ? r.toString() : ''; } catch { return ''; } };
export const forget = () => { try { localStorage.removeItem('last'); ['cfg', 'bk', 'goal'].forEach(k => sessionStorage.removeItem(k)); } catch {} };
// What to work on, brought from Padel Lab. A sentence for WhatsApp, for this visit only; it never changes the training or the price, and it can be taken off
export const goal = { get: () => { try { return sessionStorage.getItem('goal') || ''; } catch { return ''; } }, set: g => { try { g ? sessionStorage.setItem('goal', g) : sessionStorage.removeItem('goal'); } catch {} } };
// The last private choice of this visit. A monthly group or the academy is never brought back by itself: those open only from a link that names them
export const keepChoice = q => { try { if (new URLSearchParams(q).get('what') !== 'month') sessionStorage.setItem('cfg', q); } catch {} };
export const kept = () => { try { const q = sessionStorage.getItem('cfg') || ''; return new URLSearchParams(q).get('what') === 'month' ? '' : q; } catch { return ''; } };
