// The last table. Four very old people and the player, in the corner booth of a diner that has a ramp. The book that everybody who was ever let
// in is written in has one line left, and they're here to say whether somebody buys another one. Each of the four has something that keeps
// their hand down: `hard` has somebody dead who was never put in it, `quiet` would have nowhere to go on Thursdays, `seller` has been paid, and
// `eldest` has stopped taking the pills, because they make people sleep and this is worth being awake for. The old stories are the pages of
// the book, and there's an order for them: weddings with the coffee, money with the meat, and the dead with the pie.
//
// What isn't shown is kept in the gauges that the page doesn't draw: `h` is how near `hard` is to a yes, and `e` is how sure `eldest` still is.
import '../../../cards/family/card';
import type { Does } from '../../../cards/results';
import { Bond, Dread, Esteem, Gain, Name, Owes, Shame, Slight, Standing, Wound, Written } from '../../../cards/results';
import type { Say } from '../../../cards/say';
import type { Stage, When } from '../../../cards/stage';
import type { Cast } from '../../../director';
import { Close, RING } from '../../../directors/close';
import { NotePart, PersonPart, ReasonPart, SumPart, type AsksPerson } from '../../../directors/parts';
import { sitDown } from '../../../ops';
import type { Person, World } from '../../../types';
import { age, chron, closeKin, gainTrait, hatred, isAlive, kinWord, loyalty, P, skill, type Ctx } from '../../../world';
import { lived, metIn } from '../../scenes/kit';
import { END_DAY } from '../../../ending';
import { era, free, known, me, mine, yearOf } from '../../kit';
import { DeadPart, sum } from '../../scenes/cast';
import { Dies } from '../../scenes/results';
import { Ends, Gets, Keeps, Logs, Moves, Notices, Passes, Tally, To, Uses, Vigil, type Play, type VigilAnswer } from '../kit';

const CHAIRS = ['eldest', 'seller', 'hard', 'quiet'] as const;
type Chair = typeof CHAIRS[number];
const on = (f: (s: Play) => void): Does => (s: Stage) => f(s as Play), is = (f: (s: Play) => boolean): When => (s: Stage) => f(s as Play);
const outfitOf = (w: World, p: Person | undefined) => (p && p.outfitId !== null ? w.outfits[p.outfitId] : undefined);
const elsewhere = (w: World, p: Person, so: Cast) => p.houseId !== me(w).houseId && p.outfitId !== null && !w.outfits[p.outfitId].dissolved && p.outfitId !== me(w).outfitId && !CHAIRS.some((k) => so[k] !== undefined && (P(w, Number(so[k]))?.outfitId === p.outfitId || P(w, Number(so[k]))?.houseId === p.houseId));
/** Everybody close to them who was in it, and died in it before they were old, and was never let in. */
const never = (w: World, p: Person | undefined) => (p ? closeKin(w, p).filter((k) => k.died !== undefined && k.outfitId !== null && !k.traits.includes('made') && k.died - k.born > 18 * 365 && k.died - k.born < 60 * 365) : []);
/** Somebody old, from one of the outfits that are left. Which streets they live in doesn't matter. */
class Old extends PersonPart {
  constructor(better: (p: Person, w: World, so: Cast) => number, more: AsksPerson = {}) { super({ life: true, age: [62, 97], also: (p, { w }, so) => elsewhere(w, p, so), better: (p, c, so) => (p.rank === 'boss' ? 30 : p.rank === 'associate' || p.rank === 'soldier' ? 0.2 : 2) * better(p, c.w, so), ...more }); }
  protected weigh() { return 1; }
}
/** Something that is only known once they've sat down: a year, a name, how many hands. */
class Noted extends NotePart {
  constructor() { super(() => '', true); }
  fits() { return []; }
}
const friendly = (w: World, a: number, b: number) => [...(w.rels[`${a}>${b}`]?.mems ?? []), ...(w.rels[`${b}>${a}`]?.mems ?? [])].filter((m) => m.act === 'friends').map((m) => yearOf(m.day)).sort()[0];
const kids = (w: World, p: Person) => p.children.flatMap((k) => [w.people[k], ...w.people[k].children.map((g) => w.people[g])]).filter((q) => isAlive(q) && age(w, q) >= 18 && age(w, q) <= 60);

/** What this chair would do with a hand if it had to be put up now. */
const wants = (s: Play, k: Chair): boolean => (k === 'quiet' && s.x.down_quiet === 'yes' ? false : k === 'eldest' ? s.g('e') >= 50 : k === 'hard' ? s.g('h') >= 50 : k === 'seller' ? s.x.freed === 'yes' || s.x.line === 'buyer' : s.x.lunch === 'kept' || wants(s, s.x.lead === 'hard' ? 'hard' : 'eldest'));
/** What they'd want if nobody could see, and nobody had paid. */
const secretly = (s: Play) => 2 + (s.g('h') >= 40 ? 1 : 0) + (s.x.lunch === 'kept' ? 1 : 0);
const present = (s: Play) => CHAIRS.filter((k) => s.x[`out_${k}`] === undefined);
/** It's three to one, and one of the three only ever does what somebody else is doing. If he keeps his own hand down, that one comes down as well. */
const follows = (s: Play) => present(s).length === 4 && yes(s) === 3 && s.x.lunch !== 'kept' && present(s).includes('quiet') && wants(s, 'quiet');
const yes = (s: Play) => present(s).filter((k) => wants(s, k)).length;
const clues = (s: Play) => ['phone', 'brand', 'car', 'medical'].filter((k) => s.x[k] === 'yes').length;
/** How well a page goes down: what the table is like, whether it's the time for it, and how the player says things. */
const lands = (course: readonly number[]) => (s: Stage) => { const p = s as Play, fits = course.includes(p.at); return Math.max(0.12, Math.min(0.97, 0.14 + p.g('warm') * 0.006 + (fits ? 0.4 : 0) + skill(p.you, 'presence') * 0.012)); };
const HOW_MANY = ['none', 'one', 'two', 'three', 'four', 'five'];
const COFFEE = [2, 6], MEAT = [3, 4, 5], PIE = [7, 8];
const WHY = `How warm the table is, whether it's the time for that sort of story, and how you tell it.`;

// ---------------------------------------------------------------- what comes of it

/** Nobody else is let in, the wars between these five are over, and there's a rule about the next one. */
function shut(s: Play) {
  const { w } = s, five = [...CHAIRS.map((k) => outfitOf(w, s.p(k))), mine(w)].filter((o): o is NonNullable<typeof o> => !!o && !o.dissolved);
  if (w.commission) w.commission.booksOpen = false;
  for (const o of five) { o.booksShut = END_DAY; for (const q of five) if (q !== o && o.grudges) o.grudges[q.id] = 0; }
  for (const war of w.wars) if (five.some((o) => o.id === war.a) && five.some((o) => o.id === war.b)) { if (!war.ended) sitDown(s.c, war, 'Five people in a diner had told them to stop.'); war.truce = END_DAY; }
  (w.rules ??= []).push({ k: 'table', day: w.day, by: s.you.id, until: END_DAY }, { k: 'bosses', day: w.day, by: s.you.id, until: END_DAY });
}
/** The last line in the book, and whoever's on it. The dead can have it too. */
function lastLine(s: Play) {
  const { w } = s, k = String(s.x.line ?? 'none'), who = k === 'you' ? s.you : k === 'none' ? undefined : s.p(k); if (!who) return;
  gainTrait(w, who, 'made', k === 'victim' ? 'the last line in the book. It had been a long time coming.' : k === 'waitress' ? 'the last line in the book, for forty years of coffee' : 'the last line in the book');
  if (who.died === undefined) who.standing = Math.min(100, who.standing + 14);
  chron(w, { kind: 'made', head: 'The last name in the book', text: s.say(k === 'waitress' ? `{waitress.name} is the last person who was ever let in, in New Harrow. {waitress.He} was never asked to do anything for it except bring the pie.` : k === 'victim' ? `{victim.name} is the last person who was ever let in, in New Harrow. {victim.He} had been dead since {vyear}.` : `{one.name} is the last name in the book. There wasn't any more room.`, who.id), people: [who.id, s.you.id], houses: [who.houseId], weight: 4, public: true });
}
/** Whoever paid for it has it: the line, the name, and a leather one with a ribbon. */
function takes(s: Play) {
  const b = s.p('buyer'), o = outfitOf(s.w, b); if (!b) return; gainTrait(s.w, b, 'made', 'the last line in the old book, and the first in the new one'); b.standing = Math.min(100, b.standing + 12); if (o) known(s.w, o, 14, 4);
  if (o && s.w.commission && !s.w.commission.seats.includes(o.id)) s.w.commission.seats.push(o.id);
}
/** Who the last person was, on the last page. */
const lastOne = on((s) => { const k = String(s.x.line ?? 'none'); s.mark(({ victim: '{victim.name} is on the last line. {victim.He}\'d been waiting since {vyear}.', waitress: '{waitress.name} is on the last line. She says that they\'ve spelt it wrong.', you: 'The last name in the book is yours.', buyer: '{buyer.name} is on the last line, and has stopped looking for a shop that sells books.' } as Record<string, string>)[k] ?? 'There\'s one line left in the book, with nobody on it.'); });
const passed = (s: Play): string => { shut(s); lastLine(s); return s.x.slice === 'yes' && s.x.pill !== 'yes' && s.x.out_eldest === undefined ? 'pie' : yes(s) >= present(s).length && present(s).length >= 4 ? 'five' : 'three'; };
/** Everybody has had a turn, and so has he. */
function count(s: Play, up: boolean) {
  const n = yes(s) + (up ? 1 : 0), all = present(s).length + 1; s.x.up = up ? 'yes' : 'no'; s.x.yes = HOW_MANY[n]; s.x.no = HOW_MANY[all - n];
  if (n * 2 === all) s.to('tie'); else if (n * 2 > all) { if (s.x.line === undefined) s.to('last'); else s.end(passed(s)); }
  else { const lost = s.x.out_seller === undefined && s.x.freed !== 'yes'; if (!up) s.end(s.x.took === 'yes' ? 'bought' : 'on'); else s.end(lost && (n + 1) * 2 > all ? 'sold' : 'on'); }
}
const order = (s: Play) => present(s);
const now = (s: Play): Chair | undefined => order(s)[s.n('turn')];
const turnIs = (k: Chair, up: boolean) => is((s) => now(s) === k && wants(s, k) === up);
const nextHand = on((s) => { s.x.turn = s.n('turn') + 1; s.x.have = HOW_MANY[yes(s)]; s.x.against = HOW_MANY[present(s).length - yes(s)]; s.to(s.n('turn') >= order(s).length ? 'yours' : 'hand'); });

// ---------------------------------------------------------------- the pages

/** One page of the book: what sort of a story it is, and who it would touch. Only the ones that are true are offered. */
interface Page { say: string; hint: string; at: readonly number[]; if?: When; good: readonly Does[]; ends: Say; bad: string; hurts: number }
const PAGES: Record<string, Page> = {
  joke: { at: COFFEE, if: 'jokeyr', say: `Ask {quiet} and {jokewith} for the joke.`, hint: `They've been telling it to each other since {jokeyr}. It's a coffee sort of story.`, good: [new Moves('warm', 16), new Moves('h', 6), on((s) => { s.x.lead = s.x.jokerole; })], hurts: 6,
    ends: `It's about a priest, a mule and a tax inspector, and it takes them eleven minutes. {quiet.first} does the mule. When they get to the end neither of them can remember what it is, and {quiet.he} laughs so much that {waitress.first} has to come and take the fork out of {quiet.his} hand.`,
    bad: `"What joke?" says {quiet.first}. {quiet.He} knows what joke. {quiet.He} looks round at the others, and moves {quiet.his} cup an inch to the left, and nobody helps.` },
  nick: { at: COFFEE, if: 'nickof', say: `Ask how {nickof} came to be "{nickname}".`, hint: `It's in the book like that, with the inverted commas. It isn't money, and nobody's dead, so it goes with the coffee.`, good: [new Moves('warm', 12), new Moves('h', 4)], hurts: 8,
    ends: `There are three versions, and all four of them were there for all three. {eldest.first} has got to stand up to do the stairs, and has to be helped back into the booth afterwards. {nickof.first} says that it was none of those. {nickof.He} got it at school.`,
    bad: `"Somebody gave it to me," says {nickof.first}, and goes on buttering. You look at the page again. It's in the same handwriting as the line through the name above it.` },
  wed: { at: COFFEE, if: 'mateof', say: `Turn to the page with the wedding card in it.`, hint: `{mateof.first} and {mated.first}. Weddings go with the coffee.`, good: [new Moves('warm', 14), new Moves('tired', -4)], hurts: 7,
    ends: `Everybody at this table was at it. They agree about the soup, and about whose uncle fell in the band, and they can't agree about whose car it was that caught fire. "It lasted," says {mateof.first}. "That's more than you can say for the hotel."`,
    bad: `{mateof.first} takes the card out of the book, and looks at it, and puts it in {mateof.his} pocket. It wasn't yours to turn to.` },
  war: { at: MEAT, if: 'wara', say: `Ask what they were fighting about in {waryear}.`, hint: `{wara} and {warb}. {wardead} dead, it says, and there's gravy on the page.`, good: [new Moves('warm', -3), new Moves('h', 18)], hurts: 18,
    ends: `"The street," says {hard.first}. "Whose it was." You ask what was on it. Nobody says anything. {quiet.first} thinks that there was a shop that did keys. "And who's got it now?" you say. {eldest.first} puts down {eldest.his} spoon. "It's a bank," {eldest.he} says. "It's been a bank for years."`,
    bad: `"Which side are you asking for?" says {hard.first}. {hard.He} has {hard.his} knife in {hard.his} hand. {hard.He} had it for the meat loaf, and now {hard.he} hasn't.` },
  given: { at: PIE, if: 'given', say: `Ask about the name with the line through it.`, hint: `{given.name}, {givenyr}. Somebody at this table drew that line, and knows that you've seen it.`, good: [new Moves('warm', -2), new Moves('h', 14), new Moves('e', 8)], hurts: 24,
    ends: `"That was for the peace," says {giver.first}. {giver.He} did it {giver.self}, because {giver.he} didn't like to ask anybody else to. {given.first} had thought that they were going to look at a car. "{given.He}'d put a good coat on," {giver.he} says, and then {giver.he} asks {waitress.first} if there's any more of the cream.`,
    bad: `{giver.first} shuts the book. {giver.He} does it slowly, with your finger still in it.` },
  owes: { at: MEAT, say: `Read out what everybody's put in for the lunch since {seller} began to keep the list.`, hint: `It's in the back, in pencil. It's money, so it goes with the meat.`, good: [new Moves('warm', 8), new Moves('tired', 3)], hurts: 10,
    ends: `It turns out that {hard.first} is ahead of everybody by two lunches, and {quiet.first} has been paying for a dead man since the spring. They work it out on a napkin. It takes three pairs of glasses. For ten minutes it's like watching them rob a train.`,
    bad: `"Are you saying that I can't count?" says {seller.first}. {seller.He}'s red to the ears. You hadn't been. You'd only been reading it out.` },
  first: { at: COFFEE, say: `Turn back to the first page.`, hint: `The ink's gone brown. Nobody at this table is on it, but all of them knew somebody who was.`, good: [new Moves('warm', 9), new Moves('e', 6)], hurts: 3,
    ends: [['writer', `There are nine names on it, and one of them has got an asterisk. "{writer.last}," says {eldest.first}. "Wrote a book." They all think about that. "I was in it," says {quiet.first}, who's been waiting to say so. "I wasn't," says {hard.first}, and it's some time before anybody can get {hard.him} to look at anything else.`], `There are nine names on it. {eldest.first} puts a finger on each of them. "Cement," {eldest.he} says. "Prison. Cement. He went to live with his daughter." {eldest.He} stops at that one, and leaves the finger there for some time.`],
    bad: `"That's enough of that," says {hard.first}. "I came here to eat."` },
};
const usable = (s: Play) => Object.entries(PAGES).filter(([k, p]) => s.x[`used_${k}`] === undefined && s.holds(p.if));
/** Three of them at a time: one at least that this is the time for, if there's one left. */
const three = (s: Play) => { const all = usable(s), fits = all.filter(([, p]) => p.at.includes(s.at)); return [...fits.slice(0, 2), ...all.filter((x) => !fits.includes(x))].slice(0, 3); };
const pageAnswers = (s: Play): Record<string, VigilAnswer> => Object.fromEntries(three(s).map(([k, p]): [string, VigilAnswer] => [`page_${k}`, {
  say: p.say, hint: p.hint, why: WHY, noise: 'page', spot: 'book', does: [new Keeps(`used_${k}`, 'yes')], goes: [
    { odds: lands(p.at), does: [...p.good, new Passes()], ends: p.ends },
    { does: [new Moves('warm', -p.hurts), new Passes()], ends: p.bad },
  ] }]));

export const DINER = new Vigil('diner', {
  name: 'The last table', about: 'Four very old people, a book with one line left in it, and the special.',
  cast: {
    hard: new Old((p, w) => (never(w, p).some((k) => k.cause === 'murder') ? 40 : never(w, p).length ? 6 : 0.1) * (age(w, p) - 50)),
    eldest: new Old((p, w) => Math.max(1, age(w, p) - 60) ** 4),
    quiet: new Old((p, w, so) => (friendly(w, p.id, Number(so.hard)) || friendly(w, p.id, Number(so.eldest)) ? 30 : 1) * (age(w, p) - 50)),
    seller: new Old((p, w) => (p.wealth < era(w, 1500) ? 12 : 1) * (kids(w, p).length ? 5 : 1)),
    kid: new Close([RING.grandchildren, RING.children], { to: 'seller', optional: true, age: [18, 60], never: [] }),
    mate: new Close([RING.mate], { to: 'seller', optional: true, age: [50, 99], never: [] }),
    reason: new ReasonPart({ kidney: (_c, so) => (so.kid === undefined ? 0 : 4), hip: (_c, so) => (so.mate === undefined ? 0 : 2), house: (_c, so) => (so.kid === undefined && so.mate === undefined ? 1 : 0) }),
    victim: new DeadPart((p, { w }, so) => never(w, P(w, Number(so.hard ?? -1))).includes(p), { optional: true, better: (p) => (p.cause === 'murder' ? 60 : 1) * (p.died! - p.born < 45 * 365 ? 3 : 1) }),
    waitress: new PersonPart({ sex: 'f', life: false, age: [58, 74], also: (p, { w }) => p.houseId !== me(w).houseId, better: (p) => (['shopkeeper', 'clerk', 'baker'].includes(p.role) ? 4 : 1) }),
    buyer: new PersonPart({ life: true, age: [24, 50], also: (p, { w }, so) => elsewhere(w, p, so) && !p.traits.includes('made') && (p.rank === 'boss' || p.rank === 'underboss'), better: (p) => (p.rank === 'boss' ? 3 : 1) * (p.wealth > 5000 ? 6 : 1) * (p.traits.includes('modern') || p.traits.includes('proud') ? 3 : 1) }),
    lead: new NotePart(({ w }, so) => (loyalty(w, Number(so.quiet), Number(so.hard)) > loyalty(w, Number(so.quiet), Number(so.eldest)) ? 'hard' : 'eldest')),
    price: new SumPart(({ w }) => era(w, 6000)), share: sum(60), whole: new SumPart((_c, so) => Number(so.price) * 2),
    names: new NotePart(({ w }) => Object.values(w.people).filter((p) => p.traits.includes('made')).length), alive: new NotePart(({ w }) => Object.values(w.people).filter((p) => p.traits.includes('made') && isAlive(p)).length),
    ages: new NotePart(({ w }, so) => CHAIRS.reduce((n, k) => n + Math.floor(age(w, w.people[Number(so[k])])), 0)),
    vkin: new NotePart(({ w }, so) => (so.victim === undefined ? '' : kinWord(w, w.people[Number(so.hard)], w.people[Number(so.victim)]) ?? 'cousin')), vyear: new NotePart(({ w }, so) => (so.victim === undefined ? '' : yearOf(w.people[Number(so.victim)].died!))),
    bill: new SumPart(({ w }) => era(w, 24)),
  },
  later: { ...Object.fromEntries(['jokewith', 'mateof', 'mated', 'given', 'giver', 'nickof', 'writer'].map((k) => [k, new DeadPart(() => false, { optional: true })])), ...Object.fromEntries(['jokeyr', 'nickname', 'wara', 'warb', 'waryear', 'wardead', 'givenyr', 'knocks', 'have', 'against', 'yes', 'no'].map((k) => [k, new Noted()])) },
  title: `The last table`, where: `The corner booth. {now}`,
  clock: ['The ramp', 'The menus', 'Coffee', 'The soup', 'The meat loaf', 'The pills', 'More coffee', 'The pie', 'The bill', 'The hands'],
  clockTip: 'It\'s a long lunch, and it goes in this order. Most things that you do take you on to the next of it.',
  gauges: {
    warm: { label: 'The table', tip: 'How they\'re getting on. A story that\'s told at the right time warms it, and the wrong one can empty it. If it gets cold enough, somebody stands up.', start: 48, words: [[12, 'somebody\'s standing up'], [32, 'cold'], [56, 'civil'], [80, 'warm'], [100, 'like a christening']], red: ['below', 26] },
    tired: { label: 'How tired they are', tip: 'They\'re old, and it\'s a big lunch. Coffee helps. If they get too tired they\'ll go home, and nothing will have been said.', start: 14, words: [[28, 'wide awake'], [50, 'comfortable'], [72, 'yawning'], [92, 'going'], [100, 'gone']], red: ['above', 72] },
  },
  things: {
    card: { label: 'A lawyer\'s card', tip: 'It has raised letters. Whoever wants the book left it with you, and there isn\'t anybody at this table who\'d like to see it.' },
    pen: { label: 'The lawyer\'s pen', tip: 'It cost more than the lunch will. You were meant to sign something with it.' },
  },
  sets: (s) => {
    const { w } = s, q = s.p('quiet')!, id = (k: Chair) => s.p(k)!.id;
    for (const k of ['quiet', 'eldest', 'hard', 'seller'] as const) s.comes(id(k));
    s.v.g.h = s.p('victim') ? 10 : 24; s.v.g.e = 78; s.add('warm', Math.round((loyalty(w, id('hard'), s.you.id) + loyalty(w, id('eldest'), s.you.id)) / 12 - hatred(w, id('hard'), s.you.id) / 6));
    const pal = (['hard', 'eldest'] as const).map((k) => ({ k, y: friendly(w, q.id, id(k)) })).find((x) => x.y); if (pal) { s.x.jokewith = id(pal.k); s.x.jokerole = pal.k; s.x.jokeyr = pal.y!; }
    const named = CHAIRS.map((k) => s.p(k)!).find((p) => p.nick); if (named) { s.x.nickof = named.id; s.x.nickname = named.nick!; }
    const wed = CHAIRS.map((k) => s.p(k)!).find((p) => P(w, p.spouse)); if (wed) { s.x.mateof = wed.id; s.x.mated = wed.spouse!; }
    const os = CHAIRS.map((k) => s.p(k)!.outfitId), war = w.wars.filter((x) => x.ended && os.includes(x.a) && os.includes(x.b) && x.losses.a + x.losses.b > 1).sort((a, b) => b.losses.a + b.losses.b - a.losses.a - a.losses.b)[0];
    if (war) { s.x.wara = w.outfits[war.a].name; s.x.warb = w.outfits[war.b].name; s.x.waryear = yearOf(war.started); s.x.wardead = war.losses.a + war.losses.b; }
    const g = (w.killings ?? []).find((k) => k.reason === 'the peace' && CHAIRS.some((r) => id(r) === k.killer)); if (g) { s.x.given = g.victim; s.x.giver = g.killer!; s.x.givenyr = yearOf(g.day); }
    const wrote = metIn(w, 'v2_memoir', 'captain'); if (wrote !== undefined && !CHAIRS.some((k) => id(k) === wrote)) s.x.writer = wrote;
    // whoever was looked in on the day before is that much easier to sit next to
    if (s.x.fond === 'hard') s.v.g.h += 12; if (s.x.fond === 'quiet') s.add('warm', 8); if (s.x.why_ === 'yes') s.x.brandwhy = 'yes';
    s.x.turn = 0; if (s.x.lawyer === 'yes' || s.x.run === undefined) { s.gets('card'); s.gets('pen'); }
  },
  first: 'door', hub: 'table',
  hour: (s) => { s.add('tired', s.at === 6 ? -10 : 7); },
  done: (s) => (s.g('warm') <= 8 ? 'row' : s.g('tired') >= 100 ? 'month' : undefined),
  beats: {
    door: {
      words: [[is((s) => age(s.w, s.you) < 55), `It's the only place off the highway with a ramp. Inside the door there's a hat stand, where the guns used to be left, and a walking frame's parked under it with a rubber ring hanging from the handle.\n\nThe four people in the corner booth are {ages} years old between them. They've all got their coats on. {eldest.name} is in the middle, and looks a good deal taller than {eldest.he} is.`],
        `It's the only place off the highway with a ramp, and you were glad of it. Inside the door there's a hat stand, where the guns used to be left, and a walking frame's parked under it with a rubber ring hanging from the handle.\n\nThe other four are in the corner booth with their coats on. They're {ages} years old between them. {eldest.name} is in the middle, and looks a good deal taller than {eldest.he} is.`],
      says: { who: 'hard', t: `You're letting the heat out.` }, who: 'hard', mood: 'wary', noise: 'bell',
      answers: {
        quiet: { say: `Sit on the end, by {quiet}.`, hint: `{quiet.He}'s moving up already. {quiet.He}'s got a little book out, and a pencil.`, spot: 'quiet', does: [new Notices(`{one.first} has only one thing written in {one.his} little book, on the first Thursday of every month, up to the end of next year. It's this.`, 'quiet'), new Keeps('lunch', 'yes'), new Passes(), new To('menus')], ends: `"I was here at two," says {quiet.first}. "I like to see them get the table ready."` },
        seller: { say: `Sit on the other end, by {seller}.`, hint: `{seller.He}'s got a telephone in {seller.his} lap, and keeps looking at it.`, spot: 'seller', noise: 'phone', does: [new Notices(`{one.first}'s telephone has rung twice since you sat down. {one.He} turns it over so that nobody can see who it is.`, 'seller'), new Keeps('phone', 'yes'), new Passes(), new To('menus')], ends: `"My daughter-in-law," says {seller.first}, of the telephone. {seller.He} hasn't been asked.` },
        chair: { say: `Take the chair, with your back to the door.`, hint: `There are four people in that booth, and there's a reason why nobody's in the chair.`, spot: 'chair', does: [new Moves('warm', 9), new Moves('h', 8), new Passes(), new To('menus')], ends: `They watch you do it. "Well," says {hard.first}, after some time, and pushes the bread over. Nobody has sat there since somebody's cousin did.` },
      },
    },
    menus: {
      words: `The menus have got pictures on. {quiet.first} wants whatever [lead:hard? {hard.first}'s|{eldest.first}'s] having, and {seller.first}, who always has the special, only wants the soup. {hard.first} has brought {hard.his} own salt, and puts it by {hard.his} plate, where everybody can see that {hard.he} doesn't trust the other one.\n\nIt says {waitress.first} on the waitress's badge. She's been bringing these people their lunch since the cars had fins, and they call her "miss".`,
      says: { who: 'waitress', t: `You're new, so I'll tell you. It's weddings with the coffee, money with the meat, and the dead go with the pie. I've seen it done the other way round. I had to have that wall painted.` }, who: 'waitress', mood: 'sly',
      answers: {
        name: { say: `"Thank you, {waitress}. I'll have the special."`, hint: `It's on her badge, for anybody who looks.`, does: [new Keeps('her', 'yes'), new Moves('warm', 4), new Bond('waitress', 'v2_diner_badge', 10), new Passes(), new To('book')], ends: `She writes it down, and then she looks up, as people do when they've heard a noise in another room.` },
        same: { say: `"I'll have what {hard}'s having."`, hint: `{hard.He} likes to be asked. {hard.He} likes to be copied even more.`, does: [new Moves('h', 7), new Passes(), new To('book')], ends: `"The liver," says {hard.first}, and watches you eat all of it, and very nearly smiles.` },
        coffee: { say: `"Just coffee."`, hint: `You'd have both of your hands free, and somebody would mind.`, does: [new Moves('warm', -6), new Moves('tired', -5), new Passes(), new To('book')], ends: `{eldest.first} puts the menu back into your hands and closes your fingers on it. "Nobody," {eldest.he} says, "just coffees."` },
      },
    },
    book: {
      words: `It takes three of you to get {eldest.first} up, because {eldest.he}'s sitting on it. It's a grocer's ledger with a rubber band round it. Everybody who was ever let in is in there, in ink, with whoever spoke for them: {names} names, and {alive} of those are still breathing.\n\nThere's one line left, at the bottom of the last page. The shop that they used to buy them from has been a car park for thirty years.`,
      says: { who: 'hard', t: `So. Does somebody go and buy another one, or don't they?` }, who: 'hard', mood: 'hard', noise: 'slam',
      answers: {
        round: { say: `Look round the table.`, hint: `Somebody'll say something. They never could leave a silence alone.`, does: [new To('round')] },
      },
    },
    round: {
      title: 'Four opinions',
      words: `"I'll go along with anything," says {eldest.first}, and kicks you under the table, quite hard.\n\n"I'd go home tomorrow, me," says {seller.first}. "Only you've got to think of the brand."\n\n"I'm not stopping," says {hard.first}. "If we stop now, what was it for?"\n\n{quiet.first} says that {quiet.he} thinks what [lead:hard? {hard.first}|{eldest.first}] thinks, and looks at the pie cabinet.`,
      who: (s) => s.p('seller')?.id, mood: 'uneasy',
      answers: {
        hard: { say: `"What was what for, {hard}?"`, spot: 'hard', hint: `{hard.He} said it to the salt.`, does: [new Moves('h', 6), new Keeps('knowsv', (s) => (s.p('victim') ? 'yes' : 'no')), new Passes(), on((s) => { if (s.p('victim')) s.note(`{one.first} had a {vkin}, {victim.first}, who was going to be put in the book, and died first. That was in {vyear}.`, s.p('hard')!.id); })],
          ends: [['victim', `"{victim.first} was going in on the Friday," says {hard.first}. It was {hard.his} {vkin}, and it was {vyear}. "They'd bought the wine." Then {hard.he} tells you to eat your soup, and it hasn't come yet.`], `"I missed nine Christmases," says {hard.first}. "One of them I was in a trunk." {hard.He} means of a car. "You tell me what for."`] },
        seller: { say: `"The what?"`, spot: 'seller', hint: `It isn't a word that you'd have thought {seller.he} knew.`, noise: 'ask', does: [new Keeps('brand', 'yes'), new Passes(), new Notices(`{one.first} said "brand". Nobody at this table has ever said "brand". Somebody has been talking to {one.him}.`, 'seller')], ends: `Everybody looks at {seller.him}. "It's what they do to cows," says {quiet.first}, to be helpful. {seller.first} says that {seller.he} read it somewhere, and drops {seller.his} spoon.` },
        quiet: { say: `"And what do you think, {quiet}?"`, spot: 'quiet', hint: `You might be the first person who's asked.`, does: [new Keeps('lunch', 'yes'), new Passes(), new Notices(`{one.first} isn't worried about the book. {one.He}'s worried about Thursdays.`, 'quiet')], ends: `{quiet.first} looks behind {quiet.him}, to see who you mean. "What would we do on the Thursday?" {quiet.he} says. "If there wasn't one." Nobody answers, because nobody was listening.` },
        eldest: { say: `Look at what {eldest} has just put under {eldest.his} napkin.`, spot: 'pills', hint: `It was a small plastic box, with the days on it.`, does: [new Keeps('box', 'yes'), new Passes(), new Notices(`{one.first}'s pills are in a box with a lid for each day. It's Thursday, and there are still pills in the Monday.`, 'eldest')], ends: `{eldest.first} sees you see it. {eldest.He} puts one finger to {eldest.his} lips, and then uses it to get something out of a tooth.` },
      },
    },
    table: {
      words: [
        [is((s) => s.g('warm') < 30 && s.at < 5), `{now}. Nobody's talking. You can hear {quiet.first} chew. {hard.first} has moved {hard.his} salt to the other side of the plate, away from everybody, and the book lies shut in the middle with a ring on it from somebody's cup.`],
        [is((s) => s.g('warm') < 30), `{now}. They're all looking out of the window, so as not to look at one another, and there's nothing out there except trucks. {eldest.first} has begun to button {eldest.his} coat, and has got the wrong button.`],
        [is((s) => s.g('tired') > 66), `{now}. {eldest.first} has said the same thing twice, and nobody has noticed but you. {quiet.first}'s chin goes down, and comes up again, and {quiet.he} says, "I was listening."`],
        [is((s) => s.at <= 3), `{now}. It's red, and that's all that anybody'll say for it. The book's open between the sugar and the ketchup, and they're reading it upside down and passing the glasses round, because there are only two pairs that work. Things have been stuck in at some of the pages.`],
        [is((s) => s.at === 4 && s.g('warm') > 62), `{now}. {quiet.first} is cutting up {eldest.first}'s for {eldest.him}, and they're both pretending that {quiet.he} isn't. Somebody turns a page with a fork.`],
        [is((s) => s.at === 4), `{now}. {hard.first} has put salt on everything, and then on the table. The book's got gravy on it by now. The light has gone orange on the car park, and they've undone their coats.`],
        [is((s) => s.at === 5), `{now}, and water to take them with. {eldest.first} is reading out the names of streets, and the others say what's there now. It's a nail place. It's a nail place. It's a hole.`],
        [is((s) => s.g('warm') > 62), `{now}. {waitress.first} fills them up without being asked. {seller.first} has done a card trick for the child in the paper crown, and it went wrong, and {seller.he} did it again. The trucks have got their lights on.`],
        `{now}. The cups have come, and the wrong people have got them, and nobody likes to say. Out of the window the trucks go by with their lights on, and {seller.first} watches every one of them as if it might be coming in.`,
      ],
      answers: (s) => ({
        ...pageAnswers(s),
        ...(s.x.knowsv === 'yes' && s.x.looked === undefined ? { look: { say: `Look {victim} up in the book.`, hint: `{victim.He} was going in on the Friday. You'd like to see whether anybody did it afterwards.`, spot: 'book', noise: 'heart', does: [new To('missing')] } satisfies VigilAnswer } : {}),
        ...(clues(s) >= 2 && s.x.freed !== 'yes' && s.x.accused === undefined ? { paid: { say: `"Somebody at this table's been paid. I'm not going to say who."`, hint: `You're fairly sure who. It might be interesting to see who isn't.`, noise: 'gavel', does: [new Keeps('accused', 'yes'), new To('paid')] } satisfies VigilAnswer } : {}),
        air: { say: `Take somebody outside for some air.`, hint: `There are things that people will only say in a car park.`, spot: 'window', if: is((q) => q.times('table:air') < 2), does: [new To('air')] },
        counter: { say: `Take the cups back to the counter yourself.`, hint: [[is((q) => q.seen('counter')), `She's still got the jug in her hand. She'd tell you one more thing.`], `{waitress} hears everything that's said in this room. Nobody asks her about it.`], spot: 'pot', if: is((q) => q.times('table:counter') < 2), does: [new To('counter')] },
        car: { say: `Look at the grey car.`, hint: `It's cleaner than anything else in the car park, and there's somebody sitting in it.`, spot: 'car', once: true, if: is((q) => q.x.car === undefined), does: [new Keeps('car', 'yes'), new Notices(`There's a clean grey car outside with two people in it. One's eating a salad from a box. The other's {buyer.name}, and keeps looking at this window.`), new Moves('tired', 2)], ends: `The one who isn't eating is {buyer.name}, of {buyer.outfit}. {buyer.He}'s {buyer.age}, and asked twice to be let in, and it's a matter of record that both times somebody at this table laughed.` },
        knock: { say: `Go out to the grey car, and knock on the window.`, hint: `{buyer} is the only person here that nobody's talked to.`, spot: 'car', once: true, if: is((q) => q.x.car === 'yes' || q.x.lawyer === 'yes'), does: [new Keeps('car', 'yes'), new To('salad')] },
      }),
    },
    salad: {
      who: 'buyer', mood: 'haughty',
      words: [[is((s) => s.x.brandwhy === 'yes'), `{buyer.first} has stopped eating. {buyer.He} hasn't got a salad face any more. It's {buyer.age} years' worth of somebody who wasn't picked.\n\n"They sit on it," {buyer.he} says. "Did you know that? They sit on it like a cushion."`],
        `The window goes down three inches. {buyer.name} has a paper napkin tucked into a very good collar, and a lawyer who doesn't look round.\n\n"There's no pressure," says {buyer.first}. "Somebody's going to buy the next one, and it's going to be me. It'd be tidier if it went through on a vote." There's an envelope on the dashboard. It has been out there in the sun all afternoon, in case somebody else wanted one.`],
      answers: {
        why: { say: `"What do you want it for?"`, if: is((s) => s.x.brandwhy !== 'yes'), hint: `It isn't a trick. {buyer.He} might not have been asked before.`, noise: 'ask', does: [new Keeps('brandwhy', 'yes'), new Notices(`{one.name} has asked twice to be put in that book. It's the old one that {one.he} wants.`, 'buyer'), new To('salad')], ends: `"It's a recognised name," says {buyer.first}. "It's got" and then {buyer.he} looks for the word, and hasn't got it. "I asked to be in it," {buyer.he} says. "Twice. One of them laughed." The lawyer turns the radio on.` },
        in: { say: `"There's one line left in it. Come in and ask them again."`, if: is((s) => s.x.brandwhy === 'yes'), hint: `They'd have to look at {buyer.him}. {buyer.He}'d have to look at them.`, noise: 'bell', does: [new To('guest')], ends: `{buyer.first} takes the napkin out, and puts it back, and takes it out. "Do I look all right?" {buyer.he} says. {buyer.He}'s asking you, and not the lawyer.` },
        take: { say: `Reach in, and take the envelope.`, if: is((s) => s.x.took !== 'yes'), hint: `It's {price}, for keeping a hand down. They'd be able to see you from here when you did it.`, noise: 'coin', does: [new Gain('price'), new Keeps('took', 'yes'), new Passes()], ends: `It's warm from the sun. "We appreciate it," says {buyer.first}. When you get back to the booth {waitress.first} has kept your plate hot, with another plate over the top.` },
        go: { say: `"Your engine's running."`, hint: `It isn't. You'd go back in having looked at {buyer.him}, and that's all.`, does: [new Moves('tired', -3), new Passes()], ends: `They both look at the dashboard. You're halfway up the ramp before anybody works it out, and the window goes up.` },
      },
    },
    guest: {
      who: 'buyer', mood: 'uneasy', title: 'The third time of asking',
      words: `{buyer.first} stands at the end of the booth in four hundred dollars' worth of shoes. Nobody moves up.\n\n"We said no to you," says {eldest.first}.\n\n"Twice," says {buyer.first}.\n\n"What was it for?" They look at one another. Nobody can remember. {quiet.first} thinks that it might have been the shoes. They squeaked.`,
      answers: {
        page: { say: `Turn the book round, to the last page.`, spot: 'book', hint: `Somebody who's in the old one has got no use for a new one. {hard} mightn't care for it.`, why: 'How warm the table is.', noise: 'page', goes: [
          { odds: (s) => Math.min(0.94, 0.12 + (s as Play).g('warm') * 0.011), does: [new Keeps('wants', 'yes'), new Moves('h', -6), new Moves('warm', 5), new Notices(`{one.name} would sooner have the last line in this one than the first in another. If {one.he} had it, {one.he}'d have no reason to pay anybody.`, 'buyer'), new Passes()], ends: `{buyer.first} looks at the line for some time, and doesn't touch it. "I'd have to ask who'd speak for me," {buyer.he} says, and it's so exactly what somebody ought to say that {eldest.first} pushes the bread at {buyer.him}. {buyer.He} goes and sits at the counter, very straight, to wait.` },
          { does: [new Moves('h', 14), new Moves('warm', -8), new Shame('buyer', 'v2_diner_third', 8), new Passes()], ends: `Somebody laughs. It's {quiet.first}, and it's only because of the shoes, which squeak all the way back to the door.` },
        ] },
        brand: { say: `"Tell them about the brand."`, hint: `{buyer.He}'d tell them. {hard}'s got {hard.his} good ear turned this way.`, does: [new Moves('h', 32), new Moves('warm', -4), new Slight('buyer', 'v2_diner_third', 10), new Notices(`{one.first} has heard what'd be done with the next book. There'd be a leaflet.`, 'hard'), new Passes()], ends: `{buyer.first} tells them. There's a part about growth. There's going to be a leaflet. "And what do they do?" says {hard.first}. "The people in it." {buyer.first} says that it's more of a network. {hard.first} looks at you, and then at the leaflet, and puts salt on it.` },
      },
    },
    phone: {
      at: [3, 4], if: is((s) => s.x.freed !== 'yes' && s.x.out_seller === undefined), noise: 'phone', who: 'seller', mood: 'afraid',
      words: `{seller.first}'s telephone goes round in a circle on the table, by itself, buzzing. {seller.He} gets a hand to it, and misses, and it ends up against your plate. You can see who it is. [reason:kidney? It says WARD NINE.|][reason:hip? It says CLINIC, DEPOSIT.|][reason:house? It says BANK, DON'T ANSWER.|]`,
      answers: {
        give: { say: `Give it back, face down.`, hint: `{seller.He}'d know that you'd seen. The others wouldn't.`, does: [new Keeps('phone', 'yes'), new Esteem('seller', 'v2_diner_phone', 8), new Notices(`[reason:kidney? WARD NINE rang {one.first} at the table.|][reason:hip? A clinic rang {one.first} at the table, about a deposit.|][reason:house? {one.first}'s bank rang, and {one.he} has a name for it.|] {one.He} said that it was {one.his} chiropodist.`, 'seller')], ends: `"My chiropodist," says {seller.first}. {seller.His} hand's shaking. {hard.first} says that {hard.he} wouldn't take calls from a foot.` },
        answer: { say: `Answer it.`, hint: `It's rude, and you'd know.`, hard: true, sure: 'It isn\'t yours. Answer it?', does: [new Keeps('phone', 'yes'), new Keeps('medical', 'yes'), new Moves('warm', -9), new Slight('seller', 'v2_diner_rang', 8), new Notices(`[reason:kidney? {kid.first} is on a ward, and wants to know if {one.first} has "done it" yet.|][reason:hip? {mate.first}'s new hip has been paid for, in cash, this week.|][reason:house? {one.first} owed the bank for the house, and on Monday somebody paid it.|]`, 'seller')], ends: [['reason:kidney', `"Did you do it yet?" says somebody young, a long way off, with a trolley going past. "Did they mind?" It's {kid.first}. You say that you'll pass it on. {seller.first} holds out {seller.his} hand for the telephone, and doesn't ask who it was.`], ['reason:hip', `It's about {mate.first}'s hip. "We've had the whole amount in cash," says a very pleasant voice, "and we only wondered whether anybody'd like a receipt." {seller.first} doesn't ask who it was.`], `"We've had the arrears," says a voice that has a cold. "All of them. In a bag." They'd only like to know if there's been a mistake. {seller.first} doesn't ask who it was.`] },
      },
    },
    balloon: {
      at: [4, 5], now: true, noise: 'shot',
      words: `There's a bang.\n\nIt was at the counter end, and it was loud, and by the time that you've turned your head there's nobody in the booth. There are five plates, and a pair of glasses still rocking. Then somebody says "Happy birthday" in a small voice, and you see the string.\n\nIt was a balloon. The other four are under the table. {hard.first} hasn't knelt since the last time that {hard.he} was made to, and {hard.he}'s lying right on top of {eldest.first}, with both arms round {eldest.his} head.`,
      answers: {
        knock: { say: `Get down there with them, and say, "Knock once if you're tired of this."`, hint: `Nobody can see anybody's face. They'll never be easier to ask.`, noise: 'knock', does: [on((s) => { s.x.knocks = HOW_MANY[secretly(s)]; s.note(`Under the table, in the dark, {knocks} of the four knocked. Nobody can say who. It's more than would say so out loud.`); }), new Moves('warm', 12), new Moves('h', 6)], ends: `It's quiet for a while. Then somebody knocks on the underside of the table, and somebody else does. You count {knocks}. It's the first secret ballot that any of them has ever been in, and nobody's been hit.` },
        hard: { say: `"You got on top of {eldest}, {hard}."`, hint: `{hard.He} did it before {hard.he} knew what it was.`, does: [new Moves('h', 16), new Moves('warm', 10), new Bond('eldest', 'v2_diner_balloon', 12, 'hard')], ends: `"I fell," says {hard.first}, from somewhere near your shoe. {eldest.first} says that in that case would {hard.he} mind falling off again, because {eldest.he} can't feel {eldest.his} leg.` },
        tea: { say: `Stay in your seat, and go on with your peas.`, hint: `Somebody has to look as though nothing's happened.`, does: [new Moves('warm', 6), new Standing(1)], ends: `It takes them eleven minutes to get out. A small girl in a paper crown bends down to ask what they're playing, and {quiet.first} tells her, and she says that she isn't allowed.` },
      },
    },
    pills: {
      at: [5, 6], now: true, noise: 'bell', who: 'eldest', mood: 'sly',
      words: `Somebody's watch goes off, and then somebody else's, and they all get their boxes out. For a minute it's like a card game. "What's the blue one?" "Heart." "I've got two blue ones." "I'll swap you."\n\n{eldest.first} has rattled {eldest.his}, and put it away again. It has a lid for each day. It's Thursday, and Monday's still in there, and Tuesday, and Wednesday.`,
      answers: {
        ask: { say: `Ask {eldest.him}, quietly, how long it's been.`, hint: `The others are arguing about whose is whose.`, does: [new To('asleep')], ends: `"They make me sleep," {eldest.first} says. "I've been asleep for two years. I thought that I'd like to be awake for this."` },
        tell: { say: `"{eldest} isn't taking {eldest.his} pills."`, hint: `They'd all shout at once. {eldest.He}'d take one to make it stop.`, does: [new Keeps('pill', 'yes'), new Moves('tired', 16), new Moves('e', -12), new Moves('warm', 6), new Slight('eldest', 'v2_diner_told', 8), new Passes()], ends: `You've never heard four people be so angry with somebody for being ill. {hard.first} stands over {eldest.him} until {eldest.he} has swallowed it, and makes {eldest.him} open {eldest.his} mouth. "Thank you very much," {eldest.first} says to you.` },
        wink: { say: `Say nothing.`, hint: `It's {eldest.his} box.`, does: [new Notices(`{one.first} hasn't taken a pill since Sunday, and knows it, and would like you to mind your own business.`, 'eldest'), new Bond('eldest', 'v2_diner_wink', 10), new Passes()], ends: `{eldest.first} winks at you. It takes the whole of one side of {eldest.his} face.` },
      },
    },
    asleep: {
      who: 'eldest', mood: 'warm',
      words: `If {eldest.he} takes today's, {eldest.he}'ll be asleep by the pie, and you'd be a hand short. If {eldest.he} doesn't, {eldest.he}'ll be awake for it. {eldest.He} has worked that out as well. {eldest.He}'s holding the box out to you under the edge of the table, to see what you'll do.`,
      answers: {
        make: { say: `Open the Thursday, and give it to {eldest.him}.`, hint: `You'd have {eldest.him} for another year or two, and you wouldn't have {eldest.his} vote for certain.`, does: [new Keeps('pill', 'yes'), new Moves('tired', 14), new Moves('e', 4), new Bond('eldest', 'v2_diner_pill', 18), new Passes()], ends: `{eldest.first} looks at it for a bit, and takes it with the last of your coffee. "You'd better be quick, then," {eldest.he} says.` },
        leave: { say: `Shut it, and give it back.`, hint: `{eldest.He}'d see how it came out. That's all that {eldest.he}'s asking for.`, does: [new Moves('e', 16), new Bond('eldest', 'v2_diner_wink', 16), new Notices(`{one.first} would rather be awake. {one.He} asked you, and you let {one.him}.`, 'eldest'), new Passes()], ends: `"Good," says {eldest.first}, and pats your hand twice. {eldest.He} sits up straighter, now that there's no book to help.` },
      },
    },
    missing: {
      who: 'victim', mood: 'calm', title: (`{victim.name}`),
      words: `There's no {victim.first}. You go through {vyear} twice, with your finger. There's a photograph instead, pushed into the binding by somebody who wanted it kept flat, and {hard.first} has stopped chewing.\n\n{hard.He} knew that it wouldn't be there. {hard.He} has looked every time that the book's been out, and {hard.he} has never once said so to anybody.`,
      answers: {
        line: { say: `Turn to the last page, and put your finger on the last line.`, hint: `You needn't say anything. {hard.He} can count.`, noise: 'heart', does: [new Keeps('looked', 'yes'), new Moves('h', 20), new Moves('warm', 6), new Notices(`{victim.name} isn't in the book. There's one line left.`, 'hard'), new Passes()], ends: `{hard.first} looks at your finger. Then {hard.he} gets {hard.his} handkerchief out and cleans both pairs of glasses with it, though only one of them's {hard.his}.` },
        shut: { say: `Close it, and pass {hard.him} the salt.`, hint: `{hard.He}'d know that you know. It could wait until the pie.`, does: [new Keeps('looked', 'yes'), new Moves('h', 10), new Passes()], ends: `"It's low sodium," says {hard.first}, very quietly. "Don't tell them. I've had blood pressure since I was fifty."` },
      },
    },
    air: {
      words: `It smells of diesel out there, and the sun's on the highway. You could manage one of them down the ramp and back before the next plate comes.`,
      answers: Object.fromEntries(CHAIRS.map((k): [string, VigilAnswer] => [k, { say: `{${k}}.`, spot: k, if: is((s) => s.x[`air_${k}`] === undefined && s.x[`out_${k}`] === undefined), hint: { eldest: `{eldest.He}'d need the frame.`, seller: `{seller.He}'s looking at the car park already.`, hard: `{hard.He}'d want to know why.`, quiet: `Nobody's ever taken {quiet.him} outside for anything good.` }[k], does: [new Keeps(`air_${k}`, 'yes'), new Keeps('outside', k), new To(`out_${k}`)] }])),
    },
    out_eldest: { who: 'eldest', mood: 'warm', words: [['invited:yes', `{eldest.first} goes down the ramp backwards, holding on to you. At the bottom {eldest.he} stops and looks at the trucks. "I used to know what was in every one of those," {eldest.he} says. "Now I couldn't tell you what it's for." Then, "I spoke for thirty-one people in that book. I've been to twenty-six of the funerals. I don't want to speak for anybody else."`], `{eldest.first} goes down the ramp backwards, holding on to you. At the bottom {eldest.he} stops and looks at the trucks. "It's two and two," {eldest.he} says. "It has been for years. If I say it, I'm dying. If {hard.first} says it, somebody got to {hard.him}. It's got to be you."`],
      answers: { back: { say: `"And if I think that it should go on?"`, hint: `{eldest.He} got you here. {eldest.He} hasn't asked you what you think.`, does: [new Moves('e', 4), new Moves('tired', 4), new Passes()], ends: `"Then say that," says {eldest.first}. "But say something. I'm sick of the soup."` }, sit: { say: `Let {eldest.him} have a minute in the sun.`, hint: `The others would wait. It isn't as if they had anywhere to be.`, does: [new Moves('tired', -9), new Bond('eldest', 'v2_diner_sun', 10), new Passes()], ends: `{eldest.first} shuts {eldest.his} eyes with {eldest.his} face up. You stand so that nobody can see from the window. It's four minutes, by the clock over the pumps.` } } },
    out_hard: { who: 'hard', mood: 'haughty', words: `{hard.first} won't take your arm. {hard.He} stands by the bins, with the wind in {hard.his} coat. "You'll be all right," {hard.he} says. "You'll go home and have your life. I've had mine. I had it here. You want me to put my hand up, and say that I needn't have come?"`,
      answers: { who: { say: `"Who was it that you lost?"`, if: is((s) => !!s.p('victim')), hint: `{hard.He} hasn't come out here for the air either.`, does: [new Keeps('knowsv', 'yes'), new Moves('h', 10), new Notices(`{one.first} had a {vkin}, {victim.first}, who was going to be put in the book, and died first. That was in {vyear}.`, 'hard'), new Passes()], ends: `"{victim.first}," says {hard.first}. {hard.He} tells you what {victim.he} was wearing. It was {vyear}, and {hard.he} has got it right down to the socks. "{victim.He} never even got in the book."` }, card: { say: `Show {hard.him} the lawyer's card.`, needs: 'card', hint: `{hard.He}'d rather burn it than sell it.`, noise: 'slam', does: [new Uses('card'), new Moves('h', 42), new Moves('warm', -4), new Notices(`{one.first} knows who's in the grey car, and what for.`, 'hard'), new Passes()], ends: `{hard.first} reads it at arm's length, and then turns round and looks at the grey car for as long as it takes. "That's who'd get it?" {hard.he} says. {hard.He} tears it across, and across again, and hasn't got the thumbs for a third.` }, cold: { say: `"No. I want you to come in out of the wind."`, hint: `It's a small thing. {hard.He} doesn't get many.`, does: [new Moves('h', 9), new Moves('warm', 5), new Passes()], ends: `"I'm not cold," says {hard.first}. {hard.He} takes your arm going up.` } } },
    out_quiet: { who: 'quiet', mood: 'uneasy', words: `{quiet.first} has brought {quiet.his} little book out with {quiet.him}, in case it wasn't there when {quiet.he} got back. [seen:quiet? "You saw the chair," {quiet.he} says. "There's only the one."|{quiet.He} has a room over a dry cleaner's. It's got a table in it, and one chair.] "I'd vote for whatever they like," {quiet.he} says. "It's only that I've bought the bus pass."`,
      answers: { lunch: { say: `"Nobody's said anything about stopping the lunch."`, hint: `It's the book that's full. There's nothing the matter with the meat loaf.`, noise: 'heart', does: [new Keeps('lunch', 'kept'), new Moves('warm', 10), new Bond('quiet', 'v2_diner_lunch', 20), new Notices(`{one.first} would put a hand up for anything, as long as there's still a Thursday.`, 'quiet'), new Passes()], ends: `{quiet.first} thinks about it from one end to the other. "We'd still come?" {quiet.he} says. "And not do anything?" {quiet.He} writes it down.` }, lead: { say: `"What if they're wrong?"`, hint: `It's never come up.`, does: [new Moves('tired', 3), new Passes()], ends: `"Then there's two of us," says {quiet.first}. "It's company."` } } },
    out_seller: { who: 'seller', mood: 'afraid',
      words: [[is((s) => clues(s) === 0 && s.x.medical === undefined), `{seller.first} talks about the weather all the way down the ramp. {seller.He} doesn't look at the grey car, and {seller.he} takes such care over it that you do.`], `{seller.first} sees that you're standing between {seller.him} and the grey car, and sits down on the wheel stop. [reason:kidney? It's {seller.his} {kid.kin}, {kid.first}, and it's the kidneys. {kid.He}'s {kid.age}, and there's a list of people waiting for one, and there's a way of being at the top of it.|][reason:hip? It's {seller.his} {mate.kin}, {mate.first}, and it's a hip. {mate.He} has been sleeping in the kitchen since the winter, because of the stairs.|][reason:house? It's the house. They were coming for it on the first.|] "{price}," {seller.he} says. "For keeping my hand down. I've done a lot worse for a lot less."`],
      answers: {
        ask: { say: `Ask what the car's for.`, if: is((s) => clues(s) === 0 && s.x.medical === undefined), hint: `{seller.He}'d lie. You'd hear how well.`, does: [new Keeps('car', 'yes'), new Keeps('phone', 'yes'), new Notices(`{one.first} says that {one.he} has never seen that grey car before. {one.He} said it before you'd pointed at one.`, 'seller'), new Passes()], ends: `"What car?" says {seller.first}. There are nine of them. {seller.He}'s looking at the only one that {seller.he} could mean.` },
        whole: { say: `Pay for all of it, and let {seller.him} vote how {seller.he} likes.`, if: is((s) => clues(s) > 0 || s.x.medical === 'yes'), cost: 'whole', booked: 'somebody else\'s trouble, all of it', hint: `It'd cost twice what they gave {seller.him}, and you'd be buying nothing.`, does: [new Keeps('freed', 'yes'), new Keeps('kidney', 'paid'), new Owes('seller', 'v2_diner_whole', 40), new Name('honour', 6), new Name('generosity', 8), new Notices(`{one.first} can vote however {one.he} likes. You've seen to it.`, 'seller'), new Passes()], ends: `{seller.first} wants to know what {seller.he} has to do for it. You tell {seller.him}, nothing. {seller.He} asks again. It's hard on {seller.him}. Nobody's ever left {seller.him} with nothing to do.` },
        more: { say: `Give {seller.him} what they gave {seller.him}, and a bit more, for the other thing.`, if: is((s) => clues(s) > 0 || s.x.medical === 'yes'), cost: 'price', booked: 'a hand, going up', hint: `{seller.He}'d be yours. {seller.He}'d know just what that made {seller.him}, too.`, does: [new Keeps('freed', 'yes'), new Keeps('kidney', 'bid'), new Shame('seller', 'v2_diner_bid', 8), new Notices(`{one.first} has been bought twice. The second time was you.`, 'seller'), new Passes()], ends: `{seller.first} counts it. You can see {seller.him} hoping that it'll be short. "Twice in one week," {seller.he} says. "I should've gone into this years ago."` },
        kid: { say: `[reason:kidney? "What's {kid.he} like?"|][reason:hip? "How long have you two been married?"|][reason:house? "Does anybody in there know?"|]`, if: is((s) => clues(s) > 0 || s.x.medical === 'yes'), hint: `You wouldn't be asking for anything.`, why: 'How the table has been, and how you say it.', goes: [
          { odds: (s) => Math.min(0.92, (s.x.fond === 'seller' ? 0.45 : 0.2) + (s as Play).g('warm') * 0.006 + skill(s.you, 'presence') * 0.012), does: [new Keeps('freed', 'yes'), new Keeps('kidney', 'sent'), new Bond('seller', 'v2_diner_kid', 24), new Notices(`{one.first} is going to give it back, and hasn't any idea what to do after that.`, 'seller'), new Passes()], ends: `It takes the whole of a red light at the crossing, and then {seller.first} walks over to the grey car, and knocks, and puts an envelope in through the window on top of the salad. "I can't," {seller.he} says when {seller.he} gets back. "I've known them too long."` },
          { does: [new Moves('tired', 4), new Passes()], ends: `{seller.first} tells you. {seller.He} tells you all of it, and at the end {seller.he} blows {seller.his} nose. "So you see," {seller.he} says, and of course you do.` },
        ] },
        leave: { say: `"Then keep it down. I won't say anything."`, if: is((s) => clues(s) > 0 || s.x.medical === 'yes'), hint: `You'd have to find the votes somewhere else. {seller.He}'d never forget it.`, does: [new Owes('seller', 'v2_diner_quiet', 26), new Keeps('kept', 'yes'), new Notices(`{one.first} is going to keep a hand down, and you've said that you'll live with it.`, 'seller'), new Passes()], ends: `{seller.first} looks at you for a long time. Then {seller.he} brushes some crumbs off your coat. There weren't any.` },
      } },
    counter: {
      who: 'waitress', mood: 'easy',
      words: `{waitress.first} is putting cream in a jug. She doesn't stop. "I know what they've all had out," she says, "and what's been put in instead. [her:yes? You read my badge, so you can ask.|You can ask me something. I might even know.]"`,
      answers: {
        want: { say: `"What do they really want?"`, once: true, hint: `She'd have seen it on their plates.`, does: [new Keeps('lunch', (s) => (s.x.lunch === 'kept' ? 'kept' : 'yes')), new Keeps('car', 'yes'), new Notices(`{waitress} says that {one.first} comes at two and wipes the table down {one.self}, so as to have a reason to be here.`, 'quiet'), new Passes()], ends: `"That one wants to be asked back," says {waitress.first}. "That one wants somebody to be sorry. That one's got a friend in a grey car who doesn't tip. And {eldest.first} wants to see the end of it, and doesn't care what of."` },
        done: { say: `"Would you ask them if they've finished?"`, once: true, if: is((s) => s.x.her === 'yes'), hint: `She asks everybody that. She's never had an answer from that table.`, does: [new Keeps('asked', 'yes'), new Notices(`When the plates are empty, {waitress} is going to ask them all if they've finished.`), new Passes()], ends: `She looks at the booth, and then at you, and then at the booth. "That's all that it wants, isn't it?" she says. "Somebody to clear the plates." She puts a clean cloth over her arm.` },
        pot: { say: `"I only came to bring the cups back."`, hint: `Nobody from that booth ever has.`, does: [new Moves('warm', 4), new Bond('waitress', 'v2_diner_cups', 8), new Passes()], ends: `She takes them off you as if they might go off. There's an extra spoon of cream on everybody's after that, and {hard.first} wants to know who's died.` },
        decaf: { once: true, say: `"Who gets the coffee from that other pot?"`, hint: `It's got an orange lid. She only ever takes it to one place.`, does: [new Moves('tired', -6), new Bond('waitress', 'v2_diner_decaf', 8), new Notices(`{one.first} has been getting the decaf since {one.he} was rude to somebody, a very long time ago. {one.He} tells everybody how strong it is.`, 'hard'), new Passes()], ends: `"{hard.He} said something to my sister once," says {waitress.first}. "{hard.He}'s had nothing but decaf for nineteen years. {hard.He} says that it keeps {hard.him} awake." She gives you the real pot for the others.` },
      },
    },
    paid: {
      who: 'hard', mood: 'wary', title: 'Nobody says who',
      words: `Nobody moves. Then {hard.first} clears {hard.his} throat. "If this is about the insurance," {hard.he} says, "I gave some of that back."\n\n"It was only the once," says {quiet.first}, "and I thought he was dead."\n\n"Which time?" says {eldest.first}.\n\nThey go on like that until the peas are cold. You hadn't asked about any of it. There's a truck, and a bishop, and somebody's boat. And {seller.first} hasn't said a word, and {seller.he}'s looking at {seller.his} soup, and one after another the rest of them stop, and look at {seller.him} too.`,
      noise: 'gasp',
      answers: {
        hat: { say: `Put {hard}'s hat in the middle of the table, and put something in it.`, hint: `They'd have to be fond of {seller.him}. Some of them have hidden it very well.`, cost: 'share', booked: 'something in a hat', why: 'How warm the table is.', goes: [
          { odds: (s) => Math.min(0.95, 0.05 + (s as Play).g('warm') * 0.013), does: [new Keeps('freed', 'yes'), new Keeps('kidney', 'hat'), new Moves('warm', 24), new Moves('h', 14), new Bond('seller', 'v2_diner_hat', 30), new Notices(`{one.first}'s trouble is in a hat, in the middle of the table, and it's covered.`, 'seller'), new Passes()], ends: `"How much did they give you?" says {hard.first}. {seller.first} tells {hard.him}. {hard.He}'s disgusted. "I'd have given you more than that not to come." {hard.He} takes a roll out of {hard.his} sock. {quiet.first} puts in the tip. There's a ring in there, when you count it, and nobody'll say whose it is.` },
          { does: [new Moves('warm', -16), new Keeps('out_seller', 'yes'), new Shame('seller', 'v2_diner_shamed', 14), on((s) => s.leaves(s.p('seller')!.id)), new Passes()], ends: `It goes round, and comes back with a bus ticket in it. {seller.first} gets up. It takes {seller.him} a long time, because nobody'll move their knees. The bell goes, over the door.` },
        ] },
        shame: { say: `"Tell them who it was that paid you, {seller}."`, hint: `They'd never look at {seller.him} again. {hard.He} might look at the car, though.`, hard: true, sure: 'In front of all of them?', does: [new Keeps('out_seller', 'yes'), new Moves('warm', -20), new Moves('h', 30), new Shame('seller', 'v2_diner_shamed', 24), on((s) => s.leaves(s.p('seller')!.id)), new Passes()], ends: `{seller.first} says the name to the tablecloth. Then {seller.he} puts {seller.his} hat on, and {seller.he}'s so careful with it that you'd rather {seller.he} had thrown something. {hard.first} has turned all the way round, and is looking at the grey car.` },
        soup: { say: `"It doesn't matter. Eat your soup."`, hint: `They all know now, and you've said that it's all right.`, does: [new Moves('warm', 7), new Owes('seller', 'v2_diner_quiet', 18), new Passes()], ends: `They eat. {hard.first} pushes {hard.his} salt across to {seller.first} without looking at {seller.him}. It's as near as you'll ever see {hard.him} come to it.` },
      },
    },
    say: {
      at: 7, now: true, who: 'eldest', mood: 'warm', title: 'The pie',
      words: `It's apple. For a while there's only the noise of forks. Outside somebody has put the sign on, and it goes red and white on the side of {quiet.first}'s face.\n\n{eldest.first} has asked for a slice, and {eldest.he} isn't allowed one. {eldest.He}'s looking at it, and then at you, and then {eldest.he} kicks you under the table for the second time today.`,
      answers: {
        plain: { say: `"I don't think that anybody should buy another one."`, hint: `[invited:yes? It's what you were asked to say.|Nobody's told you to.] You'd be the first person who ever had.`, noise: 'gavel', does: [new Keeps('said', 'yes'), new Keeps('slice', 'yes'), new Moves('e', 8), new To('who')], ends: `There. It didn't make any noise. {eldest.first} picks up {eldest.his} fork and starts on the pie.` },
        ask: { say: `"What would happen, if nobody did?"`, hint: `They'd have to think of something. You'd have to listen to it.`, does: [new Keeps('said', 'asked'), new Keeps('slice', 'yes'), new Moves('warm', 7), new Moves('h', 6), new To('who')], ends: `"There'd be shooting," says {hard.first}. "There's shooting now," says {quiet.first}. "It's only that nobody rings us up about it."` },
        on: { say: `"Buy another one. There are {alive} people in there still breathing."`, hint: `[invited:yes? It isn't what you were asked for.|They'd get to go on having lunch about something.] You could think that it ought to go on, and be right.`, does: [new Keeps('said', 'on'), new Moves('h', -30), new Moves('e', -20), new Slight('eldest', 'v2_diner_on', 8), new To('who')], ends: `{hard.first} hits the table with {hard.his} hand. "There," {hard.he} says. {eldest.first} puts the fork down, and looks at {eldest.his} pie, and doesn't say anything about it.` },
        dull: { say: `Say that it's very good pie.`, hint: `Nobody could blame you. Nobody else has ever said it either.`, does: [new Keeps('slice', 'yes'), new Moves('tired', 26), new Moves('e', -8), new Passes(), new To('bill')], ends: `"It is," says {quiet.first}, gratefully.` },
      },
    },
    who: {
      who: 'hard', mood: 'hard', title: 'And who are you?',
      words: `{hard.first} has put down {hard.his} fork, straight, beside the plate.`, says: { who: 'hard', t: `And who are you to say so?` }, noise: 'heart',
      answers: {
        kin: { say: `"One of yours killed one of mine, {hard}. I came anyway."`, if: is((s) => { const b = s.p('hard'); return !!b && closeKin(s.w, s.you).some((k) => k.killer !== undefined && P(s.w, k.killer)?.outfitId === b.outfitId); }), hint: `It's true, and {hard.he} knows the date.`, does: [new Moves('h', 26), new Moves('warm', -4), new To('line')], ends: `{hard.first} says a name. It's the right one. "I sent flowers," {hard.he} says. You say that you know, and that they were very nice ones.` },
        age: { say: [[is((s) => age(s.w, s.you) < 50), `"I'm the only one here who'll be alive to remember it."`], `"I'm tired, {hard}. Same as you."`], hint: [[is((s) => age(s.w, s.you) < 50), `They know what they look like. They passed a mirror on the way in.`], `It's what all of them have been trying not to say since half past three.`], does: [new Moves('h', 14), new Moves('warm', 4), new To('line')],
          ends: [[is((s) => age(s.w, s.you) < 50), `Nobody can say anything against that. {quiet.first} works it out on {quiet.his} fingers, to be fair to everybody, and you're right.`], `"I'm not tired," says {hard.first}. {hard.He} puts a hand over {hard.his} eyes, and it's some time before {hard.he} takes it away.`] },
        killer: { say: `"I've done as much of it as anybody here."`, if: is((s) => s.you.kills >= 2), hint: `You wouldn't be boasting. They'd be able to tell.`, does: [new Moves('h', 12), new Dread('quiet', 'v2_diner_done', 6), new To('line')], ends: `"How many?" says {hard.first}. You tell {hard.him}. {hard.He} nods slowly, like a doctor.` },
        word: { say: `"I've never broken my word to anybody at this table."`, if: is((s) => s.you.rep.honour >= 20), hint: `They'd go through it in their heads, all four of them, looking for one.`, does: [new Moves('h', 15), new Moves('e', 5), new To('line')], ends: `You can see them looking. It goes on for the whole of a song. "No," says {hard.first} at last. {hard.He} sounds surprised, and rather put out.` },
        nobody: { say: `"Nobody. That's why they asked me."`, hint: `It has the advantage of being so.`, does: [new Moves('h', 7), new Moves('warm', 8), new To('line')], ends: [[(s) => ['v2_supper', 'v2_mountains', 'v2_seating'].some((k) => s.holds(lived(k, undefined, true))), `"That isn't what I heard," says {eldest.first}. {eldest.He}'s heard that there was a dinner once, with one of yours at it, that everybody walked home from. {eldest.He} knows what they had to eat. {hard.first} says that {hard.he} never believed that one, and moves up, so that you've got room for your elbows.`], `{hard.first} laughs. It isn't a noise that {hard.he} makes very often, and a man at the counter turns round to see what's been dropped.`] },
      },
    },
    line: {
      title: 'One line left', who: 'eldest', mood: 'warm',
      words: [[is((s) => s.x.said === 'on'), `"Even so," says {eldest.first}. There's still the one line in the old book, before anybody buys a new one, and somebody ought to be on it. {eldest.He} turns the ledger round so that it's facing you.`], `"There's still the one line," says {eldest.first}. {eldest.He} turns the ledger round so that it's facing you. If that's to be the last of it, somebody ought to be on it.`],
      answers: {
        victim: { say: `"Put {victim} in."`, if: is((s) => !!s.p('victim') && (s.x.looked === 'yes' || s.x.knowsv === 'yes')), hint: `{hard.His} {vkin} was going in on the Friday. It has been a long week.`, noise: 'heart', does: [new Keeps('line', 'victim'), new Moves('h', 70), new Moves('warm', 14), new Bond('hard', 'v2_diner_victim', 50), new To('written')] },
        waitress: { say: `"Put {waitress} in."`, hint: `She's been at every one of these. She's the only person who's done anything at them.`, does: [new Keeps('line', 'waitress'), new Moves('h', 14), new Moves('warm', 16), new Bond('waitress', 'v2_diner_line', 30), new Passes(), new To('bill')], ends: `It begins as a joke. Then {quiet.first} says, "Who'd speak for her?" and all four of them put a hand up without thinking, and look at each other's.` },
        buyer: { say: `"Put {buyer} in. Look at {buyer.him}."`, if: 'wants:yes', hint: `Then there's nobody left who'd buy another. [knowsv:yes? {hard} had somebody else in mind for that line.|{hard} would have to swallow it.]`, noise: 'heart', does: [new Keeps('line', 'buyer'), new Moves('h', -8), new Moves('e', 8), new Bond('buyer', 'v2_diner_in', 36), new Passes(), new To('bill')], ends: `{buyer.first} writes it {buyer.self}, and gets it the right size. "Who's speaking for {buyer.him}?" says {hard.first}, and {seller.first} says, to everybody's surprise, "I am." Then {buyer.first} doesn't know where to put {buyer.his} hands, and {waitress.first} gives {buyer.him} the bread basket to hold.` },
        you: { say: `"I'll have it."`, if: is((s) => !s.you.traits.includes('made')), hint: `You'd be the last person who was ever let in. There isn't going to be another way of doing it.`, does: [new Keeps('line', 'you'), new Moves('h', -10), new Moves('e', 8), new Passes(), new To('bill')], ends: `{eldest.first} nods. {hard.first} says that {hard.he} has got shoes that are older than you. Nobody says no.` },
        none: { say: `"Leave it empty."`, hint: `A line's a line. Somebody could always wonder who it was for.`, does: [new Keeps('line', 'none'), new Moves('e', 5), new Passes(), new To('bill')], ends: `They look at it. It's a very small line, when you see it by itself. {seller.first} blows a crumb off it.` },
      },
    },
    written: {
      who: 'victim', mood: 'calm', noise: 'page', title: `{victim.name}`,
      words: `Nobody says anything. {hard.first} has got hold of the edge of the table.\n\n"Who'd speak for {victim.him}?" says {eldest.first}, because that's what's always asked, and there's a pause, and then {eldest.he} says, "I would." And {quiet.first} says, "I would." And the photograph's on the table, with a thumb mark on it, looking younger than anybody's grandchildren.`,
      answers: {
        pen: { say: `Give {hard} the lawyer's pen.`, needs: 'pen', hint: `It's a very good one. It might as well write something.`, noise: 'heart', does: [new Uses('pen'), new Moves('h', 10), new Moves('warm', 8), new Passes(), new To('bill')], ends: `{hard.He} takes a long time over it. {hard.His} hand isn't what it was. When {hard.he}'s finished {hard.he} blows on the ink, and reads it, and then {hard.he} puts the pen in {hard.his} own pocket. Nobody mentions it.` },
        pencil: { say: `Borrow the pencil from behind {waitress}'s ear.`, hint: `None of them has got a pen. They've all got reasons.`, does: [new Moves('h', 6), new Moves('warm', 6), new Passes(), new To('bill')], ends: `So it's in pencil. {hard.first} goes over it twice, and presses. It's on the last line of the last page, and it runs a little way up the margin, because {hard.he} writes large, and hadn't left room.` },
      },
    },
    bill: {
      title: 'The bill', noise: 'bell', who: 'waitress', mood: 'easy',
      words: `[asked:yes? {waitress.first} has come with the cloth over her arm. She puts the bill down in the middle, and doesn't go away.|{waitress.first} puts the bill down in the middle, face down.] For as long as there's been a table, {eldest.first}'s been the one who paid for it. Whoever pays has got the book. It's never been written down anywhere, and there are people who've been shot for reaching.\n\n"Together," she says, "or separate?"`,
      answers: {
        usual: { say: `Let {eldest} get it.`, hint: `{eldest.He}'s already got {eldest.his} purse out, and it'll take a while.`, does: [new Passes(), new To('hand')], ends: `{eldest.first} pays it in ones. {eldest.He} leaves the same tip that {eldest.he} left in the year that {waitress.first} started, and {waitress.first} says thank you, as she did then.` },
        separate: { say: `"Separate."`, hint: `Nobody's ever said that at this table. They'd know what it meant.`, noise: 'gasp', does: [new Moves('h', 12), new Moves('e', 10), new Moves('warm', -8), new Keeps('separate', 'yes'), new Passes(), new To('hand')], ends: `It's very quiet. Then {waitress.first} tears off five sheets, and writes on them, one after another, and gives them out. {hard.first} holds {hard.his} up to the light. {hard.He}'s never seen one before.` },
        done: { say: `Look at {waitress}, and nod.`, if: 'asked:yes', hint: `She's got the cloth. She's only waiting for somebody to say that she can.`, noise: 'heart', does: [new Passes(), new To('finished')] },
        mine: { say: `Put your hand on it.`, hint: `You'd be paying for the lunch, and everything that goes with it. They'd have to let you.`, hard: true, sure: 'Whoever pays has got the book. Pay it?', cost: 'bill', booked: 'five specials, and the pie', why: 'What the table thinks of you, and how much weight you carry.', goes: [
          { odds: (s) => Math.max(0.08, Math.min(0.92, (s as Play).g('warm') * 0.006 + s.you.standing * 0.004 + (s.holds('an outfit') && mine(s.w)?.boss === s.you.id ? 0.25 : 0))), does: [new Ends('bill')] },
          { does: [new Moves('warm', -22), new Moves('h', -8), new Passes(), new To('hand')], ends: `{hard.first} puts {hard.his} hand on top of yours. It weighs nothing at all, and it's very cold. "No," {hard.he} says, quite kindly. {eldest.first} pays.` },
        ] },
      },
    },
    finished: {
      who: 'waitress', mood: 'warm',
      words: [[is((s) => s.g('warm') >= 52), `"Are we all finished here?" says {waitress.first}.\n\nNobody answers. {eldest.first} looks down at {eldest.his} plate. Then {eldest.he} picks up the knife, and picks up the fork, and lays them side by side across the middle of it, the way that somebody's mother taught {eldest.him}. {quiet.first} does it. You hear the next one before you see it.\n\nThen there's only {hard.first}, with a fork in {hard.his} fist, and {waitress.first} waiting. And {hard.he} puts it down, and straightens it with one finger.`], `"Are we all finished here?" says {waitress.first}.\n\n{eldest.first} puts {eldest.his} knife and fork together, and {quiet.first} looks round to see if that's right. {hard.first} doesn't. {hard.He} hangs on to {hard.his}. "I'm still eating," {hard.he} says. There's nothing on the plate.`],
      answers: {
        you: { say: `Put your own together.`, if: is((s) => s.g('warm') >= 52), hint: `She'd take the plates away.`, does: [on((s) => { s.x.line ??= 'waitress'; shut(s); lastLine(s); s.end('finished'); })] },
        wait: { say: `"Leave the plates a minute, {waitress}."`, if: is((s) => s.g('warm') < 52), hint: `It'll have to be hands, then.`, does: [new To('hand')] },
        not: { say: `Pick your fork up again.`, if: is((s) => s.g('warm') >= 52), hint: `You could stop it. You'd only have to go on eating.`, does: [new Ends('on')] },
      },
    },
    hand: {
      title: (`Whoever thinks that's the last one, put a hand up`), noise: 'knock',
      who: (s) => { const k = now(s); return k && s.p(k)?.id; }, mood: (s) => { const k = now(s); return k && wants(s, k) ? 'warm' : 'hard'; },
      words: [
        [turnIs('eldest', true), `{eldest.first}'s is up already. It has been up since you said it. {eldest.He}'s got {eldest.his} elbow on the table to keep it there, and {eldest.he}'s eating with the other one.`],
        [turnIs('eldest', false), `{eldest.first} looks at you, and keeps both of {eldest.his} hands round {eldest.his} cup. "You talked me out of it," {eldest.he} says. "I didn't think that anybody could."`],
        [is((s) => now(s) === 'seller' && wants(s, 'seller') && s.x.line === 'buyer'), `{seller.first} looks round at the counter. {buyer.first} has still got the bread basket, and nods, and it's a very small nod. It cost {price}. {seller.first}'s hand goes up so quickly that {seller.he} knocks {seller.his} own hat off.`],
        [is((s) => now(s) === 'seller' && wants(s, 'seller')), `{seller.first} looks at the grey car. Then {seller.he} puts {seller.his} hand up, right up, so that they can see it from out there.`],
        [is((s) => now(s) === 'seller' && !wants(s, 'seller') && s.x.accused === undefined && s.x.kept === undefined), `"I'd go home tomorrow," {seller.first} had said. You'd counted {seller.him}.\n\n{seller.He}'s looking at {seller.his} hand. It's flat on the table, with the other one on top, holding it down. In the car park, the grey car puts its lights on.`],
        [is((s) => now(s) === 'seller' && !wants(s, 'seller') && (s.x.accused !== undefined || s.x.kept !== undefined)), `{seller.first} keeps {seller.his} down. Everybody knew that {seller.he} would. {seller.He} says that {seller.he}'s sorry, and says it to each of you separately, by name.`],
        [is((s) => now(s) === 'hard' && wants(s, 'hard') && s.x.line === 'victim'), `{hard.first} doesn't look at anybody. {hard.He}'s got the book on {hard.his} knees with {hard.his} thumb beside the last line, so as not to smudge it. "Well, it's full," {hard.he} says. "Isn't it?" And {hard.he} puts up a hand.`],
        [is((s) => now(s) === 'hard' && wants(s, 'hard') && s.x.line === 'buyer'), `"I still don't like the shoes," says {hard.first}. {hard.He} says it to the salt. Then {hard.he} looks at the counter, where somebody of {buyer.age} is folding a napkin into smaller and smaller squares. "Nobody's to laugh," {hard.he} says, and puts up a hand.`],
        [is((s) => now(s) === 'hard' && wants(s, 'hard') && s.x.line !== 'victim'), `You can see {hard.first} go through all of it, from the beginning. It takes a while, because there's a lot. Then {hard.he} lifts {hard.his} hand about as high as {hard.his} ear. "I'm not saying that it was for nothing," {hard.he} says.`],
        [turnIs('hard', false), `{hard.first} folds {hard.his} arms. "I'll be here on the first Thursday," {hard.he} says. "With whoever's got the manners to turn up."`],
        [is((s) => now(s) === 'quiet' && wants(s, 'quiet') && s.x.lunch === 'kept'), `{quiet.first} doesn't look at [lead:hard? {hard.first}|{eldest.first}]. {quiet.He} doesn't look at anybody. {quiet.He} puts up {quiet.his} hand like somebody in a school. "But we're still having the lunch," {quiet.he} says.`],
        [is((s) => now(s) === 'quiet' && wants(s, 'quiet') && s.x.lunch !== 'kept'), `{quiet.first} looks at [lead:hard? {hard.first}'s hand|{eldest.first}'s hand], and puts up one just like it, on the same side.`],
        [turnIs('quiet', false), `{quiet.first} looks at [lead:hard? {hard.first}|{eldest.first}], and sits on both of {quiet.his} hands. "I've bought the bus pass," {quiet.he} says, to nobody.`],
      ],
      answers: {
        next: { say: [[is((s) => s.n('turn') + 1 >= order(s).length), `Look at your own.`], [is((s) => order(s)[s.n('turn') + 1] === 'seller'), `Look at {seller}.`], [is((s) => order(s)[s.n('turn') + 1] === 'hard'), `Look at {hard}.`], `Look at {quiet}.`], does: [nextHand] },
        asked: { say: `"You kicked me, {eldest}. Twice."`, if: turnIs('eldest', false), once: true, hint: `{eldest.He} wanted this before you did. Somebody could remind {eldest.him}.`, does: [new Moves('e', 34), new Moves('warm', -4), new To('hand')], ends: `"I've got a bad leg," says {eldest.first}. {eldest.He} looks at the pie, and at the book. "It wasn't the leg," {eldest.he} says.` },
        lunch: { say: `"First Thursday of the month, {quiet}. Whatever happens."`, if: [turnIs('quiet', false), 'lunch:yes'], once: true, hint: `{quiet.He} isn't voting about a book.`, does: [new Keeps('lunch', 'kept'), new Bond('quiet', 'v2_diner_lunch', 20), new To('hand')], ends: `{quiet.first} looks at every one of them in turn, to see whether that's right. {waitress.first} says that she's got it written down already.` },
        card: { say: `Put the lawyer's card down in front of {hard}.`, needs: 'card', if: turnIs('hard', false), hint: `{hard.He}'d want to know who gets it, if it goes on.`, noise: 'slam', does: [new Uses('card'), new Moves('h', 45), new To('hand')], ends: `"That's who's bought one of you," you say. "The one in the grey car. If there's another book, that's who'll be in the front of it." {hard.first} picks up the card, and holds it a long way off, and it's very quiet while {hard.he} reads it.` },
        kid: { say: `"What will you tell {kid}?"`, if: [turnIs('seller', false), 'reason:kidney', is((s) => clues(s) > 0 || s.x.medical === 'yes')], hint: `It's a low thing to say. It might work.`, why: 'How the table is, and how you say it.', once: true, goes: [
          { odds: (s) => Math.min(0.8, (s as Play).g('warm') * 0.006 + skill(s.you, 'presence') * 0.012), does: [new Keeps('freed', 'yes'), new Keeps('kidney', 'sent'), new To('hand')], ends: `{seller.first} opens {seller.his} mouth, and nothing's in it. And then the top hand comes off the bottom one.` },
          { does: [new Moves('warm', -8), new To('hand')], ends: `"That {kid.he}'s alive," says {seller.first}.` },
        ] },
      },
    },
    yours: {
      title: 'Yours', who: (s) => s.p('eldest')?.id, mood: 'uneasy', noise: 'heart',
      words: [[is((s) => yes(s) === 2 && present(s).length === 4), `Two for, and two against. It has been for years.\n\nThey're all looking at you. The sign goes red, and white, and red. {waitress.first} has stopped with a plate in each hand.`], `That's {have} for stopping, and {against} against. {waitress.first} has stopped with a plate in each hand. There's only you.`],
      answers: {
        up: { say: `Put your hand up.`, hint: `No more names. What they've got, they've got until they die, and nobody has it after.`, noise: 'gavel', does: [on((s) => count(s, true))] },
        down: { say: `Keep it down.`, noise: 'gavel',
          hint: [[is(follows), `{quiet} puts {quiet.his} hand wherever somebody else has put theirs. It'd be three and one, and then you'd see.`], [is((s) => yes(s) * 2 > present(s).length + 1), `They've got enough without you. It'd be carried, and you'd be the one who hadn't.`], `Somebody'd go and buy another book. You know who's got the money for it.`],
          does: [on((s) => { if (follows(s)) s.x.down_quiet = 'yes'; count(s, false); })],
          ends: [[is((s) => s.x.down_quiet === 'yes'), `{quiet.first} looks at you, to see what you're doing. Then {quiet.he} looks at {quiet.his} own hand, up there in the red light, as though somebody had left it there, and {quiet.he} brings it down, and sits on it.\n\nThat's two for stopping, and three against.`], `You put it round your cup, with the other one.`] },
      },
    },
    tie: {
      who: 'waitress', mood: 'sly', title: 'Two and two',
      words: `It's even. Nobody knows what to do about that. It's the first time in {hard.first}'s life that {hard.he}'s been in a room where nobody could be hit for it.\n\n"Am I supposed to be waiting for something?" says {waitress.first}.`,
      answers: {
        ask: { say: `"What would you do, {waitress}?"`, hint: `[her:yes? You know her name. It's a start.|It's a bit late to have noticed her.]`, does: [on((s) => { if (s.x.her === 'yes' || s.x.line === 'waitress') { s.x.line ??= 'waitress'; shut(s); lastLine(s); s.end('finished'); } else s.end('on'); })] },
        leave: { say: `"No. Leave it as it is."`, hint: `It's lasted this long at two and two.`, does: [new Ends('month')] },
      },
    },
    last: {
      title: 'One line left', who: 'eldest', mood: 'warm', words: `So that's that. {eldest.first} still has the book open. There's the one line, and nobody's on it, and it bothers {eldest.him}.`,
      answers: {
        victim: { say: `"{victim}," you say, and you look at {hard}.`, if: is((s) => !!s.p('victim') && s.x.knowsv === 'yes'), hint: `{hard.His} {vkin}. {victim.He} was going in on the Friday.`, noise: 'heart', does: [new Keeps('line', 'victim'), new Bond('hard', 'v2_diner_victim', 50), on((s) => s.end(passed(s)))] },
        waitress: { say: `Give the pencil back to {waitress}, and the book with it.`, hint: `She's been at every one of these.`, does: [new Keeps('line', 'waitress'), new Bond('waitress', 'v2_diner_line', 30), on((s) => s.end(passed(s)))] },
        buyer: { say: `Send for {buyer}.`, if: 'wants:yes', hint: `{buyer.He} has been at the counter all this time, on one coffee.`, does: [new Keeps('line', 'buyer'), new Bond('buyer', 'v2_diner_in', 36), on((s) => s.end(passed(s)))] },
        you: { say: `Write your own.`, if: is((s) => !s.you.traits.includes('made')), hint: `Somebody has to be the last one.`, does: [new Keeps('line', 'you'), on((s) => s.end(passed(s)))] },
        none: { say: `Shut it.`, hint: `Leave the line.`, does: [new Keeps('line', 'none'), on((s) => s.end(passed(s)))] },
      },
    },
  },
  ends: {
    five: { word: 'Five hands', good: true, home: 'Help them down the ramp', words: `It's all of them. They look at each other's hands, up there in the red light and then the white, with the spots on them and the bad fingers. Nobody wants to be the first to put one down.\n\n"What do we do now?" says {quiet.first}. "Do we go home?" says {hard.first}. It's a real question. {hard.He}'s waiting for somebody to tell {hard.him}.`,
      does: [new Name('honour', 8), new Standing(6), new Esteem((s) => CHAIRS.map((k) => s.p(k)), 'v2_diner_ended', 18), new Tally(`It's over, and all five of you said so. Nobody else is going to be let in.`), lastOne, new Written(`Five people put their hands up in a diner, and that was the end of the book.`, () => [], { weight: 4 })] },
    three: { word: 'Carried', good: true, home: 'Get the coats', words: [['no:one', `Everybody but one. It's the ordinary way for things to be settled, and none of them is used to it. They keep looking at whoever it was that lost, to see what happens to a person. In the old days there'd have been a second vote later on, in somebody's garage.\n\nNothing happens. {waitress.first} takes the plates.`], `It's {yes} for, and {no} against. It's the ordinary way for things to be settled, and none of them is used to it. The ones who lost sit looking at the ones who won. In the old days there'd have been a second vote later on, in somebody's garage.\n\n{waitress.first} takes the plates.`],
      does: [new Name('honour', 4), new Standing(4), new Esteem('eldest', 'v2_diner_ended', 16), new Tally(`It's over, by {yes} hands to {no}.`), on((s) => s.mark(s.x.out_seller === 'yes' ? '{seller.first} went home on the bus, and wasn\'t there to see it.' : s.x.kidney === 'bid' ? '{seller.first} voted as {seller.he}\'d been paid to. It was the second offer.' : wants(s, 'seller') ? '{seller.first} voted for nothing. It was the first time.' : '{seller.first} had been paid to keep {seller.his} hand down, and did, and it made no difference. Somebody has wasted {price}.')), lastOne, new Written(`It was put to a vote in a diner, and it was carried. There won't be another book.`, () => [], { weight: 4 })] },
    finished: { word: 'Finished', good: true, home: 'Leave a good tip', words: [['line:waitress', `She takes the plates. She does it as she's always done it, four up one arm and one in the other hand. Nobody has said a word about it, and nobody's going to.\n\nWhen she comes back for the cups {eldest.first} has written something on the last line, and turned the book round so that she can read it. She has to borrow somebody's glasses. "That isn't how you spell it," says {waitress.first}.`], `She takes the plates. She does it as she's always done it, four up one arm and one in the other hand. Nobody has said a word about it, and nobody's going to.\n\nWhen she comes back for the cups the book's shut, with the rubber band round it. "Is that finished as well?" says {waitress.first}, and she puts it on top of the plates, and they have to call her back.`],
      does: [new Name('honour', 6), new Name('cunning', 6), new Standing(5), new Bond('waitress', 'v2_diner_badge', 14), new Esteem((s) => CHAIRS.map((k) => s.p(k)), 'v2_diner_ended', 14), new Tally(`It's over. Nobody voted, and everybody understood.`), lastOne] },
    pie: { word: 'The pie', home: 'Sit with them a while', words: `It's carried. {quiet.first} goes to shake {eldest.first}'s hand, because it's still up. It's been up the whole time. {eldest.He}'s got {eldest.his} elbow on the table and {eldest.his} chin on {eldest.his} chest, and there's a bit of pastry on {eldest.his} lip.\n\n"{eldest.He}'s dead," says {hard.first}.\n\n"Does it count?" says {quiet.first}.\n\n"They've always counted," says {hard.first}, and pulls {eldest.his} plate over, and cuts what's left of it into four.`,
      does: [on((s) => { new Dies('eldest', 'in a chair, after lunch').run(s); }), new Esteem((s) => ['hard', 'quiet', 'seller'].map((k) => s.p(k)), 'v2_diner_pie', 16), new Name('honour', 4), new Tally(`{eldest.name} was {eldest.age}. {eldest.He} was awake for it.`), new Tally(`It's over. One of the hands that ended it belonged to somebody who'd gone already.`), lastOne, new Written(`{eldest.name} died in a diner off the highway with a hand up. It was counted.`, 'eldest', { weight: 4, public: true })] },
    on: { word: 'It goes on', good: false, home: 'Get the coats', words: `So somebody's going to buy another one. Nobody says who. They put their arms into the wrong sleeves, and tread on each other's sticks, and say excuse me.\n\nFrom the window you can see them all the way across the car park, going very slowly in four directions.`,
      does: [on(takes), new Slight('eldest', 'v2_diner_failed', 8), new Esteem('hard', 'v2_diner_stayed', 12), new Tally(`It goes on. {buyer.name} has already found a shop that does them in leather.`)] },
    sold: { word: 'Paid for', good: false, home: 'Watch the car go', words: `One hand would have done it. {seller.first} knows which one. {seller.He} stays in the booth when the others have gone, moving the sugar about. Outside, the grey car goes past the window with its indicator on, taking its time, and {buyer.name} lifts two fingers off the edge of the door to you, as people do who've bought something.`,
      does: [on(takes), new Wound('eldest', 'v2_diner_sold', 14, 'seller'), new Keeps('soldout', 'yes'), new Tally(`{seller.name} was paid {price}. [reason:kidney? It was for {kid.first}'s kidneys.|][reason:hip? It was for {mate.first}'s hip.|][reason:house? It was for the house.|]`), new Tally(`The last line in the old book belongs to {buyer.name}, who asked twice before.`)] },
    bought: { word: 'As agreed', good: false, home: 'Go home', words: `You kept it down. It's no trouble, keeping a hand down. {eldest.first} looks at you for as long as it takes {eldest.him} to get {eldest.his} coat on, and that's a long time. {eldest.He} doesn't ask. {eldest.He} has been in this all {eldest.his} life, and {eldest.he} knows what it looks like.`,
      does: [on(takes), new Shame('eldest', 'v2_diner_bought', 10), new Name('honour', -14), new Name('cunning', 3), new Tally(`You were paid for it, and you did it.`), new Tally(`{buyer.name} always speaks very well of you.`)] },
    row: { word: 'Cutlery', good: false, home: 'Hold the door', words: `It's about something that was said at a funeral. It was a very long time ago, and neither of the people that it was about is alive. {hard.first} throws the salt. {quiet.first}, who's never thrown anything in {quiet.his} life, throws a bread roll, and hits {waitress.first}.\n\nThe sauce goes up the wall. It's the same wall. Two of them have to be helped to storm out, and they're helped by each other, because it's a steep ramp.`,
      does: [new Slight('hard', 'v2_diner_row', 14, 'eldest'), new Slight('eldest', 'v2_diner_row', 14, 'hard'), on((s) => { const a = outfitOf(s.w, s.p('hard')), b = outfitOf(s.w, s.p('eldest')); if (a && b) { (a.grudges ??= {})[b.id] = (a.grudges[b.id] ?? 0) + 22; (b.grudges ??= {})[a.id] = (b.grudges[a.id] ?? 0) + 22; } }), new Tally(`Nothing was settled. {waitress.first} has rung the painter.`), new Tally(`They aren't speaking. It might be the last thing that they ever don't do.`)] },
    month: { word: 'Next month', home: 'Get the coats', words: [[is((s) => s.v.beat === 'tie'), `So it stays as it is. They're all quite pleased about it, when it comes down to it. They put their hands away, and find their sticks, and {hard.first} takes {hard.his} salt.\n\n"Same time next month?" says {quiet.first}. "God willing," says {eldest.first}. It takes three of you to get {eldest.him} back on top of the book.`], [is((s) => s.g('tired') < 90), `You say that you've got to be somewhere, and they say that they quite understand. When you look back through the glass they're all still sitting there, with a gap where you were, and {waitress.first} is taking your plate.\n\nNobody has said it. They'll say, "Same time next month?" It's what they always say.`], `{eldest.first} is asleep, and {quiet.first}'s nearly there, and nobody's said it. They find their sticks. Somebody says that it was nice, and somebody says, "Same time next month?"\n\n"God willing," says {hard.first}. It's what they always say. There's a line left in the book, and {eldest.first} sits on it all the way home.`],
      does: [new Slight('eldest', 'v2_diner_failed', 6), new Tally(`Nothing's changed. There's still one line in the book, and still somebody sitting on it.`), new Tally(`The next one's on the first Thursday. {quiet.first} has written it down.`)] },
    bill: { word: 'Your bill', good: true, home: 'Take the book', words: `Nobody stops you. {hard.first} watches you count it out, and {eldest.first} watches {hard.first}. When you've put the last of it on the plate {eldest.first} pushes the book across, with one finger, past the ketchup and the cream, until it's in front of you.\n\n"You'll want a bigger car," {eldest.he} says. And then all four of them wait, with their hands in their laps, for you to tell them that they can get down.`,
      does: [on((s) => { const o = mine(s.w), { w } = s; if (o) { known(w, o, 16, 10); if (w.commission) { if (!w.commission.seats.includes(o.id)) w.commission.seats.push(o.id); if (o.boss === s.you.id) w.commission.chair = o.id; } for (const k of CHAIRS) { const q = outfitOf(w, s.p(k)); if (q?.grudges) q.grudges[o.id] = 0; } } }), new Standing(16), new Name('menace', 4), new Esteem((s) => CHAIRS.map((k) => s.p(k)), 'v2_diner_paid', 16), new Dread('buyer', 'v2_diner_paid', 14), new Tally(`It goes on, and it's yours. You've got a book with {names} names in it, and one line.`), new Tally(`{buyer.name} has been sitting in a car for three hours for nothing.`)] },
  },
  seats: (s) => CHAIRS.map((k) => {
    const id = s.p(k)!.id, gone = s.x[`out_${k}`] !== undefined || (s.v.beat === 'balloon'), voted = ['hand', 'yours', 'tie', 'last'].includes(s.v.beat) && order(s).indexOf(k) < s.n('turn') + (s.v.beat === 'hand' ? 1 : 0) && !gone, up = wants(s, k);
    const heard = s.at >= 3 || s.seen('round'), note = !heard ? undefined : k === 'eldest' ? 'Would go along with anything' : k === 'hard' ? (s.g('h') >= 50 ? (voted ? s.say('Has made up {hard.his} mind') : 'Thinking about it') : s.g('h') >= 30 ? 'Against. Mostly' : 'Against') : k === 'quiet' ? (s.x.lunch === 'kept' ? 'As long as there\'s lunch' : s.say('Whatever [lead:hard? {hard}|{eldest}] says')) : s.x.freed === 'yes' ? 'Free to say' : s.x.kept || s.x.accused ? 'Has been paid' : 'Says yes';
    return { id, note, gone, mood: k === 'eldest' && s.x.pill === 'yes' && s.at >= 7 ? 'calm' as const : s.g('warm') < 28 ? 'hard' as const : s.g('warm') > 70 ? 'warm' as const : 'calm' as const, ...(voted ? { stamp: up ? 'Up' : 'Down', good: up } : {}) };
  }),
  drawn: (s) => ({ at: s.at, chairs: CHAIRS.map((k) => s.p(k)!.id).join(','), under: s.v.beat === 'balloon', outside: s.v.beat.startsWith('out_') ? s.p(s.v.beat.slice(4))!.id : 0, book: s.at >= 2 && s.v.beat !== 'book' ? 'open' : s.at >= 2 ? 'shut' : 'under', ups: ['hand', 'yours', 'tie', 'last'].includes(s.v.beat) ? order(s).filter((k, i) => i < s.n('turn') + (s.v.beat === 'hand' ? 1 : 0) && wants(s, k)).map((k) => s.p(k)!.id).join(',') : '', line: String(s.x.line ?? ''), box: s.at >= 2 }),
  sense: (s, open) => {
    const take = (...ks: string[]) => ks.find((k) => open.includes(k)) ?? open[open.length - 1];
    if (s.v.beat === 'table') { const fit = three(s).find(([, p]) => p.at.includes(s.at)); return take('look', ...(s.x.her === 'yes' && s.v.dice % 2 === 0 && s.x.asked === undefined ? ['counter'] : []), ...(s.x.brandwhy === 'yes' ? ['knock'] : []), ...(clues(s) >= 2 && s.g('warm') > 60 ? ['paid'] : []), ...(fit ? [`page_${fit[0]}`] : []), 'counter', 'air', 'car'); }
    if (s.v.beat === 'air') return take('quiet', 'seller', 'hard', 'eldest');
    if (s.v.beat === 'last' || s.v.beat === 'line') return take(s.v.dice % 3 === 0 ? 'waitress' : 'victim', 'buyer', 'waitress');
    return take('in', 'why', 'page', 'done', 'you', 'asked', 'chair', 'name', 'round', 'hard', 'give', 'knock', 'ask', 'make', 'line', 'who', 'lunch', 'kid', 'want', 'hat', 'plain', 'age', 'pen', 'pencil', 'usual', 'card', 'lunch', 'next', 'up', 'ask');
  },
  leave: 'Somebody sensible sits through the rest of it: the right story at the right time, a word with the quiet one, and a hand up at the end.',
  walk: { end: 'month', tip: 'You\'d get up and say that you had to be somewhere. They\'d all say that they quite understood.', sure: 'Then nobody will say it.' },
  tune: 'hush', gives: ['line', 'freed', 'kidney', 'knowsv', 'said', 'soldout', 'yes', 'no', 'up', 'lunch', 'her', 'lead', 'took', 'medical', 'brandwhy'],
  arranges: (c) => { const { w } = c; for (const p of Object.values(w.people)) if (free(w, p) && p.outfitId !== null && age(w, p) > 70 && p.wealth < 0) p.wealth = Math.max(p.wealth, -2000); },
  memories: {
    v2_diner_badge: '{who} read {your} badge in {yr}. Nobody had, till then.',
    v2_diner_cups: '{who} carried the cups back to the counter in {yr}. {you} dropped one, from surprise.',
    v2_diner_third: '{who} was there in {yr} when they said no to {you} for the third time.',
    v2_diner_in: '{who} got {you} onto the last line of the old book in {yr}. It was the third time of asking.',
    v2_diner_phone: '{you} dropped a telephone in a diner in {yr}, and {who} gave it back face down.',
    v2_diner_rang: '{who} answered {your} telephone in {yr}, at the table.',
    v2_diner_balloon: 'Somebody burst a balloon in {yr}, and {who} lay down on top of {you}.',
    v2_diner_told: '{who} told the whole table in {yr} that {you} wasn\'t taking the pills.',
    v2_diner_wink: '{who} saw {your} pills in {yr}, and said nothing.',
    v2_diner_pill: '{who} opened the Thursday for {you} in {yr}.',
    v2_diner_sun: '{who} stood in the way in {yr}, so that nobody could see {you} having a minute.',
    v2_diner_lunch: '{who} told {you} in {yr} that there\'d still be a lunch.',
    v2_diner_whole: '{who} paid for all of it in {yr}, and wanted nothing, and {you} has never got over it.',
    v2_diner_bid: '{who} bought {you} in {yr}, the second time in a week that somebody had.',
    v2_diner_kid: '{who} asked {you} the right question in a car park in {yr}.',
    v2_diner_quiet: '{who} knew that {you} had been paid, in {yr}, and let it be.',
    v2_diner_decaf: '{who} asked {you} in {yr} about the pot with the orange lid.',
    v2_diner_hat: '{who} put a hat in the middle of the table for {you}, in {yr}.',
    v2_diner_shamed: '{who} had it said in front of everybody in {yr}, what {you} had taken, and from whom.',
    v2_diner_on: '{you} asked {who} to say one thing in {yr}, and {who} said the other.',
    v2_diner_done: '{who} told a table in {yr} how many. {you} was sitting next to the bread.',
    v2_diner_victim: '{who} put somebody of {your} own on the last line of the book in {yr}.',
    v2_diner_line: '{who} had {your} name put in the book in {yr}. It was spelt wrong.',
    v2_diner_ended: '{who} was there in {yr} when it was finished.',
    v2_diner_pie: '{who} and {you} finished somebody else\'s pie in {yr}.',
    v2_diner_failed: '{you} had asked {who} to say it, in {yr}, and it went on.',
    v2_diner_stayed: '{who} let it go on, in {yr}.',
    v2_diner_sold: '{who} had been paid, in {yr}, and {you} only found out when the hands went up.',
    v2_diner_bought: '{who} kept a hand down in {yr}, and {you} knew why.',
    v2_diner_row: 'There was a scene in a diner in {yr}. {who} threw something at {you}, or it was the other way about.',
    v2_diner_paid: '{who} paid for the lunch in {yr}, and everybody let it happen.',
  },
});
