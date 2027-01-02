// Your own people inside the system. Somebody the player knows (a cousin, a friend, a boy from the block, one of his own men with a clean
// record) goes in at the bottom of the police, the courts, City Hall, a union, a newspaper or the prisons, and is helped up it, and kept up.
// It is how the Irish got the police: one got in, and held the door.
//
//   data.ts    the ladders and their rungs
//   kit.ts     who is where, how much he is still yours, and the money
//   climb.ts   getting in, the list for the next rung, rising, and coming down
//   help.ts    what the player can do for him, and asks.ts what he can do for the player
//   month.ts   what happens by itself
//   view.ts, cmds.ts    the page (ui/screens/Placed.tsx) and what it sends. The letters are in cards/placed/
//
// Three figures run all of it. `record` is what his own people think of his work, and gets him up. `tie` is what he feels he owes the player, and
// gets things done. `talk` is how many have noticed whose he is, and brings him down. Nearly everything that helps one of them hurts another.
import { YEAR, yearOf } from '../calendar';
import { infl } from '../kit';
import { liveOutfits } from '../family';
import type { Institution, Ladder, Outfit, Person, Placed, PlacedState, Seat, World } from '../types';
import { feel, houseMembers, isAlive, isInside, kinWord, P, type Ctx } from '../world';
import { HOLD_FACTOR, holderOf, holdOf, seatOfPerson, seatOpen, seatsOf } from '../seats';
import { favoursOwedBy } from '../favours';
import { isFriend } from '../ties';
import { tidy } from '../prose';
import { HOLDS, LADDERS, type LadderDef, type Rung } from './data';

export const lim = (n: number, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, n));
export const you = (w: World): Person => w.people[w.player.charId];
/** The most that one person can look after. */
export const MOST = 14;

export const stateOf = (w: World): PlacedState => (w.placed ??= { men: [], you: w.player.charId });
/** Everybody who is still on a ladder. Changes nothing. */
export const placed = (w: World, path?: Ladder): Placed[] => (w.placed?.men ?? []).filter((m) => !m.left && (!path || m.path === path) && isAlive(w.people[m.who]));
export const placedAs = (w: World, id: number | string | undefined): Placed | undefined => (id === undefined || id === '' ? undefined : placed(w).find((m) => m.who === Number(id)));
export const man = (w: World, m: Placed): Person => w.people[m.who];

export const ladderOf = (m: Placed): LadderDef => LADDERS[m.path];
export const rungOf = (m: Placed): Rung => ladderOf(m).rungs[m.rung];
export const nextOf = (m: Placed): Rung | undefined => ladderOf(m).rungs[m.rung + 1];
export const yearsAt = (w: World, m: Placed) => (w.day - m.since) / YEAR;
/** How many years he has to stand where he is before his name can go on a list. Good work takes some of it off. */
export const serves = (m: Placed) => rungOf(m).years * (1 - m.record / 400);

/** How much of a ladder is the player's. */
export function holdOn(w: World, path: Ladder) { const n = placed(w, path).length; return [...HOLDS].reverse().find((h) => n >= h.at)!; }
export const many = (w: World, path: Ladder, at: number) => placed(w, path).length >= at;
/** Everybody he has who stands higher than this on the same ladder. */
export const over = (w: World, m: Placed) => placed(w, m.path).filter((x) => x !== m && x.rung > m.rung);

/** How far he would go for the player, 0 to 100: what he owes, and what he is. */
export function yours(w: World, m: Placed): number {
  const p = man(w, m), f = feel(w, p.id, w.player.charId);
  return Math.round(lim(m.tie + f.affection * 0.22 + f.trust * 0.18 + (kinWord(w, you(w), p) ? 10 : 0)));
}
export const yoursWord = (n: number) => (n >= 75 ? 'would do most things for you' : n >= 55 ? 'remembers how the door was opened' : n >= 35 ? 'comes when you call' : n >= 18 ? 'has started to forget' : 'wishes you lived somewhere else');
export const recordWord = (n: number) => (n >= 75 ? 'the best they have' : n >= 50 ? 'well thought of' : n >= 28 ? 'does the job' : 'nobody knows the name');
export const talkWord = (n: number) => (n >= 70 ? 'somebody will ask' : n >= 38 ? 'people remark on it' : n >= 20 ? 'one or two have noticed' : 'nobody has noticed');

/** What he is to the player, in a word or two: "your cousin", "a friend". */
export function tieTo(w: World, p: Person): string {
  const k = kinWord(w, you(w), p);
  return k ? `your ${k}` : isFriend(w, p.id, w.player.charId) ? 'your friend' : w.player.guys?.includes(p.id) || p.capo === w.player.charId || p.sponsor === w.player.charId ? 'one of yours' : p.hood === you(w).hood ? 'from your streets' : 'somebody you know';
}
/** What he feels about the player before anything has been done for him, 0 to 100. */
export function warmth(w: World, p: Person): number {
  const f = feel(w, p.id, w.player.charId);
  return f.affection * 0.5 + f.trust * 0.5 + f.respect * 0.15 + (p.houseId === w.player.houseId ? 25 : kinWord(w, you(w), p) ? 15 : 0) + (isFriend(w, p.id, w.player.charId) ? 25 : 0) + (owesYou(w, p) ? 20 : 0);
}
export const owesYou = (w: World, p: Person) => favoursOwedBy(w, p.houseId).some((f) => f.debtor === p.id && (f.creditor === w.player.charId || f.creditorHouse === w.player.houseId));

// ---------------------------------------------------------------- money

const mineToSpend = (w: World): Outfit | undefined => { const p = you(w), o = p.outfitId !== null ? w.outfits[p.outfitId] : undefined; return o && !o.dissolved && (p.rank === 'boss' || p.rank === 'underboss') ? o : undefined; };
export const outfit = (w: World): Outfit | undefined => { const p = you(w), o = p.outfitId !== null && p.rank !== 'none' ? w.outfits[p.outfitId] : undefined; return o && !o.dissolved ? o : undefined; };
/** In this year's money, as somebody would say it. */
export function price(w: World, n: number): number { const v = n * infl(w), st = v >= 2000 ? 100 : v >= 400 ? 50 : v >= 80 ? 10 : 5; return Math.max(5, Math.round(v / st) * st); }
export const money = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`;
export function short(w: World, n: number): string | undefined {
  const o = mineToSpend(w);
  return Math.max(you(w).wealth, o ? Math.max(0, o.cash) + Math.max(0, o.clean) : 0) < n ? `You don’t have ${money(n)}.` : undefined;
}
/** Out of the outfit's money for whoever runs it, and out of his own pocket for anybody else. */
export function spend(w: World, n: number, line: string) {
  if (n <= 0) return;
  const o = mineToSpend(w);
  if (o && Math.max(0, o.cash) + Math.max(0, o.clean) >= n) { const d = Math.min(n, Math.max(0, o.cash)); o.cash -= d; o.clean -= n - d; } else you(w).wealth -= n;
  (w.ledger ??= []).push({ day: w.day, line, amount: -Math.round(n) });
}
export function earn(w: World, n: number, line: string) { you(w).wealth += n; (w.ledger ??= []).push({ day: w.day, line, amount: Math.round(n) }); }

// ---------------------------------------------------------------- the book kept on him

export function note(w: World, m: Placed, text: string) { m.log.push({ day: w.day, text: tidy(text) }); if (m.log.length > 14) m.log.splice(1, m.log.length - 14); }
export const resting = (w: World, m: Placed, k: string) => (m.cool?.[k] ?? 0) > w.day;
export const rest = (w: World, m: Placed, k: string, days: number) => { (m.cool ??= {})[k] = w.day + days; };
type Figure = 'record' | 'tie' | 'talk' | 'bent';
export function move(m: Placed, by: Partial<Record<Figure, number>>) { for (const k in by) m[k as Figure] = lim(m[k as Figure] + by[k as Figure]!); }

// ---------------------------------------------------------------- offices

export const INST: Record<Ladder, Institution> = { police: 'police', law: 'courts', politics: 'cityhall', union: 'unions', press: 'press', prison: 'prison' };
export { HOLD_FACTOR, holderOf, seatOfPerson, seatOpen, seatsOf };
/** The offices that would say a word for the player: on this ladder, or at City Hall, which has a word for everybody. */
export function friendsIn(w: World, path: Ladder): { s: Seat; p: Person }[] {
  const o = outfit(w); if (!o) return [];
  return seatsOf(w).filter((s) => seatOpen(w, s) && (s.inst === INST[path] || s.inst === 'cityhall') && HOLD_FACTOR[holdOf(w, s, o.id)] >= 0.45).flatMap((s) => { const p = holderOf(w, s); return p && !placedAs(w, p.id) && p.id !== w.player.charId ? [{ s, p }] : []; });
}
/** The other outfits, the ones he likes least first. */
export function others(w: World, n = 4): Outfit[] {
  const o = outfit(w);
  return liveOutfits(w).filter((x) => x.id !== o?.id).sort((a, b) => (o?.grudges?.[b.id] ?? 0) - (o?.grudges?.[a.id] ?? 0) || a.id - b.id).slice(0, n);
}
export const atLarge = (w: World, p: Person | undefined): p is Person => isAlive(p) && !isInside(w, p) && !(p.away && p.away.until > w.day) && !(p.hiding && p.hiding > w.day);
export const family = (w: World) => houseMembers(w, w.player.houseId);
export const yr = (w: World) => yearOf(w.day);
export { P, YEAR };
export type { Ctx };
