// What the player reads while the city is looking for whoever shot a policeman (hunt.ts).
import type { Person } from '../types';
import type { Cast } from '../director';
import { Notice } from '../cards/live';
import { evOpt as opt } from '../events';
import { P, remember, skill, type Ctx } from '../world';
import { first, He, he, him, his, nm, numberWord } from '../text';
import { cost, lim, money } from './kit';
import { answerHunt, bossGives, huntLine, huntOpts, ours, theFallen } from './hunt';
import { Hunt, off, type Chase } from './live';

// ---------------------------------------------------------------- a dead policeman

const huntText = (c: Ctx, x: Cast, { h, m }: Chase): string => {
  const { w, rng } = c;
  const q = P(w, h.by), who = theFallen(h), o = h.outfit !== null ? w.outfits[h.outfit] : undefined, hood = w.hoods[h.hood].name, late = Number(x.n) >= 3;
  const line = huntLine(w, m);
  if (late) return `${rng.pick([
    `${numberWord(h.turns).replace(/^./, (y) => y.toUpperCase())} months of it now, over ${who}. ${numberWord(h.raids).replace(/^./, (y) => y.toUpperCase())} doors. The other houses have stopped being polite about it. They'd like to open on Saturdays again, and they've started asking each other whose man it was.`,
    `They still have ${who}'s photograph on the front desk of every house in the city, with a candle. Nobody can place a bet. A man from another family bought you lunch, and he wanted to know if you'd heard anything, and he asked you three times in three different ways.`,
  ])} ${line}`;
  if (Number(x.n) === 2) return `You know who did it now. ${line} That's worth something to a great many people this week, and some of them would sooner you'd never found out.`;
  if (h.known && q?.id === m.p.id) return `${who} is dead in ${hood}, and you did it. ${h.kids ? `There ${h.kids === 1 ? 'was a child' : `were ${numberWord(h.kids)} children`} in the newspaper, in a row, by height.` : `The Ledger has the mother on its front page, holding a photograph of ${P(w, h.dead)?.sex === 'f' ? 'her' : 'him'}.`} Every policeman who can be spared is going to walk behind him in white gloves on Thursday. After that they'll take the gloves off. You've had the coat burned. ${line}`.replace('walk behind him', `walk behind ${P(w, h.dead)?.sex === 'f' ? 'her' : 'him'}`);
  if (h.known && o?.id === m.o.id) return `${who} is dead in ${hood}, and it was one of yours. ${q ? `${nm(q)} came to tell you ${q.sex === 'f' ? 'herself' : 'himself'}, with ${his(q)} hat on the wrong way round. ${He(q)} says ${he(q)} never saw the uniform.` : ''} They'll bury ${P(w, h.dead)?.sex === 'f' ? 'her' : 'him'} on Thursday, and on Friday they'll start on the doors, everybody's, one house after another, until they're given somebody. ${line}`;
  return rng.pick([
    `Somebody has shot ${who}, in ${hood}. Nobody at your table did it, or nobody's said so. It doesn't matter. The commissioner's cancelled all leave. The bookmakers shut at noon without being asked, and there's a rumour that one of the families is raising the reward itself. Whoever did it has shut the whole city, and the city would like to meet him. ${line}`,
    `By the time you'd finished your breakfast the police had been to three card rooms and a dentist. ${who}, in ${hood}, last night, in the back. ${h.kids ? `${numberWord(h.kids).replace(/^./, (y) => y.toUpperCase())} ${h.kids === 1 ? 'child' : 'children'}.` : 'Twenty-six years old.'} They'll go through every house in the city till one of them hands over a man, and it makes no difference to them whose door they start with. ${line}`,
  ]);
};
const HUNT = new Hunt('fp_hunt', {
  gone: { title: 'It is over', words: 'It was over before anybody asked you.', ok: 'Go to work' },
  late: () => 'It is over already.',
  title: ({ c, x }, { h }) => (Number(x.n) >= 3 ? 'They are still at it' : Number(x.n) === 2 ? 'You know who it was' : c.rng.pick([`${h.what} ${h.name.split(' ').slice(-1)[0]} is dead`, 'Somebody has killed a policeman'])),
  words: ({ c, x }, chase) => huntText(c, x, chase),
  choices: ({ w }, { h, m }) => {
    const os = huntOpts(w);
    const out = os.filter((o) => !o.block || o.cost).slice(0, 4).map((o) => off(o.key, `${o.label}${o.cost ? ` (${money(o.cost)})` : ''}${o.key === 'wear' && o.subs?.[0] ? `: ${o.subs[0].label}` : ''}`, o.hint, o.block));
    return [...out, opt('sit', ours(h, m) ? 'Say nothing to anybody' : 'Go to work', 'They look at everybody. You can do any of this later, from the Department page.')];
  },
  auto: 'sit',
  chosen: ({ c }, _chase, k) => answerHunt(c, k),
});

type Asked = Chase & { boss: Person; /** Whoever did it. */ q: Person };
const HUNT_BOSS = new Hunt<Asked>('fp_hunt_boss', {
  gone: { title: 'He wants to see you about it', words: 'It was about something else, in the end.' },
  late: () => 'It had been settled by the time you got there.',
  title: () => 'He wants to see you about it',
  words: (_s, { h, m, boss, q }) => {
    return q.id === m.p.id
      ? `${nm(boss)} had the lamb sent back, so you knew it wasn't dinner. ${He(boss)} asked how long you'd been with ${him(boss)}. ${He(boss)} knew how long. Then ${he(boss)} told you what ${theFallen(h)} was costing, by the week, across nine neighbourhoods, and pushed the bread at you. “I've got forty families eating off this table,” ${he(boss)} said. “Tell me what you'd do.”`
      : `${nm(boss)} wants to know about ${nm(q)}. ${He(q)}'s yours, so ${he(boss)}'s asking you first, as a courtesy. It's ${theFallen(h)}, and it's costing every table in the outfit, and the other houses have started sending their consiglieri round with cakes. “${first(q)}'s a good boy,” ${he(boss)} said. “They're all good boys.”`;
  },
  choices: ({ w }, { m, q }) => {
    const n = cost(w, 700);
    const self = q.id === m.p.id;
    return [
      opt('train', self ? '“I\'ll go away for a while”' : `“I'll put ${him(q)} on a train”`, self ? 'Four months in a back room. They\'re much less likely to find you, and he can say he doesn\'t know where you are.' : `${He(q)} is out of reach, and grateful. It goes on costing your boss money, and he'll remember who asked.`),
      opt('stand', '(Presence) “Give me a month. I\'ll fix it”', 'He gives you two months, if he believes you. After that he does it his own way.'),
      off('money', `“I'll carry what it costs” (${money(n)})`, 'It isn\'t the money. But it\'s a little bit the money.', m.p.wealth < n ? `You do not have ${money(n)}.` : undefined),
      opt('let', self ? '“Do what you have to”' : `“Then give them ${first(q)}”`, self ? 'He gives them your name, and gives you a few hours. It goes to the courts, with one witness, and you have a lawyer.' : `It stops tonight. ${first(q)} gets thirty years, and ${he(q)} will know you were asked.`),
    ];
  },
  auto: 'stand',
  chosen: ({ c, w, rng }, { h, m, boss, q }, k) => {
    const self = q.id === m.p.id;
    if (k === 'train') { h.asked = undefined; const t = answerHunt(c, 'away'); if (!self) remember(w, boss.id, m.p.id, { kind: 'slight', act: 'cost_the_table', w: 6 }); h.asked = m.o.id; return t; }
    if (k === 'money') { m.p.wealth -= cost(w, 700); m.o.cash += cost(w, 700); (w.ledger ??= []).push({ day: w.day, line: 'what it is costing the table', amount: -cost(w, 700) }); return `${nm(boss)} counted it, and gave you back a twenty that was torn. ${He(boss)} says ${he(boss)} never heard of any policeman.`; }
    if (k === 'stand') {
      if (rng.chance(lim(0.4 + skill(m.p, 'presence') * 0.025 + m.p.standing / 250, 0.3, 0.92))) { (w.player.cool ??= {}).fboss = w.day + 62; return `${He(boss)} looked at you for as long as it takes to butter bread. All right. Two months. ${He(boss)} had the lamb brought back, and you ate it, and you couldn't tell anybody what it tasted of.`; }
      return bossGives(c);
    }
    if (!self) remember(w, q.id, m.p.id, { kind: 'betrayal', act: 'gave_to_the_police', w: 30 });
    return bossGives(c);
  },
}, ({ w }, d) => { const boss = P(w, d.m.o.boss), q = P(w, d.h.by); return boss && q ? { ...d, boss, q } : undefined; });

const HUNT_END = new Notice('fp_hunt_end', { waits: 8, domain: 'notices', title: 'It has stopped', words: ({ x }) => String(x.text ?? ''), ok: 'Open the doors' });

export const HUNT_LETTERS = [HUNT, HUNT_BOSS, HUNT_END];

