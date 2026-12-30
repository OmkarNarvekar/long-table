// The top of the ladder and the bottom of it, as one part: what the clock does to it, and his own chair at the head of The Chairs.
import { director } from '../../director';
import { nm } from '../../text';
import { offers, P, type Part, type World, type Z } from '../kit';
import * as captain from './captain';
import * as fall from './fall';
import { high } from './kit';
import * as line from './line';
import * as stand from './stand';
import { ASKS } from '../data/high';

export const ownChair = (z: Z) => { const l = line.lineView(z), k = captain.captainView(z), go = offers(z, 0, 'fl.go'); return l || k || go.length ? { line: l, cap: k, go, falls: high(z.w).falls.length, log: [...high(z.w).log].reverse().slice(0, 5) } : undefined; };
export const highPart: Part = {
  key: 'high', wire: () => { fall.wire(); director.hire(captain.ORDER_CALLS); },
  day: (c) => { fall.daily(c); captain.daily(c); }, week: (c) => { stand.week(c); fall.week(c); }, month: (c) => { captain.month(c); line.month(c); },
  keep: (w) => { const h = w.v2?.high; return h ? [...h.ladders.flatMap((l) => l.rungs), ...h.own, ...(h.fall ? [...h.fall.men, ...h.fall.helped, h.fall.host, h.fall.serve] : []), ...Object.values(h.sent).map((s) => s.via)].filter((x): x is number => x !== undefined) : []; },
};
/** What is waiting for him, for the numbers in the menu. */
export const waitingHigh = {
  ask: (w: World) => { const a = w.v2?.high?.ask; return a ? [{ who: nm(w.people[a.by]), text: `is waiting for something: ${ASKS[a.k].label.toLowerCase()}`, days: a.due - w.day }] : []; },
  ladders: (w: World) => (w.v2?.high?.ladders ?? []).map((l) => ({ who: P(w, l.rungs[l.at]) ? nm(w.people[l.rungs[l.at]]) : 'Somebody', text: `will be asked again about “${l.label}”`, days: l.next - w.day })),
};
