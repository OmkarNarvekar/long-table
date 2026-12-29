// An evening with somebody's books: the papers are dealt, he lays one figure beside another until the lamp gives out, he says who it was,
// and then he decides what to do about it. It never names a trade, a scheme or a reason: those are the pieces in data/.
import { an } from '../../text';
import { remember } from '../../world';
import { anew, era, isAlive, me, nid, P, pay, skill, yearOf, type Ctx, type World } from '../kit';
import { infl } from '../../kit';
import { Month, say, told, type Chain } from './kit';
import { CHAINS } from './data/chains';
import { MOTIVES } from './data/motives';
import { SCHEMES } from './data/schemes';
import { USES, usesFor, type Found } from './data/uses';
import { booksOf, clientOf, jot, talk, trusts } from './state';
import type { ClientV2, EveningV2, LookV2 } from './types';

export const LAMP = 9;
const WEEKS = ['1st week', '2nd week', '3rd week', '4th week'], CLOSE = 0.045;
export const chainOf = (k: ClientV2): Chain => CHAINS.get(k.chain);
/** How hard they've begun to make it for him, 0 to 4. */
export const hardness = (w: World, k: ClientV2) => Math.min(4, Math.floor((booksOf(w)?.nights ?? 0) / 4) + Math.min(2, k.caught.length));
/** Which scheme it could be, for this firm and for somebody with this many evenings behind him. */
export function plot(c: Ctx, k: ClientV2): string {
  const b = booksOf(c.w)!, last = Object.entries(b.had).filter(([x]) => x.startsWith('s:')).sort((a, z) => z[1] - a[1])[0]?.[0].slice(2);
  const s = c.rng.weighted(SCHEMES.all.filter((x) => x.after <= b.nights), (x) => x.weight(c, k) * (x.key === last ? 0.35 : 1) * (b.had[`s:${x.key}`] === undefined && x.after > 0 ? 2 : 1)); return s?.key ?? 'hand';
}
export function sit(c: Ctx, k: ClientV2): boolean {
  const { w, rng } = c, b = booksOf(w)!, ch = chainOf(k), hard = hardness(w, k), price = ch.def.price * infl(w), rate = 0.4 * infl(w), scale = 0.8 + rng.next() * 0.4;
  let scheme = SCHEMES.get(k.odd?.scheme ?? plot(c, k)), m = new Month(c, ch, k, k.owner, price, rate, scale, rng), laid = scheme.lay(m, hard);
  if (!laid) { scheme = SCHEMES.get('nothing'); m = new Month(c, ch, k, k.owner, price, rate, scale, rng); laid = scheme.lay(m, hard)!; }
  const notes: EveningV2['notes'] = [], free = [0, 1, 2, 3].filter((x) => !laid!.bad.includes(x)), odd = [...ch.def.oddities], quiet = laid.culprit === undefined ? 2 : b.nights >= 1 && free.length ? 1 : 0;
  for (let i = 0; i < quiet && free.length && odd.length; i++) { const wk = free.splice(rng.int(0, free.length - 1), 1)[0], o = odd.splice(rng.int(0, odd.length - 1), 1)[0]; m.lose(o.at, wk, o.keeps); notes.push({ w: wk, t: o.t }); }
  const p = me(w); if (laid.away) { const q = w.people[laid.away.id]; notes.push({ w: laid.away.w, t: `${q.first} was at home all week with a fever. The doctor's bill is pinned to the page.` }); }
  const sheet = m.done(), before = laid.bad.reduce((a, x) => a + Math.abs(gapAt(ch, { ...sheet, price, rate }, laid!.at, x)), 0);
  const e: EveningV2 = { id: nid(w), client: k.id, stage: 'desk', ...sheet, weeks: WEEKS, notes: notes.sort((x, y) => x.w - y.w), looks: [], left: LAMP - Math.floor(hard / 2) - (hard > 2 ? 1 : 0) + (skill(p, 'acumen') >= 14 ? 1 : 0) + (b.nights === 0 ? 1 : 0), first: b.nights === 0, price, rate, scheme: scheme.key, at: laid.at, bad: laid.bad, culprit: laid.culprit, outside: laid.outside, took: Math.round(before) };
  const who = P(w, laid.culprit); if (who && laid.outside === undefined) { const xs = MOTIVES.all.map((x) => ({ x, so: x.so(c, who, k) })).filter((x) => x.so && x.so.o !== p.id), it = rng.weighted(xs, (x) => x.so!.n); if (it) e.motive = { key: it.x.key, ...(it.so!.o !== undefined ? { o: it.so!.o } : {}) }; }
  b.open = e; return true;
}
/** The dollars between a step and the one before it. */
function gapAt(ch: Chain, e: Pick<EveningV2, 'figs' | 'price' | 'rate'>, at: number, w: number) { const t = ch.tail(at), a = t === 'paid' ? ch.row('card') : ch.line[ch.line.indexOf(at) - 1]; return ch.worth(e, at, w) - ch.worth(e, a, w); }

export type Look = { how: LookV2['how']; over: boolean; free?: boolean; gap?: number };
/** Two figures from the same week, side by side. */
export function look(e: EveningV2, ch: Chain, a: number, b: number, w: number): Look | undefined {
  const hours = [ch.row('paid'), ch.row('card')], wage = ch.row('wage'), pair = hours.includes(a) && hours.includes(b), sums = (a === wage && b === hours[0]) || (b === wage && a === hours[0]);
  if (a === b || (!pair && !sums && [a, b].some((x) => x === wage || hours.includes(x)))) return undefined;
  const [x, y] = pair || sums ? [Math.max(a, b), Math.min(a, b)] : ch.line.indexOf(a) < ch.line.indexOf(b) ? [a, b] : [b, a], from = ch.worth(e, x, w), gap = (ch.worth(e, y, w) - from) / from;
  if (Math.abs(gap) < CLOSE) return { how: 'same', over: false };
  return { how: pair || ch.line.indexOf(y) - ch.line.indexOf(x) === 1 ? 'near' : 'far', over: gap > 0, gap: Math.round(Math.abs(ch.worth(e, y, w) - from)) };
}

type Press = string | { k: string; a?: number; b?: number; w?: number; who?: number };
export function press(c: Ctx, arg: Press): unknown {
  const { w } = c, b = booksOf(w), e = b?.open, k = e && clientOf(w, e.client); if (!b || !e) return undefined; if (!k) { b.open = undefined; return undefined; }
  const ch = chainOf(k), q = typeof arg === 'string' ? { k: arg } : arg as Exclude<Press, string>;
  if (q.k === 'look' && e.stage === 'desk') {
    const { a, b: z, w: wk } = q; if (![a, z, wk].every((n) => Number.isInteger(n) && n! >= 0) || a! >= ch.size || z! >= ch.size || wk! >= e.weeks.length) return undefined;
    const it = look(e, ch, a!, z!, wk!); if (!it) return { none: true }; if (e.looks.some((x) => x.w === wk && [x.a, x.b].sort().join() === [a!, z!].sort().join())) return { ...it, again: true };
    if (e.left < 1) return { out: true }; e.left--; e.looks.push({ a: a!, b: z!, w: wk!, how: it.how, over: it.over }); return it;
  }
  if (q.k === 'ready' && e.stage === 'desk') { e.stage = 'name'; return true; }
  if (q.k === 'back' && e.stage === 'name' && e.left > 0) { e.stage = 'desk'; return true; }
  if (q.k === 'name' && e.stage === 'name') { const n = Number(q.who); if (n !== 0 && !suspects(k).includes(n)) return undefined; return name(c, e, k, n); }
  if (q.k === 'use' && e.stage === 'use') { const f = found(c, e, k), u = usesFor(f).find((x) => x.key === String((q as { use?: string }).use)); if (!u) return undefined; const r = u.run(f); e.stage = 'over'; e.ends = r.ends; e.gains = r.gains; return true; }
  if (q.k === 'home' && (e.stage === 'over' || e.stage === 'desk')) { if (e.stage === 'desk') { trusts(k, -5); k.odd = undefined; k.last = w.day; jot(w, `Took ${k.name}'s box back, and said that you couldn't see it.`); } b.open = undefined; return true; }
  return undefined;
}
export const suspects = (k: ClientV2) => [...k.staff.map((x) => x.id), k.sender, k.owner];
export const found = (c: Ctx, e: EveningV2, k: ClientV2): Found => { const ch = chainOf(k), s = told(c.w, k, ch, e); return { c, e, k, ch, scheme: SCHEMES.get(e.scheme), s, who: s.who }; };

const BROKE = [
  '{n} read the page, and then the next one, and squared them up on the table. "It\'s very neat," {he} said. "I didn\'t know that it could be that neat."', '{He} laughed. Then {he} saw that you\'d brought both of the weeks, and sat down on a crate.',
  '{n} said that anybody could have written that. You turned the lamp round. {He} looked at {his} own name for a while, as if it might have been somebody else\'s.', '"Who else has seen it?" {n} said. It was the first thing that {he} said, and {he} heard it too.',
];
const OWN = ['{own} didn\'t look at the page. "I wondered if you would," {own.he} said.', '{own} got up, and shut the door to the shop, and stood with {own.his} back against it.'];
function name(c: Ctx, e: EveningV2, k: ClientV2, n: number) {
  const { w } = c, b = booksOf(w)!, scheme = SCHEMES.get(e.scheme), s = told(w, k, chainOf(k), e), right = n === (e.culprit ?? 0); e.named = n; e.right = right; k.odd = undefined; k.last = w.day; b.nights++; b.had[`s:${e.scheme}`] = w.day; if (!b.met.includes(e.scheme)) b.met.push(e.scheme);
  if (right) {
    b.run++; b.best = Math.max(b.best, b.run); talk(w, 3 + e.left * 0.8 + Math.min(4, b.run * 0.5)); e.stage = 'use'; const p = me(w); if (b.nights % 3 === 0 && p.skills.acumen < 18) p.skills.acumen++;
    e.says = [scheme.whose === 'nobody' ? 'You went back over it from the beginning. Everything that was missing had a note, and all of the notes were true.' : say(anew(c, scheme.whose === 'owner' ? 'bk:own' : 'bk:broke', scheme.whose === 'owner' ? OWN : BROKE), s), say(scheme.was(s), s), ...(e.motive ? [say(c.rng.pick(MOTIVES.get(e.motive.key).says), s)] : [])]; return { right };
  }
  // the wrong name: somebody pays for it, and it isn't whoever did it
  b.run = 0; talk(w, -6); trusts(k, -12); e.stage = 'over'; const p = P(w, n), staff = k.staff.some((x) => x.id === n);
  if (p && isAlive(p)) remember(w, p.id, me(w).id, { kind: 'slight', act: 'v2_books_wrong', w: staff ? 20 : 12 });
  if (staff) k.staff = k.staff.filter((x) => x.id !== n); if (e.culprit !== undefined && scheme.whose === 'staff') b.had[`wrong:${k.id}`] = e.culprit;
  const wp: typeof s = { ...s, who: p };
  e.says = [n === 0 ? 'You said that it was only a bad month. {own} paid you, and thanked you, and it was a bad month again.' : n === k.owner ? '{own} listened until you\'d finished. "You think that I\'d do that to my own place," {own.he} said. "I asked you in here."' : n === k.sender ? '{own} went round to see {n}, and came back with a cut lip and every one of the dockets. They were all as they ought to be.' : '{own} sent {n} home that night. {He} didn\'t say anything. {He} folded {his} apron, and put it on the counter, and it stayed there for a week.'].map((x) => say(x, wp));
  e.ends = 'It went on, afterwards, just the same. So it wasn\'t what you said it was.'; e.gains = ['The street has heard that you were wrong', ...(staff ? [`${p!.first} lost a job over it, and knows who said so`] : [])]; return { right };
}
/** Nobody plays it: he has handed the game over, or it has been left for too long. */
export function unseen(c: Ctx, k: ClientV2) {
  const { w } = c, b = booksOf(w)!, it = k.odd!; k.odd = undefined; k.last = w.day; if (w.player.auto && c.rng.chance(0.3 + skill(me(w), 'acumen') * 0.03)) { talk(w, 2); trusts(k, 6); pay(w, era(w, 25), `${k.name}, for finding it`); b.nights++; return; }
  trusts(k, -14); talk(w, -2); void it; jot(w, `Never got round to ${k.name}. Whoever it was is still at it.`);
}
export const yearsIn = (w: World) => yearOf(w.day) - yearOf(booksOf(w)!.since);
export { USES, an };
