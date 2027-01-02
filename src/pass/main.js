// The training pass: the chosen training as a picture, 1080 x 1350, to keep or to send to a friend.
// Fetched only when somebody asks for it (src/booking.js). Everything on it comes from the summary on the page, so a price can never differ.
// It says "awaiting confirmation" on purpose: it is an offer, never a receipt. Nothing about the visitor is on it
const W = 1080, H = 1350, P = 72, NAVY = '#172554', DEEP = '#0D1738', BLUE = '#3455F5', LIME = '#DDFB42', PAPER = '#F5F5EF', SOFT = '#B9C2E6';
const HEAD = '"PWG Head",sans-serif', TEXT = '"PWG Text",sans-serif', NUM = '"PWG Num","PWG Head",sans-serif', SHOW = '"PWG Display",sans-serif';
const photo = async src => { const i = new Image(); i.src = src; await i.decode(); return i; };
export const draw = async d => {
  const all = [d.title, d.tag, d.total, d.incl, d.items, d.place, d.address, d.host, ...d.facts.flat(), ...d.money.flat()].join(' ') + ' 0123456789,.₾≈–';
  const [pic] = await Promise.all([photo(d.photo).catch(() => null), ...[`700 40px ${HEAD}`, `800 40px ${HEAD}`, `600 40px ${TEXT}`, `500 40px ${TEXT}`, `800 40px ${NUM}`, `900 40px ${SHOW}`, `800 40px ${SHOW}`].map(f => document.fonts.load(f, all + ' PADEL WITH GIVIKO'))]);
  const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); x.textBaseline = 'alphabetic';
  // the largest size that fits, so a long Georgian word or a five-digit price never leaves its place
  const text = (s, l, y, w, size, font, color, align = 'left') => { const [weight, fam] = font; let z = size; do { x.font = `${weight} ${z}px ${fam}`; } while (x.measureText(s).width > w && --z > 14); x.fillStyle = color; x.textAlign = align; x.fillText(s, l, y); return x.measureText(s).width; };
  const poly = (pts, fill) => { x.beginPath(); pts.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.closePath(); if (fill) { x.fillStyle = fill; x.fill(); } };
  x.fillStyle = NAVY; x.fillRect(0, 0, W, H);
  // the court behind the text
  x.save(); x.translate(330, 420); x.scale(3.3, 3.3); x.strokeStyle = 'rgba(245,245,239,.06)'; x.lineWidth = 2.4; x.stroke(new Path2D('M10 290 80 20H190L300 290M28 220H272M58 104H224M135 20V290')); x.restore();
  // the photo, cut along the brand's diagonal
  const edge = [[0, 0], [W - 130, 0], [W, 130], [W, 296], [0, 382]];
  x.save(); poly(edge); x.clip(); x.fillStyle = BLUE; x.fillRect(0, 0, W, 410);
  if (pic) { const k = Math.max(W / pic.naturalWidth, 410 / pic.naturalHeight), w = pic.naturalWidth * k, h = pic.naturalHeight * k; x.drawImage(pic, (W - w) / 2, (410 - h) * .32, w, h); }
  const g = x.createLinearGradient(0, 180, 0, 410); g.addColorStop(0, 'rgba(23,37,84,0)'); g.addColorStop(1, 'rgba(23,37,84,.55)'); x.fillStyle = g; x.fillRect(0, 0, W, 410); x.restore();
  poly([[W - 130, 0], [W, 0], [W, 130]], LIME);
  // logo
  x.save(); x.translate(P - 2, 414); x.scale(1.02, 1.02); x.translate(-14, -14); x.strokeStyle = '#fff'; x.lineWidth = 10; x.stroke(new Path2D('M72 20H20V80H80V50H52')); x.fillStyle = LIME; x.beginPath(); x.arc(80, 31, 7, 0, 7); x.fill(); x.restore();
  x.letterSpacing = '4px'; text('PADEL WITH', P + 92, 436, 300, 20, [800, SHOW], '#fff'); x.letterSpacing = '0px'; text('GIVIKO', P + 90, 483, 300, 50, [900, SHOW], '#fff');
  // what this is
  x.font = `700 26px ${HEAD}`; const tw = Math.min(460, x.measureText(d.tag).width) + 52; x.beginPath(); x.roundRect(W - P - tw, 420, tw, 58, 18); x.fillStyle = 'rgba(221,251,66,.14)'; x.fill(); text(d.tag, W - P - tw / 2, 458, 460, 26, [700, HEAD], LIME, 'center');
  text(d.title, P, 572, W - 2 * P, 62, [800, HEAD], '#fff');
  // what is left over when there are fewer lines goes between the blocks
  const rows = d.money.filter(m => !m[2]).slice(0, 2), gift = d.money.find(m => m[2]), air = (2 - rows.length) * 58;
  // the facts, in two columns
  const col = (W - 2 * P - 40) / 2; d.facts.slice(0, 4).forEach(([a, b], i) => { const l = P + (i % 2) * (col + 40), y = 634 + air * .2 + (i >> 1) * 90; text(a, l, y, col, 26, [500, TEXT], SOFT); text(b, l, y + 38, col, 33, [700, HEAD], '#fff'); });
  const top = 634 + air * .45 + 90 + 72;
  // the tear line of a ticket
  x.strokeStyle = 'rgba(245,245,239,.34)'; x.lineWidth = 3; x.setLineDash([12, 11]); x.beginPath(); x.moveTo(P, top); x.lineTo(W - P, top); x.stroke(); x.setLineDash([]); x.fillStyle = PAPER; for (const e of [0, W]) { x.beginPath(); x.arc(e, top, 30, 0, 7); x.fill(); }
  // the price first, then the lines under it
  text(d.total, P, top + 58, W - 2 * P, 30, [600, TEXT], SOFT);
  const base = top + 190 + air * .15, pw = text(d.n, P, base, 620, 164, [800, NUM], '#fff'); text('₾', P + pw + 22, base, 130, 110, [800, NUM], LIME);
  // the saving, on a cut lime plate beside the price
  if (gift) { const l = W - P - 250, t = base - 122; poly([[l, t], [l + 222, t], [l + 250, t + 28], [l + 250, t + 124], [l, t + 124]], LIME); text(gift[0], l + 22, t + 42, 200, 25, [700, HEAD], NAVY); text(gift[1], l + 22, t + 103, 206, 56, [800, NUM], NAVY); }
  const step = 58, y0 = base + 34; rows.forEach(([a, b], i) => { const y = y0 + i * step; x.fillStyle = 'rgba(245,245,239,.18)'; x.fillRect(P, y, W - 2 * P, 2); text(a, P, y + 41, 620, 29, [500, TEXT], PAPER); text(b, W - P, y + 42, 280, 38, [800, NUM], '#fff', 'right'); });
  // what is included, where, and the address of the site
  poly([[0, H - 196], [W, H - 214], [W, H], [0, H]], DEEP); x.fillStyle = LIME; x.fillRect(0, H - 62, W, 62);
  text(`${d.incl}: ${d.items}`, P, H - 142, W - 2 * P, 27, [600, TEXT], '#fff'); text(`${d.place}, ${d.address}`, P, H - 94, W - 2 * P, 26, [500, TEXT], SOFT);
  text(d.host, P, H - 21, W - 2 * P, 29, [800, HEAD], NAVY);
  return new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(Error('blob')), 'image/png'));
};
// a phone keeps a picture through its own share sheet ("Save image"); a computer simply downloads it
const ios = /iP(hone|ad|od)/.test(navigator.userAgent) || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
const can = f => { try { return !!navigator.canShare?.({ files: [f] }); } catch { return false; } };
const load = (f, name) => { const u = URL.createObjectURL(f), a = document.createElement('a'); a.href = u; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 30000); };
// -> 'saved', 'shared', 'closed', 'again' (the browser wants one more press) or 'link' (no pictures can be shared here)
export const save = async f => { if (!ios || !can(f)) { load(f, f.name); return 'saved'; } try { await navigator.share({ files: [f] }); return 'shared'; } catch (e) { return e.name === 'AbortError' ? 'closed' : 'again'; } };
export const send = async (f, text) => { if (!can(f)) return 'link'; try { await navigator.share({ files: [f], text }); return 'shared'; } catch (e) { return e.name === 'AbortError' ? 'closed' : e.name === 'NotAllowedError' ? 'again' : 'link'; } };
