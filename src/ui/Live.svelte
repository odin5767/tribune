<script lang="ts">
  // Fenêtre du match en direct : tableau d'affichage, minute, terrain (ballon), flash des buts, fil du match, statistiques au
  // coup de sifflet final ; Accélérer, Aller au coup de sifflet, Match suivant / Continuer. Portage fidèle de liveHTML(),
  // liveStart() et liveDraw() de ui.js (même HTML minute par minute, vérifié par tests/onglets.mjs). Le déroulé (minute, vitesse,
  // flash) est l'état de ce composant ; le match (liveQ[0]) ne change pas. Passer au match suivant est le geste ctx.matchSuivant.
  import { onDestroy } from 'svelte';
  import type { Ctx } from './main.ts';
  type Ev = { m: number; t: string; me: number; txt: string };
  type Match = { label: string; home: boolean; oid: string; hn: string; an: string; att: number; motm: string; evs: Ev[];
    st: { poss: number; shU: number; shT: number; sotU: number; sotT: number }; mx?: unknown };
  let { ctx, L, more }: { ctx: Ctx; L: Match; more: boolean } = $props();
  const H = ctx.H, G = ctx.G as any;
  const IC: Record<string, string> = { goal: 'BUT', yel: 'Carton', red: 'Rouge', inj: 'Blessure', chance: 'Occasion', sub: 'Changement', fan: 'Tribune' };
  // fixés à l'ouverture, comme l'ancien HTML (recréé seulement par render())
  const crH = L.home ? ctx.myCrest(40) : ctx.crestOf(L.oid, 40), crA = L.home ? ctx.crestOf(L.oid, 40) : ctx.myCrest(40);
  const c1 = G.club.c1 as string, me = G.club.name as string;
  // couleurs des tribunes : supporters du club qui reçoit, parcage des visiteurs
  const ch = H.colsOf(L.home ? 'ME' : L.oid)[0], ca = H.colsOf(L.home ? L.oid : 'ME')[0];

  // minute (une toutes les 110 ms, 25 ms en accéléré), coup de sifflet demandé, buts déjà montrés, flash du dernier but
  let m = $state(0), skip = $state(false), shown = 0, flash = $state<{ me: boolean; txt: string } | null>(null);
  let t: ReturnType<typeof setInterval> | undefined, ft: ReturnType<typeof setTimeout> | undefined;
  const run = (ms: number) => { clearInterval(t); t = setInterval(() => { m = Math.min(90, m + 1); if (m >= 90) clearInterval(t); }, ms); };
  run(110);
  onDestroy(() => { clearInterval(t); clearTimeout(ft); });

  const D = $derived.by(() => {
    const ev = L.evs.filter(e => e.m <= m), gu = ev.filter(e => e.t === 'goal' && e.me).length, gt = ev.filter(e => e.t === 'goal' && !e.me).length;
    // position du ballon : près du but après un but ou une occasion, sinon tirée de la minute (mêmes tirages que l'ancien liveDraw)
    const last = ev.filter(x => m - x.m <= 1 && (x.t === 'goal' || x.t === 'chance')).pop(), rr = H.srng(H.hsh(L.label + m)), pb = (L.st.poss - 50) / 2;
    const bx = last ? (last.me ? (L.home ? 93 : 7) : (L.home ? 7 : 93)) : H.cl(50 + (L.home ? pb : -pb) + (rr() - .5) * 70, 6, 94), by = last ? 46 + (rr() - .5) * 16 : 12 + rr() * 76;
    return { ev, ng: gu + gt, score: L.home ? `${gu} – ${gt}` : `${gt} – ${gu}`, bx, by, feed: ev.slice().reverse() };
  });
  // un nouveau but : flash d'une seconde et demie (pas pour les buts découverts d'un coup au coup de sifflet demandé)
  $effect(() => {
    const ng = D.ng;
    if (ng > shown) {
      const g = D.ev.filter(x => x.t === 'goal').pop()!; shown = ng;
      if (m < 90 || !skip) { flash = { me: !!g.me, txt: g.txt.replace('But de ', '') }; clearTimeout(ft); ft = setTimeout(() => { flash = null; }, 1500); }
    }
  });
  // dernière journée : multiplex (autres matchs et classement en direct)
  const MX = $derived(L.mx ? H.mxVue(L.mx, m) : null);
  const s = L.st, h = L.home;
  const rows: [string, string | number, string | number][] = [['Possession', (h ? s.poss : 100 - s.poss) + ' %', (h ? 100 - s.poss : s.poss) + ' %'], ['Tirs', h ? s.shU : s.shT, h ? s.shT : s.shU], ['Tirs cadrés', h ? s.sotU : s.sotT, h ? s.sotT : s.sotU]];
</script>

<div class="ov"><div class="modal live" role="dialog" aria-label="Match en direct"><p class="hint" style="margin:0">{L.label}{L.att ? ' · ' + L.att.toLocaleString('fr-FR') + ' spectateurs' : ''}</p>
  <div class="board"><div class="tn">{@html crH}<br>{L.hn}</div><div class="sc" id="lvs">{D.score}</div><div class="tn">{@html crA}<br>{L.an}</div></div>
  <div class="lvm"><span id="lvm">{m}'</span><div class="bar"><i id="lvb" style="width:{m / 90 * 100}%;background:var(--c1)"></i></div></div>
  <div class="lstade" style="--h:{ch};--a:{ca}"><div class="lpitch"><div class="lline"></div><div class="lcirc"></div><div class="lbox l"></div><div class="lbox r"></div><span class="lside l">{L.hn}</span><span class="lside r">{L.an}</span><div id="ball" style="left:{D.bx}%;top:{D.by}%"></div><div id="lgoal" hidden={!flash} class={flash?.me ? 'me' : ''}>{#if flash}<b>BUT !</b><span>{flash.txt}</span>{/if}</div></div></div>{#if MX}<div id="lvmx"><h3 class="mxh">Multiplex · dernière journée · {MX.etat}</h3><div class="mxg"><ul class="mxm">{#each MX.matches as x}<li class="{x.me ? 'me' : ''} {x.goal ? 'gl' : ''}"><span>{x.h}</span><b>{x.x} – {x.y}</b><span>{x.a}</span></li>{/each}</ul><table class="mxt"><tbody>{#each MX.rows as r}<tr class="{r.cls} {r.me ? 'me' : ''}"><td>{r.rk}</td><td>{r.n}</td><td>{r.diff}</td><td><b>{r.pts}</b></td><td class="mv">{r.mv}</td></tr>{/each}</tbody></table></div></div>{/if}<ul class="feed" id="lvf">{#each D.feed as e}<li class="{e.t} {e.me ? 'me' : ''}"><b>{e.m}'</b> <span class="side" style="background:{e.me ? c1 : '#8a8f98'}" title={e.me ? me : L.home ? L.an : L.hn}></span><span class="tag">{IC[e.t]}</span> {e.txt}</li>{/each}</ul><div id="lvst">{#if m >= 90}<h3 style="font-size:20px;margin:10px 0 4px">Statistiques</h3>{#each rows as [l, a, b]}<div class="row"><span class="r">{a}</span><span>{l}</span><span class="r">{b}</span></div>{/each}{#if L.motm}<p class="hint">Homme du match : {L.motm}</p>{/if}{/if}</div>
  <div class="next"><button class="ghost" id="lvfast" hidden={m >= 90} onclick={() => run(25)}>Accélérer</button><button class="ghost" id="lvskip" hidden={m >= 90} onclick={() => { clearInterval(t); m = 90; skip = true; }}>Aller au coup de sifflet</button><button id="lvnext" hidden={m < 90} onclick={() => ctx.matchSuivant()}>{more ? 'Match suivant' : 'Continuer'}</button></div></div></div>
