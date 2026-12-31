// What a racket is. Everything about one of them is on its own sheet, in counter.ts, goods.ts or paper.ts, and the rest of the game asks
// the racket and keeps no table of its own (npm run check:rackets). There are three kinds, by where the money comes from, and an odd one
// says only where it differs. A recipe for a new one is in docs/HANDOFF.md, "A racket".
import { liveIn } from '../../calendar';
import type { OutfitKind, SkillKey, VenueKind } from '../../types';
import type { Crowd } from '../houses';
import type { Role } from '../jobs';
import type { Term } from '../houses2';

// ---------------------------------------------------------------- what it can become

export type Yield = Partial<Record<'$' | 'q' | 'h' | 'r' | 'f' | 's' | 'p' | 'd', number>>;
export interface Work { label: string; cost: number; desc: string; act: string; skill: SkillKey; good: Yield; bad: Yield; won: string; lost: string }
/**
 * A step, written short: label, cost, what it is, what it lets him do, the skill it goes by, what comes of it, what comes of it when it
 * goes wrong, and how each is told. What comes of it: `$` a share of a month's take, `q` the same but kept from the old man, `h` heat
 * (minus cools it), `r` respect in the neighbourhood, `f` fear, `s` secrets, `p` the people who come back, `d` how hard it is to take.
 */
export type Step = [string, number, string, string, SkillKey, string, string, string, string];
const y = (t: string): Yield => Object.fromEntries(t.split(' ').filter(Boolean).map((x) => [x[0], Number(x.slice(1))]));
export const work = ([label, cost, desc, act, skill, good, bad, won, lost]: Step): Work => ({ label, cost, desc, act, skill, good: y(good), bad: y(bad), won, lost });

// ---------------------------------------------------------------- what it is like

/** What a racket is like. The police, the courts, the wards and the rest ask for these and never for a racket by name, so a new one is
 *  known to all of them on the day it is added. The line is what the player reads about it on a place (`toldOf` in house.ts). */
export const LABELS = {
  gambling: 'People bet at it. A ward boss who is a friend makes it pay better, the vice squad comes for it, and gambling is the charge in court.',
  drink: 'It sells drink. A ward boss who is a friend makes it pay better.',
  drugs: 'The vice squad comes for it, and a federal case starts here sooner than anywhere.',
  lending: 'It lends money, and loansharking is the charge in court.',
  building: 'A friend at City Hall can send it contracts.',
  tables: 'A man can leave his wages there.',
  waterfront: 'It lives on the ships.',
  trucks: "It lives on what is in other people's trucks.",
  strikable: 'It takes a gang of men to work it, and men can walk out.',
} as const;
export type Label = keyof typeof LABELS;

// ---------------------------------------------------------------- the sheet

/** The time of year. Months are 0 to 11, and `n` is a share of the take. */
export interface Season { up: number[]; down: number[]; n: number; line: string }
/** Where a racket would be run and by whom, as far as a racket cares. */
export interface Spot { year: number; kind: VenueKind; docks: boolean; wealth: number; powder: boolean }

export interface Sheet<K extends string = string> {
  key: K;
  label: string;
  blurb: string;
  /** The years it can be run, both included. */
  from: number; to: number;
  /** What it is like, as far as anybody else cares. */
  is: Label[];
  /** The unions it needs the goodwill of (data/seats.ts). */
  unions?: string[];
  /** The improvements and the nights that are only for a racket with a use for them (data/houses.ts, data/houses2.ts). */
  uses?: string[];
  /** What a man gets better at by minding one. */
  minds?: Role[];
  /** A boy could be trusted with it. It is what a man's first place runs. */
  starter?: boolean;
  /** Where it can be run from. */
  hosts: VenueKind[];
  /** What a small one looks like, behind an honest shop: what it's called there, and what there is to see. Without it, it can't be kept that small. */
  behind?: [string, string];
  /** It lives off a few people with names (sim/lists): shopkeepers on a round, or the ones who owe. */
  list?: 'round' | 'loans';
  /** Anything else it needs. `powder` is whether the outfit deals in it at all. */
  needs?: (at: Spot) => boolean;
  /** An outfit that kept its stills goes on with it for a while after its years are over (era.ts). */
  stills?: boolean;
  /** Dollars a month at tier 1, before the neighbourhood, the man running it and the heat have their say. */
  income: number;
  /** The money comes in lumps. */
  spiky?: boolean;
  /** It earns clean money, which needs no washing. */
  clean?: boolean;
  /** Attention added a month at tier 1. */
  heat: number;
  /** How it touches the street: more than 0 buys sentiment, less costs it. */
  street: number;
  /** What decent people think of it, when they are asked to stand at a post in it. 0 is neither here nor there. */
  standing: number;
  /** Nobody asks a woman of the neighbourhood to stand in it, except at the front. */
  rough?: boolean;
  /** On a supply line, what is built into it is worth more to every other place there than it is to itself. */
  covers?: boolean;
  /** The sporting crowd comes out for it. */
  sporting?: boolean;
  /** How much more or less each kind of outfit goes in for it, and how much more everybody does. */
  taste?: Partial<Record<OutfitKind, number>>;
  rush?: number;
  /** The time of year. `null` for a trade that is the same all year round. */
  season: Season | null;
  /** Two other ways to work it, besides the usual one. */
  terms: [Term, Term];
  /** What it can become: three things, each built on the one before. */
  steps: [Step, Step, Step];
  /** What the record says of the night its years were over, now and then. `next` is what the place runs now. */
  over?: (at: { place: string; street: string; next?: string }) => string;
}

/** What a kind of trade calls the people it lives off. */
export interface Words { regulars: string; crowd: Record<Crowd, string> }

export type TradeSort = 'counter' | 'goods' | 'paper';
export const WORDS: Record<TradeSort, Words> = {
  counter: { regulars: 'Regulars', crowd: { any: 'Anybody', block: 'The block', sport: 'The sporting crowd', quality: 'The quality' } },
  goods: { regulars: 'Steady buyers', crowd: { any: 'Anybody', block: 'The neighbourhood', sport: 'The trade', quality: 'One big buyer' } },
  paper: { regulars: 'Standing contracts', crowd: { any: 'Anybody', block: 'Small jobs nearby', sport: 'Whoever pays fastest', quality: 'The big contracts' } },
};

// ---------------------------------------------------------------- the racket

export interface Racket<K extends string = string> extends Sheet<K> {}
export abstract class Racket<K extends string = string> {
  abstract readonly sort: TradeSort;
  readonly ladder: Work[];
  constructor(sheet: Sheet<K>) { Object.assign(this, sheet); this.ladder = sheet.steps.map(work); }
  live(year: number): boolean { return year >= this.from && liveIn(this.to, year); }
  /** Whether it could be run there now. */
  suits(at: Spot): boolean { return this.live(at.year) && this.hosts.includes(at.kind) && (!this.needs || this.needs(at)); }
  isA(...labels: Label[]): boolean { return this.is.some((x) => labels.includes(x)); }
  /** Whether there could be a small one behind somebody's shop. */
  hides(year: number): boolean { return !!this.behind && this.live(year); }
  /** How much an outfit of this kind is drawn to it. */
  pull(kind: OutfitKind): number { return (this.income / 300) * (this.taste?.[kind] ?? 1) * (this.rush ?? 1); }
}
/** People who walk in. */
export class Counter<K extends string = string> extends Racket<K> { readonly sort = 'counter'; }
/** Things bought cheap, or not bought, and sold on. */
export class Goods<K extends string = string> extends Racket<K> { readonly sort = 'goods'; }
/** Contracts and signatures. */
export class Paper<K extends string = string> extends Racket<K> { readonly sort = 'paper'; }
