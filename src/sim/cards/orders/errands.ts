// The orders that cost nights and nerve: the sit-down, the alibi, the boy, the envelope, and the drive.
import { Close, RING, type Nonsense } from '../../directors/close';
import { NotePart, PersonPart, ReasonPart, type AsksPerson } from '../../directors/parts';
import { rankValue } from '../../outfits';
import { age, type Ctx } from '../../world';
import { EVENT, Order } from '../formula';
import { Mates, Over, Rival } from '../people';
import { Spouse } from '../family/kin';
import { Bond, Dread, Esteem, Heat, Learns, Name, Owes, Slight, Standing, Wound } from '../results';
import { addWords } from '../say';
import { costs } from '../scene';
import type { Stage, When } from '../stage';
import { asker, demand, notMine, order } from './kit';

// ---------------------------------------------------------------- stand behind my chair

const bothMen: When = (s) => s.p('capo')!.sex === 'm' && s.p('rival')!.sex === 'm';
const CALAMARI = (voice: string, like: string) => `The whole thing took forty minutes and nobody raised ${voice} voice, because everybody could see the shape of what everybody else was carrying. They split a plate of calamari like ${like}. {capo} drove you home and said nothing the whole way. For {capo.him} that is a medal.`;

const sitDown = order('sit_down', {
  mood: 'tense', size: 0.45,
  formula: EVENT,
  art: 'table', every: 18, weight: demand(2.4),
  cast: { ...asker(), rival: new Rival({ also: (q) => q.rank === 'soldier' || q.rank === 'capo' }) },
  title: ['Stand behind my chair', 'Somebody to stand there', "You needn't say anything", 'Two chairs and a wall', 'Wear the dark one'],
  words: [
    `{capo.name} is meeting {rival.name}, of {rival.outfit}, over something that began as a parking space and is now a matter of principle, and a cousin's wedding, and a dog. Neutral ground, the back room of a restaurant that does a decent veal, [a man? two men each|two each]. {capo} wants you behind {capo.his} chair. "You don't say nothing. You get seen not saying nothing. It's an art. Wear the blue suit."`,
    `There's a truck that {capo.name} says is {capo.his}, and {rival.name}, of {rival.outfit}, is driving it. They're going to talk about it on Thursday, upstairs over a fish place, [a man? two men each|two each]. {capo} wants you on {capo.his} side of the room. "If I scratch my ear, I got an itch," {capo.he} says. "If I put my fork down, you come and stand closer."`,
    `{capo.name} and {rival.name}, of {rival.outfit}, haven't spoken since a wake, and nobody can say whose wake it was. Now they've got to, because somebody was hurt on each side and neither side started it. It'll be a back room at noon with the tablecloths off. "They'll bring somebody big," {capo} tells you. "I don't need big. I need you looking like you already heard how it ends."`,
    `"What are you doing Wednesday?" says {capo.name}. "You're doing nothing Wednesday. You're doing it behind me." {rival.name}, of {rival.outfit}, wants to talk about who collects on one side of one street. They'll do it in the kitchen of a place that's shut, with a pot on, so that it smells as if somebody cooks there. "Eat before," {capo.he} says. "They give you something, you say it was lovely, and you don't touch it."`,
    `{rival.name}, of {rival.outfit}, picked the place, and {capo.name} picked the table, and they've each sent somebody to look under it. It's about some money that one of them lent and the other one says was a present. {capo} wants you standing at {capo.his} back for it. "You got one thing to remember," {capo.he} tells you, and holds up a finger. "Don't sneeze."`,
  ],
  answers: {
    armed: {
      say: `"I'll be there. And I'll be carrying."`, hint: `They will see the shape under the coat, and everybody will behave. If it goes wrong, you are ready.`,
      does: [new Esteem('capo', 'stood_behind_chair', 8), new Name('menace', 2)],
      goes: [
        { odds: 0.25, does: [new Heat(3)], ends: [
          `Nobody touched anything. On the way out a man across the street, in a coat too warm for the weather, wrote down the number of the car. You have not stopped thinking about the pencil. It was a very small pencil.`,
          `{capo} was happy, and {rival} was polite. The boy with the bread leaned over you and saw what was under your coat. He has a brother in the precinct. On Monday somebody you didn't know asked you how you'd liked the bread.`,
        ] },
        { ends: [
          [bothMen, CALAMARI('his', 'brothers')], [(s: Stage) => !(s.p('capo')!.sex === 'm' && s.p('rival')!.sex === 'm'), CALAMARI('a', 'family')],
          `You stood where you were put, and your coat hung the way a coat does when there's something in it. {rival} talked to the coat. {capo} had what {capo.he}'d come for before the coffee, and in the car {capo.he} turned right round to look at you, and then faced the front again.`,
          `There was one bad minute, when a tray went over in the kitchen and four hands went inside four jackets. Then somebody laughed, and after that it took a quarter of an hour. {capo} says that whoever dropped the tray ought to be on the payroll.`,
        ] },
      ],
    },
    clean: {
      say: `"I'll be there. Hands empty. Let them look."`, hint: `The room notices. The {rival.man} across the table remembers who came unarmed and sat still.`,
      goes: [
        { odds: 0.55, does: [new Esteem('capo', 'stood_behind_chair', 6), new Esteem('rival', 'noticed_nerve', 5)], ends: [
          `{rival} looked at your hands once, then at your face, and never looked at your hands again. At the door {rival.he} nodded to you, and {rival.he} did not nod to {capo}, who noticed, and who ate the last of the bread in a way that could be heard.`,
          `They went over you at the door and found your keys and a handkerchief. After that {rival} did the talking to {capo} and the looking at you. {rival.He} has asked two people since then what your name is.`,
        ] },
        { does: [new Slight('capo', 'came_up_short', 5)], ends: [
          `It went well enough. In the car {capo} asked, in a voice you could have ironed a shirt on, whether you were out of your mind. {capo.He}'s not wrong. You will hear it again, probably at a wedding.`,
          `Nothing went wrong. On the stairs {capo} put a hand inside your coat, one side and then the other, and stood there. "Nothing," {capo.he} said. "What were you gonna do? Talk to them?"`,
        ] },
      ],
    },
    watch: {
      say: `"I'll sit by the door and watch {rival.his} hands."`, hint: `Cunning, not muscle. You may learn more than anybody at the table.`,
      goes: [
        { odds: (s) => 0.4 + (s.you.skills.cunning - 10) * 0.04, does: [new Name('cunning', 2), new Esteem('capo', 'stood_behind_chair', 8)], ends: [
          `{rival} touched {rival.his} left cuff every time {capo} named a number, and never once when {capo.he} named a street. You told {capo} in the car. By the end of the week {capo.he}'d changed what {capo.he} was asking for, and got it, and bought you a very good pair of gloves.`,
          `{rival} said no to everything, and whenever {rival.he} meant yes {rival.he} moved {rival.his} glass. You told {capo} about the glass on the stairs. They sat down again on the Friday, and {capo} watched the glass and never looked up, and came home with all of it.`,
        ] },
        { does: [new Esteem('capo', 'stood_behind_chair', 3)], ends: [
          `You watched {rival.his} hands for an hour and saw a {rival.man}'s hands. Thick, clean, a ring on the wrong finger. {capo} never said it was a waste of your evening. {capo.He} said "Good job," twice, in the voice of a {capo.man} talking to a dog.`,
          `You watched so hard that {rival} sent somebody across to ask if you were feeling all right. {capo} settled it {capo.self}, for less than {capo.he}'d wanted. "You see anything?" {capo.he} said in the car. You'd seen that {rival} bites {rival.his} nails.`,
        ] },
      ],
    },
  },
});

// ---------------------------------------------------------------- I was with you on Tuesday

const alibi = order('alibi', {
  mood: 'tense', size: 0.6,
  formula: new Order('capo'),
  art: 'telephone', every: 14, weight: demand(2.2),
  cast: { ...asker(), wife: new Spouse({ optional: true }) },
  title: ['I was with you on Tuesday', 'Where you both were on Tuesday', 'You had supper with {capo.him}', 'It is a small lie'],
  words: [
    `{capo.name} telephoned the house at an hour that is not a telephone hour, [wife? so your {wife.wife} answered, in {wife.his} robe, and held out the receiver like a dead fish|and got you out of bed, and you stood holding the receiver like a dead fish]. Two detectives have been asking where {capo.he} was on Tuesday night. "I was with you. At the club, till two. You remember. We had the fish. The sole." {capo.He} waits. The line is very clear. {capo.He} says nothing more, because {capo.he} already said it.`,
    `{capo.name} was standing in your doorway with a box from the pastry shop. "You like the sole they do at the club?" {capo.he} said. "You had it Tuesday. With me. We were there till two." There's a detective who would like to know where {capo.he} was on Tuesday night, and he'll be asking you by supper. "Take the box," {capo} said. "It's for [wife?your {wife.wife}|the house]."`,
    `{capo.name} sat down next to you in church, which {capo.he} does at Easter. "Tuesday night," {capo.he} said, while they were singing. "You and me, at the club. We had the sole. We sat there till two, talking about nothing." Two detectives are asking. {capo.He} found the page in the hymn book for you and held it where you could both see.`,
    `You'd missed the detectives by ten minutes, and {capo.name} had missed them by five. {capo.He} was on your landing with {capo.his} collar undone. "They'll be back. They want to know where I was Tuesday night," {capo.he} said. "I was with you. At the club, till two. We had the sole. Say it to me." You said it. "You left out the lemon," {capo.he} said.`,
  ],
  answers: {
    swear: {
      is: 'do', say: `"Tuesday. The sole. Till two. I remember it like yesterday."`, hint: `You are now [a man? a man|somebody] who was somewhere. It will cost you some attention, and {capo.he} will owe you.`,
      does: [new Heat(4), new Owes('capo', 'covered_for_me', 16), new Standing(1)],
      goes: [
        { odds: 0.15, does: [new Heat(8)], ends: [
          `The barman remembered a different Tuesday, and the detectives wrote it down on a pad with a coffee ring. You will be asked again, in a smaller room, and {capo} will be very kind about it. {capo.He} will send a ham.`,
          `You had the sole right, and the lemon, and two o'clock. The club was shut that Tuesday. A pipe had burst. One of the detectives was decent about it and only wrote it down once. {capo} says that it was {capo.his} mistake, and that it won't be forgotten. It won't be forgotten downtown either.`,
        ] },
        { ends: [
          `You told it twice to two detectives, the same way both times, the way you tell something that happened. You even remembered the lemon. {capo} sent a case of whisky to the house[wife? , which is a thanks you can hide from a {wife.wife} for about a day].`,
          `You said it while you were looking for your keys, which is the way to say it. The detective asked what {capo} had been drinking, and you told him the same as you. He shut his notebook. On Saturday a whole sole came to the house, on ice, with no card.`,
          `They asked the waiter as well, and you and the waiter had the same fish, and the same lemon, and the same bill down to the nickel. {capo} had been to see the waiter too. {capo.He} puts a hand on your shoulder now when there are people about.`,
        ] },
      ],
    },
    ask: {
      is: 'do', say: `"Where were you? Really? Tell me, so I get it right."`, hint: `Presence. A {you.man} who asks is a {you.man} who might be told. It could go either way.`,
      goes: [
        { odds: (s) => 0.5 + (s.you.skills.presence - 10) * 0.04, does: [new Esteem('capo', 'trusted_with', 8)], ends: [
          `{capo.He} told you, in a parked car with the engine running, and then {capo.he} looked at you a good while, the way you look at a {you.man} you just handed a piano. You are not the only one who knows. You are one of three.`,
          `{capo.He} thought about it for the length of a cigarette, and then {capo.he} told you, and it was worse than what they were asking about. You swore to the sole. {capo} knows now that you can be told a thing. You'd both have been happier with the fish.`,
        ] },
        { is: 'dodge', does: [new Slight('capo', 'refused_alibi', 8)], ends: [
          `{capo} said it was better you didn't know, that a {you.man} who asks is a {you.man} who might tell. Then {capo.he} got some other mook to remember the fish.`,
          `"At the club," {capo} said. "With you." {capo.He} waited, and you waited, and {capo.he} said it was getting late. Somebody else had the sole on Tuesday, and has been sitting closer to {capo} ever since.`,
        ] },
      ],
    },
    refuse: {
      is: 'refuse', say: `"I can't swear to a Tuesday I didn't spend with you."`, hint: `Clean, and honest, and {capo.he} will not forget that you were either.`,
      does: [new Slight('capo', 'refused_alibi', 14), new Name('honour', 2)],
      ends: [
        `{capo} said that was fine. It was not fine. For months, whenever the two of you are in a room with [a man? other men|others], {capo.he} will be exactly as polite as it takes to be seen to be polite, and not one inch past it. {capo.He} will say "good evening" like {capo.he} is reading it off a card.`,
        `"No, that's right," said {capo}. "You weren't there. I remember now." {capo.He} has remembered it in front of several people since, and every time {capo.he} turns to you and asks if {capo.he}'s got it right.`,
      ],
    },
  },
});

// ---------------------------------------------------------------- take the boy along

/** Not anybody who is past being taken along: an associate, or in nobody's outfit. */
const tooBig: Nonsense = (p, _c: Ctx, _x, of) => p.outfitId !== null && (p.outfitId !== of.outfitId || rankValue(p.rank) > rankValue('associate'));

const nephew = order('nephew', {
  mood: 'light', size: 0.25,
  formula: new Order('capo'),
  art: 'bar', every: 20, weight: demand(1.8),
  cast: {
    ...asker(),
    boy: new Close([RING.nephews, RING.grandchildren, RING.children, RING.siblings, RING.cousins, RING.siblingsMates, RING.matesNephews, RING.matesSiblings, RING.childrensMates],
      { to: 'capo', sex: 'm', age: [17, 26], never: [notMine, tooBig] }),
    fee: costs(100),
  },
  title: [`Take {boy} along`, `He ain't a bad kid`, `Somebody to sit on {boy}`, `He could carry something`],
  words: [
    `{capo.name} has a problem, and the problem is {capo.his} {boy.kin} {boy.name}, who is {boy.age}, wears a hat three sizes too confident, and has more mouth than sense. "He's one of mine. He ain't a bad kid. He needs to be around [a man? a man|somebody] who knows when to shut up. Take him along a while. Let him see how it's done. And if he talks about his car one more time, I swear to God."`,
    `{boy.name} was in your place at the club, with his feet up. {capo.name} had told him to wait for you. He's {capo.his} {boy.kin}, he's {boy.age}, and he wants to go into the business, which he calls the business. "He can add," says {capo}. "That's the good part. Take him round with you. He won't listen to me." {boy} would like to know what kind of gun you've got.`,
    `"You were young once," says {capo.name}, and you know that it's going to cost you something. It's {boy.name}, {capo.his} {boy.kin}, who is {boy.age} and has had four jobs and been asked to leave all of them, one time by the customers. {capo} wants him to see a thing done by somebody who does it. "Don't give him a gun," {capo.he} says. "Don't give him a car. Don't lend him nothing."`,
    `{boy.name} has told a girl on your street that he works for you. He doesn't. He's {boy.age}, he's {capo.name}'s {boy.kin}, and he has gone out and bought the hat. {capo} heard about it as well. "So make it true," {capo.he} says. "Let him carry something. Let him find out that it's mostly standing around."`,
  ],
  answers: {
    take: {
      is: 'do', say: `"I'll keep him with me. I'll sit on him."`, hint: `He comes on your work for a while. He may learn something. He may learn it out loud.`,
      does: [
        (s) => { const b = s.p('boy')!; (s.w.player.set ??= {})[b.id] = Math.max(1, s.w.player.set?.[b.id] ?? 0); },
        new Bond('boy', 'took_the_boy', 8), new Esteem('capo', 'took_the_boy', 8),
      ],
      goes: [
        { odds: 0.55, does: [new Learns('boy', 'discretion', 1)], ends: [
          [(s) => s.x.capo !== s.x.boss, `For a month {boy} said nothing at all, which in him was an illness. By the end of it he'd learned to look at a door before he went through it. Then he learned to look at the man behind the door. {capo} noticed, and told {ordboss}, who noticed that you were the one.`],
          [(s) => s.x.capo === s.x.boss, `For a month {boy} said nothing at all, which in him was an illness. By the end of it he'd learned to look at a door before he went through it. Then he learned to look at the man behind the door. {capo} noticed, and noticed that you were the one.`],
          `{boy} was sick down his front the first night, and asked if he could come again on the second. By the end of the month he'd stopped asking what things were and was moving them before you pointed. {capo} sent you a crate of oranges, and didn't say what for.`,
          `{boy} got one thing wrong in a month: he waved to a policeman he knew. The rest of the time he stood where you put him. He has stopped telling them about it at supper, {capo} says, and that was all that {capo.he} wanted.`,
        ] },
        { does: [new Heat(5)], ends: [
          `{boy} told a joke at the wrong table about the wrong man's wife, and you paid for it with a week of apologies and a bottle of Strega nobody will thank you for. He is learning. It is slow, and he is yours, and he laughs at his own punch lines.`,
          `{boy} has been keeping a diary. He left it on a chair at the club, and it was very well written. It had the streets in it, and the hours, and a drawing of you. You burned it. There's a page torn out that he can't account for.`,
          `He was to stand on the corner and whistle if anybody came. Somebody came, and he whistled, and it was a whole tune, with a chorus. People opened their windows. You've been round since to say good morning to all of them.`,
        ] },
      ],
    },
    busy: {
      is: 'do', say: `"I'll find him something to do at the bakery. Let him lift sacks."`, hint: `{fee}. He sweeps, he lifts, he stays out of trouble. It is a favour, and a smaller one.`, cost: 'fee',
      does: [new Esteem('capo', 'took_the_boy', 4)],
      ends: [
        `{boy} sweeps the floor at the bakery and complains to the flour. The baker's wife has taken to feeding him. {capo} sent word that {capo.he} heard about it, and that {capo.he} will not forget it, in the voice {capo.he} saves for good news.`,
        `{boy} was no good with the sacks and frightened of the oven, and then somebody let him ice a cake. There's a line on Saturdays now. {capo} went and looked at him through the window, and sent word to you that it would do.`,
      ],
    },
    decline: {
      is: 'refuse', say: `"I ain't a nursemaid."`, hint: `True, and {capo.he} will not forget that you said it.`,
      does: [new Slight('capo', 'refused_favour', 10)],
      ends: [
        `{capo} said {capo.he} understood. {capo.He} said it like a {capo.man} putting your name in a different column, in a different book, in a different drawer, in another house.`,
        `"No," said {capo}. "You ain't." {capo.He} looked round the room for somebody who was. {boy} goes about with somebody else now, and he's telling people that you were frightened he'd show you up.`,
      ],
    },
  },
});

// ---------------------------------------------------------------- carry this across town

const POSTS = ['captain', 'ward', 'clerk', 'judge', 'union', 'council'];
/** Somebody who holds an office that is worth an envelope. */
class Seated extends PersonPart {
  constructor(want: AsksPerson = {}) { super({ age: [16, 120], ...want }); }
  protected pool({ w }: Ctx) { return (w.seats ?? []).filter((q) => q.holder !== undefined && POSTS.includes(q.kind)).map((q) => w.people[q.holder!]).filter((p) => !!p && age(w, p) >= 16); }
  protected weigh() { return 1; }
}
const PLACES = [
  'a table at the back of a diner on the avenue, under the clock that has been wrong since the war',
  "the third pew at St. Anthony's, on a weekday, after the last Mass, when it smells of candles and old coats",
  "a barber's chair that has been kept free all afternoon, with a hot towel waiting",
  'the last bench at the ferry landing, the one that faces the wall',
  'the reading room of the public library, behind a newspaper from some other city',
  "a table outside the hospital, with flowers on it for somebody who isn't ill",
];
addWords({ orddrop: (s) => PLACES[s.n('spot') % PLACES.length] });
const schoolChild = (s: Stage) => s.you.children.some((id) => { const k = s.w.people[id]; return !!k && k.died === undefined && age(s.w, k) >= 5 && age(s.w, k) < 18; });
const WRONG_GLUE = (then: string) => `The flap had been sealed with the wrong glue. {man} looked at it, then at you, and said nothing, and by evening {capo} had heard. {capo.He} didn't shout. {capo.He} asked [wife? how your {wife.wife} was|how you were sleeping]. ${then}`;
const LATE = [
  `It went across town the next afternoon. {capo} said "Good" in a voice that was saving a different word for later, in private, with the door shut.`,
  `You took it over after breakfast. {man} had waited an hour for it the night before, and gone home to a cold supper. {capo} told you about the supper. Then {capo.he} asked what you'd had for yours.`,
];

const envelopeRun = order('envelope_run', {
  mood: 'plain', size: 0.3,
  formula: new Order('capo'),
  every: 16, weight: demand(3),
  cast: {
    ...asker(), man: new Seated(), wife: new Spouse({ optional: true }),
    post: new NotePart(({ w }, x) => (w.seats ?? []).find((q) => q.holder === Number(x.man) && POSTS.includes(q.kind))!.title),
    spot: new ReasonPart(['0', '1', '2', '3', '4', '5']),
  },
  title: ['Carry this across town', 'It weighs about a pound', "Don't stop for coffee", [(s) => s.p('man')!.sex === 'm', 'A man who is expecting you'], [(s) => s.p('man')!.sex === 'f', 'Somebody who is expecting you'], 'You never seen it'],
  words: [
    `{capo.name} gives you an envelope. It is thicker than a letter and lighter than a brick, and it has been sealed twice, once by somebody who was nervous. "{man.name}. {post}. You'll find {man.him} at {orddrop}. You hand it over. You don't wait, you don't talk, you don't ask what's in it. It's from [routed:1? the top|me]. Go on. Walk, don't run."`,
    `The envelope was under your plate when you lifted it. {capo.name} was at the next table with {capo.his} back to you, eating soup. "{man.name}," {capo.he} said to the soup. "{post}. At {orddrop}. You put it in {man.his} hand. You don't say my name, and you don't say yours." [routed:1?It wasn't {capo.his} envelope, {capo.he} said, either.|It was a birthday card, {capo.he} said.] It had been sealed with glue and then with tape.`,
    `"Which pocket do you keep your money in?" says {capo.name}. "Use the other one." The envelope is long and brown, with no name on it. It's for {man.name}. {post}. {man.He}'ll be at {orddrop}, and only for ten minutes. [routed:1?"This is {boss}'s, so I never gave it to you," {capo.he} says.|"I never gave you this," {capo.he} says.] "And if you get thanked, you got the wrong {man.man}."`,
    `The one who usually takes this round has broken a leg. {capo.name} tells you twice that it was on some stairs, so that you'll know it was an accident. It's a thick one, with string round it, for {man.name}. {post}. {man.He} will be at {orddrop}, and won't look up. "Put it down next to {man.him} and keep walking," {capo.he} says. "It's from [routed:1?upstairs|me]. You never seen it. I never seen it, and I'm looking at it."`,
  ],
  answers: {
    deliver: {
      is: 'do', say: `"I'll take it now. Where's my hat?"`, hint: `Do what you are asked and nothing else. It is noticed.`,
      does: [new Esteem('capo', 'carried_envelope', 6), new Standing(1)],
      goes: [
        { odds: 0.1, does: [new Heat(5)], ends: [
          `{man} took it without a glance, like a menu {man.he} had read before. Afterwards, on the avenue, a man in a grey coat crossed the road to avoid you. Men in grey coats do not cross roads to avoid anybody. They have been told to look like they do.`,
          `{man} took it, and then {man.he} counted it, right there, with {man.his} lips moving. There were two people nearby who'd been sharing a newspaper since before you came. When you left they were still on the same page, and it was upside down.`,
        ] },
        { ends: [
          `{man} took it without looking at it, like a menu {man.he} had read before, and put it somewhere you did not see. You were gone in under a minute. {capo} did not ask how it went. {capo.He} asked if you were seen. You were not seen. {capo.He} bought you a coffee anyway.`,
          `{man} was just where {capo} had said, and didn't look up. You put it down, and {man.he} put {man.his} elbow on it, and that was all there was to it. On the way back you stopped for an ice cream. Nobody had said anything about the way back.`,
          `It was eleven minutes there and eleven back. {man} said good evening, and you said it too. {capo} had been standing at the window the whole time. "You're back," {capo.he} said, and sat down, and wanted to know if anybody was hungry.`,
        ] },
      ],
    },
    peek: {
      is: 'do', say: `"I'll take it. After I see what's in it."`, hint: `Discretion. A {you.man} trusted with an envelope who opens it is not a {you.man} to be trusted. If you are careful, nobody knows.`,
      goes: [
        { odds: (s) => 0.55 + (s.you.skills.discretion - 10) * 0.03, does: [new Name('cunning', 1)], ends: [
          `Five thousand dollars in used bills, and a name written on a slip of paper that was not the name you'd been given. You sealed it again with steam from a kettle and a pencil eraser, and handed it over. Nobody will ever know that you know. You will not forget who was getting paid, or who was paying.`,
          `It was photographs. There were nine of them, and you knew one of the faces. You see it on Sundays. You got the flap down again with the back of a spoon. {man} took it without looking up, and you looked at {man.his} shoes for as long as you were there.`,
        ] },
        { is: 'dodge', does: [new Dread('capo', 'opened_envelope', 12), new Slight('capo', 'opened_envelope', 16)], ends: [
          [schoolChild, WRONG_GLUE(`{capo.He} asked where the children go to school. {capo.He} asked what time they get out.`)],
          [(s) => !schoolChild(s), WRONG_GLUE(`{capo.He} asked which side of the street you walk home on. {capo.He} asked if it was well lit.`)],
          `You had the kettle going and the envelope over it when {capo} knocked. {capo.He} had forgotten to tell you something. {capo.He} looked at the kettle, and the steam, and you. "Don't let it boil over," {capo.he} said. That wasn't what {capo.he}'d come to tell you, and {capo.he} didn't say what was.`,
        ] },
      ],
    },
    late: {
      is: 'dodge', say: `"Tomorrow. Tonight I got something."`, hint: `It waits a night. {capo.He} will wonder what you had that mattered more.`,
      does: [new Slight('capo', 'waited', 6)],
      goes: [{ odds: 0.15, does: [new Slight('man', 'waited', 6)], ends: LATE }, { ends: LATE }],
    },
  },
});

// ---------------------------------------------------------------- drive the old man

const drive = order('drive_the_old_man', {
  mood: 'tense', size: 0.5,
  formula: EVENT,
  art: 'car', every: 28, weight: demand(1.6),
  cast: {
    ...asker(true),
    // the word comes by way of somebody: there is no such scene if the one who asks is the boss
    boss: new Over('boss', { also: (q, _c, x) => q.id !== x.capo }),
    other: new Mates({ also: (q, _c, x) => (q.rank === 'capo' || q.rank === 'soldier') && q.id !== x.capo && q.id !== x.boss }),
  },
  title: [`Drive {ordboss}`, `By name`, `There and back`],
  words: [
    `{capo.name} says {boss.name}'s own driver has a cold, and that {ordboss} asked for you. By name. "Be at the door at eight. Polish the shoes. Don't talk unless {boss.he} does." You drive {boss.him} across the river and back, and {boss.he} says nothing the whole way but hums something from the old country. Then at the second red light on the way home, without turning {boss.his} head, {boss.he} asks what the men are saying about {other.name}.`,
    `{boss.name}'s driver has a daughter getting married, and {capo.name} put your name in, and then came round to tell you not to make {capo.him} sorry. You take {ordboss} out to the cemetery. {boss.He} has brought {boss.his} own flowers, and {boss.he} talks to the stone for half an hour and to you not at all. On the bridge {boss.he} leans forward. "{other.name}," {boss.he} says. "You hear things. What do I hear?"`,
    `You were told to have the car round for {boss.name} at six, and {boss.he} got in the front. {capo.name} hadn't said what you do when {ordboss} gets in the front. {boss.He} wanted to look at the water. You looked at the water with the engine off, and {boss.he} got out a paper bag of olives and gave you one. "Now," {boss.he} said. "What do they say about {other.name}?" You still had the stone in your mouth.`,
  ],
  answers: {
    tell: {
      say: `"They say {other} ain't what {other.he} was."`, hint: `The truth, or what you take for it. {Ordboss} will remember that you told {boss.him}.`,
      does: [new Esteem('boss', 'told_the_boss', 8), new Standing(1)],
      goes: [
        { odds: 0.35, does: [new Wound('other', 'talked', 10)], ends: [
          `{boss} said "I thought so," and nothing else for the rest of the drive. Inside the month {other} lost the best of {other.his} work, and knew, the way a {other.man} knows the weather in {other.his} knee, whose voice it had been.`,
          `"Who says it?" said {boss}. You hadn't thought that {boss.he} would ask. You gave {boss.him} two names, and one of the two drinks with {other}. {other} says good morning to you now, and that's all that {other.he} says.`,
        ] },
        { ends: [
          `{boss} said "I thought so," and nothing else for the rest of the drive. Whatever was done about it was done a long way from you, over a plate of something, and your name never came up. You checked.`,
          `{boss.He} thought about that as far as the next corner. "{other.He} was something to see, once," {boss.he} said, and told you a story about it, and it was a good story. On the Thursday {boss.he} asked for you again.`,
        ] },
      ],
    },
    shade: {
      say: `"They respect {other}. Nobody says a word. Not a word."`, hint: `Safe. {boss.He} knows you are shading it, and you know {boss.he} knows.`,
      goes: [
        { odds: 0.5, does: [new Esteem('boss', 'drove_the_boss', 3)], ends: [
          `{boss.He} laughed once, through {boss.his} nose, and said it was good to hear it. {boss.He} did not believe a word, and {boss.he} respected you for knowing that {boss.he} didn't, and {boss.he} gave you a peppermint from {boss.his} pocket, which was probably the nicest thing {boss.he} had done all week.`,
          `"Not a word," said {boss}. "It must be very quiet where you are." {boss.He} was smiling, or it was the street lamps. {boss.He} left five dollars on the seat, under {boss.his} newspaper, for your good manners.`,
        ] },
        { does: [new Slight('boss', 'waited', 3)], ends: [
          `{boss.He} said "Good" and looked out the window. When you pulled up {boss.he} thanked the car. {boss.He} did not thank you. You have been thinking about it since.`,
          `"Good," said {boss}. Three streets later {boss.he} said it again, and it was a different word. The next time {boss.he} wanted a car, somebody else had the wheel.`,
        ] },
      ],
    },
    nothing: {
      say: `"I don't listen to talk, {ordsir}. I drive."`, hint: `Discretion. {boss.He} may like it, or {boss.he} may think you are hiding something.`,
      does: [new Esteem('boss', 'drove_the_boss', 6), new Name('honour', 1)],
      ends: [
        `"No," {boss.he} said. "You don't." {boss.He} was quiet for two more blocks. Then {boss.he} said a {you.man} who keeps {you.his} ears shut is a {you.man} you can tell things to, and the next time you were at the table {boss.he} sat you where {boss.he} could see you, on {boss.his} left, by the bread.`,
        `"You know what I pay people to find out?" said {boss}. "And they tell me." {boss.He} didn't ask you anything else. When {boss.he} got out {boss.he} patted the roof of the car, twice. {capo} has already heard about the second pat.`,
      ],
    },
  },
});

export const ERRAND_ORDERS = [sitDown, alibi, nephew, envelopeRun, drive];
