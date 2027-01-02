// The letters that come of other people having money too: somebody bids against you, or turns up in your hat, or has to sell, or has bought
// you something, or goes about in more than you pay them. What they buy by themselves is in theirs.ts.
import { Card } from '../../cards/card';
import { Bond, Dread, Esteem, Slight, Standing } from '../../cards/results';
import type { Stage } from '../../cards/stage';
import type { Cast, Pitch } from '../../director';
import { NotePart, SumPart } from '../../directors/parts';
import { era, free, has, lim, loyalty, me, nid, orgOf, P, pay, skill, type Ctx, type Person, type World, yearOf } from '../kit';
import { OneOf } from './cards';
import { SORTS, THING, THINGS, type ThingDef } from './data/things';
import { add, fits, ownOf, use, wearing } from './state';
import { spent } from './show';
import { about, buys, fitsOn, listOf, lose, near, price, purseOf } from './theirs';
import type { Theirs } from './types';

const grown = { age: [18, 90] as [number, number] };
const known = (ids: (w: World) => Set<number>) => (w: World) => [...ids(w)].map((id) => P(w, id)).filter((p): p is Person => free(w, p));
/** His own people, and everybody he'd pass on the stairs as well. */
const circle = known(near), around = known(about);
const mate = (w: World, so: Cast) => w.people[Number(so.who)] as Person | undefined;
const nameOf = (k: string) => THING[k]?.n ?? 'coat';
const sold = (w: World, t: ThingDef) => (t.from ?? 0) <= yearOf(w.day) && (t.to ?? 9999) >= yearOf(w.day);
/** The same one all the time that it's being looked for, without rolling for it. */
const pick = <T,>(w: World, all: T[], salt: number): T | undefined => (all.length ? all[(Math.floor(w.day / 7) * 31 + salt) % all.length] : undefined);

// ---------------------------------------------------------------- two hands up

/** Somebody with the money for it, whom he'd know across a room. */
const bidders = (w: World) => around(w).filter((p) => purseOf(w, p) * 2 > era(w, 60));
const lot = (w: World, p: Person | undefined) => p && pick(w, THINGS.filter((t) => ['art', 'watch', 'ring', 'room'].includes(t.sort) && t.show >= 4 && sold(w, t) && fitsOn(p, t) && fits(w, t.key) && price(w, t) >= era(w, 25) && price(w, t) <= purseOf(w, p) * 2 && price(w, t) * 1.6 <= me(w).wealth && !ownOf(w).things.some((x) => x.k === t.key)), p.id);
const wins = (by: (s: Stage) => number, t: string) => (s: Stage) => { const n = by(s); pay(s.w, -n, `the ${s.x.what}, at the auction rooms`); spent(s.w, n); add(s.w, String(s.x.k), { on: true, paid: n, say: t.replaceAll('{who}', s.p('who')?.first ?? 'somebody') }); };
const pays = (part: number) => (s: Stage) => { const q = s.p('who'), t = THING[String(s.x.k)]; if (q && t) buys(s.c, q, t, { paid: Math.min(Math.max(0, q.wealth), s.n('first') * part), gone: true }); };
export const BID = new Card('v2_o_bid', {
  cast: { who: new OneOf((w) => bidders(w).filter((p) => lot(w, p)), grown), k: new NotePart(({ w }, so) => lot(w, mate(w, so))?.key ?? 'gold'), what: new NotePart((_c, so) => nameOf(String(so.k))), first: new SumPart(({ w }, so) => price(w, THING[String(so.k)] ?? THING.gold)), cost: new SumPart(({ w }, so) => price(w, THING[String(so.k)] ?? THING.gold) * 1.5) }, stamp: 'AT THE AUCTION ROOMS', art: 'table', mood: 'tense', size: 0.45,
  title: ['Two hands went up', '{who} wants the {what}', 'Somebody is bidding against you'],
  words: [`You'd only come in out of the rain. Then they brought out the {what}, and your hand went up by itself. Another one went up at the back.\n\nIt was {who.name}. {who.He} saw that it was you, and {who.his} ears went red, and {who.he} didn't take the hand down. It's at {first}.`, `"{first} at the back," said the man with the hammer. "And {first} here. Somebody has to say something else."\n\nYou looked round. {who.name} was looking at the ceiling. {who.He} has been to see the {what} three times this week. The porter told you that, for nothing.`, `{who.name} nodded to you as you came in. {who.He} nodded again when they held up the {what}, and the second one wasn't for you. It's at {first}, and there are only the two of you left in it.\n\nEverybody else has turned their chairs round to watch.`],
  auto: 'let', answers: {
    top: { say: `Put your hand up again, and keep it there. {cost}.`, cost: 'cost', hint: `It'd be yours. {who} would have to sit there while they wrapped it.`, does: [(s) => { spent(s.w, s.n('cost')); add(s.w, String(s.x.k), { on: true, paid: s.n('cost'), say: `You bought it over ${s.p('who')?.first ?? 'somebody'}'s head, at the auction rooms.` }); }, new Slight('who', 'v2_o_outbid', 7), new Standing(1)], ends: [`{who} went on for two more, and then {who.he} put the hand in {who.his} pocket. {who.He} said well done to you on the stairs. {who.He} said it to the stairs.`, `The hammer came down. {who} clapped, three times, with long gaps. You had to carry the thing out past {who.his} chair.`] },
    push: { say: `Run {who.him} up, and stop.`, hint: `It goes by your cunning. {who.He}'d pay double. If {who.he} stops first, you would.`, goes: [{ odds: (s) => lim(0.5 + (skill(s.you, 'cunning') - 9) * 0.04 + (has(s.p('who')!, 'proud') ? 0.15 : 0) - (has(s.p('who')!, 'greedy') ? 0.15 : 0), 0.15, 0.9), does: [pays(2), new Slight('who', 'v2_o_run_up', 9)], ends: [`You scratched your nose at the right moment, and the room went quiet, and it was {who.his} lot. It cost {who.him} twice what it's worth. {who.He} worked that out on the tram.`, `You went up, and {who.he} went up, and you sat down. {who.He} looked pleased until they told {who.him} the number. {who.He} had to borrow a pencil to sign for it.`] }, { does: [wins((s) => Math.min(s.you.wealth, s.n('first') * 2), 'You were bidding against {who}, and {who} stopped first.'), new Esteem('who', 'v2_o_run_up', 5)], ends: [`You went up once too often. {who} smiled, and folded {who.his} arms, and everybody looked at you. It's yours, at twice the money.`, `"Too rich for me," said {who}, loudly, the moment that your hand was in the air. {who.He} came over afterwards to help you carry it.`] }] },
    let: { say: `Take your hand down.`, hint: `{who.He}'d have it, and {who.he}'d know that you let {who.him}.`, does: [pays(1), new Bond('who', 'v2_o_stood_back', 7)], ends: [`{who.He} got it, and then {who.he} didn't know where to look. {who.He} has asked you round to see it. {who.He}'s put it where you'd see it from the door.`, `You found something to read in the catalogue. When you looked up {who.he} was paying, and {who.he} touched {who.his} hat to you across the whole room.`] },
  },
});

// ---------------------------------------------------------------- the same hat

const alike = (w: World, p: Person | undefined) => (p ? listOf(w, p).find((x) => x.how === 'bought' && SORTS[THING[x.k].sort].worn && !SORTS[THING[x.k].sort].self && w.day - x.day < 300 && wearing(w).some((y) => y.k === x.k)) : undefined);
export const SAME = new Card('v2_o_same', {
  cast: { who: new OneOf((w) => around(w).filter((p) => alike(w, p)), { age: [16, 90] }), k: new NotePart(({ w }, so) => alike(w, mate(w, so))?.k ?? 'cap'), what: new NotePart((_c, so) => nameOf(String(so.k))) }, stamp: 'ACROSS THE ROOM', art: 'door', mood: 'light', size: 0.3,
  title: ['{who} has got one as well', 'There are two of them', 'You thought that it was a mirror'],
  words: [`You thought that there was a mirror at the end of the bar. There isn't. It's {who.name}, and {who.he}'s got the {what} on, the same as yours, down to the stitching.\n\n{who.He} saw you see it. {who.He} doesn't know whether to take it off.`, `"It was the last one in the shop," said {who.name}. You hadn't asked. {who.He} was standing there in the {what}, and so were you.\n\nSomebody at the back has started to hum a wedding march.`, `Three people have told you that they saw you on Tuesday, somewhere that you weren't. It was {who.name}. {who.He} has bought the {what}, and {who.he} walks like you in it.`],
  auto: 'laugh', answers: {
    laugh: { say: `"One of us has good taste."`, hint: `{who.He}'d never forget that you took it like that.`, does: [new Bond('who', 'v2_o_same_hat', 9)], ends: [`{who.He} laughed for much longer than it deserved. You left together, and a child on the corner looked from one of you to the other and back again.`, `{who.He} bought you a drink, and then you bought {who.him} one. By ten nobody could have said which of you was which, and you'd both told the same story.`] },
    change: { say: `"Go home and change."`, hint: `{who.He}'d do it. {who.He}'d remember it, and so would everybody in the room.`, does: [new Slight('who', 'v2_o_take_off', 7), new Dread('who', 'v2_o_take_off', 5), new Standing(1), (s) => { const q = s.p('who'), x = alike(s.w, q); if (q && x) lose(s.w, q, x); }], ends: [`{who.He} went out without finishing {who.his} drink. {who.He} was back in twenty minutes in the old one, and nobody looked at {who.him}, all at the same time.`, `{who.He} took it off there and then, and held it. It was raining. You could see {who.him} through the window for some time, holding it.`] },
    swap: { say: `Leave yours at home from now on.`, hint: `It'd be {who.his} look. You'd find something else.`, does: [new Esteem('who', 'v2_o_same_hat', 6), (s) => { const x = wearing(s.w).find((y) => y.k === s.x.k); if (x) use(s.w, x, false); }], ends: [`It's in the cupboard. {who} has noticed, and {who.he} hasn't said anything, and {who.he} wears it every day, including Sunday.`, `You came in something else on the Monday. {who} looked at it very carefully, and asked you where the shop was.`] },
  },
});

// ---------------------------------------------------------------- somebody has to sell

const worthIt = (w: World, p: Person | undefined): Theirs | undefined => (p ? listOf(w, p).filter((x) => x.how !== 'had' && !SORTS[THING[x.k].sort].self && ['watch', 'ring', 'coat', 'car', 'art', 'neck'].includes(THING[x.k].sort) && price(w, THING[x.k]) >= era(w, 10) && price(w, THING[x.k]) * 0.55 <= me(w).wealth).sort((a, b) => THING[b.k].price - THING[a.k].price)[0] : undefined);
const skint = (w: World) => circle(w).filter((p) => p.wealth < era(w, 40) && worthIt(w, p));
const handed = (s: Stage) => { const q = s.p('who'), x = q && listOf(s.w, q).find((y) => y.id === s.n('thing')); if (!q || !x) return; lose(s.w, q, x); add(s.w, x.k, { paid: s.n('cost'), say: `${q.first} needed the money, and sold it to you.` }).had = [q.id, s.you.id]; };
export const SKINT = new Card('v2_o_skint', {
  cast: { who: new OneOf(skint, grown), thing: new NotePart(({ w }, so) => worthIt(w, mate(w, so))?.id ?? 0), what: new NotePart(({ w }, so) => nameOf(worthIt(w, mate(w, so))?.k ?? '')), cost: new SumPart(({ w }, so) => { const x = worthIt(w, mate(w, so)); return Math.max(1, x ? price(w, THING[x.k]) * 0.55 : 5); }) }, stamp: 'ROUND THE SIDE', art: 'door', mood: 'plain', size: 0.35,
  title: ['{who} has something to sell', 'What would you give {who} for it?', '{who} is a bit short'],
  words: [`{who.name} waited until the others had gone. {who.He} had the {what} with {who.him}, and {who.he} asked if you knew anybody who'd want one. {who.He} was so proud of it that {who.he} told you the price twice, the day {who.he} got it.\n\nIt's only until the end of the month, {who.he} said. {who.He}'d take {cost}.`, `"You always liked it," said {who.name}. You did say so once. {who.He} was talking about the {what}, and {who.he} was talking fast.\n\nThere's a man who wants paying on Friday. {who.He} didn't say which man. {cost} would do it.`, `{who.name} spent it all on looking well, and now {who.he} can't eat it. {who.He} came to you before the pawnbroker, {who.he} said, because you've got a kinder face.\n\nIt's the {what}. It's {cost}. {who.He} had polished it.`],
  auto: 'no', answers: {
    buy: { say: `Give {who.him} {cost} for it.`, cost: 'cost', hint: `It cost nearly twice that. It'd have {who.his} name in its story.`, does: [handed, (s) => { const q = s.p('who'); if (q) q.wealth += s.n('cost'); }, new Bond('who', 'v2_o_fair_price', 5)], ends: [`{who.He} counted it, and thanked you, and held on to the thing for a second too long. {who.He} looks at it whenever you've got it with you.`, `"Look after it," {who.he} said. {who.He} told you how it likes to be kept, and then {who.he} came back from the corner and told you again.`] },
    lend: { say: `Give {who.him} the money, and tell {who.him} to keep it.`, cost: 'cost', hint: `You'd have nothing to show for it, except {who}.`, does: [(s) => { const q = s.p('who'); if (q) q.wealth += s.n('cost'); }, new Bond('who', 'v2_o_kept_it', 16)], ends: [`{who.He} put it in {who.his} pocket, and looked at the wall. {who.He} said that it was the dust. {who.He} has been outside your door every morning since, in case there's anything.`, `{who.He} tried to give it to you three times. You had to put it back on {who.him} yourself.`] },
    no: { say: `"Try the pawnbroker."`, hint: `{who.He}'d get less, and {who.he}'d have to go in by the side door.`, does: [new Slight('who', 'v2_o_walked_by', 6), (s) => { const q = s.p('who'), x = q && listOf(s.w, q).find((y) => y.id === s.n('thing')); if (q && x) { lose(s.w, q, x); q.wealth += Math.round(s.n('cost') * 0.7); const d = ownOf(s.w).dealers.pawn; if (d) d.stock.push({ id: nid(s.w), k: x.k, price: Math.round(s.n('cost')), log: `It came in with ${q.first} ${q.last}.` }); } }], ends: [`"Of course," {who.he} said. "I only thought." It was in the pawnbroker's window by the Thursday, with a ticket on it, facing the street.`, `{who.He} wrapped it up again, very neatly. You saw it at the pawnbroker's on Friday. {who.He} crosses the road now so as not to walk past it.`] },
  },
});

// ---------------------------------------------------------------- somebody has bought him something

const fond = (w: World) => circle(w).filter((p) => loyalty(w, p.id, me(w).id) >= 35 && present(w, p));
const present = (w: World, p: Person | undefined) => p && pick(w, THINGS.filter((t) => ['hat', 'neck', 'lapel', 'watch', 'ring', 'smoke', 'coat', 'drink'].includes(t.sort) && sold(w, t) && fits(w, t.key) && t.show >= 1 && price(w, t) <= Math.min(purseOf(w, p) * 1.5, era(w, 160)) && price(w, t) >= Math.min(era(w, 5), purseOf(w, p) * 0.3) && !ownOf(w).things.some((x) => x.k === t.key)), p.id * 7);
const takes = (on: boolean) => (s: Stage) => { const q = s.p('who'), k = String(s.x.k); if (!q || !THING[k]) return; q.wealth -= Math.min(Math.max(0, q.wealth), price(s.w, THING[k])); const x = add(s.w, k, { say: `${q.first} bought it for you, with ${q.sex === 'f' ? 'her' : 'his'} own money.` }); use(s.w, x, on); };
export const FORYOU = new Card('v2_o_foryou', {
  cast: { who: new OneOf(fond, { age: [16, 90] }), k: new NotePart(({ w }, so) => present(w, mate(w, so))?.key ?? 'cap'), what: new NotePart((_c, so) => nameOf(String(so.k))) }, stamp: 'IN BROWN PAPER', art: 'envelope', mood: 'warm', size: 0.35,
  title: ['{who} has bought you something', 'It isn\'t even your birthday', 'There\'s a parcel, and {who} is behind it'],
  words: [`{who.name} put it on the table, and then stood with {who.his} back to it. It was nothing, {who.he} said. {who.He} was passing.\n\nIt's the {what}. The shop is on the other side of the city, and {who.he} doesn't pass it on the way to anything.`, `"Open it when I've gone," said {who.name}, and didn't go.\n\nIt's the {what}. There's a price on the bottom. {who.He} has tried to rub it out with {who.his} thumb, and {who.he} has only made it bigger.`, `{who.name} saw it in a window, and thought of you, and went home, and went back. That was on Monday. It took {who.him} until today to give it to you.\n\nIt's the {what}. {who.He} has paid for it with {who.his} own money, and {who.he} has told you so, twice.`],
  auto: 'wear', answers: {
    wear: { say: `Open it up, and use it there and then.`, hint: `There's nothing that {who.he}'d like more.`, does: [takes(true), new Bond('who', 'v2_o_wore_it', 9)], ends: [`{who.He} walked round you to see it from behind. {who.He} moved it half an inch. Then {who.he} moved it back.`, `"There," said {who}, to nobody. {who.He} has told everybody that {who.he} chose it, and {who.he} says that there was a fight for it.`] },
    keep: { say: `Thank {who.him}, and put it by.`, hint: `You'd have it. {who.He}'d look for it on you, every day.`, does: [takes(false), new Bond('who', 'v2_o_wore_it', 3)], ends: [`"For best," said {who}. "Yes. I would." {who.He} looks at you every morning to see if it's best yet.`, `You put it in the drawer with the others. {who} heard the drawer shut.`] },
    back: { say: `"You can't afford this. Take it back."`, hint: `It's true. {who.He}'d have the money again.`, does: [new Slight('who', 'v2_o_sent_back', 6), new Esteem('who', 'v2_o_sent_back', 3)], ends: [`{who.He} did the paper up again along the same folds. The shop gave {who.him} most of it back. {who.He} has been short with everybody all week.`, `{who.He} said that you were quite right. {who.He} said it on the way to the door, and again outside it.`] },
  },
});

// ---------------------------------------------------------------- more than he's paid

/** One of his own, going about in more than anybody could have on what comes to them. */
const flash = (w: World) => { const mine = new Set(w.player.guys ?? []), you = me(w), o = you.outfitId === null ? undefined : w.outfits[you.outfitId], lead = o && o.boss === you.id && orgOf(w, o).tier >= 3; return circle(w).filter((p) => (mine.has(p.id) || p.capo === you.id || lead && p.outfitId === o!.id) && gaudy(w, p)); };
const gaudy = (w: World, p: Person | undefined) => (p ? listOf(w, p).filter((x) => x.how === 'bought' && THING[x.k].show >= 6 && w.day - x.day < 400).sort((a, b) => THING[b.k].show - THING[a.k].show)[0] : undefined);
const shady = (w: World, p: Person) => (has(p, 'greedy') ? 0.25 : 0) + (has(p, 'crooked') || has(p, 'twofaced') ? 0.25 : 0) + lim(30 - loyalty(w, p.id, me(w).id), 0, 60) / 200;
export const WHENCE = new Card('v2_o_whence', {
  cast: { who: new OneOf(flash, grown), k: new NotePart(({ w }, so) => gaudy(w, mate(w, so))?.k ?? 'camel'), what: new NotePart((_c, so) => nameOf(String(so.k))), cost: new SumPart(({ w }, so) => price(w, THING[String(so.k)] ?? THING.camel)) }, stamp: 'ONE OF YOUR OWN', art: 'street', mood: 'tense', size: 0.45,
  title: ['Where did {who} get the {what}?', '{who} is doing very well', 'You don\'t pay {who} that much'],
  words: [`You know what {who.name} makes, because you're the one who hands it over. You don't know how {who.he} came by the {what}. It's {cost}, new. You went in and asked.\n\nThe others have seen it too. They've stopped talking about it when you come in.`, `"Have you seen {who}?" somebody said, and somebody else trod on their foot. Then you saw {who.him}. {who.name} was crossing the road in front of everybody with the {what}.\n\nThat's {cost}. Last month {who.he} borrowed a tram fare from you.`],
  auto: 'leave', answers: {
    ask: { say: `"That's nice. Where did the money come from?"`, hint: `You'd be told something. It might even be so.`, goes: [{ odds: (s) => lim(0.15 + shady(s.w, s.p('who')!), 0.05, 0.7), does: [new Dread('who', 'v2_o_whence', 9), (s) => { const q = s.p('who')!, n = Math.round(Math.min(Math.max(0, q.wealth), s.n('cost'))); q.wealth -= n; if (n) pay(s.w, n, `what ${q.first} had kept back`); }], ends: [`{who.He} went the colour of candle wax. The envelopes had been light since the spring, {who.he} said, and {who.he}'d been meaning to mention it. What was left of it was on your table by six.`, `{who.He} told you about an uncle. Then {who.he} told you about a horse. Then {who.he} sat down on the kerb, and told you which Fridays it had been. You've had it back.`] }, { does: [new Slight('who', 'v2_o_whence', 7)], ends: [`{who.He} took out a little book. It was all in there: two dollars, a dollar fifty, two dollars, for more than a year. {who.He} let you read every page.`, `"I didn't eat lunch," said {who}. You thought that it was a joke. Then you tried to remember when you'd last seen {who.him} eat lunch.`] }] },
    admire: { say: `"It suits you. You've earned it."`, hint: `If it was honest, {who.he}'d love you for it. If it wasn't, {who.he}'d wonder what you know.`, does: [new Bond('who', 'v2_o_praised', 8)], ends: [`{who.He} looked at you for a second to see what was under it. Then {who.he} grinned, and showed you the lining.`, `{who.He} thanked you. {who.He} was first in on the Friday, and {who.his} envelope was fatter than anybody's.`] },
    leave: { say: `Say nothing, and count the envelopes yourself this month.`, hint: `{who.He}'d hear the counting.`, does: [new Dread('who', 'v2_o_whence', 4)], ends: [`They were all there, to the dollar. {who} watched you do {who.his} twice.`, `You counted them out loud. The {what} hasn't been seen since, except on Sundays, on the other side of the river.`] },
  },
});

export const OTHERS = [BID, SAME, SKINT, FORYOU, WHENCE];
export function othersReasons({ w }: Ctx): Pitch[] {
  const o = ownOf(w), out: Pitch[] = []; if (!o.theirs) return out;
  const add = (scene: Card, weight: number, matters: number, years: number, so: () => boolean) => { if (w.day - (o.had[scene.id] ?? -99999) > years * 365 && so()) out.push({ scene, weight, matters }); };
  add(SAME, 3, 0.4, 2.5, () => around(w).some((p) => alike(w, p))); add(BID, 1.3, 0.5, 2.5, () => bidders(w).some((p) => lot(w, p))); add(SKINT, 2, 0.5, 2, () => skint(w).length > 0); add(FORYOU, 1.6, 0.4, 2.5, () => fond(w).length > 0); add(WHENCE, 1.8, 0.6, 3, () => flash(w).length > 0); return out;
}
