/* ---------- Matchs ---------- */
function pois(l){const L=Math.exp(-l);let k=0,p=1;do{k++;p*=Math.random()}while(p>L);return k-1}
function play(sa,sb,hb){const d=(sa+hb-sb)/12;return [pois(cl(1.3*Math.exp(d*.55),.2,4.2)),pois(cl(1.1*Math.exp(-d*.55),.2,4.2))]}
function attendance(oppId,kind){const d=DIV[G.div],pf=cl(1.5-.5*G.price/d.ref,.15,1.4);let dem=d.dem*(.55+G.supp/90)*(1+formB()/6)*(1+.02*covN()+.04*lv('ecr'));const capE=licOK(G.div)?G.cap:Math.round(G.cap*.7);
 if(oppId===G.rival)dem*=1.3;if(kind==='C')dem*=.8;if(kind==='E')dem*=1.4;const abo=G.abo?G.abo.n:0;
 return Math.round(Math.min(capE,abo+Math.max(0,dem-abo)*pf*R(.92,1.08)))}
function injure(p,a,b,re){if(!p)return;if(LEV)LEV.push({m:RI(5,88),t:'inj',txt:`${p.n} sort sur blessure`});const d=Math.max(1,Math.round(RI(a,b)*(1-.15*G.med.doc)*(re?1.3:1)));p.inj=d;p.it=INJ.find(x=>d<=x[0])[1];p.fr=0;p.spec=0;G.injN=(G.injN||0)+1;(p.ih=p.ih||[]).unshift({s:G.season,d:fmtDs(curD()),it:p.it,w:d,re:!!re});log(`${p.n} ${re?'rechute':'blessé'} (${p.it}) : ${d} semaine${d>1?'s':''} d’absence.`)}
function ourMatch(opp,oppS,home,kind,label){
 LEV=null;const L=xi(),ps=L.filter(x=>x.p),avg=ps.reduce((a,x)=>a+x.p.r,0)/Math.max(1,ps.length),ids=new Set(ps.map(x=>x.p.id));
 const att=home?attendance(opp,kind):0,fill=home?att/G.cap:0,neutral=/Finale/.test(label)&&kind!=='L'&&kind!=='P';
 const me={name:G.club.name,me:true,f:G.coach.f,sty:cSty(),xi:ps.map(x=>({p:x.p,pos:x.pos,sl:x.sl,e:x.e})),bench:G.sq.filter(p=>!ids.has(p.id)&&!p.inj&&!p.sus&&!p.lo).sort((a,b)=>b.r-a.r).slice(0,9),bonus:str()-xiAvg()+R(-1.5,1.5)};
 const op=oppSide(opp,oppS);op.bonus+=R(-2,2);
 const A=home?me:op,B=home?op:me,hb=neutral?0:home?1.2+2.5*fill+.4*lv('pel'):2.5;
 const r=engine(A,B,hb),M=home?r.A:r.B,T=home?r.B:r.A,us=M.g,th=T.g,rs=us>th?1:us<th?-1:0;
 const gl={},as={},sv={},sc=[];
 r.ev.forEach(e=>{if(e.t==='goal'&&e.me){if(e.sc){e.sc.g++;e.sc.tg=(e.sc.tg||0)+1;gl[e.sc.id]=(gl[e.sc.id]||0)+1;sc.push(short(e.sc.n))}if(e.as){e.as.pd++;as[e.as.id]=(as[e.as.id]||0)+1}}
  if(e.t==='chance'&&!e.me&&e.sv&&e.sv.p)sv[e.sv.p.id]=(sv[e.sv.p.id]||0)+1});
 let motm=null;const played=M.on.filter(x=>x.p&&x.min>0);
 played.forEach(x=>{const p=x.p,f=Math.min(1,x.min/90);let n=6.2+rs*.35*f+(gl[p.id]||0)*.9+(as[p.id]||0)*.6+(sv[p.id]||0)*.2+(p.r-avg)/12*f+R(-.7,.7)*f;if((p.pos==='G'||p.pos==='D')&&f>.5){if(!th)n+=.4;if(th>=3)n-=.4}
  n=Math.round(cl(n,3.5,10)*10)/10;p.mj++;p.tm=(p.tm||0)+1;p.nt+=n;p.ln=[...(p.ln||[]),n].slice(-5);if(!motm||n>motm.n)motm={p,n};
  p.fit=cl(p.fit-(9+R(0,4))*f*(1.15-atv(p,'PHY')/300),30,100);p.mor=cl(p.mor+1);
  if(p.fr>0){p.fr--;if(Math.random()<p.rk){injure(p,2,6,1);return}}
  if(Math.random()<(.007-G.train*.0015)*(1-.12*G.med.kine)*(1-.12*lv('pel'))*(1-.08*lv('mus'))*(1+Math.max(0,85-p.fit)/25)*f)injure(p,1,6)});
 r.ev.forEach(e=>{if(!e.me||!e.p)return;const p=e.p;if(e.t==='inj'&&!p.inj)injure(p,1,6);
  if(e.t==='yel'){p.cj++;if(kind==='L'&&p.cj%5===0){p.sus=1;log(`${p.n} est suspendu (5e carton jaune).`)}}
  if(e.t==='red'&&kind!=='E'){p.cr++;p.sus=/Deuxième/.test(e.txt)?1:RI(1,3);log(`Carton rouge pour ${p.n} : ${p.sus} match${p.sus>1?'s':''} de suspension.`)}});
 let gate=0;if(home){gate=gateOf(att,kind);G.cash+=gate;if(G.sea){G.sea.rev+=gate;if(kind==='L')G.sea.att.push(att)}}
 const scs={};sc.forEach(n=>scs[n]=(scs[n]||0)+1);
 G.last={home,oid:opp,opp:clubName(opp)||opp,us,th,k:rs>0?'V':rs<0?'D':'N',att,gate,label,motm:motm?`${motm.p.n} (${String(motm.n).replace('.',',')})`:'',sc:Object.entries(scs).map(([n,c])=>c>1?`${n} (${c})`:n).join(', ')};
 G.lastXI=new Set(played.map(x=>x.p.id));
 {const on=clubName(opp)||opp,tx=`${us}-${th} contre ${on} (${label}, ${G.year}-${G.year+1})`;if(us>th)setRec('win',us-th+us/100,tx);if(th>us)setRec('loss',th-us+th/100,tx);if(home)setRec('att',att,`${att.toLocaleString('fr-FR')} spectateurs contre ${on} (${G.year}-${G.year+1})`)}
 if(G.opt&&G.opt.live){const meN=G.club.name,opN=G.last.opp,pm=home?r.poss:100-r.poss;
  liveQ.push({label,home,oid:opp,hn:home?meN:opN,an:home?opN:meN,us,th,att,motm:G.last.motm,evs:r.ev.map(e=>({m:Math.min(e.m,90),t:e.t,me:e.me,txt:e.txt})),st:{poss:pm,shU:M.sh,shT:T.sh,sotU:M.sot,sotT:T.sot}})}
 const derby=opp===G.rival?2:1;G.supp=cl(G.supp+derby*(rs>0?1.6:rs<0?-1.6:.2));G.actio=cl(G.actio+G.vol*(rs>0?.8:rs<0?-1.1:0)*(1+(G.obj||0)*.3)*(kind==='L'?1:.5));
 G.morale=cl(G.morale*.8+(rs<0?-(1.3-G.coach.hum/150):rs),-5,5);G.coach.conf=cl(G.coach.conf+rs*2);
 G.sq.forEach(p=>{if(p.sus>0&&!G.lastXI.has(p.id)&&kind==='L')p.sus--});
 G.lastStats={poss:home?r.poss:100-r.poss,sh:M.sh,sot:M.sot,shT:T.sh,sotT:T.sot};
 return {us,th,rs}}
function pens(sa,sb){return Math.random()<cl(.5+(sa-sb)/60,.25,.75)}
function aiM(a,b,hb=2.5){return play(G.clubs[a].s+R(-3,3),G.clubs[b].s+R(-3,3),hb)}
const sOf=id=>id==='ME'?str():G.clubs[id].s;
function rec(t,a,b,x,y){const A=t[a],B=t[b];A.P++;B.P++;A.F+=x;A.A+=y;B.F+=y;B.A+=x;if(x>y){A.W++;B.L++;A.pts+=3}else if(x<y){B.W++;A.L++;B.pts+=3}else{A.D++;B.D++;A.pts++;B.pts++}}
const table=d=>Object.entries(G.tab[d]).sort((a,b)=>b[1].pts-a[1].pts||(b[1].F-b[1].A)-(a[1].F-a[1].A)||b[1].F-a[1].F).map(([id,t])=>({id,...t}));
function nextEntry(){for(let i=G.ci;i<G.cal.length;i++){const e=G.cal[i];if(e.t==='L'||e.t==='PO'||e.t==='I')return e;if(e.t==='C'&&cupMine(e))return e;if(e.t==='E'&&euMine(e))return e}return null}
const cupMine=e=>G.cup.alive&&e.k>=[0,2,4][G.div];
const euMine=e=>G.eu&&G.eu.alive&&(e.k==='lp'?e.md<EUP[G.eu.comp].md:e.k===G.eu.stage);
function nextOpp(){const e=G.cal[G.ci];if(!e)return null;if(e.t==='L'){for(let d=0;d<3;d++){const m=G.fix[d][e.r].find(([a,b])=>G.L[d][a]==='ME'||G.L[d][b]==='ME');if(m){const home=G.L[d][m[0]]==='ME',id=G.L[d][home?m[1]:m[0]];return {home,id,n:clubName(id),s:G.clubs[id].s}}}}return null}

/* ---------- Avancer ---------- */
function advance(){
 if(G.pending.length||G.over||G.modal)return;
 const e=G.cal[G.ci];if(!e)return;
 if(G.sq.length<16){const n=16-G.sq.length;for(let i=0;i<n;i++){const pos=['G','D','D','M','M','A'].find(ps=>G.sq.filter(p=>p.pos===ps).length<({G:2,D:5,M:5,A:3})[ps])||'M',r=LVL[G.div]-RI(7,11),p=mkP(pos,r,RI(18,21),r+RI(4,12));p.w=25e3;p.ct=1;p.aca=1;p.from='réserve';own(p);G.sq.push(p)}log(`Effectif trop court : ${n} joueur${n>1?'s':''} de la réserve rejoigne${n>1?'nt':''} le groupe pro.`);setForm()}
 G.sq.forEach(p=>{p.fit=cl(p.fit+6+G.med.kine+G.train*.7+2*lv('mus'),0,100)});
 if(!G.inf)infInit();
 const wasWin=win();
 if(e.t==='L')playLeague(e);
 else if(e.t==='I')intlBreak();
 else if(e.t==='C')playCup(e);
 else if(e.t==='E')playEu(e);
 else if(e.t==='PO'){playoffs();G.ci++;seasonEnd();save();render();return}
 else if(e.t==='P')playPO(e.k);
 else if(e.t==='END'){G.ci++;seasonEnd();save();render();return}
 G.ci++;
 for(;;){const n=G.cal[G.ci];if(!n)break;if((n.t==='C'&&!cupMine(n))||(n.t==='E'&&!euMine(n))){G.ci++;continue}
  if(n.t==='P'&&!poInvolved(n.k)){playPO(n.k);G.ci++;continue}
  if(n.t==='END'){G.ci++;seasonEnd();save();render();return}break}
 if(wasWin&&G.cal[G.ci]&&!win())log('Fin du mercato.');
 if(!wasWin&&G.cal[G.ci]&&win()){aiWindow();refreshMarket();log('Le mercato d’hiver ouvre ses portes.')}
 if(G.coach.conf<=0){log(`${G.coach.n} démissionne avec fracas. L'adjoint assure l'intérim.`);G.coach=interim();setForm();G.morale=cl(G.morale-2,-5,5);G.media=cl(G.media-5)}
 if(G.actio<=0){G.over='Les actionnaires ont voté ta révocation à l’unanimité moins une voix (la tienne).';G.modal={k:'over'}}
 else if(e.t!=='I'||Math.random()<.5)genEvents();
 save();render();
}
function playLeague(e){
 let res=null;
 for(let d=0;d<3;d++)G.fix[d][e.r].forEach(([a,b])=>{const A=G.L[d][a],B=G.L[d][b];
  if(A==='ME'||B==='ME'){const home=A==='ME',opp=home?B:A;res=ourMatch(opp,G.clubs[opp].s,home,'L',`${DIV[d].n} · J${e.r+1}${opp===G.rival?' · Derby':''}`);const x=home?res.us:res.th,y=home?res.th:res.us;rec(G.tab[d],A,B,x,y)}
  else{const [x,y]=aiM(A,B);rec(G.tab[d],A,B,x,y)}});
 G.week=e.r+1;if(G.sea){(G.sea.rk=G.sea.rk||[]).push(table(G.div).findIndex(t=>t.id==='ME')+1);(G.sea.sv=G.sea.sv||[]).push(G.sq.reduce((a,p)=>a+val(p),0))}const k=G.last.k;G.form5.push(k);G.form5=G.form5.slice(-5);
 const ids=G.lastXI;G.sq.forEach(p=>{if(ids.has(p.id))p.mor=cl(p.mor+.5);else if(!p.inj&&p.age>=20&&p.r>=worstStarter(p.pos)-2)p.mor=cl(p.mor-1.5);if(p.tl)p.mor=cl(p.mor-.5);if(p.w<wageOf(p)*.6)p.mor=cl(p.mor-.4);p.mor+=(60-p.mor)*.02;if(p.inj>0){p.inj--;if(!p.inj){p.fr=3;p.rk=Math.max(.03,.12-.03*G.med.kine)}}});
 if(G.forced)G.coach.conf=cl(G.coach.conf-.6);
 weekFin();const d=DIV[G.div];
 if(G.price>d.ref*1.4)G.supp=cl(G.supp-.6);if(G.cash<0)G.actio=cl(G.actio-.8);G.media+=(50-G.media)*.03;
 G.proj.forEach(p=>p.w--);G.proj.filter(p=>p.w<=0).forEach(applyProj);G.proj=G.proj.filter(p=>p.w>0);if(!licOK(G.div))G.supp=cl(G.supp-.3);
 G.scouts.forEach(s=>{if(!s.reg)return;s.wk++;if(s.wk>=4){s.wk=0;if(G.short.length<12){const x=scoutFind(s);if(x){G.short.unshift(x);log(`Rapport de ${s.n} (${REG[s.reg].n}) : ${x.p.n}, ${POS[x.p.pos].toLowerCase()}, ${x.p.age} ans.`)}}}});
 G.short.forEach(x=>x.wk++);G.short=G.short.filter(x=>x.wk<=20);
 log(`${G.last.label} : ${G.last.home?G.club.name+' '+G.last.us+'-'+G.last.th+' '+G.last.opp:G.last.opp+' '+G.last.th+'-'+G.last.us+' '+G.club.name}${G.last.att?' ('+G.last.att.toLocaleString('fr-FR')+' spectateurs)':''}`);
}
// Bilan d’une journée : primes de victoire des sponsors, recettes (TV, sponsors, boutique) et dépenses (salaires chargés, staff, stade, dette)
function weekFin(){
 const d=DIV[G.div],pay=G.debt>0?Math.min(G.debt,Math.max(5e3,G.debt/200)):0;
 if(G.last.k==='V'&&G.spons){const wb=Object.values(G.spons.c).reduce((a,c)=>a+(c&&c.bon&&c.bon.t==='win'?c.bon.v:0),0);if(wb){G.cash+=wb;G.sea.rev+=wb}}
 if(G.spons)G.sponsor=spTotal();
 const inc=(d.tv*(G.div>0?.7:1)+G.sponsor)/34+(G.supp+G.media)*d.mer/100*(1+eqShare())*(1+.25*lv('bou')),out=(wageBill()*CH+d.staff)/34+infUpkeep()/34+pay+(medSal()+scoutSal()+acadCost())/34;
 G.cash+=inc-out;G.debt-=pay;G.sea.rev+=inc;G.sea.exp+=out;G.sea.cash.push(G.cash);G.last.inc=inc+(G.last.gate||0);G.last.out=out;
}
// Recette d’un match à domicile (billets hors abonnés, loges, buvettes ; moitié en coupe)
function gateOf(att,kind){const pr=kind==='E'?G.price*1.6:G.price;let gate=(att-(kind==='L'&&G.abo?Math.min(att,G.abo.n):0))*pr+(kind==='L'?G.loges*DIV[G.div].loge:0)+att*[1.5,3,4.5][lv('buv')];if(kind==='C')gate*=.5;return gate}
function intlBreak(){const c=G.sq.filter(p=>intl(p)&&!p.inj);c.forEach(p=>{p.fit=cl(p.fit-12,30,100);p.mor=cl(p.mor+2);if(Math.random()<.04)injure(p,1,5)});G.last=null;G.sq.forEach(p=>{if(p.inj>0)p.inj=Math.max(0,p.inj-1)});
 log(c.length?`Trêve : ${c.length} joueur${c.length>1?'s':''} en sélection (${c.slice(0,4).map(p=>short(p.n)).join(', ')}${c.length>4?'…':''}).`:'Trêve : repos pour tout le monde.')}
function playCup(e){
 if(!cupMine(e)){G.last=null;return}
 const k=e.k,lv=k<4?'am':pick(k<6?['am','am',0,1,2]:[0,1,2,2,1]);let opp,oppS,home=Math.random()<.5;
 if(lv==='am'){opp=pick(['AS','US','FC','ES','JA','SC'])+' '+pick(TOWNS)+' ('+pick(['N1','N2','R1'])+')';oppS=R(40,52);home=false}
 else{const pool=G.L[lv].filter(x=>x!=='ME');const id=pick(pool);opp=id;oppS=G.clubs[id].s;if(lv<G.div-1)home=false}
 const neutral=k===9;const r=ourMatch(opp,oppS,neutral?false:home,'C',`Coupe de France · ${CUPR[k]}`);
 if(neutral)G.last.label+=' (Stade de France)';
 let won=r.us>r.th;if(r.us===r.th){won=pens(str(),oppS);G.last.tab=won?'Qualifié aux tirs au but':'Éliminé aux tirs au but'}
 G.cup.hist.push({k,opp:clubName(opp)||opp,us:r.us,th:r.th,won});
 if(won){const pz=CUPP[k];G.cash+=pz;if(k===9){G.cups++;G.cup.alive=false;celebrate('Vainqueur de la Coupe de France','cup','Le Stade de France chavire. La coupe repart à la maison.');G.media=cl(G.media+10);G.supp=cl(G.supp+10);if(G.euNext!=='LDC')G.euNext='LE';log(`VICTOIRE EN COUPE DE FRANCE ! Prime de ${money(pz)} et ticket pour la Ligue Europa.`)}else log(`Coupe de France : qualifié (${CUPR[k]}), prime de ${money(pz)}.`)}
 else{G.cup.alive=false;log(`Coupe de France : éliminé en ${CUPR[k].toLowerCase()} par ${clubName(opp)||opp}.`);G.supp=cl(G.supp-2)}
}
function playEu(e){
 if(!euMine(e)){G.last=null;return}
 const C=EUP[G.eu.comp];const mk=()=>({n:pick(EUC),s:R(C.s[0],C.s[1])});
 if(e.k==='lp'){const o=mk();const home=e.md%2===0;const r=ourMatch(o.n,o.s,home,'E',`${C.n} · J${e.md+1}`);G.eu.md++;G.eu.pts+=r.rs>0?3:r.rs===0?1:0;G.cash+=r.rs>0?C.w:r.rs===0?C.d:0;G.eu.hist.push({opp:o.n,us:r.us,th:r.th,home});
  if(G.eu.md>=C.md){const p=G.eu.pts,ratio=p/(C.md*3);if(ratio>=.6){G.eu.stage='r16';G.cash+=C.r16;log(`${C.n} : qualification directe en 8es de finale (${p} pts), prime de ${money(C.r16)}.`)}else if(ratio>=.35){G.eu.stage='po';G.cash+=C.po;log(`${C.n} : barrages (${p} pts).`)}else{G.eu.alive=false;log(`${C.n} : éliminé en phase de ligue (${p} pts).`)}}}
 else{const o=mk();o.s+=({po:0,r16:2,qf:4,sf:5,f:6})[e.k];const lbl=EUKO.find(x=>x[0]===e.k)[2];
  let a,b;if(e.k==='f'){const r=ourMatch(o.n,o.s,false,'E',`${C.n} · Finale`);a=r.us;b=r.th}else{const r1=ourMatch(o.n,o.s,false,'E',`${C.n} · ${lbl} aller`),r2=ourMatch(o.n,o.s,true,'E',`${C.n} · ${lbl} retour`);a=r1.us+r2.us;b=r1.th+r2.th;G.last.agg=`Cumul : ${a}-${b}`}
  let won=a>b;if(a===b){won=pens(str(),o.s);G.last.tab=won?'Qualifié aux tirs au but':'Éliminé aux tirs au but'}
  G.eu.hist.push({opp:o.n,us:a,th:b,k:lbl,won});
  const order=['po','r16','qf','sf','f'],nx=order[order.indexOf(e.k)+1];
  if(won){if(e.k==='f'){G.cash+=C.win;G.eu.alive=false;celebrate(`Vainqueur de la ${C.n}`,'eu','Une nuit européenne historique. Le club entre dans la légende.');G.titlesEu=(G.titlesEu||0)+1;G.media=cl(G.media+20);log(`VICTOIRE EN ${C.n.toUpperCase()} ! Prime de ${money(C.win)}.`)}else{G.eu.stage=nx;const pz=C[nx==='f'?'f':nx];G.cash+=pz;log(`${C.n} : qualifié (${lbl}), prime de ${money(pz)}.`)}}
  else{G.eu.alive=false;log(`${C.n} : éliminé (${lbl}) par ${o.n}.`)}}
}
/* ---------- Play-offs et barrages ---------- */
function duel(a,b,two,label){
 const isMe=a==='ME'||b==='ME';let x=0,y=0;
 const one=(h,aw,lbl)=>{if(h==='ME'||aw==='ME'){const home=h==='ME',opp=home?aw:h;const r=ourMatch(opp,G.clubs[opp].s,home,'P',lbl);return home?[r.us,r.th]:[r.th,r.us]}return aiM(h,aw)};
 if(two){const [p,q]=one(b,a,label+' aller');const [r,s]=one(a,b,label+' retour');x=q+r;y=p+s}else{const [p,q]=one(a,b,label);x=p;y=q}
 let w=x>y?a:x<y?b:(pens(sOf(a),sOf(b))?a:b);
 if(isMe)G.poRes.push(`${label} : ${clubName(a)} ${x}-${y} ${clubName(b)}${x===y?' (t.a.b.)':''} → ${w==='ME'?'<b>victoire</b>':'défaite'}`);
 return w}
function poInit(){const T=[0,1,2].map(d=>table(d).map(t=>t.id));G.final=T;G.po={T,w:{},leg:{},res:[]};G.poRes=[]}
const seed=(a,b)=>{const T=G.po.T;const ia=T.findIndex(x=>x.includes(a)),ib=T.findIndex(x=>x.includes(b));return T[ia].indexOf(a)<=T[ib].indexOf(b)?[a,b]:[b,a]};
function poMatches(k){if(k===1&&!G.po)return null;const T=G.po.T,w=G.po.w;
 if(k===1)return [['l3a',T[0][2],T[0][5],'Demi-finale des play-offs de Ligue 3'],['l3b',T[0][3],T[0][4],'Demi-finale des play-offs de Ligue 3'],['l2a',T[1][3],T[1][4],'Play-off 1 de Ligue 2']];
 if(k===2)return [['l3f',...seed(w.l3a,w.l3b),'Finale des play-offs de Ligue 3'],['l2b',T[1][2],w.l2a,'Play-off 2 de Ligue 2']];
 if(k===3)return [['b1',w.l2b,T[2][15],'Barrage Ligue 1 / Ligue 2, aller'],['b2',w.l3f,T[1][15],'Barrage Ligue 2 / Ligue 3, aller']];
 return [['b1',T[2][15],w.l2b,'Barrage Ligue 1 / Ligue 2, retour'],['b2',T[1][15],w.l3f,'Barrage Ligue 2 / Ligue 3, retour']]}
function poInvolved(k){if(k===1){const T=[0,1].map(d=>table(d).map(t=>t.id));return [T[0][2],T[0][3],T[0][4],T[0][5],T[1][3],T[1][4]].includes('ME')}
 if(!G.po)return false;return poMatches(k).some(m=>m[1]==='ME'||m[2]==='ME')}
function poOne(h,a,label){if(h==='ME'||a==='ME'){const home=h==='ME',opp=home?a:h;const r=ourMatch(opp,G.clubs[opp].s,home,'P',label);return home?[r.us,r.th]:[r.th,r.us]}return aiM(h,a)}
function playPO(k){if(k===1)poInit();if(!G.po)return;const P=G.po;
 poMatches(k).forEach(([key,h,a,label])=>{const [x,y]=poOne(h,a,label),me=h==='ME'||a==='ME';let line=`${label} : ${clubName(h)} ${x}-${y} ${clubName(a)}`;
  if(k<=2){let w=x>y?h:x<y?a:(pens(sOf(h),sOf(a))?h:a);if(x===y){line+=' (t.a.b.)';if(me)G.last.tab=w==='ME'?'Qualifié aux tirs au but':'Éliminé aux tirs au but'}P.w[key]=w;line+=` → ${clubName(w)} qualifié`;if(me)G.poRes.push(`${label} : ${clubName(h)} ${x}-${y} ${clubName(a)} → ${w==='ME'?'<b>victoire</b>':'défaite'}`)}
  else if(k===3){P.leg[key]=[h,x,y];if(me)G.poRes.push(`${label} : ${clubName(h)} ${x}-${y} ${clubName(a)}`)}
  else{const [h1,x1,y1]=P.leg[key],ta=y1+x,tb=x1+y;let w=ta>tb?h:ta<tb?a:(pens(sOf(h),sOf(a))?h:a);line+=` (cumul ${ta}-${tb}${ta===tb?', t.a.b.':''}) → ${clubName(w)} ${key==='b1'?'en Ligue 1':'en Ligue 2'}`;P.w[key]=w;if(me){G.last.agg=`Cumul : ${h==='ME'?ta:tb}-${h==='ME'?tb:ta}`;G.poRes.push(`${label} : ${clubName(h)} ${x}-${y} ${clubName(a)}, cumul ${ta}-${tb} → ${w==='ME'?'<b>victoire</b>':'défaite'}`)}}
  P.res.push(line);if(!me)G.news.unshift(line)});
 if(k===4){const T=P.T;G.mv={up:{1:[T[1][0],T[1][1]],0:[T[0][0],T[0][1]]},down:{2:[T[2][16],T[2][17]],1:[T[1][16],T[1][17]],0:[T[0][15],T[0][16],T[0][17]]}};
  if(P.w.b1!==T[2][15]){G.mv.up[1].push(P.w.b1);G.mv.down[2].push(T[2][15])}if(P.w.b2!==T[1][15]){G.mv.up[0].push(P.w.b2);G.mv.down[1].push(T[1][15])}}
 log(k<=2?`Play-offs, tour ${k} joué.`:k===3?'Barrages aller joués.':'Barrages retour joués : la saison est terminée.')}
function playoffs(){
 const T=[0,1,2].map(d=>table(d).map(t=>t.id));G.final=T;
 const l2po=duel(T[1][2],duel(T[1][3],T[1][4],false,'Play-off 1 de Ligue 2'),false,'Play-off 2 de Ligue 2');
 const b1=duel(T[2][15],l2po,true,'Barrage Ligue 1 / Ligue 2');
 const s1=duel(T[0][2],T[0][5],false,'Demi-finale play-off Ligue 3'),s2=duel(T[0][3],T[0][4],false,'Demi-finale play-off Ligue 3');
 const l3po=duel(s1,s2,false,'Finale play-off Ligue 3');
 const b2=duel(T[1][15],l3po,true,'Barrage Ligue 2 / Ligue 3');
 G.mv={up:{1:[T[1][0],T[1][1]],0:[T[0][0],T[0][1]]},down:{2:[T[2][16],T[2][17]],1:[T[1][16],T[1][17]],0:[T[0][15],T[0][16],T[0][17]]}};
 if(b1!==T[2][15]){G.mv.up[1].push(b1);G.mv.down[2].push(T[2][15])}
 if(b2!==T[1][15]){G.mv.up[0].push(b2);G.mv.down[1].push(T[1][15])}
}
