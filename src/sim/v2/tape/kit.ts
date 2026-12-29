// What the microphone is made of. A `Business` is something that has to be said at a table, and every way there is of saying it. An `Idiom` is
// a way of talking about something else, and an `Account` is what he'll swear that it was really about. An `Ear` is a sort of person with
// headphones on. None of the rules name one: they're all rows in `data/`.
import { sayPerson } from '../../directors/parts';
import type { Ctx, Person, World } from '../kit';
import { P } from '../kit';
import type { SaidV2, TapeV2 } from './types';

export interface About { man: number; who?: number; place?: number }
/** `{man}` is whoever is told, `{who}` whoever it's about, `{place}` where. With a dot for the forms that a letter has: {who.he}, {man.his}. */
export function fill(c: Ctx, t: string, x: About): string {
  return t.replace(/\{(man|who|place)(?:\.(\w+))?\}/g, (_a, k: 'man', f: string | undefined, at: number) => {
    let out: string; if ((k as string) === 'place') out = c.w.venues.find((v) => v.id === x.place)?.name ?? 'the garage'; else { const p = P(c.w, x[k]); out = p ? sayPerson(c, p, f ?? '') : 'somebody'; }
    return at === 0 || /[.!?]["']?\s+["']?$|^["']$/.test(t.slice(0, at)) ? out.charAt(0).toUpperCase() + out.slice(1) : out;
  });
}

export interface BusinessDef {
  /** What it is, in the list of tonight's business. */
  name: string; about: string;
  /** Who and where, or nothing if there isn't anybody. `man` has been chosen already. */
  cast?: (c: Ctx, man: Person) => { who?: number; place?: number } | undefined;
  /** How bad it would sound in front of twelve people: 1 to 3. */
  grave: 1 | 2 | 3;
  /** The part of it that somebody will ask him about: an account explains some of these and not others. */
  odd: string;
  plain: string; hand: string;
  /** Idiom by idiom: how it's said, what he'd be asked about it in court, and what happens if the man takes it at its word. */
  side: Record<string, { say: string; asked: string; wrong: string }>;
  /** What comes of it when it's understood. */
  done: string; does?: (c: Ctx, x: About) => void;
}
export class Business {
  constructor(readonly key: string, readonly def: BusinessDef) {}
  /** The words that were used, when it was said that way. */
  says(c: Ctx, how: string, x: About) { const d = this.def; return fill(c, how === 'plain' ? d.plain : how === 'hand' ? d.hand : d.side[how].say, x); }
}
export interface IdiomDef { name: string; accounts: Record<string, { say: string; because: Record<string, string> }> }
export class Idiom {
  constructor(readonly key: string, readonly def: IdiomDef) {}
  account(k: string) { return this.def.accounts[k]; }
}
export interface EarDef {
  /** How somebody would describe a person like that, who had never met one. */
  guess: string; sex?: 'm' | 'f'; age: readonly [number, number];
  /** Small talk that they can't leave alone, with the thing that they were seen to do about it, and what they wrote. */
  minds: Record<string, { sign: string; note: string }>;
  /** What they write beside the rest. */
  notes: Record<string, readonly string[]>;
  /** What they say on the bench. */
  bench: string;
}
export class Ear { constructor(readonly key: string, readonly def: EarDef) {} }

export const tapeOf = (w: World): TapeV2 | undefined => w.v2?.tape;
export const tapeNow = (w: World): TapeV2 => (w.v2!.tape ??= { reel: [] });
/** Is there something open that the clock waits for? */
export const onAir = (w: World): boolean => { const t = tapeOf(w); return !!t && !w.player.auto && (!!t.meeting || !!t.hearing || !!t.pages || (!!t.play && !t.play.end && t.play.next <= w.day)); };
/** Everything that would sound bad, and that can be heard. */
export const loud = (reel: readonly SaidV2[]) => reel.filter((s) => s.how !== 'hand');
