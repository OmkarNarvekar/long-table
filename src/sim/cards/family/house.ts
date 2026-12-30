// The wider house: the old people, the dead, the brothers, the cousins off the boat, the feast table and the photograph, and the days
// that a house marks.
import { Close, kinTo, outranks, RING } from '../../directors/close';
import { reconcile } from '../../acts';
import { enlist } from '../../family';
import { yearOf } from '../../calendar';

import { die } from '../../life';
import { letStoryRest, performTelling } from '../../memory';
import { Later, NotePart, PersonPart, ReasonPart, SumPart, type AsksPerson } from '../../directors/parts';

import { oldPlace } from '../../flavor';
import { above, alive, asked, bossOf, crew, has, inLife, kids, mark, marked, newKin, outfitOf, price, sib, year, yearsAgo } from '../../scenekit';
import { numberWord } from '../../text';
import type { Person } from '../../types';
import { age, closeKin, feel, hatred, houseMembers, isAlive, remember, type Ctx } from '../../world';
import { Bond, both, Esteem, Health, Heat, Learns, Name, Owes, Pay, Shame, Slight, Standing, Wound, Written } from '../results';
import { addWords } from '../say';
import type { Stage } from '../stage';
import { Mates } from '../people';
import { askedFor, costs, FamilyCard, scene } from './card';
import { Departed, Eldest, InLaw, Keeper, KillerOf, MateOf, Parent, Sibling, Spouse } from './kin';

const me = ({ w }: Ctx) => w.people[w.player.charId];
/** Which town, of the four that a family from there might come from. */
const town = () => new ReasonPart(['0', '1', '2', '3']);
/** The wife or husband, and the children. */
const home = (s: Stage) => alive(s.w, [s.you.spouse ?? -1, ...s.you.children]);
/** Brothers and sisters too. */
const wide = (s: Stage) => [...home(s), ...sib(s.w, s.you)];

// ---------------------------------------------------------------- the old man, the old woman

/** How somebody gets home from New Harrow: down the line if home is down the line, by boat in the old days, and by air since. */
const passage = (s: Stage): Record<string, string> => {
  const h = s.p('old')!.heritage;
  return h === 'black' || h === 'anglo' ? { ask: 'been to the station and priced the ticket to the dollar', went: 'took the train down', back: 'a ham wrapped in a shirt' }
    : year(s.w) < 1958 ? { ask: 'been down to the shipping office and priced the passage to the dollar', went: 'sailed', back: 'a goat cheese nobody could get through customs' }
      : { ask: 'been to the travel agent on the avenue and priced the ticket to the dollar', went: 'flew out', back: 'a goat cheese nobody could get through customs' };
};
const line = (s: Stage) => (s.p('old') ?? s.you).heritage;
addWords({
  passage: (s, form) => passage(s)[form],
  /** The place that the family, or the old one, came from. */
  town: (s) => oldPlace(line(s), s.n('n')),
  homeward: (s) => `${line(s) === 'black' || line(s) === 'anglo' ? 'down home in' : 'back in'} ${oldPlace(line(s), s.n('n'))}`,
});
const LEAD = `{old} is {old.age} now, and has started announcing things at dinner like a judge reading a sentence.`;
const JAR = `The jar sat on the dresser all winter, with a list beside it in {old.his} own hand of who had put in and who had only said they would.`;
const wentHome = (jar: string) => [
  { odds: 0.5, does: [(s: Stage) => die(s.c, s.p('old')!, 'old age, in the place where it began')], ends: `${jar}{old} {passage.went} in April with a trunk of presents for people who were mostly dead. A letter came in the autumn, in a cousin's handwriting: {old.he} had died in {old.his} own bed in {town}, with the window open, and the whole place had walked behind the coffin.` },
  { ends: `${jar}{old} {passage.went} in April and came back in October, thinner and quieter, with {passage.back}. The place was smaller than {old.he} remembered, {old.he} said, and nobody knew {old.him}. {old.He} has stopped talking about going home. {old.He} talks about you, instead, to anybody on the stoop who will listen.` },
];
const quarrel = ({ w }: Ctx, s: Person) => hatred(w, w.player.charId, s.id) > 20 || hatred(w, s.id, w.player.charId) > 20;
const oldParent = scene('old_parent', {
  mood: 'warm', size: 0.5,
  stamp: 'THE OLD PEOPLE', every: 30, weight: 2,
  cast: {
    old: new Parent({ age: [70, 120] }), brother: new Sibling({ optional: true, also: (s, c) => quarrel(c, s) }),
    kind: new ReasonPart({ home: ({ w }, x) => yearOf(w.people[Number(x.old)].born) < 1905, live: () => 1, money: ({ w }) => inLife(w.people[w.player.charId]), peace: (_c, x) => (x.brother !== undefined ? 2 : 0) }),
    n: town(), cost: costs(600), part: askedFor(300), wife: new Spouse({ optional: true }), sister: new Sibling({ sex: 'f', optional: true, age: [18, 120] }),
  },
  title: `{old} has something to ask`,
  words: [
    ['kind:home', `${LEAD} {old.He} wants to go home: {homeward}, to the place {old.he} left at nineteen, to see it once more and to be buried there when the time comes. {old.He} has {passage.ask}. {old.He} cannot pay it.`],
    ['kind:live', `${LEAD} The stairs at the old apartment are too much now. {old.He} fell on the landing in March and lay there an hour before the neighbour found {old.him}. {old.He} would never ask to come and live with you. {old.He} has asked everybody else to ask you.`],
    ['kind:money', `${LEAD} {old.He} has found out, from a cousin with a big mouth, what you do, or enough of it to lose {old.his} appetite. {old.He} put an envelope of your money back on the table, the money you send every month, and said {old.he} will not eat bread that was bought that way.`],
    ['kind:peace', `${LEAD} {old.He} wants one thing before {old.he} dies. {old.He} wants you and {brother} at the same table, at {feastday}, speaking to each other like family. {old.He} said it in front of everybody, so that you cannot pretend not to have heard.`],
  ],
  answers: {
    send: { if: 'kind:home', say: `"Go. First class, and a little for the people there."`, cost: 'cost', hint: `{cost}. {old.He} may not come back. That may be the point.`, does: [new Bond('old', 'paid_my_way', 20), new Name('generosity', 2)], goes: wentHome('') },
    share: { if: 'kind:home', say: `"Everybody puts in. We start a jar."`, hint: `About {part} from you by the time it is full. It will take until spring, and {old.he} will count it.`, does: [new Pay('part'), new Bond('old', 'paid_my_way', 13)], goes: wentHome(`${JAR} `) },
    stay: { if: 'kind:home', say: `"[a child? Your grandchildren are here.|Your family is here.] Your place is here."`, hint: `{old.He} will stay. {old.He} will look at the harbour a lot.`, does: [new Slight('old', 'forbade', 8)], ends: `{old} stayed. On fine evenings {old.he} walks down to the water and looks out past the island, at nothing you can see.` },
    take: {
      if: 'kind:live', say: `"The back bedroom is yours."`, hint: `One more at the table, for good. [wife? {wife} may have views.]`,
      does: [new Bond('old', 'took_me_in', 18), (s) => { const m = s.p('wife'); if (m && !has(m, 'patient')) new Slight('wife', 'not_there', 6).run(s); }, new Bond((s) => kids(s.w, s.you).filter((q) => age(s.w, q) < 16), 'grew_up_with_me', 8, 'old')],
      ends: `{old} came with two suitcases and a sewing machine and a picture of [catholic? a saint|{old.his} own mother]. Within a month everybody in the house was talking the way {old.he} does, the kitchen was run on different lines, and nobody was allowed to touch the thermostat. [wife? {wife} has opinions about this {wife.he} keeps to the bedroom.]`,
    },
    nurse: { if: 'kind:live', say: `"We will pay a woman to come in every day."`, cost: ['cost', 2], hint: `{cost/2} a year, roughly. Kind, and at a distance.`, does: [new Bond('old', 'generous', 8)], ends: `A widow from the parish comes every morning now and stays until the supper dishes are done. {old} complains about her cooking to everybody and cleans every plate.` },
    no: {
      if: 'kind:live', say: `"[sister? {sister} has more room than I do.|The Little Sisters by the river have a room.]"`, hint: `Sensible. Not forgotten.`, does: [new Wound('old', 'turned_away', 14)],
      ends: `{old} went to [sister? your sister's|the Little Sisters by the river, who take in old people and ask no questions]. {old.He} tells the story of the landing, and the hour, and whose house {old.he} could not come to, at every family occasion. {old.He} tells it well.`,
    },
    respect: { if: 'kind:money', say: `"Then I won't send money. I'll send groceries. Nobody argues with a ham."`, hint: `Pride for pride. Respect, both ways.`, does: [new Esteem('old', 'humble', 10)], ends: `Every Friday a boy from the grocery delivers a box to {old}'s door, paid for in advance, by whom nobody says. {old.He} sends the boy back with a tip and a message for you that is always the same: {old.he} is praying for you.` },
    insist: { if: 'kind:money', say: `"Take it. It's what pays for the roof over your head."`, hint: `True. Unkind.`, does: [new Wound('old', 'shamed', 10)], ends: `{old} took the envelope, because {old.he} had to. {old.He} has not looked you in the eye since. At [catholic? Mass {old.he} sits at the other end of the pew|weddings {old.he} sits at the other table].` },
    confess: {
      if: 'kind:money', say: `"Sit down. Let me tell you why."`, hint: `The old people have seen worse where they came from. Some of them.`,
      goes: [
        { odds: 0.6, does: [new Bond('old', 'told_truth', 14)], ends: `You told {old.him} the shape of it and none of the names. {old} listened, and at the end {old.he} said that there were men like you where {old.he} grew up too, and that {old.his} own father had gone to one of them once, when there was nothing else to be done. {old.He} took the envelope.` },
        { does: [new Heat(2), new Wound('old', 'shamed', 6)], ends: `You told {old.him}, and {old.he} told [catholic? the priest, in confession|a friend, in confidence], which should have been the end of it. {old} also told the woman across the landing, who has never kept anything in her life.` },
      ],
    },
    peace: {
      if: ['kind:peace', 'brother'], say: `"For you, I'll sit down with {brother.him}. Not for {brother.him}. For you."`, hint: `A reconciliation, at the old one's table. It may hold.`,
      does: [(s) => reconcile(s.c, s.you, s.p('brother')!, `at ${s.p('old')!.first}'s table`), new Bond('old', 'kept_word', 16), new Written(`{you} and {brother.full} made peace at {old}'s table.`, both('brother', 'old'), { public: true })],
      ends: `You sat across from {brother} at {feastday}. Neither of you said anything worth repeating. Then {old} made you shake hands over the {drink}, hard, with both of {old.his} own hands on top, and {brother} held on a moment longer than {brother.he} had to, and it was done.`,
    },
    pretend: { if: ['kind:peace', 'brother'], say: `"I'll be polite. Don't ask me to pass {brother.him} the salt."`, hint: `One evening of manners. Nothing changes.`, does: [new Bond('old', 'kept_word', 4)], ends: `You were polite. So was {brother}. You passed each other the bread like two men defusing it. {old} watched the two of you all evening and said nothing, and when you left {old.he} kissed you and said, "That is not what I asked for."` },
    refuse: { if: 'kind:peace', say: `"Not even for you."`, hint: `The old one will not ask again.`, does: [new Wound('old', 'broke_word', 12)], ends: `{old} did not ask again. {old.He} sat at the head of the table at {feastday} with one chair empty on {old.his} left, and ate very little.` },
  },
});

// ---------------------------------------------------------------- the day of the dead

/** Whoever left the flowers: somebody at the club who thinks well of the player, or one of the family. */
class Flowers extends Mates { protected pool(c: Ctx) { const p = me(c); return [...crew(c.w, p, (q) => feel(c.w, q.id, p.id).affection > 10), ...sib(c.w, p)]; } }
const VISIT = `It is {span} since {dead} died. The family went up to the cemetery on Sunday with flowers [an old woman in the family? and a folding chair for {gran}], and stood around the stone in their good coats.`;
const anniversary = scene('anniversary', {
  mood: 'dark', size: 0.65,
  stamp: 'THE DEAD', art: 'church', every: 48, weight: 1.5,
  cast: {
    dead: new Departed((q, { w }) => w.day - q.died! > 365 && w.day - q.died! < 30 * 365 && q.cause !== 'witsec', { once: ['anniv', 8] }),
    killer: new KillerOf('dead'), who: new Flowers({ optional: true }), asker: new Keeper({ optional: true }), eldest: new Eldest({ optional: true, age: [8, 60] }),
    span: new NotePart(({ w }, x) => { const n = yearsAgo(w, w.people[Number(x.dead)].died!); return n === 1 ? 'a year' : `${numberWord(n)} years`; }),
  },
  title: `{dead}, {span} on`,
  words: [
    ['killer', `${VISIT} On the way back to the car, [asker? {asker}|somebody] asked, in a quiet voice, whether {killer.name} still walks around {killer.hood} in the daylight. Everyone in the car heard.`],
    ['!killer', `${VISIT} Somebody had already been there. There were fresh flowers on the stone, expensive ones, with no card. Nobody in the family will say who.`],
  ],
  answers: {
    vow: {
      if: 'killer', say: `"{killer.name} will not see the next one."`, hint: `Said over a grave, in front of the whole family. You can't take it back.`,
      does: [
        (s) => { const k = s.p('killer')!, d = s.p('dead')!; s.you.ambition = { kind: 'avenge', target: k.id, since: s.w.day }; for (const m of wide(s)) if (m.id !== k.id) remember(s.w, m.id, k.id, { kind: 'wound', act: 'killed_kin', victim: d.id, w: 10 }); },
        new Name('menace', 2), new Written(`At {dead}'s grave, {you} swore that {killer.full} would not live another year.`, 'killer', { weight: 2 }),
      ],
      ends: `You said it over the stone, flat[a man?, with your hat in your hand]. Nobody said anything after. [an old woman in the family? {Gran} shut her eyes.] [eldest? {eldest} looked at you the whole way home like you had grown six inches.]`,
    },
    rest: { if: 'killer', say: `"It's finished. Let the dead rest."`, hint: `The family may let it rest. The family may not.`, does: [new Name('honour', 2)], ends: `You said it at the car, and then again at dinner, so that it would be heard. The younger ones looked relieved. [an old woman in the family? {Gran} said nothing and lit another candle.]` },
    find: {
      if: '!killer', say: `"Find out who left the flowers."`, hint: `A small mystery. Maybe not small.`,
      goes: [
        { when: 'who', odds: 0.7, does: [new Esteem('you', 'remembered', 10, 'who')], ends: `It took a week. The florist on the avenue described a {who.man} in a grey hat who came every year on the same day and paid cash: {who.full}. {who.He} has never once mentioned {dead} to you. You have not mentioned the flowers to {who.him}.` },
        { ends: `The florist remembered a woman in a veil who paid cash and did not leave a name. Nobody in the family knows any woman in a veil. {dead} took more with {dead.him} than any of you knew.` },
      ],
    },
    quiet: { say: `(Say nothing. Light a candle.)`, hint: `[killer? Nothing changes.|Some things are better not known.]`, ends: [['catholic', `You lit a candle at {parish} on the way home, and put two quarters in the box, and then a third for luck. Nobody knows if it counts.`], ['!catholic', `You lit a candle in the kitchen window when you got home, and sat with it until it was down to the saucer. Nobody knows if it counts.`]] },
  },
});

// ---------------------------------------------------------------- the brothers

const DEBT = `He owes {cost} to [rival? {rival.name}, who is with {rival.outfit}|a shylock on the avenue]`;
const brotherDebt = scene('brother_debt', {
  mood: 'tense', size: 0.65,
  stamp: 'A DEBT', art: 'cards', every: 36, weight: 2,
  cast: {
    brother: new Sibling({ sex: 'm', age: [18, 65] }), mate: new MateOf('brother'),
    rival: new PersonPart({ sex: 'm', optional: true, life: true, also: (q, { w }, x) => q.outfitId !== me({ w } as Ctx).outfitId && ['soldier', 'capo'].includes(q.rank) && q.hood === w.people[Number(x.brother)].hood }),
    owed: new ReasonPart(Array.from({ length: 13 }, (_, i) => String(8 + i))), cost: new SumPart((c, x) => asked(c.w, me(c), Number(x.owed) * 100)), half: new SumPart((_c, x) => Math.round(Number(x.cost) / 20) * 10),
  },
  title: `{brother} owes money`,
  words: [
    `{brother} came by the house on a weeknight, which he never does, and sat in the kitchen turning his hat round and round. ${DEBT}. It was cards, and then it was the vig on the cards, and then it was the vig on the vig. They came to his work on Friday. He did not come to ask you for anything, he says. He came to tell you, in case.`,
    ['mate', `{brother}'s {mate.wife} telephoned you at [in the life? the club|work], which nobody does, and said "Christ, finally" when you picked up. {brother} has not been home for two nights. ${DEBT}, and {mate} found the marker in his good jacket, and now he is hiding somewhere, and {mate.he} would like you to find him before they do.`],
  ],
  answers: {
    pay: {
      if: (s) => s.you.wealth >= s.n('cost'), say: `"I'll pay it. Tonight. And then you and me are going to have a talk about cards."`, cost: 'cost', hint: `{cost}. {brother} will owe you instead.`, does: [new Owes('brother', 'paid_debts', 18)],
      ends: `You paid it in cash, in a diner, to a man who counted it twice and then shook your hand like you had done something admirable. {brother} cried, which he has not done since [a father buried? your father's funeral|he was nine], and swore off cards. [mate? {mate} sent a cake.]`,
    },
    half: { if: (s) => s.you.wealth < s.n('cost'), say: `"I have half. They will take half, and they will wait for the rest."`, cost: 'half', hint: `{half}. Shylocks do wait. They charge for it.`, does: [new Owes('brother', 'paid_debts', 13)], ends: `They took the half, on a Friday, in a diner, and gave you a receipt, which you had not known they did. {brother} found the rest a little at a time, and the vig on it, and by the winter it was finished. He has not held a card since. He watches other people's hands at weddings.` },
    lean: {
      if: ['rival', 'in the life'], say: `"I will talk to {rival.name}."`, hint: `A visit from you to a man from another outfit, about family. He may see it as a courtesy, or as an insult.`,
      goes: [
        { odds: (s) => 0.5 + (s.you.standing - s.p('rival')!.standing) / 100, does: [new Owes('brother', 'stood_up', 14), new Name('menace', 1), new Esteem('rival', 'did_business', 4)], ends: `You met {rival} at a social club in neutral territory and talked about everything except money for an hour. At the end of the hour he tore up the marker in front of you and said he hadn't known whose brother it was. He knew. It's what men say.` },
        { does: [new Shame('rival', 'went_over_head', 10), new Pay('cost', 2)], ends: `{rival} heard you out and then said that a debt is a debt, and that he would take half now as a courtesy, from you, and that in future your brother should be more careful where he sits down. You paid it. He will tell people you came to him.` },
      ],
    },
    walk: {
      say: `"I will walk you to work until it is settled."`, hint: `It costs a month of early mornings. They do not like doing it in front of family.`,
      goes: [
        { odds: (s) => 0.68 + (s.you.skills.nerve - 8) * 0.02, does: [new Owes('brother', 'stood_up', 14), new Bond('brother', 'was_there', 8)], ends: `You walked him to the gate every morning for five weeks. For the first three there was a man in a parked car across from it with a newspaper, and by the end he was nodding to you. {brother} found the money a bit at a time. He tells people that he misses the walk.` },
        { does: [new Health('brother', -10), new Health('you', -10), new Owes('brother', 'stood_up', 18)], ends: `They came on the second Tuesday, three of them, before it was light. You got one of them down, and then you were down. {brother} was sick in the gutter, and then he got you up. They said afterwards that it was square, because of the trouble. You had a tooth out. He paid for the dentist.` },
      ],
    },
    learn: {
      say: `"Let him sweat. He's a grown man."`, hint: `Hard. Possibly right. Shylocks are not known for patience.`,
      goes: [
        { odds: 0.45, does: [new Health('brother', -25), new Wound('brother', 'not_there', 18)], ends: `They found {brother} on a Friday, outside his work. He will walk again, the doctor says, with a cane. He hasn't said a word to you about it. He keeps the cane by the front door, where you can see it.` },
        { does: [new Slight('brother', 'turned_away', 10)], ends: `{brother} found the money somewhere: [mate? {mate}'s people,] a second job, a cousin in Jersey who sells ice and talks about opera. It took a year. He paid it off. He has not been to the house since.` },
      ],
    },
  },
});

/** The one over the player: a capo, or failing that the boss. */
class Above extends PersonPart { constructor() { super({ optional: true, age: [16, 120] }); } protected pool(c: Ctx) { const p = above(c.w, me(c)); return p ? [p] : []; } }
const loose = (q: Person) => has(q, 'drinker') || has(q, 'gambler') || q.skills.discretion < 9;
const brotherTalks = scene('brother_talks', {
  mood: 'tense', size: 0.7,
  stamp: 'A WORRY', art: 'bar', every: 48, weight: 1.6, needs: ['in the life'],
  cast: { brother: new Sibling({ sex: 'm', life: true, also: (q, c) => q.outfitId === me(c).outfitId && q.rank !== 'none' && loose(q) }), over: new Above() },
  title: `{brother} talks when he drinks`,
  words: `A bartender who owes you came round the back of the club to say it once and never again: {brother} has been drinking at his place on weeknights and talking. Nothing specific, yet. Names, places, who is angry at whom. There was a man at the end of the bar two nights running who was not drinking at all.`,
  answers: {
    talk: {
      say: `"I'll talk to him. [a man? Brother to brother.|He still listens to his sister.]"`, hint: `He may listen. He may be insulted.`,
      goes: [
        { odds: (s) => 0.55 + feel(s.w, s.p('brother')!.id, s.you.id).respect / 150, does: [new Learns('brother', 'discretion', 3), new Esteem('brother', 'told_truth', 8)], ends: `You took {brother} for a walk along the river and told him what the bartender said. He was angry, and then he was quiet, and then he said he had not known about the man at the end of the bar. He drinks at home now.` },
        { does: [new Wound('brother', 'shamed', 10), new Heat(4, 'brother')], ends: `{brother} told you to mind your own business, loudly, on the sidewalk, and went back to the bar that same night to prove he could. The man at the end of the bar was there.` },
      ],
    },
    dry: { say: `"Send him to the country to dry out. The farm upstate."`, hint: `Two months away. He will know why, and so will everyone else.`, does: [new Health('brother', 6), new Learns('brother', 'discretion', 2), new Slight('brother', 'shamed', 8), new Standing(1)], ends: `{brother} spent two months on a chicken farm upstate owned by a man who owes the family, milking goats and being furious. He came back ten pounds heavier and does not drink on weeknights. He has not forgiven you. He has not got into trouble, either.` },
    cover: { say: `"Say nothing. Keep him away from anything that matters."`, hint: `Quiet. Every week he does not know something is a week the man at the bar does not learn it.`, does: [new Bond('brother', 'covered_for', 6), new Heat(3, 'brother')], ends: `You made sure {brother} was not in the room for anything that mattered. He noticed, eventually, and thought it was because you did not respect him, and drank more. The man at the end of the bar stopped coming after a while. You do not know why. That is what worries you.` },
    report: { if: 'over', say: `"Tell {over}. It is not mine to hide."`, hint: `The right thing, by the rules. Your brother will find out who told.`, does: [new Wound('brother', 'sold_out', 22), new Standing(2), new Esteem('over', 'warned_boss', 8)], ends: `You told {over}, because it was the rule. {brother} was taken off everything and told why, and by whom. He came to your house afterwards and stood on the stoop and did not ring the bell, and then went away again.` },
  },
});

// ---------------------------------------------------------------- the cousin off the boat

/** The cousin, before there is a name to go with the letter. */
const NEW: Record<string, [string, string]> = { he: ['he', 'she'], He: ['He', 'She'], him: ['him', 'her'], his: ['his', 'her'], Boy: ['A boy', 'A girl'] };
addWords({
  newcomer: (s, form) => NEW[form][s.x.sex === 'm' ? 0 : 1],
  arrival: (s) => (['black', 'anglo'].includes(s.you.heritage) ? 'got off the train at the terminal' : s.you.heritage === 'puertorican' ? (year(s.w) < 1946 ? 'got off the boat' : 'got off the night flight') : 'came through the immigration hall'),
});
const FROM = `{newcomer.Boy} from {town}, your mother's cousin's grandchild, {arrival} yesterday with a cardboard suitcase and your address on a piece of paper.`;
const arrives = (role: (m: boolean) => string) => (s: Stage) => {
  const m = s.x.sex === 'm', q = newKin(s.c, s.you, m ? 'm' : 'f', s.n('age'), role(m));
  q.traits = q.traits.filter((t) => t !== 'collegeman'); if (!q.traits.includes('offtheboat')) q.traits.push('offtheboat');
  s.x.cousin = q.id;
  for (const d of [new Owes('cousin', 'sent_for', 18), new Bond('cousin', 'took_me_in', 12), new Written(`{cousin.full} came to the city from {town} and went to {you}'s house.`, 'cousin')]) d.run(s);
};
const cousin = scene('cousin', {
  mood: 'warm', size: 0.35,
  stamp: 'OFF THE BOAT', art: 'piers', every: 72, weight: ({ w }) => (year(w) < 1965 ? 1.6 : 0.7), needs: ['over twenty-five'],
  cast: { n: town(), sex: new ReasonPart({ m: () => 3, f: () => 1 }), age: new ReasonPart(['17', '18', '19', '20', '21', '22', '23', '24']), wife: new Spouse({ optional: true }), cousin: new Later() },
  title: `A cousin from [from down home? down home|the old country]`,
  words: [
    `${FROM} {newcomer.He} is {age}, speaks [English from home? when {newcomer.he} is spoken to|a little English], and has a letter from the family that says, in so many words: this one is yours now.`,
    `${FROM} The letter that came with {newcomer.him} is three pages long and mostly blessings. The last line says {newcomer.he} is a hard worker and has nowhere else to go.`,
  ],
  answers: {
    life: { if: ['in the life', 'sex:m'], say: `"{newcomer.He} can work for us."`, hint: `Into the life, as an associate. Blood is the best vouching there is.`, does: [arrives(() => 'clerk'), (s) => { const o = outfitOf(s.w, s.you); if (o) enlist(s.c, o, s.p('cousin')!, s.you); }], ends: `{cousin} started at the club the next week, sweeping up and running errands and watching everything. He learns fast. He calls you by a word from home that means something between [a man? uncle and lord|aunt and queen], and he means it.` },
    honest: { say: `"I will find {newcomer.him} honest work, and a room."`, hint: `A job in a shop or a factory. A good start.`, does: [arrives((m) => (m ? 'dockworker' : 'seamstress'))], ends: `You found {cousin} a place [sex:m? on the piers, with a foreman who owes you|at a dress factory on the Flats, with a forelady who owes you], and a room with a widow two streets over. {cousin.He} comes to Sunday dinner and eats {sunday} as if {cousin.he} had been starving for a year, which {cousin.he} had.` },
    house: { say: `"{newcomer.He} lives with us until {newcomer.he} is on {newcomer.his} feet."`, hint: `Another plate at the table. Family is family.`, does: [arrives(() => 'clerk'), new Bond('cousin', 'took_me_in', 10)], ends: `{cousin} sleeps on the folding bed in the front room and is up before anybody to light the stove. [a child who understands? The children adore {cousin.him}.] [wife? {wife}|Everybody] says it is like having another child, and does not say it as a complaint.` },
    send: { say: `"There are cousins in Chicago with more room."`, hint: `A ticket west. The letter will be talked about.`, does: [new Name('generosity', -1)], ends: `You bought the ticket and put twenty dollars in {newcomer.his} hand at the station. The letter you wrote back home was very short. The one that came back, months later, was shorter.` },
  },
});

// ---------------------------------------------------------------- the photograph

const together = (whom: (s: Stage) => Person[]) => new Bond((s) => whom(s).filter((m) => m.id !== s.x.out), 'was_there', 3);
const photograph = scene('photograph', {
  mood: 'light', size: 0.25,
  stamp: 'THE HOUSE', every: 120, weight: 0.8, needs: ['three at home'],
  cast: { cost: costs(120), out: new Sibling({ optional: true, also: (b, { w }) => hatred(w, w.player.charId, b.id) > 15 }), wife: new Spouse({ optional: true }) },
  title: `The family photograph`,
  words: `[an old woman in the family? {Gran} wants|Everybody has been saying there ought to be] a photograph of the whole family at {studio}, before anybody else dies or gets married or goes to prison. The photographer has a painted background of a garden that does not exist anywhere in {borough}. The question is who stands in it.`,
  answers: {
    all: { say: `"Everybody. Brothers, sisters, cousins. All of us."`, cost: 'cost', hint: `{cost}. Forty people on four rows of benches.`, does: [new Bond(wide, 'was_there', 3), new Written(`The {house} family photograph of {year}: four rows of them, in front of a painted garden.`, wide, { public: true })], ends: `It took the photographer an hour to arrange you all, and a baby cried in every plate but one. That is the one on every mantel in the family now: four rows of people in their best clothes, in front of a garden that does not exist, looking like they will all live forever.` },
    not: {
      if: 'out', say: `"Everybody except {out}."`, cost: 'cost', hint: `{cost}. The picture will last longer than the quarrel. So will the gap in it.`, does: [together(wide), new Wound('out', 'shamed', 14), new Written(`The {house} family photograph of {year}. {out} is not in it.`, 'out', { public: true })],
      ends: `In the photograph everybody is looking at the camera [a mother living? except your mother, who is looking at the place on the end of the second row where {out} should be.|, and there is a place on the end of the second row where {out} should be.] Copies went to every branch of the family. {out} did not get one.`,
    },
    house: { say: `"Just this house."`, cost: ['cost', 3], hint: `{cost/3}. A small picture for the mantel.`, does: [new Bond(home, 'was_there', 3), new Written(`The {house} family photograph of {year}: one house of them, in front of a painted garden.`, home, { public: true })], ends: `The picture is on the mantel now: you, [wife? {wife}|the children], everybody in their best, nobody smiling, because nobody told them they could. In thirty years it will be the only picture anyone has of some of you.` },
    box: { say: `"Borrow a box camera and take it on the roof."`, hint: `Free. Everybody squinting into the sun.`, does: [new Bond(wide, 'was_there', 3), new Written(`A photograph of the {house}s on the roof, {year}, everybody squinting.`, wide)], ends: `The picture came out crooked, with the water tank in one corner and half of somebody's thumb in the other, and everybody squinting into the sun. It is the one people take down from the wall to show visitors.` },
  },
});

// ---------------------------------------------------------------- the feast

class Boss extends PersonPart { constructor() { super({ optional: true, sex: 'm', age: [16, 120] }); } protected pool(c: Ctx) { const p = bossOf(c.w, me(c)); return p ? [p] : []; } }
const FEAST = `{Feastday} is at your house this year, and {keeper} has been cooking since Tuesday. There is room for two more at the table[a child who understands?, if the children sit on the piano bench].`;
const feastTable = scene('feast_table', {
  mood: 'warm', size: 0.3,
  stamp: 'THE TABLE AT HOME', art: 'table', every: 24, weight: 12, needs: ['the feast this month'],
  cast: {
    pal: new Mates({ optional: true, sex: 'm', age: [16, 29], also: (q) => q.spouse === undefined && !q.children.length }),
    foe: new Sibling({ optional: true, also: (b, { w }) => hatred(w, w.player.charId, b.id) > 10 }), boss: new Boss(), wife: new MateOf('boss'),
    kind: new ReasonPart({ lonely: (_c, x) => x.pal !== undefined, enemy: (_c, x) => x.foe !== undefined, boss: (_c, x) => x.boss !== undefined && x.wife !== undefined, plain: (_c, x) => x.pal === undefined && x.foe === undefined && x.wife === undefined }),
    alone: new ReasonPart({ yes: ({ w }, x) => x.pal !== undefined && !closeKin(w, w.people[Number(x.pal)]).some(isAlive) }, true),
    loose: new Close([RING.matesSiblings, RING.siblingsMates, RING.uncles, RING.cousins, RING.nephews, RING.friends], { optional: true, sex: 'm', age: [18, 90], never: [outranks, kinTo('boss')] }), topic: new ReasonPart(['docks', 'union', 'election']),
  },
  title: `{Feast}`,
  words: [
    ['kind:lonely', `${FEAST} {pal.name} from the crew has nobody to sit down with[alone?: his people are all in the old country or in the ground|, and will not say why he isn't going home to his own people]. He will spend the night at the club with the radio, unless somebody asks him.`],
    ['kind:enemy', `${FEAST} {foe} has not been asked in years, since the thing nobody talks about. {Gran} has asked, very casually, whether {foe.he} will be coming.`],
    ['kind:boss', `${FEAST} {boss.name}'s {wife.wife} has let it be known, through the wives, that they have no plans this year.`],
    ['kind:plain', `${FEAST} It is the one night of the year when the whole family is in one room, and everybody is on their best behaviour, which in your family is not saying much.`],
  ],
  answers: {
    ask: {
      if: '!kind:plain',
      say: [['kind:lonely', `"Tell {pal} to come. He is family tonight."`], ['kind:enemy', `"Ask {foe}. It's {feastday}. Even we can stand each other for one night."`], ['kind:boss', `"Invite {boss} and his {wife.wife}."`]],
      hint: [['kind:lonely', `A small thing. Men remember small things.`], ['kind:enemy', `Maybe the beginning of the end of it. Maybe a scene at the table.`], ['kind:boss', `An honour to have him. A risk, if it goes wrong at the table.`]],
      goes: [
        { when: ['kind:lonely', 'pal'], does: [new Owes('pal', 'took_me_in', 14), new Esteem('pal', 'generous', 6)], ends: `{pal} came with a cake from the good bakery and his shoes shined like a boy on his first day at school. He did not say much. He helped with the dishes without being asked. At the door he shook your hand and could not get the words out, so he did not try.` },
        { when: ['kind:enemy', 'foe'], odds: (s) => 0.55 + feel(s.w, s.p('foe')!.id, s.you.id).affection / 200, does: [(s) => reconcile(s.c, s.you, s.p('foe')!, 'over the holiday dinner')], ends: `{foe} came late and stood in the doorway with {foe.his} hat on until {gran} got up and took it off {foe.his} head. Nobody said anything about the thing. You poured {foe.him} {drink.a} and {foe.he} drank it, and that was that.` },
        { when: ['kind:enemy', 'foe'], does: [new Wound('foe', 'shamed', 8)], ends: `{foe} came, and drank too much, and said the thing nobody says, at the table, in front of everybody. {Gran} left the room. {foe} left the house. Next year, nobody will suggest it.` },
        { when: ['kind:boss', 'boss', 'wife'], odds: 0.65, does: [new Standing(3), new Bond('boss', 'took_me_in', 8)], ends: `{boss} came with {wife} and two bottles of wine older than [a child who understands? your children|the building]. He praised {sunday}, had some more of it, and told a story about his own father that made {gran} laugh until she cried. Every man at the club knew about it by Monday.` },
        { when: ['kind:boss', 'boss'], does: [new Slight('boss', 'shamed', 6)], ends: `{boss} came. [loose? Your {loose.kin} {loose}|The man from upstairs], who had been drinking since noon, asked him at the table whether it was true what they said about the {topic}. Nobody breathed. {boss} smiled and said he did not read the newspapers. He left early.` },
        { ends: `Nobody came, in the end. You ate {sunday} for three days.` },
      ],
    },
    no: {
      say: [['kind:lonely', `"Family only."`], ['kind:enemy', `"Not in my house."`], ['kind:boss', `"The boss has his own family."`], ['kind:plain', `Go on`]],
      hint: [['kind:lonely', `The way it has always been.`], ['kind:enemy', `The quarrel goes on another year.`], ['kind:boss', `Safer. Smaller.`]],
      ends: [['kind:plain', `The {game} went on until two in the morning. Nobody was killed. By the standards of the family, a great success.`], ['!kind:plain', `It was a good night, the way they are: too much {drink}, {game} until two, an uncle asleep in the armchair. Nobody mentioned the empty chairs.`]],
    },
  },
});

// ---------------------------------------------------------------- the house at the shore

const shoreHouse = scene('shore_house', {
  mood: 'light', size: 0.4,
  stamp: 'THE HOUSE', art: 'piers', every: 240, needs: ['a child who understands'],
  weight: ({ w, you }) => (!marked(w, `shore:${you.houseId}`) && you.wealth > price(w, 6000) && year(w) >= 1922 ? 1 : 0),
  cast: { cost: costs(5000), place: new NotePart(({ w }) => (year(w) < 1950 ? 'a bungalow on the beach at Sorrel Island, with a porch and an outdoor shower' : 'a house on the water out past the airfield, with a dock and a lawn going down to it')) },
  title: `A house by the sea`,
  words: `{keeper} has been looking at {place}. It is for sale by a family that has had a bad year, which in this city means somebody lost at the track or at the table. Every summer the men from [in the life? the club|work] send their families out to the shore for August, and every summer [one child? your child asks|your children ask] why they cannot go too.`,
  answers: {
    buy: {
      say: `"Buy it. Cash."`, cost: 'cost', hint: `{cost}. A place for the summers, and for the family to gather. [in the life? Also a place the police do not know.]`,
      does: [(s) => mark(s.w, `shore:${s.you.houseId}`), new Bond(home, 'generous', 6), new Written(`The {house}s bought a house by the sea.`, undefined, { public: true })],
      ends: `The house smells of salt and old wood and somebody else's summers. The children ran straight down to the water in their clothes. That night you sat on the porch with {drink.a} and listened to the sea and did not think about the city at all, for the best part of an hour.`,
    },
    rent: { say: `"We will rent something for August."`, cost: ['cost', 25], hint: `{cost/25}. A week at a time.`, ends: `You rented a cottage for August with a leaking roof, a view of the parking lot and a landlady who counted the towels. The children thought it was the best place in the world.` },
    no: { say: `"The city is good enough for us."`, hint: `The children will go on asking.`, does: [new Slight(home, 'forbade', 2)], ends: `The children spent August on the roof of the building with a hose and a tin bath. It was fine. They will not remember it as fine.` },
  },
});

// ---------------------------------------------------------------- the days that a house marks

/** What whoever raised it wrote, or said. */
const given = () => new NotePart(() => '');
class Telling extends FamilyCard { protected date() { return ''; } }
const telling = new Telling('telling', {
  stamp: 'THE TELLING', art: 'table', waits: 10, cast: { occasion: given(), text: given(), elder: new PersonPart({ you: true, age: [45, 120], anywhere: true }) },
  title: `{occasion}`, words: `{text}`, gone: `There was nobody old enough to tell it.`,
  answers: {
    tell: {
      say: `"Tell it again. They must never forget."`, hint: `The young will carry the grievance further.`,
      does: [(s) => { s.x.elder = performTelling(s.c, s.w.player.houseId, 'holiday')?.elder.id ?? ''; }],
      goes: [{ when: 'elder', ends: `{elder} told it standing up, with the hands, and more detail than the last time. The [a child who understands? children|young ones] listened with their mouths open.` }, { ends: `There was nobody left who wanted to hear it.` }],
    },
    rest: {
      say: `"Enough. Let it rest this year. Pass the bread."`, hint: `The young will forget some of it. Some of the old ones will not forgive you for it.`,
      does: [(s) => letStoryRest(s.w, s.w.player.houseId), new Slight((s) => houseMembers(s.w, s.w.player.houseId).filter((m) => age(s.w, m) >= 55 && has(m, 'vindictive')), 'insulted', 8)],
      ends: `The young ones talked about baseball. The old ones said nothing, and ate twice as much as usual to have something to do with their mouths.`,
    },
  },
  auto: 'tell',
});

const cameOfAge = new FamilyCard('came_of_age', {
  stamp: 'COMING OF AGE', art: 'church', waits: null, title: `{you.first} comes of age`,
  words: `{you} is {you.age}. The family kept the house the way you would have kept it, or close. The envelopes went out. The old debts were remembered, and the old grudges got dusted off every Sunday after [catholic? Mass|dinner]. Nobody on the street forgot whose house it was.\n\nNow it is {you.theirs} to run.`,
  answers: { ok: { say: `"Take it up."` } },
});
/** It is for whoever is left: there is no player to tell it to. */
class LastPage extends FamilyCard { get anybody() { return true; } }
const houseEnded = new LastPage('house_ended', {
  stamp: 'THE END', art: 'church', waits: null, cast: { dead: new Departed(() => true) }, title: `The end of the house`,
  words: `{dead.full} is dead, and there is nobody left of the house to carry the name. The phone stops ringing. The book is closed.`,
  answers: { ok: { say: `"Turn to the last page."` } },
});

export const HOUSE_CARDS: FamilyCard[] = [oldParent, anniversary, brotherDebt, brotherTalks, cousin, photograph, feastTable, shoreHouse, telling, cameOfAge, houseEnded];

