// Real families from a simulated world, for the portrait gallery: a grandfather, his sons and their sons, side by side.
import { newWorld } from '../sim/gen';
import { advanceDay } from '../sim/tick';
import { wire } from '../sim/wire';
import { ctxOf, isAlive, P, age } from '../sim/world';
import { faceOf, likeness } from '../sim/face';
import { nm } from '../sim/text';
import type { PortraitPerson } from '../ui/portrait';
import type { Person } from '../sim/types';

interface Cell { p: PortraitPerson; cap: string }

export function families(seed: number): { title: string; cells: Cell[] }[] {
  wire();
  const w = newWorld({ seed });
  ctxOf(w);
  for (let i = 0; i < 365 * 40; i++) advanceDay(ctxOf(w));
  const all = Object.values(w.people) as Person[];
  const out: { title: string; cells: Cell[] }[] = [];
  const seen = new Set<number>();
  const cellOf = (p: Person): Cell => ({
    p: { portraitSeed: p.id * 7919 + p.born, sex: p.sex, age: age(w, p), alive: p.died === undefined, intel: 2, face: faceOf(w, p) },
    cap: `${nm(p)}${p.died === undefined ? '' : ' (dead)'}<br>${likeness(w, p) ?? ''}`,
  });
  // lines of three: a man, his son, his son's child
  for (const g of all) {
    if (out.length >= 6) break;
    if (seen.has(g.id) || g.father !== undefined && P(w, g.father)) continue;
    const kids = all.filter((k) => k.father === g.id || k.mother === g.id);
    if (!kids.length) continue;
    const kid = kids[0];
    const grand = all.filter((k) => k.father === kid.id || k.mother === kid.id);
    if (!grand.length) continue;
    const line = [g, kid, ...grand.slice(0, 3)];
    line.forEach((p) => seen.add(p.id));
    out.push({ title: `The ${g.last} line`, cells: line.map(cellOf) });
  }
  void isAlive;
  return out;
}
