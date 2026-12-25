// Gegevens en acties voor het dashboard. Alleen voor ingelogde teamleden.
const sb = require('./_sb');
const mail = require('./_mail');
const EDIT = ['Eigenaar', 'Beheerder'];
const ROLLEN = ['Beheerder', 'Scanner', 'Meekijker'];

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (!sb.ready()) return res.status(503).json({ ok: false });
  const me = await sb.member(req);
  if (!me) return res.status(401).json({ ok: false });
  const json = async (r) => (r.ok ? r.json() : []);

  if (req.method === 'GET') {
    const since = new Date(Date.now() - 60 * 864e5).toISOString().slice(0, 10);
    const [leads, team, plan, hits] = await Promise.all([
      sb.rest('mastermind_leads?select=id,naam,email,instagram,lijst,via,ig_gecheckt,aangemeld_op&order=aangemeld_op.desc&limit=5000').then(json),
      sb.rest('mastermind_team?select=email,naam,rol,foto&order=toegevoegd_op.asc').then(json),
      sb.rest('mastermind_planning?select=id,wanneer,wat&order=id.asc').then(json),
      sb.rest('mastermind_hits?select=dag,pad,n&dag=gte.' + since).then(json)
    ]);
    return res.status(200).json({ ok: true, me, leads, team, plan, hits });
  }
  if (req.method !== 'POST') { res.setHeader('Allow', 'GET, POST'); return res.status(405).json({ ok: false }); }
  if (EDIT.indexOf(me.rol) < 0) return res.status(403).json({ ok: false, error: 'alleen lezen' });

  const b = sb.body(req);
  let r = null;
  if (b.actie === 'ig') {
    r = await sb.rest('mastermind_leads?id=eq.' + Number(b.id || 0), { method: 'PATCH', body: JSON.stringify({ ig_gecheckt: !!b.aan }) });
  } else if (b.actie === 'team_erbij') {
    const email = sb.clean(b.email, 200).toLowerCase();
    if (!sb.isMail(email)) return res.status(400).json({ ok: false });
    const rol = ROLLEN.indexOf(b.rol) >= 0 ? b.rol : 'Meekijker';
    r = await sb.rest('mastermind_team?on_conflict=email', { method: 'POST', headers: { Prefer: 'resolution=ignore-duplicates' }, body: JSON.stringify({ email, naam: sb.clean(b.naam, 80) || null, rol }) });
    if (!r.ok) return res.status(502).json({ ok: false });
    const m = await mail.invite({ email, naam: sb.clean(b.naam, 80), rol, door: me.naam, antwoord: me.email });
    return res.status(200).json({ ok: true, mail: m.ok, waarom: m.ok ? undefined : m.error });
  } else if (b.actie === 'team_mail') {
    const t = await sb.teamRow(sb.clean(b.email, 200).toLowerCase());
    if (!t) return res.status(404).json({ ok: false });
    const m = await mail.invite({ email: t.email, naam: t.naam, rol: t.rol, door: me.naam, antwoord: me.email });
    return res.status(m.ok ? 200 : 502).json({ ok: m.ok, mail: m.ok, waarom: m.ok ? undefined : m.error });
  } else if (b.actie === 'team_foto') {
    const foto = String(b.foto || '');
    if (foto.indexOf('data:image/jpeg;base64,') !== 0 || foto.length > 60000) return res.status(400).json({ ok: false });
    r = await sb.rest('mastermind_team?email=eq.' + encodeURIComponent(sb.clean(b.email, 200).toLowerCase()), { method: 'PATCH', body: JSON.stringify({ foto }) });
  } else if (b.actie === 'plan_erbij') {
    const wat = sb.clean(b.wat, 200);
    if (!wat) return res.status(400).json({ ok: false });
    r = await sb.rest('mastermind_planning', { method: 'POST', body: JSON.stringify({ wanneer: sb.clean(b.wanneer, 60) || 'Nog te plannen', wat }) });
  } else if (b.actie === 'plan_weg') {
    r = await sb.rest('mastermind_planning?id=eq.' + Number(b.id || 0), { method: 'DELETE' });
  } else return res.status(400).json({ ok: false });
  return res.status(r && r.ok ? 200 : 502).json({ ok: !!(r && r.ok) });
};
