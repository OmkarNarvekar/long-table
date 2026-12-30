// What he is putting money by for. The rules of it are the Corner's (corner/life.ts); it is read here because it is one of the two things
// that he wants, and The Day is where they are.
import { busy, cornerOf, era } from '../../corner/kit';
import { dreamDef, dreamsFor } from '../../corner/life';
import type { World } from '../kit';

export interface Wish { now?: { label: string; line: string; saved: number; cost: number; step: number }; can: { k: string; label: string; line: string; cost: number }[]; done: string[]; bar?: string }
export function wishView(w: World): Wish {
  const k = cornerOf(w), d = dreamDef(k.dream?.k), cost = d ? era(w, d.cost) : 0;
  return {
    now: d && k.dream ? { label: d.label, line: d.line, saved: k.dream.saved, cost, step: Math.min(cost - k.dream.saved, Math.max(10, Math.round((cost * 0.1) / 10) * 10)) } : undefined,
    can: dreamsFor(w).map((x) => ({ k: x.k, label: x.label, line: x.line, cost: era(w, x.cost) })), done: (k.dreams ?? []).map((x) => dreamDef(x)?.label ?? '').filter(Boolean), bar: busy(w),
  };
}
