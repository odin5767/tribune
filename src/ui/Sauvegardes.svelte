<script lang="ts">
  // Onglet Sauvegardes (« saves ») : les trois emplacements (charger, copier la partie, supprimer en deux temps), export
  // (fichier, code à copier), import (code collé ou fichier), retour à l'écran de création. Portage fidèle de l'ancien saves()
  // de ui.js (même HTML, vérifié par tests/onglets.mjs). Les gestes sont ceux de ui.js (ctx.chargerEmplacement, ctx.copierVers,
  // ctx.supprimerEmplacement, ctx.exporterCode, ctx.telechargerPartie, ctx.copierCode, ctx.importerCode, ctx.importerFichier,
  // ctx.nouvellePartie) ; ui.js n'écoute plus les boutons ni les champs de l'écran.
  import { ui } from './state.svelte.js';
  import type { Ctx } from './main.ts';
  let { ctx }: { ctx: Ctx } = $props();
  const H = ctx.H;

  // Relu à chaque render() ; des copies et des valeurs seulement
  const V = $derived.by(() => {
    ui.ver;
    const slot = ctx.slot, del = H.delAsk();
    const slots = (H.saveSlots() as any[]).map((g, i) => {
      const n = i + 1;
      return { n, act: n === slot, g: !!g, info: g ? `${g.club.name} · ${ctx.DIV[g.div].n} · saison ${g.year}-${g.year + 1}${g.saved ? ' · enregistré le ' + new Date(g.saved).toLocaleString('fr-FR') : ''}` : 'Vide',
        ask: del === n };
    });
    return { slot, slots, exp: H.expTxt() as string };
  });
  // messages et code collé qui ne durent que jusqu'au prochain affichage, comme dans l'ancien écran (recréé à chaque fois)
  let copyLbl = $state(''), impMsg = $state(''), imp: HTMLTextAreaElement, file: HTMLInputElement;
  $effect.pre(() => { ui.ver; copyLbl = ''; impMsg = ''; if (imp) imp.value = ''; if (file) file.value = ''; });
</script>

<div class="panel"><h2>Sauvegardes</h2><p class="hint">La partie est enregistrée automatiquement dans l’emplacement actif. Le navigateur peut effacer ses données : exporte régulièrement ta partie pour la mettre à l’abri.</p>
  {#each V.slots as s}<div class="row"><div><b>Emplacement {s.n}{s.act ? ' (actif)' : ''}</b><div class="hint">{s.info}</div></div><div style="display:flex;gap:6px;flex-wrap:wrap">{#if !s.act && s.g}<button class="ghost" onclick={() => ctx.chargerEmplacement(s.n)}>Charger</button>{/if}{#if !s.act}<button class="ghost" onclick={() => ctx.copierVers(s.n)}>Copier la partie ici</button>{/if}{#if s.g && !s.act}<button class="ghost" onclick={() => ctx.supprimerEmplacement(s.n)}>{s.ask ? 'Confirmer la suppression' : 'Supprimer'}</button>{/if}</div></div>{/each}</div>
<div class="panel" style="margin-top:18px"><h2>Exporter</h2><p class="hint">Télécharge ta partie dans un fichier pour la garder à l’abri ou la reprendre sur un autre appareil (Importer, ci-dessous). Tu peux aussi copier le code de sauvegarde.</p><div class="next" style="margin-top:0"><button id="expfile" onclick={() => ctx.telechargerPartie()}>Télécharger la partie (.json)</button><button class="ghost" id="expgo" onclick={() => ctx.exporterCode()}>Générer le code de sauvegarde</button>{#if V.exp}<button class="ghost" id="expcopy" onclick={async () => { copyLbl = await ctx.copierCode(); }}>{copyLbl || 'Copier'}</button>{/if}</div>{#if V.exp}<textarea readonly id="exptxt" rows="4" value={V.exp}></textarea>{/if}</div>
<div class="panel" style="margin-top:18px"><h2>Importer</h2><p class="hint">Colle un code de sauvegarde ou choisis un fichier. La partie importée remplace celle de l’emplacement actif ({V.slot}).</p><textarea id="imptxt" rows="4" placeholder="Code de sauvegarde" bind:this={imp}></textarea><div class="next"><button id="impgo" onclick={() => { impMsg = ctx.importerCode(imp.value); }}>Importer le code</button><input type="file" id="impfile" bind:this={file} accept=".json,.txt,text/plain,application/json" onchange={async e => { const f = e.currentTarget.files?.[0]; if (f) impMsg = await ctx.importerFichier(f); }}></div><p class="hint" id="impmsg">{impMsg}</p></div>
<div class="panel" style="margin-top:18px"><h2>Nouvelle partie</h2><p class="hint">Revenir à l’écran de création. La partie actuelle reste dans son emplacement.</p><button class="ghost" id="newgame" onclick={() => ctx.nouvellePartie()}>Écran de création</button></div>
