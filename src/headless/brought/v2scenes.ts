// What the set pieces bring some of their later chapters with (sim/v2/scenes/data), for npm run check:cards: whoever has turned up on the way.
import type { Cast } from '../../sim/director';
import type { Person } from '../../sim/types';
import { isAlive, isInside, type Ctx } from '../../sim/world';

const somebody = (c: Ctx, p: Person, n: number) => c.rng.pick(Object.values(c.w.people).filter((q) => isAlive(q) && !isInside(c.w, q) && q.id !== p.id && q.houseId !== p.houseId && c.w.day - q.born > 26 * 365 && q.sex === (n % 2 ? 'f' : 'm')))!.id;
export const BROUGHT: Record<string, (c: Ctx, p: Person, n: number) => Cast | undefined> = {
  v2_recording_walk: (c, p, n) => { const q = c.w.people[somebody(c, p, n)]; q.rank = 'consigliere'; q.outfitId = p.outfitId; q.skills.acumen = 15; return p.outfitId === null ? undefined : { cons: q.id }; },
  v2_recording_bench: (c, p, n) => ({ ear: somebody(c, p, n) }),
};
