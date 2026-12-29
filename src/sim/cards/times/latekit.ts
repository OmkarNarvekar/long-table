// The later years: the parts, words and facts that only these letters need.
import { addFacts, Fact } from '../../director';
import { PersonPart, type AsksPerson } from '../../directors/parts';
import { alive, bossOf, crew, kids, sib, year } from '../../stories/kit';
import { numberWord } from '../../text';
import type { Person } from '../../types';
import { age, isAlive, isInside, P, type Ctx } from '../../world';
import { addWords } from '../say';
import type { Stage } from '../stage';

const me = ({ w }: Ctx) => w.people[w.player.charId];

/** Told only in its own years. */
export const inYears = (from: number, to: number, weight = 2) => (s: Stage) => (year(s.w) >= from && year(s.w) <= to ? weight : 0);

/** A child of his, or of a brother or sister of his, one as likely as another. */
export class OwnOrNephew extends PersonPart {
  constructor(want: AsksPerson = {}) { super(want); }
  protected pool(c: Ctx) { const p = me(c); return [...kids(c.w, p), ...sib(c.w, p).flatMap((s) => kids(c.w, s))]; }
  protected weigh() { return 1; }
}
/** His mother, or if not she, his father, if old enough. */
export class OldParent extends PersonPart {
  constructor(want: AsksPerson = {}) { super({ anywhere: true, ...want }); }
  protected pool(c: Ctx): Iterable<Person> { const p = me(c); return [P(c.w, p.mother), P(c.w, p.father)].filter((q): q is Person => !!q); }
  protected weigh() { return 1; }
  fits(c: Ctx, so: Record<string, number | string>) { return super.fits(c, so).slice(0, 1); }
}
/** His boss, or he himself if he is the boss. The casting office counts the player as taken, so it can't be a part that only one has. */
export class BossOrYou extends PersonPart {
  readonly sole = false;
  constructor() { super({ you: true, sex: 'm', age: [0, 120], anywhere: true }); }
  protected pool(c: Ctx): Iterable<Person> { const p = me(c), b = bossOf(c.w, p) ?? (p.rank === 'boss' ? p : undefined); return b ? [b] : []; }
}
/** His boss, or if there is none over him, one of his capos. */
export class BossOrCapo extends PersonPart {
  constructor() { super({ sex: 'm', age: [0, 120], anywhere: true }); }
  protected pool(c: Ctx): Iterable<Person> { const p = me(c), b = bossOf(c.w, p) ?? crew(c.w, p, (q) => ['capo', 'underboss'].includes(q.rank))[0]; return b ? [b] : []; }
}

addFacts(
  new Fact('an old killing', ({ w, p }) => p.kills > 0 && age(w, p) >= 55),
  new Fact('a grandchild', ({ w, p }) => alive(w, p.children).some((q) => kids(w, q).length > 0)),
);

const grandchildren = (s: Stage) => kids(s.w, s.you).some((q) => kids(s.w, q).length);
const kid = (s: Stage) => s.p('kid')!;
/** How old he was in a year gone by. */
const then = (s: Stage, y: number) => y - (year(s.w) - Math.floor(age(s.w, s.you)));
export const motherAbout = (s: Stage) => { const m = P(s.w, kid(s).mother); return m && m !== s.you && isAlive(m) && !isInside(s.w, m) ? m : undefined; };

addWords({
  marchhome: (s) => ['Christmas', 'Easter'][kid(s).id % 2],
  heroingrave: (s) => ['St. Anthony\'s', 'the cemetery on the hill'][kid(s).id % 2],
  oldbag: (s) => (s.p('old')!.sex === 'm' ? 'wallet' : 'purse'),
  oldcall: (s) => (s.p('old')!.sex === 'm' ? 'Pop' : 'Ma'),
  tabloidname: (s) => String(s.x.nick).toUpperCase(),
  /** Who sat where, for as long as is possible for somebody of his age. */
  memtable: (s) => (age(s.w, s.you) >= 40 ? 'sat at your table for twenty years' : 'sat at your family\'s table for twenty years'),
  memfirst: (s) => (alive(s.w, s.you.children).some((q) => kids(s.w, q).length) || grandchildren(s) ? 'Your grandchildren' : 'The boys at the club'),
  memsecond: (s) => (alive(s.w, s.you.children).some((q) => q.sex === 'f') ? 'daughter' : 'barber'),
  agein46: (s) => numberWord(then(s, 1946)),
});
export const wasThere = (s: Stage) => then(s, 1946) >= 6 && then(s, 1946) <= 40;
