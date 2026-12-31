// The parts that a scene can have in it: a person, a place, a paper or an object, a reason. Each says who or what would do, and the casting
// office (director/casting.ts) picks one that is free.
import { LIVINGS } from '../data/livings';
import { ROLES } from '../data/places';
import { Part, type Cast, type Ref } from '../director';
import { VENUE_KINDS } from '../data/rackets';
import { known } from '../somebody';
import { an, he, He, him, his, His, nm, theirs } from '../text';
import type { Outfit, Person, Thing, Venue } from '../types';
import { age, ensureIndex, isAlive, isAway, isInside, tieWord, type Ctx } from '../world';

/** What a part asks for. `also` can look at the parts before this one. */
interface Asks<T> { also?: (x: T, c: Ctx, so: Cast) => boolean; /** How well it would do. The usual is 1. */ better?: (x: T, c: Ctx, so: Cast) => number; optional?: boolean }
export interface AsksPerson extends Asks<Person> {
  /** The player can have it. */
  you?: boolean;
  sex?: 'm' | 'f'; roles?: readonly string[]; age?: readonly [number, number];
  /** In the life, or not. */
  life?: boolean;
  /** Away or inside will do as well. */
  anywhere?: boolean;
  /** Something that happens to a person once (a name for it), or once in so many years. */
  once?: string | readonly [string, number];
}
const markOf = (q: AsksPerson, id: Ref) => `${typeof q.once === 'string' ? q.once : q.once![0]}:${id}`;

/** How a person can be said in a sentence: {kid} is the first name, {kid.his} is his or hers. */
const FORMS: Record<string, (p: Person, c: Ctx) => string> = {
  '': (p) => p.first, first: (p) => p.first, full: (p) => nm(p), last: (p) => p.last, name: (p) => `${p.first} ${p.last}`,
  he, He, him, his, His, theirs, self: (p) => (p.sex === 'm' ? 'himself' : 'herself'),
  man: (p) => (p.sex === 'm' ? 'man' : 'woman'), boy: (p) => (p.sex === 'm' ? 'boy' : 'girl'), son: (p) => (p.sex === 'm' ? 'son' : 'daughter'), father: (p) => (p.sex === 'm' ? 'father' : 'mother'),
  brother: (p) => (p.sex === 'm' ? 'brother' : 'sister'), wife: (p) => (p.sex === 'm' ? 'husband' : 'wife'), spouse: (p) => (p.sex === 'm' ? 'wife' : 'husband'),
  /** What he is to the player: nephew, sister's husband, man, friend. */
  kin: (p, c) => tieWord(c.w, c.w.people[c.w.player.charId], p),
  age: (p, c) => String(Math.floor(age(c.w, p))), role: (p) => { const r = LIVINGS[p.role] && p.role !== 'homemaker' && p.role !== 'idle' ? ROLES[p.role].label : p.role; return `${an(r)} ${r}`; }, hood: (p, c) => c.w.hoods[p.hood]?.name ?? 'the neighbourhood', station: (p, c) => (c.w.hoods[p.hood]?.name ?? 'local').replace(/^The /, ''),
  outfit: (p, c) => (p.outfitId === null ? 'nobody' : c.w.outfits[p.outfitId].name),
};
export const personForms = () => Object.keys(FORMS);
export function sayPerson(c: Ctx, p: Person, form = ''): string {
  if (!FORMS[form]) throw new Error(`a person can't be said as "${form}"`);
  return FORMS[form](p, c);
}

/** Somebody who lives in the city and is about. The ones who already know the player come first, and then his own streets. */
export class PersonPart extends Part {
  readonly of = 'person';
  readonly optional: boolean;
  constructor(readonly want: AsksPerson = {}) { super(); this.optional = !!want.optional; }
  /** Where to look. */
  protected pool({ w }: Ctx, _so: Cast): Iterable<Person> { return [...ensureIndex(w).alive].map((id) => w.people[id]); }
  protected ages(): readonly [number, number] { return this.want.age ?? [18, 90]; }
  protected weigh({ w }: Ctx, p: Person): number { const you = w.player.charId; return (p.hood === w.people[you]?.hood ? 60 : 1) * (w.rels[`${p.id}>${you}`]?.mems?.length ? 8 : 1); }
  protected suits(c: Ctx, p: Person, so: Cast): boolean {
    const { w } = c, q = this.want, [lo, hi] = this.ages(), a = age(w, p);
    return isAlive(p) && (q.you || p.id !== w.player.charId) && a >= lo && a < hi + 1 && (!q.sex || p.sex === q.sex) && (!q.roles || q.roles.includes(p.role)) && (q.life === undefined || (p.outfitId !== null) === q.life)
      && (q.anywhere || (!isInside(w, p) && !isAway(w, p))) && (!q.also || q.also(p, c, so));
  }
  private had({ w }: Ctx, p: Person): boolean {
    if (!this.want.once) return false;
    const d = w.player.marks?.[markOf(this.want, p.id)], years = typeof this.want.once === 'string' ? Infinity : this.want.once[1];
    return d !== undefined && w.day - d < years * 365;
  }
  fits(c: Ctx, so: Cast): [Ref, number][] {
    const out: Person[] = [];
    for (const p of this.pool(c, so)) if (this.suits(c, p, so)) out.push(p);
    return this.rate(c, out, so);
  }
  /** How well each would do, without the ones who have had it already. */
  protected rate(c: Ctx, all: Person[], so: Cast): [Ref, number][] { return all.filter((p) => !this.had(c, p)).map((p) => [p.id, this.weigh(c, p) * (this.want.better?.(p, c, so) ?? 1)]); }
  holds(c: Ctx, who: Ref, so: Cast): boolean { const p = c.w.people[Number(who)]; return !!p && this.suits(c, p, so); }
  given(c: Ctx, who: Ref) { known(c.w, c.w.people[Number(who)]); if (this.want.once) (c.w.player.marks ??= {})[markOf(this.want, who)] = c.w.day; }
  there(c: Ctx, who: Ref | undefined) { return super.there(c, who) && isAlive(c.w.people[Number(who)]); }
  called({ w }: Ctx, who: Ref) { return w.people[Number(who)]?.first ?? ''; }
  say(c: Ctx, who: Ref, form = '') { return sayPerson(c, c.w.people[Number(who)], form); }
}
/** Somebody the answer itself will find: the cousin who comes, whoever has to be asked. Nobody has the part until then. */
export class Later extends PersonPart {
  constructor(want: AsksPerson = {}) { super({ age: [0, 120], anywhere: true, ...want, optional: true }); }
  fits(): [Ref, number][] { return []; }
}
export class PlacePart extends Part {
  readonly of = 'place';
  readonly optional: boolean;
  constructor(readonly want: Asks<Venue> = {}) { super(); this.optional = !!want.optional; }
  fits(c: Ctx, so: Cast): [Ref, number][] { return c.w.venues.filter((v) => !this.want.also || this.want.also(v, c, so)).map((v) => [v.id, this.want.better?.(v, c, so) ?? 1]); }
  /** {shop} is its name, {shop.street} the street that it is on, {shop.kind} what sort of place it is. */
  say(c: Ctx, who: Ref, form = '') {
    const v = c.w.venues.find((q) => q.id === Number(who)); if (!v) throw new Error('a place that is not in the city');
    const forms: Record<string, string> = { '': v.name, name: v.name, street: v.street, kind: VENUE_KINDS[v.kind]?.label ?? 'place', hood: c.w.hoods[v.hood]?.name ?? 'the neighbourhood' };
    if (forms[form] === undefined) throw new Error(`a place can't be said as "${form}"`);
    return forms[form];
  }
}
/** A family, or a gang. {them} is its name, {them.boss} whoever runs it. */
export class OutfitPart extends Part {
  readonly of = 'outfit';
  readonly sole = false;
  readonly optional: boolean;
  constructor(readonly want: Asks<Outfit> = {}) { super(); this.optional = !!want.optional; }
  fits(c: Ctx, so: Cast): [Ref, number][] { return Object.values(c.w.outfits).filter((o) => !o.dissolved && (!this.want.also || this.want.also(o, c, so))).map((o) => [o.id, this.want.better?.(o, c, so) ?? 1]); }
  there(c: Ctx, who: Ref | undefined) { return who !== undefined && who !== '' && !!c.w.outfits[Number(who)] && !c.w.outfits[Number(who)].dissolved; }
  say(c: Ctx, who: Ref, form = '') {
    const o = c.w.outfits[Number(who)], b = o?.boss === undefined ? undefined : c.w.people[o.boss]; if (!o) throw new Error('an outfit that is not in the city');
    if (form === '' || form === 'name') return o.name;
    if (form === 'boss') return b && isAlive(b) ? sayPerson(c, b, 'name') : 'nobody';
    throw new Error(`an outfit can't be said as "${form}"`);
  }
}
/** A paper or an object that somebody made, once, and that is still about (things.ts). */
export class ThingPart extends Part {
  readonly of = 'thing';
  readonly optional: boolean;
  constructor(readonly want: Asks<Thing> & { kind?: string } = {}) { super(); this.optional = !!want.optional; }
  fits(c: Ctx, so: Cast): [Ref, number][] {
    return (c.w.things ?? []).filter((t) => t.gone === undefined && (!this.want.kind || t.kind === this.want.kind) && (!this.want.also || this.want.also(t, c, so))).map((t) => [t.id, this.want.better?.(t, c, so) ?? 1]);
  }
}
/** One of several things it could be: a reason, a wish, a town. Each has a name, and is only there when it is true of the ones who are in the scene. */
export class ReasonPart extends Part {
  readonly of = 'reason';
  readonly sole = false;
  private readonly all: Record<string, (c: Ctx, so: Cast) => boolean | number>;
  constructor(reasons: Record<string, (c: Ctx, so: Cast) => boolean | number> | readonly string[], readonly optional = false) {
    super();
    this.all = Array.isArray(reasons) ? Object.fromEntries(reasons.map((k) => [k, () => 1])) : reasons as Record<string, (c: Ctx, so: Cast) => boolean | number>;
  }
  fits(c: Ctx, so: Cast): [Ref, number][] { return Object.entries(this.all).map(([k, is]): [Ref, number] => [k, Number(is(c, so))]).filter(([, n]) => n > 0); }
  /** What it was when it was cast is what it stays. */
  holds(_c: Ctx, who: Ref) { return who !== ''; }
}
/** A sum of money, worked out when the scene is cast, so that the answer costs what the letter said. {cost/5} is a fifth of it. */
export class SumPart extends Part {
  readonly of = 'sum';
  readonly sole = false;
  constructor(private readonly how: (c: Ctx, so: Cast) => number) { super(); }
  fits(c: Ctx, so: Cast): [Ref, number][] { return [[this.how(c, so), 1]]; }
  holds() { return true; }
  say(_c: Ctx, n: Ref) { return dollars(Number(n)); }
}
export const dollars = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`;
/** Anything else that has to be settled at the start and kept: a number, a phrase. */
export class NotePart extends Part {
  readonly of = 'note';
  readonly sole = false;
  constructor(private readonly how: (c: Ctx, so: Cast) => Ref, readonly optional = false) { super(); }
  fits(c: Ctx, so: Cast): [Ref, number][] { return [[this.how(c, so), 1]]; }
  holds() { return true; }
}
