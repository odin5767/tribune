<script lang="ts">
  // Onglet Stade : tribunes (agrandir, couvrir), licence club, chantiers en cours, équipements (stade, entraînement,
  // formation), propriété du stade. Portage fidèle de l'ancien stade() de ui.js (même HTML, vérifié par tests/onglets.mjs).
  // Les boutons appellent les gestes de ui.js (ctx.lancerChantier…), qui passent par les actions nommées.
  import { ui } from './state.svelte.js';
  import type { Ctx } from './main.ts';
  let { ctx }: { ctx: Ctx } = $props();
  const H = ctx.H, money = ctx.money, fr = (n: number) => n.toLocaleString('fr-FR');

  // Relu à chaque render() ; des copies et des valeurs seulement (la partie est modifiée sur place)
  const V = $derived.by(() => {
    ui.ver;
    const G = ctx.G as any, I = G.inf, full = G.proj.length >= 2, ITEMS = H.ITEMS;
    const stand = (k: string) => {
      const s = I.st[k], be = G.proj.some((p: any) => p.st === k && p.k === 'ext'), bc = G.proj.some((p: any) => p.st === k && p.k === 'cov');
      return { k, n: s.n, cap: s.cap, cov: !!s.cov, be, bc, full };
    };
    const item = (k: string) => {
      const it = ITEMS[k], l = H.lv(k), mx = it.lv.length - 1, b = G.proj.some((p: any) => p.k === k);
      return { k, t: it.t, cur: it.lv[l], d: it.d, max: l >= mx, b, next: l < mx ? `${it.lv[l + 1]} · ${money(H.costOf(k))} · ${it.w[l]} sem.` : '' };
    };
    return {
      cap: G.cap, name: G.club.name, full, N: stand('N'), O: stand('O'), E: stand('E'), S: stand('S'),
      div: ctx.DIV[G.div].n, ok: H.licOK(G.div),
      lic: [0, 1, 2].map(d => ({ n: ctx.DIV[d].n, ...H.LIC[d], ok: H.licOK(d) })),
      proj: G.proj.map((p: any) => ({ l: H.projLabel(p), w: p.w, pct: 100 - p.w / p.tot * 100 })),
      groups: ['Stade', 'Entraînement', 'Formation'].map(g => ({ h: g === 'Stade' ? 'Équipements du stade' : g === 'Entraînement' ? 'Centre d’entraînement' : 'Formation',
        items: Object.keys(ITEMS).filter(k => ITEMS[k].g === g).map(item) })),
      svg: H.stadeSVG(), own: !!I.own, rent: ctx.F.rent(), buy: G.cap * 800, cash: G.cash, upkeep: ctx.F.infUpkeep(),
    };
  });
</script>

{#snippet stand(s: (typeof V)['N'])}
  <div class="stand st{s.k} {s.cov ? 'cov' : ''}"><b>{s.n}</b><span>{fr(s.cap)} places · {s.cov ? 'couverte' : 'découverte'}</span>
    <div class="sb"><button class="ghost" disabled={s.be || s.full} onclick={() => ctx.agrandirTribune(s.k)}>{s.be ? 'Travaux en cours' : `+${fr(H.EXT)} places · ${money(H.EXT * H.SEAT)}`}</button>{#if !s.cov}<button class="ghost" disabled={s.bc || s.full} onclick={() => ctx.couvrirTribune(s.k)}>{s.bc ? 'Toit en cours' : 'Couvrir · ' + money(1.5e6)}</button>{/if}</div></div>
{/snippet}

<div class="panel"><h2>Le stade · {fr(V.cap)} places</h2>
  {@html V.svg}<div class="stadium">{@render stand(V.N)}{@render stand(V.O)}<div class="spitch"><span>{V.name}</span></div>{@render stand(V.E)}{@render stand(V.S)}</div>
  <p class="hint">Agrandir coûte environ {fr(H.SEAT)} € par place (26 semaines de travaux). Une tribune couverte attire un peu plus de monde. Deux chantiers maximum en même temps, payés au lancement. Montants estimés.</p></div>
<div class="panel" style="margin-top:18px"><h2>Licence club : {V.div}</h2>{#if V.ok}<p class="hi"><b>Ton stade respecte le cahier des charges.</b></p>{:else}<div class="warn">Cahier des charges non respecté : tes matchs à domicile sont délocalisés (30 % de places en moins, supporters mécontents).</div>{/if}
  {#each V.lic as L}<div class="row"><span><b>{L.n}</b> : {L.cap ? fr(L.cap) + ' places minimum' : 'pas de minimum de places'}{L.ecl ? ', éclairage qualité TV' : ''}{L.pel ? ', pelouse hybride' : ''}</span><span class="r {L.ok ? 'hi' : 'lo'}">{L.ok ? 'Conforme' : 'Non conforme'}</span></div>{/each}
  <p class="hint">Règle du jeu inspirée de la licence club : vérifie que ton stade est prêt avant de monter.</p></div>
{#if V.proj.length}<div class="panel" style="margin-top:18px"><h2>Chantiers en cours</h2>{#each V.proj as p}<div class="row"><span>{p.l}</span><span class="r">{p.w} journée{p.w > 1 ? 's' : ''}</span><div class="bar" style="width:100%"><i style="width:{p.pct}%;background:var(--c1)"></i></div></div>{/each}</div>{/if}
{#each V.groups as g}<div class="panel" style="margin-top:18px"><h2>{g.h}</h2><div class="cards">{#each g.items as it}<div class="pc"><b>{it.t}</b><span class="tag">{it.cur}</span><span class="hint">{it.d}</span>{#if !it.max}<button disabled={it.b || V.full} onclick={() => ctx.lancerChantier(it.k)}>{it.b ? 'Travaux en cours' : it.next}</button>{:else}<span class="hint"><b>Niveau maximum</b></span>{/if}</div>{/each}</div></div>{/each}
<div class="panel" style="margin-top:18px"><h2>Propriété du stade</h2>{#if V.own}<p><b>Le stade appartient au club.</b> Plus de loyer, et le naming rapporte 20 % de plus.</p>{:else}<p>Comme la plupart des stades français, ton stade appartient à la mairie. Tu lui verses un loyer d’environ <b>{money(V.rent)}</b> par saison.</p><div class="row"><div><b>Racheter le stade à la mairie</b><div class="hint">Plus de loyer, naming plus rentable · montant estimé</div></div><button disabled={V.cash < V.buy} onclick={() => ctx.racheterStade()}>{money(V.buy)}</button></div>{/if}
  <div class="row"><span>Entretien annuel des installations{V.own ? '' : ' et loyer'}</span><span class="r">{money(V.upkeep)}</span></div></div>
