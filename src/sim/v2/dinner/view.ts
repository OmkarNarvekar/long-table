// The table as the player sees it. Nothing here says who has the gun: `check:dinner` looks for that.
import { yearOf } from '../../calendar';
import { cap, me, P, type Ctx } from '../kit';
import { CANT, HABITS } from './data/habits';
import { MATTERS } from './data/mountain';
import { COURSES, SIGNS } from './data/peace';
import { beside, dinnerOf, dining } from './kit';
import { seen } from './peace';

const LEAN = { '-2': 'Dead against', '-1': 'Against', 1: 'For', 2: 'All for it' } as Record<string, string>;
export function dinnerView(c: Ctx) {
  const { w } = c, d = dinnerOf(w); if (!d || !dining(w)) return null; const p = d.peace, m = d.mountain;
  const outfit = (id: number) => { const o = P(w, id)?.outfitId; return o === null || o === undefined ? 'Nobody\'s' : cap(w.outfits[o].name); };
  return {
    kind: d.kind, stage: d.stage, year: yearOf(w.day), self: { id: me(w).id }, chairs: d.chairs.map((id) => (id === null ? null : { id })), full: d.chairs.every((x) => x !== null),
    guests: d.guests.map((g) => ({
      id: g.id, habit: HABITS[g.habit].card, cant: `Can't bear anybody who ${HABITS[CANT[g.habit]].does}.`, outfit: outfit(g.id), chair: d.chairs.indexOf(g.id),
      // what somebody who knows them all would say about each of the others beside this one
      with: d.kind === 'peace' && d.stage === 'seats' ? d.guests.filter((q) => q.id !== g.id).map((q) => ({ id: q.id, ...beside(w, g, q) })).filter((q) => q.n) : [],
      cleared: p?.cleared[g.id], spoken: p?.soothed.includes(g.id) || undefined,
      mind: m ? m.matters.map((x) => ({ key: x.key, t: LEAN[String(x.lean[g.id])], n: x.lean[g.id] })) : undefined, heeds: m && { id: m.heeds[g.id] }, never: m && { id: m.cant[g.id] },
    })),
    room: d.calm >= 78 ? 'They\'re enjoying themselves' : d.calm >= 55 ? 'It\'s going well enough' : d.calm >= 32 ? 'People are being careful' : d.calm >= 14 ? 'Somebody\'s going to say something' : 'One more word would do it',
    calm: Math.round(d.calm / 5) * 5, log: d.log,
    peace: p && { course: COURSES[Math.min(p.course, 5)], n: Math.min(p.course + 1, 6), of: 6, knows: p.knows || p.course >= 3, signs: seen(d).map((s) => { const def = SIGNS.find((q) => q.key === s.key)!; return { key: s.key, word: def.word, seen: def.seen, who: s.who.map((id) => ({ id })) }; }) },
    mountain: m && {
      at: m.at, out: m.out === undefined ? undefined : { id: m.out }, passed: m.matters.filter((x) => x.passed).length,
      matters: m.matters.map((x) => { const def = MATTERS.find((q) => q.key === x.key)!; return { key: x.key, name: def.name, ask: def.ask, passed: x.passed, after: x.said ? (x.passed ? def.passed : def.lost) : undefined, said: x.said?.map((s) => ({ who: { id: s.who }, yes: s.yes, why: s.why })) }; }),
    },
  };
}
