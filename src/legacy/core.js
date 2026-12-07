const $=s=>document.querySelector(s);
const R=(a,b)=>a+Math.random()*(b-a),RI=(a,b)=>Math.floor(R(a,b+1)),pick=a=>a[Math.floor(Math.random()*a.length)];
const cl=(x,a=0,b=100)=>Math.max(a,Math.min(b,x));
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=n=>{const s=n<0?'−':'';n=Math.abs(n);return s+(n>=1e6?(n/1e6).toFixed(2).replace('.',',')+' M€':Math.round(n/1e3)+' k€')};
const uid=()=>Math.random().toString(36).slice(2,9);
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const KEY='tribune-v3',CH=1.42;
const fmtD=t=>new Date(t).toLocaleDateString('fr-FR',{weekday:'short',day:'numeric',month:'long',year:'numeric'});
const fmtDs=t=>new Date(t).toLocaleDateString('fr-FR',{day:'numeric',month:'short'});

/* ---------- Référentiel ---------- */
// Les tableaux de données (DIV, FS, STYL, noms, sponsors…) sont dans data/*.json,
// assemblés avant ce fichier par scripts/build.mjs (voir scripts/data.mjs).
const FORM=Object.fromEntries(Object.entries(FS).map(([f,rows])=>[f,rows.flat().reduce((a,r)=>(a[ROLES[r][0]]++,a),{G:0,D:0,M:0,A:0})]));
const LINES=Object.fromEntries(Object.entries(FS).map(([f,rows])=>[f,rows.map(r=>r.length)]));
const INF={
 trib:{t:'Nouvelle tribune',get d(){return '+'+(G?DIV[G.div].seats:1500).toLocaleString('fr-FR')+' places'},c:()=>[3e6,6e6,15e6][G.div],w:20,ok:()=>true},
 loge:{t:'Loges VIP',d:'Recettes VIP à chaque match à domicile',c:()=>Math.round(1.5e6*sq2()*(G.loges+1)/1e3)*1e3,w:12,ok:()=>G.loges<3},
 form:{t:'Centre de formation',d:'Plus de jeunes chaque été, au meilleur potentiel',c:()=>[1e6,2.5e6,5e6][G.form],w:16,ok:()=>G.form<3},
 train:{t:"Centre d'entraînement",d:'Récupération, progression des jeunes, moins de blessures',c:()=>[1.2e6,3e6,6e6][G.train],w:14,ok:()=>G.train<3}
};
function spBase(){const d=DIV[G.div];return (1+.04*lv('ecl')+.02*lv('ecr'))*d.sp*(.6+G.media/125)*[1.15,1,.88][G.diff??1]*(G.eu?1.25:1)*(.85+G.supp/330)}
function spOffer(k){const base=spBase()*SLOTS[k].s,risky=k!=='equip'&&k!=='naming'&&Math.random()<.2;const o={id:uid(),b:k==='equip'?pick(EQ):risky?pick(RISKY):pick(BR),a:Math.round(base*R(.75,1.15)*(risky?1.4:1)/1e3)*1e3,y:RI(1,3),risky};
 const r=Math.random();if(k==='equip')o.share=Math.round(R(.1,.3)*100)/100;else if(r<.35)o.bon={t:'win',v:Math.round(base*.012/1e2)*1e2};else if(r<.6&&G.div<2)o.bon={t:'up',v:Math.round(base*.5/1e3)*1e3};
 if(k==='naming'&&G.div===0&&G.cap<8000)o.a=Math.round(o.a*.5/1e3)*1e3;if(k==='naming'&&G.inf&&G.inf.own)o.a=Math.round(o.a*1.2/1e3)*1e3;return o}
const spB2B=()=>Math.round(DIV[G.div].sp*.12*(.5+G.media/100)*(1+G.loges*.25)/1e3)*1e3;
function spTotal(){return Object.values(G.spons.c).reduce((a,c)=>a+(c?c.a:0),0)+spB2B()}
function spOffers(){Object.keys(SLOTS).forEach(k=>{G.spons.off[k]=G.spons.c[k]?[]:[0,1,2].map(()=>spOffer(k))})}
function spInit(){G.spons={c:{},off:{},comp:{}};Object.keys(SLOTS).forEach(k=>{if(k==='naming')G.spons.c[k]=null;else{const o=spOffer(k);o.risky=false;if(BR.indexOf(o.b)<0&&k!=='equip')o.b=pick(BR);G.spons.c[k]=o}});spOffers();G.sponsor=spTotal()}
function spSeason(){const ended=[];Object.keys(SLOTS).forEach(k=>{const c=G.spons.c[k];if(c){c.y--;if(c.risky)G.media=cl(G.media-2);if(c.y<=0){ended.push(`${SLOTS[k].n.toLowerCase()} (${c.b})`);G.spons.c[k]=null}}});G.spons.comp={};spOffers();G.sponsor=spTotal();if(ended.length)log(`Fin de contrat sponsor : ${ended.join(', ')}. De nouvelles offres t’attendent.`)}
const eqShare=()=>G.spons&&G.spons.c.equip?G.spons.c.equip.share||0:0;
const SEAT=3500,EXT=1000;
const lv=k=>k==='loge'?G.loges:k==='train'?G.train:k==='form'?G.form:(G.inf&&G.inf.lvl[k])||0;
const costOf=k=>k==='loge'?Math.round(1.5e6*sq2()*(G.loges+1)/1e3)*1e3:ITEMS[k].c[lv(k)];
const covN=()=>G.inf?Object.values(G.inf.st).filter(s=>s.cov).length:1;
const licOK=d=>{const L=LIC[d];return G.cap>=L.cap&&lv('ecl')>=L.ecl&&lv('pel')>=L.pel};
const rent=()=>G.inf&&!G.inf.own?G.cap*15*(G.inf.rentMul||1):0;
function infUpkeep(){let u=G.cap*8+rent()+(G.form+G.train)*102e3;Object.keys(ITEMS).forEach(k=>{if(ITEMS[k].c)for(let i=0;i<lv(k)&&i<ITEMS[k].c.length;i++)u+=ITEMS[k].c[i]*.02});return u}
function infInit(){const c=G.cap;G.inf={own:false,lvl:{pel:G.div>=2?1:0,ecl:G.div>0?1:0,ecr:0,buv:0,bou:0,sec:0,mus:0,vid:0,int:0},st:{O:{n:'Tribune d’honneur',cap:Math.round(c*.3),cov:1},E:{n:'Tribune Est',cap:Math.round(c*.3),cov:0},N:{n:'Virage Nord',cap:Math.round(c*.2),cov:0},S:{n:'Virage Sud',cap:0,cov:0}}};G.inf.st.S.cap=c-G.inf.st.O.cap-G.inf.st.E.cap-G.inf.st.N.cap}
const capSum=()=>Object.values(G.inf.st).reduce((a,s)=>a+s.cap,0);
const projLabel=p=>p.k==='ext'?`Agrandissement : ${G.inf.st[p.st].n} (+${p.seats.toLocaleString('fr-FR')} places)`:p.k==='cov'?`Toit : ${G.inf.st[p.st].n}`:`${ITEMS[p.k].t} : ${ITEMS[p.k].lv[lv(p.k)+1]||''}`;
function applyProj(p){const lbl=projLabel(p);if(p.k==='ext'){G.inf.st[p.st].cap+=p.seats;G.cap=capSum()}else if(p.k==='cov')G.inf.st[p.st].cov=1;else if(p.k==='loge')G.loges++;else if(p.k==='train')G.train++;else if(p.k==='form')G.form++;else G.inf.lvl[p.k]++;log(`Inauguration — ${lbl}. Ruban coupé, discours trop long.`);G.media=cl(G.media+3)}
let DB=null;try{DB=JSON.parse(localStorage.getItem('tribune-db')||'null')}catch(e){}
let liveQ=[],LEV=null,live=null,srch={pos:'all',amin:16,amax:40,rmin:0,pmax:0,fin:false,nat:'',div:'all',sort:'r',dir:-1,page:0},cmp=[],cmpOpen=false,clubSheet=null,delAsk=0,expTxt='';
let G=null,tab='bureau',flt='all',mflt='all',ltab=null,sheet=null,neg=null,alertMsg='',setup={p:0,c:0,name:'FC Valcourt',city:'Valcourt',use:true,cr:{sh:0,pat:1,sym:0,jp:1},motto:''};
let SLOT=1;try{SLOT=+localStorage.getItem('tribune-cur')||1}catch(e){}
const slotKey=n=>'tribune-slot-'+n;
let saveErr='';const save=()=>{try{G.saved=Date.now();localStorage.setItem(slotKey(SLOT),JSON.stringify(G));localStorage.setItem('tribune-cur',SLOT);saveErr=''}catch(e){saveErr='Sauvegarde impossible : stockage du navigateur plein. Exporte ta partie depuis l’écran Sauvegardes.'}};
function migrate(g){if(!g)return null;g.v=g.v||3;if(g.v<4){g.opt=g.opt||{live:true};g.fin=g.fin||[];g.sea=g.sea||{rev:0,exp:0,tin:0,tout:0,att:[],cash:[g.cash]};g.diff=g.diff??1;g.tuto=g.tuto||2;g.v=4}
 /* sauvegardes d'avant les styles de jeu : style de l'entraîneur choisi au chargement (avant : au premier affichage, par cSty) */
 if(g.coach&&!g.coach.sty){const o=G;G=g;setForm();G=o}
 /* sauvegardes d'avant les postes détaillés : poste de chaque joueur fixé au chargement (avant : au premier affichage) */
 for(const p of [...(g.sq||[]),...Object.values(g.clubs||{}).flatMap(c=>c.sq||[]),...(g.free||[]),...(g.abroad||[])])if(p&&p.pos)rl(p);return g}
const readSlot=n=>{try{let s=localStorage.getItem(slotKey(n));if(!s&&n===1){s=localStorage.getItem('tribune-v3');}return s?migrate(JSON.parse(s)):null}catch(e){return null}};
const load=()=>readSlot(SLOT);
const dm=()=>DIV[G.div].dm,sq2=()=>Math.sqrt(dm());
const pname=()=>pick(FN)+' '+pick(LN);
const short=n=>n.split(' ').slice(1).join(' ')||n;
const log=t=>{G.log.unshift(`${G.cal&&G.cal[G.ci]?fmtDs(G.cal[Math.min(G.ci,G.cal.length-1)].d):'Été'} — ${t}`);G.log.length=Math.min(G.log.length,80)};
const S=id=>G.sq.find(p=>p.id===id);
const curD=()=>G.cal[Math.min(G.ci,G.cal.length-1)].d;
const win=()=>{if(!G.cal)return true;const d=new Date(curD()),m=d.getMonth(),day=d.getDate();return (m===7)||(m===8&&day<=1)||(m===0)||(m===1&&day<=2)};
const clubName=id=>id==='ME'?G.club.name:G.clubs[id]?G.clubs[id].n:G.gone&&G.gone[id]?G.gone[id].n:id;

/* ---------- Joueurs ---------- */
function pickRole(pos){let q=Math.random();for(const [r,w] of RO_MIX[pos]){q-=w;if(q<=0)return r}return RO_MIX[pos][0][0]}
function rl(p){if(!p.ro||!ROLES[p.ro]||ROLES[p.ro][0]!==p.pos){if(p.pos==='G')p.ro='GB';else{const o=p.o||[0,0,0,0,0,0],rg=srng(hsh(String(p.id)+'ro'));let b=null,bv=-1e9;const mx=Math.max(...RO_MIX[p.pos].map(x=>x[1]));
  RO_MIX[p.pos].forEach(([r,w])=>{const t=RO_OFF[r],v=o.reduce((a,x,i)=>a+(x-AP[p.pos][i])*t[i],0)+40*Math.log(w/mx)+(rg()-.5)*30;if(v>bv){bv=v;b=r}});p.ro=b;
  if(rg()<.35){const n=Object.entries(NEAR[b]).sort((a,c)=>c[1]-a[1]);p.r2=n[rg()<.6?0:1][0]}}}return p.ro}
const rn=p=>ROLES[rl(p)][1];
function fit(p,s){const r=rl(p);if(r===s)return 1;if(p.r2===s)return .95;if(r==='GB'||s==='GB')return .15;return (NEAR[r]&&NEAR[r][s])||(ROLES[r][0]===ROLES[s][0]?.62:.45)}
const roleTxt=p=>rl(p)+(p.r2?' / '+p.r2:'');
function genOff(pos,ro){const w=AW[pos],o=AP[pos].map((x,i)=>x+R(-6,6)+(ro?RO_OFF[ro][i]:0)),ws=o.reduce((a,x,i)=>a+x*w[i],0);return o.map(x=>Math.round(x-ws))}
const akeys=p=>p.pos==='G'?AK.G:AK.O;
const attrs=p=>{if(!p.o)p.o=genOff(p.pos);return akeys(p).map((k,i)=>[k,Math.round(cl(p.r+p.o[i],10,99))])};
const atv=(p,k)=>{if(!p.o)p.o=genOff(p.pos);const i=akeys(p).indexOf(k);return i<0?p.r:Math.round(cl(p.r+p.o[i],10,99))};
const baseVal=p=>6e5*Math.pow(1.205,p.r-60)*(p.age<23?1.4:p.age>32?.4:p.age>29?.7:1)*(1+Math.max(0,p.pot-p.r)*.03);
const val=p=>p.loan?0:Math.round(baseVal(p)*(p.vm||1)/1e3)*1e3;
const wageOf=p=>Math.max(25e3,Math.round(5e4*Math.pow(baseVal(p)/1.63e5,.73)/1e3)*1e3);
const moy=p=>p.mj?(p.nt/p.mj).toFixed(1).replace('.',','):'—';
function mkP(pos,r,age,pot,nat,ro){r=Math.round(cl(r,30,95));const p={id:uid(),n:pname(),pos,r,age,pot:Math.round(cl(Math.max(r,pot),30,95)),ct:RI(1,4),nat:nat||pick(NATP)};p.pe=p.pot+RI(-3,3);p.ro=ro&&ROLES[ro][0]===pos?ro:pickRole(pos);p.o=genOff(pos,p.ro);if(pos!=='G'&&Math.random()<.35)p.r2=Object.entries(NEAR[p.ro]).sort((a,b)=>b[1]-a[1])[RI(0,1)][0];p.w=wageOf(p);return p}
function own(p){p.y1=p.y1||(G?G.year:2026);Object.assign(p,{inj:p.inj||0,g:0,mj:0,pd:0,nt:0,cj:0,cr:0,sus:0,fit:p.fit??95,mor:p.mor??62,ln:p.ln||[],sh:p.sh||[],ih:p.ih||[],h:p.h||[[G.season,p.r]],fr:0,tl:0});return p}
function genPlayer(div,pos,young){pos=pos||pick(['G','D','D','D','M','M','M','A','A']);const age=young?RI(17,20):RI(21,33);const r=LVL[div]+R(-6,6)-(young?7:0);return mkP(pos,r,age,age<24?r+RI(3,14):r)}
function genSquad(lvl,young){const out=[],SQ=[['GB',3,1],['DC',4,2],['DG',2,1],['DD',2,1],['MDC',2,1],['MC',3,2],['MOC',1,1],['MG',1,1],['MD',1,1],['BU',2,1],['AG',1,1],['AD',1,1],[pick(['BU','AG','AD','MOC']),1,0]];
 SQ.forEach(([ro,n,st])=>{for(let i=0;i<n;i++){const y=Math.random()<(young?.5:.2),age=y?RI(18,21):RI(22,33),r=lvl+R(-4,4)+(i<st?3:-3)-(y?3:0);out.push(mkP(ROLES[ro][0],r,age,age<24?r+RI(3,12)+(young?6:0):r,null,ro))}});return out}
const intl=p=>p.r>=70||(p.nat&&!/france/i.test(p.nat)&&p.r>=63);

/* ---------- Composition ---------- */
function bestXI(sq,f,me){
 const SL=(FS[f]||FS['4-4-2']).flat(),h=sq.filter(p=>!p.inj&&!p.sus&&!p.lo),L=SL.map(sl=>({sl,pos:ROLES[sl][0],p:null,fit:0,off:0,e:35})),used=new Set();
 const score=p=>p.r-(me?Math.max(0,85-(p.fit??100))/2.5:0)+(me&&G.forced===p.id?50:0),pr=[];
 h.forEach(p=>{const b=score(p),fc={};L.forEach((x,i)=>{const f=fc[x.sl]??(fc[x.sl]=fit(p,x.sl));pr.push([b-(1-f)*35,i,p])})});pr.sort((a,b)=>b[0]-a[0]);
 for(const [,i,p] of pr){if(L[i].p||used.has(p.id))continue;L[i].p=p;used.add(p.id)}
 L.forEach(x=>{const p=x.p;if(!p)return;x.fit=fit(p,x.sl);x.off=(1-x.fit)*35;x.hp=x.fit<.85;x.e=p.r-x.off+(me?(p.mor-60)/15-Math.max(0,85-p.fit)/4:0)});
 return L}
function styleRaw(L,sty,f){const S=STYL[sty];if(!S)return 0;const out=L.filter(x=>x.p&&x.sl!=='GB');if(!out.length)return 0;const base=out.reduce((a,x)=>a+x.p.r,0)/out.length;
 const sel=(k,x)=>k==='*'||(k==='W'?['DG','DD','MG','MD','AG','AD'].includes(x.sl):k.length===1?x.pos===k:x.sl===k);let t=0,w=0;
 S.k.forEach(([k,a,wt])=>{const g=out.filter(x=>sel(k,x));t+=wt*(g.length?g.reduce((s2,x)=>s2+atv(x.p,a),0)/g.length-base:-8);w+=wt});return t/w+((S.syn||{})[f]||0)*3}
const styleFit=(L,sty,f)=>cl((styleRaw(L,sty,f)-(STC[sty]||0))/5,-1,1);
const fitPct=v=>Math.round(cl(50+v*50,0,100));
const avgE=L=>L.reduce((a,x)=>a+x.e,0)/11;
function chooseForm(sq,tac,sty){const fs=Object.keys(FORM);if(tac<58)return null;let b=null,bv=-1e9;fs.forEach(f=>{const L=bestXI(sq,f,false),v=avgE(L)+(sty?styleFit(L,sty,f)*2.5:0);if(v>bv){bv=v;b=f}});return b}
function chooseSty(sq,f,tac,pref){if(tac<72)return pref;const L=bestXI(sq,f,false);let b=pref,bv=styleFit(L,pref,f)+.15;Object.keys(STYL).forEach(k=>{const v=styleFit(L,k,f);if(v>bv){bv=v;b=k}});return b}
const xi=()=>bestXI(G.sq,G.coach.f,true);
const xiIds=()=>new Set(xi().filter(x=>x.p).map(x=>x.p.id));
const xiAvg=()=>avgE(xi());
const formB=()=>{const f=G.form5.slice(-5);return f.length?f.reduce((a,k)=>a+(k==='V'?1:k==='D'?-1:0),0)*.3:0};
const str=()=>xiAvg()+(G.coach.tac-50)*.1+G.train*1.2+G.morale*.6+formB()+.6*lv('vid');
const top=n=>[...G.sq].filter(p=>!p.loan).sort((a,b)=>b.r-a.r).slice(0,n);
const worstStarter=pos=>{const l=xi().filter(x=>x.pos===pos);return l.length?Math.min(...l.map(x=>x.e)):0};
function clubStr(c){const f=FS[c.f]?c.f:(c.f='4-4-2');if(!c.sty)c.sty=pick(Object.keys(STYL));const L=bestXI(c.sq,f,false);return Math.round((avgE(L)+(c.tac-50)*.08+styleFit(L,c.sty,f)*1.5)*10)/10}

/* ---------- Monde ---------- */
const usedNames=()=>new Set([G.club.name,...Object.values(G.clubs).map(c=>c.n)]);
function newName(){const u=usedNames();for(let i=0;i<200;i++){const n=pick(PRE)+' '+pick(TOWNS);if(!u.has(n))return n}return 'FC '+uid()}
function genClub(div,name,t){const d=DIV[div];t=t??R(0,1);const lvl=d.opp[0]+t*(d.opp[1]-d.opp[0])-3+((G&&G.diff!=null?G.diff:1)-1)*2;
 const c={id:uid(),n:name||newName(),div,bud:Math.round(Math.exp(Math.log(d.bud[0])+t*(Math.log(d.bud[1])-Math.log(d.bud[0])))/1e5)*1e5,tac:RI(40,80),sq:genSquad(lvl)};
 c.sty=pick(Object.keys(STYL));c.f=chooseForm(c.sq,c.tac,c.sty)||pick(Object.keys(FORM));c.s=clubStr(c);return c}
function dbToP(x){const [n,club,lg,pos,age,r,pot,nat,at,id,ve,we,rs]=x;const p={id:'r'+id+'_'+uid().slice(0,3),rid:id,n,pos,r,age,pot:Math.max(r,pot||r),ct:RI(1,4),nat:nat||'—'};p.pe=p.pot+RI(-2,2);p.o=at?at.map(v=>v-r):genOff(pos);if(ve>0)p.vm=cl(ve/baseVal(p),.2,5);p.w=we>0?Math.max(25e3,Math.round(we*52/1e3)*1e3):wageOf(p);if(rs){const q=String(rs).split(/[,\s/]+/).map(mapRole).filter(r=>r&&ROLES[r][0]===pos);if(q[0])p.ro=q[0];if(q[1]&&q[1]!==q[0])p.r2=q[1]}return p}
function mapRole(t){t=String(t||'').toUpperCase();return ({GK:'GB',GB:'GB',CB:'DC',SW:'DC',DC:'DC',LB:'DG',LWB:'DG',DG:'DG',RB:'DD',RWB:'DD',DD:'DD',CDM:'MDC',DM:'MDC',MDC:'MDC',CM:'MC',MC:'MC',CAM:'MOC',AM:'MOC',MOC:'MOC',LM:'MG',MG:'MG',RM:'MD',MD:'MD',LW:'AG',LF:'AG',AG:'AG',RW:'AD',RF:'AD',AD:'AD',ST:'BU',CF:'BU',BU:'BU',AT:'BU'})[t]||null}
function buildWorld(rc){
 G.clubs={};G.L=[[],[],[]];G.free=[];
 for(let d=0;d<3;d++){
  const lg=G.useDb&&DB?DB.map[d]:'';let real=[];
  if(lg){const by={};DB.pl.forEach(x=>{if(x[2]===lg)(by[x[1]]=by[x[1]]||[]).push(x)});real=Object.entries(by).filter(([n,a])=>a.length>=14);if(rc)real.sort((a,b)=>(b[0]===rc)-(a[0]===rc));real=real.filter(([n])=>!(n===rc&&d===G.div)).slice(0,d===G.div?17:18)}
  real.forEach(([n,a])=>{if(n===rc&&d===G.div)return;const c={id:uid(),n,div:d,tac:RI(40,80),sq:a.map(dbToP)};c.s=0;c.sty=pick(Object.keys(STYL));c.f=chooseForm(c.sq,c.tac,c.sty)||'4-4-2';c.s=clubStr(c);const ws=c.sq.reduce((s,p)=>s+p.w,0);c.bud=Math.round(Math.max(DIV[d].bud[0],ws*1.7)/1e5)*1e5;G.clubs[c.id]=c;G.L[d].push(c.id)});
  const need=18-(d===G.div?1:0)-G.L[d].length;for(let i=0;i<need;i++){const c=genClub(d);G.clubs[c.id]=c;G.L[d].push(c.id)}
  if(d===G.div)G.L[d].push('ME');
 }
 for(let i=0;i<25;i++)G.free.push(genPlayer(RI(0,2),null,Math.random()<.2));
}
function rr(n){const t=[...Array(n).keys()],rounds=[],last=Array(n).fill(0),hc=Array(n).fill(0);for(let r=0;r<n-1;r++){const m=[];for(let i=0;i<n/2;i++){let a=t[i],b=t[n-1-i];if(last[a]===1&&last[b]!==1||last[b]===-1&&last[a]!==-1||(last[a]===last[b]&&hc[a]>hc[b]))[a,b]=[b,a];last[a]=1;last[b]=-1;hc[a]++;m.push([a,b])}rounds.push(m);t.splice(1,0,t.pop())}return rounds.concat(rounds.map(m=>m.map(([a,b])=>[b,a])))}
function buildCal(Y){
 const cal=[],d=new Date(Y,7,7);while(d.getDay()!==6)d.setDate(d.getDate()+1);
 const brk=[[8,3,10],[9,8,14],[10,12,18],[11,20,31],[0,1,3],[2,19,26]];let lr=0;
 while(lr<34){const m=d.getMonth(),day=d.getDate();
  if(brk.some(([bm,a,b])=>m===bm&&day>=a&&day<=b))cal.push({t:'I',d:+d});
  else{cal.push({t:'L',d:+d,r:lr});lr++;const mid=+d+4*864e5;
   const ci=CUPAT.indexOf(lr);if(ci>=0)cal.push({t:'C',d:ci===9?+d+7*864e5:mid,k:ci});
   const ei=EUAT.indexOf(lr);if(ei>=0)cal.push({t:'E',d:mid+864e5*(ci>=0?-1:0)-864e5,k:'lp',md:ei});
   const ko=EUKO.find(x=>x[1]===lr);if(ko)cal.push({t:'E',d:mid-864e5,k:ko[0]})}
  d.setDate(d.getDate()+7)}
 cal.sort((a,b)=>a.d-b.d);const l=cal[cal.length-1].d;[[1,4],[2,8],[3,12],[4,15]].forEach(([k,o])=>cal.push({t:'P',k,d:l+o*864e5}));cal.push({t:'END',d:l+18*864e5});return cal}
function genCoach(div){
 const [st,b]=pick(STY),[lo,hi]=DIV[div].coach;
 const c={n:pname(),st,tac:cl(RI(40,70)+(b.tac||0)),hum:cl(RI(40,70)+(b.hum||0)),jeu:cl(RI(35,65)+(b.jeu||0)),ego:cl(RI(30,60)+(b.ego||0)),conf:65,pref:pick(Object.keys(FORM)),sty:pick(COACH_STY[st]||Object.keys(STYL))};
 c.sal=Math.round(R(lo,hi)*(.6+(c.tac+c.hum)/250)/1e3)*1e3;return c}
const interim=()=>({n:'L’adjoint (intérim)',st:'Intérimaire',tac:42,hum:50,jeu:40,ego:20,conf:55,sal:DIV[G.div].coach[0]*.5,pref:'4-4-2',sty:'bloc'});
function setForm(){const c=G.coach;if(!c.sty)c.sty=pick(COACH_STY[c.st]||Object.keys(STYL));if(!FS[c.pref])c.pref='4-4-2';c.f=chooseForm(G.sq,c.tac,c.sty)||c.pref;c.ps=chooseSty(G.sq,c.f,c.tac,c.sty)}
const cSty=()=>{const c=G.coach;if(!c.sty)setForm();return c.ps||c.sty};
function aiWindow(){
 const ids=Object.keys(G.clubs),pool=[];ids.forEach(id=>G.clubs[id].sq.forEach(p=>pool.push([p,id])));
 G.free.forEach(p=>pool.push([p,'FREE']));
 shuffle(ids).forEach(id=>{const c=G.clubs[id];
  const surplus=c.sq.length-28;if(surplus>0){c.sq.sort((a,b)=>a.r-b.r);c.sq.splice(0,surplus).forEach(p=>{p.ct=1;G.free.push(p)})}
  const n=RI(0,2)+(c.sq.length<20?2:0);
  for(let k=0;k<n;k++){
   const L=bestXI(c.sq,c.f,false),weak=[...L].sort((a,b)=>a.e-b.e)[0],need=weak.pos,min=weak.e+1;
   let best=null;for(let t=0;t<70;t++){const [p,from]=pick(pool);if(!p||p.pos!==need||p.r<min||p.age>31||from===id||p.lo)continue;
    if(from!=='FREE'){const fc=G.clubs[from];if(!fc||fc.div>c.div+0&&Math.random()<.2||fc.sq.length<=19)continue;if(fc.div>c.div&&p.r>LVL[fc.div]+4&&Math.random()<.7)continue}
    const fee=from==='FREE'?0:val(p)*1.1;if(fee>c.bud*.12||wageOf(p)>c.bud*.05)continue;if(!best||p.r>best[0].r)best=[p,from,fee]}
   if(best){const [p,from,fee]=best;if(from==='FREE')G.free=G.free.filter(x=>x!==p);else{const fc=G.clubs[from];fc.sq=fc.sq.filter(x=>x!==p);fc.bud+=fee}
    c.bud-=fee;p.ct=RI(2,4);p.w=Math.max(p.w,wageOf(p));c.sq.push(p);{const so=(G.sellon||[]).find(x=>x.id===p.id);if(so&&fee>0){const v=Math.round(fee*so.pct);G.cash+=v;log(`Pourcentage à la revente : ${p.n} transféré à ${c.n}, tu touches ${money(v)}.`);G.sellon=G.sellon.filter(x=>x!==so)}}const pi=pool.findIndex(x=>x[0]===p);if(pi>=0)pool.splice(pi,1);
    if(fee>=1e6*DIV[c.div].dm/5&&Math.random()<.5)G.news.unshift(`${p.n} signe à ${c.n} (${money(fee)})`)}
  }
  if(!c.sty)c.sty=pick(Object.keys(STYL));c.f=chooseForm(c.sq,c.tac,c.sty)||c.f;c.s=clubStr(c)});
 G.news.length=Math.min(G.news.length,30);G.free=G.free.slice(-60);
}
function refreshMarket(){
 const L=LVL[G.div],out=[];const all=[];
 Object.values(G.clubs).forEach(c=>{const ids=new Set(bestXI(c.sq,c.f,false).filter(x=>x.p).map(x=>x.p.id));c.sq.forEach(p=>{if(Math.abs(p.r-L)<=8&&!p.lo&&c.sq.length>19)all.push({cid:c.id,id:p.id,key:ids.has(p.id)})})});
 shuffle(all);out.push(...all.filter(x=>!x.key).slice(0,8),...all.filter(x=>x.key).slice(0,4));
 G.abroad=[];const ab=DB&&G.useDb?DB.pl.filter(x=>![DB.map[0],DB.map[1],DB.map[2]].includes(x[2])&&Math.abs(x[5]-L)<=8):[];
 for(let i=0;i<4;i++){let p;if(ab.length){const x=ab.splice(Math.floor(Math.random()*ab.length),1)[0];p=dbToP(x);p.club=x[1]}else{p=genPlayer(G.div,null,Math.random()<.4);p.nat=pick(['Belgique','Portugal','Suisse','Brésil','Sénégal','Croatie']);p.club=pick(EUC)}G.abroad.push(p);out.push({cid:'ABR',id:p.id})}
 G.market=out;
}
function findP(cid,id){if(cid==='ABR')return G.abroad.find(p=>p.id===id);if(cid==='FREE')return G.free.find(p=>p.id===id);const c=G.clubs[cid];return c?c.sq.find(p=>p.id===id):null}
function removeP(cid,p){if(cid==='ABR')G.abroad=G.abroad.filter(x=>x!==p);else if(cid==='FREE')G.free=G.free.filter(x=>x!==p);else{const c=G.clubs[cid];if(c){c.sq=c.sq.filter(x=>x!==p);c.s=clubStr(c)}}G.market=(G.market||[]).filter(m=>m.id!==p.id)}
function buyerFor(p,minDiv){const fee=val(p);const c=shuffle(Object.values(G.clubs).filter(c=>c.div>=minDiv&&c.bud*.15>=fee*.9&&c.sq.length<28));return c[0]||null}
function transferOut(p,fee,buyer){if(p.age<=23&&fee>0&&buyer)(G.sellon=G.sellon||[]).push({id:p.id,n:p.n,pct:.15});leaveClub(p,'transfert');setRec('tout',fee,`${p.n} pour ${money(fee)} (${G.year}-${G.year+1})`);G.sq=G.sq.filter(x=>x!==p);if(G.forced===p.id)G.forced=null;const now=Math.round(fee*.5),rest=fee-now;G.cash+=now-fee*.05;if(G.sea)G.sea.tout+=fee;if(rest>0)G.recv.push({s:G.season+1,amt:rest,lbl:`Solde ${p.n}`});
 const dest=buyer?buyer.n:pick(EUC);if(buyer){p.ct=RI(2,4);buyer.sq.push(p);buyer.bud-=fee;buyer.s=clubStr(buyer)}log(`${p.n} vendu à ${dest} pour ${money(fee)} (50 % maintenant, 50 % la saison prochaine, 5 % de commission d’agent).`);G.news.unshift(`${p.n} quitte ${G.club.name} pour ${dest} (${money(fee)})`)}

/* ---------- Saison ---------- */
function newGame(){
 const p=PROF[setup.p];if(setup.raw)buildDB();
 const useDb=!!(DB&&setup.use),rc=useDb&&setup.rc?setup.rc:'';
 let div=0;if(rc){const lg=(DB.pl.find(x=>x[1]===rc)||[])[2];div=[0,1,2].find(i=>DB.map[i]===lg)??0}
 const m=DIV[div].dm;
 G={club:{name:rc||setup.name.trim()||'FC Valcourt',city:setup.city.trim()||'Valcourt',c1:COLS[setup.c][0],c2:COLS[setup.c][1],cr:{...setup.cr},motto:setup.motto},season:1,div,cash:p.cash*m,debt:p.debt*(m>1?m*.5:1),cap:Math.max(p.cap,[0,15000,28000][div]),supp:p.supp,media:p.media,actio:p.actio,form:p.form,train:p.train,price:DIV[div].ref,vol:p.vol,
  v:4,opt:{live:true},fin:[],diff:setup.diff??1,tuto:1,loges:0,morale:0,proj:[],log:[],news:[],pending:[],hist:[],titles:0,cups:0,modal:null,over:null,useDb,dues:[],recv:[],dncg:null,med:{doc:0,kine:0},scouts:[],short:[],acad:[],eu:null,euNext:null};
 G.coach=genCoach(div);
 if(rc){G.sq=DB.pl.filter(x=>x[1]===rc).map(dbToP);while(G.sq.length<20)G.sq.push(genPlayer(div,pick(['D','M','A'])))}else G.sq=genSquad(p.base,p.young);
 G.sq.forEach(own);
 buildWorld(rc);
 for(let i=0;i<4+G.form*2;i++)G.acad.push(genKid(RI(10,16)));
 G.rival=pick(G.L[G.div].filter(x=>x!=='ME'));
 log(`Tu prends les commandes de ${G.club.name}. Le parking présidentiel est à toi.`);
 startSeason();save();render();
}
function startSeason(){
 delete G.gone;const Y=2025+G.season;G.year=Y;G.cal=buildCal(Y);G.ci=0;G.week=0;
 G.L.forEach((a,d)=>{while(a.length>18){const x=a.filter(id=>id!=='ME').sort((p,q)=>G.clubs[p].s-G.clubs[q].s)[0];a.splice(a.indexOf(x),1);log(`${G.clubs[x].n} quitte la ${DIV[d].n} : la division revient à 18 clubs.`);delete G.clubs[x]}});
 G.L.forEach(a=>shuffle(a));G.fix=[0,1,2].map(()=>rr(18));
 G.tab=[0,1,2].map(d=>Object.fromEntries(G.L[d].map(id=>[id,{P:0,W:0,D:0,L:0,F:0,A:0,pts:0}])));
 G.cup={alive:true,hist:[]};G.eu=G.euNext?{comp:G.euNext,pts:0,md:0,alive:true,hist:[],stage:'lp'}:null;G.euNext=null;
 if(G.eu){G.cash+=EUP[G.eu.comp].st;log(`Qualifié en ${EUP[G.eu.comp].n} : prime de participation de ${money(EUP[G.eu.comp].st)}.`)}
 G.form5=[];G.last=null;G.obj=null;G.cands=null;G.capRaise=0;G.injN=0;G.poRes=[];
 const d=DIV[G.div];if(!G.spons)spInit();else spSeason();G.sea={rev:0,exp:0,tin:0,tout:0,att:[],cash:[G.cash]};
 if(!G.L[G.div].includes(G.rival))G.rival=pick(G.L[G.div].filter(x=>x!=='ME'));
 G.price=Math.max(5,Math.round(G.price*(d.ref/(G.lastRef||d.ref))));G.lastRef=d.ref;
 aiWindow();refreshMarket();
 const need=17-G.sq.length;if(need>0){for(let i=0;i<need;i++){const pos=['G','D','D','M','M','A'].find(ps=>G.sq.filter(p=>p.pos===ps).length<({G:2,D:6,M:6,A:3})[ps])||'M',r=LVL[G.div]-RI(7,11),p=mkP(pos,r,RI(18,21),r+RI(4,12));p.w=25e3;p.ct=1;p.aca=1;p.from='réserve';own(p);G.sq.push(p)}log(`${need} joueur${need>1?'s':''} de la réserve intègre${need>1?'nt':''} le groupe professionnel.`)}
 setForm();
 const due=G.dues.filter(x=>x.s===G.season),rc=G.recv.filter(x=>x.s===G.season);
 const dsum=due.reduce((a,x)=>a+x.amt,0),rsum=rc.reduce((a,x)=>a+x.amt,0);G.cash+=rsum-dsum;G.dues=G.dues.filter(x=>x.s>G.season);G.recv=G.recv.filter(x=>x.s>G.season);
 if(dsum||rsum)log(`Échéances de transferts : ${money(rsum)} encaissés, ${money(dsum)} payés.`);
 G.modal={k:'obj'};
}
function genKid(age){const gem=Math.random()<.05,pot=Math.round(cl(44+G.form*4+R(0,18)+(gem?14:0),35,92));const k={id:uid(),n:pname(),pos:pick(['G','D','D','M','M','A','A']),age,pot,off:R(0,1),nat:pick(NATP.slice(0,9))};k.r=Math.round(cl(pot-(17-age)*R(4,6)-R(2,8),12,pot));return k}
const celebrate=(t,ic,txt)=>{(G.celeb=G.celeb||[]).push({t,ic,txt,y:`${G.year}-${G.year+1}`});(G.troph=G.troph||[]).push({t,ic,y:`${G.year}-${G.year+1}`})};
function npcInit(){G.npc={};Object.keys(NPCD).forEach(k=>{G.npc[k]={n:(k==='maire'?pick(['M.','Mme'])+' '+pick(LN):pname()),rel:50,mem:[]}})}
function rel(k,d,txt){if(!G.npc)npcInit();const c=G.npc[k];c.rel=cl(c.rel+d);if(txt){c.mem.unshift({y:G.year,txt,d});c.mem.length=Math.min(c.mem.length,8)}}
const relLbl=v=>v>=70?'Allié':v>=45?'Neutre':v>=25?'Méfiant':'Hostile';
const nm=k=>{if(!G.npc)npcInit();return G.npc[k].n};
const memTxt=k=>{if(!G.npc)npcInit();const m=G.npc[k].mem[0];return m?` <span class="hint">(Il n’a pas oublié : ${esc(m.txt)}, ${m.y}.)</span>`:''};
function leaveClub(p,why){G.alltime=G.alltime||{};G.legends=G.legends||[];const t={n:p.n,pos:p.pos,tm:p.tm||0,tg:p.tg||0,y1:p.y1||G.year,y2:G.year,why};if(t.tm>=1)G.alltime[p.id]=t;if((t.tm>=80||t.tg>=30)&&!G.legends.some(l=>l.id===p.id)){G.legends.push({id:p.id,...t});log(`${p.n} entre au panthéon du club (${t.tm} matchs, ${t.tg} buts).`)}}
function setRec(k,v,txt){G.rec=G.rec||{};if(!G.rec[k]||v>G.rec[k].v)G.rec[k]={v,txt}}
const kidRange=k=>{const w=Math.max(2,(16-k.age)*3+2),lo=Math.round(k.pot-w*k.off);return [lo,lo+w]};
function signKid(k){G.acad=G.acad.filter(x=>x!==k);if(!k.ro)k.ro=pickRole(k.pos);const p={id:k.id,n:k.n,pos:k.pos,r:k.r,age:k.age,pot:k.pot,pe:k.pot+RI(-3,3),ct:3,w:25e3,nat:k.nat,ro:k.ro,o:genOff(k.pos,k.ro),aca:1};own(p);G.sq.push(p);log(`${k.n} (${k.age} ans) signe son premier contrat pro.`)}
const acadCap=()=>6+G.form*3;
