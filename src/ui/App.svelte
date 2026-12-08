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
  import type { Ctx } from './main.ts';
  let { ctx }: { ctx: Ctx } = $props();
  const playing = $derived.by(() => { ui.ver; return !!ctx.G; });
  // Le cadre (anciens morceaux de ui.js) et l'onglet ouvert, relus à chaque render()
  const P = $derived.by(() => { ui.ver; return playing ? ctx.shell() : null; });
  const tab = $derived.by(() => { ui.ver; return ctx.tab(); });
</script>

{#if P}
  <!-- Morceaux encore en HTML : recréés entièrement à chaque render(), comme l'ancien innerHTML -->
  {#key ui.ver}{@html P.head}{/key}
  <div class="wrap shell"><nav class="side" aria-label="Menu">{#key ui.ver}{@html P.nav}{/key}</nav><div class="content">
    {#key ui.ver}{@html P.top}{/key}
    <div class="grid {P.wide2 ? 'wide' : ''}"><main>
      {#if P.main === null}
        {#if tab === 'bureau'}<Bureau {ctx} />{:else if tab === 'finances'}<Finances {ctx} />{:else if tab === 'club'}<Effectif {ctx} />{:else if tab === 'mercato'}<Mercato {ctx} />{:else if tab === 'stade'}<Stade {ctx} />{:else if tab === 'sponsors'}<Sponsors {ctx} />{:else if tab === 'tactique'}<Tactique {ctx} />{:else if tab === 'identite'}<Identite {ctx} />{:else if tab === 'recherche'}<Recherche {ctx} />{:else if tab === 'scout'}<Recrutement {ctx} />{:else if tab === 'acad'}<Academie {ctx} />{:else if tab === 'med'}<Infirmerie {ctx} />{:else if tab === 'classement'}<Competitions {ctx} />{:else if tab === 'clubs'}<Clubs {ctx} />{:else if tab === 'monde'}<Actualite {ctx} />{:else if tab === 'perso'}<Personnages {ctx} />{:else if tab === 'histoire'}<Histoire {ctx} />{:else if tab === 'saves'}<Sauvegardes {ctx} />{/if}
      {:else}
        {#key ui.ver}{@html P.main}{/key}
      {/if}
    </main>{#if P.aside !== null}<aside>{#key ui.ver}{@html P.aside}{/key}</aside>{/if}</div>
  </div></div>
  {#key ui.ver}{@html P.over}{/key}
{:else}
  <Creation {ctx} />
{/if}
