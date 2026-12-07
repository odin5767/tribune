<script lang="ts">
  // Onglet Mercato : joueurs proposés par le marché et joueurs libres, filtre par ligne, intérêt du joueur, négociation.
  // Portage fidèle de l'ancien mercato() de ui.js (même HTML, vérifié par tests/onglets.mjs). Les boutons appellent les
  // gestes de ui.js (ctx.openSheet, ctx.negotiate, ctx.setMflt), les mêmes que ceux des anciens écrans.
  import { ui } from './state.svelte.js';
  import type { Ctx } from './main.ts';
  let { ctx }: { ctx: Ctx } = $props();
  const H = ctx.H, money = ctx.money;

  // Relu à chaque render() ; des copies et des valeurs seulement. L'intérêt (H.interest) est la version d'affichage :
  // elle ne modifie pas le joueur.
  const V = $derived.by(() => {
    ui.ver;
    const G = ctx.G as any, open = H.win(), full = G.sq.length >= 32, mflt = H.mflt();
    const row = (p: any, cid: string, club: string) => {
      const I = H.interest(p, cid), [il, ic] = H.intLbl(I.s);
      return { id: p.id, cid, n: p.n, title: H.rn(p), role: H.roleTxt(p), pt: I.pt.k === 'tit' ? `Titulaire (${I.pt.sl})` : I.pt.k === 'rot' ? 'Concurrence' : '',
        tit: I.pt.k === 'tit', il, ic: ic || 'mid', club, nat: p.nat || '', age: p.age, r: p.r, ntc: H.ntc(p.r), pe: p.age < 26 ? '~' + p.pe : '—',
        ct: cid === 'FREE' ? 'libre' : p.ct + ' an' + (p.ct > 1 ? 's' : ''), val: cid === 'FREE' ? '—' : money(H.val(p)) };
    };
    const market = (G.market || []).map((m: any) => ({ m, p: H.findP(m.cid, m.id) })).filter((x: any) => x.p && (mflt === 'all' || x.p.pos === mflt))
      .map(({ m, p }: any) => row(p, m.cid, m.cid === 'ABR' ? p.club + ' (étranger)' : `${H.clubName(m.cid)} (${ctx.DIV[G.clubs[m.cid].div].n})`));
    const free = G.free.filter((p: any) => Math.abs(p.r - H.LVL[G.div]) <= 10 && (mflt === 'all' || p.pos === mflt)).sort((a: any, b: any) => b.r - a.r).slice(0, 12)
      .map((p: any) => row(p, 'FREE', 'Sans club'));
    return { open, off: !open || full, mflt, ban: !!(G.dncg && G.dncg.ban), market, free };
  });
  const lines = [['all', 'Tous'], ...H.PO.map((p: string) => [p, H.POS[p] + 's'])] as [string, string][];
  type Row = (typeof V)['market'][number];
</script>

{#snippet players(rows: Row[], empty: string)}
  <div class="scroll"><table class="sq mk stack"><thead><tr><th>Poste</th><th>Joueur</th><th>Âge</th><th>Note</th><th>Potentiel</th><th>Contrat</th><th>Valeur</th><th></th></tr></thead><tbody>
    {#each rows as p}
      <tr>
        <td><span title={p.title}>{p.role}</span></td>
        <td><button class="lnk" onclick={() => ctx.openSheet(p.id, p.cid)}>{p.n}</button>
          {#if p.pt}<span class={p.tit ? 'tag t-xi' : 'tag'}>{p.pt}</span>{/if} <span class="tag int-{p.ic}">{p.il}</span><div class="hint">{p.club}{p.nat ? ' · ' + p.nat : ''}</div></td>
        <td>{p.age}</td><td class="nt {p.ntc}">{p.r}</td><td>{p.pe}</td><td>{p.ct}</td><td>{p.val}</td>
        <td><button disabled={V.off} onclick={() => ctx.negotiate(p.cid, p.id)}>Négocier</button></td>
      </tr>
    {:else}
      <tr><td colspan="8">{empty}</td></tr>
    {/each}
  </tbody></table></div>
{/snippet}

<div class="panel"><h2>Mercato {V.open ? 'ouvert' : 'fermé'}</h2>
  <p class="hint">{V.open ? 'Fenêtres réelles : jusqu’au 1er septembre et du 1er janvier au 2 février.' : 'Prochaine ouverture : 1er janvier ou été prochain. Les joueurs libres restent signables, mais seulement pendant les fenêtres.'} Chaque transfert se négocie en deux temps : l’indemnité avec le club, puis le salaire avec le joueur. Commission d’agent : 8 % de l’indemnité.{#if V.ban} <b>Interdiction DNCG : seuls les joueurs libres sont accessibles.</b>{/if}</p>
  <div class="chips">{#each lines as [k, l]}<button class={V.mflt === k ? 'on' : ''} onclick={() => ctx.setMflt(k)}>{l}</button>{/each}</div>
  {@render players(V.market, 'Personne à ce poste.')}
</div>
<div class="panel" style="margin-top:18px"><h2>Joueurs libres</h2><p class="hint">Pas d’indemnité de transfert, mais une prime à la signature plus élevée (50 % du salaire annuel). Pour un jeune de 23 ans ou moins, une indemnité de formation est due à son club formateur.</p>
  {@render players(V.free, 'Aucun joueur libre intéressant.')}
</div>
