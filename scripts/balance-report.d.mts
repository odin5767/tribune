// Types de scripts/balance-report.mjs (utilisé depuis TypeScript par balance-node.ts)
export interface DivStats { niveau: number; budgetM: number; effectif: number }
export interface SeasonSnap { year: number; div: number; cash: number; divs: DivStats[]; n2?: boolean }
export type BalanceEntry = SeasonSnap | { over: string } | { stuck: string };
export const LIM: { niveau: [number, number]; budget: [number, number]; eff: [number, number] }[];
/** Affiche le tableau et renvoie la liste des problèmes (vide si tout va bien) ; silencieux : n'affiche rien */
export function report(res: BalanceEntry[], seconds: number, errors?: string[], silencieux?: boolean): string[];
