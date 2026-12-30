// Skirmish: two crews from different outfits who keep running into each other. A truck is taken, a bar pays two masters,
// a man is beaten leaving a club. Each side answers, the old men try to talk, and either it is put away or somebody dies
// and the grudge between the outfits, which every other part of the game reads, goes up another notch. Left alone, this is
// how most wars begin.
import { rules } from '../ext';
import type { Outfit, Person, Thread, World } from '../types';
import { age, has, isAlive, isJailed, remember, skill, type Ctx } from '../world';
import { Cap, nm } from '../text';
import { beating } from '../acts';
import { startScheme } from '../schemes';
import { atWar } from '../ops';
import { members } from '../outfits';
import { esteem, fmtMonth, hoodName, slight, year } from '../scenekit';
import { anew } from '../again';
import { close, go, heatBy, isMe, live, me, news, openThread, per, registerArc, say, threadsOf, vary, type Arc, type TAct, type TOpt } from './kit';

const pct = (x: number) => Math.round(Math.max(0.12, Math.min(0.92, x)) * 100);
const dice = (c: Ctx, p: number) => c.rng.chance(p / 100);
/** What the street's quarrels do to the old accounts between outfits. Kept small on purpose: these are the stories of what is already
 *  happening, and must not push the city towards war on their own. Blows add a little, sit-downs take away. */
const grudge = (from: Outfit | undefined, to: Outfit | undefined, n: number) => { if (from && to) { (from.grudges ??= {})[to.id] = Math.max(0, (from.grudges[to.id] ?? 0) + (n > 0 ? Math.ceil(n * 0.4) : Math.floor(n * 0.8))); } };

/** What the words need: the two of them (`a` may be the player, and is "you" then), their outfits, and what it was about. They are always men (see `seed`). */
interface K {
  a: Person; b: Person; you: boolean;
  A: string; B: string; AA: string; BB: string;
  /** "Vito's" or "your", for short and in full; he and his; and says or say. */
  As: string; AAs: string; he: string; his: string; says: string;
  oa: string; ob: string; oas: string;
  /** The neighbourhood that it happened in, the year, and the word for what began it: "a truck". */
  hood: string; y: number; was: string;
}
type Line = (q: K) => string;
interface Cause { key: string; title: string; was: string; hurt: number; so?: (c: Ctx) => boolean; third: Line }

const inSummer = (c: Ctx) => ['May', 'June', 'July', 'August', 'September'].includes(fmtMonth(c.w.day).split(' ')[0]);
/** What was on the truck: whatever was worth taking that year. */
const load = (y: number) => (y < 1934 ? 'forty crates of Canadian whiskey' : y < 1941 ? 'four hundred silk shirts' : y < 1946 ? 'sixty sides of beef' : y < 1956 ? 'nine thousand pairs of nylons' : y < 1972 ? 'two hundred television sets' : y < 1988 ? 'three hundred leather coats' : y < 2002 ? 'five hundred video recorders' : 'six hundred telephones');

const CAUSES: Cause[] = [
  { key: 'truck', title: 'A truck and a sleepy driver', was: 'a truck', hurt: 10,
    third: (q) => `One of ${q.oas} trucks went missing between the pier and the warehouse, with ${load(q.y)} and a driver who now says he was asleep. ${q.AA} ${q.says} it was ${q.BB}'s men. ${q.BB} says it was the pier, and the pier says it was the driver.` },
  { key: 'bar', title: 'Paid twice', was: 'a bar', hurt: 8,
    third: (q) => `A bar owner in ${q.hood} has been paying both ${q.oa} and ${q.ob}, and each of them was sure of being the only one. ${q.AA} and ${q.BB} turned up in his back room on the same Thursday, and he spent an hour in the cellar with the pickles.` },
  { key: 'beaten', title: 'Only dancing', was: 'a broken nose', hurt: 12,
    third: (q) => `One of ${q.AAs} boys was beaten leaving a club in ${q.BB}'s part of town. He says he didn't start it. He says he was only dancing. He's two hundred and forty pounds, with a broken nose, and nobody wants to be the one to laugh.` },
  { key: 'runner', title: 'Under the awning', was: 'a corner', hurt: 8,
    third: (q) => `${q.BB}'s men have been taking bets on ${q.AAs} corner, under ${q.his} own awning. A runner was told to move along. He moved along to the nearest phone and made a call.` },
  { key: 'funeral', title: 'Twenty minutes at a funeral', was: 'a funeral', hurt: 6,
    third: (q) => `At a funeral on the south side the cars of ${q.oa} and ${q.ob} blocked each other in for twenty minutes, and neither driver would back up. The widow walked to the cemetery. ${q.AA} and ${q.BB} stood on the steps and discussed the weather.` },
  { key: 'cop', title: 'A better restaurant', was: 'a sergeant', hurt: 10,
    third: (q) => `The sergeant who used to look away for ${q.AA} has started looking at ${q.his} corners instead, and eating at a better restaurant. Somebody is paying him more. ${q.you ? 'You think' : `${q.A} thinks`} it's ${q.BB}, and ${q.you ? 'have' : 'has'} said so to the sergeant's wife.` },
  // a fight over a job that was called off half way: watch.ts begins it, and it's never picked here
  { key: 'job', title: 'Both versions', was: 'a job', hurt: 8, so: () => false,
    third: (q) => `${q.BB} of ${q.ob} had a job planned, and ${q.you ? 'you' : `${q.AA} of ${q.oa}`} would not let it stand. The street has heard both versions, and each is kinder to its teller.` },
  { key: 'hall', title: 'Two brides', was: 'a wedding hall', hurt: 8,
    third: (q) => `Two weddings turned up at the same hall on Saturday, one of ${q.oas} and one from ${q.ob}. The caretaker had taken both deposits. The brides shared a mirror and got on very well. It was ${q.AA} and ${q.BB} who had to be separated.` },
  { key: 'linen', title: 'Napkins', was: 'some napkins', hurt: 8,
    third: (q) => `The restaurants in ${q.hood} have always had their tablecloths washed by ${q.ob}, and for a month now they've had them washed by ${q.oa} as well. Two vans come on a Monday. Last week ${q.BB}'s went home with ${q.AAs} napkins.` },
  { key: 'car', title: 'It pulls to the left', was: 'a car', hurt: 9,
    third: (q) => `${Cap(q.AAs)} car was gone from outside ${q.his} door for one night. It came back in the morning, washed, with a full tank, and a note to say that it pulls to the left. The handwriting is ${q.BB}'s.` },
  { key: 'ball', title: 'Safe at second', was: 'a ball game', hurt: 6, so: inSummer,
    third: (q) => `Men from ${q.oa} played men from ${q.ob} at baseball on Sunday, for the children's hospital. It was called off in the fifth, with the umpire up a tree. ${q.AA} ${q.says} ${q.BB} was out. ${q.BB} says he was safe, and he has been saying it since in other people's bars.` },
  { key: 'cart', title: 'Two receipts', was: 'a pretzel cart', hurt: 8,
    third: (q) => `A man who sells pretzels off a cart in ${q.hood} has two receipts in his apron, one from ${q.AAs} people and one from ${q.BB}'s, for the same corner and the same week. He'd like to know which of them he should show to the other.` },
  { key: 'cards', title: 'Better coffee', was: 'a card game', hurt: 9,
    third: (q) => `The card game that has sat in ${q.AAs} back room for six years got up on Friday and went two doors down, with its chairs, to ${q.BB}'s. They'd been told that the coffee was better. ${q.you ? 'You have' : `${q.A} has`} sent out for a cup of it.` },
  { key: 'nephew', title: `Somebody's nephew`, was: 'a nephew', hurt: 8,
    third: (q) => `A nephew of ${q.BB}'s has been telling people that he's with ${q.AA}, and eating on the strength of it in four restaurants. Nobody over here had ever met him. Now ${q.BB} wants to know who sent the boy home without his shoes.` },
];

// ---------------------------------------------------------------- the words
/** How it reached him: when it's his own, when the man is under him, and when it's a man of the same outfit who isn't. */
const OWN: Line[] = [
  () => `It is your corner, and your name is being said in rooms you are not in.`,
  () => `You've been asked about it by your barber, your grocer and the man who reads the meter, and you've told each of them that it's nothing.`,
  () => `Two of your own friends have stopped asking what you'll do about it, and begun to ask when.`,
  () => `You told it at supper, and told it well, and nobody laughed until you did.`,
];
const UNDER: Line[] = [
  (q) => `${q.A} is one of yours, and he's come to you with his hat in his hands.`,
  (q) => `${q.A} has told it to you twice now, and the second time there were two more men in it and a knife.`,
  (q) => `You had it from ${q.A}'s side, and then from somebody who was there. The two have only the weather in common.`,
  (q) => `${q.A} says that he can handle it himself. He has said so three times, and he's still in your doorway.`,
  (q) => `${q.A} would like a word from you about it, and he has told you which word.`,
];
const BESIDE: Line[] = [
  (q) => `${q.A} has been round to ask what you'd do.`,
  (q) => `Everybody who eats with ${q.A} is in it now, and on Thursday you ate with ${q.A}.`,
  (q) => `You were in the room when ${q.A} heard. He put his fork down, and then he picked it up again and finished, and you liked that less.`,
  (q) => `${q.A} has told the table that he's letting it go. Nobody at the table believed him, and you were nearest.`,
];
const SENT: Line[] = [
  (q) => `One of ${q.B}'s boys went home with a split lip and a message, and walked into his mother's kitchen to explain it. Nobody saw who sent him, and everybody knew.`,
  (q) => `A car of theirs went into the river on Saturday, with nobody in it. The keys were posted back to ${q.BB} in a clean envelope.`,
  (q) => `Somebody had a word with one of ${q.B}'s boys in an alley. It was one word, and it took twenty minutes.`,
  (q) => `${q.BB} came down on Sunday and found his front door standing against the wall of the house, beside the hole. Nothing had been taken.`,
];
const BOTCHED: Line[] = [
  (q) => `It went wrong. A man was seen, a car was remembered, and a little old lady on the second floor had the licence plate. ${q.B} has the name now. It will be answered.`,
  () => `They went to the wrong house. It belongs to a piano teacher, and she has described them very well.`,
  () => `One of them left his coat behind. It has his name in it. His mother sews his name in his coats.`,
  (q) => `${q.B}'s people were expecting it, and had made coffee. Your man came home with a black eye and one of their cups.`,
];
const AGREED: Line[] = [
  (q) => `It went quietly, over espresso. ${q.B} said it was his men and not his word, and that he would speak to them, and that he had a nephew who would be speaking to them hardest.`,
  (q) => `The man you sent turned out to have known ${q.BB}'s mother. They talked about her for an hour. The business took four minutes, at the door.`,
  (q) => `${q.BB} sent your man home with a message and a salami. The message was that he was sorry for your trouble. It was a good salami.`,
  () => `They met half way, on a bridge, in the wind, and neither could hear the other. They'd nodded at all of it before they got inside.`,
];
const NOT_AGREED: Line[] = [
  (q) => `${q.B} listened, nodded, stirred his coffee, and smiled. It was the smile of a man who has agreed to nothing and wants you to see him not agreeing.`,
  (q) => `${q.BB} heard your man out with the radio on. At the part about an apology he turned it up.`,
  (q) => `Your man was kept waiting for two hours, and then told that ${q.BB} had gone home before he came.`,
  (q) => `“Tell him I said hello,” said ${q.BB}. Your man waited for the rest of it. There wasn't any.`,
];
const LET_LIE: Line[] = [
  () => `You said it was not worth the trouble. The boys who work the street heard you say it, and you can count on them to remember it at the worst time.`,
  () => `You said that these things happen. “To us,” said somebody at the back.`,
  () => `You let it lie. By the end of the week there were two jokes about it, and you'd been told one of them.`,
  () => `You said that you had other things to do, and you did them. Nobody spoke to you while you were doing them.`,
];
/** The other side answers. `As` door, table and street: his, or the player's own. */
const ANSWER: [string, Line][] = [
  ['Their turn', (q) => `${q.ob} have answered. It landed at ${q.As} door, so to speak: a window, a tyre, a man pushed up against a wall and told what his mother's name was.`],
  ['A good deal of fish', (q) => `Somebody put fish through ${q.As} letter box, a good deal of it, early in the week. It wasn't found until Friday. ${q.B} has been heard to ask how the air is over here.`],
  [`Somebody else's table`, (q) => `Four of ${q.BB}'s men had supper on Saturday in the place where ${q.A} always ${q.you ? 'eat' : 'eats'}. They had ${q.his} table. They left a very large tip, and said who it was from.`],
  ['In order of size', (q) => `${Cap(q.As)} car was found on Sunday with its wheels off, and the wheels beside it in a row, polished. ${q.B}'s cousin does wheels.`],
  ['Glue', (q) => `Somebody has put glue in the lock of every door on ${q.As} street. The neighbours have been told that it's ${q.B} they have to thank, and why.`],
  ['A return', (q) => `One of ${q.As} boys was put on a night train in his underwear, with a ticket. The ticket was a return. ${q.B} says that he isn't an animal.`],
  ['Nothing written on it', (q) => `A brick came through ${q.As} window with nothing written on it. It has been turned over several times. ${q.B} was asked, and said that it should speak for itself.`],
  ['They brought chairs', (q) => `Two men from ${q.ob} sat across the road from ${q.As} house on Sunday, from nine until midnight, and looked at it. They'd brought chairs.`],
];
const OVER_WHAT: Line[] = [
  (q) => `It began with ${q.was}.`,
  (q) => `People have to be reminded by now that it was about ${q.was}.`,
  (q) => `That's for ${q.was}, or for what was said about ${q.was}.`,
  (q) => `All this over ${q.was}, says the priest, and both sides have told him that he wasn't there.`,
  (q) => `Somebody ought to add up what has been spent by now, on ${q.was}, and nobody wants to be handed the pencil.`,
];
const PAST_IT: Line[] = [
  () => `It is not the kind of thing that goes away now.`,
  () => `They meant it to be seen from the street.`,
  () => `There's nobody left who thinks it's funny.`,
];
const NOT_YET: Line[] = [
  () => `It could still go away, if everybody is very polite.`,
  () => `Nobody was killed, and somebody had taken trouble to see that nobody was.`,
  () => `It could be left at that. People have left worse.`,
];
const HIT_BACK: Line[] = [
  () => `You sent men. A man was taken out of his car, spoken to at length, and put back in it a good deal worse. By morning everyone will know whose crew did it, because you wanted them to.`,
  () => `You sent four men to a pool hall at closing time. The hospital on the south side has had to send out for plaster.`,
  () => `A place of theirs was taken to pieces on Friday, very thoroughly, and the pieces were left on the sidewalk in order of size. The man who was minding it is in the hospital.`,
  () => `It took six minutes. One of theirs will be living on soup for a month.`,
];
const ASKED_FOR: ((q: K, top: boolean) => string)[] = [
  (_q, top) => `You sent word ${top ? 'across' : 'upstairs'} that the two sides should meet. It will take a week, and a great many telephone calls, and somebody will want a favour.`,
  () => `Word went over, and word came back. They'll meet. They want to know who's bringing the wine, and if it'll be opened in front of them.`,
  () => `Everybody agrees that there should be a sit-down. They've been a week over who sits with his back to the door.`,
  () => `An old man who is trusted by both sides, and owes money to both, is going to see about a table.`,
];
const TOOK_IT: Line[] = [
  () => `You took it, and waited. Some of the men will not forgive it, and they will tell you in the club. Some will thank you in a year, if they are alive.`,
  () => `You had the damage put right, and said nothing, and paid the man what he asked. He'd have talked less if you'd argued.`,
  () => `You took it. Somebody asked if you were all right, and he meant it, and that was the worst of the week.`,
  () => `You told them all to go home and sleep on it. There's a light on in every house.`,
];
/** Where they sit down: `B` is whoever speaks for the other side. */
const TABLE: [string, (q: K, man: string) => string][] = [
  ['Neutral ground', (q, man) => `A table has been taken at the back of a restaurant, neutral ground, with the owner's cousin guarding the kitchen door. ${man} will be there, and you will sit for ${q.oa}. Somebody will give something up. The only question is who gets seen giving it.`],
  [`At the undertaker's`, (q, man) => `It's to be at the undertaker's, after hours, because that's the one place where everybody behaves. ${man} has asked for tea. You're to speak for ${q.oa}. There are twelve chairs, and a door at the back that nobody has asked about.`],
  ['The ferry', (q, man) => `It took eleven telephone calls, and it's to be on the ferry, going over and coming back, so that nobody can walk out of it. ${man} will speak for them and you for ${q.oa}. ${man} gets seasick, and has said so in advance.`],
  ['Small chairs', (q, man) => `They wanted your place and you wanted theirs, so it's a school, on a Saturday, in a room with small chairs. You're there for ${q.oa}. ${man} got there first, and has the teacher's.`],
  ['Over the bakery', (q, man) => `It's set for five in the morning, over the bakery, when nobody is awake enough to shout. ${man} will be there, and you speak for ${q.oa}. There'll be rolls.`],
];
const GAVE: Line[] = [
  () => `You gave them the corner and the apology, and took the quiet. The boys who wanted a fight will say you went soft.`,
  () => `You gave them a newsstand. They'd come for a good deal more than a newsstand, but you stood up to give it, with both hands, and then they had to stand up too.`,
  () => `You said that there had been a mistake, and didn't say whose. They looked at each other, and took it. On the way out one of them asked you whose.`,
  () => `They wanted Tuesdays, on one street. You let them have Tuesdays. It was written on the back of an envelope, and everybody signed it except the man whose envelope it was.`,
];
const GAVE_NEWS: Line[] = [
  (q) => `${q.oa} and ${q.ob} sat down at one table on Thursday and got up from it friends, or at least not enemies.`,
  (q) => `It's settled between ${q.oa} and ${q.ob}. It was about ${q.was}, and it took three hours, and they shook hands on it.`,
  (q) => `${q.oa} and ${q.ob} have put it away. It's quiet on both sides, and each has let it be known that it won.`,
];
const HELD: ((q: K, man: string) => string)[] = [
  () => `You gave nothing, and they could not make you. The table broke up with a handshake and a long look. A chair fell over on the way out, and every man there put a hand in his coat.`,
  () => `You said no four times, each time more politely. After the fourth they asked you how your family was.`,
  (_q, man) => `You'd brought nothing to give them, and said so, and turned out your pockets. ${man} was the first to laugh, and after that it was only a matter of finding the right coats.`,
];
const NOT_HELD: ((q: K, man: string) => string)[] = [
  () => `You gave nothing, and neither did they. The table broke up without a handshake, and each side waited for the other to go out first. It is not over.`,
  (q) => `You held your ground, and so did they, and it was the same ground. That went on for hours. Then somebody said something about ${q.was}.`,
  (_q, man) => `They put their coats on while you were still speaking. ${man} came back for a glove, and said how nice it had been to meet you.`,
];

// what other men do about it, when nobody asks the player
const CALLED: Line[] = [
  (q) => `${Cap(q.AAs)} men called on one of ${q.BB}'s places on Saturday night and drank a lot, and left without breaking anything, and the cash register was lighter.`,
  (q) => `${q.AA} sent ${q.BB} a wreath, with his name spelled wrong on the ribbon.`,
  (q) => `Somebody let the air out of every car outside ${q.BB}'s on Friday. ${q.AA} ${q.you ? 'were' : 'was'} at a christening at the time, and ${q.you ? 'have' : 'has'} told everybody so.`,
];
const SENT_WORD: Line[] = [
  (q) => `${q.AA} sent word to ${q.BB}, by an old fellow who is liked on both sides and sells them both cigars. Something was said about misunderstandings. Somebody mentioned a wedding.`,
  (q) => `${q.AA} and ${q.BB} have been seen at the same barber's, in neighbouring chairs, with towels on their faces, talking.`,
  (q) => `${q.AA} and ${q.BB} have spoken on the telephone. It was a short call. Each has told his people that the other one rang.`,
];
const NOTHING_DONE: Line[] = [
  () => `Nothing was done, and both crews noticed.`,
  (q) => `${q.AA} ${q.says} it wants thinking about. ${q.BB} has been told, and is waiting to hear what comes of the thinking.`,
  (q) => `Nothing has come of it yet. ${Cap(q.AAs)} men have begun to go home in twos.`,
];
const THEY_HIT: Line[] = [
  (q) => `${q.BB}'s men answered on Tuesday. A man from ${q.oa} is in the hospital with a story about falling down a flight of stairs, and nobody can find the stairs.`,
  (q) => `A man from ${q.oa} was found on a bench on Wednesday, sitting up very straight, with both arms in plaster and a newspaper open in front of him.`,
  (q) => `${q.BB} has answered. There's a man in ${q.oa} who has to drink through a straw. He has a good deal to say about it, and he'll have to wait.`,
];
const WORD_UP: Line[] = [
  () => `Word went up on both sides that this had gone far enough. A sit-down was asked for. The old men said they would see, which means they are checking who owes who.`,
  (q) => `There's to be a sit-down over ${q.was}. Both sides say that it was the other side's idea.`,
  (q) => `Somebody's uncle has been going back and forth between ${q.oa} and ${q.ob}, and wearing out his shoes. There's talk of a table.`,
];
const QUIET: Line[] = [
  () => `It went quiet. Nobody said why. Somebody's wife got a new fur.`,
  (q) => `Nobody has said a word about ${q.was} for a fortnight. People have begun to sit on their front steps again.`,
  (q) => `It has died down. ${q.AA} and ${q.BB} passed each other in the street on Monday, both studying the same cloud.`,
];
const PEACE: Line[] = [
  (q) => `The old men of ${q.oa} and ${q.ob} sat down over a late dinner and put it away, between the veal and the cheese. Whatever each gave, neither is saying.`,
  (q) => `${q.oa} and ${q.ob} have shaken hands on ${q.was}. It took until two in the morning, and somebody had to be got out of bed to unlock the door for them.`,
  (q) => `The old men have divided it down the middle between ${q.oa} and ${q.ob}. There was an odd dollar, and it's gone to the church.`,
];
const PEACE_NEWS: Line[] = [
  (q) => `${q.oa} and ${q.ob} sat down over a late dinner and settled whatever it was. Nobody says what it was. Everybody says the veal was good.`,
  (q) => `${q.oa} and ${q.ob} have settled it. It was about ${q.was}, to begin with.`,
  (q) => `The old men of ${q.oa} and ${q.ob} were in the same room on Thursday until two in the morning, and everybody who went in came out.`,
];
const BROKE_UP: Line[] = [
  () => `The sit-down broke up before the coffee. Nobody shook hands. It is worse than before, because now everybody has said what they think.`,
  (q) => `They sat down, and got as far as ${q.was}, and stood up again.`,
  () => `The sit-down lasted as long as the soup did. Each side says that the other walked out, and they're both right.`,
];
/** `x` is the one it was done to, and `ox` his outfit; `oy` is the other one. */
type Hurt = (q: K, x: string, ox: string, oy: string) => string;
const BLOOD: Hurt[] = [
  (q, x) => `${x} ${x === 'you' ? 'were' : 'was'} beaten half to death on a Sunday night, in ${x === 'you' ? 'your' : 'his'} good coat. Everyone understands that the matter between ${q.oa} and ${q.ob} is no longer a matter between two crews.`,
  (q, x) => `They found ${x} in a doorway. It had begun with ${q.was}, and nobody at the hospital could be got to believe it.`,
  (_q, x, ox, oy) => `${x} went out for cigarettes, and it was morning before anybody from ${ox} found ${x === 'you' ? 'you' : 'him'}. Nobody from ${oy} has been out for anything since.`,
];
const BLOOD_NEWS: Hurt[] = [
  (_q, _x, ox, oy) => `A man from ${ox} was beaten almost to death behind a club on the south side. The street says it was ${oy}. The street is rarely wrong about this kind of thing, and never in a hurry to say so to a cop.`,
  (q, _x, ox) => `A man from ${ox} is in the hospital, and won't say who put him there. It began with ${q.was}.`,
  (_q, _x, ox, oy) => `Somebody from ${ox} was left in the road on Sunday night. ${oy} have sent no flowers, and that was noticed.`,
];
const KILLING: Line[] = [
  (q) => `${q.AA} has made up his mind about ${q.BB}. The men who know him have stopped asking what he's doing Thursday.`,
  (q) => `${q.AA} has paid what he owes at the barber's, and the baker's, and the tailor's. He has never done that before. ${q.BB} ought to be told.`,
];
const STOOD_DOWN: Line[] = [
  () => `Both sides stood down in the same week. Each claims the other blinked first.`,
  (q) => `It's over. A man from ${q.ob} helped a man from ${q.oa} push his car on Monday, and they were both embarrassed.`,
  (q) => `Both sides have let it drop. It came to a month, four windows and a tooth, over ${q.was}.`,
];

// what he does about it from the page
const BETWEEN: Line[] = [
  () => `You carried a word each way, and neither was what it had been when it left. You sanded a little off each one. By Friday the two of them were talking about the weather.`,
  (q) => `You told ${q.A} that ${q.B} was sorry, and ${q.B} that ${q.A} was. Neither had said so. They've both been very gracious about it.`,
  () => `You had supper with one of them, and a late supper with the other. You've put on seven pounds, and nobody has been hurt since Tuesday.`,
];
const NOT_BETWEEN: Line[] = [
  () => `You tried, and both sides decided you were the other side's man. You spent the evening eating alone.`,
  () => `They heard you out, on both sides, and both sides asked who was paying you.`,
  (q) => `You took a note from ${q.A} to ${q.B}. You'd have done better to read it first.`,
];
const PUSHED: Line[] = [
  () => `A word here and a word there, and the temperature went up a notch. Nobody knows who turned the dial.`,
  () => `You told a man that you'd heard nothing about it. You told him twice, in a low voice.`,
  (q) => `You mentioned to one of ${q.A}'s friends what ${q.B} had said about ${q.A}'s singing. ${q.B} has never heard ${q.A} sing.`,
];
const CAUGHT: Line[] = [
  () => `It was traced to you. Both crews know who has been talking, and neither is talking to you.`,
  () => `Your name came back to you by way of a waiter. He'd had it from both tables.`,
  () => `You'd told it to a man who tells his brother everything, and the brother is on the other side.`,
];

const sides = (c: Ctx, t: Thread): { a: Person; b: Person; oa: Outfit; ob: Outfit } | undefined => {
  const a = per(c.w, t.a), b = per(c.w, t.b), oa = t.outfit !== undefined ? c.w.outfits[t.outfit] : undefined, ob = t.other !== undefined ? c.w.outfits[t.other] : undefined;
  return a && b && oa && ob && isAlive(a) && isAlive(b) && !oa.dissolved && !ob.dissolved ? { a, b, oa, ob } : undefined;
};
const causeOf = (t: Thread) => CAUSES.find((x) => x.key === t.vars.cause) ?? CAUSES[0];
/** Everything that the words of it need to know. */
function told(c: Ctx, t: Thread, s: { a: Person; b: Person; oa: Outfit; ob: Outfit }): K {
  const { a, b, oa, ob } = s, you = isMe(c, a), [A, B] = a.first !== b.first ? [a.first, b.first] : a.last !== b.last ? [a.last, b.last] : [nm(a), nm(b)];
  return {
    a, b, you, A: you ? 'you' : A, B, AA: you ? 'you' : nm(a), BB: nm(b), As: you ? 'your' : `${A}'s`, AAs: you ? 'your' : `${nm(a)}'s`, he: you ? 'you' : 'he', his: you ? 'your' : 'his', says: you ? 'say' : 'says',
    oa: oa.name, ob: ob.name, oas: `${oa.name}'${oa.name.endsWith('s') ? '' : 's'}`, hood: hoodName(c.w, b), y: year(c.w), was: causeOf(t).was,
  };
}

/** Is he one of the player's own, or the player's to answer for? */
const under = (p: Person, a: Person) => p.rank === 'boss' || p.rank === 'underboss' || p.rank === 'consigliere' || p.id === a.capo;
/** Is the player close enough to be asked: in a's outfit, and either above him or in his crew? */
function invited(c: Ctx, t: Thread, a: Person): boolean {
  const p = me(c);
  if (!p || isMe(c, a) || p.outfitId !== t.outfit || isJailed(c.w, p)) return false;
  return under(p, a) || (p.capo !== undefined && p.capo === a.capo) || (p.rank === 'capo');
}

const skirmish: Arc = {
  kind: 'skirmish', noun: 'A skirmish', cap: 3,
  name: (c, t) => { const s = sides(c, t); return s ? `${s.oa.name} and ${s.ob.name}` : 'A skirmish'; },
  line: (c, t) => {
    const s = sides(c, t);
    if (!s) return 'It has run its course.';
    const { was } = causeOf(t), say = {
      incident: [`it's ${was}, and neither side will let it lie`, `something was done about ${was}, and nobody calls it an accident`],
      answer: ['each side has had its answer, and each says the other started it', `it has got past ${was}, and both sides are keeping count`],
      parley: ['the old men are trying to talk it down', `there's to be a table, and ${was} will be on it`],
    }[t.stage] ?? ['somebody is going to be hurt', `${was} has come to this, and it isn't finished`];
    return `${nm(s.a)} of ${s.oa.name} and ${nm(s.b)} of ${s.ob.name}: ${vary(t, 'line', say)}.`;
  },
  mine: (c, t) => isMe(c, per(c.w, t.a)),
  over: (c, t) => {
    const s = sides(c, t);
    if (!s) return 'one of them is gone';
    if (atWar(c.w, s.oa.id, s.ob.id)) return 'war';
    if (s.a.outfitId !== s.oa.id || s.b.outfitId !== s.ob.id) return 'one of them left';
    return undefined;
  },
  seed: (c) => {
    const { w, rng } = c;
    const p = me(c);
    if (!p || !isAlive(p)) return;
    const o1 = p.outfitId !== null ? w.outfits[p.outfitId] : undefined;
    const outfits = Object.values(w.outfits).filter((o) => !o.dissolved);
    // the player's own outfit most often, then a pair elsewhere for the street to talk about
    const pairs: { oa: Outfit; ob: Outfit; s: number }[] = [];
    for (const oa of outfits) {
      if (oa.id !== o1?.id && !rng.chance(0.25)) continue;
      for (const ob of outfits) {
        if (ob.id === oa.id) continue;
        const g = (oa.grudges?.[ob.id] ?? 0) + (ob.grudges?.[oa.id] ?? 0);
        const share = oa.turf.some((h) => ob.turf.includes(h)) ? 12 : 0;
        if (g + share < 12 || atWar(w, oa.id, ob.id) || live(w, 'skirmish').some((t) => (t.outfit === oa.id && t.other === ob.id) || (t.outfit === ob.id && t.other === oa.id))) continue;
        pairs.push({ oa, ob, s: 1 + g * 0.1 + share * 0.2 + (oa.id === o1?.id ? 3 : 0) });
      }
    }
    const pick = rng.weighted(pairs, (x) => x.s);
    if (!pick || !rng.chance(0.15)) return;
    const { oa, ob } = pick;
    const pa = members(w, oa).filter((q) => q.tier === 'full' && q.sex === 'm' && q.rank !== 'boss' && !isJailed(w, q) && age(w, q) >= 18);
    const pb = members(w, ob).filter((q) => q.tier === 'full' && q.sex === 'm' && q.rank !== 'boss' && !isJailed(w, q) && age(w, q) >= 18);
    if (!pa.length || !pb.length) return;
    const a = oa.id === o1?.id && isAlive(p) && p.rank !== 'boss' && rules.ownQuarrels(w) && rng.chance(0.5) ? p : rng.pick(pa);
    const b = rng.pick(pb);
    // not what these two outfits have been through already, and not what the last six were about
    const all = threadsOf(w).filter((t) => t.kind === 'skirmish'), had = new Set(all.filter((t) => (t.outfit === oa.id && t.other === ob.id) || (t.outfit === ob.id && t.other === oa.id)).map((t) => t.vars.cause));
    const lately = all.sort((x, y) => y.since - x.since).slice(0, 6).map((t) => t.vars.cause), can = CAUSES.filter((x) => (x.so ? x.so(c) : true)), fresh = can.filter((x) => !had.has(x.key) && !lately.includes(x.key));
    const cause = rng.pick(fresh.length ? fresh : can);
    const t = openThread(c, 'skirmish', { a: a.id, b: b.id, c: a.capo ?? oa.boss, outfit: oa.id, other: ob.id, stage: 'incident', wait: [20, 55], heat: 18, vars: { cause: cause.key } });
    grudge(oa, ob, cause.hurt);
    remember(w, a.id, b.id, { kind: 'slight', act: 'crossed_his_crew', w: cause.hurt });
    say(c, t, cause.third(told(c, t, { a, b, oa, ob })));
  },
  beat: (c, t) => {
    const { w } = c;
    const s = sides(c, t);
    if (!s) return undefined;
    const { a, b, oa, ob } = s;
    const cause = causeOf(t);
    const you = isMe(c, a);
    const ask = you || invited(c, t, a);
    const p = me(c);
    const q = told(c, t, s), top = p?.rank === 'boss';
    const nerve = p ? skill(p, 'nerve') : 8, cun = p ? skill(p, 'cunning') : 8, pres = p ? skill(p, 'presence') : 8;
    const tell = (c2: Ctx, salt: string, list: Line[]) => anew(c2, `skir.${salt}`, list)(q);
    const mk = (key: string, label: string, wt: number, f: (c2: Ctx) => string, next: string | undefined, wait: [number, number] = [25, 55]): TOpt => ({ key, label, w: wt, run: (c2) => { const out = f(c2); if (next && !t.done) go(c2, t, next, wait); return out; } });

    if (t.stage === 'incident') {
      if (ask) return {
        stamp: 'THE STREET', art: 'alley', me: true, title: cause.title,
        text: `${cause.third(q)} ${vary(t, 'how', you ? OWN : p && under(p, a) ? UNDER : BESIDE)(q)}`,
        opts: [
          { key: 'message', label: 'Send a message they will understand', hint: `Nerve ${nerve}. Somebody gets hurt, and they answer.`, w: 1, facts: { odds: pct(0.5 + (nerve - 8) * 0.04), basis: `Nerve ${nerve}`, good: 'they know you answered, and your crew sees it', bad: 'you were seen, and it is yours to answer for' },
            run: (c2) => { const ok = dice(c2, pct(0.5 + (nerve - 8) * 0.04)); grudge(ob, oa, ok ? 8 : 14); heatBy(t, ok ? 14 : 22); if (p && ok) p.standing += 1; go(c2, t, 'answer', [20, 45]); return ok ? tell(c2, 'sent', SENT) : tell(c2, 'botched', BOTCHED); } },
          { key: 'talk', label: `Send a man to talk to ${q.B}`, hint: `Cunning ${cun}, or presence ${pres}. Quiet. It might work.`, w: 2, facts: { odds: pct(0.45 + (Math.max(cun, pres) - 8) * 0.035), basis: `${cun >= pres ? 'Cunning' : 'Presence'} ${Math.max(cun, pres)}`, good: 'the old men on both sides hear that you are reasonable', bad: 'they take it for fear' },
            run: (c2) => { if (dice(c2, pct(0.45 + (Math.max(cun, pres) - 8) * 0.035))) { heatBy(t, -14); grudge(oa, ob, -4); go(c2, t, 'parley', [25, 50]); return tell(c2, 'agreed', AGREED); } heatBy(t, 8); go(c2, t, 'answer', [20, 45]); return tell(c2, 'notagreed', NOT_AGREED); } },
          { key: 'ignore', label: 'Let it lie, for now', hint: 'Nobody can say you started it. Some will say you let it start.', w: 2, run: (c2) => { heatBy(t, 6); if (p && !you) slight(c2.w, a, p, 'did_nothing', 5); go(c2, t, 'answer', [30, 60]); return tell(c2, 'lie', LET_LIE); } },
        ],
      };
      return { stamp: 'THE STREET', art: 'alley', title: 'It will be answered', text: '', opts: [
        mk('answer', `${nm(a)} answers it`, 1 + (has(a, 'hotblooded') || has(a, 'proud') ? 2 : 0), (c2) => { grudge(ob, oa, 8); heatBy(t, 14); return tell(c2, 'called', CALLED); }, 'answer', [20, 45]),
        mk('talk', `${nm(a)} sends word to ${nm(b)}`, 1 + (has(a, 'cautious') ? 2 : 0), (c2) => { heatBy(t, -12); grudge(oa, ob, -3); return tell(c2, 'word', SENT_WORD); }, 'parley', [25, 50]),
        mk('ignore', 'Nothing is done', 1, (c2) => { heatBy(t, 6); return tell(c2, 'nothing', NOTHING_DONE); }, 'answer', [30, 60]),
      ] };
    }
    if (t.stage === 'answer') {
      if (ask && t.heat >= 25) {
        const [title, answer] = vary(t, 'answer', ANSWER);
        return {
          stamp: 'THE STREET', art: 'car', me: true, title,
          text: `${answer(q)} ${vary(t, 'over', OVER_WHAT)(q)} ${vary(t, 'heat', t.heat >= 50 ? PAST_IT : NOT_YET)(q)}`,
          opts: [
            { key: 'hit', label: 'Hit back, properly', hint: 'Somebody goes to hospital. The old men on both sides hear about it.', w: 1, run: (c2) => { grudge(ob, oa, 12); heatBy(t, 20); if (p) p.standing += 1; if (!t.done) go(c2, t, 'blood', [10, 30]); return tell(c2, 'hit', HIT_BACK); } },
            { key: 'sitdown', label: 'Ask the old men for a sit-down', hint: 'It says you are reasonable. It might also say you are scared.', w: 2, run: (c2) => { heatBy(t, -8); go(c2, t, 'parley', [15, 35]); return anew(c2, 'skir.asked', ASKED_FOR)(q, top); } },
            { key: 'wait', label: 'Take it and wait', hint: 'It costs you standing with the boys who want a fight.', w: 1, run: (c2) => { heatBy(t, 4); if (p && !you) slight(c2.w, a, p, 'did_nothing', 4); go(c2, t, 'parley', [25, 50]); return tell(c2, 'took', TOOK_IT); } },
          ],
        };
      }
      return { stamp: 'THE STREET', art: 'car', title: 'The answer', text: '', opts: [
        mk('hit', 'They hit back', 1 + Math.round(t.heat / 25), (c2) => { grudge(ob, oa, 10); heatBy(t, 16); return tell(c2, 'theyhit', THEY_HIT); }, 'blood', [15, 40]),
        mk('sitdown', 'The old men ask for a sit-down', 1 + Math.round((100 - t.heat) / 30), (c2) => { heatBy(t, -8); return tell(c2, 'wordup', WORD_UP); }, 'parley', [15, 35]),
        mk('lie', 'It dies down', 1, (c2) => { heatBy(t, -10); return tell(c2, 'quiet', QUIET); }, 'parley', [30, 60]),
      ] };
    }
    if (t.stage === 'parley') {
      const od = members(w, ob).find((x) => x.rank === 'boss'), man = od ? nm(od) : 'Their man';
      if (ask && p && (p.rank === 'capo' || p.rank === 'underboss' || p.rank === 'consigliere' || p.rank === 'boss')) {
        const [title, table] = vary(t, 'table', TABLE);
        return {
          stamp: 'THE SIT-DOWN', art: 'table', me: true, title, text: table(q, man),
          opts: [
            { key: 'give', label: 'Give them something small', hint: 'A corner, a promise. It ends it.', w: 3, run: (c2) => { grudge(oa, ob, -10); grudge(ob, oa, -14); close(c2, t, 'truce', 'A sit-down ended it.'); news(c2, t, tell(c2, 'gavenews', GAVE_NEWS), 2, true); return tell(c2, 'gave', GAVE); } },
            { key: 'hold', label: 'Hold your ground', hint: 'It makes you look strong. It might not end it.', w: 1, run: (c2) => { heatBy(t, 8); if (dice(c2, 50)) { grudge(oa, ob, -5); close(c2, t, 'truce', 'They backed down.'); return anew(c2, 'skir.held', HELD)(q, man); } go(c2, t, 'blood', [10, 30]); return anew(c2, 'skir.notheld', NOT_HELD)(q, man); } },
          ],
        };
      }
      return { stamp: 'THE SIT-DOWN', art: 'table', title: 'A sit-down', text: '', opts: [
        mk('peace', 'It is settled', 1 + Math.round((100 - t.heat) / 20), (c2) => { grudge(oa, ob, -10); grudge(ob, oa, -10); close(c2, t, 'truce', 'The old men settled it.'); news(c2, t, tell(c2, 'peacenews', PEACE_NEWS), 1); return tell(c2, 'peace', PEACE); }, undefined),
        mk('fail', 'It breaks up badly', 1 + Math.round(t.heat / 25), (c2) => { heatBy(t, 12); grudge(oa, ob, 6); grudge(ob, oa, 6); return tell(c2, 'broke', BROKE_UP); }, 'blood', [10, 30]),
      ] };
    }
    // blood: whoever is the hotter of the two does it, and it's told of the one that it was done to
    const does = has(a, 'hotblooded') || t.heat > 60 ? a : b, x = does === a ? b : a, ox = x === a ? oa.name : ob.name, oy = x === a ? ob.name : oa.name;
    return { stamp: 'THE STREET', art: 'alley', title: 'Blood', text: '', opts: [
      mk('beating', 'A man is badly hurt', 1, (c2) => { beating(c2, does, x); grudge(oa, ob, 14); grudge(ob, oa, 14); close(c2, t, 'blood', 'Blood was drawn.'); news(c2, t, anew(c2, 'skir.bloodnews', BLOOD_NEWS)(q, nm(x), ox, oy), 2, true); return anew(c2, 'skir.blood', BLOOD)(q, isMe(c2, x) ? 'you' : nm(x), ox, oy); }, undefined),
      // (never for the player's own quarrel: nobody makes up his mind for him about a killing)
      mk('kill', 'A man is killed', !you && t.heat >= 75 && (has(a, 'ruthless') || has(b, 'ruthless')) ? 1 : 0, (c2) => { startScheme(c2, 'murder', a, b, 'the skirmish', { noRecruit: true }); grudge(oa, ob, 20); grudge(ob, oa, 20); close(c2, t, 'killing', 'It ended in a killing.'); return tell(c2, 'killing', KILLING); }, undefined),
      mk('stand', 'Both sides stand down', 1.5, (c2) => { heatBy(t, -25); grudge(oa, ob, -6); close(c2, t, 'put away', 'They stood down.'); return tell(c2, 'stood', STOOD_DOWN); }, undefined),
    ] };
  },
  acts: (c, t) => {
    const s = sides(c, t), p = me(c);
    if (!s || !p || isMe(c, s.a)) return [];
    const mine = p.outfitId === t.outfit || p.outfitId === t.other;
    const pres = skill(p, 'presence'), nerve = skill(p, 'nerve'), q = told(c, t, s);
    return [
      { key: 'talk', label: 'Go between them', hint: `Presence ${pres}. A quiet word with both sides. 2h.`, hours: 2, off: !mine, req: !mine ? 'Not your quarrel' : undefined,
        run: (c2) => { if (dice(c2, pct(0.4 + (pres - 8) * 0.04))) { heatBy(t, -18); esteem(c2.w, s.a, p, 'went_between', 6); esteem(c2.w, s.b, p, 'went_between', 6); return anew(c2, 'skir.between', BETWEEN)(q); } heatBy(t, 5); return anew(c2, 'skir.notbetween', NOT_BETWEEN)(q); } },
      { key: 'press', label: 'Push it along', hint: `Nerve ${nerve}. A word in the wrong ear. If you are seen, both sides know it was you. 1h.`, hours: 1, off: !mine, req: !mine ? 'Not your quarrel' : undefined,
        run: (c2) => { heatBy(t, 14); if (dice(c2, 25)) { slight(c2.w, s.a, p, 'stirred_it', 6); slight(c2.w, s.b, p, 'stirred_it', 6); return anew(c2, 'skir.caught', CAUGHT)(q); } return anew(c2, 'skir.pushed', PUSHED)(q); } },
    ] satisfies TAct[];
  },
};
registerArc(skirmish);
