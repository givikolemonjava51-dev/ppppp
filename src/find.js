// Does this address ask for the training finder? A link that names a training but no package leaves the choice open; one with a package goes straight to the last step of booking
export const IDS = ['individual', 'pairs', 'group', 'kids'];
export const wants = q => { const p = new URLSearchParams(q); return p.has('training') ? IDS.includes(p.get('training')) : p.get('step') === '1' || !p.has('what') && !p.has('players') && !(p.has('step') && IDS.includes(p.get('program'))); };
// The last private choice of this visit. A monthly group or the academy is never brought back by itself: those open only from a link that names them
export const keepChoice = q => { try { if (new URLSearchParams(q).get('what') !== 'month') sessionStorage.setItem('cfg', q); } catch {} };
export const kept = () => { try { const q = sessionStorage.getItem('cfg') || ''; return new URLSearchParams(q).get('what') === 'month' ? '' : q; } catch { return ''; } };
