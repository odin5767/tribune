import { describe, expect, it } from 'vitest';
import { setRandom, srng } from '../../src/util/random.ts';
import { botGame, botStep } from '../../src/season/bot.ts';
import { completer } from '../../src/season/newgame.ts';
import { equipeType, trophees } from '../../src/season/trophees.ts';
import type { GameState } from '../../src/types.ts';

// Trophées de fin de saison : purs (aucun tirage, la partie n'est pas touchée), dans le bilan seulement avec le réglage.
/** Une partie jouée par le bot jusqu'à la veille de la fin de saison (dernière étape du calendrier) */
function finDeSaison(seed: number, opt: boolean): GameState {
  const s = botGame(); setRandom(srng(seed));
  try {
    botStep(s); if (opt) completer(s.g!);
    for (let i = 0; i < 3000 && !s.g!.modal?.lines; i++) botStep(s);
    return s.g!;
  } finally { setRandom(Math.random); }
}

describe('Trophées de fin de saison', () => {
  it('équipe type : 11 joueurs en 4-3-3, trophées purs', () => {
    const g = finDeSaison(7, false);
    expect((g.modal?.lines || []).join('')).not.toContain('Équipe type');   // sans le réglage, bilan d'origine
    const et = equipeType(g);
    expect(et.map(e => e.pos).join('')).toBe('GDDDDMMMAAA');
    const before = JSON.stringify(g);
    setRandom(() => { throw new Error('tirage'); });
    const t = trophees(g);
    setRandom(Math.random);
    expect(JSON.stringify(g)).toBe(before);
    expect(t.join('')).toContain('Joueur de l’année');
  });
  it('dans le bilan avec le réglage', () => {
    const g = finDeSaison(7, true), l = (g.modal!.lines || []).join('');
    expect(l).toContain('Équipe type de'); expect(l).toContain('Joueur de la saison');
  });
});
