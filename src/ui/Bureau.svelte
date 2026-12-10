<script lang="ts">
  // Onglet Bureau : prochain match, classement et alertes, dossier du président en attente, dernier match, journal.
  // Portage fidèle de l'ancien bureau() de ui.js (même HTML, vérifié par tests/bureau.mjs). Les boutons appellent les
  // gestes de ui.js (ctx.go, ctx.choose…), qui passent par les actions nommées.
  import { ui } from './state.svelte.js';
  import type { Ctx } from './main.ts';
  let { ctx }: { ctx: Ctx } = $props();

  // Tout ce qu'affiche l'onglet, relu à chaque render(). La partie est un objet ordinaire, modifié sur place : on ne garde
  // jamais un de ses objets tel quel (Svelte ne verrait pas qu'il a changé), on en fait une copie (L, stats…).
  const V = $derived.by(() => {
    ui.ver;
    const G = ctx.G as any;
    const ev = G.pending[0], L = G.last, e = G.cal[G.ci], T = ctx.table(G.div), me = T.find(t => t.id === 'ME');
    const rk = T.indexOf(me!) + 1, o = e && e.t === 'L' ? ctx.nextOpp() : null;
    const d = ctx.DIV[G.div].n;
    const title = (e && e.t === 'P' ? (e.k <= 2 ? 'Play-offs' : 'Barrages') : '')
      + (e ? (e.t === 'P' ? '' : e.t === 'L' ? `${d} · Journée ${e.r + 1}${o && o.id === G.rival ? ' · Derby' : ''}` : ctx.entryLabel(e)) : 'Fin de saison');
    const E_ = ev ? ctx.E[ev.id] : null;
    // gros match : consigne possible (celle déjà donnée pour cette étape, et l'avertissement si elle contredit le style du coach)
    const gros = e ? ctx.grosMatch() : null, cons = G.cons && G.cons.ci === G.ci ? G.cons.k : '', sty = G.coach.ps || G.coach.sty;
    const contre = cons && ctx.CONS[cons].contre.includes(sty) ? { coach: G.coach.n, sty: ctx.H.STYL[sty].n, c: ctx.CONS[cons].n.toLowerCase() } : null;
    return {
      G, ev, L: L ? { ...L } : null, stats: G.lastStats ? { ...G.lastStats } : null, e: e ? { ...e } : null, me: me ? { ...me } : null, rk, o: o ? { ...o } : null, title, al: ctx.alerts(), E_, str: o ? ctx.str() : 0,
      dossier: ev && E_ ? { from: E_.from, t: E_.t, x: E_.x(ev.c), ch: ev.out == null ? E_.ch(ev.c) : null } : null,
      lastShown: !!(L && L.us != null && !ctx.liveQ.length), gros, cons, contre, AF: ctx.H.affiche(), avant: ctx.H.avant(), resume: ctx.H.resume(), une: ctx.H.une(),
    };
  });
</script>

<div class="dash">
  <div class="panel nextm">
    <div class="hint">{V.e ? ctx.fmtD(V.e.d) : ''}</div>
    <h2 style="margin:2px 0 8px">{@html V.title}</h2>
    {#if V.o}
      {@const o = V.o}
      {@const rH = V.AF ? (o.home ? V.AF.me : V.AF.op) : null}{@const rA = V.AF ? (o.home ? V.AF.op : V.AF.me) : null}
      <div class="vs affiche" style="--a:{V.G.club.c1};--b:{V.G.club.c2}">
        <div>{@html o.home ? ctx.myCrest(56) : ctx.crestOf(o.id, 56)}<b>{o.home ? V.G.club.name : o.n}</b>{#if rH}<small class="rg">{rH.rk}e · {rH.pts} pts</small>{/if}</div>
        <span>{o.home ? 'Domicile' : 'Extérieur'}<br><b>{Math.round(o.home ? V.str : o.s)} – {Math.round(o.home ? o.s : V.str)}</b><br><span class="hint">niveaux</span></span>
        <div>{@html o.home ? ctx.crestOf(o.id, 56) : ctx.myCrest(56)}<b>{o.home ? o.n : V.G.club.name}</b>{#if rA}<small class="rg">{rA.rk}e · {rA.pts} pts</small>{/if}</div>
      </div>
    {/if}
    {#if V.AF && V.AF.enjeu}<p class="enjeu">{V.AF.enjeu}</p>{/if}
    {@html V.avant}
    {#if V.e && V.e.t === 'P'}<p>{@html ctx.entryLabel(V.e)}</p>{/if}
    {#if V.gros}
      <div class="cons"><p class="hint">Gros match ({V.gros}) · ta consigne à l’entraîneur :</p>
        <div class="chips">{#each [['', 'Aucune', 'L’entraîneur fait comme d’habitude'], ...Object.entries(ctx.CONS).map(([k, c]) => [k, c.n, c.h])] as [k, n, h]}<button data-cons={k} class={V.cons === k ? 'on' : ''} title={h} onclick={() => ctx.consigne((k || null) as any)}>{n}</button>{/each}</div>
        {#if V.contre}<p class="hint">Contraire au style de {V.contre.coach} ({V.contre.sty}) : il le prendra mal si le match n’est pas gagné.</p>{/if}
      </div>
    {/if}
    <div class="next" style="margin-top:12px">
      {#if V.e}<button id="go" disabled={!!(V.G.pending.length || V.G.modal)} onclick={() => ctx.go()}>Continuer</button>{/if}
      {#if V.G.pending.length}<span class="hint">Traite d’abord tes dossiers.</span>{/if}
    </div>
    {#if V.AF && V.AF.suite.length}<ul class="suite">{#each V.AF.suite as t}<li>{t}</li>{/each}</ul>{/if}
  </div>
  <div class="panel">
    <div class="kpis">
      <div><span>Classement</span><b>{V.rk}<small>e</small></b></div>
      <div><span>Points</span><b>{V.me ? V.me.pts : 0}</b></div>
      <div><span>Trésorerie</span><b style="font-size:22px">{ctx.money(V.G.cash)}</b></div>
    </div>
    <div class="form" style="margin:10px 0">{#each V.G.form5 as k}<span class={k}>{k}</span>{:else}<span class="hint">Pas encore de match</span>{/each}</div>
    {#if V.al.length}
      <ul class="alerts">{#each V.al.slice(0, 6) as [c, t, k]}<li class={c}><button class="lnk" onclick={() => ctx.goTab(k)}>{t}</button></li>{/each}</ul>
    {:else}
      <p class="hint">Rien à signaler.</p>
    {/if}
  </div>
</div>

{#if V.dossier}
  {@const D = V.dossier}
  <div class="dossier" data-tab="Dossier · {V.G.pending.length} en attente">
    <div class="from">De : {D.from}</div><h3>{D.t}</h3><p>{@html D.x}</p>
    {#if D.ch}
      <div class="choices">{#each D.ch as c, i}<button data-ch={i} onclick={() => ctx.choose(i)}><span>{c.l}</span>{#if c.h}<small>{c.h}</small>{/if}</button>{/each}</div>
    {:else}
      <div class="out">{V.ev.out}</div><div class="next"><button id="nd" onclick={() => ctx.nextDossier()}>{V.G.pending.length > 1 ? 'Dossier suivant' : 'Fermer le dossier'}</button></div>
    {/if}
  </div>
{/if}

<div class="panel" style="margin-top:18px">
  {#if V.lastShown}
    {@const L = V.L}
    {@const stats = V.stats}
    {@const G = { club: { name: V.G.club.name }, cap: V.G.cap }}
    <h2>Dernier match · {L.label}</h2>{@html V.une}
    <div class="board">
      <div class="tn">{@html L.home ? ctx.myCrest(40) : ctx.crestOf(L.oid, 40)}<br>{L.home ? G.club.name : L.opp}</div>
      <div class="sc">{L.home ? L.us : L.th} – {L.home ? L.th : L.us}</div>
      <div class="tn">{@html L.home ? ctx.crestOf(L.oid, 40) : ctx.myCrest(40)}<br>{L.home ? L.opp : G.club.name}</div>
    </div>
    <div class="meta">
      {#if L.agg}<span><b>{L.agg}</b></span>{/if}
      {#if L.tab}<span><b>{L.tab}</b></span>{/if}
      {#if L.sc}<span>Buts : {L.sc}</span>{/if}
      {#if L.motm}<span>Homme du match : {L.motm}</span>{/if}
      {#if stats}<span>Possession {stats.poss} % · tirs {stats.sh} ({stats.sot} cadrés) contre {stats.shT} ({stats.sotT})</span>{/if}
      {#if L.att}<span>Affluence : {L.att.toLocaleString('fr-FR')} / {G.cap.toLocaleString('fr-FR')}</span>{:else}<span>À l’extérieur</span>{/if}
      {#if L.inc}<span>Recettes : {ctx.money(L.inc)}</span><span>Dépenses : {ctx.money(L.out)}</span>{/if}
    </div>
    {@html V.resume}
  {:else}
    <h2>Infos</h2>
  {/if}
  <p class="hint" style="margin-top:10px">Objectif : {['Maintien', 'Top 8', V.G.div < 2 ? 'Montée' : 'Podium'][V.G.obj || 0]} · Système : {V.G.coach.f || '—'}{V.G.cup.alive ? ' · Coupe : en course' : ''}{V.G.eu && V.G.eu.alive ? ' · Europe : en course' : ''}</p>
  <label class="lbl" style="margin-top:12px"><input type="checkbox" id="optlive" checked={!!V.G.opt.live} onchange={e => ctx.setLive(e.currentTarget.checked)}> Suivre les matchs en direct</label>
</div>
<div class="panel" style="margin-top:18px"><h2>Journal du président</h2><ul class="log">{#each V.G.log.slice(0, 25) as t}<li>{t}</li>{/each}</ul></div>
