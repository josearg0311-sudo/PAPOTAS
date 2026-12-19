const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const F = p => 'data:font/woff;base64,' + fs.readFileSync(path.join(__dirname, '../../canal/recursos/fuentes', p)).toString('base64');
const css = `@font-face{font-family:Mont;font-weight:900;src:url(${F('montserrat-latin-900-normal.woff')})}@font-face{font-family:Mont;font-weight:800;src:url(${F('montserrat-latin-800-normal.woff')})}body{margin:0}`;
(async () => { const b = await chromium.launch();
  for (const [html, w, h, out] of JSON.parse(process.argv[2])) {
    const p = await b.newPage({ viewport: { width: w, height: h } });
    await p.setContent(`<html><head><style>${css}</style></head><body>${fs.readFileSync(path.join(__dirname, html), 'utf8')}</body></html>`);
    await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300);
    await p.screenshot({ path: path.join(__dirname, out), type: out.endsWith('.jpg') ? 'jpeg' : 'png', quality: out.endsWith('.jpg') ? 92 : undefined }); }
  await b.close(); })();
