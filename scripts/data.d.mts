// Types de scripts/data.mjs (utilisé depuis TypeScript par legacy-vm.ts)
export const DATA_FILES: string[];
export function readData(f: string): Record<string, unknown>;
/** Code JavaScript qui définit toutes les constantes de données, à placer avant core.js */
export function dataPrelude(): string;
