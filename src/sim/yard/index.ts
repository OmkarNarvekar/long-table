// The men inside, and what is done for them from the street: their month, the letter they send, and the buttons on the Yard page.
//   wants.ts   who counts as his, what each can want, the ways of seeing to it, the guards who can be paid
//   view.ts    the page from the outside, and the number beside its name
import { anew } from '../again';
import { evOpt as opt, raise } from '../events';
import { director, type Cast } from '../director';
import { PersonPart } from '../directors/parts';
import { Live, type LiveDef } from '../cards/live';
import type { Stage } from '../cards/stage';
import type { Person, World } from '../types';
import { chron, hoursLeft, isJailed, noHours, P, spendHours, type Ctx } from '../world';
import { nm } from '../text';
import { mine, money } from '../force/kit';
import { fill } from '../office/kit';
import { careC, giveC, guardC } from './view';
import { cap, look, payGuard, seeMan, seeTo, tieTo, wantOf, waysFor, yardMonthly } from './wants';

export const insideMonthly = (c: Ctx) => yardMonthly(c, (p) => raise(c, 'yd_want', { who: p.id }));

export interface YardCmd { key: string; seat?: number }
export function yardAct(c: Ctx, x: YardCmd): string {
  const { w } = c, m = mine(w), [group, a, b] = x.key.split(':'), p = P(w, x.seat), ps = group === 'guard' ? w.prisons?.find((q) => q.key === a) : undefined;
  if (!m || (!ps && (!p || !isJailed(w, p)))) return 'The moment for that has gone.';
  const pick = ps ? guardC(w, m, ps, Number(b)) : (group === 'give' ? giveC(w, p!) : group === 'care' ? careC(w, p!) : []).find((y) => y.key === x.key);
  if (!pick) return 'The moment for that has gone.';
  if (pick.block) return pick.block;
  if (hoursLeft(w) < pick.hours) return noHours(pick.hours);
  spendHours(w, pick.hours);
  const text = ps ? payGuard(c, ps, Number(b)) : group === 'give' ? seeTo(c, p!, a) : look(c, p!, a);
  if (text) chron(w, { kind: 'action', text, people: [m.p.id, ...(p && !ps ? [p.id] : [])], houses: [m.p.houseId], weight: 1, public: false });
  return text;
}

const gone = 'He is out, or it has been seen to.';
interface Asked { p: Person; m: NonNullable<ReturnType<typeof mine>>; v: NonNullable<ReturnType<typeof wantOf>> }
/** A man of his wants something from inside. It is over when he is out, or when it has been seen to. */
class FromInside extends Live<Asked> {
  constructor(id: string, def: LiveDef<Asked>) { super(id, { cast: { who: new PersonPart({ you: true, age: [0, 120], anywhere: true }) }, ...def }); }
  protected matter({ w, x }: Stage) { const p = P(w, Number(x.who)), m = mine(w), v = p && m && wantOf(w, m, p); return p && m && v ? { p, m, v } : undefined; }
  protected get over() { return { title: 'Word from inside', words: gone }; }
  options(c: Ctx, x: Cast) { return this.matter(this.stage(c, x)) ? super.options(c, x) : [opt('later', 'Good')]; }
  auto(c: Ctx, x: Cast) { return this.matter(this.stage(c, x)) ? super.auto(c, x) : 'later'; }
}
/** What is said after it: one that's so of him, and hasn't been said lately. */
const AFTER: [so: ((w: World, p: Person) => boolean) | undefined, line: string][] = [
  [undefined, 'A {man} who is looked after does {his} time. A {man} who isn\'t starts doing arithmetic.'],
  [undefined, 'There\'s always somebody downtown who would see to it for {him}, and he\'d only want to talk.'],
  [undefined, 'The others in there are watching to see how long you take.'],
  [undefined, 'Whatever you do about it, the whole tier will know by supper.'],
  [undefined, '{He} has plenty of time to wait for an answer. It\'s all that {he} has got plenty of.'],
  [(w, p) => Object.keys(seeMan(w, p)?.gone ?? {}).filter((k) => !k.startsWith('c:')).length === 1, 'It\'s the first thing that {he} has asked you for.'],
  [(w, p) => Object.keys(seeMan(w, p)?.gone ?? {}).filter((k) => !k.startsWith('c:')).length > 2, 'It isn\'t the first thing that {he} has asked you for, and {he} knows that as well.'],
];
/** What goes back in when he only says that he has heard. */
const HEARD = [
  'Word went back in to {name} that you had heard. In there that is worth about a week.',
  '{name} has been told that you heard. {He} had whoever brought it say it again, slower, in case there was more.',
  'You sent word in that you\'d heard. It went by way of a guard, and he charged {first} for it.',
  'Your answer went in with the laundry. It came out again the same way, ironed, with “When?” written underneath.',
  '{name} knows that you\'ve heard. By the time that it had been round the tier, you were coming in person, on Sunday, with a cake.',
  'It was passed on to {name} at dinner that you\'d heard. {He} nodded, and went on with {his} soup, and didn\'t finish it.',
];
const WANT = new FromInside('yd_want', {
  waits: 12, domain: 'law',
  title: (_s, { v }) => v.title || 'Word from inside',
  words: ({ c, w }, { p, m, v }) => `${v.text}\n\n${fill(p, tieTo(w, m, p) === 'doing your years' ? '{He} is in there for you. Neither of you has ever said so.' : anew(c, 'yd:after', AFTER.filter(([so]) => !so || so(w, p)).map(([, t]) => t)))}`,
  choices: ({ w }, { p }) => { const ws = waysFor(w, p); return [...ws.map((y) => ({ ...opt(y.key, y.price ? `${y.label} (${money(y.price)})` : y.label, [y.odds ? `${cap(y.odds)}.` : '', y.hint].filter(Boolean).join(' '), y.block), off: !!y.block })), opt('later', ws.length ? '“Tell him I heard”'.replace('him', p.sex === 'f' ? 'her' : 'him') : 'Good', ws.length ? 'It stays on the Yard page until the day. Let it go by and it will be remembered.' : undefined)]; },
  auto: ({ w }, { p }) => waysFor(w, p).find((y) => !y.block)?.key || 'later',
  chosen: ({ c }, { p }, k) => (k === 'later' ? fill(p, anew(c, 'yd:heard', HEARD)) : seeTo(c, p, k)),
});
export function wireYard() { director.add(WANT); }
