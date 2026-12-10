<script lang="ts">
  // Écran de création de partie. Chaque réglage appelle une action nommée sur le paramétrage (A.choisirProfil…),
  // puis redessine ; la lecture du CSV, le choix de l'emplacement et l'effacement de la base restent dans ui.js.
  import { ui } from './state.svelte.js';
  import type { Ctx } from './main.ts';
  let { ctx }: { ctx: Ctx } = $props();

  // Relu à chaque render() (copie : le paramétrage est un objet ordinaire, modifié sur place par les actions)
  const s = $derived.by(() => { ui.ver; const x = ctx.setup; return { ...x, cr: { ...x.cr } }; });
  const slot = $derived.by(() => { ui.ver; return ctx.slot; });
  const db = $derived.by(() => { ui.ver; return ctx.db; });
  const alertMsg = $derived.by(() => { ui.ver; return ctx.alert; });
  // Les parties enregistrées ne changent pas tant que cet écran est affiché
  const slots = ctx.slots();

  const colors = $derived(ctx.COLS[s.c]);
  $effect(() => { document.documentElement.style.setProperty('--c1', colors[0]); document.documentElement.style.setProperty('--c2', colors[1]); });

  // Vrais joueurs : fichier en cours d'import (raw) ou base enregistrée
  const raw = $derived(s.raw as any[] | null);
  const src = $derived(raw || (db && db.pl));
  const mp = $derived(raw ? { 0: s.m0, 1: s.m1, 2: s.m2 } : db ? db.map : {});
  let cache = { src: null as unknown, k: '', v: [] as string[] };
  function clubsOf(src: any[] | null, M: string[]): string[] {
    const k = M.join('|');
    if (cache.src !== src || cache.k !== k) cache = { src, k, v: src ? [...new Set(src.filter(x => M.includes(x[2])).map(x => x[1] as string))].sort() : [] };
    return cache.v;
  }
  const clubs = $derived(clubsOf(src, [mp[0], mp[1], mp[2]].filter(Boolean)));

  /** Une action, puis on redessine */
  const go = (f: () => void) => () => { f(); ctx.refresh(); };
  const A = ctx.A, H = ctx.H;

  // Ville : vraie ville choisie (carte, ou nom tapé reconnu) ou ville inventée
  const vSel = $derived(s.v != null ? H.VILLES[s.v] : null);
  const vInfo = $derived(vSel ? { pub: H.publicVille(vSel), vois: H.voisine(s.v).n, pos: H.projeter(vSel.la, vSel.lo) } : null);
  const pubLbl = (x: number) => x >= 1.2 ? 'très grand' : x >= 1.05 ? 'grand' : x >= .9 ? 'moyen' : 'petit';
  const pts = H.VILLES.map((v: any) => H.projeter(v.la, v.lo));
</script>

<div class="top"><div class="wrap" style="padding-block:20px">{@html ctx.crestSVG({ ...s.cr, c1: colors[0], c2: colors[1], ini: ctx.initials(s.name || 'FC') }, 80)}<div><h1 style="font-size:clamp(36px,7vw,72px)">Tribune d’honneur</h1><div class="sub">Tu ne fais pas la compo. Tu signes les chèques, tu choisis le coach, tu passes devant la DNCG.</div></div></div></div>
<div class="setup">
  {#if slots.some(Boolean)}
    <span class="lbl">Continuer une partie</span>
    <div class="cards">{#each slots as g, i}{#if g}<div class="pc"><b>{g.club.name}</b><span class="hint">Emplacement {i + 1} · {ctx.DIV[g.div].n} · {g.year}-{g.year + 1}{g.saved ? ' · ' + new Date(g.saved).toLocaleDateString('fr-FR') : ''}</span><button data-load={i + 1} onclick={() => ctx.loadSlot(i + 1)}>Reprendre</button></div>{/if}{/each}</div>
  {/if}
  <span class="lbl">Profil du club (départ en Ligue 3)</span>
  <div class="prof">{#each ctx.PROF as x, i}<button data-prof={i} class={s.p === i ? 'on' : ''} onclick={go(() => A.choisirProfil(i))}><b>{x.t}</b><span class="hint">{x.d}</span><span class="hint">Trésorerie {ctx.money(x.cash)} · Dette {ctx.money(x.debt)} · {x.cap.toLocaleString('fr-FR')} places</span></button>{/each}</div>
  <div class="two">
    <div><label class="lbl" for="nm">Nom du club</label><input type="text" id="nm" maxlength="28" value={s.name} oninput={e => { A.nommerClub(e.currentTarget.value); ctx.refresh(); }}></div>
    <div><label class="lbl" for="ct">Ville</label><input type="text" id="ct" maxlength="28" list="villes" value={s.city} oninput={e => { A.nommerVille(e.currentTarget.value); ctx.refresh(); }}><datalist id="villes">{#each H.VILLES as v}<option value={v.n}></option>{/each}</datalist></div>
  </div>
  <div class="ville">
    <svg class="carte" viewBox="-3 -3 106 106" role="group" aria-label="Carte de France : choisis ta ville">
      {#each H.CARTE as d}<path {d} class="pays" />{/each}
      {#each H.VILLES as v, i}<circle cx={pts[i][0]} cy={pts[i][1]} r={s.v === i ? 2.2 : 1.3} class={s.v === i ? 'on' : ''} data-ville={i} role="button" tabindex="0" aria-label={v.n} onclick={go(() => A.choisirVille(i))} onkeydown={e => { if (e.key === 'Enter') go(() => A.choisirVille(i))(); }}><title>{v.n}</title></circle>{/each}
      {#if vInfo}<text x={vInfo.pos[0] > 70 ? vInfo.pos[0] - 3 : vInfo.pos[0] + 3} y={vInfo.pos[1] + 1.2} text-anchor={vInfo.pos[0] > 70 ? 'end' : 'start'} class="vlbl">{vSel.n}</text>{/if}
    </svg>
    <div class="vinfo">{#if vSel && vInfo}<h3>{vSel.n}</h3><p class="hint">{vSel.r}</p><p>{(vSel.pop * 1000).toLocaleString('fr-FR')} habitants dans l’agglomération</p><p>Public potentiel : <b>{pubLbl(vInfo.pub)}</b> (affluence × {String(vInfo.pub).replace('.', ',')}){vSel.fv >= 1.1 ? ' · ferveur légendaire' : ''}</p><p>Rival de départ : le club de <b>{vInfo.vois}</b></p>{:else}<h3>{s.city || 'Ville inventée'}</h3><p class="hint">Ville inventée : public moyen, rival tiré au hasard. Clique une ville sur la carte (ou tape le nom d’une vraie ville) pour jouer chez toi.</p>{/if}</div>
  </div>
  {#each ctx.CRN as [lab, key, names]}
    <span class="lbl">{lab}</span><div class="chips">{#each names as n, i}<button data-cr="{key}|{i}" class={(s.cr[key] ?? 0) === i ? 'on' : ''} onclick={go(() => A.blasonDepart(key, i))}>{n}</button>{/each}</div>
  {/each}
  <span class="lbl">Couleurs</span>
  <div class="sw">{#each ctx.COLS as [a, b], i}<button data-col={i} class={s.c === i ? 'on' : ''} aria-label="Couleurs {i + 1}" onclick={go(() => A.couleursDepart(i))}><i style="background:{a}"></i><i style="background:{b}"></i></button>{/each}</div>
  <div class="apercu" style="--a:{colors[0]};--b:{colors[1]}">{@html ctx.crestSVG({ ...s.cr, c1: colors[0], c2: colors[1], ini: ctx.initials(s.name || 'FC') }, 110)}{@html H.jerseySVG(colors[0], colors[1], s.cr.jp ?? 1, '', 110)}<div><h2>{s.name || 'FC'}</h2><p>{s.city || 'Ville inventée'}{vSel ? ' · ' + vSel.r : ''}</p><p class="hint">Ligue 3 · saison 2026-2027 · {ctx.PROF[s.p].t}</p></div></div>
  <span class="lbl">Difficulté</span>
  <div class="chips">{#each ['Facile', 'Normal', 'Difficile'] as l, i}<button data-diff={i} class={(s.diff ?? 1) === i ? 'on' : ''} onclick={go(() => A.choisirDifficulte(i))}>{l}</button>{/each}</div>
  <span class="lbl">Emplacement de sauvegarde</span>
  <div class="chips">{#each [1, 2, 3] as n}<button data-slot={n} class={slot === n ? 'on' : ''} onclick={() => ctx.chooseSlot(n)}>{n}{slots[n - 1] ? ' · ' + slots[n - 1]!.club.name : ' · libre'}</button>{/each}</div>
  {#if slots[slot - 1]}<p class="hint">Cet emplacement contient une partie : elle sera remplacée.</p>{/if}

  <span class="lbl">Vrais joueurs (optionnel)</span>
  <div class="panel">
    <p class="hint" style="margin-top:0">Charge un fichier CSV de joueurs, par exemple une base EA FC / FIFA publiée sur Kaggle. Les vrais noms, clubs, championnats, notes, valeurs et salaires remplacent alors les clubs et joueurs fictifs. Le fichier reste dans ton navigateur.</p>
    <input type="file" id="csv" accept=".csv,text/csv" onchange={e => { const f = e.currentTarget.files?.[0]; if (f) ctx.importCSV(f); }}>
    <p class="hint" id="dbst">{s.st || ''}</p>
    {#if alertMsg}<div class="warn">{alertMsg}</div>{/if}
    {#if db && !raw}<p>Base enregistrée : <b>{db.pl.length.toLocaleString('fr-FR')}</b> joueurs · Ligue 1 = {db.map[2] || 'fictive'} · Ligue 2 = {db.map[1] || 'fictive'} · Ligue 3 = {db.map[0] || 'fictive'}</p><button class="ghost" id="dbclear" onclick={() => ctx.dbClear()}>Effacer la base</button>{/if}
    {#if raw}
      {#snippet leagues(d: 0 | 1 | 2, label: string)}
        <label class="lbl" for="m{d}">{label} =</label>
        <select id="m{d}" value={s[`m${d}`] || ''} onchange={e => { A.ligueDeLaBase(d, e.currentTarget.value); ctx.refresh(); }}>
          <option value="">— Clubs fictifs —</option>
          {#each s.leagues || [] as [l, c, a]}<option value={l}>{l} ({c} joueurs, note moy. {a})</option>{/each}
        </select>
      {/snippet}
      <div class="two"><div>{@render leagues(2, 'Ligue 1')}</div><div>{@render leagues(1, 'Ligue 2')}</div></div>
      {@render leagues(0, 'Ligue 3')}
    {/if}
    {#if src}
      <label class="lbl"><input type="checkbox" id="usedb" checked={!!s.use} onchange={e => { A.utiliserLaBase(e.currentTarget.checked); ctx.refresh(); }}> Utiliser ces données dans la partie</label>
      {#if s.use}
        <label class="lbl" for="rc">Club de départ</label>
        <select id="rc" value={s.rc || ''} onchange={e => A.clubDeDepart(e.currentTarget.value)}><option value="">Mon club fictif (nom ci-dessus)</option>{#each clubs as c}<option>{c}</option>{/each}</select>
        <p class="hint">Reprendre un vrai club te place dans sa division avec son effectif réel. Le profil choisi plus haut fixe ta situation financière de départ.</p>
      {/if}
    {/if}
  </div>
  <div class="next" style="margin-top:26px"><button id="start" style="background:var(--c1);color:var(--c2);font-size:20px;padding:14px 28px" onclick={() => ctx.start()}>Prendre les commandes</button></div>
  <p class="sample">Sans base importée, tous les clubs et joueurs sont fictifs. Formats de compétition, calendrier et repères économiques calqués sur le football français 2026-2027. Partie sauvegardée dans ce navigateur.</p>
</div>
