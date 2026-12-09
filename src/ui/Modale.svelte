<script lang="ts">
  // Fenêtre du jeu, par ordre de priorité : tutoriel (G.tuto === 1), célébration d'un trophée (G.celeb), puis G.modal : objectif de
  // la saison ou campagne d'abonnements (obj), bilan de fin de saison (season, appel DNCG), National 2 (n2), fin de mandat (over).
  // Portage fidèle de modalHTML(), tutoHTML() et celebHTML() de ui.js (même HTML, vérifié par tests/onglets.mjs).
  // Gestes de ui.js : ctx.finirTuto, fermerCelebration, annoncerObjectif, lancerAbonnements, nouvelleSaison, faireAppel,
  // saisonNationale2, recommencer.
  import { ui } from './state.svelte.js';
  import type { Ctx } from './main.ts';
  let { ctx }: { ctx: Ctx } = $props();
  const H = ctx.H, money = ctx.money;
  const s = (n: number) => n > 1 ? 's' : '';

  // Relu à chaque render() ; des valeurs seulement
  const V = $derived.by(() => {
    ui.ver;
    const G = ctx.G as any;
    if (G.tuto === 1) return { k: 'tuto' as const };
    if (G.celeb && G.celeb.length) {
      const c = G.celeb[0], cols = [G.club.c1, G.club.c2, '#e9b949', '#ffffff'];
      const conf = Array.from({ length: 28 }, (_, i) => `left:${(i * 37) % 100}%;background:${cols[i % 4]};animation-delay:${(i % 7) * .25}s;animation-duration:${2.4 + (i % 5) * .4}s`);
      return { k: 'celeb' as const, conf, crest: ctx.myCrest(64), troph: H.trophySVG(c.ic, 150) as string, y: c.y as string, t: c.t as string, txt: c.txt as string };
    }
    const m = G.modal;
    if (!m) return null;
    if (m.k === 'obj') {
      const d = ctx.DIV[G.div];
      const abo = G.aboStep ? [.5, .7, .9].map(x => { const pr = Math.round(d.ref * x * 17), n = H.aboSales(x) as number;
        return { pr, pct: Math.round(x * 100), n: n.toLocaleString('fr-FR'), tot: money(n * pr) }; }) : null;
      const objs = [['Maintien', 'Éviter la relégation. Prudent.'], ['Top 8', 'La première moitié du tableau.'],
        [G.div < 2 ? 'Montée' : 'Podium', G.div < 2 ? 'Monter, en direct ou par les play-offs.' : 'Finir dans les 3 premiers (Ligue des champions).']];
      return { k: 'obj' as const, year: G.year as number, d: d.n as string, xi: Math.round(H.xiAvg()), opp: Math.round(H.avgOppS()), eu: G.eu ? H.EUP[G.eu.comp].n as string : '', abo, objs };
    }
    if (m.k === 'season') return { k: 'season' as const, lines: [...m.lines] as string[], appel: !!(G.dncg && !G.dncgApp), frais: money(30e3 * H.sq2()) };
    if (m.k === 'n2') return { k: 'n2' as const, lines: [...m.lines] as string[] };
    if (m.k === 'over') { const n = G.hist.length;
      return { k: 'over' as const, lines: [...(m.lines || [])] as string[], over: G.over as string,
        mandat: `${n} saison${s(n)}${G.titles ? `, ${G.titles} titre${s(G.titles)}` : ''}${G.cups ? `, ${G.cups} Coupe${s(G.cups)} de France` : ''}` }; }
    return null;
  });
</script>

{#if V?.k === 'tuto'}
<div class="ov"><div class="modal" role="dialog" aria-label="Bienvenue"><h2>Bienvenue, Président</h2>
  <p><b>Tu ne fais pas la compo.</b> L’entraîneur aligne son onze selon la note, la forme et le moral de chacun. Toi, tu fixes les moyens : recrutement, budget, stade, staff.</p>
  <p><b>Chaque semaine</b>, traite les dossiers du bureau puis clique sur « Continuer » pour jouer la prochaine date du calendrier : championnat, Coupe de France, Europe ou trêve.</p>
  <p><b>Quatre jauges à surveiller.</b> À zéro de confiance des actionnaires, tu es révoqué. Si la confiance du coach tombe à zéro, il démissionne.</p>
  <p><b>L’argent</b> : les salaires coûtent environ 42 % de plus que le brut. Chaque été, la DNCG examine tes comptes ; au-delà de 80 % de masse salariale chargée sur les produits, elle peut encadrer ton budget.</p>
  <p><b>Les contrats</b> : prolonge tes cadres avant la dernière année, sinon ils partent libres. Les transferts se négocient avec le club, puis avec le joueur, pendant les fenêtres réelles du mercato.</p>
  <p><b>La Ligue 3</b> : 2 montées directes, play-offs du 3e au 6e, 3 relégations en National 2. En cas de relégation, tu peux être repêché ou tenter de remonter depuis le National 2.</p>
  <div class="next"><button id="tutook" onclick={() => ctx.finirTuto()}>C’est parti</button></div></div></div>
{:else if V?.k === 'celeb'}
<div class="ov celebov"><div class="confetti">{#each V.conf as st}<i style={st}></i>{/each}</div><div class="modal celeb" role="dialog" aria-label={V.t}>{@html V.crest}<div class="troph">{@html V.troph}</div><p class="hint" style="margin:0">{V.y}</p><h2>{V.t}</h2><p>{V.txt}</p><div class="next" style="justify-content:center"><button id="celebok" onclick={() => ctx.fermerCelebration()}>Savourer</button></div></div></div>
{:else if V?.k === 'obj'}
<div class="ov"><div class="modal" role="dialog" aria-label="Objectif"><h2>Saison {V.year}-{V.year + 1}</h2><p>{V.d}. Note de ton onze : <b>{V.xi}</b>, moyenne adverse : <b>{V.opp}</b>.{#if V.eu}{' Tu joues la '}<b>{V.eu}</b>.{/if}</p>
  {#if V.abo}<span class="lbl">Campagne d’abonnements</span><div class="opt">{#each V.abo as a, i}<button data-abo={i} onclick={() => ctx.lancerAbonnements(i)}><b>{a.pr} € la saison</b> ({a.pct} % du prix au match)<br><span class="hint">Environ {a.n} abonnés · {a.tot}</span></button>{/each}</div>{:else}<span class="lbl">Objectif annoncé aux actionnaires</span><div class="opt">{#each V.objs as [a, b], i}<button data-obj={i} onclick={() => ctx.annoncerObjectif(i)}><b>{a}</b><br><span class="hint">{b}</span></button>{/each}</div>{/if}</div></div>
{:else if V?.k === 'season'}
<div class="ov"><div class="modal"><h2>Bilan de fin de saison</h2>{#each V.lines as l}<p>{@html l}</p>{/each}{#if V.appel}<div class="warn">Tu peux faire appel de la décision de la DNCG devant la commission d’appel. Frais d’avocat : {V.frais}. Les chances dépendent de ta trésorerie et de la confiance des actionnaires.</div>{/if}<div class="next">{#if V.appel}<button class="ghost" id="appeal" onclick={() => ctx.faireAppel()}>Faire appel</button>{/if}<button id="ok" onclick={() => ctx.nouvelleSaison()}>Passer à l’intersaison</button></div></div></div>
{:else if V?.k === 'n2'}
<div class="ov"><div class="modal"><h2>National 2</h2>{#each V.lines as l}<p>{@html l}</p>{/each}<p class="hint">Le National 2 n’est pas simulé match par match : la saison se joue d’un bloc, selon la force de ton effectif. Seul le premier du groupe remonte. Pendant ce temps, le reste du football continue.</p><div class="next"><button id="restart" class="ghost" onclick={() => ctx.recommencer()}>Démissionner</button><button id="n2go" onclick={() => ctx.saisonNationale2()}>Jouer la saison en National 2</button></div></div></div>
{:else if V?.k === 'over'}
<div class="ov"><div class="modal"><h2>Fin de mandat</h2>{#each V.lines as l}<p>{@html l}</p>{/each}<p><b>{V.over}</b></p><p>Mandat : {V.mandat}.</p><div class="next"><button id="restart" onclick={() => ctx.recommencer()}>Nouvelle partie</button></div></div></div>
{/if}
