// Moteur de match minute par minute (nos matchs uniquement ; les matchs IA utilisent le modèle rapide de sim.js).
// Portage fidèle de src/legacy/engine.js : même ordre des tirages au hasard, vérifié par tests/unit/engine.test.ts.
import type { AttrKey, Club, Formation, Line, MatchEvent, Player, Role, StyleKey } from '../types.ts';
import { CONS, FN, FS, LN, ROLES, STYL, type ConsigneK } from '../data/football.ts';
import { atv, fit, genOff, rl, short } from '../world/players.ts';
import { avgE, bestXI, styleFit } from '../world/lineup.ts';
import { RI, cl, hsh, pick, random, srng } from '../util/random.ts';

/** Effet de chaque style sur le moteur (pp : possession, ar/oar : taux d'attaque pour/contre,
 *  dq/sq/oq : qualité des duels et des tirs, ls : frappes lointaines, fat : fatigue) */
interface StyleMod { pp?: number; ar?: number; oar?: number; dq?: number; sq?: number; oq?: number; ls?: number; fat?: number; vit?: number; air?: number; wide?: number }
export const EMOD: Record<StyleKey, StyleMod> = {
  pos: { pp: 6, ar: .86, dq: .02, sq: 2, ls: .7 },
  pres: { pp: 3, ar: 1, oar: .93, oq: -1, fat: 1.6 },
  contre: { pp: -7, ar: 1.2, dq: .06, sq: 6, vit: 1 },
  ailes: { dq: .03, sq: 1.5, ar: 1.03, wide: 1 },
  direct: { pp: -4, ar: 1.2, dq: .01, sq: 3, ls: 1.2, air: 1 },
  bloc: { pp: -8, ar: 1.12, oar: .88, oq: -9, sq: 4, fat: .8, ls: .8 },
};
/** Ascendant d'un style sur un autre (pierre-feuille-ciseaux) */
export const EMU: Partial<Record<StyleKey, Partial<Record<StyleKey, number>>>> = {
  pres: { pos: 1.5 }, pos: { bloc: 1.5 }, contre: { pres: 1.5, pos: 1 }, direct: { pres: 1 }, bloc: { contre: 1.5 }, ailes: { bloc: 1 },
};
/** Poids de chaque poste comme porteur d'attaque, défenseur, tireur */
export const ATKW: Record<Role, number> = { BU: 3, AG: 2.6, AD: 2.6, MOC: 2.4, MG: 1.8, MD: 1.8, MC: 1.3, MDC: .5, DG: .9, DD: .9, DC: .3, GB: 0 };
export const DEFW: Record<Role, number> = { DC: 3, DG: 2, DD: 2, MDC: 2, MC: 1, MG: .8, MD: .8, MOC: .5, AG: .3, AD: .3, BU: .2, GB: 0 };
export const SHW: Record<Role, number> = { BU: 3, MOC: 1.8, AG: 1.6, AD: 1.6, MC: 1, MG: 1, MD: 1, MDC: .4, DC: .5, DG: .3, DD: .3, GB: 0 };
/** Côté du terrain des postes excentrés */
export const SIDE: Partial<Record<Role, 'L' | 'R'>> = { DG: 'L', MG: 'L', AG: 'L', DD: 'R', MD: 'R', AD: 'R' };
const OPP = { L: 'R', R: 'L' } as const;

/** Un joueur de la composition transmise au moteur */
export interface XIEntry { p: Player; pos: Line; sl?: Role; fit?: number; e: number }
/** Une équipe telle que préparée avant le match (ourMatch ou oppSide) */
export interface SideInput {
  name: string;
  me: boolean;
  xi: XIEntry[];
  f?: Formation | string;
  sty?: StyleKey | string;
  bench: Player[];
  /** Bonus de niveau (force du club, forme, hasard) */
  bonus: number;
  /** Consigne du président (notre club, gros match) : ses effets s'ajoutent à ceux du style */
  cons?: ConsigneK;
}
/** Un joueur sur le terrain pendant le match */
export interface OnField { p: Player; pos: Line; sl: Role; e: number; min: number; y: number; out: boolean; in?: number; inj?: number }
/** Modificateurs de style appliqués, pondérés par l'adéquation de l'effectif */
interface AppliedMod { pp: number; ar: number; oar: number; dq: number; sq: number; oq: number; ls: number; fat: number; vit?: number; air?: number; wide?: number }
/** Une équipe pendant et après le match (le moteur complète l'objet reçu, comme l'original) */
export interface Side extends SideInput {
  sty: StyleKey;
  on: OnField[];
  subs: number; red: number; g: number; sh: number; sot: number; pos: number;
  home: boolean;
  /** Adéquation au style (−1 à +1) et pénalité si négative */
  sf: number; pen: number;
  M: AppliedMod;
}
export interface MatchResult { ev: MatchEvent[]; A: Side; B: Side; poss: number }

/** Onze fictif (adversaire inconnu, ex. club européen) : stable pour un même nom */
export function pseudoXI(name: string, s: number): XIEntry[] {
  const r = srng(hsh(name)), out: XIEntry[] = [];
  FS['4-4-2'].flat().forEach((sl, i) => {
    const pos = ROLES[sl][0];
    const p: Player = { id: 'x' + hsh(name + sl + i), n: pick(FN) + ' ' + pick(LN), pos, ro: sl, r: Math.round(s + (r() - .5) * 8), age: 25 } as Player;
    p.o = genOff(pos, sl);
    out.push({ p, pos, sl, fit: 1, e: p.r });
  });
  return out;
}

/**
 * Prépare l'adversaire : son meilleur onze s'il existe dans le monde (avec un bonus pour atteindre
 * la force oppS), sinon un onze fictif. clubs = G.clubs, myName = G.club.name.
 */
export function oppSide(opp: string, oppS: number, clubs: Record<string, Club>, myName: string): SideInput {
  const c = clubs[opp];
  const name = (opp === 'ME' ? myName : clubs[opp] ? clubs[opp].n : opp) || opp;
  let xi: XIEntry[], bonus = 0;
  if (c) {
    const L = bestXI(c.sq, c.f, false);
    bonus = oppS - avgE(L);
    xi = L.filter(x => x.p) as XIEntry[];
  } else {
    xi = pseudoXI(name, oppS);
    bonus = 0;
  }
  return {
    name, me: false, xi, f: c ? c.f : '4-4-2', sty: c ? c.sty || 'pos' : 'pos',
    bench: c ? c.sq.filter(p => !xi.some(x => x.p === p) && !p.inj && !p.sus).sort((a, b) => b.r - a.r).slice(0, 9) : [],
    bonus,
  };
}

/** Tirage pondéré : chaque élément a une chance proportionnelle à f(x) (au moins 0,01) */
function pickW<T>(arr: T[], f: (x: T) => number): T | null {
  if (!arr.length) return null;
  const t = arr.reduce((a, x) => a + Math.max(.01, f(x)), 0);
  let q = random() * t;
  for (const x of arr) {
    q -= Math.max(.01, f(x));
    if (q <= 0) return x;
  }
  return arr[arr.length - 1];
}

/** Met une équipe en place : joueurs sur le terrain, compteurs, effets de style */
function setup(S: SideInput, home: boolean): Side {
  const T = S as Side;
  T.on = S.xi.map(x => ({ p: x.p, pos: x.pos, sl: x.sl || (x.p ? rl(x.p) : 'MC'), e: x.e, min: 0, y: 0, out: false }));
  T.subs = 0; T.red = 0; T.g = 0; T.sh = 0; T.sot = 0; T.pos = 0; T.home = home;
  T.sty = STYL[S.sty as StyleKey] ? (S.sty as StyleKey) : 'pos';
  T.sf = styleFit(T.on, T.sty, T.f || '4-4-2');
  const k = cl(.5 + T.sf * .8, -.2, 1.3), m = EMOD[T.sty];
  const sc = (v: number | undefined, d: number) => (v == null ? d : d + (v - d) * k);
  T.M = { pp: sc(m.pp, 0), ar: sc(m.ar, 1), oar: sc(m.oar, 1), dq: sc(m.dq, 0), sq: sc(m.sq, 0), oq: sc(m.oq, 0), ls: sc(m.ls, 1), fat: sc(m.fat, 1), vit: m.vit, air: m.air, wide: m.wide };
  T.pen = Math.max(0, -T.sf) * 3;
  if (S.cons) { // consigne du président : aucun tirage au hasard, rien ne change sans consigne
    const c = CONS[S.cons].mod;
    T.M.pp += c.pp ?? 0; T.M.ar *= c.ar ?? 1; T.M.oar *= c.oar ?? 1; T.M.dq += c.dq ?? 0; T.M.oq += c.oq ?? 0; T.M.fat *= c.fat ?? 1;
  }
  return T;
}

/**
 * Joue un match. A reçoit, B se déplace ; hb = avantage du terrain pour A (0 sur terrain neutre).
 * Les objets A et B sont complétés (buts, tirs, joueurs sur le terrain…) et renvoyés, comme dans l'original.
 */
export function engine(Ain: SideInput, Bin: SideInput, hb: number): MatchResult {
  const A = setup(Ain, true), B = setup(Bin, false), sides = [A, B];
  const MU = (a: Side, b: Side) => EMU[a.sty]?.[b.sty] || 0;
  const ev: MatchEvent[] = [], end = 90 + RI(2, 5);
  /** Attribut effectif d'un joueur sur le terrain (sa note du jour corrige l'attribut) */
  const at = (s: OnField, k: AttrKey) => (s.p ? atv(s.p, k) + (s.e - s.p.r) : s.e);
  const live = (S: Side) => S.on.filter(x => !x.out);
  /** Puissance du moment : niveau des présents, bonus, terrain, expulsions, style mal adapté */
  const pw = (S: Side) => live(S).reduce((t, x) => t + x.e, 0) / 11 + S.bonus + (S.home ? hb : 0) - S.red * 2.5 - S.pen;
  const gk = (S: Side) => live(S).find(x => x.pos === 'G') || live(S)[0];
  const me = (S: Side): 0 | 1 => (S.me ? 1 : 0);

  const sub = (S: Side, o: OnField, m: number, why: string) => {
    if (S.subs >= 5 || !S.bench.length) return;
    let bi = -1, bv = -1e9;
    S.bench.forEach((p, i) => {
      if (p.inj || p.sus) return;
      const f = fit(p, o.sl);
      if (o.sl === 'GB' && f < .9) return;
      const v = p.r - (1 - f) * 35;
      if (v > bv) { bv = v; bi = i; }
    });
    if (bi < 0) return;
    const p = S.bench.splice(bi, 1)[0], f = fit(p, o.sl);
    S.subs++;
    o.out = true;
    o.min = m;
    S.on.push({ p, pos: o.pos, sl: o.sl, e: p.r - (1 - f) * 35 - (S.me ? Math.max(0, 85 - (p.fit ?? 100)) / 4 : 0), min: 0, y: 0, out: false, in: m });
    ev.push({ m, t: 'sub', me: me(S), txt: `${why} : ${short(p.n)} remplace ${short(o.p.n)}` });
  };

  for (let m = 1; m <= end; m++) {
    // Fatigue après l'heure de jeu
    if (m > 55) sides.forEach(S => live(S).forEach(x => { if (x.p) x.e -= (1.2 - atv(x.p, 'PHY') / 100) * .06 * S.M.fat; }));
    // Changements : le joueur le plus émoussé sort
    if (m === 62 || m === 72 || m === 80) sides.forEach(S => {
      const tired = live(S).filter(x => x.pos !== 'G').sort((a, b) => (a.e - (a.p ? a.p.r : 0)) - (b.e - (b.p ? b.p.r : 0)))[0];
      const losing = S.g < sides[S === A ? 1 : 0].g;
      if (tired && (random() < .75 || losing)) sub(S, tired, m, losing && m > 70 ? 'Changement offensif' : 'Changement');
    });

    // Qui a le ballon cette minute ?
    const pa = pw(A), pb = pw(B), pA = 1 / (1 + Math.exp(-((pa + A.M.pp) - (pb + B.M.pp)) / 22));
    const S = random() < pA ? A : B, O = S === A ? B : A;
    S.pos++;
    // Pas d'action dangereuse : la minute s'arrête là (ni blessure ni rouge direct tirés)
    if (random() > .56 * S.M.ar * O.M.oar) continue;
    const adv = (S === A ? pa - pb : pb - pa) + MU(S, O) - MU(O, S);
    const atk = pickW(live(S).filter(x => x.pos !== 'G'), x => (ATKW[x.sl] ?? 1) * (S.M.wide && SIDE[x.sl] ? 1.6 : 1) * (S.M.air && x.sl === 'BU' ? 1.6 : 1) * (S.sty === 'pos' && (x.sl === 'MOC' || x.sl === 'MC') ? 1.4 : 1) * Math.pow(at(x, S.M.vit ? 'VIT' : 'DRI') / 60, 2));
    if (!atk) continue;
    const sd = SIDE[atk.sl];
    const def = pickW(live(O).filter(x => x.pos !== 'G'), x => (DEFW[x.sl] ?? 1) * (sd && SIDE[x.sl] === OPP[sd] ? 2.5 : 1));
    if (!def) continue;
    const aerial = !!S.M.air && atk.sl === 'BU' && random() < .5;
    // Duel attaquant / défenseur
    const d = aerial
      ? (at(atk, 'PHY') * .6 + at(atk, 'TIR') * .4) - (at(def, 'PHY') * .5 + at(def, 'DEF') * .5) + adv * .35
      : (S.M.vit ? (at(atk, 'VIT') * .7 + at(atk, 'DRI') * .3) : (at(atk, 'DRI') * .5 + at(atk, 'VIT') * .5)) - (at(def, 'DEF') * .7 + at(def, 'VIT') * .3) + adv * .35;
    const dw = 1 / (1 + Math.exp(-d / 28));
    if (random() < dw * .6 + S.M.dq) {
      // Occasion : tir de l'attaquant ou d'un partenaire
      const sh = random() < .55 ? atk : pickW(live(S).filter(x => x.pos !== 'G' && x !== atk), x => (SHW[x.sl] ?? 1) * Math.pow(at(x, 'TIR') / 60, 2)) || atk;
      const as = sh !== atk ? atk : (random() < .5 ? pickW(live(S).filter(x => (x.pos === 'M' || SIDE[x.sl]) && x !== sh), x => at(x, 'PAS')) : null);
      const g = gk(O), q = at(sh, 'TIR') - (g ? (at(g, 'PLO') + at(g, 'REF')) / 2 : 40) + adv * .25 + S.M.sq + O.M.oq;
      S.sh++;
      const onT = random() < cl(.4 + q / 300, .25, .58);
      if (onT) {
        S.sot++;
        if (random() < cl(.37 + q / 260, .18, .55)) {
          S.g++;
          const how = aerial ? 'de la tête' : sd && as && SIDE[as.sl] ? 'sur un centre' : S.sty === 'contre' && random() < .5 ? 'en contre' : '';
          ev.push({ m, t: 'goal', me: me(S), sc: sh.p, as: as && as.p, txt: `But de ${sh.p.n}${how ? ' ' + how : ''}${as ? ' (passe de ' + short(as.p.n) + ')' : ''}${S.me ? '' : ' (' + S.name + ')'}` });
        } else ev.push({ m, t: 'chance', me: me(S), txt: `${aerial ? 'Tête' : 'Frappe'} de ${short(sh.p.n)}, ${pick(['arrêt de', 'parade de', 'bien capté par'])} ${g ? short(g.p.n) : 'le gardien'}`, sv: g });
      } else if (random() < .4) ev.push({ m, t: 'chance', me: me(S), txt: `${aerial ? 'Tête' : pick(['Frappe', 'Reprise'])} de ${short(sh.p.n)}, ${pick(['à côté', 'au-dessus', 'sur le poteau'])}` });
    } else if (random() < .12 * S.M.ls) {
      // Frappe lointaine
      const lsh = pickW(live(S).filter(x => x.pos === 'M' || x.pos === 'A'), x => Math.pow(at(x, 'TIR') / 60, 2));
      if (lsh) {
        const g = gk(O), q = at(lsh, 'TIR') - (g ? (at(g, 'PLO') + at(g, 'REF')) / 2 : 40) - 12;
        S.sh++;
        if (random() < cl(.33 + q / 220, .15, .5)) {
          S.sot++;
          if (random() < cl(.2 + q / 170, .06, .35)) {
            S.g++;
            ev.push({ m, t: 'goal', me: me(S), sc: lsh.p, as: null, txt: `But de ${lsh.p.n} d’une frappe lointaine${S.me ? '' : ' (' + S.name + ')'}` });
          } else ev.push({ m, t: 'chance', me: me(S), txt: `Frappe lointaine de ${short(lsh.p.n)}, ${g ? short(g.p.n) : 'le gardien'} détourne`, sv: g });
        }
      }
    } else if (random() < .09) {
      // Faute du défenseur : jaune, ou deuxième jaune et expulsion
      const f = def;
      if (f.y) {
        f.out = true; f.min = m; O.red++;
        ev.push({ m, t: 'red', me: me(O), p: f.p, txt: `Deuxième jaune et expulsion de ${f.p.n}` });
      } else {
        f.y = 1;
        ev.push({ m, t: 'yel', me: me(O), p: f.p, txt: `Carton jaune pour ${f.p.n}` });
      }
    }
    // Blessure (plus fréquente avec un style très physique)
    if (random() < .0009 * (S.M.fat > 1.2 ? 1.4 : 1)) {
      const v = pick(live(S).filter(x => x.p)) as OnField | undefined;
      if (v) {
        ev.push({ m, t: 'inj', me: me(S), p: v.p, txt: `${v.p.n} se blesse` });
        v.out = true; v.min = m;
        if (S.subs < 5 && S.bench.length) sub(S, { ...v, out: false, p: v.p }, m, 'Blessure');
        v.inj = 1;
      }
    }
    // Carton rouge direct
    if (random() < .0012) {
      const f = pick(live(O).filter(x => x.p && x.pos !== 'G')) as OnField | undefined;
      if (f) {
        f.out = true; f.min = m; O.red++;
        ev.push({ m, t: 'red', me: me(O), p: f.p, txt: `Carton rouge direct pour ${f.p.n}` });
      }
    }
  }
  // Minutes jouées
  sides.forEach(S => S.on.forEach(x => {
    if (!x.out) x.min = x.in ? end - x.in : end;
    else if (x.in) x.min = x.min - x.in;
  }));
  const tp = A.pos + B.pos || 1;
  return { ev, A, B, poss: Math.round(A.pos / tp * 100) };
}
