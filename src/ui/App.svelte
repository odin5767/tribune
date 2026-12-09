<script lang="ts">
  import { ui } from './state.svelte.js';
  import Creation from './Creation.svelte';
  import Bureau from './Bureau.svelte';
  import Finances from './Finances.svelte';
  import Effectif from './Effectif.svelte';
  import Mercato from './Mercato.svelte';
  import Recherche from './Recherche.svelte';
  import Recrutement from './Recrutement.svelte';
  import Academie from './Academie.svelte';
  import Infirmerie from './Infirmerie.svelte';
  import Competitions from './Competitions.svelte';
  import Clubs from './Clubs.svelte';
  import Actualite from './Actualite.svelte';
  import Personnages from './Personnages.svelte';
  import Histoire from './Histoire.svelte';
  import Sauvegardes from './Sauvegardes.svelte';
  import Stade from './Stade.svelte';
  import Sponsors from './Sponsors.svelte';
  import Tactique from './Tactique.svelte';
  import Identite from './Identite.svelte';
  import Entete from './Entete.svelte';
  import Menu from './Menu.svelte';
  import Jauges from './Jauges.svelte';
  import ClassementCourt from './ClassementCourt.svelte';
  import Live from './Live.svelte';
  import Fiche from './Fiche.svelte';
  import Nego from './Nego.svelte';
  import FicheClub from './FicheClub.svelte';
  import Modale from './Modale.svelte';
  import Comparaison from './Comparaison.svelte';
  import type { Ctx } from './main.ts';
  let { ctx }: { ctx: Ctx } = $props();
  const playing = $derived.by(() => { ui.ver; return !!ctx.G; });
  // Le cadre (anciens morceaux de ui.js) et l'onglet ouvert, relus à chaque render()
  const P = $derived.by(() => { ui.ver; return playing ? ctx.shell() : null; });
  const tab = $derived.by(() => { ui.ver; return ctx.tab(); });
  // match en direct : le premier de la file (même objet tant qu'il est montré : le composant garde sa minute)
  const live = $derived.by(() => { ui.ver; return playing ? { L: ctx.liveQ[0] as any, more: ctx.liveQ.length > 1 } : null; });
  const liveL = $derived(live?.L);
  // onglets en pleine largeur (sans le classement à droite)
  const WIDE = ['perso', 'histoire', 'identite', 'stade', 'sponsors', 'club', 'mercato', 'scout', 'acad', 'classement', 'recherche', 'clubs', 'saves', 'tactique'];
  const wide = $derived(WIDE.includes(tab));
</script>

{#if P}
  <!-- Les fenêtres (P.over) sont encore en HTML : recréées entièrement à chaque render(), comme l'ancien innerHTML -->
  <Entete {ctx} />
  <div class="wrap shell"><nav class="side" aria-label="Menu"><Menu {ctx} /></nav><div class="content">
    <Jauges {ctx} />
    <div class="grid {wide ? 'wide' : ''}"><main>
      {#if P.main === null}
        {#if tab === 'bureau'}<Bureau {ctx} />{:else if tab === 'finances'}<Finances {ctx} />{:else if tab === 'club'}<Effectif {ctx} />{:else if tab === 'mercato'}<Mercato {ctx} />{:else if tab === 'stade'}<Stade {ctx} />{:else if tab === 'sponsors'}<Sponsors {ctx} />{:else if tab === 'tactique'}<Tactique {ctx} />{:else if tab === 'identite'}<Identite {ctx} />{:else if tab === 'recherche'}<Recherche {ctx} />{:else if tab === 'scout'}<Recrutement {ctx} />{:else if tab === 'acad'}<Academie {ctx} />{:else if tab === 'med'}<Infirmerie {ctx} />{:else if tab === 'classement'}<Competitions {ctx} />{:else if tab === 'clubs'}<Clubs {ctx} />{:else if tab === 'monde'}<Actualite {ctx} />{:else if tab === 'perso'}<Personnages {ctx} />{:else if tab === 'histoire'}<Histoire {ctx} />{:else if tab === 'saves'}<Sauvegardes {ctx} />{/if}
      {:else}
        {#key ui.ver}{@html P.main}{/key}
      {/if}
    </main>{#if !wide}<aside><ClassementCourt {ctx} /></aside>{/if}</div>
  </div></div>
  {#if liveL}{#key liveL}<Live {ctx} L={liveL} more={live!.more} />{/key}{/if}
  {#if P.modale}<Modale {ctx} />{/if}{#if P.nego}<Nego {ctx} />{/if}{#if P.fiche}<Fiche {ctx} />{/if}{#if P.cmp}<Comparaison {ctx} />{/if}{#if P.club}<FicheClub {ctx} />{/if}
{:else}
  <Creation {ctx} />
{/if}
