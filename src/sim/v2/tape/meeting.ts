// Thursday, at the table. Five things have to be said to people who'll go and do them, and he chooses how each of them is said. In plain
// words it's always understood. Sideways, it depends on who's listening. On paper or out in the yard is safe, and there are only so many
// times that he can get up in one evening. Everything that comes out of his mouth goes on the reel, exactly as he said it.
import { free, me, members, mine, P, skill, venuesOf, lim, type Ctx, type Person, type World } from '../kit';
import { BUSINESS } from './data/business';
import { IDIOMS } from './data/idioms';
import { fill, tapeNow, type About, type Business } from './kit';
import type { MeetingV2, SaidV2 } from './types';

const TONIGHT = 5, WALKS = 2;
export const businessOf = (k: string): Business => BUSINESS.find((b) => b.key === k)!;
/** Whoever sits there on a Thursday: the ones that he has the most to do with. */
export function table(w: World, also?: number): Person[] {
  const o = mine(w), you = me(w), all = o ? members(w, o).filter((p) => p.id !== you.id && free(w, p)) : [];
  const near = (p: Person) => (p.rank === 'consigliere' ? 6 : 0) + (p.capo === you.id || you.capo === p.id ? 5 : 0) + (p.rank === 'underboss' ? 3 : p.rank === 'capo' ? 2 : 0) + (w.rels[`${p.id}>${you.id}`] ? 1 : 0) - p.id / 1e7;
  const best = all.sort((a, b) => near(b) - near(a)).slice(0, 5), extra = P(w, also);
  return extra && free(w, extra) && !best.includes(extra) ? [...best, extra] : best;
}
/** The room that they meet in: the best place that they have for it. */
export const roomOf = (w: World) => { const o = mine(w), all = o ? venuesOf(w, o) : []; return ['social_club', 'restaurant', 'bar', 'nightclub', 'bakery'].flatMap((k) => all.filter((v) => v.kind === k))[0]; };

export function openMeeting(c: Ctx, insider?: number): boolean {
  const { w, rng } = c, room = roomOf(w), men = table(w, insider), does = men.filter((p) => p.id !== insider && p.outfitId === me(w).outfitId); if (!room || !does.length) return false;
  const items: MeetingV2['items'] = []; let n = rng.int(0, does.length - 1);
  for (const b of rng.shuffle([...BUSINESS])) {
    if (items.length === TONIGHT) break;
    const man = does[n % does.length], x = b.def.cast ? b.def.cast(c, man) : {};
    // nobody is sent to do something to himself, and nobody is asked for twice in one evening
    if (!x || x.who === man.id || P(w, x.who)?.first === man.first || (x.who !== undefined && (men.some((p) => p.id === x.who) || items.some((i) => i.who === x.who)))) continue;
    items.push({ k: b.key, man: man.id, ...x }); n++;
  }
  tapeNow(w).meeting = { room: room.id, men: men.map((p) => p.id), insider, items, i: 0, walks: WALKS, said: [] };
  return true;
}
/** How likely it is that he's understood. Somebody quick gets it at once, and anybody gets it the second time. */
export function catches(w: World, m: MeetingV2, how: string, man: number): number {
  if (how === 'plain' || how === 'hand') return 1;
  const p = P(w, man)!; return lim(0.52 + (skill(p, 'acumen') - 9) * 0.045 + (m.said.some((s) => s.how === how) ? 0.16 : 0), 0.2, 0.96);
}
const record = (c: Ctx, m: MeetingV2, k: string, how: string, x: About) => { const s: SaidV2 = { k, how, t: businessOf(k).says(c, how, x), ...x }; m.said.push(s); };

/** He says it, one way or another. */
export function say(c: Ctx, how: string): string {
  const m = tapeNow(c.w).meeting, it = m?.items[m.i]; if (!m || !it || m.heard || m.again) return '';
  const b = businessOf(it.k), { k, ...x } = it; if (how === 'hand' && !m.walks) return '';
  if (how === 'wait') { m.heard = { ok: false, t: 'You let it go by. It\'ll still be there next week, and it\'ll have got no smaller.' }; return ''; }
  if (how !== 'plain' && how !== 'hand' && !b.def.side[how]) return '';
  if (how === 'hand') m.walks--;
  const got = c.rng.chance(catches(c.w, m, how, it.man)); record(c, m, k, how, x);
  // somebody at the table would like it said again, with the names in it
  if (m.insider !== undefined && !m.asked && how !== 'plain' && (m.i >= 1 || how === 'hand') && P(c.w, m.insider)) { m.asked = true; m.again = { i: m.i, t: `"Say that again?" says ${P(c.w, m.insider)!.first}. "I didn't get who you meant."` }; }
  if (got) b.def.does?.(c, x);
  m.heard = { ok: got, t: got ? fill(c, b.def.done, x) : fill(c, b.def.side[how].wrong, x) };
  return '';
}
/** What he says to somebody who didn't hear it the first time. */
export function repeat(c: Ctx, how: 'plain' | 'no' | 'look'): void {
  const m = tapeNow(c.w).meeting, it = m?.again && m.items[m.again.i]; if (!m || !it) return;
  if (how === 'plain') { const { k, ...x } = it; m.said = m.said.filter((s) => s.k !== k); record(c, m, k, 'plain', x); if (m.heard && !m.heard.ok) { businessOf(k).def.does?.(c, x); m.heard = { ok: true, t: fill(c, businessOf(k).def.done, x) }; } }
  m.again = undefined; if (how === 'look') tapeNow(c.w).looked = c.w.day;
}
export function goOn(c: Ctx): void {
  const m = tapeNow(c.w).meeting; if (!m || m.again || !m.heard) return;
  m.heard = undefined; m.i++; if (m.i >= m.items.length) m.over = true;
}
/** Everybody goes home, and there's a reel with an evening on it. */
export function goHome(c: Ctx): void { const t = tapeNow(c.w), m = t.meeting; if (!m) return; t.reel = m.said; t.meeting = undefined; }
/** He's left to do it by himself: a sensible man, who gets up when it matters and is careful with the rest. */
export function byItself(c: Ctx): void {
  const t = tapeNow(c.w); for (let n = 0; n < 40 && t.meeting && !t.meeting.over; n++) {
    const m = t.meeting; if (m.again) repeat(c, 'no'); else if (m.heard) goOn(c); else { const it = m.items[m.i]; say(c, businessOf(it.k).def.grave === 3 && m.walks ? 'hand' : c.rng.chance(0.3) ? 'plain' : c.rng.pick(IDIOMS).key); }
  }
}
