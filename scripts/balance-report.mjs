// Rapport et garde-fous du banc d'équilibrage, communs au banc Node et au banc navigateur.

/** Bornes réalistes (sur les 5 dernières saisons). Si une valeur sort, le banc échoue. */
export const LIM = [
  { niveau: [52, 61], budget: [2, 9], eff: [20, 27] },
  { niveau: [60, 70], budget: [8, 40], eff: [20, 27] },
  { niveau: [71, 80], budget: [60, 200], eff: [20, 27] },
];
const names = ['Ligue 3', 'Ligue 2', 'Ligue 1'];

/**
 * res : liste d'entrées { year, divs } (fin de saison), { over } (renvoi) ou { stuck } (bot bloqué).
 * Affiche le tableau et renvoie la liste des problèmes (vide si tout va bien).
 * silencieux : ne rien afficher, seulement renvoyer les problèmes.
 */
export function report(res, seconds, errors = [], silencieux = false) {
  const seasons = res.filter(r => r.divs);
  const out = silencieux ? () => {} : console.log;
  out(`\n${seasons.length} saisons simulées en ${seconds.toFixed(1)} s\n`);
  if (!silencieux) console.table(seasons.map(s => Object.fromEntries([['année', s.year], ...s.divs.flatMap((d, i) =>
    [[`${names[i]} niveau`, d.niveau], [`${names[i]} budget M€`, d.budgetM], [`${names[i]} effectif`, d.effectif]])])));
  const last = seasons.slice(-5), problems = [];
  last.forEach(s => s.divs.forEach((d, i) => { const L = LIM[i];
    if (d.niveau < L.niveau[0] || d.niveau > L.niveau[1]) problems.push(`${s.year} ${names[i]} : niveau ${d.niveau} hors [${L.niveau}]`);
    if (d.budgetM < L.budget[0] || d.budgetM > L.budget[1]) problems.push(`${s.year} ${names[i]} : budget ${d.budgetM} M€ hors [${L.budget}]`);
    if (d.effectif < L.eff[0] || d.effectif > L.eff[1]) problems.push(`${s.year} ${names[i]} : effectif ${d.effectif} hors [${L.eff}]`); }));
  if (errors.length) problems.push('Erreurs JavaScript : ' + errors.slice(0, 3).join(' | '));
  if (res.some(r => r.stuck)) problems.push('Le bot est resté bloqué : ' + res.find(r => r.stuck).stuck);
  if (problems.length) out('\nÉCHEC :\n- ' + problems.join('\n- '));
  else out('\nOK : le monde reste équilibré.');
  return problems;
}
