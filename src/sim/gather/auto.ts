// The evening left to go the way he usually does it. First the ones who will mind if he doesn't come over, then the ones who want
// something and the ones who matter, and whatever happens in between is answered in his manner. Everything goes through the same
// doors as if the player had pressed it.
import { mannerOf, pickMove, type Manner } from '../manner';
import { rankValue } from '../outfits';
import { closeTalk, say } from '../talk/sitdown';
import { knowsWant } from '../talk/wants';
import type { Person, Room, World } from '../types';
import { hatred, isAlive, P, type Ctx } from '../world';
import { BEATS, likes, there } from './kit';
import { act, answer, backToRoom, due, finish, personMoves, roomMoves } from './run';

/** Who he would go to next. */
function next(w: World, me: Person, r: Room, m: Manner): Person | undefined {
  const xs = there(w, r).filter((x) => !(r.time[x.id] > 0) && x.id !== me.spouse && personMoves(w, me, r, x).some((q) => q.key === 'go' && !q.off));
  const v = (x: Person) => (due(w, me, r, x) ? 40 : 0) + (x.want && knowsWant(w, x) ? (m === 'careful' || m === 'business' ? 9 : 6) : 0) + rankValue(x.rank) * (m === 'business' ? 4 : 2) + likes(w, x, me) * (m === 'warm' || m === 'open' ? 0.12 : 0.03) - hatred(w, x.id, me.id) * (m === 'hard' ? -0.1 : 0.4) + (x.id === r.host ? 5 : 0);
  return xs.sort((a, b) => v(b) - v(a) || a.id - b.id)[0];
}
export function playEvening(c: Ctx): { ok: boolean; text: string } {
  const { w } = c, r = w.player.room, me = P(w, w.player.charId), m = mannerOf(w);
  if (!r || r.done || r.plan || !isAlive(me)) return { ok: false, text: 'Not now.' };
  for (let n = 0; n < 90 && !r.done; n++) {
    const t = w.player.talk;
    if (t) {
      if (t.done) { closeTalk(w); backToRoom(c, t); continue; }
      const p = pickMove(m, t.offer, n), was = t.lines.length, left = t.left;
      if (!p || !say(c, p.key, p.sub).ok || (w.player.talk === t && t.lines.length === was && t.left === left)) say(c, 'up');
      continue;
    }
    if (r.beat) {
      const b = r.beat, list = BEATS[b.k].answers(w, me, r, b), p = pickMove(m, list, n) ?? { key: list.filter((x) => !x.off).at(-1)?.key ?? '' };
      if (!answer(c, p.key, p.sub).ok) { r.beat = undefined; if (r.left <= 0) finish(c, me, r); }
      continue;
    }
    if (r.left <= 0) { act(c, 'coat'); continue; }
    const x = next(w, me, r, m), late = r.left <= 1 && m === 'business', dull = !x || (!due(w, me, r, x) && r.turn % 3 === 2);
    if (late && x && !due(w, me, r, x)) { act(c, 'coat'); continue; }
    if (dull) { const p = pickMove(m, roomMoves(w, me, r).filter((q) => q.key !== 'game'), n); if (p && act(c, p.key, undefined, p.sub).ok) continue; }
    if (!x || !act(c, 'go', x.id).ok) act(c, 'coat');
  }
  if (!r.done) { w.player.talk = undefined; r.beat = undefined; finish(c, me, r); }
  return { ok: true, text: '' };
}
