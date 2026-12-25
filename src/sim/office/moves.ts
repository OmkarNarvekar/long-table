// Terms with a man in an office, and what can be done against him. The old four ways of getting him (the envelope, what you know,
// what he owes, and fright) are in seats.ts, and everybody in the city uses them. What is here is the player's side of it.
import type { Person, Seat } from '../types';
import { has, remember, skill, type Ctx } from '../world';
import { nm, he, his, He } from '../text';
import { approachSeat, digInto, fillSeat, holdOf, payFor, startCrusade, touchHolds, vacate, type ApproachMethod } from '../seats';
import { seatReach } from '../view3';
import { cap, cost, lim, mine, money, oddsOf, short, spend, type Mine } from '../force/kit';
import { heldOn } from '../force/moves';
import { called, cool, coolOn, fill, holderOf, holds, log, offices, offOf, rivalOwner, seeOff, stands, warm } from './kit';
import { seatFriend } from './asks';

type W = Ctx['w'];
export interface Move { key: string; label: string; hint: string; hours: number; price?: number; odds?: string; block?: string; hard?: boolean }

export function termsOn(w: W, m: Mine, s: Seat, h: Person): Move[] {
  if (s.kin === m.o.id) return [];
  const pay = s.payroll[m.o.id], far = seatReach(m.p, s), hold = holdOf(w, s, m.o.id), honest = has(h, 'honest'), foe = hold === 'crusader', them = rivalOwner(w, m, s), n = payFor(w, s), wait = coolOn(w, `ot:${s.id}`);
  const why = far ?? (foe ? fill(h, '{He} has made you {his} business.') : undefined) ?? (wait > w.day ? fill(h, 'You tried {him} not long ago. Let it settle.') : undefined);
  if (pay !== undefined) return [{ key: 'drop', label: 'Stop the envelope', hint: `You save ${money(pay)} a month. ${He(h)} notices, and so does whoever pays ${his(h)} next.`, hours: 1, hard: true, block: far }];
  const out: Move[] = [{ key: 'envelope', label: them ? `Outbid ${them.name}` : fill(h, 'Offer {him} an envelope'), hint: `${money(n)} a month. ${them ? `They'll know the week it stops arriving.` : fill(h, 'It buys what {he} does by the month, and one thing a season for the asking.')}`, hours: 2, block: why ?? (honest ? fill(h, '{He} would send it back, with a note to the papers.') : undefined) ?? short(w, n) }];
  if (hold === 'compromised') out.push({ key: 'secret', label: 'Use what you know', hint: fill(h, 'Half the price, and {he} will hate you for it.'), hours: 2, block: why });
  if (hold === 'indebted') out.push({ key: 'favour', label: 'Call in the debt', hint: fill(h, 'Half the price. {His} family owes yours.'), hours: 2, block: why });
  out.push({ key: 'threat', label: fill(h, 'Frighten {him}'), hint: fill(h, 'A third of the price. A frightened man works for you with one hand on the telephone.'), hours: 2, block: why, hard: true });
  return out;
}

const ruinP = (w: W, m: Mine, h: Person) => lim(0.45 + (heldOn(w, m, h)?.severity ?? 1) * 0.1 + skill(m.p, 'cunning') * 0.012 + (offices(w).some((x) => x.inst === 'press' && holds(w, x, m.o.id) > 0.2) ? 0.2 : 0), 0.2, 0.92);
const ownP = (w: W, m: Mine, s: Seat, h: Person) => lim(0.22 + skill(m.p, 'presence') * 0.02 + (offices(w).some((x) => x.id !== s.id && ['ward', 'mayor', 'union'].includes(x.kind) && holds(w, x, m.o.id) >= 0.8) ? 0.14 : 0) - (h.standing > 55 ? 0.06 : 0), 0.15, 0.8);
const ELECT = new Set(['union', 'ward', 'council']);

export function movesOn(w: W, m: Mine, s: Seat, h: Person): Move[] {
  if (s.kin === m.o.id) return [];
  const known = heldOn(w, m, h), far = seatReach(m.p, s), n = cost(w, 190) + payFor(w, s) * 2;
  const out: Move[] = [{ key: 'dig', label: fill(h, 'Find out what {he} hides'), hint: 'A few weeks and a few drinks. Everybody has something, mostly.', hours: 2, block: coolOn(w, `od:${s.id}`) > w.day ? 'Somebody is asking already.' : known ? 'You know enough.' : undefined }];
  out.push({ key: 'ruin', label: fill(h, 'Finish {him} with it'), hint: 'It goes to a newspaper. The office goes to somebody else, and you start again with them.', hours: 2, hard: true, odds: known ? oddsOf(ruinP(w, m, h)) : undefined, block: far ?? (known ? undefined : fill(h, 'You don\'t know anything about {him} worth printing.')) });
  if (ELECT.has(s.kind)) out.push({ key: 'own', label: 'Put up a man of your own', hint: `Against ${called(s, h)}, with your money behind him. If he wins he is yours, at a little over half the price. If he loses ${he(h)} won't forget it.`, hours: 3, price: n, odds: oddsOf(ownP(w, m, s, h)), hard: true, block: far ?? (m.p.rank === 'soldier' ? 'That takes a capo at least.' : undefined) ?? (coolOn(w, `oo:${s.id}`) > w.day ? 'They have only just voted.' : undefined) ?? short(w, n) });
  return out;
}

export function moveOn(c: Ctx, s: Seat, key: string): string {
  const { w, rng } = c, m = mine(w), h = holderOf(w, s);
  if (!m || !h) return 'There is nobody there.';
  if (key === 'drop') {
    delete s.payroll[m.o.id]; touchHolds(); warm(w, s, -24);
    remember(w, h.id, m.p.id, { kind: 'slight', act: 'stopped_paying', w: 10 });
    log(w, `You stopped the envelope to ${called(s, h)}.`, s.id);
    return `Nobody came on Friday. ${called(s, h)} looked in the drawer, and then ${he(h)} looked in the other drawer.${seeOff(w, s).loan ? ' There is still the matter of the pension fund.' : ''}`;
  }
  if (key === 'envelope' || key === 'secret' || key === 'favour' || key === 'threat') {
    const o = offOf(w, s), r = approachSeat(c, m.o, m.p, s, key as ApproachMethod);
    if (r.ok) { o.had = 0; warm(w, s, key === 'threat' ? -20 : key === 'secret' ? -14 : 6); log(w, `${called(s, h)} is yours, at ${money(s.payroll[m.o.id] ?? 0)} a month.`, s.id); }
    else { cool(w, `ot:${s.id}`, 100); warm(w, s, key === 'threat' ? -26 : -5); }
    return r.text;
  }
  if (key === 'dig') { cool(w, `od:${s.id}`, 60); return digInto(c, m.p, s); }
  if (key === 'ruin') {
    if (!rng.chance(ruinP(w, m, h))) { warm(w, s, -40); if (has(h, 'honest') || rng.chance(0.4)) startCrusade(c, s, m.o, 'what you tried to have printed'); return `The paper had it for a week, and then the paper had a lunch, and it wasn't printed. ${called(s, h)} was at the lunch. ${He(h)} knows whose it was.`; }
    w.metrics.scandals++; vacate(c, s, 'removed'); const q = fillSeat(c, s, 'appointed'); offOf(w, s);
    return `It was on the front page, with a drawing. ${called(s, h)} said that it wasn't ${h.sex === 'f' ? 'her' : 'him'}, and then that everybody did it. ${nm(q)} has the office now, and is having the locks changed.`;
  }
  if (key === 'own') {
    spend(w, cost(w, 190) + payFor(w, s) * 2, `an election: ${s.title}`); cool(w, `oo:${s.id}`, 720);
    if (rng.chance(ownP(w, m, s, h))) { const r = rivalOwner(w, m, s); const q = seatFriend(c, m, s, 'lost'); if (r) (r.grudges ??= {})[m.o.id] = (r.grudges[m.o.id] ?? 0) + 14; log(w, `${nm(q)} beat ${called(s, h)}. It was your money.`, s.id); return `They counted it twice, and then they counted it where nobody could see. ${nm(q)} won by more votes than there were people. ${called(s, h)} has taken ${his(h)} hat and ${his(h)} spittoon.${r ? ` ${cap(r.name)} had been paying for that spittoon.` : ''}`; }
    warm(w, s, -35);
    return `Your man made a speech, and somebody asked him a question. ${called(s, h)} won by a mile. ${He(h)} has a list of everybody who clapped for the other fellow, and you are at the top of it.`;
  }
  return '';
}
export { stands };
