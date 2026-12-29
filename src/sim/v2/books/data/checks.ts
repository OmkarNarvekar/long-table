// What the tax man asks of a set of books. He asks other people's questions of them: could the place have made so much, out of what it
// bought, with the hands that it had? And he learns. What has been used on him twice, he looks for.
import { era, type World } from '../../kit';
import type { ForgeV2 } from '../types';
import type { ChainDef } from '../kit';

/** Everything that a check can look at. */
export interface Read { w: World; f: ForgeV2; d: ChainDef; seen: Record<string, number>; reads: number; per: number }
export const madeUp = (f: ForgeV2) => f.plan.units * f.base.price + f.plan.big * f.base.bigPrice;
export interface CheckDef {
  key: string; label: string;
  /** Does he ask it this time? */
  when?(r: Read): boolean;
  ok(r: Read): boolean;
  yes(r: Read): string; no(r: Read): string;
  /** What to do about it, for somebody who reads it through the way that he would. */
  hint(r: Read): string;
}
const n = (x: number) => Math.round(x).toLocaleString('en-US'), last = (r: Read) => r.d.rows[r.d.rows.length - 1];
export const CHECKS: readonly CheckDef[] = [
  { key: 'room', label: 'Could the place have made so much?', ok: (r) => r.f.base.units + r.f.plan.units <= r.f.base.cap, yes: (r) => `He went and looked, and did a sum on his cuff. It could have made ${n(r.f.base.units + r.f.plan.units)}, on a good month.`, no: (r) => `It could make ${n(r.f.base.cap)} ${last(r).unit}, if nobody slept. The book says ${n(r.f.base.units + r.f.plan.units)}.`, hint: (r) => `The place can't make more than ${n(r.f.base.cap)} ${last(r).unit}, whatever the book says.` },
  { key: 'goods', label: 'What was it made out of?', ok: (r) => r.f.base.units + r.f.plan.units <= (r.f.base.goods + r.f.plan.buy) * r.per * 1.012, yes: (r) => `He put the bills in a row. There was enough bought to make all of it.`, no: (r) => `There are ${n(r.f.base.units + r.f.plan.units)} ${last(r).unit}, and what was bought makes ${n((r.f.base.goods + r.f.plan.buy) * r.per)}. He asked what the others were made of.`, hint: (r) => `You'd have had to buy ${n(Math.ceil((r.f.base.units + r.f.plan.units) / r.per - r.f.base.goods))} more ${r.d.rows[0].unit} to make that many.` },
  { key: 'hands', label: 'Who did the work?', ok: (r) => (r.f.base.units + r.f.plan.units) / (r.f.base.hours + r.f.plan.ghosts) <= r.f.base.pace * 1.004, yes: () => 'He added up the time cards. People had worked hard, and no harder than people do.', no: () => 'He divided it by the hours. "They must be very quick," he said. He asked if he could watch them.', hint: (r) => `Nobody works that fast. It needs about ${n(Math.ceil((r.f.base.units + r.f.plan.units) / r.f.base.pace - r.f.base.hours))} more hours on the cards.` },
  { key: 'big', label: 'Are the big orders written down anywhere else?', ok: (r) => r.f.plan.big <= r.f.base.big, yes: (r) => (r.f.plan.big ? `He walked round to look at ${r.d.big.where}. There were ${r.f.base.big} that month, so why not?` : 'There weren\'t any. He seemed a little let down.'), no: (r) => `You've put down ${r.f.plan.big} ${r.f.plan.big === 1 ? r.d.big.one.replace(/^an? /, '') : r.d.big.many}. According to ${r.d.big.where}, there were ${r.f.base.big} in the whole month.`, hint: (r) => `There were only ${r.f.base.big} that month, by ${r.d.big.where}.` },
  { key: 'spare', label: 'Where did the extra go?', when: (r) => (r.seen.buy ?? 0) >= 2 && r.f.plan.buy > 0, ok: (r) => r.f.plan.covers.includes('spare'), yes: () => 'He asked to see the empties, and somebody showed him the empties.', no: (r) => `He's seen it before, with you: ${r.d.spare}. This time he looked in the river.`, hint: () => 'He\'s seen you buy too much before. Somebody will have to get rid of it properly.' },
  { key: 'man', label: 'Can I meet the new one?', when: (r) => (r.seen.ghosts ?? 0) >= 2 && r.f.plan.ghosts > 0, ok: (r) => r.f.plan.covers.includes('man'), yes: () => 'A man in the right sort of apron came out and shook hands, and said that it was steady work.', no: (r) => `He asked to say good evening to ${r.d.ghost}. He waited until ten.`, hint: () => 'He\'s met your extra hands before, on paper. He\'ll want to shake one.' },
  { key: 'guest', label: 'I rang one of them up', when: (r) => (r.seen.big ?? 0) >= 2 && r.f.plan.big > 0, ok: (r) => r.f.plan.covers.includes('guest'), yes: () => 'A woman told him that it had been lovely, and then told him about her sister. He was on the telephone for forty minutes.', no: () => 'The lady that he rang had never heard of the place. She was very sure of it.', hint: () => 'He\'s begun to ring people up. One of them had better remember it.' },
  { key: 'even', label: 'Why is it all in the one place?', when: (r) => r.reads >= 3 && madeUp(r.f) > 0, ok: (r) => { const u = r.f.plan.units * r.f.base.price, all = madeUp(r.f); return Math.max(u, all - u) / all <= 0.82; }, yes: () => 'It was a little up here, and a little up there, the way that a good month is.', no: () => 'Everything else was just as it was last year. Only one line had had a wonderful month.', hint: () => 'He knows by now that a lie is usually all in one place. Spread it.' },
];
/** What can be bought so that somebody will say so. Each of them is one more person who knows. */
export const COVERS: Record<string, { label: string; hint: string; check: string; cost: number }> = {
  spare: { label: 'Somebody to take it away', hint: 'He has a cart, and doesn\'t read.', check: 'spare', cost: 18 }, man: { label: 'Somebody to be him', hint: 'An evening\'s work, in an apron.', check: 'man', cost: 24 }, guest: { label: 'Somebody to pick up the telephone', hint: 'She\'ll have had a lovely time.', check: 'guest', cost: 20 },
};
export const coverPrice = (w: World, k: string) => era(w, COVERS[k].cost);
