#!/usr/bin/env node
// Listens to the sound without ears: renders every kind of tune, every place and every effect in a real browser, without playing them, and
// fails if anything is silent, too loud, broken, or stops for long in the middle of a tune.
//   node scripts/sound-check.mjs                 everything
//   node scripts/sound-check.mjs --wav out/      and writes what it rendered, to be listened to
//   node scripts/sound-check.mjs --only music    music | air | fx
//   node scripts/sound-check.mjs --name siren    only what has this in its name
// It needs Playwright and its Chromium (npx playwright install chromium), which the repo does not depend on.
import { mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { createServer } from 'vite';

const arg = (k) => { const i = process.argv.indexOf(k); return i < 0 ? undefined : process.argv[i + 1]; };
const dir = arg('--wav'), only = arg('--only'), like = arg('--name');
let chromium;
try { ({ chromium } = createRequire(import.meta.url)('playwright')); } catch { try { ({ chromium } = createRequire('/usr/lib/node_modules/')('playwright')); } catch { console.log('sound-check: Playwright is not installed here, so nothing was rendered.'); process.exit(0); } }
if (dir) mkdirSync(dir, { recursive: true });

const server = await createServer({ root: new URL('..', import.meta.url).pathname, logLevel: 'error', server: { port: 5199 } });
await server.listen();
const browser = await chromium.launch(), page = await browser.newPage();
page.on('pageerror', (e) => { console.log('page error:', e.message); bad++; });
let bad = 0;
await page.goto('http://localhost:5199/scripts/sound-check.html');
await page.waitForFunction('window.ready');
const render = async (name, ask, lim) => {
  if (like && !name.includes(like)) return undefined;
  const r = await page.evaluate((a) => window.render(a), { ...ask, wav: !!dir });
  const why = [r.bad && 'not a number', r.peak > lim.peak && `peak ${r.peak.toFixed(2)}`, (lim.low ? r.peak < lim.low : r.rms < lim.rms) && `too quiet (peak ${r.peak.toFixed(3)}, rms ${r.rms.toFixed(4)})`, lim.gap && r.silence > lim.gap && `${r.silence.toFixed(1)} s of nothing`].filter(Boolean);
  console.log(`${why.length ? 'FAIL' : 'ok  '} ${name.padEnd(26)} peak ${r.peak.toFixed(2)} rms ${r.rms.toFixed(3)} longest silence ${r.silence.toFixed(1)} s${why.length ? '  ' + why.join(', ') : ''}`);
  if (why.length) bad++;
  if (dir && r.wav) writeFileSync(`${dir}/${name.replace(/\W+/g, '-')}.wav`, Buffer.from(r.wav, 'base64'));
  return r;
};
const YEARS = [1924, 1936, 1943, 1950, 1962, 1974, 1986, 2004];
if (!only || only === 'music') {
  const AT = { rag: 1924, blues: 1928, waltz: 1930, swing: 1937, ballad: 1939, wartime: 1943, cool: 1952, modal: 1960, bossa: 1963, funk: 1973, soul: 1976, synth: 1985, neon: 1988, hop: 1999, dusk: 2010, feast: 1950, cell: 1950, theme: 1920, last: 2019 };
  const all = (await page.evaluate(() => window.render({ kind: 'fx', seconds: 0.2, name: 'tap' }))).manners;
  for (const manner of all) await render(`tune ${manner}`, { kind: 'music', seconds: 70, year: AT[manner] ?? 1950, seed: 4242, manner }, { peak: 0.99, rms: 0.012, gap: manner === 'cell' ? 30 : manner === 'feast' || manner === 'theme' ? 14 : 6 });
  for (const year of YEARS) await render(`music ${year} house 77`, { kind: 'music', seconds: 45, year, seed: 77 }, { peak: 0.99, rms: 0.012, gap: 6 });
  for (const mood of ['tense', 'feast', 'inside', 'away', 'title', 'end']) await render(`music ${mood}`, { kind: 'music', seconds: 60, year: 1950, mood }, { peak: 0.99, rms: mood === 'inside' ? 0.004 : 0.012, gap: mood === 'inside' ? 30 : 8 });
  await render('music grief', { kind: 'music', seconds: 34, year: 1950, grief: true }, { peak: 0.99, rms: 0.015, gap: 8 });
}
if (!only || only === 'air') for (const place of ['home', 'study', 'street', 'bar', 'office', 'yard', 'war', 'gather', 'night']) for (const year of [1925, 1995]) await render(`air ${place} ${year}`, { kind: 'air', seconds: 40, place, year, month: place === 'home' ? 11 : 5 }, { peak: 0.9, rms: 0.002 });
if (!only || only === 'fx') { const first = await page.evaluate(() => window.render({ kind: 'fx', seconds: 0.5, name: 'tap' })); for (const name of first.cues) for (const year of name.match(/phone|siren|horn|coins|type|typing|car|whistle|burst/) ? [1925, 1960, 1990, 2010] : [1950]) await render(`fx ${name} ${year}`, { kind: 'fx', seconds: 6, name, year }, { peak: 0.98, low: 0.035 }); }
await browser.close(); await server.close();
console.log(bad ? `sound-check: ${bad} failed` : 'sound-check: all well');
process.exit(bad ? 1 : 0);
