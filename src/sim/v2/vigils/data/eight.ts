// Eight at one table. Ten months of being tried together, with the same seven people and sixteen sandwiches a day, and one of the seven is
// making a deal. Which one is settled on the first day, by who really has a reason to (`rat`, `why`), and everything that's seen of him is
// true. One other friend fits nearly all of it (`double`), because he has a secret of his own (`secret`), and the cold in March is what tells
// them apart: the one who's dealing caught it from the government.
// Nobody says how they feel about you in here. The better they like you the ruder they are, and when they're very kind it's nearly over.
import '../../../cards/family/card';
import { Bond, Esteem, Health, Heat, Name, Owes, Wound } from '../../../cards/results';
import type { Stage } from '../../../cards/stage';
import { Later, NotePart, PersonPart, SumPart } from '../../../directors/parts';
import { pressure } from '../../../informants';
import { jail } from '../../../prison';
import { feel, hatred } from '../../../world';
import { era, has, list, lim, me, P, type Person } from '../../kit';
import { ageOf, matters, SEATS, sits, thinCase } from '../../scenes/eightfacts';
import { arrival, by } from '../../scenes/cast';
import { tellings } from '../../scenes/kit';
import { Ends, Gets, Keeps, Logs, Moves, Passes, Tally, To, Vigil, type Play, type VigilAnswer } from '../kit';
import { TESTIMONY } from './eight.court';
import { HABITS } from './eight.habits';

type Answers = Record<string, VigilAnswer>;
const ids = (s: Play, k: string) => String(s.x[k] ?? '').split(',').filter(Boolean).map(Number);
const row = (s: Play) => ids(s, 'row');
const habit = (s: Play, id: number) => HABITS[String(s.x[`h${id}`])];
const rat = (s: Play) => s.n('rat'), isRat = (s: Play, id: number) => id === rat(s), isDouble = (s: Play, id: number) => id === s.n('double');
const names = (s: Play, who: number[]) => list(who.map((id) => s.person(id)!.first));
const still = (s: Play) => s.x.state === undefined || s.x.state === '';
/** A line about each of them, for the notebook, in the words that it's seen in. */
const seat = () => new PersonPart({ age: [24, 84], also: sits, better: matters });
const honest = (...roles: string[]) => new PersonPart({ optional: true, life: false, age: [26, 74], roles, also: (p, { w }) => p.houseId !== me(w).houseId });
export const EIGHT_CAST = {
  s1: seat(), s2: seat(), s3: seat(), s4: seat(), s5: seat(), s6: seat(), s7: seat(),
  counsel: new PersonPart({ optional: true, age: [30, 74], roles: ['lawyer'], life: false }),
  chief: new PersonPart({ optional: true, age: [32, 64], roles: ['prosecutor'] }),
  w1: honest('shopkeeper', 'baker', 'clerk'), w2: honest('dockworker', 'idle', 'clerk'), w3: honest('homemaker', 'clerk', 'retired', 'idle'),
  juror: new PersonPart({ optional: true, sex: 'f', life: false, age: [48, 80], also: (p, { w }) => p.houseId !== me(w).houseId }),
};
const said = () => new NotePart(() => 'nothing');

/** Why he'd do it. It's true of him already, and he says it with the taps running. */
const WHY: Record<string, { n: (s: Play, p: Person) => number; t: string }> = {
  child: { n: (s, p) => ((p.children ?? []).some((c) => { const q = P(s.w, c); return !!q && q.died === undefined && ageOf(s.w, q) < 17; }) ? 3 : 0), t: `"They had it worked out on a piece of paper," {rat.he} says. "How old everybody at home would be. It was only sums. They let me keep the paper."` },
  old: { n: (s, p) => (ageOf(s.w, p) > 61 || (p.health ?? 100) < 55 ? 3 : 0), t: `"Thirty years," {rat.he} says. "I'm {rat.age}. I asked them who they thought was going to do it."` },
  again: { n: (_s, p) => (has(p, 'didtime') ? 3 : 0), t: `"You haven't been in," {rat.he} says, "or not so that you'd know. There's a noise that it makes at night, when they do all the doors. I can't hear it again. I sat there and I thought, I'd tell them anything."` },
  grudge: { n: (s, p) => (hatred(s.w, p.id, s.you.id) > 12 ? 5 : 0), t: `"I'd like to say that it was the thirty years," {rat.he} says. "It was you, mostly. They asked me about you first, and I found that I didn't mind."` },
  alone: { n: (s, p) => (!P(s.w, p.spouse) && !(p.children ?? []).length ? 2 : 0), t: `"They kept asking me who'd be waiting," {rat.he} says. "Everybody at that table's got somebody who'll be waiting. I said I'd have to get back to them."` },
  scared: { n: (_s, p) => (has(p, 'coward') || p.fear === 'prison' ? 3 : 0.6), t: `"I'm frightened," {rat.he} says. "That's all it is. I've looked for something better to tell you. I've been looking since the autumn."` },
};
/** What the other one was hiding. It has nothing to do with anybody but himself, and he'd sooner be taken for a rat. */
const SECRET: Record<string, { n: (s: Play, p: Person) => number; house: string; note: string; wash: string }> = {
  reads: { n: (_s, p) => (has(p, 'bookish') || has(p, 'collegeman') ? 0 : 2), house: `There's a school primer under {double}'s pillow, with a cat on the front of it. Somebody has gone over the letters in pencil, right through as far as Q.`, note: `There's a child's reading book under {one}'s pillow, and there are no children in that room.`,
    wash: `{double.He} takes the indictment out of {double.his} coat, and opens it, and puts {double.his} finger under a line. It takes {double.him} a while. "The... United... States," {double.he} reads. {double.He} goes on until {double.he} comes to {double.his} own name. "There's a lady at the library," {double.he} says. "I've been going in the lunch hour. I've been holding this thing the right way up since February."` },
  ill: { n: (s, p) => ((p.health ?? 100) < 75 || ageOf(s.w, p) > 56 ? 3 : 0), house: `There's an appointment card behind {double}'s clock, from the hospital on the hill. It has eleven dates on it, and nine of them have been crossed off.`, note: `{one} has been going to the hospital since the autumn. The card's behind the clock.`,
    wash: `{double.He} pushes back a cuff. There's a paper band round {double.his} wrist, with a number on it. "If the judge sees that, I go home," {double.he} says. "They'd have me out of here in a morning. And then there's seven of you." {double.He} pulls the cuff down again, and buttons it.` },
  bread: { n: (_s, p) => (p.wealth < 4000 ? 3 : 0.3), house: `There's a white coat on the back of {double}'s kitchen door, and a hairnet, and in the sink there's a knife with butter on it as long as your arm.`, note: `There's a caterer's white coat behind {one}'s kitchen door.`,
    wash: `{double.He} looks at the floor. "Who do you think makes them?" {double.he} says. "The sandwiches. I've been up at four every morning since the lawyers. I'm there till it's light, and then I put a tie on and come here and eat one." {double.He} says that if you tell the others about it, {double.he}'ll kill you.` },
};
/** Three things that he can say to somebody that aren't true, and what the government does if it hears. */
const TALES: Record<string, { say: string; hint: string; heard: string; note: string }> = {
  floor: { say: `There's something under the floor of {w1}'s shop.`, hint: `{w1} hasn't done anything to you except swear to it.`, note: `the floor of {w1}'s shop`, heard: `They've had {w1}'s floor up. It took nine of them two days, with a drill, and they found a drain. {w1.He} came to work and could see the people in the basement having their breakfast.` },
  trip: { say: `{mid} won't be coming back from the holidays.`, hint: `{mid} is on bail, like all of you. They might want {mid.him} where they could see {mid.him}.`, note: `{mid} going away`, heard: `They came for {mid} on a Friday night, at the table, with {mid.his} napkin in, and kept {mid.him} until the Monday. A judge had been told that {mid.he} was going on a boat. {mid} gets sick on a bus.` },
  stand: { say: `You're going to get up and swear that you were in a hospital that night.`, hint: `It's you that they'd come for. They'd be at every hospital in New Harrow.`, note: `you and a hospital`, heard: `{chief} wants your bail put up, and has eleven doctors in the corridor, to say that they've never seen you in their lives. Two of them have.` },
};
/** What each month looks like at the end of the day, when they're putting the chairs up. October to May. */
const EVENING = [
  `The leaves are coming down outside, and there's a rake going somewhere. The marshals want to go home. Everybody at the table's getting into a coat, and nobody's looking at anybody, and they're all doing it very naturally.`,
  `It's dark by five. The cleaners have come in with the bucket, and they go round your feet. Somebody has left eleven cents and a button on the government's table, and by tomorrow there'll be a receipt for it.`,
  `There's snow along the bottom of the window, and somebody has put a paper star on the flagpole. [thin:yes? Your coffee was poured before you'd sat down this morning. It has been every morning. You've never seen who does it.|You've been counting how old you'd be. You do it with the tiles on the ceiling.]`,
  `The radiator knocks all day now, and the snow has gone grey. The jury has been given cushions. You've begun to know them by their coughs, and they know you by your ties, and you've got through most of those.`,
  `Eighty days of it. {counsel} has got a hole in one shoe. [thin:yes? There's sugar in your coffee today. You take it with one, and you've never told anybody here.|The other seven have been very careful not to ask you how you are.]`,
  `The snow's off the sill. Somebody has opened the window an inch, and there's a bird out there making a great fuss. Everybody's nose is red. It's hard to be frightened of the United States with a cold.`,
  `They've turned the radiator off, and it goes on knocking for a week by itself. The evenings are light. You can see right along the table, now, to the end. [thin:yes? If you'd gone when you were asked, you'd have been at home for three weeks by today.|]`,
  `The flies are in. They like the judge best. There's a jug of water with a saucer on it, and the calendar only has one page left after this one.`,
];
const lawful = (n: number) => (q: Stage) => { const s = q as Play; s.add('jury', n); s.x.wool = `${s.x.wool ?? ''}${n > 0 ? 'r' : 'g'}`; };

/** What somebody in the box says, who isn't {wit} to the rest of the room until he has asked them something. */
const inBox = (s: Play, n: number, t: string) => { const had = s.x.wit; s.x.wit = s.n(`w${n}`); try { return s.say(t); } finally { if (had === undefined) delete s.x.wit; else s.x.wit = had; } };
/** He has put his finger on it. Now it has to get to the other end of the room. */
const box = (s: Play, n: number): Answers => {
  const t = TESTIMONY[String(s.x[`t${n}`])];
  return Object.fromEntries([...Object.entries(t.says).map(([k, q]) => [k, t.right.includes(k)
    ? { say: `"${q}"`, does: [new Keeps('case', String(s.x[`t${n}`])), new Keeps('wit', s.n(`w${n}`)), new To('carry')], ends: `That's it. That can't be so, if the rest of it is. You write it on the paper off a sandwich, and fold it twice.` }
    : { say: `"${q}"`, does: [lawful(-4)], ends: inBox(s, n, t.replies[k]) }] as const), ['pass', { say: `Let it go by.`, hint: `You're tired, and it's only one witness.`, does: [new Moves('nerve', 6), lawful(-2)], ends: `{counsel} has no questions. Number six counts her stitches.` }] as const]);
};
const HANDS = [`By the window. It'd have to go the long way.`, `{one.He} holds out a hand for it under the cloth, without looking.`, `{one.He}'d want to know what it said.`, `Straight across from you.`, `{one.He} has carried worse.`, `{one.He} has got the right sort of face for it.`, `By the door. {one.He} could reach from there.`];
const carry = (s: Play): Answers => {
  const t = TESTIMONY[String(s.x.case)];
  return { ...Object.fromEntries(row(s).map((id, i) => [`p${id}`, { say: `Give it to {one}.`, hint: HANDS[i], of: id, blind: true, does: [(q) => { const p = q as Play, bad = isRat(p, id); lawful(bad ? -5 : 13)(p); p.add('table', 2); p.note(bad ? `{one} took your note to {counsel}, about ${t.about}. The witness had an answer ready in the morning.` : `{one} took your note to {counsel}, about ${t.about}. It got there, and nobody had seen it coming.`, id); }], ends: isRat(s, id) ? t.ready : t.falls }])),
    self: { say: `Get up, and take it yourself.`, hint: `The jury would see you do it. So would seven people who hadn't been asked.`, does: [lawful(11), new Moves('table', -9)], ends: t.falls } };
};
/** Somebody's name, and what they're doing this month. */
const people = (s: Play): Answers => ({
  ...Object.fromEntries(row(s).map((id) => [`p${id}`, { say: `{one.name}`, hint: s.x.told === id && s.x.knows === 'yes' ? `Has been given the good chair. Everybody's very kind to {one.him}.` : habit(s, id).months[Math.min(7, Math.max(0, s.at - 1))], of: id, spot: `p${id}`, does: [new Keeps('who', id), new To('one')] } satisfies VigilAnswer])),
  other: { say: `Somebody who isn't at the table.`, hint: `{counsel} is still here, and the artist from the Clarion, and there are nine boxes of paper that nobody has read.`, does: [new To('other')] },
  home: { say: `Go home to bed.`, hint: `You'd sleep. It would do you good, and you'd be no wiser.`, does: [new Moves('nerve', 16), new Passes()], ends: `You sleep for eleven hours, and dream that you're being cross-examined by a sandwich.` },
});
const one = (s: Play): Answers => {
  const id = s.n('who'), h = habit(s, id), bad = isRat(s, id), two = isDouble(s, id), sec = SECRET[String(s.x.secret)], known = s.x.knows === 'yes';
  return {
    eat: { say: `Sit by {who} at lunch, for the whole week.`, hint: `People talk to somebody who's sitting down.`, if: () => !s.seen(`ate:${id}`), does: [(q) => { const p = q as Play; p.v.seen.push(`ate:${id}`); p.add('table', 8); p.note(bad ? `You sat by {one} for a week. {one.He} asked you twice what you'd say if they put you on the stand.` : two ? `You sat by {one} for two days. The other three {one.he} wasn't in to lunch, and {one.he} went red when you asked.` : `You sat by {one} for a week. {one.He} never asked you a thing, and {one.he} took your pickle.`, id); }, new Passes()],
      ends: bad ? `{who.He}'s good company. {who.He} remembers everything that you ever did together, and who was there. On the Friday {who.he} offers you the bigger half.` : two ? `{who.He} eats very fast, and looks at the clock, which has said twenty to four since September.` : `By Wednesday {who.he} has told you about {who.his} knees, and by Friday {who.he} has had the pickle off your plate. You hadn't finished with it.` },
    gift: { say: `Send {who} ${h.gift}.`, hint: `You'd see what {who.he} did with it.`, cost: 'gift', booked: 'a present, for somebody at the table', if: () => !s.seen(`gave:${id}`), does: [(q) => { const p = q as Play; p.v.seen.push(`gave:${id}`); p.add('table', 7); p.note(bad ? `{one} left your present behind on the radiator, and went back for it when {one.he} saw you looking.` : `{one} has had your present out every day since.`, id); }, new Bond('who', 'v2_eight_gift', 8), new Passes()],
      ends: bad ? `{who.He} thanks you for it, and then {who.he} thanks you again, on the stairs. It's there on the radiator when the cleaners come in.` : s.say(h.pleased, id) },
    house: { say: `Go round to {who}'s house while {who.he}'s out.`, hint: `You'd bring a cake. It would still get about.`, if: () => !s.seen(`house:${id}`), noise: 'knock', does: [(q) => { const p = q as Play; p.v.seen.push(`house:${id}`); p.add('table', -9); p.note(bad ? `At {one}'s house the television's there, and the silver. It's the photographs that have gone off the walls.` : two ? sec.note : `At {one}'s house there's a pale square where the piano was. The photographs are all still up.`, id); }, new Passes()],
      ends: bad ? `You're let in, and given a chair, and told that {who.he} won't be long. There's a nail on the wall over the television, and another one, and another one, all the way up the stairs.` : two ? sec.house : `They've sold the piano, and a good clock, to pay a lawyer. They make you eat some of the cake that you brought.` },
    tale: { say: `Tell {who} something that isn't true.`, hint: `Something small that nobody else has been told. Then you'd wait, and see who came for it.`, if: () => !known && s.at < 8, does: [new Keeps('teller', id), new To('tale')] },
    safe: { say: `Tell {who} that the real books are in the old safe at the club.`, hint: `There's no such thing as the real books. If it's the wrong person, nobody will come.`, if: () => s.at >= 6 && s.at <= 7 && still(s) && !known, hard: true, sure: `You can only say it once. Is it {one}?`, of: id, does: [new Keeps('teller', id), new To('fills')] },
    wash: { say: `Follow {who} into the washroom.`, hint: `You'd ask. There'd be no taking it back.`, if: () => still(s) && !s.seen(`asked:${id}`), hard: true, sure: `Ask {one}, to {one.his} face?`, of: id, noise: 'shut', does: [(q) => { (q as Play).v.seen.push(`asked:${id}`); q.x.hurtT = (q as Play).say(h.hurt, id); (q as Play).to(bad ? 'taps' : 'hurt'); }] },
    tell: { say: `Tell the others that it's {who}.`, hint: `There are six of them, and they've been waiting for somebody to say a name.`, if: () => !known && still(s) && s.at >= 2, hard: true, sure: `They'll believe you. Is it {one}?`, of: id, does: [new Keeps('told', id), new Keeps('accused', id), new To('told')] },
    back: { say: `Let {who.him} find the glove.`, hint: `There are six more of them.`, does: [new To('hub')] },
  };
};
/** The jury has it. Who goes, and for how long. Never more than four of the eight, and he's only one of them if it has gone badly. */
const verdict = (s: Play) => {
  const j = s.g('jury'), thin = s.x.thin === 'yes', n = j >= 58 ? 0 : j >= 44 ? 2 : j >= 30 ? 3 : 4, you = n > 0 && (thin ? j < 26 : j < 40), out = s.x.state === 'door' ? rat(s) : -1;
  const down = s.rng.shuffle(row(s).filter((id) => id !== out && s.x.spared !== id)).sort((a, b) => (s.person(b)!.heat ?? 0) - (s.person(a)!.heat ?? 0)).slice(0, Math.max(0, you ? n - 1 : n));
  s.x.down = down.join(','); s.x.downN = down.length ? names(s, down) : 'nobody'; s.x.you = you ? 'guilty' : 'free'; s.x.all = n === 0 ? 'yes' : 'no';
};
const sentences = (s: Play) => { for (const id of ids(s, 'down')) { const p = s.person(id); if (p) jail(s.c, p, s.rng.int(3, 9), 'the Enterprise Act'); } if (ids(s, 'down').length) s.mark(`${names(s, ids(s, 'down'))} went out by the other door, with {spare}.`); };
const byThen = (s: Play): string => {
  if (s.x.knows === 'yes') return Number(s.x.told) === rat(s) ? 'named' : 'wrong';
  if (s.x.state === 'stays') return 'eight'; if (s.x.state === 'spared') return 'gone';
  if (s.x.you === 'guilty') return 'guilty'; return s.x.all === 'yes' ? 'cake' : 'home';
};
const accusedLine = (s: Play) => { if (s.x.hurt !== undefined && s.x.knows !== 'yes') s.mark(`{one} still holds the door for you. {one.He} doesn't come through it with you any more.`, s.n('hurt')); };
/** What he put in the notebook about the one who's in the box, turned round into a question. */
const crossings = (s: Play): Answers => {
  const r = rat(s), about = s.v.notes.filter((n) => n.who === r || n.t.includes(s.person(r)!.first)), knew = (re: RegExp) => about.some((n) => re.test(n.t)), q = (key: string, say: string, hint: string, by: number, ends: string): Answers => ({ [key]: { say, hint, once: true, does: [lawful(by), (x) => { const p = x as Play; p.x.asks = Number(p.x.asks ?? 0) + 1; p.to(Number(p.x.asks) < 2 ? 'cross' : 'after'); }], ends } });
  return {
    ...(knew(/wasn't there. Nor/) ? q('chairs', `"Where were you on the day that there were three of them?"`, `November. The young one's chair was empty, and so was {rat}'s.`, 14, `{rat} says that {rat.he} had a tooth out. {counsel} asks which. {rat} opens {rat.his} mouth for the jury, and shuts it again. They're all there.`) : {}),
    ...(knew(/sneez/) ? q('cold', `"Who did you catch your cold from?"`, `March. It started at the government's table, and it got to yours by way of somebody.`, 18, `"From the..." says {rat}, and stops. The young one with the boxes has gone red to the ears. A cold goes from one person to another one, in a small room, with the windows shut, and it was in March. {rat} has just sworn that they first met last week.`) : {}),
    ...(knew(/answer ready/) ? q('note', `"What did you do with the note?"`, `You gave it to {rat}, folded twice, and the witness knew it by the morning.`, 15, `"What note?" says {rat}. {counsel} has it in a plastic bag. It has butter on it, and a thumb.`) : {}),
    ...(s.x.caught === 'yes' ? q('floor', `"Who did you tell about it?"`, `There was only ever one person that you said it to.`, 16, `{rat} says {rat.he} can't have been the only one. {counsel} calls you. You're on your feet for the first time in nine months, and all you say is, "Yes. {rat.He} was."`) : {}),
    ...(knew(/photographs that have gone/) ? q('walls', `"When did you take the pictures down?"`, `Nobody packs in a week.`, 12, `"What pictures?" says {rat}. Then {rat.he} looks at you, because there's only one way that you could know, and {rat.he} doesn't answer. The jury waits. It's a full minute by number six's needles.`) : {}),
    promise: { say: `"What did they promise you?"`, hint: `Every lawyer asks it.`, once: true, does: [lawful(4), (x) => { const p = x as Play; p.x.asks = Number(p.x.asks ?? 0) + 1; p.to(Number(p.x.asks) < 2 ? 'cross' : 'after'); }], ends: `"A new start," says {rat}. {counsel} asks where. {rat} says that {rat.he} isn't allowed to say, but that {rat.he} understands it's flat.` },
    dear: { say: `Ask about home.`, hint: `It would hurt, and it would work, and the jury would be looking at you.`, once: true, hard: true, sure: `In front of everybody?`, does: [lawful(-7), new Wound('rat', 'v2_eight_home', 14), (x) => { const p = x as Play; p.x.asks = Number(p.x.asks ?? 0) + 1; p.to(Number(p.x.asks) < 2 ? 'cross' : 'after'); }], ends: `{rat} answers it. {rat.He} answers all of it, very quietly, with {rat.his} hands on the rail. When {rat.he} has done, two of the jury are crying, and it isn't for you.` },
    none: { say: `"No questions."`, hint: `You've known {rat.him} for a long time.`, does: [new Moves('nerve', 8), new Moves('table', -4), (x) => { (x as Play).x.mercy = 'yes'; }, new To('after')], ends: `{counsel} asks you twice if you're sure. {rat} gets down. {rat.He} has to pass the end of the table to get out, and {rat.he} goes by with {rat.his} eyes on the carpet.` },
  };
};

export const TENMONTHS = new Vigil('eight', {
  name: 'Eight at one table', about: 'Ten months in a courtroom, seven friends, and one of them is making a deal.',
  cast: { ...EIGHT_CAST, fee: new SumPart(({ w }) => era(w, 900)), gift: new SumPart(({ w }) => era(w, 22)) },
  later: {
    rat: new Later(), double: new Later(), who: new Later(), mid: new Later(), wit: new Later(), told: new Later(), accused: new Later(), teller: new Later(), artist: new Later(), hurt: new Later(), spared: new Later(), aside: new Later(),
    list: said(), quip: said(), chairsT: said(), dreams: said(), tapeT: said(), offA: said(), offB: said(), firstN: said(), lookN: said(), life: said(), box1: said(), box2: said(), box3: said(), whyT: said(), secretT: said(), hurtT: said(), heardT: said(), six: said(), downN: said(), spare: new NotePart(() => 'a coat over their hands'),
  },
  title: `Eight at one table`, where: `{now}`,
  clock: ['September', 'October', 'November', 'December', 'January', 'February', 'March', 'April', 'May', 'June'], clockTip: 'The judge said ten weeks. Every evening that you give to something takes you on to the next month.',
  gauges: {
    jury: { label: 'The jury', tip: 'Twelve people, and what they think of all eight of you. Over the middle they\'d let you go. Number six changes her wool on the days that go well.', start: (s) => (s.x.thin === 'yes' ? 48 : 40), words: [[15, 'looking at the flag'], [32, 'looking at their watches'], [48, 'looking at you'], [62, 'looking at the government'], [80, 'one of them smiled'], [100, 'laughing at the right things']], red: ['below', 34] },
    nerve: { label: 'Your nerve', tip: 'You\'ve got to sit there every day. An evening in bed is the only thing that really helps. When it\'s gone you\'ll do something in front of the jury.', start: 72, words: [[12, 'you\'re going to shout'], [30, 'the ceiling has 412 tiles'], [55, 'you\'ve stopped shaving well'], [80, 'you can sit still'], [100, 'you\'ve slept']] },
    table: { label: 'The table', tip: 'How the other seven are with you. While they like you they\'re rude to you, and take things off your plate. When they\'re very kind, you should worry.', start: (s) => 52 + Math.min(16, row(s).filter((id) => feel(s.w, id, s.you.id).affection > 10).length * 4), words: [[12, 'very kind'], [30, 'polite'], [50, 'they pass you the mustard'], [72, 'they complain to you'], [100, 'they take your pickle']] },
  },
  things: { book: { label: 'A small notebook', tip: 'It has a pencil in the back. You write down what you see, and who. If there\'s one of them who\'s talking, it\'ll be in here before you know that it is.' }, card: { label: 'A card, with a number on it', tip: 'It\'s the government\'s. There\'s room for one, and it\'s whoever rings first.' } },
  sets: (s) => {
    const { w, rng } = s, seats = rng.shuffle(SEATS.map((k) => s.n(k)));
    s.x.row = seats.join(','); s.x.mid = seats[3]; s.x.thin ??= thinCase(w) ? 'yes' : 'no';
    s.x.counsel ??= arrival(s.c, { role: 'lawyer', ages: [38, 62] }); s.x.chief ??= arrival(s.c, { role: 'prosecutor', ages: [34, 50] }); s.x.artist ??= arrival(s.c, { role: 'clerk', ages: [28, 60], sex: 'f' });
    s.x.juror ??= arrival(s.c, { role: 'homemaker', ages: [54, 72], sex: 'f' }); for (const k of ['w1', 'w2', 'w3']) s.x[k] ??= arrival(s.c, { role: 'shopkeeper', ages: [30, 66] });
    // who's like what, at a table
    const left = Object.keys(HABITS); for (const id of seats) { const p = s.person(id)!, k = rng.weighted(left, (h) => Math.max(0.01, HABITS[h].fits(p, w)))!; left.splice(left.indexOf(k), 1); s.x[`h${id}`] = k; }
    // who's dealing, by how near he is to it, and why. Then who else it might be: whoever the player would least like it to be
    const reason = (p: Person) => Object.values(WHY).reduce((n, y) => n + y.n(s, p), 0), r = rng.weighted(seats, (id) => Math.max(0.5, 6 + pressure(s.c, s.person(id)!) * 0.15 + reason(s.person(id)!) * 2))!;
    s.x.rat = r; const why = rng.weighted(Object.keys(WHY), (k) => WHY[k].n(s, s.person(r)!))!; s.x.why = why;
    const rest = rng.shuffle(seats.filter((id) => id !== r)), d = rng.weighted(rest, (id) => 1 + Math.max(0, feel(w, id, s.you.id).affection))!; s.x.double = d;
    s.x.secret = rng.weighted(Object.keys(SECRET), (k) => SECRET[k].n(s, s.person(d)!))!; const [a, b, c, e, f] = rest.filter((id) => id !== d);
    const mix = (...who: number[]) => seats.filter((id) => who.includes(id));
    s.x.away = mix(r, d, a).join(','); s.x.voices = mix(r, d, b).join(','); s.x.off = mix(r, d).join(','); s.x.first = mix(r, c).join(','); s.x.looks = mix(r, e).join(','); s.x.slides = mix(r, f).join(',');
    // and all of it in words
    const say = (t: string, id: number) => s.say(t, id), why3 = rng.shuffle([`{one} has a tooth.`, `{one} is burying an aunt.`, `{one}'s cellar has flooded.`]);
    s.x.list = seats.map((id) => say(habit(s, id).note, id)).join(' ');
    s.x.chairsT = ids(s, 'away').map((id, i) => say(id === a ? `{one} has been called for jury duty, and the judge reads that one twice.` : why3[i], id)).join(' ');
    s.x.dreams = rng.shuffle([say(`"Carpets," says {one}. "Everybody's got a floor. You buy the ends of the rolls, and you're paying forty cents on the dollar, and there's nothing to keep cold."`, r), say(habit(s, d).dream, d), say(habit(s, c).dream, c), say(habit(s, e).dream, e)]).join(' ');
    s.x.tapeT = list(ids(s, 'voices').map((id) => habit(s, id).tape)); s.x.offA = say(habit(s, ids(s, 'off')[0]).off, ids(s, 'off')[0]); s.x.offB = say(habit(s, ids(s, 'off')[1]).off, ids(s, 'off')[1]);
    s.x.firstN = names(s, ids(s, 'first')); s.x.lookN = names(s, ids(s, 'looks')); s.x.whyT = s.say(WHY[why].t); s.x.secretT = s.say(SECRET[String(s.x.secret)].wash);
    s.x.six = rng.pick(['a scarf', 'something with arms', 'a blanket for a dog']);
    const past = tellings(w, 'v2_eight'), it = past.length ? rng.pick(past.slice(-4)) : undefined; s.x.life = it ? it.line : s.say(`{you.name} has never in {you.his} life had a job that anybody saw {you.him} at.`);
    const tests = rng.shuffle(Object.keys(TESTIMONY)).slice(0, 3); tests.forEach((k, i) => { s.x[`t${i + 1}`] = k; s.x.wit = s.n(`w${i + 1}`); s.x[`box${i + 1}`] = s.say(TESTIMONY[k].opens); }); delete s.x.wit;
    s.x.wool = 'g'; s.gets('book'); for (const id of seats) s.comes(id);
  },
  first: 'start', hub: (s) => (s.at >= 9 ? 'june' : s.at === 0 ? 'lunch' : 'hub'),
  hour: (s) => { s.add('nerve', -7); if (s.x.thin === 'yes') s.add('table', -1); },
  beats: {
    start: {
      title: 'Ten weeks', noise: 'gavel',
      words: `There isn't a table in the building that's long enough, so they've put three together, and thrown a cloth over the joins. There are eight of you behind it and eight lawyers behind you. The indictment's four hundred pages, and it came in on a trolley. The judge says that it'll take ten weeks. In the jury, number six gets out some grey wool, and casts on.\n\nThe clock over the door says twenty to four. It's five past nine in the morning.`,
      answers: {
        jury: { say: `Look at number six.`, hint: `She's the only one of the twelve who has brought something to do.`, does: [new Moves('jury', 3), new To('lunch')], ends: `She counts under her breath, and looks along the eight of you as if you were a row that she'd have to undo. Then she sees you looking, and holds it up against you, for the length.` },
        chief: { say: `Look at the government's table.`, hint: `There are four of them, and a lot of boxes.`, does: [(s) => (s as Play).note(`When {chief} knows what the answer's going to be, {chief.he} squares {chief.his} papers before {chief.he} asks.`), new To('lunch')], ends: `{chief.name} is the one in front. {chief.He} has one suit, and it's pressed, and {chief.he} has brought an apple. There are two who write, and a young one who carries the boxes. {chief} lines {chief.his} papers up with the edge of the table, and asks {chief.his} first question, and gets just what {chief.he} wanted.` },
        row: { say: `Look along your own.`, hint: `You've known all of them for years. You've never had to look at them for ten weeks.`, does: [new Moves('table', 5), new To('lunch')], ends: `Seven faces, all in a line, looking at the flag. Nobody has told them to. They look like people having their photograph taken by somebody they don't like.` },
      },
    },
    lunch: {
      title: 'Sixteen sandwiches',
      words: `They bring it in on a board at noon, because there isn't another room that will hold you all. It's sixteen sandwiches, for sixteen people.\n\n{list}\n\nThen somebody asks what you think of the judge, and they all stop chewing, to hear.`,
      answers: {
        key: { say: `"Looks like somebody who's swallowed a key."`, hint: `It gets a laugh.`, does: [new Keeps('quip', 'somebody who has swallowed a key'), new Moves('table', 5), new Passes()], ends: `They laugh so much that a marshal comes to look. Somebody takes your pickle.` },
        bus: { say: `"You'd only meet that by getting on the wrong bus."`, hint: `It gets a laugh, and it's true.`, does: [new Keeps('quip', 'somebody that you\'d only meet by getting on the wrong bus'), new Moves('table', 5), new Passes()], ends: `It goes along the table from mouth to mouth, and comes back to you improved. Somebody takes your pickle.` },
        pudding: { say: `"I've sent back better puddings."`, hint: `It isn't kind.`, does: [new Keeps('quip', 'a pudding that somebody ought to have sent back'), new Moves('table', 4), new Passes()], ends: `{mid} has to be hit on the back. Somebody takes your pickle.` },
        fair: { say: `"I thought the judge was very fair."`, hint: `Nobody could ever hold that against you.`, does: [new Keeps('quip', 'somebody who is very fair, whatever they say at lunch'), new Moves('table', -3), new Passes()], ends: `They look at you for a while, and then at each other. "Fair," says {mid}. Everybody has another sandwich.` },
      },
    },
    leak: {
      at: 1, now: true, title: 'A key, or a pudding', noise: 'crowd',
      words: `{chief.name} is on {chief.his} feet, being pleasant to a witness. {chief.He} says that they mustn't keep the judge from lunch, and that we've all been very lucky, haven't we, to get {quip}.\n\nSomebody in the jury laughs. The judge doesn't. You said that. You said it at this table, in September, with your mouth full, and there were sixteen people there. Eight of them were lawyers.`,
      answers: {
        write: { say: `Write it down.`, hint: `You've got a small notebook, and nobody minds a person who writes.`, does: [new To('hub')], ends: `You write down what {chief.he} said, and the date. When you look up, all seven of them are looking straight ahead, and so were you.` },
        laugh: { say: `Laugh. It was a good line.`, hint: `The jury would like you for it. The table would wonder why it's funny.`, does: [lawful(6), new Moves('table', -5), new To('hub')], ends: `The judge looks at you over a pair of glasses. Number nine nudges number ten. Along the table nobody else is laughing.` },
        look: { say: `Look along the table.`, hint: `You'd see seven people. They'd see you do it.`, does: [new Moves('table', -3), (s) => (s as Play).note(`In October {chief} said a thing in court that you'd only ever said at lunch.`), new To('hub')], ends: `Seven people are looking at the flag. You've never seen anybody so interested in a flag. Then {mid} says, not moving {mid.his} lips, "Who else did you tell that to?"` },
      },
    },
    wit1: { at: 2, now: true, title: 'The first of forty', words: `{box1}\n\n{counsel} is looking at the ceiling. What {w1.he} says is this, and there's something in it that can't be so.`, answers: (s) => box(s, 1), noise: 'ask' },
    wit2: { at: 5, now: true, title: 'The nineteenth of forty', words: `{box2}\n\nIt's the eighty-first day. {counsel} has a cough drop in, and isn't listening. You are.`, answers: (s) => box(s, 2), noise: 'ask' },
    wit3: { title: 'The thirty-eighth of forty', words: `{box3}\n\nThe jury has heard thirty-seven of these. Two of them have their eyes shut. {w3} says it all again, for the ones at the back.`, answers: (s) => box(s, 3), noise: 'ask' },
    carry: { title: 'Folded twice', words: `{counsel} is at the far end of the room, with the other seven lawyers, where the radiator is. You can't get up while the jury's in. It'd have to go along the table, from hand to hand, and {counsel.he}'d use it in the morning.\n\nYou've got it under your palm. Seven people have seen that you have.`, answers: carry },
    chairs: {
      at: 2, title: 'Three at the other table',
      words: `There are three of them at the government's table today, and there have always been four. The young one who carries the boxes isn't in. Nobody says why.\n\nThere are holes in yours as well. The judge reads the reasons into the record. {chairsT}`,
      answers: {
        count: { say: `Count the sandwiches.`, hint: `Somebody ought to.`, does: [(s) => (s as Play).note(`One day in November the government's young one wasn't there. Nor ${ids(s as Play, 'away').length > 1 ? 'were' : 'was'} ${names(s as Play, ids(s as Play, 'away'))}.`), new Moves('nerve', 4), new To('hub')], ends: `Sixteen. Nobody has told the caterer. The three spare ones sit there all afternoon, one in front of each chair, getting smaller.` },
        soup: { say: `Send something hot round to the three of them.`, hint: `It'd be the same soup for all of them. You could ask what they said.`, cost: 'gift', booked: 'soup, for three people who weren\'t in court', does: [(s) => (s as Play).note(`One day in November the government's young one wasn't there. Nor were ${names(s as Play, ids(s as Play, 'away'))}.`), new Moves('table', 8), new To('hub')], ends: `Two of them were in, and said thank you. At the third house nobody came to the door, and the boy left it on the step. He can't remember which house it was. He'd had a busy night.` },
        feet: { say: `Put your feet up on one of the chairs.`, hint: `When would you get the chance again?`, does: [(s) => (s as Play).note(`One day in November the government's young one wasn't there. Nor were ${names(s as Play, ids(s as Play, 'away'))}.`), new Moves('nerve', 9), lawful(-1), new To('hub')], ends: `You're asked to take them down. For about ten minutes it was the best day of the trial.` },
      },
    },
    carpets: {
      at: 3, now: true, title: 'Everybody\'s got a floor',
      words: `It has been snowing since eight, and the caterer has walked. {mid} wants to know what everybody would do, if it was all over tomorrow, and you had to begin again somewhere that nobody knew you.\n\n{dreams}\n\nThey throw bread at that. Then they all look at you.`,
      answers: {
        boat: { say: `"A boat. A small one, with a chair in it."`, does: [new Moves('table', 5), new Moves('nerve', 5), new To('hub')], ends: `"You can't swim," says {mid}. It hadn't come up before. They talk about it until the judge comes back, and it's agreed that you'd have to wear something.` },
        same: { say: `"This. With better ham."`, does: [new Moves('table', 8), new To('hub')], ends: `Nobody throws anything. {mid} pushes the mustard over to you, and then thinks better of it, and takes it back.` },
        ask: { say: `"Who'd be asking?"`, hint: `It's a fair question, this year.`, does: [new Moves('table', -6), new To('hub')], ends: `It goes quiet. The snow's coming down past the window in lumps. "I was only making conversation," says {mid}.` },
      },
    },
    card: {
      at: [3, 5], title: 'Room for one', who: 'chief', mood: 'easy',
      words: `There's a bench in the corridor, and {chief.name} sits down on the other end of it, with the apple. {chief.He} looks at the wall. You look at the wall.\n\n{chief.He} puts a card on the bench between you, face down, and {chief.he} squares it up with the edge.`,
      says: { who: 'chief', t: `There's room for one. I'd sooner that it was you. I've somebody else who's thinking about it.` },
      answers: {
        take: { say: `Put it in your pocket.`, hint: `You wouldn't have to do anything about it. You'd have it.`, does: [new Gets('card'), (s) => (s as Play).note(`{chief} says that somebody else at your table is thinking about it.`), new To('hub')], ends: `When you look round, {chief.he} has gone, and there's an apple core on the bench. {mid} is standing at the end of the corridor, doing up a shoe.` },
        who: { say: `"Who?"`, hint: `{chief.He} wouldn't tell you. You'd see what {chief.he} did.`, does: [(s) => (s as Play).note(`{chief} says that somebody else at your table is thinking about it.`), new To('hub')], ends: `"You'd laugh," says {chief}, and takes a bite. {chief.He} doesn't sound like somebody who's telling a joke. {chief.He} takes the card with {chief.him}.` },
        eat: { say: `Take the apple out of {chief.his} hand, and bite it.`, hint: `There's a jury coming down that corridor.`, does: [lawful(5), new Moves('table', 9), new To('hub')], ends: `You give it back. Number four has seen, and tells number five, and by the time that you're all sitting down again the whole table knows. Somebody bows.` },
      },
    },
    phones: {
      at: 4, now: true, title: 'Unidentified', noise: 'phone',
      words: `They've given everybody headphones: you, the jury, the judge, all sixteen lawyers. It's a tape, from under a table that you used to like. The government has had it typed out, with a name against every voice.\n\nIt isn't sure of all of them. There's {tapeT}, and each time it says UNIDENTIFIED. It must be the only government in the world that has never had lunch with you.`,
      answers: {
        mouth: { say: `Move your lips to it.`, hint: `The jury would enjoy that.`, does: [(s) => (s as Play).note(`The transcript can't put a name to ${s.x.tapeT}. You could.`), lawful(7), new To('hub')], ends: `You do all the voices. By the second side number eight has taken her headphones off, and is just watching you.` },
        write: { say: `Write down which ones it can't name.`, hint: `You'd know them anywhere.`, does: [(s) => (s as Play).note(`The transcript can't put a name to ${s.x.tapeT}. You could.`), new Moves('nerve', 3), new To('hub')], ends: `You know every one of them, by the breathing. So does everybody else at the table, and nobody says anything about it, all the way down the stairs.` },
        sleep: { say: `Take them off, and shut your eyes.`, hint: `You were there. You know how it ends.`, does: [(s) => (s as Play).note(`The transcript can't put a name to ${s.x.tapeT}. You could.`), new Moves('nerve', 10), lawful(-3), new To('hub')], ends: `You can still hear it, very small, out of forty pairs of headphones at once. It sounds like a party in a matchbox.` },
      },
    },
    selves: {
      at: 5, title: 'Not themselves',
      words: `Nobody's lawyer has been paid since Christmas. They've begun to bring their own sandwiches, and look at yours.\n\nIt gets into people. {offA} {offB}`,
      answers: {
        pay: { say: `Pay a month for everybody's.`, hint: `It's a great deal of money. They'd be rude to you for weeks.`, cost: 'fee', booked: 'eight lawyers, for a month', does: [(s) => sees(s as Play), new Moves('table', 18), new Name('generosity', 3), new To('hub')], ends: `Nobody thanks you. {mid} says that your tie's crooked. In the morning somebody has eaten the middle out of your sandwich, and put the crusts back.` },
        ask: { say: `Ask them both what's the matter.`, hint: `At the table, in front of everybody, as you'd ask about the weather.`, does: [(s) => sees(s as Play), new Moves('table', -5), new To('hub')], ends: `"Nothing," says one of them. "Nothing," says the other. They've both said it to you, and they've both looked at the door.` },
        leave: { say: `Leave them alone.`, hint: `It's February. Nobody's {you.self}.`, does: [(s) => sees(s as Play), new Moves('nerve', 5), new To('hub')], ends: `You move your chair round, to be out of the draught. It has started to snow again, and it isn't trying.` },
      },
    },
    cold: {
      at: 6, now: true, title: 'It goes round',
      words: `On the Monday the government's young one is sneezing over the boxes. On the Thursday, {firstN} are sneezing at your end. By the Monday after that it's all of you, and the judge, and nine of the jury, and a marshal has to hold the flag.\n\nIt's everybody but {double}, who has been missing {double.his} lunch, and hasn't been near anybody for a week.`,
      answers: {
        write: { say: `Write down who had it when.`, hint: `A cold comes from somewhere.`, does: [(s) => colds(s as Play), new Moves('nerve', -3), new To('hub')], ends: `You do it on the back of a prescription. It takes three handkerchiefs. {double} brings you a lemon, and puts it down at arm's length.` },
        bed: { say: `Go home, and get under something.`, hint: `The judge would let you. You'd miss a week of the government's accountant.`, does: [(s) => colds(s as Play), new Moves('nerve', 14), new Moves('jury', -4), new To('hub')], ends: `You lie there with a towel round your head. Somebody has been to the door and left soup, and no name. It isn't bad. It could do with salt.` },
        blow: { say: `Blow your nose whenever {chief} asks a question.`, hint: `It'd need timing.`, does: [(s) => colds(s as Play), lawful(8), new To('hub')], ends: `By the Wednesday the other six are doing it too, one after another, from the window to the door. The stenographer has stopped trying to spell it.` },
      },
    },
    look: {
      at: 7, now: true, title: 'Today it\'s you', noise: 'ask',
      words: `{chief} squares {chief.his} papers. {lookN} are already looking at their hands. The other five need another second, to hear what the question is.\n\nIt's about you. {chief.He} has got it off somebody, or out of an old newspaper, and {chief.he} reads it to the jury as if it were the lesson. "{life}"\n\nTwelve people turn round to see what sort of a face goes with that.`,
      answers: {
        still: { say: `Let them look.`, hint: `It's a face. You've had it a long time.`, why: 'Your presence.', goes: [{ odds: by('presence', 0.35), does: [(s) => looked(s as Play), lawful(9)], ends: `You look back, at each of them, for the same time, from one to twelve. When you've got to twelve, one's looking at the floor. Number six gives you a nod.` }, { does: [(s) => looked(s as Play), lawful(-6)], ends: `You feel it going red from the neck up. Number two writes something down, and underlines it.` }] },
        wave: { say: `Lift your hand to them, as you would from a porch.`, hint: `It'd make somebody laugh. You'd want it to be the right one.`, why: 'Your cunning.', goes: [{ odds: by('cunning', 0.35), does: [(s) => looked(s as Play), lawful(11)], ends: `Number eight waves back, before she can stop herself. {chief} asks for that to be left out of the record, and the judge says, how?` }, { does: [(s) => looked(s as Play), lawful(-7), new Moves('nerve', -5)], ends: `Nobody waves back. It's a long way for a hand to come down.` }] },
        right: { say: `"That's about right," you say.`, hint: `{counsel} would have to be held up.`, hard: true, sure: `Out loud, to the jury?`, does: [(s) => looked(s as Play), new Moves('table', 10), new Heat(5), (s) => { const p = s as Play; lawful(p.g('table') > 45 ? 5 : -5)(p); }], ends: `{counsel} has both hands over {counsel.his} face. Along the table somebody has begun to clap, very slowly, with two fingers.` },
      },
    },
    hub: {
      title: 'They\'re putting the chairs up', words: EVENING.map((t, i) => [(s) => (s as Play).at === i + 1, t] as const), answers: people,
    },
    one: {
      who: 'who', mood: (s) => (isRat(s, s.n('who')) && s.at > 5 ? 'easy' : s.g('table') < 30 ? 'warm' : 'calm'),
      words: [`{who.name} has lost a glove, and is looking for it under the table. You could have {who.him} to yourself from here to the street, if you were slow with your coat.`, `{who.name} is the last one in the row to get up. {who.He} looks at the flag, and at the window, and then at you. "What?" {who.he} says.`, `You go down in the lift with {who.name}, and it stops between two floors, as it does. {who.He} hits it in the place where you have to hit it.`],
      answers: one,
    },
    other: {
      title: 'Not at the table', words: [`{counsel} is asleep on a box. The artist, {artist.name}, is spraying something on her day's work, so that it won't come off on people. There are nine boxes of paper by the wall, and the top one's open.`, `The stenographer has gone. {artist.name} is sharpening pencils into the government's bin. {counsel} is on the telephone in the corridor, telling somebody that it won't be this week.`],
      answers: (s): Answers => ({
        pads: { say: `Go through the artist's pads.`, hint: `She has drawn the same seven people every day since September.`, once: true, cost: 'gift', booked: 'supper, for an artist', does: [(q) => { const p = q as Play, [a, b] = ids(p, 'slides'), r = rat(p); p.note(`In the artist's drawings, from one month to the next, {one}'s chair moves away from you, towards the door.`, r); p.note(`In the artist's drawings, {one}'s chair moves towards the radiator.`, a === r ? b : a); }, new Passes()], ends: `She lets you turn the pages with your thumb, fast, the way that children do. Seven people shake about in their chairs like a row of kettles. Two of them don't stay where they are.` },
        counsel: { say: `"What have they got that I don't know about?"`, hint: `{counsel} has read their list. It's what {counsel.he}'s for.`, once: true, does: [(q) => (q as Play).note(`The government's list has forty witnesses on it, and then a line with nothing after it. It has been there since October.`), new Moves('nerve', -4), new Passes()], ends: `"Forty names," says {counsel}, "and then there's forty-one, and it's blank. They've been leaving it blank since October." {counsel.He} has a drink of your coffee. "It's somebody you'd be upset about," {counsel.he} says.` },
        ill: { say: `Be ill tomorrow. See who sits in your chair.`, hint: `From where you sit you can read {counsel}'s yellow pad.`, once: true, does: [(q) => { const p = q as Play, r = rat(p), o = row(p).find((id) => id !== r && !isDouble(p, id) && !ids(p, 'away').includes(id))!; p.note(`When you were ill, {one} had your chair in the morning. {one.He} read what was on {counsel}'s yellow pad.`, r); p.note(`When you were ill, {one} had your chair in the afternoon. {one.He} was asleep in it.`, o); p.add('nerve', 12); p.add('jury', -2); }, new Passes()], ends: `You lie on the sofa with nothing wrong with you, which is harder than it sounds. {counsel} rings at six. "You were very popular," {counsel.he} says. "I've had two of you."` },
        boxes: { say: `Read what's in the boxes.`, hint: `Nobody else has. It'd take the whole month, and your eyes.`, does: [lawful(6), new Moves('nerve', -10), new Passes()], ends: `It's gas bills, mostly. On the last night but one you find a receipt that puts one of their witnesses in a dentist's chair, forty miles away. {counsel} kisses it.` },
        alone: { say: `"Get me tried by myself."`, hint: `You'd be home before they were half done. Without you there, the jury would only have the other seven to look at.`, if: () => s.x.thin === 'yes' && s.at <= 6, cost: ['fee', 1 / (1 + s.at * 0.35)], booked: 'a trial of my own', hard: true, sure: `They'd have to be told. Say it?`, does: [new Ends('alone')] },
        ring: { say: `Ring the number on the card.`, needs: 'card', hint: `There's room for one. You'd have to be first.`, if: () => s.at <= 7, hard: true, sure: `All seven of them. Ring it?`, noise: 'phone', does: [new Ends('deal')] },
        back: { say: `Go back to the table.`, does: [new To('hub')] },
      }),
    },
    tale: {
      title: 'Something small', who: 'teller', mood: 'calm', words: `You'd say it in the lift, or doing up a shoe. It'd have to be something that only {teller} had been told, so that if it ever came back you'd know which way it had come.\n\nWhichever it is, there's somebody at the other end of it.`,
      answers: (s): Answers => ({ ...Object.fromEntries(Object.entries(TALES).filter(([k]) => !s.seen(`tale:${k}`)).map(([k, t]) => [k, { say: `"${t.say}"`, hint: t.hint, does: [(q) => { const p = q as Play; p.x.first_tale = k; p.note(`You told {one}, and nobody else, about ${p.say(t.note)}.`, p.n('teller')); if (isRat(p, p.n('teller'))) { p.x.heard = k; p.x.heardT = p.say(t.heard); } }, new To('tale2')] } satisfies VigilAnswer])), back: { say: `Say good night.`, does: [new To('hub')] } }),
    },
    tale2: {
      title: 'And another one', words: `{teller} nods, and says that {teller.he} never heard it. That's what anybody would say.\n\nYou've got another one ready, a different one. It's a quarter past five, and there are still people on the stairs.`,
      answers: (s): Answers => { const [k, t] = Object.entries(TALES).find(([q]) => !s.seen(`tale:${q}`)) ?? [undefined, undefined]; return { ...(k && t ? Object.fromEntries(row(s).filter((id) => id !== s.n('teller') && !(k === 'trip' && id === s.n('mid'))).map((id) => [`p${id}`, { say: `Tell {one}: "${s.say(t.say)}"`, of: id, does: [(q) => { const p = q as Play; p.v.seen.push(`tale:${k}`); p.note(`You told {one}, and nobody else, about ${p.say(t.note)}.`, id); if (isRat(p, id)) { p.x.heard = k; p.x.heardT = p.say(t.heard); } }, new Passes()], ends: `"I never heard that," says {one}, very seriously. You go home, and wait to see who did.` } satisfies VigilAnswer])) : {}), one: { say: `One's enough.`, does: [new Passes()], ends: `You go home, and wait to see who comes for it.` } }; },
    },
    heard: {
      at: [1, 9], now: true, again: true, if: (s) => s.x.heard !== undefined && s.x.heard !== '', title: 'Somebody was told', noise: 'slam', words: `{heardT}\n\nYou only ever said that to one person.`,
      answers: {
        note: { say: `Write it down, with the date.`, does: [(s) => { const p = s as Play; p.note(`The government came for it: ${p.say(TALES[String(p.x.heard)].note)}.`); p.x.heard = ''; p.x.caught = 'yes'; p.add('jury', 5); }, new To('hub')], ends: `The jury has read about it in the Clarion, and they've been told not to. Number eleven can't look at {chief} without biting her lip.` },
        sorry: { say: `Send some money round, for the damage.`, hint: `Somebody has been hurt who hadn't done anything. You could say who it was from, or not.`, cost: 'gift', booked: 'some damage', does: [(s) => { const p = s as Play; p.note(`The government came for it: ${p.say(TALES[String(p.x.heard)].note)}.`); p.x.heard = ''; p.x.caught = 'yes'; p.add('table', 6); }, new Name('honour', 2), new To('hub')], ends: `It's sent back the first time, and kept the second.` },
      },
    },
    hurt: {
      title: 'Four basins', who: 'who', mood: 'uneasy',
      words: [[(s) => isDouble(s as Play, s.n('who')), `It's cold in there, and somebody has left the light on. You say it. You've practised, and it comes out all wrong.\n\n{secretT}`], `It's cold in there, and somebody has left the light on. You say it. You've practised, and it comes out all wrong.\n\n{hurtT}`],
      answers: {
        sorry: { say: `Say that you're sorry.`, hint: `It's a small room to say it in.`, does: [(s) => wronged(s as Play, 10), new Passes()], ends: `{who.He} says that it's all right. {who.He} says it twice, and gives you a paper towel, though it isn't your hands that are wet.` },
        had: { say: `"I had to ask somebody."`, hint: `It's true.`, does: [(s) => wronged(s as Play, 16), new Passes()], ends: `"Why was I the first?" {who.he} says. You've got an answer to that. It's in a notebook, in your pocket, and it has the dates in it.` },
        hold: { say: `Stand there, and let {who.him} hit you.`, hint: `{who.He} might. You'd both feel better.`, does: [(s) => wronged(s as Play, 5), new Health('you', -6), new Passes()], ends: `{who.He} thinks about it, and then {who.he} does, once, in the arm, quite hard. Then {who.he} runs the cold tap and holds your sleeve under it. You're nearly late back.` },
      },
    },
    taps: {
      title: 'Four basins', who: 'who', mood: 'wary', noise: 'water',
      words: `It's cold in there, and somebody has left the light on. You say {rat.his} name.\n\n{rat} looks at you in the mirror. Then {rat.he} turns on the tap in front of {rat.him}. {rat.He} goes along and turns on the next one, and the two after that, until all four are running as hard as they'll go. {rat.He} pulls the chain as well. {rat.He} opens {rat.his} coat, and shows you what's taped there, going round with its little wheels, and {rat.he} buttons it up again.`,
      says: { who: 'rat', t: `All right. Now say it.` },
      answers: {
        long: { say: `"How long?"`, does: [new To('nearly')], ends: `"October," {rat.he} says. "I gave them that thing that you said about the judge. I thought, that can't hurt anybody."` },
        me: { say: `"What have they got on me?"`, does: [new To('nearly')], ends: [[(s) => s.x.why === 'grudge', `"You were the first thing that I gave them," {rat.he} says. {rat.He} has to say it loudly, because of the water.`], `"Less than they'd like," {rat.he} says. "I say that I can't remember. I've got a terrible memory, for you." {rat.He} has to say it loudly, because of the water.`] },
        ham: { say: `Wash your hands.`, hint: `{rat.He} might want to say it by {rat.self}.`, does: [new Bond('rat', 'v2_eight_taps', 8), new To('nearly')], ends: `You wash your hands, next to each other, for a good while. There's one towel, and {rat.he} gives it to you.` },
      },
    },
    nearly: {
      title: 'With the water running', who: 'rat', mood: 'warm',
      words: `{whyT}\n\n{rat.He} talks for ten minutes. You've never heard {rat.him} talk for ten minutes. {rat.He} says that the worst of it is lunch, and that the second worst is having nobody to tell. {rat.He} wanted to tell you, all the winter. {rat.He} kept thinking that you were the one who'd know what to do.\n\nThen {rat.he} looks at you, with {rat.his} face wet, as pleased as somebody who has got a tooth out, and waits to hear.`,
      says: { who: 'rat', t: `They want me for a day in May. I could forget one. Nobody remembers everybody.` },
      answers: (s): Answers => ({
        forget: { say: `"Then forget one."`, hint: `You'd have to say who. It could be you.`, does: [new To('spare')] },
        safe: { say: `"Tell them there's a safe."`, hint: `It'd be empty of anything they wanted. {rat.He}'d lose all that they'd promised {rat.him}, and {rat.he}'d know it.`, blind: false, why: 'What there is between you, and how frightened {rat} is.', if: () => s.at <= 7, goes: [
          { odds: (q) => lim(0.4 + feel(q.w, rat(q as Play), q.you.id).affection * 0.008 + (q.x.why === 'grudge' ? -0.3 : 0.1), 0.1, 0.9), does: [new Keeps('teller', rat(s)), new Keeps('with', 'yes'), new Owes('rat', 'v2_eight_safe', 14), new To('fills')], ends: `{rat.He} looks at the four taps. "They'll never speak to me again," {rat.he} says. Then {rat.he} begins to laugh, and you have to turn the hand dryer on.` },
          { does: [new Keeps('state', 'door'), new Moves('table', -3), new Passes()], ends: `{rat.He} shakes {rat.his} head. {rat.He}'d like to. {rat.He} turns the taps off, one at a time, and when the last one stops neither of you can say another word.` } ] },
        stay: { say: `"Don't. Come and sit down with the rest of us."`, hint: `It's thirty years that you'd be asking for.`, why: 'What there is between you, and what {rat}\'s afraid of.', goes: [
          { odds: (q) => lim(0.24 + feel(q.w, rat(q as Play), q.you.id).affection * 0.008 + by('presence', 0)(q) * 0.6 - (q.x.why === 'grudge' ? 0.2 : 0), 0.08, 0.8), does: [new Keeps('state', 'stays'), new Bond('rat', 'v2_eight_stays', 26), new Moves('table', 6), new Passes()], ends: `It takes a long time. Then {rat.he} undoes {rat.his} shirt, and pulls it off, tape and all, with a good deal of hair, and holds it under the tap until the wheels stop. "That's government property," {rat.he} says.` },
          { does: [new Keeps('state', 'door'), new Moves('nerve', -8), new Passes()], ends: `"I know," {rat.he} says. "I know I should." {rat.He} puts {rat.his} hand on your neck, for a moment. It's wet and very cold. Then {rat.he} goes along the basins, and turns them off.` } ] },
        never: { say: `"I was never in here."`, hint: `You'd go back and sit down. {rat.He}'d do what {rat.he}'s going to do.`, does: [new Keeps('state', 'door'), new Esteem('rat', 'v2_eight_never', 18), new Passes()], ends: `{rat.He} nods. {rat.He} lets you go first. All through the afternoon, every time that you look up, there's a cup of coffee in front of you.` },
      }),
    },
    spare: {
      title: 'Nobody remembers everybody', who: 'rat', mood: 'calm', words: `The water's getting near the top of the third one. {rat} has taken out a pencil, for some reason. {rat.He} says it can't be two. They'd notice two.`,
      answers: (s): Answers => ({ you: { say: `"Me."`, hint: `Nobody would ever know but the two of you.`, does: [new Keeps('state', 'spared'), new Keeps('spared', s.you.id), new Keeps('mine', 'yes'), new Passes()], ends: `"I'd done that one already," {rat.he} says.` }, ...Object.fromEntries(row(s).filter((id) => id !== rat(s)).slice(0, 4).map((id) => [`p${id}`, { say: `"{one}."`, hint: id === s.n('double') ? `You've a soft spot for {one.him}. You've never told anybody.` : ageOf(s.w, s.person(id)!) > 60 ? `{one.He}'s {one.age}.` : `{one.He} would never hear of it from you.`, of: id, does: [new Keeps('state', 'spared'), new Keeps('spared', id), new Name('honour', 3), new Passes()], ends: `{rat} writes it down, and looks at it, and eats it. "Why {one.him}?" {rat.he} says. You tell {rat.him}. It takes about as long as a sandwich.` } satisfies VigilAnswer])) }),
    },
    fills: {
      title: 'What goes in it', words: `It's a big old thing with a brass wheel, and it hasn't been opened since somebody's father died. You go round there by yourself on the Sunday, with the combination on a cigarette card.\n\nThere's nothing in it at all. It seems a pity, if they're going to go to so much trouble.`,
      answers: {
        ham: { say: `A ham sandwich.`, hint: `There were only fifteen on the board, on Friday. There was a good deal of talk about it.`, noise: 'shut', does: [new Keeps('state', 'safe'), new Keeps('fill', 'ham'), new Passes()], ends: `You put it on the middle shelf, on a plate, with a napkin. Then you shut the door and spin the wheel, and go home, and sleep like a child.` },
        clock: { say: `An alarm clock, wound up.`, hint: `It has a very loud tick.`, noise: 'shut', does: [new Keeps('state', 'safe'), new Keeps('fill', 'clock'), new Heat(4), new Passes()], ends: `You can hear it through the door. You can hear it from the top of the stairs.` },
        photo: { say: `A photograph of the eight of you, waving.`, hint: `There's one from somebody's wedding.`, noise: 'shut', does: [new Keeps('state', 'safe'), new Keeps('fill', 'photo'), new Passes()], ends: `It's a good one. {mid} has cake on {mid.his} chin. You stand it up so that it'll be the first thing that they see.` },
      },
    },
    told: {
      title: 'Six of them, in a car', noise: 'engine',
      words: `It's {mid}'s cousin's car, and it's in a garage, with the lights off. There are six of them in it, and you. You tell them what's in the notebook, one line at a time, and nobody interrupts, which has never happened before.\n\n"Not till it's over," says somebody in the back. "You can't have an empty chair. A jury can count."\n\nThen they all agree about it very quickly. {told} has to have a nice time until then. Somebody will see to it that {told.he} gets the good chair.`,
      answers: {
        nod: { say: `Say that that's fair.`, hint: `There are six of them, and it's their thirty years as well.`, does: [new Keeps('knows', 'yes'), new Moves('table', 14), new Passes()], ends: `In the morning {told} finds a cushion on {told.his} chair, and a cigar on the cushion. "What's this for?" {told.he} says, all along the row. {told.He}'s so pleased.` },
        ask: { say: `"What if I'm wrong?"`, hint: `They'd like you to be sure.`, does: [new Keeps('knows', 'yes'), new Moves('table', 4), new Moves('nerve', -8), new Passes()], ends: `Nobody says anything for a bit. "Are you?" says the one who's driving, though nobody's driving. In the morning {told} gets first pick of the sandwiches, and somebody asks after {told.his} mother.` },
      },
    },
    dozes: {
      at: [1, 8], now: true, again: true, if: (s) => (s as Play).g('nerve') <= 10, title: 'You\'ve been talking', noise: 'gavel',
      words: `You wake up standing. Everybody in the room's looking at you, and from their faces you've been saying something for some time. The stenographer has her hands in the air.\n\n"Is that your answer?" says the judge. You hadn't known that there was a question.`,
      answers: {
        yes: { say: `"Yes, Your Honour."`, does: [(s) => lawful((s as Play).rng.chance(0.4) ? 5 : -7)(s as Play), new Moves('nerve', 34), new To('hub')], ends: `It's read back to you. It was mostly about ham. You're sent home for two days, with a marshal, who makes you an egg.` },
        sit: { say: `Sit down.`, does: [lawful(-3), new Moves('nerve', 30), new Moves('table', 5), new To('hub')], ends: `Seven people move their chairs up, on both sides, until you can't fall off yours. They stay like that until the evening.` },
      },
    },
    kind: {
      at: [1, 8], now: true, if: (s) => (s as Play).g('table') <= 9, title: 'Everybody\'s very kind',
      words: `There's a cushion on your chair. Somebody has cut the crusts off yours. {mid} gets up when you come in, and wants to know if you're warm enough, and whether you're sleeping.\n\nAll seven of them are smiling at you. You've been to see their families, and asked them questions, and written it down in a book. You've seen people be as nice as this to somebody before. It was a Thursday, and by the Sunday you were all buying flowers.`,
      answers: {
        book: { say: `Put the notebook on the table, open.`, hint: `They'd read what you've got about them. All of them would.`, does: [new Moves('table', 26), new Moves('nerve', -6), new To('hub')], ends: `It goes along the row. It takes the whole of lunch. "I do not go red," says one of them. "You've spelled my name wrong," says another. Then {mid} eats your sandwich, looking you straight in the eye, and you've never been so glad of anything.` },
        thank: { say: `Thank them, and sit down on the cushion.`, hint: `It's a very soft one.`, does: [new Ends('out')] },
      },
    },
    door: {
      at: 8, now: true, if: (s) => s.x.state === undefined || s.x.state === 'door' || s.x.state === 'spared' || s.x.state === '', title: 'Forty-one', noise: 'crowd', who: 'rat', mood: 'uneasy',
      words: [
        [(s) => s.x.knows === 'yes' && s.x.told !== s.x.rat, `"The government calls its last witness," says {chief}, and squares {chief.his} papers. There's a chair empty at your table this morning. Nobody had said anything about it.\n\nThe door at the side opens, and it's {rat}, in a suit that somebody else has bought for {rat.him}.\n\nNobody looks at {rat}. Six people have turned to look at {told}, who has a cushion, and a cigar, and has had the first pick of the sandwiches since the winter. You can see {told.him} going back over it. Then {told.he} gets up, and takes {told.his} chair by the back, and carries it to the other end.`],
        [(s) => s.x.knows === 'yes', `"The government calls its last witness," says {chief}. The door at the side opens, and it's {rat}, in a suit that somebody else has bought for {rat.him}.\n\nNobody at your table's surprised. They're smiling at {rat.him}, all of them, very warmly. {rat} looks along them. {rat.He} gets as far as the cushion on {rat.his} own empty chair, and {rat.he} stops, and holds on to the rail.`],
        [(s) => s.x.state === 'door' || s.x.state === 'spared', `"The government calls its last witness," says {chief}. The door at the side opens, and it's {rat}, in a suit that somebody else has bought for {rat.him}.\n\nThere's a noise along your table like a chair being moved, and nobody has moved a chair. You're the only one who isn't staring. {rat} finds you, and gives you the smallest nod that you've ever seen, and swears to tell the truth. {rat.He} says that {rat.he} went to them last week, of {rat.his} own accord.`],
        `"The government calls its last witness," says {chief}, and squares {chief.his} papers. There's a chair empty at your table this morning. Nobody had said anything about it.\n\nThe door at the side opens, and it's {rat}, in a suit that somebody else has bought for {rat.him}. {rat.He} doesn't look at any of you. {rat.He} says that {rat.he} couldn't sleep. {rat.He} says that {rat.he} went to them last week, of {rat.his} own accord, and that nobody had asked {rat.him}.`,
      ],
      answers: (s): Answers => ({
        ask: { say: `Give {counsel} your notebook.`, hint: `"Last week," {rat.he} says. You've got it all in there, with the dates.`, does: [lawful(s.x.knows === 'yes' && Number(s.x.told) === rat(s) ? 4 : -12), new To('cross')], ends: `{rat} talks until four. {rat.He} knows where everybody sat. {counsel} is turning your pages with a wet thumb, and has begun to smile.` },
        hands: { say: `Look at your hands.`, hint: `They're all doing it.`, does: [lawful(-18), new To('after')], ends: `{rat} talks until four. {rat.He} knows where everybody sat. There's nothing in it that isn't so.` },
      }),
    },
    cross: { title: 'Two questions', who: 'rat', mood: 'afraid', words: [[(s) => !s.x.asks, `{counsel} stands up with your notebook. "Last week," {counsel.he} says to {rat}, kindly. "You're sure of that?" {rat} is sure of that.\n\nThen {counsel.he} bends down to you. {counsel.He} thinks {counsel.he}'ll get two questions in before the judge stops it.`], `"One more," says the judge.\n\n{rat} has asked for some water. The young one with the boxes brings it over, and {rat} says thank you, and calls the young one by name.`], answers: crossings },
    after: {
      title: 'He goes out by the side', noise: 'shut', words: [[(s) => s.x.knows === 'yes' && Number(s.x.told) === rat(s as Play), `{rat} has said that {rat.he} can't remember forty-one times. It's in the record. {chief} has squared {chief.his} papers until the corners have gone.\n\nThen {rat} is brought back to the table, because there's nowhere else to put {rat.him}, and somebody moves the cushion for {rat.him}, and pours {rat.him} some water.`], `Two marshals take {rat} out by the side. {rat.He} has left a sandwich, with one bite gone. It's still there when the cleaners come. One of them picks it up, and looks along the row, and puts it down again.`],
      answers: { sit: { say: `Move your chair up.`, does: [new Moves('table', 5), new Passes()], ends: `You all do, by one. It closes the gap. You'd have to know that there'd been eight.` }, leave: { say: `Leave the gap where it is.`, does: [new Moves('jury', 3), new Passes()], ends: `The caterer brings sixteen in the morning. Nobody has told the caterer.` } },
    },
    safe: {
      at: 8, now: true, if: (s) => s.x.state === 'safe', title: 'Exhibit 300', noise: 'slam',
      words: [
        [(s) => s.x.teller !== s.x.rat, `May comes, and nobody has been to the club. The safe's still there. {teller} has never mentioned it to a soul, and wouldn't, and asks you in the lift, in a whisper, whether it's all right about the books.\n\nThen {chief} says that the government calls its last witness, and squares {chief.his} papers.`],
        [(s) => s.x.fill === 'clock', `It takes six marshals to bring it in. {chief} wants the jury to see it opened. "The real books," says {chief.he}, and lets that stand. A locksmith kneels down with his ear against the door, and then takes his ear away.\n\n"It's ticking," he says.\n\nThere are eighty people in that room, and in forty seconds there are nine. The judge has gone out of a window. Number six has stayed, to finish her row.`],
        [(s) => s.x.fill === 'photo', `It takes six marshals to bring it in. {chief} wants the jury to see it opened. "The real books," says {chief.he}, and lets that stand. The locksmith's at it for forty minutes. Number six has stopped knitting. Then the door swings back, and {chief} looks in, and doesn't move.\n\nThe judge has to ask twice. It's passed along the jury. It's the eight of you, at a wedding, waving.`],
        `It takes six marshals to bring it in. {chief} wants the jury to see it opened. "The real books," says {chief.he}, and lets that stand. The locksmith's at it for forty minutes. Number six has stopped knitting. Then the door swings back.\n\nIt's on a plate, with a napkin. "Is that ham?" says the judge.\n\n"It is not," says somebody at your table.`,
      ],
      answers: (s): Answers => (s.x.teller !== s.x.rat ? { see: { say: `Look at the door.`, does: [new Keeps('state', 'door'), new Keeps('late', 'yes'), new To('door')] } } : {
        look: { say: `Look along the table.`, hint: `They're all laughing. The judge is laughing. Number six has got the red wool out.`, does: [lawful(38), new To('laughs')] },
        bow: { say: `Stand up, and take a bow.`, hint: `You'd never get another chance.`, does: [lawful(34), new Moves('table', 12), new Heat(6), new Keeps('bowed', 'yes'), new To('laughs')] },
      }),
    },
    laughs: {
      title: 'One of them isn\'t', who: 'rat', mood: 'grief',
      words: [[(s) => s.x.with === 'yes', `It goes on for five minutes. The marshals are holding on to each other. {mid} has slid right down off {mid.his} chair.\n\n{rat} is laughing harder than anybody. {rat.He} has tears running down {rat.his} face. {chief} is looking at {rat.him} across the whole of that noise, and {chief.he} isn't angry. {chief.He} takes a sheet of paper out of a folder, and tears it across, and squares up the two halves.`], `It goes on for five minutes. The marshals are holding on to each other. {mid} has slid right down off {mid.his} chair. {rat} is laughing as well. {rat.He} has got the tears running down {rat.his} face, like all the rest of them, and {rat.he} is looking at you.\n\nYou only ever told one person. {rat.He} knows who it was, and so does {chief}, who has taken a sheet of paper out of a folder, and is tearing it across.`],
      answers: { water: { say: `Pour {rat.him} a glass of water.`, hint: `Somebody ought to.`, does: [new Bond('rat', 'v2_eight_water', 10), new Passes()], ends: `{rat.He} drinks it. {rat.He} holds the glass in both hands. {rat.His} teeth are knocking on the edge of it, and from the other side of the room it looks like laughing.` }, away: { say: `Look at the flag.`, does: [new Moves('nerve', 6), new Passes()], ends: `It's a good flag. When you look back, {rat.he} has wiped {rat.his} face, and is folding the handkerchief into four, and then into eight.` } },
    },
    june: {
      title: 'Number six has finished', noise: 'gavel',
      words: `They've been out for two days. The window's wide open, and there are two flies left. It's been ten months. The clock over the door says twenty to four, and it is.\n\nThe jury comes back in. Number six has cast off. She has it folded on her knee, grey and red, and it's as thick as a Bible. She looks along the row of you, from the window to the door.`,
      answers: {
        six: { say: `Look at number six.`, hint: `There's a row in it for every day.`, does: [(s) => verdict(s as Play), new To('read')] },
        row: { say: `Look along the table.`, hint: `You've got to know them quite well.`, does: [(s) => verdict(s as Play), new Moves('table', 3), new To('read')] },
        clock: { say: `Look at the clock.`, hint: `It was always going to be right once.`, does: [(s) => verdict(s as Play), new To('read')] },
      },
    },
    read: {
      title: 'All eight, one at a time', noise: 'heart',
      words: [
        [(s) => s.x.all === 'yes', `It takes a quarter of an hour, because there are eight of you, and nineteen counts, and the clerk has a stammer. "Not guilty," says the clerk. "Not guilty." After the fourth one somebody starts to count them out loud. After the sixth, it's the marshals who are counting.`],
        [(s) => s.x.you === 'guilty', `It takes a quarter of an hour, because there are eight of you, and nineteen counts, and the clerk has a stammer. {downN}, says the clerk, and then the clerk says your name, and takes three tries at the next word. You could have said it for the clerk, and saved everybody the time.`],
        `It takes a quarter of an hour, because there are eight of you, and nineteen counts, and the clerk has a stammer. You're let go. So are some of the others. It's guilty for {downN}, and you hear it all, one word at a time, with your hand on the back of a chair.`,
      ],
      answers: { on: { say: `Stand up.`, does: [new To((s) => (s.x.all === 'yes' ? 'party' : 'ending'))] } },
    },
    party: {
      title: 'There\'s a cake', noise: 'glass',
      words: [[(s) => s.x.state === 'safe' && s.x.knows !== 'yes', `The caterer has done a cake. It's in the shape of a safe, with a brass wheel in yellow icing. Everybody's there, with lawyers, and somebody has brought the clock.\n\nThen {mid} bangs on a glass. "What I want to know," says {mid}, "is who told them that there was a safe." It's said as a joke, and it's a good one, and it goes on for a second too long. {rat} is standing by the window, with a plate in {rat.his} hand.`],
        `The caterer has done a cake. It says NOT GUILTY on it, and there wasn't room, so the last two letters are on the side. Everybody's there, with lawyers, and somebody has brought the clock.\n\n{mid} bangs on a glass, and can't think of anything to say, and sits down.`],
      answers: (s): Answers => (s.x.state === 'safe' && s.x.knows !== 'yes' ? {
        me: { say: `"I did. I rang them up myself."`, hint: `It'd be a lie, and it would be the end of it.`, does: [new Ends('safe')] },
        quiet: { say: `Eat your cake.`, hint: `They'd look round, to see who else wasn't answering.`, does: [new Keeps('hush', 'yes'), new Ends('safe')] },
        name: { say: `"Ask {rat}."`, hint: `There are six of them, and it's a nice evening.`, hard: true, sure: `With the plate in {rat.his} hand?`, does: [new Keeps('told', rat(s)), new Keeps('accused', rat(s)), new Keeps('knows', 'yes'), new Ends('named')] },
      } : { cut: { say: `Cut it.`, hint: `Into eight.`, does: [new To('ending')] }, plate: { say: `Hand the plates round.`, hint: `Somebody has to.`, does: [new To('ending')] } }),
    },
    ending: { words: `They're putting the chairs up for the last time. Somebody has taken down the calendar, and wants to know if anybody would like it.`, answers: { take: { say: `Take the calendar.`, does: [new Ends((s) => byThen(s))] }, leave: { say: `Leave it.`, does: [new Ends((s) => byThen(s))] } } },
  },
  ends: {
    cake: { word: 'Not guilty', good: true, home: 'Go home', words: `{mid} takes the icing off your slice with one finger, and eats it, looking at you. You hadn't started it. There are seven of you round that cake, and it's cut into eight, and nobody says anything about the one that's over. In the morning it's gone, and so is the plate.`, does: [(s) => accusedLine(s as Play), new Esteem('mid', 'v2_eight_year', 14), new Name('cunning', 3), new Tally(`Number six was knitting {six}. She has kept it.`)] },
    safe: { word: 'It was ham', good: true, home: 'Go home', words: `[hush:yes? Nobody answers. {mid} looks round, once, and gets as far as the window, and then somebody drops a plate. You've never found out if it was an accident.|They cheer. {mid} says that it's the stupidest thing that {mid.he} has ever heard of, and kisses you on both ears.] When you go to get your coat, {rat} is holding it. {rat.He} helps you on with it, and does up all the buttons, down to the bottom one, as you would for a child.`, does: [new Owes('rat', 'v2_eight_ham', 40), new Esteem('mid', 'v2_eight_year', 14), new Name('cunning', 6), (s) => accusedLine(s as Play), new Tally(`{rat.name} got as far as October before {rat.he} was sorry.`), new Tally(`Nobody at the table knows but you, and {chief}, and {chief} has been sent to Alaska.`)] },
    named: { word: 'Sunday', home: 'Go home', words: `They're lovely about it. Somebody fetches {rat} a chair, and somebody gets {rat.him} another slice. They're all going out to the lake on Sunday, {mid} says, just the seven of them, to celebrate, and {rat} must come. {rat} says that that'd be nice. {rat.He} asks what {rat.he} should bring.`, does: [(s) => { sentences(s as Play); }, new Esteem('mid', 'v2_eight_told', 16), new Name('menace', 5), new Tally(`You were right about {rat.name}.`)] },
    wrong: { word: 'A cushion', good: false, home: 'Go home', words: `{told} sits down at the end, on the marshals' side, with a coat on. Somebody goes over, and says something, and comes back. The cushion's still on the other chair. There's a cigar on the floor under it, and it hasn't been lit.\n\n"I thought it was my birthday," {told} says to you, at the door. "I thought, they've all remembered."`, does: [(s) => { sentences(s as Play); }, new Wound('told', 'v2_eight_wrong', 24), new Name('honour', -8), new Tally(`It was {rat.name}.`), new Tally(`{told.name} had been kind to you all year. {told.He}'d thought that it was catching.`)] },
    eight: { word: 'Eight chairs', good: true, home: 'Go home', words: `You go down the steps with {rat} on the one side and {mid} on the other. {rat} has a square of pink skin on {rat.his} chest that'll never grow anything again, and {rat.he} says that it itches. "What happened to you?" says {mid}. {rat} says that it was a mustard plaster, for the cold.`, does: [(s) => { sentences(s as Play); accusedLine(s as Play); }, new Tally(`{rat.name} could have gone home in May, and didn't.`), new Name('honour', 6)] },
    gone: { word: 'One name short', home: 'Go home', words: `[mine:yes? {rat} was in that box for a day and a half, and never said your name. {counsel} thinks it's the finest piece of luck that {counsel.he} has seen in thirty years.|{rat} was in that box for a day and a half, and never said {spared}'s name. {spared} can't understand it. {spared.He} says there must have been a page missing.] {rat.He} went out by the side, with two marshals and a suitcase. {rat.He} had the red wool round {rat.his} neck.`, does: [(s) => { sentences(s as Play); accusedLine(s as Play); if (s.x.mine !== 'yes') s.x.spared && new Bond('spared', 'v2_eight_spared', 4).run(s); }, new Tally(`Nobody knows but the two of you, and one of you has a new name.`)] },
    home: { word: 'Some of you', home: 'Go home', words: `{mid} is on the steps with nobody to go home with. You stand there. {downN} went out by the other door. [thin:yes? You could have been home by the spring, and you'd sat there, because they'd have done it for you. One of them wouldn't have.|You'd thought it'd be you. You'd had a bag packed, since the winter.] The caterer has brought sixteen.`, does: [(s) => { sentences(s as Play); accusedLine(s as Play); }, new Esteem('mid', 'v2_eight_year', 16), new Name('honour', 4), new Tally(`{rat.name} was number forty-one.`)] },
    guilty: { word: 'Guilty', good: false, home: 'Go with them', words: `They let you shake hands along the row. It takes some time, because everybody wants to say something, and nobody can think what. Number six comes over the rail, which isn't allowed, and puts the thing that she has knitted round your neck. It's a scarf. It's nine feet long, and it's mostly grey.`, does: [(s) => { const p = s as Play; sentences(p); jail(p.c, p.you, p.x.thin === 'yes' ? 3 : 6, 'the Enterprise Act'); accusedLine(p); }, new Esteem('mid', 'v2_eight_year', 14), new Tally(`{rat.name} was number forty-one.`), new Tally(`You've got the scarf. There's a red bit near one end, and you can remember what each of the rows was for.`)] },
    alone: { word: 'By yourself', home: 'Go home', words: `It takes eleven days, in a small room, with six in the jury. You're home before the end of the month. The first morning, you're up at seven, and shaved, with your coat on, before you remember.\n\nThey still bring sixteen. Somebody puts yours in front of your chair every day, and in the evening somebody takes it away.`, does: [(s) => { const p = s as Play; p.x.all = 'no'; const down = p.rng.shuffle(row(p).filter((id) => !isRat(p, id))).slice(0, 3); for (const id of down) { const q = p.person(id); if (q) { new Wound('one', 'v2_eight_alone', 14).run(Object.assign(p, { x: Object.assign(p.x, { one: id }) })); jail(p.c, q, p.rng.int(4, 9), 'the Enterprise Act'); } } p.mark(`Without you there, the jury had only the seven to look at. It was guilty for ${names(p, down)}.`); }, new Wound('mid', 'v2_eight_alone', 10), new Name('honour', -6), new Tally(`{mid} had been pouring your coffee. You found that out from a marshal.`)] },
    deal: { word: 'First', good: false, home: 'Go home, wherever it is', words: `You go in by the side door, in a suit that they've bought you. You talk until four, and you know where everybody sat. Six of them are looking at their hands. {rat} is looking at you. {rat.He} has got a card in {rat.his} pocket that's the same as yours, and {rat.he}'d been going to ring on the Friday.`, does: [(s) => { const p = s as Play; for (const id of row(p)) { p.x.one = id; new Wound('one', 'v2_eight_deal', 20).run(p); } const down = p.rng.shuffle(row(p)).slice(0, 4); for (const id of down) { const q = p.person(id); if (q) jail(p.c, q, p.rng.int(5, 11), 'the Enterprise Act'); } delete p.x.one; p.mark(`It was guilty for ${names(p, down)}, and thirty years between them.`); p.x.down = down.join(','); p.you.heat = 0; }, new Name('honour', -30), new Tally(`{rat.name} never did ring. There was only room for one.`)] },
    out: { word: 'Very kind', home: 'Go home', words: `It's a beautiful cushion. All that week you're given the first pick, and somebody carries your coat. On the Friday {counsel} takes you by the elbow, and says that you're going to be ill until it's over, on a doctor's letter, a long way out of town, and that you're going tonight. {counsel.He} has seen the cushion.`, does: [(s) => { const p = s as Play; for (const id of row(p)) { p.x.one = id; new Wound('one', 'v2_eight_kind', 12).run(p); } delete p.x.one; }, new Name('honour', -5), new Health('you', -8), new Tally(`It wasn't you. It was {rat.name}. They found that out in May, with everybody else.`)] },
  },
  seats: (s) => row(s).map((id) => ({ id })),
  drawn: (s) => ({ month: s.at, row: row(s).map((id) => ({ id, habit: String(s.x[`h${id}`]), gone: (s.v.beat === 'chairs' && ids(s, 'away').includes(id)) || (['door', 'cross'].includes(s.v.beat) && isRat(s, id)), kind: s.x.knows === 'yes' && Number(s.x.told) === id })), wool: String(s.x.wool ?? ''), wash: ['taps', 'nearly', 'spare', 'hurt'].includes(s.v.beat), water: ['taps', 'nearly', 'spare'].includes(s.v.beat), phones: s.v.beat === 'phones', safe: ['safe', 'laughs'].includes(s.v.beat) && s.x.teller === s.x.rat ? String(s.x.fill) : '', cake: s.v.beat === 'party' || s.v.end === 'cake' || s.v.end === 'safe', evening: ['hub', 'one', 'other', 'tale', 'tale2'].includes(s.v.beat), lunch: ['lunch', 'carpets', 'chairs'].includes(s.v.beat), three: s.v.beat === 'chairs', witness: ['wit1', 'wit2', 'wit3'].includes(s.v.beat) ? { id: s.n(s.v.beat.replace('it', '')) } : s.v.beat === 'carry' && s.x.wit !== undefined ? { id: s.n('wit') } : undefined, me: { id: s.you.id }, other: ['taps', 'nearly', 'spare'].includes(s.v.beat) ? { id: rat(s) } : s.v.beat === 'hurt' ? { id: s.n('who') } : undefined, chief: { id: s.n('chief') } }),
  sense: (s, open) => {
    const sure = suspects(s), take = (...ks: (string | undefined)[]) => ks.find((k) => k !== undefined && open.includes(k)) ?? open[open.length - 1], b = s.v.beat, p = sure.length === 1 ? `p${sure[0]}` : undefined;
    if (b === 'hub') return s.g('nerve') < 26 ? 'home' : s.at === 7 && p && still(s) ? p : s.g('table') < 30 || !sure.length ? take(...open.filter((k) => k.startsWith('p') && !s.seen(`ate:${k.slice(1)}`)), 'home') : s.at === 4 && !s.seen('other:counsel') ? 'other' : take(...open.filter((k) => k.startsWith('p') && (s.at < 5 || sure.includes(Number(k.slice(1)))) && !s.seen(`ate:${k.slice(1)}`)), 'home');
    if (b === 'one') return sure.length === 1 && s.at === 7 && s.n('who') === sure[0] ? take('safe', 'eat', 'gift', 'back') : take('eat', 'gift', 'house', 'back');
    if (b.startsWith('wit')) { const t = TESTIMONY[String(s.x[`t${b.slice(3)}`])]; return take(...t.right); }
    if (b === 'carry') { const ok = row(s).filter((id) => !sure.includes(id)).map((id) => `p${id}`); return sure.length && sure.length < 7 ? take(...ok) : 'self'; }
    return take('write', 'count', 'key', 'row', 'same', 'who', 'ask', 'leave', 'counsel', 'chairs', 'cold', 'note', 'safe', 'ham', 'look', 'water', 'still', 'book', 'sit', 'six', 'on', 'me', 'cut', 'take', 'sorry', 'stay', 'nod');
  },
  leave: 'Somebody sensible sits through the rest of it for you, writes down what there is to see, and does the best for all eight.',
  arranges: (c) => { const you = me(c.w); if (c.rng.chance(0.5)) you.heat = 70; },
  tune: 'court', gives: ['rat', 'double', 'accused', 'told', 'mid', 'down', 'spared', 'mine', 'secret', 'why', 'thin', 'knows', 'hurt', 'juror', 'artist', 'counsel', 'chief', 'hush', 'all', 'you'],
  memories: {
    v2_eight_gift: '{who} sent {you} a present in {yr}, in the middle of the trial.', v2_eight_home: '{who} had {you} asked about home, in front of everybody, in {yr}.', v2_eight_taps: '{who} washed {your} hands with {you} in {yr}, and let {you} say it first.',
    v2_eight_safe: '{who} and {you} told the government about a safe, in {yr}.', v2_eight_stays: '{who} asked {you} to come back and sit down, in {yr}, and {you} did.', v2_eight_never: '{who} knew about {you} in {yr}, and said that they\'d never been in there.',
    v2_eight_water: '{who} poured {you} a glass of water in {yr}, when everybody else was laughing.', v2_eight_year: '{who} sat next to {you} for ten months in {yr}, and never once asked for the mustard.', v2_eight_ham: '{who} knew what {you} had done in {yr}, and told them all that it was somebody else.',
    v2_eight_told: '{who} said the name in {yr}, when nobody else would.', v2_eight_wrong: '{who} told them all that it was {you}, in {yr}. It wasn\'t.', v2_eight_hurt: '{who} asked {you} to {your} face, in {yr}, if it was {you}.',
    v2_eight_spared: '{you} was never mentioned in court in {yr}. {who} has never said why.', v2_eight_alone: '{who} got a trial of {who}\'s own in {yr}, and left {you} to it.', v2_eight_deal: '{who} went in by the side door in {yr}, and told them where {you} sat.', v2_eight_kind: '{who} was writing about {you} in a notebook, in {yr}.',
  },
});

/** What is seen by everybody, put into the notebook. */
function sees(s: Play) { const [a, b] = ids(s, 'off'); s.note(habit(s, a).off, a); s.note(habit(s, b).off, b); }
function colds(s: Play) { const [a, b] = ids(s, 'first'); s.note(`The cold started with the government's young one. {one} was sneezing three days later, before anybody else at your table but one.`, a); s.note(`{one} was sneezing the same day as that.`, b); s.note(`{one} never had it. {one.He} hadn't been in to lunch.`, s.n('double')); }
function looked(s: Play) { const [a, b] = ids(s, 'looks'); s.note(`{one} was looking at {one.his} hands before {chief} had asked the question.`, a); s.note(`{one} was looking at {one.his} hands before {chief} had asked the question.`, b); s.to('wit3'); }
/** It wasn't them. They won't say anything to the others about it, which is worse. */
function wronged(s: Play, n: number) { s.x.hurt = s.n('who'); s.x.accused = s.n('who'); s.add('table', -8); new Wound('who', 'v2_eight_hurt', n).run(s); s.note(isDouble(s, s.n('who')) ? `It wasn't {one}. {one.He} was hiding something else.` : `It wasn't {one}.`, s.n('who')); }
/** Whoever it could still be, from what's in the notebook and nothing else. Each thing that's written down leaves some of them in it. */
export function suspects(s: Play): number[] {
  const { notes } = s.v, all = row(s), first = (id: number) => s.person(id)!.first, on = (re: RegExp) => notes.filter((n) => re.test(n.t)), of = (re: RegExp) => on(re).flatMap((n) => (n.who === undefined ? all.filter((id) => new RegExp(`\\b${first(id)}\\b`).test(n.t)) : [n.who]));
  let left = all; const only = (some: number[]) => { if (some.length) { const x = left.filter((id) => some.includes(id)); if (x.length) left = x; } }, not = (some: number[]) => { left = left.filter((id) => !some.includes(id)); };
  only(of(/wasn't there. Nor were/)); const tape = on(/can't put a name to/)[0]; if (tape) only(all.filter((id) => tape.t.includes(habit(s, id).tape)));
  only(of(/sneezing/)); not(of(/^It wasn't|never had it|It got there|every day since|never asked you a thing|are all still up/)); only(of(/answer ready|left your present|photographs that have gone|asked you twice/));
  return left;
}
