<script lang="ts">
  // Onglet Recrutement (« scout ») : recruteurs (zone de mission, renvoi), candidats à l'embauche, rapports (négocier, écarter).
  // Portage fidèle de l'ancien scout() de ui.js (même HTML, vérifié par tests/onglets.mjs). Les gestes sont ceux de ui.js
  // (ctx.proposerRecruteurs, ctx.embaucherRecruteur, ctx.renvoyerRecruteur, ctx.envoyerRecruteur, ctx.negocierRapport,
  // ctx.retirerRapport), aussi appelés par les anciens gestionnaires de clics.
  import { ui } from './state.svelte.js';
  import type { Ctx } from './main.ts';
  let { ctx }: { ctx: Ctx } = $props();
  const H = ctx.H, money = ctx.money;

  // Relu à chaque render() ; des copies et des valeurs seulement
  const V = $derived.by(() => {
    ui.ver;
    const G = ctx.G as any, open = H.win(), full = G.scouts.length >= 3;
    const scouts = G.scouts.map((s: any) => ({ id: s.id, n: s.n, lv: s.lv, sal: money(s.sal), reg: s.reg || '',
      next: s.reg ? ` · prochain rapport dans ${4 - s.wk} journée${4 - s.wk > 1 ? 's' : ''}` : ' · sans mission' }));
    const cands = G.scands ? G.scands.map((s: any) => ({ n: s.n, lv: s.lv, sal: money(s.sal) })) : null;
    const short = G.short.map((x: any) => ({ role: H.roleTxt(x.p), n: x.p.n, reg: H.REG[x.reg].n, club: x.club, by: x.by, lv: x.lv, exp: 20 - x.wk, age: x.p.age,
      r: `${x.rl}–${x.rh}`, pot: `${x.pl}–${x.ph}`, fee: money(H.askFee(x.p, x.cid) * x.disc), off: !open || !H.findP(x.cid, x.p.id) }));
    return { open, full, scouts, cands, short };
  });
  const regs = Object.entries(H.REG).map(([k, r]: [string, any]) => [k, r.n]) as [string, string][];
</script>

<div class="panel"><h2>Cellule de recrutement</h2><p class="hint">Jusqu’à 3 recruteurs. Chacun envoie un rapport toutes les 4 journées. Plus son niveau est élevé, plus ses estimations sont fiables ; un recruteur de niveau 1 ou 2 se trompe parfois complètement. Les joueurs repérés à l’étranger coûtent moins cher que leur valeur.</p>
  {#each V.scouts as s}
    <div class="row"><div><b>{s.n}</b> <span class="tag">Niveau {s.lv}/5</span><div class="hint">{s.sal}/saison{s.next}</div></div><div style="display:flex;gap:8px;flex-wrap:wrap"><select data-reg={s.id} aria-label="Zone de {s.n}" onchange={e => ctx.envoyerRecruteur(s.id, e.currentTarget.value)}><option value="" selected={!s.reg}>Choisir une zone…</option>{#each regs as [k, n]}<option value={k} selected={s.reg === k}>{n}</option>{/each}</select><button class="ghost" onclick={() => ctx.renvoyerRecruteur(s.id)}>Renvoyer</button></div></div>
  {:else}
    <p>Aucun recruteur.</p>
  {/each}
  <div class="next">{#if !V.cands}<button id="scands" class="ghost" disabled={V.full} onclick={() => ctx.proposerRecruteurs()}>Chercher un recruteur</button>{/if}</div>
  {#if V.cands}<p class="hint">Prime d’embauche : 20 % du salaire annuel.</p><div class="cards">{#each V.cands as s, i}<div class="pc"><b>{s.n}</b><span class="tag">Niveau {s.lv}/5</span><span>{s.sal}/saison</span><button disabled={V.full} onclick={() => ctx.embaucherRecruteur(i)}>Engager</button></div>{/each}</div>{/if}</div>
<div class="panel" style="margin-top:18px"><h2>Rapports ({V.short.length}/12)</h2>
  {#if V.short.length}<div class="scroll"><table class="sq stack"><thead><tr><th>Poste</th><th>Joueur</th><th>Âge</th><th>Note estimée</th><th>Potentiel estimé</th><th>Prix estimé</th><th>Actions</th></tr></thead><tbody>{#each V.short as x, i}<tr><td>{x.role}</td><td><b>{x.n}</b> <span class="tag">{x.reg}</span><div class="hint">{x.club} · rapport de {x.by} (niv. {x.lv}) · expire dans {x.exp} j.</div></td><td>{x.age}</td><td class="nt">{x.r}</td><td>{x.pot}</td><td>{x.fee}</td><td><button disabled={x.off} onclick={() => ctx.negocierRapport(i)}>Négocier</button><button class="ghost" onclick={() => ctx.retirerRapport(i)}>Écarter</button></td></tr>{/each}</tbody></table></div>{#if !V.open}<p class="hint">Mercato fermé : négociations à la prochaine fenêtre.</p>{/if}{:else}<p class="hint">Aucun rapport. Envoie un recruteur en mission.</p>{/if}</div>
<div class="panel" style="margin-top:18px"><h2>Zones de prospection</h2>{#each Object.values(H.REG) as r}<div class="row"><b>{(r as any).n}</b><span class="hint">{(r as any).d}</span></div>{/each}</div>
