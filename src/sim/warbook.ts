// The book of a war, written while it is fought: what each side had when it began and when it stopped, whose seat fell empty and
// who sat down in it, and which places changed hands. `warpast.ts` reads it back. A war begun before there was a book has none,
// and one caught halfway says from when it was kept, so the history never has to guess.
import type { Outfit, Person, Rank, Venue, War, WarBook, WarStrength, World } from './types';
import { isAlive, P } from './world';
import { members } from './outfits';

const TOP: Rank[] = ['boss', 'underboss', 'consigliere', 'capo'];
export const isTop = (r: Rank | undefined) => !!r && TOP.includes(r);
/** How long after a man dies the seat he left is still his: whoever sits down in it later is not stepping into his shoes. */
const SEAT_DAYS = 3 * 365;
/** How long after a peace somebody else can still be said to have picked over the ground. */
const PICKINGS = 2 * 365;

function strength(w: World, o: Outfit | undefined): WarStrength {
  if (!o || o.dissolved) return { men: 0, places: 0, cash: 0 };
  return { men: members(w, o).length, places: w.venues.filter((v) => v.owner === o.id).length, cash: Math.round(o.cash + o.clean), boss: o.boss };
}

export function openBook(w: World, war: War) {
  const a = w.outfits[war.a], b = w.outfits[war.b];
  war.book = { names: { a: a.name, b: b.name }, open: { a: strength(w, a), b: strength(w, b) }, chairs: [], places: [] };
  markYours(w, war, war.book);
}

/** Whose side the player is on, if he is on one. Asked when it starts and when it ends: he may change houses in between. */
function markYours(w: World, war: War, k: WarBook) {
  const oid = w.people[w.player.charId]?.outfitId;
  if (oid === war.a) k.yours = 'a'; else if (oid === war.b) k.yours = 'b';
}

/** The war's book, begun late if it was already being fought when books were first kept. */
function bookOf(w: World, war: War): WarBook {
  return (war.book ??= { late: w.day, chairs: [], places: [] });
}

export function closeBook(w: World, war: War) {
  const a = w.outfits[war.a], b = w.outfits[war.b];
  const k = bookOf(w, war);
  markYours(w, war, k);
  k.close = { a: strength(w, a), b: strength(w, b) };
  k.last = { a: a?.name ?? '', b: b?.name ?? '' };
}

/** A man near the top is killed in it: his seat is empty from today. */
export function chairEmptied(w: World, war: War, dead: Person) {
  if (!isTop(dead.rank) || (dead.outfitId !== war.a && dead.outfitId !== war.b)) return;
  bookOf(w, war).chairs.push({ dead: dead.id, rank: dead.rank, outfit: dead.outfitId, day: w.day });
}

/** Somebody is given a seat. If a war emptied one like it, he is the man who stepped into it. */
export function chairTaken(w: World, o: Outfit, seat: Rank, p: Person, was?: Rank) {
  for (const war of w.wars) {
    const ch = war.book?.chairs.find((x) => x.outfit === o.id && x.rank === seat && x.next === undefined && x.dead !== p.id && w.day - x.day <= SEAT_DAYS);
    if (!ch) continue;
    ch.next = p.id; ch.on = w.day;
    if (was && was !== seat) ch.was = was;
    return;
  }
}

/** Monthly: the seats that were filled some other way (a boss naming his own man, a chair handed over) are noticed. */
export function warBooksMonthly(w: World) {
  for (const war of w.wars) {
    if (!war.book || (war.ended !== undefined && w.day - war.ended > SEAT_DAYS)) continue;
    for (const ch of war.book.chairs) {
      if (ch.next !== undefined || ch.rank === 'capo' || w.day - ch.day > SEAT_DAYS) continue;
      const o = w.outfits[ch.outfit];
      if (!o || o.dissolved) continue;
      const now = ch.rank === 'boss' ? P(w, o.boss) : members(w, o).find((m) => m.rank === ch.rank);
      if (now && isAlive(now) && now.id !== ch.dead) { ch.next = now.id; ch.on = w.day; }
    }
  }
}

/** A place goes from one outfit to another. If the one losing it is at war, or barely out of one, the book has it. */
export function placeMoved(w: World, v: Venue, from: number | undefined, to: number) {
  if (from === undefined || from === to) return;
  for (const war of w.wars) {
    if (from !== war.a && from !== war.b) continue;
    const enemy = to === war.a || to === war.b;
    if (war.ended !== undefined && (enemy || !war.book || w.day - war.ended > PICKINGS)) continue;
    const k = bookOf(w, war);
    if (k.places.length < 80) k.places.push({ day: w.day, venue: v.id, name: v.name, hood: v.hood, from, to, how: enemy ? 'taken' : 'third' });
  }
}
/** Who took it, once that is known. */
export function placeTakenBy(w: World, v: Venue, by: number) {
  for (const war of w.wars) for (const x of war.book?.places ?? []) if (x.venue === v.id && x.day === w.day) x.by = by;
}
/** These went across the table, not over somebody's head. */
export function placesCeded(w: World, war: War, vs: Venue[]) {
  for (const x of war.book?.places ?? []) if (x.day === w.day && vs.some((v) => v.id === x.venue)) x.how = 'terms';
}
