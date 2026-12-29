// What an answer can do. Each is a small object that does one thing, to whoever has the part; if nobody has it, nothing happens. A mechanic
// adds its own by extending `Result`. What is too odd to be worth a name is a function, in the card.
import { addHeat } from '../law';
import type { ChronicleEntry, MemoryKind, Person } from '../types';
import { chron, remember } from '../world';
import { speak } from './say';
import type { Stage } from './stage';

export abstract class Result { abstract run(s: Stage): void }
export type Does = Result | ((s: Stage) => void);
/** A part, or whoever the function picks out. */
export type Who = string | ((s: Stage) => (Person | undefined)[]);
const people = (s: Stage, who: Who): Person[] => (typeof who === 'function' ? who(s) : [s.p(who)]).filter((p): p is Person => !!p && p.died === undefined);
const within = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));

/** Somebody will remember this. The act needs its line in text.ts (`memoryLine`). */
export abstract class Feels extends Result {
  abstract readonly kind: MemoryKind;
  constructor(readonly who: Who, readonly act: string, readonly weight: number, readonly of: Who = 'you') { super(); }
  run(s: Stage) { for (const a of people(s, this.who)) for (const b of people(s, this.of)) if (a !== b) remember(s.w, a.id, b.id, { kind: this.kind, act: this.act, w: this.weight }); }
}
export class Bond extends Feels { readonly kind = 'bond'; }
export class Esteem extends Feels { readonly kind = 'esteem'; }
export class Slight extends Feels { readonly kind = 'slight'; }
export class Wound extends Feels { readonly kind = 'wound'; }
export class Owes extends Feels { readonly kind = 'debt'; }
export class Dread extends Feels { readonly kind = 'dread'; }
export class Shame extends Feels { readonly kind = 'humiliation'; }

/** Costs the player a sum, or a share of it. (What an answer openly costs is its `cost`.) */
export class Pay extends Result {
  constructor(readonly sum: string, readonly share = 1) { super(); }
  run(s: Stage) { s.you.wealth = Math.max(0, s.you.wealth - s.n(this.sum) / this.share); }
}
export class Standing extends Result {
  constructor(readonly by: number) { super(); }
  run(s: Stage) { s.you.standing = within(s.you.standing + this.by, 0, 100); }
}
/** What he is known for. */
export class Name extends Result {
  constructor(readonly of: keyof Person['rep'], readonly by: number) { super(); }
  run(s: Stage) { s.you.rep[this.of] = within(s.you.rep[this.of] + this.by, this.of === 'honour' ? -100 : 0, 100); }
}
export class Health extends Result {
  constructor(readonly who: Who, readonly by: number) { super(); }
  run(s: Stage) { for (const p of people(s, this.who)) p.health = within(p.health + this.by, 1, 100); }
}
export class Learns extends Result {
  constructor(readonly who: Who, readonly skill: keyof Person['skills'], readonly by: number) { super(); }
  run(s: Stage) { for (const p of people(s, this.who)) p.skills[this.skill] = Math.min(20, p.skills[this.skill] + this.by); }
}
/** The law looks at him harder, or less hard. */
export class Heat extends Result {
  constructor(readonly by: number, readonly who: Who = 'you') { super(); }
  run(s: Stage) { for (const p of people(s, this.who)) addHeat(p, this.by); }
}
/** A line in the chronicle, about the player and these. */
export class Written extends Result {
  constructor(readonly line: string, readonly about: Who = () => [], readonly o: { weight?: number; public?: boolean; kind?: ChronicleEntry['kind'] } = {}) { super(); }
  run(s: Stage) { chron(s.w, { kind: this.o.kind ?? 'life', text: speak(s, this.line), people: [s.you.id, ...people(s, this.about).map((p) => p.id)], houses: [s.you.houseId], weight: this.o.weight ?? 1, public: !!this.o.public }); }
}
export const both = (...keys: string[]): Who => (s) => keys.map((k) => s.p(k));
