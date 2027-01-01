// A sheet of things you can buy, for looking at: each by itself, and on a few people, in colour and engraved.
// Usage: npx tsx src/headless/props.tsx <file in src/ui/v2/props, or all> [out.html] [key,key...]
// With `check` for a file, it only says which things nobody has drawn, and which drawings are broken.
import { writeFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import type { ReactElement } from 'react';
import { EngravingDefs, Portrait, type PortraitPerson } from '../ui/portrait';
import { propOf, Still, type Props } from '../ui/props/kit';
import '../ui/v2/props';
import { THING, THINGS } from '../sim/v2/own/data/things';
import { GENES } from '../sim/facegenes';
import type { Dress, FaceView } from '../sim/face';

const [, , what = 'all', out = '/tmp/work/props.html', only] = process.argv;
const hash = (n: number) => { let x = (n | 0) ^ 0x9e3779b9; x = Math.imul(x ^ (x >>> 16), 0x85ebca6b); x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35); return ((x ^ (x >>> 16)) >>> 0) / 4294967296; };
const sitter = (seed: number, sex: 'm' | 'f', age: number, year: number, dress: Dress, on: string[], marks: string[] = []): PortraitPerson => ({ portraitSeed: seed * 7919 + 13, sex, age, alive: true, intel: 2, face: { g: GENES.map((_, i) => Math.round(((hash(seed * 131 + i * 17) + hash(seed * 71 + i * 3)) / 2) * 99)), year, style: year, dress, wear: 0, marks, on } as FaceView });
let drawn = 0;
// each picture is rendered on its own, so React gives them all the same ids: number them
const draw = (e: ReactElement) => { const k = `n${drawn++}_`; return renderToStaticMarkup(e).replace(/id="(pt|st)/g, `id="${k}$1`).replace(/url\(#(pt|st)/g, `url(#${k}$1`); };

if (what === 'check') {
  const un = THINGS.filter((t) => !propOf(t.key)), broken: string[] = [];
  for (const t of THINGS) if (propOf(t.key)) {
    const html = [draw(<Still k={t.key} />), draw(<Still k={t.key} size={40} classic />), ...(['m', 'f'] as const).flatMap((sex) => [40, 84, 200].map((size) => draw(<Portrait p={sitter(7, sex, 40, t.from ?? 1930, sex === 'm' ? 'suit' : 'lady', [t.key])} size={size} colour />)))].join('');
    if (/NaN|undefined|Infinity/.test(html)) broken.push(t.key);
  }
  console.log(`${THINGS.length} things, ${THINGS.length - un.length} of them drawn.`); if (un.length) console.log(`Nobody has drawn: ${un.map((t) => `${t.sort}:${t.key}`).join(' ')}`); if (broken.length) console.log(`Broken: ${broken.join(' ')}`);
  process.exit(un.length || broken.length ? 1 : 0);
}
const mod = what === 'all' ? undefined : (await import(`../ui/v2/props/${what}.tsx`)) as Record<string, Props>;
const keys = only ? only.split(',') : mod ? Object.keys(Object.values(mod)[0]) : THINGS.map((t) => t.key).filter((k) => propOf(k));
const cards = keys.map((k) => {
  const t = THING[k], pr = propOf(k), y = Math.max(t?.from ?? 1920, Math.min(t?.to ?? 2015, t?.from ? t.from + 4 : 1936)), f = t?.sex === 'f', g = (['m', 'f'] as const).filter((s) => !t?.sex || t.sex === s);
  const people = pr?.on ? [...g.map((s) => sitter(s === 'm' ? 11 : 23, s, 38, y, s === 'm' ? 'suit' : 'lady', [k])), sitter(f ? 31 : 42, f ? 'f' : 'm', 63, y, f ? 'plain' : 'boss', [k], ['heavy'])] : [];
  return `<section><h3>${k} <small>${t ? `${t.n}, ${t.from ?? ''}-${t.to ?? ''} $${t.price}` : 'NOT IN THE TABLE'}</small></h3><div>${draw(<Still k={k} size={150} />)}${draw(<Still k={k} size={48} />)}${draw(<Still k={k} size={72} classic />)}${people.map((p) => draw(<Portrait p={p} size={200} colour />)).join('')}${people[0] ? draw(<Portrait p={people[0]} size={84} colour />) + draw(<Portrait p={people[0]} size={44} colour />) + draw(<Portrait p={people[0]} size={150} />) : ''}</div></section>`;
});
writeFileSync(out, `<!doctype html><meta charset="utf-8"><style>:root{--pt-paper:#efe9dc;--pt-ink:#221d17;--cond:Georgia}body{background:#efe6d2;font:13px Georgia;margin:10px}section{display:inline-block;margin:0 14px 12px 0;vertical-align:top}h3{margin:0 0 4px;font-size:14px}small{font-weight:400}div{display:flex;gap:6px;align-items:flex-end}</style>${draw(<EngravingDefs />)}${cards.join('')}`);
console.log(`${keys.length} things in ${out}`);
