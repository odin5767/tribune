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
const DIV=[
 {n:'Ligue 3',tv:.3e6,opp:[48,60],sp:2.2e6,dem:2500,ref:10,dm:1,coach:[60e3,150e3],loge:8e3,mer:500,staff:.8e6,seats:1500,bud:[2e6,8e6]},
 {n:'Ligue 2',tv:1.6e6,opp:[57,68],sp:6e6,dem:8300,ref:15,dm:5,coach:[200e3,500e3],loge:25e3,mer:3000,staff:3e6,seats:3000,bud:[5e6,36e6]},
 {n:'Ligue 1',tv:8e6,opp:[66,82],sp:15e6,dem:27600,ref:28,dm:20,coach:[.8e6,4e6],loge:120e3,mer:30000,staff:10e6,seats:5000,bud:[22e6,300e6]}
];
const LVL=[55,63,74];
const TOWNS=["Valmont","Brécourt","Saint-Arlan","Marvaux","Lorvignac","Port-Lune","Ferrandières","Bois-Doré","Haute-Sarne","Vilmoret","Chantebrise","Gravelin","Cormeilles","Verlande","Saint-Ombre","Tervignac","Rochebelle","Mireval","Pontivert","Belcourt","Sablonnet","Grandpré","Vauclerc","Montarsin","Kerbrenn","Altenrive","Brumel","Salvagne","Hautbois","Corvennes","Ardoisières","Estremont","Valdrôme","Saint-Fargel","Coudray","Lisière","Ventemer","Rougemare","Pierrelune","Marbrecourt","Clairsable","Noirval","Orvenne","Fontclare","Mazerolles","Beaucastel","Saint-Véran","Lanvellec","Roquebrune-Haut","Villefranche-Basse","Courtenay","Morvillers","Trélazé-Est","Aubeterre","Kerlouan","Pontarmé","Valréas-Nord","Bellegarde","Saint-Cyrien","Montfaucon","Puymirol","Châtelmont","Lanrivoal","Ormesson","Vieux-Moulin","Bréval","Sarrelac","Haguenet","Thionvaux","Forbecq"];
const PRE=['FC','AS','US','SC','RC','AC','Stade','Olympique','Racing','Entente','Union','SA'];
const EUC=['SC Lusitano','Dinamo Varenka','Real Costanera','Atlético Sierra Alta','Rapid Donaustadt','Glenmoor FC','VV Veldhoven-Zuid','Hellas Thalassa','Union Brabant-Est','Sparta Nordova','Inter Lagunare','Borussia Wesertal','Galata Boğazköy','Zenit Belaya','FC Kronenborg','Calcio Monteverde','Racing Lisboa-Norte','Slavia Hradec-Mlýn','Olympiakos Kythira','Dynamo Tbilvar','Celtic Strathmore','FK Drava','Hapoel Neve','Legia Wisłowa','PSV Kempenland','Benfiquense AC','Athletic Ibarra','Juventus Collina','Bayern Isartal','Manchester Rovers'];
const FN=["Lucas","Yanis","Mamadou","Théo","Kevin","Romain","Enzo","Ibrahima","Nicolas","Julien","Hugo","Bilal","Maxime","Jordan","Moussa","Florian","Dylan","Adrien","Sofiane","Clément","Ryan","Alexis","Killian","Nathan","Marco","Oscar","Lenny","Tiago","Jonas","Samuel","Ismaël","Baptiste","Aurélien","Cheikh","Loïc","Matteo","Noah","Rayan","Kylian","Valentin","Wesley","Amine","Pape","Diego","Mathis","Quentin","Gaël","Ousmane","Bastien","Lassana"];
const LN=["Ferrand","Diallo","Kessler","Moreau","Benali","Lemaire","Traoré","Schmitt","Garnier","Rousseau","Camara","Weber","Lefort","Pereira","Marchal","Koné","Hoarau","Brun","Dupuis","Keita","Vasseur","Muller","Ndiaye","Laurent","Fabre","Colin","Bertrand","Sanchez","Petit","Roche","Meunier","Sylla","Hoffmann","Barbier","Cissé","Leroux","Mendy","Gauthier","Kieffer","Da Silva","Bakayoko","Lopes","Guerin","Fofana","Marty","Dembélé","Rey","Thiam","Baudry","Mbaye"];
const NATP=['France','France','France','France','France','France','Sénégal','Mali','Côte d’Ivoire','Cameroun','Algérie','Maroc','Guinée','RD Congo','Portugal','Belgique','Brésil','Haïti'];
const POS={G:'Gardien',D:'Défenseur',M:'Milieu',A:'Attaquant'},PS={G:'GB',D:'DEF',M:'MIL',A:'ATT'},PO=['G','D','M','A'];
const ROLES={GB:['G','Gardien'],DC:['D','Défenseur central'],DG:['D','Latéral gauche'],DD:['D','Latéral droit'],MDC:['M','Milieu défensif'],MC:['M','Milieu central'],MOC:['M','Milieu offensif'],MG:['M','Milieu gauche'],MD:['M','Milieu droit'],AG:['A','Ailier gauche'],AD:['A','Ailier droit'],BU:['A','Avant-centre']};
const RO_OFF={GB:[0,0,0,0,0,0],DC:[-4,-6,-2,-6,6,6],DG:[6,-4,2,2,-2,-2],DD:[6,-4,2,2,-2,-2],MDC:[-3,-4,2,-4,8,4],MC:[0,0,3,0,0,0],MOC:[1,3,4,5,-6,-4],MG:[4,0,2,3,-3,-2],MD:[4,0,2,3,-3,-2],AG:[7,1,0,6,-2,-4],AD:[7,1,0,6,-2,-4],BU:[-2,7,-3,-1,-2,5]};
const RO_MIX={G:[['GB',1]],D:[['DC',.5],['DG',.25],['DD',.25]],M:[['MDC',.25],['MC',.35],['MOC',.14],['MG',.13],['MD',.13]],A:[['BU',.5],['AG',.25],['AD',.25]]};
const NEAR={DC:{MDC:.8,DG:.75,DD:.75},DG:{DD:.85,MG:.85,DC:.78,AG:.72},DD:{DG:.85,MD:.85,DC:.78,AD:.72},MDC:{MC:.9,DC:.8,MOC:.7},MC:{MDC:.88,MOC:.88,MG:.78,MD:.78},MOC:{MC:.88,AG:.8,AD:.8,BU:.76},MG:{AG:.9,DG:.8,MD:.85,MC:.78},MD:{AD:.9,DD:.8,MG:.85,MC:.78},AG:{AD:.88,MG:.9,MOC:.8,BU:.76},AD:{AG:.88,MD:.9,MOC:.8,BU:.76},BU:{MOC:.74,AG:.74,AD:.74}};
const FS={'4-4-2':[['GB'],['DG','DC','DC','DD'],['MG','MC','MC','MD'],['BU','BU']],
 '4-3-3':[['GB'],['DG','DC','DC','DD'],['MC','MDC','MC'],['AG','BU','AD']],
 '4-2-3-1':[['GB'],['DG','DC','DC','DD'],['MDC','MDC'],['AG','MOC','AD'],['BU']],
 '4-1-4-1':[['GB'],['DG','DC','DC','DD'],['MDC'],['MG','MC','MC','MD'],['BU']],
 '4-3-1-2':[['GB'],['DG','DC','DC','DD'],['MC','MDC','MC'],['MOC'],['BU','BU']],
 '3-5-2':[['GB'],['DC','DC','DC'],['MG','MC','MDC','MC','MD'],['BU','BU']],
 '3-4-3':[['GB'],['DC','DC','DC'],['MG','MC','MC','MD'],['AG','BU','AD']],
 '5-3-2':[['GB'],['DG','DC','DC','DC','DD'],['MC','MDC','MC'],['BU','BU']]};
const FORM=Object.fromEntries(Object.entries(FS).map(([f,rows])=>[f,rows.flat().reduce((a,r)=>(a[ROLES[r][0]]++,a),{G:0,D:0,M:0,A:0})]));
const LINES=Object.fromEntries(Object.entries(FS).map(([f,rows])=>[f,rows.map(r=>r.length)]));
const STYL={
 pos:{n:'Possession',d:'Circulation patiente : on garde le ballon et on use l’adversaire.',k:[['M','PAS',3],['D','PAS',1],['M','DRI',1],['A','DRI',1]],syn:{'4-3-3':1,'4-2-3-1':.5,'4-3-1-2':.5,'5-3-2':-1,'4-4-2':-.5}},
 pres:{n:'Pressing haut',d:'Récupération très haut. Use les organismes : il faut du coffre.',k:[['*','PHY',2],['*','VIT',1],['A','DEF',1],['M','DEF',1]],syn:{'4-3-3':1,'4-2-3-1':.5,'3-4-3':.5,'5-3-2':-1}},
 contre:{n:'Contre-attaque',d:'Bloc compact, puis transitions éclair vers des attaquants rapides.',k:[['A','VIT',3],['D','DEF',1],['M','PAS',1]],syn:{'4-2-3-1':.5,'5-3-2':.5,'4-4-2':.5,'4-1-4-1':.5}},
 ailes:{n:'Jeu sur les ailes',d:'Débordements, centres, un avant-centre qui attaque le ballon.',k:[['W','VIT',2],['W','DRI',2],['BU','PHY',1],['BU','TIR',1]],syn:{'4-4-2':1,'4-3-3':1,'3-4-3':1,'4-3-1-2':-1.5,'3-5-2':.5}},
 direct:{n:'Jeu direct',d:'Ballons longs vers un avant-centre puissant, on saute le milieu.',k:[['BU','PHY',3],['BU','TIR',1],['D','PHY',1],['D','PAS',1]],syn:{'4-4-2':1,'3-5-2':.5,'4-3-1-2':.5}},
 bloc:{n:'Bloc bas',d:'Défendre d’abord, laisser le ballon, piquer en contre et sur coups de pied arrêtés.',k:[['D','DEF',3],['MDC','DEF',2],['D','PHY',1],['A','VIT',1]],syn:{'5-3-2':1,'4-1-4-1':1,'4-3-3':-.5}}};
const STC={pos:4.6,pres:-6,contre:5.1,ailes:6.1,direct:1.2,bloc:4.7};
const COACH_STY={'Le tacticien':['pos','pres','contre'],'Le meneur d’hommes':['pres','contre','ailes'],'Le formateur':['pos','ailes','pres'],'Le vieux briscard':['bloc','direct','contre'],'Le gourou':['pres','pos']};
const COLS=[['#7a1f2b','#ffffff'],['#0b4ea2','#ffffff'],['#111111','#f2c500'],['#0e7a3c','#ffffff'],['#d2232a','#111111'],['#5b2a86','#ffffff'],['#f07b00','#111111']];
const PROF=[
 {t:'Le club historique endetté',d:'Grand stade, tribunes fidèles, caisses vides et un banquier nerveux.',cash:.3e6,debt:3e6,cap:12000,supp:70,media:55,actio:50,base:52,form:0,train:1,vol:1},
 {t:'Le petit club du mécène',d:'Un milliardaire local signe les chèques… et veut des résultats tout de suite.',cash:4e6,debt:0,cap:4000,supp:40,media:45,actio:65,base:50,form:0,train:0,vol:1.6},
 {t:'Le club formateur fauché',d:'Le meilleur centre de formation de la région. Le reste tient avec du scotch.',cash:.6e6,debt:.5e6,cap:6000,supp:55,media:50,actio:55,base:49,form:2,train:1,vol:1,young:1}
];
const STY=[['Le tacticien',{tac:16}],['Le meneur d’hommes',{hum:16}],['Le formateur',{jeu:22}],['Le vieux briscard',{tac:6,hum:6,ego:-12}],['Le gourou',{tac:10,ego:28}]];
const REG={loc:{n:'Ligue 3 et Ligue 2',d:'Joueurs du championnat, prêts à jouer',pm:.85,y:.35},af:{n:'Afrique de l’Ouest',d:'Jeunes à gros potentiel, encore bruts',pm:.55,y:.8,nat:['Sénégal','Mali','Côte d’Ivoire','Guinée','Ghana','Burkina Faso'],rb:-5,pb:12},sa:{n:'Amérique du Sud',d:'Techniciens talentueux, un peu plus chers',pm:.9,y:.6,nat:['Brésil','Argentine','Uruguay','Colombie'],rb:2,pb:7},ee:{n:'Europe de l’Est',d:'Solides et bon marché',pm:.6,y:.3,nat:['Pologne','Serbie','Croatie','Ukraine','Tchéquie'],rb:1,pb:3},be:{n:'Belgique et Suisse',d:'Championnats voisins, profils prêts pour la France',pm:.8,y:.4,nat:['Belgique','Suisse','France'],rb:1,pb:4}};
const MEDS={doc:{t:'Médecin du club',d:'Absences plus courtes',sal:[0,40e3,100e3,200e3]},kine:{t:'Kinésithérapeutes',d:'Récupération, moins de blessures et de rechutes',sal:[0,30e3,80e3,160e3]}};
const INJ=[[2,'contracture'],[3,'élongation'],[4,'entorse de la cheville'],[6,'déchirure musculaire'],[99,'lésion du genou']];
const ATN={VIT:'Vitesse',TIR:'Tir',PAS:'Passe',DRI:'Dribble',DEF:'Défense',PHY:'Physique',PLO:'Plongeon',MAI:'Prise de balle',JAP:'Jeu au pied',PLA:'Placement',REF:'Réflexes'};
const AK={G:['PLO','MAI','JAP','PLA','REF','VIT'],O:['VIT','TIR','PAS','DRI','DEF','PHY']};
const AW={A:[.2,.35,.1,.2,0,.15],M:[.1,.15,.35,.25,.05,.1],D:[.15,0,.1,.05,.5,.2],G:[.22,.2,.08,.22,.25,.03]};
const AP={A:[4,6,-4,3,-25,0],M:[0,-3,6,4,-8,-1],D:[-2,-20,-5,-10,8,5],G:[2,0,-10,2,3,-25]};
const CUPR=['5e tour','6e tour','7e tour','8e tour','32es de finale','16es de finale','8es de finale','Quarts de finale','Demi-finales','Finale'];
const CUPP=[10e3,15e3,20e3,30e3,50e3,70e3,120e3,250e3,500e3,1.2e6];
const CUPAT=[9,11,13,15,17,20,23,26,29,34];
const EUP={LDC:{n:'Ligue des champions',st:18.6e6,w:2.1e6,d:.7e6,po:1e6,r16:11e6,qf:12.5e6,sf:15e6,f:18.5e6,win:6.5e6,s:[74,88],md:8},LE:{n:'Ligue Europa',st:4.3e6,w:.45e6,d:.15e6,po:.3e6,r16:1.75e6,qf:2.5e6,sf:2.8e6,f:4.5e6,win:4e6,s:[66,81],md:8},LC:{n:'Ligue Conférence',st:3.2e6,w:.4e6,d:.13e6,po:.2e6,r16:.8e6,qf:1.3e6,sf:2e6,f:3e6,win:2e6,s:[60,75],md:6}};
const EUAT=[5,7,9,11,14,16,19,20],EUKO=[['po',23,'Barrages'],['r16',26,'8es de finale'],['qf',30,'Quarts de finale'],['sf',32,'Demi-finales'],['f',34,'Finale']];
const INF={
 trib:{t:'Nouvelle tribune',get d(){return '+'+(G?DIV[G.div].seats:1500).toLocaleString('fr-FR')+' places'},c:()=>[3e6,6e6,15e6][G.div],w:20,ok:()=>true},
 loge:{t:'Loges VIP',d:'Recettes VIP à chaque match à domicile',c:()=>Math.round(1.5e6*sq2()*(G.loges+1)/1e3)*1e3,w:12,ok:()=>G.loges<3},
 form:{t:'Centre de formation',d:'Plus de jeunes chaque été, au meilleur potentiel',c:()=>[1e6,2.5e6,5e6][G.form],w:16,ok:()=>G.form<3},
 train:{t:"Centre d'entraînement",d:'Récupération, progression des jeunes, moins de blessures',c:()=>[1.2e6,3e6,6e6][G.train],w:14,ok:()=>G.train<3}
};
const SLOTS={maillot:{n:'Face avant du maillot',s:.32},dos:{n:'Dos du maillot',s:.08},manche:{n:'Manche',s:.07},short:{n:'Short',s:.03},equip:{n:'Équipementier',s:.16},naming:{n:'Naming du stade',s:.14}};
const BR=['Mutuelle Horizon','Groupe Valoris','Transports Kerval','Banque Ardent','Énergies Lumen','Hypermarché Sol','Fournil d’Or','Clinique Saint-Lys','Immobilière Belair','Assurances Tranquilou','Brasserie des Remparts','Garage Central Auto','Cabinet Lexor','Télécom Onda','Domaine Vauclair'],RISKY=['PariMax','BetFlash','CryptoBlé','Vroum Cola'],EQ=['Kervan Sport','Altis','Volta','Strada','Nordik','Tempo'];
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
const ITEMS={
 pel:{g:'Stade',t:'Pelouse',lv:['Naturelle','Hybride','Hybride chauffée'],c:[1.2e6,.6e6],w:[8,6],d:'Moins de blessures et meilleur jeu à domicile. Chauffée : plus jamais de terrain gelé.'},
 ecl:{g:'Stade',t:'Éclairage',lv:['Standard','LED qualité TV','LED et show lumière'],c:[.8e6,.4e6],w:[6,4],d:'Exigé pour jouer en Ligue 2 et en Ligue 1. Valorise les sponsors.'},
 ecr:{g:'Stade',t:'Écran géant',lv:['Aucun','Écran géant'],c:[.5e6],w:[4],d:'Attire plus de spectateurs et donne de la visibilité aux sponsors.'},
 buv:{g:'Stade',t:'Buvettes et restauration',lv:['Basiques','Rénovées','Espace restauration'],c:[.2e6,.5e6],w:[4,6],d:'Recette par spectateur : environ 1,50 €, puis 3 €, puis 4,50 €.'},
 bou:{g:'Stade',t:'Boutique officielle',lv:['Stand','Boutique au stade','Mégastore'],c:[.3e6,.8e6],w:[6,10],d:'+25 % de ventes de produits dérivés par niveau.'},
 sec:{g:'Stade',t:'Sécurité et vidéosurveillance',lv:['Minimum','Dispositif moderne'],c:[.25e6],w:[4],d:'Moins d’incidents et d’amendes, surtout les soirs de derby.'},
 loge:{g:'Stade',t:'Loges VIP',lv:['Aucune','Salon partenaires','Loges','Espace hospitalités'],c:null,w:[12,12,12],d:'Recettes VIP à chaque match à domicile et partenaires locaux en hausse.'},
 train:{g:'Entraînement',t:'Terrains d’entraînement',lv:['Un terrain','Deux terrains','Complexe','Centre de haut niveau'],c:[1.2e6,3e6,6e6],w:[14,14,14],d:'Progression des jeunes, récupération et moins de blessures.'},
 mus:{g:'Entraînement',t:'Musculation et récupération',lv:['Basique','Moderne','Balnéo et cryothérapie'],c:[.4e6,1.2e6],w:[6,8],d:'Meilleure récupération entre les matchs et moins de blessures.'},
 vid:{g:'Entraînement',t:'Analyse vidéo et data',lv:['Aucune','Cellule vidéo','Data et GPS'],c:[.3e6,.8e6],w:[4,6],d:'Meilleure préparation des matchs : léger bonus de niveau.'},
 form:{g:'Formation',t:'Centre de formation',lv:['Niveau 0','Niveau 1','Niveau 2','Niveau 3'],c:[1e6,2.5e6,5e6],w:[16,16,16],d:'Plus de jeunes chaque été, au meilleur potentiel.'},
 int:{g:'Formation',t:'Internat',lv:['Aucun','Internat'],c:[1.5e6],w:[20],d:'Un jeune de plus par promotion et une progression plus rapide.'}};
const LIC=[{cap:0,ecl:0,pel:0},{cap:5000,ecl:1,pel:0},{cap:10000,ecl:1,pel:1}];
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
function migrate(g){if(!g)return null;g.v=g.v||3;if(g.v<4){g.opt=g.opt||{live:true};g.fin=g.fin||[];g.sea=g.sea||{rev:0,exp:0,tin:0,tout:0,att:[],cash:[g.cash]};g.diff=g.diff??1;g.tuto=g.tuto||2;g.v=4}return g}
const readSlot=n=>{try{let s=localStorage.getItem(slotKey(n));if(!s&&n===1){s=localStorage.getItem('tribune-v3');}return s?migrate(JSON.parse(s)):null}catch(e){return null}};
const load=()=>readSlot(SLOT);
const dm=()=>DIV[G.div].dm,sq2=()=>Math.sqrt(dm());
const pname=()=>pick(FN)+' '+pick(LN);
const short=n=>n.split(' ').slice(1).join(' ')||n;
const log=t=>{G.log.unshift(`${G.cal&&G.cal[G.ci]?fmtDs(G.cal[Math.min(G.ci,G.cal.length-1)].d):'Été'} — ${t}`);G.log.length=Math.min(G.log.length,80)};
const S=id=>G.sq.find(p=>p.id===id);
const curD=()=>G.cal[Math.min(G.ci,G.cal.length-1)].d;
const win=()=>{if(!G.cal)return true;const d=new Date(curD()),m=d.getMonth(),day=d.getDate();return (m===7)||(m===8&&day<=1)||(m===0)||(m===1&&day<=2)};
const clubName=id=>id==='ME'?G.club.name:(G.clubs[id]?G.clubs[id].n:id);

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
  if(lg){const by={};DB.pl.forEach(x=>{if(x[2]===lg)(by[x[1]]=by[x[1]]||[]).push(x)});real=Object.entries(by).filter(([n,a])=>a.length>=14);if(rc)real.sort((a,b)=>(b[0]===rc)-(a[0]===rc));real=real.slice(0,18)}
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
 const Y=2025+G.season;G.year=Y;G.cal=buildCal(Y);G.ci=0;G.week=0;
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
const NPCD={maire:{r:'Maire de la ville',d:'Propriétaire du stade. Il peut financer tes projets… ou te compliquer la vie.'},ultra:{r:'Leader des ultras',d:'La voix du kop. Il peut porter l’équipe ou la lâcher.'},agent:{r:'Super-agent',d:'Il gère des joueurs dans tout le championnat.'},journ:{r:'Journaliste à L’Écho Sportif',d:'Il fait et défait les réputations.'},rival:{r:'Président du club rival',d:'Ton meilleur ennemi, à la tête du club rival.'},actio:{r:'Actionnaire principal',d:'Il tient les cordons de la bourse.'}};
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
