import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { plain } from '../legacy.ts';
import { srng } from '../../src/util/random.ts';
import { ITEMS } from '../../src/data/economy.ts';
import { loadBuilt, loadGame } from '../../scripts/legacy-vm.ts';

// Les boutons de l'interface : les gestionnaires d'origine (copie figée tests/ref/ui-handlers.js) sur l'ancien code,
// contre les gestionnaires actuels de ui.js (qui passent par les actions nommées de src/actions.ts) sur le jeu assemblé.
// Mêmes clics simulés, même graine, sur des parties réelles → même partie, même négociation, même fiche ouverte.
const handlers = (file: string, src: string) => {
  // jusqu'à l'objet donné aux composants Svelte (const UI) ou, dans la copie figée, jusqu'au démarrage
  // (ui.js n'écoute plus les clics : ses gestes, const UIA)
  const c = src.indexOf("document.addEventListener('click'"), a = c >= 0 ? c : src.indexOf('\nconst UIA='), u = src.indexOf('\nconst UI='), b = u > a ? u : src.lastIndexOf('G=load();render();');
  if (a < 0) throw new Error(`${file} : gestionnaires introuvables`);
  return src.slice(a, b < a ? undefined : b);
};
const FAKE = 'var __on={};var document={addEventListener:(t,f)=>{__on[t]=f},querySelector:()=>({}),querySelectorAll:()=>[]};\n';
const TAIL = '\nglobalThis.__ui=(t,tg)=>{tg.classList={contains:()=>false};tg.dataset=tg.dataset||{};tg.closest=()=>tg;(__on[t]||(()=>{}))({target:tg})};'
  + 'globalThis.__ui_state=()=>JSON.parse(JSON.stringify({neg,sheet}));globalThis.__ui_reset=()=>{neg=null;sheet=null};globalThis.__prep=s=>eval(s);'
  + 'globalThis.__setup=s=>{if(s)setup=s;return JSON.parse(JSON.stringify(setup))};';
const REF = handlers('tests/ref/ui-handlers.js', readFileSync(new URL('../ref/ui-handlers.js', import.meta.url), 'utf8'));
const CUR = handlers('src/legacy/ui.js', readFileSync(new URL('../../src/legacy/ui.js', import.meta.url), 'utf8'));
const SPY = ['__ui', '__ui_state', '__ui_reset', '__prep', '__setup'];
const OLD = loadGame(SPY, FAKE + REF + TAIL), NEW = loadBuilt(SPY, FAKE + CUR + TAIL);
type Game = typeof OLD;
/** Un événement de l'interface ; 'prep' prépare la partie (code exécuté avec G) pour atteindre une situation rare */
type Ev = [type: 'click' | 'change' | 'input', target: Record<string, unknown> | string] | [type: 'prep', code: string];

const firstDiff = (x: any, y: any, p = ''): string => { if (x && y && typeof x === 'object' && typeof y === 'object') { for (const k of new Set([...Object.keys(x), ...Object.keys(y)])) { const d = firstDiff(x[k], y[k], p + '.' + k); if (d) return d; } return ''; } return Object.is(x, y) ? '' : p + ' : ' + JSON.stringify(x)?.slice(0, 150) + ' <> ' + JSON.stringify(y)?.slice(0, 150); };
const strip = (g: any) => { const h = plain(g); if (h) delete h.saved; return h; };

function photos(seed: number, n: number, every: number): any[] {
  OLD.setRandom(srng(seed)); OLD.setG(null);
  const out: any[] = [];
  for (let i = 0; i < n; i++) {
    if (OLD.L.botStep() === 'over') OLD.setG(null);
    if (i % every === every - 1 && OLD.getG() && OLD.getG().sq.length >= 12) out.push(strip(OLD.getG()));
  }
  return out;
}
const PHOTOS = [...photos(301, 1200, 40), ...photos(302, 1200, 40)];

const btn = (dataset: Record<string, string>, id = ''): Ev => ['click', { id, dataset }];
/** Les clics essayés sur une partie : chaque bouton qui modifie la partie, avec des cibles tirées de la partie elle-même */
function scenarios(g: any): Ev[][] {
  const p = (k: number) => g.sq[k % g.sq.length].id, inj = g.sq.find((x: any) => x.inj) || g.sq[0];
  const offers = Object.entries(g.spons?.off || {}).filter(([, o]: any) => o.length) as [string, any[]][];
  const opp = g.L[g.div].find((x: string) => x !== 'ME'), op = g.clubs[opp]?.sq[2];
  return [
    [btn({ cr: 'sh|2' }), btn({ cr: 'pat|0' }), btn({ icol: '3' }), btn({}, 'tutook'), btn({}, 'celebok')],
    g.legends?.length ? [btn({ hon: '0' })] : [],
    offers.flatMap(([k, o]) => [btn({ spc: k }), btn({ sp: `${k}|${o[o.length - 1].id}` })]),
    [btn({ ch: '0' }), btn({}, 'nd'), btn({ ch: '1' }), btn({ ch: '2' })],
    [btn({ obj: '2' }), btn({ abo: '1' })],
    // Continuer (deux journées), puis répondre au dossier éventuel
    [btn({}, 'go'), btn({ ch: '0' }), btn({}, 'nd'), btn({}, 'go')],
    [btn({ obj: '0' }), btn({ abo: '0' }), btn({}, 'ok')],
    [btn({ obj: '1' }), btn({ abo: '2' })],
    // appel de la DNCG : situation de fin de saison, actionnaires et trésorerie variés
    [['prep', 'G.modal={k:"season",lines:[]};G.dncg={ban:1,cap:1e6};G.actio=10+(G.season*17)%80;G.cash=(G.season%2?1:-1)*3e5'], btn({}, 'appeal'), btn({}, 'appeal')],
    // révocation pendant un dossier : actionnaires à zéro
    g.pending.length ? [['prep', 'G.actio=-2;G.pending[0].out=null'], btn({ ch: '0' })] : [],
    // recruteurs : embauche, prospection, rappel, renvoi
    [btn({}, 'scands'), btn({ shire: '1' }), btn({}, 'scands'), btn({ shire: '0' }),
      ['change', '({id:"",value:"sa",dataset:{reg:G.scouts[0].id}})'], ['change', '({id:"",value:"",dataset:{reg:G.scouts[1].id}})'],
      ['change', '({id:"",value:"af",dataset:{reg:G.scouts[1].id}})'], btn({ sfire: '__' }), ['click', '({id:"",dataset:{sfire:G.scouts[0].id}})']],
    // équipements déjà au niveau maximal de la liste des durées de chantier
    g.inf ? [['prep', 'G.inf.lvl.ecr=1;G.inf.lvl.sec=1;G.inf.lvl.int=1'], btn({ up: 'ecr' }), btn({ up: 'sec' }), btn({ up: 'int' })] : [],
    // stade : rachat, capacité variée
    g.inf ? [['prep', 'G.inf.own=false;G.cap=8000+(G.season*3100)%20000'], btn({ buyst: '1' })] : [],
    g.modal?.k === 'n2' ? [btn({}, 'n2go')] : [],
    g.modal?.lines ? [btn({}, 'appeal')] : [],
    [btn({}, 'cands'), btn({ hire: '1' })],
    op ? [btn({ neg: `${opp}|${op.id}` }), btn({ nc: '1.2' }), btn({ ny: '2' }), ['change', { id: 'ninst', checked: false }], btn({ np: '1.15' }), btn({ np: '1.15' }), btn({}, 'nclose')] : [],
    [btn({ renew: p(1) }), btn({ np: '1' }), btn({}, 'nclose')],
    [btn({ lend: p(20) }), btn({ tl: p(5) }), btn({ tl: p(5) }), btn({ force: p(14) }), btn({ force: '0' }), btn({ force: p(3) })],
    [btn({ rel: p(18) }), btn({ rel: p(7) })],
    [btn({}, 'scands'), btn({ shire: '2' }), btn({}, 'scands'), btn({ shire: '0' })],
    g.scouts.length ? [['change', { id: '', value: 'sa', dataset: { reg: g.scouts[0].id } }], btn({ sfire: g.scouts[0].id })] : [],
    // rapports de recruteur : une vedette de Ligue 1 (refus probable) et un joueur de notre division
    [['prep', 'const r=(cid,p)=>({p,cid,club:G.clubs[cid].n,disc:.9,rl:p.r-3,rh:p.r+2,pl:p.pot-4,ph:p.pot+3,by:"X",lv:3,reg:"loc",wk:1});'
      + 'const c1=G.L[2].find(x=>x!=="ME"),c0=G.L[G.div].find(x=>x!=="ME");'
      + 'G.short=[r(c1,[...G.clubs[c1].sq].sort((a,b)=>b.r-a.r)[0]),r(c0,G.clubs[c0].sq[4])]'],
      btn({ ssign: '0' }), btn({ ssign: '1' }), btn({ nc: '1' }), btn({ ssign: '0' })],
    g.short.length ? [btn({ ssign: '0' }), btn({ np: '1' }), btn({}, 'nclose'), btn({ sdel: '0' })] : [],
    g.acad.length ? [btn({ kid: g.acad[0].id }), ...(g.acad[1] ? [btn({ krel: g.acad[1].id })] : [])] : [],
    [btn({ med: 'doc' }), btn({ med: 'kine' }), btn({ spec: inj.id })],
    [btn({}, 'loan'), btn({}, 'repay'), btn({}, 'loan'), btn({}, 'capr'), btn({}, 'repay')],
    [...Object.keys(ITEMS).slice(0, 4).map(k => btn({ up: k })), ...(g.inf ? Object.keys(g.inf.st).slice(0, 2).flatMap(s => [btn({ ext: s }), btn({ cov: s })]) : []), btn({ buyst: '1' })],
    [['change', { id: 'motto', value: 'Toujours debout, même sous la pluie de Valcourt' }], ['change', { id: 'optlive', checked: false }], ['input', { id: 'pr', value: '23' }]],
  ].filter(s => s.length) as Ev[][];
}

/** Les boutons passés en Svelte : le composant appelle un geste de ui.js (UIA) au lieu du gestionnaire de clics */
const SVELTE = (t: string, tg: any): string => {
  // zone d'un recruteur : l'événement est parfois une expression évaluée dans la page
  if (t === 'change' && typeof tg === 'string' && tg.includes('reg:')) return `(t=>UIA.envoyerRecruteur(t.dataset.reg,t.value))(${tg})`;
  if (typeof tg !== 'object') return '';
  if (t === 'click' && tg.dataset?.ch != null) return `UIA.choose(${+tg.dataset.ch})`;   // Bureau : choix d'un dossier
  if (t === 'click' && tg.id === 'nd') return 'UIA.nextDossier()';
  if (t === 'click' && tg.id === 'go') return 'UIA.go()';
  if (t === 'change' && tg.id === 'optlive') return `UIA.setLive(${!!tg.checked})`;
  if (t === 'click' && ['loan', 'repay', 'capr'].includes(tg.id)) return `UIA.${({ loan: 'emprunter', repay: 'rembourser', capr: 'augmenterCapital' } as any)[tg.id]}()`;   // Finances
  if (t === 'input' && tg.id === 'pr') return `UIA.fixerPrix(${+tg.value})`;
  if (t === 'click' && tg.id === 'scands') return 'UIA.proposerRecruteurs()';   // Recrutement
  if (t === 'change' && tg.dataset?.reg != null) return `UIA.envoyerRecruteur(${JSON.stringify(tg.dataset.reg)},${JSON.stringify(tg.value)})`;
  if (t === 'change' && tg.id === 'motto') return `UIA.changerDevise(${JSON.stringify(tg.value)})`;   // Identité
  // négociation : offres au club et au joueur, durée, paiement échelonné, fermer
  if (t === 'click' && tg.dataset?.nc != null) return `UIA.offreClub(${+tg.dataset.nc})`;
  if (t === 'click' && tg.dataset?.np != null) return `UIA.offreJoueur(${+tg.dataset.np})`;
  if (t === 'click' && tg.dataset?.ny != null) return `UIA.dureeContrat(${+tg.dataset.ny})`;
  if (t === 'click' && tg.id === 'nclose') return 'UIA.fermerNegociation(false)';
  if (t === 'change' && tg.id === 'ninst') return `UIA.paiementEchelonne(${!!tg.checked})`;
  // fiche du joueur : négocier, prolonger, liste des transferts, imposer sa titularisation
  if (t === 'click' && tg.dataset?.neg != null) { const [cid, id] = tg.dataset.neg.split('|'); return `UIA.negotiate(${JSON.stringify(cid)},${JSON.stringify(id)})`; }
  if (t === 'click' && tg.dataset?.renew != null) return `UIA.renew(${JSON.stringify(tg.dataset.renew)})`;
  if (t === 'click' && tg.dataset?.tl != null) return `UIA.listeTransferts(${JSON.stringify(tg.dataset.tl)})`;
  if (t === 'click' && tg.dataset?.force != null) return `UIA.imposerTitulaire(${JSON.stringify(tg.dataset.force)})`;
  // boutons des onglets : chaque composant appelle son geste (ui.js n'écoute plus les clics)
  if (t === 'click' && typeof tg === 'object') {
    const d = tg.dataset || {}, q = JSON.stringify, two = (x: string) => x.split('|');
    const M: [string, (v: string) => string][] = [['cr', v => `UIA.choisirBlason(${q(two(v)[0])},${+two(v)[1]})`], ['icol', v => `UIA.choisirCouleurs(${+v})`], ['hon', v => `UIA.rendreHommage(${+v})`],
      ['sp', v => `UIA.signerSponsor(${q(two(v)[0])},${q(two(v)[1])})`], ['spc', v => `UIA.mettreEnConcurrence(${q(v)})`], ['load', v => `UIA.chargerEmplacement(${+v})`],
      ['saveto', v => `UIA.copierVers(${+v})`], ['del', v => `UIA.supprimerEmplacement(${+v})`], ['flt', v => `UIA.setFlt(${q(v)})`], ['mflt', v => `UIA.setMflt(${q(v)})`],
      ['lt', v => `UIA.setLtab(${+v})`], ['hire', v => `UIA.hireCoach(${+v})`], ['lend', v => `UIA.lend(${q(v)})`], ['rel', v => `UIA.release(${q(v)})`],
      ['shire', v => `UIA.embaucherRecruteur(${+v})`], ['sfire', v => `UIA.renvoyerRecruteur(${q(v)})`], ['ssign', v => `UIA.negocierRapport(${+v})`], ['sdel', v => `UIA.retirerRapport(${+v})`],
      ['kid', v => `UIA.signerJeune(${q(v)})`], ['krel', v => `UIA.libererJeune(${q(v)})`], ['med', v => `UIA.ameliorerMedical(${q(v)})`], ['spec', v => `UIA.envoyerSpecialiste(${q(v)})`],
      ['up', v => `UIA.lancerChantier(${q(v)})`], ['ext', v => `UIA.agrandirTribune(${q(v)})`], ['cov', v => `UIA.couvrirTribune(${q(v)})`], ['buyst', () => 'UIA.racheterStade()']];
    // (même ordre que l'ancien gestionnaire : le premier attribut reconnu l'emporte ; hire, shire, ssign et sdel valent aussi pour « 0 » ou vide)
    const NN = ['hire', 'shire', 'ssign', 'sdel'];
    for (const [k, f] of M) if (NN.includes(k) ? d[k] != null : !!d[k]) return f(d[k]);
    if (tg.id === 'cands') return 'UIA.proposeCoaches()';
  }
  // fenêtres du jeu (Modale.svelte) : tutoriel, célébration, objectif, abonnements, fin de saison, appel DNCG, National 2
  if (t === 'click' && ['tutook', 'celebok', 'ok', 'n2go', 'appeal'].includes(tg.id)) return `UIA.${({ tutook: 'finirTuto', celebok: 'fermerCelebration', ok: 'nouvelleSaison', n2go: 'saisonNationale2', appeal: 'faireAppel' } as any)[tg.id]}()`;
  if (t === 'click' && tg.dataset?.obj != null) return `UIA.annoncerObjectif(${+tg.dataset.obj})`;
  if (t === 'click' && tg.dataset?.abo != null) return `UIA.lancerAbonnements(${+tg.dataset.abo})`;
  return '';
};

function play(x: Game, g: any, seed: number, evs: Ev[]) {
  x.setG(plain(g)); x.setRandom(srng(seed)); x.L.__ui_reset();
  const out: unknown[] = [];
  for (const [t, tg] of evs) {
    // (un événement écrit comme une expression est d'abord évalué dans la partie, puis traduit en geste comme les autres)
    const sv = x === NEW && t !== 'prep' ? SVELTE(t, tg) || (typeof tg === 'string' ? SVELTE(t, x.L.__prep(tg)) : '') : '';
    try { if (t === 'prep') x.L.__prep(tg); else if (sv) x.L.__prep(sv); else x.L.__ui(t, typeof tg === 'string' ? x.L.__prep(tg) : plain(tg)); } catch (e) { out.push('ERREUR ' + (e as Error).message); if (process.env.DBG) console.log(x === NEW ? 'NEW' : 'OLD', tg, (e as Error).stack?.slice(0, 300)); }
    out.push(x.L.__ui_state(), strip(x.getG()));
  }
  return out;
}

describe('Boutons de l’interface (actions nommées) : identiques à l’original', { timeout: 600_000 }, () => {
  it(`assez de situations réelles (${PHOTOS.length})`, () => expect(PHOTOS.length).toBeGreaterThanOrEqual(40));

  it('chaque bouton, sur des parties réelles', () => {
    let n = 0;
    PHOTOS.forEach((g, i) => scenarios(g).forEach((evs, k) => {
      if ((i + k) % 2) return;
      const a = play(OLD, g, 700 + i * 31 + k, evs), b = play(NEW, g, 700 + i * 31 + k, evs);
      if (process.env.DBG && JSON.stringify(a) !== JSON.stringify(b)) { a.forEach((v, j) => { { const d = firstDiff(v, b[j]); if (d) console.log('DIFF', j, d); } }); }
      expect(b, `${i} : ${JSON.stringify(evs.map(e => typeof e[1] === "string" ? e[1].slice(0, 40) : [e[1].id, e[1].dataset]))}`).toEqual(a);
      n += evs.length;
    }));
    expect(n).toBeGreaterThan(1000);
  });
});

// Le nouvel écran (src/ui/Creation.svelte) : chaque événement → l'action nommée qu'il appelle (même correspondance que le composant)
const CREATION = (t: string, tg: any): string => {
  const ds = tg.dataset || {};
  if (t === 'click') return ds.prof ? `A.choisirProfil(${+ds.prof})` : ds.col ? `A.couleursDepart(${+ds.col})` : ds.diff ? `A.choisirDifficulte(${+ds.diff})`
    : ds.cr ? `A.blasonDepart(${JSON.stringify(ds.cr.split('|')[0])},${+ds.cr.split('|')[1]})` : tg.id === 'start' ? 'newGame()' : '';
  if (t === 'input') return tg.id === 'nm' ? `A.nommerClub(${JSON.stringify(tg.value)})` : `A.nommerVille(${JSON.stringify(tg.value)})`;
  return /^m[012]$/.test(tg.id) ? `A.ligueDeLaBase(${+tg.id[1]},${JSON.stringify(tg.value)})` : tg.id === 'usedb' ? `A.utiliserLaBase(${!!tg.checked})` : `A.clubDeDepart(${JSON.stringify(tg.value)})`;
};

describe('Écran de création de partie (actions nommées) : identique à l’original', () => {
  const SETUP = { p: 0, c: 0, name: 'FC Valcourt', city: 'Valcourt', use: true, cr: { sh: 0, pat: 1, sym: 0, jp: 1 }, motto: '' };
  const EVS: Ev[][] = [
    [btn({ prof: '2' }), btn({ col: '5' }), btn({ diff: '0' }), btn({ cr: 'sh|3' }), btn({ cr: 'jp|0' }),
      ['input', { id: 'nm', value: 'Stade Olympique de Brévannes' }], ['input', { id: 'ct', value: ' Brévannes ' }], btn({}, 'start')],
    [btn({ prof: '1' }), btn({ diff: '2' }), ['change', { id: 'm2', value: 'Ligue A' }], ['change', { id: 'rc', value: 'Club X' }],
      ['change', { id: 'm0', value: 'Ligue C' }], ['change', { id: 'usedb', checked: false }], ['change', { id: 'rc', value: 'Club Y' }],
      ['input', { id: 'nm', value: '   ' }], ['input', { id: 'ct', value: '' }], btn({ col: '1' }), btn({}, 'start')],
    [['change', { id: 'm1', value: 'Ligue B' }], ['change', { id: 'usedb', checked: true }], btn({ cr: 'pat|2' }), btn({ cr: 'sym|4' }), btn({ prof: '0' }), btn({}, 'start')],
  ];
  it('chaque réglage, puis « Lancer la partie »', () => {
    EVS.forEach((evs, k) => {
      const run = (x: Game) => { x.setG(null); x.setRandom(srng(900 + k)); x.L.__setup(plain(SETUP));
        const out: unknown[] = [];
        for (const [t, tg] of evs) { if (x === OLD) x.L.__ui(t, plain(tg)); else x.L.__prep(CREATION(t, tg)); out.push(x.L.__setup(), strip(x.getG())); }
        return out; };
      const a = run(OLD), b = run(NEW);
      expect(b, `scénario ${k}`).toEqual(a);
      expect((a.at(-1) as any)?.club?.name, 'la partie est créée').toBeTruthy();
    });
  });
});
