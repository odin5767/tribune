<script lang="ts">
  // Intérêt d'un joueur pour notre club : jauge et raisons (+, −, •), avec le club rival sur le coup. Portage fidèle de intHTML()
  // de ui.js, partagé par la fiche du joueur et la négociation.
  let { s, lc, why, rv = '' }: { s: number; lc: [string, string]; why: [string, string][]; rv?: string } = $props();
  const cls = (k: string) => k === '+' ? 'ok' : k === '-' ? 'ko' : '';
</script>

<div class="intr"><div class="row"><span><b>Intérêt du joueur : <span class={lc[1]}>{lc[0]}</span></b></span><div class="bar" style="flex:1;max-width:200px"><i style="width:{s}%;background:{s >= 55 ? 'var(--ok)' : s >= 40 ? '#d69e2e' : 'var(--ko)'}"></i></div></div><ul class="why">{#each why as [k, t]}<li class={cls(k)}>{k === '=' ? '•' : k} {t}</li>{/each}{#if rv}<li class="ko">− {rv} est aussi sur le coup</li>{/if}</ul></div>
