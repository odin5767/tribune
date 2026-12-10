<script lang="ts">
  // Onglet Histoire : blason et devise, trophées, records du club, Panthéon (hommage aux légendes), meilleurs buteurs et
  // joueurs les plus capés de toute l'histoire (effectif actuel compris), saisons passées. Portage fidèle de l'ancien
  // histoire() de ui.js (même HTML, vérifié par tests/onglets.mjs). L'hommage est un geste de ui.js (ctx.rendreHommage), aussi
  // appelé par l'ancien gestionnaire de clics.
  import { ui } from './state.svelte.js';
  import type { Ctx } from './main.ts';
  let { ctx }: { ctx: Ctx } = $props();
  const H = ctx.H;

  const RECS: [string, string][] = [['Meilleur classement', 'best'], ['Plus large victoire', 'win'], ['Plus lourde défaite', 'loss'], ['Record d’affluence', 'att'], ['Recrue la plus chère', 'tin'], ['Plus grosse vente', 'tout']];

  // Relu à chaque render() ; des copies et des valeurs seulement
  const V = $derived.by(() => {
    ui.ver;
    const G = ctx.G as any, R = G.rec || {}, cur: Record<string, any> = {};
    // même construction que l'ancien écran (ordre des clés compris : il départage les égalités)
    G.sq.forEach((p: any) => { cur[p.id] = { n: p.n, pos: p.pos, tm: p.tm || 0, tg: p.tg || 0, y1: p.y1 || G.year, y2: '', now: 1 }; });
    const all = Object.assign({}, G.alltime || {}, cur), A = Object.entries(all).map(([id, v]: [string, any]) => ({ id, ...v }));
    const ts = [...A].sort((a, b) => b.tg - a.tg).slice(0, 10).filter(x => x.tg), tm = [...A].sort((a, b) => b.tm - a.tm).slice(0, 10).filter(x => x.tm);
    return { crest: ctx.myCrest(64), name: G.club.name, motto: G.club.motto, troph: (G.troph || []).map((t: any) => ({ svg: H.trophySVG(t.ic, 56), t: t.t, y: t.y })),
      recs: RECS.map(([l, k]) => ({ l, txt: R[k] ? R[k].txt : '—' })),
      leg: (G.legends || []).map((l: any) => ({ face: H.portrait({ id: l.id, n: l.n, age: 30 }, 48), n: l.n, pos: H.POS[l.pos], y1: l.y1, y2: l.y2, tm: l.tm, tg: l.tg, hon: !!l.hon })),
      ts, tm, hist: G.hist.slice().reverse().map((h: any) => ({ ...h })), W: H.histoireVue(), succes: H.succes() };
  });
</script>

<div class="panel"><div class="tc" style="gap:14px">{@html V.crest}<div><h2 style="margin:0">Histoire de {V.name}</h2>{#if V.motto}<p class="hint" style="margin:2px 0 0;font-style:italic">« {V.motto} »</p>{/if}</div></div>
  {#if V.troph.length}<div class="trow" style="margin-top:14px">{#each V.troph as t}<div class="tro">{@html t.svg}<b>{t.t}</b><span class="hint">{t.y}</span></div>{/each}</div>{:else}<p class="hint">Aucun trophée pour l’instant. L’histoire reste à écrire.</p>{/if}</div>
<div class="panel" style="margin-top:18px"><h2>Records</h2>{#each V.recs as r}<div class="row"><span>{r.l}</span><span class="r" style="white-space:normal;text-align:right">{r.txt}</span></div>{/each}</div>
<div class="panel" style="margin-top:18px"><h2>Panthéon</h2><p class="hint">Les joueurs partis après au moins 80 matchs ou 30 buts sous nos couleurs.</p>{#if V.leg.length}<div class="cards">{#each V.leg as l, i}<div class="pc">{@html l.face}<b>{l.n}</b><span class="hint">{l.pos} · {l.y1}–{l.y2} · {l.tm} matchs · {l.tg} buts</span>{#if l.hon}<span class="tag t-xi">Hommage rendu</span>{:else}<button class="ghost" onclick={() => ctx.rendreHommage(i)}>Lui rendre hommage</button>{/if}</div>{/each}</div>{:else}<p class="hint">Personne encore. Les légendes se construisent saison après saison.</p>{/if}</div>
<div class="tgrid" style="margin-top:18px"><div class="panel"><h2>Meilleurs buteurs</h2>{#each V.ts as x, i}<div class="row"><span>{i + 1}. {x.n}{#if x.now} <span class="tag t-xi">Au club</span>{/if}</span><span class="r">{x.tg} buts</span></div>{:else}<p class="hint">—</p>{/each}</div>
  <div class="panel"><h2>Plus de matchs</h2>{#each V.tm as x, i}<div class="row"><span>{i + 1}. {x.n}{#if x.now} <span class="tag t-xi">Au club</span>{/if}</span><span class="r">{x.tm} matchs</span></div>{:else}<p class="hint">—</p>{/each}</div></div>
{#if V.W.nb}{@const W = V.W}<div class="panel" style="margin-top:18px"><h2>Le club en chiffres</h2><div class="row"><span>Saisons disputées</span><span class="r">{W.nb}</span></div><div class="row"><span>En Ligue 1 · Ligue 2 · Ligue 3{W.n2 ? ' · National 2' : ''}</span><span class="r">{W.par[0]} · {W.par[1]} · {W.par[2]}{W.n2 ? ' · ' + W.n2 : ''}</span></div><div class="row"><span>Meilleure place au niveau national</span><span class="r">{W.best}e</span></div>{#if W.att}<div class="row"><span>Affluence moyenne (meilleure saison)</span><span class="r">{W.att.toLocaleString('fr-FR')} ({W.attMax.toLocaleString('fr-FR')})</span></div>{/if}{#if W.pts}<svg class="spark" viewBox="0 0 100 40" preserveAspectRatio="none" aria-label="Parcours du club"><polyline fill="none" stroke="var(--c1)" stroke-width="2" vector-effect="non-scaling-stroke" points={W.pts}/></svg><p class="hint">Parcours : en haut la Ligue 1, en bas la Ligue 3 et au-delà.</p>{/if}</div>{/if}
<div class="panel" style="margin-top:18px"><h2>Saison par saison</h2>{#each V.hist as h}<div class="row"><span>{h.y}-{h.y + 1} · {h.d}{#if h.b}<br><span class="hint">Buteur : {h.b}</span>{/if}</span><span class="r">{h.r}e</span></div>{:else}<p class="hint">Première saison en cours.</p>{/each}</div>
<div class="panel" style="margin-top:18px"><h2>Palmarès du football français</h2>{#if V.W.saisons.length}<div class="scroll"><table class="sq"><thead><tr><th>Saison</th><th>Ligue 1</th><th>Ligue 2</th><th>Ligue 3</th><th>Coupe de France</th></tr></thead><tbody>{#each V.W.saisons as w}<tr><td>{w.y}-{w.y + 1}</td>{#each w.ch as c}<td>{#if c.me}<b>{c.n}</b>{:else}{c.n}{/if}</td>{/each}<td>{#if w.cdf.me}<b>{w.cdf.n}</b>{:else}{w.cdf.n}{/if}</td></tr>{/each}</tbody></table></div>
  <h3 style="margin:14px 0 4px;font-size:20px">Clubs les plus titrés</h3><div class="scroll"><table class="sq"><thead><tr><th>Club</th><th>Ligue 1</th><th>Coupe de France</th><th>Ligue 2</th><th>Ligue 3</th></tr></thead><tbody>{#each V.W.top as c}<tr class={c.me ? 'me' : ''}><td>{c.n}</td>{#each c.t as t}<td>{t || '—'}</td>{/each}</tr>{/each}</tbody></table></div>{:else}<p class="hint">Le palmarès s’écrira à la fin de la première saison.</p>{/if}</div>
{@html V.succes}
