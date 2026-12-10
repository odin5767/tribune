// Palmarès du football français et statistiques de notre club sur toute la partie (étape 5).
// Le palmarès (g.wh) n'est tenu que si le réglage g.opt.hist est posé (completer() : nouvelles parties et anciennes
// sauvegardes ; pas newGame : empreintes et tests d'équivalence inchangés). Aucun tirage au hasard global.
import type { GameState, PalmSaison } from '../types.ts';
import { DIV } from '../data/football.ts';
import { hsh, srng } from '../util/random.ts';
import { table } from './standings.ts';

const nomDe = (g: GameState, id: string): string => id === 'ME' ? g.club.name : g.clubs[id]?.n ?? g.gone?.[id]?.n ?? id;

/**
 * Inscrit la saison qui s'achève (classements finals, avant montées et descentes). Coupe de France : notre victoire, ou le
 * club qui nous a battus en finale, sinon un club de L1 ou de L2 tiré selon sa force (générateur propre à la saison).
 */
export function palmares(g: GameState): void {
  if (!g.opt?.hist || !g.tab) return;
  const y = g.year;
  if ((g.wh ??= []).some(s => s.y === y)) return;
  const ch = [0, 1, 2].map(d => { const id = table(g, d)[0]?.id; return { id, n: nomDe(g, id) }; });
  let cdf: PalmSaison['cdf'];
  const fin = g.cup?.hist.find(h => h.k === 9);
  if (fin && fin.won) cdf = { id: 'ME', n: g.club.name };
  else if (fin) { const id = Object.keys(g.clubs).find(k => g.clubs[k].n === fin.opp); if (id) cdf = { id, n: fin.opp }; }
  if (!cdf) {
    const ids = [...g.L[2], ...g.L[1]].filter(x => x !== 'ME' && g.clubs[x]), rg = srng(hsh('cdf|' + y));
    const w = ids.map(id => Math.max(1, g.clubs[id].s - 55) ** 3);
    let x = rg() * w.reduce((a, b) => a + b, 0), id = ids[0];
    for (let i = 0; i < ids.length; i++) { x -= w[i]; if (x <= 0) { id = ids[i]; break; } }
    if (id) cdf = { id, n: g.clubs[id].n };
  }
  g.wh.push({ y, ch, ...(cdf ? { cdf } : {}) });
}

/** Titres d'un club : années de champion par division (L3, L2, L1) et de Coupe de France */
export function titres(g: GameState, id: string): { ch: number[][]; cdf: number[] } {
  const ch: number[][] = [[], [], []], cdf: number[] = [];
  for (const s of g.wh || []) { s.ch.forEach((c, d) => { if (c.id === id) ch[d].push(s.y); }); if (s.cdf?.id === id) cdf.push(s.y); }
  return { ch, cdf };
}
/** Le palmarès d'un club en une phrase ('' sans titre) */
export function titresTxt(g: GameState, id: string): string {
  const t = titres(g, id), yrs = (a: number[]) => a.length > 4 ? `${a.slice(0, 4).join(', ')}…` : a.join(', ');
  return [2, 1, 0].filter(d => t.ch[d].length).map(d => `${t.ch[d].length} × champion de ${DIV[d].n} (${yrs(t.ch[d])})`)
    .concat(t.cdf.length ? [`${t.cdf.length} Coupe${t.cdf.length > 1 ? 's' : ''} de France (${yrs(t.cdf)})`] : []).join(' · ');
}

/** Ce qu'affiche l'onglet Histoire : palmarès (dernière saison d'abord), clubs les plus titrés, parcours et chiffres du club */
export function histoireVue(g: GameState) {
  const wh = g.wh || [];
  const saisons = wh.slice().reverse().map(s => ({ y: s.y, ch: [2, 1, 0].map(d => ({ n: s.ch[d]?.n ?? '—', me: s.ch[d]?.id === 'ME' })), cdf: s.cdf ? { n: s.cdf.n, me: s.cdf.id === 'ME' } : { n: '—', me: false } }));
  const cnt: Record<string, { n: string; t: number[] }> = {};
  for (const s of wh) {
    const add = (c: { id: string; n: string } | undefined, k: number) => { if (!c) return; (cnt[c.id] ??= { n: c.id === 'ME' ? g.club.name : g.clubs[c.id]?.n ?? c.n, t: [0, 0, 0, 0] }).t[k]++; };
    add(s.ch[2], 0); add(s.cdf, 1); add(s.ch[1], 2); add(s.ch[0], 3);
  }
  const top = Object.entries(cnt).map(([id, v]) => ({ id, n: v.n, t: v.t, me: id === 'ME' }))
    .sort((a, b) => b.t[0] - a.t[0] || b.t[1] - a.t[1] || b.t[2] - a.t[2] || b.t[3] - a.t[3] || a.n.localeCompare(b.n)).slice(0, 10);
  // parcours : place au classement national (1 = champion de L1 ; L1 1-18, L2 19-36, L3 37-54, National 2 au-delà)
  const DV: Record<string, number> = { 'Ligue 1': 2, 'Ligue 2': 1, 'Ligue 3': 0 };
  const h = g.hist, place = h.map(x => x.d in DV ? (2 - DV[x.d]) * 18 + x.r : 54 + x.r);
  const pts = h.length > 1 ? place.map((p, i) => `${(i / (h.length - 1) * 100).toFixed(1)},${(Math.min(p, 70) / 70 * 40).toFixed(1)}`).join(' ') : '';
  const par = [2, 1, 0].map(d => h.filter(x => x.d === DIV[d].n).length), n2 = h.filter(x => !(x.d in DV)).length;
  const att = (g.fin || []).map(f => (f as { att?: number }).att || 0).filter(Boolean);
  return {
    saisons, top, pts, nb: h.length, par, n2,
    best: h.length ? Math.min(...place) : 0,
    att: att.length ? Math.round(att.reduce((a, b) => a + b, 0) / att.length) : 0, attMax: att.length ? Math.max(...att) : 0,
  };
}
