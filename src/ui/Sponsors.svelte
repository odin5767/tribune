<script lang="ts">
  // Onglet Sponsors : maillot, contrats par emplacement, partenaires locaux, offres des emplacements libres (signer, faire
  // jouer la concurrence). Portage fidèle de l'ancien sponsors() de ui.js (même HTML, vérifié par tests/onglets.mjs).
  // Les boutons appellent les gestes de ui.js (ctx.signerSponsor, ctx.mettreEnConcurrence), qui passent par les actions nommées.
  import { ui } from './state.svelte.js';
  import type { Ctx } from './main.ts';
  let { ctx }: { ctx: Ctx } = $props();
  const H = ctx.H, money = ctx.money;
  const ans = (y: number) => y + ' saison' + (y > 1 ? 's' : '');

  // Relu à chaque render() ; des copies et des valeurs seulement (la partie est modifiée sur place)
  const V = $derived.by(() => {
    ui.ver;
    const G = ctx.G as any, S_ = G.spons, SLOTS = H.SLOTS, ks = Object.keys(SLOTS), free = ks.filter(k => !S_.c[k]);
    return {
      jersey: H.myJersey(120), total: H.spTotal(), b2b: H.spB2B(), nFree: free.length,
      rows: ks.map(k => { const c = S_.c[k]; return { n: SLOTS[k].n, c: c ? { b: c.b, risky: !!c.risky, a: c.a, y: c.y, bon: H.bonTxt(c) } : null }; }),
      free: free.map(k => ({ k, n: SLOTS[k].n, comp: !!S_.comp[k],
        offers: (S_.off[k] || []).map((o: any) => ({ id: o.id, b: o.b, risky: !!o.risky, a: o.a, y: o.y, bon: H.bonTxt(o) })) })),
    };
  });
</script>

<div class="panel"><div class="jrow">{@html V.jersey}<div><h2>Sponsors et partenaires</h2><p class="hint" style="margin:0">Le maillot porte le nom de ton sponsor principal. Change son motif dans l’écran Identité.</p></div></div><div class="meta" style="margin:0 0 10px;font-size:15px"><span>Total : <b>{money(V.total)}</b> par saison</span><span>Emplacements libres : <b>{V.nFree}</b></span></div>
  <p class="hint">Les montants dépendent de ta division, de ton image (médias), de tes supporters et d’une éventuelle campagne européenne. Un contrat signé reste fixe jusqu’à son terme : signer court avant une montée permet de renégocier plus haut ensuite. Les marques à l’image risquée paient plus, mais abîment ta réputation chaque saison.</p>
  <div class="scroll"><table class="stack spt"><thead><tr><th>Emplacement</th><th>Partenaire</th><th>Montant / saison</th><th>Durée restante</th><th>Clauses</th></tr></thead><tbody>
    {#each V.rows as r}<tr><td>{r.n}</td><td>{#if r.c}<b>{r.c.b}</b>{#if r.c.risky} <span class="tag t-ct">Image risquée</span>{/if}{:else}<span class="lo">Libre</span>{/if}</td><td>{r.c ? money(r.c.a) : '—'}</td><td>{r.c ? ans(r.c.y) : '—'}</td><td>{r.c ? r.c.bon : ''}</td></tr>{/each}
    <tr><td>Partenaires locaux et hospitalités</td><td>Club des partenaires</td><td>{money(V.b2b)}</td><td>chaque saison</td><td>Augmente avec les médias et les loges VIP</td></tr></tbody></table></div></div>
{#each V.free as f}<div class="panel" style="margin-top:18px"><h2>{f.n} : offres</h2>{#if f.offers.length}<div class="cards">{#each f.offers as o}<div class="pc"><b>{o.b}</b>{#if o.risky}<span class="tag t-ct">Image risquée : médias −6, supporters −3</span>{/if}<span class="note" style="font-size:24px">{money(o.a)}<span class="hint" style="font-family:Barlow;font-size:14px"> / saison</span></span><span class="hint">{ans(o.y)} · {o.bon}</span><button onclick={() => ctx.signerSponsor(f.k, o.id)}>Signer</button></div>{/each}</div>
  <div class="next"><button class="ghost" disabled={f.comp} onclick={() => ctx.mettreEnConcurrence(f.k)}>{f.comp ? 'Concurrence déjà sollicitée cette saison' : 'Faire jouer la concurrence'}</button></div><p class="hint">Faire jouer la concurrence peut faire monter les offres, mais certaines marques se retirent.</p>{:else}<p class="hint">Plus aucune offre cette saison. De nouvelles marques se manifesteront l’été prochain.</p>{/if}</div>{/each}
