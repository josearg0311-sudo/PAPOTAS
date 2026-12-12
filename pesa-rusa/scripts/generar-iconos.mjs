// Genera los PNG de la PWA a partir de public/icons/favicon.svg con el Chromium de Playwright.
// Uso: npm run icons  (necesita Playwright instalado: npm i -D playwright && npx playwright install chromium)
// Los PNG ya están en el repositorio; solo hace falta si cambias el SVG.
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)('playwright');

const svg = await readFile(new URL('../public/icons/favicon.svg', import.meta.url), 'utf8');
const salidas = [
  { archivo: 'icon-192.png', tam: 192, margen: 0, redondo: true },
  { archivo: 'icon-512.png', tam: 512, margen: 0, redondo: true },
  { archivo: 'apple-touch-icon.png', tam: 180, margen: 0, redondo: false },
  // Maskable: el dibujo dentro de la zona segura (80 %), fondo a sangre.
  { archivo: 'icon-maskable-512.png', tam: 512, margen: 0.12, redondo: false },
];
const navegador = await chromium.launch();
const pagina = await navegador.newPage();
for (const s of salidas) {
  const interior = svg.replace('rx="112"', s.redondo ? 'rx="112"' : 'rx="0"');
  const pad = Math.round(s.tam * s.margen);
  await pagina.setViewportSize({ width: s.tam, height: s.tam });
  await pagina.setContent(`<html><body style="margin:0;background:${s.redondo ? 'transparent' : '#0f1115'}">
    <div style="width:${s.tam}px;height:${s.tam}px;padding:${pad}px;box-sizing:border-box">${interior.replace('<svg ', '<svg width="100%" height="100%" ')}</div></body></html>`);
  await pagina.screenshot({ path: new URL(`../public/icons/${s.archivo}`, import.meta.url).pathname, omitBackground: s.redondo });
  console.log('✓', s.archivo);
}
await navegador.close();
