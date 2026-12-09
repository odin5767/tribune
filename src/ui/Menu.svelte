<script lang="ts">
  // Menu du cadre : les onglets par groupe (Président, Équipe, Marché, Football). Portage fidèle du morceau « nav » de l'ancien
  // shell() de ui.js (même HTML, vérifié par tests/onglets.mjs). data-tab reste pour les tests ; le clic est le geste ctx.goTab.
  import { ui } from './state.svelte.js';
  import type { Ctx } from './main.ts';
  let { ctx }: { ctx: Ctx } = $props();
  const H = ctx.H;
  const groups = (H.NAVG as [string, string[]][]).map(([g, ks]) => ({ g, ks: ks.map(k => ({ k, ico: H.ICO[k] || '', l: (H.TL as [string, string][]).find(x => x[0] === k)![1] })) }));
  const tab = $derived.by(() => { ui.ver; return ctx.tab(); });
</script>

{#each groups as G}<div class="grp">{G.g}</div>{#each G.ks as b}<button data-tab={b.k} class={tab === b.k ? 'on' : ''} onclick={() => ctx.goTab(b.k)}>{@html b.ico}{b.l}</button>{/each}{/each}
