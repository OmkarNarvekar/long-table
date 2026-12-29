// A formula: what letters of one kind have in common, whatever they are about. A mother who asks for a lawyer and a baker who asks for a
// doctor are the same story: somebody real asks for somebody real, and both remember what was done. The formula finds the people, says
// what makes sense of them, and knows who remembers what for each way that it can go. A letter names its formula and says which of the
// ways each of its answers is (`is`). The words, the odds and anything odd are its own.
//
//   formula: new Plea('man', { who: [RING.children, RING.nephews], sex: 'm', age: [14, 30] }),   ... answers: { yes: { is: 'help', say: ... } }
//
// What the letter says for itself wins: if an answer's own `does` has a feeling for the same person, the formula's is left out. A kind of
// story that nobody has written before is a new class here. A kind that differs in one step extends the one that it is like.
import type { Part } from '../director';
import { Close, type AsksClose, type RING } from '../directors/close';
import { isAlive, P } from '../world';
import { Bond, Dread, Esteem, Feels, Owes, Slight, Wound, type Does } from './results';
import type { Stage } from './stage';

export abstract class Formula {
  /** What it is, for the checks and the docs. */
  abstract readonly name: string;
  /** The people it adds to the cast. */
  readonly parts: Record<string, Part> = {};
  /** Each way that it can go, and what it leaves behind. */
  abstract readonly ways: Record<string, readonly Does[]>;
  /** It isn't this kind of story unless it can go each of these ways. A list inside is any one of them. */
  readonly must: readonly (string | readonly string[])[] = [];
  /** Is it still so when it is answered? */
  still(_s: Stage): boolean { return true; }
  /** What follows from an answer of this kind, without what the letter has said for itself. */
  after(way: string, own: readonly Does[]): Does[] {
    const said = new Set(own.filter((d): d is Feels => d instanceof Feels).map((d) => `${String(d.who)}>${String(d.of)}`));
    return (this.ways[way] ?? []).filter((d) => !(d instanceof Feels) || !said.has(`${String(d.who)}>${String(d.of)}`));
  }
}

type Rings = readonly (typeof RING)[keyof typeof RING][];
/** Somebody asks. `n` is how much it matters to him: 6 is a small thing, 10 the usual, 16 his life. */
export class Plea extends Formula {
  readonly name: string = 'a plea';
  readonly parts: Record<string, Part> = {};
  readonly must: readonly (string | readonly string[])[] = [['help', 'half'], 'refuse'];
  readonly ways: Record<string, readonly Does[]>;
  /** `asker` is the part of whoever asks. `about` is somebody close to him, whom it is for: it adds the part `kin`, and {kin.kin} is what he is to the asker. */
  constructor(protected readonly asker: string, about?: AsksClose & { who: Rings }, protected readonly n = 10) {
    super();
    if (about) { const { who, ...asks } = about; this.parts = { kin: new Close(who, { never: [], ...asks, to: asker }) }; }
    this.ways = this.leaves(about ? 'kin' : undefined);
  }
  protected leaves(kin?: string): Record<string, readonly Does[]> {
    const { asker, n } = this;
    return { help: [new Owes(asker, 'favour', n), ...(kin ? [new Owes(kin, 'favour', n)] : [])], half: [new Owes(asker, 'favour', n / 2)], refuse: [new Slight(asker, 'turned_away', n * 0.6), ...(kin ? [new Slight(kin, 'turned_away', n * 0.4)] : [])], squeeze: [new Dread(asker, 'greedy', n * 0.6)] };
  }
}
/** He asks for something to be done about somebody. Whoever it is done to is afraid. */
export class Against extends Plea {
  readonly name = 'a plea against somebody';
  protected leaves(kin = 'kin') { return { ...super.leaves(), help: [new Owes(this.asker, 'favour', this.n), new Dread(kin, 'threatened', this.n * 0.8)] }; }
}
/** He wants money. `help` is on easy terms, `squeeze` is at the usual. */
export class Loan extends Plea { readonly name = 'a loan'; }

/** Two people who are at each other. */
export class Quarrel extends Formula {
  readonly name = 'a quarrel';
  readonly must = ['for_a', 'for_b'];
  readonly ways: Record<string, readonly Does[]>;
  constructor(a: string, b: string, n = 10) {
    super();
    this.ways = { for_a: [new Owes(a, 'took_side', n), new Slight(b, 'ruled_against', n * 0.8)], for_b: [new Owes(b, 'took_side', n), new Slight(a, 'ruled_against', n * 0.8)], settle: [new Esteem(a, 'listened', n / 2), new Esteem(b, 'listened', n / 2)], leave: [] };
  }
}
/** Somebody has done the player wrong, or something that he shouldn't have, and the player is the one who knows. */
export class Caught extends Formula {
  readonly name = 'somebody found out';
  readonly must = [['spare', 'use'], ['tell', 'punish', 'leave']];
  readonly ways: Record<string, readonly Does[]>;
  constructor(who: string, n = 16) { super(); this.ways = { spare: [new Owes(who, 'kept_secret', n)], use: [new Dread(who, 'kept_secret', n * 0.7)], tell: [new Wound(who, 'sold_out', n)], punish: [new Wound(who, 'shamed', n)], leave: [] }; }
}
/** Somebody over him wants something done. He may ask nicely. */
export class Order extends Formula {
  readonly name = 'an order';
  readonly must = ['do', ['dodge', 'refuse']];
  readonly ways: Record<string, readonly Does[]>;
  constructor(from: string, n = 8) { super(); this.ways = { do: [new Esteem(from, 'stood_up', n)], more: [new Esteem(from, 'stood_up', n * 1.6)], dodge: [new Slight(from, 'came_up_short', n * 0.7)], refuse: [new Slight(from, 'refused_favour', n * 1.2)] }; }
}
/** Somebody comes with something: a thing to sell, a deal, a word in the ear. It may have a hook in it. */
export class Offer extends Formula {
  readonly name = 'an offer';
  readonly must = ['take', 'refuse'];
  readonly ways: Record<string, readonly Does[]>;
  constructor(from: string, n = 6) { super(); this.ways = { take: [new Esteem(from, 'did_business', n)], refuse: [], insult: [new Slight(from, 'turned_away', n)] }; }
}
/** Somebody is in trouble, or low, and hasn't asked. */
export class Kindness extends Formula {
  readonly name = 'a kindness';
  readonly must = ['give'];
  readonly ways: Record<string, readonly Does[]>;
  constructor(to: string, n = 8) { super(); this.ways = { give: [new Bond(to, 'was_there', n)], pass: [], hurt: [new Wound(to, 'not_there', n)] }; }
}
/** Somebody who counts for more than he does has sent for him, to have a look at him. */
export class Summons extends Formula {
  readonly name = 'being sent for';
  readonly must = ['please', ['dare', 'cool']];
  readonly ways: Record<string, readonly Does[]>;
  constructor(by: string, n = 8) { super(); this.ways = { please: [new Esteem(by, 'stood_up', n)], dare: [new Esteem(by, 'stood_up', n * 1.8)], cool: [], offend: [new Slight(by, 'came_up_short', n)] }; }
}
/** He has done something to somebody, and they have come about it. */
export class Reckoning extends Formula {
  readonly name = 'a reckoning';
  readonly must = [['own', 'pay'], ['deny', 'stand', 'run']];
  readonly ways: Record<string, readonly Does[]>;
  constructor(to: string, n = 12) { super(); this.ways = { own: [new Esteem(to, 'told_the_truth', n)], pay: [new Esteem(to, 'told_the_truth', n / 2)], deny: [new Slight(to, 'lied_to', n)], stand: [], run: [] }; }
}
/** Two who would marry. They have to be free to, for as long as it is open. */
export class Pair extends Formula {
  readonly name = 'a match';
  readonly must = ['bless', 'forbid'];
  readonly ways: Record<string, readonly Does[]>;
  constructor(private readonly a: string, private readonly b: string, n = 14) { super(); this.ways = { bless: [new Bond(a, 'blessed', n), new Bond(b, 'blessed', n * 0.7)], forbid: [new Wound(a, 'forbade', n)], leave: [] }; }
  still(s: Stage) { return [this.a, this.b].every((k) => { const p = s.p(k); return isAlive(p) && !isAlive(P(s.w, p!.spouse)); }); }
}
/** Something happens, and it is nobody's favour and nobody's fault: a flood, a letter from the Treasury, a night out. */
export class Event extends Formula { readonly name = 'something that happens'; readonly ways = {}; }
export const EVENT = new Event();

/** The same kind of story, for a mechanic that does its own remembering: it can go the same ways, and nothing is remembered but what the card says for itself. */
export function asWritten<F extends Formula>(formula: F): F {
  return Object.assign(Object.create(Object.getPrototypeOf(formula)) as F, formula, { ways: Object.fromEntries(Object.keys(formula.ways).map((way) => [way, []])) });
}
