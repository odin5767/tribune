<script lang="ts">
  // Fenêtre de la fiche d'un club IA : blason, division, rang, système, niveau, budget, rival ; effectif trié par ligne puis par
  // note (titulaires, joueurs que nous lui prêtons) ; un nom ouvre la fiche du joueur. Portage fidèle de clubHTML() de ui.js (même
  // HTML, vérifié par tests/onglets.mjs). Gestes de ui.js : ctx.openSheet, ctx.fermerClub.
  import { ui } from './state.svelte.js';
  import type { Ctx } from './main.ts';
  let { ctx }: { ctx: Ctx } = $props();
  const H = ctx.H;

  // Relu à chaque render() ; des copies et des valeurs seulement
  const V = $derived.by(() => {
    ui.ver;
    const G = ctx.G as any, c = G.clubs[H.clubSheet()];
    if (!c) return null;
    const T = ctx.table(c.div), ids = new Set((H.bestXI(c.sq, c.f, false) as any[]).filter(x => x.p).map(x => x.p.id));
    const sq = [...c.sq].sort((a: any, b: any) => H.PO.indexOf(a.pos) - H.PO.indexOf(b.pos) || b.r - a.r).map((p: any) => ({
      id: p.id, n: p.n, title: H.rn(p), role: H.roleTxt(p), xi: ids.has(p.id), lo: p.lo === 'ME', age: p.age, r: p.r, ntc: H.ntc(p.r), val: ctx.money(H.val(p)) }));
    return { id: c.id as string, n: c.n as string, crest: ctx.crestOf(c.id, 56), d: ctx.DIV[c.div].n, rk: T.findIndex(t => t.id === c.id) + 1, f: c.f as string,
      s: Math.round(c.s), bud: ctx.money(c.bud), rival: c.id === G.rival, sq, pal: H.titresTxt(c.id) as string };
  });
</script>

{#if V}
<div class="ov"><div class="modal" role="dialog" aria-label={V.n}><div class="tc" style="gap:12px">{@html V.crest}<h2>{V.n}</h2></div><p class="hint">{V.d} · {V.rk}e · système {V.f} · niveau {V.s} · budget {V.bud}{#if V.rival}{' · '}<b>ton rival</b>{/if}</p>{#if V.pal}<p class="hint">Palmarès : {V.pal}</p>{/if}
  <table><thead><tr><th>Poste</th><th>Joueur</th><th>Âge</th><th>Note</th><th>Valeur</th></tr></thead><tbody>{#each V.sq as p}<tr><td><span title={p.title}>{p.role}</span></td><td><button class="lnk" data-sheet={p.id} data-scid={V.id} onclick={() => ctx.openSheet(p.id, V.id)}>{p.n}</button>{#if p.xi} <span class="tag t-xi">Titulaire</span>{/if}{#if p.lo} <span class="tag">Prêté par toi</span>{/if}</td><td>{p.age}</td><td class="nt {p.ntc}">{p.r}</td><td>{p.val}</td></tr>{/each}</tbody></table>
  <div class="next"><button id="clubclose" onclick={() => ctx.fermerClub()}>Fermer</button></div></div></div>
{/if}
