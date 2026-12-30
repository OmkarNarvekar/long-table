// The ladder. Two stories the player lives through on his way up, each told as a run of scenes rather than a number
// going over a line: the oath (associate to soldier) and the race for a capo's chair (soldier to capo). They sit on
// top of the real rules, the oath's five questions in oath.ts and the seat-filling in outfits.ts, and give the man
// something to do about each one. Above the capos the chair goes by rank and the boss's word (see outfits.ts).
//
// A man can stand on one stage for a long time. So a turn says what has happened since the last one, and the thread keeps what that takes: how it
// went (`flop`, `feat`), whom he asked and what was said (`ev`, `evWho`), and how things stood when he last answered (`was`).
import { wantsChair } from '../crews';
import { dateOf, MONTHS, yearOf } from '../calendar';
import type { Outfit, Person, Thread, World } from '../types';
import { age, has, isAlive, isInside, isJailed, kinWord, loyalty, remember, skill, type Ctx } from '../world';
import { Cap, first, he, him, nm, numberWord, rankWord, He, His, his, theirs } from '../text';
import { capoWant, fillSeat, members, scoreFor, womenRun } from '../outfits';
import { booksShut, madeChecks, OATH_AGE, proved, voucherFor, type MadeCheck } from '../oath';
import { booksOpen } from '../family';
import { startScheme } from '../schemes';
import { endWord, wordOn } from '../talk/word';
import { addHeat } from '../law';
import { bond, esteem, owes, price, slight } from '../scenekit';
import { anew } from '../again';
import { bump, close, go, isMe, live, me, num, openThread, per, registerArc, vary, type Arc, type Beat, type TOpt } from './kit';

const pct = (x: number) => Math.round(Math.max(0.12, Math.min(0.92, x)) * 100);
const dice = (c: Ctx, p: number) => c.rng.chance(p / 100);
const money = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`;
const outfitOf = (w: World, t: Thread): Outfit | undefined => (t.outfit !== undefined ? w.outfits[t.outfit] : undefined);

// ---------------------------------------------------------------- how a turn is told (the open place and the courting use it too)

type Maybe<T> = T | false | '' | undefined;
/** The number of one that is true today, and that he hasn't lately been told. A line is known by its place, so that it's the same line when a name or a sum in it has changed. */
const fresh = (c: Ctx, key: string, all: readonly unknown[]): number => { const open = all.flatMap((x, i) => (x ? [String(i)] : [])); return open.length ? Number(open.length > 1 ? anew(c, key, open) : open[0]) : -1; };
/** What comes of an answer: said once. */
export const ending = (c: Ctx, key: string, all: readonly Maybe<string>[]): string => all[fresh(c, key, all)] || '';
/** What a turn says. It is chosen when the turn is first put together and kept until it has been answered, because a turn is built more than once. */
export function one<T>(c: Ctx, t: Thread, slot: string, all: readonly Maybe<T>[]): T | undefined {
  const k = `_${slot}`;
  if (!all[num(t, k, -1)]) t.vars[k] = fresh(c, `${t.kind}.${t.stage}.${slot}`, all);
  return all[num(t, k)] || undefined;
}
/** The people that a letter names are the same ones until it has been answered, however the month has changed the order they stand in. */
export function same(c: Ctx, t: Thread, slot: string, now: () => Person[]): Person[] {
  const k = `_${slot}`;
  if (t.vars.desk !== t.stage || t.vars[k] === undefined) t.vars[k] = now().map((q) => q.id).join(',');
  return String(t.vars[k]).split(',').filter(Boolean).map((id) => per(c.w, Number(id))).filter((q): q is Person => !!q);
}
/** The answers of a turn. Once one of them has been given, the next turn is free to say something else. */
export const answers = (t: Thread, opts: TOpt[]): TOpt[] => opts.map((x) => ({ ...x, run: (c) => { for (const k of Object.keys(t.vars)) if (k[0] === '_') delete t.vars[k]; return x.run(c); } }));

/** A sentence that begins with "your father" begins with a capital. */
const caps = (s: string) => s.replace(/(^|[.!?] "?)([a-z])/g, (_m, a: string, b: string) => a + b.toUpperCase());
/** What the player would call them: "your father", "your uncle Sal", and anybody else by the whole name. `brief`: once that has been said. */
export const called = (w: World, q: Person, brief = false): string => { const k = kinWord(w, w.people[w.player.charId], q); return k === 'father' || k === 'mother' ? `your ${k}` : brief ? first(q) : k ? `your ${k} ${first(q)}` : nm(q); };
/** A line about one person, with {M} for the name, {m} for the short of it, and {he} {him} {his} {theirs} {self}. */
export const put = (w: World, q: Person, s: string): string => {
  const g: Record<string, string> = { M: called(w, q), m: called(w, q, true), he: he(q), him: him(q), his: his(q), He: He(q), His: His(q), theirs: theirs(q), self: q.sex === 'm' ? 'himself' : 'herself' };
  return caps(s.replace(/\{(\w+)\}/g, (all, x: string) => g[x] ?? all));
};
/** The one in the chair is an old man only when he's a man and old. */
const old = (w: World, b: Person) => (b.sex === 'm' && age(w, b) >= 50 ? 'the old man' : 'the boss');
const month = (day: number) => MONTHS[dateOf(day).m];
const list = (xs: string[]) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}` : xs[0] ?? '');
/** The title, and what it says. */
type Told = [string, string];

// ---------------------------------------------------------------- the oath

/** The made man who has his eye on the player: the one he started with, else the man who would put his name up. */
function elder(c: Ctx, t: Thread, o: Outfit, p: Person): Person | undefined {
  const x = per(c.w, t.c);
  if (x && isAlive(x) && x.outfitId === o.id && x.rank !== 'associate' && x.rank !== 'none' && x.id !== p.id) return x;
  return voucherFor(c.w, o, p);
}
const afterDeed = (c: Ctx, t: Thread, p: Person) => go(c, t, proved(p) ? 'sponsor' : 'deed', [30, 70]);

/** The associates who are ahead of this one for the next night the books open, best first. */
function aheadOf(c: Ctx, o: Outfit, p: Person): Person[] {
  const { w } = c;
  const ready = (q: Person) => madeChecks(w, o, q).every((k) => k.ok || k.key === 'books');
  return members(w, o).filter((q) => q.rank === 'associate' && q.id !== p.id && age(w, q) >= OATH_AGE && q.sex === 'm' && ready(q) && scoreFor(w, o, q) > scoreFor(w, o, p)).sort((a, b) => scoreFor(w, o, b) - scoreFor(w, o, a));
}
/** The nights are held for the outfit's own people, for men, and for nobody who came in from outside not long ago. Anybody else is made on the boss's own word, or not at all. */
const barred = (w: World, o: Outfit, p: Person) => ((p.noMakeUntil ?? 0) > w.day ? 'outsider' : o.kind === 'family' && p.heritage !== o.heritage ? 'blood' : p.sex === 'f' && !womenRun(w, o) ? 'woman' : undefined);
const passes = (checks: MadeCheck[], key: MadeCheck['key']) => checks.some((k) => k.key === key && k.ok);

const NOTICED: Told[] = [
  ['{m} has said your name', '{M} was heard saying your name on the club steps, between a cigar and a cough. Nobody who heard it will repeat it, and by supper the baker had congratulated you. {m} is made, and the men round {him} stop talking when {he} starts.'],
  ['Somebody who turns up', 'You weren\'t meant to hear it, so naturally it was meant. {M} told a table of made men that you were "somebody who turns up". There\'s worse to be said of anybody in your position, and not a lot better.'],
  ['"Please"', '{M} sent you out for cigarettes last night and said "please". Two men at the table put down their cards to look at {him}, and then the whole table looked at you. You brought the change back to the penny.'],
  ['A hook by the door', 'There\'s a hook by the door of the club, and since Thursday it\'s been yours. Nobody told you. {M} took down a coat that had hung there for nine years, put it over a chair, and went back to {his} dinner.'],
  ['The coffee came to you first', 'A waiter who has never once looked at you brought your coffee before anybody\'s. You asked him who had told him to. He pointed with his chin at {M}, who had got very interested in the paper.'],
];
const ERRANDS = [
  'You carried the envelope, fetched the car, and stood outside a door in the rain for two hours with water running down your collar. Nobody thanked you. That was the thanks.',
  'You were at {his} door before the paper every day for three weeks. On the fourth Monday {m} came out with a coat of {his} over one arm, and said that the sleeves would be long.',
  'You took {his} shoes to be soled, {his} dog to be clipped and {his} car to be washed, all on one Tuesday, and you brought back the right ones.',
  'You know now how {he} takes {his} coffee, which chair has the bad leg, and when to be out of the room. {m} has stopped telling you to shut the door.',
];
const FIVE = [
  '{m} looked you over the way a man looks at a horse he hasn\'t decided to buy, and pulled a toothpick from {his} vest. "Five things," {he} said. "A name. A deed. Somebody made to say yours. Time served. And the books open, which isn\'t up to either one of us."',
  '{m} cut a sausage into five while you waited. "That\'s a name they know," {he} said, and ate a piece. "That\'s something you did. That\'s one of us to speak for you. That\'s your years." {He} pushed the last piece over to you. "And that\'s the books, and they open when they open."',
  '"Who told you to ask me that?" said {m}. You said that nobody had. {He} thought about it and held up a hand with the fingers spread: a name, a deed, a sponsor, your years, the books. {He} folded them down as {he} went, and what was left was a fist.',
];
const QUIET = [
  'You kept your head down, which is a skill. Some of the older men noticed, and one of them lifted his glass at you across the room, an inch.',
  'You said nothing and did your work. In the third week somebody asked where you\'d been, and you had been there the whole time. It was meant as a compliment.',
  'You swept up, you parked the cars, you went home. An old man who hasn\'t spoken to you in two years asked if it was raining. You told him that it was.',
];

/** A thing done to be talked about. It comes off, and that's what they point to (`what`), or it doesn't, and this is how the next letter about it begins. */
interface Feat { end: string; what: string }
interface Flop { end: string; next: Told }
interface Deed { key: 'collect' | 'message' | 'heavy'; label: string; hint: string; feats: Feat[]; flops: Flop[] }
const DEEDS: Deed[] = [
  { key: 'collect', label: 'Collect from the men who have been dodging the envelope', hint: 'Presence. Quiet, if it works.', feats: [
    { what: 'the man with the ham', end: 'Three men paid who had sworn they wouldn\'t. By Friday the others had heard, and paid too, and one of them tried to give you a ham. The envelope was fat. Somebody said your name at the table without being asked.' },
    { what: 'the fish shop', end: 'You went into the fish shop, took a number and waited for it to be called. When it was, you said the sum. He wrapped the money in newspaper out of habit, and asked if you wanted the head.' },
    { what: 'your lunch in the tailor\'s window', end: 'The tailor was at lunch whenever anybody called, so you brought yours and sat down in his window with it. You had got as far as the cheese. He paid for all four weeks, and asked you to use the side door.' },
    { what: 'the four who paid by six o\'clock', end: 'Four of them had got together and agreed that none of them would pay. You went to the fourth one first and told him that the other three had. By six o\'clock it was true.' },
  ], flops: [
    { end: 'You asked, and a man laughed in your face in his own shop, under a picture of the Pope. You left without the money. By evening it had gone round. Nobody laughed to your face after that, which was worse.',
      next: ['With the voices', 'The man who laughed at you has been telling it in his shop, with the voices. {M} heard it while {he} was buying soap. You\'ll want another story going round before that one gets to the table.'] },
    { end: 'He took you into the back to show you why he couldn\'t pay: a grandmother in bed, a wet wall, two lame boys. You left your own handkerchief. From the corner you could see the boys playing football.',
      next: ['Four to one', 'The two lame boys won their game on Saturday, four to one. {M} had money on them. {He} says that a soft heart is a fine thing, and that the table has nowhere to write it down.'] },
    { end: 'The shop was shut, and so was the next one, and in the third a child told you that her father had gone to Canada. You could see his shoes under the curtain. You couldn\'t think what to say to a child.',
      next: ['Back from Canada', 'The man who had gone to Canada has been seen at the barber\'s. {M} asked him how he\'d found it. Cold, he said. You\'ll have to do something that gets talked about more than that trip has.'] },
    { end: 'He paid you. It was all there, in an envelope, and you thanked him, and you were halfway home before you looked: cut paper, with a dollar on the top.',
      next: ['Cut paper', '{M} has kept the envelope of cut paper, and shows it to people. The dollar was a real one, {he} says. You\'ll have to give {him} something better to show.'] },
  ] },
  { key: 'message', label: 'Carry a message across the river and bring back an answer', hint: 'Cunning and discretion. A message nobody may read.', feats: [
    { what: 'the answer that you brought back across the river', end: 'You said the words as you were given them and not one more, and carried the answer back in your head like a hot dish. It was the right answer. The man who sent you said only that he would remember, and he lit your cigarette.' },
    { what: 'the parrot', end: 'They kept you four hours in a room with a parrot, to see if you\'d tell it. You told it nothing. The man that you\'d come for was behind the door the whole time, and he sent back a yes.' },
    { what: 'the cake on the bridge', end: 'The police stopped the car on the bridge and asked what you were carrying. A cake, you said, and there was one. The message went over in your head and the answer came back the same way, and {m} had the cake.' },
    { what: 'the nine words', end: 'You were given nine words and you said nine words. The man over there counted them on the tablecloth with a matchstick. He gave you six to take back, and they were good ones.' },
  ], flops: [
    { end: 'The man at the other end read you well, or the message badly. You came back with half an answer and a look. It will be said that you talk too much, or too little. Either way it will be said, over lunch.',
      next: ['The other half of the answer', 'There were two halves to that answer, and the other one has turned up by itself, on a postcard. {M} has it in {his} pocket. If you can\'t be the one who carries things, {he} would like to know what you can be.'] },
    { end: 'You got the name of the street right and the name of the man wrong, and gave the message to his brother-in-law. They don\'t speak. They do now.',
      next: ['Regards from two brothers-in-law', 'Two brothers-in-law across the river are on terms again after six years, thanks to you, and they both send their regards. {M} read you the card. The table had been hoping for something else.'] },
    { end: 'You had it word for word as far as the bridge. On the other side you said "Thursday" where you\'d been given "Tuesday", and eleven men stood on a pier in the rain on the wrong night.',
      next: ['Eleven colds', 'Eleven men have colds. They stood on a pier because of you, and {M} has been round to see every one of them. They\'d all like to hear of something that you did right, and so would {he}.'] },
    { end: 'The answer was no, and you knew it before you\'d sat down, and you stayed and argued. They let you finish. Then one of them held your coat for you, the way they do for people they don\'t expect to see again.',
      next: ['Very like', 'Across the river they do an impression of you arguing. {M} has seen it, and says that it\'s cruel, and that it\'s very like. You need something going round that\'s your own work, and soon.'] },
  ] },
  { key: 'heavy', label: 'Be the one who goes in when it has to be loud', hint: 'Nerve. It will be talked about, and the law may talk about it too, with a notebook.', feats: [
    { what: 'the man with the stick', end: 'It was loud, and then it was quiet. The man will walk with a stick and tell everybody he fell off a ladder. Nobody had to be told who was sent.' },
    { what: 'the man behind the wardrobe', end: 'You put the door in, and then the wardrobe, and he was behind the wardrobe. The whole landing came out in its nightclothes to listen. Nobody saw a thing, and every one of them can tell you what you had on.' },
    { what: 'the dog and the liver', end: 'He had a dog, a big one, and you had brought half a pound of liver. After that there were three of you, and one was eating. He\'ll have his arm in a sling for six weeks. The dog walked you to the corner.' },
    { what: 'the night with the chair', end: 'There were supposed to be two of them and there were five. You put the lights out and went to work with a chair. When they came on again, two of the five were hitting each other.' },
  ], flops: [
    { end: 'It went badly. He was bigger than the file said, and there was a brother in the next room eating a sandwich. You got out. That is all that can be said for it.',
      next: ['The brother with the sandwich', 'The brother with the sandwich has been asking for you by name. He hasn\'t laughed so much since his wedding, he says, and he\'d like to buy you one. {M} wants there to be a different story about you by Sunday.'] },
    { end: 'You kicked in the right door on the wrong floor. The man who lives there plays the cello. He was very nice about it, and he is sending a bill for the hinges.',
      next: ['Two hinges', 'The cellist sent {M} his bill for two hinges, and with it a ticket for a concert. {M} went. It was long. {He} says that you\'re to count the floors next time, and that there had better be a next time.'] },
    { end: 'It was loud, all right. You put your foot through the stairs on the way up and stuck there, and he came out in his vest and helped you, and then he saw what was in your hand.',
      next: ['Up to the knee', 'You\'ve stopped limping. The stairs have been mended and the man has moved, and {M} has had to explain to four people what you were doing in there up to the knee. {He}\'d like something easier to explain.'] },
    { end: 'You got in and you got him by the shirt, and then his mother came out of the kitchen with a skillet. You don\'t hit somebody\'s mother. She had no rule about it from the other side.',
      next: ['The skillet', 'The lump has gone down. {M} asked after it every day for a week, and so did the baker, and so did a woman you\'ve never met. All of them know about the skillet. The table would like to hear about something else.'] },
  ] },
];
const POINT: Told[] = [
  ['Something to point to', '{M} puts it plain. Nobody gets made for being liked. When your name comes up at the table, somebody has to say what you did, and it has to be a fact and not a story. "What you\'d do is no good to me," {he} says. "What did you do?"'],
  ['Nothing wrong with you', 'There\'s nothing wrong with you, {M} says, except that nobody can point to anything. You have to do a thing that the men can put a name to. {He} won\'t say what. {He} says that {he}\'ll hear of it, {he} always does.'],
  ['They went round the table', 'They went round the table on Sunday saying what each of the new ones had done. One had driven a truck into a river, on purpose. One had bitten a policeman. Then they got to you, {M} says, and somebody asked for the bread.'],
  ['The worst night you\'ve had', '{M} asked you to tell {him} about the worst night you\'d had in this line of work. You told {him} about the rain. {He} waited to see if there was more, and then explained to you, kindly, what {he}\'d been asking.'],
  ['As far as your shoes', 'There\'s a story for every man at the table, {M} says, and some of them are even true. There isn\'t one about you. {He} tried to make one up on the way over, to be helpful, and got as far as your shoes.'],
];
/** They thought him a man to be careful of, and that was enough to go on. It has worn off. */
const FADED: Told[] = [
  ['Asked for a match', 'People used to cross the street when you came down it. This month a man asked you for a match. {M} says that being frightening doesn\'t keep, and that what the table wants is something with a date on it.'],
  ['Since when?', 'Somebody at the table said that you were one to be careful of, and somebody else said, "Since when?" {M} tells you that it went very quiet after that, while they thought. You\'ll have to give them an answer.'],
];
/** What they can point to, when he comes up. */
const feat = (p: Person, t: Thread) => { const [k, i] = String(t.vars.feat ?? '').split(':'); return DEEDS.find((d) => d.key === k)?.feats[Number(i)]?.what
  ?? (p.kills >= 1 ? 'a night that nobody describes' : (p.scores ?? 0) >= 3 ? 'three jobs pulled clean' : has(p, 'didtime') ? 'the time you did with your mouth shut' : has(p, 'hero') ? 'what you did in the war' : undefined); };

// whose name? What it's like to have nobody, to have somebody already, and to have asked, helped or waited since the last time
const NOBODY: Told[] = [
  ['Whose name?', 'Nobody makes himself. A made man has to stand up at the table and put his name next to yours, and if you turn out a fool, his name goes down with you. {M} knows you best. Nobody has told you to ask. Nobody has told you not to.'],
  ['A mouth', 'Somebody has to say it for you. He stands up, he says your name, and from that night whatever you do, he did. It makes a man think. {M} has been seen looking at you, thinking.'],
  ['It\'s been tried', 'You can\'t put up your own name. It\'s been tried, and they still tell it at weddings. It has to come from somebody who is made, and he\'ll be the one paying if you\'re a mistake. {M} says so, and looks at {his} nails.'],
  ['Pepper', '{M} explained it to you with what there was on the table. The salt was you. The pepper was the man who speaks for you, and when the salt went over, so did the pepper. Then {he} had to throw some over {his} shoulder.'],
];
const HAVE: Told[] = [
  ['{m} will say it', '{M} will say your name when the night comes. {He} told you so in the middle of something else, while {he} was looking for {his} glasses. You can leave it at that. Or you can ask somebody whose name weighs more, and owe for it.'],
  ['"When", and not "if"', '{M} has as good as put your name up already: {he} says "when" about it, and not "if". It would do. But nobody has been asked properly, with your hat off, and there are those at the table who like to be asked.'],
  ['It turns out that you have somebody', 'It turns out that you have somebody. {M} told the table that if nobody else spoke up for you {he} would, and they\'d all have to sit there and listen to {him} do it. {He} isn\'t a speaker.'],
];
const REFUSED: Told[] = [
  ['Two doors', '{M} said no, and since then {he} has held two doors for you. You\'ve been told not to read anything into doors. There\'s still nobody standing next to your name.'],
  ['It\'s known what {he} said', 'It\'s known that you asked {M}, and it\'s known what {he} said. A few people have been kind to you about it. But there are others at the table, and you\'ve counted them.'],
  ['Passing the bread', 'The table has had its fun with you. For two weeks, anybody who wanted the bread asked {M} to put in a word. It has worn off now, and you still need a name beside yours.'],
  ['"Too early"', '"Too early," {M} told somebody, who told the whole of the club. Too early isn\'t never. It\'s later now, and you\'ve been keeping out of {his} way.'],
];
const SERVED: Told[] = [
  ['The good chair', '{M} hasn\'t mentioned what you did for {him}. {He} has started to push the good chair out with {his} foot when you come in. If you\'re going to ask, ask while {he} remembers why.'],
  ['What do you want for it?', 'You did {M} a good turn, and it has got about, and not from you. Two people have asked what you want for it. You still haven\'t got a name next to yours, so it isn\'t much of a secret.'],
  ['An inch gone', '{M} sent you a bottle with no card on it. It\'s the kind that {he} drinks {self}, and there was an inch gone. You know what it was for. Nobody has put your name up yet.'],
  ['{m} tells it well', 'You told nobody what you did for {M}. {He} did. {He} told it at the table, and told it well, and left out what it cost you. After that somebody asked whose man you were, and nobody knew.'],
];
const WAITED: Told[] = [
  ['Nobody came', 'You\'ve waited, and nobody came. {M} passes you every day and has never once looked like a man with something to say. It may be that they\'re waiting for you.'],
  ['Everybody sitting there', 'Nobody came. It turns out that the old men don\'t offer. If a man offers you his name it sounds like he wants something for it, so you\'ve all been sitting there.'],
  ['What time is it?', 'You let them come to you. In all this time one has, and it was {M}, and {he} wanted to know what time it was.'],
  ['Somebody came', 'You waited for somebody to come to you about it, and somebody did: a boy of nineteen, to ask if you\'d put in a word for him. You had to tell him that you were short of one yourself.'],
];
const WARMER = ['{M} has come round to you since: {he} asked what you thought of {his} new coat.', '{M} used to look through you, and lately {he} has been looking at you.', '{M} nods first these days.', '{M} thinks better of you than {he} did, and has said so behind your back.'];
const COOLER = ['{M} has cooled, and you don\'t know what you did.', 'When you\'ve been out for something for {M}, {he} counts the change now.', 'Something has got back to {M}, who used to keep you a seat.'];
const YES = [
  '{M} looked at you a long time and said {he}\'d think about it. Three days later {he} said yes, over a plate of clams. You owe {him} now, and {he} knows to the dollar how much.',
  '{M} asked what you thought would happen to {him} if you turned out to be a mistake. You told {him}. "So you\'ve thought about it," {he} said. {He} put your name up on the Sunday.',
  '"I was wondering when you\'d get here," said {M}, and went on shelling peas. {He} will say your name. {He} also has a roof that wants mending, and you\'ll be up on it on Saturday.',
  '{M} didn\'t answer. {He} took out a pencil and wrote your name on the back of a menu, to see how it looked. Then {he} folded it up, put it away, and paid for your coffee.',
  '{M} made you ask twice, the second time standing up. Then {he} told you about the man who had put {his} own name up, and what {he}\'d had to carry for him, and for how long. You start on Monday.',
];
const NO = [
  '{M} said it wasn\'t the moment, in the voice people use when it is never going to be the moment. The table\'ll hear you asked. Wait a while, and ask {him} another way.',
  '"I\'ve got a name," said {M}, "and I\'m using it." {He} was nice enough about it. {He} walked you to the door, and you heard the table laugh before it had shut.',
  '{M} heard you out, and asked to hear about the thing that you did again. {He} asked how many of them there\'d been. {He} asked how dark it was. By the end it would have been rude to wait for the answer.',
  '{M} said that the last person {he} spoke for had cost {him} money and a good set of luggage. {He} never said no. {He} told you about the luggage for half an hour.',
  '"Ask me when I\'m in a better mood," said {M}, who was winning at the time. The rest of the table took a great interest in their cards.',
];
const SERVICE = [
  'You found out what {M} needed done and did it, and never mentioned it afterwards, not even to the cat. {He} remembers a thing like that. {He} won\'t say so.',
  '{M} had a cellar full of water. You found a man with a pump, paid him, and held the lamp for him until three in the morning. {m} came down in {his} slippers, looked at the floor, and went up again.',
  '{M} had been trying for a year to get a sideboard out of a second-floor window. It\'s out. It\'s even in one piece. You bought the rope.',
  'It was a small thing, and it took you four evenings and some money: a letter that {M} had posted and wished {he} hadn\'t. You got it back before it was opened. {He} burned it in the sink and gave you a look.',
];
const LET = [
  'You did nothing. That was a decision, and somebody at the table noticed it was one.',
  'You didn\'t ask. You went on turning up with clean hands and your mouth shut, and let them look.',
  'You decided that they know where you are. They do. You\'re by the door.',
  'You let it be known that you were in no hurry. "That\'s lucky," somebody said.',
];

// the wait. What there is to tell is whatever is different from the last time: first what has happened to other people, then to him, and when nothing has, what waiting is like
const UP: Told[] = [
  ['The time it takes', '{M} has said your name at the table, and it\'s still lying there. Nobody has picked it up, and nobody has thrown it out.'],
  ['It\'s been said', 'It\'s been said, and you weren\'t in the room. {M} came out and lit a cigarette and told you that it had gone all right. {He} didn\'t say what all right was.'],
];
const SOFT: Told[] = [
  ['Seen not minding', '{M} will say your name when there\'s a night for it. Until then there\'s nothing to do but be seen not minding.'],
  ['The time it takes', 'You\'ve done what there was to do, and now it\'s with them. {M} will speak up for you. {He} told you so, and told you not to ask {him} what day.'],
];
const CHAIR: Told[] = [
  ['Somebody new to wait for', 'You\'ve got somebody new to wait for. {M} has the chair, and whatever the last one thought of you doesn\'t count.'],
  ['On the list, in pencil', '{M} sits in the chair now and is going through the list. There is a list. It\'s in a kitchen drawer, and you\'re said to be on it, in pencil.'],
  ['{m} asked who you were', 'There\'s a new hand on everything since {M} took the chair. {He} asked who you were. Three people told {him}, and two of them got it right.'],
];
const BURIED: Told[] = [
  ['{m} took it along', '{M}, who had put your name up, is dead, and took it with {him}.'],
  ['Counting at the lunch', 'They buried {M}, who had put your name up. At the lunch afterwards you counted who was left that might.'],
];
const TAKEN: Told[] = [
  ['Your name is inside', '{M} has gone inside with your name in {his} pocket. They took down what was in the pocket and gave {him} a receipt.'],
  ['{m} writes', '{M} writes from inside that {he} hasn\'t forgotten you. {He} has spelled your name wrong.'],
];
const GOTIT = (w: World, o: Outfit, when: string): Maybe<Told>[] => [
  ['There was a cake', `{M} got the oath in ${when}. You heard it from the baker, who had done the cake.`],
  ['You watched the cars', `They made {M} in ${when}. You were given the cars to watch. It took two hours, and you could hear the chairs.`],
  o.kind === 'family' && ['Somebody else\'s suit', '{M} came by in a new suit to tell you {self} that it was done. It was decent of {him}. {He} kept {his} right hand in {his} pocket until you asked to see it.'],
  ['{m} holds the door', 'You and {M} had been waiting at the same door. {He}\'s on the inside of it now, and {he} holds it for you when you bring the coffee.'],
];
const MOVEUP = (when: string): Told[] => [
  ['Everybody moves up one', `{M} was in front of you, and in ${when} they buried {him}. You carried a corner. Everybody has moved up one.`],
  ['One chair fewer by the door', '{M} is dead, and they\'ve taken {his} chair from beside the door. Yours looks worse without it.'],
];
const SPARE: Told[] = [
  ['{m}\'s turn', '{M} was in front of you until the law came for {him}. {His} turn has gone with {him}, and nobody has said who gets it.'],
  ['A turn that nobody is using', 'They\'ve got {M} inside, and {his} turn is going spare. You\'ve been careful not to look at it.'],
];
const PASSED: Told[] = [
  ['{m} goes first', '{M} has gone past you. {He} did it without running, and nodded as {he} went.'],
  ['Before they say you', 'When they count who\'s next they\'ve begun to say {M} before they say you.'],
  ['Are you being served?', 'You looked up and there was somebody in front of you. It\'s {M}. {He} asked if you were being served.'],
];
const FRONT: Told[] = [
  ['Nobody in front', 'Nobody who is ready stands in front of you any more. You keep turning round to make sure that you\'ve counted right.'],
  ['The front of the queue', 'You\'re at the front of the queue now. It\'s colder than you\'d thought. It\'s where the door is.'],
];
const KNOWN: Told[] = [
  ['The street has your name', 'The street has got hold of your name. A woman you\'ve never met used it on Tuesday to frighten her children in from the yard.'],
  ['By name', 'A man in the post office let you go before him and asked after your health, by name. You had only come for a stamp.'],
  ['They do your walk', 'They\'ve stopped asking who you are when your name comes up. One of them does your walk.'],
];
const SERVEDTIME: Told[] = [
  ['Time served', 'Your years are up. Nobody marked the day but you. You had the fish.'],
  ['Longer than the linoleum', 'You\'ve served your time. {M} says that you\'ve outlasted two barmen and the linoleum.'],
];
const TURNED: Told[] = [
  ['{m} will do it', '{M} has come round. {He} told the table that you\'d do, in front of people who are going to remember it.'],
  ['{m} has been practising', '{M} would speak for you now. {He} has been heard practising.'],
];
const OPENED: Told[] = [
  ['The books are open', 'They\'ve opened the books again. You could tell from the tailor, who has taken on a boy.'],
  ['Three haircuts', 'The books are open again. Nobody announced it. Three men got haircuts on the same morning.'],
];
const BLOOD: Told[] = [
  ['Nobody has mentioned it', 'There\'s been a funeral since they last spoke of you, and the table knows who arranged it. Nobody has mentioned it. {M} asked if you were sleeping.'],
  ['Room at the bar', 'They know what you did, since the last time, and there\'s more room next to you at the bar. {M} came and stood in it.'],
];
const WORK = (n: number): Told[] => [
  ['Work', `You've pulled ${numberWord(n)} ${n === 1 ? 'job' : 'jobs'} since they last spoke of it, and nothing went wrong that was worth telling. They'd have liked a story. They got envelopes.`],
  [`${Cap(numberWord(n))} more`, `${Cap(numberWord(n))} more since the last time, and clean. {M} has given up asking how it went, and asks what you had for dinner.`],
];
/** What the last half year was like, when nothing has happened in it that anybody would tell: what he did about it, and the rest of the time. */
const AFTER: Record<string, Told[]> = {
  useful: [
    ['{m} has your name right', '{M} has used you twice since, and both times {he} got your name right.'],
    ['The dog has decided', 'You\'ve run so many errands to {M}\'s house that the dog has stopped barking at you. It\'s the only one there that has made up its mind.'],
    ['Useful', 'You\'ve made yourself useful to {M}, and it\'s been noticed, and the trouble with useful is that they\'d like to keep you at it.'],
    ['What {he} has for breakfast', 'You know what {M} has for breakfast now, and when, and who isn\'t to be told. You don\'t know what {he} thinks of you.'],
  ],
  press: [
    ['"Hm"', '{M} says that {he} did bring it up, and that the answer was "Hm". {He} has done it for you three ways, and you still don\'t know which "Hm" it was.'],
    ['{m}\'s back', '{M} sees you coming these days, and starts to talk about {his} back before you\'ve sat down.'],
    ['The long way home', 'You\'ve noticed that {M} goes home the long way now, which doesn\'t go past you.'],
  ],
  ride: [
    ['Nothing, and a good deal of it', 'Nothing has happened since the last time, and a good deal of it.'],
    ['The door', 'You\'ve stopped looking up when the door opens.'],
    ['Twice mended', 'You\'ve worked and you\'ve waited, and the lamp over your chair has been mended twice.'],
  ],
};
const HALFYEAR = (c: Ctx, t: Thread, p: Person): Maybe<Told>[] => {
  const { w } = c, at = num(t, 'at', w.day), years = (d: number) => Math.floor((d - p.born) / 365);
  return [
    ['Still waiting', 'You carried in the coffee again, and nobody looked up.'],
    w.day - at >= 150 && ['A long half year', 'It\'s been half a year since anybody mentioned it, and you\'ve counted.'],
    isAlive(per(w, p.mother)) && ['Nobody has said no', 'Your mother has stopped asking.'],
    ['Somebody has bought a suit', 'A man you came up with has bought a suit for it, and hasn\'t been asked either.'],
    years(w.day) > years(at) && ['Another birthday', 'You had a birthday. Two of them remembered, and one of them owed you money.'],
    ['The lights were off', 'You drove past the restaurant where they do it. The lights were off.'],
    ['In the middle of a sentence', 'They sent you out for cigars in the middle of a sentence, and you walked slowly, and it was over when you got back.'],
    ['They had a dinner on Tuesday', 'There was a dinner on Tuesday, and you parked the cars.'],
    ['The same chair by the door', `Somebody's boy asked you what you were waiting for. You told him the ${yearOf(w.day) < 1950 ? 'tram' : 'bus'}.`],
  ];
};
/** Whoever it was that said yes when he asked. The outfit can put him with somebody else afterwards (org.ts), and then it's that one's word that counts. */
const agreed = (c: Ctx): Person | undefined => { const t = live(c.w, 'oath')[0], q = t && per(c.w, num(t, 'said', -1)); return isAlive(q) ? q : undefined; };
/** What is still wanted of him, each in its own words, with the number that it goes by. */
const LACK: Record<'name' | 'sponsor' | 'years' | 'none', (c: Ctx, o: Outfit, p: Person, v?: Person) => Maybe<string>[]> = {
  name: (_c, _o, p) => { const st = Math.round(p.standing); return [
    `They know your face, and the name takes them a moment. Your standing is ${st}, and they like to see 18.`,
    `What's short is the name: a standing of ${st}, where 18 will do.`,
    `It's the name that's wanted. They still say "that one". You've a standing of ${st}, and it takes 18.`,
    `Two men at the table call you by somebody else's name. Your standing is ${st}. At 18 they stop doing that.`,
    `Your standing is ${st}. At 18 nobody asks who you are.`,
  ]; },
  sponsor: (c, _o, _p, v) => { const yes = agreed(c), mine = !!v && yes?.id === v.id, moved = !!v && !!yes && !mine; return v ? [
    moved && 'You run with {M} now, so it\'s {m} who\'d have to say your name, and {he} hasn\'t made up {his} mind about you.',
    moved && 'They\'ve put you with {M} since, and a yes from anybody else doesn\'t carry over. {He} hasn\'t said a word either way.',
    mine && '{M} has your name in {his} pocket, and has left it there. {He} isn\'t as sure of you as {he} was.',
    mine && '{M} said that {he}\'d do it, and that was when {he} liked you better.',
    !mine && !moved && 'It\'s {M} who\'d have to say your name, and {he} hasn\'t made up {his} mind about you.',
    !mine && !moved && 'It would be {M} who spoke for you, and when you come in {he} counts the spoons.',
    'Somebody has to stand up for you, and {M} would do it for a person that {he} thought more of.',
    '{M} would have to like you better than {he} does. You\'ve tried smiling.',
  ].map((x) => x && put(c.w, v, x)) : ['There isn\'t a made man left who\'d put your name up.', 'Everybody who could have spoken for you is dead, or gone.']; },
  years: (c, o, p) => { const n = age(c.w, p), left = Math.max(1, monthsLeft(c.w, p)), m = left > 20 ? left > 24 ? 'more than two years' : 'nearly two years' : `${numberWord(left)} ${left === 1 ? 'month' : 'months'}`; void o; return n < OATH_AGE ? [
    `You're ${numberWord(n)}, and they don't do it under twenty-one.`,
    `You're ${numberWord(n)}. They did it once for somebody under twenty-one, and he asked if his mother could come.`,
    `Nobody is made under twenty-one, and you're ${numberWord(n)}. You've been told that you'll miss it.`,
  ] : [
    `Your years aren't up: ${m} to go.`,
    `${left > 20 ? `${Cap(m)} more` : `Another ${m}`}, and you'll have served your time. People get longer for bicycles.`,
    `They want their years out of you, and you're ${m} short.`,
    `They count from the day that you came in, and there ${left === 1 || left > 20 ? 'is' : 'are'} ${m} still to run.`,
  ]; },
  none: (c, _o, p) => { const t = live(c.w, 'oath')[0], what = t && feat(p, t); return [
    'You have the name, the deed, the sponsor and the years.',
    'Of the five things, the four that are yours are done.',
    'There\'s nothing left on the list that you can do anything about.',
    what && `They know you, they can point to ${what}, and you've somebody to speak for you. You've even been there long enough.`,
    'Everything that they could ask of you, they\'ve got.',
  ]; },
};
/** The months that he still has to serve (oath.ts has the rule). */
function monthsLeft(w: World, p: Person): number { const need = p.kills >= 1 || has(p, 'hero') ? 2 : 3; return p.joined === undefined ? 0 : Math.ceil((need * 365 - (w.day - p.joined)) / 30.4); }
const BAR: Record<'outsider' | 'blood' | 'woman', (year: number) => string[]> = {
  outsider: (y) => [`And you came in from outside. The old men won't hear of it before ${y}.`, `None of which helps before ${y}: they give somebody from outside that long to turn out to be a policeman.`, `The trouble is where you came from. They've said ${y}, and they don't say it as a promise.`],
  blood: () => ['But they make their own here, and your people got off another boat. It would take the boss\'s own word.', 'When they count who\'s next they don\'t count you. Your name ends in the wrong letter. It\'s been got round once or twice, by the boss, on a good day.', 'Nobody has said that it\'s your people. They\'ve said that it\'s complicated. The boss could make it simple, and nobody else.'],
  woman: () => ['But when they count who\'s next they don\'t count women. Nobody has told you so. They looked at their shoes. It would take the boss\'s own word.', 'You\'d have been made by now if you\'d been your own brother. The boss could do it, on a word, and would have to be asked.', 'There\'s no rule against a woman. There\'s been no need for one, they say, and they\'d like it to stay that way. Only the boss can say different.'],
};
/** The books, and the night. A family keeps them. Nobody else does. */
function books(c: Ctx, o: Outfit, b: Person): Maybe<string>[] {
  const { w } = c, left = Math.max(1, Math.ceil(((o.booksShut ?? 0) - w.day) / 30.4)), m = left === 1 ? 'a month or so' : `another ${numberWord(left)} months`;
  if (!booksOpen(w, o)) return [
    'The Commission has the books shut, and everybody knows it, and everybody pretends not to.',
    'The books are shut by order of the Commission, which met for three hours and agreed on that and on lunch.',
    'Nobody in the city is making anybody. The Commission says so.',
  ];
  if (booksShut(w, o)) return [
    'The books were opened not long ago and are shut again, like a mouth.',
    `They've had a night, and the books are shut behind it for ${m}.`,
    `The books are shut for ${m}. They say that the carpet has to recover.`,
    `Nobody else goes in for ${m}. The books are shut, and somebody has put a plant on them.`,
  ];
  if (o.kind === 'family') return [
    'The books are open. A night is held when {M} says so, and not before.',
    'The books are open, and all that\'s wanted is an evening when {M} isn\'t tired.',
    'The books are open. {M} looks at the calendar, somebody told you, and turns it over to see the picture.',
    'The books are open, and they could do it on any Thursday. Every Thursday you have a bath.',
    'The books are open. {M} has said "soon", and has also said it about the roof.',
    'The books are open, and the back room has been swept. It\'s been swept before.',
  ].map((x) => put(w, b, x));
  return ['Nobody keeps a calendar for it here. {M} looks up one day and says who.', 'There isn\'t a date for it. {M} does it when {he} remembers.', '{M} does it when {he}\'s in the mood, and nobody has worked out what the mood goes by.'].map((x) => put(w, b, x));
}

/** Whatever has changed since he last answered, the most to be told first. */
function sinceThen(c: Ctx, t: Thread, o: Outfit, p: Person, checks: MadeCheck[], ahead: Person[]): { slot: string; about: Person; lines: Maybe<Told>[] }[] {
  const { w } = c, was = String(t.vars.was ?? '').split('|');
  if (was.length < 8) return [];
  const [oldBoss, oldSp, spIn, shut, kills, scores] = was.slice(0, 6).map(Number), then = was[6].split(',').filter(Boolean).map((id) => per(w, Number(id))).filter((q): q is Person => !!q), lack = was[7].split(',');
  const at = num(t, 'at'), b = per(w, o.boss)!, v = voucherFor(w, o, p), sp = per(w, oldSp), m = elder(c, t, o, p) ?? b;
  const madeOn = (q: Person) => q.path?.find((x) => x.k === 'made' && x.of === o.id && x.d >= at)?.d;
  const out: { slot: string; about: Person | undefined; lines: Maybe<Told>[] }[] = [];
  const add = (when: unknown, slot: string, about: Person | undefined, lines: () => Maybe<Told>[]) => { if (when) out.push({ slot, about, lines: lines() }); };
  add(oldBoss !== b.id, 'boss', b, () => CHAIR);
  add(sp && !isAlive(sp), 'buried', sp, () => BURIED);
  add(sp && isAlive(sp) && !spIn && isJailed(w, sp), 'taken', sp, () => TAKEN);
  const got = then.find((q) => isAlive(q) && madeOn(q) !== undefined);
  add(got, 'got', got, () => GOTIT(w, o, month(madeOn(got!)!)));
  const dead = then.find((q): boolean => q.died !== undefined);
  add(dead, 'dead', dead, () => MOVEUP(month(dead!.died ?? w.day)));
  const gone = then.find((q) => isAlive(q) && isJailed(w, q));
  add(gone, 'gone', gone, () => SPARE);
  add(lack.includes('sponsor') && v && passes(checks, 'sponsor'), 'turned', v, () => TURNED);
  add(lack.includes('name') && passes(checks, 'name'), 'known', m, () => KNOWN);
  add(lack.includes('years') && passes(checks, 'years'), 'served', m, () => SERVEDTIME);
  add(shut && !booksShut(w, o), 'opened', m, () => OPENED);
  const passed = ahead.find((q) => !then.includes(q));
  add(passed && !then.some((q) => ahead.includes(q)), 'passed', passed, () => PASSED);
  add(then.length && !ahead.length && !got && !dead && !gone, 'front', m, () => FRONT);
  add(p.kills > kills, 'blood', m, () => BLOOD);
  const n = (p.scores ?? 0) - scores;
  add(n > 0 && n <= 12, 'work', m, () => WORK(n));
  return out.filter((x): x is { slot: string; about: Person; lines: Maybe<Told>[] } => !!x.about);
}
/** How things stand when he answers, for the next letter to be measured by. */
function standNow(c: Ctx, t: Thread, o: Outfit, p: Person, last: string) {
  const { w } = c, sp = agreed(c);
  t.vars.was = [o.boss ?? -1, sp?.id ?? -1, sp && isJailed(w, sp) ? 1 : 0, booksShut(w, o) ? 1 : 0, p.kills, p.scores ?? 0, aheadOf(c, o, p).filter((q) => !isInside(w, q)).slice(0, 3).map((q) => q.id).join(','), madeChecks(w, o, p).filter((k) => !k.ok).map((k) => k.key).join(',')].join('|');
  t.vars.last = last;
}

function waitLetter(c: Ctx, t: Thread, o: Outfit, p: Person, b: Person): Told {
  const { w } = c, checks = madeChecks(w, o, p), ahead = aheadOf(c, o, p).filter((q) => !isInside(w, q)), v = voucherFor(w, o, p), bar = barred(w, o, p), n = num(t, 'waits');
  const say = (q: Person, x: Told | undefined): Told | undefined => x && [put(w, q, x[0]), put(w, q, x[1])];
  const open: Told[] = [], news = n ? sinceThen(c, t, o, p, checks, ahead).slice(0, 2) : [], up = agreed(c);
  if (!n) {
    if (up?.id === b.id) open.push(say(b, ['The boss has said it', '{M} has said your name {self}, out loud, and nobody at the table could find anything to add.'])!);
    else if (up ?? v) { const y = say((up ?? v)!, one(c, t, 'open', up ? [...UP, ['Between the soup and the fish', `Your name is up. {M} did it between the soup and the fish, and ${called(w, b)} said that ${he(b)}'d heard of you.`] as Told] : passes(checks, 'sponsor') && SOFT || []) as Told | undefined); if (y) open.push(y); }
  } else {
    for (const x of news) { const y = say(x.about, one(c, t, x.slot, x.lines)); if (y) open.push(y); }
    if (!open.length) {
      const last = String(t.vars.last ?? 'ride'), about = last === 'useful' ? b : v ?? b, mine = (AFTER[last] ?? AFTER.ride).map((x) => say(last === 'press' && v?.id === b.id ? b : about, x));
      open.push(one(c, t, 'half', [...(last === 'press' && (!v || v.id === b.id) ? [] : mine), ...HALFYEAR(c, t, p)])!);
    }
  }
  const lack = checks.filter((k) => !k.ok && k.key !== 'books' && k.key !== 'deed').map((k) => k.key as 'name' | 'sponsor' | 'years');
  const want = lack.length ? lack.map((k) => one(c, t, `lack_${k}`, LACK[k](c, o, p, v))) : [one(c, t, 'none', LACK.none(c, o, p))];
  const first2 = ahead.slice(0, 2), names = list(first2.map((q) => called(w, q))), many = first2.length > 1, free = !lack.length && !booksShut(w, o);
  const line = news.some((x) => x.slot === 'passed' || x.slot === 'front') ? '' : !ahead.length ? one(c, t, 'clear', ['Nobody who is ready stands ahead of you.', 'There\'s nobody in front of you who\'s ready.', 'You\'ve looked at the others, and none of them has what it takes yet.', free && 'If they did it tonight it would be you.'])
    : one(c, t, 'ahead', [`${names} ${many ? 'are' : 'is'} ready too, and stand${many ? '' : 's'} ahead of you.`, `If there's a night it goes to ${names} before it goes to you.`, `${names} ${many ? 'have' : 'has'} everything as well, and rate${many ? '' : 's'} above you.`, `The word is that ${names} ${many ? 'go' : 'goes'} first.`, `You aren't the only one: ${names} ${many ? 'have' : 'has'} got everything that it takes, and a better name than yours.`, `Ask anybody who's next and they'll say ${names}.`]);
  const tail = bar ? [one(c, t, 'bar', BAR[bar](yearOf(p.noMakeUntil ?? w.day)))] : [news.some((x) => x.slot === 'opened') ? '' : one(c, t, 'books', books(c, o, b)), line];
  return [open[0]?.[0] ?? (lack.length ? 'The time it takes' : 'Everything but the date'), caps([...open.map((x) => x[1]), ...want, ...tail].filter(Boolean).join(' '))];
}
const ERRAND = (p: Person, w: World): Maybe<string>[] => [
  'You took the long errand, the one nobody wanted, to a town with one road and a dog, and you did it well. {M} said nothing. {He} looked up from {his} coffee when you came in, which {he} doesn\'t do for everyone.',
  isAlive(per(w, p.mother)) && 'A funeral, a Tuesday, and a widow who needed a car and somebody to stand near the door. You were it. {M} didn\'t thank you. {He} asked after your mother, which is the same thing and costs more.',
  '{M}\'s driver was sick for a week and you drove. You learned where {he} goes when {he} doesn\'t say, and who opens the door, and you told nobody. {He} knows you didn\'t.',
  'You stood at a christening that was none of your business and shook forty hands and ate a cannoli the size of a shoe. By the end of it {M} had your name right without being prompted.',
  '{M} wanted a coat collected, a letter posted and a man told no. You had done all three by noon, in that order, and {he} asked who had taught you to do them in that order.',
  'The boiler went at the club, and you knew a man. {M} sat in {his} overcoat and watched the two of you for an hour. When it was warm again {he} took the coat off, and used your first name.',
  'Eleven people were looking for {M}\'s spectacles. You had seen {him} sit on them. You got them mended overnight and put them back where {he}\'d look first.',
];
const RIDE = [
  'The months went. You worked. Your feet hurt.',
  'It rained for most of a month, and then it didn\'t. Somebody in another crew was made, and was sick from the joy of it in the gutter after. You went home.',
  'You kept the books of the corner, and the corner kept you. They say that nobody who watches the calendar ever gets made. You looked at it twice a day, three times on Sundays.',
  'You did your work. You got a cold and got over it. A new boy started on the door, and you showed him where to stand.',
  'You went on. A dog died that everybody had liked. The price of coffee went up. Nobody mentioned the other thing, and you didn\'t mention that they hadn\'t.',
  'You bought something to wear, in case. It\'s in the wardrobe with the paper still on it.',
];

const WANT: Record<MadeCheck['key'], string> = { name: 'a name that the street knows', deed: 'something to point to', sponsor: 'somebody made to speak for you', years: 'more time served', books: 'open books' };
const letterUp = (c: Ctx, t: Thread) => c.w.pending.some((d) => d.kind === 'thread_beat' && d.ctx.th === t.id);

const oath: Arc = {
  kind: 'oath', noun: 'The oath', cap: 1,
  name: () => 'The oath',
  line: (c, t) => {
    const p = me(c), o = outfitOf(c.w, t);
    if (!p || !o) return 'You are an associate. A man is made when the table says so, and not a day before.';
    const lack = madeChecks(c.w, o, p).filter((k) => !k.ok);
    if (!lack.length) return barred(c.w, o, p) ? 'You have everything the oath asks. It would still take the boss\'s own word.' : 'You have everything the oath asks. The rest is the boss and the calendar.';
    return `Still wanted: ${lack.map((k) => WANT[k.key]).join(', ')}.`;
  },
  mine: () => true,
  over: (c, t) => {
    const p = me(c);
    if (!p || p.id !== t.a || !isAlive(p)) return 'passed';
    if (p.rank !== 'associate') return p.rank === 'none' ? 'left' : 'made';
    if (p.outfitId !== t.outfit) return 'left';
    // what the table has learned some other way is not asked for again: a deed, or somebody to speak for him. And a name for being dangerous wears off
    if (!letterUp(c, t)) {
      const o = outfitOf(c.w, t);
      if (t.stage === 'deed' && proved(p)) go(c, t, 'sponsor', [10, 30]);
      else if ((t.stage === 'sponsor' || t.stage === 'wait') && !proved(p)) { t.vars.flop = 'faded'; go(c, t, 'deed', [10, 30]); }
      else if (t.stage === 'sponsor' && t.vars.asked && o && passes(madeChecks(c.w, o, p), 'sponsor')) go(c, t, 'wait', [30, 60]);
    }
    return undefined;
  },
  seed: (c) => {
    const { w } = c;
    const p = me(c);
    if (!p || !isAlive(p) || p.rank !== 'associate' || p.outfitId === null || live(w, 'oath').length) return;
    if (age(w, p) < 17) return;
    const o = w.outfits[p.outfitId];
    if (!o || o.dissolved || o.small) return;   // a few boys on a step have no books to open
    const m = voucherFor(w, o, p);
    openThread(c, 'oath', { a: p.id, c: m?.id, outfit: o.id, stage: 'notice', wait: [25, 60] });
  },
  beat: (c, t): Beat | undefined => {
    const { w } = c;
    const p = per(w, t.a), o = outfitOf(w, t), b = per(w, o?.boss);
    if (!p || !o) return undefined;
    const m = elder(c, t, o, p);
    if (!m || !isAlive(b)) return undefined;   // with nobody in the chair, nobody is made
    const checks = madeChecks(w, o, p);
    const tell = (q: Person, x: Told) => ({ title: put(w, q, x[0]), text: put(w, q, x[1]) });
    if (t.stage === 'notice') return {
      stamp: 'THE LADDER', art: 'table', me: true, ...tell(m, one(c, t, 'n', NOTICED)!),
      opts: answers(t, [
        { key: 'errands', label: `Run ${his(m)} errands before ${he(m)} asks`, hint: 'Somebody who carries things is seen carrying them. It costs you nothing but your pride, and pride is cheap.', w: 3,
          run: (c2) => { bond(c2.w, m, p, 'ran_errands', 8); p.standing += 1; afterDeed(c2, t, p); return put(w, m, ending(c2, 'oath.errands', ERRANDS)); } },
        { key: 'ask', label: `Ask ${him(m)} straight what it takes`, hint: 'It shows nerve. Some old men like that. Some of them hit you for it.', w: 2,
          run: (c2) => {
            if (has(m, 'proud') || has(m, 'oldschool')) slight(c2.w, m, p, 'asked_too_soon', 5); else esteem(c2.w, m, p, 'asked_straight', 8);
            const lack = checks.filter((k) => !k.ok);
            afterDeed(c2, t, p);
            return `${put(w, m, ending(c2, 'oath.five', FIVE))} ${lack.length ? lack.map((k) => k.note).join(' ') : 'You have all of it. The rest is the calendar.'}`;
          } },
        { key: 'quiet', label: 'Say nothing and keep working', hint: 'Slow and safe. Nobody can say you pushed. Nobody can say you did anything.', w: 1,
          run: (c2) => { p.standing += 1; go(c2, t, proved(p) ? 'sponsor' : 'deed', [50, 90]); return ending(c2, 'oath.quiet', QUIET); } },
      ]),
    };
    if (t.stage === 'deed') {
      const pres = skill(p, 'presence'), nerve = skill(p, 'nerve'), cun = skill(p, 'cunning'), disc = skill(p, 'discretion');
      const tried = num(t, 'tries'), [k, i] = String(t.vars.flop ?? '').split(':'), flop = DEEDS.find((d) => d.key === k)?.flops[Number(i)], jobs = p.scores ?? 0;
      const how = {
        collect: { odds: pct(0.5 + (pres - 8) * 0.035 + (nerve - 8) * 0.015), basis: `Presence ${pres}`, heat: 0, effect: () => { p.rep.menace = Math.min(100, p.rep.menace + 3); } },
        message: { odds: pct(0.5 + (cun - 8) * 0.03 + (disc - 8) * 0.03), basis: `Cunning ${cun}, discretion ${disc}`, heat: 0, effect: () => { p.rep.cunning = Math.min(100, p.rep.cunning + 3); } },
        heavy: { odds: pct(0.5 + (nerve - 8) * 0.045), basis: `Nerve ${nerve}`, heat: 8, effect: () => { p.rep.menace = Math.min(100, p.rep.menace + 8); } },
      };
      const opts = DEEDS.map((d): TOpt => {
        const { odds, basis, heat, effect } = how[d.key];
        return {
          key: d.key, label: d.label, hint: d.hint, w: d.key === 'collect' ? 3 : 1, facts: { odds, basis, good: 'a deed the street can point to', bad: 'nothing to point to, and a little less standing' },
          run: (c2) => {
            if (dice(c2, odds)) {
              p.proved = c2.w.day; p.standing += 4; effect(); if (heat) addHeat(p, heat);
              esteem(c2.w, m, p, 'did_the_job', 10);
              const n = fresh(c2, `oath.${d.key}.won`, d.feats); t.vars.feat = `${d.key}:${n}`;
              go(c2, t, 'sponsor', [20, 50]);
              return put(w, m, d.feats[n].end);
            }
            const tries = bump(t, 'tries', 1); p.standing -= 1; if (heat) addHeat(p, heat / 2);
            const n = fresh(c2, `oath.${d.key}.lost`, d.flops); t.vars.flop = `${d.key}:${n}`;
            // the more often it has gone wrong, the longer before anybody wants to hear about it again
            go(c2, t, 'deed', tries < 2 ? [35, 70] : tries < 3 ? [60, 110] : [110, 170]);
            return put(w, m, d.flops[n].end);
          },
        };
      });
      const { title, text } = tell(m, flop?.next ?? one(c, t, 'd', k === 'faded' ? FADED : POINT)!), times = tried === 2 ? 'twice' : `${numberWord(tried)} times`;
      const more = [
        tried >= 2 && one(c, t, 'tries', [`That's ${numberWord(tried)} now that didn't come off.`, `You've tried ${times}, and they keep count.`, `The table has had ${numberWord(tried)} stories about you, and not one that's any use.`]),
        jobs === 1 || jobs === 2 ? one(c, t, 'jobs', [`You've pulled ${numberWord(jobs)} clean already, and at three it tells itself.`, `There ${jobs === 1 ? 'is one job' : 'are two jobs'} to your name, and nobody at the table counts below three.`]) : tried >= 3 && 'Three jobs pulled clean would do as well. Everybody can count to three.',
      ];
      return { stamp: 'THE LADDER', art: 'alley', me: true, title, text: [text, ...more].filter(Boolean).join(' '), opts: answers(t, opts) };
    }
    if (t.stage === 'sponsor') {
      const cands = same(c, t, 'cands', () => members(w, o).filter((q) => q.rank !== 'associate' && q.id !== p.id && q.sex === 'm' && !isJailed(w, q)).sort((x, y) => loyalty(w, y.id, p.id) - loyalty(w, x.id, p.id)).slice(0, 3));
      // how each of them thought of him when he answered, so that the next letter can say who has come round
      const settle = (ev: string, q?: Person) => { t.vars.asked = 1; t.vars.ev = ev; t.vars.evWho = q?.id ?? -1; t.vars.then = cands.map((x) => `${x.id}:${loyalty(w, x.id, p.id)}`).join(','); };
      const opts: TOpt[] = cands.map((q) => {
        const l = loyalty(w, q.id, p.id), odds = pct(0.3 + l / 45 + (q.id === p.capo ? 0.12 : 0) + (q.id === m.id ? 0.08 : 0)), kin = kinWord(w, p, q);
        return {
          key: `ask_${q.id}`, label: `Ask ${nm(q)} to put your name up`, hint: `${Cap(rankWord(q))}${kin ? `, and your ${kin}` : ''}. ${He(q)} thinks ${l >= 12 ? 'well' : l >= 5 ? 'something' : 'little'} of you. ${He(q)}'ll want ${his(q)} cut, and a sponsor takes it for years.`, w: q.id === m.id ? 3 : 2,
          facts: { odds, basis: `${first(q)}'s regard for you is ${l}`, good: `${first(q)} puts your name up and you owe ${him(q)} for it`, bad: `${he(q)} says no, and the table hears that you asked` },
          run: (c2) => {
            if (!isAlive(q) || q.outfitId !== o.id) { go(c2, t, 'sponsor', [20, 40]); return `By the time you got round to asking ${nm(q)}, ${he(q)} was gone.`; }
            if (dice(c2, odds)) {
              p.sponsor = q.id; t.c = q.id; t.vars.said = q.id; bond(c2.w, p, q, 'vouched', 12); bond(c2.w, q, p, 'vouched', 8); owes(c2.w, p, q, 'put_name_up', 10);
              go(c2, t, 'wait', [60, 110]);
              return put(w, q, ending(c2, 'oath.yes', YES));
            }
            slight(c2.w, q, p, 'asked_too_soon', 6); p.standing -= 1; bump(t, 'tries', 1); settle('refused', q);
            go(c2, t, 'sponsor', [60, 100]);
            return put(w, q, ending(c2, 'oath.no', NO));
          },
        };
      });
      const target = cands[0];
      opts.push({ key: 'service', label: target ? `Do ${first(target)} a service first` : 'Do the old men a service', hint: 'Somebody who has been done a favour listens different. It costs some money and some hours.', w: 1,
        run: (c2) => {
          p.wealth = Math.max(0, p.wealth - price(c2.w, 250));
          if (target) owes(c2.w, target, p, 'a_favour', 10);
          settle('served', target);
          go(c2, t, 'sponsor', [25, 45]);
          return target ? put(w, target, ending(c2, 'oath.service', SERVICE)) : 'You found something that needed doing and did it. Nobody has asked who.';
        } });
      opts.push({ key: 'wait', label: 'Let them come to you', hint: 'Patient. Maybe too patient.', w: 0.5, run: (c2) => { settle('waited'); go(c2, t, 'sponsor', [80, 140]); return ending(c2, 'oath.let', LET); } });
      const q = per(w, num(t, 'evWho', -1)), ev = String(t.vars.ev ?? ''), near = target ?? m, v = voucherFor(w, o, p);
      const told = v && passes(checks, 'sponsor') ? tell(v, one(c, t, 'have', HAVE)!) : ev === 'refused' && isAlive(q) ? tell(q, one(c, t, 'refused', REFUSED)!) : ev === 'served' && isAlive(q) ? tell(q, one(c, t, 'served', SERVED)!) : ev === 'waited' ? tell(near, one(c, t, 'waited', WAITED)!) : tell(m, one(c, t, 'nobody', NOBODY)!);
      const moved = String(t.vars.then ?? '').split(',').filter(Boolean).map((x) => x.split(':').map(Number)).map(([id, l]) => ({ x: per(w, id), d: loyalty(w, id, p.id) - l })).filter(({ x }) => isAlive(x) && x.id !== q?.id && !isInside(w, x)).sort((x, y) => Math.abs(y.d) - Math.abs(x.d))[0];
      const who = moved?.x && (moved.d >= 4 ? put(w, moved.x, one(c, t, 'warmer', WARMER)!) : moved.d <= -5 ? put(w, moved.x, one(c, t, 'cooler', COOLER)!) : '');
      return { stamp: 'THE LADDER', art: 'church', me: true, title: told.title, text: [told.text, who].filter(Boolean).join(' '), opts: answers(t, opts) };
    }
    // the wait: everything is in hand but the calendar and the old man's mood. It comes round every half year or so, and each time it is a different half year
    const shut = booksShut(w, o), sp = voucherFor(w, o, p), itsHim = sp?.id === b.id;
    const next = (c2: Ctx, how: string) => { bump(t, 'waits', 1); standNow(c2, t, o, p, how); go(c2, t, 'wait', [150, 240]); };
    const opts: TOpt[] = [
      { key: 'useful', label: 'Make yourself useful to the boss', hint: `${He(b)} decides who stands beside ${him(b)}. Somebody useful gets noticed.`, w: 3,
        run: (c2) => { esteem(c2.w, b, p, 'useful', 8); p.standing += 1; next(c2, 'useful'); return put(w, b, ending(c2, 'oath.useful', ERRAND(p, w))); } },
      ...(sp ? [{ key: 'press', label: itsHim ? `Ask ${first(sp)} when it will be`  : agreed(c)?.id === sp.id ? 'Press your sponsor to speak to the boss' : `Press ${first(sp)} to speak to the boss`, hint: shut ? `The books are shut. It won't help, and ${he(sp)}'ll know why you came.` : 'Somebody who gets asked too often stops being a friend.', w: 1,
        run: (c2: Ctx) => {
          if (shut) slight(c2.w, sp, p, 'pressed', 6); else esteem(c2.w, sp, p, 'pressed', 3);
          next(c2, 'press');
          return put(w, sp, shut ? ending(c2, 'oath.press.shut', [
            !itsHim && '{m} heard you out. {He} reminded you the books aren\'t {theirs} to open, and that a man who counts other men\'s calendars isn\'t busy enough. {He} suggested you find something to do with your hands.',
            '{m} let you finish, and then asked if anybody had sent for you. Nobody had. {He} said nothing else, and went on eating {his} eggs.',
            '"They\'re shut," said {m}. "You know what shut is?" {He} got up and closed the window, to show you.',
            '{m} asked if you were ill. You said no. {He} asked if you were dying. "Then what\'s the hurry?" {he} said, and gave you the bill.',
          ]) : ending(c2, 'oath.press.open', [
            !itsHim && '{m} heard you out. {He} said {he}\'d find a moment. People say that.',
            !itsHim && '{m} looked at {his} watch, and wound it, and said that {he} would find the right morning.',
            !itsHim && `{m} said that {he} had mentioned it already, and that ${first(b)} had said that ${he(b)}'d heard. That makes two people who have heard.`,
            !itsHim && '"I\'ll say something on Sunday," {m} told you. You were parking cars that Sunday, and you saw {him} come out. {He} was talking about the fish.',
            itsHim && '"When?" said {m}. "When I say." {He} gave you a cigar, and you don\'t know if that was an answer.',
            itsHim && '{m} asked you what day it was. You told {him}. "Not today, then," {he} said.',
          ]));
        } }] : []),
      { key: 'ride', label: 'Wait, and work', hint: 'Nothing changes but the calendar.', w: 2, run: (c2) => { next(c2, 'ride'); return ending(c2, 'oath.ride', RIDE); } },
    ];
    const [title, text] = waitLetter(c, t, o, p, b);
    return { stamp: 'THE LADDER', art: 'table', me: true, title, text, opts: answers(t, opts) };
  },
  acts: (c, t) => {
    const p = per(c.w, t.a), o = outfitOf(c.w, t);
    if (!p || !o) return [];
    const m = elder(c, t, o, p);
    return [{
      key: 'ask', label: m ? `Ask ${first(m)} where you stand` : 'Ask where you stand', hint: `${m ? He(m) : 'Somebody'} tells you what is missing and what your chances are. 1h.`, hours: 1,
      run: (c2) => {
        const checks = madeChecks(c2.w, o, p);
        return `${m ? `${first(m)} counted it off on ${his(m)} fingers` : 'It was counted off for you'}. ${checks.map((k) => `${k.label}: ${k.ok ? 'yes' : 'no'}. ${k.note}`).join(' ')} ${checks.some((k) => !k.ok) ? '' : m ? `${He(m)} said it was only a matter of the date, and winked, which ${he(m)} does not do.` : ''}`;
      },
    }];
  },
};
registerArc(oath);

// ---------------------------------------------------------------- the race for a capo's chair

const fit = (o: Outfit, p: Person) => (o.kind === 'family' ? p.traits.includes('made') : p.heritage === o.heritage);
/** Made men who could have the chair, best first, the player left out. */
function rivalsFor(c: Ctx, o: Outfit, p: Person): Person[] {
  return members(c.w, o).filter((q) => q.rank === 'soldier' && q.id !== p.id && wantsChair(c.w, q) && q.sex === 'm' && age(c.w, q) >= 21 && fit(o, q) && !isJailed(c.w, q)).sort((a, b) => scoreFor(c.w, o, b) - scoreFor(c.w, o, a));
}
const eligible = (c: Ctx, o: Outfit, p: Person) => p.rank === 'soldier' && p.sex === 'm' && age(c.w, p) >= 23 && p.standing >= 20 && fit(o, p) && (p.joined === undefined || c.w.day - p.joined >= 3 * 365) && !isJailed(c.w, p);

/** Asked by the quarterly oath-and-seat round: is somebody's chair being fought for, so that the old man should not fill it yet? */
/** The old man stops guarding a chair for a race after this many days, and fills it himself. A race of five letters runs about 110 to 220 days, each rounded up to the monthly turn, so 4 to 8 months is normal. */
export const RACE_DAYS = 330;
/** The longest a race is let to run at all, for one that has stalled (the player in prison, say, or an old save). */
export const RACE_MAX = 365;
/** The most days a race may stand on one stage. A healthy stage takes about two months. */
export const RACE_STALL = 150;

export function holdsSeat(c: Ctx, o: Outfit, capos: number, want: number): boolean {
  const { w } = c;
  const p = me(c);
  if (capos >= want) return false;
  const t = live(w, 'race').find((x) => x.outfit === o.id);
  if (t) return w.day - t.since < RACE_DAYS;
  if (!p || !isAlive(p) || p.outfitId !== o.id || !eligible(c, o, p) || w.player.auto) return false;
  const last = w.player.marks?.['race:last'];
  if (last !== undefined && w.day - last < 540) return false;
  if ((w.player.cool?.['no:capo'] ?? 0) > w.day) return false;      // he has said he does not want one
  const field = rivalsFor(c, o, p);
  if (field.length < 1) return false;
  // a man who is not among the three the table is talking about does not get a race; the old man simply fills the chair
  if (field.filter((q) => scoreFor(w, o, q) > scoreFor(w, o, p)).length > 2) return false;
  const [r1, r2] = field;
  openThread(c, 'race', { a: p.id, b: r1.id, outfit: o.id, stage: 'whisper', wait: [20, 45], vars: { r2: r2?.id ?? -1, marks: 0, m1: 0, m2: 0 } });
  return true;
}

const rivalsOf = (c: Ctx, t: Thread): Person[] => [per(c.w, t.b), per(c.w, num(t, 'r2', -1))].filter((q): q is Person => !!q && isAlive(q) && q.rank === 'soldier' && q.outfitId === t.outfit);
const shove = (c: Ctx, t: Thread, lo: number, hi: number) => { const rs = rivalsOf(c, t); if (rs[0]) bump(t, 'm1', c.rng.int(lo, hi)); if (rs[1]) bump(t, 'm2', c.rng.int(lo, hi)); };
const toldTo = (t: Thread) => (t.c !== undefined ? t.c : undefined);

const STAGES = ['whisper', 'patron', 'move', 'test', 'choice'];
const NEXT: Record<string, string> = {
  whisper: 'Next you decide how to be heard.', patron: 'Next you choose who speaks for you.', move: 'Next a rival makes his move, and you answer it.',
  test: 'Next the old man sets you a task.', choice: 'Next the old man gives the chair.',
};
/** Where the race stands and what comes next, said plainly. */
function where(c: Ctx, t: Thread): string {
  const days = Math.max(0, t.next - c.w.day);
  const n = STAGES.indexOf(t.stage) + 1;
  const letter = c.w.pending.some((d) => d.kind === 'thread_beat' && d.ctx.th === t.id);
  return `Step ${n} of 5. ${letter ? 'A letter is waiting on your desk.' : days <= 7 ? 'The next turn is within a week.' : `The next turn is in about ${days < 11 ? 'a week' : `${Math.round(days / 7)} weeks`}.`} ${NEXT[t.stage] ?? ''}`;
}

/** For the card on the Threads page: how far along the race is, in place of a heat word that would always read quiet. */
export function raceProgress(c: Ctx, t: Thread): { word: string; pct: number } {
  const n = Math.max(1, STAGES.indexOf(t.stage) + 1);
  const days = Math.max(0, t.next - c.w.day);
  const letter = c.w.pending.some((d) => d.kind === 'thread_beat' && d.ctx.th === t.id);
  return { word: `step ${n} of 5${letter ? ', a letter is waiting' : days <= 7 ? ', next turn this week' : `, next turn in about ${days < 11 ? 'a week' : `${Math.round(days / 7)} weeks`}`}`, pct: n * 20 };
}

const race: Arc = {
  kind: 'race', noun: 'The race for a chair', cap: 1,
  name: (c, t) => { const rs = rivalsOf(c, t); return rs.length ? `A capo's chair: you, ${rs.map((r) => first(r)).join(' and ')}` : "A capo's chair"; },
  line: (c, t) => {
    const p = per(c.w, t.a), o = outfitOf(c.w, t);
    if (!p || !o) return '';
    const rs = rivalsOf(c, t);
    const marks = num(t, 'marks');
    return `${rs.length ? `Against ${rs.map(nm).join(' and ')}. ` : ''}You stand ${marks >= 8 ? 'well' : marks >= 2 ? 'fairly' : marks >= -2 ? 'where you stood' : 'worse'} in the old man's mind${t.c !== undefined && per(c.w, t.c) ? `, with ${first(per(c.w, t.c)!)} speaking for you` : ''}. ${where(c, t)}`;
  },
  mine: () => true,
  over: (c, t) => {
    const p = me(c), o = outfitOf(c.w, t);
    if (!p || p.id !== t.a || !isAlive(p)) return 'passed';
    if (!o || o.dissolved) return 'gone';
    if (p.rank !== 'soldier') return p.rank === 'capo' ? 'won' : 'gone';
    // a race that has stood on one stage for five months is going nowhere, whatever the old state says
    if (t.vars.at === undefined) t.vars.at = c.w.day;
    if (c.w.day - num(t, 'at') >= RACE_STALL) return 'stalled';
    // a race that has run past any honest length is let go, whatever stage it is stuck at (an old save can still hold one)
    if (c.w.day - t.since >= RACE_MAX) return 'lapsed';
    if (members(c.w, o).filter((q) => q.rank === 'capo').length >= capoWant(members(c.w, o)) && (t.stage !== 'choice' || c.w.day - t.since >= RACE_DAYS)) return 'filled';
    return undefined;
  },
  beat: (c, t) => {
    const { w } = c;
    const p = per(w, t.a), o = outfitOf(w, t);
    if (!p || !o) return undefined;
    const rs = rivalsOf(c, t);
    const r1 = rs[0], r2 = rs[1];
    if (!r1) return { stamp: 'THE LADDER', art: 'table', me: true, title: 'Nobody to run against', text: 'The men who might have stood for the chair have gone, or been put away, or fallen out of favour. The old man looks across the table at you now, chewing.', opts: [{ key: 'go', label: 'Go to the table', w: 1, run: (c2) => decide(c2, t, 'bow') }] };
    const patron = per(w, toldTo(t));
    const names = rs.map((r) => nm(r)).join(' and ');
    if (t.stage === 'whisper') {
      const capo = per(w, p.capo);
      const field = [p, ...rs].sort((a, b) => scoreFor(w, o, b) - scoreFor(w, o, a));
      const place = field.indexOf(p) + 1;
      const opts: TOpt[] = [
        { key: 'quiet', label: 'Keep working and say nothing', hint: 'The old man notices a man who doesn\'t beg. It is slow.', w: 3,
          run: (c2) => { bump(t, 'marks', 2); shove(c2, t, 0, 3); go(c2, t, 'patron', [25, 50]); return ending(c2, 'race.quiet', ['You said nothing and did what you do. A man who doesn\'t ask might be given something. Might.', 'You kept your head down. When anybody said the word chair in front of you, you asked if they wanted to sit.', 'You said that you hadn\'t heard, and you said it so well that two people explained it to you.']); } },
        { key: 'loud', label: 'Put your name about', hint: 'Presence. A man who wants it and says so is either brave or a fool, and the club has a bet running on which.', w: 1,
          facts: { odds: pct(0.5 + (skill(p, 'presence') - 8) * 0.04), basis: `Presence ${skill(p, 'presence')}`, good: 'the table starts to say your name with the others', bad: 'you look like a man who is grasping' },
          run: (c2) => {
            const ok = dice(c2, pct(0.5 + (skill(p, 'presence') - 8) * 0.04));
            for (const r of rs) slight(c2.w, r, p, 'angled_for_chair', 5);
            shove(c2, t, 0, 3);
            if (ok) { bump(t, 'marks', 5); go(c2, t, 'patron', [20, 40]); return ending(c2, 'race.loud.won', ['You put it about, lightly, at three tables, and by Sunday your name was on the list the way a name gets on any list: somebody said it first. The others noticed who.', 'You told your barber, your butcher and a man who mends accordions. By Sunday it was being said at the table by people who thought they\'d had the idea.', 'You said it once, to the right bore, and he did the rest on foot.']); }
            bump(t, 'marks', -2); go(c2, t, 'patron', [20, 40]);
            return ending(c2, 'race.loud.lost', ['You put it about and it came back to you as a joke. A man who wants a chair that bad, they said, ought to have been given a stool. The old man heard the joke too, and laughed at the right place.', 'You put it about that you were the man for it. What came back was that you\'d been seen measuring the room for curtains.', `You told four people that you wanted it. All four told ${first(r1)}, and he thanked each of them, and sent you a card for your birthday. It isn't your birthday.`]);
          } },
        { key: 'capo', label: capo ? `Ask ${first(capo)} to speak for you` : 'Ask your capo to speak for you', hint: capo ? `Your capo. He thinks ${loyalty(w, capo.id, p.id) >= 12 ? 'well' : 'something'} of you, and when he talks the table listens.` : 'You have no capo to ask.', w: 2,
          off: !capo || loyalty(w, capo.id, p.id) < 5, req: !capo ? 'No capo' : loyalty(w, capo.id, p.id) < 5 ? `${first(capo)} does not know you well enough` : undefined,
          run: (c2) => {
            if (!capo) return undefined;
            t.c = capo.id; bump(t, 'marks', 3 + Math.round(loyalty(c2.w, capo.id, p.id) / 12)); owes(c2.w, p, capo, 'spoke_for', 10); shove(c2, t, 0, 3); go(c2, t, 'move', [25, 50]);
            return `${nm(capo)} said ${he(capo)}'d mention it, and ${he(capo)} did, at a dinner you weren't at. You owe ${him(capo)} now. ${He(capo)} didn't say so. ${He(capo)} doesn't need to.`;
          } },
      ];
      return {
        stamp: 'THE LADDER', art: 'table', me: true, title: 'A chair at the table',
        text: vary(t, 'w', [
          `Somebody has carried the chair with arms out of the back room and put it at the end of the table, and it's been there since Thursday with nobody in it. Everybody walks round it. There's to be another capo. It's between you and ${names}, and the men who count such things put you ${['first', 'second', 'third'][place - 1] ?? 'last'}.`,
          `"So who gets it?" your barber said, with the razor up, and he named you and ${names}. There's a capo's chair going, and he'd heard it before you had. He has you ${['first', 'second', 'third'][place - 1] ?? 'last'}, and he'd like to know if he ought to change his bet.`,
          `The old man has a capo's chair to give, and he hasn't said who gets it, and he's enjoying himself. A capo is a crew, a piece of the street and a place at the Sunday table, and every soldier who can count has been counting. ${rs.length > 1 ? 'Three' : 'Two'} names go round the club: yours, and ${names}. The men who count such things put you ${['first', 'second', 'third'][place - 1] ?? 'last'}.`,
          `A chair is open, and for a week nobody has talked about anything else, not the ball game, not the weather, not the dead. ${names} ${rs.length > 1 ? 'are' : 'is'} said to want it. So, by now, do you. By the old man's likely reckoning you stand ${['first', 'second', 'third'][place - 1] ?? 'last'} of those who might get it.`,
        ]),
        opts,
      };
    }
    if (t.stage === 'patron') {
      const high = members(w, o).filter((q) => (q.rank === 'underboss' || q.rank === 'consigliere' || q.rank === 'capo') && q.id !== p.id && q.id !== t.c && !isJailed(w, q))
        .map((q) => ({ q, l: loyalty(w, q.id, p.id) })).sort((a, b) => b.l - a.l).slice(0, 2);
      const gift = price(w, 900);
      const opts: TOpt[] = high.map(({ q, l }) => {
        const odds = pct(0.32 + l / 50 + (q.rank === 'underboss' ? 0.1 : 0));
        return {
          key: `patron_${q.id}`, label: `Ask ${nm(q)} to put your name in front of the old man`, hint: `${rankWord(q).charAt(0).toUpperCase()}${rankWord(q).slice(1)}. ${l >= 10 ? 'He likes you.' : 'He hasn\'t made up his mind about you.'} A good gift goes with the asking (${money(gift)}).`, w: 2,
          facts: { odds, basis: `${first(q)}'s regard is ${l}`, good: 'his word counts for you, and you will owe him for it', bad: 'he declines, and a man who declines remembers being asked' },
          off: p.wealth < gift, req: p.wealth < gift ? money(gift) : undefined,
          run: (c2) => {
            p.wealth -= gift;
            if (dice(c2, odds)) { t.c = q.id; bump(t, 'marks', 4 + Math.round(l / 10)); owes(c2.w, p, q, 'put_name_forward', 10); shove(c2, t, 0, 3); go(c2, t, 'move', [25, 50]); return `${nm(q)} took the envelope like it was a cigar, and put your name in front of the old man the same week. You don't know what ${he(q)} said. You'll learn it by the way things come back.`; }
            bump(t, 'marks', -1); slight(c2.w, q, p, 'asked_too_soon', 5); shove(c2, t, 0, 3); go(c2, t, 'move', [25, 50]);
            return `${nm(q)} kept the envelope and kept ${his(q)} counsel. ${He(q)} said ${he(q)}'d think about it. A man who says that is working out how to forget.`;
          },
        };
      });
      opts.push({ key: 'alone', label: 'Ask nobody', hint: 'Your own name. No debts, no favours, no friends to thank.', w: 3, run: (c2) => { shove(c2, t, 1, 4); go(c2, t, 'move', [25, 50]); return ending(c2, 'race.alone', ['You asked nobody. If you get it, you owe nobody. If you don\'t, nobody\'s sorry for you either, and you eat alone.', 'You decided that your name could walk in by itself. It has been seen standing in the hall.', `You asked nobody, and you saved ${money(gift)}. You've counted it twice since.`]); } });
      return {
        stamp: 'THE LADDER', art: 'envelope', me: true, title: 'Who will speak?',
        text: `${vary(t, 'p', ['The old man decides, but he listens, mostly to whoever sits nearest the gravy.', 'It gets made up between the table and the car, and it\'s a short walk, and you\'re never the one who is taken along on it.', 'You could have a saint\'s record and a bishop\'s letter, and it would come down to what\'s said about you over the cheese.'])} ${patron ? `${nm(patron)} speaks for you already.` : 'Nobody speaks for you yet.'} What the men beside him say about a soldier the week before a chair goes counts for more than anything the soldier ever did. ${high[0] ? `${nm(high[0].q)} is the one he listens to.` : ''}`,
        opts,
      };
    }
    if (t.stage === 'move') {
      const sp = skill(p, 'presence');
      const opts: TOpt[] = [
        { key: 'boss', label: 'Go to the old man yourself and say it plain', hint: 'Presence. A man who comes to the front door with it is hard to turn away.', w: 2,
          facts: { odds: pct(0.5 + (sp - 8) * 0.04), basis: `Presence ${sp}`, good: 'the old man sees who is straight with him', bad: 'you are the one who ran to him' },
          run: (c2) => { if (dice(c2, pct(0.5 + (sp - 8) * 0.04))) { bump(t, 'marks', 4); { const bs = per(c2.w, o.boss); if (bs) esteem(c2.w, bs, p, 'came_to_him', 8); } go(c2, t, 'test', [20, 40]); return `You said it to his face, and he heard you out without moving, with a napkin tucked in his collar. When you finished he asked after your mother. It was the right question.`; } bump(t, 'marks', -3); go(c2, t, 'test', [20, 40]); return ending(c2, 'race.boss.lost', ['You said it plain, and it was listened to, and nothing was said. In the street afterward you couldn\'t tell if it helped. By Friday you could. It hadn\'t.', `You'd come all that way, you were asked, to talk about ${first(r1)}? Did you know what they call people who do that? You do now.`]); } },
        { key: 'answer', label: `Start a quiet plot against ${first(r1)}`, hint: 'A scheme. It takes weeks, and it leaks. It is a long walk from a chair to a grave, but this is where the road starts.', w: 1,
          run: (c2) => { startScheme(c2, 'ruin', p, r1, 'the chair', { noRecruit: true }); bump(t, 'marks', 2); go(c2, t, 'test', [20, 40]); return `You began asking, quietly, where ${first(r1)} is weak: ${his(r1)} debts, ${his(r1)} wife's brother, ${his(r1)} mother's address. It is on the Threads page, with the others, until it is done or it is found out.`; } },
        { key: 'earn', label: 'Put it where it counts: bring in more than he does this month', hint: `It costs ${money(price(w, 400))} to look generous.`, w: 1,
          off: p.wealth < price(w, 400), req: p.wealth < price(w, 400) ? money(price(w, 400)) : undefined,
          run: (c2) => { p.wealth -= price(c2.w, 400); bump(t, 'marks', 3); bump(t, 'm1', -2); go(c2, t, 'test', [20, 40]); return `You put a good envelope on the table on the first of the month and a second one in the church box on the second. The old man likes a man who gives. He likes it better when somebody sees.`; } },
        { key: 'ride', label: 'Let it ride', hint: 'A man shouldn\'t answer every whisper. A man who answers none is said to deserve them.', w: 1,
          run: (c2) => { bump(t, 'marks', -1); bump(t, 'm1', 2); go(c2, t, 'test', [20, 40]); return ending(c2, 'race.ride', ['You let it ride. By the end of the month you couldn\'t say if that was dignity or the other thing, and neither could anybody else.', `You didn't answer. ${first(r1)} took it for good manners, and thanked you for it in front of people.`, 'You let it go by. It came back round the block and went by again, slower.']); } },
      ];
      return {
        stamp: 'THE LADDER', art: 'telephone', me: true, title: `${first(r1)} makes ${his(r1)} move`,
        text: vary(t, 'm', [
          `${nm(r1)} has been seen with the old man's driver two evenings running, buying him spaghetti, and a story has gone round the club that you took a short count at the track and kept quiet about it. It's a lie, or half of one. Nobody will say who told it. Everybody knows whose spaghetti it was.`,
          `${nm(r1)} gave a dinner for twelve at the Alhambra on Saturday, with a trio and a cake, and every man at it is a man the old man listens to. You weren't asked. It wouldn't matter if the chair weren't open. It's open.`,
          `Somebody told the table that ${first(r1)} would make a better capo, because ${he(r1)} has a wife and a house and you have neither, or both, depending who's talking. The men who say these things never get named. ${r2 ? `${first(r2)}, meanwhile, says nothing whatever, and that's a move too, and a smart one.` : ''}`,
        ]),
        opts,
      };
    }
    if (t.stage === 'test') {
      const cun = skill(p, 'cunning'), nerve = skill(p, 'nerve');
      const sum = price(w, 3000);
      const mk = (key: string, label: string, hint: string, odds: number, basis: string, win: string, lose: string, heat: number, mark: number, wt: number): TOpt => ({
        key, label, hint, w: wt, facts: { odds, basis, good: 'the old man hears you did it well', bad: 'he hears you did it badly, or loudly' },
        run: (c2) => { if (dice(c2, odds)) { bump(t, 'marks', mark); shove(c2, t, 0, 4); go(c2, t, 'choice', [10, 22]); return win; } bump(t, 'marks', -3); addHeat(p, heat); shove(c2, t, 0, 4); go(c2, t, 'choice', [10, 22]); return lose; },
      });
      return {
        stamp: 'THE LADDER', art: 'car', me: true, title: 'The old man sends for you',
        text: `The old man doesn't call it a test. He says a local on the east side is ${money(sum)} short on what it owes, the man who runs it is some cousin of somebody's wife, and he wants it settled by the first of the month with no names in the newspapers. He tells you. He tells ${names}, in a different room each, with a different glass of wine. Whoever brings it back with the least noise has something to say at the table.`,
        opts: [
          mk('guile', 'Settle it with a word and a favour', 'Cunning. Nobody hurt and nobody the wiser.', pct(0.5 + (cun - 8) * 0.04), `Cunning ${cun}`,
            `You found the cousin's wife's brother, who owed a favour, and the cousin found the money by the end of the week, with apologies. The old man got his envelope and nobody said how.`, `You talked and they talked back, louder. The money didn't come, and the cousin's wife told her sister, who told the butcher. The old man'll have heard how it went before you did.`, 6, 6, 3),
          mk('weight', 'Send a message that does not need words', 'Nerve. It works, and people talk about it.', pct(0.5 + (nerve - 8) * 0.045), `Nerve ${nerve}`,
            `The man understood before you finished the sentence. The envelope was whole by Friday, with a little extra, for your trouble. There's no talk. The old man likes that kind of no talk best.`, 'It went louder than it should. A window got broken that nobody meant to break, and the cousin went to a priest and a lawyer on the same day, which is a bad sign for everybody.', 10, 6, 1),
          { key: 'pay', label: 'Pay the shortfall yourself and call it a gift', hint: `${money(sum)}. It is safe, and a man is remembered for a thing like that, once.`, w: 1, off: p.wealth < sum, req: p.wealth < sum ? money(sum) : undefined,
            run: (c2) => { p.wealth -= sum; bump(t, 'marks', 4); const b = per(c2.w, o.boss); if (b) owes(c2.w, b, p, 'covered_the_count', 12); shove(c2, t, 0, 4); go(c2, t, 'choice', [10, 22]); return 'You put the money in an envelope and said it had turned up. The old man looked at the envelope, then at you, and said nothing, and nothing was the right answer.'; } },
        ],
      };
    }
    // the choice
    const opts: TOpt[] = [
      { key: 'bow', label: 'Go to the table, and say nothing', hint: 'It is his to give, and he knows it.', w: 3, run: (c2) => decide(c2, t, 'bow') },
      { key: 'claim', label: 'Tell the old man plainly that you want it', hint: 'It helps only if you are already close. Otherwise you look like a man who can\'t wait for his own birthday.', w: 1, run: (c2) => decide(c2, t, 'claim') },
      { key: 'step', label: `Tell him you will stand behind ${first(r1)}`, hint: 'You will not have it. You will have a friend at the table, and one enemy fewer.', w: 0.2, run: (c2) => decide(c2, t, 'step') },
    ];
    return {
      stamp: 'THE LADDER', art: 'table', me: true, title: 'The old man gives the chair',
      text: `He's made up his mind, or somebody has shown him what he wants to see. The Sunday table is laid for ${members(w, o).filter((q) => q.rank === 'capo' || q.rank === 'underboss' || q.rank === 'consigliere').length + 1}, with an empty place at the end under the good lamp. ${names} will be there. ${patron ? `${nm(patron)} will be there, and says ${he(patron)}'s said ${his(patron)} piece.` : ''} What you do now is small, and everybody will watch you do it.`,
      opts,
    };
  },
  acts: (c, t) => {
    const p = per(c.w, t.a), o = outfitOf(c.w, t);
    if (!p || !o) return [];
    const rs = rivalsOf(c, t);
    const heard = t.vars.heard === t.stage;
    return [{
      key: 'up', label: 'Make sure the old man has heard your name', hint: heard ? 'Done for this step: your name is already up, and saying it again does nothing.' : 'Once a step. Brings the next turn forward to within a week. 1h.', hours: 1,
      run: (c2) => {
        if (c2.w.pending.some((d) => d.kind === 'thread_beat' && d.ctx.th === t.id)) return 'There is a letter on your desk about it. Answer that first.';
        if (t.vars.heard === t.stage) return `Your name is already up. Nothing more to say until the old man moves. ${where(c2, t)}`;
        t.vars.heard = t.stage;
        if (t.next > c2.w.day + 7) t.next = c2.w.day + 7;
        return `You made sure the right man had heard it, over a coffee, as if by chance. The old man will turn to it within the week. ${where(c2, t)}`;
      },
    }, {
      key: 'count', label: 'Ask a friend where you stand', hint: 'A man at the table tells you who is ahead, and why. 1h.', hours: 1,
      run: (c2) => {
        const field = [p, ...rs].sort((a, b) => scoreFor(c2.w, o, b) - scoreFor(c2.w, o, a));
        const parts = field.map((q, i) => `${i + 1}. ${isMe(c2, q) ? 'You' : nm(q)}: standing ${Math.round(q.standing)}${q.id === p.id ? `, and ${num(t, 'marks') >= 0 ? '' : 'minus '}${Math.abs(num(t, 'marks'))} for how the last months have gone` : ''}.`);
        return `He counted it off for you the way a bookmaker would, licking his thumb. ${parts.join(' ')} The old man's regard counts for ${Math.round((per(c2.w, o.boss) ? loyalty(c2.w, o.boss!, p.id) : 0) * 0.4)} of yours, and the years you've served count for a little more.`;
      },
    }];
  },
};
registerArc(race);

/** The old man decides. Standing and regard first (the same sum as any seat), then what was done in the last weeks. */
function decide(c: Ctx, t: Thread, how: 'bow' | 'claim' | 'step'): string {
  const { w, rng } = c;
  const p = per(w, t.a)!, o = outfitOf(w, t)!;
  const rs = rivalsOf(c, t);
  const marks = num(t, 'marks') + (how === 'claim' ? (loyalty(w, o.boss ?? -1, p.id) >= 10 ? 2 : -2) : 0);
  const field = [{ q: p, s: scoreFor(w, o, p) + marks + rng.gauss() * 3 }, ...rs.map((r, i) => ({ q: r, s: scoreFor(w, o, r) + num(t, i === 0 ? 'm1' : 'm2') + rng.gauss() * 3 }))].sort((a, b) => b.s - a.s);
  let win = field[0].q;
  if (how === 'step') win = rs[0] ?? win;
  // he had promised one of them that he would stand behind him, and then he stood for it himself
  for (const q of rs) { const x = wordOn(w, p.id, 'back', { to: q.id }); if (x && !(how === 'step' && q.id === win.id)) endWord(c, x, 'broken'); }
  const lost = field.map((f) => f.q).filter((q) => q.id !== win.id);
  const last = (w.player.marks ??= {});
  last['race:last'] = w.day;
  fillSeat(c, o, 'capo', win, true);
  if (win.id === p.id) {
    for (const r of rs) remember(w, r.id, p.id, { kind: 'humiliation', act: 'passed_over', w: 12, witnesses: 6 });
    { const bs = per(w, o.boss); if (bs) bond(w, p, bs, 'given_the_chair', 10); }
    close(c, t, 'won', 'The old man gave you the chair.');
    return `The old man named you at the Sunday table, in four words, and went back to his veal. ${lost.map((r) => `${nm(r)} congratulated you with ${his(r)} mouth and nothing else`).join('; ')}. You have a crew now, a street to answer for, and a seat nearer the head of the table than you've ever had. ${t.c !== undefined && per(w, t.c) ? `${nm(per(w, t.c)!)} will want it remembered who spoke for you. ` : ''}It will cost you. It should.`;
  }
  remember(w, p.id, win.id, { kind: 'humiliation', act: 'passed_over', w: how === 'step' ? 4 : 14, witnesses: 6 });
  if (how === 'step') { esteem(w, win, p, 'stood_aside', 12); bond(w, win, p, 'stood_aside', 8); }
  p.standing = Math.max(0, p.standing - (how === 'step' ? 0 : 2));
  close(c, t, how === 'step' ? 'stood aside' : 'lost', `The chair went to ${nm(win)}.`);
  const why = field.length > 1 ? `${nm(win)} had the better of it ${win.standing > p.standing ? 'on standing' : (loyalty(w, o.boss ?? -1, win.id) > loyalty(w, o.boss ?? -1, p.id) ? 'in the old man\'s regard' : 'in the weeks just gone')}.` : '';
  return how === 'step'
    ? `You said you'd stand behind ${first(win)}, and the old man looked at you like a man who has set down something heavy. ${nm(win)} got the chair. ${He(win)}'ll remember who didn't stand in ${his(win)} way. So will the table.`
    : `The old man named ${nm(win)}. ${why} You kissed his cheek, or he kissed yours, you aren't sure which, and you went out and stood on the sidewalk a while. The chair will come round again. A man who loses a chair and doesn't sulk gets the next one.`;
}

// ---------------------------------------------------------------- the road, as the page shows it

export interface RoadLine { label: string; ok: boolean; note: string }
export interface RoadView { rank: string; headline: string; lines: RoadLine[]; notes: string[]; thread?: number }

/** What stands between the player and the next rung, said as plainly as the game knows it. */
export function roadFor(c: Ctx): RoadView | undefined {
  const { w } = c;
  const p = me(c);
  if (!p || !isAlive(p)) return undefined;
  const o = p.outfitId !== null ? w.outfits[p.outfitId] : undefined;
  const lines: RoadLine[] = [];
  const notes: string[] = [];
  if (!o || p.rank === 'none') return { rank: 'Outside the life', headline: 'You are not in the life. A man gets in through somebody who vouches for him, and you have not got that man yet.', lines, notes };
  const mine = live(w, p.rank === 'associate' ? 'oath' : 'race')[0];
  if (p.rank === 'associate') {
    for (const k of madeChecks(w, o, p)) lines.push({ label: k.label, ok: k.ok, note: k.note });
    const ahead = aheadOf(c, o, p);
    notes.push(ahead.length ? `${ahead.slice(0, 3).map(nm).join(', ')} ${ahead.length > 1 ? 'are' : 'is'} ready as well, and rate${ahead.length > 1 ? '' : 's'} above you. Men are made a few at a time, best first, and the books shut for most of a year after a night.` : 'Nobody who is ready rates above you. The old man holds a night when it suits him.');
    notes.push('After the oath the next rung is a capo\'s chair: a soldier who is made, well thought of, and not too young is looked at when a chair is open.');
    return { rank: rankWord(p), headline: 'Associate to soldier is the oath. There are five things to it, and one of them isn\'t yours to give.', lines, notes, thread: mine?.id };
  }
  if (p.rank === 'soldier') {
    const field = rivalsFor(c, o, p);
    const all = [p, ...field].sort((a, b) => scoreFor(w, o, b) - scoreFor(w, o, a));
    const capos = members(w, o).filter((q) => q.rank === 'capo').length, want = capoWant(members(w, o));
    lines.push({ label: 'A chair open', ok: capos < want, note: capos < want ? `The outfit has ${capos} capos and wants ${want}. A chair is being thought about.` : `The outfit has ${capos} capos and wants ${want}. There is no chair until a capo dies, retires or is put away, or the outfit grows.` });
    lines.push({ label: 'Standing', ok: p.standing >= 20, note: `Yours is ${Math.round(p.standing)}. A man below 20 is not looked at.` });
    const b = per(w, o.boss);
    lines.push({ label: "The old man's regard", ok: !!b && loyalty(w, b.id, p.id) >= 8, note: b ? `${nm(b)} thinks ${loyalty(w, b.id, p.id) >= 15 ? 'well' : loyalty(w, b.id, p.id) >= 5 ? 'something' : 'little'} of you (${loyalty(w, b.id, p.id)}). It counts for a lot.` : 'There is no boss to ask.' });
    lines.push({ label: 'Where you rate', ok: all[0]?.id === p.id, note: `${all.indexOf(p) + 1} of ${all.length} made men who could have it. ${all.slice(0, 3).map((q) => `${isMe(c, q) ? 'You' : first(q)} ${Math.round(scoreFor(w, o, q))}`).join(', ')}.` });
    notes.push('A chair goes by standing, the old man\'s regard, your own house if the old man is of it, your wits, your presence and the years served. When a chair is open, you can put your name about, win a patron, answer a rival and take the old man\'s test.');
    notes.push('A soldier does not jump the capos to the top. When a chair above falls empty the capos stand for it first, and standing only decides among men of the same rank.');
    return { rank: 'Soldier', headline: 'Soldier to capo is a chair, and somebody has to leave it empty.', lines, notes, thread: mine?.id };
  }
  const b = per(w, o.boss);
  if (p.rank === 'capo') {
    lines.push({ label: 'Your crew', ok: true, note: `${members(w, o).filter((q) => q.capo === p.id).length} men run with you, and what they earn goes up through you.` });
    lines.push({ label: "The old man's regard", ok: !!b && loyalty(w, b.id, p.id) >= 8, note: b ? `${nm(b)}: ${loyalty(w, b.id, p.id)}.` : 'No boss.' });
    notes.push('The underboss and the consigliere are the old man\'s to name, from the capos. When a boss dies the table stands for the chair: underboss first, then consigliere, then the capos, and standing decides among men of the same rank.');
    return { rank: 'Capo', headline: 'A capo waits for the table to open above him, and makes very sure he is the man everybody looks at.', lines, notes };
  }
  if (p.rank === 'underboss' || p.rank === 'consigliere') {
    notes.push('When the chair falls empty, the table stands for it. The underboss is heir by custom, the consigliere next, then the capos. Standing, backing and blood decide among them. The ones who lose remember.');
    return { rank: rankWord(p), headline: 'The chair is one funeral away, and everybody at the table knows it.', lines, notes };
  }
  return { rank: 'Boss', headline: 'There is nobody above you. There are only the men below, counting your years.', lines, notes };
}

export { he, him, yearOf };
