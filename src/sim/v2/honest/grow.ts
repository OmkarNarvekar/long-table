// What a shop grows into: three things, each built on the one before, and the work that each of them lets him do. What they are is on the
// shop's own sheet.
import type { Comes, Growth, Lift } from '../../data/shops/kit';
import { acts, cap, era, lim, oddsWord, pay, skill, type Ctx, type World, type Z } from '../kit';
import { TRADE } from './data/trades';
import { allGlad, jotShop, named, shopAt, side } from './state';
import type { ShopV2 } from './types';

const small = (t: string) => t.charAt(0).toLowerCase() + t.slice(1);
export const ladder = (s: ShopV2): Growth[] => TRADE[s.trade].steps;
export const has = (s: ShopV2): Growth[] => ladder(s).slice(0, s.grown ?? 0);
export const growLifts = (s: ShopV2): Lift[] => has(s).map((x) => x.lift);
/** Each piece of work can be done about every ten weeks. */
const REST = 75;
const rested = (w: World, s: ShopV2, i: number) => w.day - (s.worked?.[i] ?? -999) >= REST;
/** What comes of a piece of work. Returns the money, in the money of the day. */
export function comes(c: Ctx, s: ShopV2, x: Comes): number {
  const { w } = c, sales = s.books[s.books.length - 1]?.sales ?? era(w, 160), money = Math.round((x.$ ?? 0) * sales * 0.5);
  if (money) pay(w, money, s.name);
  if (x.n) named(s, x.n);
  if (x.c) s.custom *= 1 + x.c;
  if (x.g) for (const h of s.hands) h.glad = lim(h.glad + x.g);
  if (x.k) for (const h of s.hands) h.craft = lim(h.craft + x.k);
  if (x.t) side(w, 'trade', x.t);
  if (x.i) side(w, 'city', x.i);
  return money;
}
const lead = (w: World, s: ShopV2) => w.people[s.keeper ?? w.player.charId];
const odds = (w: World, s: ShopV2, g: Growth) => lim(0.42 + (skill(lead(w, s), g.skill) - 9) * 0.045 + (s.name_ - 40) / 400, 0.12, 0.92);
const next = (z: Z, t: number) => { const s = shopAt(z.w, t); return s && ladder(s)[s.grown ?? 0]; };
/** Enough people have heard of it for the next one. */
export const ready = (s: ShopV2) => { const n = s.grown ?? 0; return n === 0 || s.name_ >= 30 + n * 8; };
export function growNext(w: World, s: ShopV2) { const g = ladder(s)[s.grown ?? 0]; s.grown = (s.grown ?? 0) + 1; allGlad(w, 3); jotShop(w, `There's something new at ${s.name}: ${small(g.label)}.`); return g; }
/** Whoever runs it does one of them without being asked, if there's one that's due. */
export function doWork(c: Ctx, s: ShopV2): string | undefined { const i = has(s).findIndex((_g, k) => rested(c.w, s, k)); if (i < 0) return undefined; const g = ladder(s)[i], ok = c.rng.chance(odds(c.w, s, g)); (s.worked ??= {})[i] = c.w.day; comes(c, s, ok ? g.good : g.bad); return `${g.act}: ${ok ? 'it went well' : 'it didn\'t come off'}`; }
acts('hg', {
  grow: {
    label: (z, t) => next(z, t)?.label ?? 'Make more of it', hint: (z, t) => next(z, t)?.desc ?? '', price: (z, t) => { const g = next(z, t); return g ? era(z.w, g.cost) : 0; }, hours: 2,
    tip: 'Every trade can grow into three things, and each is built on the one before. It brings in more every month, and it lets you do something that you couldn\'t.',
    can: (z, t) => { const s = shopAt(z.w, t); return !s || !ladder(s)[s.grown ?? 0] ? '' : !ready(s) ? 'Not enough people have heard of the place yet.' : undefined; },
    run: (z, t) => { const g = growNext(z.w, shopAt(z.w, t)!); return `${g.desc}\n\nThere's something you can do with it now: ${small(g.act)}.`; },
  },
  work: {
    label: 'Do something with it', hint: 'What it has grown into is good for more than the money.', hours: 3,
    tip: 'Each thing that a shop has grown into opens one piece of work. You can do each of them about every ten weeks. How likely it is goes by whoever runs the place, and by its name.',
    can: (z, t) => { const s = shopAt(z.w, t); return !s || !has(s).length ? '' : has(s).every((_g, i) => !rested(z.w, s, i)) ? 'You\'ve done it lately. Let people forget it.' : undefined; },
    subs: (z, t) => { const s = shopAt(z.w, t)!; return has(s).map((g, i) => ({ g, i })).filter(({ i }) => rested(z.w, s, i)).map(({ g, i }) => ({ key: String(i), label: g.act, hint: `${cap(oddsWord(odds(z.w, s, g)))}. It goes by ${g.skill}.` })); },
    run: (z, t, a) => {
      const s = shopAt(z.w, t)!, i = Number(a), g = ladder(s)[i], ok = z.rng.chance(odds(z.w, s, g)); (s.worked ??= {})[i] = z.w.day;
      const n = comes(z.c, s, ok ? g.good : g.bad); return `${ok ? g.won : g.lost}${n > 0 ? `\n\nIt came to $${n}.` : n < 0 ? `\n\nIt cost you $${-n}.` : ''}`;
    },
  },
});
