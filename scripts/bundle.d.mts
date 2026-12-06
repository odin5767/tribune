// Types de scripts/bundle.mjs (utilisé depuis TypeScript par legacy-vm.ts)
/** Le portage TypeScript assemblé en un bloc de JavaScript qui crée la variable globale `name` (T par défaut) */
export function bundle(entry?: string, name?: string): string;
