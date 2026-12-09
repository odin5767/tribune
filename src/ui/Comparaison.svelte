<script lang="ts">
  // Fenêtre de comparaison de deux joueurs (cochés dans la Recherche) : poste, âge, note, potentiel, attributs (le meilleur en
  // évidence ; attributs différents si les postes diffèrent), valeur, salaire, contrat. Portage fidèle de cmpHTML() de ui.js (même
  // HTML, vérifié par tests/onglets.mjs). Geste de ui.js : ctx.fermerComparaison.
  import { ui } from './state.svelte.js';
  import type { Ctx } from './main.ts';
  let { ctx }: { ctx: Ctx } = $props();
  const H = ctx.H, money = ctx.money;
  type Row = { l: string; x: string | number; y: string | number; hx: boolean; hy: boolean };

  // Relu à chaque render() ; des valeurs seulement
  const V = $derived.by(() => {
    ui.ver;
    const ps = (H.cmp() as { cid: string; id: string }[]).map(c => c.cid === 'ME' ? H.S(c.id) : H.findP(c.cid, c.id)).filter(Boolean);
    if (ps.length < 2) return null;
    const [a, b] = ps;
    // une ligne : valeurs mises en forme ; la plus grande en évidence (hi), sauf pour les lignes d'information
    const row = (l: string, x: any, y: any, fmt: (v: any) => string | number = v => v, hi = 1): Row => ({ l, x: fmt(x), y: fmt(y), hx: !!hi && x > y, hy: !!hi && y > x });
    const A = H.attrs(a) as [string, number][], B = H.attrs(b) as [string, number][];
    const rows = [row('Poste', H.rn(a) + (a.r2 ? ' / ' + a.r2 : ''), H.rn(b) + (b.r2 ? ' / ' + b.r2 : ''), v => v, 0), row('Âge', a.age, b.age, v => v, 0), row('Note', a.r, b.r), row('Potentiel estimé', a.pe, b.pe),
      ...A.map(([k, v], i) => row(H.ATN[k] + (B[i][0] !== k ? ' / ' + H.ATN[B[i][0]] : ''), v, B[i][1])),
      row('Valeur', H.val(a), H.val(b), money, 0), row('Salaire', a.w, b.w, money, 0), row('Contrat', a.ct, b.ct, v => v + ' an' + (v > 1 ? 's' : ''), 0)];
    return { a: a.n as string, b: b.n as string, rows };
  });
</script>

{#if V}
<div class="ov"><div class="modal" role="dialog" aria-label="Comparaison"><h2>Comparaison</h2><table class="cmpt"><thead><tr><th>{V.a}</th><th></th><th style="text-align:left">{V.b}</th></tr></thead><tbody>
  {#each V.rows as r}<tr><td class={r.hx ? 'hi' : ''}>{r.x}</td><td style="text-align:center">{r.l}</td><td class={r.hy ? 'hi' : ''} style="text-align:left">{r.y}</td></tr>{/each}</tbody></table>
  <div class="next"><button id="cmpclose" onclick={() => ctx.fermerComparaison()}>Fermer</button></div></div></div>
{/if}
