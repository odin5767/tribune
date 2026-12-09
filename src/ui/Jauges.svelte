<script lang="ts">
  // Jauges du cadre (actionnaires, supporters, médias, confiance du coach) et avertissements (sauvegarde impossible, DNCG).
  // Portage fidèle du morceau « top » de l'ancien shell() de ui.js (même HTML, vérifié par tests/onglets.mjs).
  import { ui } from './state.svelte.js';
  import type { Ctx } from './main.ts';
  let { ctx }: { ctx: Ctx } = $props();
  const H = ctx.H;

  // Relu à chaque render() ; des valeurs seulement
  const V = $derived.by(() => {
    ui.ver;
    const G = ctx.G as any;
    const g = [['Actionnaires', G.actio], ['Supporters', G.supp], ['Médias', G.media], ['Confiance du coach', G.coach.conf]].map(([l, v]) => ({ l, v, t: H.GT[l] || '' }));
    return { g, err: H.saveErr() as string, dncg: G.dncg ? { ban: !!G.dncg.ban, cap: ctx.money(G.dncg.cap), bill: ctx.money(ctx.F.wageBill()) } : null };
  });
</script>

<div class="gauges">{#each V.g as x}<div class="g" title={x.t}><b><span>{x.l}</span><span>{Math.round(x.v)}</span></b><div class="bar"><i style="width:{x.v}%;background:{x.v < 25 ? 'var(--ko)' : 'var(--c1)'}"></i></div></div>{/each}</div>
{#if V.err}<div class="warn">{V.err}</div>{/if}{#if V.dncg}<div class="warn">DNCG : {V.dncg.ban ? 'interdiction de recruter à titre onéreux · ' : ''}masse salariale plafonnée à {V.dncg.cap} brut (actuelle : {V.dncg.bill}).</div>{/if}
