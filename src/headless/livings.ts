// What the city does for a living: that no honest trade swallows the rest, that the piers are worked by people who live near
// them, that nobody carries slips for nobody, and that every trade has a name and a helper. Both editions, a few years each.
// Usage: npx tsx src/headless/livings.ts [seed=4242] [years=12] [v1|v2|both]
import { CREW_WORK, LIVINGS } from '../sim/data/livings';
import { ROLES } from '../sim/data/places';
import { SimHost } from '../sim/host';
import { crooked, livingFor } from '../sim/livings';
import { postLabel } from '../sim/text';
import { yearOf } from '../sim/calendar';
import type { Person, World } from '../sim/types';
import { advanceDay } from '../sim/tick';
import { installV2 } from '../sim/v2';
import { age, ctxOf, isAlive, isInside } from '../sim/world';

const seed = Number(process.argv[2] ?? 4242), years = Number(process.argv[3] ?? 12), which = process.argv[4] ?? 'both';
let bad = 0;
const say = (ok: boolean, what: string, detail = '') => { console.log(`${ok ? '  ok  ' : '  FAIL'} ${what}${detail ? ` (${detail})` : ''}`); if (!ok) bad++; };
const pc = (n: number, of: number) => `${Math.round(n / Math.max(1, of) * 100)}%`;

function look(w: World, name: string) {
  const all = Object.values(w.people).filter((p) => isAlive(p) && age(w, p) >= 16), men = all.filter((p) => p.sex === 'm');
  const tally = (l: Person[]) => { const m = new Map<string, number>(); for (const p of l) m.set(p.role, (m.get(p.role) ?? 0) + 1); return [...m].sort((a, b) => b[1] - a[1]); };
  const top = tally(men);
  console.log(`${name}, ${yearOf(w.day)}: ${men.length} men. ${top.slice(0, 14).map(([k, n]) => `${ROLES[k]?.label ?? k} ${pc(n, men.length)}`).join(', ')}`);
  say(top[0][1] / men.length < 0.16, 'no one trade is more than a sixth of the men', `${top[0][0]} ${pc(top[0][1], men.length)}`);
  const piers = men.filter((p) => p.role === 'dockworker'), near = piers.filter((p) => w.hoods[p.hood].docks).length;
  say(piers.length / men.length < 0.1, 'longshoremen are under a tenth of the men', pc(piers.length, men.length));
  say(piers.length < 12 || near / piers.length > 0.45, 'and near half of them or more live by the water', pc(near, piers.length));
  const crew = men.filter((p) => p.outfitId !== null && p.rank === 'associate'), run = crew.filter((p) => p.role === 'runner').length;
  say(run / crew.length < 0.4, 'most associates do something besides carry numbers', `runners ${pc(run, crew.length)}`);
  const loose = all.filter((p) => p.outfitId === null && p.id !== w.player.charId && crooked(p.role) && p.role !== 'bookmaker' && p.role !== 'fixer' && !isInside(w, p));
  say(loose.length < 25, 'hardly anybody does an outfit\'s work with no outfit', `${loose.length}`);
  say(crew.every((p) => postLabel(p, w).includes(w.outfits[p.outfitId!].name)), 'an associate is said to be somebody\'s');
}

say([...Object.keys(LIVINGS), ...Object.keys(CREW_WORK)].every((k) => ROLES[k]?.label && (ROLES[k].does || k === 'homemaker' || k === 'reporter')), 'every trade has a name and a helper');
for (const v of ['v1', 'v2']) {
  if (which !== 'both' && which !== v) continue;
  if (v === 'v2') installV2();
  const h = new SimHost(); h.command({ c: 'new', opts: { seed, path: 'soldier', heritage: 'italian' } } as never);
  const w = h.w!, c = ctxOf(w); w.player.auto = true; look(w, v);
  for (const end = yearOf(w.day) + years; yearOf(w.day) < end;) { advanceDay(c); w.pending = []; }
  look(w, v);
  // and the end of the century, dealt out fresh: the containers have come, and the switchboards are gone
  const day = w.day; w.day += 90 * 365; const l = Array.from({ length: 600 }, (_, i) => livingFor(c, { sex: i % 2 ? 'm' : 'f', age: 30, hood: i % w.hoods.length })); w.day = day;
  say(l.filter((k) => k === 'dockworker').length < 20 && !l.includes('operator'), 'the piers and the switchboards empty out by the end');
}
console.log(bad ? `\n${bad} wrong` : '\nall right');
process.exit(bad ? 1 : 0);
