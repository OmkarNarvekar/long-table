// The crew as a whole: what to ask of it this season, what it calls itself, and one of ours who has been wronged.
import type { Cast } from '../../director';
import { noNameFor, nameCrew } from '../../crewnames';
import { aimChoices, aimLine, crewMen, isOwn, ownMen, setAim, standUp, wrongPrice, type Answer as Stood } from '../../crews';
import { dollars, Later } from '../../directors/parts';
import { isAlive, isInside, P, type Ctx } from '../../world';
import type { Answer } from '../card';
import { EVENT } from '../formula';
import { addWords } from '../say';
import type { Stage } from '../stage';
import { CrewCard, note, them } from './kit';

const CREW = 'THE CREW';
const me = (c: Ctx) => c.w.people[c.w.player.charId];

// ---------------------------------------------------------------- the season's aim

const AIM_HINT = {
  cash: 'What their places earn and what you all bring home from work both count.', work: 'Yours and theirs both count, if they come off. The men go out more while it is asked.',
  cool: 'Your places there run quietly, and fixes done there take heat off it.', take: 'One of your men goes and has a word with the owner, and so can you.',
};
/** How they took it. */
const AIM_SAID = [
  `{crewout}. You said it once. They've got till the end of the season.`,
  `{crewout}. You don't like things written down, so you had them say it back to you, one at a time.`,
  `{crewout}. “That's all?” said {crewa}. That's all, you said. [man? {man.He}|He] looked at the others, and then they all asked about lunch.`,
];
const AIM_KIND = {
  cash: [`{crewout}. {crewa} wanted to know if that was before the lunches or after. After, you said, and somebody groaned.`, `{crewout}. You pinned the number up on the back of the door, where the coats go. By evening there were coats all over it.`],
  work: [`{crewout}. They asked if the small ones counted. You said they all counted if everybody came home.`, `{crewout}. You hadn't got your arm in your sleeve before two of them were drawing on the tablecloth.`],
  cool: [`{crewout}. That means no shouting, no parking on the pavement, and nobody asleep in the window of the club. {crewa} looked hurt.`, `{crewout}. One of them asked how. “Be boring,” you said. They've gone away to practise.`],
  take: [`{crewout}. {crewa} already had a hand up, with two ideas. One of them was a bakery where [man? {man.he}|he] owes money.`, `{crewout}. They all went round to look at it, in the one car, the whole crew, and somebody had to be sent to fetch them back.`],
};
/** One of them, picked when the letter is opened. */
class Aim extends CrewCard {
  text(c: Ctx, x: Cast) {
    if (x.man === undefined) { const men = crewMen(c.w, me(c).id).filter((q) => q.id !== me(c).id); if (men.length) x.man = men[c.rng.int(0, men.length - 1)].id; }
    return super.text(c, x);
  }
}
addWords({
  crewa: (s) => s.p('man')?.first ?? 'Somebody',
  crewahe: (s) => (s.p('man')?.sex === 'f' ? 'she' : 'he'),
  crewahim: (s) => { const p = s.p('man'); return !p || p.sex === 'f' ? 'her' : 'him'; },
});
const crewAim = new Aim('crew_aim', {
  formula: EVENT, stamp: CREW, art: 'table', waits: 60, domain: 'table', gone: 'You told them to carry on. They finished the sandwiches.',
  cast: { man: new Later() },
  title: ['One thing, this season', 'What do you want done?', 'The back room, with the door shut', 'They\'ve all turned up', 'Something to be getting on with', 'One thing at a time', 'Sunday, after the plates', 'The crew wants telling'],
  words: [
    `The crew's in the back room with the door shut and a tray of sandwiches going round. {crewa} has taken the one with the ham in it. You can ask a lot of things of a crew in a season and get none of them. Ask for one, and it might get done. What do you want?`,
    `{crewa} has brought a pencil. Nobody asked [man? {man.him}|him] to. The rest of them are leaning on things and looking at you. It's a new season, and they'll do one thing properly if you tell them which.`,
    `They finished the last thing you asked for, or they stopped. Nobody's sure which. {crewa} says that what a crew wants is something to be getting on with.`,
    `Somebody has shut the hatch to the kitchen, so it's a meeting. You could ask for four things and be told yes four times. {crewa} would like you to pick one.`,
    `You'd meant to say it in the car, and you've said it in the garage instead, with the engine running so that nobody next door could hear. They couldn't hear either. You turned it off. One thing, you said, between now and the end of the season.`,
    `The barber has gone home and left you the key. They've taken all the good chairs, and {crewa} is going round and round in one. What's it to be, this season?`,
    `Two of them have been arguing about what it is that you want. {crewa} says money. The other one says that it's always money. They've come to ask.`,
    `You bought them all breakfast. They're frightened. {crewa} hasn't touched [man? {man.his}|his] eggs, because the last time that you bought breakfast there was something you wanted, and {crewahe} was the one who had to do it.`,
    `It's raining, and there's no work, and they've been playing cards for matches since noon. {crewa} has all of the matches. Give them something to do.`,
  ],
  answers: { none: { say: 'Nothing. Carry on as you are', hint: 'Nobody lets you down, and nobody gets any closer either.', ends: ['You told them to carry on. They finished the sandwiches.', '“Nothing,” you said. They waited for the rest of it, and there wasn\'t any.', 'You told them to go on as they were. {crewa} asked how that was, and nobody could say.', 'Carry on, you said. They put the chairs back, and by two o\'clock there wasn\'t one of them on the street.'] } },
  auto: (s) => s.rng.pick(aimChoices(s.w, s.you.id)).kind,
}, {
  answers: (s) => ({
    ...Object.fromEntries(aimChoices(s.w, s.you.id).map((a): [string, Answer] => [a.kind, {
      say: aimLine(s.w, a), hint: AIM_HINT[a.kind],
      does: [(t) => { setAim(t.w, t.you.id, a); t.x.out = aimLine(t.w, a); }],
      ends: [...AIM_SAID, ...AIM_KIND[a.kind]],
    }])),
    ...crewAim.def.answers,
  }),
});

// ---------------------------------------------------------------- what they call themselves

const leading = (s: Stage) => s.you.rank === 'capo' || s.you.rank === 'soldier';
const named = (k: string, hint: string): Answer => ({
  if: k, say: `{${k}}`, hint,
  goes: [
    { when: (s) => !leading(s), ends: [] },
    { does: [(s) => nameCrew(s.w, s.you, String(s.x[k]))], ends: `{${k}}, then. Somebody bought a round on it, and somebody else asked if there'd be jackets. There will not be jackets.` },
  ],
});
const LATER = 'You can change it later, on the chart of the family.';
const crewName = new CrewCard('crew_name', {
  needs: ['men who answer to him'],
  formula: EVENT, stamp: CREW, art: 'bar', waits: 60, domain: 'table',
  cast: { n0: note(), n1: note('', true), n2: note('', true), man: new Later() },
  title: 'What they call themselves',
  words: `It started as a joke, and now the bartender's doing it. Your men want a name. [man? {man} has been trying {n0} on people, to see how it sounds, and {man.he} would like a ruling.|{n0} is what people are saying so far.] It's one more thing for a policeman to write down. It's also the first thing they've ever agreed on.`,
  answers: {
    n0: named('n0', `It is the one they want. ${LATER}`), n1: named('n1', LATER), n2: named('n2', LATER),
    none: {
      say: 'No names', hint: 'They drop it. If you think better of it, the chart of the family is the place.',
      does: [(s) => noNameFor(s.w)], ends: 'You said a crew with a name is a crew with a file. They saw the sense in it, and sulked till Thursday.',
    },
  },
  auto: 'n0',
}, {
  derive: (c) => { const p = me(c), men = p.rank === 'capo' ? crewMen(c.w, p.id) : ownMen(c.w); return { man: men.find((q) => !isInside(c.w, q))?.id ?? '' }; },
});

// ---------------------------------------------------------------- one of ours was wronged

const stood = (how: Stood) => ({ does: [(s: Stage) => { s.x.out = standUp(s.c, { victim: Number(s.x.who), by: Number(s.x.by) }, s.you, how); }], ends: '{crewout}' });
const TAILS = [
  `What's certain is that {by.full}{crewof} did it, and that {who} [mine:1? is with you|is one of your crew]. {who.He}'s sitting under the clock with a wet towel and won't say what {who.he} wants done. The others are waiting to hear what you'll do about it.`,
  `It was {by.full}{crewof}, in daylight, with people watching, and {who} [mine:1? answers to you|is in your crew]. {who.He} has asked twice if anybody has a clean shirt. Nobody has asked you anything yet. They've turned the radio down so as not to miss it.`,
  `{by.full}{crewof} did it, and didn't leave town, and was seen an hour later eating a plate of eggs. {who} [mine:1? is yours to look after|is one of yours]. {who.He} says to forget it. The rest of them looked at you when {who.he} said that.`,
];
const mother = (s: Stage) => isAlive(P(s.w, s.p('who')?.mother));
addWords({
  crewwrong: (s) => dollars(wrongPrice(s.w, s.p('by')!)),
  /** " of the outfit that he is in", with its space, which a bracket would lose. */
  crewof: (s) => { const o = s.p('by')?.outfitId; return o === undefined || o === null ? '' : ` of ${s.w.outfits[o].name}`; },
});
const crewWrong = new CrewCard('crew_wrong', {
  needs: ['people of his own'],
  formula: EVENT, stamp: CREW, art: 'alley', waits: null, gone: 'It settled itself before anybody could get to it.',
  cast: { who: them(), by: them(), mine: note(0) },
  title: ['Somebody laid hands on {who}', 'What they did to {who}', '{who}, and a wet towel', 'One of yours, {who}'],
  words: [
    `Everybody at the club had the story before {who} got there, and three of them had it wrong. ${TAILS[0]}`,
    `{who} came in by the kitchen, so that nobody would see. The cook saw, and the cook has told everybody. ${TAILS[1]}`,
    `Nobody would tell you what had happened. They all looked at {who}, and {who} looked at the floor. ${TAILS[2]}`,
    `There's a tooth in an ashtray on the bar. Nobody has liked to move it. It's {who}'s. ${TAILS[0]}`,
    `{who}'s hat got here before {who.he} did. A boy brought it. He'd found it in the road. ${TAILS[1]}`,
    [mother, `You heard it from {who}'s mother, on the stairs, at the top of her voice. ${TAILS[2]}`],
    `{who} says that it was a door. You've seen the door, and there's nothing wrong with it. ${TAILS[0]}`,
  ],
  answers: {
    money: { say: '“You owe {who.him} {crewwrong}”', hint: 'It goes to your man. If it works, that is the end of it.', ...stood('money') },
    table: { say: '“Sit down with me, the two of you”', hint: 'Leans on your name. The best chance of it stopping there.', ...stood('table') },
    men: { say: 'Send somebody round', hint: 'Nobody dies of it. He will remember it.', ...stood('men') },
    nothing: { say: '“These things happen”', hint: 'Costs nothing today. The whole crew will know what a man of yours is worth.', ...stood('nothing') },
  },
  auto: 'table',
}, {
  derive: (c, x) => ({ mine: isOwn(c.w, c.w.people[Number(x.who)]) ? 1 : 0 }),
});

export const MEN_CARDS = [crewAim, crewName, crewWrong];
