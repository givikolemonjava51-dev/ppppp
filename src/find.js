// Does this address ask for the training finder? A link that names a training but no package leaves the choice open; one with a package goes straight to the last step of booking
export const IDS = ['individual', 'pairs', 'group', 'kids'];
export const wants = q => { const p = new URLSearchParams(q); return IDS.includes(p.get('training')) || p.get('step') === '1' || !p.has('what') && !p.has('players') && !(p.has('step') && IDS.includes(p.get('program'))); };
// The same choice for the next visit: only what, how many and when, for 30 days, never anything about the person. The first answers and a monthly group are not worth keeping
const PLAIN = 'what=single&players=1&time=day', KEEP = 30 * 864e5;
const last = q => { try { const p = new URLSearchParams(q), s = ['what', 'players', 'time'].map(k => `${k}=${p.get(k) || ''}`).join('&'); if (s === PLAIN) localStorage.removeItem('last'); else if (/^what=(single|pack)&players=[1-4]&time=(day|evening)$/.test(s)) localStorage.setItem('last', JSON.stringify({ q: s, t: Date.now() })); } catch {} };
export const lately = () => { try { const x = JSON.parse(localStorage.getItem('last')); return x && Date.now() - x.t < KEEP && /^what=(single|pack)&players=[1-4]&time=(day|evening)$/.test(x.q) ? x.q : ''; } catch { return ''; } };
export const forget = () => { try { localStorage.removeItem('last'); sessionStorage.removeItem('cfg'); sessionStorage.removeItem('bk'); } catch {} };
// The last private choice of this visit. A monthly group or the academy is never brought back by itself: those open only from a link that names them
export const keepChoice = q => { try { if (new URLSearchParams(q).get('what') !== 'month') sessionStorage.setItem('cfg', q); } catch {} last(q); };
export const kept = () => { try { const q = sessionStorage.getItem('cfg') || ''; return new URLSearchParams(q).get('what') === 'month' ? '' : q; } catch { return ''; } };
