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
    };
  });
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div class="ov" onclick={e => { if (e.target === e.currentTarget && V.n.stage === 'done') ctx.fermerNegociation(true); }}><div class="modal" role="dialog" aria-label="Négociation"><h2>{V.n.cid === 'ME' ? 'Prolongation' : 'Négociation'}</h2><p class="hint">{#if V.p}{V.p.n} · {V.rn}{V.p.r2 ? ' (aussi ' + V.p.r2 + ')' : ''} · {V.p.age} ans · note {V.p.r} · {V.club}{/if}</p>{#if V.I}<Interet s={V.I.s} lc={V.I.lc} why={V.I.why} rv={V.I.rv} />{/if}{#if V.n.msg}<div class="out">{V.n.msg}</div>{/if}{#if V.n.stage === 'club' && V.p}{@const n = V.n}<p>Le club demande <b>{money(n.ask)}</b> (valeur estimée {V.val}, contrat jusqu’à {V.p.ct} an{V.p.ct > 1 ? 's' : ''}). {n.tries ? `Essai ${n.tries + 1} sur 3.` : 'Trois refus et le club ferme la porte.'}</p>
  <label class="lbl"><input type="checkbox" id="ninst" checked={!!n.inst} onchange={e => ctx.paiementEchelonne(e.currentTarget.checked)}> Paiement échelonné : 40 % maintenant, le reste sur deux saisons</label>
  <div class="opt"><button data-nc=".8" onclick={() => ctx.offreClub(.8)}><b>Offrir {money(n.ask * .8)}</b><br><span class="hint">−20 % : risqué</span></button><button data-nc="1" onclick={() => ctx.offreClub(1)}><b>Accepter {money(n.ask)}</b><br><span class="hint">Le prix demandé</span></button><button data-nc="1.2" onclick={() => ctx.offreClub(1.2)}><b>Offrir {money(n.ask * 1.2)}</b><br><span class="hint">Pour couper court</span></button>{#if n.nfs}<button data-nc={V.nfs} onclick={() => ctx.offreClub(V.nfs)}><b>Offre hors norme {money(n.floor * 1.5)}</b><br><span class="hint">Joueur clé : il faut les faire plier</span></button>{/if}</div>{#if n.nfs}<p class="hint">Joueur clé de son club : il n’est pas à vendre au prix normal.</p>{/if}{:else if V.n.stage === 'player' && V.p}{@const n = V.n}<p>{V.p.n} demande <b>{money(n.dem)}</b> brut par saison (coût chargé {money(n.dem * ctx.F.CH)}).{n.cid === 'FREE' ? ' Joueur libre : prime de signature de 50 %.' : ''}</p>
  <span class="lbl">Durée du contrat</span><div class="chips">{#each [1, 2, 3, 4, 5] as y}<button data-ny={y} class={n.yrs === y ? 'on' : ''} onclick={() => ctx.dureeContrat(y)}>{y} an{y > 1 ? 's' : ''}</button>{/each}</div>
  <div class="opt"><button data-np=".9" onclick={() => ctx.offreJoueur(.9)}><b>Proposer {money(n.dem * .9)}</b><br><span class="hint">−10 %</span></button><button data-np="1" onclick={() => ctx.offreJoueur(1)}><b>Accepter {money(n.dem)}</b></button><button data-np="1.15" onclick={() => ctx.offreJoueur(1.15)}><b>Proposer {money(n.dem * 1.15)}</b><br><span class="hint">Pour le convaincre</span></button></div>{/if}<div class="next"><button class="ghost" id="nclose" onclick={() => ctx.fermerNegociation(false)}>{V.n.stage === 'done' ? 'Fermer' : 'Abandonner'}</button></div></div></div>
