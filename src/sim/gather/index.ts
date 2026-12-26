// Weddings, wakes, feasts and the boss's table: the lists fill themselves when these files are read (see kit.ts).
import './rooms';
import './beats';
import './beats2';
import type { Ctx } from '../world';
import { act, answer, closeRoom } from './run';
import { planAct } from './plan';
import { playEvening } from './auto';
import { wireGatherLetters } from './letters';

export function wireGather() { wireGatherLetters(); }
export { gatherMonthly } from './letters';
export { backToRoom, beat, openRoom } from './run';
export { planRoom } from './plan';
export { roomView } from './view';

/** Everything the screen may do in the room. */
export function cmdRoom(c: Ctx, op: string, a: { key?: string; who?: number; sub?: string }): { ok: boolean; text: string } {
  if (op === 'auto') return playEvening(c);
  if (op === 'plan') return planAct(c, a.key ?? '', a.who);
  if (op === 'answer') return answer(c, a.key ?? '', a.sub);
  if (op === 'close') { closeRoom(c.w); return { ok: true, text: '' }; }
  return act(c, a.key ?? '', a.who, a.sub);
}
