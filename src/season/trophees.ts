// Trophées de fin de saison (réglage G.opt.troph, posé par completer()) : au club, joueur et jeune de la saison (note
// moyenne sur la saison) ; dans la division, l'équipe type (4-3-3, joueurs les mieux notés, un peu plus pour les clubs du
// haut du classement) et le joueur de l'année. Ajoutés au bilan de fin de saison par seasonEnd. Aucun tirage.
import type { GameState, Player } from '../types.ts';
import { DIV } from '../data/football.ts';
import { table } from './standings.ts';
import { clubName } from '../world/ourclub.ts';

const esc = (s: string) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const virg = (x: number) => x.toFixed(1).replace('.', ',');
const moy = (p: Player) => (p.mj ? p.nt! / p.mj : 0);

type Elu = { n: string; club: string; me: boolean; pos: string; r: number; sc: number };

/** Équipe type de la division : 1 gardien, 4 défenseurs, 3 milieux, 3 attaquants */
export function equipeType(g: GameState): Elu[] {
  const tb = table(g, g.div), nb = tb.length || 18, rang: Record<string, number> = {};
  tb.forEach((t, i) => rang[t.id] = i);
  const tous: Elu[] = [];
  for (const id of g.L[g.div]) {
    const sq = id === 'ME' ? g.sq.filter(p => !p.loan) : g.clubs[id]?.sq || [];
    if (!sq.length) continue;
    // chaque joueur est jugé par rapport à son club (écart à la moyenne de ses 11 meilleurs) : les effectifs des clubs IA
    // et le nôtre ne sont pas notés sur la même échelle ; puis l'équipe type sort surtout des clubs du haut du classement
    const top = sq.map(p => p.r).sort((a, b) => b - a).slice(0, 11), ref = top.reduce((a, b) => a + b, 0) / top.length;
    const bonus = (nb - 1 - (rang[id] ?? nb / 2)) * .8;   // jusqu'à +13,6 pour le champion
    for (const p of sq) {
      // nos joueurs : la note moyenne de la saison compte (6,5 de moyenne = rien ; 7,5 = +3), s'ils ont assez joué
      const forme = id === 'ME' && (p.mj || 0) >= 8 ? (moy(p) - 6.5) * 3 : 0;
      tous.push({ n: p.n, club: clubName(g, id), me: id === 'ME', pos: p.pos, r: p.r, sc: (p.r - ref) + bonus + forme });
    }
  }
  tous.sort((a, b) => b.sc - a.sc || a.n.localeCompare(b.n));
  const pris = (pos: string, k: number) => tous.filter(e => e.pos === pos).slice(0, k);
  return [...pris('G', 1), ...pris('D', 4), ...pris('M', 3), ...pris('A', 3)];
}

/** Lignes du bilan : trophées du club et de la division (HTML en ligne : le bilan les affiche dans des <p>) */
export function trophees(g: GameState): string[] {
  const out: string[] = [], joues = g.sq.filter(p => (p.mj || 0) >= 8).sort((a, b) => moy(b) - moy(a) || b.r - a.r);
  const jds = joues[0], jeune = joues.find(p => p.age <= 21 && p !== jds);
  const club: string[] = [];
  if (jds) club.push(`<span class="tf-trc"><i>Joueur de la saison</i><b>${esc(jds.n)}</b><small>${virg(moy(jds))} de moyenne · ${jds.mj} matchs${jds.g ? ` · ${jds.g} but${jds.g > 1 ? 's' : ''}` : ''}</small></span>`);
  if (jeune) club.push(`<span class="tf-trc"><i>Meilleur jeune</i><b>${esc(jeune.n)}</b><small>${jeune.age} ans · ${virg(moy(jeune))} de moyenne</small></span>`);
  if (club.length) out.push(`<span class="tf-tro"><b class="tf-trot">Les trophées du club</b><span class="tf-trcs">${club.join('')}</span></span>`);
  const et = equipeType(g);
  if (et.length === 11) {
    const ja = [...et].sort((a, b) => b.sc - a.sc)[0], nous = et.filter(e => e.me).length;
    const ligne = (pos: string) => `<span class="tf-etl">${et.filter(e => e.pos === pos).map(e => `<span class="tf-etj${e.me ? ' me' : ''}"><b>${esc(e.n)}</b><small>${esc(e.club)}</small></span>`).join('')}</span>`;
    out.push(`<span class="tf-tro"><b class="tf-trot">Équipe type de ${DIV[g.div].n}</b>`
      + `<span class="tf-et">${ligne('A')}${ligne('M')}${ligne('D')}${ligne('G')}</span>`
      + `<span class="tf-trja">Joueur de l’année : <b>${esc(ja.n)}</b> (${esc(ja.club)})${ja.me ? ' : un des tiens !' : ''}</span>`
      + `<span class="hint">${nous ? `${nous} de tes joueurs ${nous > 1 ? 'sont' : 'est'} dans l’équipe type.` : 'Aucun de tes joueurs dans l’équipe type.'}</span></span>`);
  }
  return out;
}
