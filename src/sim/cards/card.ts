// A card: one letter, all in one place. Who is in it, what has to be true, what it says, the answers, what each does, and how it ends.
//
// A family of letters extends `Card` with what they share (cards/family/card.ts), and a letter says only where it differs. A letter
// that is odd in one way extends its family and overrides the one step that is odd.
import { anew } from '../again';
import { ears } from '../ears';
import { director, fact, type Cast, type Fact, type Part } from '../director';
import { dollars } from '../directors/parts';
import { Letter } from '../directors/letter';
import type { DecisionOption, Delegation, World } from '../types';
import type { Formula } from './formula';
import { fmtMonth } from '../calendar';
import type { Ctx } from '../world';
import type { Does } from './results';
import { linesOf, openLines, speak, type Say } from './say';
import { Stage, type When } from './stage';

/** One way that an answer can go. */
export interface Outcome {
  when?: When;
  /** How likely, 0 to 1. Without it, it is certain. */
  odds?: number | ((s: Stage) => number);
  /** Which of the formula's ways this is. Without it, an outcome is whatever its answer is. */
  is?: string;
  does?: readonly Does[];
  /** What the player reads. */
  ends?: Say;
  /** An ending that is worked out as it is done, last of all, instead of `ends`. */
  tells?: (s: Stage) => string | void;
}
export interface Answer extends Outcome {
  say: Say;
  hint?: Say;
  /** Only offered when this is so. */
  if?: When;
  /** A sum (the name of the part), or a share of it: ['cost', 5] is a fifth. It is closed to a player who hasn't got it, and paid when it is chosen. */
  cost?: string | readonly [string, number];
  /** What the ledger says that sum was for. Without it, the ledger says nothing. */
  booked?: string;
  /** Why it can't be chosen today, for a reason that isn't money. It is still shown. `true` gives no reason. */
  shut?: (s: Stage) => string | true | undefined;
  /** The ways that it can go, in order: the first that is so, and that the dice allow, is the one. The last must be certain. What the answer
   *  itself `does` is done first, whichever it is. Without this, the answer is its own only outcome. */
  goes?: readonly Outcome[];
}
export interface CardDef {
  /** What kind of story it is (formula.ts): who has to be in it, and who remembers what. */
  formula?: Formula;
  cast?: Record<string, Part>;
  /** Facts about the player that have to be so. */
  needs?: readonly string[];
  title: Say;
  words: Say;
  answers: Record<string, Answer>;
  /** What the autopilot answers. Without it, the last answer that is open, which is the careful one. */
  auto?: string | ((s: Stage) => string);
  /** What is said when somebody in it has gone by the time that it is answered. */
  gone?: string;
  /** It may have been settled some other way before it is answered. Then nothing is done and nothing is paid, and this is all that is said. */
  settled?: (s: Stage) => { said?: string } | undefined;
  /** false: it isn't headed with the month. */
  dated?: boolean;
  stamp?: string;
  /** Its picture, which may go by who or what is in it. */
  art?: string | ((s: Stage) => string);
  /** How it feels to read, and how loud it is, from 0.1 (a joke at the table) to 0.9 (somebody could die). The Director goes by both when it chooses. */
  mood?: Mood; size?: number;
  /** The most days it can wait for a quiet morning. null: it is news, and is told at once. */
  waits?: number | null;
  /** For the ones that are told when there is room: how likely, against the others, and how many months before it comes round again. */
  weight?: number | ((s: Stage) => number);
  every?: number;
  /** It can wait as a rule, but not when this is so. */
  urgent?: (x: Cast) => boolean;
  /** Which part of the business it belongs to, for when that has been handed over, and what is said for him then. */
  domain?: keyof Delegation;
  choice?: (s: Stage) => string | undefined;
  /** For whoever is left when there is no player; it finds him overseas; an evening, which he may have said how he likes; it writes itself up. */
  /** The post: read and put away. It doesn't count in how the story is paced (director/scene.ts). */
  post?: boolean;
  anybody?: boolean; overseas?: boolean; evening?: boolean; ownPaper?: boolean;
}

/** How a scene feels, and what that is to the Director: from -1, grief, to 1, a joke. */
const MOODS = { light: 0.8, warm: 0.5, plain: 0.1, tense: -0.4, dark: -0.9 };
export type Mood = keyof typeof MOODS;

export class Card extends Letter {
  /** The usual, for a family of cards to change. */
  protected get stamp(): string { return this.def.stamp ?? 'A MATTER'; }
  protected get art(): NonNullable<CardDef['art']> { return this.def.art ?? 'paper'; }
  protected get wait(): number { return 30; }
  readonly parts: Record<string, Part>;
  readonly needs: readonly Fact[];
  constructor(id: string, readonly def: CardDef) { super(id); this.parts = { ...def.cast, ...def.formula?.parts }; this.needs = (def.needs ?? []).map(fact); }

  get waits() { return this.def.waits === null ? undefined : this.def.waits ?? this.wait; }
  get tone() { return MOODS[this.def.mood ?? (this.waits === undefined ? 'tense' : 'plain')]; }
  get size() { return this.def.size ?? super.size; }
  get like() { const { formula } = this.def; return [this.stamp, ...(formula && Object.keys(formula.ways).length ? [formula.name] : [])]; }
  get post() { return !!this.def.post; }
  get domain() { return this.def.domain; }
  get anybody() { return !!this.def.anybody; }
  get overseas() { return !!this.def.overseas; }
  get evening() { return !!this.def.evening; }
  get ownPaper() { return !!this.def.ownPaper; }
  urgent(x: Cast) { return !!this.def.urgent?.(x); }
  choice(c: Ctx, x: Cast) { return this.def.choice?.(this.stage(c, x)) ?? super.choice(c, x); }
  stage(c: Ctx, x: Cast): Stage { return new Stage(c, x, this.parts); }
  /** How likely it is this month, against the others. */
  weight(c: Ctx): number { const n = this.def.weight ?? 1; return typeof n === 'number' ? n : n(this.stage(c, {})); }

  // ---------------------------------------------------------------- the cast

  /** Whoever brought it says who it is about. The rest of the parts are filled here, and it is stamped. */
  ready(c: Ctx, given: Cast): Cast {
    const x: Cast = { ...given };
    for (const [k, part] of Object.entries(this.parts)) if (x[k] === undefined) { const one = director.office.late(c, part, x, this.parts); if (one !== undefined) x[k] = one; }
    return this.looks(c, { ...x, me: x.me ?? c.w.player.charId });
  }
  /** Its stamp and its picture, which go with it to the desk. */
  protected looks(c: Ctx, x: Cast): Cast { const { art } = this; return { ...x, art: typeof art === 'function' ? art(this.stage(c, x)) : art, stamp: this.stamp }; }
  protected missing(w: World, x: Cast) { return [...this.needs.filter((f) => !f.holds(w)).map((f) => f.name), ...Object.entries(this.parts).filter(([k, p]) => !p.optional && x[k] === undefined).map(([k]) => `somebody for "${k}"`)]; }

  /** Nothing goes out with a hole in it, news or not. */
  open(c: Ctx, x: Cast): boolean {
    const no = Object.entries(this.parts).filter(([k, p]) => !p.optional && x[k] === undefined).map(([k]) => `somebody for "${k}"`);
    if (no.length) { ears.refused?.(c.w, this.id, no); return false; }
    return super.open(c, x);
  }

  // ---------------------------------------------------------------- the words

  /** Which of a list of lines could be told now. */
  protected lines(s: Stage, say: Say): string[] { return openLines(s, say); }
  title(c: Ctx, x: Cast) { const s = this.stage(c, x), all = this.lines(s, this.def.title); return speak(s, all.length > 1 ? anew(c, `t:${this.id}`, all) : all[0]); }
  text(c: Ctx, x: Cast) {
    const s = this.stage(c, x), all = this.lines(s, this.def.words);
    return `${this.date(c)}${speak(s, all.length < 2 ? all[0] : x.v !== undefined ? all[Number(x.v) % all.length] : anew(c, `w:${this.id}`, all))}`;
  }
  protected date(c: Ctx) { return this.def.dated === false ? '' : `${fmtMonth(c.w.day)}. `; }

  /** With nobody playing it is still cast, because an answer may turn on any of it. */
  alone(c: Ctx, x: Cast) { super.alone(c, this.ready(c, x)); }

  // ---------------------------------------------------------------- the answers

  /** The answers there are. A card with one for each of several people overrides this. */
  answers(_s: Stage): Record<string, Answer> { return this.def.answers; }
  options(c: Ctx, x: Cast): DecisionOption[] {
    const s = this.stage(c, x);
    return Object.entries(this.answers(s)).filter(([, a]) => s.holds(a.if)).map(([key, a]) => {
      const cost = this.costs(s, a), short = cost > 0 && cost > s.you.wealth, shut = a.shut?.(s), hint = a.hint === undefined ? undefined : this.lines(s, a.hint)[0];
      return { key, label: speak(s, this.lines(s, a.say)[0]), ...(hint ? { hint: speak(s, hint) } : {}), ...(shut ? { ...(shut === true ? {} : { req: shut }), off: true } : short ? { req: dollars(cost), off: true } : {}) };
    });
  }
  private costs(s: Stage, a: Answer): number { return a.cost === undefined ? 0 : typeof a.cost === 'string' ? s.n(a.cost) : s.n(a.cost[0]) / a.cost[1]; }
  auto(c: Ctx, x: Cast) {
    const s = this.stage(c, x), { auto } = this.def, open = () => this.options(c, x).filter((o) => !o.off).map((o) => o.key);
    return typeof auto === 'function' ? auto(s) : auto ?? open().pop();
  }
  resolve(c: Ctx, x: Cast, key: string): string | void {
    // a letter written to the head of the house before this one belongs to him, not to his heir
    if (x.me !== undefined && Number(x.me) !== c.w.player.charId) return 'It was a matter for the one who had the house before you, and it went with them.';
    // one that was on the desk before it was a card has only what it was brought with
    if (Object.entries(this.parts).some(([k, p]) => !p.optional && x[k] === undefined)) x = { ...this.ready(c, x), ...x };
    const s = this.stage(c, x), a = this.answers(s)[key], read = !c.w.player.auto;
    const settled = this.def.settled?.(s);
    if (settled) return settled.said;
    if (!a || Object.entries(this.parts).some(([k, p]) => !p.optional && x[k] !== undefined && x[k] !== '' && !s.there(k)) || this.def.formula?.still(s) === false) return this.def.gone;
    const cost = this.costs(s, a);
    if (cost > 0) {
      s.you.wealth = Math.max(0, s.you.wealth - cost);
      if (a.booked) (c.w.ledger ??= []).push({ day: c.w.day, line: speak(s, a.booked), amount: -Math.round(cost) });
    }
    const run = (does: readonly Does[] = []) => { for (const d of does) if (typeof d === 'function') d(s); else d.run(s); };
    if (a.goes) run(a.does);
    const o = this.decide(s, key, a);
    const way = o.is ?? a.is;
    if (way && this.def.formula) run(this.def.formula.after(way, [...(a.does ?? []), ...(o.does ?? [])]));
    run(o.does);
    const tells = o.tells ?? a.tells;
    if (tells) { const said = tells(s); return read ? said || undefined : undefined; }
    // on the autopilot there is nobody to read it (an answer may be to let it have the wheel, and that one is read)
    const all = o.ends === undefined || !read ? [] : this.lines(s, o.ends);
    return all.length ? speak(s, all.length > 1 ? anew(c, `e:${this.id}:${key}`, all) : all[0]) : undefined;
  }
  /** Which way it goes. */
  protected decide(s: Stage, _key: string, a: Answer): Outcome {
    return (a.goes ?? [a]).find((o) => s.holds(o.when) && (o.odds === undefined || s.rng.chance(typeof o.odds === 'number' ? o.odds : o.odds(s)))) ?? {};
  }

  // ---------------------------------------------------------------- for the checks

  still(c: Ctx, x: Cast) { return this.def.formula?.still(this.stage(c, x)) !== false && this.needs.every((f) => f.holds(c.w)) && Object.entries(this.parts).every(([k, p]) => x[k] === undefined || x[k] === '' || p.holds(c, x[k], x)); }
  /** Everything it could say with this cast, and where. */
  everything(c: Ctx, x: Cast): { at: string; line: string; text: string }[] {
    const s = this.stage(c, x), out: { at: string; line: string; text: string }[] = [], put = (at: string, say?: Say) => { if (say !== undefined) for (const l of openLines(s, say)) out.push({ at, line: l, text: speak(s, l) }); };
    put('title', this.def.title); put('words', this.def.words);
    for (const [key, a] of Object.entries(this.answers(s))) if (s.holds(a.if)) {
      put(`${key} answer`, a.say); put(`${key} hint`, a.hint); if (a.booked) put(`${key} ledger`, a.booked);
      for (const [i, o] of (a.goes ?? [a]).entries()) if (s.holds(o.when)) put(`${key} ending ${i + 1}`, o.ends);
    }
    return out;
  }
  /** Every line on it, as it is written. */
  written(): { at: string; line: string; when: When | undefined }[] {
    const out: { at: string; line: string; when: When | undefined }[] = [], put = (at: string, say?: Say) => { for (const l of say === undefined ? [] : linesOf(say)) out.push({ at, line: typeof l === 'string' ? l : l[1], when: typeof l === 'string' ? undefined : l[0] }); };
    put('title', this.def.title); put('words', this.def.words);
    for (const [key, a] of Object.entries(this.def.answers)) { put(`${key} answer`, a.say); put(`${key} hint`, a.hint); if (a.booked) put(`${key} ledger`, a.booked); for (const [i, o] of (a.goes ?? [a]).entries()) put(`${key} ending ${i + 1}`, o.ends); }
    return out;
  }
}
export { Stage, type When };
