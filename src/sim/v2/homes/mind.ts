// Why anybody lives where he does. `reasonToGo` is why a man of any outfit would pack, and it's the only thing that moves the city by itself. `mindOf` is
// what one person thinks of coming along with the player. Neither has any dice in it, and both can say why.
import { HOODS } from '../../data/places';
import { groundOf } from '../../jobs';
import { kinWord, parents, siblings } from '../../world';
import { useOf } from '../own/state';
import { gameOf } from '../small';
import { era, has, isAlive, loyalty, me, P, venuesOf, yearOf, type Outfit, type Person, type World } from '../kit';
import { homesOf, isUnder, under } from './where';
import type { Venue } from '../../types';
import type { Mind, Weight } from './types';

export const isOpen = (w: World, hood: number) => (HOODS[hood].from ?? 0) <= yearOf(w.day) && w.v2?.road?.mid !== hood;
/** The best neighbourhood that he could pay for, 1 to 5. */
const affords = (w: World, p: Person) => { const n = p.wealth / (era(w, 100) / 100); return n > 9000 ? 5 : n > 3000 ? 4 : n > 700 ? 3 : 2; };
const apart = (w: World, a: number, b: number) => Math.hypot(w.hoods[a].x - w.hoods[b].x, w.hoods[a].y - w.hoods[b].y);
/** His own reason for not starting again somewhere: who'd have to be moved with him. */
const settled = (p: Person) => (p.spouse !== undefined ? 3 : 0) + (p.children.length ? 1 : 0) + (has(p, 'familyman') ? 2 : 0) - (has(p, 'lonewolf') ? 1 : 0);

/** What an outfit holds, and what it can't live on any more. Counted once for all of its men. */
export interface Ground { places: Map<number, number>; bad: Set<number>; crew: Map<number, Map<number, number>>; runs: Map<number, Venue[]> }
export function groundFor(w: World, o: Outfit): Ground {
  const places = new Map<number, number>(), crew = new Map<number, Map<number, number>>(), runs = new Map<number, Venue[]>(), bad = new Set<number>();
  for (const v of venuesOf(w, o)) {
    places.set(v.hood, (places.get(v.hood) ?? 0) + 1); if (v.manager !== undefined) runs.set(v.manager, [...(runs.get(v.manager) ?? []), v]);
    const m = P(w, v.manager), k = m && (m.rank === 'capo' ? m.id : m.capo); if (k !== undefined) { const by = crew.get(k) ?? new Map<number, number>(); by.set(v.hood, (by.get(v.hood) ?? 0) + 1); crew.set(k, by); }
  }
  // a street that the other side has taken, or holds while there's a war on, with nothing of ours left in it
  for (const x of w.wars) if (x.a === o.id || x.b === o.id) { const foe = x.a === o.id ? x.b : x.a; for (const f of x.fronts ?? []) if (f.won === foe && w.day - (f.ended ?? 0) < 900 && !places.has(f.hood)) bad.add(f.hood); if (!x.ended) for (const v of w.venues) if (v.owner === foe && !places.has(v.hood)) bad.add(v.hood); }
  return { places, bad, crew, runs };
}
const most = (m: Iterable<[number, number]>) => [...m].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0]?.[0];
/** Has this man a reason to pack, and where would he go? A man stays with his ground: whoever runs a place lives by it, a captain lives where his
 *  crew's places are, and the rest stay for as long as their side holds anything on the street. `soon`: it isn't safe to wait. */
export function reasonToGo(w: World, p: Person, g: Ground): { to: number; why: string; soon?: boolean } | undefined {
  const runs = g.runs.get(p.id) ?? [], k = P(w, p.capo), can = (h: number | undefined): h is number => h !== undefined && h !== p.hood && isOpen(w, h) && w.hoods[h].wealth <= affords(w, p) + 1;
  if (runs.some((v) => v.hood === p.hood)) return undefined;
  if (runs.length) { const n = new Map<number, number>(); for (const v of runs) n.set(v.hood, (n.get(v.hood) ?? 0) + v.tier); const to = most(n); return can(to) ? { to, why: `to be near ${runs.find((v) => v.hood === to)!.name}` } : undefined; }
  const his = p.rank === 'capo' ? g.crew.get(p.id) : undefined; if (his?.size) { if (his.has(p.hood)) return undefined; const to = most(his); return can(to) ? { to, why: 'because that\'s where the crew\'s places are' } : undefined; }
  if (g.places.has(p.hood)) return undefined;
  const soon = g.bad.has(p.hood), lost = soon ? 'because the old street isn\'t safe any more' : undefined;
  if (isAlive(k) && k.id !== p.id && can(k.hood) && !g.bad.has(k.hood) && loyalty(w, p.id, k.id) >= 0) return { to: k.hood, why: lost ?? `to be near ${k.first} ${k.last}`, soon };
  const to = [...g.places.keys()].filter(can).sort((a, b) => apart(w, p.hood, a) - apart(w, p.hood, b) || a - b)[0];
  return to === undefined ? undefined : { to, why: lost ?? 'to live on friendly ground', soon };
}
/** How many months a man thinks about it. With a family it's longer, and with somebody at the door it's no time at all. */
export const thinks = (p: Person, soon?: boolean) => (soon ? 1 : 4) + Math.max(0, settled(p));

// ---------------------------------------------------------------- who'd come with the player

const NEEDED = 9;
/** Everybody that it would make sense to ask, nearest first. */
export function circle(w: World): Person[] {
  const y = me(w), ids = new Set<number>([...(y.friends ?? []), ...gameOf(w).friends.map((f) => f.id), ...(w.player.guys ?? [])]);
  const kin = [...parents(w, y), ...siblings(w, y), ...y.children.map((id) => P(w, id))];
  const mine = under(w);
  const all = [...mine, ...[...ids].map((id) => P(w, id)), ...kin].filter((q): q is Person => isAlive(q) && q.id !== y.id && q.id !== y.spouse && w.day - q.born > 18 * 365);
  return [...new Set(all)].sort((a, b) => Number(isUnder(w, b)) - Number(isUnder(w, a)) || loyalty(w, b.id, y.id) - loyalty(w, a.id, y.id));
}
export const sleeps = (w: World): number => { const s = w.v2?.own && useOf(w, 'bunk'); return !s ? 0 : s === 'up' || s === 'cellar' ? 4 : 2; };
export const beds = (w: World) => Math.max(0, sleeps(w) - homesOf(w).bunk.length);
/** Could he be offered a bed: under the player, and with nobody of his own to bring. */
export const bedFor = (w: World, p: Person) => isUnder(w, p) && p.spouse === undefined && !homesOf(w).bunk.includes(p.id);
/** `extra`: what has been offered on top of the asking. */
export function mindOf(w: World, p: Person, hood: number, extra = 0): Mind {
  const y = me(w), notes: Weight[] = [], add = (t: string, n: number) => { if (Math.round(n)) notes.push({ t, n: Math.round(n) }); };
  add('What they think of you', Math.max(-12, Math.min(14, loyalty(w, p.id, y.id) / 3)));
  if (isUnder(w, p)) add('They work for you', 5); if (y.friends?.includes(p.id) || gameOf(w).friends.some((f) => f.id === p.id)) add('An old friend', 5); if (kinWord(w, y, p)) add('One of the family', 5);
  add('What they\'d be leaving', -(3 + settled(p)));
  const old = w.venues.find((v) => v.manager === p.id && v.hood === p.hood), next = w.venues.find((v) => v.manager === p.id && v.hood === hood); if (next) add(`${next.name} is there`, 5); else if (old && hood !== p.hood) add(`Has ${old.name} to look after`, -5);
  const holds = groundOf(w, hood, p.outfitId); if (p.outfitId !== null && holds && !w.outfits[p.outfitId]?.turf.includes(hood)) add(`It's ${holds.name}'s ground`, w.wars.some((x) => !x.ended && [x.a, x.b].includes(holds.id) && [x.a, x.b].includes(p.outfitId!)) ? -8 : -3);
  add('The rents', -3 * Math.max(0, w.hoods[hood].wealth - affords(w, p))); if (apart(w, p.hood, hood) > 230) add('It\'s a long way', -2);
  if (w.hoods[hood].heritage.includes(p.heritage)) add('They\'d know the language', 2);
  if (extra) add('What you\'ve offered', extra);
  const n = notes.reduce((s, x) => s + x.n, 0), ans = n >= NEEDED ? 'yes' : bedFor(w, p) && beds(w) > 0 && n + 7 >= NEEDED ? 'bed' : 'no', worst = [...notes].sort((a, b) => a.n - b.n)[0];
  return { ans, n, notes, word: ans === 'yes' ? 'Would come' : ans === 'bed' ? 'Would come for a bed at your place' : n >= NEEDED - 5 ? 'Might, for the cost of the move' : worst && worst.n <= -5 ? `Wouldn't. ${worst.t}` : 'Wouldn\'t come' };
}
export { NEEDED };
