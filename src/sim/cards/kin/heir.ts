// The letters of the sons and daughters who were not named, and of the one who was.
import { dollars, ReasonPart } from '../../directors/parts';
import { crewBar, giveCrew, heirState, namedHeir, walkOut } from '../../heirs';
import { startFaction } from '../../family';
import { era, pocket } from '../../unions';
import { has, isAlive, loyalty, remember, skill } from '../../world';
import { nm } from '../../text';
import { Bond, Esteem, Owes, Shame, Slight } from '../results';
import { Plea } from '../formula';
import { addWords } from '../say';
import type { Stage, When } from '../stage';
import { given, Named, Short } from './kit';

const GONE = 'By the time you answered there was nothing left to answer.';
const myOutfit = (s: Stage) => (s.you.outfitId !== null ? s.w.outfits[s.you.outfitId] : undefined);
const sum = (n: number) => (s: Stage) => era(s.w, n);
addWords({
  /** Nothing. A gap after `"When?" ` would be given a capital, and this keeps the "he" or "she" behind it small. */
  knLow: () => '',
  knSetUp: (s) => dollars(sum(500)(s)),
  knStake: (s) => dollars(sum(120)(s)),
  knShare: (s) => dollars(sum(900)(s)),
});
const about = (ok: (w: Stage['w'], who: number, x: Record<string, number | string>) => boolean) => new ReasonPart({ yes: (c, x) => !!c.w.people[Number(x.who)] && ok(c.w, Number(x.who), x) }, true);

// ---------------------------------------------------------------- one of them heard

const unheard = { when: (s: Stage) => !isAlive(s.p('who')), ends: GONE };
const passed = (s: Stage) => heirState(s.w).passed.find((z) => z.id === s.n('who'));
const offCrew: When = (s) => { const p = s.p('who')!; return p.outfitId !== null && s.you.rank === 'boss' && !['capo', 'underboss', 'consigliere'].includes(p.rank); };
const LAMP = 'The light on the back step went off about two.';

const heard = new Short('heir_passed', {
  stamp: 'THE FAMILY', art: 'table', waits: null, auto: 'tell',
  cast: {
    who: new Named(), heir: new Named(),
    elder: about((w, who, x) => w.people[who].born < (w.people[Number(x.heir)]?.born ?? 0)),
    liked: about((w, who) => w.people[who].outfitId !== null),
  },
  title: `{who} heard`,
  words: `You said it was {heir}. {who} went on eating. Then {who.he} folded {who.his} napkin into a square, and the square into a smaller square, and said it was good lamb. {who.He}'s {who.age}[elder? , and {who.he} is the elder][liked? , and there are men who like {who.him}]. {who.He}'s on the back step now with a cigarette {who.he} isn't smoking.`,
  answers: {
    tell: {
      say: 'Go out there and say why', hint: 'It leans on you, and on what is between you. It might make it worse.',
      goes: [
        unheard,
        { odds: (s) => 0.3 + skill(s.you, 'presence') * 0.03 + loyalty(s.w, s.n('who'), s.you.id) / 250 - (has(s.p('who')!, 'proud') ? 0.15 : 0), does: [new Bond('who', 'told_why', 14)], ends: `You told {who.him} the truth, which took two cigarettes. {who.He} said {who.he}'d have picked {heir} too. {who.He} said it to the yard.` },
        { does: [new Slight('who', 'told_why', 6)], ends: `You got as far as "it isn't that you're not," and heard yourself. {who} said goodnight.` },
      ],
    },
    crew: {
      if: offCrew,
      say: `“You'll have a crew of your own”`,
      hint: [[(s) => !!crewBar(s.w, s.p('who')!), 'You have three years to make it true. {who.He} will count them.'], [(s) => !crewBar(s.w, s.p('who')!), 'You have three years to make it true, and you could do it this month from the House page.']],
      goes: [
        unheard,
        { when: (s) => !!passed(s), does: [(s) => { passed(s)!.due = s.w.day + 3 * 365; }, new Bond('who', 'promised_crew', 10)], ends: `{who} looked round then. "When?" {knLow}{who.he} said. You said soon. {who.He} nodded, and you saw {who.him} write it down somewhere behind {who.his} eyes.` },
        { ends: LAMP },
      ],
    },
    money: {
      say: 'Set {who.him} up in something ({knSetUp})', hint: '{who.He} will take it. {who.He} will know what it is for.',
      goes: [unheard, {
        does: [(s) => { const p = s.p('who')!, n = Math.min(sum(500)(s), Math.max(0, s.you.wealth)); pocket(s.w, n, `setting up ${nm(p)}`); p.wealth += n; }, new Owes('who', 'set_up', 8)],
        ends: `{who.He} bought a half share in a dry cleaner's. {who.He} does your shirts for nothing, and there's always one button gone.`,
      }],
    },
    none: { say: 'Leave {who.him} be', hint: '{who.He} will get over it, or {who.he} will not.', goes: [unheard, { ends: LAMP }] },
  },
}, { money: sum(500) });

// ---------------------------------------------------------------- how the one who was named is doing

const taught = { when: (s: Stage) => !isAlive(s.p('heir')) || !isAlive(s.p('teacher')) || namedHeir(s.w)?.id !== s.n('heir'), ends: GONE };
const learn = (s: Stage, key: 'nerve' | 'cunning' | 'acumen' | 'presence' | 'discretion') => { const h = s.p('heir')!; if (h.skills[key] < 18) h.skills[key]++; };
const lesson = (s: Stage) => (['cunning', 'discretion', 'nerve'] as const)[s.n('v')] ?? 'nerve';
const CAME = `{teacher.full} stopped by about {heir}. It isn't a complaint, {teacher.he} says.`;
const HOW = `"I can handle it how I'd handle it," says {teacher}, "or I can handle it like it's your blood. You tell me which."`;

const report = new Short('heir_lesson', {
  stamp: 'THE FAMILY', art: 'table', waits: 45, auto: 'hard',
  cast: { heir: new Named(), teacher: new Named(), v: given() },
  title: `How {heir} is doing`,
  words: [
    ['v:0', `${CAME} {heir} was sent to collect from a widow who runs a candy store, and came back without it. {heir.He} says she cried. {teacher} says she cries every month, and that she owns the building. ${HOW}`],
    ['v:1', `${CAME} {heir} lost {knStake} of {teacher.full}'s money at cards, to one of {teacher.his} own men, and tried to win it back with a watch that turned out to be {teacher}'s too. ${HOW}`],
    [(s) => s.n('v') > 1, `${CAME} Somebody in a full bar said {heir} was your errand {heir.boy}, out loud, and got a laugh. {heir} laughed too. Then {heir.he} went out and let the air out of all four of the man's tyres, and sat on the bonnet till he came out. ${HOW}`],
  ],
  answers: {
    hard: {
      say: '“Like anybody else”', hint: '{heir} will learn more, and like you less. The men will hear which you chose.',
      goes: [taught, {
        does: [(s) => { const h = s.p('heir')!, st = heirState(s.w); learn(s, lesson(s)); learn(s, 'presence'); st.served = (st.served ?? 0) + 3; h.standing = Math.min(100, h.standing + 2); }, new Slight('heir', 'hard_school', 7), new Esteem('teacher', 'hard_school', 10, 'heir')],
        ends: '{heir} swept out the club every morning for a month, with the men stepping over the broom. On the last day one of them lifted his feet for {heir.him}.',
      }],
    },
    soft: {
      say: '“Go easy”', hint: 'The kid will be grateful. So will nobody else.',
      goes: [taught, {
        does: [new Bond('heir', 'went_easy', 8), new Slight('teacher', 'went_easy', 6, 'heir'), (s) => { const st = heirState(s.w); st.served = Math.max(0, (st.served ?? 0) - 1); }],
        ends: `"Sure," said {teacher.full}, and put {teacher.his} hat on. "{heir.He}'s a nice kid."`,
      }],
    },
    self: {
      say: 'Come and see to it yourself ({knStake})', hint: 'It takes your money and your evening, and it is you the lesson comes from.',
      goes: [taught, {
        does: [(s) => { pocket(s.w, Math.min(sum(120)(s), Math.max(0, s.you.wealth)), `seeing to something for ${nm(s.p('heir'))}`); learn(s, lesson(s)); }, new Bond('heir', 'told_why', 12)],
        ends: `You took {heir.him} back there yourself and stood by the door while {heir.he} put it right. It took {heir.him} three tries to get the first word out. You didn't help. You bought {heir.him} a sandwich after.`,
      }],
    },
  },
}, { self: sum(120) });

// ---------------------------------------------------------------- the one who thought it would be him

const elsewhere = { when: (s: Stage) => { const p = s.p('who'), o = myOutfit(s); return !isAlive(p) || !o || p.outfitId !== o.id; }, ends: GONE };
const atTable = (s: Stage) => ['capo', 'underboss', 'consigliere'].includes(s.p('who')!.rank);
const sore = [new Slight('who', 'passed_over_heir', 12), (s: Stage) => startFaction(s.c, myOutfit(s)!, 'blood', s.p('who')!)];
const FINE = `{who} said that was fine. By the weekend there were six men drinking where {who.he} drinks who used to drink where you drink.`;

const brother = new Short('heir_brother', {
  stamp: 'THE CHAIR', art: 'door', waits: null, auto: 'money', formula: new Plea('who'),
  cast: { who: new Named() },
  title: `{who.full}, after the funeral`,
  words: `The chair's yours. It squeaks. {who.full} waited until the last car had gone. {who.He} thought it would be {who.him}. {who.He} thought so for years, and there are men who thought it with {who.him}. {who.He}'s standing where the visitors stand, with {who.his} coat on, and {who.he} wants to know what you've got for {who.him}.`,
  answers: {
    crew: {
      is: 'help', if: (s) => !atTable(s),
      say: '“A crew. Your own”', hint: '{who.He} sits at the table with you, where you can see {who.him}.',
      goes: [
        elsewhere,
        { when: (s) => !crewBar(s.w, s.p('who')!), does: [(s) => giveCrew(s.c, s.p('who')!), new Bond('who', 'given_crew', 20)], ends: `{who} took {who.his} coat off. {who.He} asked which end of the table, and you said whichever end wobbles, because one of them does.` },
        { is: 'refuse', does: sore, ends: FINE },
      ],
    },
    money: {
      is: 'half', say: '“Your share” ({knShare})', hint: 'It is less than the chair, and it is cash.',
      goes: [elsewhere, {
        does: [(s) => { const p = s.p('who')!, n = Math.min(sum(900)(s), Math.max(0, s.you.wealth)); pocket(s.w, n, `${nm(p)}'s share`); p.wealth += n; }, new Owes('who', 'set_up', 12)],
        ends: `{who} said it was generous. {who.He} said it twice, and the second time {who.he} was looking at the chair.`,
      }],
    },
    same: { is: 'refuse', say: '“The same as yesterday”', hint: '{who.He} stays where {who.he} is. {who.He} will find people to talk to about it.', goes: [elsewhere, { does: sore, ends: FINE }] },
    door: {
      is: 'refuse', say: '“The door”', hint: '{who.He} goes. Whoever is {who.his} goes with {who.him}.',
      goes: [elsewhere, { does: [new Shame('who', 'shown_door', 22), (s) => { s.x.said = walkOut(s.c, s.p('who')!); }], ends: '{knSaid}' }],
    },
  },
}, { crew: (s) => crewBar(s.w, s.p('who')!), money: sum(900) });

export const HEIR_LETTERS = [heard, report, brother];
