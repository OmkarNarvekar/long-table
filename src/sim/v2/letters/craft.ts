// Getting good at it (craft.ts): somebody else would like to have the man who is.
import { addWords } from '../../cards/say';
import { SumPart } from '../../directors/parts';
import { He } from '../../text';
import { remember } from '../../world';
import { ask, goes, loreOf, only, present, stays } from '../craft';
import { LESSON, NIGHT } from '../data/craft';
import { work } from '../heard';
import type { NightKind } from '../types';
import { boss, isAlive, list, me, mine } from '../kit';
import { Bond, EVENT, him, NotePart, Owes, them, type Stage } from './kit';
import { brought } from '../../cards/scene';
import { Booked } from './own';

const letter = brought({ stamp: 'THE WORK', art: 'table', waits: null });
const leaves = (s: Stage) => { goes(s.c, s.p('who')!, s.n('to')); };

addWords({
  v2at: (s) => NIGHT[String(s.x.line) as NightKind]?.at ?? 'the work',
  /** What only he knows, if there is anything. */
  v2only: (s) => { const p = s.p('who')!, own = only(s.w, p); return own.length ? `\n\n${He(p)}'s the only one of you who knows ${list(own.slice(0, 3).map((l) => `“${LESSON[l].label.toLowerCase()}”`))}.` : ''; },
});

export const CRAFT_LETTERS = [
  letter('v2_hired', {
    formula: EVENT,
    cast: { who: him(), to: them(), line: new NotePart(() => 'in'), cost: new SumPart((c, so) => ask(c.w, c.w.people[Number(so.who)])), head: him(true) },
    title: 'Somebody wants {who}',
    words: `{to} have been buying {who.full} lunch. They've heard about {v2at}, and that {who.he}'s the one to ask. {who.He} told you {who.self}, turning {who.his} hat round and round. "It's good money," {who.he} said. "I said that I'd have to talk to you."{v2only}`,
    gone: 'Nothing came of it.',
    auto: (s) => (s.you.wealth >= s.n('cost') * 3 ? 'match' : 'word'),
    answers: {
      match: {
        say: 'Give {who.him} what they would: {cost}', hint: `And {who.he}'ll tell people what {who.he} got.`, cost: 'cost',
        does: [new Booked('cost', '{who.full}, for staying'), (s) => { s.p('who')!.wealth += s.n('cost'); }, new Owes('who', 'v2_kept_me', 12)],
        ends: '{who.full} counted it and went pink. {who.He} has told them no, and told them why, and for how much.',
      },
      word: {
        say: `"You'd miss us."`, hint: [[(s) => stays(s.w, s.p('who')!) > 0.6, '{who.He} would, too.'], [(s) => stays(s.w, s.p('who')!) <= 0.6, '{who.He} might not.']],
        goes: [
          { odds: (s) => stays(s.w, s.p('who')!), does: [new Bond('who', 'v2_kept_me', 6)], ends: `"I know," said {who.full}. {who.He} sent back the hat that they'd given {who.him}.` },
          { does: [leaves], ends: `"I would," said {who.full}, and went anyway. {to} have somebody very good now, and you've got a spare chair.` },
        ],
      },
      show: {
        say: '"Show the others, and then go with my blessing."', hint: 'You lose a good hand, and keep what it knew.',
        does: [(s) => { const { w } = s, p = s.p('who')!, y = work(w); for (const l of loreOf(w, p)) for (const q of present(w).slice(0, 13)) if (!((y.lore ??= {})[q.id] ??= []).includes(l)) y.lore[q.id].push(l); }, leaves, new Bond('who', 'v2_let_go', 12)],
        ends: `It took {who.him} two evenings, and {who.he} drew diagrams. Then {who.he} went. {who.He} still comes by on Sundays, and doesn't talk about work.`,
      },
      go: {
        say: 'Shake hands on it', hint: `They'll remember that you didn't make a fuss.`,
        does: [leaves, new Bond('who', 'v2_let_go', 9), (s) => {
          const { w } = s, o = w.outfits[s.n('to')], b = boss(w, o);
          if (b && isAlive(b)) { s.x.head = b.id; remember(w, b.id, me(w).id, { kind: 'esteem', act: 'v2_let_go', w: 7 }); }
          if (o.grudges && mine(w)) o.grudges[mine(w)!.id] = Math.max(0, (o.grudges[mine(w)!.id] ?? 0) - 10);
        }],
        ends: 'You shook hands. {who.full} went off with {who.his} good coat on. [head? {head.full} sent you a ham.|They sent you a ham.]',
      },
    },
  }),
];
