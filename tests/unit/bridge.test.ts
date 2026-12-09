import { describe, expect, it } from 'vitest';
import { plain } from '../legacy.ts';
import { srng } from '../../src/util/random.ts';
import { val } from '../../src/world/players.ts';
import type { DbRow } from '../../src/world/market.ts';
import { loadBuilt, loadGame } from '../../scripts/legacy-vm.ts';

// Le jeu assemblé pour le navigateur (portage TypeScript + src/legacy/bridge.js) contre l'original (src/legacy) :
// mêmes appels, sous les anciens noms, avec la même graine → même résultat et même partie.
const EV = 'globalThis.__ev=s=>{try{return JSON.parse(JSON.stringify(eval(s))??null)}catch(e){return "ERREUR "+e.message}};';
const OLD = loadGame(['__ev'], EV), NEW = loadBuilt(['__ev'], EV);
type Game = typeof OLD;

const strip = (g: any) => { const h = plain(g); if (h) delete h.saved; return h; };

/** Des parties réelles de l'original, photographiées tous les `every` clics */
function photos(seed: number, n: number, every: number): any[] {
  OLD.setRandom(srng(seed)); OLD.setG(null);
  const out: any[] = [];
  for (let i = 0; i < n; i++) {
    if (OLD.L.botStep() === 'over') OLD.setG(null);
    if (i % every === every - 1 && OLD.getG()) out.push(strip(OLD.getG()));
  }
  return out;
}
const PHOTOS = [...photos(201, 900, 45), ...photos(202, 900, 45)];

/** Base de vrais joueurs fabriquée (130 clubs français et étrangers), comme si le fichier CSV avait été lu */
function fakeDb(g: any): string {
  const LG = ['National', 'Ligue 2', 'Ligue 1', 'LaLiga'], all = Object.values(g.clubs).flatMap((c: any) => c.sq) as any[], pl: DbRow[] = [];
  for (let c = 0; c < 130; c++) for (let j = 0; j < 12 + c * 5 % 15; j++) {
    const p = all[(c * 31 + j * 7) % all.length], k = c * 40 + j;
    pl.push([p.n, 'Vrai club ' + c, LG[c % 4], p.pos, p.age, p.r, k % 7 ? p.pot : null, k % 3 ? 'France' : 'Belgique', k % 2 ? p.o.map((v: number) => v + p.r) : null, k,
      k % 4 ? val(p) : 0, k % 5 ? Math.round(p.w / 52) : 0, ['CB', 'ST', 'GK', null][k % 4]] as DbRow);
  }
  return JSON.stringify({ pl, map: ['National', 'Ligue 2', 'Ligue 1'] });
}
const DBJ = fakeDb(PHOTOS[0]);

/** Appels faits par l'interface (boutons, écrans), pas par le bot */
const CALLS = [
  'spB2B()', 'spTotal()', 'eqShare()', "lv('mus')", "costOf('ext')", 'licOK(G.div)', 'rent()', 'infUpkeep()', 'dm()', 'sq2()',
  'win()', 'clubName(G.L[G.div][1])', 'xi().map(x=>x.p&&x.p.id)', 'xiAvg()', 'formB()', 'str()', 'top(3).map(p=>p.id)', 'cSty()',
  'table(G.div).map(t=>t.id)', 'nextOpp()', 'playerWages()', 'medSal()', 'scoutSal()', 'acadCost()', 'wageBill()', 'acadCap()',
  'loanedOut().map(x=>x.p.id)', 'genScout()', // interest : version d’affichage, elle ne garde pas l’ambition tirée (p.amb), l’original si : on la fixe avant
  '(()=>{const p=G.sq[0];if(p.amb==null)p.amb=9;return interest(p,"ME")})()', 'demand(G.sq[3],"ME")',
  'G.proj.map(projLabel)', 'G.acad.map(kidRange)', 'seed(G.L[0][0],G.L[0][1])', 'poMatches(0)', 'poMatches(3)',
  '(()=>{const e=G.cal[G.ci];return e&&[cupMine(e),!!euMine(e)]})()', // (euMine : null dans l’original, false dans le portage)
  'bestXI(G.sq,G.coach.f,true).map(x=>x.p&&x.p.id)',
  '(()=>{G.forced=G.sq[5].id;return bestXI(G.sq,G.coach.f,true).map(x=>x.p&&x.p.id)})()',
  'bestXI(G.clubs[G.L[G.div][2]].sq,"4-3-3",false).map(x=>x.p&&x.p.id)',
  // négociations : achat, contre-offre, prolongation, joueur libre
  '(()=>{const c=G.L[G.div].find(x=>x!=="ME"),p=G.clubs[c].sq[1];startNeg(c,p.id);negClub(1.2);if(neg&&neg.stage==="player"){negPlayer(1.15);negPlayer(1.15)}return neg})()',
  '(()=>{const c=G.L[Math.max(0,G.div-1)].find(x=>x!=="ME"),p=G.clubs[c].sq[0];startNeg(c,p.id,.9);negClub(.8);negClub(.9);negClub(1);return neg})()',
  '(()=>{startNeg("ME",G.sq[0].id);negPlayer(.9);negPlayer(1);return neg})()',
  '(()=>{const x=G.short[0];if(!x)return null;startNeg(x.cid,x.p.id,x.disc);negClub(1);negPlayer(1.15);return neg})()',
  // dossiers : affichage et choix
  // (dossiers de l'original : ceux ajoutés depuis, NOUVEAUX_DOSSIERS de dossiers.ts, ont leurs propres tests)
  'Object.keys(E).filter(k=>!["offreIA"].includes(k)).map(k=>[k,E[k].t])',
  '(()=>{genEvents();return G.pending.map(e=>{const d=E[e.id];return [e.id,d.from,d.x(e.c),d.ch(e.c).map(c=>c.l)]})})()',
  '(()=>{genEvents();const e=G.pending[0];if(!e)return null;const c=E[e.id].ch(e.c);e.out=c[c.length-1].f(e.c)||"";act();return e.out})()',
  // entraîneur, effectif, académie, personnages, stade
  '(()=>{G.cands=[0,1,2].map(()=>genCoach(G.div));hire(1);return G.coach})()',
  '(()=>{const p=G.sq[G.sq.length-1];leaveClub(p,"test");return G.sq.length})()',
  '(()=>{loanOut(G.sq[G.sq.length-2]);return G.sq.map(p=>p.lo)})()',
  '(()=>{if(G.acad[0])signKid(G.acad[0]);return G.sq.length})()',
  '(()=>{npcInit();rel("maire",-12,"test");return [nm("maire"),relLbl(G.npc.maire.v)]})()',
  '(()=>{setForm();return G.coach.f})()',
  '(()=>{delete G.inf;infInit();spInit();return [G.inf,G.spons]})()',
  '(()=>{own(G.sq[0]);return G.sq[0]})()',
  'migrate(JSON.parse(JSON.stringify(G)))',
  // boutons de la boucle : Continuer, nouvelle saison, National 2, nouvelle partie
  '(()=>{G.pending=[];G.modal=null;advance();advance();return G.ci})()',
  '(()=>{if(!G.modal||G.modal.k!=="season")return null;startSeason();return G.season})()',
  '(()=>{if(!G.modal||G.modal.k!=="n2")return null;n2Season();return G.div})()',
  '(()=>{setup.name="AS Test";setup.p=2;setup.c=3;newGame();return G.club})()',
  // avec la base de vrais joueurs : nouvelle partie avec un vrai club, mercato d'hiver, nouvelle saison
  `(()=>{DB=${DBJ};setup.use=true;setup.rc="Vrai club 6";newGame();return G.club})()`,
  `(()=>{DB=${DBJ};setup.use=true;setup.rc="";newGame();return G.L})()`,
  `(()=>{DB=${DBJ};G.useDb=true;G.pending=[];G.modal=null;for(let i=0;i<4;i++){G.pending=[];advance()}return G.market})()`,
  `(()=>{DB=${DBJ};G.useDb=true;startSeason();return [G.season,G.market]})()`,
];

function compare(g: any, seed: number, call: string): void {
  const run = (x: Game) => { x.setG(plain(g)); x.setRandom(srng(seed)); const r = x.L.__ev(call); return [r, strip(x.getG())]; };
  const a = run(OLD), b = run(NEW);
  expect(b, call).toEqual(a);
}

describe('Jeu assemblé (portage + bridge.js) : identique à l’original', { timeout: 400_000 }, () => {
  it(`assez de situations réelles (${PHOTOS.length})`, () => {
    expect(PHOTOS.length).toBeGreaterThanOrEqual(30);
  });

  it('chaque appel de l’interface donne le même résultat et la même partie', () => {
    let k = 0;
    for (const call of CALLS) PHOTOS.forEach((g, i) => { if ((i + k++) % 3 === 0) compare(g, 500 + i, call); });
    for (const x of [OLD, NEW]) x.L.__ev('(DB=null,setup.rc="",setup.name="FC Valcourt",setup.p=0,setup.c=0,0)');
  });

  it('parties complètes jouées par le bot (scripts/bot.js) : identiques clic par clic', () => {
    for (const seed of [11, 12]) {
      OLD.setG(null); NEW.setG(null); OLD.setRandom(srng(seed)); NEW.setRandom(srng(seed));
      for (let i = 0; i < 1500; i++) {
        const x = OLD.L.botStep(), y = NEW.L.botStep();
        expect(y, `clic ${i}`).toBe(x);
        if (x === 'over') { OLD.setG(null); NEW.setG(null); }
        if (i % 50 === 49) expect(strip(NEW.getG()), `clic ${i}`).toEqual(strip(OLD.getG()));
      }
    }
  });
});

describe('Classement entre deux saisons (règle)', { timeout: 300_000 }, () => {
  it('chaque club du classement a un nom, même s’il vient de quitter le monde (relégué en National 2)', () => {
    for (const x of [OLD, NEW]) {
      x.setRandom(srng(5)); x.setG(null);
      let between = 0, gone = 0;
      for (let i = 0; i < 4000; i++) {
        if (x.L.botStep() === 'over') { x.setG(null); continue; }
        const G = x.getG();
        if (!G || !G.tab) continue;
        const ids: string[] = x.L.__ev('[0,1,2].flatMap(d=>table(d).map(t=>t.id))');
        for (const id of ids) expect(id === 'ME' || !!G.clubs[id] || !!(G.gone && G.gone[id]), `${id} sans nom`).toBe(true);
        if (G.modal && (G.modal.k === 'season' || G.modal.k === 'n2')) { between++; gone += Object.keys(G.gone || {}).length; }
        else if (!G.modal) expect(G.gone, 'G.gone effacé au début de la saison').toBeUndefined();
      }
      expect(between).toBeGreaterThan(20);
      expect(gone).toBeGreaterThan(20);
    }
  });
});
