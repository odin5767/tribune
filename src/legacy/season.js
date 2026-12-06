/* ---------- Fin de saison ---------- */
function ageP(p,ownC,coachJ,train){p.age++;const o=p.r;
 if(p.age<=21)p.r=Math.min(p.pot,p.r+Math.round(RI(1,4)+coachJ/35+train*.4));else if(p.age<=24)p.r=Math.min(p.pot,p.r+Math.round(RI(0,3)+coachJ/60+train*.3));
 else if(p.age<=29)p.r+=RI(-1,1);else if(p.age<=32)p.r-=RI(0,2);else p.r-=RI(1,4);p.pot=Math.max(p.pot,p.r);p.pe=p.pot+RI(-3,3);return p.r-o}
function seasonEnd(){
 const d=DIV[G.div],div0=G.div,tb=table(G.div),rank=tb.findIndex(t=>t.id==='ME')+1,obj=G.obj||0,lines=[];
 lines.push(`Classement final : <b>${rank}e</b> de ${d.n}.`);
 G.poRes.forEach(l=>lines.push(l));
 const ts=[...G.sq].sort((a,b)=>b.g-a.g)[0];if(ts&&ts.g)lines.push(`Meilleur buteur : ${esc(ts.n)}, ${ts.g} but${ts.g>1?'s':''}.`);
 const up=(G.mv.up[G.div]||[]).includes('ME');let down=(G.mv.down[G.div]||[]).includes('ME');
 const met=obj===0?!down:obj===1?rank<=8:(G.div<2?up:rank<=3);
 if(met){G.actio=cl(G.actio+12+obj*6);G.supp=cl(G.supp+5);lines.push('Objectif atteint. Les actionnaires lèvent leur coupe de crémant.')}else{G.actio=cl(G.actio-8-obj*8);lines.push('Objectif manqué. L’assemblée générale a été… tendue.')}
 if(rank===1&&G.div<2)celebrate(`Champion de ${d.n}`,'league','Le titre est au bout. Le kop envahit la pelouse.');
 if(G.div===2&&rank===1){G.titles++;celebrate('Champion de France','league','Le plus beau des trophées. La ville est en fête toute la nuit.');lines.push('<b>CHAMPION DE FRANCE !</b> Le trophée trône dans ton bureau.')}
 if(G.div===2&&rank<=5){const c=rank<=3?'LDC':rank===4?'LE':'LC';if(!G.euNext||c==='LDC')G.euNext=c;lines.push(`Qualifié pour la ${EUP[G.euNext].n} la saison prochaine.`)}
 G.hist.push({s:G.season,y:G.year,d:d.n,r:rank,b:ts&&ts.g?`${ts.n} (${ts.g})`:''});
 G.po=null;
 if(G.sea){const a=G.sea.att;G.fin.push({y:G.year,d:d.n,r:rank,rev:G.sea.rev,exp:G.sea.exp,tin:G.sea.tin,tout:G.sea.tout,att:a.length?Math.round(a.reduce((x,y)=>x+y,0)/a.length):0,cash:G.cash})}
 let over=null,toN2=false;
 if(down&&G.div===0){if(Math.random()<.3){const cand=G.L[0].filter(id=>id!=='ME'&&!G.mv.down[0].includes(id)&&!(G.mv.up[0]||[]).includes(id));const v=pick(cand);G.mv.down[0]=G.mv.down[0].filter(x=>x!=='ME').concat(v);down=false;lines.push(`<b>Repêché !</b> ${esc(clubName(v))} n’obtient pas sa licence et est rétrogradé administrativement. Ton club reste en Ligue 3.`);G.news.unshift(`${clubName(v)} rétrogradé administrativement, ${G.club.name} repêché`)}else toN2=true}
 if(G.actio<=0)over=over||'L’assemblée générale te remercie pour « ton engagement ». Traduction : dehors.';
 if(G.div>0){const T=table(G.div);const bon=Math.round(DIV[G.div].tv*18*.3*(18-rank)/153);if(bon>0){G.cash+=bon;lines.push(`Droits TV, part au classement : ${money(bon)}.`)}}
 setRec('best',G.div*100+(19-rank),`${rank}e de ${d.n} en ${G.year}-${G.year+1}`);
 if(over){G.over=over;G.modal={k:'over',lines};return}
 worldMoves();
 if(up&&rank!==1)celebrate(`Montée en ${DIV[G.div+1].n}`,'up','La montée est validée. Le bus à impériale est réservé.');
 if(up){const ub=G.spons?Object.values(G.spons.c).reduce((a,c)=>a+(c&&c.bon&&c.bon.t==='up'?c.bon.v:0),0):0;G.div++;G.supp=cl(G.supp+10);G.media=cl(G.media+8);lines.push(`<b>MONTÉE en ${DIV[G.div].n} !</b>`);if(ub){G.cash+=ub;lines.push(`Primes de montée versées par les sponsors : ${money(ub)}.`)}}
 else if(down&&toN2){G.supp=cl(G.supp-15);G.actio=cl(G.actio-15);lines.push('<b>Relégation en National 2.</b> Le club quitte le monde professionnel.')}
 else if(down){G.div--;G.supp=cl(G.supp-10);G.actio=cl(G.actio-10);lines.push(`<b>Relégation en ${DIV[G.div].n}.</b>`)}
 ourRoll(lines,d.n);aiRoll();
 if(toN2){if(G.actio<=15){G.over='Relégation en National 2 : les actionnaires ont changé les serrures de ton bureau.';G.modal={k:'over',lines};return}G.n2=1;G.dncg=null;G.season++;lines.push('Les actionnaires te laissent une chance de remonter. Prochaine étape : une saison en National 2.');G.modal={k:'n2',lines};return}
 // DNCG
 const dn=dncgReview();lines.push(dn.txt);
 if(dn.over){G.over=dn.over;G.modal={k:'over',lines};return}
 if(!licOK(G.div))lines.push(`<b>Licence club : ton stade ne respecte pas le cahier des charges de la ${DIV[G.div].n}.</b> Tes matchs à domicile seront délocalisés tant que ce n’est pas corrigé (voir l’écran Stade).`);
 if(G.sq.length<18)lines.push('<b>Attention : effectif trop court.</b> Recrute au mercato ou fais signer des jeunes.');
 G.season++;G.pendingSeason=true;G.modal={k:'season',lines};
}
function worldMoves(){
 for(let dv=0;dv<3;dv++){(G.mv.down[dv]||[]).forEach(id=>{G.L[dv]=G.L[dv].filter(x=>x!==id);if(dv>0){G.L[dv-1].push(id);if(id!=='ME')G.clubs[id].div=dv-1}else{if(G.clubs[id])(G.gone=G.gone||{})[id]={n:G.clubs[id].n,s:G.clubs[id].s};delete G.clubs[id]}})}
 for(let dv=0;dv<2;dv++){(G.mv.up[dv]||[]).forEach(id=>{G.L[dv]=G.L[dv].filter(x=>x!==id);G.L[dv+1].push(id);if(id!=='ME')G.clubs[id].div=dv+1})}
 while(G.L[0].length<18){const c=genClub(0,null,R(0,.6));G.clubs[c.id]=c;G.L[0].push(c.id);G.news.unshift(`${c.n} accède à la Ligue 3`)}
}
function ourRoll(lines,dn){const d={n:dn};
 // nos joueurs
 const ret=[],exp=[],loans=[],prog=[];
 G.sq.forEach(p=>{const dlt=ageP(p,1,G.coach.jeu,G.train);if(dlt>=3)prog.push(`${p.n} (+${dlt})`);(p.h=p.h||[]).push([G.season+1,p.r]);
  (p.sh=p.sh||[]).push({s:G.season,d:d.n,mj:p.mj,g:p.g,pd:p.pd||0,m:p.mj?Math.round(p.nt/p.mj*10)/10:null});Object.assign(p,{g:0,mj:0,pd:0,nt:0,cj:0,sus:0,inj:0,tl:0,fit:100});p.ct--;
  if(p.loan)loans.push(p);else if(p.age>=35||(p.age>=33&&Math.random()<.35))ret.push(p);else if(p.ct<=0)exp.push(p)});
 ret.forEach(p=>leaveClub(p,'retraite'));exp.forEach(p=>leaveClub(p,'fin de contrat'));
 const gone=new Set([...ret,...exp,...loans]);G.sq=G.sq.filter(p=>!gone.has(p));exp.forEach(p=>{p.ct=0;G.free.push(p)});
 let ind=0;exp.forEach(p=>{if(p.aca&&p.age<=23)ind+=150e3*sq2()});if(ind){G.cash+=ind;lines.push(`Indemnités de formation pour nos jeunes partis libres : ${money(ind)}.`)}
 if(prog.length)lines.push(`Belles progressions : ${prog.slice(0,5).map(esc).join(', ')}.`);
 if(ret.length)lines.push(`Retraite : ${ret.map(p=>esc(p.n)).join(', ')}.`);
 if(exp.length)lines.push(`Fin de contrat, départ libre : ${exp.map(p=>esc(p.n)).join(', ')}.`);
 if(loans.length)lines.push(`Retour de prêt chez leur club : ${loans.map(p=>esc(p.n)).join(', ')}.`);
 // prêtés revenant
 const back=[];Object.values(G.clubs).forEach(c=>{c.sq=c.sq.filter(p=>{if(p.lo==='ME'){p.lo=null;ageP(p,0,50,1);p.r=Math.min(p.pot,p.r+RI(1,3));own(p);G.sq.push(p);back.push(p);return false}return true})});
 if(back.length)lines.push(`Retour de nos prêtés : ${back.map(p=>`${esc(p.n)} (note ${p.r})`).join(', ')}.`);
 // académie
 const left=[];G.acad.forEach(k=>{k.age++;k.r=Math.round(Math.min(k.pot,k.r+RI(3,6)+G.form+lv('int')+(G.coach.jeu-50)/15+G.train*.5))});
 G.acad=G.acad.filter(k=>{if(k.age>16){left.push(k);return false}return true});
 if(left.length)lines.push(`Académie : faute de contrat pro, ${left.map(k=>esc(k.n)).join(', ')} quitte${left.length>1?'nt':''} le club.`);
 let nw=0;for(let i=0;i<2+G.form+lv('int')&&G.acad.length<acadCap();i++){G.acad.push(genKid(10));nw++}if(nw)lines.push(`Nouvelle promotion U11 : ${nw} enfant${nw>1?'s':''}.`);
 G.debt=Math.round(G.debt*1.05); // intérêts : 5 % par an
}
function aiFill(c,n){const T={GB:3,DC:4,DG:2,DD:2,MDC:2,MC:3,MOC:1,MG:1,MD:1,BU:2,AG:1,AD:1};while(c.sq.length<n){const ro=Object.keys(T).sort((x,y)=>c.sq.filter(p=>rl(p)===x).length/T[x]-c.sq.filter(p=>rl(p)===y).length/T[y])[0],lvl=Math.round(LVL[c.div]-2-R(0,6)+(c.bt!=null?(c.bt-.5)*6:0)),p=mkP(ROLES[ro][0],lvl,RI(20,29),lvl+RI(0,4),null,ro);p.ct=RI(1,3);c.sq.push(p)}}
function aiRoll(){
 Object.values(G.clubs).forEach(c=>{c.sq=c.sq.filter(p=>{if(p.lo)return true;ageP(p,0,c.tac,1);p.ct--;if(p.age>=35||(p.age>=33&&Math.random()<.35))return false;if(p.ct<=0){if(Math.random()<.65){p.ct=RI(1,3);return true}G.free.push(p);return false}return true});
  for(let i=0;i<2;i++){const lvl=LVL[c.div]-8+R(0,5);c.sq.push(mkP(pick(['D','M','A','G']),lvl,18,lvl+RI(4,12)))}
  aiFill(c,22);
  // budget : retour vers le rang structurel du club dans sa division (pas d'inflation infinie)
  const bd=DIV[c.div].bud,lo=Math.log(bd[0]),hi=Math.log(bd[1]);if(c.bt==null||c.bdiv!==c.div){c.bt=cl((Math.log(Math.max(c.bud*(c.bdiv!=null&&c.bdiv<c.div?2:1),bd[0]))-lo)/(hi-lo),0,1);c.bdiv=c.div}
  {const tb=G.tab&&G.tab[c.div]?table(c.div):null,rk=tb?tb.findIndex(t=>t.id===c.id)+1:9;c.bt=cl(c.bt+(rk&&rk<=4?.03:rk>=15?-.03:0)+R(-.02,.02),0,1)}
  const tgt=Math.exp(lo+c.bt*(hi-lo));c.bud=Math.round(cl(c.bud*.4+tgt*.6*R(.92,1.08),bd[0]*.7,bd[1]*1.2)/1e5)*1e5;c.s=clubStr(c)});
 G.free=G.free.filter(p=>p.age<35).slice(-70);
}
function worldFast(){G.L.forEach(a=>shuffle(a));const fx=[0,1,2].map(()=>rr(18));G.tab=[0,1,2].map(d=>Object.fromEntries(G.L[d].map(id=>[id,{P:0,W:0,D:0,L:0,F:0,A:0,pts:0}])));
 for(let r=0;r<34;r++)for(let d=0;d<3;d++)fx[d][r].forEach(([a,b])=>{const A=G.L[d][a],B=G.L[d][b],[x,y]=aiM(A,B);rec(G.tab[d],A,B,x,y)});
 G.poRes=[];playoffs();worldMoves();aiRoll();aiWindow()}
function n2Season(){const lines=[],y=2025+G.season;G.year=y;
 const big=G.sq.filter(p=>p.w>150e3&&!p.loan&&Math.random()<.6);big.forEach(p=>{leaveClub(p,'relégation');G.sq=G.sq.filter(x=>x!==p);p.ct=1;G.free.push(p)});
 if(big.length)lines.push(`Clause de relégation activée : ${big.map(p=>esc(p.n)).join(', ')} quitte${big.length>1?'nt':''} le club.`);
 while(G.sq.length<18){const pos=['G','D','D','M','M','A'].find(ps=>G.sq.filter(p=>p.pos===ps).length<({G:2,D:6,M:6,A:4})[ps])||'M',r=LVL[0]-RI(5,9),p=mkP(pos,r,RI(18,24),r+RI(2,10));p.w=25e3;p.ct=2;p.from='National 2';own(p);G.sq.push(p)}
 G.sq.forEach(p=>{p.mj=RI(10,30);p.g=p.pos==='A'?RI(3,14):p.pos==='M'?RI(0,6):RI(0,2);p.nt=p.mj*R(6.2,7.2)});
 const bal=Math.round(.7e6+G.supp*6e3-wageBill()*CH*.85-infUpkeep()*.6-.3e6);G.cash+=bal;lines.push(`Bilan financier de la saison amateur : ${money(bal)}.`);
 const s=xiAvg()+(G.coach.tac-50)*.1+G.train*1.2,rk=cl(Math.round((51-s)/1.4+R(-3,3))+1,1,16);
 lines.unshift(`Saison ${y}-${y+1} en National 2 : <b>${rk===1?'1er':rk+'e'}</b> du groupe.`);
 const ts=[...G.sq].sort((a,b)=>b.g-a.g)[0];G.hist.push({s:G.season,y,d:'National 2',r:rk,b:ts?`${ts.n} (${ts.g})`:''});
 worldFast();ourRoll(lines,'National 2');G.season++;
 if(rk===1){const w=G.L[0].map(id=>G.clubs[id]).sort((a,b)=>a.s-b.s)[0];G.L[0]=G.L[0].filter(x=>x!==w.id);(G.gone=G.gone||{})[w.id]={n:w.n,s:w.s};delete G.clubs[w.id];G.L[0].push('ME');G.div=0;G.n2=0;G.actio=cl(G.actio+15);G.supp=cl(G.supp+12);
  celebrate('Remontée en Ligue 3','up','Un an au purgatoire, et le club retrouve le monde professionnel.');lines.push('<b>Premier du groupe : remontée en Ligue 3 !</b>');G.modal={k:'season',lines}}
 else{G.actio=cl(G.actio-8);lines.push(rk<=4?'Pas loin… mais seul le premier remonte.':'Une saison difficile chez les amateurs.');if(G.actio<=0){G.over='Les actionnaires jettent l’éponge après cette saison en National 2.';G.modal={k:'over',lines}}else G.modal={k:'n2',lines}}}
function projProd(){const d=DIV[G.div];return d.tv+(G.spons?spTotal():d.sp)+Math.min(G.cap,d.dem*(.55+G.supp/90))*d.ref*17+(G.supp+G.media)*d.mer*34/100+G.loges*d.loge*17}
function dncgReview(){
 const d=DIV[G.div],prod=projProd(),ms=wageBill()*CH,ratio=ms/prod,owed=G.dues.reduce((a,x)=>a+x.amt,0)-G.recv.reduce((a,x)=>a+x.amt,0),net=G.cash-owed-G.debt*.15;
 G.dncg=null;const pct=Math.round(ratio*100);
 if(net<-.6e6*d.dm&&ratio>.85){if(G.div===0)return {over:'La DNCG prononce la rétrogradation administrative : le club ne peut pas repartir en Ligue 3. Tu rends les clés.'};
  const me=G.L[G.div].indexOf('ME');G.L[G.div].splice(me,1);const lower=G.L[G.div-1].map(id=>G.clubs[id]).sort((a,b)=>b.s-a.s)[0];G.L[G.div-1]=G.L[G.div-1].filter(x=>x!==lower.id);G.L[G.div].push(lower.id);lower.div=G.div;G.div--;G.L[G.div].push('ME');
  G.dncg={cap:Math.round(wageBill()*.9),ban:true};return {txt:`<b>DNCG : rétrogradation administrative en ${DIV[G.div].n}</b> (masse salariale = ${pct} % des produits, trou de ${money(-net)}). Encadrement et interdiction de recruter.`}}
 if(ratio>.8||net<0){G.dncg={cap:Math.round(wageBill()),ban:net<-.2e6*d.dm};return {txt:`<b>DNCG : encadrement de la masse salariale</b>${G.dncg.ban?' et <b>interdiction de recruter à titre onéreux</b>':''} (masse salariale chargée = ${pct} % des produits prévus).`}}
 if(ratio>.7)return {txt:`DNCG : avertissement. Masse salariale chargée = ${pct} % des produits prévus.`};
 return {txt:`DNCG : budget validé sans mesure (${pct} % des produits en salaires chargés).`};
}
const playerWages=()=>G.sq.reduce((a,p)=>a+(p.lo?0:p.w),0);
const medSal=()=>(MEDS.doc.sal[G.med.doc]+MEDS.kine.sal[G.med.kine])*sq2();
const scoutSal=()=>G.scouts.reduce((a,s)=>a+s.sal,0);
const acadCost=()=>G.acad.length*5e3*sq2();
const wageBill=()=>playerWages()+G.coach.sal;

/* ---------- Recrutement ---------- */
function genScout(){const lv=RI(1,5);return {id:uid(),n:pname(),lv,sal:Math.round((20e3+lv*15e3)*sq2()/1e3)*1e3,reg:null,wk:0}}
function scoutFind(s){
 const g=REG[s.reg],L=LVL[G.div];let p,cid,club;
 if(s.reg==='loc'){const cands=[];G.L.forEach((ids,dv)=>{if(dv>G.div)return;ids.forEach(id=>{if(id==='ME')return;G.clubs[id].sq.forEach(q=>{if(q.r>=L-6&&q.r<=L+6&&!q.lo&&(q.age<=24||q.ct<=1))cands.push([q,id])})})});if(!cands.length)return null;[p,cid]=pick(cands);club=G.clubs[cid].n}
 else{const young=Math.random()<g.y;const ab=DB&&G.useDb?DB.pl.filter(x=>g.nat.some(n=>new RegExp(n.slice(0,5),'i').test(x[7]))&&x[5]<=L+6&&x[4]<=30):[];
  if(ab.length){const x=pick(ab);p=dbToP(x);club=x[1]}else{p=genPlayer(G.div,null,young);p.r=Math.round(cl(p.r+g.rb+R(-2,2)+s.lv*.6,30,95));p.pot=Math.round(cl(Math.max(p.r,p.pot+g.pb+(young?RI(0,6):0)+s.lv),30,95));p.nat=pick(g.nat);p.w=Math.round(wageOf(p)*.7/1e3)*1e3;club=pick(EUC)}
  p.club=club;cid='ABR';G.abroad.push(p)}
 const w=2*(6-s.lv)+1,miss=s.lv<=2&&Math.random()<.3?(Math.random()<.5?-w:w):0,rl=p.r-RI(0,w-1)+miss,pl=p.pot-RI(0,w+1)+miss;
 return {p,cid,club,disc:g.pm,rl,rh:rl+w-1,pl,ph:pl+w+1,by:s.n,lv:s.lv,reg:s.reg,wk:0}}

/* ---------- Négociations ---------- */
/* Intérêt du joueur pour notre projet : division, temps de jeu, standing, situation, âge, rivalité */
function playTime(p){const L=xi();let best=null;L.forEach(x=>{const f=fit(p,x.sl);if(f<.85||x.p===p)return;const mine=p.r-(1-f)*35,theirs=x.p?x.p.r-x.off:0,d=mine-theirs;if(!best||d>best.d)best={d,sl:x.sl,who:x.p}});
 if(!best)return {k:'rem',sl:null};return {k:best.d>=1?'tit':best.d>=-4?'rot':'rem',sl:best.sl,who:best.who}}
function myRank(){try{if(!G.tab||!G.tab[G.div])return 0;const T=table(G.div);if(!T.length||T.every(t=>!t.P))return 0;return T.findIndex(t=>t.id==='ME')+1}catch(e){return 0}}
function interest(p,cid){
 const rg=srng(hsh(String(p.id)+'|'+G.season+'|'+(cid==='ME'?'me':'in'))),why=[];let s=55+(rg()-.5)*16;if(p.amb==null)p.amb=Math.round(4+rg()*14);
 const lvl=LVL[G.div],gap=p.r-lvl,pt=playTime(p),rk=myRank();
 if(cid==='ME'){s=52+(p.mor-60)*.5;if(xiIds().has(p.id)){s+=8;why.push(['+','Titulaire chez nous'])}else{s-=12;why.push(['-','Ne joue pas assez'])}
  if(p.mor<40)why.push(['-','Moral au plus bas']);else if(p.mor>75)why.push(['+','Se sent bien au club'])}
 else{const cd=cid==='FREE'?null:cid==='ABR'?G.div:(G.clubs[cid]?G.clubs[cid].div:G.div);
  if(cd!=null){const d=G.div-cd;if(d>0){s+=10*d;why.push(['+',`Monter d’une division`])}else if(d<0){s+=d*(16+p.amb);why.push(['-',`Descendre en ${DIV[G.div].n}`])}}
  if(pt.k==='tit'){s+=p.age<24?12:8;why.push(['+',`Serait titulaire (${pt.sl})`])}else if(pt.k==='rot'){why.push(['=',`Concurrence au poste ${pt.sl}`])}else{s-=p.age<21?5:14;why.push(['-','Pas sûr de jouer'])}
  if(cid==='FREE'){s+=6;why.push(['+','Sans club, il cherche un projet'])}
  else if(G.clubs[cid]){const c=G.clubs[cid];if(!bestXI(c.sq,c.f,false).some(x=>x.p===p)){s+=10;why.push(['+','Remplaçant dans son club'])}}
  if(cid===G.rival){s-=25;why.push(['-','Joue chez le rival : passer chez vous serait une trahison'])}
  if(p.age>=31){s+=6;why.push(['+','Cherche un dernier contrat'])}}
 if(gap>6){const k=(gap-6)*(1.4+p.amb/10);s-=k;if(k>3)why.push(['-',`Se sent au-dessus de la ${DIV[G.div].n}`])}
 if(rk&&rk<=3){s+=6;why.push(['+','Club en haut du classement'])}else if(rk>=16){s-=7;why.push(['-','Club en danger au classement'])}
 if(G.eu){s+=8;why.push(['+','Coupe d’Europe'])}
 s+=(G.media-50)/6+(G.coach.hum-50)/12;if(G.media>=70)why.push(['+','Club médiatisé']);if(G.media<35)why.push(['-','Club peu exposé']);
 if(G.dncg&&cid!=='ME'){s-=5;why.push(['-','Club sous surveillance de la DNCG'])}
 return {s:Math.round(cl(s,0,100)),why,pt}}
const intLbl=s=>s>=70?['Très intéressé','ok']:s>=55?['Intéressé','ok']:s>=40?['Hésitant','']:s>=25?['Réticent','ko']:['Pas intéressé','ko'];
/* Prix plancher caché du club vendeur */
function floorFee(p,cid){if(cid==='FREE')return 0;const rg=srng(hsh(String(p.id)+'|fee|'+G.season));let f=p.ct>=3?1.15:p.ct===2?1:.7;
 if(cid==='ABR')f*=1.1;else{const c=G.clubs[cid];if(c){const t3=[...c.sq].sort((a,b)=>b.r-a.r).slice(0,3);if(t3.includes(p))f*=1.3;if(c.div>G.div)f*=1.12;if(cid===G.rival)f*=1.5;const bd=DIV[c.div].bud;if(c.bud<bd[0]*1.1)f*=.88}}
 if(p.age>=31)f*=.85;if(new Date(curD()).getMonth()<=1)f*=1.15;f*=.92+rg()*.16;return Math.round(val(p)*f/1e4)*1e4}
function askFee(p,cid){return Math.round(floorFee(p,cid)*1.15/1e4)*1e4}
function demand(p,cid){const cd=cid==='ABR'||cid==='FREE'?G.div:(G.clubs[cid]?G.clubs[cid].div:G.div),diff=cd-G.div;let w=Math.max(p.w*1.1,wageOf(p))*(diff>0?1+.35*diff:diff<0?.95:1);if(cid==='ME')w=Math.max(p.w*1.15,wageOf(p)*1.05);return Math.round(w/1e3)*1e3}
function startNeg(cid,id,disc){const p=cid==='ME'?S(id):findP(cid,id);if(!p)return;
 const I=interest(p,cid),rg=srng(hsh(String(p.id)+'|neg|'+G.season));
 neg={cid,id,disc:disc||1,stage:cid==='ME'||cid==='FREE'?'player':'club',tries:0,ptries:0,yrs:cid==='ME'?3:Math.min(4,Math.max(2,p.age<26?4:p.age>30?2:3)),inst:true,msg:'',I};
 const fl=floorFee(p,cid);neg.floor=Math.round(fl*neg.disc/1e4)*1e4;neg.ask=Math.round(fl*(1.08+rg()*.17)*neg.disc/1e4)*1e4;
 neg.dem=Math.round(demand(p,cid)*(1+Math.max(0,60-I.s)/80)*(I.s>=75?.95:1)/1e3)*1e3;neg.res=Math.round(neg.dem*(.88+rg()*.12)/1e3)*1e3;
 if(cid!=='ME'&&cid!=='FREE'&&cid!=='ABR'&&G.clubs[cid]){const c=G.clubs[cid],t3=[...c.sq].sort((a,b)=>b.r-a.r).slice(0,3);if(t3.includes(p)&&p.ct>=2&&rg()<.5)neg.nfs=1}
 if(cid!=='ME'&&p.r>=LVL[G.div]+2&&rg()<.35){const o=Object.values(G.clubs).filter(c=>c.id!==cid&&c.div>=G.div&&c.bud*.15>=val(p)*.8);if(o.length){neg.rival=pick(o).n}}
 if(I.s<20||(I.s<30&&rg()<.5)){neg.stage='done';neg.msg=cid==='ME'?`${p.n} ne veut pas prolonger. Il étudiera les offres en fin de contrat.`:`${p.n} ne veut pas entendre parler de ton club. Son agent a raccroché.`}}
function negClub(f){const p=findP(neg.cid,neg.id),fee=Math.round(neg.ask*f/1e4)*1e4;
 if(G.dncg&&G.dncg.ban&&fee>0){neg.msg='La DNCG t’interdit de recruter à titre onéreux.';return}
 if(neg.nfs&&fee<neg.floor*1.5){neg.tries++;neg.msg=neg.tries>=3?'Le club met fin aux discussions : il n’est pas vendeur.':`« Il n’est pas à vendre. » Seule une offre hors norme (au moins ${money(Math.round(neg.floor*1.5/1e4)*1e4)}) pourrait les faire changer d’avis.`;if(neg.tries>=3)neg.stage='done';return}
 if(fee>=neg.floor){neg.fee=fee;neg.stage='player';neg.msg=`Accord avec le club pour ${money(fee)}. Reste à convaincre le joueur.`;return}
 neg.tries++;
 if(fee>=neg.floor*.85&&neg.tries<3){neg.ask=Math.round(neg.floor*(1+Math.random()*.06)/1e4)*1e4;neg.msg=`Offre refusée, mais le club fait une contre-proposition à ${money(neg.ask)}.`;return}
 neg.msg=neg.tries>=3?'Le club met fin aux discussions.':neg.tries===2?'Nouveau refus. Le club commence à perdre patience.':'Offre refusée : on est loin du compte.';if(neg.tries>=3)neg.stage='done'}
function negPlayer(f){const p=neg.cid==='ME'?S(neg.id):findP(neg.cid,neg.id),w=Math.round(neg.dem*f/1e3)*1e3;
 const bill=wageBill()-(neg.cid==='ME'?p.w:0)+w;if(G.dncg&&G.dncg.cap&&bill>G.dncg.cap){neg.msg=`Impossible : la DNCG plafonne ta masse salariale à ${money(G.dncg.cap)} (tu serais à ${money(bill)}).`;return}
 {const res=neg.res*(neg.rival&&neg.ptries>0?1.12:1),ok=w>=res&&Math.random()<cl(.35+neg.I.s/80,.5,.97);
 if(!ok){neg.ptries++;if(neg.ptries>=3||(neg.rival&&neg.ptries>=2&&Math.random()<.5)){neg.stage='done';neg.msg=neg.rival&&neg.cid!=='ME'?`${p.n} a signé à ${neg.rival}.`:neg.cid==='ME'?`${p.n} refuse de prolonger.`:`${p.n} a choisi un autre projet.`;return}
  if(w>=res){neg.msg=`${p.n} hésite encore… Il demande à réfléchir. Une dernière marque de confiance pourrait le décider.`;return}
  const nd=Math.round(Math.max(neg.dem,res*1.03)/1e3)*1e3;neg.msg=`Refusé. Son agent fait savoir qu’il ne descendra pas sous ${money(nd)} par saison${neg.rival&&neg.cid!=='ME'?` : ${neg.rival} est aussi sur le coup`:''}.`;neg.dem=nd;return}}
 const bonus=Math.round(w*(neg.cid==='FREE'?.5:.15)),fee=neg.fee||0,agent=Math.round(fee*.08);
 if(neg.cid==='ME'){p.w=w;p.ct+=neg.yrs;G.cash-=bonus;p.mor=cl(p.mor+10);log(`${p.n} prolonge de ${neg.yrs} an${neg.yrs>1?'s':''} (${money(w)}/saison brut, prime ${money(bonus)}).`);neg.stage='done';neg.msg='Signature !';return}
 const now=neg.inst?Math.round(fee*.4):fee;if(fee)setRec('tin',fee,`${p.n} pour ${money(fee)} (${G.year}-${G.year+1})`);if(G.sea)G.sea.tin+=fee;G.cash-=now+agent+bonus;if(neg.inst&&fee>now){const r=fee-now;G.dues.push({s:G.season+1,amt:Math.round(r/2),lbl:p.n},{s:G.season+2,amt:r-Math.round(r/2),lbl:p.n})}
 let ind=0;if(neg.cid==='FREE'&&p.age<=23){ind=Math.round(120e3*sq2());G.cash-=ind}
 const from=neg.cid==='ABR'?p.club:neg.cid==='FREE'?'libre':G.clubs[neg.cid].n;removeP(neg.cid,p);if(G.clubs[neg.cid])G.clubs[neg.cid].bud+=fee;
 G.short=G.short.filter(x=>x.p.id!==p.id);p.w=w;p.ct=neg.yrs;p.from=from;own(p);G.sq.push(p);G.supp=cl(G.supp+2);G.coach.conf=cl(G.coach.conf+4);setForm();
 log(`Signature de ${p.n} (${rl(p)}, ${p.r}) : ${fee?money(fee)+(neg.inst?' (40 % maintenant)':'')+', ':''}${money(w)}/saison sur ${neg.yrs} ans, agent ${money(agent)}, prime ${money(bonus)}${ind?', indemnité de formation '+money(ind):''}.`);
 G.news.unshift(`${p.n} rejoint ${G.club.name}${fee?' ('+money(fee)+')':''}`);neg.stage='done';neg.msg='Signature !'}
function loanOut(p){const c=shuffle(G.L.flatMap((ids,dv)=>dv<=G.div?ids.filter(x=>x!=='ME'):[]).map(id=>G.clubs[id]))[0];if(!c)return;G.sq=G.sq.filter(x=>x!==p);p.lo='ME';c.sq.push(p);log(`${p.n} est prêté à ${c.n} jusqu’à la fin de saison.`)}
const loanedOut=()=>Object.values(G.clubs).flatMap(c=>c.sq.filter(p=>p.lo==='ME').map(p=>({p,c})));

/* ---------- Données réelles ---------- */
function buildDB(){const M=[setup.m0,setup.m1,setup.m2].filter(Boolean),keep=setup.raw.filter(x=>M.includes(x[2])),oth=setup.raw.filter(x=>!M.includes(x[2])&&x[5]>=48&&x[5]<=84).sort(()=>Math.random()-.5).slice(0,2500);
 DB={map:{0:setup.m0||'',1:setup.m1||'',2:setup.m2||''},pl:[...keep,...oth].map((x,i)=>{x=[...x];x[9]=i;return x})};
 try{localStorage.setItem('tribune-db',JSON.stringify(DB))}catch(e){alertMsg='Base trop volumineuse pour être sauvegardée : elle sera perdue si tu recharges la page.'}setup.raw=null}
const col=(o,...ns)=>{for(const n of ns){const v=o[n];if(v!==undefined&&v!==null&&v!=='')return v}return ''};
const mapPos=v=>{const t=(String(v).split(/[,\s/]+/).filter(Boolean)[0]||'').toUpperCase();if(/^(GK|G|GB|GOALKEEPER|GARDIEN)$/.test(t))return 'G';if(/^(CB|LB|RB|LWB|RWB|SW|D|DC|DG|DD|DEF|DEFENDER|DÉFENSEUR)$/.test(t))return 'D';if(/^(ST|CF|LW|RW|LF|RF|A|ATT|BU|AT|FORWARD|ATTACKER|ATTAQUANT)$/.test(t))return 'A';return 'M'};
function loadPapa(){return window.Papa?Promise.resolve():new Promise((ok,ko)=>{const sc=document.createElement('script');sc.src='https://cdnjs.cloudflare.com/ajax/libs/PapaParse/5.4.1/papaparse.min.js';sc.onload=ok;sc.onerror=ko;document.head.appendChild(sc)})}
function importCSV(file){const st=t=>{setup.st=t;const el=$('#dbst');if(el)el.textContent=t};st('Préparation de la lecture…');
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
