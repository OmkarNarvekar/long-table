// Friday's stamps. On Monday the ration stamps will be a different colour, and every family in the city has a wardrobe full of the old ones.
// A clerk who isn't allowed to tell anybody rings on the Friday at noon, because of forty stamps that somebody once brought back. It's
// played by the half day until Monday. What's left on the Monday is what his word is worth. A year and more later the police have learnt what a
// Friday does to people: they let it out that the colour's changing when it isn't, so that every wardrobe in the city will be brought to one
// room. Now he has to be believed when he says that there's no weather at all. And whoever gave the lot away has six streets that ate a year's
// meat in a day, and a Price Office that can count.
import { Bond, Block, Dread, Esteem, Health, Heat, Learns, Name, Owes, Shame, Slight, Works, Wound, Written, type Does } from '../../../cards/results';
import '../../../cards/family/card';
import { dayOf } from '../../../calendar';
import type { Stage } from '../../../cards/stage';
import type { Cast } from '../../../director';
import { Close, RING } from '../../../directors/close';
import { NotePart, PersonPart, PlacePart, SumPart } from '../../../directors/parts';
import { bossOf, civilians, crew } from '../../../scenekit';
import type { Person } from '../../../types';
import { age, feel, isAlive, P, remember } from '../../../world';
import { wedding } from '../../../life';
import { era, free, me, mine, orgOf, pay, type Ctx, type World } from '../../kit';
import { arrival, by, christian, notIn, single, stranger, sum } from '../cast';
import { Deed, Marks, runOf, said, Story, Then } from '../kit';
import { Dies, Earns, Jailed, Noise, Talk } from '../results';

// ---------------------------------------------------------------- who's in it

const bridal = (w: World, p: Person | undefined): p is Person => single(w, p) && p.sex === 'f' && age(w, p) >= 18 && age(w, p) < 38;
const daughters = (w: World, p: Person) => p.children.map((k) => w.people[k]).filter((q) => bridal(w, q));
/** Whoever runs another family. A corner gang hasn't got a wardrobe. */
const runs = ({ w }: Ctx, p: Person) => { const o = p.outfitId === null ? undefined : w.outfits[p.outfitId]; return !!o && !o.dissolved && o.boss === p.id && o.id !== mine(w)?.id && orgOf(w, o).tier <= 3; };
const boss = (...not: string[]) => new PersonPart({ optional: true, life: true, age: [21, 95], also: (p, c, so) => runs(c, p) && stranger(c.w, p) && notIn('friend', 'rich', ...not)(p, c, so), better: (p, { w }) => 6 - orgOf(w, w.outfits[p.outfitId!]).tier });
const bosses = (s: Stage) => ['one', 'two', 'three'].map((k) => s.p(k));
/** How many, by who he is. */
const MANY: Record<string, string> = { boss: 'a million', underboss: 'four hundred thousand', consigliere: 'four hundred thousand', capo: 'three hundred thousand' };

/** What a lot of them fetches goes by how many he has. Nobody asks what the buyer can spare. */
const lot = (n: number) => new SumPart(({ w }) => era(w, n * ({ boss: 5, underboss: 3, consigliere: 3, capo: 2.5, soldier: 1.4 }[me(w).rank as string] ?? 1)));

// ---------------------------------------------------------------- what happens by itself

function wed(s: Stage) { const b = s.p('bride'), g = s.p('groom'); if (single(s.w, b) && single(s.w, g)) wedding(s.c, g, b); }
/** Everybody who ate remembers it, and whose it was if they were told. */
function fed(s: Stage) {
  const you = s.you, near = civilians(s.w, you, (q) => age(s.w, q) >= 14, 24);
  for (const p of near) remember(s.w, p.id, you.id, { kind: 'bond', act: 'v2_stamps_ate', w: 14 });
  new Block(9, 0).run(s);
}
/** The families that had a wardrobe are poorer for it. */
function ruined(s: Stage, who: (Person | undefined)[], share: number) { for (const p of who) if (isAlive(p) && p.id !== s.you.id) p.wealth = Math.round(p.wealth * (1 - share)); }
/** Did he answer so? */
const was = (s: Stage, what: string) => s.holds(said(what));
const soldFriend = (s: Stage) => was(s, 'friends:both') && !was(s, 'more:back') && !was(s, 'more:spend');
const soldRich = (s: Stage) => (was(s, 'friends:both') || was(s, 'friends:rich') || was(s, 'church:sell'));
/** Whoever hasn't had his say yet comes next: the friend, then the wedding, and then nothing for more than a year. */
const onwards: Does = (s) => {
  const next: [string, readonly [number, number]] = soldFriend(s) && !was(s, 'suitcase') && free(s.w, s.p('friend')) ? ['suitcase', [1, 2]]
    : soldRich(s) && !was(s, 'plates') && free(s.w, s.p('rich')) ? ['plates', [3, 6]] : was(s, 'roast') && !was(s, 'lean') && free(s.w, s.p('butcher')) ? ['lean', [20, 34]] : ['again', [400, 620]];
  new Then(...next).run(s);
};
/** A Friday in the spring or later, because nobody was short of beef before that. */
const friday: Does = (s) => { const r = runOf(s.w, s.x.run); if (r) { r.next = was(s, 'window:keep') ? 'church' : 'friday'; r.day = Math.max(s.w.day + s.rng.int(60, 130), dayOf(1943, 4, 7)); } };
/** Is the clerk still somebody who'd ring? */
const rings = (s: Stage) => !was(s, 'window:keep') && !was(s, 'careful:clerk') && s.x.sacked !== 'yes' && free(s.w, s.p('clerk'));
const meat = (s: Stage) => s.w.day >= dayOf(1943, 2, 29);

// ---------------------------------------------------------------- what his word is worth

/** Whether anybody would move because he had said so. It goes by the stamps first, and by what's said of his people otherwise. */
const believed = (s: Stage) => {
  const o = mine(s.w), has = (...xs: string[]) => xs.some((x) => was(s, x));
  let n = 0.15 + (o ? orgOf(s.w, o).word : 40) / 250;
  if (has('saturday:all')) n += 0.5;
  if (has('friends:warn')) n += 0.12;
  if (has('roast')) n += 0.15;
  if (has('more:spend', 'more:back', 'suitcase:money')) n += 0.15;
  if (has('suitcase:knew')) n += 0.1;
  if (has('plates:pay')) n += 0.2;
  if (has('lean:wait')) n -= 0.12;
  if (soldFriend(s) && !has('suitcase:money')) n -= 0.25;
  if (soldRich(s)) n -= 0.12;
  if (has('saturday:own')) n -= 0.15;
  return n >= 0.42;
};

/** What everybody has done, because of what they've heard. */
const GAME = `\n\nEvery family in the city has a wardrobe full of blue. They're bringing the lot to one table tonight, at nine, [game? upstairs at {game},|in a back room by the river,] to play for it while it's still good for something. Some of yours have gone on ahead. [friendly:no? {doomed}, who had a suitcase once, has borrowed another, to win the first one back.|{doomed.name}, who's with {doomed.outfit}, has brought four suitcases.] And nobody signs for stretchers if they're planning to arrest people. It's ten past four.`;

export const STAMPS = new Story('v2_stamps', {
  name: 'Friday\'s stamps', about: 'On Monday the ration stamps will be a different colour. You\'ve heard on Friday.',
  years: [1942, 1944], rests: 60, first: 'window', needs: ['in the life', 'an outfit'],
  cast: {
    clerk: new PersonPart({ life: false, age: [19, 58], roles: ['clerk'], also: (p, { w }) => stranger(w, p) }),
    butcher: new PersonPart({ life: false, age: [26, 72], roles: ['shopkeeper'], also: (p, { w }) => stranger(w, p) }),
    friend: new Close([RING.friends, RING.siblingsMates, RING.matesSiblings, RING.cousins, RING.siblings, RING.men, RING.nephews, RING.mates], { age: [21, 70], also: (p, c, so) => notIn('clerk', 'butcher')(p, c, so) }),
    many: new NotePart(({ w }) => MANY[me(w).rank] ?? 'sixty thousand'),
  },
  later: {
    rich: new PersonPart({ age: [40, 80], also: (p, c, so) => stranger(c.w, p) && p.outfitId !== me(c.w).outfitId && notIn('clerk', 'butcher', 'friend')(p, c, so) && daughters(c.w, p).length > 0 && feel(c.w, me(c.w).id, p.id).affection < 12, better: (p) => (['landlord', 'lawyer', 'politician', 'banker', 'official'].includes(p.role) ? 8 : p.outfitId !== null ? 3 : 1) }),
    bride: new Close([RING.children], { to: 'rich', sex: 'f', age: [18, 38], never: [], also: (p, { w }, so) => bridal(w, p) && notIn('friend', 'clerk', 'butcher')(p, { w } as Ctx, so) }),
    groom: new PersonPart({ sex: 'm', age: [19, 42], also: (p, c, so) => single(c.w, p) && stranger(c.w, p) && notIn('clerk', 'butcher', 'friend', 'rich')(p, c, so) && p.houseId !== P(c.w, Number(so.bride))?.houseId && so.bride !== undefined && Math.abs(age(c.w, p) - age(c.w, c.w.people[Number(so.bride)])) < 12, better: (p, { w }, so) => (p.heritage === w.people[Number(so.bride)]?.heritage ? 12 : 1) }),
    one: boss(), two: boss('one'), three: boss('one', 'two'),
    over: new PersonPart({ optional: true, also: (p, { w }) => p.id === bossOf(w, me(w))?.id }),
    old: new PersonPart({ optional: true, life: false, age: [66, 96], also: (p, c, so) => stranger(c.w, p) && notIn('clerk', 'butcher', 'friend', 'rich')(p, c, so) }),
    inspector: new PersonPart({ optional: true, life: false, age: [28, 64] }),
    /** Whoever is at the table. The friend, if he's trying to win it back. */
    doomed: new PersonPart({ age: [18, 90], also: (p, c, so) => (p.id === Number(so.friend) ? so.friendly === 'no' : p.outfitId !== null && age(c.w, p) < 61 && stranger(c.w, p) && p.outfitId !== me(c.w).outfitId && !runs(c, p) && notIn('rich', 'groom', 'one', 'two', 'three')(p, c, so)) }),
    game: new PlacePart({ optional: true, also: (v) => ['restaurant', 'bar', 'social_club', 'nightclub'].includes(v.kind) }),
    faith: new NotePart(({ w }) => (christian(me(w)) ? 'yes' : 'no')),
    small: sum(60), stake: sum(600), meat: sum(900), fprice: lot(450), rprice: lot(1100), supper: new SumPart(({ w }, so) => Math.max(100, Math.round(Number(so.rprice ?? era(w, 900)) * 0.8 / 10) * 10)), fine: sum(700),
    /** Whoever the old one used to cook for. */
    gone: new NotePart(({ w }, so) => { const o = w.people[Number(so.old)], m = o?.spouse === undefined ? undefined : w.people[o.spouse]; return m?.died !== undefined ? m.first : ''; }),
  },
  deeds: { wedding: wed },
  doors: {
    monday: (s) => (was(s, 'roast') || was(s, 'night:give') || was(s, 'saturday:give') || s.x.leak === 'yes' ? 'careful' : 'blue'),
  },
  chapters: {
    window: {
      stamp: 'WINDOW SEVEN', art: 'paper', mood: 'light', size: 0.3, with: ['clerk', 'butcher'], title: 'Forty too many',
      words: `You've been to the Price Office for your own book of stamps, like anybody. The Government thinks that you live on it. The clerk at window seven was {clerk.name}, who had a cold, and sixty people waiting, and a stove that {clerk.he} was feeding with last year's stamps. Those were green. They'd been as good as money up to a Sunday night, and on the Monday they were kindling. "They tell us on the Friday," {clerk.he} said, "and we've to sign that we won't tell a soul." Then {clerk.he} blew {clerk.his} nose.\n\nYou're at the tram stop before you count them. {clerk.He} has given you forty too many. They'll find it when they cash up, and stop it out of somebody's wages. You've got {many} more at home, in the wardrobe behind the coats, that the Government has never heard of.`,
      answers: {
        back: { say: `Walk back with the forty.`, hint: `They'll have locked up. You'd have to knock on the glass, and people would see you doing it.`, does: [new Bond('clerk', 'v2_stamps_forty', 16), new Name('honour', 2), friday], ends: `You have to knock for some time. {clerk.first} counts them twice, and then writes you out a receipt. "Nobody has ever brought any back," {clerk.he} says. "I had to ask which drawer."` },
        bought: { say: `Walk back with the forty, and an envelope.`, cost: 'small', booked: 'a window', hint: `It'd be useful to know which Friday it is, the next time.`, does: [new Esteem('clerk', 'v2_stamps_envelope', 6), new Marks('paid', 'yes'), friday], ends: `{clerk.first} takes the forty, and looks at the envelope, and looks at the sixty people. {clerk.He} puts it under the stove, where it's warm. "It's a very bad line, from here," {clerk.he} says. "I'd have to go out to a box."` },
        keep: { say: `Get on the tram.`, hint: [[meat, `Forty's forty pounds of chuck. It's nothing to you, and a month's dinners to somebody.`], `Forty's a year's sugar. It's nothing to you, and a month's wages to somebody.`], does: [new Slight('clerk', 'v2_stamps_kept', 8), friday], ends: `They go in behind the coats with the others. It was stopped out of {clerk.first}'s wages over six weeks. {butcher.name}, who has the butcher's on the corner, lent {clerk.him} the money and wouldn't have it back.` },
      },
    },
    friday: {
      stamp: 'FRIDAY, NOON', art: 'telephone', mood: 'light', size: 0.5, with: ['clerk'], broken: 'church', title: 'Blue as far as you can see',
      words: `It's a call box. You can hear a tram go by, and somebody with a cold. "It's {clerk.name}," {clerk.he} says, "from window seven. I'm ringing about the weather."\n\nYou say that it's been very nice. "It's been brown," says {clerk.first}. "It's been brown for months. But it's going to be blue on Monday. There won't be any brown left at all, not after midnight on Sunday, not anywhere. So if a person had anything brown, if a person had anything out on the line." There's a noise like somebody looking for another nickel.\n\nYou're looking at the wardrobe. There are {many} in there. Nobody could eat that by Sunday. It'd take six streets.`,
      answers: {
        umbrella: { say: `"I'll take an umbrella. Go back in, before they miss you."`, hint: `The shorter it is, the less there'd be for anybody to have heard.`, does: [new Bond('clerk', 'v2_stamps_weather', 6), new Learns('you', 'discretion', 0.5), new Then('friends')], ends: `"It's blue," {clerk.he} says. "You wouldn't want an umbrella." Then {clerk.he} says "Oh", and rings off.` },
        why: { say: `"Why are you telling me?"`, hint: `{clerk.He}'d want another nickel. There'd be somebody waiting for the box.`, does: [new Bond('clerk', 'v2_stamps_weather', 10), new Then('friends')], ends: [['paid:yes', `"It's what you pay for," says {clerk.first}, and sounds surprised. "I've never been paid to do anything before. At the Office you only get wages."`], `"It was forty," {clerk.he} says. "I'd have been short until the spring. You could have got on the tram." {clerk.He} sneezes. "I haven't rung my own mother."`] },
        order: { say: `"Say it properly. I have to be sure."`, hint: `You'd have something that you could show to people. The girl at the exchange would have it too.`, does: [new Marks('order', 'yes'), new Learns('you', 'acumen', 0.5), new Then('friends')], ends: `There's a long breath. "Order sixty-one," {clerk.he} says, all in one go. "All brown stamps cease to be valid at midnight on Sunday. Two years, for whoever tells." The girl at the exchange has stopped chewing.` },
      },
    },
    friends: {
      stamp: 'FRIDAY NIGHT', art: 'telephone', mood: 'tense', size: 0.5, with: ['friend', 'rich', 'bride', 'groom'], meets: ['rich', 'bride', 'groom'], broken: 'saturday', title: '"Have you got any going?"',
      words: `On a Friday night people look in the icebox, and then they ring you. The first is {friend.name}, your {friend.kin}, who has been putting something by for years and has decided what it's for. It comes to {fprice}. {friend.He} wants a suitcase full of brown ones, to sell a few at a time and be somebody.\n\nThe second is {rich.name}, who begins by asking who you are. {rich.His} daughter {bride} is marrying {groom.name} on Saturday week. There'll be four hundred people, and they'll want beef. "I'm told that you're the person," {rich.he} says, as if somebody had told {rich.him} about a drain. It's worth {rprice} to {rich.him}.\n\nNeither of them has asked if there's anything the matter with the stamps. {friend} wouldn't, because it's you.`,
      answers: {
        both: { say: `Sell to both of them. The wardrobe's empty by midnight.`, hint: `{fprice}, and {rprice}. Nobody else in the city will have got a cent for theirs.`, does: [new Earns('fprice', 1, 'a suitcase'), new Earns('rprice', 1, 'something for a wedding'), new Name('cunning', 3), new Deed('wedding', 8), new Then('more')], ends: `{rich.first} sends a man with a car. {friend} comes on {friend.his} own two feet, and won't let you help with the suitcase. {friend.He} has got to the bottom of the stairs before you hear {friend.him} start to whistle.` },
        rich: { say: `Sell half of it to {rich.name}. Tell {friend} that there's none left.`, hint: `{rprice}, from somebody who'd cross the road. {friend} would wonder.`, does: [new Earns('rprice', 1, 'something for a wedding'), new Marks('half', 'yes'), new Name('cunning', 2), new Slight('friend', 'v2_stamps_none', 4), new Deed('wedding', 8), new Then('saturday', [0, 1])], ends: `{rich.first} has them counted, by a man with rubber on his thumb. {friend} says that it's quite all right, and that there's always another time, and stays on the line for a while in case it's now.` },
        warn: { say: `Tell {friend} what the weather's going to do.`, hint: `It's {clerk.first}'s neck. {friend} is good at a lot of things, and one of them's talking.`, does: [new Bond('friend', 'v2_stamps_warned', 14), (s) => { if (s.rng.chance(0.35)) new Marks('leak', 'yes').run(s); }, new Deed('wedding', 8), new Then('saturday', [0, 1])], ends: `{friend.He} doesn't say anything. Then {friend.he} says that {friend.he}'s got to go and see about something, and that {friend.he}'ll never forget it, and that {friend.he} hasn't heard it. You tell {rich.name} that you're a florist.` },
        no: { say: `Tell them both that there's nothing left.`, hint: `They'd both go and buy them from somebody else.`, does: [new Slight('friend', 'v2_stamps_none', 5), new Deed('wedding', 8), new Then('saturday', [0, 1])], ends: `"Nothing?" says {friend}. "You had a wardrobe." You say that it's been a busy week. {rich.name} says that {rich.he}'d been told that you were reliable.` },
      },
    },

    // -------------------------------------------------------------- they're all sold
    more: {
      stamp: 'SATURDAY, NOON', art: 'telephone', mood: 'tense', size: 0.6, with: ['friend'], broken: 'blue', title: 'Is there another one?',
      words: `It's {friend}, and {friend.he} has had two coffees. "You're not going to believe it," {friend.he} says. {friend.He} has shown the suitcase to a few people, only the top layer, and they want to come in on it. There's somebody from the choir. There's somebody's landlady. "They've never been in on anything. I said, it's all right, I know where it comes from."\n\n{friend.He}'d like another one the same, by Monday. {friend.He} can hear that you're thinking, {friend.he} says, and there's no hurry.`,
      answers: {
        spend: { say: `"Spend them. All of them, tonight. Don't ask me."`, hint: `{friend.He} could only get rid of some of it by Sunday, and then {friend.he}'d work out the rest.`, does: [new Bond('friend', 'v2_stamps_late', 6), new Wound('friend', 'v2_stamps_sold', 8), onwards], ends: `There's nothing on the line, and then there's a door. By four o'clock {friend} has bought every ham between {friend.his} place and the river. That's half of the stamps gone, and forty hams to pay for. {friend.He} sends you one, without a card.` },
        back: { say: `"Something's come up. I need that suitcase back."`, cost: 'fprice', booked: 'a suitcase, bought back', hint: `You'd have nothing for it, and a wardrobe to get rid of. {friend.He}'d think that you were in trouble.`, does: [new Marks('back', 'yes'), new Bond('friend', 'v2_stamps_back', 10), new Then('night')], ends: `{friend.He} brings it round {friend.self}, and it has a label on it now with {friend.his} name. "Are you in trouble?" {friend.he} says. You say that it's nothing. {friend.He} counts what you've paid {friend.him}, and gives you twenty dollars of it back, for the ones that {friend.he} had spent on eggs.` },
        quiet: { say: `"That's all there is."`, hint: `It's the truth, for once.`, does: [new Learns('you', 'cunning', 0.5), (s) => { const r = s.p('friend'); if (r) r.wealth = Math.round(r.wealth * 0.4); }, onwards], ends: `"I knew it," says {friend}. "I said to them, when it's gone, it's gone." {friend.He} is going to put the price up.` },
      },
    },

    // -------------------------------------------------------------- the wardrobe's still full
    saturday: {
      stamp: 'SATURDAY, EIGHT O\'CLOCK', art: 'door', mood: 'tense', size: 0.6, with: ['butcher'], broken: 'blue', meets: ['one', 'two', 'three', 'over'], title: 'Forty hours and a wardrobe',
      words: `[half:yes? You've still got half of them.|You've still got all of them.] Everybody has. [one? {one.name}, of {one.outfit}, keeps {one.theirs} in a coffin, on the grounds that nobody looks.|] [two? {two.name}, of {two.outfit}, has {two.theirs} under {two.his} own bed, and hasn't slept flat since the war began.|] [three? {three.name}, of {three.outfit}, has {three.theirs} in a bank, insured.|] [over? {over.name}, whom you answer to, has run out of cupboards, and has asked if you've got room for some.|] They'll all find out on Monday, when somebody's wife comes home from the shop.\n\nThey're still good. They're good until midnight tomorrow, and on the corner {butcher.name} is putting out a tray with two chops on it.`,
      answers: {
        all: { say: `Ring every family in the city, and tell them.`, if: 'one', hint: `You'd lose what they lose. They'd wonder what you were up to, and one of them might ask where you'd heard.`, does: [new Name('honour', 6), new Marks('did', 'told'), (s) => ruined(s, [s.p('one')], 0.2), new Then('calls')], ends: `You begin with {one.name}, because of the alphabet. It takes four people to fetch {one.him} to the telephone. "Who's dead?" {one.he} says.` },
        own: { say: `Tell your own people, and nobody else.`, hint: `They'd have the whole of Saturday to sell theirs to the other families, who'd remember it.`, does: [new Bond((s) => crew(s.w, s.you).slice(0, 12), 'v2_stamps_own', 9), new Esteem('over', 'v2_stamps_own', 14), new Slight('one', 'v2_stamps_unloaded', 12), new Slight('two', 'v2_stamps_unloaded', 12), new Talk(2, -8), new Marks('did', 'sold'), (s) => ruined(s, [s.p('one'), s.p('two')], 0.12), new Then('night')], ends: `By six o'clock your people have sold everything that they had to everybody whom they don't like. [one? {one.name} has bought seven suitcases, and has sent out for sandwiches for the men who are carrying them.|There's a man on the corner still trying to buy more.]` },
        eat: { say: `Give the lot away. A book through every door in six streets.`, cost: 'meat', booked: 'beef, for six streets', hint: `A stamp only says that you're allowed. Somebody would have to pay {butcher} for the meat, and it'd be you. The Price Office can count, too.`, does: [new Marks('did', 'ate'), new Then('roast', [1, 1])], ends: `You send them round in shoe boxes. There's a piece of paper in every one: "Good until Sunday. See {butcher}. It's paid for." {butcher.first} reads it, and reads it again, and goes into the cold room and shuts the door. You can hear {butcher.him} in there. Then {butcher.he} comes out with {butcher.his} sleeves rolled up.` },
        give: { say: `Leave them all on {clerk.first}'s step at the Price Office.`, if: 'clerk', hint: `Whoever finds that many gets {clerk.his} picture taken. Somebody might ask why it was that weekend.`, does: [new Marks('did', 'gave'), new Marks('found', 'yes'), new Bond('clerk', 'v2_stamps_found', 18), new Works('clerk', 'official'), new Then('monday', [1, 2])], ends: `It takes three trips. {clerk.first} comes in on Sunday to do the stove, and falls over the first of the suitcases. There isn't a drawer that size.` },
      },
    },
    calls: {
      stamp: 'SATURDAY, ONE O\'CLOCK', art: 'telephone', mood: 'light', size: 0.6, with: ['one'], broken: 'night', title: 'Is it this Monday?',
      words: `They've all been told. {one.name} laughed for some time, and said that you must think {one.he} was born yesterday, and has got two cars out buying up every brown stamp that anybody'll sell {one.him}. [two? {two.name} cried. {two.He} said that nobody had told {two.him} anything since {two.his} mother died, and then asked if it was this Monday.|]\n\n[three? {three.name} was the only one who said thank you. {three.He} said that it was very good of you, and that {three.he} hoped you wouldn't mind if {three.he} just rang the Price Office, to be sure. {three.He}'s a careful {three.man}. {three.He} has the number in the front of {three.his} book.|{one.first} said one other thing, before {one.he} rang off. {one.He} said that {one.he}'d just get somebody to ring the Price Office and ask.]\n\nThere are nine people at the Price Office who know, and one of them has a cold.`,
      answers: {
        order: { say: `Ring them again. "It's order sixty-one. Do you want the paragraph?"`, if: 'order:yes', hint: `They could hardly want more than that.`, does: [new Talk(4, 14), new Learns('you', 'presence', 0.5), new Then('night')], ends: `There's the sound of somebody writing it down. "Well," says [three? {three.first}|{one.first}], "nobody would make up a paragraph." The Price Office has a very quiet afternoon.` },
        jam: { say: `Have everybody that you know ring the Price Office about sugar.`, hint: `There are six lines. It goes by your cunning, and by how many people you know with a nickel.`, goes: [
          { odds: by('cunning', 0.3), does: [new Talk(4, 12), new Name('cunning', 4), new Bond('friend', 'v2_stamps_sugar', 5), new Then('night')], ends: `By two there are thirty people in call boxes, with grievances. {friend} does an old lady. {friend.He} keeps it up for fifty minutes, and gets sent a form. Nobody else gets through until they shut, and by then it's been on the bosses' minds all afternoon that somebody who wanted to cheat them would have been trying to sell them something.` },
          { does: [new Marks('leak', 'yes'), new Talk(3, 10), new Then('night')], ends: `There turn out to be seven lines. The seventh is on the desk of a person who writes everything down, and at twenty past two it rings, and a polite voice asks if there's any truth in it about Monday.` },
        ] },
        plain: { say: `Ring back. "If you ask them, somebody goes to prison for it."`, hint: `They'd know then that there's a somebody. It goes by how you say it.`, goes: [
          { odds: by('presence', 0.35), does: [new Talk(4, 14), new Then('night')], ends: `It goes quiet at the other end. "Somebody told you," says [three? {three.first}|{one.first}], "and you're telling me." You can hear it being gone over for the catch. "Then I'll get rid of them. What do I owe you?" You say that it's nothing, which frightens them more than anything yet.` },
          { does: [new Marks('leak', 'yes'), new Talk(3, 8), new Then('night')], ends: `The line's engaged. It's been engaged since you put the receiver down.` },
        ] },
        leave: { say: `Let them ask.`, hint: `You've done more than anybody would. It'd be somebody else's bad luck.`, does: [new Marks('leak', 'yes'), new Talk(3, 9), new Then('night')], ends: `They ask. They're told that there's nothing in it, by nine people, one of whom goes and stands in the coal store for a quarter of an hour.` },
      },
    },
    night: {
      stamp: 'SATURDAY NIGHT', art: 'vault', mood: 'plain', size: 0.4, with: ['butcher'], broken: 'blue', title: 'You\'ve still got the wardrobe',
      words: [
        ['back:yes', `The suitcase is back where it came from, with somebody else's name on it. It's ten at night. They're good for another twenty-six hours. You could post them, or light a cigar with them. You've had one out on the table for some time, and there's a picture on it, which you'd never looked at. It's of a ship.\n\nThe light's still on in {butcher.name}'s, where there's nothing in the window but the tray.`],
        ['did:sold', `Your own people have got rid of theirs. Yours are still behind the coats. It's ten at night. They're good for another twenty-six hours. You could post them, or light a cigar with them. You've had one out on the table for some time, and there's a picture on it, which you'd never looked at. It's of a ship.\n\nThe light's still on in {butcher.name}'s, where there's nothing in the window but the tray.`],
        `You've told everybody else what to do with theirs. Yours are still behind the coats. It's ten at night. They're good for another twenty-six hours. You could post them, or light a cigar with them. You've had one out on the table for some time, and there's a picture on it, which you'd never looked at. It's of a ship.\n\nThe light's still on in {butcher.name}'s, where there's nothing in the window but the tray.`],
      answers: {
        eat: { say: `Wake {butcher} up. Six streets can have dinner.`, cost: 'meat', booked: 'beef, for six streets', hint: `A book through every door by breakfast. You'd be paying for the meat, and the Price Office can count.`, does: [(s) => { if (s.x.did === undefined) new Marks('did', 'ate').run(s); }, new Then('roast', [1, 1])], ends: `{butcher.first} comes down in {butcher.his} overcoat and thinks that it's a robbery. It takes you a minute to explain it. Then {butcher.he} rings a man at the slaughterhouse and gets him out of bed as well. All night there are boys on the stairs of six streets, putting shoe boxes down very quietly.` },
        give: { say: `Leave them on {clerk.first}'s step at the Price Office.`, if: 'clerk', hint: `Whoever finds that many gets {clerk.his} picture taken. Somebody might ask why it was that weekend.`, does: [(s) => { if (s.x.did === undefined) new Marks('did', 'gave').run(s); }, new Marks('found', 'yes'), new Bond('clerk', 'v2_stamps_found', 18), new Works('clerk', 'official'), new Then('monday', [1, 2])], ends: `It takes three trips. {clerk.first} comes in on Sunday to do the stove, and falls over the first of the suitcases. There isn't a drawer that size.` },
        burn: { say: `Put them in the stove.`, hint: `There'd be nothing for anybody to find. It's a good stove.`, does: [(s) => { if (s.x.did === undefined) new Marks('did', 'burnt').run(s); }, new Noise('rackets', -5), new Then('monday', [1, 2])], ends: `It takes until four in the morning. They don't burn all the way. They go up the chimney and come down again over six streets, brown at one side and black at the other, and on Sunday there are children in the gutter trying to find one with enough of the ship on it.` },
      },
    },

    // -------------------------------------------------------------- the one who rang somebody else
    church: {
      stamp: 'SUNDAY MORNING', art: 'church', mood: 'light', size: 0.5, with: ['butcher'], broken: 'blue', meets: ['rich', 'bride', 'groom'], title: 'They\'re singing very loudly',
      words: [['faith:yes', `There's something the matter with the singing. You've been coming here for years, and nobody has ever meant it. There's a man in the third row with his pullover on inside out. {butcher.name} is singing with both hands on the pew in front, and there are tears running into {butcher.his} collar.\n\n{butcher.first} moves up for you. "Didn't you hear?" {butcher.he} says. It turns out that {clerk.first} from window seven rang {butcher.him} on Friday about the weather, and {butcher.he} rang everybody. After midnight tonight there won't be any brown. The whole parish has been roasting since yesterday, and there isn't a brown stamp left in it but yours.\n\n"I thought you'd know," {butcher.he} says. "I thought you'd be the first." [rich? The only other person who isn't singing is {rich.name}, in the front row, who has a daughter to marry on Saturday week.|]`],
        `There's something the matter with the stairs. You've lived here for years, and nobody has ever sung on them. There's a smell of onions from the first floor to the roof. {butcher.name}, from the corner, is sitting on the bottom step with tears running into {butcher.his} collar, and sings you a bit of something.\n\n"Didn't you hear?" {butcher.he} says. It turns out that {clerk.first} from window seven rang {butcher.him} on Friday about the weather, and {butcher.he} rang everybody. After midnight tonight there won't be any brown. Six streets have been roasting since yesterday, and there isn't a brown stamp left in them but yours.\n\n"I thought you'd know," {butcher.he} says. "I thought you'd be the first." [rich? Across the street {rich.name}, who has a daughter to marry on Saturday week, is getting out of a car, and isn't singing either.|]`],
      answers: {
        sell: { say: `Have a word with {rich.name}.`, if: ['rich', 'bride', 'groom'], hint: `{rich.His} daughter {bride} is getting married on Saturday week, with four hundred guests. It'd be {rprice}.`, does: [new Earns('rprice', 1, 'something for a wedding'), new Name('cunning', 3), new Marks('did', 'sold'), new Deed('wedding', 7), new Then('monday', [1, 1])], ends: `You do it in a low voice. {rich.He} wants to know if there's anything wrong with them, and you say that you'd eat them yourself. {rich.He} counts out the money behind a hat. Somebody has started on another verse.` },
        open: { say: `"Could you open up again, {butcher}? For me?"`, hint: `{butcher.He} has been up for two nights, and remembers what became of the forty. It goes by how you ask.`, cost: 'meat', booked: 'beef, on a Sunday', goes: [
          { odds: by('presence', 0.35), does: [new Marks('did', 'ate'), new Esteem('butcher', 'v2_stamps_open', 8), new Then('roast')], ends: `{butcher.He} looks at you. "There's a side left," {butcher.he} says, "that I was keeping to look at." There are streets behind the tracks that nobody had thought of ringing. By ten o'clock you've got every boy in the parish running down them with a shoe box.` },
          { does: [new Marks('did', 'burnt'), (s) => pay(s.w, s.n('meat'), 'nothing left to buy'), new Then('monday', [1, 1])], ends: `"There's nothing to open," says {butcher}. "There's sawdust." {butcher.He} gives you your money back, and shows you the hooks. You'd never seen them empty. {butcher.He} lets you have a bone, for the dog.` },
        ] },
        sing: { say: `Sing.`, hint: `There are fourteen hours left, and {many} of them. It's a good tune.`, does: [new Marks('did', 'kept'), new Learns('you', 'presence', 0.4), new Then('monday', [1, 1])], ends: `You only know the first verse, and it turns out that so does everybody.` },
      },
    },

    // -------------------------------------------------------------- dinner
    roast: {
      stamp: 'SUNDAY, NOON', art: 'table', mood: 'warm', size: 0.8, with: ['butcher'], broken: 'blue', meets: ['old'], opens: [fed, new Marks('fed', 'yes')], title: 'Six streets',
      words: [['old', `By noon there isn't a kitchen in six streets that isn't roasting something. The windows have steamed up as far as the roofs, and there are children on the insides of them, drawing. Two families on a third floor who haven't spoken since a christening are sharing an oven. Nobody can find the big dish, because everybody has lent it to somebody. You can smell onions from the tram, and people who only wanted to change are getting off. {butcher.name} sold the last of it at six, and has sat down on the block, and is crying, and telling everybody how long to give it.\n\nThey've pulled you in at {old.name}'s. There's a rib of beef on the table, and nine neighbours with plates. {old} is {old.age}. {old.He} has stood up with the knife, and has stopped. There hasn't been a whole rib in this kitchen since before the Crash. "I've forgotten which way it goes," {old.he} says. Nobody helps. Then {old.his} hand does it, by itself, and the first slice falls over, and nobody in the room says a word for twenty minutes.\n\nThen {old.he} gets up again, with a glass. {old.He} would like to know whose health it is.`],
        `By noon there isn't a kitchen in six streets that isn't roasting something. The windows have steamed up as far as the roofs, and there are children on the insides of them, drawing. Two families on a third floor who haven't spoken since a christening are sharing an oven. Nobody can find the big dish, because everybody has lent it to somebody. You can smell onions from the tram, and people who only wanted to change are getting off.\n\nThey've pulled you in at {butcher.name}'s, over the shop. {butcher.He} sold the last of it at six, and has cried since, and there's a rib of beef in front of {butcher.him}. {butcher.He} has cut up ten thousand of them. {butcher.He} has the knife in {butcher.his} hand, and has forgotten how you do it when it's cooked. Nobody in the room says a word for twenty minutes.\n\nThen {butcher.he} gets up, with a glass, and would like to know whose health it is.`],
      answers: {
        mine: { say: `Let them look at you.`, hint: `Six streets would know by the pudding. So would anybody who came on Monday to ask.`, does: [new Block(10, 0), new Talk(5, 6), new Name('generosity', 10), new Heat(5), new Marks('toast', 'you'), new Then('monday', [1, 1])], ends: `They turn round one at a time, with their mouths full. Then somebody tells the stairs, and it goes down the stairs and along the street. You can hear your own name being said in kitchens, by people who are chewing.` },
        yours: { say: `[old? "Yours, {old}. Sit down, it's getting cold."|"Yours, {butcher}. Sit down, it's getting cold."]`, hint: `They'd wonder about it, and somebody would work it out in the end.`, does: [new Bond('old', 'v2_stamps_health', 14), new Bond('butcher', 'v2_stamps_health', 10), new Name('honour', 4), new Name('generosity', 5), new Marks('toast', 'nobody'), new Then('monday', [1, 1])], ends: [[['old', (s) => !!s.x.gone], `They drink it. {old} stands there and has it drunk to {old.him}, and doesn't know where to put the knife. Then {old.he} carves the whole of the rest of it, thin, without looking down once, and tells you about {gone}, who used to do the potatoes.`], ['old', `They drink it. {old} stands there and has it drunk to {old.him}, and doesn't know where to put the knife. Then {old.he} carves the whole of the rest of it, thin, without looking down once, and tells you what it was like when you could have it on a Tuesday.`], `They drink it. {butcher.first} stands there and has it drunk to {butcher.him}, and wipes {butcher.his} hands, though they're clean.`] },
        office: { say: `"The Price Office."`, hint: `It's true, in a way. It'd be all over the city by the evening.`, does: [new Marks('toast', 'office'), new Name('cunning', 6), new Talk(3, 2), new Then('monday', [1, 1])], ends: `There's a silence, and then they do it standing up. It gets out of the window. By three o'clock six streets have drunk the health of the Price Office, on the stairs, and on the roofs, and a man from the gas company has taken his hat off to it.` },
      },
    },

    // -------------------------------------------------------------- Monday
    careful: {
      stamp: 'MONDAY', art: 'door', mood: 'tense', size: 0.7, with: ['inspector'], title: 'Somebody very careful',
      brings: (c, x): Cast => (x.inspector !== undefined ? {} : { inspector: arrival(c, { role: 'official', ages: [31, 55] }) }),
      words: [
        [said('roast'), `The banks have a line outside, and there's brown paper blowing about in the road, and nobody's picking it up. [did:told? {one.name}, who knows a trick when {one.he} sees one, bought seven suitcases of it on Saturday, and is sitting on the pavement outside {one.his} club, on the seventh.|] At noon somebody knocks. It's {inspector.name}, of the Price Office, who has come on foot. {inspector.He} has a coat that was made for {inspector.him} before the war, and there's room in it now for somebody else.\n\n"This ward," {inspector.he} says, "has eaten a year's meat since Friday." {inspector.He} has it on a sheet. [toast:office? It has also drunk {inspector.his} health, which nobody has ever done, and {inspector.he} has had to look up whether it's allowed.|][toast:you? Everybody whom {inspector.he} has asked has said that they couldn't say, and looked at your windows.|] Order sixty-one was known to nine people. One of them rang somebody up on Friday, from the box on the corner, for two nickels. {inspector.He}'d like to know who. Your kitchen still smells, and {inspector.he} has lost {inspector.his} place on the sheet twice.`],
        [(s) => s.x.leak === 'yes', `The banks have a line outside, and there's brown paper blowing about in the road, and nobody's picking it up. [did:told? {one.name}, who knows a trick when {one.he} sees one, bought seven suitcases of it on Saturday, and is sitting on the pavement outside {one.his} club, on the seventh.|] At noon somebody knocks. It's {inspector.name}, of the Price Office, who has come on foot. {inspector.He} has a coat that was made for {inspector.him} before the war, and there's room in it now for somebody else.\n\n"On Saturday," {inspector.he} says, "a member of the public rang up to ask me about Monday." {inspector.He} has it written down, with the time. Order sixty-one was known to nine people. One of them must have told somebody, on Friday, from the box on the corner, for two nickels. The member of the public had been very polite about it, and had mentioned your name. You've got a pan on the stove, and {inspector.he} has lost {inspector.his} place twice.`],
        `The banks have a line outside, and there's brown paper blowing about in the road. {clerk.name}'s in the Herald, beside a hill of suitcases, looking at the wrong camera. At noon somebody knocks. It's {inspector.name}, of the Price Office, who has come on foot. {inspector.He} has a coat that was made for {inspector.him} before the war, and there's room in it now for somebody else.\n\n"It's a remarkable thing to find on a Sunday," {inspector.he} says. "They'd have been worth nothing on the Monday." Order sixty-one was known to nine people. One of them rang somebody up on Friday, from the box on the corner, for two nickels. One of the suitcases came from a shop in your street. {inspector.He}'d like to know who was rung, and who rang. You've got a pan on the stove, and {inspector.he} has lost {inspector.his} place twice.`],
      answers: {
        feed: { say: `[fed:yes? "There's some cold beef."|"There's soup. Sit down, you look terrible."]`, hint: `{inspector.He} hasn't had a thing off the ration since it began. You can tell. It'd go by how you put it down.`, goes: [
          { odds: (s) => by('presence', s.x.toast === 'office' ? 0.4 : s.x.toast === 'you' || s.x.paid === 'yes' ? 0.1 : 0.22)(s), does: [new Bond('inspector', 'v2_stamps_fed', 18), new Heat(-5), new Marks('dined', 'lunch'), onwards], ends: `{inspector.He} says that {inspector.he} couldn't. You put it down anyway, with a fork. {inspector.He} eats it with {inspector.his} eyes shut. Afterwards {inspector.he} takes out {inspector.his} own book, and tears off a stamp, a blue one, and puts it beside the plate. "It was the exchange," {inspector.he} says. "They get the weather wrong all the time." {inspector.He} folds up the sheet.` },
          { does: [new Heat(12), new Slight('inspector', 'v2_stamps_tried', 6), onwards], ends: `"No, thank you," {inspector.he} says, and {inspector.his} stomach says something else, for some time. The two of you wait until it's finished. {inspector.He} writes down that {inspector.he} was offered it. {inspector.He} spells everything right, but {inspector.his} hand isn't steady.` },
        ] },
        mine: { say: `"Nobody rang anybody. They were mine, and you can fine me."`, cost: 'fine', booked: 'a fine, from the Price Office', hint: `{inspector.He}'d have a name for the sheet, and it wouldn't be {clerk.first}'s.`, does: [new Heat(16), new Noise('rackets', 6), new Name('honour', 8), new Bond('clerk', 'v2_stamps_neck', 22), new Esteem('inspector', 'v2_stamps_owned', 10), new Marks('dined', 'receipt'), new Written(`{you.name} was fined by the Price Office for having had {many} ration stamps, and asked for a receipt.`, () => [], { weight: 2, public: true }), onwards], ends: `{inspector.He} looks at you, and at the pan. "That isn't what I asked," {inspector.he} says, and {inspector.he} writes it down as if it were. You ask for a receipt. {inspector.He} has a form for that.` },
        weather: { say: `"People ring me up about the weather. It's my knee."`, hint: `It'd have to be done with a straight face. If {inspector.he} doesn't like it, {inspector.he}'ll go back and ask the nine.`, goes: [
          { odds: (s) => by('cunning', s.x.order === 'yes' ? 0.05 : 0.25)(s), does: [new Name('cunning', 4), onwards], ends: `{inspector.He} asks which knee. {inspector.He} writes that down too. "And what's it going to do?" {inspector.he} says, at the door. You say that it'll be fine. All the way to the corner {inspector.he} walks like somebody who hasn't had any breakfast and wants to believe it.` },
          { does: [new Heat(6), new Works('clerk', 'idle'), new Wound('clerk', 'v2_stamps_sacked', 14), new Marks('sacked', 'yes'), onwards], ends: `[order:yes? "The girl at the exchange," {inspector.he} says, "remembers it as sixty-one."|"Funny," {inspector.he} says. "That's what {clerk.name} said, and {clerk.he}'s got two good knees."] There's nobody at window seven the next morning. {clerk.first} has been let go, without a stamp to {clerk.his} name, for having a cold in a call box.` },
        ] },
        clerk: { say: `"{clerk.name}. Window seven."`, if: 'clerk', hint: `It's two years, and {inspector.he}'d go away. You'd never hear about the weather again.`, does: [new Jailed('clerk', 2, 'telling somebody about Monday'), new Wound('clerk', 'v2_stamps_gave', 40), new Name('honour', -10), new Talk(0, -8), new Heat(-8), onwards], ends: `{inspector.He} doesn't write it down at once. "The one with the cold," {inspector.he} says. {inspector.He} looks as if {inspector.he}'d been hoping that you wouldn't. {clerk.first} pleads guilty, and asks the judge if somebody would mind shutting the window.` },
      },
    },
    blue: {
      stamp: 'MONDAY', art: 'street', mood: 'plain', size: 0.5, meets: ['one', 'two'], title: 'Everything brown is paper',
      words: `They've changed. The new ones are blue, with an aeroplane. There's a line outside the bank, and brown paper blowing about in the road, and a child has made a hat out of about a thousand dollars. [did:told? {one.name}, who knows a trick when {one.he} sees one, bought seven suitcases of them on Saturday, and is sitting on the pavement outside {one.his} club, on the seventh.|] [did:kept,burnt,sold? {one.name}, of {one.outfit}, has shut {one.his} door, and there's a sound of furniture.|] [two? {two.name} has {two.theirs} in the yard, and is feeding them to a horse.|] [did:kept? Yours are still behind the coats, {many} of them, and they've begun to smell of mothballs.|]\n\n{butcher.name} has had somebody in, first thing, with a tin. In the tin there are blue ones. They're very good. The ink's dry, so whoever printed them must have heard about it on Friday as well. {butcher.first} has been told to ask you if you'd like to be in on it, since you'll be short.`,
      answers: {
        in: { say: `Put {stake} into blue.`, cost: 'stake', booked: 'blue ones', hint: [[rings, `You'd have the only full wardrobe in the city, until the next Friday. {clerk} might ring you.`], `You'd have the only full wardrobe in the city, until the next Friday. Nobody has said that they'd ring you.`], does: [new Noise('rackets', 6), new Heat(6)], goes: [
          { when: rings, does: [new Earns('stake', 4, 'blue ones'), new Bond('clerk', 'v2_stamps_weather', 6), onwards], ends: `They go in behind the coats, and they go out again, for four times what you gave. On the fifth Friday the telephone rings at noon. "It's red in the morning," says {clerk.first}. "I mean on Monday." You've got nine books left, and you send them round to {clerk.his} mother.` },
          { odds: 0.5, does: [new Earns('stake', 3, 'blue ones'), new Name('cunning', 3), onwards], ends: `They go in behind the coats, and by the end of the month they've gone out again, for three times what you gave. You don't sleep on a Thursday. On a Friday you sit next to the telephone in your coat, and it's always somebody else.` },
          { does: [onwards], ends: `They go in behind the coats. On the fifth Monday you're in the road with half of them still upstairs, and a child goes by in a blue hat.` },
        ] },
        out: { say: `"Tell them that I've given it up."`, hint: `Somebody else would do it, and have the money.`, does: [new Noise('rackets', -6), new Heat(-4), new Name('honour', 3), new Esteem('butcher', 'v2_stamps_out', 6), onwards], ends: `You take the coats out, and the wardrobe turns out to have a back to it, with a mirror. {butcher.first} says that it must be nice to have the room.` },
        paper: { say: `"Has anybody got any brown ones left? I'll take those."`, hint: `They're worth nothing. You've had an idea about your front room.`, does: [new Marks('papered', 'yes'), new Talk(3, 1), new Written(`{you.name} had a room papered with brown ration stamps, and shows it to people.`, () => [], { weight: 1, public: true }), onwards], ends: `It takes two men a week. It's the most expensive wallpaper in New Harrow. There are ships from the floor to the ceiling, all going the same way, and people ask to be shown into it when there's somebody whom they owe money.` },
      },
    },

    // -------------------------------------------------------------- the ones who bought
    suitcase: {
      stamp: 'TUESDAY NIGHT', art: 'door', mood: 'dark', size: 0.8, with: ['friend'], broken: 'plates', title: '{friend} has brought the suitcase',
      words: `{friend.He} puts it down on your table, and moves the cups so that it'll fit. {friend.He}'s in {friend.his} good coat. {friend.He} doesn't open it. It has a label on it, with {friend.his} name, in ink.\n\n"I've been round to see them," {friend.he} says. "The one from the choir was very nice about it. The landlady hit me with a shoe." {friend.He} has given them back what {friend.he} could. {friend.He} isn't angry, {friend.he} says. People get caught out. Everybody was caught out, it's in the papers, it was the whole city.\n\n"I'd only like to know if you knew," says {friend}. "I said that you didn't. I've said it to everybody."`,
      answers: {
        knew: { say: `"I knew."`, hint: `{friend.He}'d be the only person who ever heard you say it.`, does: [new Wound('friend', 'v2_stamps_sold', 22), new Name('honour', 6), new Learns('you', 'presence', 0.5), new Marks('friendly', 'no'), onwards], ends: `"Since when?" {friend.he} says, and you say noon. {friend.He} nods. {friend.He} picks the suitcase up, and then puts it down again, since there's no reason to take it. At the door {friend.he} says, "Thank you for not making me ask twice," and goes down the stairs, and holds on to the rail.` },
        no: { say: `"How could I have known?"`, hint: `{friend.He} wants to believe it. {friend.He} has also spoken to {butcher}. It goes by your cunning.`, goes: [
          { odds: by('cunning', 0.2, 0.8), does: [new Bond('friend', 'v2_stamps_both', 8), new Name('honour', -6), new Marks('friendly', 'yes'), onwards], ends: `{friend.He} breathes out. "That's what I told them," {friend.he} says. Then {friend.he} looks round your kitchen, and asks if you're going to be all right, and tries to leave ten dollars under the sugar.` },
          { does: [new Wound('friend', 'v2_stamps_lied', 28), new Name('honour', -4), new Marks('friendly', 'no'), onwards], ends: `"No," says {friend}. "How could you?" {friend.He} turns the suitcase round, so that you can see the end of it. There's a tag there, in your writing, with the time that you'd told {friend.him} to come: Friday, ten o'clock. "You'd never been in a hurry before," {friend.he} says.` },
        ] },
        money: { say: `Put the {fprice} on the table, and say nothing.`, cost: 'fprice', booked: 'a suitcase, bought back', hint: `{friend.He}'d understand it. {friend.He} might rather have had the other thing.`, does: [new Bond('friend', 'v2_stamps_paid', 12), new Slight('friend', 'v2_stamps_sold', 10), new Marks('friendly', 'yes'), onwards], ends: `{friend.He} looks at it. "I see," {friend.he} says. {friend.He} counts it, all of it, which {friend.he} has never done in front of you, and takes out four dollars, for the eggs that {friend.he} had out of it, and leaves them by the cups.` },
      },
    },
    plates: {
      stamp: 'THE RECEPTION', art: 'table', mood: 'tense', size: 0.8, with: ['rich', 'bride'], broken: 'again', title: 'Four hundred covers',
      words: `You were sent an invitation. It has a gold edge, and somebody has written "Do come" on it by hand. They've put you at the top table, two along from the bride. [groom? {bride.first} has married {groom.name}, who keeps looking at the clock, because of the train.|]\n\nThere are four hundred plates, and every one has a silver cover on it. {rich.name} gets up and says a few words about friends. Then {rich.he} nods, and the waiters take the covers off, all together, as they do in hotels. On every plate there's one brown stamp.\n\nNobody laughs. There's a fork being put down, a long way off. {rich.first} is looking at you, and so are four hundred people with napkins in their collars, and {rich.he} asks you, very pleasantly, if you wouldn't like to begin.`,
      answers: {
        eat: { say: `Pick up your knife and fork, and eat it.`, hint: `You'd have to swallow it. It goes by how you do that.`, goes: [
          { odds: by('presence', 0.35), does: [new Name('cunning', 3), new Talk(6, 3), new Esteem('rich', 'v2_stamps_ate_it', 12), onwards], ends: `You cut it in four. You ask for the mustard, and after a while somebody passes it. You chew every piece, and you put your knife and fork together. "A little dry," you say. It's the bride who goes first, and then the whole of her side. {rich.first} doesn't laugh, but {rich.he} sends you a drink.` },
          { does: [new Shame('rich', 'v2_stamps_choked', 4), new Health('you', -4), new Talk(5, -6), new Learns('you', 'nerve', 0.6), onwards], ends: `It's the glue. You get it as far as the back of your throat, and there it opens out. It takes two waiters. When you can see again they've all started on the bread, and {rich.first} is asking the table if anybody would care for yours.` },
        ] },
        pay: { say: `Stand up. "Everybody get your coats."`, cost: 'supper', booked: 'supper for four hundred', hint: `There's a place by the river that would open for you. It isn't four hundred people's idea of a wedding.`, does: [new Bond('bride', 'v2_stamps_wedding', 16), new Bond('groom', 'v2_stamps_wedding', 10), new Esteem('rich', 'v2_stamps_supper', 14), new Talk(6, 10), new Name('generosity', 8), new Name('honour', 4), onwards], ends: `They come in cabs and on the tram, and in a coal truck with the bridesmaids on the back. It's fried fish, which has never been rationed, out of paper, for four hundred. {bride.first} has it down the front of her dress. At two in the morning {rich.name} is sitting on a crate, with vinegar on {rich.his} cuffs, telling somebody that it was {rich.his} idea.` },
        leave: { say: `Fold your napkin, and go home.`, hint: `It's a long room.`, does: [new Shame('you', 'v2_stamps_covers', 12, 'rich'), new Slight('rich', 'v2_stamps_covers_r', 8), new Talk(4, -8), onwards], ends: `You can hear your own shoes. At the door there's a boy with your hat, and there's a brown stamp in the band of it, and he's as red as a beetroot. Somebody must have told him to.` },
        threat: { say: `"Who'd like to explain to the Price Office where the first lot came from?"`, hint: `There isn't a person in the room who has kept to the ration. They'd be frightened, and they'd remember.`, does: [new Dread('rich', 'v2_stamps_threat', 16), new Wound('rich', 'v2_stamps_threat', 10), new Slight('bride', 'v2_stamps_threat', 12), new Name('menace', 5), new Talk(4, -10), onwards], ends: `You see them all think of their own iceboxes. There's a judge there, and he puts his cover back on. {rich.first} sits down. The band has been told to play when the beef comes, and after a time, since nobody has said anything different, it does.` },
      },
    },

    // -------------------------------------------------------------- the next time
    lean: {
      stamp: 'THE CORNER', art: 'street', mood: 'plain', size: 0.5, with: ['butcher'], broken: 'again', title: 'A sprig of parsley',
      words: `{butcher.name} has a clean tray in the window, with a sprig of parsley on it. It has been like that for three weeks. The Price Office went over its sheet, and found that six streets had eaten a year's beef in a day, and decided that they needn't have any more until they'd finished it. Everybody has a book full of blue ones, and there's nothing to spend them on.\n\nNobody has said a word to you. They only stop talking when you go by. [old? {old} has been in twice, to ask if you've got another wardrobe.|Somebody has been in to ask if you've got another wardrobe.] "They were all right before," says {butcher.first}. {butcher.He}'s sharpening a knife that doesn't need it. "They'd forgotten what it tasted like."`,
      answers: {
        night: { say: `Get them some, by night, from a farmer who can't count.`, cost: 'meat', booked: 'beef, under cabbages', hint: `It'd be every week, until the Office forgave them. There's a name for that kind of beef, and a sentence.`, does: [new Block(8, 0), new Heat(12), new Noise('rackets', 10), onwards], ends: `It comes in on a Wednesday, under cabbages, and {butcher.first} weighs it in the cold room with the light off. After a month there are people from the next ward in the line. Somebody has started to call it yours: your line, your Wednesday, your beef. There are two people across the road in a parked car, and they don't live in any of the six streets.` },
        ask: { say: `Go to the Price Office, and ask them to add it up again.`, hint: `They'd want to know what it had to do with you. It goes by your presence, and by how you left {inspector.name}.`, if: 'inspector', goes: [
          { odds: (s) => by('presence', s.x.dined !== undefined ? 0.4 : 0.08)(s), does: [new Block(6, 0), new Esteem('inspector', 'v2_stamps_added', 8), onwards], ends: `You wait for three hours, on a bench, between a widow and a man with a goose. {inspector.first} gets the sheet out, and goes down it with a pencil. It's only seven months' beef, {inspector.he} finds, if you take away the bones. {inspector.He} hadn't been told that there were bones. On the Thursday there are two chops on the tray, on the parsley.` },
          { does: [new Heat(8), new Block(-4, 0), onwards], ends: `You wait for three hours, on a bench, between a widow and a man with a goose. {inspector.first} looks for the form. "On behalf of whom?" {inspector.he} says, and writes down your name, and the names of six streets beside it, which {inspector.he} hadn't had before. It's ten weeks. It was going to be eight.` },
        ] },
        wait: { say: `Let them wait. They've had their dinner.`, hint: `It'd be ten weeks. They wouldn't hold it against you, or not all of them.`, does: [new Block(-12, 0), new Name('generosity', -4), onwards], ends: `It's ten weeks. Towards the end of them one or two people say good morning. When there's beef again it's two chops to a family, and there's a line for it round two corners, and everybody in it can tell you what it was like on that Sunday. They can tell you about the ten weeks as well.` },
      },
    },

    // -------------------------------------------------------------- the next time
    again: {
      stamp: 'TEN PAST FOUR', art: 'telephone', mood: 'dark', size: 0.95, with: ['doomed'], meets: ['doomed', 'one', 'two', 'game'], title: [['voice:clerk', 'The weather, again'], ['voice:inspector', 'Nobody has asked for any yellow'], ['voice:butcher', 'Four sacks of sawdust'], 'Somebody in a call box'],
      brings: ({ w }, x): Cast => (x.friendly === 'no' && free(w, P(w, Number(x.friend))) ? { doomed: x.friend } : {}),
      opens: [new Marks('voice', (s) => (rings(s) ? 'clerk' : s.x.dined !== undefined && free(s.w, s.p('inspector')) ? 'inspector' : free(s.w, s.p('butcher')) ? 'butcher' : 'nobody'))],
      words: [
        ['voice:clerk', `It's a call box, and somebody with a cold. "It's about the weather," says {clerk.name}. [found:yes? {clerk.He} has an office of {clerk.his} own now, and still goes out to the box.|They've put {clerk.him} on supplies now, for the police.] "You'll have heard that it's going to be yellow on Monday. Everybody has. It isn't. It's staying blue. They only let it out, to see who'd come into the street with a suitcase." There's a noise like somebody looking for another nickel. "And I've had to sign for twelve stretchers."${GAME}`],
        ['voice:inspector', `It's a call box. Whoever it is puts the nickel in very exactly. "You may remember me," says {inspector.name}. [dined:lunch? "I had some of your lunch."|"I wrote you a receipt."] {inspector.He} says that {inspector.he} has never done this, and that {inspector.he} isn't doing it now. "It's being said that the stamps will be yellow on Monday," {inspector.he} says. "I'm responsible for the colour, and nobody has asked me for any yellow. The police have asked me for twelve stretchers."${GAME}`],
        ['voice:butcher', `It's {butcher.name}, from the shop, with the door shut. They're all saying that it's going to be yellow on Monday, {butcher.he} says, and {butcher.he} has just been sent the new card for the window, and it's blue. "Somebody's letting it out on purpose." And there's been a policeman in, for sawdust, which they've never bought before. "Four sacks, for tomorrow morning. I asked was it a circus, and he said no, it was twelve stretchers and a floor."${GAME}`],
        `There's a voice that you don't know, in a call box, and it won't say who it is. "It isn't going to be yellow on Monday," it says. "They only let it out, to see who'd come into the street with a suitcase. They've signed for twelve stretchers."${GAME}`,
      ],
      answers: {
        tell: { say: `Ring every family in the city. "It's staying blue."`, if: 'one', hint: [[said('saturday:all'), `They've had one call like this from you. It cost them nothing to believe it, and a good deal not to.`], [(s) => soldFriend(s) || soldRich(s) || was(s, 'saturday:own'), `They've all heard what was sold on a certain Friday, and who knew.`], [said('roast'), `They've heard of you. You're the one who gave the beef away.`], `It's what anybody would say who wanted to buy. They'd have your word for it.`], goes: [
          { when: (s) => believed(s) && was(s, 'saturday:all'), does: [new Bond(bosses, 'v2_stamps_table', 18), new Owes('one', 'v2_stamps_table', 16), new Bond('doomed', 'v2_stamps_table', 20), new Talk(8, 16), new Name('honour', 5)], ends: `It takes fifty minutes. [two? {two.name} says "Yes" before you've finished.|Nobody asks you why.] {one.name}, who was born yesterday, and bought seven suitcases, sends a car for {one.his} own and another for everybody else's. At nine o'clock they go in with axes. There are fourteen hands of cards on the table, face down, and a pot of coffee, and it's hot. There isn't a stamp in the room.\n\nThe stretchers go back. Somebody has to sign for them again.` },
          { when: believed, does: [new Bond(bosses, 'v2_stamps_table', 14), new Bond('doomed', 'v2_stamps_table', 18), new Talk(8, 12), new Name('honour', 4)], ends: `"Is this the one with the beef?" says {one.name}, away from the telephone. Somebody says that it is. "Then get them out," {one.he} says. It takes them until ten to nine. {doomed} goes back up for {doomed.his} hat, and comes down with a suitcase in each hand. When the axes go in there's a pot of coffee on the table, and it's hot. On the Monday the stamps are blue, and there's a ham on your step, and another, and by the evening you can't open the door.` },
          { when: 'friendly:no', does: [new Dies('doomed', 'shot', undefined, { reason: 'a raid on a card game' }), new Talk(2, -4)], ends: `They're very civil about it. "That's what I'd say as well," says {one.name}, "if I was buying." So you ring the back room yourself, and ask for {doomed}, and {doomed.he} comes to the telephone. "Do you know that?" {doomed.he} says. "Or is it like the other time?" You say that you know. "You'd say that, though," {doomed.he} says, quite kindly. "I'm winning."\n\nThey go in at nine, with axes. On the Monday the stamps are blue.` },
          { does: [new Dies('doomed', 'shot', undefined, { reason: 'a raid on a card game' }), new Talk(2, -4)], ends: `"Thank you for letting us know," says {one.name}, and you hear {one.him} tell the room, and you hear the room. They think that you want to buy. At nine o'clock they go in with axes. {doomed.name} had two pairs, and was reaching for {doomed.his} glass.\n\nEleven of the stretchers go back. There's a line outside the shop on Monday, and everybody in it has a blue one.` },
        ] },
        go: { say: `Go there, and turn the table over.`, hint: `They'd have to believe that. It goes by your nerve, and you'd want to be on the pavement by nine.`, goes: [
          { odds: by('nerve', 0.35), does: [new Bond('doomed', 'v2_stamps_table', 26), new Talk(8, 10), new Name('honour', 5), new Name('menace', 3), new Health('you', -6)], ends: `There are stamps on the ceiling. Somebody hits you with a chair, and you go on saying "Nine o'clock". It's {doomed} who gets up first. "I'd like to see what happens," {doomed.he} says, and holds the door. They're all across the street in a doorway, up to their knees in suitcases, telling you what they're going to do to you, when the truck draws up and the axes get out.\n\nNobody finishes the sentence.` },
          { does: [new Bond('doomed', 'v2_stamps_table', 26), new Talk(8, 10), new Name('honour', 6), new Health('you', -32), new Heat(18)], ends: `You get them out. It takes too long, because they won't leave the suitcases. You're the last on the stairs, with your arms spread out, like somebody bringing in geese, when the door goes behind you. They tell you afterwards that it was only two bullets. {doomed} comes to see you on the ward with a bag of oranges, and can't look at the tubes. They'd only needed the one stretcher, {doomed.he} says.` },
        ] },
        own: { say: `Get your own people out, and leave the rest of them to it.`, hint: `The others would remember who had gone home early.`, does: [new Dies('doomed', 'shot', undefined, { reason: 'a raid on a card game' }), new Wound('one', 'v2_stamps_early', 14), new Slight('two', 'v2_stamps_early', 12), new Talk(4, -18), new Bond((s) => crew(s.w, s.you).slice(0, 8), 'v2_stamps_out_early', 12)], ends: [['friendly:no', `By half past eight all of yours have been taken ill. You'd sent for {doomed} as well. {doomed.He} sent back to say that {doomed.he}'d heard that one before. At nine they go in with axes. There are four empty chairs in the photograph, pushed in very neatly.`], `By half past eight all of yours have been taken ill, and have gone home, and taken their suitcases. {doomed.name} deals the next hand to the empty chairs, for a joke. At nine they go in with axes. The chairs are in the photograph, pushed in very neatly. People have had it enlarged.`] },
        quiet: { say: `"Thank you. I hope that it keeps off."`, hint: `Nobody would ever know that you'd been told, apart from whoever told you.`, does: [new Dies('doomed', 'shot', undefined, { reason: 'a raid on a card game' }), new Wound((s) => [s.p(String(s.x.voice))], 'v2_stamps_silent', 12), new Learns('you', 'discretion', 1), new Name('honour', -8)], ends: [['voice:clerk', `You have your dinner. At nine o'clock you're listening to the wireless, and it's dance music, and you turn it up a bit. {doomed.name} is in the late edition, just above the weather. Just before midnight the telephone rings. There's nobody there, only a call box, and somebody with a cold.`], `You have your dinner. At nine o'clock you're listening to the wireless, and it's dance music, and you turn it up a bit. {doomed.name} is in the late edition, just above the weather. On the Monday the stamps are blue.`] },
      },
    },
  },
  memories: {
    v2_stamps_forty: '{who} walked back with forty ration stamps in {yr}, and knocked on the glass until {you} came.',
    v2_stamps_envelope: '{who} brought {you} back forty stamps in {yr}, and an envelope with them.',
    v2_stamps_kept: '{you} was forty stamps short in {yr}, and has always thought that {who} could count.',
    v2_stamps_weather: '{you} rang {who} up in {yr} about the weather, from a box, with a cold.',
    v2_stamps_none: '{who} told {you} in {yr} that there were no stamps left, and {you} had seen the wardrobe.',
    v2_stamps_warned: '{who} told {you} on a Friday in {yr} what everybody else heard on the Monday.',
    v2_stamps_late: '{who} rang {you} up in {yr}, and {you} bought forty hams.',
    v2_stamps_sold: '{who} sold {you} a suitcase in {yr}, and knew.',
    v2_stamps_back: '{who} wanted a suitcase back in {yr}, and {you} never asked why.',
    v2_stamps_own: '{who} had {you} sell everything on a Saturday in {yr}, and on the Monday it was paper.',
    v2_stamps_unloaded: '{who}\'s people sold {you} seven suitcases on a Saturday in {yr}. They all knew.',
    v2_stamps_sugar: '{who} had {you} be an old lady on the telephone for fifty minutes in {yr}.',
    v2_stamps_found: '{you} fell over some suitcases in {yr}, and has an office now, and knows whose they were.',
    v2_stamps_open: '{who} had {you} open the shop on a Sunday in {yr}, for some streets that nobody had thought of.',
    v2_stamps_ate: 'In {yr} there was a book of stamps in a shoe box at {your} door, good until Sunday, and it was {who} who had put it there.',
    v2_stamps_health: '{who} had a whole kitchen drink {your} health in {yr}, over a rib of beef.',
    v2_stamps_fed: '{who} gave {you} {your} lunch in {yr}. {you} hadn\'t eaten since the war began.',
    v2_stamps_tried: '{who} offered {you} a plate of something in {yr}, and {you} wrote it down.',
    v2_stamps_neck: '{who} told the Price Office in {yr} that nobody had rung anybody. It had been {you}.',
    v2_stamps_owned: '{who} asked {you} for a receipt for a fine in {yr}.',
    v2_stamps_sacked: '{you} rang {who} up about the weather in {yr}, and lost window seven for it.',
    v2_stamps_gave: '{who} gave {you} to the Price Office in {yr}, for a telephone call.',
    v2_stamps_out: '{who} was offered blue ones in {yr}, and had given it up.',
    v2_stamps_both: '{who} and {you} were both caught out by the same Monday in {yr}. That\'s how {you} tells it.',
    v2_stamps_lied: '{you} asked {who} one question in {yr}, about a suitcase, and already had the answer.',
    v2_stamps_paid: '{who} put the price of a suitcase on the table in {yr}, and didn\'t say anything.',
    v2_stamps_ate_it: '{who} ate a ration stamp at {your} table in {yr}, with mustard.',
    v2_stamps_choked: '{you} served {who} a ration stamp in {yr}, and it went down the wrong way.',
    v2_stamps_wedding: '{who} bought fried fish for four hundred on the night that {you} got married, in {yr}.',
    v2_stamps_supper: '{who} got four hundred people their supper in {yr}, when {you} had only given them paper.',
    v2_stamps_covers: '{who} had the covers taken off in {yr}, and {you} walked the length of the room.',
    v2_stamps_covers_r: '{who} sold {you} the beef for a wedding in {yr}. It was paper by the Monday.',
    v2_stamps_threat: '{who} mentioned the Price Office at a wedding in {yr}, with four hundred people listening.',
    v2_stamps_silent: '{you} rang {who} up in {yr} about twelve stretchers, and read about it in the late edition.',
    v2_stamps_added: '{who} waited three hours on a bench in {yr} to have the bones taken off a sheet.',
    v2_stamps_table: '{who} told {you} to get up from a card table in {yr}, and at nine o\'clock there were axes.',
    v2_stamps_early: '{who}\'s people were all taken ill in {yr}, half an hour before the axes.',
    v2_stamps_out_early: '{who} had {you} home by half past eight on a Thursday in {yr}.',
  },
  after: (s) => (was(s, 'roast') ? 'There was a Sunday in the war when six streets had roast beef, all at once, and {you} could say how.'
    : was(s, 'saturday:all') ? 'On a Friday in the war {you} heard what everybody else would hear on the Monday, and rang every family in the city, and told them.'
      : was(s, 'plates') ? '{you} was once at a wedding where four hundred plates were uncovered, and there was a ration stamp on every one.'
        : was(s, 'blue:paper') ? '{you} had a room in New Harrow papered with ration stamps, all ships, all going the same way.' : undefined),
});
