// Tijdelijk: stuurt één testuitnodiging naar de eigenaar. Wordt direct weer verwijderd.
const mail = require('./_mail');
module.exports = async (req, res) => {
  if (req.method !== 'POST' || req.headers['x-test'] !== '985259e8ffd3b196f5e570012e6eddd5') return res.status(404).end();
  const r = await mail.invite({ email: 'ottorothfusz@gmail.com', naam: 'Otto', rol: 'Beheerder', door: 'Otto', antwoord: 'ottorothfusz@gmail.com' });
  return res.status(r.ok ? 200 : 502).json(r);
};
