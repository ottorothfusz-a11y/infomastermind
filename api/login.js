// Stuurt een inloglink naar een teamlid, of ververst een inlogbewijs.
const sb = require('./_sb');

module.exports = async (req, res) => {
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return res.status(405).json({ ok: false }); }
  if (!sb.ready()) return res.status(503).json({ ok: false });
  const b = sb.body(req);
  res.setHeader('Cache-Control', 'no-store');

  if (b.refresh) {
    const r = await sb.auth('token?grant_type=refresh_token', { method: 'POST', body: JSON.stringify({ refresh_token: String(b.refresh).slice(0, 400) }) });
    if (!r.ok) return res.status(401).json({ ok: false });
    const j = await r.json();
    return res.status(200).json({ ok: true, access_token: j.access_token, refresh_token: j.refresh_token, expires_in: j.expires_in });
  }

  const email = sb.clean(b.email, 200).toLowerCase();
  if (!sb.isMail(email)) return res.status(400).json({ ok: false, error: 'e-mail' });

  if (b.code != null) {
    // De code uit de mail inwisselen voor een inlogbewijs.
    const token = String(b.code).replace(/\D/g, '').slice(0, 10);
    if (token.length < 4) return res.status(400).json({ ok: false, error: 'code' });
    for (const type of ['email', 'magiclink']) {
      const r = await sb.auth('verify', { method: 'POST', body: JSON.stringify({ type, email, token }) });
      if (r.ok) { const j = await r.json(); if (j.access_token) return res.status(200).json({ ok: true, access_token: j.access_token, refresh_token: j.refresh_token, expires_in: j.expires_in }); }
    }
    return res.status(401).json({ ok: false, error: 'code' });
  }
  try {
    // Alleen uitgenodigde adressen krijgen een link. Het antwoord is altijd hetzelfde.
    if (await sb.teamRow(email)) {
      await sb.auth('admin/users', { method: 'POST', body: JSON.stringify({ email, email_confirm: true }) }, sb.SVC);
      const host = String(req.headers['x-forwarded-host'] || req.headers.host || '');
      const back = host.split(':')[0] === 'mastermind.infoscale.io' ? 'https://mastermind.infoscale.io/' : 'https://www.infomastermind.nl/mastermind';
      await sb.auth('otp?redirect_to=' + encodeURIComponent(back), { method: 'POST', body: JSON.stringify({ email, create_user: false }) });
    }
  } catch (e) {}
  return res.status(200).json({ ok: true });
};
