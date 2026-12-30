// Flour. Somebody has been carrying the police's own heroin out of the police's own store, and leaving flour. The one who has found it out is a
// child from the player's own steps, who used to keep insects in jars, and is a police officer now, and can't tell the police. So it's
// brought to the player. If he has kept out of powder it's brought at night, in a raincoat. If he hasn't, half of it went across his own
// corners, and it's brought to the front door. Three papers on a kitchen table say who it was, and it's always somebody who has a real
// chair in this city.
//
// What stays in the cast: `gift` (what he gave on the first day: laugh, shoes, door, ticket), `way` (night, beetles), `how` (chief, paper,
// deal, or open while nobody has been told), `leak` `asked` `named` (who has heard what), `guard` (how well the cop is looked after),
// `weak` (a case without a witness), `fate` (safe, dead, gone).
import { Bond, Dread, Esteem, Gain, Heat, HoodHeat, Learns, Marker, Name, OutfitHeat, Owes, Rises, Secret, Slight, Standing, Works, Wound, Written, Health, type Does } from '../../../cards/results';
import '../../../cards/family/card';
import type { Stage } from '../../../cards/stage';
import { isA } from '../../../data/rackets';
import type { Cast } from '../../../director';
import { Close, RING } from '../../../directors/close';
import { Later, NotePart, PersonPart } from '../../../directors/parts';
import { jail } from '../../../prison';
import { holderOf, seatOfPerson, seatsOf, vacate } from '../../../seats';
import type { Person, SeatKind, World } from '../../../types';
import { age, gainTrait, has, isAlive, kinWord } from '../../../world';
import { free, me, mine, venuesOf, type Ctx } from '../../kit';
import { by, DeadPart, stranger, sum } from '../cast';
import { Deed, Marks, Story, Then } from '../kit';
import { Dies, Earns, Forgotten, Talk } from '../results';

const POLICE = ['patrolman', 'sergeant', 'detective', 'captain', 'policeman'];
const NUMBERS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen'];
/** Does his own outfit sell it? */
const deals = (w: World) => { const o = mine(w); return !!o && (!!o.narcotics || venuesOf(w, o).some((v) => isA(v.racket, 'drugs'))); };
const honest = (p: Person | undefined) => !!p && has(p, 'honest') && !has(p, 'crooked');

// ---------------------------------------------------------------- the three who have a key

type Key = 'det' | 'vice' | 'prec';
/** Who sits in the chairs today, and which of them it was. One of the other two is cutting the cake in the photograph, and one's asleep. */
function chairs(c: Ctx, x: Cast): Cast {
  if (x.thief !== undefined) return {};
  const { w, rng } = c, taken = new Set(Object.values(x).map(Number)), sits = (kind: SeatKind) => seatsOf(w).filter((s) => s.kind === kind).map((s) => holderOf(w, s)).filter((p): p is Person => free(w, p) && p.id !== me(w).id && stranger(w, p) && !kinWord(w, me(w), p) && !taken.has(p.id));
  // no two of them of one name, where there's the choice: it reads as a slip
  const [chief] = sits('commissioner'), apart = (ps: Person[], ...not: (Person | undefined)[]) => { const x = ps.filter((p) => not.every((o) => o?.last !== p.last)); return x.length ? x : ps; };
  const [det] = apart(sits('detectives'), chief), [vice] = apart(sits('vice'), chief, det), here = apart(sits('captain'), chief, det, vice), prec = here.length ? rng.weighted(here, (p) => (honest(p) ? 1 : 6)) : undefined;
  if (!det || !vice || !prec) return {};
  const three: [Key, Person][] = [['det', det], ['vice', vice], ['prec', prec]], [who, thief] = rng.weighted(three, ([, p]) => (honest(p) ? 1 : 5)) ?? three[0], rest = rng.shuffle(three.filter(([k]) => k !== who));
  return { det: det.id, vice: vice.id, prec: prec.id, who, desk: deskOf(w, who, prec.id), thief: thief.id, knife: rest[0][1].id, asleep: rest[1][1].id, ...(chief ? { chief: chief.id } : {}) };
}
const nth = (w: World, id: unknown) => /\d+\w+/.exec(seatOfPerson(w, Number(id))?.title ?? '')?.[0] ?? 'next';
/** The thief's chair, in words. Settled with the chairs: an arrest says it in chapters whose own words don't. */
const deskOf = (w: World, who: unknown, prec: unknown) => (who === 'det' ? 'the chief of detectives' : who === 'vice' ? 'the head of the Morals squad' : `the captain of the ${nth(w, prec)} precinct`);

// ---------------------------------------------------------------- how much danger there is, and what comes of it

/** Everything here is something that the player did, and that somebody told him the price of. No dice are thrown for a life. */
const danger = (s: Stage) => (s.x.leak === 'yes' ? 2 : 0) + (s.x.asked === 'yes' ? 1 : 0) + (s.x.named === 'yes' ? 1 : 0) + (s.x.how === 'paper' ? 1 : 0) - Number(s.x.guard ?? 0);
const outcome = (s: Stage) => (s.x.how === 'paper' ? 'plant' : s.x.how === 'deal' ? 'pension' : s.x.how === 'chief' ? (honest(s.p('chief')) ? 'thanks' : 'pension') : 'up');
const arrest = (s: Stage) => {
  const p = s.p('thief'); if (!isAlive(p) || p.inside) return;
  p.traits = p.traits.filter((t) => t !== 'honest'); if (!has(p, 'crooked')) p.traits.push('crooked'); if (!has(p, 'excop')) gainTrait(s.w, p, 'excop', 'until they found the sacks');
  const seat = seatOfPerson(s.w, p.id); if (seat) vacate(s.c, seat, 'jailed');
  p.role = 'retired'; p.away = undefined; new Wound('thief', 'v2_flour_found', 24).run(s); jail(s.c, p, s.x.weak === 'yes' ? 4 : 16, 'robbing the police store');
  new Written('The police arrested {thief.name}, {desk}, for robbing the police. They found it in the garage, in sacks marked FLOUR.', 'thief', { weight: 3, public: true }).run(s);
};
const leaves = (how: string) => (s: Stage) => { const p = s.p('thief'), seat = p && seatOfPerson(s.w, p.id); if (seat) vacate(s.c, seat, how); if (isAlive(p)) p.role = 'retired'; };
/** Out of the city, where nobody asks. */
const out = (s: Stage) => { const p = s.p('cop'); if (isAlive(p)) { p.role = 'shopkeeper'; p.away = { since: s.w.day, until: s.w.day + 2600, why: 'growing tomatoes', where: 'a quarter of an acre upstate' }; } };
const leak = new Marks('leak', 'yes'), asked = new Marks('asked', 'yes'), told = (how: string) => new Marks('how', how), guard = (n: number) => new Marks('guard', (s) => String(Number(s.x.guard ?? 0) + n));
/** For whoever has an outfit over him that would mind. */
const boss = (s: Stage) => { const o = mine(s.w), b = o?.boss === undefined ? undefined : s.w.people[o.boss]; return b && b.id !== s.you.id ? [b] : []; };
const right: Does[] = [new Learns('you', 'cunning', 1), new Esteem('cop', 'v2_flour_read', 8), new Then('up', [1, 3])];
const wrong: Does[] = [leak, new Then('up', [3, 6])];
const pick = (key: Key, words: string) => ({
  say: words, hint: `{cop.He}'ll believe you. {cop.He}'ll act on it.`,
  goes: [
    { when: `who:${key}`, does: right, ends: `"That's what I got," says {cop}. "I wanted somebody else to say it." {cop.He} puts the photograph face down, and has a biscuit, and then asks you who on earth there is to tell.` },
    { does: wrong, ends: `"You're sure?" says {cop}. You were quite sure. So in the morning {cop} takes it to the one person in the building who has always been kind to {cop.him}. That's {thief.name}, who shuts the door, pours two coffees, and asks who else knows.` },
  ],
});

export const FLOUR = new Story('v2_flour', {
  name: 'Flour', about: 'Somebody has been carrying the police\'s own heroin out of the police\'s own store, and leaving flour.',
  years: [1970, 1977], rests: 70, first: 'cadet',
  cast: {
    cop: new PersonPart({ life: false, age: [20, 30], also: (p, { w }) => p.role !== 'priest' && stranger(w, p) && !kinWord(w, me(w), p) && age(w, p) < age(w, me(w)) + 7 }),
    ghost: new DeadPart((p, { w }) => POLICE.includes(p.role) && w.day - p.died! > 365 && w.day - p.died! < 11 * 365 && age(w, p) < 85, { better: (p, { w }) => 12 * 365 - (w.day - p.died!) }),
  },
  later: {
    thief: new Later(), det: new Later(), vice: new Later(), prec: new Later(), knife: new Later(), asleep: new Later(), chief: new Later(),
    baker: new PersonPart({ life: false, roles: ['baker'], age: [25, 80], optional: true, also: (p, { w }) => !kinWord(w, me(w), p) && p.last !== me(w).last }),
    press: new PersonPart({ life: false, roles: ['reporter', 'editor'], age: [22, 74], optional: true, also: (p, { w }) => !kinWord(w, me(w), p) && p.last !== me(w).last }),
    kin: new Close([RING.parents, RING.siblings, RING.mate, RING.uncles, RING.cousins, RING.children], { to: 'cop', never: [], also: (p, { w }) => free(w, p) }),
    shoes: sum(25), lunch: sum(90), fee: sum(900),
    knew: new NotePart(({ w }, so) => (age(w, me(w)) - age(w, w.people[Number(so.cop)]) >= 9 ? 'small' : 'same')),
    leads: new NotePart(({ w }) => (mine(w)?.boss === me(w).id ? 'yes' : 'no')),
    gone: new NotePart(({ w }, so) => NUMBERS[Math.min(15, Math.max(2, Math.floor((w.day - (w.people[Number(so.ghost)]?.died ?? 0)) / 365)))]),
    nth: new NotePart(({ w }, so) => nth(w, so.prec)),
    desk: new NotePart(({ w }, so) => deskOf(w, so.who, so.prec)),
    straight: new NotePart(({ w }, so) => { const p = w.people[Number(so.chief ?? -1)]; return !p ? 'none' : honest(p) ? 'yes' : 'no'; }),
  },
  doors: {
    flour: (s) => (deals(s.w) ? 'beetles' : 'raincoat'),
    careful: (s) => (s.x.guard !== undefined ? outcome(s) : 'week'),
    after: (s) => (danger(s) > 0 ? 'locker' : outcome(s)),
    stood: (s) => (danger(s) > 1 ? 'river' : outcome(s)),
    outcome,
    later: (s) => (!free(s.w, s.p('cop')) ? '' : mine(s.w) ? 'list' : 'key'),
  },
  deeds: {
    justice: (s) => { new Dies('thief', 'murder', 'you', { place: 'the river' }).run(s); },
  },
  chapters: {
    cadet: {
      stamp: 'SEVEN IN THE MORNING', art: 'street', mood: 'light', size: 0.3, with: ['cop'],
      title: 'The whole street came out',
      words: `{cop.name} came down the steps this morning in a police uniform, and the whole street was there to see it. Somebody had brought chairs. [knew:small? You remember {cop.him} on those same steps with a row of jam jars, charging a penny to look at an ant.|You sat on those same steps with {cop.him} once, when {cop.he} had a row of jam jars, and charged a penny to look at an ant.]\n\nThe cap's a size too big, and has newspaper in it. A man on the fire escape is whistling a march. Three people have asked {cop} the time, and one has asked {cop.him} to arrest the landlord. Now {cop.he} has stopped in front of you, with {cop.his} ears very red.`,
      answers: {
        laugh: { say: `Salute.`, hint: `Everybody else has. The street doesn't often get a morning like it.`, does: [new Marks('gift', 'laugh'), new Then('flour', [730, 1100])], ends: `You do it with the wrong hand. {cop} salutes back with the right one, and gets on the bus. The bus comes past you again with {cop.him} standing up in it, holding on to the cap.` },
        shoes: { say: `Buy {cop.him} a decent pair of shoes.`, cost: 'shoes', booked: 'a pair of shoes, for the police', hint: `The police give them a pair. Whoever chose it has a car.`, does: [new Marks('gift', 'shoes'), new Bond('cop', 'v2_flour_shoes', 12), new Then('flour', [730, 1100])], ends: `Black, with a double sole, from a shop that measures both feet. {cop} says that {cop.he} isn't supposed to take anything from anybody. "It isn't anybody," you say. "It's me." Two days later {cop.he} comes back to ask what they cost, because {cop.he} has to declare them.` },
        door: { say: `"You know where I am."`, hint: `{cop.He} might take it one way, or the other.`, does: [new Marks('gift', 'door'), new Esteem('cop', 'v2_flour_address', 8), new Then('flour', [730, 1100])], ends: `"Is that an offer or a warning?" says {cop}. You say that it's an address. {cop.He} gets out the new notebook and writes it down, with the number of the door. It's the first thing in there.` },
        ticket: { say: `"There's a parking ticket that you could see to."`, hint: `{cop.He}'d do it. It's {cop.his} first day, and it's you asking.`, does: [new Marks('gift', 'ticket'), new Slight('cop', 'v2_flour_ticket', 8), new Then('flour', [730, 1100])], ends: `{cop.He} takes it, and folds it up very small. On Friday you hear that it has been dealt with. After that, when {cop} sees you coming, {cop.he} crosses the road, at the lights, and only when they're green.` },
      },
    },

    // -------------------------------------------------------------- how it comes to him
    raincoat: {
      stamp: 'ONE IN THE MORNING', art: 'door', mood: 'tense', size: 0.6, with: ['cop', 'thief'], brings: (c, x) => ({ ...chairs(c, x), way: 'night' }), meets: ['baker', 'press'],
      title: 'Flour on the cuff',
      words: `It's been two years and more since the steps. {cop.name} has come up the back way in a raincoat, and it isn't raining. [gift:shoes? {cop.He}'s still got the shoes on.|][gift:ticket? {cop.He} tells you straight away that {cop.he} has tried everybody else.|] For a year {cop.he}'s been in the basement at police headquarters, looking after the property store, which is mostly bicycles.\n\n{cop.He} puts a jam jar on your kitchen table, with four beetles in it. "They were on the heroin," {cop.he} says. "The big load, the one that they all had their picture taken with. But they don't eat that. Nothing does." {cop.He} turns back {cop.his} sleeve, and the cuff's white. "They eat flour. Somebody's been carrying it out by the sack and leaving flour. It's good flour."`,
      answers: {
        sit: { say: `"Sit down. Who signs for it?"`, hint: `{cop.He}'d have to bring you the papers, out of a police building, under a raincoat.`, does: [new Marks('jar', 'yes'), new Then('table', [2, 4])], ends: `{cop.He} has two cups of coffee, and doesn't take the raincoat off. "I could bring you the book," {cop.he} says. "Nobody looks at the book. I think that's what it's for." {cop.He} leaves you the beetles.` },
        why: { say: `"Why have you brought it to me?"`, hint: `You might not care for the answer.`, does: [new Learns('cop', 'nerve', 1), new Then('table', [2, 4])], ends: [
          ['gift:shoes', `"You gave me something once," says {cop}, "and I keep waiting for you to ask for it back." {cop.He} looks down at the shoes. "Two years. Everybody down there has asked me for something, and I only gave them good morning." {cop.He}'ll bring the papers on Thursday.`],
          ['gift:door', `{cop.He} gets out a notebook, a very old one, and shows you the first page. There's your address, with the number of the door. "I've been a police{cop.man} for two years," {cop.he} says, "and that's the only one in here that isn't a suspect." {cop.He}'ll bring the papers on Thursday.`],
          ['gift:ticket', `"Everybody down there wants a thing done every week," says {cop}. "You only ever asked me once." {cop.He} has still got the ticket, it turns out. {cop.He} paid it. {cop.He}'ll bring the papers on Thursday.`],
          `"Because who'd ever think of looking here?" says {cop}. {cop.He} has gone red to the ears, and for a moment there ought to be newspaper in {cop.his} cap. {cop.He}'ll bring the papers on Thursday.`,
        ] },
        no: { say: `"Go home. You never saw any beetles."`, hint: `{cop.He} won't sleep. {cop.He}'ll tell somebody in the end, and you can guess where {cop.he}'d find them.`, does: [new Slight('cop', 'v2_flour_no', 12), leak, told('open'), new Marks('refused', 'yes'), new Then('locker', [6, 12])], ends: `{cop} picks up the jar, and thanks you for the coffee, though you hadn't offered any. On the stairs {cop.he} stops to do up a shoelace, and it takes {cop.him} a very long time.` },
      },
    },
    beetles: {
      stamp: 'BREAKFAST', art: 'paper', mood: 'tense', size: 0.6, with: ['cop', 'thief'], brings: (c, x) => ({ ...chairs(c, x), way: 'beetles' }), meets: ['baker', 'press'],
      title: 'There\'s a beetle in the Herald',
      words: `It's been two years and more since the morning with the chairs. This morning there's a beetle on page one of the Herald, four inches long, with its legs out. The biggest load of heroin that this city ever took off anybody has been locked up in the police store for years, and the beetles found out before the police did. They were found eating it, and beetles don't eat that. It's flour.\n\nBy noon everybody has worked out where the rest went. [leads:yes? A good half of it was sold by your own people, on your own corners.|A good half of it was sold by {you.outfit}, and you know which corners.] At four {cop.name} rings your front bell, in uniform, in daylight, with the whole street looking. {cop.He} works in that store. It was {cop.his} beetle. "I'm not here about you," {cop.he} says. "I'd sleep better if I were."`,
      answers: {
        sit: { say: `"Come in. What have you got?"`, hint: `The street would think one thing of it, and the people you work with another.`, does: [new Slight(boss, 'v2_flour_bell', 5), new Then('table', [1, 3])], ends: `{cop.He} wipes [gift:shoes? those|{cop.his}] shoes for a long time. What {cop.he}'s got is at home, under a mattress, and {cop.he}'ll have to come back with it. Across the road one window goes up, and then three more.` },
        park: { say: `Find out who your people bought it from.`, if: 'an outfit', hint: `Somebody in the outfit has met him, or her. It goes by your cunning.`, goes: [
          { odds: by('cunning', 0.35), does: [new Learns('you', 'cunning', 1), new Bond('cop', 'v2_flour_read', 8), new Then('up', [2, 4])], ends: `Nobody ever got a name. It was done in a car, at night, and always very politely. But one of them had once followed the car home, for something to do, and it went into a yard, and parked in front of a sign. The sign says that nobody is to park there except {desk}.` },
          { does: [asked, new Then('table', [2, 4])], ends: `You ask four people, and three of them ask you why. By the evening somebody whom you've never met has telephoned to say that it was a long time ago, and how are you? {cop} says that there are some papers you'd better see.` },
        ] },
        sink: { say: `Have what's left on your corners bought up and burnt.`, cost: 'fee', booked: 'something that went up the chimney', hint: `It'd cost you, and the people who sell it would never see why.`, does: [new Name('honour', 8), new Bond('cop', 'v2_flour_burnt', 16), new Slight(boss, 'v2_flour_chimney', 8), new Then('table', [2, 4])], ends: `It goes into the boiler at the back of a laundry, and somebody stands there with a scarf over his face to see that it does. [leads:yes? Two of your own have asked if you're ill.|Two people have asked if you're ill.] {cop} stood across the road until the smoke stopped, and then took off {cop.his} cap, and came over.` },
        shut: { say: `"You've got the wrong house."`, hint: `{cop.He}'s got nobody else. {cop.He}'d go and find somebody, and it'd be in that building.`, does: [new Slight('cop', 'v2_flour_no', 12), leak, told('open'), new Marks('refused', 'yes'), new Then('locker', [5, 10])], ends: `"I've known this house all my life," says {cop}. {cop.He} waits on the step a little longer, and looks at the number, and then goes away down the middle of the street with everybody watching.` },
      },
    },

    // -------------------------------------------------------------- who it was. Everything that says so is on the page
    table: {
      stamp: 'YOUR KITCHEN TABLE', art: 'table', mood: 'tense', size: 0.7, with: ['cop', 'thief', 'det', 'vice', 'prec'],
      title: 'Three pieces of paper', opens: [new Marks('papers', 'yes')],
      words: `{cop} lays them out between the salt and the sugar.\n\nThe book. Whoever takes a thing out has to sign, and every one of the sacks went to {ghost.name}, {ghost.role}, who's been dead for {gone} years. The last time that {ghost.he} signed was on the 14th, at ten past nine in the evening.\n\nA baker's bill. Twelve sacks of flour, and a cake in the shape of a badge. One customer, cash.\n\nA photograph. It's somebody's retirement, on the 14th, at headquarters. The clock on the wall says ten past nine. {knife.name} is cutting the cake, with icing up to the elbows, and {asleep.name} is asleep underneath the clock.\n\n"There are three keys to that door," says {cop}. "{det.last} has got one, {vice.last} has got one, and so has {prec.last}."`,
      answers: {
        det: pick('det', `{det.name}, the chief of detectives.`),
        vice: pick('vice', `{vice.name}, of the Morals squad.`),
        prec: pick('prec', `{prec.name}, of the {nth} precinct.`),
        ask: { say: `Go and ask {baker.name}, who made the cake.`, if: 'baker', hint: `{baker.He}'d know at once. So would everybody in the shop.`, does: [asked, new Then('up', [1, 3])], ends: `"The cake?" says {baker}. "That was {thief.name}. A lovely customer. Always takes flour, never takes rolls." {baker.He} says it the way that bakers say everything, over the heads of nine people. One of the nine is buying doughnuts for the {nth} precinct.` },
      },
    },

    // -------------------------------------------------------------- and who there is to tell
    up: {
      stamp: 'A PARKED CAR', art: 'car', mood: 'dark', size: 0.7, with: ['cop', 'thief'], meets: ['press'],
      title: 'It goes up as far as the window does',
      words: [['sold:yes', `[mine:yes?You still need a stick to get into it. |]You're in the same car, and the windows have steamed up again. [leak:yes? By now {thief} has asked {cop} twice how everybody is at home, and which street that was.|]\n\n{cop} breathes on the windscreen, and draws the boxes. This time {cop.he} starts with {thief}, and goes up from there[chief? to {chief.name}|], and stops. "What would you do?" {cop.he} says.`], `[mine:yes?You still need a stick to get into it. |][refused:yes?You both know who it was.|It was {thief.name}, {desk}.] [leak:yes? By now {thief} has asked {cop} twice how everybody is at home, and which street that was.|]\n\nA police officer who finds a thing like that is supposed to tell the one above. {cop} has drawn it for you in the steam on the windscreen, one box on top of another, and every time it gets to {thief} and stops. Half of the stuff is still in the store, and somebody's going to want paying for it. [straight:yes? On top of all the boxes is {chief.name}, the commissioner, who sends back every ham that {chief.he}'s given at Christmas.|][straight:no? On top of all the boxes is {chief.name}, the commissioner, who has a house on a lake, and says that it was an aunt's.|] {cop} rubs out the boxes with {cop.his} sleeve. "What would you do?" {cop.he} says.`],
      answers: {
        drop: { say: `"Forget it. Put in your papers, and grow tomatoes."`, hint: `{cop.He}'d be alive. {cop.He}'d have to go on knowing it, and so would you.`, does: [new Marks('fate', 'gone'), new Slight('cop', 'v2_flour_tomatoes', 6), new Secret('thief', { kind: 'skim', severity: 3 }), out, new Then('jars', [260, 380])], ends: `"I thought that you'd say that," says {cop}. "I thought you'd say it better." {cop.He} gets out at the lights. There's one corner of a box left on the windscreen, up where {cop.he} couldn't reach.` },
        chief: { say: `Go to {chief.name} yourself, by the front door.`, if: 'chief', hint: `[straight:yes? In daylight, with your hat in your hand. {chief.He} may be honest. The house that {chief.he} lives in isn't.|In daylight, with your hat in your hand. You'd be betting on an aunt.]`, does: [told('chief'), new Then('hat', [2, 4])], ends: `"They'll think that you've come to give yourself up," says {cop}. {cop.He} brushes your collar for you, with two fingers, and leaves flour on it.` },
        paper: { say: `Give it all to {press.name}, at the Herald.`, if: 'press', hint: `[way:beetles? Nobody could stop it then. The Herald would print all of it, and that means where the stuff went.|Nobody could stop it then. {press.He}'ll want a name to hang it on, and there's only {cop}'s. {thief} reads the Herald.]`, goes: [
          { when: 'way:beetles', does: [told('paper'), new Marks('weak', 'no'), new Marks('quiet', 'yes'), new Esteem('press', 'v2_flour_front', 14), new Heat(12), new HoodHeat(10), new OutfitHeat(10), new Slight(boss, 'v2_flour_map', 12), new Then('careful', [2, 4])], ends: [
            ['papers:yes', `{press} already had the beetle. {press.He} sends out for sandwiches, and turns over the pages of the book with the end of a pencil. "And where did it go, after?" {press.he} says. "I'd have to print that." It runs for nine days. On the fourth there's a map, with a cross on every corner of yours, and by noon there's a police wagon on two of them.`],
            `{press} already had the beetle. {press.He} sends out for sandwiches, and takes it all down on the back of the menu. "And where did it go, after?" {press.he} says. "I'd have to print that." It runs for nine days. On the fourth there's a map, with a cross on every corner of yours, and by noon there's a police wagon on two of them.`,
          ] },
          { does: [told('paper'), new Marks('weak', 'no'), new Marks('printed', 'yes'), new Marks('named', 'yes'), new Esteem('press', 'v2_flour_front', 14), new Slight('cop', 'v2_flour_printed', 8), new Then('careful', [2, 4])], ends: [
            ['papers:yes', `{press} sends out for sandwiches, and turns over the pages of the book with the end of a pencil. "I can't print that a police officer says," {press.he} says. "I can print which one." You think about it for as long as a ham on rye lasts. Then you say {cop}'s name, and {press.he} asks you how to spell it.`],
            `{press} sends out for sandwiches, and listens. "I can't print that a police officer says," {press.he} says. "I can print which one." You think about it for as long as a ham on rye lasts. Then you say {cop}'s name, and {press.he} asks you how to spell it.`,
          ] },
        ] },
        sell: { say: `Tell {cop.him} to leave it with you. Then go to see {thief}.`, if: '!sold:yes', hint: `{thief.He}'d pay to know what you know. {thief.He}'d pay more to know who told you.`, does: [told('open'), new Marks('sold', 'yes'), new Then('price', [2, 5])], ends: `"Thank you," says {cop}. {cop.He} sits there with {cop.his} cap in {cop.his} lap. "I'll sleep tonight." You drive {cop.him} home, and {cop.he} waves from the step.` },
      },
    },
    hat: {
      stamp: 'POLICE HEADQUARTERS', art: 'door', mood: 'tense', size: 0.7, with: ['cop', 'thief', 'chief'], broken: 'sacks',
      title: 'With your hat in your hand',
      words: [
        ['straight:no', `[an outfit? The desk sergeant asks if you've come to give yourself up.|The desk sergeant asks if you've lost a dog.] {chief.name} sees you at once, and gives you the comfortable chair. [papers:yes? {chief.He} looks at the book, and the bill, and the photograph, and never asks you what any of them is.|{chief.He} hears you out with {chief.his} eyes on your hat, and never asks how you know.]\n\n"Terrible," {chief.he} says. "Terrible." There's a picture on the wall of a house, and a lake, and a boat. "And you came straight to me with it. That was the right thing to do. Now, who was it that brought it to you?"`],
        `[an outfit? The desk sergeant asks if you've come to give yourself up.|The desk sergeant asks if you've lost a dog.] {chief.name} gives you twelve minutes. {chief.He} has a darned elbow. [papers:yes? {chief.He} spends four of them on the baker's bill, and when {chief.he} gets to the photograph {chief.he} stops. "I was at that party," {chief.he} says. "I had some of that cake."|When you get to the name {chief.he} stops writing, and looks at what {chief.he}'s got, and draws a line under it.]\n\n{chief.He} gets up and shuts a door that was shut already. "I gave {thief.last} that job. I'm supposed to have an honest house here, and I couldn't tell you which rooms." Then {chief.he} sits down again, and picks up a pencil. "Who brought you this?"`,
      ],
      answers: {
        name: { say: `"{cop.name}. You'll want to remember it."`, hint: `A court needs a witness. There's also a secretary, and a door that doesn't quite shut.`, goes: [
          { when: 'straight:no', does: [leak, new Then('careful', [1, 2])], ends: `"I shall," says {chief}, and writes it down, and asks you how to spell it. {chief.He} walks you all the way to the lift, with a hand on your back.` },
          { does: [new Marks('named', 'yes'), new Esteem('chief', 'v2_flour_book', 10, 'cop'), new Esteem('chief', 'v2_flour_came', 10), new Then('careful', [2, 4])], ends: `{chief.He} writes it on the blotter, and then tears off the sheet, and the two under it. By the time that you've found your way out, the secretary has gone out to lunch, at ten in the morning.` },
        ] },
        none: { say: `Say that you can't tell {chief.him}.`, hint: `{chief.He}'d only have your word for it. It goes by your presence. Without a witness it'd be a short sentence.`, goes: [
          { when: 'straight:no', does: [leak, new Then('careful', [1, 2])], ends: `"No, no, of course," says {chief}. "I'll find out by myself. I'd only have to see who's got flour on them." {chief.He} walks you to the lift, with a hand on your back.` },
          { odds: by('presence', 0.35), does: [new Marks('weak', 'yes'), new Esteem('chief', 'v2_flour_came', 14), new Then('careful', [2, 4])], ends: `{chief} watches you turn your hat round, all the way, twice. "Is it somebody who's frightened?" {chief.he} says. "No," you say. "That's what I'm frightened of." {chief.He} puts the pencil down.` },
          { does: [leak, new Marks('weak', 'yes'), new Then('careful', [2, 4])], ends: `{chief} says that {chief.he}'ll look into it, and {chief.he}'s a fair person, so {chief.he} begins by sending for {thief}, to hear the other side. You pass {thief.him} in the corridor. {thief.He} holds the door for you.` },
        ] },
        knife: { say: `"Nobody. Go down there tonight, with a bread knife."`, hint: `{chief.He}'d see it for {chief.self}. By the morning so would the whole building, and they'd all ask the same thing.`, goes: [
          { when: 'straight:no', does: [leak, new Then('careful', [1, 2])], ends: `{chief} laughs until {chief.he} has to wipe {chief.his} eyes. "A bread knife," {chief.he} says. {chief.He} asks if you've got a card, in case {chief.he} needs to find you.` },
          { does: [asked, new Marks('weak', 'yes'), new Esteem('chief', 'v2_flour_knife', 16), new Learns('you', 'presence', 1), new Then('careful', [2, 4])], ends: `At midnight the commissioner of police goes down to the basement by {chief.self}, with a torch and a knife from {chief.his} own kitchen. {chief.He} opens fifty-seven bags. Upstairs they can hear {chief.him} sneezing. {chief.He} rings you at four in the morning, and says one word, and it isn't "flour".` },
        ] },
      },
    },
    price: {
      stamp: 'A RESTAURANT BY THE BRIDGE', art: 'table', mood: 'dark', size: 0.7, with: ['cop', 'thief'], brings: chairs,
      title: '{thief} has ordered you the fish',
      words: `{thief.name} is very good company. {thief.He} says that there used to be a dozen people guarding that room, and then there were four, and after that there was a padlock. "Do you know what it was doing in there?" {thief.he} says. "Nothing. I've got officers buying their own torches. I bought the torches. Ask anybody." It's quite true, you find out later. {thief.He} bought them torches, and {thief.self} a boat.\n\nThere's an envelope under your napkin, with {fee} in it. "It isn't for anything," says {thief}. "I'd only like to know who has been counting."`,
      answers: {
        take: { say: `Take it, and say that you couldn't tell {thief.him}.`, hint: `{thief.He} finds things out for a living. There aren't many people in that basement, and one of them's from your street.`, does: [new Gain('fee'), leak, new Then('locker', [4, 8])], ends: `"Of course you couldn't," says {thief}. {thief.He} asks if you'd like a pudding. Then {thief.he} asks about your street, and who's still there, and what became of all the children. {thief.He}'s really interested.` },
        ghost: { say: `"{ghost.name}."`, if: 'papers:yes', hint: `{ghost.He}'s in the book often enough. It goes by your cunning, and by how much {thief} would like to believe that you're guessing.`, goes: [
          { odds: by('cunning', 0.3), does: [new Gain('fee'), told('deal'), new Name('cunning', 5), new Marks('fate', 'safe'), new Secret('thief', { kind: 'skim', severity: 3 }), new Then('pension', [260, 400])], ends: `{thief} stops with the fork halfway. Then {thief.he} laughs, and has to hold on to the table. "{ghost.He} always was a careful sort of person," {thief.he} says. You've got a name for knowing things now, and nobody to say where you get it. The sacks stop. There isn't anything else to put in them.` },
          { does: [new Gain('fee'), leak, new Then('locker', [4, 8])], ends: `"I carried {ghost.his} coffin," says {thief}. "It was raining." {thief.He} isn't good company after that. {thief.He} cuts up the rest of the fish, and lays the bones along the side of the plate, all pointing the same way.` },
        ] },
        life: { say: `"{cop.name}, alive, until {cop.he} retires. That's my price."`, hint: `{thief.He}'d keep to it for as long as you kept quiet. {cop} would work out what you'd sold.`, does: [told('deal'), new Marks('fate', 'safe'), new Marks('bargain', 'yes'), new Secret('thief', { kind: 'skim', severity: 3 }), new Wound('cop', 'v2_flour_sold', 18), new Then('pension', [260, 400])], ends: `"Is that all?" says {thief}, and gives you a warm dry hand. On Monday {cop.name} is moved upstairs, to a desk with a window, and more money. {cop.He}'s delighted. It takes {cop.him} until Wednesday to think about it, and on Wednesday evening the light goes on in {cop.his} kitchen, and stays on.` },
        back: { say: `Push it back across, and go to {chief.name} after all.`, if: 'chief', hint: `You've had a good look at {thief.him}. {thief.He}'s had a good look at you.`, does: [asked, told('chief'), new Then('hat', [1, 2])], ends: `"I thought that you were a sensible person," says {thief}, and turns {thief.his} glass round by the stem. The fish is very good. You leave all of it.` },
      },
    },

    // -------------------------------------------------------------- one honest person, and a week to get through
    week: {
      stamp: 'EIGHT IN THE MORNING', art: 'street', mood: 'dark', size: 0.7, with: ['cop', 'thief'],
      title: 'A bank, a church and four doorways',
      words: `They know that somebody has talked. [printed:yes? The Herald had {cop}'s name in the second line, spelled right.|][quiet:yes? The Herald won't say who, and says so every day, on page two.|][how:chief? It got round headquarters in a morning.|] {thief} has been very nice to everybody. It'll be a week, at least, before a judge signs anything against {thief.him}. Until then {cop} is what there is of a case, and has to stay alive.\n\n{cop} walks to work at eight and walks home at six[gift:shoes? , in your shoes|], past a bank, a church and four dark doorways. You've counted them. {cop.He} won't stay at home, because somebody would write that down. And you can't be seen with {cop.him}, because somebody would write that down too.`,
      answers: {
        guard: { say: `Put two of your people across the road from {cop.his} door.`, if: 'an outfit', hint: `Nobody'd get up the stairs. Everybody'd see whose people they were, and what that made {cop}.`, does: [guard(2), new Marks('tainted', 'yes'), new Bond('cop', 'v2_flour_week', 10), new Talk(2, 0), new Then('after', [7, 10])], ends: `They sit in a car for nine nights, eating sunflower seeds. On the fourth {cop} takes them down some soup. By then somebody at the precinct has chalked a word on {cop.his} chair, and it's a word for people who belong to somebody.` },
        quarrel: { say: `Have {cop.him} arrest you, in the middle of the street.`, hint: `Nobody would think that you were friends. It goes by your presence, because you'd both have to act, and {cop} can't.`, goes: [
          { odds: by('presence', 0.35), does: [guard(2), new Heat(5), new Bond('cop', 'v2_flour_arrest', 12), new Learns('you', 'presence', 1), new Then('after', [7, 10])], ends: `You say something about {cop.his} feet that you've been saving since you got up. {cop} puts you against a fruit stall, and does it very well, and somebody throws a melon. They keep you overnight. In the morning, with your laces and your watch, there's a needle and thread, for the sleeve.` },
          { does: [guard(0), new Heat(5), new Bond('cop', 'v2_flour_arrest', 10), new Then('after', [7, 10])], ends: `You're both terrible. {cop} says "please" twice. The whole street stands there, and watches two people who've known each other all their lives trying not to laugh. Somebody who isn't from the street watches it as well, and folds up his newspaper.` },
        ] },
        boat: { say: `Get {cop.him} moved to the harbour launch.`, cost: 'lunch', booked: 'lunch, with a clerk at headquarters', hint: `Nobody can creep up on a boat. They'd have a hard time finding their witness on one as well.`, does: [guard(3), new Marks('weak', 'yes'), new Marks('boat', 'yes'), new Slight('cop', 'v2_flour_boat', 4), new Then('after', [7, 10])], ends: `It costs you a clerk's lunch, with two puddings. There are nine of them on the launch, and they've never arrested anybody. {cop} can't swim, and has been sick on all of them by Wednesday. Nobody can get within a hundred yards of {cop.him}, and by Friday nobody wants to.` },
        visit: { say: `Call on {thief}, and ask how {thief.his} family is.`, hint: `{thief.He}'d understand you. It goes by your presence. After that {thief.he}'d know which side you were on.`, goes: [
          { odds: by('presence', 0.3), does: [guard(2), new Dread('thief', 'v2_flour_call', 18), new Slight('thief', 'v2_flour_call', 10), new Then('after', [7, 10])], ends: `You ask after all of them, by name, and which way they walk home. You mention the bank, and the church. {thief} hears you out, and straightens a pen. "People ought to be able to walk home," {thief.he} says, at last. "They ought," you say.` },
          { does: [guard(0), new Heat(6), new Wound('thief', 'v2_flour_call', 10), new Then('after', [5, 8])], ends: `"Very well, thank you," says {thief}, and calls in a stenographer, and asks you to say it again, for the record, a little slower. There's flour under one of {thief.his} fingernails. You both see it.` },
        ] },
        lock: { say: `Tell {cop.him} to keep the door locked.`, hint: `It's a lock. It's as good as whoever's on the other side of it.`, does: [guard(0), new Then('after', [7, 10])], ends: `"It doesn't lock," says {cop}. "It never has. It's that street." On Tuesday you send somebody round to see to it, and {cop.his} neighbours come out on the stairs to watch, and one of them asks what {cop.he}'s got to steal.` },
      },
    },
    locker: {
      stamp: 'SIX IN THE MORNING', art: 'door', mood: 'dark', size: 0.8, with: ['cop', 'thief'], brings: chairs,
      title: 'Somebody has filled {cop}\'s locker',
      words: `{cop.name} is on your step, and {cop.he}'s white from head to foot. [refused:yes? {cop.He} had gone to the one person in that building who was always kind to {cop.him}. It was {thief.name}, {desk}, who gave {cop.him} coffee, and a biscuit, and asked who else knew.|]\n\nIt was full to the top, {cop.he} says, so when {cop.he} opened it, it all came out. Flour. There were thirty people in that room, and nobody laughed, and somebody had been kind enough to hold the door. At the bottom were {cop.his} spare shoes, side by side, with half a brick in each.\n\n{cop.He} stands in the middle of the floor, brushing at one sleeve. "I'm on at eight," {cop.he} says.`,
      answers: {
        house: { say: `"You're staying here until it's over."`, hint: `A police cap in your hall, for weeks. The people who drop in on you would stop.`, does: [guard(4), new Marks('tainted', 'yes'), new Marks('fate', 'safe'), new Bond('cop', 'v2_flour_bed', 22), new Slight(boss, 'v2_flour_cap', 10), new Talk(0, -5), new Then('outcome', [20, 34])], ends: `{cop} stays for five weeks, and folds up the blankets into squares, and washes cups that were clean. People who used to drop in have started to telephone. One night you come down at three, and {cop.he}'s asleep in the hall, in a chair, with the cap on, facing the door. {cop.He} thinks that {cop.he}'s guarding you.` },
        me: { say: `Put it about that the talker was you.`, hint: `They'd leave {cop.him} alone. It'd be your name instead, and there's a word for that, and it stays on.`, does: [guard(4), new Marks('fate', 'safe'), new Marks('mine', 'yes'), new Health('you', -28), new Standing(-7), new Talk(0, -9), new Name('honour', 5), new Slight(boss, 'v2_flour_word', 12), new Bond('cop', 'v2_flour_instead', 34), new Then('outcome', [24, 40])], ends: `It takes one afternoon. On the Friday a car runs into you outside the cleaner's, and backs up, to be sure. [an outfit? The people whom you sit down with every week have sent a card, with nothing written in it.|The neighbours have sent a card, with nothing written in it.] Every evening somebody in uniform comes and sits by the bed, and reads you the shipping news, because it's the only page with no police in it.` },
        away: { say: `Put {cop.him} on a bus.`, cost: 'lunch', booked: 'a bus fare, and something for the other end', hint: `{cop.He}'d be alive, somewhere. There'd be no witness, and {thief} would keep the key.`, does: [new Marks('fate', 'gone'), new Bond('cop', 'v2_flour_bus', 14), new Secret('thief', { kind: 'skim', severity: 3 }), out, new Then('jars', [260, 380])], ends: `You give {cop.him} a sandwich, and the money, in a sock. {cop.He} leaves white footprints all the way down the hall, and a white hand on the bus window. They're on the stairs for days. Nobody at your house likes to wash them off.` },
        eight: { say: `"Then you'd better be there at eight."`, hint: `Somebody brave would go in. You've both seen what's in the shoes. Next time there might be somebody in them.`, does: [new Learns('cop', 'nerve', 1), new Then('stood', [6, 12])], ends: `{cop} borrows your clothes brush. {cop.He} takes a long time over the collar. "How do I look?" {cop.he} says, and you tell {cop.him} that there's some on {cop.his} ear. Then {cop.he} goes in, on foot.` },
      },
    },

    // -------------------------------------------------------------- what comes of it
    thanks: {
      stamp: 'YOUR FRONT DOOR', art: 'door', mood: 'warm', size: 0.6, with: ['cop', 'chief', 'thief'], broken: 'sacks', opens: [arrest, new Marks('fate', 'safe')],
      title: 'You left your hat',
      words: `It was done before breakfast. {thief.name} came down the front steps between two officers whom {thief.he}'d trained, and stopped to tell one of them about a button. They found it in the garage, in sacks, marked FLOUR. [weak:yes? There isn't a witness, so it'll be four years, {thief.his} lawyer thinks.|With {cop} to say so in court, it'll be sixteen years.] {thief.He}'s to do them in Coldwater, with a good many people whom {thief.he} sent there.\n\nAt six {chief.name} rings your bell {chief.self}, without a driver. {chief.He}'s got your hat. "Four people have told me not to come here," {chief.he} says. "It would have been my name on it. So. What do you want?"`,
      answers: {
        owe: { say: `"Nothing today."`, hint: `{chief.He}'s honest. {chief.He} wouldn't sleep until it was paid.`, does: [new Marker('chief', 'large', 'handed the commissioner back an honest name'), new Owes('chief', 'v2_flour_name', 24), new Then('later', [500, 800])], ends: `"I was afraid of that," says {chief}. {chief.He} stands there, and then notices that {chief.he}'s still holding the hat, and brushes it on the wrong sleeve, and gives it to you.` },
        cop: { say: `"Something better than a basement, for {cop}."`, hint: `{cop.He}'d go up fast. You'd have to hope that nobody ever told {cop.him} who'd asked.`, does: [new Marks('rose', 'yes'), new Esteem('chief', 'v2_flour_name', 14), new Rises('cop', 12), new Then('later', [500, 800])], ends: `"I signed that at noon," says {chief}. "Ask me for something that I wouldn't have done." You think about it, with the door open, and the soup going cold. You can't come up with anything. {chief} looks sorry for you.` },
        drawer: { say: `"There's a drawer down there with my name on it."`, if: 'an outfit', hint: `{chief.He}'d do it, once. {chief.He}'d never come to your door again.`, does: [new Forgotten(0.35), new Heat(-14), new Slight('chief', 'v2_flour_drawer', 12), new Then('later', [500, 800])], ends: `{chief} doesn't say yes. {chief.He} gives you the hat, and goes down the steps. On Monday there's a brown envelope, quite thick, with some photographs of you that you'd like to have been asked about. There's a slip of paper in it. "We're level," it says.` },
      },
    },
    plant: {
      stamp: 'THE STEPS OF HEADQUARTERS', art: 'street', mood: 'plain', size: 0.6, with: ['cop', 'chief', 'thief'], broken: 'sacks',
      opens: [arrest, new Marks('fate', 'safe'), (s) => { const p = s.p('chief'), seat = p && seatOfPerson(s.w, p.id); if (seat) vacate(s.c, seat, 'resigned'); if (isAlive(p)) p.role = 'retired'; }],
      title: 'Somebody has to carry the plant',
      words: `The Herald ran it for nine days. On the tenth they took {thief.name} out of a garage full of sacks marked FLOUR, and {thief.he}'s in Coldwater now. On the eleventh {chief.name} resigned.\n\n[straight:yes? {chief.He}'d never had a cent of it. {chief.He} had signed for the padlock.|Somebody at the Herald had found the aunt with the lake. She'd never seen it.] {chief.He} comes down the steps by {chief.self}, with a cardboard box and a rubber plant, and nobody on the door has offered to help. {chief.He} stops in front of you. "It was a very good piece," {chief.he} says. "I'd have liked to be told."`,
      answers: {
        carry: { say: `Take the plant.`, hint: `There are two photographers on the steps, and they know you both.`, does: [new Bond('chief', 'v2_flour_plant', 14), new Talk(2, 1), new Then('later', [500, 800])], ends: `You carry it as far as the bus stop. {chief} hasn't been on a bus for fifteen years, and has nothing smaller than a twenty, so you pay. The picture's in the Herald in the morning. You can't be seen at all, for the leaves.` },
        told: { say: `"If I'd told you, you'd have had a committee."`, hint: `It's true. {chief.He} might even say so.`, does: [new Slight('chief', 'v2_flour_committee', 5), new Name('honour', 4), new Then('later', [500, 800])], ends: `{chief} puts down the box and thinks about it. "Yes," {chief.he} says. "I would." {chief.He} picks it up again. "I'd have put {thief.last} on it."` },
        job: { say: `"Do you want a job?"`, if: 'an outfit', hint: `[straight:yes? An honest person who has met every judge in the city. {chief.He} might be insulted.|{chief.He} has met every judge in the city, and some of them have been to the lake.]`, does: [new Works('chief', 'accountant'), new Bond('chief', 'v2_flour_job', 16), new Marker('chief', 'small', 'gave the commissioner a desk when nobody else would'), new Talk(3, 1), new Then('later', [500, 800])], ends: `{chief} laughs so much that the plant shakes. A week later {chief.he} rings up to ask if you'd meant it. {chief.He} does the books for a laundry now, on Tuesdays, with {chief.his} jacket on. {chief.He} has found fourteen mistakes, and all of them were in your favour.` },
      },
    },
    // the commissioner is dead, or gone, or somebody else's worry
    sacks: {
      stamp: 'THE HERALD', art: 'paper', mood: 'plain', size: 0.4, brings: chairs, opens: [arrest],
      title: 'Fifty-seven bags',
      words: [['who:det,vice,prec', `They've opened every bag in the police store. Fifty-seven of them are flour. The other three are sugar, and nobody can explain that at all.\n\n[thief? {thief.name} has been taken out of a garage, between two officers whom {thief.he}'d trained, and will have a long time to think of something to say.|{thief.name} won't be asked about it now, and there's a lawyer who says how sad that is.] The Herald has had a letter from a bakery, which would like it known that the last twelve sacks were never paid for.`],
        `They've opened every bag in the police store. Fifty-seven of them are flour. The other three are sugar, and nobody can explain that at all.\n\nThe Herald has had a letter from a bakery, which would like it known that the last twelve sacks were never paid for.`],
      answers: {
        cut: { say: `Cut it out, and keep it.`, does: [new Then('later', [500, 800])], ends: [['jar:yes', `You put it in the drawer with the jam jar. There's still one beetle that's quite lively.`], `You put it in the drawer with the string and the old keys. It goes brown.`] },
        baker: { say: `Pay the baker.`, cost: 'lunch', booked: 'twelve sacks of flour', hint: `Nobody else is going to.`, does: [new Name('honour', 4), new Name('generosity', 4), new Then('later', [500, 800])], ends: `It goes round in a plain envelope. On Sunday there's a cake on your step in the shape of a badge, and somebody has taken a good deal of trouble over the lettering.` },
      },
    },
    pension: {
      stamp: 'A HOTEL BALLROOM', art: 'table', mood: 'dark', size: 0.6, with: ['cop', 'thief'], brings: chairs, opens: [leaves('retired')],
      title: 'They\'ve asked you to the party',
      words: `{thief.name} is retiring, with a full pension and a gold watch, and has sent you an invitation. [bargain:yes? It says "And thank you" on the back.|It says "Do come" on the back.] There are speeches. There's a cake in the shape of a badge[papers:yes? , and you know the bakery|]. {cop.name} has been put on the door, to take the coats, and takes yours, and doesn't look at you.\n\n"Did you hear about the store?" says {thief}, cutting you a slice. "Sunday night. Old wiring. The whole basement went, bicycles and all." {thief.He} licks {thief.his} thumb. "They say that it smelt of toast."`,
      answers: {
        eat: { say: `Eat the cake.`, hint: `{thief.He}'s watching to see if you do. {thief.He} still has a great many friends.`, does: [new Marker('thief', 'large', 'ate the cake'), new Slight('cop', 'v2_flour_cake', 14), new Marks('end', 'cake')], ends: `It's very good. It ought to be. {thief} squeezes your arm, and says that if there's ever anything, anything at all. When you go to get your coat it's on the counter, folded, with the ticket on top, and there's nobody there.` },
        toast: { say: `Ask if you can say a few words.`, hint: `Everybody who matters is in the room, and so is the Herald. It goes by your presence, and by whether they let you finish.`, goes: [
          { odds: by('presence', 0.25), does: [new Marks('weak', 'yes'), arrest, new Name('honour', 8), new Talk(5, 3), new Bond('cop', 'v2_flour_toast', 22), new Then('later', [500, 800])], ends: `You tell them about [papers:yes?a cake, and twelve sacks of flour, on the one bill|a police store, and what's been standing in it where the heroin was]. They laugh at the first part. By the end you can hear the ice. {thief} is still holding the knife. {cop} comes in from the door with somebody's coat over one arm, and walks the whole length of the floor, and asks {thief.him} to put it down.` },
          { does: [new Slight('thief', 'v2_flour_toast', 14), new Bond('cop', 'v2_flour_toast', 10), new Marks('end', 'band')], ends: `You've got as far as the baker when the band begins. Somebody has waved at them. It's a waltz. {thief} takes hold of you, and dances you very firmly to the door, and says that you're wonderful company. {cop} has your coat by the door, and holds it while you find the sleeves.` },
        ] },
        coat: { say: `Go and get your coat. Take {cop} home as well.`, hint: `{cop.He}'d be nobody on Monday. {cop.He}'s nobody now, with a numbered ticket.`, does: [new Marks('fate', 'gone'), new Works('cop', 'baker'), new Bond('cop', 'v2_flour_coat', 24), new Marks('end', 'coat')], ends: `{cop} takes off the badge, and leaves it in the saucer with the tips. You walk, because it's a fine night, and neither of you can think of anything to say until the bridge. "I'll have to find something to do," {cop.he} says. In the spring there's a new face behind the counter at a baker's, very early, with flour to the elbows. {cop.He} says that it's a great relief to see it where it ought to be.` },
      },
    },
    river: {
      stamp: 'THE POLICE CEMETERY', art: 'church', mood: 'dark', size: 0.9, with: ['thief'], opens: [new Dies('cop', 'murder', 'thief', { place: 'the coal pier' }), new Marks('fate', 'dead')],
      title: 'Good shoes',
      words: `They found {cop.name} off the coal pier on Tuesday, in good shoes. [gift:shoes? You'd have known them anywhere. They'd been soled twice.|{cop.He}'d saved up for them, because of all the walking.] The laces were tied in a double bow, and {cop.he} never could do one.\n\nThe department has sent a band. {thief.name} has given the address, and gave it well, and said that {cop} was somebody who noticed things. Now {thief.he}'s coming down the line and shaking hands. {thief.He}'s got black gloves on. There are four people to go before you, and then three.`,
      answers: {
        shake: { say: `Shake {thief.his} hand.`, hint: `{thief.He}'d believe that you'd understood. You'd have all the time in the world after that.`, does: [new Learns('you', 'cunning', 1), new Secret('thief', { kind: 'body', severity: 3 }), new Marks('end', 'shook'), new Then('shoes', [20, 40])], ends: `It's warm, even through the glove. "You knew {cop.him}, I think," says {thief}. You say that you did. You say that {cop.he} kept ants. {thief} waits to see if there's any more of that, and there isn't, and {thief.he} goes on to the next.` },
        flour: { say: `Fill your hand with flour first.`, hint: `You've brought some. Everybody behind you would see it, and one or two of them would have to do something about it.`, does: [new Dread('thief', 'v2_flour_glove', 16), new Name('honour', 6), new Name('menace', 4)], goes: [
          { when: ['straight:yes', 'chief'], does: [arrest, new Esteem('chief', 'v2_flour_glove', 14), new Marks('end', 'glove'), new Then('shoes', [20, 40])], ends: `{thief} looks at the glove, which was black. {thief.He} wipes it on {thief.his} coat, and then there's a hand on the coat. Nobody in the line says a word. {chief.name} is two places down, and takes off {chief.his} own glove, and touches the white with one finger, and then looks at {thief}. The band has stopped, though nobody told it to.` },
          { does: [new Marks('end', 'glove'), new Then('shoes', [20, 40])], ends: `{thief} looks at the glove, which was black. {thief.He} wipes it on {thief.his} coat, and then there's a hand on the coat. The whole line sees it, two hundred police. Some of them look at {thief}, and most of them look at the sky. {thief.He} goes home by {thief.self}. {thief.He} eats lunch by {thief.self} after that.` },
        ] },
        river: { say: `Look at {thief.his} shoes, and say that they're good ones.`, if: 'an outfit', hint: `{thief.He}'d know what you meant. It wouldn't be long. They'd turn the city over for {thief.him}, whatever {thief.he} was.`, does: [new Deed('justice', 16), new Heat(22), new OutfitHeat(14), new HoodHeat(10), new Name('menace', 8), new Marks('end', 'river'), new Then('shoes', [24, 40])], ends: `{thief} doesn't shake hands with anybody else. A fortnight later {thief.he} doesn't come home from {thief.his} boat. {thief.He}'s off the coal pier, on a Tuesday, and the laces are done in a double bow. Two hundred police want to know who did it, and some of them only want to know.` },
      },
    },

    // -------------------------------------------------------------- and later
    shoes: {
      stamp: 'YOUR DOOR', art: 'door', mood: 'dark', size: 0.7, meets: ['kin'], with: ['kin'],
      title: 'They gave back the shoes',
      words: `There's {kin.name} at the door, who's {cop}'s {kin.kin}, with a shoebox. "They gave me these," {kin.he} says. "They're too good to throw away, and there's nobody that they fit."\n\nThere was a bit of paper in the left one, folded up small, under the lining where the water hadn't got at it. It's a page out of a notebook. [gift:door? It's the very first page, and it's got your address on it, with the number of the door.|It's got your address on it, and nothing else, and a line under it.] {kin.He} smooths it out on the lid. "I only wanted to ask you," {kin.he} says. "Did {cop.he} ever get here?"`,
      answers: {
        yes: { say: `Tell {kin.him} all of it.`, hint: `You'd have to say what {cop.he} asked you for, and what you told {cop.him}.`, goes: [
          { when: 'refused:yes', does: [new Wound('kin', 'v2_flour_step', 20), new Name('honour', 6)], ends: `{kin} listens to it standing up. "And you sent {cop.him} home," {kin.he} says. {kin.He}'s only getting it in the right order. {kin.He} puts the lid back on, and goes down the steps, and comes back up them, and leaves you the shoes.` },
          { when: 'sold:yes', does: [new Wound('kin', 'v2_flour_step', 24), new Name('honour', 6)], ends: `You tell {kin.him} about the car, and the fish. You needn't have said how much was in the envelope. {kin} asks, so you do. {kin.He} counts something up on {kin.his} fingers. "It was more than a year's wages," {kin.he} says. "{cop.He}'d have been so surprised."` },
          { does: [new Bond('kin', 'v2_flour_told', 14), new Name('honour', 5)], ends: `It takes until the light's gone. {kin} wants to hear the part with the beetles again. "{cop.He} had them all over the house," {kin.he} says. "In my good jars." When {kin.he} goes, {kin.he} leaves you the shoes, and you put them by the door. Somebody might come who's got the feet for them.` },
        ] },
        no: { say: `"No. I never saw {cop.him}."`, hint: `{kin.He}'d go home. {kin.He}'d have one thing less to carry, and you'd have it.`, does: [new Learns('you', 'discretion', 1), new Name('honour', -6)], ends: `"No," says {kin}. "It's only that {cop.he}'d worn the fold through. Look. {cop.He} must have had it out a hundred times." {kin.He} folds it up again along the same lines, and it comes in half, and {kin.he} gives you the half with your name on it.` },
        keep: { say: `Ask if you could have the page.`, hint: `{kin.He}'d want to know why. {kin.He}'d probably know by then.`, does: [new Bond('kin', 'v2_flour_page', 10)], ends: `{kin} looks at the page, and at you, and hands it over without a word. [jar:yes? You've got a drawer for that sort of thing. It has a jam jar in it already. You'd forgotten to put any holes in the lid.|You've got a drawer for that sort of thing.]` },
      },
    },
    jars: {
      stamp: 'YOUR STEP', art: 'door', mood: 'warm', size: 0.4,
      title: 'Nine jars',
      words: `There's a wooden box on your step, with nine jam jars in it. It's from {cop.name}. {cop.He}'s got a quarter of an acre, upstate, and a dog that's frightened of the hens. Eight of the jars are tomatoes, with the date on them, in very straight writing.\n\nThe ninth has got four beetles in it, and the lid has been done up with tape. On the label it says, "Is anybody still counting?" It's the first question that {cop.he}'s ever put to you in writing, and {cop.he} paid the postage.`,
      answers: {
        send: { say: `Send the ninth jar on to {chief.name}.`, if: ['chief', (s) => !!s.p('thief') && free(s.w, s.p('thief')) && seatOfPerson(s.w, s.n('chief'))?.kind === 'commissioner'], hint: `It's four dead beetles. {chief.He}'d have to be the sort who wonders why.`, goes: [
          { when: 'straight:yes', does: [new Marks('weak', 'yes'), arrest, new Esteem('chief', 'v2_flour_knife', 12), new Bond('cop', 'v2_flour_jar', 20), new Marks('end', 'sent')], ends: `You don't put a note in. {chief} has it on the desk for a week, and asks everybody who comes in what beetles eat. On the Friday somebody from the university tells {chief.him}. By Saturday they've got {thief.name}, in a garage, with a shovel. You send upstate for more tomatoes.` },
          { does: [new Marks('end', 'returned')], ends: `It comes back on the Thursday, in a very nice box, with the commissioner's compliments. The jar has been washed.` },
        ] },
        still: { say: `Write back: "Yes."`, hint: `It isn't much of a letter. {cop.He}'d know if it weren't true.`, does: [new Learns('you', 'cunning', 0.6), new Bond('cop', 'v2_flour_jar', 10), new Marks('end', 'counting')], ends: `So you'll have to. You've put the jar on the shelf over the sink, where you can see it from the table. Every so often something goes into the river, or up in smoke, or on to a boat with a new coat of paint, and you make a mark on the label.` },
        eat: { say: `Open the tomatoes.`, hint: `{cop.He} got out of it. You could let {cop.him} be out of it.`, does: [new Health('you', 3), new Bond('cop', 'v2_flour_jar', 6), new Marks('end', 'tomatoes')], ends: `They're the best that you've ever had. You write and say so, on both sides of the paper, and don't mention the other thing, and {cop} writes back about the hens. {cop.He} writes a very good letter. You can always see where {cop.he}'s rubbed something out.` },
      },
    },
    list: {
      stamp: 'SEVEN IN THE MORNING', art: 'street', mood: 'warm', size: 0.6, with: ['cop'], opens: [new Works('cop', 'sergeant')],
      title: 'They\'ve brought the chairs out again',
      words: `They've made {cop.name} a sergeant[tainted:yes? , a good two years late, because of the company that {cop.he}'s supposed to keep|], and the whole street has come out to see {cop.him} come down the steps. The cap fits. The man on the fire escape whistles the march, and gets it right.\n\nWhen they've all gone in, {cop.he}'s still in front of you, turning a notebook round in {cop.his} hands. "There's a list on a desk at the precinct," {cop.he} says. "It's for Thursday, early. I'm not going to say who's on it. I've been awake since three, wondering what I'd do if you asked me."`,
      answers: {
        ask: { say: `"I'm asking."`, hint: `{cop.He}'d tell you. It'd be the last thing that {cop.he} did as a police{cop.man}.`, does: [new Forgotten(0.4), new Heat(-10), new Works('cop', 'clerk'), new Slight('cop', 'v2_flour_asked', 14), new Marks('end', 'asked'), new Marks('fate', 'gone')], ends: `It's five names, and {cop.he} says them to the street, not to you. Yours is the second. Then {cop.he} takes off the cap, and the badge, and looks round for somewhere to put them. In the end {cop.he} gives them to you. "I did like it," {cop.he} says.` },
        eggs: { say: `"Have you had any breakfast?"`, hint: `Thursday would come, and you wouldn't know whose door it was coming to.`, does: [new Heat(7), new Bond('cop', 'v2_flour_eggs', 26), new Name('honour', 6), new Marks('end', 'eggs')], ends: `{cop.He} has three eggs, and tells you about the hens that {cop.he}'d like to keep one day. On Thursday, at six, there are boots on the stairs, and you lie there and count them. They go past your floor. They come back down again with somebody else, and one pair stops for a moment outside your door, and goes on.` },
        away: { say: `"Don't come to my door any more, sergeant."`, hint: `It'd do {cop.him} more good than the shoes[gift:shoes? did|]. Neither of you would like it.`, does: [new Esteem('cop', 'v2_flour_door', 20), new Name('honour', 8), new Marks('end', 'door')], ends: `{cop} stands there. Then {cop.he} puts the cap on, quite straight, and shuts the notebook. "I'd have told you," {cop.he} says. "I know," you say. At the corner {cop.he} waits for the lights, though there's nothing coming, and goes across on the green.` },
      },
    },
    key: {
      stamp: 'SEVEN IN THE MORNING', art: 'street', mood: 'warm', size: 0.5, with: ['cop'], opens: [new Works('cop', 'sergeant')],
      title: 'They\'ve brought the chairs out again',
      words: `They've made {cop.name} a sergeant, and the whole street has come out to see {cop.him} come down the steps. The cap fits. The man on the fire escape whistles the march, and gets it right.\n\nWhen they've all gone in, {cop.he}'s still in front of you, with a key on a piece of string. "It's for the store," {cop.he} says. "There's a new door. They want one key to be with somebody who isn't in the police. It was supposed to be a bishop." {cop.He} looks at the key. "I said that I only knew one honest person, and they'd have to ask me who."`,
      answers: {
        take: { say: `Take it.`, hint: `They'd ring you up at night. You'd have to go down there with them, and count.`, does: [new Standing(4), new Name('honour', 10), new Bond('cop', 'v2_flour_key', 20), new Marks('end', 'key')], ends: `It hangs on the nail with the one for the coal cellar. On the first of every month you go down with a police sergeant and a bread knife, and count. [baker? {baker.name} asks after you both.|The two of you have breakfast afterwards.] In all that time there's only been one sack that wasn't right, and that was sugar.` },
        bishop: { say: `"Give it to the bishop."`, hint: `You've had your turn. {cop.He} might think less of you, or a little more.`, does: [new Esteem('cop', 'v2_flour_door', 10), new Learns('you', 'discretion', 1), new Marks('end', 'bishop')], ends: `"He can't manage stairs," says {cop}, and puts the string back round {cop.his} neck. {cop.He} isn't disappointed. {cop.He} says that two aldermen have asked for it already, and that's why it was going to be you.` },
        ants: { say: `"What does it cost to look?"`, hint: `It used to be a penny.`, does: [new Bond('cop', 'v2_flour_key', 26), new Marks('end', 'penny')], ends: `{cop} goes red to the ears. {cop.He} takes you down there {cop.self}, after {cop.his} shift, and undoes the new door, and puts the light on. It's bicycles, mostly. On the shelf by the book there's a row of jam jars. {cop.He} holds out {cop.his} hand, and you give {cop.him} the penny.` },
      },
    },
  },
  after: (s) => {
    const { fate, how, bargain, refused, mine: his } = s.x, when = 'In the year of the flour';
    if (fate === 'dead') return refused === 'yes' ? '{you} sent a police officer home in the year of the flour, and went to the funeral.' : '{you} and {cop.name} counted the sacks together, in the year of the flour, and one of them went home by the river.';
    if (his === 'yes') return `${when} {you} was run over twice outside a cleaner's, and it was on behalf of the police.`;
    if (bargain === 'yes') return `${when} {you} had something to sell, and asked for a life for it.`;
    if (how === 'chief') return `${when} {you} walked into police headquarters by the front door, with a baker's bill, and walked out again without a hat.`;
    if (how === 'paper') return `${when} {you} took a beetle to the Herald, and the commissioner of police went home on a bus.`;
    if (fate === 'gone') return `${when} {you} told somebody to go away and grow tomatoes, and there have been nine jars every year.`;
    return undefined;
  },
  memories: {
    v2_flour_shoes: '{who} bought {you} a pair of shoes on {your} first day in the police, in {yr}, and got a receipt for them.',
    v2_flour_address: '{who}\'s address was the first thing in {your} notebook, in {yr}.',
    v2_flour_ticket: '{who} had one parking ticket, in {yr}, and gave it to {you} on {your} first day.',
    v2_flour_read: '{who} looked at three pieces of paper in {yr}, and saw what {you} had seen.',
    v2_flour_no: '{you} took a jar of beetles to {who} in {yr}, and was told to go home.',
    v2_flour_bell: '{who} let a police uniform in by the front door in {yr}, in front of everybody.',
    v2_flour_burnt: '{who} had it all bought up and burnt in {yr}, and {you} watched the chimney.',
    v2_flour_chimney: '{who} paid good money in {yr} for something that sold, and burnt it.',
    v2_flour_tomatoes: '{you} asked {who} what to do in {yr}, and {who} said to grow tomatoes.',
    v2_flour_front: '{who} gave {you} a beetle in {yr}. It ran four inches long.',
    v2_flour_map: '{who} had {your} corners drawn in the Herald in {yr}, with a cross on each.',
    v2_flour_printed: '{who} saw to it in {yr} that {your} name was in the Herald.',
    v2_flour_book: '{who} read a book in {yr} that nobody at headquarters had ever read.',
    v2_flour_came: '{who} came to {you} by the front door in {yr}, with a baker\'s bill.',
    v2_flour_knife: '{who} told {you} in {yr} to look for {yourself} what was in the bags.',
    v2_flour_sold: '{you} told {who} something in {yr}, and {who} got a price for it. It was a good price. It was {your} own life.',
    v2_flour_week: '{who} had two people sit across the road from {your} door for nine nights in {yr}.',
    v2_flour_arrest: '{you} arrested {who} in {yr}, in the middle of the street, and it was the best thing on it all year.',
    v2_flour_boat: '{who} had {you} sent to sea in {yr}. It was only the harbour.',
    v2_flour_call: '{who} called on {you} in {yr}, and asked which way {your} family walked home.',
    v2_flour_bed: '{you} slept in {who}\'s hall for five weeks in {yr}, with {your} cap on.',
    v2_flour_cap: '{who} had a police cap hanging in the hall for five weeks in {yr}.',
    v2_flour_word: '{who} let it be heard in {yr} that it was {who} who had talked to the police.',
    v2_flour_instead: 'In {yr} they came for {who}, because {who} had told them that it wasn\'t {you}.',
    v2_flour_bus: '{who} put {you} on a bus in {yr}, with a sandwich, and flour in {your} ears.',
    v2_flour_found: '{who} knew in {yr} what {you} had in the garage.',
    v2_flour_name: '{who} gave {you} back an honest name in {yr}, and a hat had to be returned.',
    v2_flour_drawer: '{who} asked {you} for one thing in {yr}, and it was in a drawer.',
    v2_flour_plant: '{who} carried {your} rubber plant to the bus in {yr}, and paid the fare.',
    v2_flour_committee: '{who} told {you} in {yr} that there\'d have been a committee.',
    v2_flour_job: '{who} gave {you} a desk in {yr}, when {you} had a rubber plant and nowhere to put it.',
    v2_flour_cake: '{who} ate the cake in {yr}, while {you} held the coats.',
    v2_flour_toast: '{who} got up at a retirement party in {yr} and began to talk about flour.',
    v2_flour_coat: '{who} took {you} home from a party in {yr}, with the coats still on the counter.',
    v2_flour_glove: '{who} shook hands at a funeral in {yr}, and there was flour in it.',
    v2_flour_step: '{who} told {you} in {yr} how it was, and it was as bad as {you} had thought.',
    v2_flour_told: '{who} told {you} all of it in {yr}, and the part with the beetles twice.',
    v2_flour_page: '{who} asked {you} for a page out of a notebook in {yr}.',
    v2_flour_jar: '{you} sent {who} nine jars in {yr}, and eight of them were tomatoes.',
    v2_flour_asked: '{you} stood in front of {who} in {yr} with something that {you} knew, and {who} asked.',
    v2_flour_eggs: '{you} had something to tell {who} in {yr}, and got three eggs instead.',
    v2_flour_door: '{who} could have asked {you} for anything in {yr}, and didn\'t.',
    v2_flour_key: '{who} and {you} have been counting the sacks since {yr}.',
  },
});
