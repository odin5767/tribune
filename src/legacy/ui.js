const ntc=r=>r>=LVL[G.div]+3?'hi':r<LVL[G.div]-6?'lo':'';
const TL=[['bureau','Bureau'],['tactique','Tactique'],['club','Effectif'],['mercato','Mercato'],['recherche','Recherche'],['scout','Recrutement'],['acad','Académie'],['med','Infirmerie'],['identite','Identité'],['perso','Personnages'],['histoire','Histoire'],['finances','Finances'],['sponsors','Sponsors'],['stade','Stade'],['classement','Compétitions'],['clubs','Clubs'],['monde','Actualité'],['saves','Sauvegardes']];
const NAVG=[['Président',['bureau','perso','identite','finances','sponsors','stade','saves']],['Équipe',['tactique','club','acad','med']],['Marché',['mercato','recherche','scout']],['Football',['classement','histoire','clubs','monde']]];
const ic=d=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICO={perso:ic('<circle cx="8" cy="8" r="3"/><circle cx="16" cy="8" r="3"/><path d="M2 20c0-3 3-5 6-5s6 2 6 5M12 20c0-3 2-5 4-5s6 2 6 5"/>'),histoire:ic('<path d="M4 4h12a4 4 0 0 1 4 4v12H8a4 4 0 0 1-4-4z"/><path d="M8 9h8M8 13h6"/>'),identite:ic('<path d="M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>'),sponsors:ic('<path d="M20 12l-8 8-9-9V3h8z"/><circle cx="7.5" cy="7.5" r="1.5"/>'),bureau:ic('<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>'),finances:ic('<path d="M4 19V9M10 19V5M16 19v-7M22 19H2"/>'),stade:ic('<ellipse cx="12" cy="12" rx="9" ry="6"/><ellipse cx="12" cy="12" rx="4" ry="2.5"/>'),saves:ic('<path d="M5 3h11l3 3v15H5z"/><path d="M8 3v5h7V3M8 21v-6h8v6"/>'),tactique:ic('<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 12h18"/><circle cx="12" cy="12" r="3"/>'),club:ic('<circle cx="9" cy="8" r="3"/><circle cx="17" cy="9" r="2.5"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M15 14.5c3 0 6 2 6 5"/>'),acad:ic('<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c3 2 9 2 12 0v-5"/>'),med:ic('<path d="M10 3h4v7h7v4h-7v7h-4v-7H3v-4h7z"/>'),mercato:ic('<path d="M7 7h13l-3-3M17 17H4l3 3"/>'),recherche:ic('<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>'),scout:ic('<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'),classement:ic('<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4"/>'),clubs:ic('<path d="M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z"/>'),monde:ic('<path d="M4 4h16v16H4z"/><path d="M8 8h8M8 12h8M8 16h5"/>')};
const GT={Actionnaires:'À zéro, tu es révoqué. Monte avec les résultats et les objectifs tenus.',Supporters:'Fait venir du monde au stade. Baisse si les billets sont chers ou les résultats mauvais.',Médias:'Influence les sponsors et la réputation du club.','Confiance du coach':'À zéro, l’entraîneur démissionne. Baisse quand tu refuses ses demandes ou imposes des joueurs.'};
// L'affichage passe par la racine Svelte (src/ui/App.svelte) : écran de création, ou anciens écrans (shellHTML)
function render(){SV.draw($('#app'),UI)}
// Les fenêtres à afficher (App.svelte), et les couleurs du club (variables CSS --c1 et --c2)
function shell(){
 document.documentElement.style.setProperty('--c1',G.club.c1);document.documentElement.style.setProperty('--c2',G.club.c2);
 // fenêtres, dans l'ordre : tutoriel, célébration, objectif, fin de saison, National 2, fin de mandat (Modale.svelte, si modale), négociation (Nego.svelte, si nego), fiche du joueur (Fiche.svelte, si
 // fiche), comparaison et fiche club (plus bas). Une négociation en cours ou une fiche dont le joueur n'existe plus se ferme (comme le
 // faisaient negHTML et sheetHTML à leur affichage), avant de décider des fenêtres qui en dépendent
 const modale=!liveQ.length,nego=!!(!liveQ.length&&neg&&!G.modal);
 if(nego&&neg.stage!=='done'&&!(neg.cid==='ME'?S(neg.id):findP(neg.cid,neg.id)))neg=null;
 if(sheet&&!(sheet.cid?findP(sheet.cid,sheet.id):S(sheet.id)))sheet=null;
 const fiche=!!(!liveQ.length&&sheet&&!G.modal&&!neg);
 // comparaison (Comparaison.svelte, si cmp) puis fiche club (FicheClub.svelte, si club) ; une comparaison sans ses deux joueurs ou un
 // club disparu ferme sa fenêtre, comme le faisaient cmpHTML et clubHTML
 if(!liveQ.length&&cmpOpen&&!G.modal&&cmp.map(c=>c.cid==='ME'?S(c.id):findP(c.cid,c.id)).filter(Boolean).length<2)cmpOpen=false;
 const cmpOn=!!(!liveQ.length&&cmpOpen&&!G.modal);
 if(!liveQ.length&&clubSheet&&!G.modal&&!sheet&&!neg&&!G.clubs[clubSheet])clubSheet=null;
 const club=!!(!liveQ.length&&clubSheet&&!G.modal&&!sheet&&!neg);
 return {modale,nego:!!(nego&&neg),fiche,cmp:cmpOn,club};
}
function entryLabel(e){if(!e)return '';if(e.t==='L'){const o=nextOpp();return o?`${DIV[G.div].n}, J${e.r+1} : ${o.home?'reçoit':'se déplace à'} <b>${esc(o.n)}</b>${o.id===G.rival?' (derby)':''} · niveau ${Math.round(o.s)} contre ${Math.round(str())}`:''}
 if(e.t==='I')return 'Trêve internationale';if(e.t==='C')return cupMine(e)?`Coupe de France · ${CUPR[e.k]}`:`Coupe de France (${CUPR[e.k]}) : tu n’es pas concerné`;
 if(e.t==='P'){const m=(e.k===1?(poInit0()):poMatches(e.k))||[];const x=m.find(q=>q[1]==='ME'||q[2]==='ME');return x?`${x[3]} : ${x[1]==='ME'?'reçoit':'se déplace à'} <b>${esc(clubName(x[1]==='ME'?x[2]:x[1]))}</b>`:`${['','Play-offs, tour 1','Play-offs, tour 2','Barrages aller','Barrages retour'][e.k]} : tu n’es pas concerné`}
 if(e.t==='END')return 'Fin de saison : bilan et DNCG';
 if(e.t==='E')return euMine(e)?`${EUP[G.eu.comp].n} · ${e.k==='lp'?'phase de ligue, journée '+(e.md+1):EUKO.find(x=>x[0]===e.k)[2]}`:'Soirée européenne : tu n’es pas concerné';return 'Play-offs, barrages et fin de saison'}
function alerts(){const a=[],T=table(G.div),rk=T.findIndex(t=>t.id==='ME')+1;
 if(G.dncg)a.push(['ko','DNCG : budget encadré'+(G.dncg.ban?', recrutement payant interdit':''),'finances']);
 if(!licOK(G.div))a.push(['ko','Stade non conforme : matchs délocalisés','stade']);else if(G.div<2&&rk<=6&&G.week>10&&!licOK(G.div+1))a.push(['ct',`Stade non conforme pour la ${DIV[G.div+1].n}`,'stade']);
 const ce=top(15).filter(p=>p.ct===1).length;if(ce)a.push(['ct',`${ce} cadre${ce>1?'s':''} en fin de contrat`,'club']);
 const inj=G.sq.filter(p=>p.inj).length;if(inj)a.push(['',`${inj} blessé${inj>1?'s':''}`,'med']);
 const ti=G.sq.filter(p=>!p.inj&&p.fit<70).length;if(ti)a.push(['',`${ti} joueur${ti>1?'s':''} très fatigué${ti>1?'s':''}`,'med']);
 const fs=G.spons?Object.values(G.spons.c).filter(c=>!c).length:0;if(fs)a.push(['ct',`${fs} emplacement${fs>1?'s':''} sponsor libre${fs>1?'s':''}`,'sponsors']);
 if(G.sq.length<18)a.push(['ko',`Effectif court (${G.sq.length} joueurs)`,'mercato']);
 if(G.coach.conf<30)a.push(['ko','Le coach est au bord de la rupture','club']);if(G.actio<30)a.push(['ko','Les actionnaires perdent patience','finances']);
 if(win())a.push(['',`Mercato ouvert`,'mercato']);if(G.short.length)a.push(['',`${G.short.length} rapport${G.short.length>1?'s':''} de recruteurs`,'scout']);
 return a}
function poInit0(){const T=[0,1,2].map(d=>table(d).map(t=>t.id));return [['l3a',T[0][2],T[0][5],'Demi-finale des play-offs de Ligue 3'],['l3b',T[0][3],T[0][4],'Demi-finale des play-offs de Ligue 3'],['l2a',T[1][3],T[1][4],'Play-off 1 de Ligue 2']]}
const avgOppS=()=>{const o=G.L[G.div].filter(x=>x!=='ME').map(id=>G.clubs[id].s);return o.reduce((a,b)=>a+b,0)/o.length};
function aboSales(x){const d=DIV[G.div];return Math.round(Math.min(G.cap*.65,d.dem*(.2+G.supp/220)*(1.45-x)*(1+formB()/8)))}

function allPlayers(){const out=[];Object.values(G.clubs).forEach(c=>c.sq.forEach(p=>{if(p.lo!=='ME')out.push({p,cid:c.id,club:c.n,div:c.div})}));G.free.forEach(p=>out.push({p,cid:'FREE',club:'Libre',div:-1}));(G.abroad||[]).forEach(p=>out.push({p,cid:'ABR',club:p.club+' (étranger)',div:-2}));return out}
const bonTxt=c=>c.share?`+${Math.round(c.share*100)} % sur les ventes de la boutique`:c.bon?(c.bon.t==='win'?`Prime de ${money(c.bon.v)} par victoire en championnat`:`Prime de montée de ${money(c.bon.v)}`):'—';
function trophySVG(ic,sz){const g='#e9b949',d='#b8862b';const body={cup:`<path d="M30 14h40v18c0 16-9 27-20 27S30 48 30 32z" fill="${g}"/><path d="M30 20H18c0 14 6 20 14 21M70 20h12c0 14-6 20-14 21" fill="none" stroke="${g}" stroke-width="5"/>`,league:`<path d="M26 12h48l-6 34c-2 10-9 15-18 15s-16-5-18-15z" fill="${g}"/><circle cx="50" cy="32" r="9" fill="${d}"/>`,eu:`<path d="M34 10h32c0 30-4 44-16 50C38 54 34 40 34 10z" fill="${g}"/><path d="M34 16c-12 0-16 8-12 16 3 6 10 6 14 4M66 16c12 0 16 8 12 16-3 6-10 6-14 4" fill="none" stroke="${g}" stroke-width="5"/>`,up:`<path d="M50 8l22 26H58v24H42V34H28z" fill="${g}"/>`}[ic]||'';
 return `<svg width="${sz}" height="${sz}" viewBox="0 0 100 100" aria-hidden="true">${body}<rect x="44" y="58" width="12" height="16" fill="${d}"/><rect x="30" y="74" width="40" height="8" rx="2" fill="${d}"/><rect x="24" y="82" width="52" height="10" rx="2" fill="#5b4320"/><path d="M38 20c2 10 4 16 8 20" stroke="#fff8" stroke-width="3" fill="none" stroke-linecap="round"/></svg>`}
function lineChart(arr,inv,lo,hi){if(!arr||arr.length<2)return '<p class="hint">Le graphique apparaîtra après quelques journées.</p>';const rg=hi-lo||1;
 return `<svg class="spark" viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true"><polyline fill="none" stroke="var(--c1)" stroke-width="2.5" vector-effect="non-scaling-stroke" stroke-linejoin="round" points="${arr.map((v,i)=>`${(i/(arr.length-1)*100).toFixed(1)},${(inv?2+(v-lo)/rg*36:38-(v-lo)/rg*36).toFixed(1)}`).join(' ')}"/></svg>`}
// après une action : joueur imposé parti, jauges bornées (act de src/events/dossiers.ts), puis sauvegarde et affichage
const act=()=>{T.act(G);save();render()};
// Gestes des composants Svelte (src/ui/) : chaque bouton appelle le sien (ui.js n'écoute plus aucun clic). Mêmes effets que les
// anciens gestionnaires de clics (tests/unit/actions.test.ts). Bureau : dossiers, Continuer, direct, alertes
const UIA={goTab:k=>{tab=k;render()},go:()=>advance(),consigne:k=>{A.donnerConsigne(k);act()},choose:i=>{if(A.repondreDossier(i))act()},nextDossier:()=>{A.dossierSuivant();act()},setLive:on=>{A.matchsEnDirect(on);save()},
 // Finances : emprunt, remboursement, augmentation de capital, prix du billet (redessiné : l'estimation de billetterie suit)
 emprunter:()=>{A.emprunter();act()},rembourser:()=>{A.rembourser();act()},augmenterCapital:()=>{A.augmenterCapital();act()},fixerPrix:p=>{A.fixerPrix(p);save();render()},
 // Effectif (et anciens écrans : fiche du joueur, autres listes) : fiche, filtre par ligne, prolonger, prêter, libérer, entraîneurs
 openSheet:(id,cid=null)=>{sheet={id,cid};clubSheet=null;render()},setFlt:k=>{flt=k;render()},
 renew:id=>{sheet=null;A.ouvrirNegociation('ME',id);render()},lend:id=>{A.preterJoueur(id);act()},release:id=>{A.libererJoueur(id);sheet=null;act()},
 proposeCoaches:()=>{A.proposerEntraineurs();render()},hireCoach:i=>{A.engagerEntraineur(i);save();render()},
 // Mercato (et fiche d'un joueur d'un autre club) : filtre par ligne, ouvrir une négociation
 // fiche du joueur : imposer sa titularisation ('0' : laisser le coach décider), liste des transferts, fermer
 // négociation : offre au club, au joueur, durée du contrat, paiement échelonné (sans redessiner), fermer (tout : clic à côté, la fiche aussi)
 offreClub:f=>{A.offreAuClub(f);act()},offreJoueur:f=>{A.offreAuJoueur(f);act()},dureeContrat:y=>{A.dureeContrat(y);render()},paiementEchelonne:on=>{A.paiementEchelonne(on)},clauseContrat:(k,v)=>{A.clauseContrat(k,v);render()},
 fermerNegociation:tout=>{if(tout)sheet=null;neg=null;render()},
 imposerTitulaire:id=>{A.imposerJoueur(id);act()},listeTransferts:id=>{A.listeTransferts(id);act()},fermerFiche:()=>{sheet=null;render()},
 setMflt:k=>{mflt=k;render()},negotiate:(cid,id)=>{sheet=null;A.ouvrirNegociation(cid,id);render()},
 // Stade : chantiers d'équipement, agrandir ou couvrir une tribune, racheter le stade
 lancerChantier:k=>{A.lancerChantier(k);act()},agrandirTribune:st=>{A.agrandirTribune(st);act()},couvrirTribune:st=>{A.couvrirTribune(st);act()},racheterStade:()=>{A.racheterStade();act()},
 // Sponsors : signer une offre, faire jouer la concurrence
 signerSponsor:(k,id)=>{A.signerSponsor(k,id);act()},mettreEnConcurrence:k=>{A.mettreEnConcurrence(k);act()},
 // Identité : blason, couleurs, devise (la devise : composant Svelte seulement, au « change » du champ)
 choisirBlason:(k,v)=>{A.choisirBlason(k,v);act()},choisirCouleurs:i=>{A.choisirCouleurs(i);act()},changerDevise:t=>{A.changerDevise(t);act()},
 // Recherche (composant Svelte seulement : ui.js n'écoute plus ses champs ni ses boutons) : filtres (au « change »), tri par colonne, pages, comparaison de deux joueurs
 setSrch:(k,v)=>{srch[k]=v;srch.page=0;render()},sortBy:k=>{if(srch.sort===k)srch.dir*=-1;else{srch.sort=k;srch.dir=-1}srch.page=0;render()},pageBy:d=>{srch.page+=d;render()},
 // Recrutement (« Chercher un recruteur » et zone de mission : composant Svelte seulement) : recruteurs, candidats, rapports
 proposerRecruteurs:()=>{A.proposerRecruteurs();render()},embaucherRecruteur:i=>{A.embaucherRecruteur(i);act()},renvoyerRecruteur:id=>{A.renvoyerRecruteur(id);act()},
 envoyerRecruteur:(id,reg)=>{if(A.envoyerRecruteur(id,reg))act()},negocierRapport:i=>{A.negocierRapport(i);render()},retirerRapport:i=>{A.retirerRapport(i);act()},
 // Académie : contrat pro d'un U17, libérer un jeune
 signerJeune:id=>{A.signerJeune(id);act()},libererJeune:id=>{A.libererJeune(id);act()},
 // Infirmerie : niveau du médecin ou des kinés, spécialiste pour un blessé
 ameliorerMedical:k=>{A.ameliorerMedical(k);act()},envoyerSpecialiste:id=>{A.envoyerSpecialiste(id);act()},
 // Compétitions : division du classement affiché
 setLtab:d=>{ltab=d;render()},
 // Sauvegardes (composant Svelte seulement pour l'export, l'import et la nouvelle partie) : emplacements, export, import
 chargerEmplacement:n=>{SLOT=n;G=load();kvSet('tribune-cur',SLOT);tab='bureau';liveQ.length=0;render()},
 copierVers:n=>{kvSet(slotKey(n),JSON.stringify(G));SLOT=n;save();render()},
 supprimerEmplacement:n=>{if(delAsk===n){kvSet(slotKey(n),null);delAsk=0}else delAsk=n;render()},
 exporterCode:()=>{expTxt=JSON.stringify(G);render()},
 telechargerPartie:()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(G)],{type:'application/json'}));a.download=`tribune-${G.club.name.replace(/[^\p{L}\p{N}-]+/gu,'-')}-${G.year}.json`;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),5e3)},
 // renvoie le texte du bouton ; si le presse-papiers est refusé, le code est sélectionné dans sa zone
 copierCode:()=>navigator.clipboard.writeText(expTxt).then(()=>'Copié !').catch(()=>{const t=$('#exptxt');t.select();return 'Sélectionné : Ctrl+C'}),
 // renvoient le message d'erreur ('' si la partie est importée)
 importerCode:txt=>{try{const g=migrate(JSON.parse(txt));if(!g||!g.club||!g.sq)throw 0;G=T.completer(g);save();tab='bureau';render();return ''}catch(x){return 'Code invalide.'}},
 importerFichier:f=>f.text().then(x=>{try{const g=migrate(JSON.parse(x));if(!g||!g.club)throw 0;G=T.completer(g);save();tab='bureau';render();return ''}catch(e){return 'Fichier invalide.'}}),
 nouvellePartie:()=>{G=null;tab='bureau';render()},
 finirTuto:()=>{A.finirTuto();act()},fermerCelebration:()=>{A.fermerCelebration();act()},annoncerObjectif:i=>{A.annoncerObjectif(i);act()},
 lancerAbonnements:i=>{A.lancerAbonnements(i);act()},nouvelleSaison:()=>{A.nouvelleSaison();act()},saisonNationale2:()=>{A.saisonNationale2();act()},
 faireAppel:()=>{A.faireAppel();act()},recommencer:()=>{kvSet(slotKey(SLOT),null);G=null;tab='bureau';render()},
 // Match en direct : match suivant (ou retour à l'écran)
 matchSuivant:()=>{liveQ.shift();render()},
 // Histoire : hommage à une légende du Panthéon
 rendreHommage:i=>{A.rendreHommage(i);act()},
 // Clubs : fiche d'un club
 openClub:id=>{clubSheet=id;render()},fermerClub:()=>{clubSheet=null;render()},
 toggleCmp:(cid,id)=>{const i=cmp.findIndex(c=>c.id===id);if(i>=0)cmp.splice(i,1);else{cmp.push({cid,id});if(cmp.length>2)cmp.shift()}render()},openCmp:()=>{cmpOpen=true;render()},fermerComparaison:()=>{cmpOpen=false;render()},clearCmp:()=>{cmp=[];render()}};
// Ce que ui.js donne aux composants Svelte (type Ctx de src/ui/main.ts)
const UI={get G(){return G},get setup(){return setup},get slot(){return SLOT},get db(){return DB},get alert(){return alertMsg},
 slots:()=>[1,2,3].map(n=>readSlot(n)),A,refresh:()=>render(),
 chooseSlot:n=>{SLOT=n;render()},loadSlot:n=>{SLOT=n;G=load();kvSet('tribune-cur',SLOT);render()},
 dbClear:()=>{kvSet('tribune-db',null);DB=null;setup.st='';render()},importCSV:f=>importCSV(f),start:()=>newGame(T.completer),
 shell,tab:()=>tab,...UIA,get liveQ(){return liveQ},F:{eqShare,rent,medSal,scoutSal,acadCost,wageBill,infUpkeep,CH},
 H:{avant:()=>T.avantMatch(G),resume:()=>G.last&&G.last.us!=null?T.resumeHTML(G.last,G.club.c1,colsOf(G.last.oid)[0]):'',une:()=>G.last&&G.last.us!=null?T.uneHTML(G,colsOf(G.last.oid)[0]):'',succes:()=>T.succesVue(G),colsOf,affiche:()=>T.affiche(G),stadeSVG:()=>T.stadeSVG(G),VILLES,CARTE:T.CARTE,projeter:T.projeter,publicVille:T.publicVille,voisine:T.voisine,mxVue:T.multiplexVue,histoireVue:()=>T.histoireVue(G),tribunesVue:()=>T.tribunesVue(G),titresTxt:id=>T.titresTxt(G,id),fixeK:T.fixeK,rvRemise:T.rvRemise,clauseTxt:T.clauseTxt,clauses:(n,p,w)=>T.clauses(G,n,p,w),S,attrs,aboSales,avgOppS,sheet:()=>sheet,neg:()=>neg,clubSheet:()=>clubSheet,srng,hsh,cl,NAVG,ICO,TL,GT,saveErr:()=>saveErr,flt:()=>flt,mflt:()=>mflt,srch:()=>srch,cmp:()=>cmp,allPlayers,REG,askFee,kidRange,acadCap,PS,MEDS,sq2,ltab:()=>ltab,NPCD,saveSlots:()=>[1,2,3].map(n=>n===SLOT?G:readSlot(n)),delAsk:()=>delAsk,expTxt:()=>expTxt,relLbl,CUPR,EUP,trophySVG,findP,interest,intLbl,clubName,LVL,xiIds,win,xi,xiAvg,loanedOut,playerWages,val,intl,rn,roleTxt,moy,portrait,short,rl,ntc,lineChart,cSty,chooseForm,bestXI,fitPct,styleFit,PO,POS,ROLES,STYL,lv,costOf,licOK,projLabel,ITEMS,LIC,SEAT,EXT,SLOTS,bonTxt,spTotal,spB2B,myJersey,LINES,ATN,jerseySVG},table,nextOpp,grosMatch,CONS,alerts,entryLabel,myCrest,crestOf,fmtD,str,E,crestSVG,initials,money,PROF,COLS,DIV,CRN:[['Forme du blason','sh',SHN],['Motif du blason','pat',PATN],['Emblème','sym',SYMN],['Motif du maillot','jp',JPN]]};
storeInit().then(()=>{G=load();render()});
