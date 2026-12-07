// Copie figée des gestionnaires d'événements de src/legacy/ui.js (clic, changement, saisie) avant le passage aux
// actions nommées (src/actions.ts). Référence des tests d'équivalence (tests/unit/actions.test.ts) : ne pas modifier.
document.addEventListener('click',e=>{
 if(e.target.classList&&e.target.classList.contains('ov')&&(sheet||(neg&&neg.stage==='done'))){sheet=null;neg=null;render();return}
 const b=e.target.closest('button');if(!b||b.disabled)return;const ds=b.dataset;
 if(!G&&ds.load){SLOT=+ds.load;G=load();try{localStorage.setItem('tribune-cur',SLOT)}catch(x){}render();return}
 if(ds.cr){const [k,v]=ds.cr.split('|');(G?(G.club.cr=G.club.cr||{sh:0,pat:1,sym:0,jp:1}):setup.cr)[k]=+v;if(G)act();else render();return}
 if(G&&ds.icol){const [a,b2]=COLS[+ds.icol];G.club.c1=a;G.club.c2=b2;act();return}
 if(!G&&ds.slot){SLOT=+ds.slot;render();return}if(!G&&ds.diff){setup.diff=+ds.diff;render();return}
 if(!G){if(b.id==='dbclear'){try{localStorage.removeItem('tribune-db')}catch(x){}DB=null;setup.st='';render()}else if(ds.prof){setup.p=+ds.prof;render()}else if(ds.col){setup.c=+ds.col;render()}else if(b.id==='start')newGame();return}
 if(b.id==='lvfast'&&live){clearInterval(live.t);live.t=setInterval(()=>{live.m=Math.min(90,live.m+1);if(live.m>=90)clearInterval(live.t);liveDraw()},25);return}
 if(b.id==='lvskip'&&live){clearInterval(live.t);live.m=90;live.skip=1;liveDraw();return}
 if(b.id==='lvnext'){clearInterval(live&&live.t);live=null;liveQ.shift();render();return}
 if(b.id==='tutook'){G.tuto=2;act();return}
 if(ds.hon){const l=G.legends[+ds.hon];l.hon=1;G.supp+=4;G.media+=2;rel('ultra',6,`Tu as rendu hommage à ${l.n}`);log(`Hommage à ${l.n} avant le match : le stade se lève.`);act();return}
 if(b.id==='celebok'){G.celeb.shift();act();return}
 if(ds.sheet){sheet={id:ds.sheet,cid:ds.scid||null};clubSheet=null;render();return}
 if(ds.club){clubSheet=ds.club;render();return}if(b.id==='clubclose'){clubSheet=null;render();return}
 if(ds.sp){const [k,id]=ds.sp.split('|'),o=G.spons.off[k].find(x=>x.id===id);if(o){G.spons.c[k]={...o};G.spons.off[k]=[];if(o.risky){G.media-=6;G.supp-=3}G.sponsor=spTotal();log(`${SLOTS[k].n} : contrat signé avec ${o.b} (${money(o.a)} par saison, ${o.y} saison${o.y>1?'s':''}).`);G.news.unshift(`${o.b} devient partenaire de ${G.club.name}`)}act();return}
 if(ds.spc){const k=ds.spc;G.spons.comp[k]=1;const before=G.spons.off[k].length;G.spons.off[k]=G.spons.off[k].filter(()=>Math.random()>.25).map(o=>({...o,a:Math.round(o.a*R(.97,1.2)/1e3)*1e3}));log(`Mise en concurrence pour l’emplacement ${SLOTS[k].n.toLowerCase()} : ${G.spons.off[k].length} offre${G.spons.off[k].length>1?'s':''} restante${G.spons.off[k].length>1?'s':''} sur ${before}.`);act();return}
 if(ds.sort){if(srch.sort===ds.sort)srch.dir*=-1;else{srch.sort=ds.sort;srch.dir=-1}srch.page=0;render();return}
 if(b.id==='pgn'){srch.page++;render();return}if(b.id==='pgp'){srch.page--;render();return}
 if(ds.cmp){const [cid,id]=ds.cmp.split('|');const i=cmp.findIndex(c=>c.id===id);if(i>=0)cmp.splice(i,1);else{cmp.push({cid,id});if(cmp.length>2)cmp.shift()}render();return}
 if(b.id==='cmpgo'){cmpOpen=true;render();return}if(b.id==='cmpclose'){cmpOpen=false;render();return}if(b.id==='cmpclr'){cmp=[];render();return}
 if(ds.load){SLOT=+ds.load;G=load();try{localStorage.setItem('tribune-cur',SLOT)}catch(x){}tab='bureau';liveQ=[];render();return}
 if(ds.saveto){const n=+ds.saveto;try{localStorage.setItem(slotKey(n),JSON.stringify(G))}catch(x){}SLOT=n;save();render();return}
 if(ds.del){const n=+ds.del;if(delAsk===n){try{localStorage.removeItem(slotKey(n))}catch(x){}delAsk=0}else delAsk=n;render();return}
 if(b.id==='expgo'){expTxt=JSON.stringify(G);render();return}
 if(b.id==='expcopy'){navigator.clipboard.writeText(expTxt).then(()=>{b.textContent='Copié !'}).catch(()=>{const t=$('#exptxt');t.select();b.textContent='Sélectionné : Ctrl+C'});return}
 if(b.id==='impgo'){try{const g=migrate(JSON.parse($('#imptxt').value));if(!g||!g.club||!g.sq)throw 0;G=g;save();tab='bureau';render()}catch(x){$('#impmsg').textContent='Code invalide.'}return}
 if(b.id==='newgame'){G=null;tab='bureau';render();return}
 if(b.id==='closeSheet'){sheet=null;render();return}
 if(ds.tab){tab=ds.tab;render();return}
 if(ds.flt){flt=ds.flt;render();return}if(ds.mflt){mflt=ds.mflt;render();return}if(ds.lt){ltab=+ds.lt;render();return}
 if(ds.ch!=null){const ev=G.pending[0];if(!ev||ev.out!=null)return;const c=E[ev.id].ch(ev.c)[+ds.ch];ev.out=c.f(ev.c)||'';log(`${E[ev.id].t} : ${c.l.toLowerCase()}.`);if(G.actio<=0){G.over='Les actionnaires ont voté ta révocation.';G.modal={k:'over'}}act();return}
 if(b.id==='nd'){G.pending.shift();act();return}
 if(b.id==='go'){advance();return}
 if(ds.obj!=null){G.obj=+ds.obj;G.aboStep=1;log(`Objectif annoncé : ${['maintien','top 8',G.div<2?'montée':'podium'][G.obj]}.`);act();return}
 if(ds.abo!=null){const x=[.5,.7,.9][+ds.abo],d=DIV[G.div],pr=Math.round(d.ref*x*17),n=aboSales(x);G.abo={n,rev:n*pr};G.cash+=n*pr;G.aboStep=0;G.modal=null;log(`Campagne d’abonnements : ${n.toLocaleString('fr-FR')} abonnés à ${pr} €.`);genEvents();act();return}
 if(b.id==='ok'){G.dncgApp=0;startSeason();act();return}
 if(b.id==='n2go'){n2Season();act();return}
 if(b.id==='appeal'){G.dncgApp=1;G.cash-=30e3*sq2();const ch=.25+G.actio/400+(G.cash>0?.15:0);if(Math.random()<ch){G.dncg=null;G.modal.lines.push('<b>Appel gagné :</b> la commission d’appel lève les mesures de la DNCG.')}else G.modal.lines.push('<b>Appel rejeté :</b> la décision de la DNCG est confirmée.');act();return}
 if(b.id==='restart'){try{localStorage.removeItem(slotKey(SLOT))}catch(x){}G=null;tab='bureau';render();return}
 if(b.id==='cands'){G.cands=[0,1,2].map(()=>genCoach(G.div));render();return}
 if(ds.hire!=null){hire(+ds.hire);return}
 if(ds.neg){const [cid,id]=ds.neg.split('|');sheet=null;startNeg(cid,id);render();return}
 if(ds.nc){negClub(+ds.nc);act();return}if(ds.np){negPlayer(+ds.np);act();return}if(ds.ny){neg.yrs=+ds.ny;render();return}
 if(b.id==='nclose'){neg=null;render();return}
 if(ds.renew){sheet=null;startNeg('ME',ds.renew);render();return}
 if(ds.lend){const p=S(ds.lend);if(p)loanOut(p);setForm();act();return}
 if(ds.rel){const p=S(ds.rel);if(p){leaveClub(p,'libéré');const c=p.loan?0:p.w*p.ct*.5;G.cash-=c;G.sq=G.sq.filter(x=>x!==p);if(!p.loan){p.ct=0;G.free.push(p)}log(p.loan?`${p.n} renvoyé à son club.`:`${p.n} libéré (${money(c)} d’indemnités).`);setForm()}sheet=null;act();return}
 if(ds.force!=null){if(ds.force==='0'){G.forced=null;log('Le coach retrouve les pleins pouvoirs sur la compo.')}else{const p=S(ds.force);G.forced=p.id;G.coach.conf-=8;log(`Le président impose ${p.n} dans le onze. Le coach serre les dents.`)}act();return}
 if(ds.tl){const p=S(ds.tl);p.tl=p.tl?0:1;if(p.tl){p.mor-=5;log(`${p.n} est placé sur la liste des transferts.`)}act();return}
 if(b.id==='scands'){G.scands=[0,1,2].map(genScout);render();return}
 if(ds.shire!=null){const sc=G.scands[+ds.shire];G.scouts.push(sc);G.cash-=sc.sal*.2;G.scands=null;log(`${sc.n} rejoint la cellule de recrutement (niveau ${sc.lv}).`);act();return}
 if(ds.sfire){G.scouts=G.scouts.filter(x=>x.id!==ds.sfire);act();return}
 if(ds.ssign!=null){const x=G.short[+ds.ssign];startNeg(x.cid,x.p.id,x.disc);if(neg&&neg.stage!=='done')neg.msg=`Vraie note révélée pendant les discussions : ${x.p.r} (estimée ${x.rl}–${x.rh}).`;render();return}
 if(ds.sdel!=null){G.short.splice(+ds.sdel,1);act();return}
 if(ds.kid){const k=G.acad.find(x=>x.id===ds.kid);if(k)signKid(k);setForm();act();return}
 if(ds.krel){G.acad=G.acad.filter(x=>x.id!==ds.krel);act();return}
 if(ds.med){const k=ds.med;G.med[k]++;G.cash-=MEDS[k].sal[G.med[k]]*sq2()*.5;log(`${MEDS[k].t} : passage au niveau ${G.med[k]}.`);act();return}
 if(ds.spec){const p=S(ds.spec);if(p){G.cash-=30e3*sq2();p.inj=Math.max(1,Math.ceil(p.inj*.6));p.spec=1;log(`${p.n} envoyé chez un spécialiste : retour prévu dans ${p.inj} semaine${p.inj>1?'s':''}.`)}act();return}
 if(b.id==='loan'){const m=dm();G.cash+=.5e6*m;G.debt+=.55e6*m;G.actio-=1;log(`Emprunt de ${money(.5e6*m)}.`);act();return}
 if(b.id==='repay'){const a=Math.min(G.debt,.5e6*dm());G.cash-=a;G.debt-=a;G.actio+=2;log(`Remboursement anticipé de ${money(a)}.`);act();return}
 if(b.id==='capr'){G.cash+=1e6*dm();G.actio-=12;G.capRaise=1;if(G.dncg){G.dncg=null;log('Nouvelles garanties apportées : la DNCG lève ses mesures.')}log(`Augmentation de capital : ${money(1e6*dm())}.`);act();return}
 if(ds.up){const k=ds.up,c=costOf(k),w=ITEMS[k].w[lv(k)]||8;G.cash-=c;G.proj.push({k,w,tot:w});log(`Lancement du chantier — ${projLabel({k})} (${money(c)}).`);act();return}
 if(ds.ext){G.cash-=EXT*SEAT;G.proj.push({k:'ext',st:ds.ext,seats:EXT,w:26,tot:26});log(`Lancement de l’agrandissement : ${G.inf.st[ds.ext].n} (+${EXT} places).`);act();return}
 if(ds.cov){G.cash-=1.5e6;G.proj.push({k:'cov',st:ds.cov,w:16,tot:16});log(`Lancement de la couverture : ${G.inf.st[ds.cov].n}.`);act();return}
 if(ds.buyst){const c=G.cap*800;G.cash-=c;G.inf.own=true;G.media=cl(G.media+5);G.actio=cl(G.actio+5);log(`Le club rachète son stade à la mairie pour ${money(c)}.`);G.news.unshift(`${G.club.name} devient propriétaire de son stade`);act();return}
});
document.addEventListener('change',e=>{const t=e.target;
 if(!G){if(t.id==='csv'&&t.files[0])importCSV(t.files[0]);else if(/^m[012]$/.test(t.id)){setup[t.id]=t.value;setup.rc='';render()}else if(t.id==='usedb'){setup.use=t.checked;render()}else if(t.id==='rc')setup.rc=t.value;return}
 if(t.id==='ninst'&&neg){neg.inst=t.checked;return}
 if(t.id==='motto'){G.club.motto=t.value.slice(0,40);act();return}
 if(t.id==='optlive'){G.opt.live=t.checked;save();return}
 if(t.id&&t.id.startsWith('f_')){const k=t.id.slice(2);srch[k]=t.type==='checkbox'?t.checked:t.type==='number'?+t.value:(k==='pmax'?+t.value:t.value);srch.page=0;render();return}
 if(t.id==='impfile'&&t.files[0]){t.files[0].text().then(x=>{try{const g=migrate(JSON.parse(x));if(!g||!g.club)throw 0;G=g;save();tab='bureau';render()}catch(e){$('#impmsg').textContent='Fichier invalide.'}});return}
 if(t.dataset&&t.dataset.reg){const sc=G.scouts.find(x=>x.id===t.dataset.reg);if(sc){sc.reg=t.value||null;sc.wk=0;if(sc.reg)log(`${sc.n} part prospecter : ${REG[sc.reg].n}.`);act()}}});
document.addEventListener('input',e=>{
 if(!G){if(e.target.id==='nm'){setup.name=e.target.value;const s=document.querySelector('.top svg.crest');if(s)s.outerHTML=crestSVG({...setup.cr,c1:COLS[setup.c][0],c2:COLS[setup.c][1],ini:initials(setup.name||'FC')},80)}if(e.target.id==='ct')setup.city=e.target.value;return}
 if(e.target.id==='pr'){G.price=+e.target.value;$('#prv').textContent=G.price+' €';save()}});
