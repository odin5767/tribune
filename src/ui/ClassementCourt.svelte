<script lang="ts">
  // Colonne de droite du cadre : classement court de notre division (rang, club, points). Portage fidèle du morceau « aside » de
  // l'ancien shell() et de tableHTML(d, true) de ui.js (même HTML, vérifié par tests/onglets.mjs).
  import { ui } from './state.svelte.js';
  import type { Ctx } from './main.ts';
  let { ctx }: { ctx: Ctx } = $props();
  const H = ctx.H;
  // couleur de la ligne selon la place (comme l'ancien tableHTML)
  const mark = (d: number, i: number) => d === 2 ? (i < 3 ? 'up' : i === 15 ? 'mid' : i >= 16 ? 'dn' : '') : d === 1 ? (i < 2 ? 'up' : i < 5 ? 'mid' : i === 15 ? 'midd' : i >= 16 ? 'dn' : '') : (i < 2 ? 'up' : i < 6 ? 'mid' : i >= 15 ? 'dn' : '');

  // Relu à chaque render() ; des valeurs seulement
  const V = $derived.by(() => {
    ui.ver;
    const G = ctx.G as any, d = G.div as number;
    return { n: ctx.DIV[d].n, rows: (ctx.table(d) as any[]).map((t, i) => ({ me: t.id === 'ME', mark: mark(d, i), crest: ctx.crestOf(t.id, 18), n: H.clubName(t.id), rival: t.id === G.rival, pts: t.pts })) };
  });
</script>

<div class="panel"><h2>{V.n}</h2><div class="scroll"><table><thead><tr><th>#</th><th>Club</th><th>Pts</th></tr></thead><tbody>{#each V.rows as t, i}<tr class="{t.me ? 'me' : ''} {t.mark}"><td>{i + 1}</td><td><span class="tc">{@html t.crest}{t.n}</span>{#if t.rival} <span class="tag">Rival</span>{/if}</td><td><b>{t.pts}</b></td></tr>{/each}</tbody></table></div></div>
