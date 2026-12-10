// Avant-match (Bureau) : onze probable, absents, météo, affluence attendue, cotes. Et résumé du dernier match en images :
// les actions clés (buts, rouges, grosses occasions) dessinées sur un petit terrain. Fonctions pures, aucun tirage de la
// partie : la météo et le placement des actions viennent d'un générateur propre (srng(hsh(...))).
import type { GameState } from '../types.ts';
import { cl, hsh, srng } from '../util/random.ts';
import { attendanceAt } from '../economy/finances.ts';
import { str, xi } from '../world/ourclub.ts';
import { nextOpp } from './matchday.ts';

const esc = (s: string) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const nom = (n: string) => { const p = n.split(' '); return p.length > 1 ? p.slice(1).join(' ') : n; };
const virg = (x: number) => x.toFixed(2).replace('.', ',');

// température moyenne du mois (France), de janvier à décembre
const TEMP = [5, 6, 9, 12, 16, 19, 22, 22, 18, 13, 8, 5];

/** Météo du match : même date et même ville, même ciel */
export function meteo(d: number, lieu: string): { t: number; ciel: string } {
  const r = srng(hsh(lieu + '|' + d)), m = new Date(d).getMonth(), t = Math.round(TEMP[m] + (r() - .5) * 8);
  const hiver = m === 11 || m <= 1, x = r();
  const ciel = hiver && t <= 2 && x < .2 ? 'neige' : x < .3 ? 'ciel dégagé' : x < .55 ? 'nuageux' : x < .75 ? 'pluie' : x < .85 ? 'averses' : x < .93 ? 'vent' : 'brouillard';
  return { t, ciel };
}

/** Cotes du match de notre point de vue (victoire, nul, défaite), marge du bookmaker comprise */
export function cotes(nous: number, eux: number, dom: boolean): [number, number, number] {
  const d = nous - eux + (dom ? 2.5 : -2.5), s = 1 / (1 + Math.exp(-d / 5)), pn = .28 - .12 * Math.min(1, Math.abs(d) / 15);
  return [(1 - pn) * s, pn, (1 - pn) * (1 - s)].map(p => Math.max(1.05, Math.round(100 / (p * 1.07)) / 100)) as [number, number, number];
}

/** HTML de l'avant-match d'une journée de championnat ('' sinon) */
export function avantMatch(g: GameState): string {
  const e = g.cal?.[g.ci!];
  if (!e || e.t !== 'L') return '';
  const o = nextOpp(g);
  if (!o) return '';
  const onze = xi(g), lignes = ['G', 'D', 'M', 'A'].map(l => onze.filter(x => x.p && x.p.pos === l).map(x => nom(x.p!.n))).filter(l => l.length);
  const abs = g.sq.filter(p => p.inj || p.sus).map(p => `${nom(p.n)} (${p.inj ? `blessé, ${p.inj} sem.` : 'suspendu'})`);
  const prets = g.sq.filter(p => p.lo).length;
  const w = meteo(e.d as number, o.home ? g.club.city : o.n);
  const aff = o.home ? attendanceAt(g, o.id, 'L', 1) : 0;
  const [v, n, dd] = cotes(str(g), o.s, !!o.home);
  return `<div class="avant"><h3>Avant-match</h3>`
    + `<p><b>Onze probable</b> (${esc(g.coach.f || '')}) : ${lignes.map(l => esc(l.join(', '))).join(' – ')}</p>`
    + `<p><b>Absents</b> : ${abs.length ? esc(abs.join(', ')) : 'aucun'}${prets ? ` · ${prets} joueur${prets > 1 ? 's' : ''} prêté${prets > 1 ? 's' : ''}` : ''}</p>`
    + `<div class="avk"><span>Météo<b>${w.t} °C · ${w.ciel}</b></span>`
    + (o.home ? `<span>Affluence attendue<b>≈ ${(Math.round(aff / 100) * 100).toLocaleString('fr-FR')}</b></span>` : `<span>Déplacement<b>chez ${esc(o.n)}</b></span>`)
    + `<span>Cotes<b>V ${virg(v)} · N ${virg(n)} · D ${virg(dd)}</b></span></div></div>`;
}

type Action = { m: number; t: string; me: number; txt: string };

/** Les actions clés d'un match (au plus 6) : tous les buts, les rouges, puis les occasions */
export function actionsCles(ev: Action[]): Action[] {
  const k = ev.filter(e => e.t === 'goal' || e.t === 'red'), c = ev.filter(e => e.t === 'chance');
  return [...k, ...c.slice(0, Math.max(0, 6 - k.length))].slice(0, 6).sort((a, b) => a.m - b.m);
}

/** Résumé en images du dernier match : une petite carte par action clé ('' si le match n'en garde pas) */
export function resumeHTML(L: { ev?: Action[]; home?: boolean; label?: string }, nous: string, eux: string): string {
  if (!L || !L.ev || !L.ev.length) return '';
  const cartes = L.ev.map(a => {
    // nous attaquons à droite à domicile, à gauche à l'extérieur (comme le match en direct)
    const r = srng(hsh((L.label || '') + a.m + a.txt)), versD = a.me ? !!L.home : !L.home, col = a.me ? nous : eux;
    const gx = versD ? 117 : 3, sx = versD ? 70 + r() * 30 : 50 - r() * 30, sy = 12 + r() * 54, px = versD ? sx - 20 - r() * 25 : sx + 20 + r() * 25, py = cl(sy + (r() - .5) * 40, 8, 70);
    const but = a.t === 'goal', rouge = a.t === 'red', ey = but ? 39 : 39 + (r() < .5 ? -16 : 16) * (a.t === 'chance' ? 1 : 0);
    let s = `<svg viewBox="0 0 120 78" class="rsvg"><rect width="120" height="78" rx="4" fill="#2f8a46"/><g fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="1"><rect x="3" y="3" width="114" height="72"/><line x1="60" x2="60" y1="3" y2="75"/><circle cx="60" cy="39" r="9"/><rect x="3" y="24" width="14" height="30"/><rect x="103" y="24" width="14" height="30"/></g>`;
    if (rouge) s += `<rect x="${sx - 5}" y="${sy - 7}" width="10" height="14" rx="1.5" fill="#d33" stroke="#fff"/>`;
    else {
      s += `<path d="M${px.toFixed(1)} ${py.toFixed(1)} L${sx.toFixed(1)} ${sy.toFixed(1)}" stroke="#fff" stroke-dasharray="2 2" stroke-opacity=".8"/>`;
      s += `<path d="M${sx.toFixed(1)} ${sy.toFixed(1)} L${gx} ${ey.toFixed(1)}" stroke="${but ? '#ffd400' : '#fff'}" stroke-width="${but ? 2 : 1.2}"/>`;
      s += `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="3.2" fill="${a.me ? col : '#fff'}" stroke="${a.me ? '#fff' : col}" stroke-width="${a.me ? 1 : 1.8}"/><circle cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="3.6" fill="${a.me ? col : '#fff'}" stroke="${a.me ? '#fff' : col}" stroke-width="${a.me ? 1 : 1.8}"/>`;
      if (but) s += `<circle cx="${gx}" cy="${ey}" r="4" fill="#fff" stroke="#222"/>`;
    }
    s += '</svg>';
    const lib = but ? 'BUT' : rouge ? 'Rouge' : 'Occasion';
    return `<figure class="rcarte ${but ? 'but' : ''} ${a.me ? 'me' : ''}">${s}<figcaption><b>${a.m}'</b> <i>${lib}</i> ${esc(a.txt)}</figcaption></figure>`;
  });
  return `<h3 class="rtit">Le match en images</h3><div class="resume">${cartes.join('')}</div>`;
}
