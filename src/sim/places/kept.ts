// A place with a front and a back: something honest that people walk in for, and something else behind the door. `Kept` is what is true of any
// of them, whoever it belongs to. The front hides the back, the back changes who comes to the front, and the police don't go home after one
// door. An outfit's place with a shop put in front of it is one kind (front.ts), and an honest shop with something behind it is the other
// (v2/honest/back.ts). It goes by what a racket and a shop say about themselves, and never by their names.
import { RACKETS } from '../data/rackets';
import type { Shop } from '../data/shops';
import type { Person, RacketKind, World } from '../types';
import type { Ctx } from '../world';

/** One cause, and what it is worth. The page shows them all, and `tip` is what opens when somebody asks. */
export interface Reason { t: string; n: number; tip: string }
const lim = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));
const YEAR = 365;

/** Raids that the licence can stand, and how long one is remembered at City Hall. */
export const LICENCE = { hits: 3, years: 6 };
/** What one raid takes from the front: a share of the people who buy there, and what is said about it. */
export const RAID = { custom: 0.4, name: 14 };
/** The most that a front can hide. */
const MOST = 0.45;

export abstract class Kept {
  constructor(readonly w: World) {}
  /** What it is called in a letter's cast, so that the letter can find it again. */
  abstract readonly ref: string;
  abstract readonly place: string;
  abstract readonly hood: number;
  abstract readonly shop: Shop;
  abstract readonly racket: RacketKind | undefined;
  /** Whoever stands behind the counter. */
  abstract readonly keeper: Person | undefined;
  /** How full the front is, 0 to 1, and what people say about it, 0 to 100. */
  abstract readonly full: number;
  abstract readonly name: number;
  abstract readonly hits: number[];
  /** Is it open, and is something going on behind it? */
  abstract readonly open: boolean;

  /** The front is what he lives by, and not only something to stand behind. */
  readonly own: boolean = false;

  /** Fewer people buy there, and they say less for it. */
  abstract hurt(custom: number, name: number): void;
  /** Nothing goes on in the back for this long. */
  abstract rest(days: number): void;
  /** Somebody else is behind the counter from now on. */
  abstract anew(c: Ctx): void;
  /** The licence has gone, and the front with it. */
  abstract lose(c: Ctx): void;
  /** Something was said or done over it that would look bad written down, and somebody knows. */
  crossed(_t: string, _knows?: number): void {}

  /** The raids that City Hall still counts. */
  get marks(): number { return this.hits.filter((d) => this.w.day - d < LICENCE.years * YEAR).length; }
  get left(): number { return Math.max(0, LICENCE.hits - this.marks); }

  /** How much of what goes on in the back a front like this one hides: shares of the attention that it would have drawn. */
  cover(): Reason[] {
    if (!this.open) return [];
    const r = this.racket && RACKETS[this.racket];
    return [
      { t: 'People going in and out all day', n: 0.28 * this.full, tip: 'Nobody counts who goes into a busy shop. An empty one with nine men in the back is what a policeman notices.' },
      { t: 'What people say about the shop', n: (this.name - 35) / 100 * 0.24, tip: 'If the street swears by it, nobody wants to believe anything else about it.' },
      ...(r?.rough ? [{ t: 'The men who come for the back', n: -0.09, tip: 'They don\'t look as if they came for what is in the window, and they never carry anything out.' }] : []),
      ...(this.marks ? [{ t: this.marks === 1 ? 'The police have been before' : 'The police know the way', n: -0.07 * this.marks, tip: `A raid is remembered for ${LICENCE.years} years.` }] : []),
    ].filter((x) => Math.abs(x.n) >= 0.005);
  }
  /** What is left of the attention, for a sum: 1 is all of it. */
  get shows(): number { return 1 - lim(this.cover().reduce((n, x) => n + x.n, 0), -0.25, MOST); }

  /** What the back does to the front: shares of the people who could buy there. */
  brings(): Reason[] {
    const r = this.racket && RACKETS[this.racket], last = this.hits.length ? (this.w.day - this.hits[this.hits.length - 1]) / 30.44 : 99;
    const out: Reason[] = [];
    if (r && this.open) {
      if (r.standing < 0) out.push({ t: `What people have heard about the back`, n: Math.max(-0.2, r.standing * 0.055), tip: 'Decent people don\'t like to stand in line in front of that. Some of them have begun to walk to the next street.' });
      else if (r.sort === 'counter') out.push({ t: 'Men who come for the back, and buy something', n: 0.035 + r.standing * 0.015, tip: 'They have to come out with something in their hands, so they buy whatever is nearest to the door.' });
    }
    if (last < 18) out.push({ t: 'The night that the police came', n: -0.16 * (1 - last / 18), tip: 'Everybody was at the window. It takes about a year and a half before they stop saying so.' });
    return out;
  }

  /** They came through the front, because that is where the door is. What it does is the same for everybody; how it is told is the letter's. */
  raid(c: Ctx): 'marked' | 'lost' {
    this.hits.push(this.w.day); if (this.hits.length > 8) this.hits.shift();
    if (this.left === 0) { this.lose(c); return 'lost'; }
    this.hurt(RAID.custom, RAID.name); return 'marked';
  }
  /** City Hall can be made to forget the last one. */
  forget() { this.hits.pop(); }
}

/** Whoever has places like that registers how to find the player's own. */
type Finder = (w: World) => Kept[];
const FINDERS: Finder[] = [];
export const findKept = (f: Finder) => { if (!FINDERS.includes(f)) FINDERS.push(f); };
/** Every place of the player's with a front and a back. */
export const allKept = (w: World): Kept[] => FINDERS.flatMap((f) => f(w));
export const keptAt = (w: World, ref: string | number | undefined): Kept | undefined => allKept(w).find((k) => k.ref === ref);
