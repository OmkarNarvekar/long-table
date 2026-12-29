// The microphone, as the player sees it. Before he knows that it's there, the page is only a table with people at it. Nothing here says how
// much they believe, who is listening, or who let them in: `check:tape` looks for that.
import { nm } from '../../text';
import { yearOf } from '../../calendar';
import { cap, me, P, type Ctx } from '../kit';
import { IDIOMS } from './data/idioms';
import { answers, FREE, idiomOf, question, TWELVE } from './hearing';
import { fill, tapeOf } from './kit';
import { businessOf, catches } from './meeting';
import { EARS } from './data/ears';
import { NIGHTS, SAID } from './thursday';

const LIKELY = (n: number) => (n > 0.85 ? 'They\'d get it' : n > 0.65 ? 'They\'d probably get it' : n > 0.45 ? 'They might get it' : 'They\'d probably take it at its word');
const KIND: Record<string, string> = { true: 'True, and about somebody else', dead: 'True, and it\'s a killing', lie: 'A lie', small: 'Small talk' };
const roomName = (c: Ctx, id: number) => cap(c.w.venues.find((v) => v.id === id)?.name ?? 'the back room');

export function tapeView(c: Ctx) {
  const { w } = c, t = tapeOf(w); if (!t) return null; const base = { year: yearOf(w.day), you: me(w).id, self: { id: me(w).id }, inRoom: [] as number[] };
  if (t.meeting) {
    const m = t.meeting, it = m.items[m.i], b = it && businessOf(it.k), x = it ?? { man: 0 };
    return {
      ...base, inRoom: m.men, on: 'meeting' as const, room: roomName(c, m.room), men: m.men.map((id) => ({ id })), n: m.i + 1, of: m.items.length, walks: m.walks, over: !!m.over,
      said: m.said.map((s) => ({ who: s.man, t: s.t, hand: s.how === 'hand' })), heard: m.heard, again: m.again,
      item: b && !m.over ? {
        name: b.def.name, about: fill(c, b.def.about, x), man: it.man,
        ways: [
          { key: 'plain', t: b.says(c, 'plain', x), hint: 'Said straight out. They\'ll get it.', word: 'Plainly' },
          ...IDIOMS.map((i) => ({ key: i.key, t: b.says(c, i.key, x), hint: `As if it were about ${i.def.name}. ${LIKELY(catches(w, m, i.key, it.man))}.`, word: 'Sideways' })),
          { key: 'hand', t: b.says(c, 'hand', x), hint: m.walks ? `Nobody has to hear it. You can do that ${m.walks === 1 ? 'once more' : 'twice'} before they start to wonder.` : 'You\'ve been up and down all evening. They\'re starting to look at each other.', word: 'Without a word', off: !m.walks },
          { key: 'wait', t: 'Let it wait.', hint: 'It won\'t get done.', word: 'Not tonight' },
        ],
      } : undefined,
    };
  }
  if (t.hearing) {
    const h = t.hearing, s = h.lines[h.i];
    return {
      ...base, on: 'court' as const, ready: h.ready, believe: h.believe, of: TWELVE, need: FREE, i: h.i, end: h.end, years: h.years, joked: h.jokes > 0,
      lines: h.lines.map((l, i) => ({ t: l.how === 'hand' ? 'Eleven seconds, and nobody says anything.' : l.t, asked: question(c, l), plain: l.how === 'plain', way: idiomOf(l.how)?.def.name, went: h.went[i] })),
      accounts: Object.entries(h.accounts).map(([k, a]) => ({ way: idiomOf(k)!.def.name, t: idiomOf(k)!.account(a).say })),
      now: h.ready && s && !h.end ? { t: s.how === 'hand' ? '' : s.t, asked: question(c, s), answers: answers(c, h) } : undefined,
    };
  }
  if (t.pages && t.play) {
    const p = t.play, e = P(w, p.ear);
    return { ...base, on: 'pages' as const, who: e?.id, name: e ? nm(e) : 'Somebody', lines: p.script.map((s) => ({ n: s.n, t: s.t, by: s.by, note: s.note, acted: !!s.acted })) };
  }
  if (t.play && !t.play.end && t.play.next <= w.day) {
    const p = t.play;
    return {
      ...base, inRoom: p.men, on: 'thursday' as const, room: roomName(c, p.room), stage: p.stage, n: p.n + 1, of: NIGHTS, say: SAID, told: p.told, men: p.men.filter((id) => P(w, id)).map((id) => ({ id })), signs: p.signs,
      hand: p.hand.map((h) => { const at = p.put.findIndex((x) => x.id === h.id); return { key: h.id, t: h.t, kind: h.kind, label: KIND[h.kind], at: at < 0 ? undefined : at + 1, by: at < 0 ? undefined : p.put[at].by }; }), full: p.put.length === SAID,
      past: p.script.filter((s) => s.acted).map((s) => ({ t: s.t, n: s.n + 1, kind: s.kind })), guesses: p.stage === 'guess' ? p.guesses.map((k) => ({ key: k, t: EARS.find((e) => e.key === k)!.def.guess })) : undefined,
    };
  }
  return null;
}
