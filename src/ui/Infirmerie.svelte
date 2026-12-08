<script lang="ts">
  // Onglet Infirmerie (« med ») : staff médical (médecin, kinés : niveaux et salaires), blessés (spécialiste), fatigue et
  // retours fragiles. Portage fidèle de l'ancien med() de ui.js (même HTML, vérifié par tests/onglets.mjs). Les gestes sont
  // ceux de ui.js (ctx.ameliorerMedical, ctx.envoyerSpecialiste, ctx.openSheet), aussi appelés par les anciens gestionnaires.
  import { ui } from './state.svelte.js';
  import type { Ctx } from './main.ts';
  let { ctx }: { ctx: Ctx } = $props();
  const H = ctx.H, money = ctx.money;

  // Relu à chaque render() ; des copies et des valeurs seulement
  const V = $derived.by(() => {
    ui.ver;
    const G = ctx.G as any, q = H.sq2();
    const staff = Object.entries(H.MEDS).map(([k, m]: [string, any]) => {
      const lv = G.med[k];
      return { k, t: m.t, d: m.d, lv, sal: money(m.sal[lv] * q), next: lv < 3 ? money(m.sal[lv + 1] * q) : '' };
    });
    const inj = G.sq.filter((p: any) => p.inj).map((p: any) => ({ id: p.id, n: p.n, rl: H.rl(p), r: p.r, it: p.it || 'blessure', spec: !!p.spec, inj: p.inj, can: !p.spec && p.inj > 1 }));
    const tired = G.sq.filter((p: any) => !p.inj && p.fit < 75).map((p: any) => ({ n: p.n, fit: Math.round(p.fit) }));
    const fr = G.sq.filter((p: any) => !p.inj && p.fr > 0).map((p: any) => ({ n: p.n, fr: p.fr, rk: Math.round(p.rk * 100) }));
    return { staff, inj, tired, fr, spec: money(30e3 * q), injN: G.injN || 0 };
  });
</script>

<div class="panel"><h2>Staff médical</h2>{#each V.staff as m}<div class="row"><div><b>{m.t}</b> <span class="tag">Niveau {m.lv}/3</span><div class="hint">{m.d} · {m.sal}/saison</div></div>{#if m.lv < 3}<button onclick={() => ctx.ameliorerMedical(m.k)}>Niveau {m.lv + 1} : {m.next}/saison</button>{:else}<span class="r">Niveau max</span>{/if}</div>{/each}
  <p class="hint">Médecin : −15 % de durée d’absence par niveau. Kinés : meilleure récupération entre les matchs, moins de blessures et de rechutes. Un joueur fatigué (forme sous 85 %) se blesse plus souvent.</p></div>
<div class="panel" style="margin-top:18px"><h2>Infirmerie ({V.inj.length})</h2>{#each V.inj as p}<div class="row"><div><button class="lnk" onclick={() => ctx.openSheet(p.id)}>{p.n}</button> <span class="hint">{p.rl} · note {p.r}</span><div class="hint">{p.it}{p.spec ? ' · vu par un spécialiste' : ''}</div></div><span class="r">{p.inj} sem.</span>{#if p.can}<button class="ghost" onclick={() => ctx.envoyerSpecialiste(p.id)}>Spécialiste ({V.spec})</button>{/if}</div>{:else}<p class="hint">Personne à l’infirmerie.</p>{/each}</div>
<div class="panel" style="margin-top:18px"><h2>Fatigue et retours fragiles</h2>{#each V.tired as p}<div class="row"><span><b>{p.n}</b></span><span class="r lo">Forme {p.fit} %</span></div>{/each}{#each V.fr as p}<div class="row"><span><b>{p.n}</b> · {p.fr} match{p.fr > 1 ? 's' : ''} sous surveillance</span><span class="r">Rechute : {p.rk} %</span></div>{/each}{#if !V.tired.length && !V.fr.length}<p class="hint">Tout le monde est frais.</p>{/if}<p class="hint">Blessures cette saison : {V.injN}.</p></div>
