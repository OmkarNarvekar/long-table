// What the town shares: the state, what the player's word is worth, and how a line gets its names.
import { nm } from '../../text';
import { officeName, seatsOf } from '../../seats';
import type { Seat } from '../../types';
import { about, isHome, knows, work } from '../heard';
import { dayOf, goodIn } from '../day/kit';
import { regardOf } from '../regard';
import type { Pledge, Question, TownV2 } from '../types';
import { $, cap, cred, isAlive, lim, me, mine, orgOf, P, v2, type Outfit, type Person, type World } from '../kit';

export const town = (w: World): TownV2 => (v2(w).town ??= { questions: [], done: [], promises: [], trades: {}, needs: [], gone: [], tales: [], heads: {}, door: 0, carried: v2(w).city?.carried ?? 0 });
export const seatAt = (w: World, id?: number): Seat | undefined => (id === undefined ? undefined : seatsOf(w).find((s) => s.id === id));
export const outfitAt = (w: World, id?: number): Outfit | undefined => { const o = id === undefined ? undefined : w.outfits[id]; return o && !o.dissolved ? o : undefined; };
/** Whoever the player answers as: his outfit, or himself. */
export const usId = (w: World) => mine(w)?.id ?? -1;
export const officeIn = (s: Seat | undefined) => (s ? `the office of ${officeName(s.title).replace(/^the /i, '')}` : 'the chair');

/** What his word is worth when people are deciding something. */
export function voiceOf(w: World, hood?: number): number {
  const o = mine(w), name = Math.max(o ? cred(orgOf(w, o)) : 0, regardOf(w)); return Math.round(3 + name / 7 + (hood === undefined ? 0 : Math.max(0, goodIn(w, hood)) / 9));
}
/** Has the player any way to have heard of it? */
export const near = (w: World, hood?: number) => hood === undefined || isHome(w, hood) || knows(w, hood) >= 35;

export interface Names { a?: Outfit; b?: Outfit; n?: Person; m?: Person; h?: number; s?: string; v?: string; sum?: number }
/** Puts the names in. "He" is always {n}, and is turned when {n} is a woman. With null it's somebody else, and stays as it is. */
export function say(s: string, w: World, x: Names, he: Person | null | undefined = x.n): string {
  const turn = he && he.sex === 'f' ? s.replace(/\bhimself\b/g, 'herself').replace(/\bHe\b/g, 'She').replace(/\bhe\b/g, 'she').replace(/\bHis\b/g, 'Her').replace(/\bhis\b/g, 'her').replace(/\bhim\b/g, 'her') : s;
  const t = turn.replace(/\{a\}/g, x.a?.name ?? 'somebody').replace(/\{b\}/g, x.b?.name ?? 'somebody else').replace(/\{n\}/g, x.n ? nm(x.n) : 'somebody').replace(/\{m\}/g, x.m ? nm(x.m) : 'the other one')
    .replace(/\{h\}/g, x.h === undefined ? 'the city' : w.hoods[x.h].name).replace(/\{s\}/g, x.s ?? 'the chair').replace(/\{v\}/g, x.v ?? 'the place').replace(/\{sum\}/g, $(x.sum ?? 0));
  return cap(t).replace(/([.?!]["”]? )([a-z])/g, (_m, p: string, d: string) => p + d.toUpperCase());
}
export const namesOf = (w: World, q: Question): Names => ({ a: outfitAt(w, q.a), b: outfitAt(w, q.b), n: P(w, q.n), m: P(w, q.m), h: q.hood, s: officeIn(seatAt(w, q.seat)), v: w.venues.find((v) => v.id === q.venue)?.name });
export const openPledges = (w: World) => (v2(w).town?.promises ?? []).filter((p) => !p.over);
export const owes = (w: World, who: number, mine: boolean): Pledge | undefined => openPledges(w).find((p) => p.who === who && p.mine === mine);
export const jotTown = (w: World, t: string) => { const g = town(w).gone; g.push({ d: w.day, t }); if (g.length > 24) g.shift(); };
export { about, dayOf, goodIn, isAlive, isHome, knows, lim, me, work };
