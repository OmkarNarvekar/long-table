// The marriage: the hours, the box in the closet, an illness, the in-laws, and what is found out.
import { Close, RING } from '../../directors/close';
import { slap, startAffair } from '../../acts';
import { dateOf } from '../../calendar';
import { addFacts, Fact } from '../../director';
import { die, wedding } from '../../life';
import { Later, NotePart, PersonPart, ReasonPart, SumPart } from '../../directors/parts';
import { activeFeud } from '../../hostility';
import { startScheme } from '../../schemes';
import { keepsATree } from '../../flavor';
import { has, year } from '../../scenekit';
import type { Person } from '../../types';
import { age, closeKin, isAlive, P, recompute, rel, skill } from '../../world';
import { Bond, Dread, Esteem, Health, Heat, Learns, Name, Owes, Shame, Slight, Standing } from '../results';
import type { Stage } from '../stage';
import { costs, FamilyCard, scene } from './card';
import { Child, Eldest, InLaw, Spouse } from './kin';

const HOME = 'AT HOME';

const hours = scene('hours', {
  mood: 'tense', size: 0.45,
  stamp: HOME, every: 30, weight: 2, needs: ['in the life', 'somebody at home'],
  cast: {
    wife: new Spouse(), cost: costs(150), dear: new SumPart((_c, x) => Number(x.cost) * 2),   // a bracelet costs twice what a dinner does
    kid: new Child({ optional: true, age: [5, 14] }),
    place: new ReasonPart(['the Rialto', 'Fifth Parade', 'Exchange Hill']),
  },
  title: `{wife} waited up`,
  words: [
    `It was four in the morning when you came in, and the kitchen light was on. {wife} was at the table in {wife.his} coat, with {wife.his} [a man? handbag|hat] in {wife.his} lap, like somebody waiting for a bus that stopped running years ago. {wife.He} did not ask where you had been. {wife.He} asked, very evenly, whether you planned to keep this up until the night you didn't come in at all.`,
    `The roast went cold again on Sunday. {wife} put it back in the oven, and then put it on the table, and then sat and watched it, and then put it in the icebox. When you came in at nine {wife.he} said only that [kid? {kid} had waited, and had asked whether you still lived there.|it had been a good roast.]`,
    `{wife} found a matchbook from a club on Gaslight Row in your jacket. It was nothing. It was business. It also had a girl in a feathered hat on the cover, which did not help. {wife.He} set it on the kitchen table without a word and went to bed. In the morning it was still there, square in the middle, next to the sugar bowl.`,
  ],
  answers: {
    night: { say: `"Saturday, just the two of us. A real dinner, downtown."`, cost: 'cost', hint: `{cost}, and a Saturday the men will have to do without you.`, does: [new Bond('wife', 'was_there', 14), new Standing(-1)], ends: `You took {wife.him} to the place with the tablecloths on {place} and the waiter remembered your name. {wife} laughed at something you said, the old laugh, and for an evening you were two people who had met at a dance.` },
    gift: { say: `"Bring home something from the good jeweller's."`, cost: 'dear', hint: `{dear}. It will be worn. It will not be mistaken for an answer.`, does: [new Bond('wife', 'gift', 6)], ends: [['a man', `{wife} wore the bracelet to church on Sunday and the other wives noticed it. She said thank you very nicely. She also said thank you very nicely to the butcher.`], ['!a man', `{wife} wore the cufflinks to church on Sunday and the other husbands noticed them. He said thank you very nicely. He also said thank you very nicely to the butcher.`]] },
    truth: {
      say: `"Sit down. I'll tell you some of it."`, hint: `Closer. Also one more person who knows a little of what you do.`, does: [new Bond('wife', 'told_truth', 12)],
      goes: [
        { when: (s) => !has(s.p('wife')!, 'honest'), odds: 0.15, does: [new Heat(2)], ends: `You told {wife.him} more than you meant to, at the kitchen table, at five in the morning. {wife.He} held your hand. A week later {wife.he} said something on the telephone that {wife.he} should not have, and you heard about it at the club. Nothing came of it. This time.` },
        { ends: `You told {wife.him} some of it: not names, not places. {wife.He} listened without interrupting, and at the end {wife.he} said, "All right," and put on the coffee. You have not been that close in years.` },
      ],
    },
    business: { say: `"This is the business. You knew who you married."`, hint: `True. It will be remembered that you said it.`, does: [new Slight('wife', 'not_there', 12)], ends: `{wife} nodded, the way you nod at a butcher who has told you the price of veal. {wife.He} has not waited up since. The kitchen light is off when you come in. You tell yourself that's what you wanted.` },
  },
});

const gunFound = scene('gun_found', {
  mood: 'tense', size: 0.55,
  stamp: HOME, every: 60, weight: 1.2, needs: ['in the life', 'somebody at home'],
  cast: {
    wife: new Spouse(), what: new ReasonPart({ pistol: ({ w }) => dateOf(w.day).m === 11 && keepsATree(w.people[w.player.charId].heritage) ? 2 : 0, money: () => 1 }), can: new SumPart((c, x) => costs(500).fits(c, x)[0][0] as number * 8),
    kid: new Child({ optional: true, age: [6, 16] }),
  },
  title: `{wife} found something`,
  words: [
    ['what:pistol', `{wife} was getting down the Christmas ornaments and found the pistol in the box with the angel for the top of the tree. {wife.He} put it on the kitchen table, on a dish towel, the way you would put down something dead. [kid? {kid} is at school.] {wife.He} wants it out of the house, and {wife.he} wants to know why it was in the box with the angel.`],
    ['what:money', `{wife} found the money: {can} in a coffee can behind the boiler, in bills that smell of somebody else's cellar. {wife.He} has not counted it. {wife.He} would like to know whose it is, and whether the men who own it know where the boiler is.`],
  ],
  answers: {
    move: {
      say: `"You are right. It goes to the club tonight."`, hint: `The house stays clean. You keep less near you.`, does: [new Bond('wife', 'listened', 10)],
      ends: [['what:pistol', `It went to the club that night, in a paper bag. {wife} washed the dish towel twice. The angel went on top of the tree as usual, and nobody else in the family ever knew.`], ['what:money', `It went to the club that night, in a paper bag, and the can went with it. {wife} bought a new can, and wrote COFFEE on it in capitals, and put coffee in it.`]],
    },
    keep: {
      say: [['what:pistol', `"It stays. It's there to protect the house."`], ['what:money', `"It stays. It's safer there than in a bank."`]], hint: `You keep it close, and the house gets quieter.`, does: [new Dread('wife', 'frightened_me', 8)],
      ends: [['what:pistol', `{wife} looked at you the way you look at a bill you cannot pay, and then put it back in the box, under the angel, {wife.self}. Every Christmas since, {wife.he} has been the one to get the ornaments down. {wife.He} does not let anybody help.`], ['what:money', `{wife} looked at you the way you look at a bill you cannot pay, and then put the lid on and put it back behind the boiler, {wife.self}. {wife.He} won't have the boiler man in now unless you are at home.`]],
    },
    show: {
      if: 'what:pistol', say: `"Then you had better learn how to use it."`, hint: `An unusual answer. Some [a man? wives|husbands] in this life have been very glad of it.`, does: [new Learns('wife', 'nerve', 3), new Bond('wife', 'trusted_me', 12)],
      ends: `You took {wife.him} out to the marshes past the airfield on a Sunday and set up bottles on a fence. {wife} hit four out of six, and then put the gun down and laughed, and then cried, and then hit six out of six. You are afraid of {wife.him} now, and you like it.`,
    },
    count: {
      if: 'what:money', say: `"Then sit down, and we'll count it together."`, hint: `An unusual answer. {wife.He} will know what there is, and that you told {wife.him}.`, does: [new Learns('wife', 'nerve', 3), new Bond('wife', 'trusted_me', 12)],
      ends: `You counted it on the kitchen table with the blind down. It came to forty dollars less than you had thought, and {wife} went through it again, faster than you, and found them. {wife.He} has kept the count since. You ask {wife.him}, now, before you take any out.`,
    },
  },
});

// ---------------------------------------------------------------- an illness

const GRAVE = { consumption: 'consumption', 'a growth': 'cancer', 'the heart': 'heart failure', 'the lungs': 'the lungs' } as Record<string, string>;
const AT_HOME = `{wife} died at home in the spring, in your bed, with the window open and the sounds of the street coming in, the way {wife.he} wanted. You were there. You held {wife.his} hand. {wife.He} said something at the end that you will not tell anybody.`;
/** It ends badly this often. `care` is how much the answer helped. */
const lost = (care: number, ends = AT_HOME) => ({ odds: (s: Stage) => (year(s.w) < 1950 ? 0.35 : 0.22) * care, does: [(s: Stage) => die(s.c, s.p('wife')!, GRAVE[String(s.x.ill)])], ends });
const nursed = (s: Stage) => { if (!has(s.you, 'widower')) new Esteem('wife', 'was_there', 10).run(s); };
const spouseIll = scene('spouse_ill', {
  mood: 'dark', size: 0.75,
  stamp: HOME, every: 120, weight: 0.7, needs: ['somebody at home'],
  cast: {
    wife: new Spouse({ age: [38, 120], once: ['sick', 15] }),
    ill: new ReasonPart({ consumption: ({ w }) => year(w) < 1950, 'a growth': () => 1, 'the heart': () => 1, 'the lungs': ({ w }) => year(w) >= 1950 }), cost: costs(2000),
  },
  title: `{wife} is ill`,
  words: `{wife} has been tired since the summer, and thin, and has been hiding both. On Monday {wife.he} fainted at the butcher's. The doctor says it is [ill:consumption? consumption, the word nobody in the neighbourhood says out loud.][ill:a growth? a growth. The doctor drew it for you on the back of a prescription pad, a circle, and then sat looking at the circle.][ill:the heart? the heart. Too much salt, too many stairs, too many nights waiting up.][ill:the lungs? the lungs.] There is a place in the mountains, a clinic with a famous man, where they have had results. There is also home.`,
  answers: {
    clinic: {
      say: `"The mountains. The famous man. Whatever it costs."`, cost: 'cost', hint: `{cost}. Months away from home. The best chance there is.`,
      goes: [
        lost(0.45, `{wife} died in the mountains in February, in a white room with a view of the snow, with you on the train somewhere between. The famous man wrote you a very kind letter. You burned it.`),
        { does: [new Health('wife', 30)], ends: `{wife} came home from the mountains in the summer, brown and strong and bossy, and complained about the soot for a week. The famous man sends a card every Christmas. You send him a case of {drink}.` },
      ],
    },
    home: {
      say: `"Home, with a nurse, and me."`, cost: ['cost', 5], hint: `{cost/5}, and your time[in the life?: you will not be much at the club|: a good deal of it].`, does: [new Standing(-2), new Bond('wife', 'nursed', 20)],
      goes: [lost(0.72), { does: [new Health('wife', 30), nursed], ends: `You read to {wife.him} in the evenings, the newspaper, the racing pages, anything. {wife.He} got better slowly and then all at once, the way the doctor said {wife.he} would not. Now {wife.he} says you were a terrible nurse, and smiles when {wife.he} says it.` }],
    },
    self: {
      say: `"Home. I'll do it. Show me how the medicine goes."`, hint: `It costs nothing but you. Do not expect to be [in the life? at the club|anywhere else] before the summer.`, does: [new Standing(-4), new Bond('wife', 'nursed', 22)],
      goes: [lost(0.95), { does: [new Health('wife', 30), nursed], ends: `You learned the spoons, and the hours, and how to change a sheet with somebody in it. Anybody who wanted you had to come up the stairs and want you quietly. {wife} got up in June and put everything in the kitchen back where it had been.` }],
    },
    pray: {
      say: [['ill:consumption', `"Fresh air, rest, and God."`], ['!ill:consumption', `"The doctor here, and God."`]], hint: `Free. Many people do it this way. Some of them recover.`,
      goes: [lost(1.3), { does: [new Health('wife', 30)], ends: `{wife} got better. The doctor says he does not understand it. {gran} understands it perfectly, and has said so to the whole parish.` }],
    },
  },
  auto: (s) => (s.you.wealth > s.n('cost') * 2 ? 'clinic' : 'home'),
});

// ---------------------------------------------------------------- temptation

const temptation = scene('temptation', {
  mood: 'tense', size: 0.5,
  stamp: 'AT NIGHT', art: 'stage', every: 48, needs: ['somebody at home'], weight: ({ you }) => (has(you, 'familyman') ? 0 : has(you, 'philanderer') ? 3 : 1),
  cast: {
    woman: new PersonPart({ age: [22, 38], also: (q, { w }) => { const you = w.people[w.player.charId]; return q.sex !== you.sex && q.spouse === undefined && q.hood === you.hood && q.houseId !== you.houseId; } }),
    wife: new Spouse({ optional: true }),
  },
  title: `{woman}`,
  words: [
    [(s) => ['singer', 'dancer', 'waitress', 'none', ''].includes(s.p('woman')!.role), `{woman.name} sings at a club on Gaslight Row on Fridays, and for three Fridays now {woman.he} has sung the last song of the night looking at your table. Tonight a waiter brought a note with an address on it, and the word "late".`],
    [(s) => s.holds('in the life') && ['clerk', 'bookkeeper'].includes(s.p('woman')!.role), `{woman.name} keeps the books at one of the places you collect from. {woman.He} is quick and funny and laughs at the right things, and tonight, when the others had gone, {woman.he} put a hand on your sleeve and left it there.`],
    `{woman.name} moved into the building across the street in the spring. You say good morning on the stoop. Last night {woman.he} said good night instead, in a way that was not the same thing at all.`,
  ],
  answers: {
    go: {
      say: `(Go.)`, hint: `An affair is a secret. Secrets in this life are currency, and not only yours to spend.`, does: [(s) => startAffair(s.c, s.you, s.p('woman')!)],
      ends: `It was late. It was later still when you went home, by the back stairs, past the sleeping super. Now there is a second key on your ring and a story that you will have to keep telling, consistently, for as long as this lasts.`,
    },
    no: { say: `(Go home.)`, hint: `Nothing happens. You will think about it.`, ends: `You went home. [wife? {wife} was asleep, and you stood in the bedroom door for a while looking at {wife.him}, the way you have not in years.] You think about it. Less, every month.` },
  },
});

// ---------------------------------------------------------------- the in-laws

/** Has he a place of his own, or an outfit's, where a relative could be given a chair? */
const PLACE = 'a place of his own';
addFacts(new Fact(PLACE, ({ w, p }) => (p.outfitId !== null && p.rank !== 'associate' && p.rank !== 'none') || w.venues.some((v) => v.manager === p.id || v.partner === p.id)));
const JOB = 'kind:job';
const inLaws = scene('in_laws', {
  mood: 'plain', size: 0.25,
  stamp: 'THE IN-LAWS', art: 'table', every: 60, weight: 1.3, needs: ['somebody at home'],
  cast: {
    wife: new Spouse(), pa: new InLaw('father', { optional: true }), ma: new InLaw('mouth', { optional: true, age: [21, 120] }),
    brother: new Close([RING.siblings, RING.siblingsMates, RING.nephews, RING.cousins], { to: 'wife', optional: true, sex: 'm', life: false, age: [18, 65] }),
    kind: new ReasonPart({ job: (_c, x) => (x.brother !== undefined ? 0.6 : 0), snub: (_c, x) => (x.ma !== undefined ? (x.brother !== undefined ? 0.4 : 1) : 0) }), cost: costs(300),
  },
  title: [[JOB, `{brother} needs a job`], ['kind:snub', `The in-laws`]],
  words: [
    [JOB, `{wife}'s {brother.kin} {brother} has lost another job, his third this year. {wife} has not asked you for anything. {wife.He} has mentioned it four times. {brother} is not a bad man, exactly. He is not a good worker, exactly, either. You have [a place of his own? places where a man can be given a job and a chair.|no place of your own to put him in, but you know people who do.]`],
    ['kind:snub', `{wife}'s family are having a christening, and the invitation came addressed only to {wife}. {wife.His} mother, {ma}, has never thought much of what you do, but {ma.he} has always been polite about it, in the way of people who know where their rent comes from in a hard year. This is not polite.`],
  ],
  answers: {
    front: { if: [JOB, PLACE], say: `"Give him something at one of our places. A desk, a title."`, hint: `Family on the payroll of a front. He will owe you, and he will be underfoot.`, does: [(s) => { s.p('brother')!.role = 'clerk'; }, new Owes('brother', 'gave_work', 12), new Bond('wife', 'generous', 10)], ends: `{brother} has a desk at the vending company now, and a title on the door that nobody can explain. He comes in at ten and leaves at four and is extremely loyal to you, in the way of a man who knows exactly how unemployable he is.` },
    broom: { if: [JOB, `!${PLACE}`], say: `"I'll speak to somebody. There's always a broom."`, hint: `It is a broom. He will owe you for it all the same.`, does: [new Owes('brother', 'gave_work', 8), new Bond('wife', 'generous', 7)], ends: `{brother} sweeps up at the pool hall now, five nights a week, for a man who was glad to be asked. He has opinions about the way the chalk is stored. {wife} tells people it is a position in entertainment.` },
    money: { if: JOB, say: `"Here. Tell him it is a loan."`, cost: 'cost', hint: `{cost}. Nobody will ever mention it again.`, does: [new Owes('brother', 'gift', 6), new Bond('wife', 'generous', 6)], ends: `It was a loan, everybody agreed. Nobody has ever mentioned it again, including {brother}, who borrowed again in the spring.` },
    no: { if: JOB, say: `"He can find his own job."`, hint: `{wife} will hear about it from the whole family.`, does: [new Slight('wife', 'turned_away', 8)], ends: `{brother} found work at a laundry, eventually. [ma? {ma} tells|The whole family tells] the story of how you would not help as if it were a parable, with a moral. You are the moral.` },
    go: { if: 'kind:snub', say: `"We go together, or nobody goes."`, hint: `A scene at a christening. You will be right.`, does: [new Bond('wife', 'stood_up', 4), new Name('menace', 1)], ends: `You both went. You stood at the back of the church in your best [a man? suit|coat] with your hands folded and your face perfectly pleasant, and nobody from {wife}'s side came within ten feet of you, and afterwards {ma} sent a note apologising for the mix-up with the envelope.` },
    word: { if: ['kind:snub', 'pa'], say: `"I will have a word with your father."`, hint: `You are a frightening person to have a word with.`, does: [new Shame('wife', 'threatened', 8)], ends: `You had a word with {wife}'s father. It was very short. The next invitation that came was addressed to the whole family, in a careful hand. {wife} found out, of course. {wife.He} did not say thank you.` },
    let: { if: 'kind:snub', say: `"Go. Give them my best."`, hint: `Gracious. Noticed.`, does: [new Esteem('wife', 'humble', 8), new Name('honour', 1)], ends: `{wife} went, and came home late and kissed you on the forehead, which {wife.he} does not usually do, and said {ma} had asked after you. {wife.He} was lying. You both knew it. It was kind.` },
  },
});

// ---------------------------------------------------------------- what is found out. These are news, and are told at once

const betrayed = new FamilyCard('betrayed_spouse', {
  stamp: HOME, waits: null,
  cast: { spouse: new PersonPart({ anywhere: true }), lover: new PersonPart({ anywhere: true }), kid: new Eldest({ optional: true, age: [0, 17], anywhere: true }) },
  gone: `It had settled itself before you could. One of the two was dead.`,
  title: `{spouse} and {lover}`,
  words: `Somebody's cousin saw them. Of course somebody's cousin saw them. You know about {spouse.full} and {lover.full}, you have known since yesterday, and you have not eaten since. {spouse} does not yet know that you know.`,
  answers: {
    kill: { say: `"{lover.name} doesn't see Easter."`, hint: `A murder plot. The neighbourhood will know why.`, does: [(s) => startScheme(s.c, 'murder', s.you, s.p('lover')!, 'the affair')], ends: `You have asked a friend to find out where {lover.he} drinks.` },
    confront: { say: `"Put them in a room together. I want to watch their faces."`, hint: `Ugly and loud, and then it is over. Maybe.`, does: [(s) => slap(s.c, s.you, s.p('lover')!), new Slight('spouse', 'insulted', 10)], ends: `The windows were open. The whole street heard, and by noon the baker had it in three versions, all of them worse.` },
    silent: { say: [['kid', `"Say nothing. For the children."`], ['!kid', `"Say nothing. Not a word."`]], hint: `You will carry it. They will not know you carry it.`, ends: `Supper was on the table at six, as always. You ate the veal. You tasted nothing, and said it was good.` },
  },
  auto: (s) => (has(s.you, 'hotblooded') || has(s.you, 'vindictive') ? 'kill' : 'silent'),
});

/** What the affair weighs with the one who found out. */
const eases = (act: string, by: number) => (s: Stage) => { const r = rel(s.w, s.p('spouse')!.id, s.you.id); for (const m of r.mems) if (m.act === act) m.w *= by; recompute(r); };
const affairFound = new FamilyCard('affair_found', {
  stamp: HOME, waits: null, cast: { spouse: new PersonPart({ anywhere: true }) },
  title: `Found out`,
  words: `{spouse.full} knows. {spouse.He} has not said a word to you in four days. Your supper is on the table at the usual hour, and nobody sits with you while you eat it.`,
  answers: {
    beg: { say: `"I was a fool. Tell me what it costs."`, hint: `Pride, for peace at home.`, does: [eases('affair_spouse', 0.6)], ends: `There were flowers from a cart on the corner, then a long silence, then supper. You paid for the flowers twice, once at the cart and once at the table.` },
    deny: { say: `"It is lies. Whoever told you, it is lies."`, hint: `Cunning. If it works it works.`, goes: [{ odds: (s) => 0.2 + skill(s.you, 'cunning') * 0.03, does: [eases('affair_spouse', 0.3)], ends: `{spouse.He} half believes you. Half is enough.` }, { ends: `It did not blow over. It went underground, the way a bad tooth does, and it will come up at Christmas.` }] },
    nothing: { say: `"Say nothing and keep your head down."`, hint: `It will not blow over by itself.`, ends: `It did not blow over. It went underground, the way a bad tooth does, and it will come up at Christmas.` },
  },
  auto: 'beg',
});

/** The woman of the two, whichever the player is, and the men of her family who are about. */
const her = (s: Stage): Person => (s.you.sex === 'f' ? s.you : s.p('lover')!);
const men = (s: Stage) => closeKin(s.w, her(s)).filter((m) => isAlive(m) && m.sex === 'm' && m.id !== s.you.id && m.id !== s.p('lover')!.id && age(s.w, m) >= 16);
const soften = (by: number) => (s: Stage) => { for (const m of men(s)) { const r = rel(s.w, m.id, s.you.id); for (const x of r.mems) if (x.act === 'courted_my_daughter') x.w *= by; recompute(r); } };
/** Whoever has to be asked. It is settled before the dice are thrown, because he is named in the ending. */
const asks = (s: Stage) => { const f = P(s.w, her(s).father), e = isAlive(f) ? f : men(s)[0]; if (e) s.x.elder = e.id; };
const willing = (s: Stage) => {
  const e = s.p('elder'), f = e ? rel(s.w, e.id, s.you.id).f : { affection: 0, respect: 0 }, free = !isAlive(P(s.w, s.you.spouse)) && !isAlive(P(s.w, s.p('lover')!.spouse));
  const score = f.affection * 0.4 + f.respect * 0.4 + s.you.standing * 0.3 + skill(s.you, 'presence') + (activeFeud(s.w, s.you.houseId, her(s).houseId) ? -10 : 0) + (s.n('pub') ? 6 : 0) + s.rng.gauss() * 10;
  return free && score > 8;
};
const OUT = `[pub:1?, and by now so does half the neighbourhood, with improvements]`;
const romanceFound = new FamilyCard('romance_found', {
  stamp: 'FOUND OUT', waits: null,
  cast: { lover: new PersonPart({ age: [14, 120], anywhere: true }), kin: new PersonPart({ optional: true, age: [0, 120], anywhere: true }), pub: new NotePart(() => 0), elder: new Later() },
  title: `{lover} and you, found out`,
  words: [
    [['kin', '!a man'], `It is out. {kin.full} knows about you and {lover}${OUT}. {kin.He} has not said a word to you, and passed you the bread all through Sunday dinner without once looking up.`],
    [['kin', 'a man'], `It is out. {kin.full} knows about you and {lover}${OUT}. {kin.He} has not said a word to you, and stood across the street from your door on Sunday for as long as it takes to smoke a cigarette.`],
    ['!kin', `It is out. Both families know about you and {lover}${OUT}. [a mother living? Your mother has started lighting candles.|The women on the stoop stop talking when you go by.]`],
  ],
  gone: `There is nobody left to answer for it.`,
  answers: {
    marry: {
      say: [['a man', `"I will go to the family myself. Hat in my hand, shoes shined."`], ['!a man', `"I will go to my family myself, and ask them to their faces."`]], hint: `Do it properly, while it can still be made into a marriage. Standing and presence decide it.`, does: [asks],
      goes: [
        { when: willing, does: [(s) => { const [g, b] = s.you.sex === 'm' ? [s.you, s.p('lover')!] : [s.p('lover')!, s.you]; wedding(s.c, g, b); }], ends: `[elder? {elder.full}|The family] heard you out in the front room with the door shut and a plate of untouched biscotti between you. The answer was yes in the end, and not warmly. At the wedding nobody said a word to you that was not a toast, and the toasts were long.` },
        { does: [new Shame('you', 'refused_hand', 8, 'elder')], ends: `[elder? {elder.full}|The family] heard you out, and said no, and offered you coffee on the way out. That was worse. The door is closed for now. Closed is not locked, and nobody is handing you the key.` },
      ],
    },
    end: {
      say: `"It is over. I will send word by somebody who can keep their mouth shut."`, hint: `Pride, for peace. It will cost some of both.`, does: [soften(0.5), (s) => { s.you.rep.honour = Math.max(0, s.you.rep.honour - 2); }],
      ends: `You sent word that it was over, by a woman they trust. It was received. Nothing was sent back, and in that family nothing sent back means yes. It will be a long time before anybody forgets, and longer before the aunts stop bringing it up.`,
    },
    brazen: {
      say: `(Nerve) "I will say it to their faces. On their own front step."`, hint: `If you carry it they will respect the nerve. If you do not, you will carry something else home.`,
      goes: [
        { odds: (s) => Math.max(0.1, Math.min(0.85, 0.35 + (skill(s.you, 'nerve') - 8) * 0.04 + s.you.standing / 300)), does: [soften(0.4), new Esteem(men, 'stood_by_her', 6)], ends: `You went to the house yourself, in daylight, [a man? with your hat in your hand,] and said it to their faces. Nobody offered you a chair. Nobody put a hand on you either, which you had been counting on less than you let on, and when you left somebody said to the others that at least you had come.` },
        { does: [(s) => { s.you.health = Math.max(10, s.you.health - 15); for (const m of men(s)) new Shame('you', 'beaten_at_door', 9, () => [m]).run(s); }], ends: `You said it on their step. They heard you out. Then two of them put you on the pavement, and the whole street leaned out of its windows to watch. You will walk funny for a week, and you will remember which of them kicked.` },
      ],
    },
  },
  auto: 'end',
});

export const MARRIAGE_CARDS: FamilyCard[] = [hours, gunFound, spouseIll, temptation, inLaws, betrayed, affairFound, romanceFound];
