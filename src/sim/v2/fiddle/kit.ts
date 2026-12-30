// Cheating in business. Each way of doing it is a `Fiddle`: what it gets him, who pays for it, when it can be done and what it does to a
// month. The shop, the market and the street don't know which is which: a fiddle adds its own lines to the sums (`lift`, `draw`) and brings its
// own letters. To add one, write its file and put it in `fiddle.ts`.
import { Live, type LiveDef } from '../../cards/live';
import type { Stage } from '../../cards/stage';
import type { Lift } from '../../data/shops/kit';
import type { Offer } from '../../directors/caller';
import { newcomer, somebody } from '../../somebody';
import { age } from '../../world';
import { free, isAlive, me, P, v2, type Ctx, type Person, type World, type Z } from '../kit';
import { honestOf } from '../honest/state';
import type { ShopV2 } from '../honest/types';
import type { FiddleV2 } from './types';

export const fiddleNow = (w: World): FiddleV2 => (v2(w).fiddle ??= { roll: [], till: {}, past: {}, n: 0 });
export const fiddleOf = (w: World): FiddleV2 | undefined => w.v2?.fiddle;
/** He did it, and it's on the count. */
export const cheated = (w: World, k: string) => { const f = fiddleNow(w); f.past[k] = w.day; f.n++; };

export interface Fiddle {
  key: string; label: string; gets: string; pays: string;
  /** Everything that it can add to a shop's month, with its reason in words. */
  lift?: (w: World, s: ShopV2) => { t: string; l: Lift } | undefined;
  draw?: (w: World, s: ShopV2) => { t: string; n: number } | undefined;
  month?: (c: Ctx) => void;
  /** Whoever might come in about it this month, for the Director to choose from. */
  calls?: (c: Ctx) => Offer[];
  /** How it stands, for the page. Nothing, if he isn't doing it. */
  now?: (z: Z, s: ShopV2) => string | undefined;
  acts: string[];
  keep?: (w: World) => number[];
}
/** A letter about one of them. It's over when what it was about is over. */
export class OfAFiddle<M> extends Live<M> {
  constructor(id: string, def: LiveDef<M>, private readonly find: (s: Stage) => M | undefined) { super(id, { waits: null, stamp: 'THE SHOP', art: 'paper', ...def }); }
  protected matter(s: Stage) { return this.find(s); }
}

const KEEPS = ['shopkeeper', 'baker', 'clerk', 'seamstress'];
/** Somebody else who keeps a shop near there. There's always one: if nobody does, somebody has just opened. */
export function neighbour(c: Ctx, hood: number, not: Iterable<number>): Person {
  const { w, rng } = c, out = new Set([...not, ...(honestOf(w)?.shops ?? []).flatMap((s) => [...s.hands.map((h) => h.id), s.keeper ?? -1])]);
  const p = somebody(c, { age: [26, 70], also: (q) => q.hood === hood && !out.has(q.id) && q.houseId !== me(w).houseId && KEEPS.includes(q.role) }, { hood, not: [...out] }) ?? somebody(c, { age: [26, 70], also: (q) => q.hood === hood && !out.has(q.id) && q.houseId !== me(w).houseId && q.tier === 'full' }, { hood, not: [...out] })
    ?? newcomer(c, { role: 'shopkeeper', heritage: rng.pick(Object.values(w.people)).heritage, years: rng.int(30, 58), hood });
  if (p.role !== 'shopkeeper' && p.role !== 'baker') p.role = 'shopkeeper'; return p;
}
export const kinOfHis = (w: World): Person[] => Object.values(w.people).filter((p) => isAlive(p) && p.houseId === me(w).houseId && p.id !== me(w).id && age(w, p) >= 8 && free(w, p));
export const named_ = (w: World, id: number | undefined) => { const p = P(w, id); return p ? `${p.first} ${p.last}` : 'Somebody'; };
