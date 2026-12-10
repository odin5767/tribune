// Jonction entre l'interface (ui.js, visuals.js) et le portage TypeScript (T, assemblé par scripts/bundle.mjs).
// L'interface appelle toujours les anciens noms, sans paramètre d'état (advance(), log(t)…) : ici, chacun appelle
// la fonction du portage avec l'état G. L'ancienne logique (core.js, engine.js, sim.js, season.js, events.js) a été
// retirée ; ses résultats restent la référence des tests (empreintes, tests/unit/gold.ts). Ici restent : l'état de l'interface, la sauvegarde,
// quelques aides d'affichage et la lecture du fichier CSV de vrais joueurs (copiés de core.js et season.js).

// --- Aides d'affichage et état de l'interface (core.js) ---
const $=s=>document.querySelector(s);
const fmtD=t=>new Date(t).toLocaleDateString('fr-FR',{weekday:'short',day:'numeric',month:'long',year:'numeric'});
const LINES=Object.fromEntries(Object.entries(FS).map(([f,rows])=>[f,rows.map(r=>r.length)]));
// --- Stockage : IndexedDB (pas de limite de 5 Mo comme localStorage), repli sur localStorage s'il est indisponible ---
// Tout est lu en mémoire au démarrage (storeInit) : l'interface lit les sauvegardes sans attendre ; chaque écriture
// part en arrière-plan. Au premier lancement, les parties de localStorage sont recopiées (elles y restent en secours).
const KV={},KEYS=['tribune-slot-1','tribune-slot-2','tribune-slot-3','tribune-v3','tribune-cur','tribune-db'];
let IDB=null;
const kvGet=k=>KV[k]??null;
const storeErr=()=>{saveErr='Sauvegarde impossible : stockage du navigateur plein ou refusé. Exporte ta partie depuis l’écran Sauvegardes.';if(typeof render==='function')render()};
function kvSet(k,v){
 if(v==null)delete KV[k];else KV[k]=String(v);
 if(IDB){try{const tx=IDB.transaction('kv','readwrite'),st=tx.objectStore('kv');if(v==null)st.delete(k);else st.put(String(v),k);tx.onabort=tx.onerror=storeErr}catch(e){storeErr()}return}
 try{if(v==null)localStorage.removeItem(k);else localStorage.setItem(k,String(v))}catch(e){if(v!=null)storeErr()}}
function storeInit(){return new Promise(done=>{
 const fromLS=()=>{try{for(const k of KEYS){const v=localStorage.getItem(k);if(v!=null)KV[k]=v}}catch(e){}};
 const ready=()=>{try{DB=JSON.parse(kvGet('tribune-db')||'null')}catch(e){DB=null}SLOT=+kvGet('tribune-cur')||1;done()};
 let req;try{req=indexedDB.open('tribune',1)}catch(e){fromLS();return ready()}
 req.onupgradeneeded=()=>req.result.createObjectStore('kv');
 req.onerror=req.onblocked=()=>{fromLS();ready()};
 req.onsuccess=()=>{const db=req.result,tx=db.transaction('kv','readonly'),st=tx.objectStore('kv'),ks=st.getAllKeys(),vs=st.getAll();
  tx.oncomplete=()=>{ks.result.forEach((k,i)=>{KV[k]=vs.result[i]});IDB=db;db.onversionchange=()=>{db.close();IDB=null};
   if(!KV['tribune-idb']){fromLS();for(const k of KEYS)if(KV[k]!=null)kvSet(k,KV[k]);kvSet('tribune-idb','1')}
   ready()};
  tx.onerror=()=>{fromLS();ready()}}})}
let DB=null;
let LEV=null,live=null,srch={pos:'all',amin:16,amax:40,rmin:0,pmax:0,fin:false,nat:'',div:'all',sort:'r',dir:-1,page:0},cmp=[],cmpOpen=false,clubSheet=null,delAsk=0,expTxt='';
const liveQ=T.liveQ;
let G=null,tab='bureau',flt='all',mflt='all',ltab=null,sheet=null,neg=null,alertMsg='',setup={p:0,c:0,name:'FC Valcourt',city:'Valcourt',use:true,cr:{sh:0,pat:1,sym:0,jp:1},motto:''};
let SLOT=1;
const slotKey=n=>'tribune-slot-'+n;
let saveErr='';const save=()=>{saveErr='';G.saved=Date.now();kvSet(slotKey(SLOT),JSON.stringify(G));kvSet('tribune-cur',SLOT)};
const readSlot=n=>{try{let s=kvGet(slotKey(n));if(!s&&n===1){s=kvGet('tribune-v3');}return s?migrate(JSON.parse(s)):null}catch(e){return null}};
// partie active : complétée avant son premier affichage (T.completer), jamais par l'affichage
const load=()=>{const g=readSlot(SLOT);return g&&T.completer(g)};
const rn=p=>ROLES[rl(p)][1];
const roleTxt=p=>rl(p)+(p.r2?' / '+p.r2:'');
const moy=p=>p.mj?(p.nt/p.mj).toFixed(1).replace('.',','):'—';

// --- Fonctions pures du portage, sous leur ancien nom ---
const {R,RI,cl,esc,money,CH,SEAT,EXT,rl,fit,attrs,val,intl,styleFit,fitPct,chooseForm,rr,genCoach,relLbl,kidRange,play,pens,rec,intLbl,short,migrate}=T;

// --- Fonctions qui lisent ou modifient la partie : l'ancien nom appelle le portage avec G ---
const withG=f=>(...a)=>f(G,...a);
const spB2B=withG(T.spB2B),
 spTotal=withG(T.spTotal),
 spInit=withG(T.spInit),
 eqShare=withG(T.eqShare),
 lv=withG(T.lv),
 costOf=withG(T.costOf),
 licOK=withG(T.licOK),
 rent=withG(T.rent),
 infUpkeep=withG(T.infUpkeep),
 infInit=withG(T.infInit),
 projLabel=withG(T.projLabel),
 dm=withG(T.dm),
 sq2=withG(T.sq2),
 log=withG(T.log),
 S=withG(T.S),
 win=withG(T.win),
 clubName=withG(T.clubName),
 own=withG(T.own),
 xi=withG(T.xi),
 xiIds=withG(T.xiIds),
 xiAvg=withG(T.xiAvg),
 formB=withG(T.formB),
 str=withG(T.str),
 top=withG(T.top),
 setForm=withG(T.setForm),
 cSty=withG(T.cSty),
 findP=withG(T.findP),
 npcInit=withG(T.npcInit),
 rel=withG(T.rel),
 nm=withG(T.nm),
 leaveClub=withG(T.leaveClub),
 signKid=withG(T.signKid),
 acadCap=withG(T.acadCap),
 table=withG(T.table),
 cupMine=withG(T.cupMine),
 euMine=withG(T.euMine),
 nextOpp=withG(T.nextOpp),
 grosMatch=withG(T.grosMatch),
 seed=withG(T.seed),
 poMatches=withG(T.poMatches),
 n2Season=withG(T.n2Season),
 playerWages=withG(T.playerWages),
 medSal=withG(T.medSal),
 scoutSal=withG(T.scoutSal),
 acadCost=withG(T.acadCost),
 wageBill=withG(T.wageBill),
 genScout=withG(T.genScout),
 // affichage : l'intérêt d'un joueur se calcule sans rien écrire dans la partie (garder = false)
 interest=(p,cid)=>T.interest(G,p,cid,false),
 askFee=withG(T.askFee),
 demand=withG(T.demand),
 loanOut=withG(T.loanOut),
 loanedOut=withG(T.loanedOut),
 genEvents=withG(T.genEvents),
 hire=withG(T.hire);
// composition : le joueur imposé (G.forced) ne compte que pour notre club
const bestXI=(sq,f,me)=>T.bestXI(sq,f,me,me&&G?G.forced??null:null);
// dossiers du président : mêmes champs qu'avant (from est lu comme une propriété)
const E=Object.fromEntries(Object.entries(T.E).map(([k,d])=>[k,{w:d.w,t:d.t,get from(){return d.from(G)},mk:d.mk&&(()=>d.mk(G)),x:c=>d.x(G,c),ch:c=>d.ch(G,c)}]));
// négociations : la négociation en cours reste dans la variable neg de l'interface
// négociation ouverte par un dossier du président (les boutons passent par A.ouvrirNegociation)
const startNeg=(cid,id,disc)=>{neg=T.ouvrirNegociation(G,cid,id,neg,disc)};
// anciens noms, pour les tests d'équivalence (tests/unit/bridge.test.ts) ; les boutons passent par A.offreAuClub et A.offreAuJoueur
const negClub=f=>T.negClub(G,neg,f),negPlayer=f=>T.negPlayer(G,neg,f);
T.onNeg(startNeg);
const startSeason=()=>T.startSeason(G,DB);
// fill : T.completer pour l'interface (le bot du banc ne l'utilise pas : ses parties restent celles du portage)
function newGame(fill){if(setup.raw)buildDB();G=T.newGame(setup,DB);if(fill)fill(G);save();render()}
// « Continuer » : comme l'original, sauvegarde et affichage seulement si l'étape a eu lieu
function advance(){if(A.continuer()){save();render()}}

// --- Actions nommées (src/actions.ts) : seul chemin des boutons de l'interface pour modifier la partie ---
const withS=f=>(...a)=>f(setup,...a);
const A={choisirProfil:withS(T.choisirProfil),couleursDepart:withS(T.couleursDepart),choisirDifficulte:withS(T.choisirDifficulte),blasonDepart:withS(T.blasonDepart),nommerClub:withS(T.nommerClub),nommerVille:withS(T.nommerVille),choisirVille:withS(T.choisirVille),ligueDeLaBase:withS(T.ligueDeLaBase),utiliserLaBase:withS(T.utiliserLaBase),clubDeDepart:withS(T.clubDeDepart),choisirBlason:withG(T.choisirBlason),choisirCouleurs:withG(T.choisirCouleurs),changerDevise:withG(T.changerDevise),matchsEnDirect:withG(T.matchsEnDirect),fixerPrix:withG(T.fixerPrix),finirTuto:withG(T.finirTuto),fermerCelebration:withG(T.fermerCelebration),rendreHommage:withG(T.rendreHommage),signerSponsor:withG(T.signerSponsor),mettreEnConcurrence:withG(T.mettreEnConcurrence),repondreDossier:withG(T.repondreDossier),dossierSuivant:withG(T.dossierSuivant),annoncerObjectif:withG(T.annoncerObjectif),lancerAbonnements:withG(T.lancerAbonnements),saisonNationale2:withG(T.saisonNationale2),faireAppel:withG(T.faireAppel),proposerEntraineurs:withG(T.proposerEntraineurs),preterJoueur:withG(T.preterJoueur),libererJoueur:withG(T.libererJoueur),imposerJoueur:withG(T.imposerJoueur),listeTransferts:withG(T.listeTransferts),proposerRecruteurs:withG(T.proposerRecruteurs),embaucherRecruteur:withG(T.embaucherRecruteur),renvoyerRecruteur:withG(T.renvoyerRecruteur),envoyerRecruteur:withG(T.envoyerRecruteur),retirerRapport:withG(T.retirerRapport),signerJeune:withG(T.signerJeune),libererJeune:withG(T.libererJeune),ameliorerMedical:withG(T.ameliorerMedical),envoyerSpecialiste:withG(T.envoyerSpecialiste),emprunter:withG(T.emprunter),rembourser:withG(T.rembourser),augmenterCapital:withG(T.augmenterCapital),lancerChantier:withG(T.lancerChantier),agrandirTribune:withG(T.agrandirTribune),couvrirTribune:withG(T.couvrirTribune),racheterStade:withG(T.racheterStade),
 nouvelleSaison:()=>T.nouvelleSaison(G,DB),
 continuer:()=>T.continuer(G,DB),engagerEntraineur:withG(T.engagerEntraineur),donnerConsigne:withG(T.donnerConsigne),
 ouvrirNegociation:(cid,id)=>{neg=T.ouvrirNegociation(G,cid,id,neg)},offreAuClub:f=>T.offreAuClub(G,neg,f),offreAuJoueur:f=>T.offreAuJoueur(G,neg,f),
 negocierRapport:i=>{neg=T.negocierRapport(G,i,neg)},dureeContrat:y=>T.dureeContrat(neg,y),paiementEchelonne:on=>T.paiementEchelonne(neg,on),clauseContrat:(k,v)=>T.clauseContrat(neg,k,v)};

// --- Base de vrais joueurs : lecture du fichier CSV (season.js) ---
function buildDB(){const M=[setup.m0,setup.m1,setup.m2].filter(Boolean),keep=setup.raw.filter(x=>M.includes(x[2])),oth=setup.raw.filter(x=>!M.includes(x[2])&&x[5]>=48&&x[5]<=84).sort(()=>Math.random()-.5).slice(0,2500);
 DB={map:{0:setup.m0||'',1:setup.m1||'',2:setup.m2||''},pl:[...keep,...oth].map((x,i)=>{x=[...x];x[9]=i;return x})};
 kvSet('tribune-db',JSON.stringify(DB));setup.raw=null}
const col=(o,...ns)=>{for(const n of ns){const v=o[n];if(v!==undefined&&v!==null&&v!=='')return v}return ''};
const mapPos=v=>{const t=(String(v).split(/[,\s/]+/).filter(Boolean)[0]||'').toUpperCase();if(/^(GK|G|GB|GOALKEEPER|GARDIEN)$/.test(t))return 'G';if(/^(CB|LB|RB|LWB|RWB|SW|D|DC|DG|DD|DEF|DEFENDER|DÉFENSEUR)$/.test(t))return 'D';if(/^(ST|CF|LW|RW|LF|RF|A|ATT|BU|AT|FORWARD|ATTACKER|ATTAQUANT)$/.test(t))return 'A';return 'M'};
function loadPapa(){return window.Papa?Promise.resolve():new Promise((ok,ko)=>{const sc=document.createElement('script');sc.src='https://cdnjs.cloudflare.com/ajax/libs/PapaParse/5.4.1/papaparse.min.js';sc.onload=ok;sc.onerror=ko;document.head.appendChild(sc)})}
function importCSV(file){const st=t=>{setup.st=t;render()};st('Préparation de la lecture…');
 loadPapa().then(()=>{const rows=new Map();let maxV=-1,n=0;
  Papa.parse(file,{header:true,skipEmptyLines:true,transformHeader:h=>h.trim().toLowerCase(),
   step:r=>{const o=r.data;n++;if(n%3000===0)st(`Lecture… ${Math.round(r.meta.cursor/file.size*100)} % (${n.toLocaleString('fr-FR')} lignes)`);
    const nm=col(o,'short_name','name','known_as','long_name','player','joueur'),ovr=+col(o,'overall','ovr','rating','note');if(!nm||!ovr)return;
    const v=+col(o,'fifa_version')||0,u=+col(o,'fifa_update')||0,club=String(col(o,'club_name','club','team','équipe')),id=String(col(o,'player_id','sofifa_id','id')||(nm+'|'+club));
    if(v>maxV)maxV=v;const prev=rows.get(id);if(prev&&(prev.v>v||(prev.v===v&&prev.u>=u)))return;
    const praw=String(col(o,'player_positions','positions','position','best_position','poste')||''),pos=mapPos(praw);
    const ks=pos==='G'?[['goalkeeping_diving','gk diving','diving'],['goalkeeping_handling','gk handling','handling'],['goalkeeping_kicking','gk kicking','kicking'],['goalkeeping_positioning','gk positioning','positioning'],['goalkeeping_reflexes','gk reflexes','reflexes'],['goalkeeping_speed','pace','pac']]:[['pace','pac'],['shooting','sho'],['passing','pas'],['dribbling','dri'],['defending','def'],['physic','physical','phy']];
    let a=ks.map(k=>+col(o,...k));if(a.some(x=>!x))a=null;const ag=+col(o,'age')||RI(20,30);
    rows.set(id,{v,u,x:[String(nm).slice(0,30),club.slice(0,40),String(col(o,'league_name','league','championnat')).slice(0,40),pos,ag,Math.round(ovr),Math.round(+col(o,'potential','pot','potentiel')||(ag<24?ovr+RI(2,10):ovr)),String(col(o,'nationality_name','nationality','nation','nationalité')).slice(0,30),a,+col(o,'value_eur','value','valeur')||0,+col(o,'wage_eur','wage','salaire')||0,praw.slice(0,20)]})},
   complete:()=>{const all=[...rows.values()].filter(r=>maxV<=0||r.v===maxV).map((r,i)=>[...r.x.slice(0,9),i,r.x[9],r.x[10],r.x[11]]);
    if(!all.length){st('Aucun joueur reconnu. Il faut au moins des colonnes nom, club, championnat, poste, âge et note (overall).');return}
    const by={};all.forEach(x=>{const b=by[x[2]]=by[x[2]]||[0,0];b[0]++;b[1]+=x[5]});
    setup.leagues=Object.entries(by).filter(([l,b])=>l&&b[0]>=60).map(([l,b])=>[l,b[0],Math.round(b[1]/b[0])]).sort((a,b)=>b[2]-a[2]);
    const g=re=>(setup.leagues.find(([l])=>re.test(l))||[''])[0];
    setup.m2=g(/ligue 1/i);setup.m1=g(/ligue 2/i);setup.m0=g(/ligue 3|national/i);setup.raw=all;setup.use=true;setup.rc='';
    setup.st=`${all.length.toLocaleString('fr-FR')} joueurs chargés, ${setup.leagues.length} championnats.`;render()},
   error:()=>st('Impossible de lire ce fichier.')})}).catch(()=>st('Le lecteur CSV n’a pas pu être chargé (connexion ?).'))}
