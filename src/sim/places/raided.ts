// The police have been through a place. Whoever has something to lose by it says so here once, and the police don't need to know who that is.
import type { Venue } from '../types';
import type { Ctx } from '../world';

type Hears = (c: Ctx, v: Venue) => void;
const WHO: Hears[] = [];
export const onRaid = (f: Hears) => { if (!WHO.includes(f)) WHO.push(f); };
export const afterRaid = (c: Ctx, v: Venue) => { for (const f of WHO) f(c, v); };
