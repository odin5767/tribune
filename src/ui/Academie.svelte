<script lang="ts">
  // Onglet Académie (« acad ») : jeunes du centre de formation par âge (U11 à U17), talent estimé, contrat pro, libération.
  // Portage fidèle de l'ancien acad() de ui.js (même HTML, vérifié par tests/onglets.mjs). Les gestes sont ceux de ui.js
  // (ctx.signerJeune, ctx.libererJeune), aussi appelés par les anciens gestionnaires de clics.
  import { ui } from './state.svelte.js';
  import type { Ctx } from './main.ts';
  let { ctx }: { ctx: Ctx } = $props();
  const H = ctx.H, money = ctx.money;

  // Relu à chaque render() ; des copies et des valeurs seulement
  const V = $derived.by(() => {
    ui.ver;
    const G = ctx.G as any, by: Record<number, any[]> = {};
    G.acad.forEach((k: any) => (by[k.age] = by[k.age] || []).push(k));
    const ages = [16, 15, 14, 13, 12, 11, 10].filter(a => by[a]).map(a => ({ a, kids: by[a].sort((x, y) => y.r - x.r).map(k => {
      const [lo, hi] = H.kidRange(k);
      return { id: k.id, pos: H.PS[k.pos], n: k.n, r: k.r, lo, hi };
    }) }));
    return { n: G.acad.length, cap: H.acadCap(), form: G.form, cost: money(ctx.F.acadCost()), ages };
  });
</script>

<div class="panel"><h2>Académie</h2><div class="meta" style="margin:0 0 10px;font-size:15px"><span>Jeunes : <b>{V.n}</b>/{V.cap}</span><span>Centre de formation : niveau <b>{V.form}</b>/3</span><span>Coût : <b>{V.cost}</b>/saison</span></div>
  <p class="hint">Le talent n’est qu’une estimation qui se resserre chaque année. Les U17 (16 ans) doivent signer pro avant la fin de saison, sinon ils partent. Un jeune formé au club qui part libre avant 23 ans te rapporte une indemnité de formation.</p>
  {#each V.ages as { a, kids }}
    <h3 style="margin:18px 0 6px;font-size:22px">U{a + 1} · {a} ans</h3><div class="scroll"><table class="sq stack at"><thead><tr><th>Poste</th><th>Joueur</th><th>Niveau</th><th>Talent estimé</th><th>Actions</th></tr></thead><tbody>{#each kids as k}<tr><td>{k.pos}</td><td><b>{k.n}</b>{#if a >= 16} <span class="tag t-ct">Dernière année</span>{/if}</td><td class="nt">{k.r}</td><td>{k.lo}–{k.hi}</td><td>{#if a >= 16}<button onclick={() => ctx.signerJeune(k.id)}>Contrat pro</button>{/if}<button class="ghost" onclick={() => ctx.libererJeune(k.id)}>Libérer</button></td></tr>{/each}</tbody></table></div>
  {:else}
    <p>L’académie est vide.</p>
  {/each}
</div>
