// Telt een bezoek aan de site, per dag en per pagina.
const sb = require('./_sb');

module.exports = async (req, res) => {
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return res.status(405).end(); }
  if (!sb.ready()) return res.status(204).end();
  const p = sb.clean(sb.body(req).pad, 20).toLowerCase();
  const pad = ['bram', 'joe', 'leon', 'levi', 'robert'].indexOf(p) >= 0 ? p : 'direct';
  try { await sb.rest('rpc/mastermind_hit', { method: 'POST', body: JSON.stringify({ p: pad }) }); } catch (e) {}
  return res.status(204).end();
};
