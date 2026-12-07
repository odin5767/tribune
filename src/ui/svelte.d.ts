// Pour TypeScript : un fichier .svelte est un composant (le compilateur Svelte le traduit au moment de l'assemblage)
declare module '*.svelte' {
  import type { Component } from 'svelte';
  const c: Component<any>;
  export default c;
}
declare module '*.svelte.js' {
  export const ui: { ver: number };
}
