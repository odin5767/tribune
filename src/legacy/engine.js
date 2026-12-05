/* ---------- Moteur de match ---------- */
function pseudoXI(name,s){const r=srng(hsh(name)),out=[];
 FS['4-4-2'].flat().forEach((sl,i)=>{const pos=ROLES[sl][0],p={id:'x'+hsh(name+sl+i),n:pick(FN)+' '+pick(LN),pos,ro:sl,r:Math.round(s+(r()-.5)*8),age:25};p.o=genOff(pos,sl);out.push({p,pos,sl,fit:1,e:p.r})});return out}
function oppSide(opp,oppS){const c=G.clubs[opp];let xi,name=clubName(opp)||opp,bonus=0;
 if(c){xi=bestXI(c.sq,c.f,false);const base=avgE(xi);bonus=oppS-base;xi=xi.filter(x=>x.p)}else{xi=pseudoXI(name,oppS);bonus=0}
 return {name,me:false,xi,f:c?c.f:'4-4-2',sty:c?(c.sty||'pos'):'pos',bench:c?c.sq.filter(p=>!xi.some(x=>x.p===p)&&!p.inj&&!p.sus).sort((a,b)=>b.r-a.r).slice(0,9):[],bonus}}
const EMOD={pos:{pp:6,ar:.86,dq:.02,sq:2,ls:.7},pres:{pp:3,ar:1,oar:.93,oq:-1,fat:1.6},contre:{pp:-7,ar:1.2,dq:.06,sq:6,vit:1},ailes:{dq:.03,sq:1.5,ar:1.03,wide:1},direct:{pp:-4,ar:1.2,dq:.01,sq:3,ls:1.2,air:1},bloc:{pp:-8,ar:1.12,oar:.88,oq:-9,sq:4,fat:.8,ls:.8}};
const EMU={pres:{pos:1.5},pos:{bloc:1.5},contre:{pres:1.5,pos:1},direct:{pres:1},bloc:{contre:1.5},ailes:{bloc:1}};
const ATKW={BU:3,AG:2.6,AD:2.6,MOC:2.4,MG:1.8,MD:1.8,MC:1.3,MDC:.5,DG:.9,DD:.9,DC:.3,GB:0};
const DEFW={DC:3,DG:2,DD:2,MDC:2,MC:1,MG:.8,MD:.8,MOC:.5,AG:.3,AD:.3,BU:.2,GB:0};
const SHW={BU:3,MOC:1.8,AG:1.6,AD:1.6,MC:1,MG:1,MD:1,MDC:.4,DC:.5,DG:.3,DD:.3,GB:0};
const SIDE={DG:'L',MG:'L',AG:'L',DD:'R',MD:'R',AD:'R'},OPP={L:'R',R:'L'};
function engine(A,B,hb){
 const sides=[A,B];sides.forEach((S,i)=>{S.on=S.xi.map(x=>({p:x.p,pos:x.pos,sl:x.sl||(x.p?rl(x.p):'MC'),e:x.e,min:0,y:0,out:false}));S.subs=0;S.red=0;S.g=0;S.sh=0;S.sot=0;S.pos=0;S.home=i===0;
  S.sty=STYL[S.sty]?S.sty:'pos';S.sf=styleFit(S.on,S.sty,S.f||'4-4-2');const k=cl(.5+S.sf*.8,-.2,1.3),m=EMOD[S.sty],sc=(v,d)=>v==null?d:d+(v-d)*k;
  S.M={pp:sc(m.pp,0),ar:sc(m.ar,1),oar:sc(m.oar,1),dq:sc(m.dq,0),sq:sc(m.sq,0),oq:sc(m.oq,0),ls:sc(m.ls,1),fat:sc(m.fat,1),vit:m.vit,air:m.air,wide:m.wide};S.pen=Math.max(0,-S.sf)*3});
 const MU=(a,b)=>(EMU[a.sty]||{})[b.sty]||0;
 const ev=[],end=90+RI(2,5),at=(s,k)=>s.p?atv(s.p,k)+(s.e-s.p.r):s.e;
 const pw=S=>{const a=S.on.filter(x=>!x.out);return a.reduce((t,x)=>t+x.e,0)/11+S.bonus+(S.home?hb:0)-S.red*2.5-S.pen};
 const pickW=(arr,f)=>{if(!arr.length)return null;const t=arr.reduce((a,x)=>a+Math.max(.01,f(x)),0);let q=Math.random()*t;for(const x of arr){q-=Math.max(.01,f(x));if(q<=0)return x}return arr[arr.length-1]};
 const live=S=>S.on.filter(x=>!x.out);
 const gk=S=>live(S).find(x=>x.pos==='G')||live(S)[0];
 const sub=(S,o,m,why)=>{if(S.subs>=5||!S.bench.length)return;let bi=-1,bv=-1e9;S.bench.forEach((p,i)=>{if(p.inj||p.sus)return;const f=fit(p,o.sl);if(o.sl==='GB'&&f<.9)return;const v=p.r-(1-f)*35;if(v>bv){bv=v;bi=i}});if(bi<0)return;
  const p=S.bench.splice(bi,1)[0],f=fit(p,o.sl);S.subs++;o.out=true;o.min=m;S.on.push({p,pos:o.pos,sl:o.sl,e:p.r-(1-f)*35-(S.me?Math.max(0,85-(p.fit??100))/4:0),min:0,y:0,out:false,in:m});ev.push({m,t:'sub',me:S.me?1:0,txt:`${why} : ${short(p.n)} remplace ${short(o.p.n)}`})};
 for(let m=1;m<=end;m++){
  if(m>55)sides.forEach(S=>live(S).forEach(x=>{if(x.p)x.e-=(1.2-atv(x.p,'PHY')/100)*.06*S.M.fat}));
  if(m===62||m===72||m===80)sides.forEach(S=>{const tired=live(S).filter(x=>x.pos!=='G').sort((a,b)=>(a.e-(a.p?a.p.r:0))-(b.e-(b.p?b.p.r:0)))[0];const losing=S.g<sides[S===A?1:0].g;if(tired&&(Math.random()<.75||losing))sub(S,tired,m,losing&&m>70?'Changement offensif':'Changement')});
  const pa=pw(A),pb=pw(B),pA=1/(1+Math.exp(-((pa+A.M.pp)-(pb+B.M.pp))/22));const S=Math.random()<pA?A:B,O=S===A?B:A;S.pos++;
  if(Math.random()>.56*S.M.ar*O.M.oar)continue;
  const adv=(S===A?pa-pb:pb-pa)+MU(S,O)-MU(O,S);
  const atk=pickW(live(S).filter(x=>x.pos!=='G'),x=>(ATKW[x.sl]??1)*(S.M.wide&&SIDE[x.sl]?1.6:1)*(S.M.air&&x.sl==='BU'?1.6:1)*(S.sty==='pos'&&(x.sl==='MOC'||x.sl==='MC')?1.4:1)*Math.pow(at(x,S.M.vit?'VIT':'DRI')/60,2));
  if(!atk)continue;const sd=SIDE[atk.sl];
  const def=pickW(live(O).filter(x=>x.pos!=='G'),x=>(DEFW[x.sl]??1)*(sd&&SIDE[x.sl]===OPP[sd]?2.5:1));if(!def)continue;
  const aerial=S.M.air&&atk.sl==='BU'&&Math.random()<.5;
  const d=aerial?(at(atk,'PHY')*.6+at(atk,'TIR')*.4)-(at(def,'PHY')*.5+at(def,'DEF')*.5)+adv*.35:(S.M.vit?(at(atk,'VIT')*.7+at(atk,'DRI')*.3):(at(atk,'DRI')*.5+at(atk,'VIT')*.5))-(at(def,'DEF')*.7+at(def,'VIT')*.3)+adv*.35;
  const dw=1/(1+Math.exp(-d/28));if(Math.random()<dw*.6+S.M.dq){
   const sh=Math.random()<.55?atk:pickW(live(S).filter(x=>x.pos!=='G'&&x!==atk),x=>(SHW[x.sl]??1)*Math.pow(at(x,'TIR')/60,2))||atk;
   const as=sh!==atk?atk:(Math.random()<.5?pickW(live(S).filter(x=>(x.pos==='M'||SIDE[x.sl])&&x!==sh),x=>at(x,'PAS')):null);
   const g=gk(O),q=at(sh,'TIR')-(g?(at(g,'PLO')+at(g,'REF'))/2:40)+adv*.25+S.M.sq+O.M.oq;
   S.sh++;const onT=Math.random()<cl(.4+q/300,.25,.58);if(onT){S.sot++;if(Math.random()<cl(.37+q/260,.18,.55)){S.g++;const how=aerial?'de la tête':sd&&as&&SIDE[as.sl]?'sur un centre':S.sty==='contre'&&Math.random()<.5?'en contre':'';ev.push({m,t:'goal',me:S.me?1:0,sc:sh.p,as:as&&as.p,txt:`But de ${sh.p.n}${how?' '+how:''}${as?' (passe de '+short(as.p.n)+')':''}${S.me?'':' ('+S.name+')'}`})}
     else ev.push({m,t:'chance',me:S.me?1:0,txt:`${aerial?'Tête':'Frappe'} de ${short(sh.p.n)}, ${pick(['arrêt de','parade de','bien capté par'])} ${g?short(g.p.n):'le gardien'}`,sv:g})}
   else if(Math.random()<.4)ev.push({m,t:'chance',me:S.me?1:0,txt:`${aerial?'Tête':pick(['Frappe','Reprise'])} de ${short(sh.p.n)}, ${pick(['à côté','au-dessus','sur le poteau'])}`})}
  else if(Math.random()<.12*S.M.ls){const lsh=pickW(live(S).filter(x=>x.pos==='M'||x.pos==='A'),x=>Math.pow(at(x,'TIR')/60,2));if(lsh){const g=gk(O),q=at(lsh,'TIR')-(g?(at(g,'PLO')+at(g,'REF'))/2:40)-12;S.sh++;if(Math.random()<cl(.33+q/220,.15,.5)){S.sot++;if(Math.random()<cl(.2+q/170,.06,.35)){S.g++;ev.push({m,t:'goal',me:S.me?1:0,sc:lsh.p,as:null,txt:`But de ${lsh.p.n} d’une frappe lointaine${S.me?'':' ('+S.name+')'}`})}else ev.push({m,t:'chance',me:S.me?1:0,txt:`Frappe lointaine de ${short(lsh.p.n)}, ${g?short(g.p.n):'le gardien'} détourne`,sv:g})}}}
  else if(Math.random()<.09){const f=def;if(f.y){f.out=true;f.min=m;O.red++;ev.push({m,t:'red',me:O.me?1:0,p:f.p,txt:`Deuxième jaune et expulsion de ${f.p.n}`})}else{f.y=1;ev.push({m,t:'yel',me:O.me?1:0,p:f.p,txt:`Carton jaune pour ${f.p.n}`})}}
  if(Math.random()<.0009*(S.M.fat>1.2?1.4:1)){const v=pick(live(S).filter(x=>x.p));if(v){ev.push({m,t:'inj',me:S.me?1:0,p:v.p,txt:`${v.p.n} se blesse`});v.out=true;v.min=m;if(S.subs<5&&S.bench.length)sub(S,{...v,out:false,p:v.p},m,'Blessure');v.inj=1}}
  if(Math.random()<.0012){const f=pick(live(O).filter(x=>x.p&&x.pos!=='G'));if(f){f.out=true;f.min=m;O.red++;ev.push({m,t:'red',me:O.me?1:0,p:f.p,txt:`Carton rouge direct pour ${f.p.n}`})}}
 }
 sides.forEach(S=>S.on.forEach(x=>{if(!x.out)x.min=x.in?end-x.in:end;else if(x.in)x.min=x.min-x.in}));
 const tp=A.pos+B.pos||1;return {ev,A,B,poss:Math.round(A.pos/tp*100)}}
