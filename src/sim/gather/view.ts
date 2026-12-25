// What the room looks like to the player: who is standing where, what can be said about each group from across the floor, and
// what he could do next. Pure: it is worked out again whenever anybody looks.
import type { Person, World } from '../types';
import type { RoomPerson, RoomView } from '../viewtypes';
import { age, hatred, isAlive, isLawman, P } from '../world';
import { ref, sources } from '../view';
import { first, nm, rankPhrase } from '../text';
import { knowsWant, outfitFor } from '../talk/wants';
import { WANTS } from '../talk/kit';
import { standLine } from '../talk/view';
import { glances } from './glances';
import { BEATS, hostOf, ROOMS, there } from './kit';
import { due, personMoves, roomMoves } from './run';
import { chairNotes, minds } from './plan';

const RANKS: Record<string, string> = { boss: 'the boss', underboss: 'underboss', consigliere: 'consigliere', capo: 'a capo', soldier: 'a soldier', associate: 'an associate' };
/** Who he is, in three or four words, for the plate under the name. */
function whoIs(w: World, me: Person, x: Person): string {
  if (x.id === me.spouse) return x.sex === 'm' ? 'your husband' : 'your wife';
  if (x.houseId === me.houseId) return 'family';
  if (isLawman(w, x)) return 'the law';
  const o = outfitFor(w, x), mine = outfitFor(w, me);
  if (o && x.rank !== 'none') return `${rankPhrase(w, x)}${o !== mine ? `, ${o.name}` : ''}`;
  const s = P(w, x.spouse);
  return isAlive(s) && s.outfitId !== null && s.rank !== 'none' ? `${first(s)} ${s.last}'s ${x.sex === 'm' ? 'husband' : 'wife'}` : age(w, x) < 21 ? `${age(w, x)}` : x.role === 'none' ? '' : x.role;
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
export function roomView(w: World): RoomView | null {
  const r = w.player.room, me = P(w, w.player.charId);
  if (!r || !isAlive(me)) return null;
  const d = ROOMS[r.kind], src = sources(w), h = hostOf(w, r);
  const base = { kind: r.kind, title: cap(r.title), at: cap(r.at), left: Math.max(0, r.left), mine: !!r.mine, done: !!r.done, got: r.got, me: ref(w, me, src) };
  if (r.plan) {
    const p = r.plan;
    const pool = p.pool.map((id) => P(w, id)).filter((x): x is Person => isAlive(x)).map((x) => ({
      who: ref(w, x, src), as: whoIs(w, me, x), asked: p.asked.includes(x.id), beside: p.beside.includes(x.id), minds: minds(w, me, x), notes: chairNotes(w, me, p.asked, x),
    })).sort((a, b) => Number(b.asked) - Number(a.asked) || b.minds - a.minds);
    return { ...base, spots: [], lines: [], moves: [], plan: { chairs: p.chairs, asked: p.asked.length, beside: p.beside.map((id) => P(w, id)).filter((x): x is Person => !!x).map((x) => ref(w, x, src)), pool } };
  }
  const b = r.beat, def = b ? BEATS[b.k] : undefined;
  const person = (x: Person): RoomPerson => ({
    who: ref(w, x, src), as: x.id === h?.id ? (r.kind === 'wake' ? 'of the family' : 'the host') : r.about.includes(x.id) ? (x.sex === 'f' ? 'the bride' : 'the groom') : whoIs(w, me, x), stand: standLine(w, me, x),
    want: x.want && knowsWant(w, x) ? `Wants ${WANTS[x.want.kind].what(w, x, x.want)}.` : undefined, sore: hatred(w, x.id, me.id) >= 20 || undefined, due: due(w, me, r, x) || undefined, been: (r.time[x.id] ?? 0) >= 1 || undefined,
    acts: r.done || b ? [] : personMoves(w, me, r, x),
  });
  const seen = glances(w, me, r);
  return {
    ...base,
    spots: d.spots.map((s) => ({ key: s.key, label: s.label(w, r), here: r.spot === s.key, line: seen[s.key], people: there(w, r, s.key).map(person) })),
    lines: r.lines.map((l) => { const x = P(w, l.who); return { by: l.by, text: l.text, who: x ? nm(x) : undefined }; }),
    moves: r.done || b ? [] : roomMoves(w, me, r),
    beat: b && def ? { who: P(w, b.who) ? ref(w, P(w, b.who)!, src) : undefined, other: P(w, b.other) ? ref(w, P(w, b.other)!, src) : undefined, answers: def.answers(w, me, r, b) } : undefined,
  };
}
