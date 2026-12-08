<script lang="ts">
  // Onglet Compétitions (« classement ») : évolution de notre rang, classements des trois divisions (au choix), play-offs et
  // barrages, Coupe de France, Europe, palmarès. Portage fidèle de l'ancien classement() de ui.js et de son tableau
  // tableHTML(d, false) (même HTML, vérifié par tests/onglets.mjs). Le choix de la division est un geste de ui.js (ctx.setLtab).
  import { ui } from './state.svelte.js';
  import type { Ctx } from './main.ts';
  let { ctx }: { ctx: Ctx } = $props();
  const H = ctx.H;

  const LEG = ['Vert : montée directe (2). Jaune : play-offs (3e à 6e), le vainqueur joue un barrage contre le 16e de Ligue 2. Rouge : relégation en National 2 (3).',
    'Vert : montée directe (2). Jaune : play-offs (3e à 5e), puis barrage contre le 16e de Ligue 1. 16e : barrage contre le vainqueur des play-offs de Ligue 3. Rouge : relégation (2).',
    'Vert : Ligue des champions (1er à 3e). 4e : Ligue Europa, 5e : Ligue Conférence. 16e : barrage contre le vainqueur des play-offs de Ligue 2. Rouge : relégation (2).'];
  // couleur de la ligne selon la place (comme l'ancien tableHTML)
  const mark = (d: number, i: number) => d === 2 ? (i < 3 ? 'up' : i === 15 ? 'mid' : i >= 16 ? 'dn' : '') : d === 1 ? (i < 2 ? 'up' : i < 5 ? 'mid' : i === 15 ? 'midd' : i >= 16 ? 'dn' : '') : (i < 2 ? 'up' : i < 6 ? 'mid' : i >= 15 ? 'dn' : '');

  // Relu à chaque render() ; des copies et des valeurs seulement
  const V = $derived.by(() => {
    ui.ver;
    const G = ctx.G as any, lt = H.ltab() ?? G.div, rk = [...((G.sea && G.sea.rk) || [])];
    const rows = (ctx.table(lt) as any[]).map((t, i) => ({ me: t.id === 'ME', mark: mark(lt, i), crest: ctx.crestOf(t.id, 18), n: H.clubName(t.id), rival: t.id === G.rival,
      P: t.P, W: t.W, D: t.D, L: t.L, diff: (t.F - t.A > 0 ? '+' : '') + (t.F - t.A),
      niv: t.id === 'ME' ? Math.round(ctx.str()) : Math.round((G.clubs[t.id] || G.gone && G.gone[t.id] || { s: 0 }).s) || '—', pts: t.pts }));
    const eu = G.eu ? { n: H.EUP[G.eu.comp].n, pts: G.eu.pts, alive: G.eu.alive, hist: G.eu.hist.map((h: any) => ({ ...h })) } : null;
    return { lt, rk, chart: H.lineChart(rk, true, 1, 18), rows, po: G.po && G.po.res.length ? [...G.po.res] : null,
      cup: G.cup.hist.map((h: any) => ({ k: H.CUPR[h.k], opp: h.opp, won: h.won, us: h.us, th: h.th })), cupIn: H.CUPR[[0, 2, 4][G.div]], eu,
      troph: (G.troph || []).map((t: any) => ({ svg: H.trophySVG(t.ic, 64), t: t.t, y: t.y })), titles: G.titles, cups: G.cups, hist: G.hist.map((h: any) => ({ ...h })) };
  });
</script>

<div class="panel"><h2>Évolution du classement</h2>{@html V.chart}{#if V.rk.length > 1}<div class="meta"><span>Meilleur rang : {Math.min(...V.rk)}e</span><span>Pire rang : {Math.max(...V.rk)}e</span><span>Actuel : {V.rk[V.rk.length - 1]}e</span><span class="hint">Haut du graphique = 1re place</span></div>{/if}</div>
<div class="panel" style="margin-top:18px"><div class="chips">{#each [0, 1, 2] as d}<button class={V.lt === d ? 'on' : ''} onclick={() => ctx.setLtab(d)}>{ctx.DIV[d].n}</button>{/each}</div><h2>{ctx.DIV[V.lt].n}</h2>
  <div class="scroll"><table><thead><tr><th>#</th><th>Club</th><th>J</th><th>G</th><th>N</th><th>P</th><th>Diff</th><th>Niv.</th><th>Pts</th></tr></thead><tbody>{#each V.rows as t, i}<tr class="{t.me ? 'me' : ''} {t.mark}"><td>{i + 1}</td><td><span class="tc">{@html t.crest}{t.n}</span>{#if t.rival} <span class="tag">Rival</span>{/if}</td><td>{t.P}</td><td>{t.W}</td><td>{t.D}</td><td>{t.L}</td><td>{t.diff}</td><td>{t.niv}</td><td><b>{t.pts}</b></td></tr>{/each}</tbody></table></div><p class="hint">{LEG[V.lt]}</p></div>
{#if V.po}<div class="panel" style="margin-top:18px"><h2>Play-offs et barrages</h2>{#each V.po as l}<div class="row"><span>{l}</span></div>{/each}</div>{/if}
<div class="panel" style="margin-top:18px"><h2>Coupe de France</h2>{#each V.cup as h}<div class="row"><span>{h.k} : {h.opp}</span><span class="r {h.won ? 'hi' : 'lo'}">{h.us}-{h.th} {h.won ? 'qualifié' : 'éliminé'}</span></div>{:else}<p class="hint">Entrée en lice : {V.cupIn}.</p>{/each}</div>
{#if V.eu}<div class="panel" style="margin-top:18px"><h2>{V.eu.n}</h2><p class="hint">{V.eu.pts} pts en phase de ligue{V.eu.alive ? '' : ' · éliminé ou terminé'}</p>{#each V.eu.hist as h}<div class="row"><span>{h.k ? h.k + ' : ' : ''}{h.opp}</span><span class="r">{h.us}-{h.th}</span></div>{/each}</div>{/if}
<div class="panel" style="margin-top:18px"><h2>Palmarès</h2>{#if V.troph.length}<div class="trow">{#each V.troph as t}<div class="tro">{@html t.svg}<b>{t.t}</b><span class="hint">{t.y}</span></div>{/each}</div>{/if}{#if V.titles}<p><b>{V.titles} titre{V.titles > 1 ? 's' : ''} de champion</b></p>{/if}{#if V.cups}<p><b>{V.cups} Coupe{V.cups > 1 ? 's' : ''} de France</b></p>{/if}{#each V.hist as h}<div class="row"><span>{h.y}-{h.y + 1} · {h.d}{#if h.b}<br><span class="hint">Buteur : {h.b}</span>{/if}</span><span class="r">{h.r}e</span></div>{:else}<p class="hint">Première saison en cours.</p>{/each}</div>
