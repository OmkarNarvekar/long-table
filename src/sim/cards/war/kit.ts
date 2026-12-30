// What the war's and the crackdown's letters share: who is on the other side, the parts that are worked out from a crackdown or a war,
// the words that come from them, and a card that can find its business already settled.
import { crackdownById, OUTCOME_LABEL, buyChance, buyCost, theName, weaknessOf } from '../../crackdown';
import type { Cast, Ref } from '../../director';
import { dollars, Later, PersonPart, type AsksPerson } from '../../directors/parts';
import type { Crackdown, Outfit, Person, War, World } from '../../types';
import { members } from '../../outfits';
import { P, type Ctx } from '../../world';
import { PARISHES } from '../../data/seats';
import type { CardDef } from '../card';
import { toldRounds } from '../pieces';
import type { Does } from '../results';
import { holds } from '../../fits';
import { addWords } from '../say';
import { Shutting } from '../street/kit';
import type { Stage } from '../stage';

export const meOf = (w: World) => w.people[w.player.charId];
export const outfitOf = (w: World): Outfit | undefined => { const p = meOf(w); return p && p.outfitId !== null ? w.outfits[p.outfitId] : undefined; };
export const cdOf = (w: World, x: Cast): Crackdown | undefined => crackdownById(w, Number(x.cd));
export const warOf = (w: World, x: Cast): War | undefined => w.wars.find((y) => y.id === Number(x.war));
export const enemy = (w: World, x: Cast): Outfit | undefined => { const war = warOf(w, x), o = outfitOf(w); return war && o ? w.outfits[war.a === o.id ? war.b : war.a] : undefined; };
export const streetOf = (w: World, hood: number) => w.venues.find((v) => v.hood === hood)?.street ?? 'the avenue';
export const warHoods = (w: World, x: Cast) => (warOf(w, x)?.fronts ?? []).map((y) => w.hoods[y.hood]?.name).filter((n): n is string => !!n);
/** An outfit that comes in beside another says so in the cause (v2/chairs/pacts.ts). */
export const BESIDE = /^what they are doing to /;
export const isBoss = (w: World) => meOf(w)?.rank === 'boss';
export const senior = (w: World) => ['boss', 'underboss', 'consigliere', 'capo'].includes(meOf(w)?.rank ?? '');
/** A wound that leaves him alive. */
export const hurt = (lo: number, hi: number) => (s: Stage) => { const n = s.rng.int(lo, hi); s.you.health = Math.max(5, s.you.health - n); };

/** Where he stands when the letter is written: 'boss', 'senior' or 'low'. */
export const post = (w: World): Ref => (isBoss(w) ? 'boss' : senior(w) ? 'senior' : 'low');

/** Somebody that the crackdown or the war settles: its prosecutor, the other side's boss. Dead or alive, whoever he is. */
export class Fixed extends PersonPart {
  readonly sole = false;
  constructor(private readonly who: (w: World, so: Cast) => number | undefined, optional = false) { super({ age: [0, 130], anywhere: true, optional }); }
  fits({ w }: Ctx, so: Cast): [Ref, number][] { const id = this.who(w, so); return id !== undefined && w.people[id] ? [[id, 1]] : []; }
}
/** The friend at City Hall. Whoever brings the letter says who, or -1 when there is nobody to put a name to. */
export class Friend extends Later {
  holds(c: Ctx, who: Ref, so: Cast) { return who === -1 || super.holds(c, who, so); }
}
/** One of his own soldiers, if there is one. */
export class OurSoldier extends PersonPart {
  constructor(want: AsksPerson = {}) { super({ age: [0, 130], anywhere: true, optional: true, ...want }); }
  protected pool({ w }: Ctx): Iterable<Person> { const o = outfitOf(w); return o ? members(w, o).filter((m) => m.rank === 'soldier') : []; }
  protected weigh() { return 1; }
}

// ---------------------------------------------------------------- what a mechanic says for itself

const said = new WeakMap<Stage, string>();
/** Calls into a mechanic, and keeps what it has to say for {wrsaid}. */
export const tell = (fn: (s: Stage) => string | void | undefined): Does => (s) => { said.set(s, fn(s) || ''); };

const cd = (s: Stage) => cdOf(s.w, s.x);
const lead = (s: Stage): Person | undefined => { const c = cd(s); return c ? P(s.w, c.lead) : undefined; };
const who = (s: Stage) => s.p('who');

addWords({
  wrsaid: (s) => said.get(s) ?? '',
  /** The crackdown's name, and what it has come to. */
  wrcd: (s) => cd(s)?.name ?? 'the crackdown',
  /** "Operation Open Book" or the like, as it goes before "case". */
  wrcase: (s) => theName(cd(s)?.name ?? 'the crackdown'),
  wrend: (s) => { const o = cd(s)?.outcome; return o ? OUTCOME_LABEL[o] : 'is over'; },
  wrlast: (s) => { const log = cd(s)?.log; return log?.[log.length - 1]?.text ?? ''; },
  wrtitle: (s) => cd(s)?.leadTitle ?? 'prosecutor',
  wrforce: (s) => { const n = cd(s)?.force.length ?? 0, what = cd(s)?.level === 'federal' ? 'federal agent' : 'detective'; return n === 1 ? `one ${what}` : `${n} ${what}s`; },
  wrtarget: (s) => (cd(s) ? s.w.outfits[cd(s)!.target]?.name : undefined) ?? 'your family',
  wrwhy: (s) => cd(s)?.why ?? '',
  wrbuy: (s) => dollars(cd(s) ? buyCost(cd(s)!) : 0),
  wrodds: (s) => { const c = cd(s), a = s.p('agent'); return String(c && a ? Math.round(buyChance(s.w, c, a, s.you) * 100) : 0); },
  wrweakness: (s) => { const a = s.p('agent'); return (a ? weaknessOf(a) : undefined) ?? 'is not what the newspapers think'; },
  wrleadhe: (s) => (lead(s)?.sex === 'f' ? 'she' : 'he'),
  /** The friend at City Hall, who may have nobody behind the envelope. */
  wrhe: (s) => (who(s)?.sex === 'f' ? 'she' : 'he'),
  wrhim: (s) => (who(s)?.sex === 'f' ? 'her' : 'him'),
  /** The street that somebody lives on: yours, or {wrstreet.target}. */
  wrstreet: (s, form) => { const p = form ? (form === 'lead' ? lead(s) : s.p(form)) : s.you; return p ? streetOf(s.w, p.hood) : 'the avenue'; },
  /** Whoever gives him his orders: his capo, if he has one. */
  wrover: (s) => (holds(s.w, 'a capo over him') ? 'your capo' : 'the boss'),
  wroverhe: (s) => ((holds(s.w, 'a capo over him') ? P(s.w, s.you.capo) : P(s.w, outfitOf(s.w)?.boss))?.sex === 'f' ? 'she' : 'he'),
  wrrival: (s) => s.w.outfits[s.n('rival')]?.name ?? 'them',
  wrturf: (s) => s.w.hoods[s.w.outfits[s.n('rival')]?.turf[0] ?? 0]?.name ?? 'the city',
  wrparish: (s) => PARISHES[s.w.hoods[s.you.hood]?.borough ?? ''] ?? "St. Anthony's",
  /** The war. */
  wrmine: (s) => outfitOf(s.w)?.name ?? 'your family',
  wrthem: (s) => enemy(s.w, s.x)?.name ?? 'the other side',
  wrcause: (s) => warOf(s.w, s.x)?.cause ?? 'nothing anybody can remember',
  /** Where it will be fought: "Hester Flats, Navy Yard and The Rookery". */
  wrwhere: (s) => warHoods(s.w, s.x).join(', ').replace(/, ([^,]*)$/, ' and $1'),
  /** Whose war it was, before the others came into it. */
  wrside: (s) => (warOf(s.w, s.x)?.cause ?? '').replace(BESIDE, ''),
  wrtoll: (s) => { const war = warOf(s.w, s.x), n = war ? war.losses.a + war.losses.b : 0; return n === 0 ? 'Nobody is dead yet.' : n === 1 ? 'One man is dead so far.' : `${n} men are dead so far.`; },
});

interface Turns { shut?: Record<string, (s: Stage) => string | undefined>; moot?: (s: Stage, key: string) => string | undefined }
/** A letter of the wars. They are all news: none of them waits. Some of its answers can be shut, with why; and by the time that it is
 *  answered the business may be over, in which case `moot` says what is read instead and nothing else happens. */
export class WarCard extends Shutting {
  constructor(id: string, def: CardDef, { shut = {}, moot }: Turns = {}) { super(id, { waits: null, ...def }, shut); this.moot = moot; }
  private readonly moot: Turns['moot'];
  open(c: Ctx, x: Cast) { const told = super.open(c, x); if (told) toldRounds(c, this.parts, x); return told; }
  resolve(c: Ctx, x: Cast, key: string): string | void {
    if (x.me === undefined || Number(x.me) === c.w.player.charId) { const over = this.moot?.(this.stage(c, x), key); if (over !== undefined) return over; }
    return super.resolve(c, x, key);
  }
}
export const letter = (name: string, def: CardDef, turns?: Turns) => new WarCard(name, def, turns);
