// What the ideas of the long game share. Over eighty years, which of you works for the other? An idea is one file in this folder: its stories,
// its buttons, and what it does as the months go by. The Annex's part (annex.ts) only lists them. A story is over when its hero is, so whatever
// lasts for years is kept in `annex.long` and not in a story, and an heir can go on with it.
import type { Stage } from '../../../cards/stage';
import type { Pitch } from '../../../director';
import type { Ref } from '../../../director/casting';
import { PersonPart } from '../../../directors/parts';
import { addWords } from '../../../cards/say';
import { an } from '../../../text';
import { sayPerson } from '../../../directors/parts';
import { isAlive, kinWord, P, skill } from '../../../world';
import { free, me, members, mine, type Ctx, type Person, type World, type Z } from '../../kit';
import { scenesNow, type Story } from '../../scenes/kit';
import { annexOf, longOf, onThem, written } from '../state';
import type { AnnexV2, LongV2 } from '../types';

export interface Idea {
  key: string;
  stories?: readonly Story[];
  /** The buttons that it has on the page, in order: "an.book". */
  shows?: readonly string[];
  /** What could begin this month, and would wait for another if it didn't. The Director chooses. */
  pitches?(c: Ctx, a: AnnexV2, l: LongV2): Pitch[];
  month?(c: Ctx, a: AnnexV2, l: LongV2): void;
  year?(c: Ctx, a: AnnexV2, l: LongV2): void;
  /** Somebody else is the head of the house now, and it's their name on the drawer. */
  heir?(c: Ctx, a: AnnexV2, l: LongV2, was: Person): void;
  keep?(l: LongV2): (number | undefined)[];
}
/** On terms: they know each other, and nobody has been shown the door. */
export const terms = (w: World) => { const a = annexOf(w); return !!a && (a.stands === 'working' || a.stands === 'even'); };
/** Days between two of the long ones, and since the last thing that they asked him for. */
const GAP = 560, AFTER = 200;
/** Is it a quiet enough year for one? */
export function quiet(w: World): boolean {
  const a = annexOf(w), l = a?.long; if (!a) return false;
  return w.day - Math.max(l?.last ?? -1e6, a.since) > GAP && w.day - (a.asked ?? -1e6) > AFTER && !scenesNow(w).open.some((r) => r.next === undefined || r.day - w.day < 90);
}
export const pitch = (scene: Story, weight = 1, given = {}): Pitch => ({ scene, given, weight, size: 0.6, matters: 0.8 });

/** Whoever has that rank where he works, if it isn't him. */
export const ranked = (w: World, rank: Person['rank']): Person | undefined => { const o = mine(w); return o && members(w, o).find((p) => p.rank === rank && p.id !== me(w).id && free(w, p)); };

// ---------------------------------------------------------------- parts, results and words

/** Whoever the drawer says it is: the one inside, the one who keeps the book. */
export class Kept extends PersonPart {
  constructor(private readonly whom: (w: World) => number | undefined, optional = false) { super({ optional, age: [0, 120], anywhere: true }); }
  fits({ w }: Ctx): [Ref, number][] { const p = P(w, this.whom(w)); return p && isAlive(p) && p.id !== me(w).id ? [[p.id, 1]] : []; }
  holds({ w }: Ctx, who: Ref) { return isAlive(P(w, Number(who))); }
}
export const by = (k: 'nerve' | 'presence' | 'cunning' | 'discretion', base: number) => (s: Stage) => Math.max(0.1, Math.min(0.92, base + skill(s.you, k) * 0.035));
export const writes = (t: string) => (s: Stage) => written(s.w, t);
export const has = (t: string) => (s: Stage) => onThem(s.w, t);
export const stands = (as: AnnexV2['stands']) => (s: Stage) => { const a = annexOf(s.w); if (a) a.stands = as; };
export const owes = (n: number) => (s: Stage) => { const a = annexOf(s.w); if (a) a.owed = Math.max(0, a.owed + n); };
/** Changes something on his own side of it. */
export const long = (f: (l: LongV2, s: Stage) => void) => (s: Stage) => f(longOf(s.w), s);
/** Somebody knows about them now. */
export function knows(w: World, id: number | undefined, how: 'told' | 'found') { if (id === undefined) return; const l = longOf(w), had = l.knows.find((k) => k.id === id); if (had) had.how = how; else l.knows.push({ id, d: w.day, how }); }
export const learned = (part: string, how: 'told' | 'found') => (s: Stage) => knows(s.w, s.p(part)?.id, how);
export const knowsOf = (w: World, id: number | undefined) => id !== undefined && !!annexOf(w)?.long?.knows.some((k) => k.id === id);

// {elder.kid}: what the player is to them ("uncle"). {anelder.kid}: "an uncle". {sender}: whoever sent the one who's inside.
const elder = (s: Stage, form: string) => { const p = s.p(form); return (p && kinWord(s.w, p, s.you)) || 'friend'; };
addWords({
  elder, anelder: (s, form) => { const t = elder(s, form); return `${an(t)} ${t}`; },
  sender: (s, form) => { const p = P(s.w, longOf(s.w).inside?.by); return p ? sayPerson(s.c, p, form) : 'somebody'; },
});
export type { Z };
