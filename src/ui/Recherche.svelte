<script lang="ts">
  // Onglet Recherche : tous les joueurs du monde (clubs, libres, étranger), filtres, tri par colonne, pages de 40, comparaison
  // de deux joueurs, négociation. Portage fidèle de l'ancien recherche() de ui.js (même HTML, vérifié par tests/onglets.mjs).
  // Les filtres, le tri, la page et la comparaison sont l'état de l'écran (srch et cmp de bridge.js), changés par les gestes
  // de ui.js (ctx.setSrch, ctx.sortBy, ctx.pageBy, ctx.toggleCmp, ctx.openCmp, ctx.clearCmp).
  import { ui } from './state.svelte.js';
  import type { Ctx } from './main.ts';
  let { ctx }: { ctx: Ctx } = $props();
  const H = ctx.H, money = ctx.money;

  // Relu à chaque render() ; des copies et des valeurs seulement
  const V = $derived.by(() => {
    ui.ver;
    const G = ctx.G as any, f = { ...H.srch() }, cmp = [...H.cmp()], open = H.win();
    const a = H.allPlayers().filter(({ p, cid, div }: any) => (f.pos === 'all' || p.pos === f.pos || H.rl(p) === f.pos || p.r2 === f.pos) && p.age >= f.amin && p.age <= f.amax && p.r >= f.rmin
      && (!f.pmax || (cid === 'FREE' ? 0 : H.val(p)) <= f.pmax) && (!f.fin || p.ct <= 1) && (!f.nat || (p.nat || '').toLowerCase().includes(f.nat.toLowerCase())) && (f.div === 'all' || String(div) === f.div));
    const K: Record<string, (p: any) => number> = { r: p => p.r, age: p => p.age, pe: p => p.pe, val: p => H.val(p), w: p => p.w, ct: p => p.ct };
    a.sort((x: any, y: any) => (K[f.sort](x.p) - K[f.sort](y.p)) * f.dir);
    const n = a.length, off = !open || G.sq.length >= 32;
    const rows = a.slice(f.page * 40, f.page * 40 + 40).map(({ p, cid, club }: any) => ({ id: p.id, cid, n: p.n, title: H.rn(p), role: H.roleTxt(p), club, nat: p.nat || '',
      age: p.age, r: p.r, ntc: H.ntc(p.r), pe: p.age < 26 ? '~' + p.pe : '—', ct: cid === 'FREE' ? 'libre' : p.ct + ' an' + (p.ct > 1 ? 's' : ''), w: money(p.w),
      val: cid === 'FREE' ? '—' : money(H.val(p)), cmp: cmp.some((c: any) => c.id === p.id) }));
    return { f, ncmp: cmp.length, open, off, n, rows, pages: Math.max(1, Math.ceil(n / 40)) };
  });
  const posOpts = [['all', 'Tous'], ...H.PO.map((p: string) => [p, H.POS[p] + 's (tous)']), ...Object.entries(H.ROLES).map(([k, v]: [string, any]) => [k, k + ' · ' + v[1]])] as [string, string][];
  const pmaxOpts: [number, string][] = [[0, 'Peu importe'], [1e5, '100 k€'], [3e5, '300 k€'], [1e6, '1 M€'], [3e6, '3 M€'], [1e7, '10 M€'], [3e7, '30 M€']];
  const cols: [string, string][] = [['age', 'Âge'], ['r', 'Note'], ['pe', 'Potentiel'], ['ct', 'Contrat'], ['w', 'Salaire'], ['val', 'Valeur']];
  const num = (k: string) => (e: Event) => ctx.setSrch(k, +(e.currentTarget as HTMLInputElement).value);
</script>

<div class="panel"><h2>Recherche de joueurs</h2>
  <div class="filters"><label>Poste<select id="f_pos" onchange={e => ctx.setSrch('pos', e.currentTarget.value)}>{#each posOpts as [k, l]}<option value={k} selected={V.f.pos === k}>{l}</option>{/each}</select></label>
    <label>Âge min<input type="number" id="f_amin" min="16" max="40" value={V.f.amin} onchange={num('amin')}></label><label>Âge max<input type="number" id="f_amax" min="16" max="40" value={V.f.amax} onchange={num('amax')}></label><label>Note min<input type="number" id="f_rmin" min="0" max="99" value={V.f.rmin} onchange={num('rmin')}></label>
    <label>Valeur max<select id="f_pmax" onchange={e => ctx.setSrch('pmax', +e.currentTarget.value)}>{#each pmaxOpts as [v, l]}<option value={v} selected={V.f.pmax == v}>{l}</option>{/each}</select></label>
    <label>Championnat<select id="f_div" onchange={e => ctx.setSrch('div', e.currentTarget.value)}><option value="all" selected={V.f.div === 'all'}>Tous</option>{#each [2, 1, 0] as d}<option value={d} selected={V.f.div === String(d)}>{ctx.DIV[d].n}</option>{/each}<option value="-1" selected={V.f.div === '-1'}>Libres</option><option value="-2" selected={V.f.div === '-2'}>Étranger</option></select></label>
    <label>Nationalité<input type="text" id="f_nat" value={V.f.nat} placeholder="ex. Sénégal" onchange={e => ctx.setSrch('nat', e.currentTarget.value)}></label><label class="ck"><input type="checkbox" id="f_fin" checked={V.f.fin} onchange={e => ctx.setSrch('fin', e.currentTarget.checked)}> Fin de contrat</label></div>
  <p class="hint">{V.n.toLocaleString('fr-FR')} joueurs trouvés. Clique sur un en-tête pour trier. Coche deux joueurs pour les comparer.{V.open ? '' : ' Mercato fermé : négociations à la prochaine fenêtre.'}</p>
  {#if V.ncmp}<div class="next" style="margin:0 0 10px"><button id="cmpgo" disabled={V.ncmp < 2} onclick={() => ctx.openCmp()}>Comparer ({V.ncmp}/2)</button><button class="ghost" id="cmpclr" onclick={() => ctx.clearCmp()}>Vider</button></div>{/if}
  <div class="scroll"><table class="sq mk stack"><thead><tr><th>Poste</th><th>Joueur</th>{#each cols as [k, l]}<th><button class="lnk" onclick={() => ctx.sortBy(k)}>{l}{V.f.sort === k ? (V.f.dir < 0 ? ' ▼' : ' ▲') : ''}</button></th>{/each}<th></th></tr></thead><tbody>
    {#each V.rows as p}
      <tr><td><span title={p.title}>{p.role}</span></td><td><button class="lnk" onclick={() => ctx.openSheet(p.id, p.cid)}>{p.n}</button><div class="hint">{p.club}{p.nat ? ' · ' + p.nat : ''}</div></td>
        <td>{p.age}</td><td class="nt {p.ntc}">{p.r}</td><td>{p.pe}</td><td>{p.ct}</td><td>{p.w}</td><td>{p.val}</td>
        <td><button class="ghost" onclick={() => ctx.toggleCmp(p.cid, p.id)}>{p.cmp ? '✓ Comparé' : 'Comparer'}</button><button disabled={V.off} onclick={() => ctx.negotiate(p.cid, p.id)}>Négocier</button></td></tr>
    {/each}
  </tbody></table></div>
  <div class="next">{#if V.f.page > 0}<button class="ghost" id="pgp" onclick={() => ctx.pageBy(-1)}>Page précédente</button>{/if}<span class="hint">Page {V.f.page + 1} / {V.pages}</span>{#if (V.f.page + 1) * 40 < V.n}<button class="ghost" id="pgn" onclick={() => ctx.pageBy(1)}>Page suivante</button>{/if}</div></div>
