// The Annex: more than whisky. The 1920s. They'd only like a list: the boat, the day, and whether anything was heavier than it ought to be. A
// longshoreman who counts everything writes it, and it's never wrong. What they want is a list that has never been wrong, so that one day a
// boat that isn't on it won't have come. On that night there were sixteen boxes, all one length, and he counted fifteen, because he had one
// end of the other and knew who it was.
//
// What a careful player can see: the guns that go out as sewing machines and the boy who goes for a marine are on their way to the same
// place, and the postcard says so. The Annex dropped the crate itself, to see if he'd tell them.
import '../../../../cards/family/card';
import { Bond, Dread, Esteem, Heat, Learns, Name, Owes, Slight, Works, Wound, Written } from '../../../../cards/results';
import { addWords } from '../../../../cards/say';
import type { Stage } from '../../../../cards/stage';
import type { Cast } from '../../../../director';
import { atOdds, Close, outranks, RING } from '../../../../directors/close';
import { Later, NotePart, PersonPart } from '../../../../directors/parts';
import { die } from '../../../../life';
import { He, he, nm } from '../../../../text';
import { makeThing } from '../../../../things';
import { age, chron, isAlive, skill, tieWord } from '../../../../world';
import { me, P, type Person, type World } from '../../../kit';
import { Again, arrival, by, Contact, knownFrom, notIn, stranger } from '../../../scenes/cast';
import { Deed, Marks, said, Story, Then } from '../../../scenes/kit';
import { Dies, Noise, Talk } from '../../../scenes/results';
import { DOORS, inside } from '../../doors';
import { acquainted, contactFor } from '../../meet';
import { annexOf, onThem, written } from '../../state';

const writes = (t: string) => (s: Stage) => written(s.w, t);
const has = (t: string) => (s: Stage) => onThem(s.w, t);
/** Another thing done for them. It's worth a door. */
const did = (s: Stage) => { const a = annexOf(s.w); if (a) { a.did++; a.owed++; } };
const wits = (p: Person) => Math.max(skill(p, 'acumen'), skill(p, 'cunning'));

/** A boy of his who could go for a marine: grown, single, and in nobody's outfit. */
const goes = (w: World, p: Person) => p.sex === 'm' && isAlive(p) && age(w, p) >= 18 && age(w, p) < 28 && p.outfitId === null && !isAlive(P(w, p.spouse)) && !p.children.length && !p.away && p.prisonUntil === undefined && !p.inside && p.id !== me(w).id;
const BOYS = [RING.children, RING.siblings, RING.nephews];
const hasBoy = (p: Person, w: World) => BOYS.some((ring) => ring(w, p).some((q) => q && goes(w, q)));
/** Whoever is wisest near him. A consigliere, if he's high enough to have one at his table. */
const near = (w: World, p: Person) => [RING.parents, RING.mate, RING.uncles, RING.siblings, RING.friends, RING.men, RING.matesParents, RING.children].flatMap((r) => r(w, p));
const counsel = (w: World, p: Person) => RING.mates(w, p).filter((q) => q?.rank === 'consigliere' && (p.rank === 'boss' || p.rank === 'underboss' || p.rank === 'capo'));

// ---------------------------------------------------------------- what happens by itself

/** Nobody has asked him what he'd like. They do him a good turn, the best that there is. */
function goodTurn(s: Stage) {
  if (s.x.turn !== undefined) return;
  const key = inside(s.w) ? 'gate' : DOORS.find((d) => d.key === 'drawer')!.open(s.w) ? 'drawer' : 'contract', home = inside(s.w);
  DOORS.find((d) => d.key === key)!.run(s.c); new Marks('turn', key).run(s); if (key === 'gate' && home) new Marks('home', () => home.id).run(s);
}
/** To the marines, and somewhere with palm trees. */
const enlists = (s: Stage) => { const p = s.p('lad'); if (isAlive(p) && !p.away) p.away = { since: s.w.day, until: s.w.day + 1100, why: 'the marines', where: 'somewhere with palm trees' }; };
const comesHome = (s: Stage) => { const p = s.p('lad'); if (isAlive(p)) p.away = undefined; };
/** What his people are told. */
function fever(s: Stage) {
  const p = s.p('lad'); if (!isAlive(p) || !p.away) return; die(s.c, p, 'a fever');
  chron(s.w, { kind: 'death', head: 'With the marines', text: `${nm(p)} died of a fever, with the marines, and was buried at sea. He was ${Math.floor(age(s.w, p))}. The letter doesn't say which sea.`, people: [p.id], houses: [p.houseId], weight: 2, public: true });
}
const drowned = (s: Stage) => chron(s.w, { kind: 'death', text: 'Somebody was taken out of the water by Pier Six with a boathook, and had no papers and no luggage. The police think that it was a slip.', people: [], houses: [], weight: 2, public: true });
/** The one who used to come has said a number out loud in front of a stenographer, and sells umbrellas now. */
function sellsUmbrellas(s: Stage) {
  const a = annexOf(s.w), was = s.p('contact'); if (!a || !was) return;
  const next = contactFor(s.c); a.contact = next.id; a.since = s.w.day; was.role = 'shopkeeper'; written(s.w, `${nm(was)} said a number out loud, and has the shop downstairs now. The drawer is mine. ${nm(next)}.`);
}

// ---------------------------------------------------------------- words that go by what he did

const lost = (s: Stage) => s.x.lost === 'yes';
const his = (s: Stage) => s.x.tally !== 'yours';
addWords({
  /** The good turn, that nobody had asked for. */
  afturn: (s) => {
    const p = s.p('home');
    return s.x.turn === 'gate' && p ? `On Thursday they called out ${nm(p)}'s name in the yard, and nobody could find the paper that said why ${he(p)} was there. ${He(p)}'s at your table tonight in prison shoes, and has had three helpings.`
      : s.x.turn === 'drawer' ? 'On Thursday there was a flood at the precinct. It only got into one drawer, and that was yours.' : 'On Thursday somebody ordered forty tons of coal from you, for a building that has steam heat, and paid on the Friday.';
  },
  /** How many came down the plank, by the list. */
  afboxes: (s) => (lost(s) && his(s) ? 'Fifteen' : 'Sixteen'),
  /** They dropped it themselves. */
  afcrate: (s) => (s.x.crate === 'told' ? '"The crate that came off the hook was ours," {he} says. "We dropped it, to see if you\'d tell us."' : s.x.crate === 'nailed' ? '"The crate that came off the hook was ours," {he} says. "We dropped it, to see if you\'d tell us. You didn\'t, so I know that you can leave a thing out."'
    : s.x.crate === 'kept' ? '"The crate that came off the hook was ours," {he} says. "We dropped it, to see if you\'d tell us. We\'ve put it down as breakages."' : `"Two people stood in the rain until four for your passenger who wasn\'t," {he} says. "I told my chief that I\'d have done the same."${s.holds(said('soup:off')) || s.holds(said('soup:trade')) ? ' When {he} turns to the page with the Maud Ellery on it, there\'s a tea stain, quite a new one.' : ''}`).replaceAll('{he}', he(s.p('contact')!)),
  /** What's chalked on one of the lids. */
  afchalk: (s) => { const p = s.p('lad'); return p ? `${p.first[0]}.${p.last[0]}.` : 'two letters'; },
});

export const FREIGHT = new Story('v2_a_freight', {
  name: 'The Annex: more than whisky', about: 'The 1920s. They\'d only like a list, and it has to be one that\'s never wrong.',
  years: [1922, 1931], rests: 90, first: 'ask', arranges: acquainted,
  cast: {
    contact: new Contact({ optional: false }),
    counter: new Again('v2_ship', 'pilot', new PersonPart({ life: false, roles: ['dockworker'], age: [38, 68], also: (p, { w }) => stranger(w, p) && hasBoy(p, w) }), (p, { w }) => stranger(w, p) && hasBoy(p, w)),
    lad: new Close(BOYS, { to: 'counter', sex: 'm', age: [18, 28], never: [], also: (p, { w }) => goes(w, p) && stranger(w, p) }),
    wise: new Close([counsel, near, RING.mates], { age: [24, 92], never: [(p, c, so, of) => p.rank !== 'consigliere' && outranks(p, c, so, of), atOdds], better: (p) => wits(p) ** 4, also: (p, c, so) => notIn('counter', 'lad', 'contact')(p, c, so) }),
    knew: knownFrom('v2_ship', 'pilot', 'counter'),
  },
  later: {
    home: new Later(), guest: new Later(),
    wiseis: new NotePart(({ w }, so) => { const p = P(w, Number(so.wise ?? -1)); return !p ? 'friend' : p.rank === 'consigliere' && p.outfitId === me(w).outfitId ? 'consigliere' : tieWord(w, me(w), p); }),
    hack: new PersonPart({ optional: true, life: false, roles: ['reporter', 'editor'] }),
  },
  doors: { tuesday: (s) => (s.x.tested === 'yes' ? 'soup' : 'hat'), after: (s) => (lost(s) && isAlive(s.p('counter')) ? 'kitchen' : '') },
  deeds: { fever, home: comesHome },
  fades: 'Nobody has asked for the list this month. There\'s been no word from over the umbrella shop, and the pier has gone back to counting whisky.',
  chapters: {
    ask: {
      stamp: 'THE LUNCH WAGON', art: 'piers', mood: 'light', size: 0.4, with: ['contact', 'counter'],
      title: 'An egg sandwich, with a knife and fork',
      words: `{contact.name} is at the lunch wagon on Pier Nine, between two people with hooks on their shoulders, eating an egg sandwich with a knife and fork. Work has stopped. {counter.name}, who counts everything, is counting the bites. {counter.His} {lad.kin} {lad.first} goes for a marine on Thursday, to see the world, and he says that this is a start.\n\n"It's only a list," {contact} says. "The name of the boat, the day, and whether anything in the hold was heavier than it ought to be. Everybody down here can see that. They won't tell me the time. They'd tell you." It needn't be interesting, {contact.he} says. {contact.He}'d sooner that it was dull, and right.`,
      answers: {
        yes: { say: `"{counter} counts everything anyway."`, hint: `It'd cost you nothing at all.`, does: [writes('Will let us have a list. Didn\'t ask what for.'), new Bond('counter', 'v2_af_asked', 4), new Then('table', [28, 45])], ends: `[knew:yes? {counter} read you the Narrows once, in the dark, so {counter.he} can manage a pier.|{counter} knows how many stairs there are in the church, and how many of them creak.] {counter.He} writes it in pencil on the backs of tally sheets, and {counter.he} hasn't asked who it's for. {contact} left the crusts in a row, in order of size.` },
        copy: { say: `"First of the month. I'll be keeping a copy."`, hint: `{contact.He}'ll write that down too. There'd be two in the world, and you'd have one.`, does: [writes('Will let us have a list, and is keeping one. So are we.'), new Marks('copy', 'yes'), new Name('cunning', 1), new Then('table', [28, 45])], ends: `"I'd think less of you," {contact.he} said, and squared the knife and fork. {counter} writes it out twice now, in pencil, on the backs of tally sheets. {counter.He} says that the second one's always neater.` },
        why: { say: `"Who reads it?"`, hint: `It's a small thing to ask. See if {contact.he} minds.`, does: [writes('Asked who reads it. I said that I do. It\'s nearly true.'), new Learns('you', 'cunning', 1), new Then('table', [28, 45])], ends: `"I do," {contact.he} said. "Then I put it beside another one, that says what was meant to be on the boat. Then I tick it." You asked what happened when they were different. {contact} thought about that for as long as it took to fold a paper napkin. "That's what the office is for," {contact.he} said.` },
        no: { say: `"Count them yourself."`, hint: `They won't hold it against you. Somebody might forget to stamp something.`, does: [writes('Wouldn\'t do us a list. Polite about it.'), new Slight('contact', 'v2_af_no', 3), new Noise('rackets', 4)], ends: `"I tried on Tuesday," {contact.he} said. "I was here for eleven minutes, and somebody put a fish in my hat." {contact.He} paid for the sandwich, and left the right money. The next time that you needed a stamp on something it took nine weeks. Nobody had done anything. It was in a tray.` },
      },
    },
    table: {
      stamp: 'YOUR TABLE', art: 'table', mood: 'tense', size: 0.5, with: ['counter', 'wise'], broken: 'hat', opens: [enlists, goodTurn, (s) => { const a = annexOf(s.w); if (a) a.did++; }],
      title: '"And what did that cost?"',
      words: `You hadn't asked them for anything. {afturn} {wise.name}, your {wiseis}, put the spoon down when you said who it was from. "And what did that cost?" Nothing, you said. It was a list. {wise.He} asked you again.\n\nAt nine {counter} came to the back door, with straw up to {counter.his} elbows. A crate had come off the hook tonight, going out on the Cormorant, with a new man on the winch. It says sewing machines on the side. {counter} unrolled a wet sack on the table, between the bread and the cheese. What was in it was long, and there was oil on it. {counter.He}'s carried sewing machines, {counter.he} says, and they haven't got a place to put your shoulder.`,
      answers: {
        told: { say: `"Then put down what it was."`, hint: `Forty crates, heavier than they should be. It's meant to be right.`, does: [new Marks('crate', 'told'), writes('Told us about the sewing machines.'), new Then('tuesday', [34, 60])], ends: `{counter} wrote "heavier than they should be", because there wasn't room for the rest. The next lot were the right weight for sewing machines. {counter.He} put that down as well, and asked if you'd ever heard of one getting lighter.` },
        nail: { say: `"It says sewing machines. Write sewing machines."`, hint: `Nobody would know that you'd looked. The list'd be wrong, once.`, does: [new Marks('crate', 'nailed'), new Then('tuesday', [34, 60])], ends: `You held the lamp while {counter.he} put the nails back into their own holes. There were nine left over. {counter} has them in a jar, and counts them.` },
        keep: { say: `Keep the crate.`, hint: `There are ten in it, packed in straw. Somebody will have counted them.`, does: [new Marks('crate', 'kept'), has('A crate that says sewing machines, with ten rifles in it.'), (s) => { makeThing(s.w, 'annex_crate', 'A crate that says sewing machines', { owner: s.you, text: 'Came off a hook on Pier Nine, and never went to sea.' }); }, new Name('menace', 2), new Then('tuesday', [34, 60])], ends: `It's behind your coal, with a cloth on it and a plant on the cloth. The Cormorant went out one short, and nobody has said a word. {wise} says that this is worse.` },
        test: { if: (s) => { const p = s.p('wise'); return (!!p && wits(p) >= 9) || skill(s.you, 'cunning') >= 10; }, say: `"Write down somebody who isn't there. We'll see who comes to meet them."`, hint: `{wise} thought of it, with {wise.his} mouth full. It'd be the first thing on the list that isn't true.`, does: [new Marks('tested', 'yes'), new Learns('you', 'cunning', 1), new Bond('wise', 'v2_af_loft', 5), new Then('tuesday', [34, 60])], ends: `"One passenger, no luggage, Thursday." You and {wise} watched from the net loft, with a loaf. Nobody got off that boat. There was a car by the gate with two men in it, and a blanket on the back seat. They waited until the tide turned.` },
      },
    },

    // -------------------------------------------------------------- somebody with no luggage
    hat: {
      stamp: 'FIVE IN THE MORNING', art: 'door', mood: 'dark', size: 0.7, with: ['counter', 'contact'], broken: 'over', opens: [enlists, did, (s) => { if (!s.x.met) { new Dies('guest', 'drowned').run(s); drowned(s); new Marks('met', 'yes').run(s); } }],
      brings: (c, x): Cast => (x.guest !== undefined ? {} : { guest: passenger(c) }),
      title: 'It isn\'t {counter.his} hat',
      words: `{counter.name} is on your step with a wet hat in {counter.his} hand. They got somebody out by Pier Six an hour ago, with a boathook.\n\nOn Tuesday {guest.he}'d come off the Maud Ellery, in that hat, and asked {counter} the way to a newspaper. {counter} told {guest.him}, and gave {guest.him} half a sandwich, and wrote it down: one passenger, no luggage. "The name was {guest.name}," {counter} says. "There isn't a column for it."\n\n{counter.He} has brought you a card from {lad} as well, because it's easier to talk about. There's a palm tree on it. {lad} is well, and it's hot, and everybody down there has a table made out of a crate that says sewing machines. {counter} doesn't want to count any more.`,
      answers: {
        rule: { say: `"Count what can't walk. Leave the people off."`, hint: `The list would be right about everything that hasn't got a name.`, does: [new Marks('rule', 'yes'), new Bond('counter', 'v2_af_rule', 10), new Name('honour', 2), writes('No passengers on it any more. I didn\'t remark on it.'), new Then('shop', [90, 170])], ends: `{counter} liked that. {counter.He} said it over: what can't walk. {counter.He} has ruled a line across the page under the whisky, and nothing with a hat goes below it.` },
        on: { say: `"One more season. Nobody counts like you."`, hint: `It's true, and {counter.he}'d do it because it was you who asked.`, does: [new Slight('counter', 'v2_af_on', 9), writes('Complete, as usual.'), new Then('shop', [90, 170])], ends: `{counter.He} looked at the hat, and asked what to do with it. It's on the nail by the pier gate now, in case somebody comes. Everybody who goes through touches the brim, and {counter} has started counting how many.` },
        self: { say: `"Go home. I'll count them myself."`, hint: `You'd be on the pier two nights a week, in the wet. You'd see what {counter.he} has seen.`, does: [new Marks('tally', 'yours'), new Owes('counter', 'v2_af_self', 18), new Name('honour', 3), writes('Counts them alone now. The sevens are different.'), new Then('shop', [90, 170])], ends: `{counter.He} gave you the pencil. It's a flat one, for wood, and {counter.he} showed you how to hold it so that the rain doesn't get at the page. Then {counter.he} went home, and you could hear {counter.him} counting the steps.` },
        stop: { say: `Take the hat to {contact}, and tell {contact.him} that there's no more list.`, hint: `{contact.He}'d understand. You might wait a while for the next stamp.`, does: [new Bond('counter', 'v2_af_rule', 14), new Slight('contact', 'v2_af_no', 6), new Name('honour', 4), new Noise('rackets', 5), (s) => written(s.w, 'No more lists. Left me a hat.'), new Deed('fever', 160)], ends: `{contact.He} was at the bench by the ferry. "Somebody was met," {contact.he} said. "I only pass on the list." You said that you did too. You gave {contact.him} the hat, and {contact.he} held it on {contact.his} knee with {contact.his} own. The one-footed gull walked up and looked from one to the other.` },
      },
    },
    soup: {
      stamp: 'A KITCHEN BY THE PIERS', art: 'table', mood: 'warm', size: 0.7, with: ['counter', 'contact', 'guest'], broken: 'over', opens: [enlists, did], meets: ['hack'],
      brings: (c, x): Cast => (x.guest !== undefined ? {} : { guest: passenger(c) }),
      title: 'This one\'s real',
      words: `You've seen a car wait half the night for a passenger whom you'd made up. {guest.name} is a real one. {guest.He} came off the Maud Ellery on Tuesday with no luggage, and asked {counter} the way to a newspaper. {counter} hasn't written {guest.him} down. {counter.He} took {guest.him} home, and {guest.he}'s on {guest.his} third plate of bean soup.\n\n{guest.He} kept the books for a fruit company, and counted the sewing machines in at the other end. They've put their two lists side by side on the oilcloth, and they agree to the crate. There are marines there too, {guest.he} says, and they've been told that they aren't. {counter} is looking at a card over the stove. It has a palm tree on it. {lad} is very well.\n\nThe list goes in tomorrow.`,
      answers: {
        off: { say: `"Nobody got off that boat."`, hint: `It'd be the first line that you ever left out. You'd have to hope that they only have the one list.`, does: [new Bond('guest', 'v2_af_off', 34), new Bond('counter', 'v2_af_off_too', 14), new Name('honour', 3), new Works('guest', 'shopkeeper'), writes('One boat this month, and no passengers. I may have spilt something.'), new Then('shop', [90, 170])], ends: `{counter} wrote down the month's whisky, and no passengers, and put the pencil down very straight. {guest} slept on the floor by the stove for a week, and then {guest.he} found a room and some work. {guest.He} mends sewing machines.` },
        trade: {
          say: `Go and tell {contact} that you'd like {lad} sent home.`, hint: `They owe you a door. {contact.He}'d wonder who had told you where he is. It goes by your cunning.`,
          does: [comesHome, new Marks('spared', 'yes'), new Owes('counter', 'v2_af_home', 40), new Owes('lad', 'v2_af_home_boy', 20), (s) => { const a = annexOf(s.w)!; a.owed = Math.max(0, a.owed - 1); written(s.w, 'Asked for a marine back, and got him.'); }],
          goes: [
            { odds: by('cunning', 0.25), does: [new Name('cunning', 4), new Works('guest', 'shopkeeper'), new Bond('guest', 'v2_af_off', 26), new Then('shop', [90, 170])], ends: `You'd borrowed the postcard. {contact} read it twice, the palm tree and then the crates, and said that somebody ought to have a word with the marines about postcards. {contact.He} never asked you another thing. {lad} was home in three weeks, brown as a boot, and {guest} had found work by then, mending sewing machines.` },
            { does: [new Dies('guest', 'drowned'), drowned, new Wound('counter', 'v2_af_soup_cold', 12), new Then('shop', [90, 170])], ends: `"Of course," {contact.he} said, and wrote down the name. {contact.He} didn't ask how you knew. When you got back there was a car outside {counter}'s gate, with a blanket on the seat. The plate was still warm. {lad} was home in three weeks, and he's been told that it was luck.` },
          ],
        },
        paper: { say: `Walk {guest.him} to the newspaper yourself.`, hint: `It'd be out by Friday, and everybody could look at it. You'd be seen going in, and it wouldn't be hard to guess who saw {guest.him} land.`, does: [new Bond('guest', 'v2_af_off', 20), new Esteem('hack', 'v2_af_paper', 12), new Talk(4, -4), new Name('honour', 5), new Heat(8), new Slight('counter', 'v2_af_gate', 9), (s) => { chron(s.w, { kind: 'life', text: 'It has been denied that there are marines anywhere hot. It\'s on page eleven, under the price of eggs.', people: [], houses: [], weight: 2, public: true }); }, writes('Took somebody to a newspaper. It has been a great help.'), new Deed('home', 340)], ends: `They had it on page eleven, under the price of eggs. It was denied on the Friday. By the end of the month it was something to be proud of, and they'd sent four hundred more. The Cormorant goes out by day now, with a flag on, and {lad} has had his photograph in the Herald. {contact} says that you've saved them a great deal of whispering. {counter} hasn't been taken on at Pier Nine since the Friday.` },
        down: { say: `"One passenger, no luggage." Write it down.`, hint: `It's never been wrong. You know what car comes.`, does: [new Marks('tally', 'yours'), new Dies('guest', 'drowned'), drowned, new Wound('counter', 'v2_af_down', 22), new Name('menace', 3), new Heat(-6), writes('Complete, as usual. In another hand.'), new Then('shop', [90, 170])], ends: `You wrote it yourself, because {counter} wouldn't pick the pencil up. They knocked before the pan was cold. {guest} thanked {counter} for the soup, and asked whether anybody had seen {guest.his} hat. The plate's on the shelf now, turned over, and {counter} didn't come to the pier for a month.` },
      },
    },

    // -------------------------------------------------------------- the turn: leave one off
    shop: {
      stamp: 'OVER THE UMBRELLAS', art: 'paper', mood: 'tense', size: 0.8, with: ['contact'], broken: 'over', opens: [did, enlistsUnlessHome, new Marks('lost', (s) => (s.p('lad') && isAlive(s.p('lad')) && s.p('lad')!.away ? 'yes' : 'no')), new Marks('made', (s) => (lost(s) && his(s) ? 'fifteen' : 'sixteen'))],
      title: 'One teaspoon, on a string',
      words: `It's raining, and nobody has bought an umbrella. {contact.name} has your lists out on the blotter, over the shop, and there's a green tick by every line but the last.\n\n"The Cormorant, in, two in the morning. {afboxes} boxes, all one length."\n\n[made:fifteen? "We had sixteen," {contact.he} says. "It's the first time that you've been wrong."|"You're never wrong," {contact.he} says. "My chief thinks that I make you up."] {contact.He} stirs {contact.his} tea. {afcrate}\n\nFive gentlemen have heard that there's a list of this port that has never been wrong, and they've asked to see it on Thursday. {contact.He}'d like it to go without that line. There are three hundred more of them down there, by the palm trees, and they'll be home this month if nobody asks where from. If somebody does ask, the army will keep them down there until it's been worth going.`,
      answers: {
        off: {
          say: `Write the month out again, without the Cormorant.`, hint: `It's one line. The families have been told that it was a fever, and they'd go on having been told it.`,
          does: [did, writes('The list for the month is complete.'), new Heat(-10), new Deed('fever', 3)],
          goes: [
            { when: 'lost:yes', does: [new Then('after', [8, 14])], ends: `It took you four minutes. {contact} blotted it, and put a tick by every line. On Thursday the five gentlemen ran a finger down it and thanked everybody. There were three hundred very brown young men on the ferry that Sunday, and nobody had sent a band.` },
            { ends: `It took you four minutes. On Thursday the five gentlemen ran a finger down it, and thanked everybody, and three hundred brown young men were on the ferry that Sunday. {counter} asked {lad} if he knew any of the sixteen. He knew nine. {counter} has their names on the back of a tally sheet, in a column, and hasn't said what it's for.` },
          ],
        },
        on: {
          say: `"The Cormorant came in. She stays on it."`, hint: `{contact.He} won't argue. {contact.He}'d have to go to five gentlemen and say that there isn't a list.`,
          does: [new Esteem('contact', 'v2_af_stays', 12), new Name('honour', 6), writes('Wouldn\'t leave out a line. I had to leave out the list.'), (s) => { const a = annexOf(s.w)!; a.owed = Math.max(0, a.owed - 1); }, new Deed('fever', 3)],
          goes: [
            { when: 'lost:yes', does: [new Then('after', [8, 14])], ends: `"Then there never was one," {contact.he} said, and fed your lists to the gas fire, a month at a time. A gas fire's no good for it. It took most of the afternoon, and you held the window open. There's nothing to say that she came in now, and nothing to say that anything did. [copy:yes? You didn't mention your copy, and {contact.he} didn't either.|]` },
            { ends: `"Then there never was one," {contact.he} said, and fed your lists to the gas fire, a month at a time. It took most of the afternoon, and you held the window open. {counter} asked {lad} if he knew any of the sixteen. He knew nine. {counter} has them in a column, on the back of a tally sheet. It's the only list there is.` },
          ],
        },
        names: {
          if: 'lost:yes', say: `[tally:yours? "One of them had {afchalk} on the lid, in chalk. Show me your sixteen."|"{counter} is never wrong. Show me your sixteen."]`, hint: `They'd have names on theirs.`,
          does: [did, new Marks('told', 'yes'), new Learns('you', 'cunning', 1), writes('The list for the month is complete. We did somebody a kindness.'), new Deed('fever', 1), new Then('hill', [3, 5])],
          ends: `{contact.He} turned the page round. The eleventh was {lad.name}. You said whose {lad.kin} that was, and {contact.he} took the spoon out of the cup, and stood there with it. It was on a string, so {contact.he} couldn't go far. You wrote the month out again without the Cormorant. Then {contact.he} picked up the telephone and asked somebody about a laundry van.`,
        },
        send: { if: 'copy:yes', say: `Say yes, go home, and post your copy to the five gentlemen.`, hint: `They'd want to hear it read. {counter} wrote it, so it'd be {counter.him} that they sent for.`, does: [new Name('cunning', 3), writes('There was a second copy. I\'d known that there was.'), (s) => { annexOf(s.w)!.stands = 'even'; }, has('A list of the port in pencil, with one line more than theirs.'), new Deed('fever', 9), new Then('five', [6, 8])], ends: `You put two stamps on it. {contact} shook your hand on the stairs, and said that it had been the best thing that {contact.he}'d ever had to do with, that list. Downstairs a woman had come in at last, to ask the way to the tram.` },
      },
    },

    // -------------------------------------------------------------- how many did they say
    kitchen: {
      stamp: 'A KITCHEN BY THE PIERS', art: 'envelope', mood: 'dark', size: 0.8, with: ['counter'], opens: [fever],
      title: '"Did they say how many?"',
      words: `There's been a letter, with an eagle on it. {lad.name} died of a fever, it says, and was buried at sea, and was a fine young man. {counter} has read it to you twice. {lad}'s card, the one with the palm tree, is over the stove now.\n\n{counter.He} has put out two cups, and hasn't poured anything. [tally:yours? "You've been down there at night, with my pencil," {counter.he} says. "Did anything come in?" There were sixteen that night, and one had {afchalk} on the lid.|"That night, with the boxes," {counter.he} says. "All of us had our caps off. Nobody had told us to. I made it fifteen." {counter.He}'s looking at the stove. "Did they say how many?"]`,
      answers: {
        less: {
          say: `[tally:yours? "Nothing came in."|"Fifteen."]`, hint: `[tally:yours? There's a letter that says so, with an eagle on it.|{counter.He}'s never been wrong.]`, does: [new Bond('counter', 'v2_af_fifteen', 14)],
          goes: [
            { when: 'tally:yours', ends: `"No," {counter.he} said. "It wouldn't." {counter.He} asked for the pencil back, and you gave it to {counter.him}. {counter.He} has never asked what you did with the tally sheets, and the next time that you were on the pier the men took their caps off, and put them on again, and one of them coughed.` },
            { ends: `"That's what I made it," {counter.he} said, and poured the coffee. {counter.He} still counts, on Pier Nine, for whoever wants it. When {counter.he} gets to fifteen {counter.he} stops, with the pencil up. The whole gang waits, and somebody lights a cigarette, and then {counter.he} goes on.` },
          ],
        },
        true: {
          say: `[tally:yours? "Sixteen boxes. One had {afchalk} on it."|"Sixteen."]`, hint: `{counter.He}'s asking you for something, and it may be this.`, does: [new Bond('counter', 'v2_af_sixteen', 30), new Name('honour', 5)],
          goes: [
            { when: 'tally:yours', ends: `{counter.He} had you write the letters down. {counter.He} wanted to see how they'd been done, and if whoever did it had made the {lad.last} the way that they do. Then {counter.he} asked which end you'd carried, and you said that you'd only counted. "No," {counter.he} said. "Somebody has to."` },
            { ends: `{counter.He} nodded, and went on nodding. "I had the one end of him," {counter.he} said. "I knew it on the plank. You wouldn't think that you would." Then {counter.he} asked if you'd got the page with you, and licked the pencil, and put it right.` },
          ],
        },
        fetch: { if: (s) => (annexOf(s.w)?.owed ?? 0) > 0 && isAlive(s.p('contact')), say: `"They owe me one. Let me ask them for something."`, hint: `A door's a door. You could have had anything with it.`, does: [new Owes('counter', 'v2_af_hill', 40), (s) => { const a = annexOf(s.w)!; a.owed--; written(s.w, 'Asked for a box. I didn\'t ask which.'); }, new Then('hill', [3, 6])], ends: `{contact} was at the bench, with the bag of bread. You said a name, and that there'd been sixteen of them, and which end {counter} had carried. {contact.He} emptied the bag out all at once, and the gulls didn't know where to begin. "Thursday," {contact.he} said. "It'd have to be early."` },
      },
    },
    hill: {
      stamp: 'SIX IN THE MORNING', art: 'church', mood: 'dark', size: 0.7, with: ['counter'], opens: [fever],
      title: 'A laundry van, by the cemetery wall',
      words: `Two men carry the box across the wet grass. When they've put it down, one of them takes the blanket off it, folds it into four, and hands it to {counter}. "People keep them, sometimes," he says.\n\nThere's {clergy.counter}, and you, and [wise? {wise}|the man with the spade]. [contact? {contact} is outside the gate with {contact.his} hat in {contact.his} hand, and doesn't come in.|There's nobody at the gate.] They've asked for one thing, that the stone shouldn't say where. The mason has his book open, and wants to know what to put. {counter} looks at you.`,
      answers: {
        plain: { say: `His name, and two dates.`, hint: `It's what they asked for. They'd think well of you.`, does: [new Esteem('contact', 'v2_af_stone', 10), writes('Buried a marine for us, early. Nobody was late.'), new Written('{lad.name} was buried on the hill at six in the morning, out of a laundry van.', () => [], { weight: 2 })], ends: `The mason took the second date from the letter, so it's nine days out. {counter} knows. {counter.He} goes up on Sundays with the blanket, and sits on it, and counts the nine days off on {counter.his} fingers before {counter.he} starts talking.` },
        column: { say: `"Everything that was chalked on the lids. All sixteen."`, hint: `It doesn't say where, and it doesn't say who. Somebody will read it, one day.`, does: [new Bond('counter', 'v2_af_column', 34), new Name('honour', 6), writes('There\'s a stone with sixteen pairs of letters on it. It isn\'t against anything.'), has('A stone on the hill, with sixteen pairs of letters.'), new Written('There\'s a stone on the hill with sixteen pairs of letters on it, in a column, and nobody will say what they are.', () => [], { weight: 3, public: true })], ends: `[tally:yours? You'd got the letters|{counter} had got the letters] off all the lids, in pencil, in the order that they came down the plank. It made one column. The mason charges by the letter, and he stopped charging at the ninth. There was a woman up there in the autumn, from Ohio, with a photograph. {counter} takes two chairs up with {counter.him} now.` },
        where: { say: `Put down where it was.`, hint: `It's the one thing that they asked you not to do. They don't shout.`, does: [new Slight('contact', 'v2_af_stone_no', 8), new Name('honour', 4), writes('Put a place on a stone. We\'ve seen to the stone.'), new Written('{lad.name} was buried on the hill at six in the morning, out of a laundry van.', () => [], { weight: 2 })], ends: `It stood for eight days. On the ninth there was another one there, with his name and the dates and no place, and grass right up to it, as if it had always been that one. It's better marble than yours. {counter} has the first one in the yard, face down, and uses it for a step.` },
      },
    },
    five: {
      stamp: 'A ROOM WITH A FLAG IN IT', art: 'court', mood: 'tense', size: 0.85, with: ['counter', 'contact'],
      title: '"Is that your handwriting?"',
      words: `There are five gentlemen, and a stenographer, and a pigeon that got in at the top. {contact} is by the wall with a hat on {contact.his} knee, and nods to you, the way that you would at a funeral.\n\nThey've got {counter} at a small table, with the list in front of {counter.him}. It is [tally:yours?your|{counter.his}] handwriting. They ask {counter.him} to read out the last line. [made:fifteen? "The Cormorant, in, two in the morning," {counter.he} reads. "Fifteen boxes, all one length." {contact} looks up. There were sixteen, and there's been a letter this week, with an eagle on it, about {lad}. {counter} has stopped, and is looking round the room for you.|"The Cormorant, in, two in the morning. Sixteen boxes, all one length." They ask {counter.him} what was in them. {counter} looks round the room for you.]`,
      answers: {
        say: { say: `Stand up, and tell them what was in them.`, hint: `It'd be in the record, with your name spelled properly. The rest would have to stay down there until it was worth it.`, does: [new Bond('counter', 'v2_af_sixteen', 26), new Name('honour', 10), new Heat(14), new Talk(6, 4), writes('Stood up in front of a stenographer. It took four words.'), new Written('{you} stood up in a room with a flag in it, and said that there were sixteen.', () => [], { weight: 3, public: true })], ends: `"Sixteen," you said. "They were marines." The stenographer asked you to spell your name. It was in the papers for four days. Sixteen families had a second letter, that said where, and there's a tablet with one of the names spelled wrong. The three hundred stayed until the autumn, so that it would have been worth it.` },
        look: {
          say: `Look at {contact}.`, hint: `{contact.He} signed for sixteen. {contact.He} has a career, and a chief.`,
          goes: [
            { when: (s) => s.holds(said('soup:off')) || s.holds(said('hat:rule')) || skill(s.you, 'presence') >= 11, does: [new Bond('contact', 'v2_af_umbrella', 30), new Bond('counter', 'v2_af_sixteen', 16), new Name('cunning', 4), sellsUmbrellas, new Written('{contact.name} stood up in a room with a flag in it, and said that there were sixteen.', () => [], { weight: 3, public: true })], ends: `It was quite a long time. Then {contact.he} put the hat on the chair and stood up. "Sixteen," {contact.he} said. "I signed for them." The pigeon came down on the stenographer's table. {contact} has the shop now, the one downstairs. {contact.He} sells umbrellas, and {contact.he}'s rather good at it. There's a new face on the stairs, who has read your drawer.` },
            { does: [new Slight('counter', 'v2_af_on', 10), new Dread('contact', 'v2_af_umbrella_no', 8), has('Somebody who signed for sixteen, and kept quiet.')], ends: `{contact.He} looked at {contact.his} hat. "Thank you," one of the five gentlemen told {counter}. "You've been very clear." They found that it was lamps. {contact} went down the steps ahead of you without putting the hat on, in the rain, past a whole shop full of umbrellas.` },
          ],
        },
        sit: { say: `Shake your head.`, hint: `The three hundred would be home by Sunday.`, does: [new Slight('counter', 'v2_af_on', 6), new Heat(-8), did, writes('Had the chance, and shook {his} head. Three hundred of them are home.')], ends: `"I load them," {counter} said. "I don't open them." They found that it was lamps, and rose for lunch. The three hundred came up on the ferry on Sunday, very brown, and one of them asked {counter} the way to a cup of coffee. {counter.He} wrote down that there were three hundred. {counter.He} counted twice.` },
      },
    },
    over: { stamp: 'PIER NINE', art: 'piers', mood: 'plain', size: 0.3, title: 'The list stopped by itself', words: `Nobody has asked for the list this month, and nobody has brought it. On Pier Nine they load whisky at night, and what goes out goes out, and there isn't anybody with a pencil. The last page is on a nail in the tally shed, under a calendar.`, answers: { ok: { say: `Take it down, and keep it.`, does: [new Deed('fever', 60), has('One page of a list, in pencil, from a nail in a tally shed.')], ends: `It's four boats and a day of the week. You wouldn't think that anybody had ever wanted it. The nail's still there, and somebody has hung a cap on it.` } } },
  },
  memories: {
    v2_af_asked: '{who} asked {you} to count some boats, in {yr}.', v2_af_no: '{who} wouldn\'t do {you} a list, in {yr}.', v2_af_loft: '{who} sat up in a net loft with {you} in {yr}, to see who\'d meet somebody who wasn\'t there.',
    v2_af_rule: '{who} let {you} leave the people off the list, in {yr}, after the hat.', v2_af_on: '{who} had {you} go on counting, in {yr}, after the hat.', v2_af_self: '{who} took {your} pencil in {yr}, and stood on the pier in the wet instead of {you}.',
    v2_af_gate: '{who} walked into a newspaper in {yr}, and {you} haven\'t been taken on at Pier Nine since.',
    v2_af_off: '{who} left {you} off a list in {yr}.', v2_af_off_too: '{who} said that nobody got off that boat, in {yr}, with the soup still on the table.', v2_af_home: '{who} got {your} boy sent home in {yr}, from somewhere that he\'d never been.', v2_af_home_boy: '{who} had {you} sent home in {yr}, and wouldn\'t say how.',
    v2_af_soup_cold: 'There was a car at {your} gate in {yr}, on the night that {who} went to ask a favour.', v2_af_paper: '{who} walked in with somebody off a boat, in {yr}, and {you} had it on page eleven.', v2_af_down: '{who} wrote down somebody who was eating at {your} table, in {yr}.',
    v2_af_stays: '{who} wouldn\'t leave a line off a list, in {yr}, when {you} asked.', v2_af_fifteen: '{who} told {you} that it was fifteen, in {yr}.', v2_af_sixteen: '{who} told {you} that it was sixteen, in {yr}.', v2_af_hill: '{who} got {your} boy back for {you} in {yr}, in a laundry van.',
    v2_af_stone: '{who} put a name and two dates on a stone in {yr}, and no place, because {you} had asked.', v2_af_stone_no: '{who} had a place cut on a stone in {yr}, after {you} had asked for none.', v2_af_column: '{who} paid for sixteen pairs of letters on {your} boy\'s stone, in {yr}.',
    v2_af_umbrella: '{who} looked across a room at {you} in {yr}, and {you} stood up.', v2_af_umbrella_no: '{who} looked across a room at {you} in {yr}, and {you} looked at {your} hat.',
  },
  after: (s, ending) => (ending === 'column' ? 'There\'s a stone on the hill with sixteen pairs of letters on it, and {you} knew what they were.' : ending === 'say' || ending === 'look' ? 'There was a time when {you} could tell five gentlemen how many boxes came off a boat, and did.' : s.holds(said('table')) ? 'For most of a year {you} knew the name of every boat that came up the Narrows at night, and what was in her.' : undefined),
});

/** Off a boat, from the other end of it. */
function passenger(c: Parameters<typeof arrival>[0]): number { const id = arrival(c, { role: 'clerk', ages: [26, 48] }), p = c.w.people[id], h = c.w.houses[p.houseId]; if (h) h.head = undefined; return id; }
/** For a life that has gone straight to this chapter: he's away, unless he was sent home. */
function enlistsUnlessHome(s: Stage) { if (s.x.spared !== 'yes') enlists(s); }
