// The letters of the first years, when he has a few friends and a step to sit on.
import { gameOf } from '../small';
import { him, Invited, letters, Nerve, Noise, Reckoning, sum, Talk, them, type Stage } from './kit';
import { skill } from '../kit';

const letter = letters({ stamp: 'THE STEP', art: 'street' });
/** They will come and look for him, in so many days. */
const hunted = (days: number) => (s: Stage) => { const o = s.p('who')?.outfitId; if (o !== null && o !== undefined) gameOf(s.w).hunted = { by: o, due: s.w.day + days }; };
const asked = (stage: 1 | 2) => (s: Stage) => { const o = s.p('who')?.outfitId; if (o !== null && o !== undefined) gameOf(s.w).invited = { from: o, stage, since: s.w.day }; };
const settled = (s: Stage) => { const g = gameOf(s.w); if (g.crate) g.crate.stage = 3; };

export const SMALL_LETTERS = [
  // ---- whose crate was it
  letter('v2_crate2', {
    formula: new Reckoning('who', 12),
    cast: { who: him(), cost: sum(300) },
    title: 'About that crate',
    words: `{who.name} has worked it out. {who.He} didn't send anybody: {who.he} came {who.self}, on foot, with a paper bag of figs, and sat down on your step in a two hundred dollar suit. "I'm not angry," {who.he} said. {who.He} ate a fig. "I was angry in the spring."`,
    auto: 'own',
    answers: {
      own: { is: 'own', say: '"It was us. What do we owe you?"', hint: '{who.He} came alone. That means something.', does: [settled, new Talk(5, 6), asked(1)], ends: `{who.He} said that you owed {who.him} one evening, some day. {who.He} didn't say which. {who.He} left the figs.` },
      pay: { is: 'own', say: `Put {cost} in {who.his} hand`, hint: 'It is less than it was worth, and {who.he} knows that you know.', cost: 'cost', does: [settled, new Talk(5, 6), asked(1)], ends: `{who.He} counted it, took half, and gave you back the other half with a fig on top.` },
      deny: { is: 'deny', say: '"What crate?"', hint: '{who.He} will look at you for a long time.', does: [settled, new Talk(4, -6), hunted(40)], ends: `{who.He} folded up the bag and put it in {who.his} pocket, and thanked you for the seat.` },
    },
  }),
  // ---- somebody the outfit has robbed comes to collect
  letter('v2_hunted', {
    formula: new Reckoning('head', 8),
    cast: { by: them(), head: him(true), cost: sum(120) },
    title: `There's a car at the end of the street`,
    words: `It has been there since Sunday, and the men in it eat their lunch off the dashboard. They are {by}. [head? {head.name} is said to have asked how old you are, and to have laughed.] Your friends are taking turns at the window. Somebody will have to go out there.`,
    auto: 'sorry',
    answers: {
      sorry: { is: 'pay', say: 'Go out to them, with {cost} and an apology', hint: 'It costs you money and a red face.', cost: 'cost', does: [new Talk(2, 1)], ends: `The man at the wheel wiped his fingers first. He said that you had a nerve, and that he'd had one too at your age, and to look after your knees.` },
      hide: { is: 'run', say: 'Over the roofs, and stay with an aunt', hint: `Six weeks of somebody else's soup. They get bored.`, does: [(s) => { const g = gameOf(s.w); g.next = Math.max(g.next, s.w.day + 45); }, new Nerve(-8), new Noise('jobs', -8)], ends: 'It was cabbage, mostly. When you came back the car had gone. So had some of the looks you used to get.' },
      stand: {
        is: 'stand', say: 'Sit on the step and look at them', hint: `If they get out of the car it will hurt. If they don't, everybody will know.`,
        goes: [
          { odds: (s) => 0.45 + (skill(s.you, 'nerve') - 8) * 0.03, does: [new Talk(9, 9)], ends: 'You sat there from four until it was dark. Your friends came down one at a time and sat behind you. At nine the car started up. As it went by, the driver touched his hat.' },
          { does: [new Talk(9, 3), (s) => { const g = gameOf(s.w); s.you.health = Math.max(g.chances > 0 ? 35 : 12, s.you.health - 30); if (g.chances) g.chances--; }], ends: `They got out of the car. It wasn't personal, and they told you so while they did it. {Oldfriend} pulled you in by the collar afterwards.` },
        ],
      },
      join: { is: 'own', say: '"Who do I talk to about working for you?"', hint: 'They may even be pleased.', does: [new Invited('by', 2)], ends: `They looked at each other. One of the men moved a sandwich off the back seat. "Get in," he said. "He'll want to see this."` },
    },
  }),
];
