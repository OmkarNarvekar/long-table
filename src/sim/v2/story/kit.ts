// A question: something that the story has asked, and that stays open until it's answered. Will he talk? Which of the two will you lose? It is
// told as a story in chapters (scenes/kit.ts), about somebody who was there already, and its turns are decided by how things stand between the
// two of them on the day. Whatever happens in any other letter with the same person in it counts, because it is remembered.
import type { Stage } from '../../cards/stage';
import type { Cast } from '../../director';
import { NotePart, PersonPart, type AsksPerson } from '../../directors/parts';
import type { Person } from '../../types';
import type { Ctx } from '../../world';
import { free, me } from '../kit';
import { runOf, Story, type StoryDef } from '../scenes/kit';
import { warmth, type Knot, type Nature } from './people';
import type { Theme } from './themes';

/** Why one might be asked now: who it would be about, and what there is to go by. */
export interface Why { who: Person; from?: [Theme | undefined, Theme | undefined]; natures: readonly Nature[]; knot?: Knot; lead: boolean }
export interface Asks {
  key: string; story: Story;
  /** The question, as the page puts it. */
  ask: string;
  /** What the helper on it says: what it goes by, and how it could end. */
  tip: string;
  /** Is it the question to ask about this one? 0: no. */
  suits: (c: Ctx, x: Why) => number;
  /** Anybody and anything else it has to begin with. Undefined: it can't be asked after all. */
  given?: (c: Ctx, x: Why) => Cast | undefined;
  /** How near to an answer each chapter is, from 1 to 4. */
  near: Record<string, 1 | 2 | 3 | 4>;
}
const LAWMEN = ['patrolman', 'sergeant', 'detective', 'captain', 'warden', 'guard', 'agent', 'judge', 'prosecutor', 'priest', 'bishop', 'child'];
/** Whoever it's about: a grown person, who isn't the law or the Church. */
export const somebody = (want: AsksPerson = {}) => new PersonPart({ age: [17, 78], ...want, also: (p, c, so) => !LAWMEN.includes(p.role) && (want.also?.(p, c, so) ?? true) });
export const from = () => new NotePart(() => 'none');
/** How it stands between them on the day, for a door. */
export const stands = (s: Stage, key = 'who', days?: number) => warmth(s.w, s.p(key), days);
/** Was it answered so, earlier in this one? For a door. */
export const did = (s: Stage, what: string) => !!runOf(s.w, s.x.run)?.said.some((x) => x === what || x.startsWith(`${what}:`));
export const about = (x: Why, ...t: Theme[]) => (x.from ?? []).filter((q) => q && t.includes(q)).length;
export const question = (key: string, def: StoryDef & Pick<Asks, 'ask' | 'tip' | 'suits' | 'given' | 'near'>): Asks => {
  const { ask, tip, suits, given, near, ...rest } = def;
  // whoever it's about can die, or be put away for years, and then there is one page about that
  const chapters = rest.chapters.gone ? Object.fromEntries(Object.entries(rest.chapters).map(([k, d]) => [k, k === 'gone' || d.broken ? d : { ...d, broken: 'gone' }])) : rest.chapters;
  return { key, ask, tip, suits, given, near, story: new Story(`v2_q_${key}`, { ...rest, chapters, beside: true, after: (s, e) => (did(s, 'gone') ? undefined : rest.after?.(s, e)) }) };
};
export const ready = (c: Ctx, p: Person | undefined): p is Person => free(c.w, p) && p.id !== me(c.w).id;
