// What is behind the doors of a street, for the picture on the Corner page: whose each place is, what goes on in the back, what his own
// brought in, and which shops hand an envelope to which door. It only reads. What it knows about other people's places is what the City
// page says about them; the names on a list are shown only for a place that the player runs himself.
import { RACKETS, VENUE_KINDS } from '../data/rackets';
import { listView, myLists } from '../lists';
import { frontOf } from '../places/front';
import { usualGross } from '../street';
import { nm } from '../text';
import type { Venue, World } from '../types';
import { P } from '../world';
import { me } from './kit';
import { ownPlaces } from './raids';

/** An envelope that goes from a shop to one of his places every month. */
export interface Envelope { to: number; toName: string; who: string; sum: number; late: number; off: boolean }
export interface Door {
  /** What sort of place it is, to look at. */
  kind: string;
  /** The outfit that has it, if anybody does, and if that is the player's own. */
  owner?: string; ours: boolean;
  /** What really goes on there, and what sort of shop stands in front of it. */
  racket?: string; front?: string;
  /** Last month, and an ordinary month. Only for his own. */
  took?: number; usual?: number;
  /** Somebody there is waiting for an answer, and the police are taking an interest. */
  asks: boolean; hot: boolean;
  pays: Envelope[];
  /** Who pays here: how many of them, and how many are behind. */
  list?: { n: number; late: number; away: number };
}
const near = (n: number) => Math.round(n / 5) * 5;

export function doorsOf(w: World, hood: number): Record<number, Door> {
  const pl = me(w), own = new Set(ownPlaces(w).map((v) => v.id)), here = w.venues.filter((v) => v.hood === hood), out: Record<number, Door> = {};
  for (const v of here) {
    const f = frontOf(w, v), his = own.has(v.id) && !!v.racket, o = v.owner === undefined ? undefined : w.outfits[v.owner];
    out[v.id] = {
      kind: VENUE_KINDS[v.kind].label, owner: o?.name, ours: !!o && o.id === pl.outfitId, racket: v.racket && RACKETS[v.racket].label, front: f?.shop.label,
      took: his ? Math.round(v.earned ?? 0) : undefined, usual: his ? near(usualGross(w, v)) : undefined,
      asks: own.has(v.id) && !!v.ask && v.ask.due > w.day, hot: v.heat > 30, pays: [],
    };
  }
  for (const l of myLists(w)) {
    if (!own.has(l.v.id)) continue;
    const xs = listView(w, l.v, usualGross(w, l.v))?.xs ?? [], spot = (id: number): Venue | undefined => { const x = l.of(id), v = here.find((q) => q.id === x?.spot); return v?.proprietor === id ? v : undefined; };
    for (const x of xs) { const v = spot(x.id), p = P(w, x.id); if (v && p) out[v.id].pays.push({ to: l.v.id, toName: l.v.name, who: nm(p), sum: x.pays, late: x.late, off: x.off !== undefined }); }
    if (out[l.v.id]) out[l.v.id].list = { n: xs.length, late: xs.filter((x) => x.late > 0).length, away: xs.filter((x) => !spot(x.id)).length };
  }
  return out;
}
