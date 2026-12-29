// The men inside, and what is done for them from the street: their month, the letter they send, and the buttons on the Yard page.
//   wants.ts   who counts as his, what each can want, the ways of seeing to it, the guards who can be paid
//   view.ts    the page from the outside, and the number beside its name
import type { EventSpec } from '../events';
import { evOpt as opt, raise, registerSpecs } from '../events';
import { allowWait } from '../directors/window';
import { chron, hoursLeft, isJailed, noHours, P, spendHours, type Ctx } from '../world';
import { nm } from '../text';
import { mine, money } from '../force/kit';
import { fill } from '../office/kit';
import { careC, giveC, guardC } from './view';
import { cap, look, payGuard, seeTo, tieTo, wantOf, waysFor, yardMonthly } from './wants';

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
const wantSpec: EventSpec = {
  title: (c, x) => { const p = P(c.w, Number(x.who)), m = mine(c.w); return (p && m && wantOf(c.w, m, p)?.title) || 'Word from inside'; },
  text: (c, x) => { const p = P(c.w, Number(x.who)), m = mine(c.w), v = p && m && wantOf(c.w, m, p); return p && v ? `${v.text}\n\n${fill(p, tieTo(c.w, m!, p) === 'doing your years' ? '{He} is in there for you. Neither of you has ever said so.' : 'A {man} who is looked after does {his} time. A {man} who isn\'t starts doing arithmetic.')}` : gone; },
  options: (c, x) => { const p = P(c.w, Number(x.who)), ws = p ? waysFor(c.w, p) : []; return [...ws.map((y) => ({ ...opt(y.key, y.price ? `${y.label} (${money(y.price)})` : y.label, [y.odds ? `${cap(y.odds)}.` : '', y.hint].filter(Boolean).join(' '), y.block), off: !!y.block })), opt('later', ws.length ? '“Tell him I heard”'.replace('him', p!.sex === 'f' ? 'her' : 'him') : 'Good', ws.length ? 'It stays on the Yard page until the day. Let it go by and it will be remembered.' : undefined)]; },
  auto: (c, x) => { const p = P(c.w, Number(x.who)); return (p && waysFor(c.w, p).find((y) => !y.block)?.key) || 'later'; },
  resolve: (c, x, k) => { const p = P(c.w, Number(x.who)), m = mine(c.w); if (!p || !m || !wantOf(c.w, m, p)) return gone; if (k === 'later') return `Word went back in to ${nm(p)} that you had heard. In there that is worth about a week.`; return seeTo(c, p, k); },
};
export function wireYard() { allowWait('yd_want', 12); registerSpecs({ yd_want: wantSpec }, { yd_want: 'law' }); }
