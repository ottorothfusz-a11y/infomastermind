// Gedeelde hulpfuncties voor de Supabase-koppeling.
const BASE = (process.env.SUPABASE_URL || '').replace(/\/$/, '');
const SVC = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY;
const ANON = process.env.SUPABASE_ANON_KEY || process.env.SUPABASE_PUBLISHABLE_KEY;

const rest = (path, opt) => {
  const o = opt || {};
  return fetch(BASE + '/rest/v1/' + path, Object.assign({}, o, { headers: Object.assign({ apikey: SVC, Authorization: 'Bearer ' + SVC, 'Content-Type': 'application/json' }, o.headers || {}) }));
};
const auth = (path, opt, key) => {
  const o = opt || {}; const k = key || ANON;
  return fetch(BASE + '/auth/v1/' + path, Object.assign({}, o, { headers: Object.assign({ apikey: k, Authorization: 'Bearer ' + k, 'Content-Type': 'application/json' }, o.headers || {}) }));
};
const body = (req) => { let b = req.body; try { if (typeof b === 'string') b = JSON.parse(b || '{}'); } catch (e) { b = null; } return b && typeof b === 'object' ? b : {}; };
const clean = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n);
const isMail = (s) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s);

async function teamRow(email) {
  const q = await rest('mastermind_team?select=email,naam,rol&email=eq.' + encodeURIComponent(email));
  if (!q.ok) return null;
  const rows = await q.json();
  return rows[0] || null;
}
// Geeft het teamlid terug dat bij het inlogbewijs hoort, of null.
async function member(req) {
  const h = req.headers.authorization || '';
  const t = h.indexOf('Bearer ') === 0 ? h.slice(7) : '';
  if (!t || !BASE || !SVC || !ANON) return null;
  const r = await fetch(BASE + '/auth/v1/user', { headers: { apikey: ANON, Authorization: 'Bearer ' + t } });
  if (!r.ok) return null;
  const u = await r.json();
  const email = String(u.email || '').toLowerCase();
  return email ? teamRow(email) : null;
}
module.exports = { BASE, SVC, ANON, rest, auth, body, clean, isMail, teamRow, member, ready: () => !!(BASE && SVC && ANON) };
