<script lang="ts">
  // Onglet Tactique : système et style choisis par l'entraîneur, adéquation de l'effectif au style, postes mal couverts,
  // onze sur le terrain (note du jour, forme), remplaçants. Portage fidèle de l'ancien tactique() de ui.js (même HTML,
  // vérifié par tests/onglets.mjs). Un joueur cliqué ouvre sa fiche (geste ctx.openSheet).
  import { ui } from './state.svelte.js';
  import type { Ctx } from './main.ts';
  let { ctx }: { ctx: Ctx } = $props();
  const H = ctx.H;
  const LIG: Record<string, string> = { D: 'des défenseurs', M: 'des milieux', A: 'des attaquants' };

  // Relu à chaque render() ; des copies et des valeurs seulement (la partie est modifiée sur place)
  const V = $derived.by(() => {
    ui.ver;
    const G = ctx.G as any, c = G.coach, f = c.f || '4-4-2', L: any[] = H.xi(), ln: number[] = H.LINES[f], ids: Set<string> = H.xiIds();
    // le onze, ligne par ligne, placé sur le terrain
    let k = 0;
    const chips = ln.flatMap((n, l) => L.slice(k, k += n).map((x, i) => {
      const p = x.p;
      return { id: p ? p.id : null, off: !!(x.hp || !p), top: 88 - l * (78 / (ln.length - 1)), left: (i + 1) * 100 / (n + 1),
        title: `${H.ROLES[x.sl][1]}${p ? ' : ' + p.n + ' (' + H.rn(p) + ')' : ' : vide'}`, sl: x.sl, e: p ? Math.round(x.e) : '—', nm: p ? H.short(p.n) : 'Vide', fit: p ? p.fit : 0 };
    }));
    const bench = [...G.sq].filter((p: any) => !ids.has(p.id)).sort((a: any, b: any) => H.PO.indexOf(a.pos) - H.PO.indexOf(b.pos) || b.r - a.r)
      .map((p: any) => ({ id: p.id, n: p.n, title: H.rn(p), role: H.roleTxt(p), inj: !!p.inj, sus: !!p.sus, r: p.r, fit: Math.round(p.fit), mor: Math.round(p.mor) }));
    const sty = H.cSty(), SY = H.STYL[sty], sf = H.styleFit(L, sty, f), syn = (SY.syn || {})[f];
    const others = Object.keys(H.STYL).map(k => [k, H.styleFit(L, k, f)] as [string, number]).sort((a, b) => b[1] - a[1]);
    return {
      f, sty: SY.n, styD: SY.d, coach: c.n, st: c.st.toLowerCase(), tac: c.tac, sf, pct: H.fitPct(sf), syn,
      needs: SY.k.map(([k, a]: [string, string]) => `${H.ATN[a].toLowerCase()} ${k === '*' ? 'de tous' : k === 'W' ? 'des joueurs de couloir' : k.length === 1 ? LIG[k] : 'du ' + k}`).join(', '),
      others: others.map(([k, v]) => `${H.STYL[k].n} ${H.fitPct(v)}`).join(' · '),
      holes: L.filter(x => !x.p || x.hp).map(x => `${x.sl}${x.p ? ` (${H.short(x.p.n)}, ${H.rl(x.p)})` : ' (vide)'}`).join(', '),
      chips, bench,
    };
  });
</script>

<div class="panel"><h2>Tactique · {V.f} · {V.sty}</h2><p class="hint">Choisi par {V.coach} ({V.st}). {V.tac >= 72 ? 'Grand tacticien : il adapte système et style à l’effectif.' : V.tac >= 58 ? 'Tacticien : il adapte son système à l’effectif, mais garde son style.' : 'Il reste fidèle à son schéma et à son style.'} Le chiffre est la note du jour : note, moins la fatigue, plus ou moins le moral, moins la pénalité hors poste. La barre indique la forme physique.</p>
  <div class="stybox"><div class="row"><span><b>Style : {V.sty}</b><div class="hint">{V.styD}</div></span><span class="r"><b class={V.sf > .15 ? 'ok' : V.sf < -.15 ? 'ko' : ''}>{V.pct}/100</b><div class="hint">adéquation de l’effectif</div></span></div>
    <div class="hint">Ce que ce style exige : {V.needs}.{V.syn > 0 ? ` Le ${V.f} lui convient.` : V.syn < 0 ? ` Le ${V.f} s’y prête mal.` : ''}</div>
    <div class="hint" style="margin-top:6px">Adéquation des autres styles avec cet effectif : {V.others}</div>
    {#if V.holes}<div class="warn" style="margin-top:8px">Postes mal couverts : {V.holes}.</div>{/if}</div>
  <div class="tgrid"><div class="pitch"><div class="pbox"></div><div class="pbox b"></div><div class="pmid"></div>{#each V.chips as x}<button class="pl {x.off ? 'off' : ''}" style="top:{x.top}%;left:{x.left}%" title={x.title} onclick={() => { if (x.id) ctx.openSheet(x.id); }}><span class="sl">{x.sl}</span><span class="nt">{x.e}</span><span class="nm">{x.nm}</span><i style="width:{x.fit}%"></i></button>{/each}</div>
    <div><h3 style="font-size:20px;margin:0 0 6px">Remplaçants et réservistes</h3>{#if !V.bench.length}<p class="hint">Aucun remplaçant.</p>{/if}{#each V.bench as p}<div class="row"><span><span class="tag" title={p.title}>{p.role}</span> <button class="lnk" onclick={() => ctx.openSheet(p.id)}>{p.n}</button>{#if p.inj} <span class="tag t-inj">Blessé</span>{/if}{#if p.sus} <span class="tag t-inj">Suspendu</span>{/if}</span><span class="r">{p.r} · {p.fit} % · moral {p.mor}</span></div>{/each}</div></div></div>
