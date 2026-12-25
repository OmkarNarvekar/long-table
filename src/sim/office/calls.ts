// Who wants something of the player just now, and is waiting: the captains who are short of an arrest, and the men in the offices.
// The number beside each page's name, the list at the top of the page and the flag on the man's own card are all read from here,
// so they can't disagree. It is looked at every time the clock moves, so it changes nothing and asks nothing dear.
import type { Institution, Person, Seat, World } from '../types';
import type { CallCount } from '../viewtypes';
import { fmtMonth } from '../calendar';
import { P } from '../world';
import { him } from '../text';
import { delegated } from '../events';
import { wordOn } from '../talk/word';
import { callHim, dealOf, desks, groundOf, mine, needWord, owes, seePre, youOwe, type Ground, type Mine } from '../force/kit';
import { called, holderOf, near, offices, pays } from './kit';
import { wantOf } from './wants';

/** A captain rings when downtown has started ringing him. */
export const RINGING = 60;
/** Fewer days than this and it is pressing. */
const SOON = 40;

export interface Flag { text: string; due?: string; soon: boolean; /** What he is to the player: "yours", "you owe him", "owes you". */ tie?: string }
export interface Caller extends Flag { seat: number; inst: Institution; who: string; /** He is a man inside, and `seat` is his own number. */ man?: boolean }

const tieOf = (w: World, h: Person, yours: boolean, promised = false): string | undefined => (promised || youOwe(w, h) ? `you owe ${him(h)}` : yours ? 'yours' : owes(w, h) ? 'owes you' : undefined);

/** The precincts with a card of their own: the player's ground, and any captain he has terms with or owes. */
export function cardsOn(w: World, m: Mine): Ground[] {
  const g = groundOf(w, m).slice(0, 8), have = new Set(g.map((x) => x.s.id));
  for (const s of desks(w)) { const h = have.has(s.id) ? undefined : holderOf(w, s); if (h && (dealOf(w, s) || youOwe(w, h) || wordOn(w, m.p.id, 'fp_arrest', { to: h.id }))) g.push({ s, places: [], home: false }); }
  return g;
}
export function captainFlag(w: World, m: Mine, s: Seat, h: Person): Flag | undefined {
  if (h.houseId === m.p.houseId) return undefined;
  const word = wordOn(w, m.p.id, 'fp_arrest', { to: h.id }), n = seePre(w, s).need;
  if (word) return { text: 'The arrest you promised', due: fmtMonth(word.due), soon: word.due - w.day < SOON, tie: tieOf(w, h, true, true) };
  return n >= RINGING ? { text: `An arrest. ${needWord(n, h)}`, soon: n >= 80, tie: tieOf(w, h, !!dealOf(w, s) || s.payroll[m.o.id] !== undefined) } : undefined;
}
export function officeFlag(w: World, m: Mine, s: Seat, h: Person): Flag | undefined {
  const q = wantOf(w, m, s, h);
  return q && { text: q.short, due: q.due, soon: q.days < SOON, tie: tieOf(w, h, pays(w, m, s)) };
}
/** Whose door the player could knock on. A boss sees every desk in the city; a man lower down sees the ones he could walk into. */
export const sees = (w: World, m: Mine, s: Seat): boolean => m.top || near(w, m, s) || (m.p.rank === 'capo' && s.weight <= 5) || (m.p.rank === 'soldier' && s.weight <= 3 && !s.hoods.length);

const rank = (x: Caller) => (x.tie?.startsWith('you owe') ? 4 : x.tie ? 2 : 0) + (x.soon ? 1 : 0);
const inOrder = (l: Caller[]) => l.sort((a, b) => rank(b) - rank(a));

export function captainsCalling(w: World, m: Mine): Caller[] {
  return inOrder(cardsOn(w, m).flatMap(({ s }) => { const h = holderOf(w, s), f = h && captainFlag(w, m, s, h); return h && f ? [{ ...f, seat: s.id, inst: s.inst, who: callHim(h) }] : []; }));
}
export function officesCalling(w: World, m: Mine): Caller[] {
  return inOrder(offices(w).flatMap((s) => { const h = holderOf(w, s), f = h && sees(w, m, s) ? officeFlag(w, m, s, h) : undefined; return h && f ? [{ ...f, seat: s.id, inst: s.inst, who: called(s, h) }] : []; }));
}

/** For the list of pages. Nothing for a player who has left the police and the offices to somebody else. */
export function callsNow(w: World): { law?: CallCount; seats?: CallCount } | undefined {
  const m = mine(w), me = P(w, w.player.charId);
  if (!m || !me || (me.away && me.away.until > w.day) || delegated(w, 'seats')) return undefined;
  // the prison's own people are counted at the Yard
  return { law: countOf(captainsCalling(w, m)), seats: countOf(officesCalling(w, m).filter((x) => x.inst !== 'prison')) };
}
export const countOf = (l: Caller[]): CallCount | undefined => (l.length ? { n: l.length, soon: l.some((x) => x.soon), lines: l.slice(0, 6).map((x) => ({ who: x.who, text: `${x.text}${x.due ? `, by ${x.due}` : ''}`, tie: x.tie })) } : undefined);
