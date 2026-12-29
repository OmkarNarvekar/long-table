// What has to be said on a Thursday. Each piece of business has a plain way to say it, a way for every idiom, and something that can be done
// without opening your mouth. All of it is real: the captain, the debtor and the dead man live in this city, or did.
import { nm } from '../../../text';
import { seatsOf } from '../../../seats';
import type { Person } from '../../../types';
import { age, ensureIndex, isAlive, remember } from '../../../world';
import { era, free, known, me, mine, noise, P, pay, venuesOf, type Ctx } from '../../kit';
import { Business } from '../kit';

const near = (c: Ctx, roles: readonly string[]): number | undefined => {
  const { w, rng } = c, hood = me(w).hood, all: Person[] = [];
  for (const id of ensureIndex(w).alive) { const p = w.people[id]; if (p.outfitId === null && roles.includes(p.role) && age(w, p) >= 24 && age(w, p) < 75 && p.houseId !== me(w).houseId && free(w, p)) all.push(p); }
  return rng.weighted(all, (p) => (p.hood === hood ? 30 : 1))?.id;
};
const paid = (n: number, line: string) => (c: Ctx) => pay(c.w, era(c.w, n), line);

export const BUSINESS = [
  new Business('envelope', {
    name: 'Friday\'s envelope', about: '{who.name} gets four hundred on the first Friday, and {man} takes it round.', grave: 3, odd: 'four',
    cast: ({ w }) => { const s = seatsOf(w).find((x) => (x.kind === 'captain' || x.kind === 'detectives') && isAlive(P(w, x.holder))); return s ? { who: s.holder } : undefined; },
    plain: '{man}, take {who.name} the four hundred on Friday. Same as always.', hand: 'You write a four on a napkin, and a name. {man} reads it, and wipes {man.his} mouth with it.',
    side: {
      fish: { say: '{man}, take our friend four nice sole on Friday. Same as always.', asked: 'Four what?', wrong: '{man} took {who.name} four soles. They were very fresh. {who.He} rang up to ask if it was a threat.' },
      wedding: { say: '{man}, don\'t forget the godfather on Friday. Four, in the white envelope.', asked: 'Four what, in a white envelope?', wrong: '{man} asked everybody at the table whose godfather it was, and then sent a card to {man.his} own.' },
      house: { say: '{man}, the plumber\'s coming on Friday. He wants his four, in his hand.', asked: 'Four what? What does a plumber want, in his hand?', wrong: '{man} waited in for a plumber all Friday.' },
    },
    done: '{who.name} had it by noon, and two patrol cars found something to do on the other side of the river.', does: (c) => { noise(c.w, mine(c.w), 'rackets', -6); },
  }),
  new Business('late', {
    name: 'Somebody who\'s behind', about: '{who.name} hasn\'t paid for six weeks. {man} could have a word.', grave: 3, odd: 'force',
    cast: (c) => { const who = near(c, ['shopkeeper', 'landlord', 'baker']); return who === undefined ? undefined : { who }; },
    plain: '{who.name} is six weeks behind. Go and stand in there until {who.he} remembers, {man}, and break something.', hand: 'You put {man}\'s hat on {man.his} head, walk {man.him} out to the yard, and show {man.him} six fingers.',
    side: {
      fish: { say: '{who} has had the same fish in the window for six weeks. Go and stand next to it, {man}, and take somebody with you.', asked: 'Why would it take two men to look at a fish?', wrong: '{man} went and looked in the window. There wasn\'t a fish. {man.He} came back and told you so.' },
      wedding: { say: '{who} still hasn\'t answered the invitation. Six weeks. Two of you go round, {man}, and help with the pen.', asked: 'Why did two men have to help with a pen?', wrong: '{man} took {who} a pen. {who.He} said thank you.' },
      house: { say: 'That roof of {who.theirs} has been leaking for six weeks. Take a hammer, {man}, and somebody to hold the ladder.', asked: 'Why were two men sent to mend a stranger\'s roof?', wrong: '{man} mended the roof. {man.He}\'s quite good at it. {who} still owes you six weeks.' },
    },
    done: '{who} remembered. {who.He} remembered all six of them, and the price of a shop window.', does: (c, x) => { pay(c.w, era(c.w, 240), 'six weeks, all at once'); if (x.who) remember(c.w, x.who, me(c.w).id, { kind: 'dread', act: 'v2_tape_leant', w: 9 }); },
  }),
  new Business('truck', {
    name: 'A truck on the river road', about: 'It comes through at two on Tuesday morning, and the driver is a friend.', grave: 2, odd: 'night',
    plain: 'There\'s a truck on the river road, Tuesday, at two in the morning. The driver knows it\'s us, {man}. Don\'t hit him hard.', hand: 'You draw a road on the tablecloth with a fork. {man} drives a salt cellar along it, and you stop it with your thumb.',
    side: {
      fish: { say: 'The boat gets in on Tuesday, {man}. Two in the morning. The boy on it knows us.', asked: 'What were you all going to do with a boat at two in the morning?', wrong: '{man} stood on the pier until dawn, and caught a cold. The truck went by on the river road.' },
      wedding: { say: 'The cake\'s coming on Tuesday, {man}. Two in the morning. The baker\'s boy knows us.', asked: 'Who has a cake delivered at two in the morning?', wrong: '{man} asked three bakers. One of them is making you a cake.' },
      house: { say: 'They\'re bringing the tiles on Tuesday, {man}. Two in the morning. The driver knows us.', asked: 'Who delivers tiles at two in the morning?', wrong: '{man} cleared a space for some tiles. {man.He}\'d swept it.' },
    },
    done: 'It was full of cameras. {man} got the driver to say that there\'d been five of them, and all tall.', does: paid(420, 'a truck of cameras'),
  }),
  new Business('coal', {
    name: 'Something under the coal', about: 'There are eleven guns at {place}, and somebody has been asking about the cellar.', grave: 3, odd: 'hurry',
    cast: ({ w, rng }) => { const v = rng.pick(venuesOf(w, mine(w)!)); return v ? { place: v.id } : undefined; },
    plain: 'There are eleven guns under the coal at {place}. I want them out by Sunday, {man}, and I want them wiped.', hand: 'You take {man} down to look at the wine, and point at the coal.',
    side: {
      fish: { say: 'There are eleven eels on ice at {place}, {man}. I want them out by Sunday, and the dishes wiped.', asked: 'What was the hurry with eleven eels? And who wipes the dish?', wrong: '{man} looked for the eels until Sunday. The coal got delivered on top.' },
      wedding: { say: 'There are eleven chairs at {place} from the wedding, {man}. I want them out by Sunday, and wiped.', asked: 'What was on the chairs?', wrong: '{man} took eleven chairs out of {place}, and wiped them. People had been sitting on them.' },
      house: { say: 'There are eleven bits of pipe in the cellar at {place}, {man}. I want them out by Sunday, and wiped.', asked: 'Why would anybody wipe a pipe?', wrong: '{man} took out eleven bits of pipe. They were holding up the water.' },
    },
    done: 'They\'d gone by Saturday. On Monday two men came to {place} about the drains, and had a long look at some coal.', does: (c) => { noise(c.w, mine(c.w), 'jobs', -8); },
  }),
  new Business('window', {
    name: 'Somebody at a window', about: '{who.name} saw a car, and might remember whose it was.', grave: 3, odd: 'saw',
    cast: (c) => { const who = near(c, ['clerk', 'teacher', 'seamstress', 'dockworker', 'idle', 'retired']); return who === undefined ? undefined : { who }; },
    plain: '{who.name} saw the car. Find out what {who.he} wants to have been asleep, {man}.', hand: 'You put a photograph of {who} on the table, face up. Then you turn it face down. {man} nods.',
    side: {
      fish: { say: '{who} has been leaning over the counter, {man}, and seen what we\'ve got on the ice. Find out what {who.he} likes to eat.', asked: 'What had {who.name} seen?', wrong: '{man} asked {who} what {who.he} liked to eat. It\'s lamb.' },
      wedding: { say: '{who} thinks {who.he} saw the bride before she was ready, {man}. Find out what {who.he}\'d like for a present.', asked: 'What had {who.name} seen?', wrong: '{man} told {who} that {who.he} was invited to a wedding. {who.He} has bought a hat.' },
      house: { say: '{who} has been looking through the hole in our fence, {man}. Find out what it\'d cost to mend.', asked: 'What had {who.name} seen through the fence?', wrong: '{man} got three prices for a fence.' },
    },
    done: '{who} had been asleep. {who.He} sleeps very well, and there\'s a new refrigerator in the kitchen.', does: (c, x) => { noise(c.w, mine(c.w), 'jobs', -5); if (x.who) remember(c.w, x.who, me(c.w).id, { kind: 'debt', act: 'v2_tape_asleep', w: 5 }); },
  }),
  new Business('book', {
    name: 'What goes in the book', about: 'It was nine thousand this month. The people upstairs will be told six.', grave: 2, odd: 'count',
    plain: 'It was nine this month. Put six in the book, {man}, and I\'ll take the three.', hand: 'You put nine matches on the table. {man} takes six, and you put the other three in your pocket.',
    side: {
      fish: { say: 'We had nine crates this month, {man}. Put six in the book. I\'ll take three home.', asked: 'Where did the other three crates go?', wrong: '{man} put nine in the book, and looked for the crates.' },
      wedding: { say: 'There were nine envelopes, {man}. Write six thank-you letters, and I\'ll see to the three.', asked: 'Who were the three that you didn\'t want thanked?', wrong: '{man} wrote six thank-you letters. One of them went to somebody upstairs, who wondered what for.' },
      house: { say: 'It took nine bags of cement, {man}. The bill says six. I\'ll see to the three.', asked: 'Where did the other three bags go?', wrong: '{man} told them that there\'d been a mistake, and that it was nine.' },
    },
    done: 'It says six in the book, in {man}\'s best writing, and nobody has asked.', does: paid(300, 'three that weren\'t in the book'),
  }),
  new Business('gone', {
    name: 'Somebody who isn\'t about', about: '{man} wants to know if anybody is still looking for {who.name}.', grave: 3, odd: 'gone',
    cast: ({ w }) => { const o = mine(w), k = [...(w.killings ?? [])].reverse().find((q) => q.killerOutfit === o?.id && q.kind !== 'war' && w.day - q.day < 365 * 12 && P(w, q.victim)); return k ? { who: k.victim } : undefined; },
    plain: '{who.name}? They\'ll never pin that on us, {man}. We did it, it\'s done, and nobody\'s going to say so.', hand: '{man} says the name, and you put a finger on your lips. Then you turn the radio up.',
    side: {
      fish: { say: '{who}? That one went back in the water, {man}. Nobody\'s going to be fishing there.', asked: 'So where is {who.name}?', wrong: '{man} has told two people that {who.name} drowned.' },
      wedding: { say: '{who}? {who.He} left before the speeches, {man}. Nobody\'s expecting a card.', asked: 'So where did {who.name} go?', wrong: '{man} told {who.his} family that {who} had left early. They\'d like to know what from.' },
      house: { say: '{who}? We\'ve put a new floor down since, {man}. Nobody\'s going to lift good tiles.', asked: 'What has a floor to do with {who.name}?', wrong: '{man} has been telling people not to lift the tiles. Now they\'re all looking at the tiles.' },
    },
    done: 'It\'s gone quiet. {man} says that somebody has even stopped putting flowers on the corner.', does: (c) => { me(c.w).heat = Math.max(0, (me(c.w).heat ?? 0) - 6); },
  }),
  new Business('drive', {
    name: 'A van on your corner', about: '{who.name}\'s people have been working out of a van on your side of the avenue.', grave: 3, odd: 'fire',
    cast: ({ w, rng }) => { const o = mine(w), all = Object.values(w.outfits).filter((q) => !q.dissolved && q.id !== o?.id && isAlive(P(w, q.boss))), q = rng.pick(all); return q ? { who: q.boss } : undefined; },
    plain: '{who.name}\'s van is on our corner again. Burn it, {man}. Nobody inside.', hand: 'You light a match, look at {man}, and let it go out in the ashtray.',
    side: {
      fish: { say: 'There\'s somebody else\'s boat on our water, {man}. It wants burning down to the ribs. Nobody in it.', asked: 'Whose boat were you going to burn?', wrong: '{man} couldn\'t find a boat. {man.He} asked the harbour police.' },
      wedding: { say: '{who}\'s side have sat down at our table, {man}. Warm the evening up for them. Nobody inside.', asked: 'What were you going to warm, with nobody inside it?', wrong: '{man} sent them over a round of drinks. They sent one back.' },
      house: { say: 'There\'s somebody else\'s van in our drive, {man}. The paint wants burning off. Nobody in it.', asked: 'Why would anybody burn the paint off a stranger\'s van?', wrong: '{man} repainted the van. It looks a good deal better, and it\'s still there.' },
    },
    done: 'It lit up the whole avenue, and the driver watched it from a doorway with a sandwich. They\'ve not been back.', does: (c) => { known(c.w, mine(c.w), 5, 0); noise(c.w, mine(c.w), 'jobs', 4); },
  }),
];
export const nameOf = (c: Ctx, id: number | undefined) => { const p = P(c.w, id); return p ? nm(p) : 'somebody'; };
