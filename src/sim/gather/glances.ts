// What can be seen from across the floor: a sentence, or two, about the people standing in each part of a room. Most of the
// lines are true of those two in particular (a man and his capo, two families, a girl and somebody's nephew), so a player who
// reads the room learns who is who before he has said a word. Pure, and no two parts of a room are described in the same way.
import type { Person, Room, World } from '../types';
import { yearOf } from '../calendar';
import { age, closeKin, has, hatred, isAlive, isLawman, P } from '../world';
import { rankValue } from '../outfits';
import { atWar } from '../ops';
import { isFriend } from '../ties';
import { first, He, he, him, his } from '../text';
import { luck } from '../talk/kit';
import { knowsWant } from '../talk/wants';
import { together } from './guests';
import { likes, ROOMS, shiva, there } from './kit';

type Two = (a: Person, b: Person, w: World) => string;
interface Pair { v: number; t: (w: World, a: Person, b: Person, r: Room) => boolean; say: Two[] }

// ---------------------------------------------------------------- the ones that matter: always said, when they are true

const SORE: Two[] = [
  (a, b) => `${first(a)} and ${first(b)} are at opposite ends of it, and each of them knows exactly where the other one is.`,
  (a, b) => `${first(b)} is talking. ${first(a)} is looking at the back of ${first(b)}'s neck.`,
  (a, b) => `There's an empty chair between ${first(a)} and ${first(b)}. People go to sit in it and think better of it.`,
  (a, b) => `${first(a)} and ${first(b)} are being very polite to each other.`,
  (a, b) => `${first(a)} moved ${his(a)} glass when ${first(b)} put one down next to it.`,
  (a, b) => `Somebody has sat ${first(a)} and ${first(b)} down together, and somebody is going to hear about it.`,
  (a, b) => `${first(a)} gets up whenever ${first(b)} sits down.`,
];
const WAR: Two[] = [
  (a, b) => `${first(a)} and ${first(b)} are on different sides this year. Each of them has a hand where the other one can see it.`,
  (a, b) => `There's a strip of floor between ${first(a)}'s people and ${first(b)}'s, and nobody is using it but the waiters.`,
];
const LOW: Two[] = [
  (a, b) => `${first(a)} and ${first(b)} stopped talking when the waiter came, and waited until he'd gone.`,
  (a, b) => `${first(a)} and ${first(b)} have their heads together. It isn't about the veal.`,
  (a, b) => `${first(a)} is saying something to ${first(b)} without looking at ${him(b)}.`,
  (a, b) => `${first(a)} asked ${first(b)} for a light. ${He(a)} had one lit already.`,
  (a, b) => `Whenever anybody comes near ${first(a)} and ${first(b)} they turn out to be talking about the weather.`,
];

// ---------------------------------------------------------------- the ones that are true, and may be said

const free = (w: World, x: Person) => !isAlive(P(w, x.spouse));
const same = (a: Person, b: Person) => a.outfitId !== null && a.outfitId === b.outfitId;
const PAIRS: Pair[] = [
  { v: 3, t: (_w, a, b) => a.spouse === b.id, say: [
    (a, b) => `${first(a)} is picking something off ${first(b)}'s shoulder that may not be there.`,
    (a, b) => `${first(a)} and ${first(b)} came together and haven't spoken since the hats.`,
    (a, b) => `${first(b)} has asked ${first(a)} twice if ${he(a)} wants to go home, and ${first(a)} has said no twice.`,
    (a, b) => `${first(a)} is telling it, and ${first(b)} is correcting the dates.`,
    (a, b) => `${first(b)} has taken the glass out of ${first(a)}'s hand and put bread in it.`,
    (a, b) => `${first(a)} knows what ${first(b)} is about to say, and is getting ready not to laugh.`,
    (a, b) => `${first(a)} and ${first(b)} are going through who has got fat, without moving their lips.`,
  ] },
  { v: 2.6, t: (w, a, b, r) => r.kind !== 'wake' && (isFriend(w, a.id, b.id) || (likes(w, a, b) >= 34 && likes(w, b, a) >= 20)), say: [
    (a, b) => `${first(a)} has an arm round ${first(b)}'s neck, and is telling ${him(b)} something ${he(b)}'s heard before.`,
    (a, b) => `${first(a)} and ${first(b)} are laughing at something. They stop. They start again.`,
    (a, b) => `${first(a)} is feeding ${first(b)} off ${his(a)} own fork, and being told that it's enough.`,
    (a, b) => `${first(a)} and ${first(b)} have one chair between them and aren't short of chairs.`,
    (a, b) => `${first(a)} has said two words, and ${first(b)} is holding on to the table.`,
    (a, b) => `${first(a)} and ${first(b)} are singing. Nobody else is, yet.`,
  ] },
  { v: 2.6, t: (w, a, b, r) => r.kind === 'wake' && (isFriend(w, a.id, b.id) || (likes(w, a, b) >= 34 && likes(w, b, a) >= 20)), say: [
    (a, b) => `${first(a)} is holding ${first(b)}'s arm, just above the elbow, and neither of them has said anything for a while.`,
    (a, b) => `${first(a)} and ${first(b)} were laughing about something, and remembered where they were.`,
    (a, b) => `${first(a)} has fetched ${first(b)} a chair, and ${first(b)} is refusing it, and it has been going on for some time.`,
    (a, b) => `${first(a)} lent ${first(b)} a handkerchief, and has had to borrow it back.`,
  ] },
  { v: 2, t: (_w, a, b) => a.capo === b.id, say: [
    (a, b) => `${first(b)} is telling ${first(a)} about next week, and ${first(a)} is nodding at all of it.`,
    (a, b) => `${first(a)} laughed a second before ${first(b)} had got to the end.`,
    (a, b) => `${first(b)} is talking. ${first(a)} is holding ${his(b)} plate.`,
    (a, b) => `${first(a)} was sent to find ${first(b)} a chair, and has come back with the good one.`,
    (a, b) => `${first(b)} looked at the window, and ${first(a)} went and shut it.`,
  ] },
  { v: 2.2, t: (_w, a, b) => same(a, b) && b.rank === 'boss' && a.rank !== 'boss', say: [
    (a, b) => `${first(a)} is telling ${first(b)} something ${he(a)} has practised.`,
    (a, b) => `${first(b)} has hold of ${first(a)}'s cheek. It could mean anything.`,
    (a, b) => `${first(a)} is standing. ${first(b)} hasn't said that ${he(a)} needn't.`,
    (a, b) => `${first(b)} asked ${first(a)} something, quietly, and ${first(a)} has put down ${his(a)} fork to think.`,
  ] },
  { v: 2.2, t: (w, a, b) => a.sex !== b.sex && a.houseId !== b.houseId && free(w, a) && free(w, b) && age(w, a) >= 17 && age(w, b) >= 17 && age(w, a) <= 36 && age(w, b) <= 36, say: [
    (a, b) => `${first(a)} and ${first(b)} are standing a foot and a half apart, and both of them know it.`,
    (a, b) => `${first(a)} made ${first(b)} laugh, and is trying to remember how ${he(a)} did it.`,
    (a, b) => `${first(b)} dropped a glove. ${first(a)} is still holding it.`,
    (a, b) => `${first(a)} said something about the weather, and ${first(b)} agreed with it very warmly.`,
    (a, b) => `${first(a)} and ${first(b)} have been about to say goodnight for some time.`,
  ] },
  { v: 1.8, t: (w, a, b) => age(w, a) >= 62 && age(w, b) <= 34, say: [
    (a, b, w) => `${first(a)} has got hold of ${first(b)}'s sleeve, and of ${yearOf(a.born) + (18 + (a.id % 9))}. ${yearOf(w.day) >= 1960 ? 'There were horses in it.' : ''}`.trim(),
    (a, b) => `${first(a)} is telling ${first(b)} who everybody's grandfather was.`,
    (a, b) => `${first(b)} is cutting up ${first(a)}'s meat, and neither of them is mentioning it.`,
    (a, b) => `${first(a)} is explaining to ${first(b)} how it used to be done, and what it used to cost.`,
    (a, b) => `${first(a)} has asked ${first(b)} whose ${b.sex === 'm' ? 'boy' : 'girl'} ${he(b)} is, and hasn't cared for the answer.`,
  ] },
  { v: 2.4, t: (_w, a, b) => a.outfitId !== null && b.outfitId !== null && a.outfitId !== b.outfitId, say: [
    (a, b) => `${first(a)} and ${first(b)} answer to different men, and are being careful with the salt.`,
    (a, b) => `Every time ${first(a)} says the name of a street, ${first(b)} looks at ${his(b)} shoes.`,
    (a, b) => `${first(a)} and ${first(b)} work for different people, and are talking about the fights, and about nothing else, with great care.`,
    (a, b) => `${first(a)} is being shown photographs of ${b.children.length ? `${first(b)}'s children` : `${first(b)}'s dog`}. It counts as a treaty.`,
    (a, b) => `${first(a)} asked ${first(b)} how business was. ${first(b)} said, “What business?” They both enjoyed that.`,
  ] },
  { v: 1.5, t: (_w, a, b) => same(a, b) && a.rank !== 'boss' && b.rank !== 'boss' && Math.abs(rankValue(a.rank) - rankValue(b.rank)) <= 1, say: [
    (a, b) => `${first(a)} and ${first(b)} are talking shop, with the names left out.`,
    (a, b) => `${first(a)} is drawing a street corner on a napkin for ${first(b)}. ${first(b)} has put a saucer on it.`,
    (a, b) => `${first(a)} and ${first(b)} have a bet on something. They're both watching the same waiter.`,
    (a, b) => `${first(a)} is doing the old man's walk for ${first(b)}, sitting down.`,
    (a, b) => `${first(a)} is telling ${first(b)} about a man who isn't here, and ${first(b)} is telling ${him(a)} the rest of it.`,
  ] },
  { v: 1.8, t: (w, a, b) => a.spouse !== b.id && (a.houseId === b.houseId || closeKin(w, a).some((k) => k.id === b.id)), say: [
    (a, b) => `${first(a)} is doing up ${first(b)}'s collar in front of people.`,
    (a, b) => `${first(a)} and ${first(b)} are having the one about the house again.`,
    (a, b) => `${first(a)} and ${first(b)} have the same ears, and are ignoring each other in the same way.`,
    (a, b) => `${first(a)} told ${first(b)} to stand up straight, and ${first(b)} has, a little.`,
  ] },
  { v: 4, t: (w, a, b) => isLawman(w, a) && !isLawman(w, b), say: [
    (a) => `Somebody has given ${first(a)} the best plate in the room. ${He(a)}'s a policeman, and ${he(a)}'s eating it.`,
    (a, b) => `${first(b)} is telling ${first(a)} what a quiet life ${he(b)} leads. ${first(a)} carries a badge, and has asked for the sauce.`,
  ] },
  { v: 1, t: (_w, _a, _b, r) => r.kind !== 'wake', say: [
    (a, b) => `${first(a)} is telling a story with ${his(a)} hands. ${first(b)} is waiting for it to be over.`,
    (a, b) => `${first(a)}, ${first(b)}, and a plate of cookies.`,
    (a, b) => `${first(a)} and ${first(b)} have run out of things to say, and are both looking at the same lamp.`,
    (a, b) => `${first(a)} is explaining something to ${first(b)} on the tablecloth, with salt.`,
    (a, b) => `${first(b)} has got ${first(a)} by the button.`,
    (a, b) => `${first(b)} has said “is that right” to ${first(a)} four times.`,
    (a, b) => `${first(a)} has told ${first(b)} a joke, and ${first(b)} is working on it.`,
    (a, b) => `${first(b)} is looking over ${first(a)}'s shoulder for somebody better.`,
    (a, b) => `${first(a)} is counting something off on ${his(a)} fingers. ${first(b)} is watching the fingers.`,
    (a, b) => `${first(b)} has been introduced to ${first(a)} three times tonight.`,
    (a, b) => `${first(a)} asked after ${first(b)}'s feet, and is being told.`,
    (a, b) => `${first(a)} is selling ${first(b)} something. It may only be an opinion.`,
    (a, b) => `${first(a)} and ${first(b)} are agreeing about the soup.`,
    (a, b) => `${first(a)} has a hand on ${first(b)}'s arm, and is leaning on it more than ${he(a)} was an hour ago.`,
    (a, b) => `${first(a)} and ${first(b)} have found out that they go to the same dentist.`,
  ] },
  { v: 1, t: (_w, _a, _b, r) => r.kind === 'wake', say: [
    (a, b) => `${first(a)} and ${first(b)} are working out how old that makes everybody else.`,
    (a, b) => `${first(a)} is telling ${first(b)} what the doctor said, and showing ${him(b)} where.`,
    (a, b, w) => `${first(a)} and ${first(b)} are reading the cards on the ${w.player.room && shiva(w, w.player.room) ? 'platters' : 'flowers'}, and adding them up.`,
    (a, b) => `${first(b)} asked ${first(a)} how ${he(a)} was. That was ten minutes ago.`,
    (a, b) => `${first(a)} is whispering to ${first(b)}, and you could hear it from the street.`,
    (a, b) => `${first(a)} and ${first(b)} are talking about a horse, very respectfully.`,
    (a, b) => `${first(a)} and ${first(b)} each want the other one to go up first.`,
  ] },
];

const TALK: [number, string][] = [[1933, "whether there'll be beer again"], [1942, 'who is on the relief that shouldn\'t be'], [1946, 'where you can still get tyres'], [1960, 'whether the television will last'], [1976, "what the young people think they're wearing"], [2000, 'where the city put the money'], [9999, 'the parking']];
const THREE: ((a: Person, b: Person, c: Person, w: World) => string)[] = [
  (a, b, c) => `${first(a)} is holding court. ${first(b)} and ${first(c)} are being the court.`,
  (a, b, c, w) => `${first(a)}, ${first(b)} and ${first(c)} have started on ${TALK.find(([y]) => yearOf(w.day) < y)![1]}, and ${first(a)} is winning by being the loudest.`,
  (a, b, c) => `${first(c)} has got in between ${first(a)} and ${first(b)}, and is agreeing with both of them.`,
  (a, b, c) => `${first(a)} said something, and ${first(b)} laughed, and ${first(c)} laughed a good while after that.`,
];

// ---------------------------------------------------------------- somebody by himself

type One = (a: Person, w: World) => string;
const NATURE: [string, One][] = [
  ['drinker', (a) => `${first(a)} has found out where they keep the bottles.`], ['drinker', (a) => `${first(a)} is standing very carefully, with a hand on a chair.`],
  ['paranoid', (a) => `${first(a)} has the chair that faces the door. ${He(a)} came early for it.`], ['gambler', (a) => `${first(a)} is looking round for three men and a pack of cards.`],
  ['devout', (a) => `${first(a)} said grace over a sandwich, and is eating it.`], ['handsome', (a) => `${first(a)} is alone, and four people are working on it.`],
  ['greedy', (a) => `${first(a)} is putting something in a napkin, and the napkin in ${his(a)} pocket.`], ['lonewolf', (a) => `${first(a)} found a chair with nobody near it, and has moved it further off.`],
  ['sharp', (a) => `${first(a)} is watching everybody's hands.`], ['climber', (a) => `${first(a)} is between conversations, and is choosing.`], ['ambitious', (a) => `${first(a)} is between conversations, and is choosing.`], ['envious', (a) => `${first(a)} is turning over a plate to see who made it.`], ['smooth', (a) => `${first(a)} has made three widows laugh since ${he(a)} sat down.`.replace('he sat', `${he(a)} sat`)],
  ['coward', (a) => `${first(a)} knows where all the doors are.`], ['twofaced', (a) => `${first(a)} has an arm round somebody, and is looking over ${his(a)} own shoulder.`],
];
const ALONE: One[] = [
  (a) => `${first(a)} is alone with a plate, and isn't sharing it.`,
  (a) => `${first(a)} is holding up the wall.`,
  (a) => `${first(a)} has read the notice about the fire buckets, and is reading it again.`,
  (a) => `${first(a)} is by ${a.sex === 'm' ? 'himself' : 'herself'}, and doesn't look sorry about it.`,
  (a) => `${first(a)} has a coat on the next chair, and is telling people it's taken.`,
  (a) => `${first(a)} has found a cat.`,
  (a) => `${first(a)} is winding ${his(a)} watch.`,
  (a) => `${first(a)} is looking for an ashtray, and has been since you came in.`,
];
const NOBODY = ['Nobody just now.', 'A row of coats.', 'Two chairs, pulled up close, and nobody in them.', 'Somebody\'s hat.'];
const YOU = ['You, and nobody else.', 'You, and a great many glasses.'];

/** One line about each part of the room. */
export function glances(w: World, me: Person, r: Room): Record<string, string> {
  const used = new Set<unknown>(), out: Record<string, string> = {};
  /** The one the day picks, or the next along that has not been used in this room. */
  const pick = <T,>(x: Person, salt: string, xs: readonly T[]): T => {
    const n = Math.floor(luck(w, x, salt, 30) * xs.length);
    for (let i = 0; i < xs.length; i++) { const f = xs[(n + i) % xs.length]; if (!used.has(f)) { used.add(f); return f; } }
    return xs[n];
  };
  for (const s of ROOMS[r.kind].spots) {
    const xs = there(w, r, s.key), salt = `${s.key}${r.day}${Math.floor(r.turn / 2)}`, said: string[] = [];
    if (!xs.length) { out[s.key] = pick(me, salt, r.spot === s.key ? YOU : NOBODY); continue; }
    const pairs = xs.flatMap((a) => xs.filter((b) => b.id !== a.id).map((b) => [a, b] as const));
    const must = (t: (a: Person, b: Person) => boolean, say: Two[]) => { if (said.length) return; const p = pairs.find(([a, b]) => t(a, b)); if (p) said.push(pick(p[0], salt, say)(p[0], p[1], w)); };
    if (xs.length > 1) {
      must((a, b) => hatred(w, a.id, b.id) >= 24 && a.houseId !== b.houseId, SORE);
      must((a, b) => a.outfitId !== null && b.outfitId !== null && a.outfitId !== b.outfitId && !!atWar(w, a.outfitId, b.outfitId), WAR);
      must((a, b) => !!together(w, a, b), LOW);
      if (!said.length && xs.length > 2 && luck(w, xs[0], `${salt}3`, 30) < 0.35) { const [a, b, c] = [...xs].sort((p, q) => rankValue(q.rank) - rankValue(p.rank) || q.standing - p.standing); said.push(pick(a, salt, THREE)(a, b, c, w)); }
      if (!said.length) {
        const can = pairs.flatMap(([a, b]) => PAIRS.filter((g) => g.t(w, a, b, r)).map((g) => ({ g, a, b })));
        let n = luck(w, xs[0], `${salt}g`, 30) * can.reduce((q, o) => q + o.g.v, 0);
        const q = can.find((o) => (n -= o.g.v) < 0) ?? can[0];
        if (q) said.push(pick(q.a, salt, q.g.say)(q.a, q.b, w));
      }
    } else {
      const a = xs[0], own = NATURE.filter(([t, f]) => has(a, t) && !used.has(f)).map(([, f]) => f);
      if (a.rank === 'boss' || (has(a, 'proud') && rankValue(a.rank) >= 3)) said.push(pick(a, salt, HOLDS)(a, w));
      else if (a.want && !knowsWant(w, a) && luck(w, a, `${salt}w`, 30) < 0.3) said.push(pick(a, salt, REHEARSES)(a, w));
      else said.push(pick(a, salt, own.length && luck(w, a, `${salt}n`, 30) < 0.7 ? own : ALONE)(a, w));
    }
    // and what any of it has to do with him
    const sore = xs.find((x) => hatred(w, x.id, me.id) >= 20), eager = xs.find((x) => x.want && (x.want.bad ?? 0) >= 2 && !knowsWant(w, x) && likes(w, x, me) > 4 && !r.time[x.id]);
    if (sore) said.push(pick(sore, salt, SHUNS)(sore, w)); else if (eager) said.push(pick(eager, salt, HOPES)(eager, w));
    out[s.key] = said.join(' ');
  }
  return out;
}
/** The one the room is arranged round. */
const HOLDS: One[] = [
  (a) => `${first(a)} hasn't moved in an hour. People go to ${him(a)}.`, (a) => `There's an empty chair beside ${first(a)}, and people are taking turns in it.`,
  (a) => `${first(a)} hasn't bought a drink all night, or finished one.`,
];
/** Somebody working up to asking for something. */
const REHEARSES: One[] = [
  (a) => `${first(a)} is saying something over under ${his(a)} breath, and trying it with a smile.`, (a) => `${first(a)} has set off somewhere twice, and come back twice.`,
  (a) => `${first(a)} is counting something off on ${his(a)} fingers, and has got to four.`,
];
const SHUNS: One[] = [
  (x) => `${first(x)} has been looking at you since you got your coat off.`, (x) => `${first(x)} saw you, and turned ${his(x)} chair a few inches.`,
  (x) => `${first(x)} isn't looking at you, and is taking some trouble over it.`, (x) => `${first(x)} said something when you came in, and the people round ${him(x)} looked at the floor.`,
];
const HOPES: One[] = [
  (x) => `${first(x)} keeps nearly catching your eye.`, (x) => `${first(x)} started to get up when ${he(x)} saw you, and sat down again.`,
  (x) => `${first(x)} has a chair ready, and keeps looking from it to you.`,
];
