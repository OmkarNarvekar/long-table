// The recording. Somebody close has let the telephone man in, and there's a microphone in the room where they all eat on a Thursday. If
// nobody on his side is counting the telephone man's visits, he has the meeting, and years later he hears it played. If somebody is, he's
// taken for a walk, and then he knows about it and they don't know that he does. What was said is kept word for word (`tape/`): this story
// only opens the door of each room, and looks at how it went.
import { Bond, Dread, Esteem, Heat, Learns, Name, Owes, Slight, Written, type Does } from '../../../cards/results';
import '../../../cards/family/card';
import type { Stage, When } from '../../../cards/stage';
import '../cast';
import { Close, kinTo, outranks, atOdds, RING } from '../../../directors/close';
import { Later, NotePart, PersonPart, sayPerson, SumPart } from '../../../directors/parts';
import { newHouseFor } from '../../../family';
import { makePerson } from '../../../gen';
import { die } from '../../../life';
import { askedOf } from '../../../scenekit';
import type { Person, World } from '../../../types';
import { age, isAlive, P, skill } from '../../../world';
import { era, known, me, mine, noise } from '../../kit';
import { EARS } from '../../tape/data/ears';
import { openHearing } from '../../tape/hearing';
import { loud, tapeNow, tapeOf } from '../../tape/kit';
import { openMeeting, roomOf } from '../../tape/meeting';
import { lapse, openPlay, sortFor } from '../../tape/thursday';
import { Deed, Marks, said, Says, Story, Then } from '../kit';
import { Noise, Talk } from '../results';

const wiseOne = (w: World, p: Person) => p.rank === 'consigliere' && p.outfitId === mine(w)?.id && skill(p, 'acumen') >= 13;
/** Who counted the visits: his consigliere, if he has a good one, or himself, if he looked at the right person or has the head for it. */
const counted = (s: Stage) => (s.there('cons') ? 'walk' : tapeOf(s.w)?.looked !== undefined || (s.you.rank === 'consigliere' && skill(s.you, 'acumen') >= 13) || skill(s.you, 'cunning') >= 15 ? 'found' : 'gap');
/** Why somebody would do it. It's true already, or the police have had to go and find one. */
const REASONS: readonly [(w: World, p: Person) => boolean, (is: (form: string) => string) => string][] = [
  [(w, p) => p.wealth < era(w, 60), (is) => `They knew what ${is('he')} owed, and to whom, down to the week.`],
  [(_w, p) => (p.heat ?? 0) > 18, (is) => `They had enough on ${is('him')} already, and they'd put it all out on a table and let ${is('him')} read it.`],
  [() => true, (is) => `They'd stopped ${is('his')} car in February. There was something in the boot that wasn't ${is('theirs')}, and they said that they'd need a while to decide what it was.`],
];
const plainOnes = (s: Stage) => tapeNow(s.w).reel.filter((x) => x.how === 'plain').length;
/** What they've got, when it comes to it. */
const evidence = (s: Stage) => (plainOnes(s) || loud(tapeNow(s.w).reel).length > 1 ? 'summons' : 'fishy');
function listener(s: Stage): number {
  const { c, w, rng } = s, sort = sortFor(c), e = EARS.find((x) => x.key === sort)!.def, heritage = rng.pick(['anglo', 'irish', 'jewish'] as const), hood = rng.int(0, w.hoods.length - 1), house = newHouseFor(c, heritage, hood);
  const p = makePerson(c, { sex: rng.chance(0.55) ? 'm' : 'f', age: rng.int(...(e.age as [number, number])), heritage, houseId: house.id, last: house.name, hood, tier: 'full', role: 'agent' }); house.head = p.id; s.x.sort = sort; return p.id;
}
const act: Does[] = [
  new Marks('ear', listener), new Marks('sort', (s) => String(s.x.sort)), new Marks('talking', 'yes'),
  (s) => { openPlay(s.c, s.n('ear'), String(s.x.sort), s.p('insider')?.id); }, new Then('kinsman', [24, 34]),
];
const KNOWN = {
  pull: { say: `Pull it out of the wall.`, hint: `You'd be safe tonight. They'd start again somewhere, and you wouldn't be told where.`, does: [new Noise('rackets', -8), new Marks('pulled', 'yes'), new Then('kinsman', [10, 20])], ends: `It was behind the picture of {portrait}, about the size of a coat button. You put it in the soup. On Friday there was no van in the street, and by the Friday after there was a different one, two streets away.` },
  silent: { say: `Leave it there, and never say anything in that room again.`, hint: `Somebody has to go on talking in there, or they'd wonder. They won't know why it's always them.`, does: [new Noise('rackets', -12), new Noise('jobs', -8), new Name('cunning', 3), new Then('kinsman', [10, 20])], ends: `You do your business in the yard now, in your overcoats. Two of them have been left in the warm to talk about anything that they like. They think that it's an honour.` },
  talk: { say: `Leave it there, and give them something to listen to.`, hint: `You'd write it, and they'd act it, every other Thursday. Some of it had better be true.`, does: act, ends: `You looked at the room for a while, the way that you'd look at a stage. There are two bad chairs, and nobody can ever hear the end by the window.` },
};

/** How it's told, years later. The first of them that's so. */
const TOLD: readonly (readonly [When, string])[] = [
  [['talking:yes', said('bench')], '{you} found a microphone in the room where they all ate, and gave it a play every other Thursday, and nine people were arrested at another table altogether.'],
  [['talking:yes', said('summons')], '{you} found a microphone in the room where they all ate, and gave it a play every other Thursday, and had to go to court and hear {you.self} on it all the same.'],
  [['talking:yes', said('gone_quiet')], '{you} found a microphone in the room where they all ate, and gave it a play every other Thursday, until a man came about the telephone and took it away.'],
  ['talking:yes', '{you} found a microphone in the room where they all ate, and gave it a play every other Thursday.'],
  ['pulled:yes', '{you} found a microphone in the room where they all ate, and put it in the soup.'],
  [(s) => s.holds(said('walk:silent')) || s.holds(said('found:silent')), '{you} found a microphone in the room where they all ate, and left it there to listen to the veal, and did business in the yard in an overcoat.'],
  [said('summons'), 'There was a microphone in the room where they all ate, and {you} had to go to court and hear {you.self}, and be asked what {you.he}\'d meant.'],
  [said('gone_quiet'), 'There was a microphone in the room where they all ate, and one night a man came about the telephone and took it away, and {you} had the hole filled in.'],
  [said('fishy'), 'There was a microphone in the room where they all ate, and all that anybody got out of {you}\'s table was the recipe for the veal.'],
];

export const RECORDING = new Story('v2_recording', {
  name: 'The recording', about: 'There\'s a microphone in the room where you all eat on a Thursday. It depends on who has been counting.',
  years: [1962, 1996], rests: 45, first: 'supper', needs: ['an outfit', 'people of his own'],
  cast: {
    room: new NotePart(({ w }) => roomOf(w)?.name ?? 'the club'),
    cons: new PersonPart({ optional: true, also: (p, { w }) => wiseOne(w, p) }),
    insider: new Close([RING.siblingsMates, RING.matesSiblings, RING.nephews, RING.childrensMates, RING.cousins, RING.uncles, RING.friends, RING.men, RING.mates], { age: [19, 72], never: [outranks, atOdds, kinTo('cons')], also: (p, { w }) => !!roomOf(w) && p.rank !== 'consigliere' && p.rank !== 'boss' }),
  },
  later: { ear: new Later(), price: new SumPart(({ w }) => askedOf(w, me(w), 1100)), small: new SumPart(({ w }) => askedOf(w, me(w), 190)), why: new NotePart((c, so) => { const p = c.w.people[Number(so.insider)]; return p ? REASONS.find(([is]) => is(c.w, p))![1]((f) => sayPerson(c, p, f)) : 'Nobody could say why.'; }), bench: new NotePart((_c, so) => (EARS.find((e) => e.key === so.sort) ?? EARS[0]).def.bench) },
  doors: {
    after: counted,
    tape: evidence,
    ending: (s) => { const t = tapeOf(s.w); if (!t?.play) return evidence(s) === 'summons' && plainOnes(s) > 1 ? 'summons' : 'gone_quiet'; lapse(s.w); return t.play.end === 'blown' ? 'summons' : t.play.end === 'rival' ? 'bench' : 'gone_quiet'; },
  },
  deeds: {
    verdict: (s) => { const t = tapeOf(s.w); if (!t?.last) return; if (t.last === 'won') { known(s.w, mine(s.w), 9, 6); s.you.heat = (s.you.heat ?? 0) * 0.4; } else if (t.last === 'hung') { known(s.w, mine(s.w), 5, 1); s.you.heat = (s.you.heat ?? 0) * 0.7; } else noise(s.w, mine(s.w), 'rackets', -10); t.last = undefined; },
    drive: (s) => { const p = s.p('insider'), by = mine(s.w)?.boss; if (isAlive(p)) die(s.c, p, 'murder', by !== undefined && isAlive(P(s.w, by)) ? by : s.you.id); },
  },
  chapters: {
    supper: {
      stamp: 'THURSDAY', art: 'table', with: ['insider'], mood: 'warm', size: 0.4,
      title: 'There\'s veal on a Thursday',
      words: `It's the table at the back of {room}, and it's been the same table for years. {insider.name} got here before you did, which {insider.he} never does. {insider.He}'s your {insider.kin}, so {insider.he} gets fed whether there's business or not. {insider.He} has kept you the good chair, the one under the picture of {portrait}, and says that you'll be out of the draught.\n\nThere are five things that want saying before the coffee, and the people who'll go and do them are all here.`,
      answers: {
        sit: { say: `Sit down, and say them.`, hint: `You'll choose how you put each one.`, does: [(s) => { openMeeting(s.c, s.p('insider')?.id); }, new Then('after', [20, 40])], ends: `Somebody poured. Somebody shut the door.` },
        home: { say: `"I've got a headache. It can all wait."`, hint: `Nothing gets done this week, and nothing gets said.`, does: [new Slight('insider', 'v2_tape_left', 2)], ends: `You had the veal wrapped up, and went home. {insider} came out to the car after you. {insider.He} said that you ought to come back in, just for the coffee, and then {insider.he} said it again.` },
      },
    },

    // -------------------------------------------------------------- somebody has been counting
    walk: {
      stamp: 'PAST THE CHURCH', art: 'street', with: ['cons'], broken: 'gap', mood: 'tense', size: 0.7,
      title: '{cons} would like some air',
      words: `It's freezing, and {cons.name} hates walking. {cons.He} took your arm at the door of {room} and talked about {cons.his} knees as far as the church. Then {cons.he} stopped talking about {cons.his} knees.\n\n"The telephone man came twice in March," {cons.he} says. "The first time, he was fat." {cons.He} waits for a tram to go by. "It's behind {portrait}. I've not touched it. They don't know that we know, and there's nobody else who does. There's something else as well, and I'd like to be sure of it before I say it."`,
      opens: [new Learns('cons', 'acumen', 1)],
      answers: KNOWN,
    },
    found: {
      stamp: 'BEHIND THE PICTURE', art: 'table', mood: 'tense', size: 0.7,
      title: 'It\'s the size of a coat button',
      words: `Somebody at that table had wanted things said twice, and it had been bothering you like a stone in a shoe. So this morning you went to {room} by yourself, before the cook. You looked under the chairs, and in the lamp. You took down the picture of {portrait}, and there was a hole behind it, very neat, with a coat button in it, and the coat button had a wire.\n\nThe telephone man came twice in March. You remember it now. The first time, he was fat. You hung {portrait} up again and went and stood in the street, and your hands were cold.`,
      opens: [new Learns('you', 'cunning', 1)],
      answers: KNOWN,
    },
    gap: {
      stamp: 'IN MARCH', art: 'street', meets: ['small'], mood: 'plain', size: 0.4,
      title: 'The telephone man came twice',
      words: `It isn't anything. The cook at {room} mentioned it, because he'd had to make two lots of coffee. A man came to mend the telephone, and it hadn't been broken. A week later another one came to see if it was mended.\n\nThere's a van that's been outside the shoe shop since then with a flat tyre. The shoe shop says that it doesn't mind.`,
      answers: {
        look: { say: `Have the room taken to pieces.`, hint: `It goes by your cunning, and by who does the looking.`, cost: 'small', goes: [{ odds: (s) => Math.max(0.2, Math.min(0.9, 0.3 + skill(s.you, 'cunning') * 0.035)), does: [new Then('found', [2, 5])], ends: `They had the floor up, and found a hundred and forty hairpins. Nobody had looked at the walls. You lay awake thinking about the walls.` }, { does: [new Then('tape', [420, 780])], ends: `They had the floor up, the lamp down, and the stuffing out of the good chair. They found a hundred and forty hairpins and a ring that somebody's wife had cried about. {Portrait} went back up last of all, a bit crooked.` }] },
        move: { say: `Eat somewhere else for a while.`, hint: `Whatever has been said has been said.`, does: [new Noise('rackets', -5), new Marks('moved', 'yes'), new Then('tape', [420, 780])], ends: `You eat at a place by the bridge now. The veal's not as good. The van got its tyre mended the same week.` },
        leave: { say: `"So the telephone works."`, hint: `It's probably only the telephone.`, does: [new Then('tape', [420, 780])], ends: `It does. It's never worked better. There's a sort of click on it, when you pick it up, as if somebody were glad that you'd called.` },
      },
    },

    // -------------------------------------------------------------- who let him in
    kinsman: {
      stamp: 'WHO LET HIM IN', art: 'door', with: ['insider'], broken: 'nobody', meets: ['why'], mood: 'dark', size: 0.8,
      title: 'Somebody opened the door',
      words: `[cons? {cons} has been putting it off. {cons.He} says it to {cons.his} gloves.|You'd been putting it off yourself.] The place was shut on the day of the fat man, so somebody had to let him in, and make him a coffee, and wait. The cook's boy saw who it was. It was {insider.name}.\n\n{insider.He}'s your {insider.kin}. {why} {insider.He} asked them for one thing, which was to be told when it was over. {insider.He}'s coming to eat on Thursday. {insider.He} always brings the bread.`,
      answers: {
        sit: { say: `Sit down with {insider.him}, and ask.`, hint: `Nobody else needs to know. You'd be the one who'd have to forget it.`, does: [new Owes('insider', 'v2_tape_forgave', 30), new Bond('insider', 'v2_tape_forgave', 8), new Learns('you', 'presence', 1), new Then('ending', [40, 52])], ends: `{insider.He} told you all of it before you'd got your coat off. Then {insider.he} said that {insider.he}'d kept you the good chair so that you'd be near it, and that {insider.he}'d thought about that every night since. You both looked at the bread. In the end you cut it.` },
        use: {
          if: (s) => { const p = tapeOf(s.w)?.play; return !!p && !p.end; }, say: `Say nothing, and let {insider.him} carry something back to them.`, hint: `They trust {insider.him}. Whatever {insider.he} tells them, they'd believe the wall as well.`,
          does: [(s) => { const p = tapeOf(s.w)?.play; if (p) { p.faith = Math.min(100, p.faith + 20); p.knowsInsider = true; } }, new Name('cunning', 4), new Then('ending', [40, 52])], ends: `You told {insider.him} in confidence that you were worried about the car, and that you'd only ever talk at the table from now on. {insider.He} squeezed your arm. {insider.He} was so relieved for you.`,
        },
        send: { say: `"There's a job in Florida. It starts tomorrow."`, hint: `{insider.He}'d understand. So would everybody who asked where {insider.he} was.`, does: [new Dread('insider', 'v2_tape_sent', 12), new Slight('insider', 'v2_tape_sent', 10), (s) => { const p = s.p('insider'), t = tapeOf(s.w)?.play; if (p) { p.outfitId = p.outfitId === mine(s.w)?.id && p.rank === 'associate' ? null : p.outfitId; } if (t) { t.men = t.men.filter((x) => x !== p?.id); t.faith = Math.max(0, t.faith - 8); } }, new Then('ending', [40, 52])], ends: `{insider.He} went white, and then {insider.he} thanked you. The family had a lunch, and nobody could understand why it was so sudden. {insider.He} left the bread with your coat.` },
        drive: {
          if: (s) => !RING.children(s.w, s.you).includes(s.p('insider')!) && s.p('insider')?.id !== s.you.spouse && age(s.w, s.p('insider')!) >= 21, say: `Say it to somebody who'll take {insider.him} for a drive.`, hint: `{insider.He} did it to all of you. There'd be a funeral, and you'd have to stand at the front of it.`,
          does: [new Name('menace', 6), new Heat(9), new Deed('drive', 2), new Learns('you', 'nerve', 1), new Then('ending', [40, 52])], ends: `You said it in the yard, and it took four words. On Thursday there wasn't any bread. Somebody went out to look for some, and nobody said why there wasn't any.`,
        },
      },
    },
    nobody: { stamp: 'WHO LET HIM IN', art: 'door', title: 'It was only a workman', mood: 'plain', size: 0.3, words: `You've asked everybody who had a key. The place was shut, there wasn't a mark on the door, and nobody has a good answer. [cons? {cons} says that you may never know, and that {cons.he}'d sooner have known.|You may never know. You'd sooner have known.]`, answers: { ok: { say: `Change the locks.`, does: [new Then('ending', [40, 52])], ends: `There are four new keys, and you know where all of them are.` } } },

    // -------------------------------------------------------------- how it ends
    bench: {
      stamp: 'A BENCH, IN SPRING', art: 'street', with: ['ear'], broken: 'gone_quiet', meets: ['bench'], mood: 'warm', size: 0.8,
      title: 'Somebody sits down beside you',
      words: `They've arrested nine people from another table altogether. It was in all the papers, with a drawing of a microphone. You were on a bench with the racing page when somebody sat down at the other end of it, with a flat brown envelope, and looked at the pigeons.\n\n"{bench}" {ear.He} hasn't told you {ear.his} name. "They gave me a medal for it on Tuesday. I've come to say that whoever wrote those Thursdays is wasted where he is." {ear.He} puts the envelope down between you. "That's my copy. I wrote on it. There isn't another."`,
      opens: [new Heat(-12)],
      answers: {
        take: { say: `Pick it up.`, hint: `It's everything that was said, with what somebody thought of it in the margin.`, does: [(s) => { tapeNow(s.w).pages = true; }, new Bond('ear', 'v2_tape_wrote', 16), new Esteem('ear', 'v2_tape_wrote', 14), new Talk(4, 6), new Says('noticed', () => ({ how: 'knew' })), new Written('Somebody who listened for a living left an envelope on a bench.')], ends: `When you looked up, there was nobody there but the pigeons.` },
        burn: { say: `"I don't know what you're talking about. Have you got a match?"`, hint: `You'd never know what it said. Neither would anybody else.`, does: [new Esteem('ear', 'v2_tape_burnt', 12), new Name('cunning', 5), (s) => { tapeNow(s.w).play = undefined; }, new Says('noticed', () => ({ how: 'knew' }))], ends: `{ear.He} had one. The two of you watched it burn in the litter basket, like people waiting for a tram. "That was the right answer," {ear.he} said. "I was rather hoping that it wouldn't be."` },
        hire: { say: `"What do they pay you?"`, hint: `It's an insult, or it isn't.`, goes: [{ odds: (s) => Math.max(0.15, Math.min(0.7, (skill(s.you, 'presence') - 6) * 0.055)), does: [new Owes('ear', 'v2_tape_asked', 14), new Noise('rackets', -14), new Noise('jobs', -10), (s) => { tapeNow(s.w).pages = true; }], ends: `{ear.He} told you. It was a shameful number, and you both sat there being ashamed of it. {ear.He} won't work for you. But the telephone rang once on Sunday, and stopped, and there was somebody in a van two streets away who had to go home.` }, { does: [new Slight('ear', 'v2_tape_asked', 8), new Heat(6), (s) => { tapeNow(s.w).play = undefined; }], ends: `{ear.He} picked up the envelope again. "That's the only line of yours that I didn't believe," {ear.he} said.` }] },
      },
    },
    gone_quiet: {
      stamp: 'IN THE MORNING', art: 'street', mood: 'plain', size: 0.3,
      title: 'The van has gone', words: `It went in the night. It left a clean patch on the road, exactly the shape of a van. The cook at {room} says that a man came about the telephone, a thin one, and was four minutes behind {portrait}, and took a coffee standing up.\n\nWhatever they'd hoped for, they haven't got enough of it.`,
      answers: { ok: { say: `Fill in the hole.`, does: [new Noise('rackets', -6), new Heat(-8), (s) => { tapeNow(s.w).play = undefined; tapeNow(s.w).reel = []; }], ends: `It took one spoon of plaster. Nobody sits under {portrait} all the same.` } },
    },
    fishy: {
      stamp: 'THE LAW', art: 'court', mood: 'light', size: 0.4,
      title: 'They\'ve had it for a year',
      words: `Your lawyer has seen what they've got, and he had to go and sit down. There was a microphone in {room}. They listened to your table all through that spring, and four people typed it out. It's veal. It's somebody's feet. There are eleven minutes in which nobody speaks at all, and somebody can be heard drawing on a tablecloth.\n\nThe prosecutor asked for another month, and the judge asked what for.`,
      answers: { ok: { say: `"Did they get the recipe?"`, does: [new Talk(6, 4), new Heat(-10), new Name('cunning', 5), (s) => { tapeNow(s.w).reel = []; }, new Says('noticed', () => ({ how: 'knew' }))], ends: `They did. It's Exhibit Four. You've had it framed, and it's hanging where {portrait} was.` } },
    },
    summons: {
      stamp: 'THE LAW', art: 'court', meets: ['price', 'small'], mood: 'dark', size: 0.9,
      title: 'They\'d like to play you something',
      words: `It was behind {portrait}, in {room}, and it was there that Thursday. You'd nearly forgotten that Thursday. They've got a reel of it, and they're going to play it to twelve people, and stop it now and then to ask you what you meant.\n\nYou're allowed to see the pages first. It's all there. They've even typed the coughs. It says exactly what you said.`,
      answers: {
        best: { say: `Get the best lawyer that there is.`, hint: `They'll start out thinking a bit better of you.`, cost: 'price', does: [(s) => { openHearing(s.c, 2); }, new Deed('verdict', 1)], ends: `He read it through twice, and asked you who the plumber was. Then he told you not to tell him.` },
        local: { say: `Get the man that you've always had.`, hint: `He knows you, for better or worse. He's a kind man, and he shouts.`, cost: 'small', does: [(s) => { openHearing(s.c, 1); }, new Deed('verdict', 1)], ends: `The old man read it as far as the third page. "You've a lovely speaking voice," he said.` },
        self: { say: `"I'll tell them myself. It's my voice."`, hint: `Nobody to pay, and nobody to stop you.`, does: [(s) => { openHearing(s.c, 1); }, new Deed('verdict', 1)], ends: `You read it at the kitchen table with a pencil. You sound older than you'd thought.` },
      },
    },
  },
  after: (s) => TOLD.find(([when]) => s.holds(when))?.[1],
});
