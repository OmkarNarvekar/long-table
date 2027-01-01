// What the letters about a supply line share. A letter is about one joint of one line: the place that sends (`from`), the place that receives
// (`to`), and whoever takes it across. They ask what sort of thing is sent, and never which racket it is.
import { linkOf, type Cargo, type LineWay } from '../../data/links';
import { addFacts, Fact, type Cast, type Ref } from '../../director';
import { NotePart, OutfitPart, PersonPart, PlacePart } from '../../directors/parts';
import { close } from '../../house';
import { couldCarry } from '../../supply/acts';
import { carrier, cutAt, lineAt, linesOf, linkAt, nearby, place, shut, working } from '../../supply/line';
import { bookOf, known, levelOf, namesOn } from '../../supply/named';
import type { SupplyLine } from '../../supply/types';
import type { Person, World } from '../../types';
import type { Ctx } from '../../world';
import { Result } from '../results';
import type { Stage } from '../stage';

addFacts(new Fact('a supply line', ({ w }) => linesOf(w).some((l) => working(w, l) > 0)));

export interface At { l: SupplyLine; i: number }
/** The joint that a place sends down. */
export const jointAt = (w: World, from: Ref | undefined): At | undefined => { const l = lineAt(w, Number(from)), i = l ? l.v.indexOf(Number(from)) : -1; return l && i >= 0 && i < l.j.length ? { l, i } : undefined; };
type Test = (w: World, at: At) => boolean;
export const sends = (...sorts: Cargo[]): Test => (w, { l, i }) => { const k = linkAt(w, l, i); return !!k && sorts.includes(k.sort); };
export const long: Test = (w, { l }) => working(w, l) >= 2;
export const has: Test = (w, { l, i }) => !!carrier(w, l, i);
export const nobody: Test = (w, { l, i }) => l.j[i].who === undefined && couldCarry(w, l, i).some((p) => p.rank === 'none' || p.rank === 'associate');
/** People have a name for it, at least this well known. */
export const named = (level: number): Test => (w, { l }) => { const f = namesOn(w, l)[0]; return !!f && !!bookOf(w, f.key) && levelOf(w, f) >= level; };
export const all = (...ts: Test[]): Test => (w, at) => ts.every((t) => t(w, at));

/** A place of the player's that sends to another. */
export class Sends extends PlacePart {
  constructor(test: Test = () => true) {
    super({ also: (v, { w }) => { const at = jointAt(w, v.id); return !!at && !shut(w, v) && !shut(w, place(w, at.l.v[at.i + 1])) && test(w, at); } });
  }
}
/** The next one down. */
export class Receives extends PlacePart { constructor() { super({ also: (v, { w }, so) => { const at = jointAt(w, so.from); return !!at && at.l.v[at.i + 1] === v.id; } }); } }
/** What goes across, in the words of the pair. */
export class What extends NotePart { constructor() { super(({ w }, so) => { const at = jointAt(w, so.from), k = at && linkOf(place(w, at.l.v[at.i])?.racket, place(w, at.l.v[at.i + 1])?.racket); return k?.what ?? 'what you send'; }); } }
/** What people call it. */
export class ItsName extends NotePart { constructor() { super(({ w }, so) => { const at = jointAt(w, so.from); return (at && namesOn(w, at.l)[0]?.label) ?? 'the line'; }); } }
/** Whoever takes it. */
export class Takes extends PersonPart {
  constructor() { super({ age: [14, 120] }); }
  protected pool({ w }: Ctx, so: Cast): Iterable<Person> { const at = jointAt(w, so.from), p = at && carrier(w, at.l, at.i); return p ? [p] : []; }
  protected weigh() { return 1; }
}
/** Somebody young in the outfit who could, and would like to. */
export class Would extends PersonPart {
  constructor() { super({ age: [16, 34] }); }
  protected pool({ w }: Ctx, so: Cast): Iterable<Person> { const at = jointAt(w, so.from); return at ? couldCarry(w, at.l, at.i).filter((p) => p.rank === 'none' || p.rank === 'associate') : []; }
  protected weigh() { return 1; }
}
/** Somebody old who lives round here, and is nobody's. */
export class Elder extends PersonPart { constructor() { super({ age: [68, 99], also: (p, { w }, so) => p.outfitId === null && p.houseId !== w.people[w.player.charId].houseId && close(w, p.hood, place(w, Number(so.from))?.hood ?? p.hood) }); } }
/** Another outfit with something close by, and somebody of theirs. */
export class Near extends OutfitPart { constructor() { super({ also: (o, { w }, so) => { const at = jointAt(w, so.from); return !!at && nearby(w, at.l).includes(o.id); } }); } }
export class OfTheirs extends PersonPart {
  constructor() { super({ age: [21, 75], also: (p, _c, so) => p.outfitId === Number(so.them) && ['soldier', 'capo', 'associate'].includes(p.rank) }); }
  protected weigh(_c: Ctx, p: Person) { return p.rank === 'capo' ? 3 : 1; }
}

// ---- what an answer does to the line
abstract class ToLine extends Result {
  protected abstract to(s: Stage, l: SupplyLine, i: number): void;
  run(s: Stage) { const at = jointAt(s.w, s.x.from); if (at) this.to(s, at.l, at.i); }
}
/** The line does better or worse for so many days, and its page says why. */
export class Mood extends ToLine { constructor(readonly n: number, readonly days: number, readonly why: string) { super(); } protected to(s: Stage, l: SupplyLine) { l.mood = { until: s.w.day + this.days, n: this.n, why: this.why }; } }
/** More worn in, or less, by so many months. */
export class Wears extends ToLine { constructor(readonly by: number) { super(); } protected to(_s: Stage, l: SupplyLine, i: number) { l.j[i].run = Math.max(0, l.j[i].run + this.by); } }
/** So many months better known, or less. */
export class Renown extends ToLine { constructor(readonly by: number) { super(); } protected to(s: Stage, l: SupplyLine) { const f = namesOn(s.w, l)[0]; if (f) known(s.w, f.key, this.by); } }
/** He doesn't carry it any more. */
export class Dropped extends ToLine { protected to(_s: Stage, l: SupplyLine, i: number) { l.j[i].who = undefined; } }
/** Somebody does now. */
export class TakesIt extends ToLine { constructor(readonly who = 'who') { super(); } protected to(s: Stage, l: SupplyLine, i: number) { const p = s.p(this.who); if (p && couldCarry(s.w, l, i).includes(p)) l.j[i].who = p.id; } }
export class Cut extends ToLine { protected to(s: Stage, l: SupplyLine, i: number) { cutAt(s.w, l, i); } }
/** Who else may buy. */
export class Goes extends ToLine { constructor(readonly way: LineWay) { super(); } protected to(_s: Stage, l: SupplyLine) { l.way = this.way; } }
/** What the other outfit holds against the player's: more, or less. */
export class Sore extends Result {
  constructor(readonly by: number, readonly them = 'them') { super(); }
  run(s: Stage) { const o = s.w.outfits[Number(s.x[this.them])], mine = s.you.outfitId; if (o && mine !== null) { const g = (o.grudges ??= {}); g[mine] = Math.max(0, (g[mine] ?? 0) + this.by); } }
}
