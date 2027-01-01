// A picture of a page on disk, to look at. Usage: node scripts/shot.cjs page.html out.png [width] [height] [scroll down]
const { chromium } = require('playwright');
(async () => { const [, , i, o, w = 1400, h = 1100, y = 0] = process.argv, b = await chromium.launch(), p = await b.newPage({ viewport: { width: +w, height: +h } }); await p.goto(`file://${require('path').resolve(i)}`); await p.evaluate((d) => scrollTo(0, d), +y); await p.screenshot({ path: o }); await b.close(); })();
