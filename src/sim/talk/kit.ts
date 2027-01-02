// Dealing with one person: the kit it is written with. Five lists live here, and anything in the game may add to them:
// what people want (WANTS), what may be promised (WORDS), what may be asked of a man (ASKS), what may be said across a
// table (TOPICS) and what he brings up himself (MATTERS); besides where two people can sit down (PLACES), and how
// different men talk (BANKS). The engine is in sitdown.ts, asks.ts, wants.ts and word.ts. This file imports nothing that
// imports it back, so a system can register its own at load and never get into a circle.
//
// `me` is always the player's own character and `x` the other person, who may be anybody: a man of the house, a boss, a
// captain of police, a widow. Everything that builds a list or a label is pure (no dice, no changes): it is built more
// than once. Only `run`, `yes`, `no`, `open` and the hooks on a word may change the world.
import type { Person, Talk, TalkMatter, TalkMove, TalkTone, Want, Word, World } from '../types';
import { isAlive, type Ctx } from '../world';
import { tidy } from '../prose';

// ---------------------------------------------------------------- reasons

/** One reason for or against, as it stands on the sheet: "He is your man", +20. */
export interface Note { n: number; text: string; /** The player cannot see this one unless he knows the man well. */ hide?: boolean; /** A word of explanation, for a hover helper. */ tip?: string }

// ---------------------------------------------------------------- wants

export type Seed = Partial<Omit<Want, 'kind' | 'since'>>;
/** Something the player could really do about it, besides asking whoever could give it. `run` does it and returns what happened. */
export interface WantWay { key: string; label: string; hint?: string; hours?: number; cost?: number; block?: string; subs?: TalkMove[]; /** How near it brings the thing: 0 not at all by itself, 1 a little, 2 it opens the road, 3 it gets it (the default). */ reach?: 0 | 1 | 2 | 3; run: (c: Ctx, me: Person, x: Person, want: Want, sub?: string) => string }
export interface WantDef {
  kind: string;
  /** Could he be after this today? The particulars, or undefined. No dice: use `luck` below, which is the same all year. */
  gen: (w: World, x: Person, me: Person) => Seed | undefined;
  /** How likely against the other things he could want (default 1). */
  weight?: (w: World, x: Person, seed: Seed) => number;
  /** It has come to him, however it came. */
  met: (w: World, x: Person, want: Want) => boolean;
  /** He cannot have it any more, or has stopped caring. */
  gone?: (w: World, x: Person, want: Want) => boolean;
  /** Finishes "He wants ...": "to be made", "a crew of his own". */
  what: (w: World, x: Person, want: Want) => string;
  /** The sentence on his page. */
  line: (w: World, x: Person, want: Want) => string;
  /** The key of the lines he says it with (see lines.ts), and what goes into them. Default `want_<kind>`. */
  says?: (w: World, x: Person, want: Want) => { key: string; vars?: Vars };
  /** Whose it is to give: the boss for a button, the other man for a quarrel let go. The player can go and ask them. */
  givers?: (w: World, x: Person, want: Want) => (number | undefined)[];
  /** Why that one cannot give it today. */
  bar?: (w: World, giver: Person, x: Person, want: Want) => string | undefined;
  /** What the player would be doing: "Make him", "Give him the bakery". Only shown when the player is one of the givers. */
  giveLabel?: (w: World, x: Person, want: Want) => string;
  /** The giver gives it, whoever he is. Do it, and say what happened. */
  give?: (c: Ctx, giver: Person, x: Person, want: Want) => string;
  /** What it costs a giver to be asked for it, on the scale of an ask: 10 a small thing, 60 his neck (default 28). */
  size?: number;
  /** The same, when it depends on the particulars. */
  weighs?: (w: World, x: Person, want: Want) => number;
  /** Something that would do it and is done elsewhere in the game: how near that is, and where to go. */
  how?: (w: World, me: Person, x: Person, want: Want) => { n: 1 | 2 | 3; text: string } | undefined;
  /** For the book of favours when the player brought it about: "got him made". */
  did?: (w: World, x: Person, want: Want) => string;
  /** Other things the player could do about it. */
  ways?: (w: World, me: Person, x: Person, want: Want) => WantWay[];
  /** May the player give his word on it, and by when (days)? False: it is not his to promise. Default 360. */
  word?: (w: World, me: Person, x: Person, want: Want) => number | false;
  /** Nobody but the player can have brought it about, so it counts as his doing without asking how. */
  only?: boolean;
  /** He would not own up to it to the player (a captain who wants the player's own chair). */
  hidden?: (w: World, x: Person, want: Want, me: Person) => boolean;
}
export const WANTS: Record<string, WantDef> = {};
export function registerWants(list: WantDef[]) { for (const d of list) WANTS[d.kind] = d; }

// ---------------------------------------------------------------- a man's word

export interface WordDef {
  what: string;
  /** Finishes "You gave him your word" or "He gave you his word": "to see him made", "to leave Sal Moretti alone". */
  text: (w: World, x: Word) => string;
  /** Has it been done? Looked at every month and on the day. Leave out for a word that is only broken by an act: then the day passing keeps it. */
  kept?: (w: World, x: Word) => boolean;
  /** It has been broken already, before the day. */
  broken?: (w: World, x: Word) => boolean;
  /** Nobody can be held to it now (he is dead, or inside). A death on either side is looked after already. */
  void?: (w: World, x: Word) => boolean;
  /** When its day comes and nothing has called on it, nobody is the better or the worse for it: a promise to stand behind him when a seat opens, and none did. */
  lapses?: boolean;
  /** Besides the memory every word leaves. */
  onKept?: (c: Ctx, x: Word) => void;
  onBroken?: (c: Ctx, x: Word) => void;
  /** How much it counts, 1 to 3 (default 2). */
  size?: number;
}
export const WORDS: Record<string, WordDef> = {};
export function registerWords(list: WordDef[]) { for (const d of list) WORDS[d.what] = d; }

// ---------------------------------------------------------------- asks

export interface AskDef {
  key: string;
  /** Finishes "Ask him to ...", with a capital: "Stand behind you when a seat opens". */
  label: (w: World, me: Person, x: Person) => string;
  /** The same once it is known who or what it is about: "leave Sal Moretti alone". Left out: the label, and the name after it. */
  asked?: (w: World, me: Person, x: Person, sub: string) => string;
  hint?: (w: World, me: Person, x: Person) => string | undefined;
  /** Is this something to ask of him at all? */
  fits: (w: World, me: Person, x: Person) => boolean;
  /** Why it cannot be asked today. */
  block?: (w: World, me: Person, x: Person, sub?: string) => string | undefined;
  /** The names or the places it can be about. When this is given and comes back empty, it is not offered. */
  subs?: (w: World, me: Person, x: Person) => TalkMove[];
  /** How much is being asked: 10 a small thing, 30 a real one, 60 his neck. */
  size: (w: World, me: Person, x: Person, sub?: string) => number;
  /** Its own reasons, for and against, besides the ones every ask has (see asks.ts). */
  notes?: (w: World, me: Person, x: Person, sub?: string) => Note[];
  /** What a fair envelope would be. Undefined: money does not come into it. */
  cash?: (w: World, me: Person, x: Person, sub?: string) => number | undefined;
  /** Not in front of other people. */
  private?: boolean;
  /** He says yes: do it, and say what comes of it. */
  yes: (c: Ctx, me: Person, x: Person, sub?: string) => string;
  /** He says no, beyond the ordinary (which costs nothing but the asking). */
  no?: (c: Ctx, me: Person, x: Person, sub?: string) => string | void;
  /** Days before he will hear the same thing again (default 120). */
  again?: number;
  /** His own words for this one, when the ordinary yes and no would not do: the front of the key in lines.ts ("work": work_yes, work_no). */
  voice?: string;
  /** What those lines can name. */
  names?: (w: World, me: Person, x: Person) => Record<string, string>;
}
export const ASKS: AskDef[] = [];
export function registerAsks(list: AskDef[]) { for (const d of list) { const i = ASKS.findIndex((y) => y.key === d.key); if (i >= 0) ASKS[i] = d; else ASKS.push(d); } }

// ---------------------------------------------------------------- the sit-down

/** Something the player can say. */
export interface TopicDef {
  key: string;
  tone: TalkTone;
  /** How much it belongs here now: 0 is not offered. The likeliest few are shown, and never more than two of a tone. */
  weight: (w: World, me: Person, x: Person, t: Talk) => number;
  label: (w: World, me: Person, x: Person, t: Talk) => string;
  hint?: (w: World, me: Person, x: Person, t: Talk) => string | undefined;
  /** Shown, and closed, with the reason. */
  req?: (w: World, me: Person, x: Person, t: Talk) => string | undefined;
  subs?: (w: World, me: Person, x: Person, t: Talk) => TalkMove[];
  /** How it goes down on the page, when "You" and the label will not do: "You ask him about Sal Moretti." */
  said?: (w: World, me: Person, x: Person, t: Talk, sub?: string) => string;
  /** May be said more than once in a sitting. */
  again?: boolean;
  run: (c: Ctx, me: Person, x: Person, t: Talk, sub?: string) => void;
}
export const TOPICS: TopicDef[] = [];
export function registerTopics(list: TopicDef[]) { TOPICS.push(...list); }

/** Something he puts to the player. It waits for an answer. */
export interface MatterDef {
  k: string;
  /** How long before the same man brings the same thing up again, in days. */
  rest?: number;
  /** How much it is on his mind: 0 is not at all, 1 an ordinary thing, 5 what he came for. */
  weight: (w: World, me: Person, x: Person, t: Talk) => number;
  /** He says it. Return the particulars the answers will need. */
  open: (c: Ctx, me: Person, x: Person, t: Talk) => Omit<TalkMatter, 'k'> | void;
  answers: (w: World, me: Person, x: Person, t: Talk, m: TalkMatter) => TalkMove[];
  run: (c: Ctx, me: Person, x: Person, t: Talk, m: TalkMatter, key: string) => void;
}
export const MATTERS: Record<string, MatterDef> = {};
export function registerMatters(list: MatterDef[]) { for (const d of list) MATTERS[d.k] = d; }

export interface PlaceDef {
  key: string;
  /** "Dinner at Scalzi's" */
  label: (w: World, me: Person, x: Person) => string;
  hint: (w: World, me: Person, x: Person) => string;
  /** For the heading, small: "Scalzi's, the back booth". */
  at: (w: World, me: Person, x: Person) => string;
  fits: (w: World, me: Person, x: Person) => boolean;
  block?: (w: World, me: Person, x: Person) => string | undefined;
  hours: number;
  cost?: (w: World, me: Person, x: Person) => number;
  /** How many things there is time to say. */
  turns: number;
  /** Nobody else can hear. */
  private?: boolean;
  /** A room full of people, where two of them talking is nothing to remark on (see gather/). */
  crowd?: boolean;
  /** How he takes to it, from -2 (he hates it) to 2 (it is his place). */
  taste?: (w: World, x: Person) => number;
  /** What it does to his guard and his temper before a word is said. */
  guard?: number; temper?: number;
  /** The first line in the room. */
  scene: (c: Ctx, me: Person, x: Person) => string;
  /** Things that happen in it while you talk. */
  room?: (w: World, me: Person, x: Person) => readonly string[];
}
export const PLACES: Record<string, PlaceDef> = {};
export function registerPlaces(list: PlaceDef[]) { for (const d of list) PLACES[d.key] = d; }

// ---------------------------------------------------------------- how he talks

export type Vars = Record<string, string | number | undefined>;
/** Lines by what is being said: { open_warm: ['...', '...'] }. `{me}` is the player's first name; the rest come from the caller. */
export type Bank = Record<string, readonly string[]>;
export const BANKS: Record<string, Bank> = {};
export type VoiceRule = (w: World, x: Person) => string | undefined;
export const VOICE_RULES: VoiceRule[] = [];
/** Lines for a way of talking. `rule` says who talks like that; later rules are asked first. A line that a voice does not have is looked for under `plain`. */
export function registerVoice(voice: string, bank: Bank, rule?: VoiceRule) {
  const b = (BANKS[voice] ??= {});
  for (const k in bank) b[k] = [...(b[k] ?? []), ...bank[k]];
  if (rule) VOICE_RULES.unshift(rule);
}

// ---------------------------------------------------------------- who the player deals with

/** People whose wants are kept up and who may come to the player, besides his outfit, his house, his friends and his rivals. */
export const CIRCLE: ((w: World, me: Person) => (number | undefined)[])[] = [];
export function registerCircle(f: (w: World, me: Person) => (number | undefined)[]) { CIRCLE.push(f); }

// ---------------------------------------------------------------- small tools

/** The same number all year for the same people and the same question, from 0 to 1: a roll that can be looked at twice. */
export function luck(w: World, x: Person, salt: string, per = 365): number {
  let h = (w.seed ^ Math.imul(x.id, 0x9e3779b1) ^ Math.imul(Math.floor(w.day / per) + 1, 0x85ebca6b)) >>> 0;
  for (let i = 0; i < salt.length; i++) h = Math.imul(h ^ salt.charCodeAt(i), 0x01000193) >>> 0;
  h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d) >>> 0; h ^= h >>> 12;
  return (h >>> 0) / 4294967296;
}
export const lim = (v: number, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, v));
export const meOf = (w: World): Person | undefined => { const p = w.people[w.player.charId]; return isAlive(p) ? p : undefined; };

/** He says it. */
export function hear(t: Talk, text: string) { if (text) t.lines.push({ by: 'him', text: tidy(text) }); }
/** The player said it (the label of the move, as he would say it). */
export function spoke(t: Talk, text: string) { if (text) t.lines.push({ by: 'you', text: tidy(text) }); }
/** It happened in the room. */
export function room(t: Talk, text: string) { if (text) t.lines.push({ by: 'room', text: tidy(text) }); }
/** Something the player will come away with. It is listed when he gets up. */
export function got(t: Talk, text: string) { const s = tidy(text); if (!t.got.includes(s)) t.got.push(s); }
/** How it is going: his guard, his temper, and how much he is enjoying it. */
export function shift(t: Talk, guard: number, temper = 0, warm = 0) {
  t.guard = lim(t.guard + guard); t.temper = lim(t.temper + temper); t.warm = lim(t.warm + warm, -60, 100);
}

export interface OpenTalk {
  /** Where (a key of PLACES). Left out: wherever suits the two of them. */
  place?: string;
  /** He asked for it, so he opens with what he came for. */
  came?: boolean;
  /** What he puts to the player first. */
  matter?: TalkMatter;
  /** It costs no hours and no money: it has been paid for already, or it is happening anyway. */
  free?: boolean;
}
/** Bound at startup (see sitdown.ts), so that anybody may open a sit-down without importing the engine. */
export const talkHooks: { open?: (c: Ctx, who: number, o: OpenTalk) => string | undefined } = {};
/** Open a sit-down with somebody, from a letter or a button. Returns why not, if it cannot be. */
export function openTalk(c: Ctx, who: number, o: OpenTalk = {}): string | undefined { return talkHooks.open ? talkHooks.open(c, who, o) : 'Not now.'; }
