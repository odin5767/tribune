import { describe, expect, it } from 'vitest';
import { plain } from '../legacy.ts';
import { setRandom, srng } from '../../src/util/random.ts';
import type { GameState } from '../../src/types.ts';
import { advance } from '../../src/season/advance.ts';
import { botGame, botStep } from '../../src/season/bot.ts';
import { gameHarness } from './game.ts';

// Crochet : photo de la partie avant chaque « Continuer » de l'ancien code
const HOOK = 'var __adv=[];const __ad=advance;advance=function(){__adv.push(JSON.parse(JSON.stringify(G)));return __ad()};'
  + 'function __takeAdv(){const e=__adv;__adv=[];return e}';
const { game, L, same } = gameHarness(['advance', '__takeAdv'], HOOK);

function steps(seed: number, n: number): GameState[] {
  game.setRandom(srng(seed)); game.setG(null);
  for (let i = 0; i < n; i++) if (game.L.botStep() === 'over') game.setG(null);
  return game.L.__takeAdv();
}
const ALL = [...steps(101, 800), ...steps(102, 800)].map(g => { delete g.saved; return g; });
const BASE = ALL.filter((_, i) => i % 4 === 0);

/** Notre club fort, en Ligue 1 (ou en Ligue 2), qualifié en Europe : pour que la boucle passe par l'Europe et les coupes */
function strong(g: GameState, i: number): GameState {
  const h: GameState = plain(g);
  const d = 2 - i % 2, cur = h.L.findIndex(l => l.includes('ME'));
  if (cur >= 0 && cur !== d) {
    const x = h.L[d][0], k = h.L[cur].indexOf('ME');
    h.L[cur][k] = x; h.L[d][0] = 'ME'; h.clubs[x].div = cur as GameState['div'];
    for (const t of [h.tab![cur], h.tab![d]]) if (!t) return h;
    const me = h.tab![cur].ME, rx = h.tab![d][x];
    delete h.tab![cur].ME; delete h.tab![d][x]; h.tab![cur][x] = rx; h.tab![d].ME = me;
  }
  h.div = d as GameState['div'];
  h.sq.forEach(p => { p.r = Math.min(95, p.r + 22); });
  h.euNext = ['LDC', 'LE', 'LC'][i % 3];
  h.cash += 50e6;
  return h;
}

/** Ancien code et portage joués côte à côte depuis l'état g (ou une nouvelle partie), comparés tous les `every` clics */
function lockstep(g: GameState | null, seed: number, n: number, every: number): { actions: Record<string, number>; seasons: Set<number> } {
  game.setG(g ? plain(g) : null); game.setRandom(srng(seed));
  const s = botGame(); s.g = g ? plain(g) : null; setRandom(srng(seed));
  const actions: Record<string, number> = {}, seasons = new Set<number>();
  try {
    for (let i = 0; i < n; i++) {
      const x = game.L.botStep(), y = botStep(s);
      expect(y, `clic ${i}`).toBe(x);
      actions[x] = (actions[x] || 0) + 1;
      if (x === 'over') { game.setG(null); s.g = null; }
      if (s.g) seasons.add(s.g.season);
      if (i % every === every - 1 || i === n - 1) {
        const A = plain(game.getG()) as GameState | null, B = plain(s.g) as GameState | null;
        if (A) delete A.saved;
        expect(B, `clic ${i}`).toEqual(A);
      }
    }
  } finally { setRandom(Math.random); }
  return { actions, seasons };
}

describe('Boucle « Continuer » et bot : identiques à l’original', { timeout: 400_000 }, () => {
  it(`assez d’étapes réelles (${ALL.length})`, () => expect(BASE.length).toBeGreaterThanOrEqual(50));

  it('« Continuer » sur des étapes réelles (championnat, trêve, coupe, play-offs, fin de saison, mercato d’hiver)', () => {
    const seen = new Set<string>();
    BASE.forEach((g, i) => {
      const e = g.cal![g.ci!]; seen.add(e ? e.t : 'fin');
      const h: GameState = plain(g);
      if (i % 9 === 0) h.sq = h.sq.slice(0, 13);         // effectif trop court : la réserve monte
      if (i % 11 === 0) h.coach.conf = 0;                 // démission de l'entraîneur
      if (i % 13 === 0) { h.actio = -1; }                 // révocation
      if (i % 7 === 0) delete h.inf;                      // ancienne sauvegarde sans stade détaillé
      else if (i % 5 === 0 && h.inf) {                    // salle de musculation construite, joueurs fatigués
        h.inf.lvl.mus = 1 + i % 3; h.sq.forEach((p, k) => { p.fit = 40 + k % 30; });
      }
      const [b, a] = same(h, 100 + i, G => { L.advance(); delete G.saved; }, G => advance(G));
      expect(b).toEqual(a);
    });
    expect([...seen].sort()).toEqual(expect.arrayContaining(['C', 'I', 'L', 'P']));
  });

  it('parties complètes jouées par le bot, depuis la création (2 graines, environ 30 saisons chacune)', () => {
    for (const seed of [7, 8]) {
      const r = lockstep(null, seed, 1500, 25);
      expect(r.actions.go).toBeGreaterThan(100);
      expect(r.seasons.size).toBeGreaterThan(10);
    }
  });

  it('parties complètes depuis un club fort en Ligue 1 et en Ligue 2, qualifié en Europe', () => {
    const starts = BASE.filter(g => g.modal && g.modal.k === 'season').slice(0, 2);
    const from = (starts.length ? starts : BASE.slice(0, 2)).flatMap((g, i) => [strong(g, i), strong(g, i + 1)]);
    from.forEach((g, i) => {
      const r = lockstep(g, 300 + i, 500, 10);
      expect(r.actions.go).toBeGreaterThan(50);
    });
  });
});

describe('Boucle « Continuer » : règles (sens)', { timeout: 120_000 }, () => {
  it('rien ne bouge tant qu’un dossier, une fenêtre ou la fin de partie attend', () => {
    BASE.slice(0, 10).forEach((g, i) => {
      const h: GameState = plain(g);
      if (i % 3 === 0) h.pending = [{ id: 'tv', c: {} }]; else if (i % 3 === 1) h.modal = { k: 'obj' }; else h.over = 'fin';
      const before = JSON.stringify(h);
      advance(h);
      expect(JSON.stringify(h)).toBe(before);
    });
  });
  it('chaque « Continuer » fait avancer le calendrier, et l’effectif ne tombe jamais sous 16', () => {
    BASE.forEach((g, i) => {
      const h: GameState = plain(g);
      if (h.pending.length || h.over || h.modal || !h.cal![h.ci!]) return;
      const ci = h.ci!, season = h.season;
      setRandom(srng(i)); advance(h); setRandom(Math.random);
      expect(h.ci! > ci || h.season !== season || !!h.modal).toBe(true);
      // (après une fin de saison, les contrats terminés vident l'effectif : la réserve le complète au début de la suivante)
      if (!h.modal) expect(h.sq.length).toBeGreaterThanOrEqual(16);
    });
  });
});
