<script lang="ts">
  // Onglet Actualité (« monde ») : les 25 dernières nouvelles des transferts et les six plus gros budgets de notre division.
  // Portage fidèle de l'ancien monde() de ui.js (même HTML, vérifié par tests/onglets.mjs). Aucun bouton.
  import { ui } from './state.svelte.js';
  import type { Ctx } from './main.ts';
  let { ctx }: { ctx: Ctx } = $props();
  const money = ctx.money;

  // Relu à chaque render() ; des copies et des valeurs seulement
  const V = $derived.by(() => {
    ui.ver;
    const G = ctx.G as any;
    const rich = Object.values(G.clubs).filter((c: any) => c.div === G.div).sort((a: any, b: any) => b.bud - a.bud).slice(0, 6)
      .map((c: any) => ({ n: c.n, f: c.f, s: Math.round(c.s), bud: money(c.bud) }));
    return { news: G.news.slice(0, 25) as string[], div: ctx.DIV[G.div].n, rich };
  });
</script>

<div class="panel"><h2>Actualité des transferts</h2>{#if V.news.length}<ul class="log">{#each V.news as t}<li>{t}</li>{/each}</ul>{:else}<p class="hint">Rien pour l’instant.</p>{/if}</div>
<div class="panel" style="margin-top:18px"><h2>Les plus gros budgets de {V.div}</h2>{#each V.rich as c}<div class="row"><span>{c.n} <span class="hint">· {c.f} · niveau {c.s}</span></span><span class="r">{c.bud}</span></div>{/each}<p class="hint">Les clubs adverses recrutent, vendent, vieillissent et montent ou descendent d’une saison à l’autre.</p></div>
