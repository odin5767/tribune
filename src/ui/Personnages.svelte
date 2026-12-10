<script lang="ts">
  // Onglet Personnages (« perso ») : les personnages du club (maire, ultras, journaliste…), leur relation avec le président et
  // leurs souvenirs. Portage fidèle de l'ancien perso() de ui.js (même HTML, vérifié par tests/onglets.mjs). Aucun bouton.
  // Le rôle et la description viennent des données (NPCD, data/club.json) : du texte simple, sans balise.
  import { ui } from './state.svelte.js';
  import type { Ctx } from './main.ts';
  let { ctx }: { ctx: Ctx } = $props();
  const H = ctx.H;

  // Relu à chaque render() ; des copies et des valeurs seulement
  const V = $derived.by(() => {
    ui.ver;
    const G = ctx.G as any;
    return Object.entries(H.NPCD).map(([k, d]: [string, any]) => {
      const c = G.npc[k], v = c.rel;
      return { face: H.portrait({ id: 'npc' + k + c.n, n: c.n, age: k === 'ultra' ? 28 : 52 }, 64), n: c.n, r: d.r, rival: k === 'rival' ? ' · ' + H.clubName(G.rival) : '', d: d.d,
        v, col: v >= 70 ? 'var(--ok)' : v < 25 ? 'var(--ko)' : 'var(--c1)', tag: v >= 70 ? 't-xi' : v < 25 ? 't-inj' : '', lbl: H.relLbl(v), vr: Math.round(v),
        mem: c.mem.slice(0, 4).map((m: any) => ({ cls: m.d > 0 ? 'hi' : 'lo', y: m.y, txt: m.txt })) };
    });
  });
  // panneau Tribunes (groupes de supporters, réglage G.opt.grp)
  const W = $derived.by(() => { ui.ver; return H.tribunesVue(); });
</script>

<div class="panel"><h2>Personnages</h2><p class="hint">Ils se souviennent de tes décisions. Un allié t’ouvre des portes (subventions, tifos, bonnes affaires, articles flatteurs) ; un ennemi te met des bâtons dans les roues (loyer en hausse, grève des encouragements, joueurs déstabilisés, enquêtes à charge).</p>
  <div class="npcs">{#each V as c}<div class="npc">{@html c.face}<div><b>{c.n}</b><div class="hint">{c.r}{c.rival}</div><div class="bar" style="margin:6px 0"><i style="width:{c.v}%;background:{c.col}"></i></div><span class="tag {c.tag}">{c.lbl} · {c.vr}</span><p class="hint" style="margin:6px 0 0">{c.d}</p>
    {#if c.mem.length}<ul class="mem">{#each c.mem as m}<li class={m.cls}>{m.y} · {m.txt}</li>{/each}</ul>{:else}<p class="hint">Pas encore d’histoire commune.</p>{/if}</div></div>{/each}</div></div>
{#if W}<div class="panel"><h2>Tribunes</h2><p class="hint">Les groupes de supporters ont chacun leur humeur. Un groupe mécontent présente ses revendications dans ton bureau : le recevoir apaise, accorder coûte, refuser fâche.</p><div class="npcs">{#each W.grp as x}<div class="npc"><div><b>{x.n}</b><div class="bar" style="margin:6px 0"><i style="width:{x.v}%;background:{x.col}"></i></div><span class="tag">{x.lbl} · {x.v}</span><p class="hint" style="margin:6px 0 0">{x.d}</p></div></div>{/each}</div>{#each W.notes as n}<p class="hint">{n}</p>{/each}</div>{/if}
