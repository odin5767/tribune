<script lang="ts">
  // Onglet Identité : aperçu du blason et du maillot, forme et motifs du blason, emblème, motif du maillot, couleurs, devise.
  // Portage fidèle des anciens identite() et idEditor(false) de ui.js (même HTML, vérifié par tests/onglets.mjs). Les boutons
  // appellent les gestes de ui.js (ctx.choisirBlason, ctx.choisirCouleurs, ctx.changerDevise), qui passent par les actions.
  import { ui } from './state.svelte.js';
  import type { Ctx } from './main.ts';
  let { ctx }: { ctx: Ctx } = $props();

  // Relu à chaque render() ; des copies seulement. Un blason absent n'est pas créé ici (l'ancien écran le créait) :
  // l'affichage lit la valeur par défaut sans modifier la partie.
  const V = $derived.by(() => {
    ui.ver;
    const G = ctx.G as any, club = G.club, cr = { ...(club.cr || { sh: 0, pat: 1, sym: 0, jp: 1 }) };
    return {
      cr, c1: club.c1, c2: club.c2, motto: club.motto || '',
      crest: ctx.crestSVG({ ...cr, c1: club.c1, c2: club.c2, ini: ctx.initials(club.name) }, 110),
      jersey: ctx.H.jerseySVG(club.c1, club.c2, cr.jp ?? 1, G.spons && G.spons.c.maillot ? G.spons.c.maillot.b : '', 120),
    };
  });
</script>

<div class="panel"><h2>Identité du club</h2><p class="hint">Blason, maillot et couleurs apparaissent partout : en-tête, classements, matchs, portraits des joueurs.</p>
  <div class="idprev">{@html V.crest}{@html V.jersey}</div>
  {#each ctx.CRN as [lab, key, names]}
    <span class="lbl">{lab}</span><div class="chips">{#each names as n, i}<button class={(V.cr[key] ?? 0) === i ? 'on' : ''} onclick={() => ctx.choisirBlason(key, i)}>{n}</button>{/each}</div>
  {/each}
  <span class="lbl">Couleurs</span><div class="sw">{#each ctx.COLS as [a, b], i}<button class={V.c1 === a && V.c2 === b ? 'on' : ''} aria-label="Couleurs {i + 1}" onclick={() => ctx.choisirCouleurs(i)}><i style="background:{a}"></i><i style="background:{b}"></i></button>{/each}</div>
  <label class="lbl" for="motto">Devise du club</label><input type="text" id="motto" maxlength="40" value={V.motto} placeholder="ex. Jamais sans nos couleurs" onchange={e => ctx.changerDevise(e.currentTarget.value)}></div>
