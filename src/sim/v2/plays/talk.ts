// Talking your way in. He asks, and you answer: a big lie, a small one, or nothing much. A lie makes him surer of you now, and he'll
// come back to it later, when you'll have to remember which one it was. Then you ask for what you came for. The page doesn't keep a
// note of what you've told him, unless somebody in the crew has learned to.
import { ASKS, FAITH, NO, RECALL, SAID, YES, type Ask } from '../data/talk';
import { pickVictim } from '../../jobs';
import { nm } from '../../text';
import { castOf } from '../casting';
import { work } from '../heard';
import { anew, has, isAlive, lim, me, P, skill, yearOf, type Person } from '../kit';
import { able, type End, type Opt, type Play, type Table } from './kit';
import { as } from './lean';

type How = 'big' | 'small' | 'dodge';
export interface Talk { who?: number; faith: number; asks: string[]; q: number; i: number; said: Record<string, { how: How; what: string }>; due: string[]; check?: { key: string; from: string[] }; deck: { key: string; how: How; label: string; what: string }[]; done?: boolean; slips: number }
const FIRST = 4, of = (k: string): Ask => ASKS.find((a) => a.key === k)!;
const word = (n: number) => FAITH.find(([k]) => n >= k)![1];
const big = (t: Table) => 14 + (skill(me(t.w), 'cunning') + skill(me(t.w), 'presence') - 18) * 0.6 + (t.knows('paper') && yearOf(t.w.day) < 1993 ? 6 : 0) + able(t, 'talker') * 1.5;
const asks = (t: Table, s: Talk, more = false) => lim(0.08 + s.faith / 118 + (t.base - 0.55) * 0.35 - (more ? 0.17 : 0), 0.04, 0.96);
function deal(t: Table, s: Talk) {
  const a = of(s.asks[s.i]), { rng } = t.c, b = rng.pick(a.big), m = rng.pick(a.small);
  s.deck = [{ key: 'big', how: 'big', label: b[0], what: b[1] }, { key: 'small', how: 'small', label: m[0], what: m[1] }, { key: 'dodge', how: 'dodge', label: a.dodge, what: '' }]; s.q = rng.int(0, a.q.length - 1);
}
/** What he says next: back to one of the things that he was told, or another question, or nothing more. */
function onward(t: Table, s: Talk) {
  t.later(0.25); const k = s.i >= FIRST || (s.i >= 2 && t.c.rng.chance(0.4)) ? s.due.shift() : undefined;
  if (k) { const a = of(k), right = s.said[k].what, others = t.c.rng.shuffle([...a.big, ...a.small].map((x) => x[1]).filter((x) => x !== right)).slice(0, 2); s.check = { key: k, from: t.c.rng.shuffle([right, ...others]) }; return; }
  if (s.i < FIRST) deal(t, s); else s.done = true;
}
export const talk = {
  begin(t) {
    const { rng } = t.c, f = work(t.w).faces[t.job.id], ok = (id?: number): Person | undefined => { const p = P(t.w, id); return p && isAlive(p) && p.id !== me(t.w).id && !t.job.crew.includes(p.id) ? p : undefined; };
    const p = ok(t.job.target) ?? castOf(t.w, t.job, 'mark') ?? ok(f?.loser) ?? pickVictim(t.c, t.job.hood, 'civilian');
    const s: Talk = { who: p?.id, faith: lim(26 + t.base * 16 + (f?.known ? 8 : 0) + (t.knows('shoes') ? 9 : 0) + (p && has(p, 'trusting') ? 10 : 0) - (p && has(p, 'paranoid') ? 10 : 0)), asks: rng.shuffle(ASKS.map((a) => a.key)).slice(0, FIRST), q: 0, i: 0, said: {}, due: [], deck: [], slips: 0 }; deal(t, s); return s;
  },
  view(t, s) {
    const p = P(t.w, s.who), a = s.done || s.check ? undefined : of(s.asks[s.i]), book = t.knows('book'); let opts: Opt[];
    if (s.done) opts = [{ key: 'plain', label: 'Ask for what you came for', hint: 'No more than that.', p: asks(t, s) }, { key: 'more', label: 'Ask for more than you came for', hint: 'He might. Half as much again, if he does.', p: asks(t, s, true) }, { key: 'leave', label: 'Say that you\'ll think about it', hint: 'And go, while he still likes you.' }].map((o) => ({ ...o, hint: as(p, o.hint) }));
    else if (s.check) opts = s.check.from.map((x, i) => ({ key: `say:${i}`, label: x.charAt(0).toUpperCase() + x.slice(1), hint: '' }));
    else opts = s.deck.map((d) => ({ key: d.key, label: d.label, hint: as(p, d.how === 'big' ? 'A big one. He\'ll be impressed, and he\'ll remember it.' : d.how === 'small' ? 'A small one. He\'ll believe it, and he may come back to it.' : t.knows('pause') ? 'Let him answer it himself.' : 'It isn\'t a lie. He won\'t like it.') }));
    return { text: as(p, s.done ? 'He has put the pencil down. It\'s your turn.' : s.check ? of(s.check.key).back : a!.q[s.q]), board: { kind: 'talk' as const, who: s.who, faith: Math.round(s.faith), word: as(p, word(s.faith)), lies: Object.values(s.said).filter((x) => x.how !== 'dodge').length, due: s.due.length + (s.check ? 1 : 0), check: !!s.check, book: book ? Object.entries(s.said).filter(([, x]) => x.how !== 'dodge').map(([k, x]) => ({ k: { sent: 'Who sent you', from: 'Where you\'re from', name: 'Your name', work: 'What you do', money: 'The money', late: 'Why you\'re late', wife: 'Your wife' }[k] ?? k, x: x.what })) : undefined, step: Math.min(FIRST, s.i), steps: FIRST }, opts };
  },
  act(t, s, k): End | void {
    const { rng } = t.c, p = P(t.w, s.who), [op, arg] = k.split(':'), over = (): End | undefined => (s.faith <= 9 ? { end: 'turn' } : undefined);
    if (s.done) {
      if (op === 'leave') return { end: 'home', said: as(p, 'You said that you\'d think about it. He saw you to the lift, and told you to come back any time.') };
      if (op !== 'plain' && op !== 'more') return; if (!rng.chance(asks(t, s, op === 'more'))) { t.say(as(p, NO[0])); t.louder(8); t.met('shoes'); return { end: 'turn' }; }
      t.say(as(p, anew(t.c, 'v2:yes', YES))); if (p && op === 'more') t.mark(`${nm(p)} is telling everybody what a pleasure it was to do business with you.`); return { end: 'won', pay: op === 'more' ? 1.45 : 1 };
    }
    if (s.check) {
      if (op !== 'say' || s.check.from[Number(arg)] === undefined) return; const right = s.check.from[Number(arg)] === s.said[s.check.key].what; s.check = undefined; t.met('book');
      if (right) { s.faith = lim(s.faith + 9); t.say(as(p, anew(t.c, 'v2:right2', RECALL.right))); } else { s.slips++; s.faith = lim(s.faith - 32); t.louder(6); t.say(as(p, anew(t.c, 'v2:wrong2', RECALL.wrong))); }
      const e = over(); if (e) return e; onward(t, s); return;
    }
    const d = s.deck.find((x) => x.key === op); if (!d) return; const key = s.asks[s.i]; s.said[key] = { how: d.how, what: d.what };
    if (d.how === 'dodge') { const free = t.knows('pause'); s.faith = lim(s.faith + (free ? 3 : -8)); t.met('pause'); t.say(as(p, free ? SAID.dodged[0] : anew(t.c, 'v2:dodge', SAID.dodge))); }
    else { s.faith = lim(s.faith + (d.how === 'big' ? big(t) : big(t) * 0.5 + 2)); if (d.how === 'big') t.met('paper'); if (d.how === 'big' || rng.chance(0.55)) s.due.push(key); t.say(as(p, anew(t.c, `v2:said:${d.how}`, SAID[d.how]))); }
    const e = over(); if (e) return e; s.i++; onward(t, s);
  },
  // somebody who isn't thinking about it remembers most of what he has said
  best(t, s) { if (s.done) return asks(t, s) > 0.3 ? 'plain' : 'leave'; if (s.check) { const right = s.check.from.indexOf(s.said[s.check.key].what); return `say:${(t.o.job * 7 + s.i * 3 + t.w.day) % 100 < 72 + skill(me(t.w), 'cunning') || t.knows('book') ? right : (right + 1) % s.check.from.length}`; } return s.faith > 62 ? 'small' : 'big'; },
} satisfies Play<Talk>;
