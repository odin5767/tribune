<script lang="ts">
  import { ui } from './state.svelte.js';
  import Creation from './Creation.svelte';
  import type { Ctx } from './main.ts';
  let { ctx }: { ctx: Ctx } = $props();
  const playing = $derived.by(() => { ui.ver; return !!ctx.G; });
</script>

{#if playing}
  <!-- Anciens écrans : recréés entièrement à chaque render(), comme l'ancien innerHTML -->
  {#key ui.ver}{@html ctx.shellHTML()}{/key}
{:else}
  <Creation {ctx} />
{/if}
