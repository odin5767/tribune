<script lang="ts">
  // En-tête du cadre : blason, nom, devise, division, saison, date, mercato, trésorerie. Portage fidèle du morceau « head » de
  // l'ancien shell() de ui.js (même HTML, vérifié par tests/onglets.mjs).
  import { ui } from './state.svelte.js';
  import type { Ctx } from './main.ts';
  let { ctx }: { ctx: Ctx } = $props();

  // Relu à chaque render() ; des valeurs seulement
  const V = $derived.by(() => {
    ui.ver;
    const G = ctx.G as any, e = G.cal[Math.min(G.ci, G.cal.length - 1)];
    return { crest: ctx.myCrest(54), name: G.club.name as string, motto: G.club.motto as string, d: ctx.DIV[G.div].n, year: G.year as number,
      date: ctx.fmtD(e.d), win: !!ctx.H.win(), cash: ctx.money(G.cash) };
  });
</script>

<header class="top"><div class="wrap">{@html V.crest}<div><h1>{V.name}</h1>{#if V.motto}<div class="sub" style="font-style:italic">« {V.motto} »</div>{/if}<div class="sub">{V.d} · Saison {V.year}-{V.year + 1} · {V.date}{V.win ? ' · Mercato ouvert' : ''}</div></div>
  <div class="cash"><div class="sub">Trésorerie</div><div class="big">{V.cash}</div></div></div></header>
