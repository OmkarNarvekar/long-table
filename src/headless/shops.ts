// The honest shops (sim/data/shops): is each sheet whole, does an ordinary month in an ordinary year leave something over, and does every
// rule ask a shop what it is like instead of going by its name?
// Usage: npx tsx src/headless/shops.ts
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { VENUE_KINDS } from '../sim/data/venues';
import { ALL, liveShops, SHOPS, shopsFor, starters, UPS } from '../sim/data/shops';
import { LABELS, type Shop } from '../sim/data/shops/kit';
import { lint, report, type Slips } from './slips';

let failures = 0; const slips: Slips = new Map();
const say = (ok: boolean, what: string, detail = '') => { console.log(`${ok ? '  ok  ' : '  FAIL'} ${what}${detail ? ` (${detail})` : ''}`); if (!ok) failures++; };
const read = (where: string, x: unknown): void => { if (typeof x === 'string') { if (x.includes(' ')) lint(slips, where, x.replace(/\{\w+\}/g, 'Rossi')); } else if (x && typeof x === 'object') Object.values(x).forEach((y) => read(where, y)); };
const all = ALL as readonly Shop[];

{
  const holes: string[] = [];
  for (const s of all) {
    const hole = (t: string) => holes.push(`${s.key}: ${t}`);
    if (!s.names.length || !s.stuff || !s.hand) hole('something isn\'t said'); if (!s.hosts.length || s.hosts.some((h) => !VENUE_KINDS[h])) hole('nowhere to keep it');
    if (s.is.some((l) => !LABELS[l])) hole('no such label'); if (new Set(s.ways.map((x) => x.key)).size !== 3) hole('it wants three ways'); if (s.feeds?.some((k) => !SHOPS[k])) hole('it feeds a shop that isn\'t there');
    const sum = Object.values(s.buys).reduce((a, b) => a + b, 0); if (Math.abs(sum - 1) > 0.001) hole(`its goods come to ${sum}`); if (s.steps.length !== 3 || s.steps.some((x) => !Object.keys(x.lift).length || !Object.keys(x.good).length || !Object.keys(x.bad).length || Object.values({ ...x.good, ...x.bad, ...x.lift }).some((n) => !Number.isFinite(n)))) hole('it wants three things to grow into, each with a good end and a bad one'); if (s.marks.length !== 3 || s.day.orders.length < 2 || s.day.jobs.length !== 4 || s.day.jobs.filter((j) => j.fine).length !== 1) hole('its big day isn\'t whole');
    if (s.best.some((m) => m < 1 || m > 12)) hole('no such month'); read(s.key, { ...s, stuff: '', hand: '', marks: s.marks.map((m) => m[1]), day: { jobs: s.day.jobs, orders: s.day.orders.map((o) => o[1]) } });
  }
  say(!holes.length, `${ALL.length} shops, nothing left out`, holes.join('; ')); say(new Set(all.map((s) => s.key)).size === ALL.length, 'no two of the same name');
  const idle = Object.keys(LABELS).filter((l) => !all.some((s) => s.is.includes(l as never))); say(!idle.length, 'every label is somebody\'s', idle.join(', '));
  say([1920, 1950, 1980, 2015].every((y) => starters(y).length > 1 && liveShops(y).length > 6 && shopsFor('storefront', y).length > 1), 'there is always one to begin with');
  for (const u of UPS) read(`up ${u.key}`, u);
}
{
  // four in ten of the people who could, in an ordinary year, at ordinary prices
  const month = (s: Shop, q: number) => Math.round(s.month({ custom: s.seats() * q, year: 1925 }).net), poor = all.filter((s) => month(s, 0.4) < 20 || month(s, 0.4) > 420), silly = all.filter((s) => month(s, 0.1) > 0);
  console.log(`      a month, half full: ${all.map((s) => `${s.key} ${month(s, 0.5)}`).join(', ')}`);
  say(!poor.length, 'one that four in ten use keeps a family', poor.map((s) => `${s.key} ${month(s, 0.4)}`).join(', ')); say(!silly.length, 'and an empty one doesn\'t', silly.map((s) => s.key).join(', '));
}
{
  const root = join(dirname(fileURLToPath(import.meta.url)), '..', 'sim'), some = `'(?:${all.map((s) => s.key).join('|')})'`, by = new RegExp(`(?:trade|shop)\\w*[!)?]* ?(?:===|!==) ?${some}|(?:TRADE|SHOPS)(?:\\.|\\[')(?:${all.map((s) => s.key).join('|')})\\b|${some}, ${some}, ${some}`), rules: string[] = [];
  for (const f of (readdirSync(root, { recursive: true }) as string[]).map((x) => x.split(sep).join('/')).filter((x) => /^(v2\/honest|places)\//.test(x) && x.endsWith('.ts'))) readFileSync(join(root, f), 'utf8').split('\n').forEach((l) => { if (by.test(l)) rules.push(`${f}: ${l.trim().slice(0, 110)}`); });
  say(!rules.length, 'no rule goes by a shop\'s name', rules.join('; '));
}
report(slips); if (failures) { console.log(`${failures} to put right`); process.exit(1); } console.log('all good');
