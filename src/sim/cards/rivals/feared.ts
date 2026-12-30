// The player and the men who hold a place: the letters when he has crossed one of them, what a boss offers, and the two men he
// chooses to sit beside him. feared.ts and fearedletters.ts run the clock and bring them.
import { pickable, pickMan, PICKED_NAME } from '../../crews';
import { believed, closeReckoning, holdsPlace, moveWord, strikeBack } from '../../feared';
import { aboutHim, above, aboveOdds, goAbove, nameSecond, rec, shortList, sorryOdds, step, type Seat } from '../../fearedletters';
import { infl } from '../../kit';
import { addHeat } from '../../law';
import { fillSeat } from '../../outfits';
import { SumPart, ReasonPart } from '../../directors/parts';
import { activeScheme, startScheme } from '../../schemes';
import type { Cast } from '../../director';
import { Cap, nm } from '../../text';
import type { Person } from '../../types';
import { getRel, isAlive, P, recompute, remember, skill, type Ctx } from '../../world';
import type { Answer } from '../card';
import { EVENT } from '../formula';
import { Over } from '../people';
import type { Stage, When } from '../stage';
import type { Line } from '../say';
import { flag, Found, me, named, note, Rivals, rivals } from './kit';

const gone = 'It settled itself before anybody could get to it.';
const byOf = (c: Ctx, x: Cast): Person => c.w.people[Number(x.by)];
const by = (s: Stage) => s.p('by')!;
const open: When = (s) => !!rec(s.c, s.x);
const closed: When = (s) => !rec(s.c, s.x);
const standingStill = { ok: (c: Ctx, x: Cast) => !!rec(c, x) && isAlive(byOf(c, x)) };
const leave: Answer = { say: 'Leave it', if: closed, ends: gone };
const sum = () => new SumPart(() => 0);
const money = (s: Stage, n: number, line: string) => { s.you.wealth += n; (s.w.ledger ??= []).push({ day: s.w.day, line, amount: n }); };
/** What was paid out of his pocket when the answer was chosen, written down and handed over. */
const paid = (line: string) => (s: Stage) => { (s.w.ledger ??= []).push({ day: s.w.day, line: `to ${nm(by(s))}, ${line}`, amount: -s.n('amount') }); by(s).wealth += s.n('amount'); };

/** How the rank of the one who was crossed changes what comes. */
const rank = (r: string): When => (s) => s.p('by')?.rank === r;
const otherRank: When = (s) => !['capo', 'underboss', 'consigliere'].includes(s.p('by')?.rank ?? '');
const judged = (odds: (s: Stage) => number, front: string): Line[] => [
  [(s) => odds(s) >= 0.7, `${front}Likely to work.`], [(s) => odds(s) >= 0.45 && odds(s) < 0.7, `${front}Could go either way.`], [(s) => odds(s) < 0.45, `${front}A long shot.`],
];

// ---------------------------------------------------------------- over his head, and the other thing

const overHim = () => new Found((c, so) => above(c, byOf(c, so))?.id);
const overHead = (does: (s: Stage) => void, ends: string): Answer => ({
  say: `"I'm taking this to {b}."`,
  hint: judged((s) => aboveOdds(s.c, by(s), s.p('b')!), `{b.full} can tell {by.him} to leave it. `).map(([w, l]) => [w, `${l as string} If {b.he} won't, you've made it worse.`] as const),
  if: ['b', open],
  does: [(s) => { s.x.done = goAbove(s.c, rec(s.c, s.x)!, by(s)) ?? ''; }],
  goes: [{ when: (s) => !!s.x.done, ends: '{done}' }, { does: [does], ends }],
});
const done = () => note(() => '-');
const noPlan: When = (s) => !activeScheme(s.w, s.you.id);
const plot = (s: Stage) => { startScheme(s.c, 'murder', s.you, by(s), 'before he gets to you'); };
const PLAN = [
  `You told two people, and that's two more than you'd like. {by} walks the same dog down the same block every night at nine. You've started to notice things like that.`,
  `You asked a man you trust where {by} goes on Thursdays. He thought about it, and then he told you. Neither of you said anything after that, and he let you pay for the drinks.`,
  `You sat across from {by}'s door for two evenings with a newspaper you'd already read. The light goes off at eleven. At ten past {by.he} comes down again, to be sure of the lock. That's one thing you know about {by.him} now.`,
];
const strikeSay = { say: `"Then {by.he} goes before I do."`, hint: `You start planning to have {by.full} killed. It takes months, people talk, and {by.he} is still coming.`, if: [open, noPlan] as When };
const stepped = (stage: 'price' | 'due' | 'last', days: number | ((s: Stage) => number)) => (s: Stage) => step(s.c, rec(s.c, s.x)!, stage, typeof days === 'number' ? days : days(s));
const close = (how: Parameters<typeof closeReckoning>[2]) => (s: Stage) => closeReckoning(s.w, rec(s.c, s.x)!, how);
const moved = (n: number) => (s: Stage) => moveWord(by(s), n);

// ---------------------------------------------------------------- when the player has crossed one

const warning = rivals('feared_warning', {
  formula: EVENT, stamp: 'A WARNING', art: 'car', waits: null, gone,
  cast: { by: named(), r: note(() => 0), v: note((c) => c.rng.int(0, 1)), b: overHim(), done: done() },
  title: [`{by.full} wants a word`, `{by.full} has heard`],
  words: [
    [rank('capo'), `The kid who shines shoes outside the club won't take your nickel. There's a car across the street with two men in it eating peaches out of a bag, and they've been there since ten. One of them gets out, wipes his hands, and tells you {by.full} is disappointed. He says the word like he practised it on the way over.`],
    [['a man', rank('capo')], `"You know who that was, what you did that to?" your barber says, and he stops shaving. He's talking about {by.full}. By four o'clock a man you've never seen is sitting at your usual table with his hat on, drinking your usual drink. He says {by} would like to hear from you. Then he asks what time your street goes to bed.`],
    [rank('underboss'), `The telephone rings at supper. A voice says {by.full} wants to see you, there's a car downstairs, and no, he doesn't know what it's about. The driver doesn't talk. They put you in a kitchen in a house you don't know and leave you there an hour and forty minutes with a clock and a plate of cookies. Then {by.he} comes in, sits down, and asks if there's anything you'd like to tell {by.him}.`],
    [rank('underboss'), `{by.full} has sent for you. Everybody at the club heard it, and the seat next to yours emptied before you'd put your coat on. The room is over a garage. {by.He} is signing something and doesn't look up. "Close the door," {by.he} says. The man by the door closes it, and he's on your side of it.`],
    [rank('consigliere'), `{by.full} buys you a coffee. {by.He} asks after [a mother living?your mother by name|your health], and what the doctor said, and you hadn't told anybody there was a doctor. {by.He} knows what you owe and who to. {by.He} knows where you were on a Tuesday in March. "I hear things about you," {by.he} says, stirring. "I'd like to stop hearing them."`],
    [rank('consigliere'), `It comes on a card with a saint on it, in very neat handwriting. {by.full} would be grateful for a few minutes after the ten o'clock Mass. {by.He} walks you round the churchyard once, slowly, and stops at a headstone with a name you both know. "He had a mouth on him too," {by.he} says, and puts {by.his} gloves back on.`],
    [otherRank, `{by.full} has heard what you did.`],
  ],
  answers: {
    ok: leave,
    sorry: {
      say: `"I was wrong. I came to say it to your face."`, hint: judged((s) => sorryOdds(s.c, by(s)), 'Costs you a little standing. '), if: open,
      does: [(s) => { s.you.standing = Math.max(0, s.you.standing - 2); }],
      goes: [
        { odds: (s) => sorryOdds(s.c, by(s)), does: [close('talked'), moved(2)], ends: [
          `You said it, and it was quiet, and {by} let it stay quiet until your collar was wet. Then {by.he} asked if you'd eaten. You're all right with {by.him}. You had two helpings.`,
          `You got as far as "wrong," and {by} held up a hand. "That was the word," {by.he} said. You'd had four more sentences ready. There was coffee after that, and it's finished with.`,
        ] },
        { does: [stepped('price', 20)], ends: [
          `{by} listened to the whole thing. "That's nice," {by.he} said. "That's a nice speech." {by.He} hasn't said it's finished.`,
          `{by} asked you to say it again, for a man who'd been in the next room, and you said it again. Then {by.he} thanked you for coming. Nobody has told you that it's over.`,
        ] },
      ],
    },
    above: overHead(stepped('price', 15), `You were told to work it out between you like grown [a man?men|people]. {by} knew you'd asked before you got back to your own street.`),
    ignore: {
      say: `"Tell {by.him} I'm busy."`, if: open,
      hint: [[(s) => believed(by(s).seat?.word ?? 0) === 'terror', `Costs nothing today. People who say that to this one usually regret it.`], [(s) => believed(by(s).seat?.word ?? 0) !== 'terror', `Costs nothing today. You find out what {by.he}'s made of.`]],
      does: [stepped('price', 30)], ends: [
        `The man repeated it back to you, word for word, to be sure he had it right. He thanked you.`,
        `"Busy," said the man. "That's all?" That was all. He finished what was in his glass, and he left your door open behind him.`,
      ],
    },
  },
  auto: 'sorry',
}, standingStill);

const price = rivals('feared_price', {
  formula: EVENT, stamp: 'A PRICE', art: 'envelope', waits: null, gone,
  cast: { by: named(), r: note(() => 0), amount: sum(), b: overHim(), done: done() },
  title: `What {by} wants`,
  words: [
    [rank('capo'), `Two of {by.full}'s men come in, order nothing, and stand. The third one sits down across from you and slides a matchbook over with a figure on it. {amount}. He says it's for the inconvenience. He says it like a doctor's receptionist, and then he moves your glass to the edge of the table with one finger and leaves it there.`],
    [rank('underboss'), `The same car, the same kitchen. No cookies this time. {by.full} says there is a way to put this right and the way is {amount}. "I got eleven men downstairs who ask me every day what I want them to do," {by.he} says. "Every day I tell them play cards."`],
    [rank('consigliere'), `{by.full} has drawn up what {by.he} calls an accounting. It's one sheet, typed. At the bottom it says {amount}. Above that are four dates, and beside each date there's a name, and you'd have sworn nobody alive knew the third one. {by.He} lets you keep the copy.`],
    [otherRank, `{by.full} wants {amount}.`],
  ],
  answers: {
    ok: leave,
    pay: {
      say: `"Here. Count it."`, hint: `{amount}, and it's over.`, if: open, cost: 'amount',
      does: [paid('to let it go'), moved(3), close('paid')],
      ends: [
        `It went into a coat pocket without being counted. {by} says hello to you now. {by.He} says it warmly, which takes some getting used to.`,
        `You counted it out on the table, and a man of {by}'s counted it after you and got the same. "See?" he said. "Everybody's honest." On Friday {by} sent a bottle.`,
      ],
    },
    work: {
      say: `"I'll work it off."`, hint: `You run {by.his} errands for a month. Your hands are tied up, and people see you carrying {by.his} coat.`, if: open,
      does: [(s) => { s.you.tiedUntil = s.w.day + 30; s.you.standing = Math.max(0, s.you.standing - 3); }, moved(3), close('paid')],
      ends: [
        `You drove {by.his} sister to the dentist, twice. You stood outside a door in the rain and never learned what was behind it. At the end of the month {by} said "good," and that was your wages.`,
        `You carried a wardrobe up four floors for a cousin of {by.his}, and down again, because it was the wrong wardrobe. On the last day {by} told you that you could go. You noticed that you'd stood up when {by.he} came in.`,
      ],
    },
    above: overHead(stepped('due', 20), `You were told to pay the {by.man}. {by} has withdrawn the figure.`),
    refuse: {
      say: `"Not a dime."`, hint: `The next thing you hear from {by.him} won't be a letter.`, if: open,
      does: [stepped('due', (s) => s.rng.int(15, 40))], ends: [
        `The matches went back in the pocket. Nobody raised his voice. On the way out one of them straightened a picture on your wall.`,
        `"Not a dime," said the man who had come for it, trying out how it would sound. He helped himself to some of your bread. Then he told you to have a nice evening, and it was ten in the morning.`,
      ],
    },
    strike: { ...strikeSay, does: [plot, stepped('due', (s) => s.rng.int(15, 40))], ends: PLAN },
  },
  auto: (s) => (s.you.wealth >= s.n('amount') ? 'pay' : 'work'),
}, standingStill);

const feared = (s: Stage) => by(s).seat?.temper === 'terror';
/** Somebody who is feared has one more thing to say. */
const after = (s: Stage) => { if (feared(s)) stepped('last', (q) => q.rng.int(25, 50))(s); else close('struck')(s); };
const due = rivals('feared_due', {
  formula: EVENT, stamp: 'WHAT CAME OF IT', art: 'alley', waits: null, gone,
  cast: { by: named(), r: note(() => 0), line: note(() => '-') },
  title: [`{by} did what {by.he} said`, `{by} has answered you`],
  words: `{line}`,
  answers: {
    ok: leave,
    swallow: { say: `"All right. We're even."`, hint: 'You take it, and it stops here.', if: open, does: [close('struck')], ends: [
      `You swept up. {by} sent a fruit basket, with a card, and the card said "Best wishes."`,
      `You said it to a man who had come to see how you were taking it. On Sunday he was at the church door ahead of you, and he held it open. {by} had told him to.`,
    ] },
    defy: {
      say: `"Tell {by.him} I've had worse."`, if: open,
      hint: [[feared, `People will like you for saying it. {by} won't.`], [(s) => !feared(s), `People will like you for saying it.`]],
      does: [(s) => { s.you.standing = Math.min(100, s.you.standing + 4); }, after],
      ends: [
        `It was all over the neighbourhood by supper, and it got better each time. In the last version you'd spat on somebody's shoe.`,
        `The man asked if those were the exact words. By the evening they weren't, and people were buying you drinks for things you hadn't said.`,
      ],
    },
    strike: { ...strikeSay, does: [plot, after], ends: PLAN },
  },
  auto: 'swallow',
}, standingStill);

const dead: When = (s) => !!rec(s.c, s.x)?.dead;
/** And if he had it coming from before, whoever he was: they start on the player, if they aren't already. */
const comes = (why: string) => (s: Stage) => { if (!activeScheme(s.w, by(s).id)) startScheme(s.c, 'murder', by(s), s.you, why); };
const spared = (standing: number) => [(s: Stage) => { s.you.standing = Math.max(0, s.you.standing - standing); }, moved(6), close('paid')];
const DOOR = `{by} came to the door in {by.his} slippers and let you talk on the step. It started to rain and {by.he} let you talk in that too. Then {by.he} said, "Go home." The butcher charged you full price on Monday, and you could have kissed him.`;
const last = rivals('feared_last', {
  formula: EVENT, stamp: 'A WARNING', art: 'door', waits: null, gone,
  cast: {
    by: named(), r: note(() => 0), amount: sum(), b: overHim(), done: done(),
    d: new Found((c, so) => rec(c, so)?.dead, true), clan: flag((c, so) => !!c.w.outfits[byOf(c, so).outfitId ?? -1]),
    // whether the one who died held a crew
    dcapo: flag((c, so) => c.w.people[rec(c, so)?.dead ?? -1]?.rank === 'capo'),
  },
  title: [['d', `They buried {d.him} on Tuesday`], ['!d', `Everybody is being nice to you`]],
  words: [
    ['d', `It took nine cars to carry the flowers for {d.full}. {by.full} stood by the grave with {by.his} hat off and shook two hundred hands, and to the last forty of them {by.he} said your name. [clan?{by.outfit}|{by.His} people] have put the pictures of their children away in drawers. [people of his own?Your own people|People you know] cross the room to stand somewhere else. You don't touch [dcapo?a capo|a {d.man} like that] and go home to supper.`],
    ['!d', `The butcher gave you the good cut and wouldn't take money for it. A man who owes you forty dollars came to your door and paid. At the club they made room, and nobody would look at you, and somebody's uncle patted your face. {by.full} hasn't said your name in three weeks. An old man on the stoop told you to go and stay with your cousins. You told him you don't have cousins. "Find some," he said.`],
    ['!d', `The priest stopped you on the steps and asked if there was anything you'd like to get off your chest. You'd only come in out of the rain. Two people this week have told you what good company you always were. {by.full} hasn't told you anything. {by.He}'s had {by.his} black things sent to be pressed, and nobody in {by.his} house has died.`],
  ],
  answers: {
    ok: leave,
    pay: { say: `Go to {by} tonight, with {amount}`, hint: `On your knees, more or less. It ends there, and you live.`, if: open, cost: 'amount', does: [paid('for your life'), ...spared(4)], ends: DOOR },
    beg: {
      say: 'Go tonight with nothing', if: open,
      hint: [[dead, `It costs you a lot of standing, and it might not be enough.`], [(s) => !dead(s), `Give up your pride instead. It costs you a lot of standing, and {by.he} lets you live.`]],
      goes: [
        { when: ['d', dead], odds: 0.5, does: [close('blood'), comes('an answer for the dead'), (s) => { s.you.standing = Math.max(0, s.you.standing - 12); }], ends: `You said it on your knees. {by} helped you up and [a man?straightened your tie|gave you back your bag]. "{d.He} had a daughter," {by.he} said, and shut the door.` },
        { does: spared(12), ends: DOOR },
      ],
    },
    above: {
      ...overHead(() => {}, ''),
      goes: [{ when: (s) => !!s.x.done, ends: '{done}' }, { does: [close('blood'), comes('he was warned')], ends: `You were told it was too late to be asking. {by} has two men who aren't playing cards any more.` }],
    },
    strike: { ...strikeSay, does: [close('blood'), comes('he was warned'), plot], ends: PLAN },
    stand: {
      say: `"I'm not going anywhere."`, hint: `{by} will try to have you killed. It will take some weeks to arrange, and somebody may warn you.`, if: open,
      does: [close('blood'), comes('he was warned')], ends: [
        'You sat by your own window that night with the lamp off. A car went round the block twice. It might have been looking for a number.',
        ['a man', `You said it in the barber's, where it would be heard. The barber had one side of your face done. He did the other side faster.`],
      ],
    },
  },
  auto: (s) => (s.you.wealth >= s.n('amount') ? 'pay' : 'beg'),
}, standingStill);

// ---------------------------------------------------------------- what is offered

const SEAT = (k: string): When => `seat:${k}`;
const chair = (body: string): string => `[boss?{boss.full} had you sit in the good chair and gave you the end of the bread, so you knew.|They had you sit in the good chair, so you knew.] ${body} Nobody is going to make you.`;
const outfit = (s: Stage) => s.w.outfits[s.you.outfitId ?? -1];
const sit = (s: Stage) => fillSeat(s.c, outfit(s), s.x.seat as 'capo' | Seat, s.you, true);
const turnDown = (s: Stage) => { (s.w.player.cool ??= {})[`no:${s.x.seat}`] = s.w.day + 730; fillSeat(s.c, outfit(s), s.x.seat as 'capo' | Seat); };
const noOutfit: When = (s) => !outfit(s);

/** A boss who isn't there is sent as -1. */
class SeatOffer extends Rivals {
  ready(c: Ctx, given: Cast): Cast { const x = super.ready(c, given); return Number(x.boss) < 0 ? { ...x, boss: '' } : x; }
}
const seatOffer = new SeatOffer('seat_offer', {
  needs: ['people of his own'],
  formula: EVENT, stamp: 'THE TABLE', art: 'table', waits: null, gone,
  cast: { seat: new ReasonPart(['capo', 'underboss', 'consigliere']), boss: named({ optional: true }) },
  title: [[SEAT('capo'), 'A chair, if you want it'], ['!seat:capo', `They want you for {seat}`]],
  words: [
    [SEAT('capo'), chair(`There's a crew with nobody at the head of it, and your name is the one that keeps coming up. A dozen men's troubles, a dozen men's wives on the telephone, and a piece of everything they bring in.`)],
    [SEAT('underboss'), chair(`You'd say who goes and who stays home. You'd have a few men of your own, the Button Men, and a target on your back you could see from across the river.`)],
    [SEAT('consigliere'), chair(`You'd sit at the right hand and say what nobody else will. You'd have a few men of your own, the Bag Men, and you'd never again hear a thing you could un-hear.`)],
  ],
  answers: {
    yes: {
      say: `"I'm honoured."`, hint: [[SEAT('capo'), 'The crew is yours.'], ['!seat:capo', 'You keep whoever is best of the people round you. The rest go to somebody else.']],
      goes: [
        { when: noOutfit, ends: gone },
        { when: SEAT('capo'), does: [sit], ends: 'You stood up a soldier and sat down a capo, and it was the same chair. By the time you got home, four people had telephoned.' },
        { does: [sit], ends: `They drank to it. Three of them were already wondering who gets your crew.` },
      ],
    },
    no: {
      say: `"I'm better where I am."`, hint: `No hard feelings. It goes to the next man, and you won't be asked again for two years.`,
      goes: [
        { when: noOutfit, ends: gone },
        { does: [turnDown], ends: `There was a silence, and then somebody passed the olives. A {you.man} who doesn't want things makes them nervous. They got over it by the coffee.` },
      ],
    },
  },
  auto: 'yes',
});

const taken = (s: Stage) => { const k = by(s), p = s.you; return !isAlive(k) || k.outfitId !== p.outfitId || !PICKED_NAME[k.rank] || !pickable(s.w, p); };
const pick = (s: Stage) => {
  const k = by(s), p = s.you, old = P(s.w, p.capo);
  if (isAlive(old)) remember(s.w, old.id, p.id, { kind: 'slight', act: 'went_upstairs', w: 5 });
  pickMan(s.w, p, k); p.standing = Math.min(100, p.standing + 3);
  remember(s.w, p.id, k.id, { kind: 'debt', act: 'picked_him', w: 10 });
};
const pickedOffer = rivals('picked_offer', {
  needs: ['people of his own'],
  formula: EVENT, stamp: 'A PLACE FOR YOU', art: 'door', waits: null, gone,
  cast: { by: named(), capo: new Over('capo', { optional: true, anywhere: true }), band: note((c, so) => Cap(PICKED_NAME[byOf(c, so).rank]?.all ?? 'his men')) },
  title: `{by.full} has a place for you`,
  words: [
    [rank('underboss'), `A box comes to the club with your name on it. Inside is a pair of grey kid gloves, and they fit. {by.full} is at the bar with {by.his} back to you. "It isn't for the cold," {by.he} says. {band} are never more than four. You'd answer to {by.him} and to nobody else, and a place brings in a fifth more with your name on it. If a chair comes up you can still put your name in for it.`],
    [(s) => s.p('by')?.rank !== 'underboss', `{by.full} stands next to you at the back of the church and doesn't look at you. "I need somebody who knows how to say good morning," {by.he} says, all through the collection. "The last boy raised his voice." {band} are never more than four. You'd answer to {by.him} and to nobody else, and a place brings in a fifth more with your name on it. If a chair comes up you can still put your name in for it.`],
  ],
  answers: {
    yes: {
      say: `"When do I start?"`, hint: `You leave your crew. [capo?{capo.full} won't love it.] Any associates with you stay behind.`,
      goes: [
        { when: taken, ends: gone },
        { when: rank('underboss'), does: [pick], ends: `You went home with the gloves in your top pocket. Two boys on your stoop stood up when they saw them, and they've known you since you were nine.` },
        { does: [pick], ends: `You start Monday. You've been told to get your shoes resoled so they don't squeak.` },
      ],
    },
    no: { say: `"I've got a crew."`, hint: `{by} will find somebody else.`, goes: [{ when: taken, ends: gone }, { ends: `"That's all right," {by} said. "Keep the change." There wasn't any change.` }] },
  },
  auto: 'no',
});

// ---------------------------------------------------------------- somebody has crossed him

const theirs: When = 'theirs';
const placed = (s: Stage) => { const t = s.p('who')!; return isAlive(t) && !!s.you.seat && holdsPlace(s.you); };
/** What was remembered in the last two months counts for half. */
const ease = (s: Stage) => {
  const r = getRel(s.w, s.you.id, s.p('who')!.id);
  if (r) { for (const m of r.mems) if (m.kind !== 'bond' && m.kind !== 'debt' && s.w.day - m.day < 60) m.w *= 0.5; recompute(r); }
};
const owes = (s: Stage) => Math.round(Math.min(Math.max(0, s.p('who')!.wealth) * 0.25, 600 * infl(s.w)) / 5) * 5;
const feels: When = (s) => placed(s) && owes(s) >= 20;
const cows = (s: Stage) => Math.max(0.1, Math.min(0.9, 0.3 + s.you.seat!.word / 150 - skill(s.p('who')!, 'nerve') * 0.015));
const yours = rivals('feared_yours', {
  needs: ['people of his own'],
  formula: EVENT, stamp: 'YOUR NAME', art: 'table', waits: null, gone,
  cast: {
    who: named(),
    theirs: flag((c, so) => { const t = c.w.people[Number(so.who)]; return t.outfitId !== null && t.outfitId !== me(c).outfitId; }),
    mine: note((c) => (me(c).rank === 'capo' ? 'a capo' : me(c).rank === 'underboss' ? 'the underboss' : 'the consigliere')),
    paid: sum(), deed: note(() => ' '),
  },
  title: [`{who} has crossed you`, `They've all heard about {who}`, `What it costs to cross you`],
  words: [
    `Your people have heard what {who.full} [theirs?of {who.outfit}] did, and they've come to the club early and hung their coats up slowly. Nobody asks. One of them moves a chair so you can see the door. They want to know what it costs, these days, to do that to {mine}.`,
    `Three people told you before lunch what {who.full} [theirs?of {who.outfit}] has done to you. You knew. They'd come to see your face while they said it. Your own people were kinder, and only asked if you had anything on for this evening.`,
    `A boy on your corner does an impression of you hearing about {who.full} [theirs?of {who.outfit}]. He has your walk, and he's put in a limp. He stopped when he saw you coming. Two of your people had been watching him, and they'd laughed, and now they'd like to be told to do something.`,
    `A man who pays you on Fridays paid you on Saturday and didn't say he was sorry. He's heard about {who.full} [theirs?of {who.outfit}] too. It was {who} who crossed you, and it's all the others who are doing the sum. What it has cost {who.him} so far is nothing.`,
  ],
  answers: {
    answer: {
      say: `"Go and see {who.him}."`, hint: [[theirs, `Your people do it, and everybody hears. Your name goes up. Expect the other side to take it badly.`], ['!theirs', `Your people do it, and everybody hears. Your name goes up.`]],
      goes: [
        { when: (s) => !placed(s), ends: gone },
        {
          does: [(s) => {
            const t = s.p('who')!, p = s.you;
            addHeat(p, 3); ease(s);
            if (t.outfitId !== null && t.outfitId !== p.outfitId) { const o = s.w.outfits[t.outfitId]; (o.grudges ??= {})[p.outfitId!] = (o.grudges[p.outfitId!] ?? 0) + 8; }
            strikeBack(s.c, p, t);
            s.x.deed = p.seat!.did[p.seat!.did.length - 1]?.what || ' ';
          }],
          ends: [
            `You were at a christening when it was done, and you had seconds. {deed} Your people came in on Friday and sat down as usual, and there was a bottle on your table that nobody would admit to sending.`,
            `You went to the pictures that night and kept the ticket. {deed} Nobody has asked to see the ticket. A man you don't know got up in the barber's and gave you his turn.`,
            `{deed} You had it from the boy who brings the coffee, and you asked him what else was new. On Friday everybody paid, and one of the envelopes had too much in it.`,
          ],
        },
      ],
    },
    price: {
      say: `"{who.He} can pay for it."`, hint: `Whether {who.he} does depends on how frightened of you {who.he} is.`,
      goes: [
        { when: (s) => !placed(s), ends: gone },
        {
          when: feels, odds: cows,
          does: [(s) => { const t = s.p('who')!, n = owes(s); s.x.paid = n; t.wealth -= n; money(s, n, `from ${nm(t)}, by way of apology`); moveWord(s.you, 4); ease(s); }],
          ends: [
            `{who} came {who.self}, at noon, through the front, with {paid} in a cake box. There was also a cake.`,
            `It came in two envelopes, {paid} altogether. {who} had thought about the first one on the way, and gone home for the second. {who.He} stood until you told {who.him} to sit.`,
          ],
        },
        { does: [(s) => moveWord(s.you, -5)], ends: [
          `The answer that came back was one word, and the kid who carried it asked if he could go now.`,
          `{who} sent back a quarter, wrapped in your own note so that you'd know who it was for. Your people have all been to look at the quarter.`,
        ] },
      ],
    },
    leave: {
      say: `"Leave it alone."`, hint: 'No blood, no heat. People will try you again.',
      goes: [{ when: (s) => !placed(s), ends: gone }, { does: [(s) => moveWord(s.you, -8)], ends: [
        `They put their coats back on. One of them laughed at something in the doorway, and it might have been anything.`,
        `They left it, and got the cards out. Somebody dealt you in without asking. All evening they let you win.`,
        `Nobody argued. They went out to get something from the baker's, all of them, and they were gone an hour and a half. The baker's is next door.`,
      ] }],
    },
  },
  auto: 'price',
});

// ---------------------------------------------------------------- the boss names his two men

const under: When = 'seat:underboss', right: When = '!seat:underboss';
/** He was asked before, and said not yet. */
const notYet = (s: Stage) => `notyet:${s.x.seat}:${s.you.id}`;
const waited: When = (s) => (s.w.player.marks ?? {})[notYet(s)] !== undefined;
const list = (c: Ctx, seat: Seat) => shortList(c.w, c.w.outfits[me(c).outfitId ?? -1], seat);
/** One answer for each of the few who could sit there. */
class Second extends Rivals {
  answers(s: Stage): Record<string, Answer> {
    const seat = s.x.seat as Seat;
    return { ...Object.fromEntries(list(s.c, seat).map((p): [string, Answer] => [`p${p.id}`, { say: nm(p), hint: aboutHim(s.w, p, seat) }])), ...this.def.answers };
  }
  resolve(c: Ctx, x: Cast, key: string): string | void {
    if (key === 'wait' || (x.me !== undefined && Number(x.me) !== c.w.player.charId)) return super.resolve(c, x, key);
    const o = c.w.outfits[me(c).outfitId ?? -1], q = c.w.people[Number(key.slice(1))];
    if (!o || !isAlive(q) || o.boss !== me(c).id) return this.def.gone;
    return nameSecond(c, o, x.seat as Seat, q);
  }
}
const nameThem = new Second('name_second', {
  formula: EVENT, stamp: 'YOUR TABLE', art: 'table', waits: 30, gone: 'You let them wonder.',
  cast: { seat: new ReasonPart(['underboss', 'consigliere']) },
  title: [
    [under, 'Who stands behind you'], [under, 'Nobody has the street'], [under, 'You want an underboss'],
    [right, 'Who sits beside you'], [right, 'The chair on your right'], [right, 'Nobody tells you no'],
  ],
  words: [
    [under, 'You have no underboss. The men have noticed, and three of them have started wearing better ties. Whoever you name runs the street when you hand it to him, and stands nearest your chair. A man the street is afraid of gets results. He also gets ideas.'],
    [under, `Four people rang your bell before breakfast. One of them was about a ladder. An underboss would have settled all four on the stairs, and you haven't got one. Whoever you name can have the street when you hand it over, and will stand nearest your chair while you're sitting in it. The ones who are good at the first part think about the second.`],
    [under, `There's a hook by your door for the underboss's hat. It's empty, and nobody will hang anything on it, and there are coats on the floor. You need somebody to take the street when you've had enough of it. Pick one that people are frightened of, and the envelopes come in on time. That's also the one who'll be standing behind you.`],
    [under, `The doctor listened to your chest, said it would do, and asked who runs things when you're in bed. You said you're never in bed. There's no underboss: nobody to take the street when you hand it over, and nobody to stand nearest your chair. Somebody people fear gets it done. The same one will wonder what the chair feels like.`],
    [[under, waited], `"Not yet," you said, the last time they asked you for an underboss. Since then two of your men have each let it be known that you meant him, and one of them has had cards printed. The street is still waiting to be handed to somebody. The frightening ones run it best, and they're the ones who don't know when to stop.`],
    [right, `The chair on your right is empty. You want somebody in it who tells you what you don't want to hear, sits down with your enemies for you, and hears about a rat or a plot before it reaches your door. Everybody you ask suggests himself.`],
    [right, `You told a story at the table on Sunday and they all laughed. It's the fourth time they've heard it. What you want is a consigliere: one person who'd say so, who'd go and sit with the people who hate you, and who'd listen for a rat or a plot before either of them got to your door. Nobody has offered to stop laughing.`],
    [right, `Word has come from the other side of town that they'd sooner talk to your consigliere than to you, and you had to send back that you haven't got one. It's the chair on your right. Whoever has it sees your enemies so that you don't have to, and keeps an ear open for a rat. It takes brains and good manners, and you've looked round your table for both.`],
    [right, `You nearly shook hands on something stupid last week, and you only saw it when you had your coat on. A consigliere would have kicked you under the table. You've nobody on your right to say no to you, or to talk to your enemies, or to smell a plot on the stairs. The good ones are rude. That's how you'll know.`],
    [[right, waited], `Since you said "not yet," they've been using the consigliere's chair for the bread. A consigliere would have told you by now what's wrong with your plan, and been to see the people you can't stand, and heard about the rat while there was still only the one. The bread hasn't told you anything.`],
  ],
  answers: { wait: {
    say: `"Not yet."`, hint: 'You run it alone. They will ask again in half a year.',
    does: [(s) => { (s.w.player.marks ??= {})[notYet(s)] = s.w.day; }],
    ends: ['You let them wonder.', `You watched to see who would look at the floor, and you've made a note of it.`, `You said you'd think about it. They've heard you say that about the roof.`],
  } },
  auto: (s) => { const l = list(s.c, s.x.seat as Seat); return l.length ? `p${l[0].id}` : 'wait'; },
});

export const FEARED_CARDS = [warning, price, due, last, seatOffer, pickedOffer, yours, nameThem];
