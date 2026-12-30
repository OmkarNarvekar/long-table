// What the letters about blows, plots and killings are brought with (sim/cards/blood), as acts.ts, schemes.ts, mind.ts and table.ts bring them.
import type { Cast } from '../../sim/director';
import type { Person, Scheme } from '../../sim/types';
import { age, isAlive, remember, type Ctx } from '../../sim/world';

/** Somebody else, grown, of his own streets if there is one. */
const other = ({ w, rng }: Ctx, ...not: number[]) => {
  const all = Object.values(w.people).filter((q) => isAlive(q) && q.id !== w.player.charId && !not.includes(q.id) && age(w, q) >= 18);
  return rng.pick(all);
};
const deed = ({ w }: Ctx, n: number) => (n % 2 && w.deeds.length ? w.deeds[n % w.deeds.length].id : -1);
const two = (c: Ctx) => { const a = other(c); return [a, other(c, a.id)]; };

export const BROUGHT: Record<string, (c: Ctx, p: Person, n: number) => Cast | undefined> = {
  kin_killed: (c, p, n) => {
    const v = Object.values(c.w.people).find((q) => q.died !== undefined && q.houseId === p.houseId && q.id !== p.id);
    return v && { victim: v.id, believed: other(c).id, deed: deed(c, n) };
  },
  survived_attempt: (c, p, n) => ({ believed: n % 3 ? other(c).id : p.id, deed: deed(c, n) }),
  beaten: (c) => ({ by: other(c).id }),
  insulted: (c, _p, n) => ({ by: other(c).id, place: ['outside the social club on Gannet Street', 'in a tavern on Gannet Street', 'in a phone booth on Gannet Street', 'in the kitchen at home'][n % 4], n: 9 }),
  plot_found: (c) => ({ plotter: other(c).id }),
  warned_of_plot: (c) => { const [a, b] = two(c); return { plotter: a.id, informer: b.id }; },
  plot_betrayed: (c) => { const [a, b] = two(c); return { informer: a.id, target: b.id }; },
  scheme_ready: (c, p, n) => {
    const [t, a] = two(c);
    const s: Scheme = { id: 900000 + n, kind: n % 2 ? 'murder' : 'ruin', owner: p.id, target: t.id, progress: 100, accomplices: n % 3 ? [a.id] : [], started: c.w.day, reason: 'answer' } as Scheme;
    c.w.schemes.push(s);
    return { scheme: s.id };
  },
  peace_offered: (c, p, n) => { const f = other(c); if (n % 2) remember(c.w, p.id, f.id, { kind: 'wound', act: 'beat', w: 30 }); return { from: f.id }; },
  propose_made: (c, p) => (p.outfitId === null ? undefined : { man: other(c).id, outfit: p.outfitId }),
};
