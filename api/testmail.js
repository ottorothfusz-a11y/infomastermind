// Tijdelijk: stuurt één testuitnodiging naar de eigenaar. Wordt direct weer verwijderd.
const mail = require('./_mail');
module.exports = async (req, res) => {
  if (req.method !== 'POST' || req.headers['x-test'] !== '5449dc031cce9621b535ca43c9848edc') return res.status(404).end();
  const r = await mail.invite({ email: 'ottorothfusz@gmail.com', naam: 'Otto', rol: 'Beheerder', door: 'Otto', antwoord: 'ottorothfusz@gmail.com' });
  return res.status(r.ok ? 200 : 502).json(Object.assign({ gbs: mail.invite.toString().length > 0 }, r));
};
