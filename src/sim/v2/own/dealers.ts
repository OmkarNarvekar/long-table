// Buying and selling. The money goes to somebody. A good customer is shown things first; one who beats people down is shown last year's.
import { He, he, nm } from '../../text';
import { newcomer, somebody } from '../../somebody';
import { has, isAlive, acts, anew, era, free, lim, me, nid, P, pay, skill, yearOf, type Ctx, type World, type Z, $ } from '../kit';
import { DEALER, DEALERS, SAID, STANDING } from './data/dealers';
import { SORTS, THING, THINGS } from './data/things';
import { a, A, add, def, full, gone, most, ownOf, sortOf, the, thing, wrote, tellBase, inUse, fits } from './state';
import { spent } from './show';
import type { Dealer, Item, Offer } from './types';

export const standing = (d: Dealer) => (d.good >= 70 ? 3 : d.good >= 40 ? 2 : d.good >= 15 ? 1 : 0);
export const standWord = (d: Dealer) => STANDING[standing(d)];
/** What the years have done for it. */
const grown = (w: World, x: Item) => (def(x).quals?.includes('rises') ? Math.min(4, 1 + ((w.day - (x.log[0]?.d ?? w.day)) / 365.25) * 0.06) : 1);
/** An animal that's getting on is worth less, and so is a copy that everybody knows about. */
const faded = (w: World, x: Item) => (x.fake === 2 ? 0.06 : def(x).lives ? Math.max(0.1, 1 - (w.day - (x.log[0]?.d ?? w.day)) / 365.25 / def(x).lives!) : 1);
export const worth = (w: World, x: Item) => Math.max(1, Math.round(THING[x.k].price * grown(w, x) * faded(w, x) * (0.45 + Math.min(0.75, (x.had.length - 1) * 0.25)) * (x.seen ? 0.7 : 1) * (era(w, 1000) / 1000)));
const sold = (w: World, k: string) => { const t = THING[k], y = yearOf(w.day); return (t.from ?? 0) <= y && (t.to ?? 9999) >= y; };
/** What has come in this month. */
export function restock(c: Ctx, key: string) {
  const { w, rng } = c, o = ownOf(w), d = DEALER[key], x = o.dealers[key]!, s = standing(x), p = me(w), year = yearOf(w.day);
  const all = rng.shuffle(THINGS.filter((t) => d.sorts.includes(t.sort) && sold(w, t.key) && (!t.sex || t.sex === p.sex || rng.chance(0.25)) && (SORTS[t.sort].again || !o.things.some((y) => y.k === t.key && !y.pawn))));
  // somebody with nothing in his pocket is always shown something that he could pay for
  const cheap = all.filter((t) => t.price <= 40).slice(0, 1), rest = all.filter((t) => !cheap.includes(t)).slice(0, d.most - 1 + (s >= 2 ? 1 : 0));
  x.day = w.day; x.haggled = undefined; x.sold = undefined;
  x.stock = [...cheap, ...rest].sort((q, r) => q.price - r.price).map((t): Offer => {
    const hot = rng.chance(d.hot), old = d.key === 'pawn' || (t.sort === 'watch' && rng.chance(0.15)), who = hot ? somebody(c, { age: [25, 80], also: (q) => q.houseId !== p.houseId && q.id !== x.who }, {}) : undefined;
    return { id: nid(w), k: t.key, price: Math.max(1, Math.round(era(w, 100) / 100 * t.price * d.rate * (hot ? 0.8 : 1) * (1 - s * 0.04) * (0.92 + rng.next() * 0.18))), ...(who ? { whose: who.id } : {}), ...(old ? { log: rng.pick(d.key === 'pawn' ? SAID : [`It was made in ${year - rng.int(20, 45)}, for a man who died owing for it.`]) } : {}) };
  });
  if (s >= 2 && x.stock.length > 1) x.stock[x.stock.length - 1].best = true;
}
/** Everybody who sells something is somebody, and is still there. */
export function dealers(c: Ctx) {
  const { w, rng } = c, o = ownOf(w), hood = me(w).hood;
  for (const d of DEALERS) {
    const x = o.dealers[d.key], who = P(w, x?.who); if (x && isAlive(who)) { if (w.day - x.day > 40) restock(c, d.key); continue; }
    const p = somebody(c, { roles: d.roles, age: [28, 68], also: (q) => q.houseId !== me(w).houseId }, { hood, not: Object.values(o.dealers).map((y) => y.who) }) ?? newcomer(c, { role: d.role, heritage: rng.pick(w.hoods[hood].heritage), years: rng.int(34, 60), hood });
    // the new one has heard about you from the old one
    o.dealers[d.key] = { who: p.id, good: x ? x.good * 0.4 : 0, stock: [], day: w.day }; restock(c, d.key);
  }
}
const at = (w: World, id: number): [string, Dealer, Offer] | undefined => { for (const [k, d] of Object.entries(ownOf(w).dealers)) { const f = d.stock.find((s) => s.id === id); if (f) return [k, d, f]; } return undefined; };
const by = (z: Z, k: string) => P(z.w, ownOf(z.w).dealers[k]?.who)!;
function take(z: Z, id: number, price: number, how: 'paid' | 'tick'): string {
  const { w, c } = z, [k, d, f] = at(w, id)!, p = by(z, k), t = THING[f.k]; d.stock = d.stock.filter((s) => s !== f); p.wealth += how === 'paid' ? price : 0;
  if (t.show) spent(w, price); d.good = lim(d.good + Math.min(16, 3 + Math.log10(1 + price / era(w, 5)) * 6));
  const x = add(w, f.k, { on: true, paid: price, whose: f.whose, from: f.log, say: SORTS[t.sort].self ? `${nm(p)} did it for you, for ${$(price)}.` : `You bought it from ${nm(p)}, for ${$(price)}.` });
  if (t.sort === 'art' && t.quals?.includes('rises') && z.rng.chance(DEALER[k].copies ?? 0)) x.fake = 1;
  if (SORTS[t.sort].self) return `${A(x.k)}. ${t.line}\n\n${anew(c, 'own:barbered', [`${nm(p)} held up a second mirror behind you, so that you could see the back. You nodded, like everybody does.`, `${nm(p)} took off the sheet and shook it, and there was less of you than you'd expected on the floor.`, `"There," said ${nm(p)}, and brushed your collar, and charged you for it.`])}`;
  return `${A(x.k)}. ${t.line}\n\n${anew(c, 'own:bought', [`${nm(p)} wrapped it in brown paper, and tied it, and then cut off a second piece of string for you to keep.`, `${nm(p)} counted it, and gave you back a dollar of it. "For the first drink," ${he(p)} said.`, `You took it with you. ${nm(p)} held the door, and watched you as far as the corner.`, `${nm(p)} wrote it down in the book. ${He(p)} asked you how your name was spelled, and then ${he(p)} spelled it right without waiting.`])}`;
}
const BEATEN = 0.78;
acts('ob', {
  buy: { label: 'Buy it', hint: (z, t) => { const f = at(z.w, t), s = f && THING[f[2].k].sort, had = s && !SORTS[s].waits && most(z.w, s) === 1 && inUse(z.w, s), rent = f && THING[f[2].k].upkeep && !THING[f[2].k].kit ? THING[f[2].k].upkeep! : 0; return rent ? `It would cost ${$(Math.max(1, Math.round(era(z.w, 100) / 100 * rent)))} a month to keep.` : f && s && full(z.w, f[2].k) ? 'You\'d have nowhere to put it, until you move something.' : f && !fits(z.w, f[2].k) ? 'To give to somebody. It wouldn\'t fit you.' : had ? `It would take the place of the ${def(had).n}. You'd keep that.` : 'You could have it today.'; }, price: (z, t) => at(z.w, t)?.[2].price ?? 0, can: (z, t) => (at(z.w, t) ? undefined : ''), run: (z, t) => take(z, t, at(z.w, t)![2].price, 'paid') },
  tick: {
    label: 'Pay for it later', hint: (z, t) => { const f = at(z.w, t); return f ? `${$(Math.round(f[2].price * 1.1))}, in three months.` : ''; }, tip: 'Anybody who knows you will let you have it now. If you don\'t pay when it\'s due you\'ll be asked, in front of people.',
    can: (z, t) => { const f = at(z.w, t); return !f ? '' : standing(f[1]) < 1 ? 'They don\'t know you well enough.' : f[1].tick ? 'You still owe for the last thing.' : f[2].price < era(z.w, 20) ? '' : undefined; },
    run: (z, t) => { const [, d, f] = at(z.w, t)!, n = Math.round(f.price * 1.1); const s = take(z, t, f.price, 'tick'); d.tick = { owed: n, due: z.w.day + 92, what: THING[f.k].n }; return `${s}\n\nYou owe ${$(n)} for it.`; },
  },
  haggle: {
    label: 'Say that it\'s too much', hint: (z, t) => { const f = at(z.w, t); return f ? `You might have it for ${$(Math.round(f[2].price * BEATEN))}.` : ''; }, tip: 'It goes by your cunning, and by how well they like you. You get one go in a month. Whoever is beaten down is a little less pleased to see you, and if they won\'t have it, it goes back in the drawer.',
    odds: (z, t) => { const f = at(z.w, t), p = f && by(z, f[0]); return !f || !p ? 0 : lim(0.42 + (skill(z.me, 'cunning') - skill(p, 'acumen')) * 0.035 + f[1].good * 0.002 - (has(p, 'greedy') ? 0.12 : 0), 0.1, 0.9); },
    can: (z, t) => { const f = at(z.w, t); return !f ? '' : f[1].haggled ? 'You\'ve had your go this month.' : z.me.wealth < f[2].price * BEATEN ? `You haven't got ${$(Math.round(f[2].price * BEATEN))}.` : undefined; },
    run: (z, t) => {
      const { w, rng } = z, [k, d, f] = at(w, t)!, p = by(z, k), n = Math.round(f.price * BEATEN); d.haggled = w.day; const ok = rng.chance(lim(0.42 + (skill(z.me, 'cunning') - skill(p, 'acumen')) * 0.035 + d.good * 0.002 - (has(p, 'greedy') ? 0.12 : 0), 0.1, 0.9));
      d.good = Math.max(0, d.good - (ok ? 4 : 2)); if (!ok) { d.stock = d.stock.filter((s) => s !== f); return `${nm(p)} agreed with you that it was a lot of money. ${He(p)} put it back in its drawer, and asked if there was anything else.`; }
      pay(w, -n, a(f.k)); return `You put on your hat, and got as far as the door. "All right," said ${nm(p)}.\n\n${take(z, t, n, 'paid')}`;
    },
  },
  settle: { label: 'Pay what you owe', hint: (z, t) => { const d = Object.values(ownOf(z.w).dealers)[t]; return d?.tick ? `For the ${d.tick.what}.` : ''; }, price: (z, t) => Object.values(ownOf(z.w).dealers)[t]?.tick?.owed ?? 0, anywhere: true, can: (z, t) => (Object.values(ownOf(z.w).dealers)[t]?.tick ? undefined : ''),
    run: (z, t) => { const d = Object.values(ownOf(z.w).dealers)[t], p = P(z.w, d.who)!, early = d.tick!.due > z.w.day; p.wealth += d.tick!.owed; d.good = lim(d.good + (early ? 12 : 4)); d.tick = undefined; return early ? `${nm(p)} hadn't expected you yet. ${He(p)} crossed it out twice, so that you could see.` : `${nm(p)} crossed it out, and didn't say anything about the date.`; } },
});

// ---------------------------------------------------------------- getting rid of it

const buyer = (z: Z, x: Item) => { const d = DEALERS.find((q) => q.sorts.includes(def(x).sort) && q.key !== 'pawn') ?? DEALER.pawn; return [d, ownOf(z.w).dealers[d.key], by(z, d.key)] as const; };
const pawnable = (x: Item) => ['watch', 'ring', 'coat', 'room', 'suit', 'art', 'drink', 'neck', 'lapel', 'smoke'].includes(def(x).sort);
const loan = (w: World, x: Item) => Math.max(1, Math.round(worth(w, x) * 0.6));
acts('os', {
  sell: { label: 'Sell it', hint: (z, t) => { const x = thing(z.w, t); return x ? `${$(worth(z.w, x))}, to ${DEALERS.find((q) => q.sorts.includes(def(x).sort) && q.key !== 'pawn')?.label.toLowerCase() ?? 'the pawnbroker'}.` : ''; }, tip: 'It goes for about half of what it cost. One with names in it goes for more.', can: (z, t) => { const x = thing(z.w, t); return !x || x.pawn || x.k === 'cap' || sortOf(x).self ? '' : buyer(z, x)[2] ? undefined : 'Nobody is buying them this month.'; },
    run: (z, t) => { const { w } = z, x = thing(w, t)!, n = worth(w, x), [, , p] = buyer(z, x), old = x.had.length > 1 && !!sortOf(x).worn; if (x.fake === 1) { x.fake = 2; wrote(w, x, `${nm(p)} looked at the back of it, and told you that it's a copy.`); return `${nm(p)} turned it round, and smelled it, and turned it back. It's a copy, ${he(p)} said. It's a good one. ${He(p)} could give you ${$(worth(w, x))} for the frame. You've still got it.`; } pay(w, n, `${the(x)}, sold`); p.wealth = Math.max(0, p.wealth - n); gone(w, x, `sold to ${nm(p)}`); return old ? `${nm(p)} opened it, and read the names, and asked if you were sure. You said that you were. It's in the window already.` : `${nm(p)} gave you ${$(n)} for it, and found something wrong with it that you'd never noticed.`; } },
  pawn: { label: 'Pawn it', hint: (z, t) => { const x = thing(z.w, t); return x ? `${$(loan(z.w, x))} today. ${$(Math.round(loan(z.w, x) * 1.2))} to have it back, inside a year.` : ''; }, tip: 'It\'s yours until the year is up. After that it\'s in the window.', can: (z, t) => { const x = thing(z.w, t); return !x || x.pawn || !pawnable(x) || !def(x).show ? '' : by(z, 'pawn') ? undefined : 'The pawnbroker is shut this month.'; },
    run: (z, t) => { const { w } = z, x = thing(w, t)!, n = loan(w, x), p = by(z, 'pawn'); pay(w, n, `${the(x)}, pawned`); x.pawn = { owed: Math.round(n * 1.2), due: w.day + 365 }; x.on = false; wrote(w, x, `It went to ${nm(p)}, for ${$(n)}, and you went out by the side door.`); tellBase(w); return `${nm(p)} wrote out a ticket. ${He(p)} has seen you before, on the other side of the road. The ticket's in your shoe.`; } },
  back: { label: 'Get it back', hint: 'From the pawnbroker.', price: (z, t) => thing(z.w, t)?.pawn?.owed ?? 0, can: (z, t) => (thing(z.w, t)?.pawn ? undefined : ''), run: (z, t) => { const { w } = z, x = thing(w, t)!, p = by(z, 'pawn'); p.wealth += x.pawn!.owed; x.pawn = undefined; wrote(w, x, 'You went back for it.'); return `It was in a box with a number on it. ${nm(p)} had wound it, or brushed it, or done whatever you do. "I knew you'd come," ${he(p)} said. ${He(p)} says it to all of them.`; } },
});
/** Once a month: what's owed, and tickets that have run out. */
export function ticks(c: Ctx): { late?: string } {
  const { w } = c, o = ownOf(w); let late: string | undefined;
  for (const x of [...o.things]) if (x.pawn && x.pawn.due < w.day) { const d = o.dealers.pawn; gone(w, x, 'the ticket ran out'); if (d) d.stock.push({ id: nid(w), k: x.k, price: Math.round(worth(w, x) * 1.6), log: 'It was yours.' }); }
  for (const [k, d] of Object.entries(o.dealers)) { d.good = Math.max(0, d.good - 0.5); if (d.tick && d.tick.due < w.day && free(w, P(w, d.who))) late = k; }
  return { late };
}
