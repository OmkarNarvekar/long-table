// The rest of what goes wrong: a burglary, a girl gone with a suitcase, a man with a system, two neighbours and a trumpet, the
// wrong ship on somebody's papers; and the troubles that come with a collar, a badge or a deadline. As in home.ts and block.ts,
// everybody in them is somebody the city already has.
import { dateOf, MONTHS } from '../calendar';
import type { Person, Venue } from '../types';
import { age, closeKin, has, he, him, his, isAlive, loseTrait, P, remember, skill, type Ctx } from '../world';
import { addHeat, addOutfitHeat } from '../law';
import { moveSentiment } from '../street';
import { He, His, nm } from '../text';
import { pickCivilian } from './home';
import { backWhen, booked, brief, CITY, CLERGY, free, friendIn, inLife, isYou, money, oddsOf, ourHouse, pick, POLICE, price, theirs, Theirs, titled, turfOf, yours, Yours, type KindDef, type Z } from './kit';

const sameRoof = (c: Ctx, p: Person, ok: (k: Person) => boolean) => closeKin(c.w, p).filter((k) => isAlive(k) && k.id !== p.id && k.houseId === p.houseId && k.hood === p.hood && k.id !== c.w.player.charId && free(c.w, k) && ok(k));
const kidOf = (z: { w: Z['w'] }, p: Person, lo: number, hi: number) => p.children.map((id) => z.w.people[id]).find((k) => isAlive(k) && k.houseId === p.houseId && age(z.w, k) >= lo && age(z.w, k) <= hi);
const shutUp = (z: { w: Z['w'] }, v: Venue) => !!v.closedUntil && v.closedUntil > z.w.day;

// ---------------------------------------------------------------- a burglary

const GOODS: { thing: string; from?: number; to?: number }[] = [
  { thing: 'sewing machine', to: 1965 }, { thing: 'accordion', to: 1972 }, { thing: 'radio', from: 1926, to: 1955 }, { thing: 'overcoat' },
  { thing: 'record player', from: 1956, to: 1988 }, { thing: 'television', from: 1952 }, { thing: 'video recorder', from: 1983, to: 2003 }, { thing: 'computer', from: 1994 },
];
const goods = (z: Z) => { const l = GOODS.filter((g) => z.yr >= (g.from ?? 0) && z.yr <= (g.to ?? 9999)); return pick(l, z.t.v).thing; };
const robbed: KindDef = {
  key: 'robbed', days: [14, 26],
  title: (z) => (ourHouse(z) ? `The ${goods(z)} is gone` : `${His(z.who)} ${goods(z)} is gone`),
  topic: () => 'a burglary',
  line: (z) => [`Somebody went through ${his(z.who)} flat in the daytime and took ${his(z.who)} ${goods(z)}.`],
  ask: (z) => [
    `Somebody came in by the airshaft while they were all at Mass, and went out by the front door with ${his(z.who)} ${goods(z)}. Nobody saw a thing. The whole building was very firm about it.`,
    `${His(z.who)} ${goods(z)} is gone. The door was locked and is still locked. ${He(z.who)} has asked on every landing, and on the third floor they answered before ${he(z.who)} had finished the question.`,
  ],
  home: (z) => [
    `Somebody came in by the airshaft while you were all at Mass. They took the ${goods(z)}, and the cold chicken, and they shut the window after them.`,
    `The flat was gone through on Thursday afternoon. They went past the good spoons and took the ${goods(z)}, so it was somebody who could not tell a good spoon.`,
    `You have been robbed. The ${goods(z)} is gone, and so is the doormat. Nobody can explain the doormat.`,
  ],
  find: (c, p) => {
    const { w, rng } = c;
    if (p.houseId !== w.player.houseId && (inLife(p) || rng.chance(0.55))) return undefined;
    const thief = pickCivilian(c, p.hood, (q) => q.sex === 'm' && q.houseId !== p.houseId && age(w, q) >= 16 && age(w, q) <= 27);
    return thief ? { other: thief.id, cost: price(w, 80) } : undefined;
  },
  over: () => false,
  ways: [
    {
      key: 'word', size: 'small', stat: 'nerve',
      can: (z, h) => inLife(h) && h.id !== z.other?.id,
      label: () => '"It will be outside your door by Friday. You do not have to thank anybody."',
      hint: (z, h) => `Nerve ${skill(h, 'nerve')}. The whole block knows who it was. ${z.other!.first} ${z.other!.last} can carry it back up the stairs himself.`,
      able: (z) => `can have the ${goods(z)} back by Friday`,
      odds: (_z, h) => oddsOf(h, 'nerve', 0.8, 0.025),
      what: (z) => `got his ${goods(z)} back from ${nm(z.other!)}`,
      good: (c, z, h) => { remember(c.w, z.other!.id, h.id, { kind: 'dread', act: 'threatened', w: 5 }); },
      bad: () => false,
      told: (z) => [
        `${nm(z.other!)} carried it back up himself, four floors, with two of your friends behind him giving advice. ${isYou(z) ? 'You gave him a glass of water. Then you remembered who he was, and took back the glass.' : `${z.who.first} gave him a glass of water. Then ${he(z.who)} remembered who he was, and took back the glass.`}`,
        ...(isAlive(P(z.w, z.other!.mother)) ? [`It was in ${z.other!.first}'s mother's front room with a doily on it. She had thought it was a present. She brought it round herself, and she was holding ${z.other!.first} by the ear.`] : []),
      ],
      missed: (z) => [`${nm(z.other!)} had sold it by the Monday, to a man with a van. He showed you his empty hands, both sides, like a conjuror.`],
    },
    {
      key: 'desk', size: 'small',
      can: (z, h) => POLICE.has(h.role) || !!friendIn(z.w, h, ['captain', 'detectives'], z.who.hood),
      label: () => '"There is a room at the precinct full of other people\'s things. Somebody will have a look in it."',
      hint: (z, h) => { const f = friendIn(z.w, h, ['captain', 'detectives'], z.who.hood); return `${f && !f.self ? `${titled(f)} has the key. ` : ''}Things come in. They are not always sent home.`; },
      able: () => 'can look for it in the property room',
      odds: () => 0.72,
      what: (z) => `got his ${goods(z)} out of the property room`,
      good: () => undefined,
      bad: () => false,
      told: (z) => [`It was on the third shelf. You signed for it, and so did a lieutenant, who wanted to know if ${isYou(z) ? 'you' : z.who.first} would sell.`],
      missed: (z) => [`There were nine of them on the shelf, and none was ${isYou(z) ? 'yours' : his(z.who) === 'her' ? 'hers' : 'his'}. The sergeant said to pick one.`],
    },
    {
      key: 'buy', size: 'small', cost: (z) => z.t.cost,
      can: () => true,
      label: (z) => `"Get another one. A good one." (${money(z.t.cost)})`,
      hint: () => 'New, out of a shop, with the paper to prove it.',
      able: () => 'will pay for another',
      what: (z) => `bought him a new ${goods(z)}`,
      good: () => undefined,
      told: (z) => [`It came in a box with straw in it. ${ourHouse(z) ? 'Nobody in the house will throw away the box. Nobody will throw away the straw.' : `${z.who.first} has kept the box. ${He(z.who)} has kept the straw.`}`],
    },
  ],
  worse: (_c, z) => (isYou(z) ? `Your ${goods(z)} was in a window on Carver Street for nine dollars. You went back with the nine dollars, and it had been sold.` : `${nm(z.who)}'s ${goods(z)} was in a window on Carver Street for nine dollars, and then one day it was not. ${He(z.who)} used to go past and look at it.`),
};

// ---------------------------------------------------------------- gone with a suitcase

const back = (z: Z) => { z.about.hood = Number(z.t.was); };
const gone: KindDef = {
  key: 'gone', days: [24, 45],
  title: (z) => `${z.about.first} has not come home`,
  topic: theirs,
  line: (z) => [`${Theirs(z)} went out with a suitcase ${backWhen(z.w, z.t.since)} and has not been home.`],
  ask: (z) => [
    `${Theirs(z)} went out with the good suitcase ${backWhen(z.w, z.t.since)} and has not come home. ${He(z.about)} is ${age(z.w, z.about)}. There was a note under the salt. It says not to worry, and it does not say where.`,
    `${Theirs(z)} has gone off with ${nm(z.other!)}. There has been one card. It has a hotel on the front, and somebody has put a cross on one of the windows.`,
  ],
  home: (z) => [
    `${Yours(z)} went out with the good suitcase ${backWhen(z.w, z.t.since)} and has not come home. ${He(z.about)} is ${age(z.w, z.about)}. The bed was made. That was how everybody knew.`,
    `${Yours(z)} has gone off with ${nm(z.other!)}. There was a note under the salt, and nobody found it until somebody wanted the salt.`,
  ],
  find: (c, p) => {
    const { w, rng } = c;
    const k = sameRoof(c, p, (q) => age(w, q) >= 16 && age(w, q) <= 20 && q.outfitId === null && !q.career && !q.legit && !isAlive(P(w, q.spouse)))[0];
    if (!k) return undefined;
    const with1 = pickCivilian(c, k.hood, (q) => q.sex !== k.sex && q.houseId !== k.houseId && age(w, q) >= 18 && age(w, q) <= 26 && !isAlive(P(w, q.spouse)) && !closeKin(w, k).some((x) => x.id === q.id));
    return with1 && rng.chance(0.9) ? { about: k.id, other: with1.id, cost: price(w, 45), was: String(k.hood) } : undefined;
  },
  start: (c, z) => { const far = c.w.hoods.filter((h) => h.id !== z.about.hood); if (far.length) z.about.hood = c.rng.pick(far).id; },
  over: (z) => !isAlive(z.about) || z.about.hood === Number(z.t.was) || !free(z.w, z.about),
  ways: [
    {
      key: 'find', size: 'large',
      can: (z, h) => (inLife(h) && h.rank !== 'associate') || POLICE.has(h.role) || !!friendIn(z.w, h, ['captain', 'detectives']),
      label: (z) => `"Give me a photograph of ${z.about.first}. It will take until Sunday."`,
      hint: () => 'Every rooming house in the city has a desk, and there is a man behind it who talks.',
      able: (z) => `can have ${z.about.first} found by Sunday`,
      odds: () => 0.83,
      what: (z) => `had ${booked(z)} found and brought home`,
      good: (_c, z) => back(z),
      bad: () => false,
      told: (z) => [`${He(z.about)} was in a rooming house across the river with ${nm(z.other!)}, a gas ring and a cat. ${He(z.about)} came home on condition that the cat came too. It sleeps on ${isYou(z) ? 'your' : `${z.who.first}'s`} chair.`],
      missed: (z) => [`They had paid until Thursday and left on Wednesday. The man on the desk remembered the suitcase. He did not remember ${z.about.first}.`],
    },
    {
      key: 'talk', size: 'small', stat: 'presence',
      can: () => true,
      label: (z) => `"I think I know where ${he(z.about)} is. Let me go by myself."`,
      hint: (_z, h) => `Presence ${skill(h, 'presence')}. Go and sit on some stairs until somebody opens a door.`,
      able: (z) => `could go and talk to ${z.about.first}`,
      odds: (_z, h) => oddsOf(h, 'presence', 0.52),
      what: (z) => `talked ${booked(z)} into coming home`,
      good: (_c, z) => back(z),
      bad: () => false,
      told: (z) => [`${He(z.about)} would not open the door, so you sat on the stairs and talked about other things for two hours. In the end ${he(z.about)} was hungry.`],
      missed: (z) => [`${z.about.first} spoke to you through the door, very politely. ${He(z.about)} has a job folding boxes. ${He(z.about)} says ${he(z.about)} will write.`],
    },
    {
      key: 'fare', size: 'small', cost: (z) => z.t.cost,
      can: () => true,
      label: (z) => `"Send ${him(z.about)} this. No letter with it." (${money(z.t.cost)})`,
      hint: (z) => `So that when ${he(z.about)} comes back it is not because ${he(z.about)} was hungry.`,
      able: (z) => `will send ${z.about.first} something to live on`,
      odds: () => 0.6,
      what: (z) => `sent ${booked(z)} something to live on`,
      tried: (z) => `sent ${booked(z)} something to live on`,
      good: (_c, z) => back(z),
      bad: () => true,
      told: (z) => [`${z.about.first} came home on the Sunday with most of it still in the envelope, put it on the table, and asked what there was to eat.`],
      missed: (z) => [`${z.about.first} kept it, and wrote to say thank you. There is an address on the letter now. ${isYou(z) ? 'You have read the address more often than the letter.' : `${z.who.first} has read the address more often than the letter.`}`],
    },
  ],
  worse: (c, z) => `${nm(z.about)} did not come home. A card came in ${MONTHS[dateOf(c.w.day).m]} to say that the weather was good. ${isYou(z) ? 'It is behind the clock.' : `${z.who.first} keeps it behind the clock.`}`,
};

// ---------------------------------------------------------------- a man with a system

const TABLES = new Set(['gambling', 'bookmaking', 'numbers', 'afterhours']);
const cards: KindDef = {
  key: 'cards', days: [20, 36],
  title: (z) => `${z.about.first} and the cards`,
  topic: theirs,
  line: (z) => [`${Theirs(z)} has left three weeks' wages on the table at ${z.venue!.name}.`],
  ask: (z) => [
    `${Theirs(z)} goes into ${z.venue!.name} on a Friday with the wages in ${his(z.about)} pocket, and comes out without them. That is three Fridays. ${z.about.spouse === z.who.id ? `${He(z.who)} saw ${his(z.who)} own wedding ring in a pawnshop window, with a ticket on it.` : `${His(z.about)} good shoes went last week, and ${he(z.about)} told everybody they were being mended.`}`,
    `It is ${theirs(z)}. ${He(z.about)} has a system. ${He(z.about)} has explained it to everybody in the house, with matches, and it does work with matches. At ${z.venue!.name} they use money.`,
  ],
  home: (z) => [
    `${Yours(z)} has a system. ${He(z.about)} explained it at supper with matches, and it does work with matches. At ${z.venue!.name} they use money, and that is three weeks' wages.`,
    `${Yours(z)} came home from ${z.venue!.name} in somebody else's coat. ${His(z.about)} own is on the table there with three weeks' wages, and ${he(z.about)} expects to have both back on Friday.`,
  ],
  find: (c, p) => {
    const { w } = c;
    const k = sameRoof(c, p, (q) => age(w, q) >= 18 && has(q, 'gambler') && !inLife(q))[0];
    const v = k && w.venues.find((x) => x.hood === k.hood && x.owner !== undefined && TABLES.has(String(x.racket)) && !shutUp({ w }, x));
    return k && v ? { about: k.id, venue: v.id, cost: price(w, 130) } : undefined;
  },
  over: (z) => !isAlive(z.about) || !has(z.about, 'gambler') || !z.venue || shutUp(z, z.venue) || !free(z.w, z.about),
  ways: [
    {
      key: 'bar', size: 'small',
      can: (z, h) => inLife(h) && h.outfitId === z.venue?.owner,
      label: (z) => `"Nobody at ${z.venue!.name} is going to deal ${him(z.about)} a card. I will say the name once."`,
      hint: () => 'It is your own people\'s table. They will miss the money for about a week.',
      able: (z) => `can have ${z.about.first} barred from the tables at ${z.venue!.name}`,
      what: (z) => `had ${booked(z)} barred from the tables at ${z.venue!.name}`,
      good: (_c, z) => loseTrait(z.about, 'gambler'),
      told: (z) => [`They sat ${him(z.about)} at the bar and gave ${him(z.about)} a ginger ale. ${He(z.about)} came back on the Saturday and they gave ${him(z.about)} another ginger ale. ${He(z.about)} has taken up fishing.`],
    },
    {
      key: 'word', size: 'small', stat: 'nerve',
      can: (z, h) => inLife(h) && z.venue?.owner !== undefined && h.outfitId !== z.venue.owner,
      label: () => '"I know whose table that is. They can live without those Fridays."',
      hint: (z, h) => `Nerve ${skill(h, 'nerve')}. ${z.venue!.name} belongs to ${z.w.outfits[z.venue!.owner!]?.name ?? 'somebody else'}. You would be asking them to turn money away.`,
      able: (z) => `could ask them to stop dealing to ${z.about.first}`,
      odds: (_z, h) => oddsOf(h, 'nerve', 0.5) + h.standing / 300,
      what: (z) => `got ${booked(z)} turned away from the tables at ${z.venue!.name}`,
      good: (_c, z) => loseTrait(z.about, 'gambler'),
      bad: () => false,
      told: (z) => [`They told ${z.about.first} what ${he(z.about)} was worth to them in a year. It was a small number, and that was what did it. ${He(z.about)} has not been back.`],
      missed: (z) => [`They said ${z.about.first} was a grown ${z.about.sex === 'm' ? 'man' : 'woman'}. They said it with ${his(z.about)} money on the table in front of them.`],
    },
    {
      key: 'pledge', size: 'small', stat: 'presence',
      can: (z, h) => CLERGY.has(h.role) || (h.standing >= 10 && age(z.w, h) >= 24),
      label: (z) => `"Send ${z.about.first} to me on Sunday. ${He(z.about)} can say it out loud."`,
      hint: (_z, h) => `Presence ${skill(h, 'presence')}. With a hand on the Book, in front of people who will remember.`,
      able: (z) => `could make ${z.about.first} swear off it in front of people`,
      odds: (_z, h) => oddsOf(h, 'presence', CLERGY.has(h.role) ? 0.62 : 0.44),
      what: (z) => `got ${booked(z)} to swear off cards`,
      good: (_c, z) => loseTrait(z.about, 'gambler'),
      bad: () => false,
      told: (z) => [`${z.about.first} swore it with a hand on the Book, and then asked what odds you would give. It has been a month. You would have lost money.`],
      missed: (z) => [`${z.about.first} swore it on a Sunday. On the Tuesday ${he(z.about)} was explaining to somebody that dominoes are not cards.`],
    },
    {
      key: 'cover', size: 'small', cost: (z) => z.t.cost,
      can: () => true,
      label: (z) => `"This is what ${he(z.about)} lost. It goes to you, and not to ${him(z.about)}." (${money(z.t.cost)})`,
      hint: () => 'It mends the month. It does not mend the man.',
      able: (z) => `will make good what ${z.about.first} lost`,
      what: (z) => `made good what ${booked(z)} had lost at cards`,
      good: (_c, z) => { z.who.wealth += z.t.cost; },
      told: (z) => [`It went into a tin, and the tin went where ${z.about.first} would not find it. ${z.about.first} is looking.`],
    },
  ],
  worse: (c, z) => { z.who.wealth = Math.max(0, z.who.wealth - price(c.w, 120)); return `${nm(z.about)} put the last of it on a horse called Patience. It has not come in yet.`; },
};

// ---------------------------------------------------------------- two neighbours

interface Row { thing: string; from?: number; ok?: (z: Pick<Z, 'w'>, o: Person) => boolean; story: (z: Z) => string; end: (z: Z) => string }
const ROWS: Row[] = [
  { thing: 'the trumpet', ok: (z, o) => !!kidOf(z, o, 8, 16),
    story: (z) => { const k = kidOf(z, z.other!, 8, 17); return `${nm(z.other!)} has bought ${k?.first ?? 'the child'} a trumpet. ${k ? `${k.first} is ${age(z.w, k)} and` : 'The child'} knows the first half of one song.`; },
    end: () => 'The trumpet is played from four until five now, in the cellar, with a sock in it.' },
  { thing: 'the pigeons', story: (z) => `${nm(z.other!)} keeps forty pigeons on the roof, and there is not a clean sheet in the building. ${isYou(z) ? 'You have' : `${He(z.who)} has`} counted them twice, to be fair.`,
    end: (z) => `There are eleven pigeons now, and they have names. ${isYou(z) ? 'One of them is named after you.' : `One of them is called ${z.who.first}.`}` },
  { thing: 'the hallway', story: (z) => `${nm(z.other!)} has painted half of the hallway green. It is ${z.other!.first}'s half. There is a line down the middle of the ceiling.`,
    end: () => 'The hallway is green on both sides. Nobody likes it, and they are agreed about that.' },
  { thing: 'the fish', story: (z) => `${nm(z.other!)} fries fish at six in the morning and it comes up through the floor. ${isYou(z) ? 'Your' : His(z.who)} good coat is followed by cats.`,
    end: (z) => `The fish is fried at noon. ${z.other!.first} sent up a plate of it, and it turns out to be very good fish.` },
  { thing: 'the parking place', from: 1952, story: (z) => `There is one place to park in front of the building, and ${nm(z.other!)} keeps it with a kitchen chair. On Tuesday ${isYou(z) ? 'you' : nm(z.who)} put a chair there too. There are now four chairs.`,
    end: () => 'They have it week and week about, and there is a calendar. Both sides say the other one cheats in February.' },
];
const row = (z: Z): Row => { const l = ROWS.filter((r) => z.yr >= (r.from ?? 0) && (!r.ok || !z.other || r.ok(z, z.other))); return pick(l, z.t.v); };
const patched = (c: Ctx, z: Z) => { for (const [a, b] of [[z.who, z.other!], [z.other!, z.who]]) { const r = c.w.rels[`${a.id}>${b.id}`]; if (r) for (const m of r.mems) if (m.kind === 'slight' && m.act === 'insulted') m.w *= 0.2; } };
const quarrel: KindDef = {
  key: 'quarrel', days: [22, 40],
  title: (z) => `${z.other!.first} ${z.other!.last} and ${row(z).thing}`,
  topic: (z) => row(z).thing,
  line: (z) => [`${He(z.who)} is not speaking to ${nm(z.other!)}, and it is about ${row(z).thing}.`],
  ask: (z) => [
    `${row(z).story(z)} They are not speaking to each other. They do it loudly, with the doors open.`,
    `${row(z).story(z)} ${He(z.who)} said something on the stairs that ${he(z.who)} cannot take back. ${He(z.who)} has thought of two more things since.`,
  ],
  home: (z) => [`${isYou(z) ? 'You are' : `${Yours(z)} is`} not speaking to ${nm(z.other!)}. ${row(z).story(z)}`],
  find: (c, p) => {
    const { w, rng } = c;
    if (inLife(p) || (p.houseId !== w.player.houseId && rng.chance(0.55))) return undefined;
    const o = pickCivilian(c, p.hood, (q) => q.houseId !== p.houseId && age(w, q) >= 26 && age(w, q) <= 74 && !CLERGY.has(q.role));
    return o ? { other: o.id, cost: price(w, 40) } : undefined;
  },
  start: (c, z) => { remember(c.w, z.who.id, z.other!.id, { kind: 'slight', act: 'insulted', w: 5 }); remember(c.w, z.other!.id, z.who.id, { kind: 'slight', act: 'insulted', w: 5 }); },
  over: (z) => !isAlive(z.other) || z.other.hood !== z.who.hood,
  ways: [
    {
      key: 'sit', size: 'small', stat: 'presence',
      can: () => true,
      label: (z) => `"Bring ${z.other!.first} here on Sunday. I will give you both coffee, and you will both be ashamed."`,
      hint: (_z, h) => `Presence ${skill(h, 'presence')}. An hour of your Sunday.`,
      able: () => 'could sit the two of them down on a Sunday',
      odds: (_z, h) => oddsOf(h, 'presence', 0.6),
      what: (z) => `settled the business of ${row(z).thing} for him`,
      good: patched,
      bad: () => false,
      told: (z) => [row(z).end(z)],
      missed: () => ['They came, and drank your coffee, and were so polite to one another that you knew it had got worse.'],
    },
    {
      key: 'lean', size: 'small', stat: 'nerve',
      can: (_z, h) => inLife(h),
      label: () => '"I will go up there and have a look at it."',
      hint: (_z, h) => `Nerve ${skill(h, 'nerve')}. You will not have to say much.`,
      able: () => 'could go up there and have a look at it',
      odds: (_z, h) => oddsOf(h, 'nerve', 0.78, 0.025),
      what: (z) => `put a stop to ${row(z).thing} for him`,
      good: (c, z, h) => { remember(c.w, z.other!.id, h.id, { kind: 'dread', act: 'threatened', w: 5 }); h.rep.menace = Math.min(100, h.rep.menace + 1); },
      bad: () => false,
      told: (z) => [`You stood in ${nm(z.other!)}'s kitchen with your coat on and admired everything. Nobody has heard anything more about ${row(z).thing}.`],
      missed: (z) => [`${nm(z.other!)} gave you a chair and a plate and forty years of the other side of it. You came away thinking there was something in it.`],
    },
    {
      key: 'pay', size: 'small', cost: (z) => z.t.cost,
      can: () => true,
      label: (z) => `"Here. Put it right, and buy ${z.other!.first} something as well." (${money(z.t.cost)})`,
      hint: () => 'Cheaper than a lawyer, and quicker than God.',
      able: () => 'will pay for some peace on that staircase',
      what: (z) => `paid for some peace over ${row(z).thing}`,
      good: patched,
      told: (z) => [isYou(z) ? `You bought ${z.other!.first} a cake, and ${z.other!.first} bought you a cake, and you met on the stairs carrying them.` : `${z.who.first} bought ${z.other!.first} a cake, and ${z.other!.first} bought ${z.who.first} a cake, and they met on the stairs carrying them.`],
    },
  ],
  worse: (c, z) => { z.who.wealth = Math.max(0, z.who.wealth - price(c.w, 60)); return `${isYou(z) ? 'You' : nm(z.who)} and ${nm(z.other!)} have gone to law over ${row(z).thing}. The lawyer has bought a boat.`; },
};

// ---------------------------------------------------------------- the wrong ship

const whose = (z: Z) => (z.self ? his(z.who) : `${theirs(z)}'s`);
const papers: KindDef = {
  key: 'papers', days: [30, 50],
  title: (z) => (z.self ? 'The wrong ship' : `${z.about.first}'s papers`),
  topic: (z) => `${whose(z)} papers`,
  line: (z) => [`The immigration office has asked to see ${whose(z)} papers, and there is something wrong with them.`],
  ask: (z) => [
    `A letter has come from the immigration office with an eagle on it. ${z.self ? His(z.who) : `${Theirs(z)}'s`} papers have the wrong ship on them. ${He(z.about)} has a month to bring the right ones, and there are no right ones.`,
    `${z.self ? He(z.who) : Theirs(z)} came over on somebody else's passport, which was usual, and has been that person ever since. Now the immigration office has written to that person.`,
  ],
  home: (z) => [`A letter has come for ${yours(z)} from the immigration office, with an eagle on it. The papers have the wrong ship on them. Nobody in the house had ever read them. They were for keeping in a drawer.`],
  find: (c, p) => {
    const { w } = c;
    const y = dateOf(w.day).y;
    if (y < 1921 || y > 1975) return undefined;
    const k = has(p, 'offtheboat') && p.id !== w.player.charId ? p : sameRoof(c, p, (q) => has(q, 'offtheboat') && age(w, q) >= 17)[0];
    return k ? { about: k.id === p.id ? undefined : k.id, cost: price(w, 240) } : undefined;
  },
  over: (z) => !isAlive(z.about) || !has(z.about, 'offtheboat'),
  pays: 'lawyer',
  ways: [
    {
      key: 'clerk', size: 'large',
      can: (z, h) => CITY.has(h.role) || (inLife(h) && !!friendIn(z.w, h, ['ward', 'council', 'mayor', 'judge', 'clerk'])),
      label: () => '"There is a clerk down there who can find the right ship."',
      hint: (z, h) => { const f = friendIn(z.w, h, ['ward', 'council', 'mayor', 'judge', 'clerk']); return `${f && !f.self ? `${titled(f)} got him the job. ` : ''}It has always been there. It was filed wrong.`; },
      able: (z) => `knows a clerk who can put ${z.self ? his(z.who) : `${z.about.first}'s`} papers right`,
      odds: () => 0.9,
      what: (z) => `had ${z.self ? 'his' : `${booked(z)}'s`} papers put right`,
      good: (_c, z) => loseTrait(z.about, 'offtheboat'),
      bad: () => false,
      told: (z) => [`The clerk found the ship. It had been under S. ${z.about.first} took the oath on a Thursday with eleven strangers, and has bought a hat to go with it.`],
      missed: () => ['The clerk has been moved to pensions. The new one reads things.'],
    },
    {
      key: 'parish', size: 'small',
      can: (_z, h) => CLERGY.has(h.role),
      label: () => '"They kept a book over there. I will write to the priest."',
      hint: () => 'A baptism, a date and a seal. An office likes a seal.',
      able: (z) => `can write to the old parish for ${z.self ? his(z.who) : `${z.about.first}'s`} papers`,
      odds: () => 0.84,
      what: (z) => `wrote to the old parish for ${z.self ? 'his' : `${booked(z)}'s`} papers`,
      good: (_c, z) => loseTrait(z.about, 'offtheboat'),
      bad: () => false,
      told: (z) => [`The answer took five weeks and had a pressed flower in it. The office liked the seal. ${z.about.first} took the oath on a Thursday.`],
      missed: () => ['The answer took five weeks. The church burned down in 1908, and the book was in it.'],
    },
    {
      key: 'lawyer', size: 'small', cost: (z) => z.t.cost,
      can: () => true,
      label: (z) => `"Get a lawyer who does nothing else." (${money(z.t.cost)})`,
      hint: () => 'He writes them so many letters that they begin to dread the post.',
      able: () => 'will pay for an immigration lawyer',
      odds: () => 0.78,
      what: (z) => `paid a lawyer to put ${z.self ? 'his' : `${booked(z)}'s`} papers right`,
      tried: (z) => `paid a lawyer over ${z.self ? 'his' : `${booked(z)}'s`} papers`,
      good: (_c, z) => loseTrait(z.about, 'offtheboat'),
      bad: () => true,
      told: () => ['The lawyer wrote eleven letters, each more polite than the last. The twelfth was from them. It said the matter was closed.'],
      missed: () => ['The lawyer says these things take time. He says it once a month, and sends a bill for saying it.'],
    },
  ],
  worse: (_c, z) => `${nm(z.about)} has to go down to the immigration office on the first of every month and sign ${his(z.about)} name. It is not ${his(z.about)} name.`,
};

// ---------------------------------------------------------------- the parish

/** What is wrong with the church this year. */
export const PARISH: { thing: string; ask: (p: Person) => string; yes: string; done: (p: Person) => string }[] = [
  { thing: 'boiler', ask: () => 'The boiler in the parish school burst on Tuesday, and the Sisters are teaching in their coats.', yes: '"Tell the Sisters to take their coats off."',
    done: (p) => `There is a brass plate on the new boiler with your name on it and a word in Latin that nobody will translate for you. The Sisters have taken their coats off. ${brief(p)} says they were not what you would call grateful before, either.` },
  { thing: 'roof', ask: (p) => `The roof of the church has let in the rain since Palm Sunday. ${He(p)} has been saying the ten o'clock Mass round a bucket.`, yes: '"Buy the slates. Good ones."',
    done: () => 'The roof is dry, and the bucket is in the vestry with flowers in it. An old woman stopped you on the steps to say she had liked the sound.' },
  { thing: 'bell', ask: () => 'The bell has a crack in it. It sounds like somebody dropping a tray, and at the last two funerals people laughed.', yes: '"Then we will have a bell."',
    done: () => 'It came over on a boat with your name round the inside of the rim, where only the pigeons can read it. You can hear it in four neighbourhoods. One of them has complained.' },
  { thing: 'organ', ask: () => 'Mice have been in the organ. It has lost everything below the middle, and there is a bishop coming.', yes: '"Get the man in. And a cat."',
    done: () => 'The organ has its bottom half again. The Bishop said it was very loud, and that is being taken as praise. The cat has been given a name, and it is yours.' },
];
const part = (z: Z) => pick(PARISH, z.t.v);
const holder = (z: { w: Z['w'] }, p: Person) => turfOf(z.w, p.hood);
const steeple: KindDef = {
  key: 'steeple', days: [30, 60],
  title: (z) => `The church ${part(z).thing}`,
  topic: (z) => `the church ${part(z).thing}`,
  line: (z) => [part(z).ask(z.who)],
  ask: (z) => [
    `${part(z).ask(z.who)} The man wants ${money(z.t.cost)}. The diocese says it has no money, and everybody in the parish knows that the diocese has money.`,
    `${part(z).ask(z.who)} ${He(z.who)} has raised thirty-one dollars and a button. It takes ${money(z.t.cost)}.`,
  ],
  find: (c, p) => (CLERGY.has(p.role) && !(c.w.troubles ?? []).some((t) => t.kind === 'steeple' && t.who === p.id) ? { cost: price(c.w, 350) } : undefined),
  over: (z) => !CLERGY.has(z.who.role),
  ways: [
    {
      key: 'men', size: 'large',
      can: (z, h) => h.role === 'unionman' || (inLife(h) && !!friendIn(z.w, h, ['union'])),
      label: () => '"There are nine men at the union hall who owe somebody a Saturday."',
      hint: (z, h) => { const f = friendIn(z.w, h, ['union']); return `${f && !f.self ? `${titled(f)} will send them. ` : ''}Their own ladders, and no bill.`; },
      able: (z) => `can have the church ${part(z).thing} seen to by men from the hall`,
      odds: () => 0.88,
      what: (z) => `sent nine men from the union hall to mend his church ${part(z).thing}`,
      good: () => undefined,
      bad: () => false,
      told: (z) => [`Nine men came on the Saturday with their own ladders. ${titled({ p: z.who })} gave them lunch, and heard three confessions he had not been expecting.`],
      missed: () => ['They came on the Saturday, and stood underneath it with their hands on their hips, and gave him a price.'],
    },
    {
      key: 'feast', size: 'large', stat: 'presence',
      can: (z, h) => inLife(h) && h.rank !== 'associate' && h.outfitId === holder(z, z.who)?.id,
      label: () => '"The feast is next month. The wheel and the sausage stands can pay for it."',
      hint: (_z, h) => `Presence ${skill(h, 'presence')}. It is your street, and the stands are yours. They will grumble.`,
      able: () => 'can give the feast money to the church this year',
      odds: (_z, h) => oddsOf(h, 'presence', 0.72, 0.025),
      what: (z) => `gave the feast money to his church ${part(z).thing}`,
      good: () => undefined,
      bad: () => false,
      told: (z) => [`The wheel took more on the Saturday than the plate takes in a year. ${titled({ p: z.who })} blessed the wheel. He did not ask why it always stopped where it did.`],
      missed: () => ['It rained on the feast from the first band to the last. They sold four sausages, and one of those came back.'],
    },
    {
      key: 'pay', size: 'large', cost: (z) => z.t.cost,
      can: () => true,
      label: (z) => `${part(z).yes} (${money(z.t.cost)})`,
      hint: () => 'The whole parish will know who paid. They always say they won\'t tell.',
      able: (z) => `will pay for the church ${part(z).thing}`,
      what: (z) => `paid for his church ${part(z).thing}`,
      good: (c, z, h) => { h.rep.honour = Math.min(100, h.rep.honour + 3); h.rep.generosity = Math.min(100, h.rep.generosity + 3); if (inLife(h) && h.outfitId !== null) moveSentiment(c.w, z.who.hood, h.outfitId, 3, 0); },
      told: (z) => [part(z).done(z.who)],
    },
  ],
  worse: (_c, z) => `${titled({ p: z.who })} says the ten o'clock Mass in the school hall now. People like it better there. That is what he minds.`,
};

// ---------------------------------------------------------------- a policeman with a bad post

/** A rival's place that would look well in the paper with its door off. */
function raidable(z: Z, h: Person): Venue | undefined {
  if (!inLife(h) || h.outfitId === null) return undefined;
  const mine = z.w.outfits[h.outfitId];
  return z.w.venues.filter((v) => v.owner !== undefined && v.owner !== h.outfitId && !!v.racket && !shutUp(z, v) && (v.hood === z.who.hood || mine?.turf.includes(v.hood))).sort((a, b) => b.tier - a.tier || a.id - b.id)[0];
}
const post: KindDef = {
  key: 'post', days: [40, 70],
  title: () => 'A bad post',
  topic: (z) => `${his(z.who)} post`,
  line: (z) => [`They have ${him(z.who)} on nights at the ferry slip, in a box without a door.`],
  ask: (z) => [
    `They have had ${him(z.who)} on nights at the ferry slip since the spring, in a box without a door. ${He(z.who)} once wrote down a captain's brother-in-law for spitting. That was all it was.`,
    `${He(z.who)} is ${age(z.w, z.who)}, and ${his(z.who)} whole beat is a gasworks and a goat. Other men have avenues. ${He(z.who)} would like an avenue.`,
  ],
  find: (c, p) => ((p.role === 'patrolman' || p.role === 'detective') && age(c.w, p) < 58 && !(c.w.troubles ?? []).some((t) => t.kind === 'post' && t.who === p.id) ? { cost: 0 } : undefined),
  over: (z) => !POLICE.has(z.who.role),
  ways: [
    {
      key: 'move', size: 'small',
      can: (z, h) => h.role === 'captain' || !!friendIn(z.w, h, ['captain', 'commissioner', 'detectives']),
      label: (z, h) => { const f = friendIn(z.w, h, ['captain', 'commissioner', 'detectives']); return f && !f.self ? `"${titled(f)} and I have lunch. I will mention the ferry."` : '"I can use a man on the day desk."'; },
      hint: () => 'A transfer is a line on a sheet of paper. Somebody has to want to write it.',
      able: (z) => `can have ${him(z.who)} moved`,
      odds: () => 0.92,
      what: () => 'got him moved to a better post',
      good: (_c, z) => { z.who.standing = Math.min(100, z.who.standing + 1); },
      bad: () => false,
      told: (z) => [`${nm(z.who)} starts on Monday somewhere with a stove and a window. You can see the window from the avenue. You can see ${him(z.who)} in it, looking out.`],
      missed: () => ['It has been written down. It has been written down in pencil.'],
    },
    {
      key: 'ward', size: 'small',
      can: (z, h) => CITY.has(h.role) || (inLife(h) && !!friendIn(z.w, h, ['ward', 'council', 'mayor'], z.who.hood)),
      label: () => '"The ward can ask for you. The ward has asked for stranger things."',
      hint: (z, h) => { const f = friendIn(z.w, h, ['ward', 'council', 'mayor'], z.who.hood); return `${f && !f.self ? `${titled(f)} writes the letter. ` : ''}Headquarters does not like it, and does it.`; },
      able: () => 'can have the ward ask for a transfer',
      odds: () => 0.84,
      what: () => 'had the ward ask for him to be moved',
      good: (_c, z) => { z.who.standing = Math.min(100, z.who.standing + 1); },
      bad: () => false,
      told: (z) => [`The letter said that the merchants of the avenue wanted ${nm(z.who)} back. ${He(z.who)} had never been there. ${He(z.who)} has it now, both sides of the street.`],
      missed: () => ['Headquarters wrote back to say that the ferry slip was a position of trust.'],
    },
    {
      key: 'pinch', size: 'large',
      can: (z, h) => !!raidable(z, h),
      label: (z, h) => `"Be at ${raidable(z, h)?.name ?? 'the place'} on Thursday at ten. Bring a photographer."`,
      hint: (z, h) => { const v = raidable(z, h); return `It belongs to ${z.w.outfits[v?.owner ?? -1]?.name ?? 'somebody else'}. Shut for a month, and ${he(z.who)} is in the paper. They may ask how ${he(z.who)} knew.`; },
      able: (z, h) => `can give ${him(z.who)} an arrest that would get into the paper`,
      odds: () => 0.84,
      what: (z, h) => `gave him ${raidable(z, h)?.name ?? 'an arrest'} on a plate`,
      good: (c, z, h) => {
        const v = raidable(z, h); if (!v) return;
        v.closedUntil = c.w.day + c.rng.int(22, 34);
        const o = c.w.outfits[v.owner!]; if (o && h.outfitId !== null) { addOutfitHeat(o, 4); if (c.rng.chance(0.35)) (o.grudges ??= {})[h.outfitId] = (o.grudges[h.outfitId] ?? 0) + 7; }
        z.who.standing = Math.min(100, z.who.standing + 4);
      },
      bad: () => false,
      told: (z) => [`${nm(z.who)} took the door off at five past ten and had ${his(z.who)} picture taken holding it. ${He(z.who)} has an avenue now. ${He(z.who)} has the picture in ${his(z.who)} hat.`],
      missed: (z) => [`Somebody had told them. ${nm(z.who)} took the door off, and there was a man inside tuning a piano.`],
    },
  ],
  worse: (_c, z) => `${nm(z.who)} is still on nights at the ferry slip. ${He(z.who)} has brought a door from home.`,
};

// ---------------------------------------------------------------- nothing for Sunday

/** Somebody the reader would like to read about, who is not a friend of the man doing the telling. */
function worthReading(z: Z, h: Person): Person | undefined {
  if (!inLife(h) || h.outfitId === null) return undefined;
  const g = z.w.outfits[h.outfitId]?.grudges ?? {};
  return Object.values(z.w.outfits).filter((o) => !o.dissolved && o.id !== h.outfitId && isAlive(P(z.w, o.boss))).sort((a, b) => (g[b.id] ?? 0) - (g[a.id] ?? 0) || a.id - b.id).map((o) => P(z.w, o.boss)!)[0];
}
const column: KindDef = {
  key: 'column', days: [12, 22],
  title: () => 'Nothing for Sunday',
  topic: () => 'page three',
  line: (z) => [`${He(z.who)} has a hole on page three on Sunday and nothing to put in it.`],
  ask: (z) => [
    `${He(z.who)} has a hole on page three on Sunday. What ${he(z.who)} has got for it is a duck that walked into a bank, and they have already run the duck.`,
    `The other paper has had the best of it three weeks running. ${He(z.who)} was told so upstairs, by a man who did not ask ${him(z.who)} to sit down. ${He(z.who)} needs something for Sunday.`,
  ],
  find: (c, p) => (['editor', 'reporter'].includes(p.role) && !(c.w.troubles ?? []).some((t) => t.kind === 'column' && t.who === p.id) ? { cost: price(c.w, 80) } : undefined),
  over: (z) => !['editor', 'reporter'].includes(z.who.role),
  ways: [
    {
      key: 'rival', size: 'large',
      can: (z, h) => !!worthReading(z, h),
      label: (z, h) => { const q = worthReading(z, h); return `"Ask somebody where ${q ? nm(q) : 'he'} was on the night of the fire. Any fire."`; },
      hint: (z, h) => { const q = worthReading(z, h); return `${q ? nm(q) : 'He'} gets read about over breakfast, and so do ${q ? his(q) : 'his'} people. It could get back to you.`; },
      able: () => 'can give the paper somebody to write about',
      what: (z, h) => { const q = worthReading(z, h); return `gave him ${q ? nm(q) : 'a name'} for page three`; },
      good: (c, z, h) => {
        const q = worthReading(z, h); if (!q) return;
        addHeat(q, 8); if (q.outfitId !== null) addOutfitHeat(c.w.outfits[q.outfitId], 5);
        if (c.rng.chance(0.22)) remember(c.w, q.id, h.id, { kind: 'betrayal', act: 'sold_out', w: 10 });
      },
      told: (z, h) => { const q = worthReading(z, h); return [`It ran on Sunday with a map. There were three fires on the map. ${q ? nm(q) : 'The man in it'} has cancelled ${q ? his(q) : 'his'} subscription, in person.`]; },
    },
    {
      key: 'budget', size: 'large',
      can: (_z, h) => CITY.has(h.role),
      label: () => '"I am going to lunch. There is a budget on my desk."',
      hint: () => 'Nobody gave it to anybody.',
      able: () => 'could leave a budget lying on a desk',
      what: () => 'left a budget where it could be read',
      good: (_c, z) => { z.who.standing = Math.min(100, z.who.standing + 2); },
      told: () => ['Eleven hundred dollars for a flagpole. It ran for nine days, and there is a different man doing the flagpoles.'],
    },
    {
      key: 'hams', size: 'small', cost: (z) => z.t.cost,
      can: () => true,
      label: (z) => `"Come by on Saturday with a photographer. We are giving away hams." (${money(z.t.cost)})`,
      hint: () => 'Nobody was giving away hams until just now.',
      able: () => 'could lay on something with hams',
      what: () => 'laid on forty hams for his Sunday page',
      good: (c, z, h) => { h.rep.generosity = Math.min(100, h.rep.generosity + 3); if (inLife(h) && h.outfitId !== null) moveSentiment(c.w, h.hood, h.outfitId, 1.5, 0); void z; },
      told: () => ['Page three. Forty hams, a line round the block, and you, holding one of them like a baby. The caption calls you a sportsman.'],
    },
  ],
  worse: (_c, z) => `They ran the duck again. It was very popular, and ${nm(z.who)} has been told to find another duck.`,
};

export const MORE_KINDS: KindDef[] = [robbed, gone, cards, quarrel, papers, steeple, post, column];
