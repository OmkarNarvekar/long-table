// What the days that a house marks are brought with (sim/cards/family), as events.ts brings them.
import type { Cast } from '../../sim/director';
import type { Person } from '../../sim/types';
import { tellingOccasion } from '../../sim/variety';
import { dateOf, yearOf } from '../../sim/calendar';
import { age, houseMembers, isAlive, isInside, remember, type Ctx } from '../../sim/world';

export const BROUGHT: Record<string, (c: Ctx, p: Person, n: number) => Cast | undefined> = {
  /** An old killing, a new one, a beating, a slap; the one who did it living, dead with a son, or in the player's own outfit; told for the first time or the fifth. */
  telling: (c, p, n) => {
    const { w, rng } = c, all = Object.values(w.people), old = houseMembers(w, p.houseId).filter((q) => age(w, q) >= 45 && q.tier === 'full' && !isInside(w, q)).sort((a, b) => a.born - b.born).slice(0, 3);
    if (!old.length) return undefined;
    const e = n % 3 === 0 && old.includes(p) ? p : rng.pick(old), out = all.filter((q) => q.houseId !== p.houseId && age(w, q) >= 25), living = out.filter(isAlive), mates = living.filter((q) => q.outfitId !== null && q.outfitId === p.outfitId);
    const foe = n % 5 === 1 ? out.find((q) => q.died !== undefined && q.children.some((k) => isAlive(w.people[k]))) ?? rng.pick(living) : n % 5 === 2 && mates.length ? rng.pick(mates) : rng.pick(living);
    const dead = [e.father, e.mother, p.father].map((id) => w.people[id ?? -1]).find((q) => q && !isAlive(q)) ?? all.find((q) => q.died !== undefined && q.id !== foe.id), day = w.day - [500, 3000, 9000, 16000][n % 4], kill = n % 6 !== 5 && dead;
    remember(w, e.id, foe.id, { kind: 'wound', act: kill ? 'killed_kin' : 'beat', w: 95, w0: 95, day, victim: kill ? dead.id : undefined, witnesses: n % 7, place: n % 9 ? 'on the corner of Gannet Street' : undefined });
    w.player.told = { [`tale:${day}`]: n % 4 }; if (n % 4 === 3) (w.player.marks ??= {})['telling:rest'] = w.day - 200;
    return { occasion: `${tellingOccasion(p.heritage, dateOf(w.day).m < 7)}, ${yearOf(w.day)}`, elder: e.id, ...(n % 8 === 7 ? { unheard: 1 } : {}) };
  },
};
