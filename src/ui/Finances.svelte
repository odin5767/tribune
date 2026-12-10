<script lang="ts">
  // Onglet Finances : budget prévu de la saison, trésorerie et historique, billetterie (prix du billet), financement.
  // Portage fidèle des anciens finances() et finChart() de ui.js (même HTML, vérifié par tests/finances.mjs). Les boutons
  // appellent les gestes de ui.js (ctx.emprunter…), qui passent par les actions nommées.
  import { ui } from './state.svelte.js';
  import type { Ctx } from './main.ts';
  let { ctx }: { ctx: Ctx } = $props();
  const F_ = ctx.F;

  // Relu à chaque render() ; nombres et copies seulement (la partie est modifiée sur place)
  const V = $derived.by(() => {
    ui.ver;
    const G = ctx.G as any, d = ctx.DIV[G.div] as any;
    const pay = G.debt > 0 ? Math.max(5e3, G.debt / 200) * 34 : 0, tv = d.tv, sp = G.sponsor;
    const tix = Math.min(G.cap, d.dem * (.55 + G.supp / 90)) * G.price * 17, mer = (G.supp + G.media) * d.mer * 34 / 100 * (1 + F_.eqShare()), loge = G.loges * d.loge * 17;
    const sal = F_.wageBill(), chg = sal * (F_.CH - 1), other = d.staff + F_.medSal() + F_.scoutSal() + F_.acadCost() + F_.infUpkeep();
    const prod = tv + sp + tix + mer + loge, chgs = sal + chg + other + pay, ratio = Math.round((sal * F_.CH) / prod * 100);
    const owed = G.dues.reduce((a: number, x: any) => a + x.amt, 0), recv = G.recv.reduce((a: number, x: any) => a + x.amt, 0);
    // Courbe de la trésorerie et historique des saisons
    const fin = G.fin.map((f: any) => ({ ...f })), mx = Math.max(1, ...fin.map((f: any) => Math.max(f.rev, f.exp)));
    const c: number[] = [...((G.sea && G.sea.cash) || [])];
    const lo = c.length > 1 ? Math.min(...c) : 0, hi = c.length > 1 ? Math.max(...c) : 0, rg = hi - lo || 1;
    const pts = c.map((v, i) => `${(i / (c.length - 1) * 100).toFixed(1)},${(28 - (v - lo) / rg * 26).toFixed(1)}`).join(' ');
    const lend = .5e6 * d.dm;
    return {
      cash: G.cash, debt: G.debt, owed, recv, tv, sp, tix, abo: G.abo ? { ...G.abo } : null, loge, mer, sal, chg, other, pay, prod, chgs, ratio,
      rent: F_.rent(), fin, mx, c, lo, hi, pts, price: G.price, d: { n: d.n, ref: d.ref, dm: d.dm }, lend,
      prim: (G.sea && G.sea.prim) || 0, repayOff: G.debt <= 0 || G.cash < Math.min(G.debt, lend), capRaise: !!G.capRaise, dncg: !!G.dncg,
    };
  });
  const money = ctx.money;
</script>

<div class="panel"><h2>Budget de la saison</h2>
  <div class="row"><span>Trésorerie</span><span class="r">{money(V.cash)}</span></div>
  <div class="row"><span>Dette bancaire</span><span class="r">{money(V.debt)}</span></div>
  <div class="row"><span>Échéances de transferts à payer</span><span class="r">{money(V.owed)}</span></div>
  <div class="row"><span>Créances de transferts à encaisser</span><span class="r">{money(V.recv)}</span></div>
  <h3 style="margin:14px 0 4px;font-size:20px">Produits prévus</h3>
  <div class="row"><span>Droits TV</span><span class="r">{money(V.tv)}</span></div>
  <div class="row"><span>Sponsors et partenaires (voir l’écran Sponsors)</span><span class="r">{money(V.sp)}</span></div>
  <div class="row"><span>Billetterie (abonnements inclus, estimation)</span><span class="r">{money(V.tix + (V.abo ? V.abo.rev : 0))}</span></div>
  <div class="row"><span>Loges et hospitalités</span><span class="r">{money(V.loge)}</span></div>
  <div class="row"><span>Boutique et produits dérivés</span><span class="r">{money(V.mer)}</span></div>
  <h3 style="margin:14px 0 4px;font-size:20px">Charges prévues</h3>
  <div class="row"><span>Salaires bruts (joueurs et entraîneur)</span><span class="r">{money(V.sal)}</span></div>
  <div class="row"><span>Charges patronales (≈ 42 % du brut)</span><span class="r">{money(V.chg)}</span></div>{#if V.prim}
  <div class="row"><span>Primes de match versées cette saison (clauses des contrats, charges comprises)</span><span class="r">{money(V.prim)}</span></div>{/if}
  <div class="row"><span>Staff, recrutement, médical, académie, entretien des installations{V.rent ? ' et loyer du stade' : ''}</span><span class="r">{money(V.other)}</span></div>
  <div class="row"><span>Remboursement de la dette</span><span class="r">{money(V.pay)}</span></div>
  <div class="row"><span><b>Résultat d’exploitation prévu (hors transferts)</b></span><span class="r" style="color:{V.prod - V.chgs < 0 ? 'var(--ko)' : 'var(--ok)'}">{money(V.prod - V.chgs)}</span></div>
  <div class="row"><span>Masse salariale chargée / produits</span><span class="r {V.ratio > 80 ? 'lo' : ''}">{V.ratio} %</span></div>
  <p class="hint">Repères réels 2025-2026 : droits TV domestiques d’environ 8 M€ par club en moyenne en L1 et 1,6 M€ en L2 ; affluence moyenne de 27 600 en L1 et 8 300 en L2. Charges patronales d’environ 40 à 45 % du brut. La DNCG examine le budget chaque été : au-delà de 80 % de masse salariale chargée sur les produits, encadrement probable.</p>
</div>

<div class="panel" style="margin-top:18px"><h2>Trésorerie cette saison</h2>
  {#if V.c.length > 1}
    <svg class="spark" viewBox="0 0 100 30" preserveAspectRatio="none" aria-hidden="true"><polyline fill="none" stroke="var(--c1)" stroke-width="2" vector-effect="non-scaling-stroke" points={V.pts}/></svg>
    <div class="meta"><span>Plus bas : {money(V.lo)}</span><span>Plus haut : {money(V.hi)}</span><span>Actuel : {money(V.cash)}</span></div>
  {:else}
    <p class="hint">La courbe apparaîtra après les premières journées.</p>
  {/if}
  {#if V.fin.length}
    <h3 style="font-size:20px;margin:16px 0 6px">Historique des saisons</h3>
    <div class="hbars">{#each V.fin as f}<div class="hb"><span>{f.y}-{String(f.y + 1).slice(2)}<br><span class="hint">{f.d} · {f.r}e</span></span><div><i class="rv" style="width:{f.rev / V.mx * 100}%"></i><i class="ex" style="width:{f.exp / V.mx * 100}%"></i></div><span class="r">{money(f.rev)}<br>{money(f.exp)}</span></div>{/each}</div>
    <p class="hint"><span class="lg rv"></span> produits d’exploitation <span class="lg ex"></span> charges (hors transferts). Transferts : {V.fin.map((f: any) => `${f.y} : ${money(f.tin)} dépensés, ${money(f.tout)} encaissés`).join(' · ')}. Affluence moyenne : {V.fin.map((f: any) => `${f.y} : ${f.att.toLocaleString('fr-FR')}`).join(' · ')}.</p>
  {/if}
</div>

<div class="panel" style="margin-top:18px"><h2>Billetterie</h2>
  {#if V.abo}<div class="row"><span>Abonnés</span><span class="r">{V.abo.n.toLocaleString('fr-FR')} ({money(V.abo.rev)} encaissés)</span></div>{/if}
  <label class="lbl" for="pr">Prix moyen du billet au match : <span id="prv">{V.price} €</span></label>
  <input type="range" id="pr" min="5" max={Math.round(V.d.ref * 3)} value={V.price} oninput={e => ctx.fixerPrix(+e.currentTarget.value)}>
  <p class="hint">Prix de référence en {V.d.n} : {V.d.ref} €. Au-delà de {Math.round(V.d.ref * 1.4)} €, les supporters râlent chaque semaine. Les derbys et les soirées européennes attirent plus de monde.</p>
</div>

<div class="panel" style="margin-top:18px"><h2>Financement</h2>
  <div class="row"><div><b>Emprunt bancaire</b><div class="hint">{money(V.lend)} tout de suite, {money(.55e6 * V.d.dm)} à rembourser</div></div><button id="loan" onclick={() => ctx.emprunter()}>Emprunter</button></div>
  <div class="row"><div><b>Rembourser par anticipation</b><div class="hint">{money(Math.min(V.debt, V.lend))}</div></div><button class="ghost" id="repay" disabled={V.repayOff} onclick={() => ctx.rembourser()}>Rembourser</button></div>
  <div class="row"><div><b>Augmentation de capital</b><div class="hint">{money(1e6 * V.d.dm)} · Actionnaires −12 · une fois par saison{V.dncg ? ' · lève les mesures de la DNCG' : ''}</div></div><button class="ghost" id="capr" disabled={V.capRaise} onclick={() => ctx.augmenterCapital()}>Lever des fonds</button></div>
</div>
