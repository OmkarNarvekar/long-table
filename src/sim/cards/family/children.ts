// The children: a first rite, a fever, the ones who want in and the ones who want out, and the first grandchild.
import { enlist } from '../../family';
import { die } from '../../life';
import { TRADE } from '../../data/trades';
import { NotePart, PersonPart, ReasonPart, SumPart } from '../../directors/parts';
import { rite } from '../../flavor';
import { alive, askedOf, bossOf, has, leaveLife, outfitOf, price, year } from '../../scenekit';
import { specialities } from '../../trades';
import type { Stage } from '../stage';
import { Bond, both, Esteem, Health, Heat, Learns, Name, Pay, Shame, Slight, Standing, Wound, Written } from '../results';
import { costs, FamilyCard, scene } from './card';
import { Child, Grandchild, MateOf, Spouse } from './kin';
import { age, isAlive } from '../../world';

const CHILDREN = 'THE CHILDREN';
const wife = () => new Spouse({ optional: true });
const capo = () => new PersonPart({ optional: true, also: (p, { w }) => p.id === w.people[w.player.charId].capo, age: [16, 99] });
export const boss = (optional = true) => new PersonPart({ optional, age: [16, 99], also: (p, { w }) => bossOf(w, w.people[w.player.charId])?.id === p.id });

/** What came in on the tray, for a party that cost so much. */
const envelopes = (s: Stage) => {
  const cost = s.n('cost'), got = s.holds('in the life') ? Math.round(cost * (0.5 + s.you.standing / 80) * s.rng.int(80, 120) / 100) : Math.round(cost * 0.3);
  s.you.wealth += got;
  s.x.tray = Math.max(6, Math.round(got / Math.max(10, price(s.w, 25))));
};
const tray = () => new NotePart(() => 6);

const firstRite = scene('rite', {
  mood: 'warm', size: 0.35,
  stamp: CHILDREN, art: 'church', every: 6, weight: 4,
  cast: {
    kid: new Child({ once: 'rite', also: (k, { w }) => { const r = rite(w.people[w.player.charId].heritage), a = age(w, k); return !!r && a >= r.ages[0] && a <= r.ages[1] && (!r.sons || k.sex === 'm'); } }),
    cost: costs(700), tray: tray(), boss: boss(),
  },
  title: `{kid}'s {rite}`,
  words: [
    `{kid} has been practising for a month: the walk, the words, where to put {kid.his} hands. {keeper} has bought {rite.dress}. The question at the kitchen table is the party. In this neighbourhood a {rite} is also an audit. Everybody counts the envelopes, and everybody remembers who sent a card with nothing in it.`,
    `The {rite} is on Sunday at the {rite.place}. {kid} is terrified of getting the words wrong and walks round the apartment whispering them like a bookie reciting the card at Belmont. {gran} has asked twice where the party will be, in the voice that means she has already picked the hall and is waiting to see if you are smart enough to agree.`,
    [(s) => rite(s.you.heritage)?.place === 'synagogue', `{kid} came home from the last lesson with a new prayer book, a stomach ache, and the names of every child whose father has rented a hall. {kid.He} didn't ask for anything. {kid.He} just read the names out at dinner, slowly.`],
    [(s) => rite(s.you.heritage)?.place !== 'synagogue', `{kid} came home from the last lesson with a holy card, a stomach ache, and the names of every child whose father has rented a hall. {kid.He} didn't ask for anything. {kid.He} just read the names out at dinner, slowly.`],
  ],
  answers: {
    hall: {
      say: `"{Rite.party}. Everybody comes."`, cost: 'cost', does: [new Bond('kid', 'was_there', 12), new Name('generosity', 2), envelopes, (s) => { if (s.holds('in the life')) new Standing(2).run(s); }, new Written(`{kid.full} made {kid.his} {rite}. There were {tray} envelopes on the tray.`, 'kid', { public: true })],
      hint: [['in the life', `{cost}. The men will come with envelopes, and the neighbourhood will see who sits where.`], ['!in the life', `{cost}. The whole street will come, with envelopes, and see who sits where.`]],
      ends: `The band played until the manager flicked the lights off and on. There were {tray} envelopes on the silver tray, and {keeper} counted them twice. {kid} danced with every uncle in the family and fell asleep in the car with {kid.his} shoes in {kid.his} lap.`,
    },
    home: {
      say: `"Family, at the house. We don't need a band."`, cost: ['cost', 7], hint: `{cost/7}. Small and warm. Some uncle will say it was cheap, but only to his wife.`, does: [new Bond('kid', 'was_there', 8)],
      ends: `{gran} cooked for three days. {kid} sat at the head of the table for the first time in {kid.his} life and was allowed a thimble of {drink}, and made a face, and asked for another.`,
    },
    mass: {
      say: [['catholic', `"The Mass, and cake at home after."`], ['!catholic', `"The service, and cake at home after."`]], if: (s) => s.you.wealth < s.n('cost') / 7, hint: `Free. The neighbours will bring a dish each, the way they do.`, does: [new Bond('kid', 'was_there', 6)],
      ends: `There was no hall and no band. The neighbours came up the stairs one after another with a covered dish each, and {kid} sat on the fire escape in {rite.dress} eating cake off a saucer and receiving visitors like a bishop.`,
    },
    boss: {
      say: `"Ask {boss.name} to come."`, if: ['boss', 'in the life'], cost: 'cost', hint: `An honour if {boss.he} comes. A message if {boss.he} does not.`,
      does: [new Bond('kid', 'was_there', 12), new Name('generosity', 2), envelopes],
      goes: [
        {
          odds: (s) => 0.35 + s.you.standing / 150,
          does: [new Standing(4), new Esteem('kid', 'honoured_me', 8, 'boss'), new Bond('boss', 'at_mass', 6), new Written(`{boss.full} came to the {rite} of {kid.full}, and sat at the family table.`, both('boss', 'kid'), { public: true })],
          ends: `{boss.name} came, late, with two men who waited by the door. {boss.He} kissed {kid} on both cheeks and put an envelope in {kid.his} hand that {kid.he} was not allowed to open until {boss.he} had gone. Everybody in the hall saw where {boss.he} sat. There were {tray} envelopes on the tray before the night was out.`,
        },
        {
          does: [new Slight('you', 'sent_regrets', 6, 'boss')],
          ends: [
            [(s) => rite(s.you.heritage)?.place === 'synagogue', `{boss.name} sent {boss.his} regrets and a silver cup in a box from the good jeweller's. Everybody in the hall read the card over your shoulder. There were {tray} envelopes on the tray all the same, and the band played until the manager flicked the lights.`],
            [(s) => rite(s.you.heritage)?.place !== 'synagogue', `{boss.name} sent {boss.his} regrets and a silver rosary in a box from the good jeweller's. Everybody in the hall read the card over your shoulder. There were {tray} envelopes on the tray all the same, and the band played until the manager flicked the lights.`],
          ],
        },
      ],
    },
  },
  auto: (s) => (s.you.wealth >= s.n('cost') * 3 ? 'hall' : 'home'),
});

// ---------------------------------------------------------------- the fever

const NAMELESS = 'a fever nobody can name';
/** The first way that it can go, whatever was done about it, and the second. `care` is how much it helped. */
const dies = (care: number, hand: string) => ({
  odds: (s: Stage) => (year(s.w) < 1945 ? 0.09 : year(s.w) < 1965 ? 0.04 : 0.012) * care,
  does: [(s: Stage) => die(s.c, s.p('kid')!, s.x.ill === NAMELESS ? 'a fever' : String(s.x.ill))],
  ends: `{kid} died on the fourth night, a little before the milk wagons, with {kid.his} hand in ${hand}. The whole street came to the house. Men you have threatened came, and took off their hats, and did not know what to say, and said it anyway.`,
});
const weaker = (odds: number) => [
  { when: 'ill:polio', does: [new Health('kid', -18)], ends: `{kid} lived. {kid.He} came home from the hospital in the autumn with a brace on {kid.his} left leg and a way of looking at the other children on the stoop that {kid.he} did not have before.` },
  { odds, does: [new Health('kid', -18)], ends: `The fever broke on the fifth day. {kid} was thin and white for the rest of the winter, and the doctor says {kid.his} heart will not be as strong as it should have been. {kid.He} is alive. {keeper} went to church every morning for a month.` },
];
const fever = scene('fever', {
  mood: 'dark', size: 0.75,
  stamp: CHILDREN, every: 30, weight: ({ w }) => (year(w) < 1950 ? 2 : 0.8),
  cast: {
    kid: new Child({ age: [0, 12], once: ['fever', 3] }),
    ill: new ReasonPart({
      'scarlet fever': ({ w }) => year(w) < 1945, diphtheria: ({ w }) => year(w) < 1945, polio: ({ w }) => year(w) >= 1945 && year(w) < 1958, 'rheumatic fever': ({ w }) => year(w) >= 1945 && year(w) < 1958,
      meningitis: ({ w }) => year(w) >= 1958, pneumonia: () => 1, [NAMELESS]: ({ w }) => year(w) >= 1958,
    }),
    cost: costs(400), capo: capo(),
  },
  title: `{kid} is sick`,
  words: `[ill:polio? It is the summer of the polio. The pools are closed and the mothers keep the children off the stoops. On Thursday {kid} said {kid.his} neck was stiff, and on Friday {kid.he} could not lift {kid.his} leg out of bed.|{kid} has had a fever since Thursday. Tonight it went up again, and {kid.he} does not know where {kid.he} is.] [somebody at home? {keeper} has been|You have been] sitting on the edge of the bed with a basin and a cloth since dinner. The doctor from the corner came with his bag and his cold hands, listened to the chest, kept his coat on, and said the words [ill:${NAMELESS}? "we will have to see"|"{ill}"] low, out in the hall, so the child would not hear.`,
  answers: {
    best: {
      say: `"Get me the best man in the city. Tonight. I don't care what he costs."`, cost: 'cost', hint: `{cost}. The professor from the hospital on Fifth Parade, who does not make house calls and will make this one.`,
      goes: [dies(0.3, `somebody's`), ...weaker(0.1), { ends: `The professor came at midnight in a fur collar, looked at {kid} for two minutes, wrote out something in Latin and asked for his fee in cash. By the morning the fever had broken. You will never know whether it was him.` }],
    },
    sit: {
      say: `"Cancel everything. Tell them I'm sitting with my kid."`, hint: [['in the life', `The corner doctor, and you, all night, every night. The men will have to wait for you. Some of them will not like it.`], ['!in the life', `The corner doctor, and you, all night, every night. Everything else will have to wait.`]],
      does: [new Bond('kid', 'was_there', 18), (s) => { if (s.holds('in the life')) { new Standing(-2).run(s); new Slight('capo', 'put_family_first', 4).run(s); } }],
      goes: [dies(0.75, 'yours'), ...weaker(0.25), { ends: `You sat by the bed for four nights. On the fifth morning {kid} woke up hungry and asked why you were there. You said you had nothing better to do. {kid.He} will remember that, all {kid.his} life, and not the fever.` }],
    },
    doctor: {
      say: `"Pay the corner doctor to stay."`, cost: ['cost', 5], hint: `{cost/5}. He is a good doctor. He is a tired one.`,
      goes: [dies(0.85, `somebody's`), ...weaker(0.25), { ends: `The corner doctor slept in a chair in the kitchen for three nights and on the fourth the fever broke. He would not take more than you had agreed. {kid} was back on the stoop in a week.` }],
    },
    pray: {
      say: `"Light the candles. It is in God's hands."`, hint: `Free. The women of the street will pray with you, and the neighbours will bring food.`,
      does: [new Esteem((s) => alive(s.w, [s.you.spouse ?? -1, s.you.mother ?? -1]).filter((m) => has(m, 'devout')), 'at_mass', 5)],
      goes: [dies(1.4, `somebody's`), ...weaker(0.25), { ends: `The women of the street said their prayers in shifts. On the fifth day the fever broke, the way fevers sometimes do. The old women on the stoop say it was the candles. The doctor does not say anything.` }],
    },
  },
  auto: (s) => (s.you.wealth >= s.n('cost') * 2 ? 'best' : 'doctor'),
});

// ---------------------------------------------------------------- a son who wants in

const joins = (s: Stage) => enlist(s.c, outfitOf(s.w, s.you)!, s.p('son')!, s.you);
const sonIn = scene('son_in', {
  mood: 'tense', size: 0.7,
  stamp: CHILDREN, art: 'table', every: 24, weight: 2.5, needs: ['in the life', 'an outfit', 'people of his own'],
  cast: { son: new Child({ sex: 'm', life: false, age: [16, 22], once: 'son_in' }), wife: wife(), cost: costs(900) },
  title: `{son} wants in`,
  words: [
    `{son} waited until the house was asleep, then came and stood in the kitchen doorway in his undershirt. He has been running numbers for a boy on the avenue for six months, he says; he did not ask, because he knew what you would say. Now he is asking. He wants to work for you, or for your people, properly. He is {son.age}. You were younger. [wife? {wife} has made you promise, more than once, that this would never happen.]`,
    ['a capo over him', `You heard it first from your own capo: your boy {son} has been seen around the club, being useful, carrying things nobody asked him to carry. Tonight he came to you himself. He does not want to be a clerk or a lawyer or whatever it is [wife? {wife} has|you have] in mind. He wants what you have.`],
    ['!a capo over him', `You heard it first at the club: your boy {son} has been seen there, being useful, carrying things nobody asked him to carry. Tonight he came to you himself. He does not want to be a clerk or a lawyer or whatever it is [wife? {wife} has|you have] in mind. He wants what you have.`],
  ],
  answers: {
    in: {
      say: [['wife', `"All right. But you do what you're told, and you don't breathe a word to your {wife.father}."`], ['!wife', `"All right. But you do what you're told, and you don't breathe a word at home."`]], hint: `He becomes an associate of your outfit. He will be proud. He will be in it.`,
      does: [joins, new Bond('son', 'brought_in', 14), new Wound('wife', 'brought_in', 16), new Written(`{son.full} came into the life under his {you.father}.`, 'son')],
      ends: `{son} kissed your hand, which he has never done, and went out to tell his friends. [wife? {wife} heard it from the kitchen. {wife.He} put down the pot and did not pick it up again for an hour.]`,
    },
    test: {
      say: `"Do one thing for me first. Then we'll see what you're made of."`, hint: `A small errand with real risk. If he does well, he is in, and the men will have seen it.`,
      goes: [
        {
          odds: (s) => 0.55 + (s.p('son')!.skills.nerve + s.p('son')!.skills.cunning - 20) * 0.025,
          does: [joins, (s) => { const b = s.p('son')!; b.standing = Math.max(b.standing, 8); }, new Esteem('you', 'stood_up', 8, 'son'), new Bond('son', 'brought_in', 14), new Wound('wife', 'brought_in', 16), new Written(`{son.full} came into the life under his {you.father}.`, 'son')],
          ends: `You sent {son} to collect from a man who does not like to pay. He came back with all of it and a cut on his knuckle he would not explain. The men at the club had already heard. He is in. [wife? {wife} did not speak to you for a week.]`,
        },
        { does: [new Heat(6, 'son'), new Bond('son', 'was_there', 4)], ends: `You sent {son} to collect from a man who does not like to pay. The man did not pay, and {son} came home with a black eye and nothing else, and could not look at you. "Next year," you said. He heard what you meant.` },
      ],
    },
    school: {
      say: `"You're going to college. I'm paying, and you're going, and you can hate me from a dormitory."`, cost: 'cost', hint: `{cost}. He is kept out of the life for good. He may thank you, in twenty years.`,
      does: [(s) => { const b = s.p('son')!; b.legit = true; b.role = 'student'; }, new Learns('son', 'acumen', 2), new Bond('wife', 'kept_out', 18), new Slight('son', 'kept_out', 10)],
      ends: `{son} went upstate to the college in September, angry, in the suit you bought him. [wife? {wife} cried on the platform, and then laughed.] He writes every second week. The letters are getting longer.`,
    },
    no: {
      say: `"Over my dead body. And in this business that is closer than you think."`, hint: `He stays out, for now. Boys who are told no do not always stay told.`,
      does: [new Slight('son', 'kept_out', 12), new Bond('wife', 'kept_out', 10)],
      goes: [
        { odds: 0.3, ends: `{son} said "Yes, {papa}," and was running numbers for somebody else's people by the end of the month. You found out from a man in another family, who thought you knew.` },
        { ends: `{son} said "Yes, {papa}," in a voice you remember using yourself. He has stopped coming to the club. He has not stopped thinking about it.` },
      ],
    },
  },
  auto: 'no',
});

// ---------------------------------------------------------------- a son who wants out

const leaves = (clean: boolean) => [(s: Stage) => { leaveLife(s.c, s.p('son')!, clean); if (!clean) s.p('son')!.legit = false; }, new Bond('son', 'kept_out', 16), new Bond('wife', 'kept_out', 10), new Written(`{son.full} left the life, with his {you.father}'s blessing.`, 'son')];
const sonOut = scene('son_out', {
  mood: 'warm', size: 0.65,
  stamp: CHILDREN, art: 'table', every: 36, weight: 1.5,
  cast: { son: new Child({ sex: 'm', age: [16, 30], once: 'son_out', also: (k, { w }) => k.rank === 'associate' && k.outfitId === w.people[w.player.charId].outfitId }), wife: wife(), where: new ReasonPart(['the docks', 'the avenue', 'the freight road']) },
  title: `{son} wants out`,
  words: [
    [(s) => s.p('son')!.spouse === undefined, `{son} asked to see you somewhere that was not the club, so you walked by the river. He has met a girl from another borough whose father owns a lumber yard. The father has offered him a job, a real one, with his name on a door. He wants to take it. He wants your blessing to stop being what he is.`],
    `{son} has been sick to his stomach every morning since the thing on {where}. He told you in the car, looking straight ahead. He is not built for it, he says. He would rather be ashamed of that than of the other thing.`,
    `{son} has been taking classes at night, it turns out: accounting, at the college downtown. He passed the examination. He did not tell anybody because he did not think anybody would care. Now there is a firm that wants him, and he is asking you.`,
  ],
  answers: {
    go: { say: `"Go. And do not come back to the club, not even to visit."`, hint: `He leaves the life with your blessing. He was only an associate; it can still be done.`, does: leaves(true), ends: `{son} left on a Saturday. He shook hands with the men at the club like a man shipping out. Some of them said he was lucky. Others said it the way you say it to a man going into the hospital. He sends a card at {feastday}.` },
    half: { say: `"Take the job. Keep your ears open for us."`, hint: `He leaves, and he stays useful. Nobody is ever all the way out.`, does: leaves(false), ends: `{son} took the job. Once a month he has dinner at the house, and after dinner the two of you take a walk, and he tells you what he has heard. He is good at it. He hates that he is good at it.` },
    stay: { say: `"Nobody leaves because his stomach hurts. You stay."`, hint: `He stays. He will do what he is told. He will remember being told.`, does: [new Wound('son', 'forbade', 14), new Standing(1)], ends: `{son} nodded and went back to work. He does it well enough. He no longer looks at you when you come into a room, the way he used to, to see if you are watching.` },
  },
});

// ---------------------------------------------------------------- a daughter who wants a life

const SCHOOL = 'what:law,business,college';
const learns = (s: Stage) => { if (s.holds(SCHOOL)) new Learns('daughter', 'acumen', 2).run(s); s.p('daughter')!.legit = true; };
const dear = (x: { what?: unknown }) => x.what === 'law' || x.what === 'college';
const daughterWants = scene('daughter_wants', {
  mood: 'warm', size: 0.5,
  stamp: CHILDREN, every: 24, weight: 2,
  cast: {
    daughter: new Child({ sex: 'f', age: [16, 22], once: 'dwants', also: (k) => k.spouse === undefined }),
    what: new ReasonPart({
      nurse: ({ w }) => year(w) < 1970, singer: () => 1, teacher: ({ w }) => year(w) < 1945, stewardess: ({ w }) => year(w) >= 1945 && year(w) < 1970,
      college: ({ w }) => year(w) >= 1945, law: ({ w }) => year(w) >= 1970, business: ({ w }) => year(w) >= 1970,
    }),
    cost: new SumPart(({ w }, x) => price(w, dear(x) ? 1200 : 400)),
    part: new SumPart(({ w }, x) => Math.min(Number(x.cost) / 2, askedOf(w, w.people[w.player.charId], dear(x) ? 600 : 200))),
  },
  title: `What {daughter} wants`,
  words: [
    ['what:nurse', `{daughter} wants to train as a nurse at the hospital across the river. She would live in the nurses' residence for three years, which means not living at home, which means not living where you can see her. She has already filled out the form. She needs your signature and the fee.`],
    ['what:singer', `{daughter} has been singing at a club on Gaslight Row on Thursday nights under another name. You found out because the man who owns the club [in the life? is afraid of you and] came to tell you himself, hat in hand. She is good, he says. She is very good. A man from a record company has been in twice.`],
    [['what:teacher', 'catholic'], `{daughter} wants to go to the normal school and be a teacher. The sisters at the parish school say she is the cleverest girl they have had in twenty years, and they have written you a letter saying so, in the most beautiful handwriting you have ever seen.`],
    [['what:teacher', '!catholic'], `{daughter} wants to go to the normal school and be a teacher. Her own teachers say she is the cleverest girl they have had in twenty years, and they have written you a letter saying so, in the most beautiful handwriting you have ever seen.`],
    ['what:stewardess', `{daughter} wants to fly. The airline is hiring girls with good teeth and good posture, and she has both, and a letter saying she can start in Chicago in the spring. Chicago.`],
    ['what:law', `{daughter} has been accepted to the law school. She did not tell you she had applied. She says she wants to be a lawyer, and when you asked her what kind, she looked at you for a long time and said: the kind that knows how it all works.`],
    ['what:business', `{daughter} wants to go to the business school downtown, the one with the glass doors. She has been reading the financial pages at the breakfast table for a year. She thinks the family's money is in the wrong places, and she has a list.`],
    ['what:college', `{daughter} has been accepted to the college. The tuition is more than some men on the avenue earn in a year. She wants to go more than she has ever wanted anything, and she is trying very hard not to let you see it.`],
  ],
  answers: {
    yes: {
      say: [[(s) => s.you.children.some((id) => isAlive(s.w.people[id]) && s.w.people[id].sex === 'm'), `"Go. I'll pay for it. Don't tell your brothers what it costs."`], [(s) => !s.you.children.some((id) => isAlive(s.w.people[id]) && s.w.people[id].sex === 'm'), `"Go. I'll pay for it. Don't tell anybody what it costs."`]],
      cost: 'cost', hint: `{cost}. She goes with your blessing.`, does: [new Bond('daughter', 'paid_my_way', 20), learns],
      ends: [
        [['what:law', 'in the life'], `{daughter} graduated third in her class. At the party she said, in front of everybody, that she owed it all to you. Two men from the club looked at each other.`],
        [['what:law', '!in the life'], `{daughter} graduated third in her class. At the party she said, in front of everybody, that she owed it all to you, and you had to go and look at the coats.`],
        ['what:singer', `You went to hear her on a Thursday and sat at the back. She saw you halfway through the second song and did not miss a note. Afterwards the owner would not let you pay for anything, which for once you did not take as respect.`],
        ['!what:law,singer', `{daughter} went. On her first visit home she was a little bit someone else, the way they always are, and she argued with you about the newspapers at dinner, and you let her win twice.`],
      ],
    },
    some: {
      say: `"I can find some of it. You find the rest, on Saturdays."`, hint: `{part}, and a job for her at the weekend. It takes longer that way.`, does: [new Pay('part'), new Bond('daughter', 'paid_my_way', 13), learns],
      ends: [
        ['what:singer', `You paid for Tuesdays with an old baritone who keeps a cat, and {daughter} paid for the dress out of what the club gave her. You have heard the scales through the wall so often that you caught yourself doing them in the car.`],
        ['what:stewardess', `You paid the fare to Chicago and {daughter} bought the shoes herself, so much a week. There is a postcard on the icebox from every city with an airfield. The further off she gets, the worse the handwriting is.`],
        [['!what:singer,stewardess', (s) => year(s.w) < 1970], `{daughter} went. She worked Saturdays behind the glove counter at the department store for the rest of it, and finished a year behind the others, and has mentioned the year. She still has the envelope you gave her the money in.`],
        [['!what:singer,stewardess', (s) => year(s.w) >= 1970], `{daughter} went. She worked Saturdays on the register at the drugstore for the rest of it, and finished a year behind the others, and has mentioned the year. She still has the envelope you gave her the money in.`],
      ],
    },
    wait: { say: `"After you're married. Then we'll see."`, hint: `The answer every father in the neighbourhood gives. She knows what it means.`, does: [new Slight('daughter', 'forbade', 8)], ends: `{daughter} said, "Yes, {papa}," and folded the letter very small and put it in her pocket. She still has it. She will show it to her own daughter one day.` },
    no: { say: `"No daughter of mine is doing that. End of discussion."`, hint: `She stays home. She will not forget.`, does: [new Wound('daughter', 'forbade', 16)], ends: `{daughter} stopped arguing. That was the worst of it: she stopped arguing. She goes to work at the bakery in the mornings, and helps in the house, and says good night to you at nine. She has thrown nothing away. You looked.` },
  },
  auto: 'wait',
});

// ---------------------------------------------------------------- a split lip

const splitLip = scene('split_lip', {
  mood: 'warm', size: 0.3,
  stamp: CHILDREN, art: 'street', every: 24, weight: 2,
  cast: {
    son: new Child({ sex: 'm', age: [11, 17], once: ['lip', 4] }),
    man: new PersonPart({ optional: true, sex: 'm', age: [32, 55], life: false, also: (q, { w }) => { const you = w.people[w.player.charId]; return q.hood === you.hood && q.houseId !== you.houseId && w.houses[q.houseId]?.civilian === true && q.children.some((id) => isAlive(w.people[id]) && w.people[id].sex === 'm' && age(w, w.people[id]) >= 8 && age(w, w.people[id]) < 19); } }),
  },
  title: `{son} came home bloody`,
  words: [
    `{son} came home with a split lip and his shirt torn at the collar, and went straight to the bathroom, and would not say who. You got it out of his little friend on the stoop for a nickel: [man? the {man.last} boy, whose father is {man.role},|a bigger boy from the next block] said something about you. {son} hit him first. The other boy hit him last.`,
    `The school sent a note home. {son} fought a boy in the yard [man? (the {man.last} boy)] and lost, and then fought him again at three o'clock and lost again, and is going to fight him tomorrow. When you asked him why, he said: because of what he said about you. When you asked what he said, he would not tell you.`,
  ],
  answers: {
    teach: {
      say: `"Come down to the cellar. I will show you how."`, hint: `He learns to fight. He learns who taught him.`, does: [new Learns('son', 'nerve', 2), new Bond('son', 'was_there', 12), (s) => { const b = s.p('son')!; if (has(b, 'merciful') && !has(b, 'hotblooded')) b.traits.push('hotblooded'); }],
      ends: `Every night for a month you took him down to the cellar and showed him: the feet, the shoulder, how to keep the chin down. You did not tell him where you learned it. The third time he fought the other boy, the other boy stopped coming to school.`,
    },
    father: {
      if: 'man', say: `"I will have a word with {man.name}."`, hint: `The boy will apologise. The whole block will know why.`, does: [new Name('menace', 2), new Shame('man', 'threatened', 10), new Bond('son', 'stood_up', 6)],
      ends: `You stopped {man.name} on his way home from work and asked about his family, very politely, for a long time. The next morning his boy apologised to {son} in front of the whole schoolyard. {son} was not as pleased as you expected. He wanted to win it himself.`,
    },
    walk: {
      say: `"Next time, walk away. Words are only words. Let him talk."`, hint: `A lesson the street will not teach him.`, does: [new Esteem('son', 'told_truth', 4)],
      ends: `{son} listened with his swollen face and said "Yes, {papa}." He did walk away, the next time. The other boy called him a coward all the way to the corner, and he kept walking, and it was the bravest thing you have ever seen him do. He does not think so.`,
    },
  },
});

// ---------------------------------------------------------------- what do you do

const whatYouDo = scene('what_you_do', {
  mood: 'tense', size: 0.45,
  stamp: CHILDREN, every: 60, weight: 1.5, needs: ['in the life'],
  cast: { kid: new Child({ age: [8, 13], once: 'whatdo' }) },
  title: `{kid} asks a question`,
  words: `[catholic? The nuns|The teacher] had the children write about their {you.father}s' work. {kid} sat at the kitchen table with {kid.his} pencil for an hour and then came to find you. The other children's [a man? fathers are motormen and bakers and policemen|mothers are seamstresses and cooks and telephone girls]. {kid.He} wants to know what to write. {kid.He} wants to know, really, and {kid.he} is looking at you in a way you have not been looked at before.`,
  answers: {
    lie: { say: `"Write that I am in the restaurant supply business."`, hint: `What every father on the avenue says. One day it will stop working.`, ends: `{kid} wrote two pages about restaurant supplies and got a gold star. Years later {kid.he} will find the composition in a box and laugh until {kid.he} has to sit down, and then stop laughing.` },
    half: { say: `"Write that I help people who have nowhere else to go."`, hint: `Half true. [catholic? The nuns|The teacher] will raise an eyebrow.`, does: [new Esteem('kid', 'stood_up', 6)], ends: `{kid} wrote that {kid.his} {you.father} helps people who have nowhere else to go. [catholic? Sister Agnes|Miss Agnew] read it aloud to the class, and then sat for a while at her desk with the paper in her hand, looking out of the window.` },
    truth: {
      say: `"Close the door. I will tell you some of it."`, hint: `Too young, the old women would say. But the child will hear it from somebody.`, does: [new Bond('kid', 'told_truth', 14), (s) => { const k = s.p('kid')!; if (k.sex === 'm' && k.skills.nerve < 18) k.skills.nerve += 1; }],
      ends: `You told {kid.him} the truth, the parts a child can carry: that there are laws, and there are other laws, and that the family lives by the second kind. {kid.He} listened very carefully and asked one question, which was whether you had ever been afraid. You said yes. {kid.He} wrote about the restaurant supply business.`,
    },
  },
});

// ---------------------------------------------------------------- the runaway

const runaway = scene('runaway', {
  mood: 'tense', size: 0.7,
  stamp: CHILDREN, art: 'car', every: 36, weight: 1,
  cast: { kid: new Child({ age: [14, 17], once: 'ran' }), city: new ReasonPart(['Chicago', 'Philadelphia', 'Miami', 'Boston', 'New Orleans', 'California']) },
  title: `{kid} is gone`,
  words: `{kid}'s bed was not slept in. {kid.His} savings tin is empty and {kid.his} good shoes are gone. A boy on the stoop says {kid.he} was talking about {city}. The bus left at six this morning. You have friends in {city}; friends of friends, anyway. They would find {kid.him} by tonight.`,
  answers: {
    find: { say: `"Call our friends there. Bring {kid.him} home."`, hint: `Fast and sure. {kid.He} will know who found {kid.him}, and how.`, does: [new Slight('kid', 'forbade', 10)], ends: `By nine that night two men in good coats were sitting on either side of {kid} in a bus station in {city}, very politely. {kid.He} was home by morning. {kid.He} has not run again. {kid.He} has not forgiven the two men in good coats, either, or whoever sent them.` },
    self: { say: `"I will go myself."`, hint: `You get on the next bus. The business waits for you.`, does: [new Bond('kid', 'was_there', 18), new Standing(-2)], ends: `You found {kid.him} in {city} on the second day, in a diner, counting {kid.his} money. You did not shout. You sat down and ordered two pieces of pie and asked what {kid.he} was running from. {kid.He} told you. You came home together on the train, and talked the whole way.` },
    let: {
      say: `"Let {kid.him} go. {kid.He}'ll come back when {kid.he}'s hungry."`, hint: `Maybe. Maybe not.`,
      goes: [
        { odds: 0.6, ends: `{kid} came home eleven days later, thinner, and strolled in during dinner and sat down at {kid.his} place like {kid.he} had been to the store. Nobody said anything. {keeper} put a plate in front of {kid.him}.` },
        { does: [new Wound('kid', 'not_there', 12)], ends: `{kid} did not come back for a long time. A postcard came at {feastday}, from {city}, with no return address: {kid.he} is working, {kid.he} is fine, {kid.he} is sorry. When {kid.he} did come home, {kid.he} was polite, the way a guest is polite. {keeper} still keeps the postcard on the icebox under a magnet.` },
      ],
    },
  },
});

// ---------------------------------------------------------------- the grandchild

const grandchild = scene('grandchild', {
  mood: 'warm', size: 0.6,
  stamp: 'THE FONT', art: 'font', every: 24, weight: 2,
  cast: {
    kid: new Grandchild({ age: [0, 0], once: 'gk', also: (g, { w }) => w.day - g.born < 160 }),
    son: new Child({ anywhere: true, also: (k, _c, x) => k.children.includes(Number(x.kid)) }),
    mother: new MateOf('son', { sex: 'f' }), cost: costs(300),
    named: new ReasonPart({ yes: ({ w }, x) => w.people[Number(x.kid)].first === w.people[w.player.charId].first, no: ({ w }, x) => w.people[Number(x.kid)].first !== w.people[w.player.charId].first }),
  },
  title: `A grandchild: {kid}`,
  words: [
    ['named:yes', `{son}'s baby came at four in the morning, a {kid.boy}, eight pounds. They have named {kid.him} {kid}, after you. {son} telephoned to tell you, and then could not think of anything else to say, and stayed on the line anyway.`],
    ['!named:yes', `{son}'s baby came at four in the morning, a {kid.boy}, eight pounds. They have named {kid.him} {kid}, which is not a name anyone in your family has ever had. {gran} has views about this.`],
  ],
  answers: {
    gold: { say: `"A gold chain for the baby, and an envelope for the parents."`, cost: 'cost', hint: `{cost}. The old way.`, does: [new Bond('son', 'gift', 8)], ends: `The chain was too big for the baby's neck, the way gold for babies is supposed to be. [mother? {mother}|{son}] put it in a box for later. The envelope was the right size.` },
    hold: { say: `"Give me the baby."`, hint: `You hold your grandchild. That is all.`, does: [new Bond('son', 'was_there', 8)], ends: `You held {kid} at the window of the hospital for twenty minutes and did not say anything to anybody. {son} says you were humming. You deny it.` },
    name: { if: '!named:yes', say: `"A fine name. And the second name?"`, hint: `A family name in the middle. A small negotiation.`, does: [new Bond('son', 'blessed', 4)], ends: `The baby's second name is yours now, written in the parish book in the priest's careful hand. Nobody will ever use it. It is there.` },
  },
});

// ---------------------------------------------------------------- schooling

const best = (s: Stage) => specialities(s.you, 1)[0];
const raised = (how: string) => (s: Stage) => { s.p('child')!.upbringing = how; };
const upbringing = new FamilyCard('upbringing', {
  stamp: CHILDREN, art: 'font', waits: 60,
  cast: { child: new Child({ anywhere: true }), habit: new ReasonPart(['asks questions about where the money comes from', 'has started running errands for men on the corner, and comes home with quarters', 'reads everything in the house twice, the almanac and the gas bills included', 'fights in the schoolyard and wins, and then explains why to the teacher']) },
  title: `{child}'s schooling`,
  words: `{child} is {child.age}. {child.He} {habit}. Where {child.he} grows up will decide what {child.he} becomes.`,
  answers: {
    home: { say: `"Home. Under my roof, at my table."`, hint: `Family first. A balanced child.`, does: [raised('home')], ends: `{child} does {child.his} sums at the kitchen table, and {child.he} hears more than you think.` },
    street: { say: `"The street will teach what I cannot."`, hint: `Nerve and presence. And the life.`, does: [raised('street')], ends: `{child} was out of the door before you had finished saying it. {child.He} knows every fire escape on the block by now, and who lives behind it.` },
    trade: { say: `"Beside me. {child.He} will learn what I do."`, hint: [[(s) => !best(s), `{child.He} grows up at your elbow and starts out able in your best trade.`], ...Object.keys(TRADE).map((k): [(s: Stage) => boolean, string] => [(s) => best(s) === k, `{child.He} grows up at your elbow and starts out able in your best trade, ${TRADE[k as keyof typeof TRADE].name.toLowerCase()}.`])], does: [raised('trade')], ends: `{child} carries your hat for you, and says nothing, and looks at everybody's hands.` },
    seminary: { say: [[(s) => s.p('child')!.sex === 'm', `"Send him to the fathers. A priest in the family never hurt anybody."`], [(s) => s.p('child')!.sex === 'f', `"Send her to the sisters. A nun in the family never hurt anybody."`]], hint: `Discretion, faith. Out of the life, maybe.`, does: [raised('seminary')], ends: `{child} went off with a small suitcase and a new pair of shoes. The letters home are very short, and there isn't one mistake in them.` },
    college: {
      say: `"College. Whatever it costs."`, hint: [[(s) => s.you.wealth >= 2000, `$2,000. Acumen, law, the legitimate branch.`], [(s) => s.you.wealth < 2000, `$2,000. Acumen, law, the legitimate branch. You cannot afford it yet.`]],
      goes: [
        { when: (s) => s.you.wealth < 2000 && !s.w.player.auto, ends: `There is not the money. {child} stays home, and does not speak to you at supper.` },
        { does: [(s) => { s.you.wealth -= 2000; }, raised('college')], ends: `There is a man who comes on Tuesdays now, for the Latin. {child} doesn't like him. {child.He} has learned all of it, to be rid of him sooner.` },
      ],
    },
  },
  auto: (s) => (s.rng.chance(0.2) ? 'college' : 'street'),
});

export const CHILDREN_CARDS = [firstRite, fever, sonIn, sonOut, daughterWants, splitLip, whatYouDo, runaway, grandchild, upbringing];
