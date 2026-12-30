// The letters that pass between two people: he asks to see you, the day on a promise is coming, somebody did not keep his, and
// they have come for a man whose house you said you would look after. And, once a month, the round that keeps all of it
// moving: what everybody near the player is after, who has paid, whose word has run out. Registered at startup (wire.ts).
import type { DecisionOption, Person, Talk, Word, World } from '../types';
import { fmtMonth, YEAR, yearOf } from '../calendar';
import { age, chron, has, hatred, hoursLeft, isAlive, isAway, isJailed, isLawman, loyalty, P, remember, skill, spendHours, type Ctx } from '../world';
import { evOpt as opt, raise } from '../events';
import { anew } from '../again';
import { director } from '../director';
import { NotePart } from '../directors/parts';
import { EVENT } from '../cards/formula';
import { Slight } from '../cards/results';
import type { Stage } from '../cards/stage';
import type { Line } from '../cards/say';
import { Told } from '../cards/told';
import { Dead, Named, TheirWord, wordOf } from './card';
import { prisonShort } from '../prison';
import { rankValue } from '../outfits';
import { tableHooks } from '../family';
import { infl } from '../kit';
import { first, He, he, him, his, memoryLine, nm, theirs } from '../text';
import { keepUp } from './repute';
import { openWords, promiseWant, wordHooks, wordOn, wordsMonthly, wordText, endWord, giveWord } from './word';
import { circleOf, learnWant, outfitFor, wantsMonthly } from './wants';
import { startGuard, whyNotSit } from './sitdown';
import { saidAnother } from './backing';
import { got, luck, MATTERS, meOf, openTalk, PLACES, WANTS } from './kit';
import { beyond } from './roads';

const cash = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`;
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const per = (c: Ctx, v: unknown) => c.w.people[Number(v)];
const month = (c: Ctx) => fmtMonth(c.w.day);
const above = (me: Person, x: Person) => me.outfitId !== null && me.outfitId === x.outfitId && rankValue(x.rank) - rankValue(me.rank) >= 2;
const pays = (w: World, me: Person, n: number, line: string) => { me.wealth -= n; (w.ledger ??= []).push({ day: w.day, line, amount: -n }); };

// ---------------------------------------------------------------- the boss's word at the Sunday table

// the books are shut, and a man asks to be made all the same: the boss may tell him he is first when they open, and that is a
// promise like any other, with a day on it
tableHooks.mayPromise = (w, boss, a) => !wordOn(w, boss.id, 'want', { to: a.id }) && !!WANTS.button?.gen(w, a, boss);
tableHooks.promise = (c, boss, a) => {
  if (a.want?.kind !== 'button') a.want = { kind: 'button', since: c.w.day, bad: 2, ...WANTS.button.gen(c.w, a, boss) };
  learnWant(c.w, a);
  promiseWant(c, boss, a, 3 * YEAR);
};

// ---------------------------------------------------------------- he asks to see you

/** What he would come about, if he came: the heaviest thing on his mind that he would put to the player himself. */
function onHisMind(w: World, me: Person, x: Person): { k: string; v: number } | undefined {
  const pl = PLACES.kitchen;
  const t: Talk = { who: x.id, place: 'kitchen', at: '', day: w.day, guard: Math.max(4, startGuard(w, me, x, pl) - 8), temper: 0, warm: 4, left: 5, turn: 1, came: true, lines: [], said: [], raised: [], offer: [], got: [] };
  let best: { k: string; v: number } | undefined;
  for (const k in MATTERS) {
    if (k === 'needle' || k === 'fear') continue;   // nobody crosses town for those
    const v = MATTERS[k].weight(w, me, x, t);
    if (v > (best?.v ?? 0)) best = { k, v };
  }
  return best;
}

/** Once a month at most, and not every month, one of them comes to the player with what is on his mind. */
function somebodyCalls(c: Ctx, me: Person) {
  const { w, rng } = c;
  if (isAway(w, me)) return;
  const marks = (w.player.marks ??= {});
  if (w.day - (marks['talk:called'] ?? -999) < 45) return;
  let best: { x: Person; v: number; k: string } | undefined;
  for (const x of circleOf(w, me)) {
    if (x.houseId === me.houseId && age(w, x) < 16) continue;
    if (isLawman(w, x) || whyNotSit(w, me, x) || w.day - (w.player.sat?.[x.id] ?? -999) < 100 || w.day - (marks[`talk:c${x.id}`] ?? -999) < 240) continue;
    if (isJailed(w, x) && isJailed(w, me) && x.inside?.prison !== me.inside?.prison) continue;
    const m = onHisMind(w, me, x);
    if (!m) continue;
    // a warning comes on its own two feet, whoever is carrying it
    const v = m.k === 'warn' ? 20 : m.v * (0.7 + 0.5 * rng.next()) + loyalty(w, x.id, me.id) * 0.012;
    if (v > (best?.v ?? 0)) best = { x, v, k: m.k };
  }
  if (!best || !(best.v > 9 || rng.chance(Math.min(0.5, (best.v - 2.4) * 0.14)))) return;
  marks['talk:called'] = w.day; marks[`talk:c${best.x.id}`] = w.day;
  raise(c, 'talk_call', { who: best.x.id, k: best.k }, best.k === 'warn');
}

/** One of these, known by its place in the list, because the names in it change: he doesn't get the same one until he has had nearly
 *  all of the others. A line that isn't true today is left out. */
const told = (c: Ctx, key: string, ...all: (string | false)[]) => all[Number(anew(c, `talk:${key}`, all.flatMap((t, i) => (t ? [`${i}`] : []))))] as string;
/** The day on which the player told him that it would have to wait. */
const putOffKey = (x: Person) => `talk:off${x.id}`;

/** How word of it gets to the player. */
function howItCame(c: Ctx, me: Person, x: Person, k: string): string {
  const { w } = c, yr = yearOf(w.day), f = first(x), n = nm(x), hE = He(x), h = he(x);
  if (isJailed(w, x) && isJailed(w, me)) return told(c, 'yard',
    `${n} stood next to you at the sinks this morning and talked to the tap. ${hE} wants an hour of your time. You have both got one.`,
    `A trusty with a mop stopped at your door and mopped the same yard of floor for five minutes. ${n} would like to see you, he said, when you had a moment.`,
    `There was a cigarette on your bunk with something pencilled round it in very small letters. It said ${f}, and it said Sunday.`,
  );
  if (isJailed(w, x)) return told(c, 'inside',
    `A note from ${x.inside ? prisonShort(x.inside.prison) : 'the county jail'}, in pencil, folded until it was the size of a stamp. ${n} would like to see you, if you can stand the bus.`,
    `A man who got out on Tuesday came to your door with nothing in his hands and one sentence he had learned by heart. ${n} is asking for you.`,
    `A postcard of ${x.inside ? prisonShort(x.inside.prison) : 'the county jail'} came. You had not known that they sold them. “Weather fine,” ${n} had written on the back, and a date, and a line under the date.`,
    `${n}'s lawyer crossed the street to tell you that it is a pleasant ride up there on a Sunday. He has never taken it. ${f} would be glad of the company, he said, and he would be billing ${him(x)} for saying so.`,
    `The same message came twice in one day, from the man who drives the prison laundry and from a priest. ${n} would like to see you. The priest had it word for word. The driver had put something in.`,
  );
  if (isJailed(w, me)) return told(c, 'visit',
    `There is a name on the visiting list for Sunday that you did not put there. It is ${n}'s.`,
    `The guard read the Sunday list out at breakfast. “${n},” he said, and looked at you. You had not asked for anybody.`,
    `A letter came with nothing in it but the times of the buses, in ${n}'s hand. One of the Sunday ones has a ring round it.`,
    `${n} has sent you a pair of socks, and there was a note pinned to the socks to say that ${h} would be up on Sunday. The guard had been through the socks.`,
  );
  if (x.id === me.spouse) return told(c, 'spouse',
    yr >= 1925 && `${f} turned the ${yr >= 1955 ? 'television' : 'wireless'} off. That made you look up, and it was meant to. “Have you got a minute,” ${h} said, and sat down before you had answered.`,
    `There were two cups out when you came in, and it was past eleven. ${f} had been sitting there long enough to have finished ${theirs(x)}.`,
    small(w, me).length > 0 && `The children had been put to bed at half past six, and were as surprised as you were. ${f} dried ${his(x)} hands for longer than they were wet. “Now,” ${h} said.`,
    `Dinner was the one that takes four hours, and it was a Tuesday. ${f} let you eat all of it before ${h} asked if you had a minute.`,
    `${f} asked if you were asleep. You had been. ${hE} had been lying there working out how to begin, and had decided on that.`,
    `There was a note leaning on the salt, from ${f}, who lives with you. ${hE} would like a word tonight, it said, if you were in. The last four words were underlined.`,
  );
  if (x.houseId === me.houseId) return told(c, 'house',
    `“Sit down a minute,” ${f} said, and shut the kitchen door, which sticks, and has to be meant.`,
    `${f} was waiting on the stairs. ${hE} asked if you had ten minutes, and asked it looking at the banister.`,
    `${f} offered to walk down to the corner with you. There was nothing you needed at the corner. ${hE} knew that.`,
    `You found ${f} washing the dishes, all of them, alone. Nobody had told ${him(x)} to. ${hE} asked if you would dry.`,
    `${f} knocked on your door, which nobody does in this house, and waited to be told to come in.`,
    `The others went up to bed one at a time, and ${f} did not. ${hE} wound the clock. ${hE} had wound it already.`,
    `${f} had made your coffee just as you like it. In all this time ${h} had never let on that ${h} knew how that was. “Have you got a minute?” ${h} said.`,
  );
  if (above(me, x)) return told(c, 'above',
    `${n}'s car was outside when you came down. The driver did not look up from the paper. The back door was already open.`,
    `A boy you had never seen stopped you in the street and said that ${n} would like a word, if you had a minute. He said it like somebody reading out a card.`,
    yr >= 1925 && `The telephone went at ten to eight, and a voice that was not ${f}'s said that ${f} would be upstairs until nine.`,
    `You were eating when two men you know came in and sat down at your table and did not order. There was no hurry, they said. ${n} wanted a word. One of them moved your plate, so that you could get up.`,
    `There was a cigar for you with the man on the door of the club. It was a good one. ${f}'s name was on the band, and an hour.`,
    me.sex === 'm' && `The barber said that somebody upstairs had been asking if you were keeping well. He meant ${n}. Then he took the cloth off you, and you were only half done.`,
    `The man on the door of the club told you that you were wanted upstairs. The man on the landing told you again. Then ${n} told you, who had come out to see what was keeping you.`,
  );
  // he asked before, and was told that it would have to wait
  if (w.day - (w.player.marks?.[putOffKey(x)] ?? -9999) < 730) return told(c, 'again',
    `You told ${n} that it would have to wait, and it has waited. ${hE} is back, and so is it.`,
    `“Is now any better?” ${n} said. ${hE} had asked you once before. ${hE} did not say when, but ${h} knew the date.`,
    `${n} has asked for you again. The last time it was not convenient. ${hE} would like you to know that it has not got any smaller.`,
  );
  if (k === 'warn') return told(c, 'warn',
    `${n} came up your stairs two at a time, and stood on the landing until ${h} could say it quietly. ${hE} has to see you, and ${h} means today.`,
    `${n} rang your bell at seven in the morning and stepped in out of the light before ${h} said hello. ${hE} would not take ${his(x)} coat off.`,
    `Three people who do not know each other had told you by lunch that ${n} was looking for you.`,
    `${n} fell into step beside you on the avenue and did not look at you. “Keep walking,” ${h} said. “I need an hour. Make it soon.”`,
  );
  const with_ = `with ${outfitFor(w, x)?.name ?? 'other people'}`;
  if (x.outfitId !== null && x.outfitId !== me.outfitId) return told(c, 'other',
    `The waiter brought the bill, and under the bill there was a card with ${n}'s name on it, and an hour. ${hE} is ${with_}. The waiter knew nothing about a card.`,
    `Word came round by way of a barber, who had got most of it wrong. But the name was right, and it was ${n}, who is ${with_}, and ${h} wants to see you by ${x.sex === 'm' ? 'himself' : 'herself'}.`,
    `${n}, who is ${with_}, sat down behind you at the pictures, and watched ${yr < 1980 ? 'a whole reel' : 'half the film'} before ${h} leaned forward. ${hE} named a place that neither of you goes to.`,
    `There was an umbrella in your hall that nobody owned to. It had ${n}'s card tied to the handle. ${hE} is ${with_}. ${hE} could come by for it, the card said, or you could bring it.`,
    `${n} held the door of the bank for you, and you had said thank you before you saw who it was. ${hE} is ${with_}. “An hour,” ${h} said. “You say where.”`,
    `A box of pears was left for you with the woman downstairs. They were very good pears. Under the tissue it said where ${n} would be on Thursday. ${hE} is ${with_}, and it said nothing about that.`,
  );
  if (me.outfitId === x.outfitId && me.outfitId !== null && rankValue(x.rank) < rankValue(me.rank)) return told(c, 'below',
    `${n} has been at the end of the bar since four with one beer in front of ${him(x)}. ${hE} told the barman it would keep. ${hE} told him twice.`,
    `Somebody had been standing across from your door with ${his(x)} collar up. You sent a man over. It was ${n}, who had not liked to knock.`,
    yr >= 1925 && `${n} walked you to your car, which ${h} has never done, and then stood there with a hand on the roof of it.`,
    `You were told at the club that ${f} had been asking what sort of mood you were in.`,
    `${n} brought your newspaper in, which is the boy's job, and stood there while you looked at the front page. You looked at it for some time.`,
    `The others went off to eat, and ${n} said that ${h} was not hungry. Nobody had heard ${him(x)} say it before. ${hE} waited until the door had shut.`,
    x.sex === 'm' && `${n} had put on a tie to come and see you, and it was somebody else's tie. He asked if it was a bad time. He sat on the edge of the chair until you said that it was not.`,
    `You could hear somebody outside your door walking up and down, and stopping, and walking. It was ${n}. The boards creak out there, and ${h} had been trying to miss them.`,
    `${n} paid for your coffee, and said that it was only a coffee. ${hE} was still there when you had drunk it.`,
  );
  return told(c, 'call',
    `${n} caught your sleeve on the way out. Not here, ${h} said, and named a place, and an hour, and neither of them was usual.`,
    yr >= 1930 && `The telephone rang in the middle of dinner. ${n} said it was nothing, and then asked when you could come.`,
    yr >= 2004 && `Two words from ${n} on the telephone: “u around”. A minute later your name, spelled right. ${hE} does not do that for nothing.`,
    `${n} was on your step when you came home, reading your newspaper. ${hE} had folded it back the way it was.`,
    `A boy came with a message from ${n} and waited for the answer, which meant that he had been told to.`,
    `You ran into ${n} in the street, for the third time since Monday. ${hE} laughed about it. Then ${h} asked if you could spare an hour, and was not laughing.`,
    `${n} was ahead of you at the baker's, and let four people go before ${him(x)}, until it was you. ${hE} would like to talk, ${h} said. It was not about bread.`,
    `There was a plate on your step with a cloth over it. The plate was ${n}'s. Under the cloth there was half a pie, and a note asking when you would be in.`,
    `${n} carried your parcels up for you, and got as far as the door with them, and did not put them down. ${hE} wanted to know when would be a good time.`,
  );
}

// ---------------------------------------------------------------- the letters

/** How he is taking the waiting. */
function waiting(w: World, x: Person): string {
  if (has(x, 'hotblooded')) return `${He(x)} has mentioned it. ${He(x)} mentioned it at the top of the stairs at the club, with people on them.`;
  if (has(x, 'proud')) return `${He(x)} has not mentioned it. ${He(x)} has stopped laughing at your jokes.`;
  if (has(x, 'greedy')) return `${He(x)} brings it up when the bill comes, and then lets you get the bill.`;
  if (has(x, 'oldschool') || has(x, 'patient')) return `${He(x)} has not mentioned it. ${He(x)} asked after your health twice last week.`;
  if (has(x, 'paranoid')) return `${He(x)} has not mentioned it to you. ${He(x)} has asked two other people whether you have mentioned it to them.`;
  return luck(w, x, 'waiting', 60) < 0.5 ? `${He(x)} said good morning to you on Monday and left a space after it.` : `${He(x)} has not said a word. Somebody told you that ${he(x)} had not said a word.`;
}
const timeOdds = (w: World, me: Person, x: Person) => Math.max(8, Math.min(94, Math.round(54 + loyalty(w, x.id, me.id) * 0.5 + (skill(me, 'presence') - 9) * 2.4 + (has(x, 'patient') ? 14 : 0) + (has(x, 'forgiving') ? 10 : 0) - (has(x, 'hotblooded') ? 14 : 0) - (has(x, 'greedy') ? 8 : 0))));
/** What it takes to keep a house for the months a man is away. */
const keepCost = (w: World) => Math.round((320 * infl(w)) / 10) * 10;
/** What he would take round himself: a fair part of a month's keep, or half of what he has when he hasn't got that. */
const inHand = (w: World, me: Person) => Math.max(0, Math.min(Math.round(keepCost(w) * 0.6), Math.floor((me.wealth * 0.5) / 5) * 5));
const wifeOf = (w: World, x: Person) => { const q = P(w, x.spouse); return isAlive(q) ? q : undefined; };
const small = (w: World, x: Person) => x.children.map((id) => P(w, id)).filter((q): q is Person => isAlive(q) && age(w, q) < 16);

function broken(c: Ctx, x: Word): string {
  const { w } = c, by = P(w, x.by)!, q = P(w, x.who);
  switch (x.what) {
    case 'money': return `It was ${cash(x.amount ?? 0)}, and ${he(by)} shook on it. The day came on a Tuesday. ${has(by, 'gambler') ? `On the Wednesday ${he(by)} was seen at the track, at the ten-dollar window.` : has(by, 'drinker') ? `On the Wednesday ${he(by)} was buying drinks for people ${he(by)} did not know.` : `On the Wednesday ${he(by)} saw you coming and found that ${he(by)} had to look in the window of a corset shop.`}`;
    case 'back': return `A seat came up. ${saidAnother(by)}`;
    case 'leave': {
      const m = q ? (w.idx?.rm.get(q.id)?.get(by.id)?.mems ?? []).filter((y) => y.day > x.day && y.inherited === undefined && (y.kind === 'wound' || y.kind === 'humiliation' || y.kind === 'betrayal')).sort((a, b) => b.day - a.day)[0] : undefined;
      return `You had ${his(by)} word that ${he(by)} would ${q?.id === w.player.charId ? 'let the thing between you lie' : `leave ${nm(q)} alone`}. ${m && q ? memoryLine(w, q, m, false) : `${He(by)} did not.`}`;
    }
    case 'join': return `You had ${his(by)} word that ${he(by)} would be with you${q ? ` against ${nm(q)}` : ''}. When it came to the evening, ${he(by)} had a cold.`;
    default: return `You had ${his(by)} word ${wordText(w, x)}. ${He(by)} says now that ${he(by)} was talking about something else.`;
  }
}

/** Pay back what was borrowed, whenever the player likes. */
export function payBack(c: Ctx, id: number): string {
  const { w } = c, x = wordOf(c, id), me = meOf(w), to = P(w, x?.to);
  if (!x || x.done !== undefined || x.what !== 'money' || !me || x.by !== me.id || !isAlive(to)) return 'There is nothing owing.';
  const n = x.amount ?? 0;
  if (me.wealth < n) return `You have not got ${cash(n)}.`;
  pays(w, me, n, `paid back to ${nm(to)}`); to.wealth += n;
  const early = x.due - w.day > 90;
  endWord(c, x, 'kept');
  if (early) remember(w, to.id, me.id, { kind: 'esteem', act: 'paid_early', w: 4 });
  return `You paid ${nm(to)} the ${cash(n)}. ${has(to, 'greedy') ? `${He(to)} counted it with ${his(to)} back to you, and then faced you, and counted it again.` : early ? `${He(to)} said there had been no hurry, and put it away quickly.` : `${He(to)} did not count it, and let you see that ${he(to)} had not.`}`;
}

/** Whoever the letter is about, and the player. */
const two = (s: Stage) => ({ o: s.p('who')!, me: s.you });
const unwelcome = (s: Stage) => { const { o, me } = two(s); return whyNotSit(s.w, me, o); };
const upstairs = (s: Stage) => above(s.you, s.p('who')!);
const athome = (s: Stage) => s.p('who')!.houseId === s.you.houseId;
const shut = (s: Stage) => isJailed(s.w, s.p('who')!) || isJailed(s.w, s.you);
/** He goes to him, or has him come. What stopped it, if anything did, is kept for the ending. */
const sitDown = (s: Stage, place?: string) => openTalk(s.c, s.p('who')!.id, { came: true, free: true, ...(place ? { place } : {}) });
const heardOut = (s: Stage) => { delete s.w.player.marks?.[putOffKey(s.p('who')!)]; };
const CAME_TO_NOTHING = [{ when: 'why', ends: 'It came to nothing. {why}' }, { ends: '' }];
const putOff = (weight: number) => new Slight('who', 'put_him_off', weight);
const inThere = (s: Stage) => isJailed(s.w, s.p('who')!), inHere = (s: Stage) => isJailed(s.w, s.you) && !inThere(s), about = (s: Stage) => !shut(s);
/** How he takes it. */
const NOT_NOW: Line[] = [
  '{who.He} said it was nothing, it would keep. {who.He} said it twice.',
  '“Some other time,” {who} said, and you both nodded, and neither of you said which.',
  [about, '“Of course,” {who} said. “You\'re busy.” {who.He} looked at what you were doing, and it was nothing.'],
  [about, '{who} said that there was no rush. {who.He} had something with {who.him} wrapped in brown paper, and took it away again.'],
  [about, '{who.He} was on the stairs before you had finished the sentence.'],
  [inThere, 'It will reach {who.him} on Thursday, with the post. There is not much else to do on a Thursday where {who.he} is.'],
  [inHere, 'The guard crossed {who} off the list for Sunday, and asked if you were sure.'],
];
const PROUD_NOT_NOW: Line[] = [
  '{who.He} said it was nothing, it would keep. {who.He} said it twice.',
  [about, '“No, no,” {who} said. “I can see how it is.” {who.He} looked round the room at how it was.'],
  [about, '{who} did up {who.his} coat, and did up all of the buttons, and wished you a good evening by your surname.'],
  [shut, 'You had an answer by return. It said that {who.he} quite understood, and it was signed with {who.his} whole name.'],
];
const NOT_WELL: Line[] = [
  'The answer came back by the same road. It was “Is that so.”',
  '{who} sent a doctor round. He was a real doctor. He looked at your tongue for some time, and said that he would let {who.him} know.',
  'Soup came from {who}\'s own kitchen, in a can with a lid, with a man who waited until you had finished it.',
  'Nothing was said. On Friday {who} looked across the club at you and asked, so that people could hear, if you were feeling better.',
];

const CALL = new Told('talk_call', {
  formula: EVENT, stamp: 'A WORD WITH YOU', art: 'telephone', waits: 40,
  cast: { who: new Named(), why: new NotePart(() => '', true) },
  title: (s) => {
    const { o, me } = two(s), f = first(o);
    if (above(me, o)) return told(s.c, 't:above', `${f} has sent for you`, 'You are wanted upstairs', `${f} would like a word`);
    if (o.houseId === me.houseId) return told(s.c, 't:house', `${f} wants a minute`, 'Have you got a minute?', `Something is on ${f}'s mind`);
    return told(s.c, 't:call', `${f} wants to see you`, `${f} has something to say`, `${f} has been asking for you`, `A word with ${f}`);
  },
  words: (s) => { const { o, me } = two(s); return howItCame(s.c, me, o, String(s.x.k)); },
  faces: (s): Record<string, Partial<DecisionOption>> => { const no = unwelcome(s); return no ? { go: { req: no, off: true }, here: { req: no, off: true } } : {}; },
  answers: {
    go: {
      say: [[athome, 'Sit down'], [upstairs, 'Go now'], [(s) => isJailed(s.w, s.you), 'See {who.him} on Sunday'], [shut, 'Take the bus up'], 'Go and see {who.him}'],
      hint: [[(s) => !upstairs(s) && !athome(s), '{who.He} has something to say, and a place to say it.']],
      does: [(s) => { const no = sitDown(s); if (no) s.x.why = no; else heardOut(s); }],
      goes: CAME_TO_NOTHING,
    },
    here: {
      if: (s) => !athome(s) && !upstairs(s) && !shut(s) && s.p('who')!.outfitId === s.you.outfitId,
      say: 'Have {who.him} come to you',
      hint: [[(s) => has(s.p('who')!, 'proud'), '{who.He} asked, so {who.he} will come. {who.He} will notice which of you did the walking.'], '{who.He} asked, so {who.he} will come. It will be your chair.'],
      does: [(s) => {
        const { o, me } = two(s), no = sitDown(s, over(me, o) ? 'office' : 'kitchen');
        if (no) { s.x.why = no; return; }
        heardOut(s);
        if (has(o, 'proud') && s.w.player.talk) s.w.player.talk.guard = Math.min(100, s.w.player.talk.guard + 6);
      }],
      goes: CAME_TO_NOTHING,
    },
    wait: {
      say: [[upstairs, 'Send word that you are not well'], 'Say it will have to wait'],
      hint: [[upstairs, 'It is a bold thing to tell {who.him}.'], '{who.He} asked once. {who.He} may not ask again.'],
      does: [(s) => { (s.w.player.marks ??= {})[putOffKey(s.p('who')!)] = s.w.day; }],
      goes: [
        { when: upstairs, does: [putOff(9)], ends: NOT_WELL },
        { when: (s) => has(s.p('who')!, 'proud'), does: [putOff(6)], ends: PROUD_NOT_NOW },
        { does: [putOff(3)], ends: NOT_NOW },
      ],
    },
  },
  auto: 'wait',
});

const DUE = new TheirWord('word_due', {
  stamp: 'YOUR WORD', art: 'envelope', waits: 14, cast: { to: new Named() }, them: 'to', open: true,
  title: (_s, { q, o }) => (q?.what === 'money' ? `What you owe ${first(o)}` : `${first(o)} is counting the days`),
  words: ({ c, w }, { q, o }) => {
    if (!q) return `${month(c)}. It has been settled.`;
    return `${month(c)}. You gave ${nm(o)} your word ${wordText(w, q)}. That was in ${fmtMonth(q.day)}, and it is good until ${fmtMonth(q.due)}. ${waiting(w, o)}`;
  },
  choices: ({ w }, { q, o, me }) => {
    if (!q || q.done !== undefined) return [opt('ok', 'Good')];
    const odds = timeOdds(w, me, o);
    const time = { ...opt('time', `Ask ${him(o)} for more time`, 'Half a year.'), facts: { odds, basis: `your presence, and what ${he(o)} thinks of you`, good: `${he(o)} gives it to you`, bad: `${he(o)} does not, and the day stands` } };
    if (q.what === 'money') {
      const n = q.amount ?? 0, short = me.wealth < n;
      return [{ ...opt('pay', `Pay ${him(o)} the ${cash(n)}`, 'And that is the end of it.', short ? `You do not have ${cash(n)}.` : undefined), off: short }, time, opt('no', `Tell ${him(o)} you have not got it`, `To ${his(o)} face. It is worth something. It is not worth ${cash(n)}.`)];
    }
    return [opt('see', 'Say that it is in hand', `Then it had better be. ${cap(his(o))} page says what you could do about it. If ${he(o)} can see you at it, ${he(o)} may let the day go by.`), time, opt('no', `Tell ${him(o)} it cannot be done`, `${He(o)} will think less of you. ${He(o)} would think worse if the day went by.`)];
  },
  auto: 'see',
  answered: ({ c, w, rng }, { q, o, me }, k) => {
    if (k === 'pay') return payBack(c, q.id);
    if (k === 'time') {
      if (rng.chance(timeOdds(w, me, o) / 100)) { q.due = w.day + 200; q.warned = false; remember(w, o.id, me.id, { kind: 'slight', act: 'asked_for_time', w: 2 }); return `${first(o)} gave you until ${fmtMonth(q.due)}. ${has(o, 'greedy') ? `${He(o)} said there would be something on top for ${his(o)} patience, and that you would know what was right.` : `${He(o)} said ${he(o)} had waited longer for worse.`}`; }
      return `${first(o)} heard you out, and asked what month you had said it in. You told ${him(o)}. ${He(o)} nodded, and that was the answer.`;
    }
    if (k === 'no') return takeBack(c, q.id);
  },
});

const BROKE = new TheirWord('word_broke', {
  stamp: 'A BROKEN WORD', art: 'door', waits: 30, cast: { by: new Named() }, them: 'by',
  title: (_s, { q, o }) => (q?.what === 'money' ? `${first(o)} has not paid you` : `${first(o)} gave you ${his(o)} word`),
  words: ({ c }, { q }) => `${month(c)}. ${q ? broken(c, q) : ''}`,
  choices: ({ w }, { q, o, me }) => {
    const no = whyNotSit(w, me, o) ?? (isAway(w, me) ? 'You are overseas.' : undefined);
    const out = [{ ...opt('see', `Go and see ${him(o)} about it`, 'Say it across a table.', no), off: !!no }];
    if (q?.what === 'money') {
      const odds = collectOdds(w, me, o);
      out.push({ ...opt('more', `Give ${him(o)} until the spring`, `${He(o)} will remember it, one way or the other.`), off: false });
      out.push({ ...opt('send', 'Send somebody round for it', `${cap(his(o))} pockets, and then ${his(o)} watch.`), off: false, facts: { odds, basis: `your name, against ${his(o)} nerve`, good: 'you get what there is to get', bad: `${he(o)} laughs, and people hear about it` } } as (typeof out)[number]);
    }
    out.push({ ...opt('tell', `Let it be known what ${his(o)} word is worth`, `It will follow ${him(o)} about. ${He(o)} will know who sent it.`), off: false });
    out.push({ ...opt('let', 'Say nothing, and remember it'), off: false });
    return out;
  },
  auto: 'let',
  answered: ({ c, w, rng }, { q, o, me }, k) => {
    const n = q.amount ?? 0;
    if (k === 'see') { const no = openTalk(c, o.id, { free: true }); if (no) return `It came to nothing. ${no}`; const t = w.player.talk; if (t) got(t, `${first(o)} knows what you came about.`); return; }
    if (k === 'more') { giveWord(c, { by: o.id, to: me.id, what: 'money', days: 200, amount: n }); remember(w, o.id, me.id, { kind: 'debt', act: 'gave_me_time', w: 9 }); return `You told ${him(o)} the spring would do. ${first(o)} took your hand in both of ${o.sex === 'm' ? 'his' : 'hers'}. It was a good performance, or it was real, and you will know which by the spring.`; }
    if (k === 'send') {
      if (rng.chance(collectOdds(w, me, o) / 100)) {
        const v = Math.min(n, Math.max(0, Math.round(o.wealth)));
        o.wealth -= v; me.wealth += v; (w.ledger ??= []).push({ day: w.day, line: `collected from ${nm(o)}`, amount: v });
        remember(w, o.id, me.id, { kind: 'dread', act: 'sent_round', w: 11 }); remember(w, o.id, me.id, { kind: 'wound', act: 'sent_round', w: 9 });
        me.rep.menace = Math.min(100, me.rep.menace + 2);
        return v >= n ? `They came back with all of it, in small notes, and a wristwatch. You sent the wristwatch back.` : `They came back with ${cash(v)}, a wristwatch, and a set of silver spoons. You kept the ${cash(v)} and called it even. ${He(o)} will not call it that.`;
      }
      remember(w, o.id, me.id, { kind: 'wound', act: 'sent_round', w: 8 }); me.standing = Math.max(0, me.standing - 2);
      return `${first(o)} was having ${his(o)} dinner. ${He(o)} asked the two men if they had eaten, and gave them each a chop, and told them there was no money, and they came back and told you about the chop.`;
    }
    if (k === 'tell') { o.rep.honour = Math.max(-100, o.rep.honour - 10); o.standing = Math.max(0, o.standing - 4); remember(w, o.id, me.id, { kind: 'humiliation', act: 'told_on_me', w: 11 }); return `You told two people, and picked them well. By Sunday a man at the bar had asked ${first(o)} for the money before he poured.`; }
  },
});

const HOUSE = new TheirWord('word_house', {
  stamp: 'YOUR WORD', art: 'door', waits: null, cast: { who: new Named() }, them: 'who', open: true,
  title: (_s, { o }) => `They have taken ${first(o)}`,
  words: ({ c, w }, { o }) => {
    const wife = wifeOf(w, o), kids = small(w, o);
    const home = wife ? `${first(wife)} stood on the step with a coat over ${wife.sex === 'f' ? 'her nightdress' : 'his pyjamas'} until the car had turned the corner, and then went in and made the beds.` : kids.length ? `The children are with a neighbour, who has asked for how long.` : 'There was a light on for two days before anybody thought to go in and put it out.';
    return `${month(c)}. They came for ${nm(o)} at six in the morning. ${home}${wife && kids.length ? ` There ${kids.length === 1 ? 'is one at school' : `are ${kids.length} of them at school`}.` : ''} You had given ${him(o)} your word that you would look after ${his(o)} house.`;
  },
  choices: ({ w }, { o, me }) => {
    const n = keepCost(w), short = me.wealth < n, late = hoursLeft(w) < 3, own = inHand(w, me);
    const who = first(wifeOf(w, o) ?? small(w, o)[0] ?? o);
    return [
      { ...opt('go', own < 10 ? 'Go round yourself, and see what wants fixing' : 'Go round yourself, with something in your hand', `${late ? 'The rest of the day' : 'Three hours'}, ${own < 10 ? 'whatever is in your pocket' : cash(own)}, and again next month. ${who} will know your face.`, isJailed(w, me) ? 'You are inside yourself.' : undefined), off: isJailed(w, me) },
      { ...opt('money', `Send ${cash(n)}, and have it taken round by the month`, 'It is what you said you would do.', short ? 'You do not have it.' : undefined), off: short },
      { ...opt('no', 'You have a house of your own', `${first(o)} will hear. They get letters.`), off: false },
    ];
  },
  auto: ({ w, you }) => (you.wealth > keepCost(w) * 2 ? 'money' : 'no'),
  answered: ({ c, w }, { q, o, me }, k) => {
    const wife = wifeOf(w, o), n = keepCost(w), what = `for ${first(o)}'s house`;
    if (k === 'no') { endWord(c, q, 'broken'); if (wife) remember(w, wife.id, me.id, { kind: 'slight', act: 'left_the_house', w: 14, victim: o.id }); return `Nobody came to your door about it. The grocer stopped ${wife ? first(wife) : 'the family'}'s credit on the first of the month, and it was the grocer who told you.`; }
    if (k === 'go') { spendHours(w, Math.min(3, hoursLeft(w))); const own = inHand(w, me); if (own > 0) pays(w, me, own, what); } else pays(w, me, n, what);
    endWord(c, q, 'kept');
    const v = k === 'go' ? 20 : 14;
    remember(w, o.id, me.id, { kind: 'debt', act: 'kept_my_house', w: v });
    if (wife) remember(w, wife.id, me.id, { kind: 'debt', act: 'kept_my_house', w: v });
    for (const kid of small(w, o)) remember(w, kid.id, me.id, { kind: 'bond', act: 'kept_my_house', w: 9 });
    return k === 'go' ? `You sat in ${his(o)} kitchen with your hat on your knee. ${wife ? `${first(wife)} counted nothing and thanked you for the fish.` : 'You fixed the tap, because it was there.'} You went again in the new month, and the month after that, and people saw you go.`
      : `An envelope went round on the first of the month, by a man with a kind face whom you keep for the purpose. ${wife ? `${first(wife)} sent back a cake.` : 'The rent was paid, and the milk.'}`;
  },
});

const INHERITED = new TheirWord('word_inherited', {
  stamp: 'YOUR WORD', art: 'church', waits: 60, cast: { to: new Named(), dead: new Dead() }, them: 'to',
  title: (_s, { o }) => `${first(o)} gave you a little time`,
  words: ({ c, w, x }, { q, o }) => {
    const dead = per(c, x.dead);
    return `${month(c)}. ${nm(o)} waited until the flowers had been taken away. ${He(o)} said that ${nm(dead)} had given ${him(o) === 'her' && his(dead) === 'her' ? 'her word to her' : `${him(o)} ${his(dead)} word`} ${q ? wordText(w, q) : 'on something'}, and ${he(o)} was not saying it was yours to keep. ${He(o)} was only saying it had been given.`;
  },
  choices: (_s, { q, o, me }) => {
    const n = q?.amount ?? 0;
    return [
      ...(q?.what === 'money' ? [{ ...opt('pay', `Pay ${him(o)} the ${cash(n)} now`, undefined, me.wealth < n ? 'You do not have it.' : undefined), off: me.wealth < n }] : []),
      { ...opt('take', 'Say that it is your word now', `${He(o)} will hold you to it. ${He(o)} will also tell people.`), off: false },
      { ...opt('no', 'Say that it went into the ground', `${He(o)} is not wrong to have asked. You are not wrong either.`), off: false },
    ];
  },
  auto: 'no',
  answered: ({ c, w }, { q, o, me }, k) => {
    q.by = me.id; q.done = undefined; q.end = undefined;
    if (k === 'pay') return payBack(c, q.id);
    if (k === 'take') { q.due = Math.max(q.due, w.day + 300); q.warned = false; remember(w, o.id, me.id, { kind: 'esteem', act: 'took_on_the_word', w: 12 }); me.rep.honour = Math.min(100, me.rep.honour + 3); return `${first(o)} took ${his(o)} hat off, which ${he(o)} had not done at the grave.`; }
    endWord(c, q, 'void');
    remember(w, o.id, me.id, { kind: 'slight', act: 'took_it_back', w: 6 });
    return `${first(o)} said that was fair. ${He(o)} said it again at the door, to the coat stand.`;
  },
});

export const TALK_LETTERS = [CALL, DUE, BROKE, HOUSE, INHERITED];
export function wireTalkLetters() {
  director.add(...TALK_LETTERS);
  // letters elsewhere name a person by this key too

  wordHooks.due = (c, x) => raise(c, 'word_due', { word: x.id, to: x.to });
  wordHooks.broken = (c, x) => { if (x.to === c.w.player.charId) raise(c, 'word_broke', { word: x.id, by: x.by }); };
}
const over = (me: Person, x: Person) => me.outfitId !== null && me.outfitId === x.outfitId && rankValue(me.rank) > rankValue(x.rank) && me.rank !== 'associate';
const collectOdds = (w: World, me: Person, x: Person) => Math.max(8, Math.min(94, Math.round(48 + me.rep.menace * 0.35 + (skill(me, 'nerve') - skill(x, 'nerve')) * 2 - (has(x, 'hardened') || has(x, 'raisedinside') ? 14 : 0) + (rankValue(me.rank) - rankValue(x.rank)) * 5 - hatred(w, x.id, me.id) * 0.2)));

// ---------------------------------------------------------------- once a month

/** People who owe the player money pay it, or put it off until the day has gone. */
function debtors(c: Ctx, me: Person) {
  const { w } = c;
  for (const x of openWords(w)) {
    if (x.what !== 'money' || x.to !== me.id) continue;
    const by = P(w, x.by), n = x.amount ?? 0;
    if (!isAlive(by) || by.wealth < n * 1.15 || x.due - w.day > 130) continue;
    const good = 0.84 + by.rep.honour * 0.002 + loyalty(w, by.id, me.id) * 0.004 + (has(by, 'honest') ? 0.2 : 0) + (has(by, 'oldschool') ? 0.08 : 0) - (has(by, 'gambler') ? 0.3 : 0) - (has(by, 'crooked') ? 0.28 : 0) - (has(by, 'spendthrift') ? 0.22 : 0) - (has(by, 'greedy') ? 0.12 : 0);
    if (luck(w, by, `owes:${x.id}`, 1e7) > good) continue;
    by.wealth -= n; me.wealth += n; (w.ledger ??= []).push({ day: w.day, line: `${nm(by)}, paid back`, amount: n });
    endWord(c, x, 'kept');
    chron(w, { kind: 'action', text: told(c, 'paid',
      `${nm(by)} paid you the ${cash(n)} ${he(by)} had of you. ${He(by)} had it in an envelope, and had written the amount on the envelope.`,
      `${nm(by)} came by with the ${cash(n)} ${he(by)} had of you, and stood there until you had counted it.`,
      `The ${cash(n)} that ${nm(by)} had of you came back, in more small notes than you would have thought there were.`), people: [by.id, me.id], houses: [me.houseId], weight: 1, public: false });
  }
}
/** The player goes to him before the day and says that it can't be done. It costs less than letting the day go by; for a thing that was never his to promise, it costs next to nothing. */
export function takeBack(c: Ctx, id: number): string {
  const { w } = c, q = wordOf(c, id), me = meOf(w), o = P(w, q?.to);
  if (!q || !me || q.done !== undefined || q.by !== me.id || !isAlive(o)) return 'It has been settled.';
  const far = q.what === 'want' && beyond(w, me, o.id);
  endWord(c, q, 'void');
  if (far) {
    remember(w, o.id, me.id, { kind: 'esteem', act: 'told_me_straight', w: 3 });
    return `You told ${him(o)}. ${first(o)} said ${he(o)} had known it when ${he(o)} asked, and that it was good of you to have thought so. ${He(o)} asked if you'd eaten.`;
  }
  remember(w, o.id, me.id, { kind: 'slight', act: 'took_it_back', w: q.what === 'money' ? 16 : 10 });
  me.rep.honour = Math.max(-100, me.rep.honour - 2);
  return q.what === 'money' ? `${first(o)} looked at you for a while. “You had it when you borrowed it,” ${he(o)} said.` : `You told ${him(o)}, standing up. ${first(o)} said that at least ${he(o)} had heard it from you, and then ${he(o)} went and sat somewhere else.`;
}
/** They have come for somebody whose house the player said he would look after. */
function taken(c: Ctx, me: Person) {
  const { w } = c;
  for (const x of openWords(w)) {
    if (x.what !== 'house' || x.by !== me.id || x.warned) continue;
    const to = P(w, x.to);
    if (!isAlive(to) || !isJailed(w, to)) continue;
    x.warned = true;
    raise(c, 'word_house', { word: x.id, who: to.id });
  }
}
/** Somebody else is the player now: what the dead one had promised is brought to him, once. */
function handed(c: Ctx, me: Person) {
  const { w } = c, marks = (w.player.marks ??= {}), was = marks['talk:me'];
  marks['talk:me'] = me.id;
  if (was === undefined || was === me.id) return;
  const dead = P(w, was);
  w.player.talk = undefined;
  const xs = openWords(w).filter((x) => x.by === was || x.to === was);
  let asked = 0;
  for (const x of xs) {
    const o = P(w, x.by === was ? x.to : x.by);
    if (!dead || !isAlive(o) || o.id === me.id) { endWord(c, x, 'void'); continue; }
    if (x.to === was) { if (x.what === 'money' || x.what === 'quiet') x.to = me.id; else endWord(c, x, 'void'); continue; }
    if (isAlive(dead)) continue;
    endWord(c, x, 'void');
    if ((x.what === 'money' || x.what === 'want' || x.what === 'house') && asked < 2) { asked++; raise(c, 'word_inherited', { word: x.id, to: o.id, dead: was }); }
  }
}

/** Everything between two people that moves on its own, once a month. Only the player's own circle is looked at. */
export function talkMonthly(c: Ctx) {
  const { w } = c, me = meOf(w);
  if (!me || w.player.auto) return;
  handed(c, me);
  keepUp(w, me);
  wantsMonthly(c);
  debtors(c, me);
  wordsMonthly(c);
  taken(c, me);
  somebodyCalls(c, me);
}
