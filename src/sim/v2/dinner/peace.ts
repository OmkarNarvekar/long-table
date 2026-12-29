// The peace dinner. Every guest left a gun at the door, and there's one gun more than there ought to be: somebody is still wearing one, and
// it's meant for somebody at the table. At each course there's one more thing that the person with the gun couldn't help doing, and several
// others were seen doing it too. Whoever has done all of them is the one. He can watch somebody, calm the room, have a word, or have the
// soup spilled on somebody, and if it's the wrong person then the room hears about it.
import { hatred, P } from '../../world';
import { lim, type Ctx, type World } from '../kit';
import { CANT, GOOD, OLD, TROUBLE } from './data/habits';
import { COURSES, PLAIN, SIGNS } from './data/peace';
import { beside, bySense, charm, dinnerOf, fillWords, guest, habitsFor, pairs, setTable } from './kit';
import type { DinnerV2, LineV2 } from './types';

/** Lists of who was seen doing what. By the end there are two people left who did all of it, and somebody has to be watched. */
function signsFor(c: Ctx, ids: number[], gun: number) {
  const { rng } = c, others = ids.filter((x) => x !== gun), keys = rng.shuffle(SIGNS.map((s) => s.key)).slice(0, 5), many = [4, 4, 3, 3, 3];
  for (let go = 0; go < 200; go++) {
    const lists = many.map((n) => rng.shuffle([...others]).slice(0, Math.min(n, others.length - 1))), left = (upTo: number) => others.filter((x) => lists.slice(0, upTo).every((l) => l.includes(x))).length;
    if (left(2) >= 2 && left(4) >= 1 && left(5) === 1) return keys.map((key, i) => ({ key, who: rng.shuffle([gun, ...lists[i]]) }));
  }
  return keys.map((key, i) => ({ key, who: rng.shuffle([gun, others[i % others.length]]) }));
}
export function openPeace(c: Ctx, ids: number[], gun: number, target: number, knows: boolean): void {
  const ps = ids.map((id) => P(c.w, id)!);
  setTable(c.w, { kind: 'peace', stage: 'seats', guests: habitsFor(c, ps), chairs: ids.map(() => null), calm: 62, log: [], peace: { gun, target, knows, course: 0, signs: signsFor(c, ids, gun), cleared: {}, soothed: [], toasts: 0 } });
}
/** The two of them who are most likely to be put together for a reason: who hates whom, of everybody that was asked. */
export function grudge(w: World, ids: number[]): [number, number] {
  let best: [number, number] = [ids[0], ids[1]], most = -1;
  for (const a of ids) for (const b of ids) if (a !== b) { const h = hatred(w, a, b); if (h > most) { most = h; best = [a, b]; } }
  return best;
}
/** What the room does by itself during a course: whoever ought never to have been put together, and whoever ought to. */
function roomTalk(c: Ctx, d: DinnerV2): LineV2 {
  const p = d.peace!, all = pairs(d).map(([a, b]) => ({ a, b, n: beside(c.w, a, b).n })).filter((x) => !(x.n > 0 && (p.soothed.includes(x.a.id) || p.soothed.includes(x.b.id))));
  const sum = all.reduce((s, x) => s + (x.n > 0 ? x.n * 1.7 : x.n * 1.6), 0), worst = all.filter((x) => x.n > 0).sort((x, y) => y.n - x.n), best = all.filter((x) => x.n < 0); d.calm = lim(d.calm - sum - 1);
  const one = worst.length ? worst[p.course % worst.length] : best.length ? best[p.course % best.length] : undefined; if (!one) return { t: 'They\'re all eating. You can hear the forks.' };
  const a = P(c.w, one.a.id)!, b = P(c.w, one.b.id)!;
  if (one.n < 0) return { t: fillWords(GOOD[p.course % GOOD.length], a, b), n: 1 };
  if (one.n >= 3) return { t: fillWords(OLD[p.course % OLD.length], a, b), n: -1 };
  // the one with the habit is the one who's said to have done it
  const by = bothers(d, one.a.id, one.b.id) ? [a, b] : [b, a]; return { t: fillWords(TROUBLE[guest(d, by[0].id).habit], by[0], by[1]), n: -1 };
}
/** The first of them has the habit that the second can't stand. */
const bothers = (d: DinnerV2, a: number, b: number) => CANT[guest(d, b).habit] === guest(d, a).habit;

export function sitDownToEat(c: Ctx): void {
  const d = dinnerOf(c.w); if (!d?.peace || d.stage !== 'seats' || d.chairs.some((x) => x === null)) return;
  d.stage = 'evening'; d.calm = lim(d.calm - pairs(d).reduce((s, [a, b]) => s + beside(c.w, a, b).n * 1.5, 0)); d.log = [roomTalk(c, d)];
}
/** He knows what the waiter has seen so far. If he never counted the guns, nobody has told him to look until the lamb. */
export const seen = (d: DinnerV2) => { const p = d.peace!; return p.knows || p.course >= 3 ? p.signs.slice(0, Math.min(p.course + 1, p.signs.length)) : []; };
export type Move = 'watch' | 'word' | 'toast' | 'spill' | 'wait';
export function course(c: Ctx, move: Move, id?: number): void {
  const d = dinnerOf(c.w), p = d?.peace; if (!d || !p || d.stage !== 'evening') return;
  const who = id === undefined ? undefined : P(c.w, id), log: LineV2[] = []; if ((move === 'watch' || move === 'word' || move === 'spill') && (!who || !d.guests.some((g) => g.id === id))) return;
  if (move === 'watch' && who) {
    if (who.id === p.gun) log.push({ t: fillWords(PLAIN[p.course % PLAIN.length], who) });
    else { const s = p.signs.slice(0, p.course + 1).filter((x) => x.who.includes(who.id)).map((x) => SIGNS.find((q) => q.key === x.key)!)[0] ?? SIGNS[0], t = fillWords(s.why[who.id % s.why.length], who); p.cleared[who.id] = t; log.push({ t: `You watched ${who.first}. ${t}` }); }
  } else if (move === 'word' && who) { p.soothed.push(who.id); d.calm = lim(d.calm + 5); log.push({ t: `You bent down beside ${who.first}'s chair and said something about the wine. ${fillWords('{He} has sat up straight, like a child who\'s been told that there\'s pudding.', who)}`, n: 1 }); }
  else if (move === 'toast') { const n = Math.max(2, 15 - p.toasts * 7 + (charm(c.w) - 10) * 0.7); p.toasts++; d.calm = lim(d.calm + n); log.push({ t: p.toasts > 1 ? 'You stood up again. They drank to it, but they were looking at the lamb.' : 'You stood up with a glass and said that nobody in this room had ever cooked for the others before. Everybody drank to the cook. Somebody went and got him.', n: 1 }); }
  else if (move === 'spill' && who) {
    if (who.id === p.gun) { d.stage = 'over'; p.course = Math.min(p.course, 5); d.log = [{ t: fillWords('The waiter tripped, and {a} had soup from collar to knee. You were so sorry. You took {him} through to the kitchen yourself to have the coat seen to, and it was in the lining, on the left. The cook held the coat and you held {him}. At the table they were still laughing about the soup.', who), n: 1 }]; over(c, 'found'); return; }
    d.calm = lim(d.calm - 20); p.cleared[who.id] = 'You had the coat off, and there was nothing in it but a clean handkerchief.'; log.push({ t: fillWords('The waiter tripped, and {a} had soup from collar to knee. You had the coat off {him} in the kitchen. There was a clean handkerchief in it, and a photograph of some children. When you came back nobody was talking.', who), n: -1 });
  } else log.push({ t: 'You ate, and kept your eyes open, and said that it was very good.' });
  p.course++;
  if (d.calm <= 0) { d.log = [...log, { t: 'Somebody said it. It doesn\'t matter who. There were two chairs over, and then the table, and everybody was on the pavement in their napkins, asking for their guns back.', n: -1 }]; over(c, 'broke'); return; }
  if (p.course >= COURSES.length) { ending(c, log); return; }
  d.log = [...log, roomTalk(c, d)]; if (d.calm <= 0) { d.log.push({ t: 'That did it. There were two chairs over, and then the table, and everybody was on the pavement in their napkins, asking for their guns back.', n: -1 }); over(c, 'broke'); }
}
function ending(c: Ctx, log: LineV2[]) {
  const d = dinnerOf(c.w)!, p = d.peace!, g = P(c.w, p.gun)!, t = P(c.w, p.target)!;
  if (d.calm >= 78) { d.log = [...log, { t: 'They stayed until two. They sang. When everybody had gone, the boy at the door gave back every gun and came to show you the shelf. There was one left on it, under a napkin. Somebody had thought better of it, and hadn\'t liked to say.', n: 1 }]; over(c, 'quiet'); return; }
  d.log = [...log, { t: fillWords(`The coffee came. {a} stood up, as if to say something, and everybody turned round to listen. {He} was looking at ${t.first}.`, g), n: -1 }]; over(c, 'shot');
}
function over(c: Ctx, end: string) { const d = dinnerOf(c.w); if (d) { d.stage = 'over'; d.how = end; } }
/** He has read how it ended. The story looks at `end`. */
export function leave(c: Ctx): void { const d = dinnerOf(c.w); if (d?.stage === 'over') d.end = d.how ?? 'broke'; }
/** Nobody's there to choose: a sensible host. */
export function byItself(c: Ctx): void {
  const d = dinnerOf(c.w), p = d?.peace; if (!d || !p) return;
  if (d.stage === 'seats') { bySense(c.w, d); sitDownToEat(c); }
  for (let i = 0; i < 8 && d.stage === 'evening'; i++) { const s = seen(d), left = d.guests.filter((g) => p.cleared[g.id] === undefined && s.every((x) => x.who.includes(g.id))); if (s.length && left.length === 1) course(c, 'spill', left[0].id); else if (d.calm < 40) course(c, 'toast'); else if (s.length && left.length) course(c, 'watch', left[left.length - 1].id); else course(c, 'wait'); }
  leave(c);
}
