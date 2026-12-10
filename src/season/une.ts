// La une du journal local après notre dernier match (Bureau) : titre selon le score et le contexte (derby, coupe, série,
// place au classement), chapeau, petite photo dessinée. Fonction pure, aucun tirage de la partie : les variantes de titre
// viennent d'un générateur propre au match (srng(hsh(...))).
import type { GameState } from '../types.ts';
import { hsh, srng } from '../util/random.ts';
import { DIV } from '../data/football.ts';
import { table } from './standings.ts';

const esc = (s: string) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

/** « de Brest », « du Havre », « des Sables », « d'Amiens » */
export function deVille(v: string): string {
  if (/^Le /.test(v)) return 'du ' + v.slice(3);
  if (/^Les /.test(v)) return 'des ' + v.slice(4);
  if (/^La /.test(v)) return 'de ' + v;
  return /^[AEIOUYÉÈÂÎH]/i.test(v) ? 'd’' + v : 'de ' + v;
}

/** Nom du journal de la ville (toujours le même pour une ville) */
export function journal(ville: string): string {
  const J = ['L’Écho', 'La Gazette', 'Le Réveil', 'Les Nouvelles'];
  return `${J[hsh(ville || 'x') % J.length]} ${deVille(ville || 'la ville')}`;
}

/** « à Brest », « au Havre », « aux Sables » */
export const aVille = (v: string) => /^Le /.test(v) ? 'au ' + v.slice(3) : /^Les /.test(v) ? 'aux ' + v.slice(4) : 'à ' + v;

type Ctx = { N: string; O: string; V: string; A: string; n: number };
const T: Record<string, string[]> = {
  ecrase: ['{N} écrase {O}', 'Démonstration de {N} !', 'Une leçon de football', '{O} balayé par {N}'],
  victoire: ['{N} s’impose face à {O}', 'Trois points précieux pour {N}', '{N} fait le travail', 'Le bon coup de {N}'],
  nul0: ['Un nul sans saveur', 'Rien à signaler entre {N} et {O}', 'Les défenses ont eu le dernier mot'],
  nul: ['Partage des points', '{N} et {O} se neutralisent', 'Un point chacun, et des regrets'],
  defaite: ['{N} chute contre {O}', 'Coup d’arrêt pour {N}', '{N} trébuche', 'Soirée frustrante pour {N}'],
  claque: ['La claque', '{N} humilié par {O}', 'Soirée noire pour {N}', 'Naufrage face à {O}'],
  derbyV: ['{V} est en fête : le derby est pour {N} !', 'Le derby est {N} !', '{N} règne sur le derby'],
  derbyN: ['Derby sans vainqueur', 'Le derby se termine dos à dos'],
  derbyD: ['Derby perdu, la ville fait la tête', '{O} gâche le derby', 'Le derby tourne mal pour {N}'],
  serieV: ['{N} ne s’arrête plus', '{n} victoires de suite : {N} s’envole', 'Rien n’arrête {N}'],
  serieD: ['{N} ne sait plus gagner', 'La crise couve {A}', '{n} défaites de suite : l’inquiétude grandit'],
  leader: ['{N} aux commandes', '{N} en tête du championnat', 'Le fauteuil de leader pour {N}'],
  coupeV: ['{N} file au tour suivant', 'L’aventure continue en Coupe', '{N} poursuit sa route en Coupe'],
  coupeD: ['Fin de l’aventure en Coupe', '{N} sort de la Coupe', 'La Coupe s’arrête là pour {N}'],
  poV: ['{N} passe l’obstacle', 'Le rêve continue pour {N}', '{N} au bout du suspense'],
  poD: ['Le rêve s’arrête pour {N}', '{N} échoue si près du but', 'Cruelle désillusion pour {N}'],
  euroV: ['Nuit européenne magique', '{N} brille en Europe'],
  euroD: ['Leçon européenne pour {N}', 'L’Europe, un autre monde'],
};
const remplir = (t: string, c: Ctx) => t.replace(/\{N\}/g, c.N).replace(/\{O\}/g, c.O).replace(/\{V\}/g, c.V).replace(/\{A\}/g, c.A).replace(/\{n\}/g, String(c.n));

/** Données de la une : journal, surtitre, titre, chapeau ; null sans match joué */
export function une(g: GameState): { j: string; label: string; sur: string; titre: string; chapo: string; k: string } | null {
  const L = g.last as any;
  if (!L || L.us == null) return null;
  const us = L.us as number, th = L.th as number, d = us - th, k = L.k as string;
  const ville = g.club.city || g.club.name, label = String(L.label || '');
  const coupe = /Coupe|Trophée/.test(label) && !/Ligue des|Europa|Conférence/.test(label), euro = /Ligue des|Europa|Conférence/.test(label);
  const po = /Play-off|Barrage/i.test(label), ligue = !coupe && !euro && !po;
  const derby = !!(g.rival && L.oid === g.rival);
  // série en cours (forme des 5 derniers matchs)
  const f = g.form5 || []; let n = 0; for (let i = f.length - 1; i >= 0 && f[i] === k; i--) n++;
  const tab = ligue && g.tab && g.tab[g.div] ? table(g, g.div) : [], rk = tab.findIndex(t => t.id === 'ME') + 1, me = tab[rk - 1];
  const nb = tab.length, bas = rk > 0 && rk > nb - (g.div === 2 ? 2 : 3);
  const c: Ctx = { N: g.club.name, O: String(L.opp), V: ville, A: aVille(ville), n };
  let cle: string, sur = '';
  if (derby) { cle = k === 'V' ? 'derbyV' : k === 'N' ? 'derbyN' : 'derbyD'; sur = 'Derby'; }
  else if ((coupe || euro) && L.tab) { const q = /^Qualifi/.test(L.tab); cle = coupe ? (q ? 'coupeV' : 'coupeD') : (q ? 'euroV' : 'euroD'); sur = coupe ? 'Coupe' : 'Coupe d’Europe'; }
  else if (coupe && k !== 'N') { cle = k === 'V' ? 'coupeV' : 'coupeD'; sur = 'Coupe'; }
  else if (euro && k !== 'N') { cle = k === 'V' ? 'euroV' : 'euroD'; sur = 'Coupe d’Europe'; }
  // play-offs et barrages : verdict sur un match sec ou au retour (le match aller garde un titre ordinaire)
  else if (po && (L.tab || (!/aller|retour/.test(label) && k !== 'N'))) { const q = L.tab ? /^Qualifi/.test(L.tab) : k === 'V'; cle = q ? 'poV' : 'poD'; sur = /Barrage/.test(label) ? 'Barrage' : 'Play-offs'; }
  else if (n >= 3 && k === 'V') { cle = 'serieV'; sur = 'Série'; }
  else if (n >= 3 && k === 'D') { cle = 'serieD'; sur = 'Inquiétude'; }
  else if (ligue && rk === 1 && k === 'V') { cle = 'leader'; sur = 'Leader'; }
  else cle = k === 'V' ? (d >= 3 ? 'ecrase' : 'victoire') : k === 'D' ? (d <= -3 ? 'claque' : 'defaite') : (us === 0 ? 'nul0' : 'nul');
  if (!sur) sur = coupe ? 'Coupe' : euro ? 'Coupe d’Europe' : po ? (/Barrage/.test(label) ? 'Barrage' : 'Play-offs') : DIV[g.div].n;
  const r = srng(hsh(label + ':' + us + '-' + th + ':' + g.year + ':' + L.opp)), liste = T[cle];
  const titre = remplir(liste[Math.floor(r() * liste.length)], c);
  // chapeau : le score, le lieu, les buteurs, l'homme du match, la place
  const res = k === 'V' ? 'Victoire' : k === 'D' ? 'Défaite' : 'Match nul';
  let chapo = `${res} ${L.home ? `${us}-${th} à domicile` : `${us}-${th} à l’extérieur`} contre ${L.opp}`;
  chapo += L.att ? `, devant ${(L.att as number).toLocaleString('fr-FR')} spectateurs.` : '.';
  if (L.tab) chapo += ` ${L.tab}.`;
  if (rk) chapo += ` ${g.club.name} est ${rk === 1 ? '1er' : rk + 'e'} avec ${me.pts} point${me.pts > 1 ? 's' : ''}${bas ? ', dans la zone rouge' : ''}.`;
  return { j: journal(ville), label, sur, titre, chapo, k };
}

/** Petite photo dessinée : joueur bras levés (victoire), tête basse (défaite), poignée de main (nul) */
function photo(k: string, c1: string, c2: string, co: string): string {
  const joueur = (x: number, col: string, num: string, pose: 'joie' | 'tete' | 'main', dir = 1) => {
    const bras = pose === 'joie' ? `<path d="M${x - 7} 40 L${x - 14} 22 M${x + 7} 40 L${x + 14} 22" stroke="#e0b48c" stroke-width="4" stroke-linecap="round"/>`
      : pose === 'tete' ? `<path d="M${x - 7} 42 L${x - 6} 56 M${x + 7} 42 L${x + 6} 56" stroke="#e0b48c" stroke-width="4" stroke-linecap="round"/>`
        : `<path d="M${x - 7 * dir} 42 L${x - 8 * dir} 56 M${x + 7 * dir} 42 L${x + 17 * dir} 50" stroke="#e0b48c" stroke-width="4" stroke-linecap="round"/>`;
    const ty = pose === 'tete' ? 34 : 30;
    return `${bras}<rect x="${x - 8}" y="38" width="16" height="22" rx="4" fill="${col}"/><text x="${x}" y="53" font-size="9" text-anchor="middle" fill="${col === '#fff' || col === '#ffffff' ? '#222' : '#fff'}" font-family="Anton,sans-serif">${num}</text>`
      + `<rect x="${x - 7}" y="60" width="14" height="9" fill="#222"/><path d="M${x - 5} 69 L${x - 5} 80 M${x + 5} 69 L${x + 5} 80" stroke="#e0b48c" stroke-width="4"/>`
      + `<circle cx="${x}" cy="${ty}" r="6.5" fill="#e0b48c"/><path d="M${x - 6.5} ${ty - 2} Q${x} ${ty - 11} ${x + 6.5} ${ty - 2}" fill="#3a2a1e"/>`;
  };
  let s = `<svg class="unesvg" viewBox="0 0 120 80"><defs><linearGradient id="unef" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1d2733"/><stop offset=".55" stop-color="#3c4a58"/><stop offset=".55" stop-color="#2f7a3f"/><stop offset="1" stop-color="#24632f"/></linearGradient></defs>`
    + `<rect width="120" height="80" fill="url(#unef)"/>`;
  // la foule floue, aux couleurs du club
  const r = srng(hsh(c1 + c2 + k));
  for (let i = 0; i < 46; i++) s += `<circle cx="${(r() * 120).toFixed(1)}" cy="${(6 + r() * 34).toFixed(1)}" r="${(1.6 + r() * 1.6).toFixed(1)}" fill="${r() < .6 ? c1 : r() < .5 ? c2 : '#9aa3ad'}" opacity=".55"/>`;
  if (k === 'V') s += joueur(46, c1, '9', 'joie') + joueur(76, c1, '10', 'joie');
  else if (k === 'D') s += joueur(60, c1, '6', 'tete');
  else s += joueur(46, c1, '8', 'main', -1) + joueur(74, co, '5', 'main', 1);
  return s + `<rect width="120" height="80" fill="#000" opacity=".06"/></svg>`;
}

/** La une en HTML ('' sans match joué) */
export function uneHTML(g: GameState, coulAdv: string): string {
  const u = une(g);
  if (!u) return '';
  return `<div class="une ${u.k}"><div class="unem"><b>${esc(u.j)}</b><span>${esc(u.label)}</span></div>`
    + `<div class="uneb">${photo(u.k, g.club.c1, g.club.c2, coulAdv)}<div><small class="unek">${esc(u.sur)}</small><h3>${esc(u.titre)}</h3><p>${esc(u.chapo)}</p></div></div></div>`;
}
