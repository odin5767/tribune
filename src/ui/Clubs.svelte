<script lang="ts">
  // Onglet Clubs : les clubs des trois divisions, du plus fort au plus faible ; un clic ouvre la fiche du club (fenêtre de
  // ui.js). Portage fidèle de l'ancien clubs() de ui.js (même HTML, vérifié par tests/onglets.mjs). Le geste est celui de
  // ui.js (ctx.openClub), aussi appelé par l'ancien gestionnaire de clics.
  import { ui } from './state.svelte.js';
  import type { Ctx } from './main.ts';
  let { ctx }: { ctx: Ctx } = $props();
  const money = ctx.money;

  // Relu à chaque render() ; des copies et des valeurs seulement
  const V = $derived.by(() => {
    ui.ver;
    const G = ctx.G as any;
    return [2, 1, 0].map(d => ({ n: ctx.DIV[d].n, clubs: G.L[d].filter((x: string) => x !== 'ME').map((id: string) => G.clubs[id]).sort((a: any, b: any) => b.s - a.s)
      .map((c: any) => ({ id: c.id, crest: ctx.crestOf(c.id, 34), n: c.n, s: Math.round(c.s), f: c.f, bud: money(c.bud), rival: c.id === G.rival })) }));
  });
</script>

<div class="panel"><h2>Clubs</h2>{#each V as d}<h3 style="margin:14px 0 6px;font-size:22px">{d.n}</h3><div class="cards">{#each d.clubs as c}<button class="pc cb" onclick={() => ctx.openClub(c.id)}><span class="tc">{@html c.crest}<b>{c.n}</b></span><span class="hint">Niveau {c.s} · {c.f} · budget {c.bud}{c.rival ? ' · rival' : ''}</span></button>{/each}</div>{/each}</div>
