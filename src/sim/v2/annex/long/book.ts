// The book. He writes down what they ask him, in his own words. It's the best insurance there is, and it's the one thing that they'd kill him for.
// It grows by itself, and it says of them what their file says of him: they rise if he does well, and he watches them do it. One day somebody
// has moved it an inch. The craft is to write something in it that isn't true, and to go and see who comes.
import { Bond, Dread, Esteem, Name, Slight } from '../../../cards/results';
import { addWords } from '../../../cards/say';
import type { Stage } from '../../../cards/stage';
import type { Ctx, Person, World, Z } from '../../kit';
import type { Venue } from '../../../types';
import { Close, RING } from '../../../directors/close';
import { NotePart } from '../../../directors/parts';
import { He, he, his, nm } from '../../../text';
import { age, hatred, skill, tieWord } from '../../../world';
import { dateOf } from '../../../calendar';
import { holderOf, seatsOf } from '../../../seats';
import { acts, free, isAlive, lim, me, members, mine, noise, orgOf, P, venuesOf } from '../../kit';
import { begin, pastOf, runOf, Story } from '../../scenes/kit';
import { christian } from '../../scenes/cast';
import { annexOf, longOf, written } from '../state';
import { acquainted } from '../meet';
import type { AnnexV2, BookV2, LongV2 } from '../types';
import { by, has, Kept, knows, learned, long, owes, pitch, quiet, ranked, stands, terms, writes, type Idea } from './kit';

export const bookOf = (w: World): BookV2 | undefined => annexOf(w)?.long?.book;
/** He writes a line in it. */
export function noted(w: World, t: string, d = w.day) { const b = bookOf(w); if (!b || b.lines.some((x) => x.t === t)) return; b.lines.push({ d, t }); if (b.lines.length > 30) b.lines.splice(4, 1); }

// ---------------------------------------------------------------- where it's kept

interface Keep { key: string; at: BookV2['at']; who?: Person; place?: Venue; label: string; hint: string; said: string }
const near = (w: World, f: (p: Person) => boolean) => [...RING.mate(w, me(w)), ...RING.parents(w, me(w)), ...RING.grandparents(w, me(w)), ...RING.siblings(w, me(w))].find((p): p is Person => !!p && isAlive(p) && free(w, p) && f(p));
/** The places that there are for it, each with somebody or something real to go wrong. */
export function keeps(w: World): Keep[] {
  const p = me(w), out: Keep[] = [], elder = near(w, (q) => q.id !== p.spouse && age(w, q) >= 40 && q.outfitId === null), o = mine(w), cons = ranked(w, 'consigliere');
  out.push({ key: 'home', at: 'home', label: 'Behind the flour, in your own kitchen', hint: 'You\'d see it every day. So would anybody who has a key, and one or two people who haven\'t.', said: 'It\'s behind the flour.' });
  if (elder) out.push({ key: 'kin', at: 'with', who: elder, label: `With ${nm(elder)}, your ${tieWord(w, p, elder)}, under the good tablecloths`, hint: `${He(elder)} won't ask. ${He(elder)}'ll dust it.`, said: `${elder.first} put it under the good tablecloths, and didn't ask. ${He(elder)} did ask if you'd eaten.` });
  if (cons && free(w, cons) && cons.id !== p.id) out.push({ key: 'cons', at: 'with', who: cons, label: `With ${nm(cons)}, your consigliere, in the safe`, hint: `${He(cons)}'ll know that there's a book. ${He(cons)}'ll want to know what's in it.`, said: `${nm(cons)} put it in the safe, and looked at you, and shut the safe.` });
  const v = o && venuesOf(w, o).filter((x) => !['pier', 'track', 'yard'].includes(x.kind)).sort((a, b) => Number(b.manager === p.id) - Number(a.manager === p.id) || Number(b.hood === p.hood) - Number(a.hood === p.hood))[0];
  if (v) out.push({ key: 'place', at: 'place', place: v, label: `In the back of ${v.name}`, hint: 'Nobody would look for a book in there. But places burn, and places get raided.', said: `It's in the back of ${v.name}, under the box with the lost gloves in it.` });
  const s = christian(p) && !['anglo', 'black'].includes(p.heritage) ? seatsOf(w).find((x) => x.kind === 'priest' && x.hoods.includes(p.hood) && free(w, holderOf(w, x))) : undefined, priest = s && holderOf(w, s);
  if (priest) out.push({ key: 'priest', at: 'with', who: priest, label: `With ${nm(priest)}, in the vestry`, hint: 'He\'ll never open it, and he\'ll never ask. He might pray about it.', said: `It's in the vestry, between the marriages and the drains. ${nm(priest)} said that he'd never seen it, and that he'd pray for whoever's it was.` });
  return out;
}
const put = (w: World, k: Keep) => { const b = bookOf(w)!; b.at = k.at; b.who = k.who?.id; b.place = k.place?.id; b.moved = undefined; };
export const where = (w: World): string => { const b = bookOf(w); if (!b) return ''; const p = P(w, b.who), v = w.venues.find((x) => x.id === b.place); return b.at === 'home' || (!p && !v) ? 'behind the flour' : b.at === 'place' && v ? `in the back of ${v.name}` : p ? `with ${nm(p)}` : 'behind the flour'; };
/** Whoever is in and out of the place where it is. */
const house = (w: World): Person | undefined => { const b = bookOf(w); if (!b) return undefined; const v = b.at === 'place' ? w.venues.find((x) => x.id === b.place) : undefined, k = b.at === 'with' ? P(w, b.who) : v ? P(w, v.proprietor) ?? P(w, v.manager) : near(w, () => true); return k && free(w, k) && k.id !== me(w).id ? k : near(w, () => true); };
addWords({ kept: ({ w }) => where(w), back: ({ w }) => { const b = bookOf(w), p = P(w, b?.who); return b?.at === 'with' && p ? `round to ${p.first}'s, and let yourself in` : b?.at === 'place' ? `round to ${w.venues.find((x) => x.id === b.place)?.name ?? 'the back room'}, and let yourself in` : 'home'; } });

// ---------------------------------------------------------------- the story

type Truth = 'annex' | 'house' | 'other' | 'nobody';
const truth = new NotePart((c, x): Truth => {
  const { w, rng } = c, all: [Truth, number][] = [['annex', 3], ['nobody', 1.2]]; if (x.house !== undefined) all.push(['house', 2.4]); if (x.other !== undefined) all.push(['other', 2.4]);
  const seen = new Set((w.v2?.scenes?.past ?? []).filter((q) => q.story === 'v2_al_inch').map((q) => String(q.cast.truth))), left = all.filter(([k]) => !seen.has(k)); return (rng.weighted(left.length ? left : all, ([, n]) => n) ?? all[0])[0];
});
const still = long((l) => { if (l.book) l.book.moved = undefined; });
const lied = long((l, s) => { if (l.book) l.book.lie = s.w.day; });
/** The next Thursday that's a few days off. A lie has to be kept like any other appointment. */
const thursday = (s: Stage) => { const r = runOf(s.w, s.x.run); if (!r) return; r.next = 'nine'; r.day = s.w.day + 3; while (dateOf(r.day).wd !== 4) r.day++; };
const ask = (from: number, to: number) => long((l, s) => { const p = s.p('other'); if (p) l.ask = { who: p.id, d: s.w.day + s.rng.int(from, to) }; });
export const INCH = new Story('v2_al_inch', {
  name: 'The Annex: an inch to the left', about: 'Somebody has moved your notebook. You could find out who.',
  rests: 9, first: 'inch',
  cast: { contact: new Kept((w) => annexOf(w)?.contact), house: new Kept((w) => house(w)?.id, true), other: new Close([(w) => [ranked(w, 'consigliere'), ranked(w, 'underboss')], RING.friends, RING.men, RING.mates], { optional: true, life: true, age: [21, 85], also: (p, _c, x) => p.id !== Number(x.house ?? -1), never: [(p, { w }) => hatred(w, p.id, me(w).id) > 25] }) },
  later: { truth }, doors: { nine: (s) => `n_${s.x.truth}` },
  arranges: (c) => { acquainted(c); const l = longOf(c.w); l.book ??= { since: c.w.day - 700, lines: [], at: 'home' }; put(c.w, c.rng.pick(keeps(c.w))); l.book.moved = c.w.day; },
  chapters: {
    inch: {
      stamp: 'YOUR NOTEBOOK', art: 'paper', mood: 'tense', size: 0.6, with: ['contact'], meets: ['truth'],
      title: 'An inch to the left',
      words: `You keep it {kept}. You took it out to write something down, and there was a mark in the dust where it had been, the size of a notebook, and the notebook was an inch to the left of it.\n\nNothing's gone. No page has been folded. Whoever it was has put it back straighter than you do. It could be anybody who comes in there. [house? {house} is in and out of the place every day.] [other? {other} was there on Sunday, about something that could have waited.] The back door has a lock that you've never thought much of. And when a truck goes past, everything on that shelf talks.`,
      answers: {
        lie: { say: `Write something in it that isn't true, and put it back an inch to the left.`, hint: `Then stand where the lie says, and see who comes.`, does: [lied, new Name('cunning', 2), thursday], ends: `"Thursday, nine o'clock, the ferry. Bring the second trunk." You wrote it between two true things, in the same ink, and put the book back where you'd found it, so that nobody would know that you'd noticed. There is no second trunk.` },
        ask: {
          say: `Ask them all, one at a time, about something else.`, hint: `You'd hear how each of them says no. It goes by your presence.`,
          goes: [
            { when: 'truth:house', odds: by('presence', 0.35), does: [learned('house', 'found'), new Bond('house', 'v2_al_read', 8), still], ends: `{house} said yes before you'd finished asking. {house.He}'d read it twice. "You write like somebody who's going to be arrested," {house.he} said.` },
            { when: 'truth:other', odds: by('presence', 0.35), does: [learned('other', 'found'), ask(12, 30), still], ends: `{other} said no, and then {other.he} asked how you'd known that it had been moved. Neither of you said anything for the rest of the way. {other.He}'ll be round one of these days. {other.He}'ll have a question of {other.his} own.` },
            { when: 'truth:annex', does: [still], ends: `They all said no, and you believed every one of them, and that left nobody. On the Friday you looked again. It was an inch to the right.` },
            { does: [new Slight('house', 'v2_al_accused', 6), new Slight('other', 'v2_al_accused', 6), still], ends: `They all said no. They've been very polite to you since. Somebody has dusted the shelf.` },
          ],
        },
        away: { say: `Take it out of there tonight.`, hint: `You'd never know who it was. For a while, neither would they.`, does: [(s) => { const b = bookOf(s.w)!, all = keeps(s.w).filter((k) => k.at !== b.at || k.who?.id !== b.who), k = all.length ? s.rng.pick(all) : keeps(s.w)[0]; put(s.w, k); s.x.kept_ = k.said; }], ends: `You walked about with it inside your shirt until ten at night, past everybody that you know. {newplace}` },
        burn: { say: `Burn it in the sink.`, hint: `Nobody could read it then. Neither could you.`, does: [long((l, s) => { if (s.x.truth === 'annex') written(s.w, 'Burnt {his} notebook. We now have the only copy.'); l.book = undefined; })], ends: `It took nine matches. A good cover doesn't burn the way that you'd think, and the kitchen smelled of it until Sunday.` },
      },
    },
    n_annex: {
      stamp: 'BY THE FERRY', art: 'piers', mood: 'light', size: 0.7, with: ['contact'],
      title: 'Somebody got there first',
      words: `You went at half past eight, so as to be early. {contact} was on the bench already, with the paper bag, and had saved you half of it.\n\n"There isn't a second trunk," {contact.he} said. "I'd have had to sign for it." {contact.He} threw something to the gull with one foot. "You put an E on the end of Annex. We had a meeting about it. My chief wants the whole thing stopped. I told him that it's the only account of us that anybody has ever written, and that you've been very fair about the cup."\n\nThey come on Fridays, when there's nobody in. Somebody photographs it, and somebody puts it back.`,
      answers: {
        mind: { say: `"Then I'll be careful what I put in it."`, hint: `They'd go on reading. You could begin to write things for them to read.`, does: [long((l) => { if (l.book) { l.book.read = l.book.known = true; } }), stands('even'), new Esteem('contact', 'v2_al_fridays', 14), has('They read your notebook on Fridays. They think that you mind.'), still], ends: `"You always were," {contact.he} said, and gave you the rest of the bag. On Friday you stayed out until four, to give them time. When you got home the notebook was exactly where it belongs, and somebody had corrected a date.` },
        film: {
          say: `"I'd like the photographs."`, hint: `They'd have to believe that you'd do something about it. It goes by your presence.`,
          goes: [
            { odds: by('presence', 0.25), does: [stands('even'), owes(1), new Dread('contact', 'v2_al_fridays', 10), has('Forty photographs of your own notebook. In one of them there\'s a thumb.'), still], ends: `They came on the Saturday, in an envelope that said DO NOT BEND. They were very sharp. In the corner of page eleven there's somebody's thumb, and a cuff with a button gone. You've looked at a great many cuffs since then.` },
            { does: [long((l) => { if (l.book) l.book.known = true; }), new Slight('contact', 'v2_al_fridays', 5), still], ends: `"They're in the drawer," {contact.he} said. "You'd have to come up. It's four flights, and we've only got the two cups." {contact.He} said it as if {contact.he}'d have liked you to.` },
          ],
        },
        water: { say: `Throw it in the harbour, in front of {contact.him}.`, hint: `There'd be nothing to read, and nothing to be afraid of. You'd have nothing, either.`, does: [long((l) => { l.book = undefined; }), new Esteem('contact', 'v2_al_fridays', 8), writes('Threw {his} notebook in the harbour. It took two men and a boathook.')], ends: `It floated. The cover was very good. You both watched it go round the end of the pier. {contact} said that {contact.he}'d have to send somebody now, and he'd get wet, and he had a cold already.` },
      },
    },
    n_house: {
      stamp: 'BY THE FERRY', art: 'piers', mood: 'warm', size: 0.7, with: ['house'],
      title: 'A coat over an apron',
      words: `The nine o'clock came in and went out again, and nobody got off it who looked at you. But there's somebody by the ticket window, with a coat on over an apron, and no ticket. It's {house}. {house.He}'s been there since eight.\n\n"It said nine o'clock," {house.he} says. "It said that you'd be here. I thought that somebody was going to do something to you." {house.He} opens {house.his} good bag, to show you. {house.He}'s brought the bread knife.`,
      answers: {
        all: { say: `Take {house.him} over on the ferry and back, and tell {house.him} all of it.`, hint: `Then somebody would know.`, does: [learned('house', 'told'), new Bond('house', 'v2_al_ferry', 18), still], ends: `It's forty minutes, there and back. {house} didn't say anything until the buoy. Then {house.he} asked who it was that kept hanging your cup on the wrong hook, because {house.he}'d been putting it right for years. {house.He} held the bag on {house.his} knees the whole way, on account of the knife.` },
        where: { say: `"Where would you keep it?"`, hint: `Nobody has ever found {house.his} money, and people have looked.`, does: [learned('house', 'told'), (s) => { const b = bookOf(s.w), p = s.p('house'); if (b && p) { b.at = 'with'; b.who = p.id; b.place = undefined; } }, new Esteem('house', 'v2_al_ferry', 14), still], ends: `"Not there," {house.he} said. It's in a heap of old gas bills now, and {house.he}'s written GAS on the cover, in capitals. You've been through the heap twice since then, and you couldn't find it either.` },
        nothing: { say: `"You didn't read anything."`, hint: `{house.He} did, though.`, does: [learned('house', 'found'), new Slight('house', 'v2_al_accused', 9), still], ends: `{house} buttoned the coat, all the way up. "No," {house.he} said. It's a long walk, for two people who haven't read anything.` },
      },
    },
    n_other: {
      stamp: 'BY THE FERRY', art: 'car', mood: 'dark', size: 0.7, with: ['other'],
      title: 'A car with its lights off',
      words: `Nobody came off the nine o'clock. By ten past there was only you, and the gulls. Then somebody struck a match in a car on the other side of the road, outside the chandler's. It was {other}, who doesn't smoke.\n\n{other.He} was looking at {other.his} watch. {other.He} had the window down by an inch, and the engine off, and {other.he}'d parked so as to see the place where a second trunk would have been.`,
      answers: {
        in: { say: `Get in beside {other.him}.`, hint: `{other.He}'s going to ask you something. It's better if there's nobody else in the car.`, does: [learned('other', 'found'), ask(3, 8), new Esteem('other', 'v2_al_car', 8), still], ends: `{other} looked at {other.his} watch by another match, and said that the second ferry was late as well. {other.He} drove you home. {other.He} said that {other.he}'d come by on Sunday, if it was all right, because there was something that {other.he} wanted to ask you. Then {other.he} said that {other.he} liked your writing.` },
        hat: { say: `Lift your hat to {other.him}, and walk home.`, hint: `{other.He} can come to you with it.`, does: [learned('other', 'found'), ask(14, 30), still], ends: `{other.He} followed you for eleven streets with {other.his} lights off, at the speed of somebody walking. You thought about that. When you'd got your key in the door {other.he} put the lights on, and went home.` },
        wait: { say: `Sit on the bench until {other.he} goes.`, hint: `You'd both be cold.`, does: [learned('other', 'found'), ask(40, 80), new Slight('other', 'v2_al_accused', 7), still], ends: `It was ten to one before the car went. {other.He} waved. You've had dinner at the same table twice since then, and {other.he}'s been very interested in the soup.` },
      },
    },
    n_nobody: {
      stamp: 'TEN TO TWELVE', art: 'paper', mood: 'light', size: 0.5,
      title: 'A load of pipes',
      words: `Nobody came. The nine o'clock was late, and a man got off it with a dog, and the dog looked at you. At ten you went {back}, and sat down in front of the notebook in the dark, with your coat on.\n\nAt ten to twelve a truck went by with a load of pipes. The cups talked to each other. The notebook moved along the shelf, by about the thickness of a coin. You sat there for three more trucks.`,
      answers: {
        cross: { say: `Cross out the second trunk.`, hint: `Somebody might read it one day, and it isn't true.`, does: [still], ends: `You crossed it out so that nobody could ever read it. Then you looked at the page, and it was the only line in the whole book that anybody would want to hold up to a lamp.` },
        leave: { say: `Leave it in.`, hint: `It's a good line.`, does: [still], ends: `You left it in. It's much the best thing in there. You've read it a few times since, and lately you've begun to wonder what was in it.` },
        nail: { say: `Put a nail in the shelf.`, hint: `Then you'd know, next time.`, does: [still, long((l) => { l.last = undefined; })], ends: `You put in a nail, and leaned the notebook against it. It hasn't moved since. You look anyway, every time that there's a truck.` },
      },
    },
  },
  memories: {
    v2_al_read: '{who} left a notebook where {you} could find it, in {yr}, and then asked about it.', v2_al_accused: '{who} wanted to know in {yr} if {you} had been reading something, and it wasn\'t asked nicely.', v2_al_fridays: '{who} and {you} had an understanding about Fridays, from {yr}.',
    v2_al_ferry: '{who} came home with {you} on the ferry in {yr}, and there was a bread knife in the bag.', v2_al_car: '{who} got into {your} car by the ferry in {yr}, and said nothing about it being there.',
  },
});
addWords({ newplace: (s) => String(s.x.kept_ ?? 'It\'s somewhere else now.') });

// ---------------------------------------------------------------- what he writes

/** For each thing that they've asked him, a line of his own, whatever came of it. By the story's name (asks.ts). */
const MINE: Record<string, string> = {
  v2_annex: 'Somebody in the kitchen. Grey hat. Washed up the cup, and hung it on the wrong hook.', v2_a_freight: 'They wanted a list of boats. I kept the list that I\'d made it from.', v2_a_village: 'They wanted letters sent home, to the old country, with something in them. I weighed one.',
  v2_a_ear: 'They wanted somebody who listens, in a hotel. I said that I\'d think about it. I was thinking about who listens to me.', v2_a_faraway: 'They asked about a man a long way off. They never said what they were asking. I wrote down the words that they didn\'t use.',
  v2_a_wontbetold: 'They used the word harm twice. They said that there wouldn\'t be any.', v2_a_airfield: 'They wanted an airfield, and nobody looking in the crates. I looked at the tyres.', v2_a_port: 'They came without an umbrella, and they didn\'t sit down.', v2_water: 'They wanted the piers quiet, for the war. They were quiet.',
};
/** They rise if he does well. He watches it from the other side of the table. */
const RISES = ['has a chair with arms now. {He} mentioned it.', 'has a carpet. I put {him} on that carpet.', 'has a room with a window, and says that it looks at a wall.', 'has a secretary, who says that {he}\'s out.', 'has two telephones. Only one of them rings.', 'has been asked to dinner by {his} chief. {He} said that the fish was very small.', 'says that {he}\'s been given a plant.', 'has a new hat. It\'s the same hat.', 'has a line about me by heart. {He} said it to me, and it was quite fair.'];
const sayAs = (p: Person, t: string) => t.replace(/\{He\}/g, He(p)).replace(/\{he\}/g, he(p)).replace(/\{his\}/g, his(p)).replace(/\{him\}/g, p.sex === 'm' ? 'him' : 'her');
/** What was so before he began to write is written down from memory. */
function begins(w: World) { for (const x of w.v2?.scenes?.past ?? []) if (x.you === me(w).id && MINE[x.story]) noted(w, MINE[x.story], x.day); const l = pastOf(w, 'v2_annex'); if (l?.said.includes('trunk:keep')) noted(w, 'A brown trunk, until the Thursday. Something in it slid. I never looked, and I\'d like it written down that I never looked.', l.day); if (l?.said.includes('trunk:open')) noted(w, 'Eleven passports in a trunk, and four faces. And a brick. I still think about the brick.', l.day); noted(w, 'All of that is from memory, so it\'s probably better than it was.'); }

const rival = (z: Z) => Object.values(z.w.outfits).filter((o) => !o.dissolved && o.id !== z.me.outfitId && o.boss !== undefined && isAlive(P(z.w, o.boss))).sort((a, b) => (mine(z.w)?.grudges?.[b.id] ?? 0) - (mine(z.w)?.grudges?.[a.id] ?? 0) || members(z.w, b).length - members(z.w, a).length)[0];
acts('an', {
  book: {
    label: 'Start a record', hint: 'Dates, names, and who asked. It\'s the best insurance there is, and the only thing here that they\'d kill you for.', hours: 1,
    tip: 'From now on you write down each thing that they ask, in your own words. A page of it is worth a door, and one day it may be worth more than that. Somebody will read it in the end, and where you keep it decides who.',
    can: (z) => { const a = annexOf(z.w); return !a || a.stands === 'new' || a.long?.book ? '' : undefined; }, subs: (z) => keeps(z.w).map(({ key, label, hint }) => ({ key, label, hint })),
    run: (z, _t, a) => { const k = keeps(z.w).find((x) => x.key === a); if (!k) return ''; const l = longOf(z.w); l.book = { since: z.w.day, lines: [], at: k.at }; put(z.w, k); begins(z.w); if (k.key === 'cons') knows(z.w, k.who?.id, 'told'); return `You bought a notebook with a marbled cover, from a shop where nobody knows you. The first line took an hour. ${k.said}`; },
  },
  look: { label: 'Go and look at your notebook', hint: 'It\'s where you left it. It\'s nearly where you left it.', hours: 1, tip: 'Somebody may have been reading it. The longer you leave it, the less you\'ll know.', can: (z) => (bookOf(z.w)?.moved === undefined ? '' : undefined), run: (z) => (begin(z.c, INCH) ? '' : 'You put it back where it belongs, and looked round the room, and there was nobody in it.') },
  move: { label: 'Keep it somewhere else', hint: 'Whoever knows where it is would have to start again.', hours: 1, tip: 'Everywhere has somebody in it. In your own kitchen it\'s whoever lives with you, and in a club it\'s whoever sweeps up.', can: (z) => (!bookOf(z.w) ? '' : undefined), subs: (z) => { const b = bookOf(z.w); return keeps(z.w).filter((k) => k.at !== b?.at || k.who?.id !== b?.who).map(({ key, label, hint }) => ({ key, label, hint })); }, run: (z, _t, a) => { const k = keeps(z.w).find((x) => x.key === a); if (!k) return ''; put(z.w, k); return `You moved it on a Sunday, inside a loaf. ${k.said}`; } },
  page: {
    label: 'Send them a page of it', hint: 'They\'d open a door for you, whatever they owe you. And they\'d know that there\'s a book.', hours: 1, tip: 'One page, copied out, in an envelope with a stamp on it. It\'s a door that they can\'t refuse. It also tells them that there are more pages.',
    can: (z) => { const b = bookOf(z.w); return !b || !terms(z.w) ? '' : b.lines.length < 3 ? 'There isn\'t enough in it yet to frighten anybody.' : z.w.day - (b.sent ?? -1e6) < 1460 ? 'You sent them one not long ago. Twice would be a habit.' : undefined; },
    run: (z) => { const b = bookOf(z.w)!, a = annexOf(z.w)!; b.sent = z.w.day; b.known = true; a.owed++; a.stands = 'even'; written(z.w, 'A page came in the post. It was accurate. I have had to show it to my chief.'); return 'You copied out the page with the most dates on it, and posted it to a shop that sells umbrellas. On the Friday there was a card on the mat. "Received with thanks," it said. "Which door?"'; },
  },
  feed: {
    label: 'Write something for them to read', hint: 'They read it on Fridays. Once a year or so, they\'d believe it.', hours: 1, tip: 'They photograph your notebook, and they don\'t know how much you mind. What you put in it, they may act on. It goes by your cunning, and if they don\'t believe it they\'ll say so in pencil.',
    can: (z) => { const b = bookOf(z.w); return !b?.read ? '' : z.w.day - (b.fed ?? -1e6) < 400 ? 'If it got interesting every week, they\'d notice.' : undefined; }, odds: (z) => lim(0.35 + skill(z.me, 'cunning') * 0.035, 0.1, 0.92),
    subs: (z) => { const o = rival(z), t = P(z.w, z.v.work?.tec); return [...(o ? [{ key: 'them', label: `That ${o.name} move something heavy on Tuesdays`, hint: 'Somebody would go and look.' }] : []), { key: 'me', label: 'That you\'re tired, and thinking of the country', hint: 'They\'d leave you alone for a while, and so would the people they talk to.' }, ...(free(z.w, t) ? [{ key: 'tec', label: `That ${nm(t)} has been asking about them`, hint: `${He(t)}'d find that there was something else for ${t.sex === 'm' ? 'him' : 'her'} to do.` }] : [])]; },
    run: (z, _t, k) => {
      const { w, rng } = z, b = bookOf(w)!, a = annexOf(w)!; b.fed = w.day;
      if (!rng.chance(lim(0.35 + skill(z.me, 'cunning') * 0.035, 0.1, 0.92))) { written(w, 'Has begun to write for us. {He}\'s better when {he} doesn\'t.'); return 'You stayed out on the Friday until four. When you got back the notebook was where it belongs, and beside your new line somebody had written, very small, in pencil: "Really?"'; }
      if (k === 'them') { const o = rival(z); if (!o) return ''; noise(w, o, 'rackets', 24); for (const q of members(w, o).slice(0, 4)) q.heat = lim((q.heat ?? 0) + 14); written(w, `Says that ${o.name} are busy on Tuesdays. We have mentioned it to somebody.`); return `They read it on the Friday. On the second Tuesday there were eleven men in raincoats round the back of a warehouse that belongs to ${o.name}, and one of them had brought sandwiches.`; }
      if (k === 'tec') { const t = P(w, z.v.work?.tec); if (!t || !z.v.work) return ''; z.v.work.tec = undefined; for (const c of z.v.work.cases ?? []) if (c.man === t.id) { c.man = undefined; c.hot = lim(c.hot * 0.4); } written(w, `Mentions that ${nm(t)} has been asking about us. {He}'s been found something else to do.`); return `By the end of the month ${nm(t)} was looking for stolen bicycles, on the other side of the city. ${He(t)} rang you up to ask if you'd done it. You said that you couldn't ride one.`; }
      z.me.heat = (z.me.heat ?? 0) * 0.4; const o = mine(w); if (o) { const g = orgOf(w, o); g.noise.jobs *= 0.6; g.noise.rackets *= 0.6; } a.asked = Math.max(a.asked ?? 0, w.day); written(w, 'Writes that {he}\'s tired. We\'ve told people to leave {him} alone. I hope that {he} goes.'); return 'They read it on the Friday. On the Monday somebody had sent you a brochure, about cottages. Nobody has been parked across the street since.';
    },
  },
});

/** Once a year there's something to say about them, and now and then somebody at the Annex has read about the second trunk. */
const TRUNK = ['There is said to be a second trunk.', 'We have looked for the second trunk in eleven cellars.', 'My chief has asked again about the second trunk.', 'The second trunk isn\'t in Lisbon. Somebody went.', 'There is a view, on the third floor, that there never was a second trunk. It isn\'t a popular one.'];
export const bookIdea: Idea = {
  key: 'book', stories: [INCH], shows: ['an.look', 'an.book', 'an.page', 'an.feed', 'an.move'],
  pitches: ({ w }, _a, l) => (l.book?.moved !== undefined && w.day - l.book.moved > 24 ? [pitch(INCH, 3)] : []),
  month: ({ w, rng }, a: AnnexV2, l: LongV2) => {
    const b = l.book; if (!b) return;
    for (const x of w.v2?.scenes?.past ?? []) if (x.you === me(w).id && x.day > b.since && MINE[x.story]) noted(w, MINE[x.story], x.day);
    const keeper = P(w, b.who); if (b.at === 'with' && !isAlive(keeper)) { b.at = 'home'; b.who = undefined; b.moved ??= w.day; noted(w, `${keeper ? nm(keeper) : 'Whoever had this'} had it when ${keeper ? he(keeper) : 'they'} died. It came back to me in a biscuit tin.`); }
    if (b.moved === undefined && quiet(w) && w.day - b.since > 500 && w.day - (w.v2?.scenes?.told.v2_al_inch ?? -1e6) > 9 * 365 && rng.chance(0.07)) b.moved = w.day;
  },
  year: ({ w, rng }, a, l) => {
    const b = l.book, p = P(w, a.contact);
    if (b && isAlive(p) && terms(w)) { const n = Math.min(RISES.length - 1, Math.floor((w.day - a.since) / 1100)); if (!b.lines.some((x) => x.t.endsWith(sayAs(p, RISES[n]))) && rng.chance(0.6)) noted(w, `${p.first} ${sayAs(p, RISES[n])}`); }
    if (b?.lie !== undefined || a.file.some((x) => x.t === TRUNK[0])) { const n = TRUNK.findIndex((t) => !a.file.some((x) => x.t === t)); if (n >= 0 && w.day - (b?.lie ?? a.file.find((x) => x.t === TRUNK[Math.max(0, n - 1)])?.d ?? w.day) > 500 && rng.chance(0.4)) written(w, TRUNK[n]); }
  },
  keep: (l) => [l.book?.who],
};
export const secondTrunk = (w: World) => !!annexOf(w)?.file.some((x) => x.t === TRUNK[0]) || bookOf(w)?.lie !== undefined;
