// What the player does from the Seats of Power page. A key is the group and the thing ("ask:strike", "give:pay1", "terms:drop"),
// looked up in the list the page was drawn from.
import { chron, hoursLeft, noHours, spendHours, type Ctx } from '../world';
import { mine } from '../force/kit';
import type { Choice } from '../force/view';
import { holderOf, officeById } from './kit';
import { askFor } from './asks';
import { seeTo } from './wants';
import { moveOn } from './moves';
import { askC, giveC, moveC, termsC } from './view';

export interface OfficeCmd { key: string; seat?: number; arg?: string; pay?: string }

export function officeAct(c: Ctx, x: OfficeCmd): string {
  const { w } = c, m = mine(w), s = officeById(w, x.seat), h = s && holderOf(w, s), [group, a] = x.key.split(':');
  if (!m || !s || !h) return 'Not now.';
  const list: Choice[] = group === 'terms' ? termsC(w, m, s, h) : group === 'give' ? giveC(w, s) : group === 'ask' ? askC(w, s) : group === 'move' ? moveC(w, m, s, h) : [];
  const p = list.find((y) => y.key === x.key);
  if (!p) return 'The moment for that has gone.';
  if (p.block) return p.block;
  if (p.subs?.length && !p.subs.some((y) => y.key === x.arg)) return 'You didn\'t say which.';
  if (p.pays?.length && !p.pays.some((y) => y.key === x.pay && !y.block)) return p.pays.find((y) => y.key === x.pay)?.block ?? 'You didn\'t say how it would be paid.';
  if (hoursLeft(w) < p.hours) return noHours(p.hours);
  spendHours(w, p.hours);
  const text = group === 'give' ? seeTo(c, s, a) : group === 'ask' ? askFor(c, s, a, x.pay, x.arg) : moveOn(c, s, a);
  if (text) chron(w, { kind: 'action', text, people: [m.p.id, h.id], houses: [m.p.houseId], weight: 1, public: false });
  return text;
}
