<script lang="ts">
  // Fenêtre de négociation (transfert, joueur libre ou prolongation) : le joueur, son intérêt, le dernier message, puis l'étape en
  // cours. Club : indemnité demandée, paiement échelonné, offres (−20 %, le prix, +20 %, offre hors norme pour un joueur clé).
  // Joueur : salaire demandé, durée du contrat, propositions. Abandonner / Fermer (et clic à côté une fois la négociation finie).
  // Portage fidèle de negHTML() de ui.js (même HTML, vérifié par tests/onglets.mjs). Gestes de ui.js : ctx.offreClub,
  // ctx.paiementEchelonne, ctx.dureeContrat, ctx.offreJoueur, ctx.fermerNegociation.
  import { ui } from './state.svelte.js';
  import Interet from './Interet.svelte';
  import type { Ctx } from './main.ts';
  let { ctx }: { ctx: Ctx } = $props();
  const H = ctx.H, money = ctx.money;

  // Relu à chaque render() ; des copies et des valeurs seulement
  const V = $derived.by(() => {
    ui.ver;
    const G = ctx.G as any, n = { ...H.neg() }, p0 = n.cid === 'ME' ? H.S(n.id) : H.findP(n.cid, n.id), p = p0 ? { ...p0 } : null;
    const club = n.cid === 'ME' ? G.club.name : n.cid === 'ABR' ? (p && p.club) : n.cid === 'FREE' ? 'Sans club' : H.clubName(n.cid);
    return {
      n, p, club, rn: p ? H.rn(p0) : '', val: p ? money(H.val(p0)) : '',
      I: n.I && n.stage !== 'done' ? { s: n.I.s, lc: H.intLbl(n.I.s), why: n.I.why.map((w: any) => [...w]), rv: n.rival || '' } : null,
      // offre hors norme : le coefficient du bouton, arrondi comme l'ancien data-nc (3 décimales)
      nfs: n.nfs ? +(n.floor * 1.5 / n.ask).toFixed(3) : 0,
      // clauses : prix du club avec intéressement, salaire fixe demandé, clauses au salaire demandé
      m: H.rvRemise(n), kf: p0 ? H.fixeK(n, p0) : 1, up: G.div < 2,
      K: p0 && n.stage === 'player' ? H.clauses(n, p0, n.dem * H.fixeK(n, p0)) : null,
    };
  });
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div class="ov" onclick={e => { if (e.target === e.currentTarget && V.n.stage === 'done') ctx.fermerNegociation(true); }}><div class="modal" role="dialog" aria-label="Négociation"><h2>{V.n.cid === 'ME' ? 'Prolongation' : 'Négociation'}</h2><p class="hint">{#if V.p}{V.p.n} · {V.rn}{V.p.r2 ? ' (aussi ' + V.p.r2 + ')' : ''} · {V.p.age} ans · note {V.p.r} · {V.club}{/if}</p>{#if V.I}<Interet s={V.I.s} lc={V.I.lc} why={V.I.why} rv={V.I.rv} />{/if}{#if V.n.msg}<div class="out">{V.n.msg}</div>{/if}{#if V.n.stage === 'club' && V.p}{@const n = V.n}{@const A = n.ask * V.m}<p>Le club demande <b>{money(A)}</b> (valeur estimée {V.val}, contrat jusqu’à {V.p.ct} an{V.p.ct > 1 ? 's' : ''}). {n.tries ? `Essai ${n.tries + 1} sur 3.` : 'Trois refus et le club ferme la porte.'}</p>
  <label class="lbl"><input type="checkbox" id="ninst" checked={!!n.inst} onchange={e => ctx.paiementEchelonne(e.currentTarget.checked)}> Paiement échelonné : 40 % maintenant, le reste sur deux saisons</label>
  <span class="lbl">Intéressement à la revente</span><div class="chips">{#each [0, .1, .2] as x}<button data-nrv={x} class={(n.rv || 0) === x ? 'on' : ''} onclick={() => ctx.clauseContrat('rv', x)}>{x ? x * 100 + ' %' : 'Aucun'}</button>{/each}</div>{#if n.rv}<p class="hint">Le club baisse son prix de {Math.round(n.rv * 60)} % ; à la revente, tu lui reverseras {n.rv * 100} % de la plus-value.</p>{/if}
  <div class="opt"><button data-nc=".8" onclick={() => ctx.offreClub(.8)}><b>Offrir {money(A * .8)}</b><br><span class="hint">−20 % : risqué</span></button><button data-nc="1" onclick={() => ctx.offreClub(1)}><b>Accepter {money(A)}</b><br><span class="hint">Le prix demandé</span></button><button data-nc="1.2" onclick={() => ctx.offreClub(1.2)}><b>Offrir {money(A * 1.2)}</b><br><span class="hint">Pour couper court</span></button>{#if n.nfs}<button data-nc={V.nfs} onclick={() => ctx.offreClub(V.nfs)}><b>Offre hors norme {money(n.floor * 1.5 * V.m)}</b><br><span class="hint">Joueur clé : il faut les faire plier</span></button>{/if}</div>{#if n.nfs}<p class="hint">Joueur clé de son club : il n’est pas à vendre au prix normal.</p>{/if}{:else if V.n.stage === 'player' && V.p}{@const n = V.n}{@const D = n.dem * V.kf}<p>{V.p.n} demande <b>{money(D)}</b> brut par saison{V.kf !== 1 ? ' de fixe' : ''} (coût chargé {money(D * ctx.F.CH)}).{n.cid === 'FREE' ? ' Joueur libre : prime de signature de 50 %.' : ''}</p>
  <span class="lbl">Durée du contrat</span><div class="chips">{#each [1, 2, 3, 4, 5] as y}<button data-ny={y} class={n.yrs === y ? 'on' : ''} onclick={() => ctx.dureeContrat(y)}>{y} an{y > 1 ? 's' : ''}</button>{/each}</div>
  <span class="lbl">Part variable (primes par match joué)</span><div class="chips">{#each [0, .1, .2] as x}<button data-npv={x} class={(n.pv || 0) === x ? 'on' : ''} onclick={() => ctx.clauseContrat('pv', x)}>{x ? x * 100 + ' %' : 'Aucune'}</button>{/each}</div>
  <label class="lbl"><input type="checkbox" id="ncd" checked={!!n.cd} onchange={e => ctx.clauseContrat('cd', e.currentTarget.checked)}> Clause de descente : salaire −30 % si le club descend (il demande 6 % de plus)</label>{#if V.up}
  <label class="lbl"><input type="checkbox" id="npu" checked={!!n.pu} onchange={e => ctx.clauseContrat('pu', e.currentTarget.checked)}> Prime de montée (30 % du salaire) : un fixe un peu plus bas</label>{/if}
  <label class="lbl"><input type="checkbox" id="nlib" checked={!!n.lib} onchange={e => ctx.clauseContrat('lib', e.currentTarget.checked)}> Clause libératoire : fixe −8 %, mais un club qui la paie peut l’emmener</label>{#if V.K}<p class="hint">Au contrat : {H.clauseTxt(V.K)}.</p>{/if}
  <div class="opt"><button data-np=".9" onclick={() => ctx.offreJoueur(.9)}><b>Proposer {money(D * .9)}</b><br><span class="hint">−10 %</span></button><button data-np="1" onclick={() => ctx.offreJoueur(1)}><b>Accepter {money(D)}</b></button><button data-np="1.15" onclick={() => ctx.offreJoueur(1.15)}><b>Proposer {money(D * 1.15)}</b><br><span class="hint">Pour le convaincre</span></button></div>{/if}<div class="next"><button class="ghost" id="nclose" onclick={() => ctx.fermerNegociation(false)}>{V.n.stage === 'done' ? 'Fermer' : 'Abandonner'}</button></div></div></div>
