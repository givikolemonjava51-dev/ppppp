// GET /api/free: the coach's free hours for the booking page. The club key is the environment variable BOOKANDGO_KEY, set in Vercel, and never leaves the server
import calendar from '../content/calendar.json' with { type: 'json' };
import { free } from '../lib/free.mjs';
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store'); res.setHeader('X-Robots-Tag', 'noindex');
  if (req.method !== 'GET') return res.status(405).end();
  try { const days = await free(calendar.groups); return res.status(200).json(days ? { ok: true, days } : { ok: false }); }
  catch (e) { console.error(e.message); return res.status(200).json({ ok: false }); }
}
