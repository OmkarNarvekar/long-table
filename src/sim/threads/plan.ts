// Plan: a campaign against another outfit, told as the months before the blow rather than the blow. A boss who wants a
// rival's ground scouts it, finds a man inside, sees who will stand aside, waits for a reason or makes one, and then
// moves. The player can run one (from the table), be sent to do a part of one, or be on the receiving end and hear it
// coming. Other bosses run them too, and the player hears how they go.
import type { Outfit, Person, Thread, World } from '../types';
import { age, has, isAlive, isJailed, loyalty, remember, skill, type Ctx } from '../world';
import { an, first, nm, his, him, he, He, numberWord } from '../text';
import { declareWar, atWar, inTruce, startOp } from '../ops';
import { startScheme } from '../schemes';
import { outfitStrength } from '../family';
import { members } from '../outfits';
import { venuesOf } from '../street';
import { addHeat } from '../law';
import { esteem, fmtMonth, price, slight, year } from '../scenekit';
import { anew } from '../again';
import { bump, close, go, heatBy, isMe, live, me, news, num, openThread, per, registerArc, say, vary, type Arc, type TAct, type TOpt } from './kit';

const pct = (x: number) => Math.round(Math.max(0.12, Math.min(0.92, x)) * 100);
const dice = (c: Ctx, p: number) => c.rng.chance(p / 100);
const money = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`;
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** Kept small on purpose: a plan is the story of how a war comes about, and must not push the city towards one on its own. */
const grudge = (from: Outfit | undefined, to: Outfit | undefined, n: number) => { if (from && to) (from.grudges ??= {})[to.id] = Math.max(0, (from.grudges[to.id] ?? 0) + (n > 0 ? Math.ceil(n * 0.4) : Math.floor(n * 0.8))); };

const sides = (c: Ctx, t: Thread): { o: Outfit; x: Outfit; a?: Person; b?: Person } | undefined => {
  const o = t.outfit !== undefined ? c.w.outfits[t.outfit] : undefined, x = t.other !== undefined ? c.w.outfits[t.other] : undefined;
  if (!o || !x || o.dissolved || x.dissolved) return undefined;
  const a = per(c.w, t.a), b = per(c.w, t.b);
  return { o, x, a: a && isAlive(a) ? a : undefined, b: b && isAlive(b) ? b : undefined };
};
/** The man who would lead a thing against them: the best capo or soldier, not a man at the top. */
function leaderFor(c: Ctx, o: Outfit): Person | undefined {
  const m = members(c.w, o).filter((p) => (p.rank === 'capo' || p.rank === 'soldier') && !isJailed(c.w, p) && p.id !== c.w.player.charId);
  return m.sort((p, q) => (skill(q, 'nerve') + q.standing / 10 + (q.rank === 'capo' ? 3 : 0)) - (skill(p, 'nerve') + p.standing / 10 + (p.rank === 'capo' ? 3 : 0)))[0];
}
const ratioOf = (w: World, o: Outfit, x: Outfit) => outfitStrength(w, o) / Math.max(1, outfitStrength(w, x));
/** How ready the plan is, 0 to 100: what is known, who is inside, who will stand aside, against how the two outfits stack up. */
const readiness = (w: World, t: Thread, o: Outfit, x: Outfit) => Math.max(0, Math.min(100, Math.round(num(t, 'intel') * 9 + num(t, 'inside') * 14 + num(t, 'cover') * 10 + (num(t, 'reason') ? 14 : 0) + (ratioOf(w, o, x) - 1) * 25)));
const wordOf = (r: number) => (r >= 75 ? 'ready' : r >= 50 ? 'almost ready' : r >= 25 ? 'taking shape' : 'hardly begun');

// ---------------------------------------------------------------- the words
/** What they need to know. `x` is the other outfit, whichever side it's on ("the Aiello Boys", so a line never makes it do anything in the singular), and `xs` is "the Aiello Boys'". `k` is the one over the player who hears about it, or sends him: nobody, if that's
 *  the player himself. `foe` is whoever is at the head of the others, and `m` is a man that it's about. */
interface W { x: string; xs: string; k?: Person; foe?: Person; m?: Person; n: number; y: number; cold: boolean }
type Line = (q: W) => string;
const theirs = (n: string) => `${n}'${n.endsWith('s') ? '' : 's'}`;
const the = (p: Person | undefined) => (p ? nm(p) : 'the old man');
const hh = (p: Person | undefined) => (p ? he(p) : 'he'), HH = (p: Person | undefined) => (p ? He(p) : 'He'), hs = (p: Person | undefined) => (p ? his(p) : 'his'), hm = (p: Person | undefined) => (p ? him(p) : 'him');

/** Another outfit is planning against his, and he hears of it twice: once while they look for a reason, and once when it's close. */
const HEARD_FIRST: [string, Line][] = [
  ['Somebody is counting', (q) => `A fellow who owes you ten dollars and has a cousin on the other side tells you that men from ${q.x} have been counting your trucks. He said it fast, in a doorway, with his collar up, and didn't wait to be thanked.`],
  ['Across from the club', (q) => `The window cleaner says that there's a room across from the club where they pay him to leave the glass dirty. He saw a chair in there, and a pair of field glasses, and a man from ${q.x} eating a pear.`],
  ['What time the last car goes out', (q) => `The night man at the garage has had his drinks bought for him all week, by people who wanted to know what time the last car goes out. He told them. In the morning he thought about it, and came to you. They were from ${q.x}.`],
  ['A boy with a pencil', (q) => `A boy of twelve has been drawing the front of the club, every day for a week, with the doors marked. He isn't bad. A man from ${q.x} gives him ${q.y < 1960 ? 'a quarter' : 'five dollars'} a picture. He offered to do you one for the same.`],
  ['He used the past tense', (q) => `At a wake on Sunday an old man from ${q.x} shook your hand, and held on to it, and said that he'd always been fond of you people. He used the past tense. He looked sorry about it.`],
];
const HEARD_CLOSE: [string, Line][] = [
  ['A price for four', (q) => `The undertaker says that ${q.x} has asked what he'd charge for four, all at once. He asked them who was ill. Nobody was ill, they said.`],
  ['The good silver', (q) => `The wives of ${q.x} have gone to the country, with the children and the good silver, all in the one afternoon. A cab driver told you. He'd never carried so much silver.`],
  ['Has he done something', (q) => `Nobody from ${q.x} has been to the track since Sunday, or the barber's, or anywhere that they'd have to sit with their backs to a door. The barber has asked you if he's done something.`],
  ['Thirty sandwiches', (q) => `There's a delicatessen that serves ${q.x}. It has an order for thirty sandwiches, every night until further notice, to go to a warehouse with its lights off.`],
  [`Who'd be in on Thursday`, (q) => `Somebody rang the club last night and asked who'd be in on Thursday. He had a list, and went through it, very politely. The call came from a bar that belongs to ${q.x}.`],
];
const TOLD_HIM: Line[] = [
  (q) => `${the(q.k)} listened and said nothing, and by Friday there were two more men on the door, both large, one of them eating an orange.`,
  (q) => `${the(q.k)} asked who else you'd told. Nobody, you said. ${HH(q.k)} gave you a chair to sit in while ${hh(q.k)} made some calls, and sent out for a sandwich for you.`,
  (q) => `“I know,” said ${the(q.k)}, who didn't. ${HH(q.k)} had the locks changed that afternoon, and sent you the first key.`,
  (q) => `${the(q.k)} had you say it again, to three men with pencils. They got all of it down but the name.`,
];
/** There's nobody over him to take it to: he sees to it himself. */
const SAW_TO_IT: Line[] = [
  () => `You put two more on the door, both large, one of them eating an orange. You had your chair moved away from the window, and sat in it, and had it moved again.`,
  () => `You had the locks changed, and gave out six keys. By supper there were nine.`,
  () => `You told everybody to go about in pairs. They've been getting stuck in doorways ever since, but in pairs.`,
  () => `You sent the bookkeeper home with the books, and two men home with the bookkeeper. His wife has put them in the front room, with the good chairs.`,
];
const CALLED_OFF: Line[] = [
  () => `You went to see them, and said you had heard, and what you would do about it, and what you would not. It was a long half hour, with coffee nobody drank.`,
  (q) => `You asked them to their faces. They were shocked. They were so shocked that nobody from ${q.x} has been seen on your street since.`,
  () => `You took them a cake, and told them what you knew over a slice of it. They said that there'd been a misunderstanding. They had two slices each.`,
  () => `You parked across from their front door and sat there with the window down until somebody came out to ask. You told him. He went in, and after a while he came out again and said that he couldn't think who'd given you that idea, and it wouldn't happen.`,
];
const SMILED_AT: Line[] = [
  () => `You went, and said it, and they smiled and offered you a pastry. It is not clear that you helped.`,
  () => `They heard you out. “Who told you that?” they said. It was the only thing they wanted to know, and they asked it four ways.`,
  () => `They denied it in the front room, all seven of them, standing up. You could hear somebody in the back room, moving boxes.`,
  () => `They laughed, and walked you to your car, and one of them looked at the number of it.`,
];
const TOLD_NOBODY: Line[] = [
  () => `You told nobody. It was the kind of thing a man hopes is nothing, and he hopes it every night at three in the morning.`,
  () => `You kept it to yourself. You did start going home by the other street.`,
  () => `You said nothing to anybody, and at supper you changed your seat for one with a wall behind it.`,
  () => `You said nothing. On Friday you were asked if you'd heard anything, and you said no, and were looked at for a second longer than usual.`,
];

/** The player is sent to look at the other side: it's somebody else's plan, and nobody tells him so. */
const SENT: Line[] = [
  (q) => `${the(q.k)} wants somebody to sit outside ${q.xs} warehouse for three nights and write down who goes in, who comes out, and who carries what. ${HH(q.k)} didn't say why. ${q.cold ? 'It will be cold. Bring a thermos.' : `It's you, and it's a car with no windows that open.`}`,
  (q) => `There's a room to let over a fish shop, across from ${q.xs} trucks. ${the(q.k)} has taken it for a week, in your name. There's a chair in it, and a pencil on the chair, and the fish.`,
  (q) => `${the(q.k)} has got you three nights washing dishes, in a kitchen with a window. The window looks out on ${q.xs} back door. ${HH(q.k)} wants to know who goes in, and what they're carrying when they come out, and ${hh(q.k)} hopes you'll be careful with the glasses.`,
  (q) => `${the(q.k)} has given you a dog. It isn't yours to keep. You're to walk it past ${q.xs} front door, mornings and evenings, for a week, and write down who's coming out.`,
  (q) => `${the(q.k)} wants a list of whatever belongs to ${q.x}, and the times that it moves. You've been picked because you have a face that nobody can describe. ${HH(q.k)} tried, to show you.`,
];
const GOOD_LIST: Line[] = [
  () => `You sat in a borrowed Ford, then a bakery window, then a bar that served coffee like warm tar. You wrote down fifty names and two numbers that mattered. It went upstairs with your name on top.`,
  () => `Nothing happened for two nights. On the third a man came out with a bag, and looked both ways, and didn't look up. You'd written down the two nights as well, and it was the two nights they liked.`,
  () => `You did it in four different coats. Nobody looked at you twice. One of them asked you for a light, and you had his name before it went out.`,
  () => `You came back with eleven pages, and a map, and what the night man has in his sandwiches. It was read out upstairs. They left out the sandwiches.`,
];
const SEEN: Line[] = [
  (q) => `A man in a doorway looked at you too long. You went home and wrote down what you could. It wasn't enough, and ${q.x} have a new reason to lock the doors and buy a dog.`,
  (q) => `On the second night somebody brought you out a cup of coffee, with the compliments of ${q.x}. It had the right amount of sugar in it.`,
  () => `You'd got a good half of it when a window went up, and a voice asked if you'd like to borrow a pen.`,
  (q) => `A policeman moved you on, and wrote down your name. There's somebody in ${q.x} with a friend who reads what policemen write down.`,
];
const LOUD: Line[] = [
  () => `You were done in a night and a half, and sloppy. There is a list. There is also an angry man at the warehouse with a flashlight.`,
  () => `You went in by the front and asked for a man who doesn't exist. While they were looking for him you counted the trucks. They've stopped looking for him now.`,
  (q) => `You had most of it by midnight, by asking people. They told you. They also told ${q.x} that you'd asked.`,
  () => `You got up on a wall to see better. You did see better, and so did a man on another wall.`,
];
const HANDED_ON: Line[] = [
  () => `You gave it to a boy, and the boy did what boys do: ate a sandwich and fell asleep. It is a poor list. Nobody will remember who gave it to him.`,
  () => `You gave a boy a dollar and a pencil. He brought back the pencil.`,
  () => `The boy you sent has written down every car that passed for three nights, in both directions. It's a beautiful piece of work. There isn't a name in it.`,
  () => `You gave it to a boy, who gave it to his sister. Hers is the best handwriting that has ever gone up those stairs. She'd made most of it up.`,
];

/** The player's own plan, step by step. The looking round comes more than once in one plan, and so does the waiting. */
const LEAVE: Line[] = [
  (q) => `A capo doesn't move against another outfit without leave. One who does has started something bigger than a capo. ${the(q.k)} will want to hear it from you, and ${hh(q.k)}'ll want to hear why, over a plate of something, with ${hs(q.k)} napkin tucked in.`,
  (q) => `${the(q.k)} is at ${hs(q.k)} table until four on a Thursday, and can be spoken to between the fish and the coffee. You've an idea about ${q.x}, and a napkin with the numbers on it.`,
  (q) => `You've been carrying it about for a week, and two people have asked if your back was bad. It's ${q.x}, and it can't start until ${the(q.k)} has said yes.`,
];
const GIVEN_LEAVE: Line[] = [
  (q) => `${the(q.k)} heard you out, asked two questions, wiped ${hs(q.k)} mouth, and said to go on, and to tell ${hm(q.k)} nothing until you had something to tell.`,
  (q) => `${the(q.k)} went on eating. “Is it a good idea?” ${hh(q.k)} said. You said that it was. “Then I didn't hear it,” ${hh(q.k)} said, and passed you the bread.`,
  (q) => `${the(q.k)} made you tell it backwards, from the end to the beginning, and stopped you once. Then ${hh(q.k)} asked what you needed.`,
];
const REFUSED: Line[] = [
  (q) => `${the(q.k)} said the time wasn't right, in the voice that means it isn't your place. You won't be asked to dinner for a while.`,
  (q) => `${the(q.k)} asked who'd put the idea into your head. You said that nobody had. ${HH(q.k)} said that ${hh(q.k)} could believe that.`,
  (q) => `${the(q.k)} folded up the napkin with your numbers on it, and put it in ${hs(q.k)} pocket, and asked after your family.`,
];
const ALOUD: Line[] = [
  () => `You said you had only been thinking aloud. Nobody believed it. They did believe you had the sense to stop.`,
  (q) => `You asked ${the(q.k)} about ${hs(q.k)} knee instead. It took an hour.`,
  () => `You went home and thought about it until the milk came. Then you thought about something else.`,
];
const COUNTING: [string, Line][] = [
  ['What they have', () => `You know a little. A plan is made of things you know, and you don't know where they keep the money, or who carries it, or what time the bar shuts.`],
  ['A sheet of paper', (q) => `There's a sheet of paper in your drawer with ${q.x} at the top of it and ${q.n === 0 ? 'nothing' : q.n === 1 ? 'one line' : `${numberWord(q.n)} lines`} underneath. You'd like a longer sheet.`],
  ['A Sunday drive', (q) => `You drove past ${q.xs} front doors on Sunday, at the speed of somebody looking for a restaurant. The curtains were drawn. You still don't know who has the keys.`],
  [`What isn't on the list`, (q) => `You know what ${q.foe ? nm(q.foe) : 'their bookkeeper'} drinks, and what ${hh(q.foe)} tips. You don't know what ${hh(q.foe)} has in the back, or who counts it, or who'd be the first to miss it.`],
  ['A map', (q) => `Somebody sold you a map of ${q.xs} places for ten dollars. It has a sea serpent on it. You'll have to do it yourself.`],
];
const EYES: Line[] = [
  () => `Your boys came back with a phone book's worth: where they keep it, who carries it, and when the bar closes, and what the bartender's wife is called.`,
  () => `Your boys have it by the hour: who opens up, who comes with the money, who goes home by way of somebody else's wife. One of them has drawn the stairs.`,
  () => `You had a man at a window for three weeks with a bag of peanuts. He knows the whole house by its coats now, and he has put on nine pounds.`,
  () => `Two boys sold papers on their corner for a month. They have a list for you, and eleven dollars of profit that they'd like to keep.`,
];
const EYES_SEEN: Line[] = [
  (q) => `Your boys came back with a phone book's worth of places and hours. One of them was seen, buying a paper he didn't read, and it's known over there now that somebody is counting.`,
  (q) => `You got your list. ${q.x} got one as well. They have your two boys on it, and the car, and what the boys had for lunch.`,
  () => `One of your boys was asked in, very politely, and given a cup of coffee, and asked who was paying him. He came home with most of what you wanted, and without his shoes.`,
];
const BOUGHT: Line[] = [
  (q) => `Two men who hear everything were glad to tell you some of it, and gladder to take the money. You know now who owes ${q.x}, and who is afraid of them, and who owes money to both.`,
  () => `The bartender will tell you anything, and the bookmaker will tell you what it's worth. Between them you've had who is late with his envelope over there, and who only says that he is.`,
  (q) => `You've bought a bartender. He came with a bookmaker, who came with a notebook. Three men from ${q.x} are in it, for two horses and a dentist.`,
  () => `The bartender wrote it all down on the backs of coasters. You've had them put in order. It takes up the whole of a kitchen table, and there isn't a good man in it.`,
];
const LISTENED: Line[] = [
  () => `You listened at three tables and a christening. You learned something. It is amazing what men say in front of a fellow they think is eating.`,
  (q) => `You went to a wake for a man you'd never met, and sat among his friends. By the second hour you knew what a driver gets from ${q.x}.`,
  () => `You had a haircut on their side of town. The barber had views. You tipped him for each of them.`,
  (q) => `You sat behind two men from ${q.x} at the ${q.y < 1950 ? 'pictures' : 'movies'}, and they talked all the way through. You couldn't tell anybody how it ended.`,
];
const INSIDE_MAN: Line[] = [
  (q) => (q.m ? `Plans fail because somebody on the other side knew, and work because somebody didn't. ${nm(q.m)} of ${q.x} is a ${has(q.m, 'greedy') ? 'greedy' : 'tired'} ${q.m.rank}, and ${he(q.m)}'s stopped believing in the man ${he(q.m)} works for. ${He(q.m)} talks about ${his(q.m)} pension.` : `Plans fail because somebody on the other side knew, and work because somebody didn't. There is nobody obvious.`),
  (q) => (q.m ? `${nm(q.m)} of ${q.x} had lunch alone on Tuesday, for the third week running. ${He(q.m)}'s ${an(q.m.rank)} ${q.m.rank} over there, and used to have company. ${has(q.m, 'greedy') ? `${He(q.m)} added the bill up twice and left a nickel.` : `${He(q.m)} left most of it.`}` : `You had somebody watch who eats alone at ${q.x}. Nobody does. They're very fond of each other over there.`),
  (q) => (q.m ? `You want somebody who hangs ${his(q.m)} coat up in ${q.xs} own hall. ${nm(q.m)}, ${an(q.m.rank)} ${q.m.rank}, has been telling a barmaid what ${he(q.m)}'d do if ${he(q.m)} ran it. The barmaid tells everybody.` : `You want somebody who hangs a coat up in ${q.xs} own hall. You've been through the coats, one by one, and they all seem to be happy there.`),
];
const TURNING: Line[] = [
  (q) => `You sent word to ${first(q.m)} through a man who knows a man who owes a man. It is on the Threads page, with the other schemes.`,
  (q) => `There's a man who'll have a word with ${first(q.m)} at the dentist's, where nobody looks at who's sitting next to him. It's on the Threads page, with the other schemes.`,
  (q) => `You've sent ${first(q.m)} a very good ham, with no card. When ${q.m ? he(q.m) : 'he'} asks who it's from there'll be somebody standing there. It's on the Threads page, with the other schemes.`,
];
const SERGEANT: Line[] = [
  () => `A sergeant who used to be careful about your rivals has gone careless. He didn't say why. He took the envelope like it was the rent.`,
  () => `The sergeant counted it, and asked which nights you'd like him to have a cold.`,
  () => `He wouldn't take it in his hand. You had to leave it in his cap, and he had to go and look for his cap.`,
];
const BLIND: Line[] = [
  () => `You decided you would rather have nobody to be afraid of, inside or out. This is a way to sleep, and a worse way to wake up.`,
  () => `You went without. There's nobody over there who can sell you, and nobody who can tell you that they've bricked up the back door.`,
  () => `You kept the money. You've been wondering ever since what it would have bought.`,
];
const ASIDE: Line[] = [
  (q) => `Everybody has an opinion about a plan, and most of them have lunch with the man you're planning on. ${q.m ? `${nm(q.m)} has no love for ${q.x}, and every reason to see them made smaller. ` : ''}The Commission, if there is one, will want to say afterward that it had been told.`,
  (q) => `If you tell nobody, they'll all be hurt, and if you tell everybody, so will you. ${q.m ? `${nm(q.m)} is the likeliest: ${he(q.m)} crosses the street sooner than walk past one of ${q.xs} doors.` : `There's nobody that you'd call likely.`}`,
  (q) => `You drew it on a tablecloth, you at one end and ${q.x} at the other, and everybody else round the sides with a knife and fork. ${q.m ? `${nm(q.m)} was nearest the salt, and might be talked to.` : `Nobody was near the salt.`}`,
];
const STOOD_ASIDE: Line[] = [
  (q) => `${the(q.m)} said ${hh(q.m)} would see nothing, hear nothing, and be in Florida for the month. ${HH(q.m)} took the envelope as a courtesy and not a payment, and counted it twice.`,
  (q) => `${the(q.m)} asked what was in it for ${hm(q.m)}. You said. ${HH(q.m)} asked if there was any more in it than that, and there wasn't, and ${hh(q.m)} said all right.`,
  (q) => `“What plan?” said ${the(q.m)}, and put the envelope away. ${HH(q.m)}'d been asked not to know about it, and ${hh(q.m)}'d begun.`,
];
const PASSED_ON: Line[] = [
  (q) => `${the(q.m)} said ${hh(q.m)} would think about it. What ${hh(q.m)} thought about it, it turns out, ${hh(q.m)} told ${q.x}. They have heard you have been asking.`,
  (q) => `${the(q.m)} kept the envelope and wished you luck. The next morning ${hs(q.m)} car was outside ${q.xs} front door, with the engine still warm.`,
  (q) => `${the(q.m)} said that it was a terrible thing to ask, and that ${hh(q.m)}'d have to sleep on it. ${HH(q.m)} didn't sleep. ${q.x} had it by midnight.`,
];
const ALONE: Line[] = [
  () => `You asked nobody. It will be said afterwards that you should have, by the same men who would have said no.`,
  (q) => `You told nobody. They'll hear of it on the same day as ${q.x}, and every one of them will say that he'd wondered.`,
  () => `You kept it in the room. There are four people in the room. You've begun to count them when they come in, and again when they go out.`,
];
const REASONS: [string, Line][] = [
  ['A reason', (q) => `A war needs a reason, or at least something you can say at the funeral. ${q.foe ? `${nm(q.foe)} will not hand you one for free.` : 'Nobody will hand you one for free.'}`],
  ['The first line of it', () => `You have everything but the first line of it. Nobody will follow you because of a map and a bartender. They'd follow you over a broken window.`],
  ['Very inconvenient', (q) => `${q.x} couldn't have been nicer this month. One of them held a door for one of yours, and said good evening. It's very inconvenient.`],
  ['Hoping to be wronged', () => `Somebody has to have started it, and it can't have been you. You've been opening the paper every morning, hoping to be wronged.`],
  ['With compliments', (q) => `${q.foe ? nm(q.foe) : q.x} sent you a basket of fruit on Friday, out of politeness. You've been through it twice for something to be offended by.`],
];
const GOT_ONE: Line[] = [
  (q) => `A man from ${q.x} was caught where he had no business, and said something about you to the wrong person, in the wrong accent. It isn't much. It'll do.`,
  () => `One of theirs was sick on the steps of your club. He apologised, which you haven't mentioned to anybody.`,
  (q) => `Somebody from ${q.x} slapped a waiter, and the waiter turns out to have an uncle with you. You'd never met the uncle. You've had him to supper.`,
  () => `They've put a man of theirs in a doorway that has always been one of yours. He says he was only getting out of the rain. It wasn't raining.`,
];
const GOT_NONE: Line[] = [
  () => `Nothing came. They are being careful. It's a shame.`,
  () => `Another month of good manners. One of them brought back an umbrella.`,
  () => `Nothing that you could use. A truck of theirs did hit one of yours, but the driver got out and gave his name.`,
  () => `You waited. Some of yours asked some of theirs to a wedding, and they came, and danced with everybody's mother.`,
];
const STAGED: Line[] = [
  (q) => `One of ${q.xs} trucks burned on the pier. The fire department said a wiring fault, and said it looking at their boots. The street has decided whose fault it is.`,
  () => `A brick came through your own window with their name on a piece of paper round it. It's spelled right, which took some doing.`,
  () => `One of your men came in to supper with a black eye and two witnesses. It was a good black eye. It had cost you forty dollars.`,
];
const TRACED: Line[] = [
  (q) => `It was traced. They have a name over there, and it is yours, and they have written it on the wall in the club. They have a reason now. So do you, but yours is a worse one.`,
  () => `You had a brick put through your own window. There's a man over there who used to lay bricks, and he knows whose yard it came from.`,
  (q) => `You paid a boy to do it, and he did it, and then he went round to ${q.x} and asked if they'd pay him as well. They did.`,
];
const SNUBBED: Line[] = [
  () => `You offered, and they refused, and you let it be known who'd refused. It isn't much of a reason. It's enough of one.`,
  () => `You laid a table for twelve and sent them a card. They sent back to ask who else would be there, and while they were asking you had the table cleared, and told everybody that they'd never come.`,
  () => `They came, and you kept them waiting, and after an hour they walked out on you. That's how it's being told, without the hour.`,
];
const SEEN_THROUGH: Line[] = [
  () => `It was seen for what it was. Some of your own men were embarrassed, and looked at their shoes at the next table.`,
  () => `They came. They brought flowers. There was nobody there but a waiter, and he has told everybody about the flowers.`,
  (q) => `${q.foe ? nm(q.foe) : 'The oldest of them'} stood up and thanked you for it before you could leave the table. You had to stay for the cheese.`,
];
/** `m` is the man who'd lead it, and `n` how ready it is, out of a hundred. */
const BLOW: Line[] = [
  (q) => `You have done what can be done. By the old men's reckoning it is ${wordOf(q.n)} (${q.n} out of 100). What's left is the part nobody can plan, and it's yours.`,
  (q) => `The sheet of paper is full on both sides. Somebody has added it up at the bottom, and it comes to ${q.n} out of a hundred, and he has written “${wordOf(q.n)}” next to it and put his pencil down.`,
  (q) => `Four men are sitting in the back room with their coats on. It's ${wordOf(q.n)}, the way these things are counted: ${q.n} out of a hundred. They stopped talking when you came in.`,
];
const DECLARED: Line[] = [
  (q) => `It is war. ${q.n >= 50 ? 'You prepared well.' : 'You prepared as well as you could, which will have to do.'} The War Room has the rest.`,
  (q) => `It was said at nine o'clock, and by ten there wasn't a man from ${q.x} to be seen in the street. The War Room has the rest.`,
  () => `You said it once, standing up. Somebody went round and pulled the blinds down. The War Room has the rest.`,
];
const STOPPED: Line[] = [
  () => `You called it off. Nobody outside the room will ever know it was begun, so there's nobody you can tell.`,
  () => `You sent them home. They put their coats on slowly, in case you changed your mind by the door.`,
  () => `You burned the sheet of paper in the sink, and opened a window.`,
];

const HIT: ((lead: string, target: string) => string)[] = [
  (lead, target) => `${lead} has been given a name: ${target}. It is an operation now, and it will run its course.`,
  (lead, target) => `You wrote “${target}” on a piece of paper, and ${lead} read it, and ate it. You'd only meant it to go in the ashtray. It's an operation now.`,
];
const TAKE: ((lead: string, place: string) => string)[] = [
  (lead, place) => `${lead} has been given ${place}. It is an operation.`,
  (lead, place) => `${lead} asked for the keys to ${place}, and was told that those would have to be got from the people who have them. It is an operation.`,
];

/** Other people's plans, as the player hears of them: whoever is planning, against whom, and his or her. */
type Theirs = (A: string, x: string, his: string) => string;
const LOOKING: ((o: string, x: string) => string)[] = [
  (o, x) => `${o} have had men watching ${theirs(x)} places, in the same two cars, with the same two newspapers. It is not subtle.`,
  (o, x) => `Somebody from ${o} has taken a room across from ${theirs(x)} front door. He pays by the day, and he never puts the light on.`,
  (o, x) => `Men from ${o} have begun to have their hair cut at the same barber's as the men from ${x}. It's a long way to go for a haircut.`,
];
const PLACED: Theirs[] = [
  (A, x) => `It is said that ${A} has a man inside ${x}. Nobody can say who.`,
  (A, x, his) => `There's somebody at ${x} who has a new watch and can't say where he got it. ${A} buys ${his} watches by the dozen.`,
  (A, x) => `${A} knew on Tuesday what ${x} had decided on Monday night. There were five men in that room, and they've been looking at each other.`,
];
const NOBODY: Theirs[] = [
  (A) => `${A} didn't find a man, or didn't look, or looked and found a priest.`,
  (A, x) => `${A} offered money to somebody at ${x}, who took it, and bought everybody at ${x} a drink with it, and told them where it had come from.`,
];
const MADE_ONE: Theirs[] = [
  (_A, x) => `Something happened to one of ${theirs(x)} trucks, and everyone knows whose fault it's supposed to be, and nobody will say it to a cop.`,
  (A, x, his) => `${A} says that somebody from ${x} insulted ${his} doorman. Nobody can find anybody who heard it, except the doorman.`,
];
const SMALLER: Theirs[] = [
  (A, x) => `${A} thought better of it. Nobody knows why, and nobody in ${x} is about to ask.`,
  (A, x, his) => `${A} has sent ${his} men home and gone fishing. Nobody in ${x} believes in the fish.`,
  (A, x) => `${A} added it up again, and stopped, and has been very civil to ${x} ever since.`,
];

/** What is known of the other side, put three ways. */
function counted(c: Ctx, t: Thread, o: Outfit, x: Outfit): string {
  const { w } = c, foe = per(w, x.boss), r = ratioOf(w, o, x), men = members(w, x).length, places = venuesOf(w, x).length;
  const m = men === 1 ? 'one man' : `${numberWord(men)} men`, v = places === 1 ? 'one place' : `${numberWord(places)} places`, odds = <T,>(more: T, even: T, less: T) => (r >= 1.15 ? more : r >= 0.85 ? even : less);
  return vary(t, 'counted', [
    `${x.name}: ${m}, ${v}, ${foe ? `led by ${nm(foe)}` : 'with nobody at the head'}. By the old men's reckoning ${odds('you are stronger', 'you are about even, which is the worst kind of odds', 'they are stronger, and they know it')}.`,
    `They make it ${m} and ${v} for ${x.name}, with ${foe ? nm(foe) : 'nobody'} at the top of the stairs. ${odds('Laid side by side, yours is the longer list.', 'Laid side by side, the two lists come to the same.', 'Laid side by side, theirs is the longer list.')}`,
    `You've had ${x.name} counted: ${m}, ${v}. ${foe ? `${nm(foe)} sits at the head of it.` : 'Nobody sits at the head of it.'} ${odds('The man who did the counting would put money on you.', `The man who did the counting wouldn't bet either way.`, 'The man who did the counting asked if you were sure.')}`,
  ]);
}

/** The player starts one from the table. */
export function startPlan(c: Ctx, x: Outfit): string {
  const { w } = c;
  const p = me(c);
  if (!p || p.outfitId === null) return 'You have no outfit to plan with.';
  const o = w.outfits[p.outfitId];
  if (!o || x.id === o.id || x.dissolved) return 'There is nobody to plan against.';
  if (!['boss', 'underboss', 'consigliere', 'capo'].includes(p.rank)) return 'A plan against another family is not a soldier\'s to make.';
  if (atWar(w, o.id, x.id)) return 'You are already at war with them.';
  if (live(w, 'plan').some((t) => t.a === p.id || (t.outfit === o.id && t.other === x.id))) return 'There is already a plan on the table against them, or one of yours is running.';
  const approved = p.rank !== 'capo';
  openThread(c, 'plan', { a: p.id, b: x.boss, outfit: o.id, other: x.id, stage: approved ? 'scout' : 'approval', wait: [8, 20], heat: 10, vars: { intel: 0, inside: 0, cover: 0, reason: 0, player: 1 } });
  return approved ? `You told the table you wanted to know everything about ${x.name}, down to who sweeps up. It is on the Threads page.` : `You will have to take it to the old man before you take it anywhere else. It is on the Threads page.`;
}

const plan: Arc = {
  kind: 'plan', noun: 'A plan', cap: 5,
  name: (c, t) => { const s = sides(c, t); return s ? `${s.o.name} against ${s.x.name}` : 'A plan'; },
  line: (c, t) => {
    const s = sides(c, t);
    if (!s) return 'It is over.';
    const r = readiness(c.w, t, s.o, s.x);
    const owner = t.vars.player ? 'Yours' : '';
    return `${owner ? `${owner}: ` : ''}${s.o.name} against ${s.x.name}, ${wordOf(r)}. ${t.stage === 'approval' ? 'The old man hasn\'t heard of it yet.' : t.stage === 'scout' ? 'They are counting what the other side has.' : t.stage === 'inside' ? 'They want a man on the inside.' : t.stage === 'allies' ? 'They are seeing who\'ll look the other way.' : t.stage === 'pretext' ? 'They are waiting for a reason, or making one up.' : 'It is close.'}`;
  },
  mine: (c, t) => isMe(c, per(c.w, t.a)) && !!t.vars.player,
  over: (c, t) => {
    const s = sides(c, t);
    if (!s) return 'one of them is gone';
    if (atWar(c.w, s.o.id, s.x.id)) return 'war';
    if (t.vars.player && !isMe(c, per(c.w, t.a))) return 'passed';
    if (!t.vars.player && !s.a) return 'the man behind it is gone';
    return undefined;
  },
  seed: (c) => {
    const { w, rng } = c;
    const os = Object.values(w.outfits).filter((o) => !o.dissolved);
    const pairs: { o: Outfit; x: Outfit; s: number }[] = [];
    for (const o of os) {
      const boss = per(w, o.boss);
      if (!boss || !isAlive(boss) || boss.id === w.player.charId) continue;
      for (const k in o.grudges ?? {}) {
        const x = w.outfits[Number(k)];
        const g = o.grudges![Number(k)];
        if (!x || x.dissolved || g < 45 || atWar(w, o.id, x.id) || inTruce(w, o.id, x.id)) continue;
        if (live(w, 'plan').some((t) => (t.outfit === o.id && t.other === x.id) || (t.outfit === x.id && t.other === o.id))) continue;
        pairs.push({ o, x, s: g / 20 + (has(boss, 'ruthless') || has(boss, 'hotblooded') ? 2 : 0) });
      }
    }
    const pick = rng.weighted(pairs, (q) => q.s);
    if (!pick || !rng.chance(0.1)) return;
    const { o, x } = pick;
    const t = openThread(c, 'plan', { a: o.boss!, b: x.boss, outfit: o.id, other: x.id, stage: 'scout', wait: [30, 70], heat: 20, vars: { intel: 0, inside: 0, cover: 0, reason: 0 } });
    say(c, t, `${nm(per(w, o.boss)!)} has begun, quietly, to ask what ${x.name} has and where it keeps it, and who has the key, and whether he sleeps.`);
  },
  beat: (c, t) => {
    const { w } = c;
    const s = sides(c, t);
    if (!s) return undefined;
    const { o, x } = s;
    const P = me(c);
    const boss = per(w, o.boss), foe = per(w, x.boss);
    const r = readiness(w, t, o, x);
    const words: W = { x: x.name, xs: theirs(x.name), k: boss, foe, n: num(t, 'intel'), y: year(w), cold: ['November', 'December', 'January', 'February', 'March'].includes(fmtMonth(w.day).split(' ')[0]) };
    const tell = (c2: Ctx, salt: string, list: Line[], more: Partial<W> = {}) => anew(c2, `plan.${salt}`, list)({ ...words, ...more });

    // ------------------------------------------------ the player's own plan
    if (t.vars.player && P && isMe(c, per(w, t.a))) {
      const mk = (key: string, label: string, hint: string, wt: number, f: (c2: Ctx) => string, extra: Partial<TOpt> = {}): TOpt => ({ key, label, hint, w: wt, ...extra, run: (c2) => f(c2) });
      if (t.stage === 'approval') return {
        stamp: 'THE PLAN', art: 'table', me: true, title: 'The old man has to know', text: `${vary(t, 'leave', LEAVE)(words)} ${counted(c, t, o, x)}`,
        opts: [
          mk('ask', 'Put it to him straight', `Presence ${skill(P, 'presence')}, and what he thinks of you.`, 2, (c2) => { const ok = boss && dice(c2, pct(0.4 + (skill(P, 'presence') - 8) * 0.03 + loyalty(c2.w, boss.id, P.id) / 80)); if (ok) { go(c2, t, 'scout', [10, 25]); return tell(c2, 'leave', GIVEN_LEAVE); } if (boss) slight(c2.w, boss, P, 'overreached', 5); close(c2, t, 'refused', 'The old man would not have it.'); return tell(c2, 'refused', REFUSED); }, { facts: { odds: boss ? pct(0.4 + (skill(P, 'presence') - 8) * 0.03 + loyalty(w, boss.id, P.id) / 80) : 40, basis: `Presence ${skill(P, 'presence')}, and the old man's regard for you`, good: 'you have his leave', bad: 'you were told your place' } }),
          mk('drop', 'Say you were only thinking aloud', 'It is safe, and it is dull.', 1, (c2) => { close(c2, t, 'dropped', 'You let it drop.'); return tell(c2, 'aloud', ALOUD); }),
        ],
      };
      if (t.stage === 'scout') {
        const [title, looking] = vary(t, 'looking', COUNTING), learned = num(t, 'intel');
        return {
          // what they have is counted out once: after that he's told how far he has got
          stamp: 'THE PLAN', art: 'street', me: true, title, text: `${learned ? '' : `${counted(c, t, o, x)} `}${looking(words)}${learned && title !== 'A sheet of paper' ? ` ${learned === 1 ? 'One thing is' : `${cap(numberWord(learned))} things are`} known about ${x.name} so far.` : ''}`,
          opts: [
            mk('eyes', `Put eyes on their places (${money(price(w, 300))})`, 'Boys on corners, a man at a window. Somebody notices.', 2, (c2) => { P.wealth -= price(c2.w, 300); bump(t, 'intel', 2); go(c2, t, num(t, 'intel') >= 4 ? 'inside' : 'scout', [30, 60]); if (dice(c2, 20)) { grudge(x, o, 5); return tell(c2, 'seen', EYES_SEEN); } return tell(c2, 'eyes', EYES); }, { off: P.wealth < price(w, 300), req: P.wealth < price(w, 300) ? money(price(w, 300)) : undefined }),
            mk('buy', `Buy a bartender and a bookmaker (${money(price(w, 600))})`, 'They hear everything. They also talk, and they are not choosy about to whom.', 2, (c2) => { P.wealth -= price(c2.w, 600); bump(t, 'intel', 3); go(c2, t, num(t, 'intel') >= 4 ? 'inside' : 'scout', [30, 60]); return tell(c2, 'bought', BOUGHT); }, { off: P.wealth < price(w, 600), req: P.wealth < price(w, 600) ? money(price(w, 600)) : undefined }),
            mk('listen', 'Listen, and say nothing', 'Free. Slow.', 3, (c2) => { bump(t, 'intel', 1); go(c2, t, num(t, 'intel') >= 4 ? 'inside' : 'scout', [30, 60]); return tell(c2, 'listen', LISTENED); }),
          ],
        };
      }
      if (t.stage === 'inside') {
        const mark = members(w, x).filter((q) => q.tier === 'full' && q.sex === 'm' && q.rank !== 'boss' && q.rank !== 'underboss' && !isJailed(w, q)).sort((a, b) => (has(b, 'greedy') ? 6 : 0) - (has(a, 'greedy') ? 6 : 0) + loyalty(w, a.id, x.boss ?? -1) - loyalty(w, b.id, x.boss ?? -1))[0];
        return {
          stamp: 'THE PLAN', art: 'envelope', me: true, title: 'A man on the inside', text: `${vary(t, 'inside', INSIDE_MAN)({ ...words, m: mark })} ${counted(c, t, o, x)}`,
          opts: [
            mk('turn', mark ? `Turn ${first(mark)} (${money(price(w, 1500))})` : 'Turn a man', 'A scheme. It takes weeks, and he may talk. If it works, you have a man in their house.', 2, (c2) => { P.wealth -= price(c2.w, 1500); const sc = startScheme(c2, 'turn', P, mark!, 'the plan', { noRecruit: true }); sc.how = 'money'; t.vars.turnId = sc.id; bump(t, 'inside', 1); go(c2, t, 'allies', [30, 60]); return tell(c2, 'turning', TURNING, { m: mark }); }, { off: !mark || P.wealth < price(w, 1500), req: !mark ? 'Nobody' : P.wealth < price(w, 1500) ? money(price(w, 1500)) : undefined }),
            mk('cop', `Pay a policeman to look the other way (${money(price(w, 700))})`, 'Not a man inside. A man who will not see anything.', 1, (c2) => { P.wealth -= price(c2.w, 700); bump(t, 'cover', 1); go(c2, t, 'allies', [30, 60]); return tell(c2, 'sergeant', SERGEANT); }, { off: P.wealth < price(w, 700), req: P.wealth < price(w, 700) ? money(price(w, 700)) : undefined }),
            mk('none', 'Go without', 'It is cheaper. It is also blind.', 1, (c2) => { go(c2, t, 'allies', [30, 60]); return tell(c2, 'blind', BLIND); }),
          ],
        };
      }
      if (t.stage === 'allies') {
        const y = Object.values(w.outfits).filter((q) => !q.dissolved && q.id !== o.id && q.id !== x.id).sort((a, b) => (b.grudges?.[x.id] ?? 0) - (a.grudges?.[x.id] ?? 0))[0];
        const yb = y ? per(w, y.boss) : undefined;
        const ok = (pr: number) => dice(c, pr);
        void ok;
        return {
          stamp: 'THE PLAN', art: 'table', me: true, title: 'Who will stand aside', text: vary(t, 'aside', ASIDE)({ ...words, m: yb }),
          opts: [
            mk('ask', y ? `Ask ${yb ? first(yb) : y.name} to keep out of it (${money(price(w, 800))})` : 'Ask another outfit to keep out of it', `Presence ${skill(P, 'presence')}. An envelope, and a favour owed.`, 2, (c2) => { P.wealth -= price(c2.w, 800); if (dice(c2, pct(0.5 + (skill(P, 'presence') - 8) * 0.035 + ((y?.grudges?.[x.id] ?? 0) / 100)))) { bump(t, 'cover', 2); go(c2, t, 'pretext', [30, 60]); return tell(c2, 'aside', STOOD_ASIDE, { m: yb }); } grudge(x, o, 8); go(c2, t, 'pretext', [30, 60]); return tell(c2, 'passed', PASSED_ON, { m: yb }); }, { off: !y || P.wealth < price(w, 800), req: !y ? 'Nobody' : P.wealth < price(w, 800) ? money(price(w, 800)) : undefined }),
            mk('alone', 'Go without anyone\'s leave', 'Nobody to ask, nobody to tell.', 2, (c2) => { go(c2, t, 'pretext', [30, 60]); return tell(c2, 'alone', ALONE); }),
          ],
        };
      }
      if (t.stage === 'pretext') {
        const [title, reason] = vary(t, 'reason', REASONS);
        return {
          stamp: 'THE PLAN', art: 'alley', me: true, title, text: `${reason(words)} ${r >= 50 ? 'You have most of what you need.' : `You don't have all you need.`}`,
          opts: [
            mk('wait', 'Wait for them to give you one', 'They will. Men do, if you wait.', 3, (c2) => { if (dice(c2, 40)) { t.vars.reason = 1; go(c2, t, 'blow', [20, 50]); return tell(c2, 'got', GOT_ONE); } go(c2, t, 'pretext', [40, 80]); return tell(c2, 'none', GOT_NONE); }),
            mk('incident', 'Arrange an incident', `Cunning ${skill(P, 'cunning')}. A fire, a truck, a man's hat. If you're caught, you handed them the reason.`, 1, (c2) => { if (dice(c2, pct(0.5 + (skill(P, 'cunning') - 8) * 0.04))) { t.vars.reason = 1; grudge(o, x, 15); go(c2, t, 'blow', [20, 50]); return tell(c2, 'staged', STAGED); } grudge(x, o, 14); t.vars.reason = 0; go(c2, t, 'blow', [20, 50]); return tell(c2, 'traced', TRACED); }),
            mk('offer', 'Offer a sit-down, and break it', `Presence ${skill(P, 'presence')}. It makes them look scared, or you look crooked.`, 1, (c2) => { if (dice(c2, pct(0.45 + (skill(P, 'presence') - 8) * 0.04))) { t.vars.reason = 1; grudge(o, x, 12); go(c2, t, 'blow', [20, 50]); return tell(c2, 'snubbed', SNUBBED); } if (foe) slight(c2.w, foe, P, 'broke_the_table', 6); go(c2, t, 'blow', [20, 50]); return tell(c2, 'through', SEEN_THROUGH); }),
          ],
        };
      }
      // the blow
      const leader = leaderFor(c, o);
      const targets = members(w, x).filter((q) => q.rank === 'underboss' || q.rank === 'consigliere' || q.rank === 'capo');
      const place = venuesOf(w, x).sort((a, b) => b.tier - a.tier)[0];
      return {
        stamp: 'THE PLAN', art: 'car', me: true, title: 'The blow', text: `${vary(t, 'blow', BLOW)({ ...words, n: r })} ${counted(c, t, o, x)}`,
        opts: [
          mk('war', `Declare it, and take the war to ${x.name}`, `${r >= 50 ? 'You are as ready as you will ever be.' : 'You are not as ready as you would like.'} It is the whole thing.`, r >= 55 ? 3 : 1, (c2) => { const wr = declareWar(c2, o, x, `what ${x.name} has, and what was said`); close(c2, t, wr ? 'war' : 'blocked', wr ? 'It is war.' : 'It could not be made.'); return wr ? tell(c2, 'war', DECLARED, { n: r }) : 'It could not be made. There is a truce, or an understanding, or somebody\'s cousin. You will have to wait.'; }, { off: inTruce(w, o.id, x.id), req: inTruce(w, o.id, x.id) ? 'There is a truce' : undefined }),
          mk('hit', 'Take one of their men first', 'A killing, quietly, to see how they take it. The old men will know whose it was.', 1, (c2) => { const tg = targets[0]; if (leader && tg) { startOp(c2, o, 'hit', leader, { target: tg.id, player: true }); grudge(x, o, 20); close(c2, t, 'hit', 'A hit was sent.'); return anew(c2, 'plan.hit', HIT)(nm(leader), nm(tg)); } return 'You had nobody to send, or nobody worth sending at.'; }, { off: !leader || !targets.length, req: !leader ? 'Nobody to send' : !targets.length ? 'Nobody worth it' : undefined }),
          mk('take', 'Take one of their places', 'A takeover of a venue. Not war, officially. It nearly always turns into it.', 2, (c2) => { if (leader && place) { startOp(c2, o, 'takeover', leader, { venue: place.id, player: true }); grudge(x, o, 12); close(c2, t, 'takeover', 'A takeover was begun.'); return anew(c2, 'plan.take', TAKE)(nm(leader), place.name); } return 'There was nothing worth taking, or nobody to take it.'; }, { off: !leader || !place, req: !leader ? 'Nobody to send' : !place ? 'Nothing worth taking' : undefined }),
          mk('stop', 'Call it off', 'It has cost you something, and not everything.', 1, (c2) => { close(c2, t, 'called off', 'You called it off.'); return tell(c2, 'stopped', STOPPED); }),
        ],
      };
    }

    // ------------------------------------------------ the player is sent to do a part of somebody's plan, or hears of one against him
    const inO = P && P.outfitId === o.id && !isMe(c, per(w, t.a)) && !isJailed(w, P);
    const inX = P && P.outfitId === x.id && !isJailed(w, P);
    if (inO && t.stage === 'scout' && P!.rank !== 'boss' && P!.rank !== 'underboss') {
      const disc = skill(P!, 'discretion'), cun = skill(P!, 'cunning');
      const over = [P!.capo, o.boss].map((id) => per(w, id)).find((q) => isAlive(q) && q.id !== P!.id);
      return {
        stamp: 'THE PLAN', art: 'street', me: true, title: `${over ? first(over) : 'The old man'} wants to know about ${x.name}`, text: vary(t, 'sent', SENT)({ ...words, k: over }),
        opts: [
          { key: 'care', label: 'Do it carefully, in shifts', hint: `Discretion ${disc}. Slow, and cold.`, w: 3, facts: { odds: pct(0.55 + (disc - 8) * 0.04), basis: `Discretion ${disc}`, good: 'a list the old men will read, and your name on it', bad: 'you were seen, and ' + x.name + ' knows someone is counting' }, run: (c2) => { if (dice(c2, pct(0.55 + (disc - 8) * 0.04))) { bump(t, 'intel', 3); P!.standing += 2; if (boss) esteem(c2.w, boss, P!, 'did_the_watching', 8); go(c2, t, 'inside', [30, 60]); return tell(c2, 'list', GOOD_LIST); } grudge(x, o, 6); addHeat(P!, 6); bump(t, 'intel', 1); go(c2, t, 'inside', [30, 60]); return tell(c2, 'watched', SEEN); } },
          { key: 'fast', label: 'Do it fast, and loud', hint: `Cunning ${cun}. You get it done, and they notice you doing it.`, w: 1, run: (c2) => { bump(t, 'intel', 2); grudge(x, o, 8); P!.standing += 1; go(c2, t, 'inside', [30, 60]); return tell(c2, 'loud', LOUD); } },
          { key: 'pass', label: 'Give it to a boy', hint: 'Not your hands. Not your name. Not your fault.', w: 1, run: (c2) => { bump(t, 'intel', 1); go(c2, t, 'inside', [30, 60]); return tell(c2, 'handed', HANDED_ON); } },
        ],
      };
    }
    // He hears of it once while they look for a reason and once when it's close. When he has had his say the plan goes on, warned or not.
    if (inX && (t.stage === 'pretext' || t.stage === 'blow') && t.vars.heard !== t.stage) {
      const own = foe && isAlive(foe) && foe.id !== P!.id ? foe : undefined, near = t.stage === 'blow', w1: W = { ...words, x: o.name, xs: theirs(o.name), foe: boss, k: own };
      const [title, heard] = near ? vary(t, 'close', HEARD_CLOSE) : vary(t, 'first', HEARD_FIRST);
      const then = !near || !t.vars.did ? (own && !near ? vary(t, 'hasnt', [`${nm(own)} would want to hear it, if you tell ${him(own)}.`, `You don't believe that ${nm(own)} knows.`, '']) : '')
        : t.vars.did === 'told' ? (own?.id === t.vars.to ? `You took ${nm(own)} the first word of it. ${HH(own)} hasn't had the second.` : own ? '' : 'You put more men on the door the last time. They have got used to sitting down.')
          : t.vars.did === 'met' ? `You've been over there about it once already. They were very polite.` : `You kept the first that you heard of it to yourself, and you haven't slept well since.`;
      const said = (did: string) => { t.vars.heard = t.stage; t.vars.did = did; t.vars.to = own?.id ?? -1; };
      return {
        stamp: 'A WARNING', art: 'telephone', me: true, title, text: `${heard(w1)} ${then}`,
        opts: [
          { key: 'tell', label: own ? 'Take it to the old man' : 'Put more men on the door', hint: own ? `${HH(own)} might not take it seriously. ${HH(own)} might remember who told ${hm(own)}.` : 'It tells them that you know.', w: 3, run: (c2) => { t.vars.warned = 1; if (own) esteem(c2.w, own, P!, 'brought_him_word', 8); P!.standing += 1; said('told'); go(c2, t, t.stage, [20, 40]); return own ? anew(c2, 'plan.told', TOLD_HIM)(w1) : anew(c2, 'plan.sawto', SAW_TO_IT)(w1); } },
          { key: 'meet', label: `Go and see their capo`, hint: `Presence ${skill(P!, 'presence')}. It might defuse it. It also tells them you know.`, w: 1, run: (c2) => { if (dice(c2, pct(0.35 + (skill(P!, 'presence') - 8) * 0.04))) { grudge(o, x, -12); close(c2, t, 'defused', 'It was defused.'); return anew(c2, 'plan.off', CALLED_OFF)(w1); } grudge(o, x, 6); said('met'); go(c2, t, t.stage, [20, 40]); return anew(c2, 'plan.smiled', SMILED_AT)(w1); } },
          { key: 'ignore', label: 'Tell nobody', hint: 'It might be nothing. It is not nothing.', w: 1, run: (c2) => { said('nothing'); go(c2, t, t.stage, [20, 40]); return anew(c2, 'plan.kept', TOLD_NOBODY)(w1); } },
        ],
      };
    }

    // ------------------------------------------------ their plan, narrated
    const A = boss ? nm(boss) : o.name, Xn = x.name, their = boss ? his(boss) : 'their';
    const said = (c2: Ctx, salt: string, list: Theirs[]) => anew(c2, `plan.${salt}`, list)(A, Xn, their);
    const mk = (key: string, label: string, wt: number, f: (c2: Ctx) => string, next: string, wait: [number, number]): TOpt => ({ key, label, w: wt, run: (c2) => { const out = f(c2); if (!t.done) go(c2, t, next, wait); return out; } });
    if (t.stage === 'scout') return { stamp: 'THE PLAN', art: 'street', title: 'Looking', text: '', opts: [mk('look', 'They look', 1, (c2) => { bump(t, 'intel', 2); return anew(c2, 'plan.looking', LOOKING)(o.name, Xn); }, 'inside', [40, 90])] };
    if (t.stage === 'inside') return { stamp: 'THE PLAN', art: 'envelope', title: 'A man inside', text: '', opts: [
      mk('buy', 'They find a man', 2, (c2) => { bump(t, 'inside', 1); return said(c2, 'placed', PLACED); }, 'pretext', [40, 90]),
      mk('none', 'They do without', 1, (c2) => said(c2, 'nobody', NOBODY), 'pretext', [40, 90]),
    ] };
    if (t.stage === 'pretext') return { stamp: 'THE PLAN', art: 'alley', title: 'A reason', text: '', opts: [
      mk('wait', 'They wait for a reason', 2, (c2) => { if (dice(c2, 40)) t.vars.reason = 1; return `${A} is being patient, or is pretending to be. ${num(t, 'reason') ? 'A reason has turned up, as they do.' : 'No reason has turned up yet.'}`; }, 'blow', [30, 70]),
      mk('make', 'They make one', 1, (c2) => { grudge(o, x, 12); t.vars.reason = 1; return said(c2, 'made', MADE_ONE); }, 'blow', [30, 70]),
    ] };
    const warned = num(t, 'warned') === 1;
    return { stamp: 'THE PLAN', art: 'car', title: 'The blow', text: '', opts: [
      mk('war', `${A} declares war`, (readiness(w, t, o, x) >= 45 ? 0.7 : 0.2) * (warned ? 0.4 : 1), (c2) => { const wr = declareWar(c2, o, x, 'what was said, and what has been seen'); close(c2, t, wr ? 'war' : 'blocked'); return wr ? `${A} has gone to war with ${Xn}.` : `${A} wanted war and could not have it.`; }, 'done', [1, 1]),
      mk('hit', `${A} takes a man first`, 0.25, (c2) => { const ld = leaderFor(c2, o), tg = members(c2.w, x).filter((q) => q.rank === 'capo' || q.rank === 'underboss')[0]; if (ld && tg) startOp(c2, o, 'hit', ld, { target: tg.id }); close(c2, t, 'hit'); return ld && tg ? `${nm(tg)} of ${Xn} has been marked.` : `${A} found nobody to send.`; }, 'done', [1, 1]),
      mk('stop', `${A} thinks better of it`, warned ? 4 : 2, (c2) => { grudge(o, x, -10); close(c2, t, 'called off'); return said(c2, 'smaller', SMALLER); }, 'done', [1, 1]),
    ] };
  },
  acts: (c, t) => {
    const s = sides(c, t), P = me(c);
    if (!s || !P || !t.vars.player || !isMe(c, per(c.w, t.a))) return [];
    return [{ key: 'drop', label: 'Call the plan off', hint: 'Whatever is under way stays under way. 0h.', hours: 0, run: (c2) => { close(c2, t, 'called off', 'You called it off.'); return 'You called it off. It was a long way from started, and the men who knew will have forgotten it by Christmas, and will pretend to.'; } }] satisfies TAct[];
  },
};
registerArc(plan);
void age; void remember; void news; void heatBy;
