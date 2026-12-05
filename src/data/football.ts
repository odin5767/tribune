// Référentiel football, repris à l'identique de src/legacy/core.js (vérifié par tests/unit/data.test.ts).
// Prochaine étape de la feuille de route : déplacer ces tableaux dans des fichiers data/*.json.
import type { AttrKey, Formation, Line, Role, StyleKey } from '../types.ts';

export interface Division {
  /** Nom */ n: string;
  /** Droits TV */ tv: number;
  /** Fourchette de niveau des adversaires */ opp: [number, number];
  /** Sponsoring de référence */ sp: number;
  /** Affluence de référence */ dem: number;
  /** Prix du billet de référence */ ref: number;
  /** Multiplicateur économique */ dm: number;
  /** Fourchette de salaire d'entraîneur */ coach: [number, number];
  loge: number; mer: number; staff: number; seats: number;
  /** Fourchette de budget des clubs IA */ bud: [number, number];
}

export const DIV: Division[] = [
  { n: 'Ligue 3', tv: .3e6, opp: [48, 60], sp: 2.2e6, dem: 2500, ref: 10, dm: 1, coach: [60e3, 150e3], loge: 8e3, mer: 500, staff: .8e6, seats: 1500, bud: [2e6, 8e6] },
  { n: 'Ligue 2', tv: 1.6e6, opp: [57, 68], sp: 6e6, dem: 8300, ref: 15, dm: 5, coach: [200e3, 500e3], loge: 25e3, mer: 3000, staff: 3e6, seats: 3000, bud: [5e6, 36e6] },
  { n: 'Ligue 1', tv: 8e6, opp: [66, 82], sp: 15e6, dem: 27600, ref: 28, dm: 20, coach: [.8e6, 4e6], loge: 120e3, mer: 30000, staff: 10e6, seats: 5000, bud: [22e6, 300e6] },
];
/** Niveau moyen d'un joueur par division */
export const LVL = [55, 63, 74];

export const FN = ['Lucas', 'Yanis', 'Mamadou', 'Théo', 'Kevin', 'Romain', 'Enzo', 'Ibrahima', 'Nicolas', 'Julien', 'Hugo', 'Bilal', 'Maxime', 'Jordan', 'Moussa', 'Florian', 'Dylan', 'Adrien', 'Sofiane', 'Clément', 'Ryan', 'Alexis', 'Killian', 'Nathan', 'Marco', 'Oscar', 'Lenny', 'Tiago', 'Jonas', 'Samuel', 'Ismaël', 'Baptiste', 'Aurélien', 'Cheikh', 'Loïc', 'Matteo', 'Noah', 'Rayan', 'Kylian', 'Valentin', 'Wesley', 'Amine', 'Pape', 'Diego', 'Mathis', 'Quentin', 'Gaël', 'Ousmane', 'Bastien', 'Lassana'];
export const LN = ['Ferrand', 'Diallo', 'Kessler', 'Moreau', 'Benali', 'Lemaire', 'Traoré', 'Schmitt', 'Garnier', 'Rousseau', 'Camara', 'Weber', 'Lefort', 'Pereira', 'Marchal', 'Koné', 'Hoarau', 'Brun', 'Dupuis', 'Keita', 'Vasseur', 'Muller', 'Ndiaye', 'Laurent', 'Fabre', 'Colin', 'Bertrand', 'Sanchez', 'Petit', 'Roche', 'Meunier', 'Sylla', 'Hoffmann', 'Barbier', 'Cissé', 'Leroux', 'Mendy', 'Gauthier', 'Kieffer', 'Da Silva', 'Bakayoko', 'Lopes', 'Guerin', 'Fofana', 'Marty', 'Dembélé', 'Rey', 'Thiam', 'Baudry', 'Mbaye'];
export const NATP = ['France', 'France', 'France', 'France', 'France', 'France', 'Sénégal', 'Mali', 'Côte d’Ivoire', 'Cameroun', 'Algérie', 'Maroc', 'Guinée', 'RD Congo', 'Portugal', 'Belgique', 'Brésil', 'Haïti'];

/** Poste → [ligne, libellé] */
export const ROLES: Record<Role, [Line, string]> = {
  GB: ['G', 'Gardien'], DC: ['D', 'Défenseur central'], DG: ['D', 'Latéral gauche'], DD: ['D', 'Latéral droit'],
  MDC: ['M', 'Milieu défensif'], MC: ['M', 'Milieu central'], MOC: ['M', 'Milieu offensif'], MG: ['M', 'Milieu gauche'], MD: ['M', 'Milieu droit'],
  AG: ['A', 'Ailier gauche'], AD: ['A', 'Ailier droit'], BU: ['A', 'Avant-centre'],
};
/** Profil d'attributs typique de chaque poste (écarts VIT, TIR, PAS, DRI, DEF, PHY) */
export const RO_OFF: Record<Role, number[]> = {
  GB: [0, 0, 0, 0, 0, 0], DC: [-4, -6, -2, -6, 6, 6], DG: [6, -4, 2, 2, -2, -2], DD: [6, -4, 2, 2, -2, -2],
  MDC: [-3, -4, 2, -4, 8, 4], MC: [0, 0, 3, 0, 0, 0], MOC: [1, 3, 4, 5, -6, -4], MG: [4, 0, 2, 3, -3, -2], MD: [4, 0, 2, 3, -3, -2],
  AG: [7, 1, 0, 6, -2, -4], AD: [7, 1, 0, 6, -2, -4], BU: [-2, 7, -3, -1, -2, 5],
};
/** Répartition des postes au sein d'une ligne (tirage d'un poste) */
export const RO_MIX: Record<Line, [Role, number][]> = {
  G: [['GB', 1]],
  D: [['DC', .5], ['DG', .25], ['DD', .25]],
  M: [['MDC', .25], ['MC', .35], ['MOC', .14], ['MG', .13], ['MD', .13]],
  A: [['BU', .5], ['AG', .25], ['AD', .25]],
};
/** Postes voisins et adéquation */
export const NEAR: Partial<Record<Role, Partial<Record<Role, number>>>> = {
  DC: { MDC: .8, DG: .75, DD: .75 }, DG: { DD: .85, MG: .85, DC: .78, AG: .72 }, DD: { DG: .85, MD: .85, DC: .78, AD: .72 },
  MDC: { MC: .9, DC: .8, MOC: .7 }, MC: { MDC: .88, MOC: .88, MG: .78, MD: .78 }, MOC: { MC: .88, AG: .8, AD: .8, BU: .76 },
  MG: { AG: .9, DG: .8, MD: .85, MC: .78 }, MD: { AD: .9, DD: .8, MG: .85, MC: .78 },
  AG: { AD: .88, MG: .9, MOC: .8, BU: .76 }, AD: { AG: .88, MD: .9, MOC: .8, BU: .76 }, BU: { MOC: .74, AG: .74, AD: .74 },
};
/** Systèmes, ligne par ligne */
export const FS: Record<Formation, Role[][]> = {
  '4-4-2': [['GB'], ['DG', 'DC', 'DC', 'DD'], ['MG', 'MC', 'MC', 'MD'], ['BU', 'BU']],
  '4-3-3': [['GB'], ['DG', 'DC', 'DC', 'DD'], ['MC', 'MDC', 'MC'], ['AG', 'BU', 'AD']],
  '4-2-3-1': [['GB'], ['DG', 'DC', 'DC', 'DD'], ['MDC', 'MDC'], ['AG', 'MOC', 'AD'], ['BU']],
  '4-1-4-1': [['GB'], ['DG', 'DC', 'DC', 'DD'], ['MDC'], ['MG', 'MC', 'MC', 'MD'], ['BU']],
  '4-3-1-2': [['GB'], ['DG', 'DC', 'DC', 'DD'], ['MC', 'MDC', 'MC'], ['MOC'], ['BU', 'BU']],
  '3-5-2': [['GB'], ['DC', 'DC', 'DC'], ['MG', 'MC', 'MDC', 'MC', 'MD'], ['BU', 'BU']],
  '3-4-3': [['GB'], ['DC', 'DC', 'DC'], ['MG', 'MC', 'MC', 'MD'], ['AG', 'BU', 'AD']],
  '5-3-2': [['GB'], ['DG', 'DC', 'DC', 'DC', 'DD'], ['MC', 'MDC', 'MC'], ['BU', 'BU']],
};
export const FORMATIONS = Object.keys(FS) as Formation[];
/** Nombre de joueurs par ligne pour chaque système */
export const FORM = Object.fromEntries(FORMATIONS.map(f => [f,
  FS[f].flat().reduce((a, r) => (a[ROLES[r][0]]++, a), { G: 0, D: 0, M: 0, A: 0 } as Record<Line, number>)])) as Record<Formation, Record<Line, number>>;

export interface Style {
  n: string;
  d: string;
  /** Attributs recherchés : [qui (ligne, poste, W = côtés, * = tous), attribut, poids] */
  k: [string, AttrKey, number][];
  /** Affinité avec les systèmes */
  syn: Partial<Record<Formation, number>>;
}
export const STYL: Record<StyleKey, Style> = {
  pos: { n: 'Possession', d: 'Circulation patiente : on garde le ballon et on use l’adversaire.', k: [['M', 'PAS', 3], ['D', 'PAS', 1], ['M', 'DRI', 1], ['A', 'DRI', 1]], syn: { '4-3-3': 1, '4-2-3-1': .5, '4-3-1-2': .5, '5-3-2': -1, '4-4-2': -.5 } },
  pres: { n: 'Pressing haut', d: 'Récupération très haut. Use les organismes : il faut du coffre.', k: [['*', 'PHY', 2], ['*', 'VIT', 1], ['A', 'DEF', 1], ['M', 'DEF', 1]], syn: { '4-3-3': 1, '4-2-3-1': .5, '3-4-3': .5, '5-3-2': -1 } },
  contre: { n: 'Contre-attaque', d: 'Bloc compact, puis transitions éclair vers des attaquants rapides.', k: [['A', 'VIT', 3], ['D', 'DEF', 1], ['M', 'PAS', 1]], syn: { '4-2-3-1': .5, '5-3-2': .5, '4-4-2': .5, '4-1-4-1': .5 } },
  ailes: { n: 'Jeu sur les ailes', d: 'Débordements, centres, un avant-centre qui attaque le ballon.', k: [['W', 'VIT', 2], ['W', 'DRI', 2], ['BU', 'PHY', 1], ['BU', 'TIR', 1]], syn: { '4-4-2': 1, '4-3-3': 1, '3-4-3': 1, '4-3-1-2': -1.5, '3-5-2': .5 } },
  direct: { n: 'Jeu direct', d: 'Ballons longs vers un avant-centre puissant, on saute le milieu.', k: [['BU', 'PHY', 3], ['BU', 'TIR', 1], ['D', 'PHY', 1], ['D', 'PAS', 1]], syn: { '4-4-2': 1, '3-5-2': .5, '4-3-1-2': .5 } },
  bloc: { n: 'Bloc bas', d: 'Défendre d’abord, laisser le ballon, piquer en contre et sur coups de pied arrêtés.', k: [['D', 'DEF', 3], ['MDC', 'DEF', 2], ['D', 'PHY', 1], ['A', 'VIT', 1]], syn: { '5-3-2': 1, '4-1-4-1': 1, '4-3-3': -.5 } },
};
export const STYLES = Object.keys(STYL) as StyleKey[];
/** Calibrage de styleFit : score « neutre » de chaque style */
export const STC: Record<StyleKey, number> = { pos: 4.6, pres: -6, contre: 5.1, ailes: 6.1, direct: 1.2, bloc: 4.7 };
/** Styles de prédilection de chaque profil d'entraîneur */
export const COACH_STY: Record<string, StyleKey[]> = {
  'Le tacticien': ['pos', 'pres', 'contre'], 'Le meneur d’hommes': ['pres', 'contre', 'ailes'], 'Le formateur': ['pos', 'ailes', 'pres'],
  'Le vieux briscard': ['bloc', 'direct', 'contre'], 'Le gourou': ['pres', 'pos'],
};
/** Profils d'entraîneur et leurs bonus */
export const STY: [string, Partial<Record<'tac' | 'hum' | 'jeu' | 'ego', number>>][] = [
  ['Le tacticien', { tac: 16 }], ['Le meneur d’hommes', { hum: 16 }], ['Le formateur', { jeu: 22 }],
  ['Le vieux briscard', { tac: 6, hum: 6, ego: -12 }], ['Le gourou', { tac: 10, ego: 28 }],
];

/** Clés d'attributs : gardiens (G) et joueurs de champ (O) */
export const AK: Record<'G' | 'O', AttrKey[]> = { G: ['PLO', 'MAI', 'JAP', 'PLA', 'REF', 'VIT'], O: ['VIT', 'TIR', 'PAS', 'DRI', 'DEF', 'PHY'] };
/** Poids des attributs dans la note, par ligne */
export const AW: Record<Line, number[]> = { A: [.2, .35, .1, .2, 0, .15], M: [.1, .15, .35, .25, .05, .1], D: [.15, 0, .1, .05, .5, .2], G: [.22, .2, .08, .22, .25, .03] };
/** Profil d'attributs typique de chaque ligne */
export const AP: Record<Line, number[]> = { A: [4, 6, -4, 3, -25, 0], M: [0, -3, 6, 4, -8, -1], D: [-2, -20, -5, -10, 8, 5], G: [2, 0, -10, 2, 3, -25] };
