// What the letters about a man's own things are brought with (sim/v2/own): whoever is asked has something on, and somebody to be asked by.
import { director, type Cast, type Scene } from '../../sim/director';
import type { Person } from '../../sim/types';
import { isAlive, type Ctx } from '../../sim/world';
import { ABOVE, ADMIRE, drawer, SEEN, TAX, TIN, TITLE, WANT_CARDS, WHOSE } from '../../sim/v2/own/cards';
import { COPY, HORSE, LAKE, PARROT } from '../../sim/v2/own/cards2';
import { dealers } from '../../sim/v2/own/dealers';
import { add, def, ownOf } from '../../sim/v2/own/state';
import type { Item } from '../../sim/v2/own/types';

const dress = (c: Ctx, p: Person, n: number): Item[] => {
  if (!c.w.v2) return []; c.w.v2.own = undefined; const o = ownOf(c.w); p.wealth = Math.max(p.wealth, 9000); o.things = []; o.loud = 1200 + n * 300;
  return [n % 2 ? 'camel' : 'wool', ['gold', 'lid', 'sapphire'][n % 3], n % 2 ? 'roadster' : 'saloon'].map((k) => add(c.w, k, { on: true, say: 'It was in the window.' }));
};
const cast = (x: Scene, set?: (c: Ctx, all: Item[], p: Person) => void) => (c: Ctx, p: Person, n: number): Cast | undefined => { const all = dress(c, p, n); if (!all.length) return undefined; set?.(c, all, p); return director.office.fill(c, x); };
const stranger = (c: Ctx, not: number) => c.rng.pick(Object.values(c.w.people).filter((q) => isAlive(q) && q.id !== not && q.tier === 'full'));
export const BROUGHT: Record<string, (c: Ctx, p: Person, n: number) => Cast | undefined> = {
  ...Object.fromEntries(WANT_CARDS.map((x) => [x.id, cast(x)])),
  [ADMIRE.id]: cast(ADMIRE), [ABOVE.id]: cast(ABOVE), [TAX.id]: cast(TAX), [TIN.id]: cast(TIN),
  [WHOSE.id]: cast(WHOSE, (c, all, p) => { all[1].whose = stranger(c, p.id).id; }), [SEEN.id]: cast(SEEN, (_c, all) => { all[2].seen = 70; }),
  [TITLE.id]: cast(TITLE, (c, _all, p) => { ownOf(c.w).name = { who: stranger(c, p.id).id, n: 900, day: c.w.day - 400 }; }),
  ...Object.fromEntries(([[HORSE, ['racehorse', 'greyhound', 'pigeons']], [PARROT, ['parrot']], [LAKE, ['cabin', 'hut', 'lodge']], [COPY, ['master', 'bronze', 'squares']]] as const).map(([x, ks]) => [x.id, (c: Ctx, p: Person, n: number) => { if (!dress(c, p, n).length) return undefined; const y = add(c.w, ks[n % ks.length], { on: true, paid: 400, say: 'It was in the window.' }); if (x === COPY) y.fake = 1; return director.office.fill(c, x); }])),
  v2_o_late: (c, p, n) => { if (!dress(c, p, n).length) return undefined; dealers(c); const o = ownOf(c.w), k = Object.keys(o.dealers)[n % Object.keys(o.dealers).length], d = o.dealers[k]; if (!d) return undefined; d.tick = { owed: 90, due: c.w.day - 5, what: 'camel-hair coat' }; return { who: d.who, dealer: k, what: d.tick.what, cost: 90 }; },
  v2_o_passed: (c, p, n) => { const x = dress(c, p, n)[1]; if (!x) return undefined; x.had = [stranger(c, p.id).id, p.id]; return def(x) && drawer(c.w, x); },
};
