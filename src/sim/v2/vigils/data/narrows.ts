// The Narrows. Eleven at night to five in the morning in an open boat: out past the cutter's light, over the bar, a schooner that has been sold
// twice, and home on a tide that's running out from under him. How low does he dare to sit in the water? And there's a second question in the
// boat all night. A year ago somebody told the pilot's brother that it was flat calm. No boatman says that. Whoever says it, says it about
// everything, and the pilot has heard the dead man do the voice. So `heard` is who has said it where the pilot could hear: nobody, the
// sender, or the player himself. `told` is what the player answered when he was asked.
//
// The tide goes by the clock alone. Each word for a depth (ankle, knee, thigh, waist, chest) is exactly what one more load wants under it, so
// that anybody who has been told both can work it out: a hundred cases want the thigh, and it's at the thigh until three.
import '../../../cards/family/card';
import { Bond, Dread, Esteem, Gain, Health, Heat, Name, Owes, Result, Slight, Wound } from '../../../cards/results';
import { addWords } from '../../../cards/say';
import type { Stage, When } from '../../../cards/stage';
import { atOdds, Close, kinTo, outranks, RING } from '../../../directors/close';
import { Later, NotePart, OutfitPart, PersonPart, ReasonPart, SumPart } from '../../../directors/parts';
import { die } from '../../../life';
import { rankValue } from '../../../outfits';
import type { Person, World } from '../../../types';
import { age, feel, isLawman, kinWord, P, parents, siblings } from '../../../world';
import { era, free, me } from '../../kit';
import { arrival, by, DeadPart, notIn, sum } from '../../scenes/cast';
import { Dies, Noise, Talk } from '../../scenes/results';
import { Ends, Keeps, Logs, Moves, Notices, Passes, Tally, To, Uses, Vigil, type Play, type VigilAnswer } from '../kit';

// ---------------------------------------------------------------- who

const OFFICE = ['priest', 'bishop', 'child', 'student', 'judge', 'prosecutor', 'politician', 'warden', 'guard', 'agent', 'runner', 'enforcer', 'earner', 'bookmaker', 'fixer', 'boss'];
const honest = (w: World, p: Person) => free(w, p) && p.outfitId === null && p.houseId !== me(w).houseId && !kinWord(w, me(w), p) && !isLawman(w, p) && !OFFICE.includes(p.role);
/** Whoever still has the kitchen: nobody in the life, and nobody's policeman. */
const atHome = (w: World, p: Person) => free(w, p) && p.outfitId === null && p.houseId !== me(w).houseId && !isLawman(w, p);
/** Whoever was in the boat with him as a child: a grown brother or sister, by a mother or a father who's still in the kitchen. */
export const inTheBoat = (w: World, p: Person) => siblings(w, p).filter((q) => honest(w, q) && age(w, q) >= 18 && age(w, q) < 60 && parents(w, q).some((r) => atHome(w, r) && r.children.includes(p.id)));
/** Whoever could be got out of bed for a boat: a grown man with nobody of his own, whose people are still about. */
export const lostAtSea = (p: Person, w: World) => p.sex === 'm' && honest(w, p) && age(w, p) >= 18 && age(w, p) < 44 && !(P(w, p.spouse) && P(w, p.spouse)!.died === undefined) && !p.children.some((k) => w.people[k]?.died === undefined) && inTheBoat(w, p).length > 0;

/** The family that it happened to, and the one who sent him. The story casts them by the same names. */
export const FAMILY = {
  pilot: new Close([RING.siblings], { to: 'brother', life: false, age: [18, 61], never: [], also: (p, { w }, so) => inTheBoat(w, w.people[Number(so.brother)]).includes(p), better: (p) => (p.role === 'dockworker' ? 5 : 1) }),
  keeper: new Close([RING.parents], { to: 'pilot', age: [30, 120], never: [], also: (p, { w }, so) => atHome(w, p) && p.children.includes(Number(so.brother)), better: (p) => (p.sex === 'f' ? 9 : 1) }),
  // whoever speaks for him; or else the best that he has; or else a friend. Never the boss, who'd have had somebody else's stairs to sit on
  sender: new Close([(w, p) => [P(w, p.capo), P(w, p.sponsor)], RING.men, RING.friends, RING.mates], { life: true, age: [20, 74], never: [kinTo('brother'), (p, { w }) => w.outfits[p.outfitId!]?.boss === p.id], better: (p) => 1 + p.standing / 20 }),
};
/** Everybody else who's out there that night. */
export const CREW = {
  hand: new Close([RING.cousins, RING.siblings, RING.friends, RING.men, RING.nephews, RING.siblingsMates, RING.mates], { age: [18, 64], never: [outranks, atOdds, kinTo('sender'), kinTo('brother')], also: notIn('pilot', 'keeper', 'sender', 'brother') }),
  rival: new PersonPart({ life: true, age: [21, 64], also: (p, { w }) => p.outfitId !== me(w).outfitId && !kinWord(w, me(w), p) && w.outfits[p.outfitId!]?.boss !== p.id }),
  them: new OutfitPart({ also: (o, { w }, so) => o.id === P(w, Number(so.rival))?.outfitId }),
  lampman: new PersonPart({ sex: 'm', life: false, roles: ['patrolman'], age: [20, 62] }),
};

// ---------------------------------------------------------------- the water

const TIDE = [74, 84, 90, 92, 88, 80, 70, 56, 46, 34, 22, 12, 4], WANTS: Record<number, number> = { 0: 10, 50: 26, 100: 42, 150: 60, 200: 80 };
const DEEP: readonly (readonly [number, string])[] = [[8, 'bootlace'], [25, 'ankle'], [41, 'knee'], [59, 'thigh'], [79, 'waist'], [100, 'chest']];
const body = (n: number) => DEEP.find(([top]) => n <= top)![1], tide = (at: number) => TIDE[Math.min(TIDE.length - 1, at)];
const play = (s: Stage) => s as Play, load = (s: Stage) => Number(s.x.load ?? 0);
const floats = (s: Stage, more = 0) => tide(play(s).at) + more >= WANTS[load(s)];
const COUNT: Record<number, string> = { 0: 'nothing', 50: 'fifty cases', 100: 'a hundred cases', 150: 'a hundred and fifty cases', 200: 'two hundred cases' }, CARD: Record<number, string> = { 50: 'c50', 100: 'c100', 150: 'c150', 200: 'c200' };
addWords({
  nwdeep: (s) => body(tide(play(s).at ?? 0)), nwsky: (s) => (s.x.liner === 'yes' && play(s).at >= 7 ? 'A long way behind you there\'s something on the edge of the sea, lit up like an hotel.' : s.x.light === 'yes' ? 'There\'s a line of grey over the city that might be cloud.' : 'Over the city there isn\'t a light on, except at the bakers\'.'),
  nwCases: (s) => { const n = COUNT[load(s)]; return n.charAt(0).toUpperCase() + n.slice(1); }, nwwants: (s) => body(WANTS[load(s)]), nwcases: (s) => COUNT[load(s)],
  nweta: (s) => play(s).clock[Math.min(12, play(s).at + 2)], nwthen: (s) => body(tide(play(s).at + 2)),
});
/** Cases in, or cases over the side. */
const puts = (s: Stage, n: number) => { const q = play(s), had = load(s), now = Math.max(0, Math.min(200, had + n)); if (had) q.uses(CARD[had]); s.x.load = now; if (now) q.gets(CARD[now]); };
class Cases extends Result { constructor(readonly by: number) { super(); } run(s: Stage) { puts(s, this.by); } }
/** Another fifty. With four of the schooner's people on the rope every other one goes in without his noticing the time. */
const aboard = (s: Stage) => { if (s.x.quick !== 'yes' || load(s) === 100) play(s).pass(); puts(s, 50); s.x.place = 'ship'; };
const leg = (k: string) => new Keeps('leg', k), at = (k: string) => new Keeps('place', k);
const steered = 'bow:pilot', both = 'crew:both';
/** What the bar puts in over the side: the lower she sits, the more of it. */
const FAST: Record<number, number> = { 0: 8, 50: 14, 100: 28, 150: 48, 200: 78 }, SLOW: Record<number, number> = { 0: 3, 50: 7, 100: 16, 150: 32, 200: 58 };
const ships = (s: Stage, fast: boolean) => (fast ? FAST : SLOW)[load(s)] + (s.x.bow === 'pilot' ? 0 : 10) + (s.x.follow === 'yes' ? -8 : 0);
const wet = (fast: boolean) => new Moves('boat', (s) => ships(s, fast));
/** With everything in her that she'd take, whoever runs the bar brings it home with him. Nobody can bail that fast. */
const brims = (s: Stage) => { if (load(s) >= 200) play(s).add('boat', 30); };
/** The rest of the way in, with whatever she's got in her. */
const home = (s: Stage) => {
  const n = load(s); if (s.x.fate === 'drowned' && s.x.lied === 'yes') return 'calm';
  if (s.x.shared === 'yes' && n > 0) return 'shared';
  if (s.x.fate === 'aboard' && n <= 50) return 'coat'; if (n === 0) return 'fishing';
  return n >= 200 ? 'all' : n >= 100 ? 'load' : 'half';
};
/** Up to the pier. If somebody is waiting on it with an umbrella, there's that as well. */
const lands = (s: Stage) => { if (s.x.crew === 'ashore' && !play(s).seen('pier')) play(s).to('pier'); else play(s).end(home(s)); };
/** He has said it, and the pilot was listening. */
const says = (who: 'sender' | 'you') => (s: Stage) => { if (s.x.bow !== 'pilot' || s.x.heard === 'sender') return; s.x.heard = who; play(s).note(who === 'you' ? `You said it yourself tonight: flat calm. {pilot} turned round to see who it was.` : `{sender} said it out loud: flat calm. {pilot} heard {sender.him}.`); };
const learn = (key: string, ...lines: string[]) => (s: Stage) => { s.x[key] = 'yes'; for (const l of lines) play(s).note(l); };
const MARKS = learn('marks', `On the flats it's up to your waist at two, your thigh from half past two until three, and your knee at half past three. After that you could walk.`, `Fifty cases, and she wants the knee. A hundred, the thigh. A hundred and fifty, the waist. Two hundred, the chest.`);
/** One of the few things that he'll be asked tonight. After the last of them it's the bar. */
const asked = (s: Stage) => { const n = Number(s.x.asks ?? 0) - 1; s.x.asks = n; if (n <= 0) s.x.leg = s.x.crossed === 'yes' ? 'ship' : 'bar'; };
/** Out over the bar, one way or another. Somebody who has only been paid says his first word there. */
const bar = (s: Stage) => (s.x.crossed === 'yes' ? 'ship' : s.x.crew === 'both' ? 'sick' : 'wave');
const over = (s: Stage) => { s.x.crossed = 'yes'; s.x.place = 'ship'; play(s).add('boat', s.x.bow === 'pilot' ? 7 : 15); const talks = s.x.came === 'paid' && s.x.bow === 'pilot'; if (talks) s.x.asks = 1; s.x.leg = talks ? 'talk' : 'ship'; };
/** What there is on the way home: somebody shouting, if it has gone wrong for the other boat, and then what the pilot came for. */
const asksHim = (s: Stage) => { s.x.leg = s.x.bow === 'pilot' && s.x.told === 'no' ? 'name' : 'home'; };
const after = (s: Stage) => { if (s.x.fate === 'sunk') s.x.leg = 'shout'; else asksHim(s); };
/** The pilot was in the other boat, and it has gone down. */
const aboards = (s: Stage) => { if (s.x.came !== 'theirs') return; const q = play(s); s.x.bow = 'pilot'; q.comes(s.n('pilot')); q.v.g.tide = tide(q.at); q.note(`{pilot} got in over the stern by {pilot.self}, with no boots on, and went up to the bow without being asked.`, s.n('pilot')); };
/** Out of the sea. If the pilot was in the other boat he gets in over the stern, by himself, and goes forward without being asked. */
const fetched = (s: Stage) => { const q = play(s); if (s.x.fate === 'aboard') q.comes(s.n('rival')); aboards(s); asksHim(s); };
/** What was said in the boat, on the last page. And the schooner goes home, with whoever sails her. */
const tell = (s: Stage) => {
  const q = play(s), told = String(s.x.told), captain = s.p('captain'); if (captain) captain.away = { since: s.w.day, until: s.w.day + 3650, why: 'a schooner', where: 'at sea' };
  if (told === 'sender') q.mark(`{pilot} has got the name that {pilot.he} came for: {sender.name}.`); else if (told === 'me') q.mark(`{pilot} asked who told {pilot.his} brother that it was flat calm, and you said that it was you.`);
  else if (told === 'cold') q.mark(`{pilot} didn't say another word, all the way in.`); else if (told === 'lied') q.mark(`You told {pilot} that you never found out.`); else if (s.x.heard === 'sender') q.mark(`{pilot} has heard {sender} say it.`); else q.mark(`{pilot} still wants to know who it was.`);
};

export const NARROWS = new Vigil('narrows', {
  name: 'The Narrows', about: 'A ship outside, a tide running out, and a pilot who wants a name. How low do you dare to sit in the water?',
  cast: {
    brother: new DeadPart((p, { w }) => p.cause === 'drowned' && p.sex === 'm' && inTheBoat(w, p).length > 0, { better: (p) => p.died! }),
    ...FAMILY, ...CREW,
    came: new ReasonPart({ ready: () => 3, paid: () => 2, theirs: () => 2 }), crew: new ReasonPart({ both: () => 3, ashore: (_c, so) => (so.came === 'theirs' ? 0 : 1) }),
    over: new NotePart(({ w }, so) => { const p = P(w, Number(so.sender)), you = me(w); return p && p.outfitId === you.outfitId && rankValue(p.rank) > rankValue(you.rank) ? 'yes' : 'no'; }),
    fifty: new SumPart(({ w }) => Math.max(era(w, 380), Math.min(era(w, 3000), Math.round(me(w).wealth / 50 / 10) * 10))), again: sum(150),
  },
  later: { captain: new Later() },
  title: 'The Narrows', where: 'The mouth of the harbour, {now}, and no moon',
  clock: ['11', '11:30', '12', '12:30', '1', '1:30', '2', '2:30', '3', '3:30', '4', '4:30', '5'],
  clockTip: 'Half hours. The tide turns at about one, and after that there\'s less water on the flats every time that you look. It\'s light by five.',
  gauges: {
    tide: { label: 'On the flats', tip: 'How deep it is on the flats, against somebody standing there. The more that you\'re carrying, the deeper she wants it. Without a pilot you can\'t tell from here.', start: 0, words: [[0, 'nobody can say'], [8, 'mud'], [25, 'to the ankle'], [41, 'to the knee'], [59, 'to the thigh'], [79, 'to the waist'], [100, 'to the chest']], red: ['below', 26] },
    lamp: { label: 'The cutter\'s light', tip: 'How near the searchlight is. Whoever\'s holding it goes where there\'s a noise, or a light, or a boat in the channel.', start: 12, words: [[24, 'a long way off'], [49, 'on the other side'], [74, 'coming round'], [100, 'very close']], red: ['above', 64] },
    boat: { label: 'Sea in the boat', tip: 'What has come in over the side. The lower she sits, the more of it comes. Somebody with a bucket can keep it down, if they aren\'t doing anything else.', start: 4, words: [[14, 'damp'], [34, 'over your shoes'], [59, 'over the boards'], [84, 'up to the seats'], [100, 'she\'s going']], red: ['above', 59] },
  },
  things: {
    tea: { label: 'A flask of tea', tip: 'It\'s hot, and there\'s only one. There\'ll be more than one person tonight who could do with it.' },
    lantern: { label: 'A lantern, in a sack', tip: 'It\'s lit. With the sack off, everybody could see where you are, and that goes for everybody.' },
    coat: { label: 'Your coat', tip: 'It\'s the only dry thing in the boat.' },
    line: { label: 'A lead on a string', tip: 'You let it down, and it tells you how deep it is. It takes half an hour to do it properly, and the tide doesn\'t wait while you do.' },
    c50: { label: 'Fifty cases', tip: 'She hardly knows that they\'re there. Over the flats she\'d want it up to the knee.' },
    c100: { label: 'A hundred cases', tip: 'It\'s what she was built to carry, if she\'d been built to carry it. Over the flats she\'d want it up to the thigh.' },
    c150: { label: 'A hundred and fifty cases', tip: 'You can wash your hands without leaning over. Over the flats she\'d want it up to the waist.' },
    c200: { label: 'Two hundred cases', tip: 'It\'s more whisky than boat. Over the flats she\'d want it up to the chest, and it\'s only that deep until half past one.' },
  },
  sets: (s) => {
    s.x.captain ??= arrival(s.c, { role: 'idle', heritage: 'anglo', ages: [41, 60] });
    Object.assign(s.x, { load: 0, leg: 'talk', asks: s.x.came === 'ready' ? 2 : 0, heard: 'no', told: 'no', cold: 'no', fate: 'about', place: 'harbour', bow: s.x.came === 'theirs' ? 'hand' : 'pilot' });
    s.gets('tea'); s.gets('lantern'); s.gets('coat'); if (s.x.came === 'theirs') s.gets('line'); else { s.comes(s.n('pilot')); s.v.g.tide = tide(0); }
    if (s.x.crew === 'both') s.comes(s.n('sender')); s.comes(s.n('hand'));
    s.note(`{sender.name} told {brother.name} that it was flat calm, the night that he was drowned. It wasn't. {pilot} knows what was said, and doesn't know who said it.`, s.n('sender'));
    s.note(`{pilot} was asked first that night, and sent word that {pilot.he} had a cold.`, s.n('pilot'));
  },
  first: 'start', hub: (s) => { const k = String(s.x.leg); return k === 'talk' ? (Number(s.x.asks) > 0 ? 'talk' : bar(s)) : k === 'bar' ? bar(s) : k; },
  hour: (s) => { if (s.at >= 9) s.x.light = 'yes'; s.v.g.tide = s.x.bow === 'pilot' ? tide(s.at) : 0; s.add('lamp', 2); if (s.x.place !== 'harbour') s.add('boat', s.x.bails === 'yes' ? -9 : -3); },
  beats: {
    start: {
      words: [
        ['came:ready', `Eleven o'clock. {pilot.first} is standing in the bow with {pilot.his} back to you, and that's all that you'll see of {pilot.him} until it gets light: a back, and an arm. When it goes out to the left, you go left. [crew:both? {sender.first} is amidships in {sender.his} good overcoat, under an umbrella.|{sender.first} is staying with the trucks. {sender.He} waves from the end of the pier, the way that people do to a liner.]\n\nThere are three ways through the Narrows. The channel's deep and quick, and the cutter's lying in it with a searchlight. The flats are dark, and for some of the night they're under water. And there's the wreck side, where they found {brother.first}.`],
        ['came:paid', `Eleven o'clock. {pilot.first} counted your money twice on the pier, got into the bow, and turned {pilot.his} back on you. An arm goes out to the left, and you go left. [crew:both? {sender.first} is amidships in {sender.his} good overcoat, under an umbrella.|{sender.first} is staying with the trucks. {sender.He} waves from the end of the pier, the way that people do to a liner.]\n\nThere are three ways through the Narrows. The channel's deep and quick, and the cutter's lying in it with a searchlight. The flats are dark, and for some of the night they're under water. And there's the wreck side, where they found {brother.first}.`],
        `Eleven o'clock. {hand.first} is in the bow with a lump of lead on a string. You let it down, and it tells you how deep it was a moment ago. {sender.first} is amidships in {sender.his} good overcoat, under an umbrella. {pilot.first}'s boat isn't at the other pier any more, and there's a light on in the {keeper.last} kitchen.\n\nThere are three ways through the Narrows. The channel's deep and quick, and the cutter's lying in it with a searchlight. The flats are dark, and for some of the night they're under water. And there's the wreck side, which nobody does without a pilot.`,
      ],
      noise: 'water',
      answers: {
        chan: { say: `Take the channel.`, hint: `You'd be through it by half past eleven. All that you've got in the boat so far is a flask of tea.`, spot: 'channel', does: [new Passes(), new Moves('lamp', 14), at('channel'), new To('cutter')] },
        flats: { say: `Take the flats.`, hint: `An hour, in the dark, and nobody would know that you'd gone.`, spot: 'flats', does: [new Passes(2), at('flats'), (s) => { if (s.x.bow === 'pilot') { MARKS(s); s.x.asks = s.x.came === 'ready' ? 2 : 0; } }], ends: [[steered, `Halfway over there's a post, and {pilot.first} puts a hand on it as you go by. "That's your clock," {pilot.he} says. "When you come home, look at that, and don't look at your watch."`], ['!bow:pilot', `{hand.first} lets the string down, and pulls it up, and licks the lead. "Mud," {hand.he} says. "Four feet. No. Three." Nobody breathes until it's four again.`]] },
        wreck: { say: `Take the wreck side.`, if: steered, once: true, hint: `It's deep, and it's dark, and {pilot.he} knows it better than anybody.`, spot: 'wreck', does: [learn('refused', `{pilot} won't be told to go by the wreck side. It's where {brother} was found. It's as deep as you like there, all night.`), new To('start')], ends: `You put the tiller over. The arm doesn't move. You're still pointing at the wreck, and it's still pointing at the channel, and after a time it's you that gives way. "Not that side," says {pilot.first}. "It's deep enough. It isn't that."` },
      },
    },
    cutter: {
      title: 'The light', words: `Halfway down it all goes white. You can see every nail in the boat, and each other, which nobody had asked for. The cutter's lying across the fairway with her lamp on you, and somebody behind it is using a megaphone from thirty feet away.\n\nIt's {lampman.name}, who's a patrolman in {lampman.hood} when he isn't here. They were short of hands, and they've borrowed him for the year to hold the light. He has been sick, by the sound of it, and he isn't sure that he's finished.`,
      says: { who: 'lampman', t: `What are you after?` }, who: 'lampman', mood: 'uneasy', noise: 'flash',
      answers: {
        eels: { say: `"Eels."`, hint: `There isn't a rod in the boat. He might not look for one.`, why: 'Your cunning.', goes: [
          { odds: by('cunning', 0.42), does: [new Moves('lamp', -12), new Keeps('eels', 'yes'), leg('talk')], ends: `"Eels," he tells somebody, and you can hear the pencil. The light goes off you and on round. [crew:both? {sender.first} says in the dark that {sender.he} has never cared for them.|{hand.first} says in the dark that {hand.he}'d kill for one.]` },
          { does: [new Moves('lamp', 16), leg('talk')], ends: `"With what?" says {lampman.first}. You hold up the bucket. He thinks about it for longer than you'd like. "Mind how you go," he says, and the light goes on round, and then comes back to make sure.` },
        ] },
        tea: { say: `Throw him up the flask.`, hint: `It's the only hot thing for two miles. He'd remember who threw it.`, needs: 'tea', does: [new Uses('tea'), new Keeps('flask', 'lamp'), new Esteem('lampman', 'v2_narrows_tea', 10), new Moves('lamp', -8), leg('talk')], ends: `He misses it, and somebody else doesn't. "GOD BLESS YOU," says the megaphone, to the harbour, and to both sides of it.` },
        count: { say: `Hold up the bucket, and count.`, hint: `Whatever goes round comes round in the same time, if you've the patience.`, does: [learn('counted', `The cutter's light takes two minutes to go round. Every time, it stops on the clock at the fish market, because {lampman} wants to know when he can go home.`), leg('talk')], ends: `"Fishing," you shout, and he lets you have that. The light goes off you, and on round, and you're counting. A hundred and eighteen. A hundred and nineteen. And there it is again, over the fish market, looking at the clock.` },
      },
    },
    talk: {
      words: [
        [(s) => s.x.crossed === 'yes', `You're over the bar. "There," says {pilot.first}, to nobody, and {pilot.his} shoulders come down an inch. You could try {pilot.him} with a question, before they go up again.`],
        [(s) => s.x.crossed !== 'yes' && Number(s.x.asks) >= 2, `After that it's black water, and the engine, and {pilot.first}'s back. You could ask {pilot.him} something. {pilot.He} won't turn round, but {pilot.he}'ll answer. You've got as far as the bar.`],
        `The arm goes out, and you follow it, and something large goes by on the other side, sucking its teeth. {pilot.first} doesn't say what it was. You've time for one more, before you need all of {pilot.him}.`,
      ],
      answers: {
        marks: { say: `"How much water will there be, coming home?"`, if: '!marks:yes', hint: `Ask it now. At three in the morning you'd be doing sums with your feet wet.`, does: [MARKS, asked], ends: `{pilot.He} shows you a post that you hadn't seen. "That's your clock. It's up to your waist there at two. Your thigh from half past until three. Your knee, half past three. After that you can leave the boat where it is, and walk." Then {pilot.he} tells you what she wants under her, for every fifty.` },
        where: { say: `"How do you know where you are?"`, once: true, hint: `You may have to do it yourself before morning.`, does: [learn('gulls', `If a gull's sitting, there's water under it. If it's standing, there isn't.`, `Rough water's deep. It's the smooth bit that you want to be afraid of: there's something underneath, holding it flat.`), asked], ends: `"I don't," says {pilot.first}. "I know where I'm not." It takes {pilot.him} the next half mile to explain it, and most of it's about gulls.` },
        else: { say: `"What else is out tonight?"`, once: true, hint: `There's the cutter, and there's the other lot, and it's a big sea.`, does: [learn('liner', `The Liverpool boat's due in at four. She's as high as a street, and everything has to get out of her way, the cutter as well.`), asked], ends: `"Us. Them. Her," says {pilot.first}, and {pilot.he} means the cutter. "And the Liverpool boat, at four. You'll want to be in bed by then. She makes a hole in the water that you could lose a church in."` },
        him: { say: `"What was {brother.first} like?"`, once: true, hint: `{pilot.He} mightn't want to say. You'd have asked, though.`, does: [learn('voice', `{brother} could do anybody's voice. When he went out that night he told them at home that it was flat calm, and he did the voice. {pilot} would know it anywhere.`), new Esteem('pilot', 'v2_narrows_asked', 7), asked], ends: `The arm stays where it is. "He did voices," says {pilot.first}. "He'd come in, and he'd be the landlord. He'd be the priest. He did you." You ask what you were like. "Short," {pilot.he} says.` },
      },
    },
    cough: {
      at: [1, 4], if: (s) => s.x.bow === 'pilot' && ['talk', 'bar', 'ship'].includes(String(s.x.leg)) && s.x.place !== 'ship',
      words: `{hand.first} sneezes, and does it again, and then passes round a paper of cough drops that has been in the same pocket as the spark plugs.\n\n"Never had a cold in my life," says {pilot.first}, to the sea, and hands them on. After that {pilot.he} doesn't move at all, for a hundred yards or so, like somebody who has put a foot on a stair and felt it give.`,
      answers: {
        never: { say: `"Never?"`, hint: `You were told about one, once.`, does: [learn('nocold', `{pilot} says that {pilot.he} has never had a cold in {pilot.his} life.`), new Slight('pilot', 'v2_narrows_never', 3)], ends: `"Left," says {pilot.first}. You go left. You can't see that there was anything on the right.` },
        sweet: { say: `Take a cough drop.`, hint: `They look like something off the engine.`, does: [learn('nocold', `{pilot} says that {pilot.he} has never had a cold in {pilot.his} life.`)], ends: `It is something off the engine.` },
      },
    },
    sick: {
      title: 'The bar', words: `You hear it before you get to it. It's half a mile where the sea comes in over the sand, finds that there's no room, and stands up. She goes up one side with the engine racing, and down the other with your stomach still to come.\n\n{sender.first} has stopped holding the umbrella, and is holding the boat. {sender.He} has given back {sender.his} dinner, and after that {sender.his} lunch. "I don't understand it," {sender.he} says. "I looked out of the window at six. I said to them at home, I said, it's`,
      who: 'sender', mood: 'uneasy', noise: 'water',
      answers: {
        bucket: { say: `Put the bucket in {sender.his} hands.`, hint: `There's sea in the boat, and {sender.he} has got two hands.`, does: [new Keeps('bails', 'yes'), new Passes(3), over], ends: `"What's this?" says {sender.first}. It's a bucket. {sender.He} has seen them before, from the outside. [over:yes? Nobody has given {sender.him} one since {sender.he} was a {sender.boy}, and {sender.he} looks at you as though {sender.he}'d like to know your name.|{sender.He} gets the idea of it quite quickly, once the next one comes in.]` },
        tea: { say: `Put the flask in {sender.his} hands.`, needs: 'tea', hint: `It's hot, and there's a knack to the top.`, does: [new Uses('tea'), new Keeps('flask', 'sender'), new Passes(3), over], ends: `It takes {sender.him} as far as the ship to get the top off.` },
        roar: { say: `Open the engine right up.`, hint: `Nobody would hear a word that anybody said. They might hear the engine.`, noise: 'engine', does: [new Moves('lamp', 18), new Passes(3), over], ends: `You can see {sender.his} mouth going. Behind you, a long way off, the light stops, and thinks, and starts to come out after the noise.` },
        let: { say: `Let {sender.him} finish.`, hint: `It takes {sender.his} mind off {sender.his} stomach.`, does: [(s) => says('sender')(s), new Passes(3), over], ends: [[steered, `"flat calm," says {sender.first}. The arm in the bow stays where it is. It's the rest of {pilot.him} that has stopped.`], ['!bow:pilot', `"flat calm," says {sender.first}, and it goes by you on the right, all eleven feet of it.`]] },
      },
    },
    wave: {
      title: 'The bar', words: `You hear it before you get to it. It's half a mile where the sea comes in over the sand, finds that there's no room, and stands up. {pilot.first} has both arms out, and talks to you over {pilot.his} shoulder.\n\n"Who was that on the pier? With the umbrella."\n\nThat was {sender.name}, you say. {sender.He}'s looking after the trucks.\n\n"{sender.He} waved," says {pilot.first}. "You don't wave at a boat. You might as well wave at a hearse. The watchman told us that somebody waved at {brother.first}."`,
      noise: 'water',
      answers: {
        everybody: { say: `"{sender.He} waves at everybody."`, hint: `It's true. It isn't an answer.`, does: [(s) => says('sender')(s), new Passes(3), over], ends: `"Does {sender.he}," says {pilot.first}. {pilot.He} says it to the sea.` },
        city: { say: `"Half the city doesn't know that."`, hint: `You didn't know it yourself until now.`, why: 'Your cunning.', goes: [
          { odds: by('cunning', 0.4), does: [new Passes(3), over], ends: `"No," says {pilot.first}. "They don't get told." And both the arms go to the right, hard, and you've something else to think about.` },
          { does: [(s) => says('sender')(s), new Passes(3), over], ends: `"This one's had time to find out," says {pilot.first}.` },
        ] },
        quiet: { say: `Mind the sea, and say nothing.`, hint: `{pilot.He} can hear that as well.`, does: [new Passes(3), over, new Keeps('waved', 'yes')], ends: `You get over it. Nobody's proud of how.` },
      },
    },
    ship: {
      title: 'Sold twice', words: [
        ['came:theirs', `One lamp, a long way up. Under it there's a side of wet wood, and the noise of a pump with a crack in it. There's a boat there already, with a good deal in it, and {rival.name} of {them} is standing on top in a very nice hat. In the bow there's a back that you know. {pilot.first} doesn't turn it round.\n\n"You'll have to wait for the next cab," {rival.first} calls down.\n\nThe one at the rail with the lamp is {captain.name}, whose schooner it is. {captain.He} has sold you this load, and here's somebody sitting on it.`],
        `One lamp, a long way up. Under it there's a side of wet wood, and the noise of a pump with a crack in it. Nine people have been working that since Sunday. On the other side of her there's a second boat, and somebody standing up in it in a very nice hat. It's {rival.name}, of {them}. "Did somebody ring for a cab?" {rival.first} calls up.\n\nThe one at the rail with the lamp is {captain.name}, whose schooner it is. {captain.He} has had your money for this load since the spring, and {captain.he} looks at you, and at {rival.first}, and doesn't blush.`,
      ],
      says: { who: 'captain', t: `You've both paid me. Every trip for six years there's been somebody who didn't come. This time I sold it twice, to be sure of one.` }, who: 'captain', mood: 'wary', noise: 'bell',
      answers: {
        pay: { say: `Pay again.`, cost: 'again', booked: 'a schooner, for the second time', hint: `You'd have the first rope, and four of {captain.his} people on it.`, does: [new Keeps('quick', 'yes'), new Cases(50), leg('load')], ends: `{captain.first} counts the money under the lamp, and gives you a receipt. {captain.He}'s the only person in this business who has ever done that. "Fifty at a time," {captain.he} says. "Say when."` },
        pump: { say: `Lend {captain.him} {sender}, for the pump.`, if: both, hint: `{sender.He}'d be out of the wet, and out of the conversation. {sender.He}'d have no arms left for the way home.`, does: [new Keeps('quick', 'yes'), new Keeps('pumps', 'yes'), new Keeps('bails', 'no'), new Slight('sender', 'v2_narrows_pump', 4), new Cases(50), leg('load')], ends: `{sender.first} goes up the ladder in {sender.his} good overcoat like somebody going up for a prize. In ten minutes {sender.he}'s telling the nine of them how to do it. "First rope's yours," says {captain.first}, "if you'll take {sender.him} away again."` },
        halves: { say: `"Halves," you call across to {rival}.`, hint: `It's nobody's idea of a good night, and nobody gets shot in it.`, why: 'Your presence, and what the two of you have on your books.', goes: [
          { odds: by('presence', 0.36), does: [new Keeps('shared', 'yes'), new Esteem('rival', 'v2_narrows_halves', 14), new Cases(50), leg('load')], ends: `{rival.first} looks at the sea for some time. "A hundred each," {rival.he} says, "and we were never here." {rival.He} spits in {rival.his} hand, and has to lean out over four feet of water to give it to you.` },
          { does: [new Passes(), new Cases(50), leg('load')], ends: `"Half of what?" says {rival.first}. "I've paid for all of it." So have you. You go through it twice, and it takes half an hour, and nobody has asked the pump to wait. In the end there are two ropes.` },
        ] },
        wait: { say: `Let {rival.him} have the first rope.`, hint: `{rival.He}'d take too much. You'd be half an hour behind your own tide.`, does: [new Passes(), new Keeps('greedy', 'yes'), new Cases(50), leg('load')], ends: `"After me," says {rival.first}, very pleased. You sit there with your hands in your sleeves, and watch a boat go down in the water, a finger at a time.` },
      },
    },
    load: {
      words: [
        [(s) => s.x.trimmed === 'yes', `{nwCases}, then, and the ladder's up. [bow:pilot? "You'd be at the post by {nweta}," says {pilot.first}. "Up to the {nwthen}. She wants the {nwwants}."|{hand.first} counts the dry wood along the side, and finds some.]`],
        [(s) => load(s) === 50, `Fifty. {hand.first} has stacked them amidships and put a sack over the top, as if they might feel the cold. [bow:pilot? "She hardly knows that they're there," says {pilot.first}. "You'd be at the post by {nweta}. It'll be up to the {nwthen}. She wants the {nwwants}."|"She's sitting lovely," says {hand.first}, who has never been asked before.]`],
        [(s) => load(s) === 100, `A hundred. You can't see {hand.first} any more, only {hand.his} cap going by. [bow:pilot? "That's what I'd take," says {pilot.first}. "You'd be at the post by {nweta}, and it'll be up to the {nwthen}. She wants the {nwwants}." {pilot.He} looks at the sky, and there's nothing in it.|"Room for a few more," says {hand.first}'s cap.]`],
        [(s) => load(s) === 150, `A hundred and fifty. There used to be two feet of dry wood between you and the sea, and there's one. [bow:pilot? {pilot.first} has stopped telling you what {pilot.he}'d do. "The post by {nweta}," {pilot.he} says. "Up to the {nwthen}. She wants the {nwwants}."|{hand.first} has gone quiet. {hand.He}'s looking at the side of the boat, where there used to be some.]`],
        `Two hundred. The sea's looking in at you. {hand.first} wants to pass you something, and it has to go along the top from hand to hand. [bow:pilot? In the bow {pilot.first} has sat down on a case. {pilot.He} takes {pilot.his} boots off, and puts them side by side under the seat, with the socks in.|{hand.first} has found that {hand.he} can wash {hand.his} hands without leaning over.]`,
      ],
      answers: {
        more: { say: `Another fifty.`, if: (s) => load(s) === 50 && s.x.trimmed !== 'yes', hint: `They're worth {fifty} to you on land. She'd sit three inches lower[quick:yes? .|, and it takes half an hour.]`, noise: 'slam', does: [aboard] },
        third: { say: `Fifty more.`, if: (s) => load(s) === 100 && s.x.shared !== 'yes' && s.x.trimmed !== 'yes', hint: `Worth another {fifty}. It takes half an hour, and most of what's left of the side.`, noise: 'slam', does: [aboard] },
        last: { say: `All that she's got.`, if: (s) => load(s) === 150 && s.x.trimmed !== 'yes', hint: `Worth another {fifty}. You'd have the best load of the year, and about a hand's breadth.`, noise: 'slam', does: [aboard] },
        back: { say: `Send fifty back up.`, if: (s) => load(s) >= 150 && s.x.trimmed !== 'yes', hint: `Half an hour. Nobody would laugh, where you could hear it.`, does: [new Passes(), new Cases(-50), new Keeps('trimmed', 'yes'), new Esteem('pilot', 'v2_narrows_back', 4)], ends: `{captain.first} doesn't say anything, and nor does {hand.first}, who has only just put them in. The boat comes up three inches and shakes herself.` },
        rest: { say: `And another fifty.`, if: (s) => load(s) === 150 && s.x.trimmed === 'yes', hint: `Half an hour more. She'd be a boat again.`, does: [new Passes(), new Cases(-50)], ends: `{hand.first} hands them up one at a time, and looks at every one of them. "Make up your mind," says {captain.first}, and takes the ladder in after the last.` },
        go: { say: `Cast off.`, hint: [[(s) => load(s) === 50, `You'd be the lightest boat that ever came away from her.`], [(s) => s.x.trimmed === 'yes', `She has seen enough of you.`], [(s) => load(s) === 150, `There's half a foot of side left. It's not going to get any better.`], [(s) => load(s) === 200, `There isn't room for anything else, and there isn't anything else.`], `There's more up there. Somebody else will have it.`], spot: 'rope', does: [(s) => { s.x.leg = s.x.came === 'theirs' ? 'offer' : s.x.shared === 'yes' ? 'back' : 'ask'; if (s.x.pumps === 'yes') s.x.tired = 'yes'; }] },
      },
    },
    ask: {
      title: 'The other boat', words: `{rival.first} has been filling {rival.his} own boat all this time, on the far side of her. [greedy:yes? There are two hundred cases in it.|There are a hundred and fifty in it.] There's nobody with {rival.him}. {rival.He}'ll have told {them} that {rival.he} didn't need anybody.\n\n{rival.He} came out from the other shore, by daylight, and has never been over the bar in {rival.his} life. You've just done it. {rival.He} takes the hat off to ask you.`,
      says: { who: 'rival', t: `What's it like?` }, who: 'rival', mood: 'easy',
      answers: {
        calm: { say: `"Flat calm."`, hint: `{rival.He}'d go out there with everything that {rival.he}'s got, and {rival.he}'d thank you for it.`, hard: true, sure: 'In those words?', does: [new Keeps('lied', 'yes'), new Keeps('fate', 'sunk'), (s) => says('you')(s), leg('back')], ends: `"Much obliged," says {rival.first}, and {rival.he} puts the hat back on, and calls up for the last fifty. In the bow {pilot.first} has turned round. You haven't seen {pilot.his} face since the pier.` },
        truth: { say: `"It's breaking. Put fifty back."`, hint: `That's {fifty} worth of advice, and {rival.he} might think that you wanted it yourself.`, why: 'Your presence, and what people say about your word.', goes: [
          { odds: (s) => Math.min(0.9, by('presence', 0.34)(s) + Math.max(0, s.you.rep.honour) / 200), does: [new Keeps('fate', 'light'), new Owes('rival', 'v2_narrows_truth', 16), leg('back')], ends: `{rival.He} looks at you, and at {pilot.first}'s back. Then {rival.he} starts handing them up again, one at a time, and swearing at each of them by name.` },
          { does: [new Keeps('fate', 'sunk'), new Keeps('warned', 'yes'), leg('back')], ends: `"I'll bet it is," says {rival.first}, and laughs, and shouts up for the rest of it. {rival.He} thinks that {rival.he} knows what you're after.` },
        ] },
        pilot: { say: `"Ask my pilot."`, hint: `{pilot.He} tells everybody the same.`, does: [new Keeps('fate', 'light'), new Owes('rival', 'v2_narrows_truth', 12), new Esteem('pilot', 'v2_narrows_mypilot', 6), leg('back')], ends: `{pilot.first} tells {rival.him}: where it stands up, and how high, and what the last one looked like from underneath. {rival.He} puts a hundred back without taking {rival.his} eyes off {pilot.him}. "What are they paying you?" {rival.he} says. [came:ready? "Nothing," says {pilot.first}, and {rival.first} looks at you with real respect.|"Not enough," says {pilot.first}.]` },
        see: { say: `"Go and have a look."`, hint: `It isn't a lie.`, goes: [
          { odds: 0.5, does: [new Keeps('fate', 'sunk'), leg('back')], ends: `"I will, then," says {rival.first}. {rival.He} shouts up for another fifty, to look at it with.` },
          { does: [new Keeps('fate', 'light'), leg('back')], ends: `{rival.first} looks at you, and doesn't like it, and hands fifty back up. "I'll go behind you," {rival.he} says. "If you disappear, I'll turn left."` },
        ] },
      },
    },
    offer: {
      title: 'A pair of boots', words: `{rival.first} has two hundred in {rival.his}, and wants to be off. {pilot.first} has had a look at the side of the boat, where there used to be some. Now {pilot.he} sits down on a case, takes {pilot.his} boots off, and puts them side by side under the seat. {rival.first} thinks that it's the funniest thing that {rival.he} has ever seen.\n\n"Follow us in, if you like," {rival.he} calls. "Fifty cases, and you can look at the best back in the harbour, all the way home."`,
      who: 'rival', mood: 'easy',
      answers: {
        boots: { say: `"{pilot.first}. What have you taken your boots off for?"`, hint: `Somebody ought to ask, and it won't be {rival}.`, does: [new Esteem('pilot', 'v2_narrows_boots', 8)], goes: [
          { odds: by('presence', 0.3), does: [new Keeps('fate', 'light'), new Owes('rival', 'v2_narrows_truth', 14), leg('back')], ends: `"So that I can swim," says {pilot.first}. {rival.first} goes on laughing for a bit by {rival.self}. Then {rival.he} looks at the boots, and at the side of the boat, and begins to hand the cases up again.` },
          { does: [new Keeps('fate', 'sunk'), new Keeps('warned', 'yes'), leg('back')], ends: `"So that I can swim," says {pilot.first}. "{pilot.He}'s a card, isn't {pilot.he}?" says {rival.first}, and casts off.` },
        ] },
        follow: { say: `Give {rival.him} fifty, and follow that back.`, if: (s) => load(s) > 0, hint: `You'd know where the water was. You'd be right behind them, whatever happened.`, does: [new Cases(-50), new Keeps('follow', 'yes'), new Keeps('fate', 'sunk'), leg('back')], ends: `You go behind them into the dark, with your bow in the white that they leave. They're so low that it's like following a hat.` },
        alone: { say: `Let them go, and take your own way.`, hint: `{hand.first} has a string.`, does: [new Keeps('fate', 'sunk'), leg('back')], ends: `"Suit yourself," says {rival.first}. {pilot.first} looks at you, for the first time tonight, and then at {hand.first}'s string.` },
      },
    },
    back: {
      title: 'The bar, from the other side', words: [
        [(s) => load(s) >= 150, `Here it is again, and now it's behind you. It picks her up, has a look at what you've got, and puts her down a yard from where she was. With {nwcases} in her she doesn't come up again. She goes through. There's a foot of it in the boat before anybody has said a word.`],
        `Here it is again, and now it's behind you, which is worse. It picks her up, has a look at what you've got, and puts her down. She's a different boat with {nwcases} in her. She's thinking about something else.`,
      ],
      noise: 'water',
      answers: {
        slow: { say: `Take it slowly, with her head up.`, hint: `It'd be an hour. She'd ship less of it.`, does: [wet(false), new Passes(2), at('bar'), after], ends: [[(s) => load(s) >= 150, `It takes an hour, and at the end of it nobody can feel their hands. She goes up each one like somebody carrying a piano, and stands at the top, and thinks about the piano.`], [(s) => load(s) < 150, `It takes an hour. You put her nose into every one of them, and wait, and let her come up by herself. {hand.first} has started counting them, and has to be asked to stop.`]] },
        run: { say: `Run it.`, hint: `Half an hour, and a good deal of the bar would be coming with you.`, noise: 'engine', does: [wet(true), new Moves('lamp', 10), new Passes(), brims, at('bar'), after], ends: [[(s) => play(s).g('boat') >= 60, `You're over in half the time, and so is most of the bar. It's up to the seats, and the straw's floating.`], [(s) => play(s).g('boat') < 60, `You go over it like a tin tray down a stair, with everybody's teeth shut, and you're half an hour to the good.`]] },
        lighten: { say: `Put fifty over, and then go in.`, if: (s) => load(s) >= 100, hint: `It's {fifty}. Nobody would thank you, or know.`, noise: 'fall', does: [new Cases(-50), wet(false), new Passes(2), at('bar'), after], ends: `They go in without any fuss, one after another. {hand.first} takes {hand.his} cap off.` },
      },
    },
    shout: {
      title: 'On the left', words: [
        ['came:theirs', `Somewhere out on the left there's a voice. You shut the engine down, and there's only sea. Then there it is again, not very loud, and quite polite.\n\n"Taxi," it says.\n\nAnd then there's another one, that isn't shouting at all. "Mind the cases," says {pilot.first}. "They're all round you."`],
        `Somewhere out on the left there's a voice. You shut the engine down, and there's only sea. Then there it is again, not very loud, and quite polite.\n\n"Taxi," it says.`,
      ],
      answers: {
        go: { say: `Go back.`, hint: `Half an hour, and there isn't any room. You'd have to make some.`, does: [new Passes(), (s) => { if (load(s) >= 100) puts(s, -50); s.x.fate = 'aboard'; play(s).uses('coat'); }, new Moves('boat', 6), new Moves('lamp', 6), new Owes('rival', 'v2_narrows_taxi', 34), fetched], ends: [
          [both, `It takes three goes. In the end it's {sender.first} who gets {rival.him}, by the collar, with the handle of the umbrella, and nobody's more surprised than {sender.first}. [came:theirs? {pilot.first} has got in over the stern by then, by {pilot.self}, and gone up to the bow. |]You put your coat on {rival.him}. [lied:yes? "You said that it was flat calm," says {rival.first}, to the coat.|"What do I owe you?" says {rival.first}, and then {rival.he} can't talk any more, for {rival.his} teeth.]`],
          ['!crew:both', `It takes three goes. {hand.first} gets hold of {rival.him} by the hair. You put your coat on {rival.him}. [lied:yes? "You said that it was flat calm," says {rival.first}, to the coat.|"What do I owe you?" says {rival.first}, and then {rival.he} can't talk any more, for {rival.his} teeth.]`],
        ] },
        lamp: { say: `Take the sack off the lantern, and swing it.`, needs: 'lantern', hint: `The cutter would fetch {rival.him}. {rival.He}'d be dry by four, and in a cell. They'd know where you were, too.`, noise: 'flash', does: [new Uses('lantern'), new Moves('lamp', 36), new Keeps('fate', 'picked'), new Slight('rival', 'v2_narrows_lantern', 6), fetched], ends: `The light comes round so fast that it goes past, and has to come back. You're gone by then, with the sack on[came:theirs? , and with {pilot.first}, who got in over the stern without being asked|]. Behind you {lampman.first} is asking somebody in the water what {rival.he}'s after. "Eels," you hear.` },
        on: { say: `Go on.`, hint: `Nobody else out here has heard it. Everybody in the boat has.`, hard: true, sure: 'And leave {rival.him}?', noise: 'engine', does: [new Keeps('fate', 'drowned'), new Dies('rival', 'drowned', undefined, { place: 'on the bar' }), new Name('honour', -8), new Slight('pilot', 'v2_narrows_on', 12), aboards, asksHim], ends: [
          ['came:theirs', `You open the engine up, and it's loud enough. {pilot.first} gets a hand on the stern as you go by, and comes in over it by {pilot.self}, with no boots on. {pilot.He} goes up to the bow, and doesn't look at anybody. After a while you ease the engine down again, to listen, and there's nothing the matter with the night at all.`],
          `You open the engine up, and it's loud enough. After a while you ease it down again, to listen, and there's nothing the matter with the night at all.`,
        ] },
      },
    },
    stops: {
      at: [5, 11], now: true, if: (s) => play(s).g('boat') >= 58 && play(s).g('boat') < 100 && ['name', 'home'].includes(String(s.x.leg)),
      words: `The engine coughs, says something short, and stops. It's under water. {hand.first} has the cover off, and an arm in it up to the shoulder. "It only wants drying," {hand.he} says, and {hand.he} looks at the whisky.`,
      who: 'hand', mood: 'wary', noise: 'engine',
      answers: {
        whisky: { say: `Give {hand.him} a bottle.`, if: (s) => load(s) > 0, hint: `It would dry anything. It would burn, too.`, noise: 'match', does: [new Moves('lamp', 14), new Moves('boat', -10)], ends: `There's a blue flame the size of a cat. {hand.first} comes out from behind it without {hand.his} eyebrows, and she goes. It was the best of the load, too. {hand.He} had looked for the label.` },
        bail: { say: `Everybody bails.`, hint: `Half an hour, going round and round in the dark.`, does: [new Passes(), new Moves('boat', -28)], ends: `You use the bucket, and a hat, and [crew:both? {sender.first}'s umbrella, upside down, which turns out to be what it's for|the lid of a case]. It starts on the ninth pull.` },
        over: { say: `Put fifty over.`, if: (s) => load(s) > 0, hint: `She'd come up, and the engine would come up with her.`, noise: 'fall', does: [new Cases(-50), new Moves('boat', -22)], ends: `That's {fifty}, going down with its straw on. The engine comes up out of the wet, and thinks, and takes you back.` },
      },
    },
    name: {
      title: 'What he came for', who: 'pilot', mood: 'hard',
      words: [
        ['heard:you', `You're over, and it's quieter, if you can call an engine quiet. {pilot.first} gives the bow to {hand.first}, and comes back along the boat over the cases, and sits down in front of you. {pilot.He} has {brother.first}'s way of looking at people, you'd forgotten that. [crew:both? {sender.first}'s ten feet away. You'd have to shout for {sender.him} to hear it.|There's nobody to hear it but the three of you.]\n\n"You said it tonight, the way that he did it at the door. You didn't make that up. You got it off somebody."`],
        [['!heard:you', both], `You're over, and it's quieter, if you can call an engine quiet. {pilot.first} gives the bow to {hand.first}, and comes back along the boat over the cases, and sits down in front of you. It's what {pilot.he} came for, and {pilot.he} says it into your ear. [bails:yes? {sender.first}'s ten feet away with the bucket.|{sender.first}'s ten feet away with {sender.his} head over the side.] You'd have to shout for {sender.him} to hear it.`],
        `You're over, and it's quieter, if you can call an engine quiet. {pilot.first} gives the bow to {hand.first}, and comes back along the boat over the cases, and sits down in front of you. It's what {pilot.he} came for. {pilot.He} looks at you for the length of one whole wave before {pilot.he} says it.`,
      ],
      says: { who: 'pilot', t: [['heard:sender', `Somebody told him that it was flat calm. I'd like to hear it from you.`], ['heard:you', `So who says it?`], ['heard:no', `Somebody told him that it was flat calm. I want to know who.`]] },
      answers: {
        sender: { say: `"{sender.name}."`, hint: `[over:yes? {sender.He}'s the one who speaks for you.|You couldn't do without {sender.him}.] [crew:both? And {sender.he}'s ten feet away.|And {sender.he}'s on the pier, with the trucks.]`, does: [new Keeps('told', 'sender'), new Esteem('pilot', 'v2_narrows_told', 14), leg('home')], ends: [
          [both, `{pilot.He} looks along the boat at {sender.him}: the overcoat, and the hat, and the hands. It takes a while. "Tell {sender.him} to sit lower," {pilot.he} says. "{sender.He}'ll have us over." Then {pilot.he} goes back up to the bow, and puts {pilot.his} arm out.`],
          ['!crew:both', `"With the umbrella," says {pilot.first}. {pilot.He} thinks about it, as far as the next buoy. "Does {sender.he} fish?" {pilot.he} says. Then {pilot.he} goes back up to the bow, and puts {pilot.his} arm out.`],
        ] },
        me: { say: `"I did."`, hint: `It was your whisky. It's very nearly true.`, does: [new Keeps('told', 'me'), new Owes('sender', 'v2_narrows_me', 10), new To('bow')], ends: `"Did you," says {pilot.first}. {pilot.He} takes the tiller out of your hand. "Go up there, then," {pilot.he} says, "and tell me what it's like."` },
        cold: { say: `"You sent word that you had a cold."`, if: 'nocold:yes', hint: `{pilot.He} has never had one. {pilot.He} said so {pilot.self}.`, hard: true, sure: 'You can\'t have it back afterwards.', does: [new Keeps('told', 'cold'), new Keeps('cold', 'thrown'), new Wound('pilot', 'v2_narrows_cold', 12), new Keeps('bow', 'none'), new To('bow')], ends: `{pilot.He} opens {pilot.his} mouth, and shuts it. Then {pilot.he} sits there in the bottom of the boat with {pilot.his} hands between {pilot.his} knees, in everybody's way. "I looked at it for ten minutes," {pilot.he} says, to the bucket. After that there isn't anybody in the bow at all.` },
        later: { say: `"It's mine to see to. I'll see to it."`, hint: `Since the funeral {pilot.he} has met a good many people who'd see to it.`, does: [new Keeps('told', 'later'), leg('home')], ends: `"When?" says {pilot.first}. Soon, you say. "He was going to paint the kitchen soon," says {pilot.first}, and goes back to the bow.` },
        never: { say: `"I never found out."`, hint: `{pilot.He}'d have to believe that you'd asked.`, does: [new Keeps('told', 'lied'), leg('home')], ends: [['heard:sender,you', `{pilot.He} nods. {pilot.He} goes on nodding for some time. "No," {pilot.he} says. "People don't." When {pilot.he}'s back in the bow the arm goes out again, as straight as it ever was, and nobody has looked at you with so much manners in your life.`], ['heard:no', `"Somebody must know," says {pilot.first}. {pilot.He} says it quite kindly. "There'll be a book. They write down what the weather was." And {pilot.he} goes back to the bow.`]] },
      },
    },
    bow: {
      title: 'What it\'s like', words: `You've never stood up here before. [told:me? Behind you {pilot.first} has the tiller. "Well?" {pilot.he} says.|Behind you {hand.first} has got the tiller, and wants to know which way.]\n\nOn the left it's as smooth as a plate, all the way in. In front of you there's a row of gulls, all standing, and all looking the same way. On the right it's short, ugly water, slapping at nothing, and you can't see the end of it.`,
      noise: 'heart',
      answers: {
        left: { say: `"It's flat calm on the left. Go left."`, hint: `It's the only part of it that doesn't look as though it wants to hurt you.`, does: [new Moves('boat', 46), at('wreck'), (s) => says('you')(s), new Keeps('bow', 'pilot'), leg('home')], ends: `There's a noise like a wardrobe going downstairs. It was flat because there's a ship under it. {pilot.first} has gone past you, up to the elbow in the sea, shoving her off with both hands. "That's what he saw," {pilot.he} says. "Do you see? That's just what he saw."` },
        front: { say: `"Straight on. There are birds."`, hint: `They look comfortable.`, does: [at('flats'), new Keeps('bow', 'pilot'), new To('aground')], ends: `They don't fly up until you're nearly on them, and then they only walk.` },
        right: { say: `"It's breaking on the right. Go right."`, hint: `It looks like a great deal of trouble.`, goes: [{ does: [new Keeps('read', 'yes'), new Keeps('bow', 'pilot'), new Bond('pilot', 'v2_narrows_read', 16), new Name('cunning', 3), at('channel'), (s) => lands(s)], ends: `"Say it again," says {pilot.first}. You say it again. The tiller goes over, and it slaps, and spits, and gets down your neck, and there's water under you all the way. After half a mile {pilot.he} says, "Yes." {pilot.He} says it to somebody who isn't there.` }] },
      },
    },
    home: {
      title: 'Three ways in', words: [
        [(s) => play(s).times('home') > 1 && s.x.bow === 'pilot', `The light's still going round. "Up to the {nwdeep} on the flats now," says {pilot.first}. "She wants the {nwwants}." {nwsky}`],
        [(s) => play(s).times('home') > 1, `You're still here, and the light's still going round. {hand.first} has {hand.his} string ready. {nwsky}`],
        [steered, `It's {now}, and here are the Narrows again, with the light going round in them. [bow:pilot? "It's up to the {nwdeep} on the flats," says {pilot.first}. "With what you've got in her, she wants the {nwwants}."|] {nwsky}`],
        `It's {now}, and here are the Narrows again, with the light going round in them. {hand.first} has {hand.his} string ready. {hand.He}'s sure that it was about here. {nwsky}`,
      ],
      answers: {
        chan: { say: `The channel.`, hint: `It's as deep as you like, and it's lit.`, spot: 'channel', does: [at('channel'), new To('chan')] },
        flats: { say: `The flats.`, hint: `[bow:pilot? It's dark. It's up to the {nwdeep}, and she wants the {nwwants}.|{hand.first} thinks that there's plenty. {hand.He} has thought so all night.]`, spot: 'flats', does: [at('flats'), new To((s) => (floats(s) ? 'walks' : 'aground'))] },
        wreck: { say: `The wreck side.`, if: steered, hint: `It's deep enough for anything, and nobody looks there. {pilot.He}'d have to go past the place.`, spot: 'wreck', shut: (s) => (s.x.came === 'ready' || ['sender', 'me', 'later'].includes(String(s.x.told)) ? undefined : play(s).say(`"Not that side," says {pilot.first}. "Not with you."`)), does: [at('wreck'), new To('wreck')] },
        liner: { say: `Wait for the Liverpool boat, and go in behind her.`, if: (s) => s.x.liner === 'yes' && play(s).at <= 10, hint: `A light can't go through her. She wouldn't know that you were there, and she wouldn't move over.`, does: [new Moves('boat', (s) => 6 + load(s) / 20), (s) => { const q = play(s); if (q.at < 10) q.pass(10 - q.at); }, at('liner'), new To('liner')] },
        over: { say: `Put fifty over, and look again.`, if: (s) => load(s) > 0, hint: `That's {fifty}. She'd come up a hand's breadth.`, noise: 'fall', does: [new Cases(-50), new Moves('boat', -12)], ends: `They go down one behind another with the straw still on. {hand.first} says goodbye to them by the label.` },
        sound: { say: `Let {hand} sound the flats first.`, needs: 'line', if: '!bow:pilot', hint: `Half an hour. You'd know, and then you'd have to be quick.`, does: [new Passes(), (s) => { const q = play(s); q.v.g.tide = tide(q.at); }], ends: `{hand.first} is gone some time, on the end of a string. "It's up to my {nwdeep}," {hand.he} says, when {hand.he} comes back, and you can see for yourself that it is. "How much does she want?"` },
      },
    },
    chan: {
      title: 'Four hundred yards', words: `You lie up under the last buoy, with the engine ticking, and watch it go round. It goes along the barges, and up the side of the grain elevator, and down again, over every yard of the water that you want. It's four hundred yards, and [load:0? she was never quick|with {nwcases} in her she'll never be quick]. [counted:yes? It gets to the fish market, and it stops there, to look at the clock.|It doesn't seem to stop anywhere.]`,
      noise: 'engine',
      answers: {
        dash: { say: `Go, behind it.`, hint: `[counted:yes? You've counted it. You've got half a minute more than anybody would think.|You'd be guessing when.]`, why: 'How near the cutter is, how low you\'re sitting, and whether you\'ve counted the light.', noise: 'engine', goes: [
          { odds: (s) => Math.max(0.08, Math.min(0.93, 0.8 - play(s).g('lamp') * 0.006 - load(s) * 0.0011 + (s.x.counted === 'yes' ? 0.24 : 0) - (play(s).at >= 11 ? 0.4 : 0))), does: [new Logs(`You went through the channel behind the light.`), (s) => lands(s)], ends: `It goes over your stern by the width of a door. [crew:both? {sender.first} has shut {sender.his} eyes, so that nobody can see {sender.him}.|{hand.first} has shut {hand.his} eyes, so that nobody can see {hand.him}.]` },
          { does: [new Moves('lamp', 40), new To('lit')] },
        ] },
        row: { say: `Row it, with sacks on the oars.`, if: (s) => play(s).at <= 9, hint: `Half an hour more. They're listening for an engine.`, why: 'How near the cutter is, and how late it is.', goes: [
          { odds: (s) => Math.max(0.1, Math.min(0.94, 0.94 - play(s).g('lamp') * 0.005 - (play(s).at >= 9 ? 0.2 : 0))), does: [new Passes(), (s) => lands(s)], ends: `You go up the channel at the pace of a funeral. At one point you can hear {lampman.first} above you, telling somebody what he'd give for a boiled egg.` },
          { does: [new Passes(), new Moves('lamp', 30), new To('lit')] },
        ] },
        turn: { say: `Go back, and think again.`, hint: `There were other ways in. There may still be.`, does: [leg('home'), at('bar')] },
      },
    },
    lit: {
      title: 'White', words: `It all goes white. You can see the grain of the wood, and everybody's teeth, and [load:0? the bottom of the boat, with nothing in it|{nwcases} with the name of the distillery on every one]. "STAY WHERE YOU ARE," says the megaphone. Then it says something else, that a megaphone isn't made for.\n\n"Oh, Lord," it says. "It's you."`,
      who: 'lampman', mood: 'uneasy', noise: 'flash',
      answers: {
        clock: { say: `"{lampman.first}. What time is it by the fish market?"`, hint: `He'd have to point the light at it, to tell you. It'd be his job, if anybody else was awake.`, why: 'Your presence, whose tea he had, and whether he walks your streets.', goes: [
          { odds: (s) => Math.min(0.92, by('presence', 0.14)(s) + (s.x.flask === 'lamp' ? 0.36 : 0) + (s.p('lampman')?.hood === s.you.hood ? 0.12 : 0) + (feel(s.w, s.n('lampman'), s.you.id).affection > 10 ? 0.15 : 0)), does: [new Moves('lamp', -40), new Keeps('blind', 'yes'), new Owes('you', 'v2_narrows_clock', 14, 'lampman'), (s) => lands(s)], ends: `The light shakes. Then it goes off you, and up, and across, and stops on the fish market, and stays there. "TWENTY TO SOMETHING," says the megaphone, to the whole of New Harrow. You're already moving.` },
          { does: [new Keeps('sorry', 'yes'), new Ends('taken')] },
        ] },
        over: { say: `Everything over the side. Now.`, if: (s) => load(s) > 0, hint: `It sinks. It's the best that you can say for it. It takes a while, if there's a lot.`, noise: 'fall', goes: [
          { when: (s) => load(s) <= 100, does: [new Cases(-200), new Ends((s) => (s.x.fate === 'aboard' ? 'coat' : 'fishing'))] },
          { odds: by('nerve', 0.25), does: [new Cases(-200), new Ends((s) => (s.x.fate === 'aboard' ? 'coat' : 'fishing'))] },
          { does: [new Ends('taken')] },
        ] },
        run: { say: `Turn, and run for the flats.`, hint: `The cutter draws six feet. So do you, nearly.`, noise: 'engine', does: [at('flats'), new To((s) => (floats(s) ? 'walks' : 'aground'))], ends: `She heels right over, and the light comes after you as far as it can, and then it stops, at the edge, like a dog at the end of its rope.` },
        wait: { say: `Sit still.`, if: 'fate:light', hint: `There's somebody else out here tonight, and you told {rival.him} the truth.`, does: [new Moves('lamp', -40), new Keeps('drew', 'yes'), (s) => lands(s)], ends: `Half a mile off somebody lights a lantern, and swings it, and sings the first verse of something about a patrolman's mother. {lampman.first} has to go and see about that. He's got no choice. It's quite a good voice.` },
        hands: { say: `Put your hands up.`, hint: `It's a fine, and a night in the dry. They'd want to know who had the bow.`, does: [new Ends('taken')] },
      },
    },
    walks: {
      title: 'Over the flats', words: [
        [steered, `{pilot.first} gets out. You think that {pilot.he} has fallen, but {pilot.he}'s standing there, with the sea up to {pilot.his} {nwdeep}. {pilot.He} puts the rope over {pilot.his} shoulder and leads her in across the flats, like somebody bringing a cow home. There isn't a light anywhere. All round you the mud's coming up, and breathing.`],
        `{hand.first} gets out. You think that {hand.he} has fallen, but {hand.he}'s standing there, with the sea up to {hand.his} {nwdeep}, and nobody's more pleased. {hand.He} puts the rope over {hand.his} shoulder and starts to walk. All round you the mud's coming up, and breathing.`,
      ],
      answers: {
        out: { say: `Get out, and take the other side of the rope.`, hint: `She'd float an inch higher without you. It's cold.`, noise: 'water', does: [new Bond('pilot', 'v2_narrows_rope', 12), new Keeps('walked', 'you'), new Passes(), (s) => lands(s)], ends: `You go in together, with the rope over your shoulders and [load:0? an empty boat|{nwcases}] coming along behind. Nobody says anything. [light:yes? The city's getting a grey edge to it, and somewhere there's a baker taking the first ones out.|Somewhere over there a baker has just got up. You can smell it across the mud.]` },
        send: { say: `Send {sender} out, to help {pilot.him}.`, if: (s) => s.x.crew === 'both' && s.x.bow === 'pilot', hint: `They'd have half a mile to themselves, in the dark, with one rope.`, does: [new Keeps('walked', 'sender'), new Slight('sender', 'v2_narrows_send', 5), new Passes(), (s) => lands(s)], ends: [['told:sender', `{sender.first} goes over the side in {sender.his} good overcoat, holding the umbrella up out of the wet. You can see the two of them in front, one on each side of the rope. It's {pilot.first} who's talking. It goes on nearly as far as the pier, and you never see {sender.first} answer.`], ['!told:sender', `{sender.first} goes over the side in {sender.his} good overcoat, holding the umbrella up out of the wet. {sender.He} tells {pilot.first} all about it. You can hear {sender.his} voice, going on and on across the mud, and every now and then the place where somebody else might have said something.`]] },
        stay: { say: `Stay in the dry, and steer.`, hint: `Somebody has to.`, does: [new Passes(), (s) => lands(s)], ends: `She slides, and sticks, and slides. You tell them left, and they've already gone left.` },
      },
    },
    aground: {
      title: 'The bottom', words: `She stops. There's no bump. It's like sitting down in a soft chair. [bow:pilot? "That's the bottom," says {pilot.first}.|{hand.first} lets the string down, and it comes up with nothing on it but {hand.his} own glove.] It's up to the {nwdeep} here, and going out from under you while you look at it. She's got {nwcases} in her, and [load:0? even so |]she wants the {nwwants}.`,
      noise: 'slam',
      answers: {
        over: { say: `Put fifty over.`, if: (s) => load(s) > 0, hint: `She'd come up a hand's breadth. You'd see if it was enough.`, noise: 'fall', does: [new Cases(-50), new To((s) => (floats(s) ? 'walks' : 'aground'))], ends: `There isn't enough water to sink them. They stand about round the boat in the mud, like people who've come to help.` },
        push: { say: `Everybody out, and push.`, hint: `She'd come up a good bit with nobody in her. You'd be wet to the {nwdeep}.`, goes: [
          { when: (s) => floats(s, 17), does: [new Health('you', -2), (s) => lands(s)], ends: `There's a noise like a boot coming off, and she goes. [crew:both? {sender.first} goes on pushing for some time after there's anything to push.|{hand.first} goes on pushing for some time after there's anything to push.]` },
          { does: [new Passes(), new Health('you', -2), new To('aground')], ends: `She goes a yard, and sits down again. When you look at your legs, the water's gone down them.` },
        ] },
        stay: { say: `Stay with it, and wait for the light.`, hint: `The first ferry goes by at six, with four hundred people on it.`, does: [new Ends('mud')] },
      },
    },
    wreck: {
      title: 'The wreck side', words: `{pilot.first} has the engine cut, and takes you in by hand. There's a ship down here that went on the sand before you were born. Her ribs come up out of the water on both sides, and {pilot.first} goes from one to the next in the dark, touching them. At the fifth {pilot.he} stops, with {pilot.his} hand flat on it.`,
      says: { who: 'pilot', t: `It was here. He had his boots on.` }, who: 'pilot', mood: 'grief',
      answers: {
        night: { say: `"What was it like, that night?"`, hint: `{pilot.He}'d know. {pilot.He}'d have looked.`, does: [new Keeps('cold', 'said'), new Bond('pilot', 'v2_narrows_wreck', 14), learn('nocold', `{pilot} looked at the sea for ten minutes that night, and sent word that {pilot.he} had a cold. {pilot.He} never told {brother} why.`), (s) => lands(s)], ends: `"I stood on the step, and I looked at it for ten minutes," says {pilot.first}. "Then I went in, and sent them word that I'd got a cold. I never told him why. I thought that he'd look." {pilot.He} leaves {pilot.his} hand there a bit longer, and pushes you off from it.` },
        boots: { say: `"You take them off if you think that you'll be swimming."`, hint: `So he hadn't thought so.`, does: [new Bond('pilot', 'v2_narrows_wreck', 8), (s) => lands(s)], ends: `"Yes," says {pilot.first}. "He always believed people. He'd have believed you." {pilot.He} pushes off from it, and you go on to the sixth.` },
        name: { say: `Tell {pilot.him} who it was.`, if: (s) => ['later', 'lied', 'no'].includes(String(s.x.told)), hint: `You said something else, an hour ago.`, does: [new Keeps('told', 'sender'), new Esteem('pilot', 'v2_narrows_told', 16), (s) => lands(s)], ends: `You say the name. It doesn't take long. {pilot.He}'s got {pilot.his} back to you, and {pilot.his} hand on the wood. "Say it to him," says {pilot.first}. So you say it again, to the fifth rib of a ship.` },
        quiet: { say: `Hold her off, and say nothing.`, hint: `There are nine inches on each side.`, does: [new Esteem('pilot', 'v2_narrows_quiet', 5), (s) => lands(s)], ends: `You hold her off. After a time {pilot.he} takes {pilot.his} hand away, and wipes it on {pilot.his} coat, and you go on to the sixth.` },
      },
    },
    liner: {
      title: 'The Liverpool boat', words: [
        [(s) => s.x.crew === 'both' && s.x.told !== 'sender', `At four she comes. First it's a glow, and then it's a street, nine floors of it, with every window lit, coming in from the sea with a dance band on the second floor. The cutter gets out of the way. Everything does.\n\n"Now," says [bow:pilot? {pilot.first}|{hand.first}], and you put [load:0? an empty boat|{nwcases} of whisky] in under her dark side, forty feet from the plates. And the sea goes down. It lies there like a floor. {sender.first} lets go of the seat, and looks about, and smiles for the first time tonight. "Well, would you look at that," {sender.he} says. "It's`],
        `At four she comes. First it's a glow, and then it's a street, nine floors of it, with every window lit, coming in from the sea with a dance band on the second floor. The cutter gets out of the way. Everything does.\n\n"Now," says [bow:pilot? {pilot.first}|{hand.first}], and you put [load:0? an empty boat|{nwcases} of whisky] in under her dark side, forty feet from the plates. And the sea goes down. It lies there like a floor. High up at the rail there's somebody in evening dress with a glass, finishing it, because they've got to be dry by the lighthouse.`,
      ],
      noise: 'horn',
      answers: (s): Record<string, VigilAnswer> => (s.x.crew === 'both' && s.x.told !== 'sender' ? {
        let: { say: `Let {sender.him} say it.`, hint: `It's the first time that it has ever been true.`, does: [(q) => says('sender')(q), (q) => lands(q)], ends: `"flat calm," says {sender.first}. High up at the rail there's somebody in evening dress, finishing a glass, because they've got to be dry by the lighthouse. They lift it to you. [bow:pilot? {pilot.first} isn't looking at them. {pilot.He} has turned round.|You lift your hat.]` },
        first: { say: `Say it before {sender.he} can.`, hint: `[bow:pilot? {pilot.He}'d look round at you, and not at {sender.him}.|It's true, for once.]`, does: [(q) => says('you')(q), (q) => lands(q)], ends: `"Flat calm," you say, good and loud. [bow:pilot? {pilot.first} turns round, and looks at you, and then for a time at the one person in the boat who's nodding.|{sender.first} says that you've taken the words out of {sender.his} mouth.] Above you the band's playing something slow.` },
        hand: { say: `Put your hand over {sender.his} mouth.`, hint: `You could say that it was the cutter.`, does: [new Slight('sender', 'v2_narrows_hand', 4), (q) => lands(q)], ends: `You keep it there for the whole length of a liner. {sender.His} eyes are very round. High up at the rail somebody in evening dress has seen the whole thing, and lifts a glass to the pair of you.` },
      } : {
        hat: { say: `Take your hat off to them.`, hint: `It's their ship.`, does: [(q) => lands(q)], ends: `They look down at a boat with the sea an inch from its edge, and [load:0? wet people|{nwcases}] in it, and somebody holding up a hat. They look into the glass. Then they lift it.` },
        plates: { say: `Keep your eyes on the plates.`, hint: `Forty feet's nothing. You could count the rivets.`, does: [new Moves('boat', -4), (q) => lands(q)], ends: `You count four thousand rivets, and none of them is any nearer than it ought to be. When you look up there's a city there.` },
      }),
    },
    sinks: {
      at: [0, 12], now: true, again: true, if: (s) => play(s).g('boat') >= 100, title: 'The same height', noise: 'fall',
      words: `There's no wave. It's only that there's sea inside now, and sea outside, and it's the same height. The cases have begun to nudge each other. {hand.first} is bailing with {hand.his} cap. [bow:pilot? {pilot.first} hasn't got any boots on, and {pilot.he}'s looking to see who has.|]`,
      answers: {
        over: { say: `Everything over but the last fifty.`, if: (s) => load(s) >= 100, hint: `She might come up. She's thinking about it.`, does: [(s) => puts(s, 50 - load(s)), new Moves('boat', -52)], ends: `They're only going the way that you were going. She lies there. Then she comes up, an inch at a time, with the sea running out of her at both ends.` },
        all: { say: `All of it over.`, if: (s) => load(s) > 0, hint: `You'd have a boat. You'd have had a night out in it.`, does: [new Cases(-200), new Moves('boat', -64)], ends: `It goes down in straw, for longer than you'd think. She comes up like something that has been let out of school.` },
        hold: { say: `Hold on to it.`, hint: `You've come a long way for it.`, does: [new Ends('collar')] },
      },
    },
    pier: {
      title: 'Somebody waving', words: `The end of the pier, and somebody on it under an umbrella, waving. {sender.first} has got the trucks round with their lamps off, and {sender.he} has had a very worrying night of it, in a cab, with a rug. {sender.He} throws you down a rope. It isn't tied to anything.\n\n[bow:pilot? {pilot.first} stands there in the bow, with the end of it in {pilot.his} hand.|{hand.first} catches it, and looks along it, and looks at {sender.him}.]`,
      says: { who: 'sender', t: `I told them all that there was nothing to worry about. Flat calm, was it?` }, who: 'sender', mood: 'easy',
      answers: {
        was: { say: `"It was blowing. You couldn't hear yourself."`, hint: `Somebody might as well say what it was like.`, does: [(s) => says('sender')(s), (s) => play(s).end(home(s))], ends: `"Was it?" says {sender.first}. {sender.He} looks past you, at the sea, and for a moment you'd think that {sender.he} was going to ask you something. Then {sender.he} puts the umbrella down. It has been dry here since midnight.` },
        nod: { say: `"Flat calm."`, hint: `It's what {sender.he} wants to hear. {pilot.first} is standing next to you.`, if: steered, does: [(s) => says('sender')(s), (s) => play(s).end(home(s))], ends: `"There you are, then," says {sender.first}. {pilot.first} puts the end of the rope down on the seat, very neatly, in a coil.` },
        cases: { say: `Pass {sender.him} up a case.`, if: (s) => load(s) > 0, hint: `It's what they're there for. {sender.He} has the trucks.`, does: [(s) => says('sender')(s), (s) => play(s).end(home(s))], ends: `It goes from hand to hand, up the steps. When it gets to {pilot.first} it stops, for as long as it takes to look at somebody's face by the light of a truck. Then it goes on up.` },
      },
    },
  },
  ends: {
    all: { word: 'All of it', good: true, home: 'Go to bed', words: `Two hundred cases. When the last of it goes up the steps there are people going to work over your head. {hand.first} sits down on the steps and laughs, until somebody has to hit {hand.him} on the back. Nobody on this side of the water would believe it. By dinner time they've all been told.`,
      does: [new Gain('fifty', 0.25), new Name('cunning', 9), new Name('menace', 2), new Talk(7, 3), new Noise('jobs', 6), new Tally(`Two hundred cases. It's the best load of the year, and it was the only one.`), tell] },
    load: { word: 'What she\'d carry', good: true, home: 'Go to bed', words: `You've got {nwcases} on the pier, and the boat's sitting up in the water again and looking about her. {hand.first} has kissed the last one. By then it's light enough to see what you all look like.`,
      does: [(s) => new Gain('fifty', 50 / load(s)).run(s), new Name('cunning', 5), new Talk(4, 2), new Noise('jobs', 4), tell] },
    half: { word: 'Fifty', good: true, home: 'Go to bed', words: `Fifty cases. You could have fetched them in a taxi. {hand.first} counts them, and after that {hand.he} counts everybody on the steps, twice, to be sure of getting the same number. Somebody has opened one already. It's very good.`,
      does: [new Gain('fifty'), new Name('cunning', 2), new Talk(2, 1), tell] },
    shared: { word: 'Halves', good: true, home: 'Go home, and say nothing', words: `{rival.first} goes off to the left, and you go off to the right, and neither of you looks round. There are people in two houses who'll want to know how anybody could stand on one deck with the other lot and come home with half. They weren't there. It was quite easy.`,
      does: [(s) => new Gain('fifty', 50 / Math.max(50, load(s))).run(s), new Name('honour', 6), new Bond('rival', 'v2_narrows_shared', 16), new Talk(1, 5), new Tally(`{rival.name} of {them} has the other half, and you've each got something on the other.`), tell] },
    coat: { word: 'One coat', good: true, home: 'Go home without it', words: `You come in with {rival.first} in your coat, [load:50? sitting on fifty cases|and no whisky whatever]. {rival.He} can stand, by the steps. "What do I owe you for the ride?" {rival.he} says. {rival.He} goes up them one at a time, holding the coat shut at the neck, and nobody has the heart to ask {rival.him} for it.`,
      does: [(s) => { if (load(s)) new Gain('fifty').run(s); }, new Name('honour', 9), new Talk(2, 4), new Tally(`{rival.name} of {them} is alive, and has got your coat.`), tell] },
    fishing: { word: 'Fishing', home: 'Go home', words: `There's nothing in the boat but wet people. You went out at eleven with a flask of tea, and you've come back [flask:lamp,sender? without that|with a flask of tea]. {hand.first} looks into the bucket. There's an eel in it.`,
      does: [new Talk(-1, 1), new Tally(`Whatever there was is on the bottom, and it'll keep.`), tell] },
    taken: { word: 'Dry feet', home: 'Say good morning to the sergeant', words: `They're very polite. They give you a blanket each, and cocoa. [sorry:yes? "I'm sorry," says {lampman.first}, "there were two of them awake."|{lampman.first} spells your name for them, without having to ask.] The sun comes up behind the customs house while you're signing for your own belt. They've left [load:0? the bucket|your cases] standing on the quay, in the open, and you've never seen so many policemen take an interest in the sunrise.`,
      does: [new Heat(16), new Noise('jobs', 8), new Name('menace', -1), new Tally(`They'll want a fine, and they'll want to know who had the bow.`), tell] },
    collar: { word: 'By the collar', good: false, home: 'Go home, if somebody will carry you', words: [[(s) => s.x.came === 'theirs' && s.x.bow !== 'pilot', `You remember thinking about the money. Then something has you by the collar, and it's pulling you along on your back, quite roughly, like a sack that it means to go back and complain about. It's {hand.first}, who had always said that {hand.he} couldn't swim. There's mud, and then there are steps, and there isn't any boat.`], `You remember thinking about the money. Then something has you by the collar, and it's pulling you along on your back, quite roughly, like a sack that it means to go back and complain about. It's {pilot.first}. {pilot.He} took {pilot.his} boots off an hour ago. There's mud, and then there are steps, and there isn't any boat.`],
      does: [new Cases(-200), new Health('you', -16), (s) => { const p = s.x.came === 'theirs' && s.x.bow !== 'pilot' ? 'hand' : 'pilot'; new Owes('you', 'v2_narrows_collar', 34, p).run(s); }, new Talk(-1, 0), new Tally(`Everybody who went out in it has come home. The boat hasn't.`), tell] },
    mud: { word: 'High and dry', home: 'Walk home', words: `By five there's no sea at all. You're sitting in a boat in the middle of a field. At six the ferry goes by, and four hundred people come over to one side of it to look. By seven they're walking out from the shore with their shoes round their necks, whole families, and prams. They wish you good morning. They can manage two cases to a pram.`,
      does: [(s) => { s.x.gave = load(s) > 0 ? 'yes' : 'no'; puts(s, -200); }, new Name('generosity', 8), new Heat(4), new Talk(3, 3), (s) => { if (s.x.gave === 'yes') play(s).mark(`There'll be a drink in every kitchen by the water tonight, and they know whose it was.`); else play(s).mark(`There wasn't anything in the boat. They came anyway, and somebody had brought eggs.`); }, tell] },
    calm: { word: 'Flat calm', good: false, home: 'Go home', words: `[load:0? There's nothing on the pier but you, and a very nice hat.|You've got {nwcases} on the pier, and there's a very nice hat on top of them.] It must have come in on the tide with you. [bow:pilot? {pilot.first} picks it up, and turns it round, and looks inside it for the name. Then {pilot.he} gives it to you.|{hand.first} picks it up, and doesn't know who to give it to.]`,
      does: [(s) => { if (load(s)) new Gain('fifty', 50 / load(s)).run(s); }, new Name('honour', -8), new Name('menace', 6), new Dread('pilot', 'v2_narrows_calm', 14), new Tally(`{rival.name} of {them} asked you what it was like.`), tell] },
  },
  drawn: (s) => ({
    load: load(s), hour: s.at, tide: s.x.bow === 'pilot' || s.v.g.tide > 0 ? body(tide(s.at)) : undefined, low: s.at >= 8, lamp: Math.round(s.g('lamp') / 5) * 5, boat: Math.round(s.g('boat') / 5) * 5, place: s.x.place, bow: s.x.bow,
    lit: s.v.beat === 'cutter' || s.v.beat === 'lit', sender: s.x.crew === 'both' && !(s.x.pumps === 'yes' && s.v.beat === 'load') ? s.n('sender') : undefined, hand: s.n('hand'), pilot: s.x.bow === 'pilot' ? s.n('pilot') : undefined, rival: s.x.fate === 'aboard' ? s.n('rival') : undefined,
    other: ['ship', 'load', 'ask', 'offer'].includes(s.v.beat), boots: s.seen('load') && s.x.bow === 'pilot' && load(s) >= 200, know: { marks: s.x.marks === 'yes', liner: s.x.liner === 'yes', counted: s.x.counted === 'yes' },
  }),
  sense: (s, open) => {
    const take = (...ks: string[]) => ks.find((k) => open.includes(k)) ?? open[open.length - 1], n = load(s);
    switch (s.v.beat) {
      case 'start': return s.v.dice % 3 ? 'chan' : 'flats';
      case 'cutter': return take('tea', 'count');
      case 'talk': return take('marks', 'him', 'where');
      case 'sick': return 'bucket';
      case 'ship': return s.v.dice % 4 === 1 ? 'halves' : take('pay', 'halves');
      case 'load': return n > 100 ? take('back') : take('more', 'go');
      case 'ask': return s.v.dice % 2 ? 'truth' : 'pilot';
      case 'offer': return take('boots');
      case 'back': return 'slow';
      case 'shout': return 'go';
      case 'stops': return take('whisky', 'bail');
      case 'name': return 'sender';
      case 'bow': return 'right';
      case 'home': return floats(s) && s.x.bow === 'pilot' ? 'flats' : n > 0 && floats(s, 17) && s.x.bow === 'pilot' ? take('over') : 'chan';
      case 'chan': return 'dash';
      case 'lit': return take('wait', 'clock');
      case 'walks': return 'out';
      case 'aground': return take('push');
      case 'sinks': return take('over', 'all');
      default: return take('night', 'hat', 'hand', 'was', 'never', 'quiet');
    }
  },
  leave: 'Somebody sensible plays the rest of it: a hundred cases, the slow way over the bar, back for anybody who\'s shouting, and the flats if there\'s water on them.',
  tune: 'sea', gives: ['told', 'heard', 'cold', 'fate', 'load', 'lied', 'read', 'walked', 'flask', 'blind', 'drew', 'gave', 'captain', 'lampman', 'rival', 'them', 'hand'],
  arranges: (c) => {
    const { w, rng } = c, all = Object.values(w.people).filter((p) => lostAtSea(p, w) && (w.hoods[p.hood]?.docks || p.role === 'dockworker')), p = rng.pick(all.length ? all : Object.values(w.people).filter((q) => lostAtSea(q, w)));
    if (p) die(c, p, 'drowned', undefined, { place: 'on the wreck side of the Narrows' });
  },
  memories: {
    v2_narrows_tea: '{who} threw {you} up a flask of tea in {yr}, in the Narrows, at midnight. {you} was being sick at the time.',
    v2_narrows_asked: '{who} asked {you} in {yr} what {your} brother had been like. Nobody else had.',
    v2_narrows_never: '{who} asked {you} in {yr} if {you} had really never had a cold.',
    v2_narrows_pump: '{who} lent {you} to a schooner in {yr}, for the pump.',
    v2_narrows_halves: '{who} said "halves" to {you} across a deck in {yr}, and meant it.',
    v2_narrows_back: '{who} sent fifty cases back up in {yr}, because of the look on {your} back.',
    v2_narrows_truth: '{who} told {you} what it was like on the bar in {yr}, when it would have paid not to.',
    v2_narrows_mypilot: '{who} said "my pilot" in {yr}, and {you} was standing there.',
    v2_narrows_boots: '{who} was the only one who asked, in {yr}, why {you} had taken {your} boots off.',
    v2_narrows_taxi: '{you} was in the sea in {yr}, calling a cab. {who} came.',
    v2_narrows_lantern: '{who} sent the cutter to fetch {you} out of the sea in {yr}.',
    v2_narrows_on: '{who} heard somebody calling in the Narrows in {yr}, and opened up the engine. {you} was in the boat.',
    v2_narrows_told: '{who} gave {you} the name in {yr}, over the noise of the engine.',
    v2_narrows_me: '{who} said "I did" in {yr}, and it was {you} who had.',
    v2_narrows_cold: '{who} said something to {you} about a cold, in an open boat, in {yr}.',
    v2_narrows_read: '{who} stood in the bow in {yr} and told {you} what the water was like, and it was.',
    v2_narrows_clock: '{you} turned the light on the fish market clock in {yr}, so that {who} could see the time.',
    v2_narrows_rope: '{who} got out in {yr}, and took the other side of the rope.',
    v2_narrows_send: '{who} sent {you} over the side in {yr}, in {your} good overcoat.',
    v2_narrows_wreck: '{who} was there in {yr} when {you} put a hand on the fifth rib.',
    v2_narrows_quiet: '{who} held the boat off the wreck in {yr}, and let {you} be.',
    v2_narrows_hand: '{who} held a hand over {your} mouth in {yr}, for the whole length of a liner.',
    v2_narrows_shared: '{you} and {who} had half each of a ship in {yr}. They were never there.',
    v2_narrows_collar: '{you} had {who} by the collar in {yr}, all the way in to the steps.',
    v2_narrows_calm: 'Somebody asked {who} what it was like on the bar, in {yr}, and {you} heard what {who} said.',
  },
});
