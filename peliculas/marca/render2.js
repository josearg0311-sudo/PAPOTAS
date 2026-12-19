const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const F = p => 'data:font/woff;base64,' + fs.readFileSync(path.join(__dirname, '../../canal/recursos/fuentes', p)).toString('base64');
(async () => { const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 2560, height: 1440 } });
  const fp = 'file://' + path.join(__dirname, 'tmp_banner.html');
  fs.writeFileSync(path.join(__dirname, 'tmp_banner.html'), `<html><head><style>@font-face{font-family:Mont;font-weight:900;src:url(${F('montserrat-latin-900-normal.woff')})}@font-face{font-family:Mont;font-weight:800;src:url(${F('montserrat-latin-800-normal.woff')})}body{margin:0}</style></head><body>${fs.readFileSync(path.join(__dirname,'banner.html'),'utf8')}</body></html>`);
  await p.goto(fp); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(500);
  await p.screenshot({ path: path.join(__dirname, 'Spoilerazo - portada del canal.jpg'), type: 'jpeg', quality: 90 });
  fs.unlinkSync(path.join(__dirname, 'tmp_banner.html')); await b.close(); })();
