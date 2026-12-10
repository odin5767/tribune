import { describe, expect, it } from 'vitest';
import { setRandom, srng } from '../../src/util/random.ts';
import { completer, DEFAULT_SETUP, newGame } from '../../src/season/newgame.ts';
import { stadeSVG } from '../../src/economy/stadeDessin.ts';

// Dessin du stade : pur (ne touche pas la partie, aucun tirage), il grandit avec les travaux.
const fresh = () => { setRandom(srng(5)); const g = completer(newGame({ ...DEFAULT_SETUP }, null)); setRandom(Math.random); return g; };
const height = (svg: string, title: string) => +new RegExp(`<title>${title}[^<]*</title><rect x="[^"]+" y="[^"]+" width="[^"]+" height="([^"]+)"`).exec(svg)![1];

describe('Dessin du stade', () => {
  it('ne modifie pas la partie et ne tire rien au hasard', () => {
    const g = fresh(), before = JSON.stringify(g);
    setRandom(() => { throw new Error('tirage'); });
    const a = stadeSVG(g), b = stadeSVG(g);
    setRandom(Math.random);
    expect(a).toBe(b); expect(JSON.stringify(g)).toBe(before);
    expect(a.startsWith('<svg')).toBe(true);
  });
  it('une tribune agrandie est plus profonde ; toit, écran géant, loges et tribune debout apparaissent', () => {
    const g = fresh(), n = g.inf!.st.N.n, h0 = height(stadeSVG(g), n);
    g.inf!.st.N.cap += 6000;
    expect(height(stadeSVG(g), n)).toBeGreaterThan(h0);
    const s0 = stadeSVG(g);
    expect(s0).not.toContain('Écran géant'); expect(s0).not.toContain('Loges VIP'); expect(s0).not.toContain('Tribune debout');
    g.inf!.lvl.ecr = 1; g.inf!.lvl.loge = 1; g.grp = { u: 50, f: 50, a: 50, deb: 1 }; g.inf!.st.N.cov = true as never;
    const s1 = stadeSVG(g);
    expect(s1).toContain('Écran géant'); expect(s1).toContain('Loges VIP'); expect(s1).toContain('Tribune debout');
    expect(s1).toContain(`${n} · ${g.inf!.st.N.cap.toLocaleString('fr-FR')} places · couverte`);
  });
});
