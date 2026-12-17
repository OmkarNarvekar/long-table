// Renders the street map to a standalone HTML page, for looking at the engraving without starting a game.
// Usage: npx tsx src/headless/mapsheet.tsx [year=1931] [out=/tmp/mapsheet.html] [dark]
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { HOODS } from '../sim/data/places';
import type { MapView } from '../sim/viewtypes';
import { CityMap } from '../ui/citymap';

const year = Number(process.argv[2] ?? 1931);
const out = process.argv[3] ?? '/tmp/mapsheet.html';
const dark = process.argv.includes('dark');

let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const outfits = [0, 1, 2, 3, 4, 5, 6, 7].map((p) => ({ id: p + 1, name: `outfit ${p}`, pattern: p }));
const LEVELS = ['presence', 'foothold', 'control', 'dominion'];
const m = {
  year, playerHood: 0, venuesByHood: {}, wars: [],
  outfits: outfits.map((o) => ({ ...o, kind: 'family', heritage: 'italian', venues: 3, members: 10, strength: 1, seat: false, mine: o.pattern === 0, atWarWithYou: false, turf: [], founded: 1900, actions: [] })),
  hoods: HOODS.map((h, id) => {
    const held = rnd() < 0.72;
    const o = outfits[Math.floor(rnd() * outfits.length)];
    const second = outfits[Math.floor(rnd() * outfits.length)];
    return {
      id, name: h.name, borough: h.borough, x: h.x, y: h.y, wealth: h.wealth, heritage: h.heritage, docks: !!h.docks, night: !!h.night,
      heat: rnd() < 0.1 ? 70 : 10, venues: 4,
      control: held ? [{ outfit: o.id, share: 0.6, level: LEVELS[Math.floor(rnd() * 4)], pattern: o.pattern }, ...(rnd() < 0.3 ? [{ outfit: second.id, share: 0.3, level: 'foothold', pattern: second.pattern }] : [])] : [],
    };
  }),
} as unknown as MapView;

const byId = new Map(m.outfits.map((o) => [o.id, o]));
const svg = renderToStaticMarkup(<CityMap m={m} byId={byId} onSel={() => {}} sel={dark ? undefined : 5} mode="control" onMode={() => {}} onMark={() => {}} />);
const root = resolve(import.meta.dirname, '../..');
const css = readFileSync(resolve(root, 'src/ui/styles.css'), 'utf8').replaceAll("url('@fontsource/", `url('file://${root}/node_modules/@fontsource/`);
writeFileSync(out, `<!doctype html><html${dark ? " data-theme='dark'" : ''}><head><meta charset="utf-8"><style>${css}\nbody{padding:16px;background:var(--paper)} .map-wrap{width:1080px}</style></head><body><div class="map-wrap">${svg}</div></body></html>`);
console.log(`wrote ${out}`);
