// Produit les icônes PNG à partir de icones/icone.svg (Chrome sans fenêtre).
import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
const svg = readFileSync(new URL('../icones/icone.svg', import.meta.url), 'utf8');
const navigateur = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome' });
for (const taille of [180, 192, 512]) {
  const page = await navigateur.newPage({ viewport: { width: taille, height: taille } });
  await page.setContent(`<html><body style="margin:0">${svg.replace('<svg ', `<svg width="${taille}" height="${taille}" `)}</body></html>`);
  await page.screenshot({ path: new URL(`../icones/icone-${taille}.png`, import.meta.url).pathname });
  await page.close();
}
await navigateur.close();
