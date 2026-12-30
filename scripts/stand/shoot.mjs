// Pictures of a night that is played by the hour, from the pages that the check has kept.
//   VIGIL=tram READ=2 KEEP=/tmp/tram.json npx tsx src/headless/v2vigils.ts
//   node scripts/stand/shoot.mjs /tmp/tram.json /tmp/shots            the first page of every beat and ending, on a screen and on a phone
//   node scripts/stand/shoot.mjs /tmp/tram.json /tmp/shots 3,7        only those pages, by their place in the file
//   LIST=1 says what is in the file. DARK=1 is the night paper. SCALE=2 for a picture that somebody else will see. TALL=1 is only the phone, WIDE=1 only the screen.
import { execSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const { chromium } = createRequire(import.meta.url)('playwright'), [file, out = '/tmp/shots', which] = process.argv.slice(2), pages = JSON.parse(readFileSync(file, 'utf8')), here = resolve(import.meta.dirname, '../..');
const first = new Set(), firsts = pages.map((p, i) => [p.label.split(' ')[1], i]).filter(([k]) => !first.has(k) && first.add(k)).map(([, i]) => i), list = which ? which.split(',').map(Number) : firsts;
if (process.env.LIST) { console.log(pages.map((p, i) => `${i} ${p.label}`).join('\n')); process.exit(0); }
const built = join(out, '.stand'); mkdirSync(out, { recursive: true });
execSync(`npx vite build --config scripts/stand/vite.config.ts`, { cwd: here, env: { ...process.env, STAND_OUT: resolve(built) }, stdio: ['ignore', 'ignore', 'inherit'] });
const browser = await chromium.launch(), sizes = [...(process.env.TALL ? [] : [['wide', 1360, 820]]), ...(process.env.WIDE ? [] : [['phone', 390, 844]])];
for (const [name, width, height] of sizes) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: Number(process.env.SCALE ?? 1), reducedMotion: process.env.STILL ? 'reduce' : 'no-preference' }), page = await ctx.newPage();
  page.on('pageerror', (e) => console.log(`ERROR ${e.message}`)); page.on('console', (m) => { if (m.type() === 'error') console.log(`ERROR ${m.text()}`); });
  await page.addInitScript((p) => { window.pages = p; }, pages); await page.goto(`file://${resolve(built, 'index.html')}`);
  if (process.env.DARK) await page.evaluate(() => { document.documentElement.dataset.theme = 'dark'; });
  for (const n of list) {
    await page.evaluate((k) => window.show(k), n); await page.waitForTimeout(pages[n].page.end ? 2700 : 750);
    const to = join(out, `${String(n).padStart(3, '0')}-${pages[n].label.split(' ')[1].replace('/', '-')}-${name}.png`); await page.screenshot({ path: to }); console.log(to);
    // whatever sticks out sideways on a phone, or is cut off
    const wide = await page.evaluate(() => { const w = document.documentElement.clientWidth; return [...document.querySelectorAll('.stg-root *')].filter((e) => !e.closest('svg') && !e.closest('.stg-set') && e.getBoundingClientRect().right > w + 1).slice(0, 3).map((e) => e.className || e.tagName); }); if (wide.length) console.log(`  sticks out: ${wide.join(', ')}`);
  }
  await ctx.close();
}
await browser.close();
