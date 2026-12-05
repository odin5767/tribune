// Bot « président passif » du banc d'équilibrage, exécuté DANS le contexte de l'ancien code (voit G, setup…).
// Il reproduit les clics de scripts/balance.mjs (même ordre de priorité) en appelant directement
// les fonctions que déclenchent ces boutons dans ui.js.
// Ordre du bot navigateur : tutoriel, célébration, match en direct, bilan (ok), National 2,
// objectif « maintien », abonnements à 70 %, choix au hasard dans les dossiers, dossier suivant, Continuer.

/** Un clic. Renvoie ce qui a été fait (ou 'over' / 'stuck'). */
function botStep() {
  if (!G) { newGame(); return 'new'; }
  G.opt.live = false;                 // pas de match en direct
  if (G.actio < 40) G.actio = 40;     // le bot est passif : on empêche le renvoi pour observer le monde
  if (G.over) return 'over';
  if (G.tuto === 1) { G.tuto = 2; act(); return 'tuto'; }
  if (G.celeb && G.celeb.length) { G.celeb.shift(); act(); return 'celeb'; }
  const m = G.modal;
  if (m && m.k === 'season') { G.dncgApp = 0; startSeason(); act(); return 'ok'; }
  if (m && m.k === 'n2') { n2Season(); act(); return 'n2'; }
  if (m && m.k === 'obj' && !G.aboStep) {   // bouton data-obj="0" : objectif maintien
    G.obj = 0; G.aboStep = 1; log(`Objectif annoncé : ${['maintien', 'top 8', G.div < 2 ? 'montée' : 'podium'][G.obj]}.`); act(); return 'obj';
  }
  if (m && m.k === 'obj') {                  // bouton data-abo="1" : abonnement à 70 % du prix
    const x = [.5, .7, .9][1], d = DIV[G.div], pr = Math.round(d.ref * x * 17), n = aboSales(x);
    G.abo = { n, rev: n * pr }; G.cash += n * pr; G.aboStep = 0; G.modal = null;
    log(`Campagne d’abonnements : ${n.toLocaleString('fr-FR')} abonnés à ${pr} €.`); genEvents(); act(); return 'abo';
  }
  if (m && m.k === 'over') return 'over';
  const ev = G.pending[0];
  if (ev && ev.out == null) {               // un choix au hasard parmi les réponses du dossier
    const chs = E[ev.id].ch(ev.c), i = Math.floor(Math.random() * chs.length), c = chs[i];
    ev.out = c.f(ev.c) || ''; log(`${E[ev.id].t} : ${c.l.toLowerCase()}.`);
    if (G.actio <= 0) { G.over = 'Les actionnaires ont voté ta révocation.'; G.modal = { k: 'over' }; }
    act(); return 'ch';
  }
  if (ev) { G.pending.shift(); act(); return 'nd'; }
  if (!m && G.cal[G.ci]) { advance(); return 'go'; }
  return 'stuck';
}

/** Photo du monde à la fin d'une saison (mêmes mesures que scripts/balance.mjs) */
function botSnap() {
  const avg = a => Math.round(a.reduce((x, y) => x + y, 0) / Math.max(1, a.length) * 10) / 10;
  return { year: G.year, div: G.div, cash: Math.round(G.cash / 1e3),
    divs: [0, 1, 2].map(d => { const ids = G.L[d].filter(x => x !== 'ME');
      const top = ids.map(i => { const q = G.clubs[i].sq.map(p => p.r).sort((a, b) => b - a).slice(0, 11); return avg(q); });
      return { niveau: avg(top), budgetM: avg(ids.map(i => G.clubs[i].bud / 1e6)), effectif: avg(ids.map(i => G.clubs[i].sq.length)) }; }) };
}
