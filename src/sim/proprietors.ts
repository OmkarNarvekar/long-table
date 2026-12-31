// The people behind the counters. A bakery or a candy store is a family's business before it is anybody's racket: somebody bakes
// the bread, somebody hands over the envelope, and when that somebody dies it passes to a widow or a son. Every shop of the
// street (the places a family lives off, not the clubs, piers and yards) is kept by one living civilian of its own neighbourhood.
//
// It is bookkeeping, not an event: it takes no random numbers, asking again changes nothing, and it is safe to run on an old save.
import { age, isAlive, P } from './world';
import type { Person, Venue, World } from './types';

/** The places that are a family's living. */
export const SHOP_KINDS = new Set<Venue['kind']>(['bakery', 'candy_store', 'bar', 'restaurant', 'storefront', 'garage', 'laundromat']);

/** What the keeper of this kind of place is, for his trade. */
const TRADE = (v: Venue) => (v.kind === 'bakery' ? 'baker' : 'shopkeeper');
/** Trades that can be given up for a counter when the neighbourhood has no shopkeeper to spare. */
const SPARE = new Set(['clerk', 'dockworker', 'laborer', 'factory', 'teamster', 'mechanic', 'carpenter', 'bricklayer', 'driver', 'waiter', 'waitress', 'cook', 'grocer', 'butcher', 'seamstress', 'maid', 'retired', 'homemaker']);
const POSSESSIVE = /^(.*)'s (bakery|candy store)$/;

/** Can this person still keep this shop: alive, grown, of the street it is on, and not in the life. */
function fits(w: World, p: Person | undefined, v: Venue): p is Person {
  if (!p || !isAlive(p) || p.hood !== v.hood || p.outfitId !== null) return false;
  if (!w.houses[p.houseId]?.civilian || p.houseId === w.player.houseId || p.id === w.player.charId) return false;
  const a = age(w, p);
  return a >= 22 && a <= 75;
}

/** How well a person suits a shop: his own trade first, any counter trade next, a spare pair of hands last. Never a priest, a patrolman or a judge. */
function suit(p: Person, v: Venue): number {
  if (p.role === TRADE(v)) return 0;
  if (p.role === 'baker' || p.role === 'shopkeeper') return 1;
  if (SPARE.has(p.role)) return p.role === 'homemaker' ? 3 : 2;
  return -1;
}

/** A fixed shuffle: the same shop and the same person always come out the same way, with no random numbers spent. */
const mix = (a: number, b: number) => (Math.imul(a + 1, 2654435761) ^ Math.imul(b + 7, 40503)) >>> 0;

/** Gives every shop a keeper, and a new one where the old one has died or gone. Returns how many shops changed hands. */
export function ensureProprietors(w: World): number {
  const shops = w.venues.filter((v) => SHOP_KINDS.has(v.kind));
  const taken = new Set<number>();
  const vacant: Venue[] = [];
  for (const v of shops) {
    const p = P(w, v.proprietor);
    if (fits(w, p, v) && !taken.has(p.id)) taken.add(p.id);
    else vacant.push(v);
  }
  if (!vacant.length) return 0;

  // who could keep a shop, by neighbourhood; built only when there is somebody to find
  const byHood = new Map<number, Person[]>();
  for (const id of Object.keys(w.people)) {
    const p = w.people[Number(id)];
    if (!isAlive(p) || p.outfitId !== null) continue;
    const list = byHood.get(p.hood);
    if (list) list.push(p); else byHood.set(p.hood, [p]);
  }
  for (const list of byHood.values()) list.sort((a, b) => a.id - b.id);

  let changed = 0;
  for (const v of vacant) {
    const old = P(w, v.proprietor);
    const pool = (byHood.get(v.hood) ?? []).filter((p) => !taken.has(p.id) && fits(w, p, v) && suit(p, v) >= 0);
    let pick: Person | undefined;
    // a dead man's shop goes to his own house first: a widow, a son
    if (old) pick = pool.filter((p) => p.houseId === old.houseId).sort((a, b) => suit(a, v) - suit(b, v) || mix(v.id, a.id) - mix(v.id, b.id))[0];
    if (!pick) pick = pool.sort((a, b) => suit(a, v) - suit(b, v) || mix(v.id, a.id) - mix(v.id, b.id))[0];
    if (!pick) { if (v.proprietor !== undefined) { v.proprietor = undefined; changed++; } continue; }
    taken.add(pick.id);
    if (pick.role !== TRADE(v) && suit(pick, v) >= 2) pick.role = TRADE(v);
    v.proprietor = pick.id;
    // "Doyle's bakery" is the Doyles'. When the shop passes to somebody else's family it keeps the name it has
    const m = POSSESSIVE.exec(v.name);
    if (m && !old && !v.name.startsWith(`${pick.last}'s`)) v.name = `${pick.last}'s ${m[2]}`;
    changed++;
  }
  return changed;
}

/** The shops a person keeps. */
export function shopsOf(w: World, personId: number): Venue[] {
  return w.venues.filter((v) => v.proprietor === personId);
}
