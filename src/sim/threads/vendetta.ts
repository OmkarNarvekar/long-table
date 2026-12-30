// Vendetta: a wrong that will not be let go, kept like a ledger. The player's own is told in the second person, a choice at
// a time: what he wants, what he learns about the man, who he asks, the day. When someone else has sworn one, the player
// hears how it goes, and if it is against him, or his, he is given the chance to see it coming.
import type { Person, Scheme, Thread, World } from '../types';
import { age, closeKin, getRel, has, isAlive, isJailed, loyalty, remember, skill, type Ctx } from '../world';
import { first, He, he, him, his, man, nm, numberWord } from '../text';
import { slap, reconcile } from '../acts';
import { activeScheme, startScheme } from '../schemes';
import { addHeat } from '../law';
import { esteem, price, slight, year } from '../scenekit';
import { anew } from '../again';
import { bump, close, go, heatBy, isMe, live, me, news, num, openThread, per, registerArc, say, vary, type Arc, type TAct, type TOpt } from './kit';

const pct = (x: number) => Math.round(Math.max(0.12, Math.min(0.92, x)) * 100);
const dice = (c: Ctx, p: number) => c.rng.chance(p / 100);
const money = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`;
const ORIGIN: Record<string, string> = {
  killed_kin: 'a death in the family', slapped_public: 'a slap in front of the whole room', refused_favour: 'a favour that was owed and refused', passed_over: 'the chair that went to the wrong man, who is a fool',
  affair: `what was done in somebody's bed`, affair_spouse: `what was done in somebody's bed`, plotted_murder: 'a murder that was planned down to the day', tried_to_kill: 'a bullet that was meant to do more', beat: 'a beating', beat_kin: 'a beating given to one of the family',
  exposed_secret: 'a secret told in the wrong room', burned_out: 'a fire', framed: 'years that somebody else should have served', lured: 'an invitation to dinner', old_blood: 'old blood, older than the street',
};
const whyOf = (origin: string | undefined) => (origin && ORIGIN[origin]) || 'an old wrong';

// ---------------------------------------------------------------- the words
/** What the words need: who swore it (`a`) and who it's sworn against (`b`), by the first name and in full. Either may be the player, and is "you" then. */
interface V {
  a: Person; b: Person; A: string; B: string; AA: string; BB: string;
  /** What it's for; how many things have been learned, and that number as a word; the year. */
  why: string; n: number; some: string; y: number;
}
type Line = (q: V) => string;
/** A title, and what goes with it. */
type Told = [Line, Line];
const self = (p: Person) => `${him(p)}self`;

// the player's own: what he wants
const LEDGER: Told[] = [
  [(q) => `${q.B} will answer`, (q) => `You said it in front of the family, with the candles lit and your mother looking at her plate, and a thing said in front of the family can't be taken back. ${q.BB} owes you ${q.why}. What do you want from ${him(q.b)}? People who don't know do the wrong thing, slowly, and send the bill to their children.`],
  [() => 'Choosing a melon', (q) => `You swore it, and the next morning the paper came as usual. Nobody at home has brought it up since. They pass you the bread first now. ${q.BB} owes you ${q.why}, and was seen on Tuesday choosing a melon. It's time that you knew what you want.`],
  [() => 'A white page', (q) => `The first page is in your head, and there are two lines on it. One is ${q.BB}. The other is ${q.why}. The rest of the page is white, and you've been looking at it in the dark for longer than you'd tell anybody.`],
];
const HEIR: Told[] = [
  [() => 'It comes with the clock', (q) => `Your word was asked for at a bedside, and there wasn't time to argue. So it's yours now, like the clock. ${q.BB} is to answer for ${q.why}, and nobody has asked you how. You'll have to know what you want from ${him(q.b)}.`],
  [(q) => `${q.B}, and the furniture`, (q) => `You were left a watch, some chairs, and ${q.BB}. It's for ${q.why}, and you promised. The watch has stopped. It's time to say what you mean to do about the other.`],
];
const BENT: Record<string, Line[]> = {
  kill: [(q) => `You have always been a ${man(q.a)} who thinks in a straight line.`, () => `You've never had the patience for anything but the short way.`],
  ruin: [(q) => `You have always been a ${man(q.a)} who thinks in columns.`, () => `You've always liked to know what a thing costs before you break it.`],
  humiliate: [(q) => `You have always been a ${man(q.a)} who would rather be hit than laughed at.`, () => `You know to the inch what a laugh can do in the right room.`],
};
const WANT: Record<string, Line[]> = {
  blood: [
    (q) => `You wrote it down in your head: ${q.B}, dead. Two words, no adjectives. It looked like a bill from the butcher.`,
    () => `You said it to the wall, once, to hear how it sounded. It sounded like a word. Then you went in to supper.`,
  ],
  ruin: [
    (q) => `You wrote it down: everything ${q.B} has, and everything ${he(q.b)} is, down to the coat. A ${man(q.b)} can be ruined and go on breathing for twenty years, and you plan to watch every one.`,
    (q) => `You began with what ${q.B} owns, and got as far as the awning. It's a long list. You mean to read it out to ${him(q.b)} at the end.`,
  ],
  shame: [
    (q) => `You wrote it down: ${q.B}, in front of the people who matter to ${him(q.b)}, with ${his(q.b)} mouth open and nothing coming out.`,
    (q) => `You want one evening, a full room, and ${q.B} in the middle of it looking for ${his(q.b)} hat.`,
  ],
  hold: [
    () => `You told yourself you would keep it ready, like a gun in a drawer under the good napkins. Whether you'll use it is a question you can't answer tonight.`,
    (q) => `You told yourself that there's no hurry. You said good morning to ${q.B} the next day, and ${he(q.b)} said it back, and you've kept that too.`,
  ],
};

// what he learns: a scene, what he knows, what he's after (or what came of the last month), and the question
const WATCHING: Line[] = [
  () => `Revenge is mostly this: months of knowing where somebody will be on a Tuesday.`,
  (q) => `You've begun to walk past the place where ${q.B} eats, on the other side of the road, as slowly as the road allows.`,
  (q) => `You and ${q.B} met in a doorway on Thursday, by accident, and both said “After you.” You went first. You've thought about it since.`,
  (q) => `Somebody told a story about ${q.B} at a christening. It was a funny one, and you laughed, and then you went out to look at the cars.`,
  (q) => `There's a photograph in Monday's paper of a prize being given, and ${q.B} is at the edge of it, clapping. You've cut it out.`,
  () => `Somebody asked on Sunday what you were thinking about. You said the roof.`,
  (q) => `${q.B} has had a birthday. You know that, and you know who sent the cake, and you've begun to know these things without trying.`,
];
const NOTHING_YET: Line[] = [
  (q) => `You know where ${q.B} lives and where ${he(q.b)} drinks, and any fool knows that.`,
  (q) => `All that you have on ${q.B} is an address, and the postman has that.`,
  (q) => `You couldn't say yet what ${q.B} does on a Wednesday.`,
];
const ONE_THING: Line[] = [
  (q) => `You have learned one thing about ${q.B}.`,
  (q) => `There's one thing about ${q.B} that ${he(q.b)} thinks nobody knows.`,
  (q) => `You have one thing on ${q.B} so far, and you've looked at it from both sides.`,
];
const SOME_THINGS: Line[] = [
  (q) => `You have learned ${q.some} things about ${q.B}.`,
  (q) => `You could be woken in the night by now and say ${q.some} things about ${q.B}.`,
  (q) => `You have ${q.some} things on ${q.B}, and not one of them is written down.`,
];
const AFTER_WHAT: Record<string, Line> = {
  blood: (q) => `You want an hour when nobody's with ${him(q.b)}, and there are fewer of those than you'd think.`,
  ruin: (q) => `You want to know what ${he(q.b)} owns, and who holds the paper on it.`,
  shame: (q) => `You want to know whose good opinion ${he(q.b)} minds. Everybody has three or four, and they're never the ones you'd guess.`,
  hold: () => `You said that you'd only keep it ready, and it turns out to want looking at.`,
};
const LAST_MONTH: Record<string, Line[]> = {
  waiter: [(q) => `The waiter sends word that ${he(q.b)} has gone over to the fish.`, () => `The waiter has bought a watch, and looks at it when you come in.`],
  ask: [() => `Two of the people whom you asked have come round to ask what it was about.`, () => `You've been told, by somebody whom you never asked, that you ought to talk to the barber.`],
  follow: [() => `The boy has been back, to see if there's any more of it. He has bought a cap.`, () => `The boy still follows people, out of habit. You've had to speak to him.`],
  wait: [() => `You've let a month go by already.`, () => `You did nothing for a month, and nothing got done.`],
  later: [(q) => `You had a day picked, and let it go by, and there's been one like it every week since.`],
  again: [(q) => `${He(q.b)} has a new road home, a new lock and a new ${q.b.sex === 'm' ? 'barber' : 'hairdresser'}, and you have to begin again with all three.`],
};
const WARY: Line[] = [
  (q) => `${q.B} has started looking over ${his(q.b)} shoulder, and crossing against traffic, which makes it harder.`,
  (q) => `${He(q.b)} sits facing the door now.`,
];
const MONTH: Line[] = [() => 'How do you spend the time?', () => 'What do you do with the month?'];
const LEARNING: Line[] = [(q) => `What you know about ${q.B}`, () => 'The other side of the road', () => 'Tuesdays', (q) => `Another month of ${q.B}`, (q) => `Where ${he(q.b)} goes`];

const WAITER: Line[] = [
  (q) => `The waiter told you what you wanted for the price of a coat. Now you know when ${q.B} comes in, who with, what ${he(q.b)} eats, and which door ${he(q.b)} likes to sit near.`,
  (q) => `It's the night man who talks, as it turns out. ${q.B} comes on Wednesdays, with a cousin, and sends back the bread.`,
  (q) => `You have it on the back of a menu: the days, the table, two names, and what ${he(q.b)} leaves for a tip. The waiter has underlined the tip.`,
  (q) => `The waiter wouldn't hear of money. ${q.B} has called him by the wrong name for six years. He told you everything, and then he took the money, to be polite.`,
];
const WAITER_SOLD: Line[] = [
  (q) => `The waiter told you what you asked, and a week later told ${q.B} somebody had asked, hoping for a bigger tip from the other side. It was a small mistake and ${q.B} won't forget it.`,
  (q) => `You got what you paid for. So did ${q.B}, the week after, from the same waiter, at a better price.`,
  (q) => `The waiter told you all of it, in a low voice, in front of a mirror. ${q.B} was at the table behind the pillar.`,
];
const ASKED: Line[] = [
  (q) => `You learned that ${q.B} is afraid of something, and what it is. You didn't write it down. You won't need to.`,
  (q) => `A man who used to drive for ${q.B} talked for two hours about ${his(q.b)} knees, ${his(q.b)} stomach and ${his(q.b)} debts. You'd only asked about the car.`,
  (q) => `You asked after ${q.B} the way that people ask after the sick. By Friday you'd been told who ${he(q.b)} trusts. It's a short list, and one of them talks.`,
  (q) => `The barber had it. ${q.B} can't stand an empty house, and will sit over a cold coffee at the lunch counter until it's light.`,
];
const ASKED_TOO_MANY: Line[] = [
  (q) => `You asked too many people. By the end of the month ${q.B} knew somebody had been asking, and had started taking a different road home and a fat man with ${him(q.b)}.`,
  (q) => `You asked a man who turned out to be ${q.B}'s landlord. He has raised the rent, and told ${him(q.b)} why.`,
  (q) => `“Who wants to know?” said the third man you asked. By supper ${q.B} wanted to know as well.`,
];
const FOLLOWED: Line[] = [
  (q) => `The boy followed ${him(q.b)} for two weeks and came back with a list of places, hours and companions, in pencil, spelled badly. It's a good list.`,
  (q) => `The boy wore out a pair of shoes and lost ${q.B} twice, once in a church. You have the streets now, and the hours, and you've paid for the shoes.`,
  (q) => `The boy says that ${q.B} goes to the same house every Thursday, stays for an hour, and comes out carrying a pie. You've no use for the pie. You can use the hour.`,
  (q) => `The boy drew you a map. There's a cross where ${q.B} buys ${his(q.b)} paper, another where ${he(q.b)} crosses the road to miss somebody, and a third where a dog bit the boy.`,
];
const FOLLOWED_SEEN: Line[] = [
  (q) => `The boy was seen on the second day, eating an apple in a doorway like a kid in a stage play. ${q.B} said nothing. ${He(q.b)} went on ${his(q.b)} way, and ${he(q.b)} hasn't walked the same road twice since.`,
  (q) => `${q.B} bought the boy an ice cream and asked him how much you were paying. ${He(q.b)} thought that it was low.`,
  (q) => `The boy was brought back to you on Saturday, in a taxi, with the fare paid. ${q.B} had paid it.`,
];
const WAITED: Line[] = [
  () => `You did nothing. It was harder than it sounds. You did it for a month, and nobody noticed, and it nearly killed you.`,
  (q) => `You mended a chair that didn't need it, twice. ${q.B} had a quiet month, and thinks that you had one.`,
  (q) => `You played cards, and went to bed at eleven, and asked after ${q.B}'s health when it came up. Somebody said that you were mellowing.`,
  () => `You let it lie for a month. Twice you had your coat on.`,
];

// whose hands
const HANDS: Told[] = [
  [() => 'You cannot do it alone', () => `What you want done needs hands, and every pair of hands comes with a mouth.`],
  [() => 'Two lists', () => `You've gone through the names at night: the ones who'd come if you asked, and the ones whom you could ask. It's hard to find a name that's on both lists.`],
  [() => 'An empty chair', () => `There's a chair across from yours in the kitchen, and you've sat there every night this week working out who ought to be in it.`],
];
/** What it would take, by what he wants. */
const TAKES: Record<string, Told> = {
  blood: [() => 'One at the door', () => `You've paced it out. Somebody has to be at the door while somebody's in the room, and you can't be both.`],
  ruin: [() => 'Somebody to lend', () => `It takes one to lend and another to call it in, and neither of them can have your name.`],
  shame: [() => 'Filling a room', () => `A room has to be filled, and the right people have to be asked to it, and it can't be you who asks them.`],
};
const KIN_IN: ((q: V, k: Person) => string)[] = [
  (_q, k) => `You told ${first(k)} what you meant to do, and why, and he did not ask you to say it twice. He crossed himself, and meant it. He is yours in this, for good.`,
  (_q, k) => `${first(k)} was shelling peas. He went on shelling them while you told it, and at the end he asked what he ought to wear.`,
  (_q, k) => `${first(k)} said that he'd been wondering when you'd get to him. He went and fetched his coat, and you had to tell him that it wasn't today.`,
];
const HIRED: Line[] = [
  () => `You found a man through a man through a man. He asked for half now, in a bar, in cash. He didn't ask why. That's what you paid for.`,
  () => `He came on the train, with a small bag, and wanted to know where he could get his shirts done. You said the name once. He nodded, and asked about the shirts again.`,
  () => `You met him at the pictures, with a seat between you, and talked during the loud parts. He stayed for the end of it. You didn't.`,
];
const ALONE: Line[] = [
  () => `You told nobody. It is a lonely way to do a thing, and the only safe one.`,
  () => `You told nobody. You caught yourself telling it to the bathroom mirror, and ran the tap.`,
  () => `Nobody knows but you, and you've begun to go home before the second bottle is opened, in case.`,
];
const NO_MORE: Line[] = [
  () => `You've asked nobody else. There are enough people who know what you're thinking about.`,
  () => `You left it as it was. One more would have meant one more coat in the hall.`,
];

// the day
const DAY: Told[] = [
  [() => 'The day', () => `You have what you are going to have.`],
  [() => 'Five in the morning', () => `You woke at five, and there was nothing left to find out.`],
  [() => 'The dark coat', () => `You've put out the dark coat, and hung it up again, and put it out.`],
  [() => 'Plumber', () => `There's a day for it on the calendar in the kitchen. What it says on the day is “plumber”.`],
];
const WAY_OUT: Line[] = [
  () => `The one who swore it isn't the one who has to do it. You can still change your mind. Mercy is for exactly this, and nobody ever uses it.`,
  () => `You can still put it back in the drawer. People do. You've never met one who'd say so.`,
  () => `You could still go out by the front door, buy a paper, and come home.`,
];
const BEGUN: Line[] = [
  (q) => `It is begun. It is on the Threads page with the other schemes, with its progress and who knows.${q.n ? ' What you learned has shortened the road.' : ''}`,
  (q) => `You've begun. It's on the Threads page from now on, with how far it has got and who knows.${q.n ? ' What you learned has saved you weeks.' : ''} You had a second helping at supper, and wondered at it.`,
];
const RUINING: Line[] = [
  (q) => `You began, quietly, to take things from ${q.B}: first a debt, then a friend, then a name, then ${his(q.b)} seat at the good table. It is on the Threads page. It will take time.`,
  (q) => `A man whom ${q.B} owes has sold you the paper. It's on the Threads page, and it will take a while. ${q.B} bought a round on Friday. You let ${him(q.b)}.`,
];
const SHAMED: Line[] = [
  (q) => `You said it in front of the room, and ${q.B} had nothing to say. Somebody dropped a fork. It was a good evening, and it'll cost you for years.`,
  (q) => `You waited until ${q.B} had the whole room listening, and then you told it what ${he(q.b)} was. ${He(q.b)} got ${his(q.b)} coat on with one arm in the wrong sleeve. You'll be hearing from ${him(q.b)}.`,
];
const NOT_TODAY: Line[] = [
  (q) => `You told yourself the day was wrong. It is always a Thursday, or it is raining, or there's a child with ${him(q.b)}.`,
  () => `You got as far as the corner, and remembered that you'd left the gas on. You hadn't.`,
  () => `Somebody came about a wedding while you had your hand on the door. By the time that you'd agreed about the fish it was dark.`,
];
const MERCY: Line[] = [
  (q) => `You said it to nobody, and it was the hardest thing you ever did. In a month you were surprised how light your shoulders felt. ${q.B} will go on living in the city, buying ${his(q.b)} ${q.b.sex === 'm' ? 'cigars' : 'hats'}, and never know why.`,
  (q) => `You let it go on the way back from the baker's, between one street and the next. ${q.B} went past in a car and lifted a hand. You lifted yours.`,
];

// how it came out
const CAME_OUT: Told[] = [
  [() => 'It came out', (q) => `Somebody talked. The plan wasn't what you meant it to be by the time ${q.B} heard it, and that's the only version anybody believes. ${q.B} knows, and so does everyone ${he(q.b)} told, and it is a short walk from there to the rest of the street.`],
  [() => 'Better luck', (q) => `${q.B} has sent you a bottle, with a card. All that it says on the card is “Better luck.” Somebody had talked, and ${he(q.b)} had it in time, with your name on it.`],
];
const OWNED: Line[] = [
  (q) => `You said it was yours, in front of whoever asked, and looked them in the eye. It cost you some standing and bought you some respect, and the two are different money. ${q.B} won't forget.`,
  (q) => `“It was me,” you said, to the first who asked, and then to the second. The third had heard. ${q.B} was told how you'd said it, and wanted to hear it again.`,
];
const DENIED: Line[] = [
  (q) => `You said nothing. People do that when they can't afford to say anything. It sits on the table now between you and ${q.B}, like a bad ham.`,
  (q) => `You asked who would say a thing like that, and were told, and said that there must be some mistake about the name. ${q.B} has let it be known that ${he(q.b)} can spell.`,
];
const DONE: Told[] = [
  [(q) => `${q.B} is dead`, (q) => `It is done, or the street thinks so. ${q.BB}'s people are in black, and somebody will be asked who sent the flowers, and somebody will count the wreaths. What you do now will be remembered longer than what you did.`],
  [() => 'Page five', (q) => `It was in the paper on page five, next to the shoes: ${q.BB}, aged ${Math.floor(((q.b.died ?? 0) - q.b.born) / 365.25)}, and not a word about why. You read it standing up. People have been very polite to you since.`],
];
/** `who`: the widow, the widower, or their people. */
const ENVELOPE: ((q: V, who: string) => string)[] = [
  (q, who) => `You sent an envelope to ${q.B}'s ${who}, and a second to the priest. You weren't forgiven, and you didn't expect to be. It was noticed. ${who === 'people' ? 'They' : `The ${who}`} kept the money.`,
  (q) => `It went in through the letter box at ${q.B}'s, at night. In the morning the envelope was back on your own step, opened, and empty.`,
];
const SETTLED_DOWN: Line[] = [
  () => `You said nothing and let the months do their work. It's done. It doesn't feel the way you thought it would, and it never stops being done.`,
  () => `You came in on the Monday, and somebody had washed your cup. Nobody has ever washed your cup.`,
];
const TOO_LATE: Told[] = [
  [() => 'It is finished', () => `The ledger is closed, and you did not close it. You expected to feel something. You stand at the window and feel hungry, and that is all.`],
  [() => 'Too late', (q) => `You'd got as far as knowing what ${he(q.b)} had for breakfast. You don't know what to do with that now.`],
];
const CLOSED: Line[] = [
  () => `You put it away in the drawer with the cufflinks. It had been a long time since you thought of anything else, and now the evenings are very long.`,
  (q) => `You went to the funeral, and stood at the back, and were asked if you'd known ${him(q.b)} well. You said that you had.`,
];
const RUINED: Told[] = [
  [(q) => `What's left of ${q.B}`, (q) => `It has been done. People cross the road so as not to meet ${q.B}, and there's somebody else at ${his(q.b)} table. ${He(q.b)} knows who to thank. ${He(q.b)} is still here, and you wanted that, and ${he(q.b)} looks at you every morning. You can go on with it. Or you can leave ${him(q.b)} what ${he(q.b)} has.`],
  [() => 'They say it and laugh', (q) => `They've stopped saying ${q.B}'s name at the club, or they say it and laugh. You took what you could reach, in front of people, and ${he(q.b)} saw your face while you did it. There's some of it left, if you want that too.`],
];
const MISSED: Told[] = [
  [(q) => `${q.B} is still there`, (q) => `It didn't take. ${q.B} is alive, and knows or half-knows what was meant, and somebody who has nearly been killed thinks of nothing else. You can try again. Or you can try being somebody else, which is harder.`],
  [() => 'The hole in the door', (q) => `${q.B} is up and about again. ${He(q.b)} has left the hole in the door as it is, to show to people, and ${he(q.b)} watches their faces while they look at it. Yours was one of them.`],
];
const CAME_TO_NOTHING: Told[] = [
  [() => 'Good morning', (q) => `Nothing came of it. It was let drop, and the weeks went by, and ${q.B} went on buying ${his(q.b)} bread on the same corner, and said good morning to you on Sunday. You can begin again. Or you can say good morning.`],
];
const BEGIN_AGAIN: Line[] = [
  () => `You began again, knowing more and with less time, and your coat fits worse.`,
  () => `You turned to a clean page, and wrote the same name on it.`,
  () => `You began again. You know the streets by now, and which of the dogs bark.`,
];
const PUT_DOWN: Line[] = [
  (q) => `You put it down. ${q.B} didn't, and ${he(q.b)}'s got a new lock on the door.`,
  (q) => `You put it down. ${q.B} sent somebody round to ask if you meant it, and he had a good look at the hall while he was there.`,
];
const PUT_DOWN_QUIETLY: Line[] = [
  () => `You put it down, and nobody noticed. Nobody had been told that you were still carrying it.`,
  (q) => `You said good morning to ${q.B}. That was all there was to it.`,
];

// sworn against the player: the first time that he sees it, and the times after that
const NOTICED: Told[] = [
  [() => 'Somebody has been asking', (q) => `You noticed the same car twice, and the same man in a doorway, and a boy on your street who doesn't live on it. ${q.AA} hasn't said a word to you in months, and that's why you're looking. Somebody has been asking about your habits.${q.y < 1960 ? ' The newsboy says a man gave him a nickel for your name.' : ''} It isn't a coincidence.`],
  [() => 'How you take your eggs', (q) => `The man at the lunch counter says that somebody wanted to know how you take your eggs, and when. He told him. He's sorry now. There's one person in this city who'd pay to know that, and it's ${q.AA}.`],
  [() => 'Good health', (q) => `${q.AA} wished you good health on Sunday. ${He(q.a)} has never wished you anything. Since then you've counted the doors at the barber's, and the same car has stood outside your house for two nights with the window down.`],
  [() => 'Your Thursdays', (q) => `You were told at a wake, over the ham, by a woman who hears everything: ${q.AA} has your Thursdays. ${He(q.a)} has them written down, with the times.`],
];
const NOTICED_AGAIN: Told[] = [
  [() => 'The same car', (q) => `It's the same car again. They've had it washed. ${q.AA} has gone back to asking about you, and this time nobody troubles to pretend that they weren't asked.`],
  [() => 'Still warm', (q) => `It went quiet, and you'd begun to leave the curtains open. On Monday there were two cigarette ends in the doorway across the road. They were still warm, and they're the kind that ${q.AA} smokes.`],
  [() => 'A chair at the window', (q) => `Somebody has taken the room over the grocer's, across from your door. He has no furniture but a chair, and the chair's at the window. A friend of ${q.AA}'s pays the rent.`],
  [() => 'A street and an hour', (q) => `${q.AA} hasn't forgotten. Your name was said in a back room on Friday, with a street and an hour after it. The man who heard it wanted to be paid before he'd say which street.`],
];
const GUARDED: Line[] = [
  () => `A man in a good coat stays near you now, and he is forgettable, and that is the job. A killer would remember him.`,
  () => `He came on the Monday, with his own sandwiches. He stands where you'd stand if you meant it, and he's polite to the neighbours.`,
  () => `You pay a man to walk behind you now. On the second day you stopped at a window to let him catch up, and he told you never to do that.`,
];
const FACED: Line[] = [
  (q) => `You went to ${q.AA}'s table and sat down uninvited and said what you knew. ${He(q.a)} said nothing for a long time. When ${he(q.a)} spoke it was about the price of fish. You knew then.`,
  (q) => `You walked in on a Sunday, while they were still eating, and asked ${q.AA} to ${his(q.a)} face. Somebody found you a chair. By the coffee you'd both said the worst of it, and it turned out to be short.`,
  (q) => `${q.AA} came down to the street to talk to you, in ${his(q.a)} slippers. You'd both got thinner over it. ${He(q.a)} put a hand out first.`,
];
const FACED_BADLY: Line[] = [
  (q) => `${q.AA} listened, and said nothing was happening, and smiled with half ${his(q.a)} face. You may have made it worse. You may have made it a lot worse.`,
  (q) => `${q.AA} asked you twice who'd told you. ${He(q.a)} asked very little else.`,
  (q) => `${q.AA} poured you a drink, and didn't pour one for ${self(q.a)}. You said what you had to say to the glass, and left it full.`,
];
const FIRST: Line[] = [
  () => `You put a man on it, and told him to be quick. It is on the Threads page.`,
  () => `You'd sooner be asked about it afterwards than be asked after. There's a man on it, and it's on the Threads page.`,
];
const IGNORED: Line[] = [
  () => `You did nothing, and watched the road behind you in the mirror. On Friday there was a car in it that you knew.`,
  () => `You did nothing, with your back to a wall, and took the stairs.`,
  () => `You said that it was nerves, and so did the doctor, and he asked you to come in by the back.`,
  () => `You told yourself that everybody has to be somewhere, and that some of them have to be behind you.`,
];

// one of his own family has sworn it
const SWORN: Told[] = [
  [(q) => `${q.A} has sworn it`, (q) => `${q.AA}, one of your own, stood up at the table in front of the whole family and swore that ${q.BB} will answer for ${q.why}. You were there. Anybody who swears in front of the family has already decided who's to stand behind ${him(q.a)}, and ${he(q.a)}'s looking at you.`],
  [() => 'Between the soup and the meat', (q) => `${q.AA} has sworn it against ${q.BB}, for ${q.why}. It was between the soup and the meat, and ${he(q.a)} had ${his(q.a)} hand flat on the bread. Nobody has asked for the bread since. ${He(q.a)} wants to know where you stand.`],
  [() => 'Through a door', (q) => `You heard it through a door: ${q.AA}, in a low voice, giving ${q.BB}'s name, and ${his(q.a)} own word on it. It's for ${q.why}. When ${he(q.a)} came out ${he(q.a)} knew that you'd heard, and waited.`],
  [() => 'A candle on the dresser', (q) => `There's a candle on ${q.AA}'s dresser, and a card in front of it with ${q.BB}'s name on it. It's for ${q.why}. ${He(q.a)} has shown it to everybody in the family, one at a time, and you're the last. “Well?” ${he(q.a)} said.`],
];
const STOOD_BY: Line[] = [
  (q) => `You told ${q.A} you would not leave ${him(q.a)} to it. ${He(q.a)} didn't say thank you. ${He(q.a)} poured you a glass of the good anisette.`,
  (q) => `“Good,” said ${q.A}, and moved ${his(q.a)} chair along, so that there was room for yours.`,
  (q) => `You gave ${q.A} your hand on it. ${He(q.a)} held on to it for longer than you'd have liked, and told you who else had said no.`,
];
const TALKED_DOWN: Line[] = [
  (q) => `You sat with ${q.A} until it was light, with a bottle between you and the ashtray overflowing. By morning ${he(q.a)} said maybe it wasn't worth what it would cost. You didn't tell ${him(q.a)} ${he(q.a)} was right. You went home and slept in your shoes.`,
  (q) => `You asked ${q.A} what ${he(q.a)} would do on the day after. ${He(q.a)} thought about it until the coffee was cold, and then ${he(q.a)} laughed, for the first time since it happened.`,
  (q) => `You talked about ${q.B} for an hour, and then about other people. At two in the morning ${q.A} got up and put the light out ${self(q.a)}, and said that that was that.`,
];
const NOT_TALKED: Line[] = [
  (q) => `${q.A} heard you out, thanked you, and didn't change ${his(q.a)} mind by an inch. ${He(q.a)} walked you to the door and shut it.`,
  (q) => `${q.A} agreed with every word you said, and then asked you to pass ${him(q.a)} ${his(q.a)} coat.`,
  (q) => `You'd got as far as “Think of the family”, and ${q.A} said that ${he(q.a)} was.`,
];
const STAYED_OUT: Line[] = [
  () => `You said nothing. Keep your counsel and they trust you with other things, or at least with the coats.`,
  () => `You found something to do in the kitchen. When you came back they'd gone on to the baseball.`,
  (q) => `You said that it was a serious thing, and everybody agreed that it was, and ${q.A} went on looking at you.`,
];

// how somebody else's goes, when nobody asks the player
const HEARD_OF_IT: Line[] = [
  (q) => `${q.AA} has sworn it against ${q.BB}, for ${q.why}. Those who know ${him(q.a)} say it won't be quick. They say ${he(q.a)} has all the time in the world, and can still tell you what ${q.BB} had on.`,
  (q) => `${q.AA} has sworn it against ${q.BB}, for ${q.why}. ${He(q.a)} never raised ${his(q.a)} voice, and people went home early.`,
  (q) => `${q.AA} has given ${his(q.a)} word that ${q.BB} will answer for ${q.why}. ${He(q.a)} has given it to three different people, so that there'd be no going back on it.`,
];
const KEPT: Line[] = [
  (q) => `${q.AA} has stopped saying ${q.BB}'s name. The club noticed that before anything. It is for ${q.why}.`,
  (q) => `${q.AA} has taken ${q.BB} out of ${his(q.a)} address book, very neatly, with a ruler. It's for ${q.why}.`,
  (q) => `${q.AA} leaves the room now when ${q.BB} is mentioned, and comes back when it's over. It's for ${q.why}.`,
];
const WATCHED: Line[] = [
  (q) => `${q.AA} has taken to sitting across from ${q.BB}'s club in the evenings with a newspaper. ${He(q.a)} turns the pages. ${He(q.a)} never reads. It's the same newspaper, they say, since Tuesday.`,
  (q) => `${q.AA} buys ${his(q.a)} bread on ${q.BB}'s street now. It's a mile out of ${his(q.a)} way, and the bread's no better.`,
  (q) => `${q.AA} knows what ${q.BB} pays for shoes. Nobody can think how it came up.`,
  (q) => `${q.AA} has asked three different people when ${q.BB} gets ${his(q.b)} hair cut, and has told each of them that it's about a present.`,
  (q) => `${q.AA} has been seen in the same doorway in three kinds of weather. ${q.BB} has sent to ask how ${his(q.a)} chest is.`,
];
const TURNED_TO_IT: Line[] = [
  (q) => `${q.AA} has stopped waiting to be ready. ${He(q.a)} has bought a hat.`,
  (q) => `${q.AA} has settled ${his(q.a)} bills, all on one afternoon. The tailor is worried.`,
  (q) => `${q.AA} has stopped asking about ${q.BB}. The people who used to be asked liked it better before.`,
  (q) => `${q.AA} was heard to say “enough” on Thursday, to nobody, in the middle of the soup.`,
  (q) => `${q.AA} has had ${his(q.a)} watch mended. It hadn't gone since the wedding.`,
];
const FOUND_MEN: Line[] = [
  (q) => `${q.AA} has been seen with two men nobody knows. They don't drink. They don't talk. The barber says they don't even blink.`,
  (q) => `${q.AA} has two cousins staying. Nobody had heard of them before Monday, and they don't call each other anything.`,
  (q) => `There's a man lodging with ${q.AA} who pays no rent and never goes out before dark.`,
  (q) => `${q.AA} has been seeing people about some work, one at a time, in a back room. One of them brought a reference.`,
];
const BY_HIMSELF: Line[] = [
  (q) => `${q.AA} has told nobody, and that includes the priest, who asked.`,
  (q) => `${q.AA} eats alone these days, and has put the second chair out on the landing.`,
  (q) => `${q.AA} was offered help with it, by people who meant it. ${He(q.a)} asked them what they were talking about.`,
];
const MOVES: Line[] = [
  (q) => `${q.AA} has stopped asking questions and started doing things. Whatever it is, it's begun.`,
  (q) => `${q.AA} was seen on Sunday pacing out a street, heel to toe, with somebody's umbrella.`,
  (q) => `${q.AA} has borrowed a car from a man who has reported it stolen.`,
];
const TAKES_AWAY: Line[] = [
  (q) => `${q.AA} has begun taking things away from ${q.BB}, one at a time. Last week it was a supplier. This week it's a friend.`,
  (q) => `There's a story going round about ${q.BB}, and it has been traced as far as ${q.AA}'s kitchen.`,
  (q) => `Two people who used to eat with ${q.BB} now eat with ${q.AA}. ${He(q.a)} pays.`,
];
const PUT_BACK: Line[] = [
  (q) => `${q.AA} looked at it, sighed, and put it back in the drawer.`,
  (q) => `${q.AA} had ${his(q.a)} coat on for it, on Thursday, and it rained.`,
  (q) => `${q.AA} got as far as the corner, and came back for ${his(q.a)} gloves, and by then it was late.`,
  (q) => `${q.AA} says that it ought to be a Tuesday. There's been a Tuesday since.`,
  (q) => `${q.AA} was all ready to go, and sat down to do up a shoe, and was still sitting there at six.`,
];
const FORGAVE: Line[] = [
  (q) => `${q.AA} let it go. Nobody knows why. Nobody has the nerve to ask.`,
  (q) => `${q.AA} held a door open for ${q.BB} on Friday. It has been talked of all over the south side.`,
  (q) => `${q.AA} says that ${he(q.a)} has had enough of it. ${He(q.a)} has taken up pigeons.`,
];
const IS_DEAD: Line[] = [
  (q) => `It is over. ${q.BB} is dead, and ${q.AA} is sitting at home with ${his(q.a)} hat on ${his(q.a)} knee.`,
  (q) => `It's over. ${q.BB} is dead. ${q.AA} went to the funeral, and stayed for the sandwiches.`,
];
const IS_DEAD_NEWS: Line[] = [
  (q) => `${q.AA} had waited a long time for ${q.BB}, and now ${he(q.a)} has nobody to wait for, and doesn't know what to do with ${his(q.a)} evenings.`,
  (q) => `${q.BB} is in the ground, and ${q.AA} has begun to say good morning to people.`,
];
/** (`b` may be the player in these) */
const GOT_OUT: Line[] = [
  (q) => `It came out, and not the way ${q.AA} meant it to.${q.BB === 'you' ? '' : ` ${q.BB} knows, and ${he(q.b)} has bought a dog.`}`,
  (q) => `Somebody told ${q.BB} the whole of it, with the day and the street. ${q.AA} says that it was a joke.`,
];
const NOT_OVER: Line[] = [
  (q) => `It didn't take, and ${q.AA} is not a ${man(q.a)} who forgets a thing like that, or what it cost.`,
  (q) => `It was tried, and it missed. ${q.AA} has been told so by several people, very kindly.`,
];
const NEVER_DONE: Line[] = [
  (q) => `Nothing came of it. ${q.AA} has paid off ${his(q.a)} friends and gone home, and won't talk about ${q.BB}, or about anything.`,
  (q) => `It was never done. ${q.AA} says that it's only been put off, and has stopped saying until when.`,
];
const HAD_IT: Line[] = [
  (q) => `${q.AA} has had what ${he(q.a)} wanted out of ${q.BB}, in front of people. ${He(q.a)} has been heard to whistle.`,
];

// what he does about it from the page
const MADE_PEACE: Line[] = [
  (q) => `You went to ${q.A} and said it plain, hat in your hand. ${He(q.a)} heard you out, and the air went out of ${him(q.a)} like a tyre.`,
  (q) => `You asked ${q.A} what it would take. ${He(q.a)} had never thought about it, and it took ${him(q.a)} all afternoon, and in the end it was an apology and a lamp.`,
];
const NO_PEACE: Line[] = [
  (q) => `You went to ${q.A}. ${He(q.a)} listened and didn't say what ${he(q.a)} meant to do. ${He(q.a)} smiled and offered you a cigar. You didn't take it.`,
  (q) => `${q.A} let you say all of it, and then asked somebody behind you if they'd got that.`,
  (q) => `“I don't know what you mean,” said ${q.A}, and saw you to the door, and stood in it until you'd gone round the corner.`,
];

// ---------------------------------------------------------------- the story
const holder = (c: Ctx, t: Thread): Person | undefined => { const x = per(c.w, t.a); return x && isAlive(x) ? x : undefined; };
const target = (c: Ctx, t: Thread): Person | undefined => { const x = per(c.w, t.b); return x && isAlive(x) ? x : undefined; };
const schemeOf = (w: World, t: Thread): Scheme | undefined => { const id = num(t, 'scheme', -1); return id >= 0 ? w.schemes.find((s) => s.id === id) : undefined; };
function words(c: Ctx, t: Thread, a: Person, b: Person): V {
  const n = num(t, 'leads'), same = first(a) === first(b), name = (p: Person) => (isMe(c, p) ? 'you' : same ? nm(p) : first(p)), full = (p: Person) => (isMe(c, p) ? 'you' : nm(p));
  return { a, b, A: name(a), B: name(b), AA: full(a), BB: full(b), why: whyOf(String(t.vars.origin)), n, some: numberWord(n), y: year(c.w) };
}
/** What became of what was planned, now that it's over: it was tried and it missed, the ruin was done, it got out, or nothing was ever done. */
function came(w: World, s: Scheme | undefined, a: Person, b: Person): 'out' | 'missed' | 'ruined' | 'nothing' {
  if (!s) return 'nothing';
  if (s.exposed) return 'out';
  const did = (act: string) => w.deeds.some((d) => d.act === act && d.actor === a.id && d.target === b.id && d.day >= s.started);
  if (s.kind === 'murder') return did('tried_to_kill') ? 'missed' : 'nothing';
  return did('slap') || getRel(w, b.id, a.id)?.mems.some((m) => m.act === 'exposed_secret' && m.day >= s.started) ? 'ruined' : 'nothing';
}

/** The player has sworn it. Called from the dossier verb, after the oath is taken. */
export function openOwnVendetta(c: Ctx, p: Person, t: Person) {
  if (live(c.w, 'vendetta').some((x) => x.a === p.id && x.b === t.id)) return;
  const plan = p.vendetta?.plan ?? 'ruin';
  openThread(c, 'vendetta', { a: p.id, b: t.id, outfit: p.outfitId ?? undefined, stage: 'ledger', wait: [10, 25], heat: 20, vars: { origin: p.vendetta?.origin ?? 'old_blood', plan, leads: 0, allies: 0, loops: 0 } });
}

const vendetta: Arc = {
  kind: 'vendetta', noun: 'A vendetta', cap: 8,
  name: (c, t) => { const a = per(c.w, t.a), b = per(c.w, t.b); return a && b ? (isMe(c, a) ? `You and ${first(b)}` : isMe(c, b) ? `${first(a)} and you` : `${first(a)} and ${first(b)}`) : 'A vendetta'; },
  line: (c, t) => {
    const a = per(c.w, t.a), b = per(c.w, t.b);
    if (!a || !b) return 'It is over.';
    const who = isMe(c, a) ? 'You' : nm(a), whom = isMe(c, b) ? 'you' : nm(b);
    const s = schemeOf(c.w, t);
    const stage = t.stage === 'ledger' ? 'is keeping the ledger' : t.stage === 'patience' ? 'is waiting and watching, with a newspaper' : t.stage === 'allies' ? 'is shopping for hands' : t.stage === 'day' ? 'has chosen a day' : s && !s.done ? 'is under way' : 'is being reckoned';
    return `${who} ${isMe(c, a) ? stage.replace('is ', 'are ').replace('has ', 'have ') : stage}, for ${whyOf(String(t.vars.origin))}, against ${whom}.`;
  },
  mine: (c, t) => isMe(c, per(c.w, t.a)),
  over: (c, t) => {
    const a = per(c.w, t.a), b = per(c.w, t.b);
    if (!a || !isAlive(a)) return 'the holder died';
    if (!b || !isAlive(b)) return t.stage === 'reckoning' ? undefined : 'the man is dead';
    if (!a.vendetta && t.stage !== 'reckoning') return 'it was put down';
    return undefined;
  },
  seed: (c, circle) => {
    const { w, rng } = c;
    const n = live(w, 'vendetta').length;
    if (n >= 8 || !rng.chance(0.3)) return;   // the cheap question first: the search below walks everybody alive
    const have = new Set(live(w, 'vendetta').map((t) => `${t.a}>${t.b}`));
    const cands: Person[] = [];
    for (const id of circle) {
      const q = w.people[id];
      if (q && isAlive(q) && q.vendetta && q.vendetta.target !== undefined && isAlive(w.people[q.vendetta.target]) && !have.has(`${q.id}>${q.vendetta.target}`)) cands.push(q);
    }
    // somebody who has sworn it against a man in the player's circle, too
    for (const id of w.idx?.alive ?? []) {
      const q = w.people[id];
      if (!q.vendetta || q.tier !== 'full' || have.has(`${q.id}>${q.vendetta.target}`)) continue;
      if (circle.has(q.vendetta.target) && !cands.includes(q)) cands.push(q);
      if (cands.length > 24) break;
    }
    if (!cands.length) return;
    const q = rng.pick(cands), v = q.vendetta!, b = w.people[v.target];
    const t = openThread(c, 'vendetta', { a: q.id, b: v.target, outfit: q.outfitId ?? undefined, stage: 'ledger', wait: [25, 70], heat: 25, vars: { origin: v.origin, plan: v.plan, leads: 0, allies: 0, loops: 0 } });
    say(c, t, isMe(c, q) ? `${v.inheritedFrom !== undefined ? 'It has come down to you' : `You've sworn it`}: ${nm(b)} is to answer for ${whyOf(v.origin)}.` : anew(c, 'ven.heard', HEARD_OF_IT)(words(c, t, q, b)));
  },
  beat: (c, t) => {
    const { w } = c;
    const a = holder(c, t), b = target(c, t);
    if (!a) return undefined;
    const P = me(c);
    const plan = String(t.vars.plan ?? 'ruin');
    const s = schemeOf(w, t), x = per(w, t.b);
    if (!x) return undefined;
    const q = words(c, t, a, x), tell = (c2: Ctx, key: string, list: Line[]) => anew(c2, `ven.${key}`, list)(q);

    // ------------------------------------------------ the player's own
    if (isMe(c, a)) {
      const over = (list: Told[], salt: string) => { const [title, text] = vary(t, salt, list); return { title: title(q), text: text(q) }; };
      if (!b) {
        // dead: by the player's hand, by somebody else's, or in bed (it is only asked at the reckoning: see `over`)
        if (x.killer !== a.id) {
          const late = over(TOO_LATE, 'late');
          return { stamp: 'THE LEDGER', art: 'church', me: true, title: late.title, text: `${x.killer !== undefined && x.killer >= 0 ? `Somebody else got to ${q.BB} first.` : `${q.BB} is dead, and nobody did it.`} ${late.text}`, opts: [{ key: 'ok', label: 'Close the book', w: 1, run: (c2) => { a.vendetta = undefined; close(c2, t, 'closed', 'It was closed.'); return tell(c2, 'closed', CLOSED); } }] };
        }
        const mate = per(w, x.spouse), left = mate && isAlive(mate) ? (mate.sex === 'f' ? 'widow' : 'widower') : 'people';
        return {
          stamp: 'THE LEDGER', art: 'church', me: true, ...over(DONE, 'done'),
          opts: [
            { key: 'widow', label: `Send money to ${his(x)} family, with no name on it`, hint: `${money(price(w, 500))}. Everybody will know who sent it. It is still decent.`, w: 2, off: P!.wealth < price(w, 500), req: P!.wealth < price(w, 500) ? money(price(w, 500)) : undefined, run: (c2) => { P!.wealth -= price(c2.w, 500); P!.rep.honour = Math.min(100, P!.rep.honour + 3); P!.vendetta = undefined; close(c2, t, 'avenged', 'It is done.'); return anew(c2, 'ven.envelope', ENVELOPE)(q, left); } },
            { key: 'silence', label: 'Say nothing, and let it settle', hint: 'The simplest. The family does what a family does.', w: 3, run: (c2) => { P!.vendetta = undefined; close(c2, t, 'avenged', 'It is done.'); return tell(c2, 'silence', SETTLED_DOWN); } },
          ],
        };
      }
      const leads = num(t, 'leads'), allies = num(t, 'allies'), wary = t.vars.wary ? ` ${vary(t, 'wary', WARY)(q)}` : '';
      if (t.stage === 'ledger') {
        const mk = (key: string, label: string, hint: string, wt: number): TOpt => ({ key, label, hint, w: wt, run: (c2) => { t.vars.aim = key; go(c2, t, 'patience', [25, 55]); return tell(c2, key, WANT[key]); } });
        const it = over(P?.vendetta?.inheritedFrom !== undefined ? HEIR : LEDGER, 'ledger');
        return {
          stamp: 'THE LEDGER', art: 'church', me: true, title: it.title, text: `${it.text} ${vary(t, 'bent', BENT[plan] ?? BENT.ruin)(q)}`,
          opts: [
            mk('blood', 'Blood', 'Nothing else balances it. It is also the one you cannot take back.', plan === 'kill' ? 3 : 1),
            mk('ruin', 'Ruin', `Take what ${he(b)} has, and let ${him(b)} live on what is left. Slower, and ${he(b)} stays alive to look at you.`, plan === 'ruin' ? 3 : 1),
            mk('shame', 'Shame', `Make ${him(b)} small in front of the people ${he(b)} cares about. Presence, and a crowded room.`, plan === 'humiliate' ? 3 : 1),
            mk('hold', 'Hold it', 'Not yet, and maybe not at all. A grudge kept ready is leverage, and costs nothing to feed.', 0.5),
          ],
        };
      }
      if (t.stage === 'patience') {
        const loops = num(t, 'loops'), cun = P ? skill(P, 'cunning') : 8;
        // what he did with the month is remembered, and the next letter begins from it
        const next = (c2: Ctx, did: string, more: boolean) => { t.vars.last = did; t.vars.loops = loops + 1; go(c2, t, more && loops < 2 ? 'patience' : 'allies', [30, 60]); };
        const then = LAST_MONTH[String(t.vars.last)];
        return {
          stamp: 'THE LEDGER', art: 'street', me: true, title: vary(t, 'title', LEARNING)(q),
          text: `${vary(t, 'scene', WATCHING)(q)} ${vary(t, 'know', leads === 0 ? NOTHING_YET : leads === 1 ? ONE_THING : SOME_THINGS)(q)} ${(then ? vary(t, 'then', then) : AFTER_WHAT[String(t.vars.aim)] ?? AFTER_WHAT.ruin)(q)}${wary} ${vary(t, 'month', MONTH)(q)}`,
          opts: [
            { key: 'waiter', label: `Pay the waiter where ${he(b)} eats (${money(price(w, 150))})`, hint: `He tells you when ${he(b)} comes, who with, and what ${he(b)} orders. Safe, as these things go.`, w: 3, off: P ? P.wealth < price(w, 150) : true, req: P && P.wealth < price(w, 150) ? money(price(w, 150)) : undefined,
              run: (c2) => { P!.wealth -= price(c2.w, 150); bump(t, 'leads', 1); next(c2, 'waiter', true); if (dice(c2, 10)) { t.vars.wary = 1; return tell(c2, 'sold', WAITER_SOLD); } return tell(c2, 'waiter', WAITER); } },
            { key: 'ask', label: `Ask around about ${him(b)} quietly`, hint: `Cunning ${cun}. Who ${he(b)} trusts and what ${he(b)} is afraid of.`, w: 2, facts: { odds: pct(0.5 + (cun - 8) * 0.04), basis: `Cunning ${cun}`, good: 'you learn something that can be used', bad: `word gets back to ${him(b)} that you have been asking` },
              run: (c2) => { const ok = dice(c2, pct(0.5 + (skill(P!, 'cunning') - 8) * 0.04)); if (ok) { bump(t, 'leads', 1); next(c2, 'ask', true); return tell(c2, 'asked', ASKED); } t.vars.wary = 1; next(c2, 'ask', true); return tell(c2, 'toomany', ASKED_TOO_MANY); } },
            { key: 'follow', label: `Have a boy follow ${him(b)} (${money(price(w, 60))})`, hint: 'Useful, but a boy gets seen. A boy who is seen is a boy who talks.', w: 1, off: P ? P.wealth < price(w, 60) : true, req: P && P.wealth < price(w, 60) ? money(price(w, 60)) : undefined,
              run: (c2) => { P!.wealth -= price(c2.w, 60); bump(t, 'leads', 1); next(c2, 'follow', true); if (dice(c2, 25)) { t.vars.wary = 1; remember(c2.w, b.id, P!.id, { kind: 'dread', act: 'had_him_followed', w: 6 }); return tell(c2, 'seen', FOLLOWED_SEEN); } return tell(c2, 'followed', FOLLOWED); } },
            { key: 'wait', label: 'Do nothing, and be patient', hint: 'It costs nothing. Some things get easier on their own.', w: 1, run: (c2) => { P!.rep.cunning = Math.min(100, P!.rep.cunning + 1); heatBy(t, -6); next(c2, 'wait', false); return tell(c2, 'waited', WAITED); } },
          ],
        };
      }
      const asked = per(w, t.c), mate = asked && isAlive(asked) ? asked : undefined, lost = mate ? undefined : asked, stranger = !!t.vars.stranger;
      if (t.stage === 'allies') {
        const kin = closeKin(w, P!).filter((k) => k.sex === 'm' && isAlive(k) && k.id !== b.id && age(w, k) >= 18 && !isJailed(w, k)).sort((k, l) => loyalty(w, l.id, P!.id) - loyalty(w, k.id, P!.id))[0];
        const hire = price(w, 800), takes = TAKES[String(t.vars.aim)], likes = kin ? loyalty(w, kin.id, P!.id) : 0, told = !!mate && mate.id === kin?.id;
        const it = over(takes ? [HANDS[0], takes, ...HANDS.slice(1)] : HANDS, 'hands');
        return {
          stamp: 'THE LEDGER', art: 'car', me: true, title: it.title,
          text: `${leads >= 2 ? 'You know enough now.' : `You don't know enough, and you won't know more.`} ${it.text}${mate ? ` ${first(mate)} is in it already.` : stranger ? ` There's a stranger in a rented room, who has had half of his money.` : ''}${wary}`,
          opts: [
            { key: 'kin', label: kin ? `Bring in ${first(kin)}` : 'Bring in a cousin you trust', hint: !kin ? 'You have nobody close enough.' : told ? `${first(kin)} knows.` : `${first(kin)} thinks ${likes >= 15 ? 'well' : 'something'} of you. He will do what he is asked. He'll be different afterwards, and so will you.`, w: 3, off: !kin || told || likes < 8, req: !kin ? 'Nobody' : told ? 'In it already' : likes < 8 ? 'He does not care enough' : undefined,
              run: (c2) => { t.c = kin!.id; bump(t, 'allies', 1); go(c2, t, 'day', [25, 55]); remember(c2.w, kin!.id, P!.id, { kind: 'bond', act: 'trusted_with_it', w: 12 }); return anew(c2, 'ven.kin', KIN_IN)(q, kin!); } },
            { key: 'hire', label: `Hire a stranger (${money(hire)})`, hint: 'Cleaner. Strangers leak, but strangers are cheap to buy back.', w: 1, off: P!.wealth < hire, req: P!.wealth < hire ? money(hire) : undefined,
              run: (c2) => { P!.wealth -= hire; bump(t, 'allies', 1); t.vars.stranger = 1; go(c2, t, 'day', [25, 55]); return tell(c2, 'hired', HIRED); } },
            mate || stranger ? { key: 'alone', label: 'Ask nobody else', hint: 'Enough people know as it is.', w: 2, run: (c2) => { go(c2, t, 'day', [25, 55]); return tell(c2, 'nomore', NO_MORE); } }
              : { key: 'alone', label: 'Go alone', hint: 'Nobody else knows. Nobody else can talk.', w: 2, run: (c2) => { go(c2, t, 'day', [25, 55]); return tell(c2, 'alone', ALONE); } },
          ],
        };
      }
      if (t.stage === 'day') {
        const aim = String(t.vars.aim ?? 'ruin');
        const base = 25 + leads * 14 + allies * 6 - (t.vars.wary ? 12 : 0);
        const strike = (kind: 'murder' | 'ruin') => (c2: Ctx) => {
          const acc = [per(c2.w, t.c)].filter((k): k is Person => !!k && isAlive(k));
          const sc = startScheme(c2, kind, P!, b, 'the ledger', { accomplices: acc, noRecruit: true });
          sc.progress = Math.min(80, Math.max(10, base));
          t.vars.scheme = sc.id; go(c2, t, 'reckoning', [40, 80]);
          return kind === 'murder' ? tell(c2, 'begun', BEGUN) : tell(c2, 'ruining', RUINING);
        };
        const it = over(DAY, 'day'), hands = mate && stranger ? `${first(mate)} will do what you ask, and so will a stranger.` : mate ? `${first(mate)} will do what you ask.` : stranger ? `There's a stranger in a rented room who has had half of his money.` : lost ? `${first(lost)} would have come, and ${first(lost)} is in the ground.` : 'You have nobody with you.';
        return {
          stamp: 'THE LEDGER', art: 'alley', me: true, title: it.title, text: `${it.text} ${leads ? `You know ${leads === 1 ? 'one thing' : `${q.some} things`} about ${q.B}. ` : ''}${hands}${wary} ${vary(t, 'out', WAY_OUT)(q)}`,
          opts: [
            { key: 'blood', label: `Have ${him(b)} killed`, hint: `A murder scheme. About ${Math.min(90, Math.max(10, base))}% of the way there at the start. It takes weeks, and every man who knows is a leak with a hat.`, w: aim === 'blood' ? 3 : 0.4, run: strike('murder') },
            { key: 'ruin', label: `Ruin ${him(b)}`, hint: `A scheme. Slow and cunning, and a ruined ${man(b)} has nothing left to lose, which makes ${him(b)} dangerous.`, w: aim === 'ruin' ? 3 : 0.5, run: strike('ruin') },
            { key: 'shame', label: `Shame ${him(b)}, here and now`, hint: `Presence ${skill(P!, 'presence')}. In front of the people who matter to ${him(b)}. It is over in an evening, and then ${he(b)} comes for you.`, w: aim === 'shame' ? 3 : 0.4,
              run: (c2) => { slap(c2, P!, b); close(c2, t, 'shamed', `You shamed ${him(b)}.`); return tell(c2, 'shamed', SHAMED); } },
            { key: 'wait', label: 'Wait for a better day', hint: 'It won\'t get cheaper. It might get safer.', w: 1, run: (c2) => { t.vars.loops = 1; t.vars.last = 'later'; go(c2, t, 'patience', [40, 80]); return tell(c2, 'later', NOT_TODAY); } },
            { key: 'mercy', label: 'Let it go', hint: `${He(b)} will never know ${he(b)} was spared. You will.`, w: 0.3, run: (c2) => { P!.vendetta = undefined; P!.rep.honour = Math.min(100, P!.rep.honour + 4); close(c2, t, 'mercy', 'You let it go.'); return tell(c2, 'mercy', MERCY); } },
          ],
        };
      }
      // reckoning, with the other one alive
      if (s && !s.done) return undefined;
      const how = came(w, s, a, b);
      if (how === 'out') return {
        stamp: 'THE LEDGER', art: 'paper', me: true, ...over(CAME_OUT, 'cameout'),
        opts: [
          { key: 'own', label: 'Own it', hint: 'Say it was yours. It costs, and the family remembers you said it.', w: 1, run: (c2) => { P!.rep.menace = Math.min(100, P!.rep.menace + 4); P!.rep.honour = Math.max(-100, P!.rep.honour - 2); close(c2, t, 'exposed', 'It came out.'); return tell(c2, 'owned', OWNED); } },
          { key: 'lie', label: 'Say nothing', hint: 'Let them wonder.', w: 2, run: (c2) => { addHeat(P!, 4); close(c2, t, 'exposed', 'It came out.'); return tell(c2, 'denied', DENIED); } },
        ],
      };
      return {
        stamp: 'THE LEDGER', art: 'telephone', me: true, ...over(how === 'ruined' ? RUINED : how === 'missed' ? MISSED : CAME_TO_NOTHING, how),
        opts: [
          { key: 'again', label: how === 'ruined' ? 'Go on with it' : 'Begin again', hint: `Slower, and ${he(b)} will be watching.`, w: 1, run: (c2) => { t.vars.leads = 0; t.vars.loops = 0; t.vars.wary = 1; t.vars.scheme = -1; t.vars.last = 'again'; go(c2, t, 'patience', [60, 120]); return tell(c2, 'again', BEGIN_AGAIN); } },
          { key: 'stop', label: how === 'ruined' ? 'Leave it at that' : 'Put it down', hint: how === 'nothing' ? 'It is a long time to have carried it.' : `${He(b)} will not, and ${he(b)} knows where you live.`, w: 1, run: (c2) => { P!.vendetta = undefined; close(c2, t, 'abandoned', 'You put it down.'); return how === 'nothing' ? tell(c2, 'quietly', PUT_DOWN_QUIETLY) : tell(c2, 'down', PUT_DOWN); } },
        ],
      };
    }

    // ------------------------------------------------ somebody else's, against the player or his own
    if (b && isMe(c, b) && P && (t.stage === 'patience' || t.stage === 'ledger')) {
      const guard = price(w, 600), pres = skill(P, 'presence'), [title, seen] = vary(t, t.vars.seen ? 'again' : 'seen', t.vars.seen ? NOTICED_AGAIN : NOTICED);
      const then = (c2: Ctx, wait: [number, number]) => { t.vars.seen = 1; go(c2, t, 'day', wait); };
      return {
        stamp: 'A WARNING', art: 'street', me: true, title: title(q), text: seen(q),
        opts: [
          { key: 'guard', label: `Pay for a man to be near you (${money(guard)})`, hint: 'It makes a plan harder. It does not stop one.', w: 2, off: P.wealth < guard, req: P.wealth < guard ? money(guard) : undefined, run: (c2) => { P.wealth -= guard; t.vars.guarded = 1; heatBy(t, -10); then(c2, [40, 90]); return tell(c2, 'guard', GUARDED); } },
          { key: 'face', label: `Go and see ${q.A}`, hint: `Presence ${pres}. It might end it. It also tells ${him(a)} what you know.`, w: 1, facts: { odds: pct(0.35 + (pres - 8) * 0.04), basis: `Presence ${pres}`, good: `${he(a)} hears that you know, and thinks again`, bad: `${he(a)} hears that you are afraid` },
            run: (c2) => { if (dice(c2, pct(0.35 + (skill(P, 'presence') - 8) * 0.04)) && !has(a, 'vindictive')) { reconcile(c2, P, a, 'in the open'); close(c2, t, 'settled', `You went to ${him(a)}.`); return tell(c2, 'faced', FACED); } then(c2, [30, 70]); heatBy(t, 8); return tell(c2, 'badly', FACED_BADLY); } },
          { key: 'first', label: `Get to ${q.A} first`, hint: 'A scheme of your own. A short road to a long war.', w: 0.5, run: (c2) => { startScheme(c2, 'murder', P, a, 'self-defence', { noRecruit: true }); then(c2, [30, 70]); return tell(c2, 'first', FIRST); } },
          { key: 'ignore', label: 'Do nothing', hint: 'You may be wrong. You aren\'t.', w: 1, run: (c2) => { then(c2, [30, 70]); return tell(c2, 'ignored', IGNORED); } },
        ],
      };
    }
    if (a.houseId === P?.houseId && t.stage === 'ledger' && b) {
      const [title, sworn] = vary(t, 'sworn', SWORN), pres = skill(P!, 'presence');
      return {
        stamp: 'THE FAMILY', art: 'church', me: true, title: title(q), text: sworn(q),
        opts: [
          { key: 'stand', label: `Tell ${q.A} you will stand with ${him(a)}`, hint: `${He(a)} will remember it. So will ${q.B}.`, w: 1, run: (c2) => { esteem(c2.w, a, P!, 'stood_with_him', 12); remember(c2.w, b.id, P!.id, { kind: 'slight', act: 'took_the_others_side', w: 6 }); t.vars.joined = 1; go(c2, t, 'patience', [50, 100]); return tell(c2, 'stand', STOOD_BY); } },
          { key: 'talk', label: `Talk ${him(a)} out of it`, hint: `Presence ${pres}. Some people can't be talked out of the soup they're in.`, w: 2, facts: { odds: pct(0.35 + (pres - 8) * 0.04), basis: `Presence ${pres}`, good: `${he(a)} puts it down`, bad: `${he(a)} thinks you left ${him(a)} on ${his(a)} own` },
            run: (c2) => { if (dice(c2, pct(0.35 + (skill(P!, 'presence') - 8) * 0.04))) { a.vendetta = undefined; close(c2, t, 'talked down', `You talked ${him(a)} out of it.`); return tell(c2, 'talked', TALKED_DOWN); } slight(c2.w, a, P!, 'would_not_stand', 6); go(c2, t, 'patience', [50, 100]); return tell(c2, 'nottalked', NOT_TALKED); } },
          { key: 'stay', label: 'Say nothing', hint: `It is ${a.sex === 'm' ? 'his' : 'hers'} to carry, and it is heavy.`, w: 2, run: (c2) => { go(c2, t, 'patience', [50, 100]); return tell(c2, 'stay', STAYED_OUT); } },
        ],
      };
    }

    // ------------------------------------------------ the rest: the club hears how it goes
    const mk = (key: string, label: string, wt: number, f: (c2: Ctx) => string, next: string, wait: [number, number]): TOpt => ({ key, label, w: wt, run: (c2) => { const out = f(c2); if (!t.done) go(c2, t, next, wait); return out; } });
    if (t.stage === 'ledger') return { stamp: 'THE LEDGER', art: 'church', title: 'The ledger', text: '', opts: [mk('keep', 'The ledger is kept', 1, (c2) => tell(c2, 'kept', KEPT), 'patience', [40, 90])] };
    if (t.stage === 'patience') return { stamp: 'THE LEDGER', art: 'street', title: 'Patience', text: '', opts: [
      mk('watch', 'More watching', 3, (c2) => { bump(t, 'leads', 1); return tell(c2, 'watched', WATCHED); }, 'patience', [40, 80]),
      mk('turn', 'On with it', 2, (c2) => tell(c2, 'turned', TURNED_TO_IT), 'allies', [30, 60]),
    ] };
    if (t.stage === 'allies') return { stamp: 'THE LEDGER', art: 'car', title: 'Hands', text: '', opts: [
      mk('men', 'Men are found', 2, (c2) => { bump(t, 'allies', 1); return tell(c2, 'men', FOUND_MEN); }, 'day', [30, 60]),
      mk('alone', 'Nobody is asked', 1, (c2) => tell(c2, 'byhimself', BY_HIMSELF), 'day', [30, 60]),
    ] };
    if (t.stage === 'day') return { stamp: 'THE LEDGER', art: 'alley', title: 'The day', text: '', opts: [
      mk('strike', 'It begins', plan === 'kill' ? 1.2 : 0.5, (c2) => { if (!b || activeScheme(c2.w, a.id)) return tell(c2, 'putback', PUT_BACK); const sc = startScheme(c2, plan === 'kill' ? 'murder' : 'ruin', a, b, 'the old wrong', { noRecruit: true }); sc.progress = Math.min(70, 20 + num(t, 'leads') * 12 + num(t, 'allies') * 6); t.vars.scheme = sc.id; return plan === 'kill' ? tell(c2, 'moves', MOVES) : tell(c2, 'takes', TAKES_AWAY); }, 'reckoning', [40, 90]),
      mk('wait', 'Another day', 2, (c2) => tell(c2, 'putback', PUT_BACK), 'patience', [50, 100]),
      mk('mercy', 'It is let go', has(a, 'merciful') || has(a, 'forgiving') ? 2 : 0.1, (c2) => { a.vendetta = undefined; close(c2, t, 'mercy'); return tell(c2, 'forgave', FORGAVE); }, 'reckoning', [10, 20]),
    ] };
    // reckoning, narrated
    if (s && !s.done) return undefined;
    return { stamp: 'THE LEDGER', art: 'paper', title: 'Reckoned', text: '', opts: [mk('done', 'It is reckoned', 1, (c2) => {
      close(c2, t, !b ? 'avenged' : s?.exposed ? 'exposed' : 'unfinished');
      if (!b) { a.vendetta = undefined; c2.w.metrics.vendettasFulfilled++; news(c2, t, tell(c2, 'deadnews', IS_DEAD_NEWS), 2); return tell(c2, 'dead', IS_DEAD); }
      const how = came(w, s, a, b);
      return how === 'out' ? tell(c2, 'gotout', GOT_OUT) : how === 'ruined' ? tell(c2, 'hadit', HAD_IT) : how === 'missed' ? tell(c2, 'notover', NOT_OVER) : tell(c2, 'neverdone', NEVER_DONE);
    }, 'done', [1, 1])] };
  },
  acts: (c, t) => {
    const a = holder(c, t), b = target(c, t), P = me(c);
    if (!a || !P || isMe(c, a)) return [];
    if (b && isMe(c, b)) return [
      { key: 'meet', label: `Seek out ${first(a)} and settle it`, hint: `Presence ${skill(P, 'presence')}. If it works it ends. If not you have told ${him(a)} you are afraid. 2h.`, hours: 2, run: (c2) => { const q = words(c2, t, a, b); if (dice(c2, pct(0.3 + (skill(P, 'presence') - 8) * 0.04)) && !has(a, 'vindictive')) { reconcile(c2, P, a, 'in the open'); close(c2, t, 'settled', `You went to ${him(a)}.`); return anew(c2, 'ven.peace', MADE_PEACE)(q); } heatBy(t, 8); return anew(c2, 'ven.nopeace', NO_PEACE)(q); } },
    ];
    return [];
  },
};
registerArc(vendetta);
