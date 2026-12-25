// Slaat een aanmelding voor de wachtlijst op in Supabase.
const clean = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n);

module.exports = async (req, res) => {
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return res.status(405).json({ ok: false }); }
  let b = req.body;
  try { if (typeof b === 'string') b = JSON.parse(b || '{}'); } catch (e) { b = null; }
  if (!b || typeof b !== 'object') return res.status(400).json({ ok: false, error: 'invoer' });

  const naam = clean(b.naam, 120);
  const email = clean(b.email, 200).toLowerCase();
  if (!naam || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return res.status(400).json({ ok: false, error: 'naam of e-mail ontbreekt' });

  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) return res.status(503).json({ ok: false, error: 'opslag niet gekoppeld' });

  const via = clean(b.via, 20).toLowerCase();
  const rec = {
    naam, email,
    instagram: clean(b.instagram, 60).replace(/^@+/, '') || null,
    lijst: clean(b.lijst, 20) === 'VIP' ? 'VIP' : 'Wachtlijst',
    via: ['bram', 'joe', 'leon', 'levi', 'robert'].indexOf(via) >= 0 ? via : 'direct'
  };
  try {
    const r = await fetch(url.replace(/\/$/, '') + '/rest/v1/mastermind_leads?on_conflict=email', {
      method: 'POST',
      headers: { apikey: key, Authorization: 'Bearer ' + key, 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify(rec)
    });
    if (!r.ok) throw new Error('opslag ' + r.status);
    return res.status(200).json({ ok: true });
  } catch (e) {
    return res.status(502).json({ ok: false, error: 'opslaan mislukt' });
  }
};
