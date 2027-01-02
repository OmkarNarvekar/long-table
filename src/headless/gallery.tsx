// A sheet of portraits for looking at: every decade, station, age and mark, at every size, on both papers.
// Usage: npx tsx src/headless/gallery.tsx [out.html] [world-seed] [colour]
// With `colour` they are printed in colour, and there are more of them: every skin and every dress.
// With a world seed it also draws real families from a simulated world, to see likeness run down the generations.
import { readFileSync, writeFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import type { ReactElement } from 'react';
import { EngravingDefs, Portrait, type PortraitPerson } from '../ui/portrait';
import type { Dress, FaceView } from '../sim/face';
import { GENES, GI } from '../sim/facegenes';

const args = process.argv.slice(2).filter((a) => a !== 'colour'), colour = process.argv.includes('colour');
const out = args[0] ?? '/tmp/work/gallery.html';
const worldSeed = args[1] ? Number(args[1]) : undefined;

function hash(n: number) {
  let x = (n | 0) ^ 0x9e3779b9;
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b);
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35);
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
}

// skin, hair and curl as they go together in the city's families
const BLOOD = [[0.3, 0.84, 0.45], [0.08, 0.42, 0.3], [0.76, 0.95, 0.88], [0.3, 0.95, 0.06], [0.45, 0.86, 0.55], [0.2, 0.7, 0.5], [0.1, 0.3, 0.3], [0.88, 0.96, 0.9], [0.28, 0.82, 0.3], [0.58, 0.9, 0.62], [0.14, 0.55, 0.3], [0.68, 0.94, 0.8]];
function face(seed: number, o: Partial<FaceView> & { genes?: Partial<Record<string, number>> } = {}): FaceView {
  const g = GENES.map((_, i) => Math.round(((hash(seed * 131 + i * 17) + hash(seed * 71 + i * 3)) / 2) * 99));
  if (colour) { const [skin, tone, curl] = BLOOD[seed % BLOOD.length]; g[GI.skin] = Math.round(99 * (skin + (hash(seed * 3) - 0.5) * 0.12)); g[GI.hairTone] = Math.round(99 * Math.min(1, tone + (hash(seed * 7) - 0.5) * 0.2)); g[GI.curl] = Math.round(99 * curl * (0.6 + hash(seed * 9) * 0.5)); }
  if (o.genes) for (const [k, v] of Object.entries(o.genes)) g[GI[k as keyof typeof GI]] = v!;
  return { g, year: o.year ?? 1950, style: o.style ?? o.year ?? 1950, dress: o.dress ?? 'suit', wear: o.wear ?? 0, marks: o.marks ?? [], mood: o.mood, frame: o.frame };
}

interface Cell { p: PortraitPerson; cap: string }
const cell = (seed: number, sex: 'm' | 'f', age: number, f: FaceView, cap: string, alive = true): Cell => ({ p: { portraitSeed: seed * 7919 + 13, sex, age, alive, intel: 2, face: f }, cap });

// each picture is rendered on its own, so React gives them all the same ids: number them, or they share one clip path
let drawn = 0;
const draw = (e: ReactElement) => { const k = `n${drawn++}_`; return renderToStaticMarkup(e).replace(/id="pt/g, `id="${k}pt`).replace(/url\(#pt/g, `url(#${k}pt`); };

function row(title: string, cells: Cell[], size: number): string {
  const inner = cells.map((c) => `<figure>${draw(<Portrait p={c.p} size={size} colour={colour} /> as ReactElement)}<figcaption>${c.cap}</figcaption></figure>`).join('');
  return `<section><h2>${title}</h2><div class="row">${inner}</div></section>`;
}

const sections: string[] = [];
const ERAS = [1905, 1925, 1938, 1955, 1964, 1975, 1987, 1998, 2012];

// men by decade and station
for (const d of ['boss', 'suit', 'sport', 'street', 'work'] as Dress[]) {
  sections.push(row(`Men, ${d}`, ERAS.map((y, i) => cell(100 + i * 7 + d.length, 'm', 34 + ((i * 7) % 20), face(100 + i * 7 + d.length, { year: y, style: y, dress: d, marks: i % 4 === 1 ? ['glasses'] : [] }), `${y} · ${d}`)), 150));
}
// women by decade
for (const d of ['lady', 'office', 'plain'] as Dress[]) {
  sections.push(row(`Women, ${d}`, ERAS.map((y, i) => cell(300 + i * 11 + d.length, 'f', 26 + ((i * 9) % 30), face(300 + i * 11 + d.length, { year: y, style: y, dress: d, marks: i % 3 === 0 ? ['pearls'] : i % 4 === 2 ? ['glasses'] : [] }), `${y} · ${d}`)), 150));
}
if (colour) {
  const YEARS = [1908, 1924, 1932, 1941, 1948, 1957, 1963, 1969, 1976, 1984, 1994, 2008], MEN: Dress[] = ['boss', 'suit', 'sport', 'street', 'work', 'clerk'], WOMEN: Dress[] = ['lady', 'plain', 'office'];
  const crowd = (n: number, from: number, sex?: 'm' | 'f') => Array.from({ length: n }, (_, i) => { const q = from + i, s = sex ?? (i % 5 < 3 ? 'm' : 'f'), y = YEARS[(i * 5 + from) % 12], age = 19 + Math.floor(hash(q * 5) * 60), d = s === 'm' ? MEN[Math.floor(hash(q * 11) * 6)] : WOMEN[Math.floor(hash(q * 11) * 3)]; return cell(q, s, age, face(q, { year: y, style: y, dress: d, wear: hash(q) < 0.3 ? 5 : 0, mood: (['calm', 'easy', 'warm', 'hard', 'sly', 'haughty', 'wary'] as const)[q % 7], marks: [...(age > 54 && hash(q * 2) < 0.5 ? ['glasses'] : []), ...(hash(q * 17) < 0.1 ? ['scar'] : []), ...(hash(q * 19) < 0.12 ? ['heavy'] : []), ...(d === 'lady' ? ['pearls'] : []), ...(d === 'boss' ? ['pocket'] : [])] }), `${y} ${d}, ${age}`); });
  sections.unshift(row('Men, large', crowd(8, 2000, 'm'), 300), row('Women, large', crowd(8, 2100, 'f'), 300), row('A crowd at 150', crowd(36, 2200), 150), row('at 84', crowd(45, 2300), 84), row('at 64', crowd(40, 2400), 64), row('at 44', crowd(60, 2500), 44));
}
// the stations of the law and the church
sections.push(row('The law, the church, the yard', [
  cell(501, 'm', 40, face(501, { year: 1928, dress: 'uniform' }), '1928 uniform'),
  cell(502, 'm', 45, face(502, { year: 1978, dress: 'uniform' }), '1978 uniform'),
  cell(503, 'm', 38, face(503, { year: 1962, dress: 'agent' }), '1962 agent'),
  cell(504, 'm', 44, face(504, { year: 1946, dress: 'detective' }), '1946 detective'),
  cell(505, 'm', 33, face(505, { year: 1936, dress: 'press' }), '1936 press'),
  cell(506, 'm', 52, face(506, { year: 1931, dress: 'clerk', marks: ['glasses'] }), '1931 clerk'),
  cell(507, 'm', 61, face(507, { year: 1958, dress: 'robe', marks: ['glasses'] }), '1958 judge'),
  cell(508, 'm', 55, face(508, { year: 1924, dress: 'priest', marks: ['cross'] }), '1924 priest'),
  cell(509, 'm', 29, face(509, { year: 1931, dress: 'prison', marks: ['inside', 'stubble', 'didtime'], wear: 4 }), '1931 inside'),
  cell(510, 'm', 41, face(510, { year: 1983, dress: 'prison', marks: ['inside', 'stubble', 'didtime'], wear: 8 }), '1983 inside'),
  cell(511, 'f', 36, face(511, { year: 1990, dress: 'prison', marks: ['inside'] }), '1990 inside'),
], 150));
// the looks, on two people and at the size of a stamp
const MOODS = ['calm', 'easy', 'warm', 'respect', 'wary', 'uneasy', 'afraid', 'contempt', 'hard', 'sly', 'haughty', 'angry', 'hate', 'grief'] as const;
for (const [sex, size] of [['m', 150], ['f', 150], ['m', 46], ['f', 46]] as const) sections.push(row(`Looks, ${sex === 'm' ? 'a man' : 'a woman'}, ${size}`, MOODS.map((m) => cell(sex === 'm' ? 411 : 412, sex, 36, face(sex === 'm' ? 411 : 412, { year: 1948, dress: sex === 'm' ? 'suit' : 'lady', mood: m }), m)), size));
// where the picture came from
sections.push(row('Frames', (['mugshot', 'wedding', 'press', 'funeral'] as const).flatMap((fr, i) => [
  cell(420 + i, 'm', 38, face(420 + i, { year: 1936, dress: 'suit', frame: fr, mood: 'hard' }), fr, fr !== 'funeral'),
  cell(430 + i, 'f', 31, face(430 + i, { year: 1952, dress: 'plain', frame: fr }), fr, fr !== 'funeral'),
]), 220));
// one man through his life
const life = [6, 12, 16, 22, 30, 40, 50, 60, 70, 82];
sections.push(row('One man, 1902 to 1984', life.map((a) => cell(777, 'm', a, face(777, { year: 1902 + a, style: Math.round(1902 + a - Math.max(0, Math.min(28, (a - 32) * 0.55))), dress: a < 14 ? 'child' : a < 20 ? 'street' : a < 30 ? 'sport' : a < 45 ? 'suit' : 'boss', wear: a > 30 ? 4 : 0, marks: a >= 52 ? ['glasses'] : [] }), `${a} · ${1902 + a}`)), 130));
sections.push(row('One woman, 1931 to 2013', life.map((a) => cell(778, 'f', a, face(778, { year: 1931 + a, style: Math.round(1931 + a - Math.max(0, Math.min(28, (a - 32) * 0.55))), dress: a < 14 ? 'child' : a < 30 ? 'plain' : 'lady', marks: a >= 30 ? ['pearls'] : [] }), `${a} · ${1931 + a}`)), 130));
// marks
sections.push(row('Marks', [
  cell(601, 'm', 38, face(601, { year: 1950, dress: 'sport', marks: ['scar'] }), 'scar'),
  cell(602, 'm', 44, face(602, { year: 1950, dress: 'sport', marks: ['nose', 'ear'] }), 'broken nose, ear'),
  cell(603, 'm', 50, face(603, { year: 1950, dress: 'suit', marks: ['gaunt'], wear: 8 }), 'gaunt'),
  cell(604, 'm', 56, face(604, { year: 1950, dress: 'boss', marks: ['heavy', 'pocket'] }), 'heavy, pocket'),
  cell(605, 'm', 34, face(605, { year: 1972, dress: 'street', marks: ['stubble', 'hiding'] }), 'hiding'),
  cell(606, 'f', 48, face(606, { year: 1946, dress: 'lady', marks: ['mourning'] }), 'mourning'),
  cell(607, 'f', 42, face(607, { year: 1958, dress: 'lady', marks: ['pearls', 'glasses'] }), 'pearls, glasses'),
  cell(608, 'f', 30, face(608, { year: 1977, dress: 'plain', marks: ['cross'] }), 'cross'),
  cell(609, 'm', 66, face(609, { year: 1966, dress: 'boss', marks: ['glasses'], wear: 6 }), 'old boss'),
  cell(610, 'm', 47, face(610, { year: 1940, dress: 'suit' }), 'dead', false),
], 150));
// colouring: skin, hair and curl, from the palest to the darkest
sections.push(row('Colouring', [0.04, 0.12, 0.22, 0.32, 0.45, 0.58, 0.7, 0.82, 0.92].map((s, i) => cell(700 + i, i % 2 ? 'f' : 'm', 32, face(700 + i, { year: 1968 + i * 3, dress: i % 2 ? 'office' : 'suit', genes: { skin: Math.round(s * 99), hairTone: Math.round(Math.min(0.97, 0.3 + s) * 99), curl: Math.round(Math.min(0.95, s * 1.05) * 99) } }), `skin ${s}`)), 130));
// bald and grey
sections.push(row('Hairlines and greying', [0, 0.15, 0.3, 0.45, 0.6, 0.75, 0.9].map((h, i) => cell(800 + i, 'm', 30 + i * 8, face(800 + i, { year: 1960, style: 1950, dress: 'suit', genes: { hairline: Math.round(h * 99), grey: 40 } }), `hairline ${h}, ${30 + i * 8}`)), 130));
// sizes
const sizes = [220, 120, 92, 62, 46, 34];
sections.push(`<section><h2>Sizes</h2><div class="row">${sizes.map((s) => `<figure>${draw(<Portrait p={cell(901, 'm', 45, face(901, { year: 1948, dress: 'boss', marks: ['glasses'] }), '').p} size={s} colour={colour} />)}<figcaption>${s}</figcaption></figure>`).join('')}${sizes.map((s) => `<figure>${draw(<Portrait p={cell(902, 'f', 33, face(902, { year: 1961, dress: 'lady', marks: ['pearls'] }), '').p} size={s} colour={colour} />)}<figcaption>${s}</figcaption></figure>`).join('')}</div></section>`);
sections.push(`<section><h2>Unknown</h2><div class="row">${[34, 62, 150].map((s) => `<figure>${draw(<Portrait p={{ portraitSeed: 5, sex: 'm', age: 40, alive: true, intel: 0 }} size={s} colour={colour} />)}</figure>`).join('')}</div></section>`);

if (worldSeed !== undefined) {
  const { families } = await import('./galleryworld');
  for (const fam of families(worldSeed)) sections.push(row(fam.title, fam.cells, 120));
}

const css = `
:root { --paper:#eee8da; --paper-2:#e5ddcb; --paper-3:#d9cfba; --ink:#1c1915; --ink-2:#4b4439; --ink-3:#7d7465; --rule:#c6bca6; --pt-paper:#efe9dc; --pt-ink:#221d17; --pt-tint:none; --type:'Courier New', monospace; --cond:'Arial Narrow', sans-serif; }
.dark { --paper:#1b1915; --paper-2:#23201b; --ink:#ebe3d1; --ink-3:#8e846f; --pt-paper:#b7ac95; --pt-ink:#1b1712; --pt-tint:brightness(.9) saturate(.92); background:#1b1915; color:#ebe3d1; }
body { margin:0; background:var(--paper); color:var(--ink); font: 13px Georgia, serif; }
section { padding: 10px 16px; }
h2 { font: 600 14px Georgia, serif; margin: 6px 0; }
.row { display:flex; gap:10px; flex-wrap: wrap; align-items: flex-end; }
figure { margin:0; text-align:center; }
figcaption { font-size: 11px; color: var(--ink-3); }
.portrait { display:block; background: var(--pt-paper); }
${readFileSync(new URL('../ui/litho/litho.css', import.meta.url), 'utf8')}
`;
const body = sections.join('\n');
const html = `<!doctype html><html><head><meta charset="utf-8"><style>${css}</style></head><body>${renderToStaticMarkup(<EngravingDefs />)}
<div id="light">${body}</div><div id="dark" class="dark">${sections.slice(0, 3).join('\n')}${sections.slice(-4).join('\n')}</div></body></html>`;
writeFileSync(out, html);
console.log(`wrote ${out} (${Math.round(html.length / 1024)} KB)`);
