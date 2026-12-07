<script lang="ts">
  // Onglet Effectif : chiffres de l'effectif, postes mal couverts, valeur de l'effectif, liste des joueurs (filtre par
  // ligne, fiche, prolonger, prêter, libérer), joueurs prêtés, entraîneur et candidats.
  // Portage fidèle de l'ancien club() de ui.js (même HTML, vérifié par tests/onglets.mjs). Les boutons appellent les gestes
  // de ui.js (ctx.openSheet, ctx.renew…), les mêmes que ceux des anciens écrans (fiche du joueur).
  import { ui } from './state.svelte.js';
  import type { Ctx } from './main.ts';
  let { ctx }: { ctx: Ctx } = $props();
  const H = ctx.H, money = ctx.money;

  // Relu à chaque render() ; on ne garde que des copies et des valeurs (la partie est modifiée sur place)
  const V = $derived.by(() => {
    ui.ver;
    const G = ctx.G as any, c = G.coach, flt = H.flt(), ids: Set<string> = H.xiIds(), open = H.win();
    const list = [...G.sq].sort((x: any, y: any) => H.PO.indexOf(x.pos) - H.PO.indexOf(y.pos) || y.r - x.r).filter((p: any) => flt === 'all' || p.pos === flt);
    const tsc = [...G.sq].sort((a: any, b: any) => b.g - a.g)[0], pa = [...G.sq].sort((a: any, b: any) => (b.pd || 0) - (a.pd || 0))[0];
    const bm = [...G.sq].filter((q: any) => q.mj >= 5).sort((a: any, b: any) => b.nt / b.mj - a.nt / a.mj)[0];
    const xa: any[] = H.xi(), sv: number[] = [...((G.sea && G.sea.sv) || [])];
    const few = G.sq.length <= 16;
    return {
      flt, n: G.sq.length, f: c.f, xiAvg: Math.round(H.xiAvg()), wages: H.playerWages(), inj: G.sq.filter((p: any) => p.inj).length,
      tsc: tsc && tsc.g ? { n: tsc.n, g: tsc.g } : null, pa: pa && pa.pd ? { n: pa.n, pd: pa.pd } : null, bm: bm ? { n: bm.n, moy: H.moy(bm) } : null,
      holes: xa.filter(x => !x.p || x.hp).map(x => x.p ? `${H.ROLES[x.sl][1].toLowerCase()} (${H.short(x.p.n)}, ${H.rl(x.p)}, dépanne)` : `${H.ROLES[x.sl][1].toLowerCase()} (personne)`),
      sv, sqVal: sv.length > 1 ? G.sq.reduce((a: number, p: any) => a + H.val(p), 0) : 0,
      chart: sv.length > 1 ? H.lineChart(sv, false, Math.min(...sv) * .95, Math.max(...sv) * 1.05) : '',
      rows: list.map((p: any) => ({
        id: p.id, n: p.n, title: H.rn(p), role: H.roleTxt(p), face: H.portrait(p, 28), xi: ids.has(p.id), forced: G.forced === p.id, tl: !!p.tl,
        inj: p.inj, sus: !!p.sus, loan: !!p.loan, ct: p.ct, intl: !!H.intl(p), age: p.age, r: p.r, ntc: H.ntc(p.r), fit: p.fit, mor: p.mor, w: p.w,
        val: p.loan ? 0 : H.val(p), season: `${p.mj} m · ${p.g} b · ${p.pd || 0} pd · ${H.moy(p)}`,
        renew: !p.loan && p.ct <= 2, lend: open && !p.loan && p.age <= 23 && !ids.has(p.id),
      })),
      few, lo: H.loanedOut().map(({ p, c }: any) => ({ n: p.n, rl: H.rl(p), r: p.r, club: c.n, div: ctx.DIV[c.div].n })),
      coach: { n: c.n, st: c.st, sal: c.sal, pref: c.pref || '4-4-2', sty: H.STYL[c.sty || H.cSty()].n.toLowerCase(),
        adapted: c.ps && c.ps !== c.sty ? H.STYL[c.ps].n.toLowerCase() : '', conf: Math.round(c.conf),
        bars: [['Tactique', c.tac], ['Gestion humaine', c.hum], ['Formation des jeunes', c.jeu], ['Ego', c.ego]] as [string, number][] },
      cands: G.cands ? G.cands.map((x: any) => {
        const f = H.chooseForm(G.sq, x.tac, x.sty) || x.pref, L = H.bestXI(G.sq, f, true), v = H.fitPct(H.styleFit(L, x.sty || 'pos', f));
        return { n: x.n, st: x.st, tac: x.tac, hum: x.hum, jeu: x.jeu, ego: x.ego, sty: H.STYL[x.sty || 'pos'].n, pref: x.pref, f, v, sal: x.sal };
      }) : null,
    };
  });
  const lines = [['all', 'Tous'], ...H.PO.map((p: string) => [p, H.POS[p] + 's'])] as [string, string][];
</script>

<div class="panel"><h2>Effectif</h2>
  <div class="meta" style="margin:0 0 12px;font-size:15px">
    <span>Joueurs : <b>{V.n}</b></span><span>Système du coach : <b>{V.f}</b></span><span>Note du onze : <b>{V.xiAvg}</b></span>
    <span>Masse salariale : <b>{money(V.wages)}</b> brut ({money(V.wages * ctx.F.CH)} chargé)</span><span>Blessés : <b>{V.inj}</b></span>
    {#if V.tsc}<span>Buteur : <b>{V.tsc.n} ({V.tsc.g})</b></span>{/if}
    {#if V.pa}<span>Passeur : <b>{V.pa.n} ({V.pa.pd})</b></span>{/if}
    {#if V.bm}<span>Meilleure moyenne : <b>{V.bm.n} ({V.bm.moy})</b></span>{/if}
  </div>
  {#if V.holes.length}<div class="warn">Postes mal couverts : {V.holes.join(', ')}. Une recrue à ces postes renforcerait le onze.</div>{/if}
  {#if V.sv.length > 1}
    <h3 style="font-size:20px;margin:6px 0 4px">Valeur de l’effectif : {money(V.sqVal)}</h3>{@html V.chart}
    <div class="meta" style="margin-bottom:10px"><span>Début de saison : {money(V.sv[0])}</span><span>Maximum : {money(Math.max(...V.sv))}</span></div>
  {/if}
  <div class="chips">{#each lines as [k, l]}<button class={V.flt === k ? 'on' : ''} onclick={() => ctx.setFlt(k)}>{l}</button>{/each}</div>
  <div class="scroll"><table class="sq stack"><thead><tr><th>Poste</th><th>Joueur</th><th>Âge</th><th>Note</th><th>Forme</th><th>Moral</th><th>Contrat</th><th>Salaire brut</th><th>Valeur</th><th>Saison</th><th>Actions</th></tr></thead><tbody>
    {#each V.rows as p (p.id)}
      <tr>
        <td><span title={p.title}>{p.role}</span></td>
        <td><span class="tc">{@html p.face}<button class="lnk" onclick={() => ctx.openSheet(p.id)}>{p.n}</button></span>
          {#if p.xi}<span class="tag t-xi">Titulaire</span>{/if}{#if p.forced} <span class="tag t-ct">Imposé</span>{/if}{#if p.tl} <span class="tag t-ct">En vente</span>{/if}{#if p.inj} <span class="tag t-inj">Blessé {p.inj} sem.</span>{/if}{#if p.sus} <span class="tag t-inj">Suspendu</span>{/if}{#if p.loan} <span class="tag">Prêt</span>{:else if p.ct === 1} <span class="tag t-ct">Fin de contrat</span>{/if}{#if p.intl} <span class="tag">International</span>{/if}</td>
        <td>{p.age}</td><td class="nt {p.ntc}">{p.r}</td><td class={p.fit < 75 ? 'lo' : ''}>{Math.round(p.fit)} %</td><td class={p.mor < 35 ? 'lo' : p.mor > 75 ? 'hi' : ''}>{Math.round(p.mor)}</td>
        <td>{p.loan ? 'prêt' : p.ct + ' an' + (p.ct > 1 ? 's' : '')}</td><td>{money(p.w)}</td><td>{p.loan ? '—' : money(p.val)}</td><td>{p.season}</td>
        <td>{#if p.renew}<button class="ghost" onclick={() => ctx.renew(p.id)}>Prolonger</button>{/if}{#if p.lend}<button class="ghost" onclick={() => ctx.lend(p.id)}>Prêter</button>{/if}<button class="ghost" disabled={V.few} onclick={() => ctx.release(p.id)}>{p.loan ? 'Renvoyer' : 'Libérer'}</button></td>
      </tr>
    {/each}
  </tbody></table></div>
  {#if V.lo.length}
    <h3 style="margin:16px 0 6px;font-size:22px">Prêtés</h3>
    {#each V.lo as l}<div class="row"><span><b>{l.n}</b> · {l.rl} · note {l.r}</span><span class="hint">à {l.club} ({l.div}) jusqu’en fin de saison</span></div>{/each}
  {/if}
  <p class="hint">Le coach compose lui-même son onze selon la note, la forme et le moral. Un entraîneur tacticien (tactique 58+) adapte son système à l’effectif ; les autres gardent leur schéma préféré. Pour vendre, mets un joueur sur la liste des transferts depuis sa fiche : les offres arriveront au bureau. Libérer coûte la moitié des salaires restants.</p>
</div>
<div class="panel" style="margin-top:18px"><h2>Entraîneur</h2>
  <div class="row"><div><b>{V.coach.n}</b> <span class="tag">{V.coach.st}</span><div class="hint">Salaire : {money(V.coach.sal)}/saison · schéma préféré {V.coach.pref} · style {V.coach.sty}{V.coach.adapted ? ` (adapté : ${V.coach.adapted})` : ''}</div></div><div class="r">Confiance {V.coach.conf}</div></div>
  {#each V.coach.bars as [l, v]}<div class="row"><span>{l}</span><div style="flex:1;max-width:260px" class="bar"><i style="width:{v}%;background:var(--c1)"></i></div><span class="r">{v}</span></div>{/each}
  <div class="next">{#if !V.cands}<button id="cands" class="ghost" onclick={() => ctx.proposeCoaches()}>Chercher un autre entraîneur</button>{/if}</div>
  {#if V.cands}
    <p class="hint">{V.coach.st.startsWith('Intérim') ? 'Aucune indemnité pour l’intérimaire.' : `Licencier ${V.coach.n} coûte ${money(V.coach.sal * .5)} d’indemnités.`}</p>
    <div class="cards">{#each V.cands as x, i}<div class="pc"><b>{x.n}</b><span class="tag">{x.st}</span><span class="hint">Tactique {x.tac} · Humain {x.hum} · Jeunes {x.jeu} · Ego {x.ego}</span><span><b>{x.sty}</b> · {x.pref}</span><span class="hint">Adéquation avec ton effectif : <b class={x.v >= 58 ? 'ok' : x.v < 42 ? 'ko' : ''}>{x.v}/100</b> (en {x.f})</span><span>{money(x.sal)}/saison</span><button onclick={() => ctx.hireCoach(i)}>Engager</button></div>{/each}</div>
  {/if}
</div>
