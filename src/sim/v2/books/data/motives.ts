// Why somebody took it. A reason is only given when it's true of whoever it is given to: a child is a real child, a brother inside is inside,
// and a man at the door is a man who lives in this city.
import { ensureIndex, siblings } from '../../../world';
import { free, has, isAlive, isInside, P, type Ctx, type Person, type World } from '../../kit';
import { age } from '../../../world';
import { Table } from '../kit';
import type { ClientV2 } from '../types';

export interface MotiveDef {
  key: string;
  /** Is it true, how likely is it, and is there somebody else in it? */
  so(c: Ctx, p: Person, k: ClientV2): { n: number; o?: number } | undefined;
  /** What's said when they're asked. {o} is the other one. */
  says: readonly string[];
  /** Whether it would weigh on you. */
  soft: boolean;
}
const collector = (w: World, hood: number) => [...ensureIndex(w).alive].map((id) => w.people[id]).filter((q) => q.outfitId !== null && q.id !== w.player.charId && q.houseId !== w.player.houseId && free(w, q) && q.hood === hood && ['soldier', 'associate'].includes(q.rank));
const DEFS: MotiveDef[] = [
  { key: 'child', soft: true, so: ({ w }, p) => { const k = p.children.map((x) => P(w, x)).filter((x) => isAlive(x) && age(w, x!) < 14)[0]; return k && { n: 3, o: k.id }; }, says: ['{o} has something on the lung. There\'s a place in the hills for it, and they want the money before they\'ll say how much. {He} had the letter in {his} pocket. It had been read until it came apart.', 'It was for a doctor. It was for four doctors. {of} doesn\'t sleep, {he} said, and nor does anybody else.'] },
  { key: 'inside', soft: true, so: ({ w }, p) => { const s = [...siblings(w, p), P(w, p.spouse), P(w, p.father)].find((x) => x && isAlive(x) && isInside(w, x) && x.id !== w.player.charId); return s && { n: 9, o: s.id }; }, says: ['{o} is in Coldwater. It costs money to be left alone in there. {He} sends it on the first of the month, in a cake.'] },
  { key: 'owes', soft: true, so: (c, p) => { const xs = collector(c.w, p.hood); return xs.length ? { n: has(p, 'gambler') ? 9 : 1.6, o: c.rng.pick(xs).id } : undefined; }, says: ['{He} owes {o}. It began as forty dollars. {He} showed you the sum on the back of a hymn sheet, and it was the only honest arithmetic you\'d seen all night.', '{o} comes on Thursdays, and asks after everybody at home by name. {He} said that you\'d have done it as well. {He} said it twice.'] },
  { key: 'affair', soft: false, so: ({ w }, p) => { const s = p.secrets.find((x) => x.kind === 'affair' && isAlive(P(w, x.about)) && x.about !== w.player.charId); return s && { n: 6, o: s.about }; }, says: ['There was a room on the other side of town, and {o} was in it on Tuesdays. "It\'s the only thing I\'ve got," {he} said. You said that it was the only thing {own} had got.'] },
  { key: 'raise', soft: true, so: (_c, p, k) => (k.staff.some((x) => x.id === p.id) ? { n: 2 } : undefined), says: ['{He} had asked for a raise in the spring, and been told that there was no money. {He} can add up as well as anybody. {He} knew exactly how much there was.', 'There used to be a turkey at Christmas, {he} said. It wasn\'t the money. Last year there wasn\'t a turkey.'] },
  { key: 'leaving', soft: false, so: ({ w }, p, k) => (age(w, p) < 32 && !p.spouse && k.staff.some((x) => x.id === p.id) ? { n: 2 } : undefined), says: ['There\'s a ticket for California in {his} coat. {He} had been saving up for it. "Only some of it was yours," {he} said to {own}, who wasn\'t there.'] },
  { key: 'could', soft: false, so: (_c, p) => ({ n: has(p, 'greedy') ? 6 : 1 }), says: ['{He} thought about it. "Nobody was looking," {he} said. It seemed to interest {him} as much as it did you.', '"I thought that you people only looked at the last page," {he} said.'] },
];
export const MOTIVES = new Table(DEFS);
