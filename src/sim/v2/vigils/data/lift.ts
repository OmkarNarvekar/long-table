// Between floors. The power fails along the whole coast, and he's in a lift until the morning with an old woman, a cake for eighty, and the man
// who has been asking about him for two years. Two things are hidden, and everything that can be seen is true either way if it's looked at
// quickly: whether the man knows who he is (`knows`, and since when), and who's paying for it and why (`truth`).
//
// He tells lies and has to remember them. What he has said is kept in `x` and never shown, and it's offered back to him wrongly. When a story
// has run out the man works it out, says nothing at all, and nods: the gauge goes back up and never comes down again. That's the only sign.
import '../../../cards/family/card';
import { addWords, type Line } from '../../../cards/say';
import { Bond, Dread, Esteem, Health, Heat, Learns, Name, Owes, Wound } from '../../../cards/results';
import { Close, RING, atOdds, outranks } from '../../../directors/close';
import { Later, PersonPart, ReasonPart } from '../../../directors/parts';
import type { Stage } from '../../../cards/stage';
import { feel, hatred, isAlive, P } from '../../../world';
import { free, me, mine } from '../../kit';
import { arrival, by, DeadPart, notIn, single } from '../../scenes/cast';
import { Dies } from '../../scenes/results';
import { Ends, Gets, Keeps, Logs, Moves, Notices, Passes, Tally, To, Uses, Vigil, type Play, type VigilAnswer } from '../kit';

const HOURS = ['5.27', '6', '7', '8', '9', '10', '11', '12', '1', '2', '3', '4', '5', '6.30'];
const SAID: Record<string, string> = { '5.27': 'half past five', '6': 'six o\'clock', '7': 'seven o\'clock', '8': 'eight o\'clock', '9': 'nine o\'clock', '10': 'ten o\'clock', '11': 'eleven o\'clock', '12': 'midnight', '1': 'one o\'clock', '2': 'two o\'clock', '3': 'three o\'clock', '4': 'four o\'clock', '5': 'five o\'clock', '6.30': 'half past six' };
/** The name in his hat, which is the hatter's. */
const HATTER = 'Ampleforth', TRADES = ['hats', 'teeth', 'coffins'];
const knows = (s: Stage) => s.x.knows === 'yes', open = (s: Stage) => s.x.open === 'yes';
const lit = (s: Stage) => s.x.lit === 'yes' && (s as Play).g('light') > 0;
const oclock = (h: string) => SAID[h] ?? `${h} o'clock`;
addWords({
  oclock: (s) => oclock((s as Play).clock?.[(s as Play).at] ?? '5.27'), liftname: (s) => String(s.x.as ?? s.you.last), lifttrade: (s) => String(s.x.trade ?? 'hats'), liftsince: (s) => oclock(String(s.x.since ?? '9')),
  liftcalls: (s) => called(s as Play),
  // she's a baker's age, and he may be older than she is, or have come here grown up
  liftknew: (s) => { const l = s.p('lady'); return l && s.you.born - l.born > 17 * 365 && !s.you.traits.includes('offtheboat') ? 'has known you since you were small' : 'has known you for a good many years'; },
});
/** Something that won't go with the rest. A man who knows already doesn't turn a hair. */
const slips = (n: number) => new Moves('story', (s) => (knows(s) ? 0 : -n));
const warms = (n: number) => new Moves('trust', n);
/** The trade that he offers back, which is the one that he was told, or one that he wasn't. Settled when the question comes up. */
const offered = (s: Stage) => ((s as Play).v.dice % 2 ? String(s.x.trade) : TRADES.find((k) => k !== s.x.trade)!);
/** What's to be heard when nothing is happening. No hour is told twice: each is crossed off as it goes by. */
const HOURLY: [(s: Play) => boolean, string[]][] = [];
const heard = (s: Stage) => String(s.x.heard ?? '').split(' ');
const turns = (is: (s: Play) => boolean, ...ls: string[]): Line[] => { const k = HOURLY.push([is, ls]) - 1; return ls.map((l, i) => [(s: Stage) => s.x.now === `${k}.${i}`, l] as const); };
/** Picked as he comes back to it, so that the page holds still while he reads. */
const pick = (s: Play) => { const all = HOURLY.flatMap(([is, ls], k) => (is(s) ? ls.map((_, i) => `${k}.${i}`) : [])); s.x.now = all.find((id) => !heard(s).includes(id)) ?? ''; s.x.heard = `${String(s.x.heard ?? '')} ${s.x.now}`; };
/** Something true gets something true, and more of it if nobody can see anybody's face. */
const trusts = new Moves('trust', (s) => (lit(s) ? 12 : 20));
/** The name that somebody says in the dark. */
const called = (s: Play) => (s.v.dice % 2 ? String(s.x.as) : s.x.as === HATTER ? 'Osgood' : HATTER);
const trade = (k: string) => (s: Stage) => s.x.trade === k;
const pages = (s: Play) => s.times('pages') - 1;

export const BETWEEN = new Vigil('lift', {
  name: 'Between floors', about: 'Thirteen hours in a stuck lift with an old woman, a cake for eighty, and the man who has been looking for you.',
  cast: {
    lady: new PersonPart({ sex: 'f', life: false, age: [58, 86], also: (p, { w }) => p.houseId !== me(w).houseId, better: (p, { w }) => (p.hood === me(w).hood ? 6 : 1) }),
    porter: new PersonPart({ sex: 'm', life: false, age: [48, 72], also: (p, { w }) => p.houseId !== me(w).houseId, better: (p) => (['clerk', 'dockworker', 'idle', 'retired'].includes(p.role) ? 4 : 1) }),
    home: new Close([RING.mate, RING.parents, RING.children], { optional: true, age: [18, 95], never: [] }),
    boss: new PersonPart({ optional: true, age: [25, 95], also: (p, { w }) => p.id === mine(w)?.boss && p.id !== me(w).id }),
    old: new PersonPart({ optional: true, life: false, age: [66, 96], also: (p, c, so) => p.houseId !== me(c.w).houseId && p.wealth > 1500 && !p.children.some((k) => isAlive(P(c.w, k))) && notIn('lady', 'porter')(p, c, so), better: (p, { w }) => (p.hood === me(w).hood ? 5 : 1) }),
    truth: new ReasonPart({ home: (_c, so) => (so.home === undefined ? 0 : 3), boss: (_c, so) => (so.boss === undefined ? 0 : 3), old: (_c, so) => (so.old === undefined ? 0 : 2) }),
    // somebody whose name could be borrowed, if it comes to that: his own sex, and another surname
    friend: new Close([RING.friends, RING.cousins, RING.siblings, RING.mates, RING.men], { optional: true, age: [18, 85], never: [outranks, atOdds, (p, { w }) => p.sex !== me(w).sex || p.last === me(w).last] }),
    lost: new DeadPart((p, { w }) => p.died! < w.day - 60 && w.day - p.born > 20 * 365 && (feel(w, me(w).id, p.id).affection > 6 || p.houseId === me(w).houseId), { optional: true, better: (p, { w }) => 1 + feel(w, me(w).id, p.id).affection }),
    foe: new PersonPart({ optional: true, age: [20, 90], also: (p, { w }) => p.houseId !== me(w).houseId && hatred(w, p.id, me(w).id) > 3, better: (p, { w }) => hatred(w, p.id, me(w).id) }),
  },
  later: {
    him: new Later(), payer: new Later(),
    bride: new PersonPart({ optional: true, sex: 'f', life: false, age: [19, 36], also: (p, { w }) => single(w, p) && p.houseId !== me(w).houseId }),
    groom: new PersonPart({ optional: true, sex: 'm', life: false, age: [20, 42], also: (p, { w }, so) => single(w, p) && p.houseId !== me(w).houseId && so.bride !== undefined && p.houseId !== P(w, Number(so.bride))?.houseId }),
  },
  title: 'Between floors', where: (() => `{now}, between the nineteenth and the twentieth`)(),
  clock: HOURS, clockTip: 'The hours until the morning. Nearly everything that you do takes one of them, and some things take a candle as well.',
  gauges: {
    story: { label: 'Story', tip: 'How well what you\'ve said hangs together, as far as you can tell from his face. A lie has to go on being true until the morning. So does everything that you say about yourself which he may have written down already.', start: 100, words: [[24, 'he\'s stopped nodding'], [49, 'he asks twice'], [74, 'he nods, late'], [100, 'he nods']], red: ['below', 35] },
    trust: { label: 'Him', tip: 'How much he\'d tell you. Something true from you gets something true from him.', start: 10, words: [[20, 'a stranger'], [44, 'civil'], [69, 'warmer'], [89, 'close'], [100, 'a friend']], red: ['below', 0] },
    light: { label: 'Candle', tip: 'It burns for about five hours, and there are thirteen. Lit, you can see what his face does. Out, anything true that you tell him counts for more.', start: 100, words: [[0, 'out'], [30, 'a stub'], [65, 'half'], [100, 'whole']] },
  },
  things: {
    hat: { label: 'Your hat', tip: 'It has a name in it in gold letters, which is the name of the shop.' },
    flask: { label: 'Her flask', tip: 'It holds four cups of coffee. When it\'s empty it holds four cups of anything.' },
    wine: { label: 'A bottle from the wedding', tip: 'It\'s warm in the hand, and it makes people talk. There are thirteen hours, and no washroom.' },
    candles: { label: 'Six candles from the top table', tip: 'They were in silver sticks an hour ago. They\'d see you through to the morning.' },
    book: { label: 'A small green book', tip: 'It has your name on the first page, in capitals.' },
  },
  sets: (s) => {
    s.x.seen ??= s.rng.chance(0.55) ? 'yes' : 'no'; s.x.knows ??= s.x.seen === 'no' || s.rng.chance(0.35) ? 'yes' : 'no';
    s.x.him ??= arrival(s.c, { role: 'clerk', ages: [50, 60], sex: 'm' });
    s.x.payer = s.n(String(s.x.truth)); s.x.since = knows(s) ? '5.27' : ''; s.x.open = 'no'; s.x.lit = 'no'; s.x.calm = 0; s.x.gave = 0;
    if (s.x.let === 'yes') s.add('trust', 15); if (s.x.hurt === 'yes') s.add('trust', -10);
    s.gets('hat'); s.comes(s.n('him')); s.comes(s.n('lady'));
  },
  first: 'stops', hub: (s) => { if (!s.left) return 'lights'; pick(s); return 'dark'; },
  // a man whose story has run out isn't told so. From then on nothing that he says can hurt him, and it ought to worry him
  done: (s) => { if (!knows(s) && s.g('story') <= 0) { s.x.knows = 'yes'; s.x.since = s.clock[s.at]; s.v.g.story = 100; } return undefined; },
  hour: (s) => { if (lit(s)) { s.add('light', s.has('candles') ? -5 : -17); if (s.g('light') <= 0) { s.x.lit = 'no'; s.log('The candle burned out.'); } } if (s.at >= 9) s.add('trust', 2); },
  beats: {
    stops: {
      words: [
        ['seen:yes', `You've gone up seventeen floors behind a man in a good brown hat, who's looking for you, and who has said "after you". On your other side there's {lady.name}, who bakes, and {liftknew}. She's got a wedding cake for eighty in her arms. She has looked at him, and at you, and then very hard at the cake.\n\nAt 5.27 the lift stops, and the light goes out.`],
        `You nearly missed it. A man in a good brown hat had his foot in the gate before you were halfway across the lobby, and then he asked which floor. There's also {lady.name}, who bakes, and {liftknew}. She's got a wedding cake for eighty in her arms, and she hasn't said good evening, which isn't like her.\n\nAt 5.27 the lift stops, and the light goes out.`,
      ],
      says: { who: 'him', t: `Nobody's touching anything, are they?` }, noise: 'fall',
      answers: {
        match: { say: `Strike a match.`, hint: `You'd see where you are. Everybody else would see where you are too.`, noise: 'match', does: [new Keeps('lit', 'yes'), new Moves('light', -3), new To('names')], ends: `There's a brass arrow over the gate, stuck halfway between 19 and 20. Behind the gate it's bricks, and above the bricks there's a gap of about a foot, with the bottom of somebody's door in it. {him.first} has a candle in his pocket. He says that he always has.` },
        phone: { say: `Feel along the wall for the telephone.`, hint: `There's a small cupboard. It rings somewhere.`, noise: 'bell', does: [new Keeps('rang', 'yes'), new To('names')], ends: `It rings for a long time. "Porter," says somebody who has been running. It's {porter.name}, in the basement. The lights are out in the whole building, he says, and in the whole street, and he has a cousin forty miles off who's just rung to say that they're out there. "Is it dark, where you are?" he says.` },
        lady: { say: `"Has anybody got the cake?"`, hint: `She's on her feet, and she's been on them since four this morning.`, does: [new Esteem('lady', 'v2_lift_cake', 6), warms(5), new To('names')], ends: `"I've got the cake," says {lady.first}, out of the dark. It takes the two of you to get it down on the floor without anybody putting a hand in it. The man in the hat turns out to have a candle in his pocket. He carries one everywhere, he says, and this is the first time.` },
      },
    },
    names: {
      words: [
        ['knows:yes', `"{him.name}," says the man, with the candle under his chin. "How do you do." He shakes hands with both of you. He doesn't ask what you're called.\n\nIt's {lady.first} who does. She has known what you're called for a very long time. "And what do we call you, dear?" she says, and she looks you in the eye until you've understood.[pic:yes? While the candle's up you see the edge of a photograph in his hatband. It was in the photographer's window.|][let:yes? "I've had a very nice month," he tells her. "Tailors, mostly."|][hurt:yes? He holds his jaw on the left side when he talks.|]`],
        `"{him.name}," says the man, with the candle under his chin. "How do you do. And you are?"\n\nHe has a pencil behind his ear. {lady.first} has known what you're called for a very long time. "Yes," she says, "what do we call you, dear?" and she looks you in the eye until you've understood.`,
      ],
      who: 'him', mood: 'easy',
      answers: {
        own: { say: `Give him your own name.`, hint: `[seen:yes? He's been saying it to people all over the city. You'd see what he does when it's said to him.|It's what people do in lifts.]`, does: [new Keeps('name', 'own'), new Keeps('as', (s) => s.you.last)], goes: [
          { when: 'knows:yes', does: [new Notices('You told him your own name. He said, "Pleased to meet you."'), new To('trade')], ends: `"Pleased to meet you," he says. He has gone rather pink. It could be the candle.` },
          { does: [slips(5), warms(8), new Notices('You told him your own name, and he laughed so much that he had to sit down.'), new To('trade')], ends: `He stares at you. Then he laughs, and he goes on until he has to sit down on the floor. "I've had two people tell me that this year," he says, "and one of them was a nun. All right. {you.last} it is." He calls you that for the rest of the night. He enjoys it more every time.` },
        ] },
        hat: { say: `Give him the name in your hat.`, hint: `It says ${HATTER} & Son. It's in gold, and it's the only name that you can think of.`, does: [new Keeps('name', 'hat'), new Keeps('as', HATTER), slips(12), new To('trade')], ends: `"${HATTER}," he says. He seems to be waiting for some more of it. "Like the hats?"\n\n"There's an uncle," says {lady.first}.` },
        friend: { say: `Say that you're {friend.name}.`, if: (q) => q.there('friend') && q.p('friend')!.sex === q.you.sex && q.p('friend')!.last !== q.you.last, hint: `It's a good, plain name, and somebody's using it.`, does: [new Keeps('name', 'friend'), new Keeps('as', (s) => s.p('friend')!.last), slips(45), new To('trade')], ends: `"{friend.last}," he says. "That's funny. I bought lunch for a {friend.name} in the spring." He looks at the ceiling for a while. "There must be a lot of them."` },
        lost: { say: `Say that you're {lost.first}.`, if: (q) => { const l = q.p('lost'); return !!l && l.sex === q.you.sex && l.first !== q.you.first; }, hint: `{lost.He} wouldn't mind. {lost.He} hasn't minded anything lately.`, does: [new Keeps('name', 'lost'), new Keeps('as', (s) => s.p('lost')!.first), slips(15), new To('trade')], ends: `{lady.first} was at the funeral. She moves the string on the cake box a quarter of an inch to the left. "It's a lovely name," she says. You'll be hearing it all night, and you hadn't thought of that.` },
      },
    },
    trade: {
      words: `"I'm in paper," says {him.first}. "Forms, mostly. And what are you in, {liftname}?"\n\nHe's sitting with his back against the gate and his hat on his knee, and he has all the time in the world. [limp:yes? He's looking for somebody with a limp, a glass eye and a harp, so you've got that on your side. |]You've got a clean collar, two hands, and about as long as it takes a match to burn down.`,
      who: 'him', mood: 'easy',
      answers: {
        hats: { say: `"Hats."`, hint: `Everybody has one. He's got one with him.`, does: [new Keeps('trade', 'hats'), new Passes(), new To('trial')] },
        teeth: { say: `"Teeth."`, hint: `Nobody ever wants to hear any more about it.`, does: [new Keeps('trade', 'teeth'), new Passes(), new To('trial')] },
        coffins: { say: `"Coffins."`, hint: `It'd be quiet for a bit.`, does: [new Keeps('trade', 'coffins'), new Passes(), new To('trial')] },
      },
    },
    // every trade has a customer in it
    trial: {
      words: [
        [trade('hats'), `"Hats!" says {him.first}, and he holds his out to you across the cake with both hands, as if it were ill. It's a good one. There's a gold name in the lining, and the name is ${HATTER} & Son. "It's never sat right," he says. "What's the matter with it?"`],
        [trade('teeth'), `Nobody says anything for a time. Then {him.first} moves the candle closer to himself, and opens his mouth, and points. It's at the back on the left. [hurt:yes? There used to be a whole one there. Somebody asked him to stop doing something, he says, behind a station, and they were very nice about it afterwards.|He's been meaning to have it seen to since the spring.]\n\n"{liftname} did my bridge," says {lady.first}. "Lovely work."`],
        `It's quiet for quite a long time.\n\n"And do they," says {him.first}, and stops, and turns his hat round on his knee. "I've always wanted to ask somebody. Do they look as though they know?"`,
      ],
      who: 'him', mood: 'uneasy',
      answers: (s): Record<string, VigilAnswer> => (s.x.trade === 'hats' ? {
        small: { say: `"It's a seven and a quarter, and you're a seven and three eighths."`, hint: `You've bought hats. You've never sold one.`, why: 'Your cunning. It has to be said quickly.', goes: [
          { odds: by('cunning', 0.45), does: [warms(12)], ends: `He looks inside it, and it is. "Thirty years," he says. He puts it on, and takes it off, and shakes his head at it. You've no idea what size he is.` },
          { does: [slips(22)], ends: `He looks inside it. "It says seven and a half," he says. He's sorry to have to tell you.` },
        ] },
        wear: { say: `"Nothing. You've got it on backwards."`, hint: `He'd try it. Anybody would.`, does: [slips(8), warms(8)], ends: `He puts it on the other way round, and asks {lady.first} how it looks. She says that it takes years off him. He leaves it that way.` },
      } : s.x.trade === 'teeth' ? {
        look: { say: `Have a look at it.`, hint: `He'd be holding the candle. You'd only have to breathe in through your nose.`, why: 'Your nerve, and whether you\'ve ever looked into anybody\'s mouth before.', goes: [
          { odds: by('nerve', 0.42), does: [warms(16), new Keeps('tooth', 'yes'), new Notices('He has a bad tooth, at the back on the left, and he lets you look at it.')], ends: `You tap it with {lady.first}'s teaspoon. He goes up on his toes. "That's the one," you say. "It'll have to come out." He says that he knew it. He says thank you, with the spoon still in.` },
          { does: [slips(18)], ends: `You look for a long time. "That's a nice one," you say.\n\n"It's a gap," says {him.first}.` },
        ] },
        hours: { say: `"I'm closed. Come on Thursday."`, hint: `It's what they say.`, does: [slips(4), new Keeps('booked', 'yes'), new Notices('He wrote down an appointment, for Thursday, with a dentist who doesn\'t exist.')], ends: `"What time?" says {him.first}, and he gets a pencil out. You give him ten past two. He writes it down.` },
      } : {
        know: { say: `"No. They look as if they'd left something on the stove."`, hint: `He'd like it to be true.`, does: [warms(14)], ends: `{him.first} thinks about it. "That's how I'll look," he says. {lady.first} says that her husband looked as if he'd won.` },
        most: { say: `"It's mostly paperwork."`, hint: `He's in forms. He'd want to know which.`, does: [slips(14), warms(3)], ends: `"The 41 or the 41A?" says {him.first}.\n\nYou say that it depends.` },
      }),
    },
    coffee: {
      at: [1, 2],
      words: [
        ['knows:yes', `{lady.first} has a flask of coffee in her bag, and one cup, and a twist of paper with sugar in it. {him.first} pours. He gives her hers, and she drinks it. Then he fills the cup again, puts in four spoons, stirs it, and hands it across to you. He's talking about parking.`],
        `{lady.first} has a flask of coffee in her bag, and one cup, and a twist of paper with sugar in it. {him.first} pours. He gives her hers, and she drinks it. Then he fills the cup again, and holds the spoon over it, and looks at you. "Sugar?" he says.`,
      ],
      who: 'him', mood: 'easy',
      answers: (s): Record<string, VigilAnswer> => (knows(s) ? {
        drink: { say: `Drink it.`, hint: `It's how you like it.`, does: [warms(4), new Gets('flask'), new Notices('He put four sugars in your coffee. He hadn\'t asked.')], ends: `It's exactly right. That's the trouble with it.` },
        how: { say: `"How did you know?"`, hint: `He'd have to say something.`, does: [warms(2), new Gets('flask'), new Notices('He put four sugars in your coffee without asking. "You look like a four," he said.')], ends: `He stops stirring. "You look like a four," says {him.first}. It's the first time tonight that he has needed to think.` },
      } : {
        four: { say: `"Four."`, hint: `It's how you like it. There's a barber who might have mentioned it.`, does: [slips(16), warms(6), new Gets('flask')], ends: `"Four," says {him.first}, and his spoon stops over the paper. "I know somebody who has four." He means that he has read it.` },
        none: { say: `"No, thank you."`, hint: `You can't stand it without.`, does: [new Keeps('sugar', 'none'), new Gets('flask')], ends: `You drink it. {lady.first}, who has made your coffee at three christenings and a wake, watches it go down with real interest.` },
      }),
    },
    rings: {
      at: [1, 3],
      words: `The telephone in the wall rings. It's {porter.name}, the night porter, from the basement. He only wanted to see if you were all right, he says. He says it again. He's got one lamp down there, and there's something the matter with the wick.\n\nHe doesn't ring off. You can hear him breathing. "It's very big, down here," he says.`,
      noise: 'bell',
      answers: {
        talk: { say: `"Tell me what you can see from where you're sitting."`, hint: `He's in charge of thirty floors, and he's afraid of the dark. He'd rather that nobody noticed.`, does: [new Keeps('calm', (s) => s.n('calm') + 1), new Esteem('porter', 'v2_lift_porter', 12), warms(8), new Passes(), new Logs(`{porter.first} rang, and went through everything in the basement with you, one thing at a time.`)], ends: `A boiler. A bicycle. A calendar with a horse on it. By the time that you've got him round to the door it's a room again, and he's a bit cross with you. "I'll ring at the hour," he says. "In case you're nervous."` },
        key: { say: `"Who's got the key to these doors?"`, hint: `He has. He's in the basement, and it's nineteen floors up, and there isn't a light on any of them.`, does: [new Keeps('key', 'yes'), new Notices('{porter} has the key, and the handle that winds the lift. They\'re in the basement with him. There are thirty floors of stairs, and no light on any of them.', 'porter'), new Passes()], ends: `"I have," he says. It's quiet for a time. "I couldn't come up, though," he says. "I'm not supposed to leave the boiler."\n\nThe boiler's been off since half past five.` },
        home: { say: `Ask him to ring your home, and say you're all right.`, hint: `He'd want to know the number, and who to ask for. {him.first} is two feet away.`, does: [slips(26), new Keeps('home', 'rang'), new Passes()], ends: `You give him the number with your hand round the mouthpiece. In five minutes he rings back, and he's got a voice like a railway station. "They say your dinner's on the stove, {you.last}!" he says.\n\n"Wrong lift," you say, and hang up.` },
      },
    },
    feet: {
      at: [3, 4], if: ['bride', 'groom'],
      words: `There's a light in the gap over the bricks, and then there are shoes in it. They've come down ten floors with the candles off the tables. It's the wedding. There's a pair of white satin ones, and a voice above them that says that it's {bride.name}, and is that the cake?\n\nIt's a gap of a foot, and the cake's fourteen inches. {lady.first} has measured it with her hand, twice. She sits back on her heels. "They'll have to have it in slices," she says.`,
      noise: 'crowd',
      answers: {
        candles: { say: `Cut it up, and ask for candles.`, hint: `It's nine hours until it's light.`, does: [new Gets('candles'), new Moves('light', 60), new Keeps('lit', 'yes'), new Keeps('cake', 'cut'), warms(4), new Passes()], ends: `It takes an hour. {lady.first} cuts, {him.first} holds the plate, and you hand it up through the gap, eighty times, to one hand after another. Somebody's uncle passes down six candles and a paper hat. There's a sugar bride left over at the end, and nobody likes to eat her.` },
        wine: { say: `Cut it up, and ask for a bottle.`, hint: `It's cold in here. It does loosen people. It loosens everything.`, does: [new Gets('wine'), new Keeps('drank', 'yes'), new Keeps('cake', 'cut'), warms(16), new Passes()], ends: `It takes an hour, and eighty slices, and eighty hands. The bottle comes down on a dressing gown cord with the groom's compliments. {him.first} makes a speech to the shoes. It's about marriage, and he's hardly got going when they have to take the satin ones away to cry.` },
        coat: { say: `Cut it up, and ask for a coat for {lady}.`, hint: `She's {lady.age}, and she's come out in a cardigan. You'd be asking for that, and not for a light.`, does: [new Keeps('cake', 'cut'), new Keeps('warm', 'yes'), new Esteem('lady', 'v2_lift_coat', 14), warms(8), new Passes()], ends: `It takes an hour, and eighty slices. What comes down through the gap at the end of it is somebody's mink. {lady.first} puts it on over the cardigan. She strokes the sleeve one way, and then the other. "I shan't want to be rescued now," she says.` },
      },
    },
    asks: {
      at: [4, 5], if: (s) => !open(s),
      words: [
        [(s) => offered(s) === 'hats', `{him.first} has been thinking. "It must be hard," he says, "with young people not wearing them. Hats. My nephew hasn't got one. Do you worry about it?"`],
        [(s) => offered(s) === 'teeth', `{him.first} has been thinking. "What I'd never manage," he says, "is them looking up at you. All day, with their mouths open. Is it true that they bite?"`],
        `{him.first} has been thinking. "What do you do about a tall one?" he says. "Do you have them in stock, or do you have to send out for the wood?"`,
      ],
      who: 'him', mood: 'calm',
      answers: Object.fromEntries(TRADES.map((k) => [k, { say: { hats: `"They'll come back to hats. Their ears will get cold."`, teeth: `"Only the ones that you've known for years."`, coffins: `"You bend the knees, and you don't tell anybody."` }[k]!, hint: { hats: `That's if it was hats.`, teeth: `That's if it was teeth.`, coffins: `That's if it was coffins. It was about four hours ago.` }[k]!, blind: true, goes: [
        { when: (s: Stage) => s.x.trade === k && offered(s) !== k, does: [warms(12), new Passes()], ends: `He looks at you with his head on one side. "${k[0].toUpperCase()}${k.slice(1)}," says {him.first}. "Of course it was. I don't know where I got the other from." He strikes something out, on his knee, where he thinks that you can't see.` },
        { when: trade(k), does: [warms(8), new Passes()], ends: { hats: `He'd never thought of it like that, he says. He pulls his own down a bit. {lady.first} has shut her eyes.`, teeth: `He laughs with his hand over his mouth. {lady.first} has shut her eyes.`, coffins: `He's very struck by it. He says it over to himself. {lady.first} has shut her eyes.` }[k]! },
        { does: [slips(48), new Passes()], ends: `It's out before you see {lady.first}'s face. {him.first} is nodding. "I must have misheard you," he says. "Before."` },
      ] }])),
    },
    bursting: {
      at: [5, 7],
      words: `Nobody has said it. {lady.first} has crossed her ankles one way, and then the other way, and now she's telling you all about a waterfall that she went to with her sister, and she has stopped in the middle. {him.first} is standing up, for a change, he says. You've been thinking about it yourself since [drank:yes? the bottle|the coffee].\n\nThere's a flask, which holds four cups. There's a cake box. There are two good hats.`,
      who: 'lady', mood: 'uneasy',
      answers: {
        hat: { say: `Put your own hat in the corner, and turn your back.`, needs: 'hat', hint: `It cost a good deal. You'd not be wearing it home.`, noise: 'water', does: [new Uses('hat'), new Keeps('hatgone', 'yours'), new Esteem('lady', 'v2_lift_hat', 22), warms(18), new Name('honour', 3), new Passes()], ends: `You set it down in the corner without a word, right way up. "Oh," says {lady.first}. "It's such a nice one." Then the two of you stand with your noses against the gate and sing, so as not to hear, and when she's finished it turns out that everybody had been waiting for somebody to go first.` },
        his: { say: `"That's a nice deep hat you've got, {him}."`, hint: `He's fond of it. He'd see that somebody had to.`, noise: 'water', does: [new Keeps('hatgone', 'his'), new Esteem('lady', 'v2_lift_hat', 8), warms(-6), new Passes()], ends: `He looks at it on both sides. He puts it down in the corner himself. Everybody faces the wall and sings, a verse each, and {him.first} knows only the sad ones. "Thirty years," he says afterwards, to the bricks.` },
        flask: { say: `Hand her the flask, and start singing.`, needs: 'flask', hint: `It holds four cups. There are three of you.`, noise: 'water', does: [new Uses('flask'), new Learns('you', 'discretion', 0.3), warms(10), new Passes()], ends: `You sing with your face to the wall, and {him.first} comes in with the bass. It holds four cups exactly. {lady.first} screws the lid on, wipes it, and puts it back in her bag, upright, and from then until the morning nobody goes near that bag.` },
      },
    },
    callsyou: {
      at: [6, 8], if: (s) => !open(s),
      words: `Somebody has pinched out the candle, to save it, and nobody has spoken for a while. You'd thought that he was asleep.\n\n"Are you awake, {liftcalls}?" says {him.first}, out of the dark.`,
      noise: 'ask',
      answers: {
        yes: { say: `"Yes."`, hint: `If that's what you're called.`, blind: true, goes: [
          { when: (s) => called(s as Play) === s.x.as, does: [new Keeps('lit', 'no'), warms(10)], ends: `"I can never sleep in a new place," he says. He tells you about some of the old ones. There's a hotel with a parrot, and a bench in a railway station that he speaks of with real affection.` },
          { does: [new Keeps('lit', 'no'), slips(46)], ends: `It's quiet. "That's funny," says {him.first}. "I'd got it wrong. I'd just thought so, when you said yes."` },
        ] },
        no: { say: `Say nothing.`, hint: `A person doesn't answer to somebody else's name.`, blind: true, goes: [
          { when: (s) => called(s as Play) !== s.x.as, does: [new Keeps('lit', 'no'), warms(4)], ends: `"No," he says. "That's not it, is it. {liftname}. I'm terrible with names." He isn't. It's what he does for a living.` },
          { does: [new Keeps('lit', 'no'), slips(24)], ends: `You lie there and listen to yourself not answering. After a time a pencil starts, very softly. It's quite something, to be able to write in the dark.` },
        ] },
        who: { say: `"Who's {liftcalls}?"`, hint: `It's either a very good answer or a very bad one.`, blind: true, goes: [
          { when: (s) => called(s as Play) !== s.x.as, does: [new Keeps('lit', 'no'), warms(8)], ends: `"Isn't that what you said?" says {him.first}. He's smiling. You can hear it. "I'll get there. {liftname}."` },
          { does: [new Keeps('lit', 'no'), slips(50)], ends: `Nobody breathes. "You're half asleep, dear," says {lady.first}, quite loudly.` },
        ] },
      },
    },
    drop: {
      at: [7, 9], weight: 3, if: (s) => !open(s),
      words: `There's a bang over your heads like a door in an empty church, and the floor goes away.\n\nIt's eighteen inches. It feels like all nineteen floors. Whatever was alight goes out. In the middle of it somebody has got hold of your arm, hard, and somebody has shouted your name. [name:own? Nobody in here has called you that all night.|It wasn't {liftname}.] It was "{you.first}!" Then it stops, and swings, and nobody says anything at all.`,
      noise: 'fall',
      answers: {
        light: { say: `Get a match lit, and look at your sleeve.`, hint: `Somebody had hold of it. It was a good, hard grip.`, noise: 'match', does: [new Keeps('sleeve', 'yes'), new Keeps('lit', 'yes'), slips(12), new Notices((`[knows:yes? There's candle wax on your left sleeve, where somebody had hold of it.|There are four white fingermarks on your left sleeve. It's icing sugar.]`))], ends: `{lady.first} has the cake knife in her lap, and sugar to the elbows. {him.first} has the candle, and hot wax all over his hand. They're both looking at the ceiling.` },
        who: { say: `"Who said that?"`, hint: `One of them did. They've both had time to think.`, does: [new Keeps('lit', 'no'), slips(8)], ends: `"Said what, dear?" says {lady.first}.\n\n"I didn't hear anything," says {him.first}.\n\nThey can't both be polite.` },
        hush: { say: `Say nothing about it.`, hint: `They'd both know that you'd heard.`, does: [new Keeps('lit', 'no'), warms(6), new Learns('you', 'discretion', 0.3)], ends: `Nobody mentions it. {him.first} remarks, in a minute or two, that it'll be the cable settling. {lady.first} says that hers does that.` },
      },
    },
    coat: {
      at: [8, 10], if: '!warm:yes',
      words: `It has got cold enough to hear. {him.first} has taken off his overcoat and put it round {lady.first}'s shoulders, and gone back to his corner in his jacket with his arms crossed. She's asleep, with her mouth a little open. He is too, or he's being polite.\n\nThe pocket's on your side. There's a corner of something green sticking out of it.`,
      who: 'lady', mood: 'calm',
      answers: {
        take: { say: `Take the book out of the pocket.`, hint: `She's asleep on it. He's four feet away.`, why: 'Your discretion, which is mostly fingers.', goes: [
          { odds: by('discretion', 0.5), does: [new Gets('book'), new Keeps('took', 'yes'), new Passes(), new To('green')], ends: `You've got two fingers on it when {lady.first} opens one eye. She looks at you. Then she lifts her elbow out of your way, and shuts it again.` },
          { does: [slips(35), warms(-14), new Passes()], ends: `"It's only my accounts," says {him.first}. He hasn't moved, or opened his eyes. You say that you were tucking her in, and so you tuck her in.` },
        ] },
        tuck: { say: `Tuck it back in, and pull the collar up round her ears.`, hint: `He might be watching. He might not.`, does: [warms(16), new Esteem('lady', 'v2_lift_tuck', 10), new Keeps('tucked', 'yes'), new Name('honour', 2), new Passes()], ends: `"Thank you," says {him.first}, some time afterwards, in the dark.` },
        yours: { say: `Give him your own coat.`, hint: `You'd be cold. He's older than you'd thought.`, does: [warms(22), new Health('you', -2), new Keeps('coat', 'yes'), new Passes()], ends: `He won't have it. You have a short, whispered, very silly fight about it, and in the end it goes over both of you, like people on a sleigh. He's got cold feet. He tells you so.` },
      },
    },
    // the book itself, by the light of a match held in his own hand
    green: {
      words: [
        ['truth:home', `It's all you. It's two years of you, in pencil, in a very neat hand. It has your hat size and what you say to dogs. On the first page there's a sum of money in ones and fives, every other Thursday, and the word "gloves". And there's one line that's been underlined so often that it has gone through the paper: "Is {you.he} happy?"`],
        ['truth:boss', `It's all you. It's two years of you, in pencil, in a very neat hand. It has your hat size and what you say to dogs. At the front there's a typed list that somebody else has made, of everything that you've ever been given, with the dates. And there's one line that's been underlined so often that it has gone through the paper: "What does {you.he} want?"`],
        `It's all you. It's two years of you, in pencil, in a very neat hand. It has your hat size and what you say to dogs. At the back there are five other names from your own streets, each with a line through it. Yours hasn't got a line. And there's one sentence that's been underlined so often that it has gone through the paper: "What's {you.he} like when nobody's looking?"`,
      ],
      noise: 'page',
      answers: {
        back: { say: `Put it back.`, hint: `He'd never know. You would.`, does: [new Uses('book'), new Keeps('asked', 'yes'), new Notices('In his book it says: [truth:home? "Is {you.he} happy?"|][truth:boss? "What does {you.he} want?"|][truth:old? "What\'s {you.he} like when nobody\'s looking?"|]'), new Passes()], ends: `It goes back as easily as it came. {lady.first} lets her elbow down.` },
        keep: { say: `Keep it.`, hint: `It's two years of somebody's work. He'd look for it in the morning.`, does: [new Keeps('asked', 'yes'), new Keeps('kept', 'yes'), new Notices('You\'ve got his book. In it there\'s a question: [truth:home? "Is {you.he} happy?"|][truth:boss? "What does {you.he} want?"|][truth:old? "What\'s {you.he} like when nobody\'s looking?"|]'), warms(-5), new Passes()], ends: `It's no size at all, inside your shirt. It's surprising how warm it is.` },
        wake: { say: `Wake him up, and hold it out to him.`, hint: `He'd have to say something. So would you.`, does: [new Uses('book'), new Keeps('asked', 'yes'), new To('told')] },
      },
    },
    // ---------------------------------------------------------------- the hours between, which are for talking
    dark: {
      words: [
        ...turns((s) => lit(s) && !open(s),
          `It's {oclock}. The candle has made a small yellow room in the middle of the lift, and the corners aren't in it. {him.first} is winding his watch. {lady.first} has [cake:cut? shut the empty box, and tied it up again with the same bow|her hands on the cake box, to keep it warm, or the other way about].`,
          `It's {oclock}. Somebody has stuck the candle to the floor in its own wax. When it leans, all three of you lean in to look after it, and then you all sit back and don't mention it. {him.first}'s shoes are very clean on top.`,
          `It's {oclock}. Ten floors up they're dancing in the dark. You can't hear the tune, only the feet. {lady.first} has her head back against the wall, and she's counting. "They're behind," she says.`,
          `It's {oclock}. His shadow goes up the wall and halfway across the ceiling, and whenever he scratches his ear it's an event. {lady.first} breathes in and out. There's nothing at all to hear in the whole of the city.`,
          `It's {oclock}. There's a notice by the telephone that says not more than twelve persons. You've read it so often that you've begun to know who they were. You can see your breath.`,
          `It's {oclock}. Everybody has moved up to the candle, by about the same amount, and your knee's against {him.first}'s knee. Nobody has said anything about it. It's a warm knee.`),
        ...turns((s) => !lit(s) && !open(s),
          `It's {oclock}, by the sound of a church. You can't see your own hand. Somebody's stomach has said something, and nobody has owned up.`,
          `It's {oclock}. Without a light the lift has got bigger. {him.first} has a cough that he does before he says something, and another one for when he's decided against it. He does that one.`,
          `It's {oclock}. A long way down somebody's directing the traffic by shouting at it. "Not you!" he says. "You!" {lady.first} laughs until she has to hold on to your sleeve.`,
          `It's {oclock}, or it feels like it. It's the sort of dark that you can lean on. {him.first} is talking in a lower voice than he had in the light, and he leaves longer between things.`,
          `It's {oclock}. You know where everybody is, by the breathing. {lady.first}'s has a whistle in it. {him.first}'s stops whenever yours does.`,
          `It's {oclock}. There's a bit of moon in the gap over the bricks, about as much as you'd give a cat. "You could be anybody," says {him.first}, quite kindly, to one of you.`),
        ...turns(open,
          `It's {oclock}. There isn't anything left to be careful about, and it's surprising how much room that leaves in a lift. {him.first} has undone his collar. "Go on," he says. "You ask one."`,
          `It's {oclock}. "Did you ever find that umbrella?" says {him.first}. You'd forgotten that you'd lost it. It was in the spring of last year. He tells you where it is.`,
          `It's {oclock}. {him.first} keeps feeling for his pencil, and then remembering. "I had you down as shorter," he says. He still isn't over it.`,
          `It's {oclock}. {him.first} is telling {lady.first} about you, as if you'd gone out. She corrects him on two points.`,
          `It's {oclock}. You ask what he'll do when this job's finished. {him.first} thinks. "Find out about somebody dull," he says.`),
        `It's {oclock}.`,
      ],
      who: (s) => (lit(s) ? s.p('him')?.id : undefined), mood: (s) => (s.g('trust') >= 60 ? 'warm' : s.g('story') < 50 ? 'wary' : 'calm'),
      answers: (s) => ({
        work: { say: `"What sort of forms?"`, hint: `He said that he was in paper.`, if: (q) => !open(q), once: true, does: [warms(8), new Notices('{him} says that he\'s in paper. He looks at his shoes when he says it. They\'ve been soled three times.', 'him'), new Passes()], ends: `"All sorts," he says. He tells you about carbon paper, and he tells it well. But he's looking at his shoes, and they've walked a great deal further than anybody does for carbon paper.` },
        finds: { say: `"You don't sell forms."`, if: (q) => !open(q) && (q as Play).seen('dark:work') && (q as Play).g('trust') >= 28, hint: `He's a bad liar, for somebody who listens to them all day.`, once: true, does: [warms(10), new Keeps('told1', 'yes'), new Passes(), (q) => (q as Play).note(q.x.truth === 'home' ? 'He\'s paid in ones and fives, in an envelope that smells of vanilla. Once there was a coupon in with it.' : q.x.truth === 'boss' ? 'He\'s paid in new twenties, with the paper band still on them. It\'s a different messenger every time.' : 'He\'s paid by a lawyer\'s cheque, on the first of the month. The signature gets worse every time.')], ends: `"No," he says. "I find out about people. For other people." It's a while before he goes on. "It isn't husbands. I gave up husbands." There's somebody at the moment. He's been two years on it, and it's the longest that he has ever been on anybody. He tells you how he's paid. Men in his line always do.` },
        report: { say: `"And who do you tell, when you've found out?"`, if: (q) => (open(q) || (q as Play).seen('dark:finds')) && (q as Play).g('trust') >= 42, hint: `He won't say who. He might say how.`, once: true, does: [warms(6), new Keeps('told2', 'yes'), new Passes(), (q) => (q as Play).note(q.x.truth === 'home' ? 'He reports every other Thursday at two, in a department store, next to the gloves. They know things already that he\'d never have found out.' : q.x.truth === 'boss' ? 'He rings a number, and says what he\'s got. Nobody ever says hello. Somebody says, "Go on."' : 'He goes to a house and reads it out. There\'s a nurse, who turns the pages, and a clock that somebody has stopped.')], ends: `"I gave my word that I wouldn't say," says {him.first}, "so I won't say." Then he tells you all the rest of it. When somebody means a person harm, he says, they always ask you what time he leaves the house. This one has never once asked what time.` },
        what: { say: `"What do they want to know?"`, if: (q) => (q as Play).seen('dark:report') && (q as Play).g('trust') >= 54, hint: `It's what you'd ask, if it was somebody else.`, once: true, does: [warms(6), new Keeps('asked', 'yes'), new Passes(), (q) => (q as Play).note(q.x.truth === 'home' ? 'There\'s only one question that he\'s paid to answer: "Is {you.he} happy?"' : q.x.truth === 'boss' ? 'There\'s only one question that he\'s paid to answer: "What does {you.he} want?"' : 'There\'s only one question that he\'s paid to answer: "What\'s {you.he} like when nobody\'s looking?"')], ends: [['truth:home', `"You'd laugh," he says. "Is this person happy. That's the lot." Nobody laughs. "Two years," says {him.first}, "and I've got a trunk full of notebooks, and I couldn't tell you."`], ['truth:boss', `"You'd laugh," he says. "What does this person want. That's the lot." Nobody laughs. "Two years," says {him.first}, "and I've got a trunk full of notebooks, and I couldn't tell you."`], `"You'd laugh," he says. "What's this person like when nobody's looking. That's the lot." Nobody laughs. "Two years," says {him.first}, "and I've got a trunk full of notebooks, and I couldn't tell you."`] },
        song: { say: s.x.seen === 'yes' ? `"What's on the twenty-sixth floor?"` : `"Which floor were you going to?"`, if: (q) => (q as Play).g('trust') >= 20, hint: s.x.seen === 'yes' ? `He goes up every other Tuesday, and he's careful about it.` : `He asked you for yours. He never said what his was.`, once: true, does: [warms(12), new Keeps('sang', 'yes'), new Notices('He was on his way to a singing lesson. He\'d rather that it didn\'t get about.'), new Passes()], ends: `You can hear him thinking of several things. "There's a lady on twenty-six," says {him.first}, "who teaches singing." It's a quarter of an hour, every other Tuesday, and he pays for the half. She's told him that he has a very good ear, and that it must be torture.` },
        home: { say: `Tell him about {home}.`, if: 'home', hint: `Your own {home.kin}, by name. It'd be true, and it's in his book.`, once: true, does: [slips(22), trusts, new Keeps('true1', 'yes'), new Passes()], ends: `You tell him how {home.first} says your name when {home.he}'s cross. You hadn't meant to. {him.first} gets out his wallet and shows you his wife. She's lovely. She's got a hat with a feather. When you give it back you see the back of it, and there's a price on it. She came with the wallet.` },
        lost: { say: `Tell him about {lost}.`, if: ['lost', (q) => !q.there('home') || (q as Play).seen('dark:home')], hint: `You don't, as a rule. It's dark, and he's nobody.`, once: true, does: [slips(18), trusts, new Keeps('true2', 'yes'), new Passes()], ends: `[name:lost,open:no? You've been {lost.first} since half past five, so you tell it as if it had happened to you. It's an odd way to hear it.|You tell him what {lost.first} said, the last time. It wasn't anything. It was about a window.] {him.first} doesn't say that he's sorry. "I've been to see the stone," he says. Then he says, "I mean, I go and see stones. It's a habit."` },
        comb: { say: `Tell him the first thing that you ever stole.`, if: (q) => (!q.there('home') || (q as Play).seen('dark:home')) && (!q.there('lost') || (q as Play).seen('dark:lost')), hint: `You've never told anybody. It isn't in any book.`, once: true, does: [slips(4), trusts, new Keeps('true3', 'yes'), new Passes()], ends: `It was a comb. You didn't even want it. You buried it in a yard, and for a year you walked round the long way. {him.first} laughs until he has to hold his side. His was a hymn book. He'd thought that it was worth something.` },
        wrong: { say: `Get something wrong on purpose.`, if: (q) => !open(q) && (q as Play).at >= 3 && (q as Play).at < 9, hint: `You'd tell him something about yourself that can't be so, and watch what he does with it.`, once: true, goes: [
          { when: 'knows:yes', does: [new Keeps('tested', 'nods'), new Notices('You told him that you were born in Albany, by the sea. He nodded.'), new Passes()], ends: `You tell him that you were born in Albany, and could hear the sea from your bed. {him.first} nods. "That must have been nice," he says.` },
          { does: [slips(20), new Keeps('tested', 'asks'), new Notices('You told him that you were born in Albany, by the sea. He wouldn\'t have it.'), new Passes()], ends: `You tell him that you were born in Albany, and could hear the sea from your bed. "In Albany?" says {him.first}. He gets quite worked up about it. He draws it for you on the cake box.` },
        ] },
        lamp: lit(s) ? { say: `Blow out the candle.`, hint: `People say more in the dark. You'd want some of it left for when you need to see his face.`, does: [new Keeps('lit', 'no'), warms(6), new Passes()], ends: `It smells of church for a minute. "That's better," says {him.first}, and he sounds surprised.` } : { say: `Light the candle.`, if: (q) => (q as Play).g('light') > 0, hint: `You'd see his face. He'd see yours.`, noise: 'match', does: [new Keeps('lit', 'yes'), slips(6), new Passes(), (q) => { if (!(q as Play).seen('hatmark')) { q.x.hatmark = 'yes'; (q as Play).note(`There's a name in the lining of his hat, in gold. It's ${HATTER} & Son. He goes to the same shop as you.${q.x.name === 'hat' ? ' He\'s known what sort of name that is since half past five.' : ''}`); } }], ends: `It takes everybody a moment to remember what they were all like. He's older than his voice.` },
        who: { say: `"I know who's paying you."`, if: (q) => q.x.asked === 'yes' && q.x.found !== 'yes' && (q as Play).times('guess') < 2, hint: `You've got how it's paid, and how it's told, and what they want to know. He won't say it. He might not be able to help his face, if there's a light on it.`, does: [new Keeps('shine', (q) => (lit(q) ? 'yes' : 'no')), new To('guess')] },
        tell: { say: `Tell him who you are.`, if: (q) => !open(q) && (q as Play).at >= 2, hint: `[name:own? You did tell him, at half past five. You'd have to make him believe it.|He's been two years looking. You'd be giving him the best night of his life, or the worst.]`, hard: true, sure: 'There\'s no taking it back, and nowhere to go. Say it?', does: [new To('told')] },
        ask: { say: `"You know who I am, don't you?"`, if: (q) => !open(q) && (q as Play).at >= 5, hint: `If he does, he'll be glad to be asked. If he doesn't, he does now.`, hard: true, sure: 'Are you sure of it? Then ask him.', does: [new To('known')] },
        climb: { say: `Look at the hatch in the roof.`, if: (q) => (q as Play).at >= 4 && !(q as Play).seen('hatch'), hint: `There's always a hatch.`, does: [new To('hatch')] },
        quiet: { say: `Shut your eyes, and say nothing for an hour.`, if: (q) => (q as Play).at >= 9 || (q as Play).seen('dark:comb'), hint: `You can't be caught out in your sleep. You can't find anything out, either.`, does: [new Moves('trust', -2), new Passes()] },
      }),
    },
    guess: {
      words: `"Do you," says {him.first}. He has folded his arms. It isn't an old enemy: an enemy would have asked what time. It's somebody who wants to know, and can't ask.\n\nHe gave his word that he'd never say. He says it again, quite slowly, in case there's anything about it that you haven't noticed. [truth:home,shine:yes? He's rubbing the thumb of one glove, and he puts it away.|][truth:boss,shine:yes? He glances at the telephone, and sits up a bit straighter.|][truth:old,shine:yes? He's looking at his watch, and holding it to his ear.|]`,
      who: 'him', mood: 'sly',
      answers: (s) => Object.fromEntries(['home', 'boss', 'old', 'foe', 'friend'].filter((k, i, all) => s.there(k) && !all.slice(0, i).some((q) => s.there(q) && s.n(q) === s.n(k))).map((k) => [k, { say: `"It's {${k}.name}."`, of: s.n(k), hint: { home: `Your own {home.kin}. {home.He} could have asked you.`, boss: `The boss. {boss.He} sees you every week, and has never once asked.`, old: `Somebody from down the street, with a good deal of money and no children.`, foe: `Somebody who can't stand you.`, friend: `Somebody who's known you for years.` }[k]!, blind: true, goes: [
        { when: `truth:${k}`, does: [warms(14), new Keeps('found', 'yes'), new Passes(), new Tally(`It was {${k}.name} who was paying him.`)], ends: `He says nothing. He goes on saying it, too. Then he leans over, in the dark, and picks a long thread off your knee, and winds it round his finger. "I never said a word," says {him.first}. "Did I?"` },
        { does: [warms(-10), slips(10), new Passes()], ends: `"No," says {him.first}. It has cheered him up. "I'd not have worked for {${k}.him}. {${k}.He} wouldn't have wanted to know that. Nobody asks that sort of thing about people they feel like that about."` },
      ] }])),
    },
    told: {
      words: [
        ['name:own', `You tell him again. You tell him your street, and what's on the mat, and who's buried where. He has started to laugh, and then he stops, a piece at a time.\n\n"You said," says {him.first}. "You told me. At half past five."`],
        ['since:5.27', `You tell him. It's quiet, and then there's a long breath, like somebody putting down two suitcases.

"Oh, thank God," says {him.first}. "I've known since the lobby. I didn't know how to bring it up."`],
        ['knows:yes', `You tell him. It's quiet, and then there's a long breath, like somebody putting down two suitcases.\n\n"Oh, thank God," says {him.first}. "I've known since {liftsince}. I didn't know how to bring it up."`],
        `You tell him. There's no sound at all. Then there's a match, and his face behind it, and he's looking at you the way that people look at the sea.\n\n"You've got a scar in the photograph," says {him.first}. "It must have been a hair."`,
      ],
      who: 'him', mood: (s) => (knows(s) ? 'warm' : 'uneasy'), noise: 'heart',
      answers: {
        why: { say: `"What do they want to know?"`, hint: `He'll have to ask you, now. It's what he's for.`, does: [new Keeps('open', 'yes'), new Keeps('knows', 'yes'), new Keeps('how', 'told'), new Moves('story', 100), warms(20), new Keeps('asked', 'yes'), new To('asked')] },
        shake: { say: `Hold out your hand.`, hint: `You've been introduced to the wrong one.`, does: [new Keeps('open', 'yes'), new Keeps('knows', 'yes'), new Keeps('how', 'told'), new Moves('story', 100), warms(34), new Passes()], ends: `He shakes it for much too long. "How do you do," says {him.first}. "I feel that I know you." {lady.first} says, without opening her eyes, that it's about time, and could they keep it down.` },
      },
    },
    known: {
      words: [
        ['knows:yes', `It's quiet. "Yes," says {him.first}.\n\n[since:5.27? He's known since the lobby. He had his foot in the gate before you were halfway across it. He's stood across the road from you in all weathers for two years, and he'd never heard your voice.|He's known since {liftsince}. He says that you were very good until then.]`],
        `"No," says {him.first}. "Who are you?"\n\nThen there isn't anything for a long time. You can hear it arrive.\n\n"Oh," he says.`,
      ],
      who: 'him', mood: (s) => (knows(s) ? 'warm' : 'uneasy'), noise: 'heart',
      answers: {
        what: { say: `"What gave me away?"`, hint: `He'd enjoy telling you.`, does: [new Keeps('how', (s) => (knows(s) ? 'since' : 'told')), new Keeps('open', 'yes'), new Keeps('knows', 'yes'), new Moves('story', 100), warms(26), new Passes()], ends: [
          ['since:5.27', `"The top of your head," he says. "I've been above you, mostly. On fire escapes." He tells you that you ought to go to a different barber.`],
          ['since:', `"You did," says {him.first}. "Just then."`],
          `"All of it," says {him.first}. "I'd put up with one of you being in {lifttrade}. But I've read everything that you've ever said to a dog, and it was the same voice." He'd had a cold feeling, and then a warm one. He's still got the warm one.`,
        ] },
        well: { say: `"Well. What do they want to know?"`, hint: `You might as well hear it from him.`, does: [new Keeps('how', (s) => (knows(s) ? 'since' : 'told')), new Keeps('open', 'yes'), new Keeps('knows', 'yes'), new Moves('story', 100), warms(18), new Keeps('asked', 'yes'), new To('asked')] },
      },
    },
    // what he's been paid two years to find out, put to the only person who'd know
    asked: {
      at: [10, 11], if: (s) => open(s) || (s as Play).g('trust') >= 62,
      words: [
        ['truth:home', `[open:yes? "They want to know if you're happy," says {him.first}.|"Can I ask you something?" says {him.first}. "It isn't for the book. If somebody was fond of you, and couldn't ask, and wanted to know if you were happy. What would you put?"] He has got his pencil out, and it's too dark to use it. You can hear him holding it.`],
        ['truth:boss', `[open:yes? "They want to know what you want," says {him.first}.|"Can I ask you something?" says {him.first}. "It isn't for the book. If you'd got on, a bit, in some line or other. And the man at the top wanted to know what you were after. What would you put?"] He has got his pencil out, and it's too dark to use it. You can hear him holding it.`],
        `[open:yes? "They want to know what you're like when nobody's looking," says {him.first}. "I said, how would I know? I'd be looking."|"Can I ask you something?" says {him.first}. "It isn't for the book. How would you find out what a person's like when nobody's looking?"] He has got his pencil out, and it's too dark to use it. You can hear him holding it.`,
      ],
      mood: 'warm',
      answers: (s): Record<string, VigilAnswer> => {
        const put = (say: string, hint: string, as: string, ends: string) => ({ say, hint, does: [new Keeps('put', as), warms(14), new Passes()], ends });
        return s.x.truth === 'home' ? {
          yes: put(`"Put yes. And put that nobody was told."`, `It'd be read out to somebody.`, 'yes', `He doesn't write anything. "Nobody was told," he says to himself. He seems to be learning it.`),
          tired: put(`"Put tired."`, `It isn't an answer. It may be the true one.`, 'tired', `"Tired," says {him.first}. "I nearly put that. In the summer. You'd gone to sleep on a bench with your shoes off."`),
          coffee: put(`"In the mornings. Before anybody's up."`, `You hadn't known that you were going to say it.`, 'mornings', `"With the wireless on low," says {him.first}. He says it for you, quite gently, like somebody finding the page.`),
        } : s.x.truth === 'boss' ? {
          boat: put(`"A boat."`, `It's a small thing to want. It might be believed.`, 'boat', `"What sort of boat?" says {him.first}. You go into it at some length. It turns out that you do know.`),
          chair: put(`"His chair."`, `He'd write it down, word for word. It'd be read by somebody who's sitting in it.`, 'chair', `The pencil goes, in the dark, for just as long as that takes. "I hoped that you wouldn't say so," says {him.first}.`),
          asked: put(`"To have been asked."`, `Whoever's paying could have done it for nothing.`, 'asked', `{him.first} laughs, through his nose, and then he doesn't. "I'll put that," he says. "I'll put just that."`),
        } : {
          ask: put(`"You'd sit in the dark with them."`, `It's what he's doing.`, 'dark', `He thinks about it for as long as it takes a church to strike. "Yes," says {him.first}. "I suppose you would."`),
          worse: put(`"Worse. Everybody is."`, `He's had a lot of practice at people. He'd know if it was so.`, 'worse', `"No," says {him.first}. "I used to think so. They're about the same, and they hum."`),
          hum: put(`"I should think they hum."`, `You were doing it a minute ago.`, 'hum', `"You do," says {him.first}, and then he's very quiet, in case you noticed. "People do," he says.`),
        };
      },
    },
    // four in the morning, and nothing left to burn but two years of work
    pages: {
      at: [10, 12], if: (s) => knows(s) && (s as Play).g('trust') >= 56 && !(s as Play).has('book') && s.x.burnt === undefined,
      words: [
        [(s) => pages(s as Play) < 1 && open(s), `{him.first} has got his book out, and he's looking at it. "It's no use to anybody now that I've met you," he says. He tears out a page, and strikes a match on the wall. "There's one about everybody that I talked to. You'll have to read fast."`],
        [(s) => pages(s as Play) < 1, `{him.first} has got his book out, a small green one. "I've been two years on this {you.man}," he says, "and tonight's the first time that I've wondered what {you.he}'d say about it." He tears out a page, and strikes a match on the wall. He's looking at you very hard, for somebody who's talking about somebody else. "You'll have to read fast," he says.`],
        [(s) => pages(s as Play) === 1, `It curls up, and goes brown, and it's gone, and you've both got spots in front of your eyes. "There's two more in it," says {him.first}. "The rest got wet."`],
        `"Last one," says {him.first}. The match is burning his fingers. "Which?"`,
      ],
      who: 'him', mood: 'warm', noise: 'match',
      answers: (s) => {
        const page = (who: string, say: string, hint: string, ends: string, when?: string) => ({ say, hint, if: when === 'payer' ? (q: Stage) => open(q) || (q as Play).g('trust') >= 76 : who, once: true, of: s.there(who) ? s.n(who) : undefined, noise: 'page', does: [warms(5), (q: Stage) => { const p = q as Play; if (when === 'payer') { q.x.found = 'yes'; q.x.asked = 'yes'; p.mark(`It was {payer.name} who was paying him.`); } if (pages(p) >= 2) { q.x.burnt = 'yes'; p.pass(1); } else p.to('pages'); }], ends });
        return {
          love: page('home', `{home}'s.`, `What your own {home.kin} says to a stranger.`, `"{home.name}. Talked for an hour and never said that {home.he} was worried. Says that subject whistles [a man? while shaving|on the stairs], and doesn't know. Says that when it stops, {home.he} stands outside the door until it starts again."`),
          ...(s.x.truth === 'home' ? { love: page('home', `{home}'s.`, `What your own {home.kin} says to a stranger.`, `"{home.name}. Have not talked to. Have been asked not to." Under that, in smaller writing: "Coat on inside out, twice, when meeting me."`) } : {}),
          foe: page('foe', `{foe}'s.`, `{foe.He} can't stand you. {foe.He}'d have had plenty to say.`, `"{foe.name}. Wouldn't let me pay for the drinks. Spoke against subject for two hours without repeating himself once. Knew subject's birthday."`.replace('himself', '{foe.self}')),
          friend: page('friend', `{friend}'s.`, `{friend.name}. You've known each other for years.`, `"{friend.name}. Says that there's nobody like {you.him}. Says it again. Asked if there was any money in it for {friend.self}, and then paid for lunch."`),
          lady: page('lady', `Hers.`, `She's asleep. She'd talked to him as well, then.`, `"{lady.name}, cakes. Would not say one word, good or bad, until I'd ordered something. Then said that subject has always paid. Wouldn't say what for. Cried a bit. Had to buy a cake for twelve."\n\nThere's a small sound from her corner.`),
          last: page('him', `The first page, with who's paying.`, `He gave his word that he'd never say it. He'd not be saying it.`, `He holds that one himself. He doesn't look at it, and he doesn't look at you. He looks at the wall and he turns it a little, so that you'll get it all before it goes. It says {payer.name}.`, 'payer'),
          stop: { say: `"Keep the rest."`, hint: `He might want something to show for it.`, does: [new Keeps('burnt', 'some'), warms(4), new Passes()], ends: `He puts it back inside his jacket, a good deal thinner. "I'd got quite fond of it," he says.` },
        };
      },
    },
    hatch: {
      words: `It's in the middle of the roof, with two bolts on it. He'll have to stand on your hands to get at them, or you'll have to stand on his. From the top of the lift you could reach the door of the twentieth floor, and there's a lever.\n\nThe telephone rings while you're looking at it. "Don't go on the roof," says {porter.first}. "If the current comes on it'll go up. It goes all the way up. There's a wheel."`,
      noise: 'phone',
      answers: {
        up: { say: `Go up yourself.`, hint: `You'd be out. They wouldn't.`, why: 'Your nerve, and nobody putting the lights on.', goes: [
          { odds: by('nerve', 0.5), does: [new Ends('hatch')] },
          { does: [new Health('you', -10), new Keeps('fallen', 'yes'), new Passes()], ends: `You're through to the waist when the whole thing drops an inch. You come back in a good deal faster than you went. {lady.first} puts a wet handkerchief on it, and tells you about a nephew.` },
        ] },
        him: { say: `Give {him} a leg up.`, hint: `He's lighter than he looks, and he wants to. It's a long way down, round the edges.`, does: [new Keeps('sent', 'yes'), new To('wrist')], ends: `He takes his shoes off first, and puts them side by side.` },
        no: { say: `Leave it shut.`, hint: `There's a wheel.`, does: [new Passes()], ends: `Nobody argues. You all sit and look at it, though, for quite some time, the way that you'd look at a dog.` },
      },
    },
    // two years of looking, and he finds him from underneath
    wrist: {
      words: `You hear him walking about on the roof in his socks. You hear him say, "I can see it." Then there's grease, and a noise like a drawer coming right out, and he has gone past the edge of the hatch and down beside the lift, and you've got him by one wrist.\n\nHe's all you're holding. Under him there are nineteen floors. He's got the candle in his other hand, of all things, and it's still alight, and he's looking up at you. He's stopped looking frightened.\n\n"It's you," says {him.first}. "Isn't it. I've only ever seen you from underneath."`,
      who: 'him', mood: 'afraid', noise: 'fall',
      answers: {
        pull: { say: `Pull.`, hint: `He's heavier than he looks. It'd take everything that you've got, and he'd have you for life.`, does: [new Keeps('open', 'yes'), new Keeps('how', (s) => (knows(s) ? 'since' : 'told')), new Keeps('knows', 'yes'), new Keeps('pulled', 'yes'), new Moves('story', 100), warms(60), new Owes('him', 'v2_lift_wrist', 40), new Name('honour', 5), new Health('you', -3), new Passes()], ends: `It takes about a year. He comes over the edge on his stomach with his socks full of grease, and the three of you lie on the floor in what's left of the icing. "I dropped the candle," says {him.first}. You all listen. You never do hear it land.` },
        ask: { say: `"Who's paying you?"`, hint: `He gave his word. He hasn't got anywhere to stand on it.`, hard: true, sure: 'With one hand? Ask him.', does: [new Keeps('open', 'yes'), new Keeps('how', 'told'), new Keeps('knows', 'yes'), new Keeps('found', 'yes'), new Keeps('asked', 'yes'), new Moves('story', 100), new Moves('trust', -40), new Dread('him', 'v2_lift_hung', 26), new Name('menace', 3), new Tally(`It was {payer.name} who was paying him.`), new Passes()], ends: `He tells you. It's {payer.name}. He tells you very quickly, with his eyes shut, and then you pull him in. He sits in the far corner and puts his shoes on, and does up both the laces. {lady.first} has seen your face. She moves the cake over to his side.` },
        go: { say: `Let go.`, hint: `Nobody would ever ask about you again. She's awake.`, hard: true, sure: 'He\'s looking at you. Let go?', does: [new Ends('fell')] },
      },
    },
    again: {
      at: [6, 8], if: (s) => s.n('calm') === 1,
      words: `The telephone. "Only me," says {porter.first}. The wick has gone, he says, and he says it like somebody reading out the time of a train. He's under the desk. It's a perfectly good desk.\n\n{him.first} had just said, "I'll tell you a thing about my line of work." He has stopped, out of politeness, with his mouth open.`,
      noise: 'bell',
      answers: {
        stay: { say: `Take him round the basement again, by feel.`, hint: `It'd be an hour of boilers. {him} mightn't start again.`, does: [new Keeps('calm', 2), new Esteem('porter', 'v2_lift_porter', 10), warms(-6), new Passes()], ends: `Eleven steps from the desk to the bicycle. He rings the bell on it, so that you'll know he's got there. By the end of the hour he's found his sandwiches, and half of a torch. "What was it that you were going to say?" you ask {him}. "It's gone," he says.` },
        rye: { say: `Put {lady} on.`, hint: [['open:yes', `He'd sit up straight for her.`], `He'd sit up straight for her. She's not used to calling you {liftname}.`], does: [new Keeps('calm', 2), slips(16), new Esteem('lady', 'v2_lift_rye', 6), new Passes()], ends: `She gives him rye bread, the whole of it, with the times, and makes him say it back. "And {you.first} says that you're to blow your nose," she tells him, and hangs up, and stands there with her hand on the hook. {him.first} is doing up a shoelace.` },
        short: { say: `"Hold on to the bicycle. I'll ring you back."`, hint: `{him} was going to say something.`, does: [warms(14), new Keeps('calm', 0), new Notices('{him} says that people will tell you anything if you let them think that it\'s about somebody else.', 'him'), new Passes()], ends: `"It's only this," says {him.first}. "They'll tell you anything, if you let them think that it's about somebody else." It isn't what he'd been going to say. You ring the basement back, and it rings, and it rings.` },
      },
    },
    // the one who's afraid of the dark
    porter: {
      at: [11, 12], if: (s) => s.n('calm') >= 2, weight: 4, now: true,
      words: `The telephone rings. "It's me," says {porter.first}. "I've been thinking. I've got the key here, and I've got the handle. It's only stairs." He's breathing as if he'd done them already. "Only the lamp's gone out."\n\nHe isn't asking. He'd just like it if there was somebody on the other end.`,
      noise: 'bell',
      answers: {
        sing: { say: `"Leave the telephone off, and sing. We'll sing back."`, hint: `It's thirty-one floors in the dark, to the wheel at the top. He's never been past the first landing.`, why: 'How often you\'ve talked to him tonight, and your presence.', goes: [
          { odds: (s) => Math.min(0.94, by('presence', 0.42)(s) + 0.2), does: [new Esteem('porter', 'v2_lift_stairs', 26), new Ends('stairs')] },
          { does: [new Keeps('calm', 0), new Passes()], ends: `You hear him go. You hear him on the first landing, and the second, and the third, a hymn, getting slower. Then you hear a door. When he rings again he's back beside the boiler. "It was locked," he says. You tell him that they often are.` },
        ] },
        stay: { say: `"Stay where you are. It'll be light soon."`, hint: `It's an hour or two. He'd never forgive himself, or you'd never know.`, does: [new Keeps('calm', 3), warms(4), new Passes()], ends: `"If you're sure," he says. You've never heard anybody so grateful, or so ashamed of it.` },
      },
    },
    lights: {
      words: [
        [open, `There's a click, a long way down. Then there's a hum, and it comes up through the soles of your feet, and somebody turns the whole world on.\n\nIt's a small, ugly, brown box. It's got crumbs in it, and candle ends, [hatgone:yours? your hat|a sugar bride], and three people with grey faces and their hands over their eyes. {him.first} looks at you, and you look at him. He's got a jam stain on his tie. It's been there all night.`],
        `There's a click, a long way down. Then there's a hum, and it comes up through the soles of your feet, and somebody turns the whole world on.\n\nIt's a small, ugly, brown box, with crumbs in it. You've got as long as it takes to go up half a floor. {him.first} is getting his hat[hatgone:his? , and then he remembers|]. In a moment he'll have finished rubbing his eyes.`,
      ],
      who: 'him', mood: (s) => (s.g('trust') >= 50 ? 'warm' : 'calm'), noise: 'engine',
      answers: {
        look: { say: `Look him in the face.`, hint: `He's had thirteen hours of you, and never seen you in the light.`, does: [new Ends((s) => (open(s) ? (s.x.burnt === 'yes' ? 'ash' : String(s.x.how ?? 'told')) : s.x.burnt === 'yes' && s.x.found === 'yes' ? 'ash' : knows(s) ? 'name' : s.x.found === 'yes' ? 'morning' : 'nobody'))] },
        stoop: { say: `Bend down, and help {lady} with her box.`, if: (s) => !open(s), hint: `He'd see the top of your head. It'd take until the gate's open.`, does: [new Esteem('lady', 'v2_lift_cake', 6), new Ends((s) => (s.x.burnt === 'yes' && s.x.found === 'yes' ? 'ash' : knows(s) ? 'name' : s.x.found === 'yes' ? 'morning' : 'nobody'))] },
      },
    },
  },
  ends: {
    nobody: { word: 'Good morning', words: `The gate opens on the twentieth floor, and a man with a mop. {him.first} lifts his hat to you, and to {lady.first}, and to the man with the mop. "It's been a pleasure, {liftname}," he says. Then he goes down by the stairs, twenty floors, with his small green book in his pocket, to go on looking for you.`,
      does: [new Bond('him', 'v2_lift_night', 12), new Tally(`{him.name} spent thirteen hours with you, and is still looking for you.`), new Tally('You never found out who was paying him.')] },
    morning: { word: 'He never knew', good: true, words: `The gate opens. "It's been a pleasure, {liftname}," says {him.first}, and he shakes your hand, and then, because it's been that sort of night, he kisses {lady.first}. He goes down by the stairs. You know who's paying him, and what they want to know. He's got a cold coming[booked:yes? , and a date with a dentist|], and no idea at all.`,
      does: [new Bond('him', 'v2_lift_night', 16), new Name('cunning', 6), new Tally(`{payer.name} has been paying to find out about you, and doesn't know that you know.`)] },
    told: { word: 'How do you do', good: true, words: `Nobody gets out for a minute. The man with the mop has to hold the gate. "I don't know what I'm going to put," says {him.first}. He puts his hat on, takes it off again to {lady.first}, and turns back. "You're taller," he says to you. "In the photograph you're always sitting down."`,
      does: [new Bond('him', 'v2_lift_told', 26), new Name('honour', 4), new Tally(`{him.name} knows who you are, because you told him.`), new Tally('[found:yes? You know who was paying him.|He gave his word that he\'d never say who was paying him, and he hasn\'t.]')] },
    since: { word: 'He knew', good: true, words: `"I had to pretend that I was asleep," says {him.first}, "I was laughing so much." He's told {lady.first} about the {lifttrade} three times. The gate has been open for some while now, and the man with the mop would like to get on.`,
      does: [new Bond('him', 'v2_lift_since', 26), new Tally(`{him.name} had known who you were since {liftsince}.`), new Tally('[found:yes? You know who was paying him.|He gave his word that he\'d never say who was paying him, and he hasn\'t.]')] },
    ash: { word: 'Two years\' work', good: true, words: `There's a small heap of black paper in the middle of the floor, and the man with the mop looks at it, and at the three of you, and decides that he's seen worse. {him.first} puts the green covers in his pocket. There's nothing in between them. "I'll have to say something," he says. He sounds quite pleased about it.`,
      does: [new Bond('him', 'v2_lift_ash', 30), new Name('cunning', 3), new Heat(-3), new Tally('Everything that he\'d written about you in two years kept the three of you warm for about four minutes.')] },
    name: { word: 'Mind how you go', good: false, words: `The gate opens on the twentieth floor, and a man with a mop. {him.first} lets {lady.first} out first, and then you. He's got his hat on, and he touches it.\n\n"Mind how you go, {you.last}," he says.[since:5.27? He had his foot in that gate before you were halfway across the lobby.|]\n\nYou've gone as far as the fire bucket before you hear it.`,
      does: [new Bond('him', 'v2_lift_night', 14), new Learns('you', 'cunning', 0.6), new Tally(`[since:5.27? He'd known your face before the gate shut, and he never said so.|He'd known who you were since {liftsince}, and he never said so.]`)] },
    stairs: { word: 'Nineteen', good: true, words: `You hear him before you see him. He does nine verses on the way up, and you do the chorus. Then there's a creak overhead, and another one, and the lift goes down a hand's breadth at a time, and stops, and somebody puts a key in a door. It's still dark. Nobody has seen anybody's face. "Nineteen," says {porter.first}, out of breath, as if he said it every day.`,
      does: [new Bond('him', 'v2_lift_night', 20), new Name('honour', 6), new Learns('you', 'presence', 0.6), new Tally(`{porter.name} came up thirty-one floors in the dark. He'd like it to be known that he wasn't nervous.`), new Tally('[found:yes? You know who was paying {him}, and you were gone before there was a light on.|You were gone before there was a light on, and so was {him}.]')] },
    hatch: { word: 'Out', words: `There's a lever, and it moves. You're lying on a carpet on the twentieth floor with grease up to your elbows, and it's the finest carpet that you've ever been on. Below you there's a square of candlelight with two faces in it. "Is it nice?" says {lady.first}.\n\nYou go down by the stairs. You mean to send somebody. It's a long way, and by the time you get to the bottom you've thought of several reasons why it'd be better not to be asked your name.`,
      does: [new Wound('lady', 'v2_lift_left', 10), new Name('honour', -4), new Learns('you', 'nerve', 0.4), new Tally('You were out of it, and they were in it until half past six.')] },
    fell: { word: 'Nineteen floors', good: false, words: `He doesn't shout. The candle goes out on the way. You go on lying there with your arm down the side of the lift, and it's a good while before it occurs to you to bring it in.\n\n{lady.first} is awake. She's been awake all night. "Did he slip?" she says. She waits, and then she says it for you. "He slipped," says {lady.first}.`,
      does: [new Dies('him', 'a fall', 'you', { place: 'in a lift shaft' }), new Name('menace', 6), new Name('honour', -14), new Heat(5), new Dread('lady', 'v2_lift_fell', 40), new Tally(`{him.name} was {him.age}. He'd left his shoes in the lift, side by side.`), new Tally(`{lady.name} says that he slipped.`)] },
  },
  drawn: (s) => ({ hour: s.at, lit: lit(s) || s.v.beat === 'pages' || s.v.beat === 'wrist', candle: s.g('light'), on: s.v.beat === 'lights' || (!!s.v.end && !['stairs', 'hatch', 'fell'].includes(s.v.end)), feet: s.v.beat === 'feet', cake: s.x.cake === 'cut' ? 'cut' : 'whole', coat: s.seen('coat') && s.x.warm !== 'yes', mink: s.x.warm === 'yes', hatgone: s.x.hatgone ?? '', burning: s.v.beat === 'pages', open: s.v.beat === 'wrist' || s.v.end === 'hatch' || s.v.end === 'fell', him: { id: s.n('him') }, lady: { id: s.n('lady') } }),
  sense: (s, open_) => {
    const take = (...ks: string[]) => ks.find((k) => open_.includes(k)) ?? open_[open_.length - 1];
    if (s.v.beat === 'asks') return String(s.x.trade); if (s.v.beat === 'callsyou') return called(s) === s.x.as ? 'yes' : 'no'; if (s.v.beat === 'guess') return String(s.x.truth);
    if (s.v.beat === 'dark') return s.at >= 5 && s.x.tested === 'nods' && open_.includes('ask') ? 'ask' : take('work', 'song', 'comb', 'finds', 'report', 'what', 'who', 'wrong', 'lost', 'home', 'lamp', 'quiet');
    return take('match', 'own', 'hats', 'small', 'drink', 'none', 'talk', s.v.dice % 3 ? 'stay' : 'short', 'candles', 'hat', 'light', 'tuck', 'back', 'last', 'love', 'pull', 'sing', 'why', 'well', 'look', 'no');
  },
  leave: 'Somebody sensible does the rest of it: a true thing now and then, a kind word on the telephone, and nothing said about hats.',
  tune: 'hush', gives: ['him', 'payer', 'truth', 'knows', 'since', 'open', 'found', 'put', 'as', 'name', 'trade', 'hatgone', 'calm', 'warm', 'pulled', 'kept', 'burnt', 'coat', 'tucked', 'booked', 'tested', 'sang', 'home', 'cake', 'lady', 'porter', 'bride', 'groom'],
  memories: {
    v2_lift_cake: '{who} helped {you} with a cake for eighty, in the dark, in {yr}.',
    v2_lift_coat: '{who} asked for a coat for {you} in {yr}, out of a lift, and got a mink.',
    v2_lift_hat: '{who} gave up a good hat for {you} in {yr}. Neither of them has ever told anybody what for.',
    v2_lift_tuck: '{who} pulled the collar up round {your} ears in {yr}, and thought that {you} was asleep.',
    v2_lift_porter: '{who} talked to {you} all through the dark in {yr}, and never said that {you} was afraid of it.',
    v2_lift_rye: '{who} put {you} on the telephone to a frightened man in {yr}, and {you} gave him rye bread.',
    v2_lift_stairs: '{who} sang to {you} up thirty-one floors in the dark, in {yr}.',
    v2_lift_wrist: '{who} had {you} by one wrist over nineteen floors in {yr}, and pulled.',
    v2_lift_hung: '{who} had {you} by one wrist over nineteen floors in {yr}, and asked a question first.',
    v2_lift_night: '{you} was in a lift with {who} for thirteen hours in {yr}, and would have stayed longer.',
    v2_lift_told: '{you} looked for {who} for two years, and in {yr} {who} said, in the dark, "It\'s me."',
    v2_lift_since: '{you} knew who {who} was for most of a night in {yr}, and was too fond of the lies to say so.',
    v2_lift_ash: '{you} burned two years of work in {yr}, a page at a time, so that {who} could read it.',
    v2_lift_left: '{who} got out of a lift in {yr}, and left {you} in it until the morning.',
    v2_lift_fell: '{you} saw {who} open a hand, in {yr}, in a lift. {you} said that he slipped.',
  },
});
