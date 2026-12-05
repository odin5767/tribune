/* ---------- Moteur de match ---------- */
function pseudoXI(name,s){const r=srng(hsh(name)),out=[];const N={G:1,D:4,M:4,A:2};
 PO.forEach(pos=>{for(let i=0;i<N[pos];i++){const p={id:'x'+hsh(name+pos+i),n:pick(FN)+' '+pick(LN),pos,r:Math.round(s+(r()-.5)*8),age:25};p.o=genOff(pos);out.push({p,pos,e:p.r})}});return out}
function oppSide(opp,oppS){const c=G.clubs[opp];let xi,name=clubName(opp)||opp,bonus=0;
 if(c){xi=bestXI(c.sq,c.f,false);const base=avgE(xi);bonus=oppS-base;xi=xi.filter(x=>x.p)}else{xi=pseudoXI(name,oppS);bonus=0}
 return {name,me:false,xi,bench:c?c.sq.filter(p=>!xi.some(x=>x.p===p)).sort((a,b)=>b.r-a.r).slice(0,7):[],bonus}}
function engine(A,B,hb){
 const sides=[A,B];sides.forEach((S,i)=>{S.on=S.xi.map(x=>({p:x.p,pos:x.pos,e:x.e,min:0,y:0,out:false}));S.subs=0;S.red=0;S.g=0;S.sh=0;S.sot=0;S.pos=0;S.home=i===0});
 const ev=[],end=90+RI(2,5),at=(s,k)=>s.p?atv(s.p,k)+(s.e-s.p.r):s.e;
 const pw=S=>{const a=S.on.filter(x=>!x.out);return a.reduce((t,x)=>t+x.e,0)/11+S.bonus+(S.home?hb:0)-S.red*2.5};
 const pickW=(arr,f)=>{const t=arr.reduce((a,x)=>a+Math.max(.01,f(x)),0);let q=Math.random()*t;for(const x of arr){q-=Math.max(.01,f(x));if(q<=0)return x}return arr[arr.length-1]};
 const live=S=>S.on.filter(x=>!x.out);
 const gk=S=>live(S).find(x=>x.pos==='G')||live(S)[0];
 const sub=(S,o,m,why)=>{if(S.subs>=5||!S.bench.length)return;const bi=S.bench.findIndex(p=>p.pos===o.pos&&!p.inj&&!p.sus);const p=bi>=0?S.bench.splice(bi,1)[0]:(o.pos==='G'?null:S.bench.shift());if(!p)return;S.subs++;o.out=true;o.min=m;S.on.push({p,pos:o.pos,e:p.r-(S.me?Math.max(0,85-(p.fit??100))/4:0),min:0,y:0,out:false,in:m});ev.push({m,t:'sub',me:S.me?1:0,txt:`${why} : ${short(p.n)} remplace ${short(o.p.n)}`})};
 for(let m=1;m<=end;m++){
  if(m>55)sides.forEach(S=>live(S).forEach(x=>{if(x.p)x.e-=(1.2-atv(x.p,'PHY')/100)*.06}));
  if(m===62||m===72||m===80)sides.forEach(S=>{const tired=live(S).filter(x=>x.pos!=='G').sort((a,b)=>(a.e-(a.p?a.p.r:0))-(b.e-(b.p?b.p.r:0)))[0];const losing=S.g<sides[S===A?1:0].g;if(tired&&(Math.random()<.75||losing))sub(S,tired,m,losing&&m>70?'Changement offensif':'Changement')});
  const pa=pw(A),pb=pw(B),pA=1/(1+Math.exp(-(pa-pb)/22));const S=Math.random()<pA?A:B,O=S===A?B:A;S.pos++;
  if(Math.random()>.56)continue;
  const atk=pickW(live(S).filter(x=>x.pos!=='G'),x=>({A:3,M:2,D:.4})[x.pos]*Math.pow(at(x,'DRI')/60,2));
  const def=pickW(live(O).filter(x=>x.pos!=='G'),x=>({D:3,M:1.2,A:.2})[x.pos]);
  const d=(at(atk,'DRI')*.5+at(atk,'VIT')*.5)-(at(def,'DEF')*.7+at(def,'VIT')*.3)+((S===A?pa-pb:pb-pa))*.35;
  const dw=1/(1+Math.exp(-d/28));if(Math.random()<dw*.6){
   const sh=Math.random()<.55?atk:pickW(live(S).filter(x=>x.pos!=='G'&&x!==atk),x=>({A:3,M:1.5,D:.3})[x.pos]*Math.pow(at(x,'TIR')/60,2));
   const as=sh!==atk?atk:(Math.random()<.5?pickW(live(S).filter(x=>x.pos==='M'&&x!==sh),x=>at(x,'PAS')):null);
   const g=gk(O),q=at(sh,'TIR')-(g?(at(g,'PLO')+at(g,'REF'))/2:40)+((S===A?pa-pb:pb-pa))*.25;
   S.sh++;const onT=Math.random()<cl(.4+q/300,.25,.58);if(onT){S.sot++;if(Math.random()<cl(.37+q/260,.18,.55)){S.g++;ev.push({m,t:'goal',me:S.me?1:0,sc:sh.p,as:as&&as.p,txt:`But de ${sh.p.n}${as?' (passe de '+short(as.p.n)+')':''}${S.me?'':' ('+S.name+')'}`})}
     else ev.push({m,t:'chance',me:S.me?1:0,txt:`Frappe de ${short(sh.p.n)}, ${pick(['arrêt de','parade de','bien capté par'])} ${g?short(g.p.n):'le gardien'}`,sv:g})}
   else if(Math.random()<.4)ev.push({m,t:'chance',me:S.me?1:0,txt:`${pick(['Frappe de','Tête de','Reprise de'])} ${short(sh.p.n)}, ${pick(['à côté','au-dessus','sur le poteau'])}`})}
  else if(Math.random()<.12){const lsh=pickW(live(S).filter(x=>x.pos==='M'||x.pos==='A'),x=>Math.pow(at(x,'TIR')/60,2)),g=gk(O),q=at(lsh,'TIR')-(g?(at(g,'PLO')+at(g,'REF'))/2:40)-12;S.sh++;if(Math.random()<cl(.33+q/220,.15,.5)){S.sot++;if(Math.random()<cl(.2+q/170,.06,.35)){S.g++;ev.push({m,t:'goal',me:S.me?1:0,sc:lsh.p,as:null,txt:`But de ${lsh.p.n} d’une frappe lointaine${S.me?'':' ('+S.name+')'}`})}else ev.push({m,t:'chance',me:S.me?1:0,txt:`Frappe lointaine de ${short(lsh.p.n)}, ${g?short(g.p.n):'le gardien'} détourne`,sv:g})}}
  else if(Math.random()<.09){const f=def;if(f.y){f.out=true;f.min=m;O.red++;ev.push({m,t:'red',me:O.me?1:0,p:f.p,txt:`Deuxième jaune et expulsion de ${f.p.n}`})}else{f.y=1;ev.push({m,t:'yel',me:O.me?1:0,p:f.p,txt:`Carton jaune pour ${f.p.n}`})}}
  if(Math.random()<.0009){const v=pick(live(S).filter(x=>x.p));if(v){ev.push({m,t:'inj',me:S.me?1:0,p:v.p,txt:`${v.p.n} se blesse`});v.out=true;v.min=m;if(S.subs<5&&S.bench.length)sub(S,{...v,out:false,p:v.p},m,'Blessure');v.inj=1}}
  if(Math.random()<.0012){const f=pick(live(O).filter(x=>x.p&&x.pos!=='G'));if(f){f.out=true;f.min=m;O.red++;ev.push({m,t:'red',me:O.me?1:0,p:f.p,txt:`Carton rouge direct pour ${f.p.n}`})}}
 }
 sides.forEach(S=>S.on.forEach(x=>{if(!x.out)x.min=x.in?end-x.in:end;else if(x.in)x.min=x.min-x.in}));
 const tp=A.pos+B.pos||1;return {ev,A,B,poss:Math.round(A.pos/tp*100)}}
