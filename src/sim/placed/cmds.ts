// What the player does from the page about his people inside. A key is the group and the thing ("help:dinner", "ask:hear", "in:police"), looked up in
// the list that the page was drawn from.
import type { Ladder } from '../types';
import { chron, hoursLeft, isAlive, noHours, P, spendHours, type Ctx } from '../world';
import { He, he, him, nm } from '../text';
import { tidy } from '../prose';
import { telling } from '../force/kit';
import { asks } from './asks';
import { enter, takeUp, type Way } from './climb';
import { LADDERS } from './data';
import { helps } from './help';
import { openClub } from './month';
import { placed, placedAs, short, you } from './kit';
import { clubC, startsC } from './view';
import { feeFor } from './climb';
import { isInside } from '../world';

export interface PlacedCmd { key: string; seat?: number; arg?: string }

export const placedAct = (c: Ctx, x: PlacedCmd): string => tidy(act(c, x));
function act(c: Ctx, x: PlacedCmd): string {
  const { w } = c, [group, a] = x.key.split(':'), me = you(w);
  if (!isAlive(me) || isInside(w, me)) return 'Not now.';
  if (group === 'club') { const d = clubC(w, a as Ladder); if (!d) return 'Not now.'; if (d.block) return d.block; if (hoursLeft(w) < d.hours) return noHours(d.hours); spendHours(w, d.hours); return openClub(w, a as Ladder); }
  const p = P(w, x.seat); if (!p || !isAlive(p)) return 'There’s nobody there.';
  if (group === 'help' || group === 'ask') {
    const m = placedAs(w, p.id); if (!m) return 'There’s nothing more to be done about that.';
    const d = (group === 'help' ? helps(w, m) : asks(w, m)).find((y) => y.key === a);
    if (!d) return 'The moment for that has gone.'; if (d.block) return d.block;
    if (d.subs?.length && !d.subs.some((s) => s.key === x.arg)) return 'You didn’t say which.';
    if (hoursLeft(w) < d.hours) return noHours(d.hours);
    spendHours(w, d.hours); return d.run(c, x.arg);
  }
  const d = startsC(w, p).find((y) => y.key === x.key); if (!d) return 'The moment for that has gone.'; if (d.block) return d.block;
  if (d.subs && !d.subs.some((s) => s.key === x.arg)) return 'You didn’t say how.';
  if (hoursLeft(w) < d.hours) return noHours(d.hours);
  spendHours(w, d.hours);
  if (group === 'take') { const m = takeUp(c, p); return m ? telling(c, 'pl:take', [
    () => `You told ${him(p)} that you’d been watching how ${he(p)} got on. ${He(p)} went red, and said it wasn’t much. “It could be,” you said, and ${he(p)} put down whatever it was ${he(p)} was holding.`,
    () => `“Why me?” ${he(p)} said. You said that somebody was going to be helped, and it might as well be somebody you’d have to dinner. ${He(p)} thought about that for the whole of a cigarette.`,
  ]) : 'The moment for that has gone.'; }
  return begin(c, p.id, a as Ladder, x.arg!);
}
/** He goes to the door, whichever way it is. */
export function begin(c: Ctx, id: number, path: Ladder, how: string): string {
  const { w } = c, p = w.people[id], d = LADDERS[path], way: Way = how === 'exam' ? 'exam' : how === 'fee' ? 'fee' : 'word', by = way === 'word' ? Number(how.slice(1)) : undefined;
  if (way === 'fee') { const no = short(w, feeFor(w, path)); if (no) return no; }
  const first = !placed(w, path).length, m = enter(c, p, path, way, by);
  if (!m) return telling(c, 'pl:failed', [
    () => `There’s a letter. It thanks ${him(p)} for ${he(p) === 'she' ? 'her' : 'his'} interest. ${nm(p)} has read it enough times for it to come apart at the folds. ${He(p)} can try again next year, or you can see to it some other way.`,
    () => `${nm(p)} got as far as the last page. There was a question there about trains, two of them, leaving at different times, and ${he(p)}’s still angry about it. They’ll sit it again in a year.`,
  ]);
  chron(w, { kind: 'career', head: `${nm(p)} goes into ${d.into}`, text: `${nm(p)} has gone into ${d.into}. ${way === 'exam' ? 'Nobody was asked for anything.' : way === 'fee' ? 'It was seen to.' : `${nm(w.people[by!])} held the door.`}`, people: [p.id, you(w).id], houses: [p.houseId], weight: 1, public: false });
  const door = way === 'exam' ? `${He(p)} passed. ${He(p)} walked around the block before ${he(p)} came in to tell you, so as to have the right face on.` : way === 'fee' ? `You saw ${d.feeFor}, and it turns out that ${nm(p)} is exactly what they were looking for.` : `${nm(w.people[by!])} took ${him(p)} in by the arm, and introduced ${him(p)} to everybody twice.`;
  return `${door} ${first ? START[path] : `That makes ${placed(w, path).length} of them.`}`;
}
/** The first one on each ladder. */
const START: Record<Ladder, string> = {
  police: 'You’ve got somebody in the police. You said it out loud once, in the kitchen, to hear how it sounded.',
  law: 'The books alone weigh forty pounds. Somebody’s uncle carried them up the stairs, and had to sit down, and read a page, and had to sit down again.',
  politics: 'It’s a room over a shoe shop, with a flag in it and nine hundred envelopes. They’ve been given a sponge.',
  union: 'There’s a card, with a number on it, and a photograph in which everybody who has ever had one looks like a thief.',
  press: 'It’s four flights, forty times a day. Nobody up there has looked at the one who does the running. That’s what’s good about it.',
  prison: 'They were given a whistle, a belt, and a list of who isn’t to have matches. It’s a long way out. You can see the lights from the train.',
};
