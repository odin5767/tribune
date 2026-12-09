// Icônes de l'application installable (src/pwa/*.png), dessinées depuis src/pwa/icon.svg par le navigateur des tests
// (Playwright, déjà installé). À relancer seulement si l'icône change : node scripts/icons.mjs
import { chromium } from 'playwright';
import { readFileSync, writeFileSync } from 'node:fs';
const svg = readFileSync(new URL('../src/pwa/icon.svg', import.meta.url), 'utf8');
const browser = await chromium.launch();
const page = await browser.newPage();
// maskable : le système peut rogner jusqu'à 10 % de chaque côté, l'icône est réduite au centre (zone sûre)
const out = [['icon-192.png', 192, 1], ['icon-512.png', 512, 1], ['icon-maskable-512.png', 512, 0.78], ['apple-touch-icon.png', 180, 1]];
for (const [f, n, k] of out) {
  await page.setViewportSize({ width: n, height: n });
  await page.setContent(`<body style="margin:0;background:#141614;display:grid;place-items:center;width:${n}px;height:${n}px">`
    + `<div style="width:${n * k}px;height:${n * k}px">${svg.replace('<svg ', '<svg width="100%" height="100%" ')}</div></body>`);
  writeFileSync(new URL(`../src/pwa/${f}`, import.meta.url), await page.screenshot({ type: 'png' }));
  console.log('OK ', f);
}
await browser.close();
