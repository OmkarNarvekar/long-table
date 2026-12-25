// The offices: everybody in a seat of power who is not a policeman. The pastor, the ward boss, the union president, the editor,
// the judge, the warden, the mayor. Each of them wants things, does something every month for whoever holds him, can be asked for
// what only he can do, and can be turned on you by a man who pays more. This folder is how.
//
//   kit.ts      what is remembered about each office, how he stands with you, and the limits that keep it a game
//   worth.ts    what an office brings in every month, for whichever outfit holds it
//   wants.ts    what he is after, and the ways of seeing to it
//   asks.ts     what he can be asked for, and how it is paid
//   blows.ts    what he does to you when he is somebody else's, or sick of you
//   moves.ts    terms with him, and what can be done against him
//   calls.ts    who is waiting on the player, here and at the Department: the numbers beside the pages' names
//   letters.ts, view.ts, cmds.ts   what the player reads, sees and does (the page is ui/screens/Seats.tsx)
//
// The police have a folder of their own (force/), and the page borrows its desks. Money, rank and trust are force/kit.ts's.
// Two limits: one blow and then a breath (BREATH), and an envelope buys one thing a season (SEASON).
import type { Office, OfficeState, Outfit, Person, Seat, World } from '../types';
import { P } from '../world';
import { he, him, his } from '../text';
import { tidy } from '../prose';
import { members } from '../outfits';
import { HOLD_FACTOR, holderOf, holdOf, ownerOf, seatOpen, seatsOf } from '../seats';
import { cap, lim, me, owes, POLICE_SEATS, trustIn, youOwe, type Mine } from '../force/kit';

export const BREATH = 120;
export const SEASON = 90;

export const isOffice = (s: Seat) => !POLICE_SEATS.has(s.kind);
export const offices = (w: World): Seat[] => seatsOf(w).filter((s) => isOffice(s) && seatOpen(w, s));
export const officeById = (w: World, id: number | string | undefined): Seat | undefined => (id === undefined ? undefined : offices(w).find((s) => s.id === Number(id)));

export const stateOf = (w: World): OfficeState => (w.office ??= { d: {}, log: [] });
const fresh = (s: Seat): Office => ({ who: s.holder ?? -1, trust: 0, need: 25 + ((s.holder ?? 0) * 11 + s.id * 7) % 40 });
/** The page kept on one office, opened afresh when the man in it changes or the player changes sides. */
export function offOf(w: World, s: Seat): Office {
  const st = stateOf(w), x = st.d[s.id], oid = me(w)?.outfitId ?? undefined;
  if (st.outfit !== oid) { st.outfit = oid; st.d = {}; } else if (x && x.who === s.holder) return x;
  return (st.d[s.id] = fresh(s));
}
/** The same, to look at. Changes nothing. */
export function seeOff(w: World, s: Seat): Office {
  const st = w.office, x = st?.d[s.id];
  return st && st.outfit === (me(w)?.outfitId ?? undefined) && x && x.who === s.holder ? x : fresh(s);
}

export const pays = (w: World, m: Mine, s: Seat): boolean => s.payroll[m.o.id] !== undefined || s.kin === m.o.id;
/** How far he would go for the player, 0 to 100. */
export function stands(w: World, m: Mine, s: Seat, h: Person): number {
  return lim(trustIn(w, h) + seeOff(w, s).trust + (pays(w, m, s) ? 16 : 0) - (s.crusade?.against === m.o.id ? 60 : 0));
}
export const standWord = (n: number, h: Person): string => fill(h, n >= 80 ? 'would do most things for you' : n >= 60 ? 'is glad to see you' : n >= 40 ? 'does business with you' : n >= 20 ? 'is careful with you' : n >= 8 ? 'would sooner you went somewhere else' : 'has had enough of you');
export function warm(w: World, s: Seat, n: number) { const x = offOf(w, s); x.trust = Math.max(-60, Math.min(60, x.trust + n)); }

/** {he} {his} {him} {He} {His} {Him} {last} {first} {name}, for whoever holds the office. */
export function fill(h: Person, s: string): string {
  const v: Record<string, string> = { he: he(h), his: his(h), him: him(h), last: h.last, first: h.first, man: h.sex === 'f' ? 'woman' : 'man', name: `${h.first} ${h.last}` };
  return s.replace(/\{(\w+)\}/g, (_, k: string) => v[k] ?? (v[k.toLowerCase()] ? cap(v[k.toLowerCase()]) : ''));
}
/** What he is called to his face. */
export function called(s: Seat, h: Person): string {
  switch (s.kind) {
    case 'priest': return `Father ${h.last}`;
    case 'bishop': return `Bishop ${h.last}`;
    case 'judge': return `Judge ${h.last}`;
    case 'mayor': return `Mayor ${h.last}`;
    case 'governor': return `Governor ${h.last}`;
    case 'warden': return `Warden ${h.last}`;
    default: return `${h.first} ${h.last}`;
  }
}

/** The other outfits, those with most against the player's first. */
export function rivals(w: World, m: Mine): Outfit[] {
  return Object.values(w.outfits).filter((o) => !o.dissolved && o.id !== m.o.id).sort((a, b) => sour(w, m, b) - sour(w, m, a) || a.id - b.id);
}
const atWarWith = (w: World, a: number, b: number) => w.wars.some((x) => !x.ended && ((x.a === a && x.b === b) || (x.a === b && x.b === a)));
/** How much an outfit would like to see the player's hurt. */
export const sour = (w: World, m: Mine, o: Outfit): number => (o.grudges?.[m.o.id] ?? 0) + (atWarWith(w, o.id, m.o.id) ? 60 : 0);
export const atOdds = atWarWith;
export const rivalOwner = (w: World, m: Mine, s: Seat): Outfit | undefined => { const k = ownerOf(w, s); return k !== undefined && k !== m.o.id ? w.outfits[k] : undefined; };
export const holds = (w: World, s: Seat, oid: number): number => HOLD_FACTOR[holdOf(w, s, oid)];

/** The offices near enough to the player to matter: his own parish and ward, the unions in his line, whoever he pays, and whoever he owes. */
export function near(w: World, m: Mine, s: Seat): boolean {
  const h = P(w, s.holder);
  if (pays(w, m, s) || (h && youOwe(w, h))) return true;
  // the men who hold the keys matter to anybody with a man behind the door
  if (s.inst === 'prison' && members(w, m.o).some((q) => q.inside && (s.kind === 'parole' ? !q.inside.pretrial : q.inside.prison === s.key) && (m.p.rank !== 'associate' || s.kind === 'guards'))) return true;
  if (s.hoods.length) return s.hoods.includes(m.p.hood) || m.o.turf.some((h) => s.hoods.includes(h)) && m.p.rank !== 'associate';
  return m.top;
}
export const coolOn = (w: World, k: string): number => w.player.cool?.[k] ?? 0;
export const cool = (w: World, k: string, days: number) => { (w.player.cool ??= {})[k] = w.day + days; };

export function log(w: World, text: string, seat?: number) {
  const l = stateOf(w).log;
  l.push({ day: w.day, text: tidy(text), seat });
  if (l.length > 40) l.splice(0, l.length - 40);
}
export const alive = (w: World, id: number | string | undefined): Person | undefined => { const p = id === undefined ? undefined : P(w, Number(id)); return p && p.died === undefined ? p : undefined; };
export { holderOf, owes, youOwe };
