// The manuscript. An old captain has written it all down, and the player has it for one night, with a pencil. Every page is something that
// really happened to him, with one thing altered (memoirpages.ts), and the old man is standing next to it every time. There's one page that
// isn't about the player. It says that the captain was with somebody when they died, and he wasn't: he was across the road in a barber's
// chair, waiting for the end of a story. One person in the city knows that, because they drove him, and that's the one whom he has left out.
//
// What there is to find it with: he cuts his own hair, and has since that year. The index says "Barbers, see" and a name. He's in the room on
// every page. And the one who isn't in the book used to drive.
import '../../../cards/family/card';
import { Bond, Esteem, Heat, Name, Owes, Shame, Slight, Standing } from '../../../cards/results';
import { addWords } from '../../../cards/say';
import type { Stage } from '../../../cards/stage';
import { nm } from '../../../text';
import type { Person, World } from '../../../types';
import { age, feel, isAlive, kinWord, remember, skill } from '../../../world';
import { atOdds, Close, RING } from '../../../directors/close';
import { Later, NotePart, PersonPart, SumPart } from '../../../directors/parts';
import { era, me, yearOf } from '../../kit';
import { by, DeadPart } from '../../scenes/cast';
import { Ends, Keeps, Moves, Notices, Passes, Tally, To, Vigil, type Play, type VigilAnswer } from '../kit';
import { is, kindOf, list, SLANTS, turnTo, undone, writes, type SlantKey } from './memoirpages';

// ---------------------------------------------------------------- who's in it

const of = (p: Person) => [p.outfitId, ...(p.path ?? []).map((s) => s.of)].filter((n): n is number => typeof n === 'number');
export const inIt = (p: Person) => p.outfitId !== null || !!p.path?.length;
const between = (a: Person, b: Person) => of(a).some((n) => of(b).includes(n));
const killing = (w: World, p: Person | undefined) => (p ? (w.killings ?? []).find((k) => k.victim === p.id && k.place) : undefined);
/** As near as he has ever been to a captain. */
const rank = (p: Person) => ({ boss: 3, underboss: 4, consigliere: 4, capo: 6, soldier: 2 } as Record<string, number>)[[p.rank, ...(p.path ?? []).map((s) => s.rank ?? '')].sort((a, b) => 'capo underboss consigliere boss soldier'.indexOf(a || 'zz') - 'capo underboss consigliere boss soldier'.indexOf(b || 'zz')).find((r) => r && r !== 'none') ?? ''] ?? 1;

export const captain = new PersonPart({ age: [70, 88], also: (p, { w }) => p.houseId !== me(w).houseId && inIt(p), better: (p, { w }) => { const y = me(w); return rank(p) * (1 + Math.max(0, feel(w, p.id, y.id).affection)) * (between(p, y) ? 8 : 1); } });
/** Whoever he says that he was with. It was a long time ago, and it's still the only thing that he ever thinks about. */
export const lost = new DeadPart((p, { w }, so) => {
  const cap = w.people[Number(so.captain)], day = p.died!; if (!cap || w.day - day < 15 * 365 || day - cap.born < 20 * 365 || p.killer === cap.id || p.killer === me(w).id || day - p.born < 18 * 365 || !p.role || p.role === 'child') return false;
  return !!kinWord(w, cap, p) || (!!killing(w, p) && (between(p, cap) || p.hood === cap.hood)) || (between(p, cap) && p.hood === cap.hood);
}, { better: (p, { w }) => (killing(w, p) ? 12 : 1) });
/** The one who isn't in it. */
export const out = new PersonPart({ age: [52, 94], also: (p, { w }, so) => { const cap = w.people[Number(so.captain)], l = w.people[Number(so.lost)]; return !!cap && !!l && p.houseId !== me(w).houseId && p.houseId !== cap.houseId && !kinWord(w, l, p) && l.died! - p.born > 17 * 365 && (inIt(p) || p.hood === cap.hood); }, better: (p, { w }, so) => (between(p, w.people[Number(so.captain)]) ? 12 : 1) * (inIt(p) ? 4 : 1) * (p.traits.includes('proud') ? 3 : 1) });
/** Whoever has moved in with him, and does the spoons. */
export const carer = new Close([RING.grandchildren, RING.children, RING.mate, RING.nephews, RING.childrensMates], { to: 'captain', optional: true, age: [18, 84], never: [], also: (p, { w }) => p.houseId !== me(w).houseId && p.id !== w.player.charId });
export const notes = {
  lost_year: new NotePart(({ w }, so) => String(yearOf(w.people[Number(so.lost)]?.died ?? w.day))), lost_how: new NotePart(({ w }, so) => (killing(w, w.people[Number(so.lost)]) ? 'killed' : 'died')),
  lost_place: new NotePart(({ w }, so) => killing(w, w.people[Number(so.lost)])?.place ?? 'at home'), lost_kin: new NotePart(({ w }, so) => kinWord(w, w.people[Number(so.captain)], w.people[Number(so.lost)]) ?? 'friend'),
};
const woman = (s: Stage) => s.p('captain')?.sex === 'f';
addWords({
  mm_telling: (s) => String(s.x.telling ?? ''),
  mm_barber: (s) => (woman(s) ? 'hairdresser' : 'barber'), mm_chair: (s) => (woman(s) ? 'hairdresser\'s' : 'barber\'s'), mm_shave: (s) => (woman(s) ? 'having my hair set' : 'getting a shave'),
  mm_whoage: (s) => { const p = s.p('who'); return p ? String(Math.floor(((p.died ?? s.w.day) - p.born) / 365.25)) : 'young'; },
  /** What's left when all the pages that he has done something to are taken out. */
  mm_thin: (s) => String(Math.max(38, Number(s.x.of ?? 200) - 26 * list(s as Play).filter((i) => s.x[`d${i}`] === 'struck' || s.x[`d${i}`] === 'mine').length)),
  mm_page: (s) => String(s.x[`n${s.x.cur ?? 0}`] ?? 12),
  mm_of: (s) => String(s.x.of ?? 200),
});

// ---------------------------------------------------------------- the pages

const did = (s: Play, how: string) => list(s).filter((i) => s.x[`d${i}`] === how).length, read = (s: Play) => list(s).length - undone(s).length;
const slants = Object.entries(SLANTS) as [SlantKey, (typeof SLANTS)[SlantKey]][];
const page = (s: Play) => Number(s.x[`n${s.x.cur}`]);
/** He has made up his mind about this one. */
const settle = (how: 'left' | 'struck' | 'mine') => (s: Play) => {
  const i = Number(s.x.cur), k = kindOf(s, i), knew = s.x.rung === i, d = how === 'left' && knew ? SLANTS[k].knowing : SLANTS[k][how];
  s.add('jury', d.jury); s.add('his', d.his); s.x[`d${i}`] = how; s.x[`as_${k}`] = how; if (knew) s.x[`knew_${k}`] = 'yes';
  if (how === 'mine') s.x[`m${i}`] = s.say(SLANTS[k].mine.margin);
  s.pass();
  if (read(s) === 3) s.note(`You've read three of them, and {captain}'s in all three, standing next to somebody. So far {captain.he} has never once been late.`);
};
const answers = (s: Play): Record<string, VigilAnswer> => {
  const k = String(s.x.slant) as SlantKey, l = SLANTS[k], left = s.x.rung === s.x.cur ? l.knowing : l.left, calls = Number(s.x.calls ?? 0);
  return {
    left: { say: left.say, hint: left.hint, ends: left.ends, spot: 'pile', does: [(q) => settle('left')(q as Play)] },
    struck: { say: l.struck.say, hint: l.struck.hint, ends: l.struck.ends, spot: 'line', noise: 'page', does: [(q) => settle('struck')(q as Play)] },
    mine: { say: l.mine.say, hint: l.mine.hint, ends: l.mine.ends, spot: 'margin', noise: 'page', does: [(q) => settle('mine')(q as Play)] },
    ...(s.x.rung === s.x.cur ? {} : { ask: { say: `Ring {captain.him} up, and ask.`, hint: `{captain.He} doesn't sleep. It'd take you an hour, and it'd take more than that out of {captain.him}.`, spot: 'phone', noise: 'phone', shut: () => (calls > 2 ? s.say('It\'s off the hook. Somebody has made {captain.him} lie down.') : s.left < 1 ? 'It\'s nearly morning.' : undefined), does: [new Passes(), new Keeps('calls', calls + 1), new Keeps('rung', Number(s.x.cur)), new To('rung')] } satisfies VigilAnswer }),
    // somebody who has sat across a table from an accountant knows that it's never the crime, it's the date
    ...(['hadit', 'named', 'money', 'there'].includes(k) && skill(s.you, 'acumen') >= 10 && s.x.own === 'yes' && !s.x.dated ? { date: { say: `Change the year.`, hint: `You were in another state that year. You've still got the hotel bill, because you've still got all of them.`, spot: 'line', does: [(q) => { const p = q as Play; settle('left')(p); p.x.dated = 'yes'; p.x[`d${p.x.cur}`] = 'dated'; p.add('jury', -22); }], ends: `It's one stroke of the pencil, and a three will do for an eight. Everybody in it is a year older now, and you were four hundred miles away, eating a club sandwich.` } satisfies VigilAnswer } : {}),
  };
};
const knows = (s: Stage) => s.x.driver === 'yes' || s.x.photo_ === 'yes';

export const MANUSCRIPT = new Vigil('memoir', {
  name: 'The manuscript', about: 'Two hundred typed pages, a pencil, and one night. Half of it is wrong, and you have to choose which half.',
  cast: { captain, lost, out, carer },
  later: {
    ...notes, hero: new Later(), who: new Later(), kin: new Close([RING.children, RING.siblings, RING.mate, RING.parents], { to: 'who', optional: true, never: [], age: [18, 100] }), big: new SumPart(({ w }) => era(w, 36000)),
    house: new Close([RING.mate, RING.children, RING.siblings, RING.parents, RING.grandchildren, RING.childrensMates], { optional: true, age: [16, 90], never: [atOdds], also: (p, { w }) => p.hood === me(w).hood }),
  },
  title: `The manuscript`, where: `{now}, at the kitchen table`,
  clock: ['nine o\'clock', 'ten', 'eleven', 'midnight', 'one', 'two', 'three', 'four', 'five', 'six'], clockTip: 'It has to go back in the morning. A page takes you an hour, and so does the telephone. You won\'t get through all of it, so choose what you turn to.',
  gauges: {
    jury: { label: 'What a jury could do with it', tip: 'It\'s a book, and anybody can read it aloud in a courtroom. What\'s left in about money and living people puts this up, and so does your own handwriting. What you cross out brings it down.', start: 36, words: [[20, 'use it to prop a door'], [44, 'enjoy it'], [64, 'send out for sandwiches'], [84, 'have a few questions'], [100, 'be home for lunch']], red: ['above', 69] },
    his: { label: 'What\'s left of the old captain', tip: 'It\'s somebody\'s life, and somebody typed it with two fingers. Every line that you cross out is one of theirs. What you write in the margin takes less out of it. If you ring up and listen, it goes the other way.', start: 100, words: [[24, 'a name on the front'], [49, 'about half'], [74, 'a good part'], [92, 'nearly all'], [100, 'every word']], red: ['below', 40] },
  },
  things: {
    pencil: { label: 'A pencil', tip: 'It came with the pages, tied on with string. It has been sharpened for you, with a kitchen knife.' },
    note: { label: 'The note', tip: '"Mark what\'s wrong," it says. "There isn\'t a last page. I\'m waiting to see how it comes out."' },
    photos: { label: 'Four photographs', tip: 'They were in the envelope that was left with you. There are a car, and a street, and people in hats.' },
  },
  sets: (s) => {
    writes(s.c, s.x, ['captain', 'lost', 'out', 'carer', 'house'].map((k) => s.p(k)?.id ?? -1)); s.x.calls = 0; s.gets('pencil'); s.gets('note');
    s.x.lost_n = [3, 11, 19, 40, 58, 77, 90].slice(0, 5).concat(Number(s.x.of) - 6).join(', ');
  },
  first: 'start', hub: (s) => (s.left < 1 ? 'dawn' : 'index'),
  beats: {
    start: {
      words: [
        [(s) => s.x.sold === 'yes', `It's a carbon copy, {mm_of} pages of it, and somebody has spilt soup on the first one. You've got it until the morning. After that it goes back in the drawer that it came out of, and {captain.name} never hears that you had it. You've been told that whatever's marked on it by then will be typed in.\n\nThe pencil has been sharpened with a kitchen knife.`],
        `It's {mm_of} pages, typed with two fingers, and there's a pencil tied to it with string. {captain.name} wants it back in the morning. "Mark what's wrong," says the note. "There isn't a last page. I'm waiting to see how it comes out."\n\nYou put the lamp on. You've got one night, and it's a long book.`,
      ],
      answers: {
        index: { say: `Look yourself up in the index.`, hint: `Everybody has. That page comes loose if you touch it.`, noise: 'page', does: [new To('index')], ends: `{captain.He} has made an index, by hand, in the back, before {captain.he} has made an ending.` },
        first: { say: `Begin at the first page, like a decent person.`, hint: `It'd be polite. You'd get as far as {captain.his} first pair of shoes.`, does: [new Notices(`On page one {captain.he}'s born, and on page two {captain.he}'s already standing next to somebody.`), new To('index')], ends: `{captain.He}'s born on page one. By page four {captain.he} has had {captain.his} first pair of shoes, and lost one. You look at the clock, and then you look yourself up in the index.` },
      },
    },
    index: {
      title: 'The index',
      words: [
        [(s) => read(s as Play) === 0, `"{you.last}, {you.first}." You've got more entries than the police department. Above you there's somebody who once sold {captain.him} a dog.`],
        [(s) => undone(s as Play).length === 0, `You've been to every page that has you in it. There's a pencil mark against each of them in the index now, and you don't remember making those. It's {now}.`],
        [(s) => read(s as Play) % 4 === 1, `It's gone {now}. The pile on the left has something in it. You're under the lamp with the index again, and the refrigerator has stopped, and you can hear the clock in the next room.`],
        [(s) => read(s as Play) % 4 === 2, `It's gone {now}. You've licked your thumb so often that it tastes of carbon. There's more of you to look up, and {captain} has put some of it under other people.`],
        [(s) => read(s as Play) % 4 === 3, `It's gone {now}. There are crumbs on the index, and you don't remember having had anything. Somebody goes home along the street, singing one line of something.`],
        `It's gone {now}. The coffee has a skin on it. You find that you're reading other people's entries too. "{out.last}," you look for, and there's nobody between the two names where it ought to be.`,
      ],
      answers: (s) => {
        const open = undone(s), show = open.filter((_, n) => n < 6), last = s.p('lost')!, out_: Record<string, VigilAnswer> = {};
        for (const i of show) {
          const l = SLANTS[kindOf(s, i)], mineToo = s.x[`o${i}`] === 'yes', h = s.person(Number(s.x[`h${i}`]))!;
          const w = s.x[`w${i}`] === undefined ? undefined : Number(s.x[`w${i}`]), t = (q: string) => q.replace(/\{who/g, '{one').replace(/\[own:yes\? ([^|]*)\|([^\]]*)\]/, mineToo ? '$1' : '$2');
          out_[`p${i}`] = { say: `"${mineToo ? '' : `${h.first}, `}${t(l.index)}, ${s.x[`n${i}`]}"`, hint: t(mineToo ? l.tempts : l.tempts.startsWith('[') || w !== undefined ? l.tempts : `That's from before you had the house.`), of: w, noise: 'page', does: [(q) => { turnTo(q as Play, i); (q as Play).to('page'); }] };
        }
        return {
          ...out_,
          ...(s.seen('lostpage') ? {} : { lost: { say: `"${last.last}, ${last.first}, ${s.x.lost_n}"`, hint: `Nobody has more pages than that. Under it there's a line that says "${woman(s) ? 'Hairdressers' : 'Barbers'}, see ${last.last}."`, noise: 'page', spot: 'index', does: [new To('lostpage')] } satisfies VigilAnswer }),
          ...(s.at >= 5 ? { sleep: { say: `Put your head down, only for a minute.`, hint: `You know what'd happen.`, does: [new Ends('slept')] } satisfies VigilAnswer } : {}),
          ...(read(s) >= 3 ? { enough: { say: `Put the pencil down.`, hint: undone(s).length ? `Whatever you haven't looked at would stay as it is.` : `You've done what you can to it.`, spot: 'pencil', does: [new To('dawn')] } satisfies VigilAnswer } : {}),
        };
      },
    },
    page: { title: [...slants.map(([k]) => [is(k), `Page {mm_page}`] as const), 'A page'], words: [...slants.flatMap(([k, l]) => [0, 1].map((v) => [(s: Stage) => s.x.slant === k && s.x[`v${s.x.cur}`] === v, `${l.typed[v]}\n\n${l.truth}`] as const)), 'It\'s blank.'], answers },
    rung: {
      title: [...slants.map(([k]) => [is(k), `Page {mm_page}`] as const), 'A page'], who: 'captain', mood: (s) => (s.x.calls === 1 ? 'warm' : s.x.calls === 2 ? 'easy' : 'uneasy'),
      says: { who: 'captain', t: [...slants.map(([k, l]) => [is(k), l.asked] as const), 'Who is this?'] },
      words: slants.flatMap(([k, l]) => [
        [(s: Stage) => s.x.slant === k && s.x.calls === 1, `{captain.He} picks it up before it has rung once. {captain.He} knows who it is, and what page you've got to.\n\n${l.hears}`] as const,
        [(s: Stage) => s.x.slant === k && s.x.calls === 2, `It rings for some time. {captain.He} has to put the thing down to cough, and find it again.\n\n${l.hears}`] as const,
        [(s: Stage) => s.x.slant === k && Number(s.x.calls) > 2, `[carer? It's {carer.first} who answers, and you can hear {captain} telling {carer.him} to give it here.|Somebody picks it up and doesn't speak. You wait. You can hear {captain.him} getting {captain.his} breath.]\n\n${l.hears}`] as const,
      ]),
      answers,
    },

    // -------------------------------------------------------------- the only one that isn't about him
    lostpage: {
      title: `The last thing that {captain.he} typed`,
      words: `"I was with {lost.name} at the end. I had hold of {lost.his} hand. {lost.He} asked me what time it was, and I told {lost.him}."\n\n[lost_how:killed? {lost.first} was {captain}'s {lost_kin}, and was killed {lost_place}, in {lost_year}. The way that it's always been told, there was nobody there.|{lost.first} was {captain}'s {lost_kin}, and died in {lost_year}. The way that it's always been told, there was nobody with {lost.him}.] It isn't like the others. There isn't a joke on it, and {captain.he} hasn't said what anybody was wearing.`,
      answers: {
        ask: { say: `Ring {captain.him} up.`, hint: `You wouldn't have to say which page.`, spot: 'phone', noise: 'phone', shut: (s) => (Number(s.x.calls) > 2 ? 'Nobody\'s answering now.' : undefined), does: [new Passes(), new Keeps('calls', (s) => Number(s.x.calls) + 1), new To('chair')] },
        photos: { say: `Look at the photographs again.`, needs: 'photos', hint: `{out.first} left them. You'd only looked at the hats.`, spot: 'photos', once: true, does: [new Keeps('photo_', 'yes'), new Notices(`In one of them there's a car, outside a {mm_chair}, with {out.first}'s elbow on the window. Somebody's sitting in the chair inside, with a sheet up to the chin. On the back it says {lost_year}.`, 'out'), new To('lostpage')], ends: `You take the last one over to the lamp. It isn't of {out}. {out.He} only happened to be in it.` },
        leave: { say: `Turn it face down.`, hint: `It isn't about you, and nobody has asked you.`, spot: 'pile', does: [new Keeps('his_', 'left'), new Passes()], ends: `You put it on the left, with the others. You square the edges.` },
        nobody: { say: `Write "nobody was" in the margin.`, hint: `{captain.He} asked you to mark what's wrong.`, spot: 'margin', does: [new Keeps('his_', 'mine'), new Moves('his', -26), new Moves('jury', 0), new Passes()], ends: `It's only two words. You sit there with the pencil for the time that it takes somebody to walk the whole length of the street outside.` },
      },
    },
    chair: {
      who: 'captain', mood: 'grief', says: { who: 'captain', t: [[knows, `So {out.first} told you. {out.He} was double-parked. I was {mm_shave}. I was to be there at six. And the {mm_barber} was in the middle of a story, and I wanted to hear how it came out.`], `I was across the road. I was {mm_shave}. I was to be there at six. And the {mm_barber} was in the middle of a story, and I wanted to hear how it came out.`] },
      words: [[knows, `You say that you know about the car. {captain.He} doesn't say anything for so long that you think {captain.he} has gone.`], `You only say the name. {captain.He} doesn't say anything for so long that you look at the telephone.`],
      answers: {
        put: { say: `"Put that in."`, hint: `It'd be the truth, and there'd be somebody in it who was parked outside.`, does: [new Keeps('his_', 'put'), new Keeps('driver', 'yes'), new Moves('his', 12), new Bond('captain', 'v2_mm_put', 24), new Passes()], ends: `"Who'd want to read that?" {captain.he} says. After a time {captain.he} says, "I'd have to put who drove." Then you hear the paper going into the machine.` },
        story: { say: `"What was the story?"`, once: true, hint: `{captain.He}'s never been asked. It'd be another hour.`, shut: (s) => ((s as Play).left < 1 ? 'It\'s nearly morning.' : undefined), does: [new Passes(), new Moves('his', 6), new Esteem('captain', 'v2_mm_story', 12), new Keeps('heard', 'yes'), new To('chair2')] },
        keep: { say: `"Leave it the way it is. I'll never say."`, hint: `Two people would know, and one of them hasn't long.`, does: [new Keeps('his_', 'kept'), new Bond('captain', 'v2_mm_kept', 18), new Owes('captain', 'v2_mm_kept', 8), new Passes()], ends: `"You're good company," says {captain.first}. {captain.He} doesn't hang up. You can hear a clock, and it's the wrong time.` },
        cross: { say: `"Then take the page out."`, hint: `There'd be nothing about it at all.`, does: [new Keeps('his_', 'struck'), new Moves('his', -20), new Passes()], ends: `"And put what?" says {captain.first}. You haven't got anything. There's a page missing now, and it's numbered.` },
      },
    },
    chair2: {
      who: 'captain', mood: 'warm', says: { who: 'captain', t: `That was it. That was the whole thing. It wasn't even a good story.` },
      words: `It's about a man with a goose. It takes {captain.him} the best part of an hour, because {captain.he} does all the voices, and {captain.he} has to stop twice and cough. You can hear that {captain.he} has never told it to anybody. {captain.He} gets to the end, and you both wait.`,
      answers: {
        put: { say: `"Put that in. All of it. The goose as well."`, hint: `It'd be the truth, and there'd be somebody in it who was parked outside.`, does: [new Keeps('his_', 'put'), new Keeps('driver', 'yes'), new Moves('his', 14), new Bond('captain', 'v2_mm_put', 30), new Passes()], ends: `"The goose as well," {captain.he} says. {captain.He}'s laughing, or it's {captain.his} chest. "Then I'd have to put who drove."` },
        keep: { say: `"No, it wasn't. I'll never say."`, hint: `You'd have it, and {captain.he}'d have the page.`, does: [new Keeps('his_', 'kept'), new Bond('captain', 'v2_mm_kept', 22), new Passes()], ends: `"You've got to tell it with the voices," {captain.he} says. "If you ever tell it."` },
      },
    },

    // -------------------------------------------------------------- people who come in
    bell: {
      at: [1, 3], noise: 'bell', who: 'out', mood: 'wary',
      words: `The bell goes, at {now}. It's {out.name}, with {out.his} hat on, and an envelope. {out.He}'s {out.age}. {out.He} was passing, {out.he} says, though {out.he} lives in {out.hood} and there's nothing past you but the water.\n\n{out.He} has seen the pages behind you, and is trying to read them from the step.`,
      says: { who: 'out', t: `A hundred and ninety people, and there's a dog in it. I'm only asking for a line.` },
      answers: {
        what: { say: `"What did you ever do?"`, once: true, hint: `You'd want something to write down.`, does: [new Keeps('driver', 'yes'), new Notices(`{out.first} drove {captain} for eleven years. "I was parked outside the {mm_chair}, the day of {lost}," {out.he} said. "I had the engine running. Ask {captain.him}."`, 'out'), new To('bell2')] },
        read: { say: `Read {out.him} a page that isn't there.`, hint: `{out.He} hasn't got {out.his} glasses. {out.He}'ll have them by the time that it's in the shops.`, why: 'How well you make things up while you\'re doing something else, which is your cunning.', goes: [
          { odds: by('cunning', 0.42), does: [new Keeps('out_', 'read'), new Esteem('out', 'v2_mm_read', 10)], ends: `You give {out.him} a wet night, and a locked gate, and three men who'd have been dead without {out.him}. {out.He} listens to it with {out.his} hat in {out.his} hands. "It was four men," {out.he} says, at the end. Then {out.he} goes home.` },
          { does: [new Keeps('out_', 'no'), new Shame('out', 'v2_mm_caught', 8)], ends: `You give {out.him} a wet night, and a locked gate. "What was I wearing?" says {out.first}. You take too long over it.` },
        ] },
        line: { say: `Write {out.him} in, holding a door.`, hint: `It's the size of thing that nobody checks.`, does: [new Keeps('out_', 'in'), new Moves('jury', 4), new Moves('his', -4), new Esteem('out', 'v2_mm_line', 14)], ends: `You find a door on page {mm_page}, and put {out.him} on it. {out.He} reads it over your shoulder, twice. "Which hand?" {out.he} says.` },
        no: { say: `"It isn't my book."`, hint: `It's true. {out.He}'d have to go home with it.`, does: [new Keeps('out_', 'no'), new Slight('out', 'v2_mm_no', 7)], ends: `"No," says {out.first}. {out.He} stands there with the envelope, and then {out.he} goes down the steps one at a time, holding on to the rail.` },
      },
    },
    bell2: {
      who: 'out', mood: 'respect', words: `{out.He} has to think. {out.He} takes {out.his} hat off to do it. {out.He} wasn't in on anything much, {out.he} says. {out.He} never hit anybody, or not so that they stayed hit. {out.He} was outside, mostly.`,
      says: { who: 'out', t: `I drove. I drove {captain.him} everywhere, for eleven years. I had the engine running outside the {mm_chair}, the day of {lost}. Ask {captain.him}.` },
      answers: {
        drove: { say: `Write it in: "{out.name} drove."`, hint: `It's true. It might be why {out.he} was left out.`, does: [new Keeps('out_', 'drove'), (s) => (s as Play).gets('photos'), new Moves('his', -3), new Bond('out', 'v2_mm_drove', 20)], ends: `{out.He} looks at it for a long time, for two words. {out.He} leaves you the envelope, in case anybody should want a picture, and you hear {out.him} go off up the middle of the road, where it's lit.` },
        tell: { say: `"I'll ask {captain.him}. Leave me the photographs."`, hint: `You wouldn't have promised anything.`, does: [new Keeps('out_', 'ask'), (s) => (s as Play).gets('photos'), new Esteem('out', 'v2_mm_ask', 5)], ends: `{out.He} counts them into your hand. There are four. {out.He} says that {out.he}'d like them back, and that the one of the car isn't very good.` },
        no: { say: `"That's not much for a book."`, hint: `{out.He} knows that.`, does: [new Keeps('out_', 'no'), new Slight('out', 'v2_mm_no', 9)], ends: `"No," says {out.first}. "I had it running, though." {out.He} puts {out.his} hat back on in front of the glass in your door, and gets it straight.` },
      },
    },
    house: {
      at: [2, 5], if: 'house', weight: 2, who: 'house', mood: (s) => (s.x.as_cried ? 'warm' : 'easy'),
      words: `{house.name} has come down for a glass of water, and has stopped behind your chair. {house.He}'s your {house.kin}. {house.He} reads faster than you do, and breathes on your neck while {house.he} does it.`,
      says: { who: 'house', t: [[(s) => s.x.as_cried === 'mine', `You've put "smoke". It wasn't smoke.`], [(s) => s.x.as_cried === 'struck', `You've crossed that out. It's the only bit that sounds like you.`], `Am I in it?`] },
      answers: {
        page: { say: `Find {house.him} the page.`, hint: `You haven't read that one. You'd be finding out together.`, does: [new Keeps('house_', 'read'), new Bond('house', 'v2_mm_page', 9)], ends: [[(s) => feel(s.w, s.n('house'), s.n('captain')).affection > 12, `"{house.first} gave me an egg once," it says, "and stood there until I'd eaten it." That's all there is. {house.He} takes it over to the window to read it again, and there isn't any light there.`], `"{house.first} never liked me," it says. "Good judge." That's all there is. {house.He} laughs so much that {house.he} has to put the water down on page {mm_page}, and now there's a ring on it.`] },
        help: { say: `"Sit down. Which of these is true?"`, hint: `{house.He}'d tell you. It'd take an hour, and {house.he} wouldn't be asking the book.`, does: [new Passes(), new Keeps('house_', 'sat'), new Keeps('ring', 'yes'), new Bond('house', 'v2_mm_sat', 14), new Notices(`"{captain.He} always says that {captain.he} was there," {house.first} said. "Nobody's always there."`, 'house')], ends: `You read {house.him} the worst ones aloud. {house.He} puts {house.his} glass down on the best one.` },
        hand: { say: `Put your hand over it.`, hint: `{house.He}'s known you for a while. {house.He}'d only want to see what was under it.`, does: [new Keeps('house_', 'hid'), new Slight('house', 'v2_mm_hand', 4)], ends: `"Oh, it's one of those," says {house.first}. {house.He} takes the water upstairs, and stops on the fourth stair, where it creaks, so that you'd know.` },
      },
    },
    rings: {
      at: [6, 7], if: (s) => Number(s.x.calls ?? 0) === 0 && s.there('captain'), now: true, who: 'captain', mood: 'warm', noise: 'phone',
      words: `The telephone goes, at {now} in the morning, and you've got it before the second ring. {captain.He} hasn't slept. {captain.He} has been sitting there trying to guess what page you're on.`,
      says: { who: 'captain', t: `Is it any good?` },
      answers: {
        good: { say: `"I can't put it down."`, hint: `You've got a pencil in your other hand.`, does: [new Moves('his', 8), new Esteem('captain', 'v2_mm_good', 12), new Keeps('calls', 1)], ends: `{captain.He} asks you to say which bit. You say which bit. {captain.He} asks you to say it again, slower, because [carer? {carer.first}'s|somebody's] listening on the other one.` },
        half: { say: `"Half of it's lies."`, hint: `{captain.He}'s heard worse, and usually about more than half.`, does: [new Keeps('calls', 1), new Keeps('half', 'yes'), new Name('honour', 2)], ends: `"Which half?" says {captain.first}. {captain.He} isn't angry. {captain.He} has got a pencil too, and {captain.he} really wants to know.` },
        lost: { say: `"Tell me about {lost}."`, if: (s) => (s as Play).seen('lostpage') && (s as Play).left > 0 && !['put', 'kept'].includes(String(s.x.his_)), hint: `{captain.He}'d wanted to be asked about something else.`, does: [new Keeps('calls', 1), new Passes(), new To('chair')] },
      },
    },

    // -------------------------------------------------------------- the morning
    dawn: {
      title: 'It\'s light enough to see the table',
      words: [
        [(s) => did(s as Play, 'struck') + did(s as Play, 'mine') === 0, `The lamp's still on, and you don't need it. There are two piles, and they've changed places. You haven't put a mark on any of it, and the pencil's as sharp as when it came.`],
        [(s) => did(s as Play, 'struck') >= 4, `The lamp's still on, and you don't need it. You hold one of the pages up to the window. It's more pencil than typing. The light comes through where the lines are, and doesn't come through where you've been.`],
        [(s) => did(s as Play, 'mine') >= 4, `The lamp's still on, and you don't need it. There's your writing all the way down the side of it. You'd know it anywhere, and so would your bank.`],
        `The lamp's still on, and you don't need it. The pencil's down to the length of a cigarette. There are two piles, and they've changed places, and somebody will be here for them at eight.`,
      ],
      answers: {
        send: { say: `Put it back in order, and tie the string.`, hint: `It'd go the way that you've left it.`, noise: 'shut', does: [new Ends((s) => verdict(s))] },
        write: { say: `Write the last page.`, hint: `There isn't one. {captain.He}'s waiting to see how it comes out.`, does: [new To('write')] },
        burn: { say: `Put the whole of it in the stove.`, hint: `It'd take twenty minutes, and a lot of people would sleep better.`, hard: true, sure: 'All of it, a page at a time?', noise: 'match', does: [new Ends('burnt')] },
      },
    },
    write: {
      title: 'The last page',
      words: `You take a clean sheet, and put a number at the top of it: {mm_of}. It's the first thing in the book that you can be sure of. {captain.He}'d type it in, whatever it was. {captain.He} has always said that {captain.he}'s only the typist.`,
      answers: {
        there: { say: `"{captain.He} got there at six."`, if: (s) => ['kept', 'put'].includes(String(s.x.his_)) || knows(s), hint: `Only two people would know what it meant.`, does: [new Keeps('wrote', 'there'), new Moves('his', 10), new Bond('captain', 'v2_mm_six', 26), new Ends('wrote')] },
        soup: { say: `"{captain.He} died owing for fourteen soups."`, hint: `{captain.He}'d laugh. It wouldn't do {captain.him} any good.`, does: [new Keeps('wrote', 'soup'), new Moves('his', 6), new Esteem('captain', 'v2_mm_soup', 14), new Ends('wrote')] },
        none: { say: `"I knew {captain.him}, and none of this is true."`, hint: `You'd sign it. A lawyer would put it in a frame.`, does: [new Keeps('wrote', 'none'), new Moves('jury', -40), new Moves('his', -8), new Name('cunning', 4), new Ends('wrote')] },
        more: { say: `"To be continued."`, hint: `It's what {captain.he}'d want. {captain.He} hasn't seen a doctor who agreed.`, does: [new Keeps('wrote', 'more'), new Moves('his', 8), new Ends('wrote')] },
      },
    },
  },
  ends: {
    novel: { word: 'A novel', good: true, words: `You've left nearly all of it where it was. {captain.He} was in every room, and you were better than you are, and everybody had good lines. Somebody comes for it at eight. By ten {captain.he} has rung you up to ask if you're sure.`,
      does: [new Bond('captain', 'v2_mm_novel', 14), new Name('generosity', 3), rest] },
    truth: { word: 'The truth', good: true, words: `When you take out everything that you've marked, it comes to {mm_thin} pages. Every word of that is so. You read it standing up, while the water boils. It's a good clean piece of work, and there's nobody in it whom you'd cross the road to meet.`,
      does: [new Esteem('captain', 'v2_mm_truth', 8), new Name('honour', 5), rest] },
    black: { word: 'A black book', good: false, words: `{captain.He} rings you when {captain.he} has seen it. {captain.He} isn't angry. {captain.He} asks if you'd mind telling {captain.him} which of them {captain.he}'s allowed to remember. There'd been {mm_of} pages, and you could read what's left through a hole in a fence.`,
      does: [new Shame('captain', 'v2_mm_black', 12), new Slight('captain', 'v2_mm_black', 8), new Name('honour', -4), rest] },
    hand: { word: 'In your own hand', good: false, words: `It's all true now, and it's all in pencil, and it's all yours. {captain.He}'s delighted. {captain.He} has rung four people to say that you've written half of it for {captain.him}. "In {you.his} own hand," {captain.he} tells them.`,
      does: [new Bond('captain', 'v2_mm_hand2', 14), new Name('honour', 8), new Heat(5), rest] },
    guest: { word: 'One more line', good: true, words: `[out_:drove? It says "{out.name} drove," on a page of its own, because it was {captain} who typed it in and {captain.he} didn't know what else to put with it.|There's a door on page {mm_page}, and {out.name} is holding it.] {out.He} has been into the shop where they do the photocopies, and had it done eleven times.`,
      does: [new Bond('out', 'v2_mm_in', 16), new Name('generosity', 4), rest] },
    shave: { word: 'Six o\'clock', good: true, words: `{captain.He} typed it before it got light. It's a page and a half. There's a {mm_barber} in it, and a sheet, and [heard:yes? a man with a goose, and |]a car outside with the engine running. It says who drove. {captain.He} has pinned it on the front, where the title was.`,
      does: [new Name('honour', 6), new Bond('out', 'v2_mm_in', 18), new Tally(`{out.name} is in the book after all.`), rest] },
    wrote: { word: 'The last page', good: true, words: [
      ['wrote:there', `"{captain.He} got there at six." You put it on the bottom of the pile, and square the edges, and tie the string. {captain.He} doesn't ring up about it. [carer? It's {carer.first} who does. {carer.He} wants to know what you've written, because {captain.first} has read it, and has asked for a shave.|There's only a note, that afternoon. It says "Thank you", and under that it says "It was ten past."]`],
      ['wrote:soup', `You sign it, and put it on the bottom of the pile. {captain.He} rings up at ten. It's fifteen, {captain.he} says. There was one yesterday, with barley. {captain.He} has had to do the page again.`],
      ['wrote:none', `You sign it, and you put the date. It's a lovely piece of work. It's the only page in the book that anybody has ever sworn to, and there isn't a word of truth in it.`],
      `You put it on the bottom of the pile. {captain.He} rings up at ten to say that {captain.he}'s got to the end, and it's very good, and what happens next?`], does: [new Standing(2), rest] },
    slept: { word: 'Asleep', words: `[house? {house.first} finds you at seven with your cheek on page {mm_page}. It has come off on you.|You wake up at seven with your cheek on page {mm_page}, and it has come off on you.] There's a word on your face, back to front. Somebody has been for the rest already, and taken it out from under your arm, and put a cushion there.`,
      does: [(s) => (s as Play).mark(`You went about all morning with it on. It says "[as_cried:left? cries|allegedly]", if you use a mirror.`), rest] },
    burnt: { word: 'A copy', words: `It goes up very well. It's good paper. You sit and watch it until there's nothing in there but the clips. At nine {captain.he} rings up. {captain.He} has been in this business for a long time, {captain.he} says, and did you think that {captain.he} hadn't kept a copy?\n\n"The only thing that went in your stove," {captain.he} says, "was the pencil marks."`,
      does: [new Slight('captain', 'v2_mm_burnt', 9), new Name('menace', 2), (s) => { for (const i of list(s as Play)) { s.x[`d${i}`] = 'left'; if (s.x[`as_${s.x[`k${i}`]}`]) s.x[`as_${s.x[`k${i}`]}`] = 'left'; } s.x.his_ = s.x.his_ === 'put' ? 'put' : 'left'; }, new Tally(`Everything that you marked is as {captain.he} wrote it.`), rest] },
  },
  seats: (s) => (s.v.beat === 'bell' || s.v.beat === 'bell2' ? [{ id: s.n('out') }] : s.v.beat === 'house' ? [{ id: s.n('house') }] : []),
  drawn: (s) => {
    const on = ['page', 'rung'].includes(s.v.beat), i = Number(s.x.cur), k = kindOf(s, i), lost_ = ['lostpage', 'chair', 'chair2'].includes(s.v.beat), last = s.x.cur === undefined ? undefined : Number(s.x.cur);
    const typed = on ? s.say(SLANTS[k].typed[Number(s.x[`v${i}`])]) : lost_ ? s.say(`I was with {lost.name} at the end. I had hold of {lost.his} hand. {lost.He} asked me what time it was, and I told {lost.him}.`) : '';
    return { at: s.at, page: on ? page(s) : lost_ ? Number(s.x.of) - 6 : s.v.beat === 'write' ? Number(s.x.of) : 0, typed: typed.replace(/^"|"$/g, ''), done: read(s), of: list(s).length, struck: did(s, 'struck'), mine: did(s, 'mine'), last: last === undefined ? '' : String(s.x[`d${last}`] ?? ''), margin: last === undefined ? '' : String(s.x[`m${last}`] ?? ''), ring: s.x.house_ === 'read' || s.x.ring === 'yes', photos: s.has('photos'), phone: ['rung', 'chair', 'chair2', 'rings'].includes(s.v.beat), door: ['bell', 'bell2'].includes(s.v.beat), house: s.v.beat === 'house' ? { id: s.n('house') } : undefined, his: s.x.his_, index: s.v.beat === 'index' ? { you: `${s.you.last}, ${s.you.first}`, list: undone(s).slice(0, 6).map((j) => { const w = s.person(Number(s.x[`w${j}`] ?? -1)); return `${SLANTS[kindOf(s, j)].index.replace('{who.name}', w ? nm(w) : '')}, ${s.x[`n${j}`]}`; }), lost: `${s.p('lost')!.last}, ${s.p('lost')!.first}`, barbers: woman(s) ? 'Hairdressers' : 'Barbers' } : undefined };
  },
  sense: (s, open) => {
    const take = (...ks: string[]) => ks.find((k) => open.includes(k)) ?? open[open.length - 1], b = s.v.beat;
    if (b === 'index') return s.at >= 3 && open.includes('lost') ? 'lost' : take(...open.filter((k) => /^p\d/.test(k)), 'lost', 'enough');
    if (b === 'page' || b === 'rung') { const k = String(s.x.slant); if (k === 'hadit' && !Number(s.x.calls) && open.includes('ask')) return 'ask'; return s.g('jury') > 60 && ['named', 'money', 'there'].includes(k) ? take('date', 'struck') : k === 'named' || k === 'money' ? 'struck' : k === 'hadit' ? 'mine' : 'left'; }
    return take('index', 'what', 'drove', 'page', 'good', 'ask', 'put', 'send');
  },
  leave: 'Somebody sensible goes through the rest of it: names and money crossed out, the harmless lies left in, and one telephone call.',
  arranges: (c) => {
    // somebody who has been through nothing yet, or somebody who has been through a good deal
    const { w, rng } = c, x = (w.v2!.scenes ??= { open: [], told: {} }), you = me(w); if (x.past?.length || rng.chance(0.4)) return;
    const n = nm(you), him = you.sex === 'm' ? 'him' : 'her', he = you.sex === 'm' ? 'he' : 'she', his = you.sex === 'm' ? 'his' : 'her', some = Object.values(w.people), living = rng.shuffle(some.filter((p) => isAlive(p) && !p.inside && age(w, p) > 30 && p.houseId !== you.houseId)).slice(0, 8), dead = rng.shuffle(some.filter((p) => p.died !== undefined && p.cause === 'murder' && p.died > w.day - 9000 && p.houseId !== you.houseId)).slice(0, 3);
    const told: [string, string, Person[]][] = [
      ['v2_s_tram', `Somebody was paid to shoot ${n} on the last tram, and got off it working for ${him}.`, [living[0]]], ['v2_cameras', `${n} told the whole country that ${he} was in cheese.`, [living[1]]],
      ['v2_dark', `It took somebody four matches to light a candle, on the night that the lights went out, and ${n} was there.`, [living[2], dead[0]]], ['v2_lift', `${n} spent thirteen hours in a lift with the man who was looking for ${him}, and he never found out.`, [living[3]]],
      ['v2_falls', `${n} walked through a state police road block at Alder Falls in a paper mask, and was given an apple.`, [dead[1], living[4]]], ['v2_rubbish', `A mayor went up ${n}'s back stairs with a handkerchief on, and it was the handkerchief that did it.`, [living[5]]],
      ['v2_ship', `Two days into a fog ${n} was asked what ${he} wanted for bringing a ship in, and ${he} asked for a bell.`, [living[6]]], ['v2_supper', `${n} once sat down to a supper that ordered three coffees, and saw to it that there were seven.`, [dead[2], living[7]]], ['v2_ledgers', `There was a book with ${his} name in it, and ${n} let somebody else have it.`, []],
    ];
    const old = Math.max(you.born + 19 * 365, w.day - 12000), gap = Math.max(20, Math.floor((w.day - 60 - old) / 10));
    x.past = rng.shuffle(told).slice(0, rng.int(3, 9)).map(([story, line, who], i) => ({ story, day: Math.min(w.day - 40, old + gap * (i + 1)), ending: 'over', said: [], you: you.id, line, cast: Object.fromEntries(who.filter(Boolean).map((p, k) => [`p${k}`, p.id])) }));
  },
  tune: 'hush', gives: ['his_', 'out_', 'driver', 'heard', 'calls', 'house_', 'wrote', 'jury_', 'quip', ...slants.flatMap(([k]) => [`as_${k}`, `who_${k}`, `n_${k}`, `t_${k}`, `own_${k}`]), 'knew_named', 'knew_credit'],
  memories: {
    v2_mm_put: '{you} told {who} in {yr} where {you} had really been, and {who} said to put it in.', v2_mm_story: '{who} asked {you} in {yr} how the story came out. Nobody ever had.', v2_mm_kept: '{who} knows where {you} really was, since {yr}, and has never said.',
    v2_mm_read: '{who} read {you} a page about {you} in {yr}, and it was four men.', v2_mm_caught: '{who} read {you} a page in {yr} that wasn\'t there.', v2_mm_line: '{who} put {you} on a door in {yr}, on paper.', v2_mm_no: '{you} went to {who} in {yr} with an envelope, and it wasn\'t {your} book.',
    v2_mm_drove: '{who} wrote it down in {yr} that {you} drove.', v2_mm_ask: '{who} borrowed four photographs from {you} in {yr}.', v2_mm_page: '{who} found {you} the page in {yr}, at the kitchen table.', v2_mm_sat: '{who} read {you} the worst ones aloud in {yr}, until it got light.', v2_mm_hand: '{who} put a hand over something in {yr}, when {you} came down for a glass of water.',
    v2_mm_good: '{who} couldn\'t put it down, in {yr}, and said which bit.', v2_mm_six: '{who} wrote the last page for {you} in {yr}. It says that {you} got there.', v2_mm_soup: '{who} wrote {you} an ending in {yr}, and it had fourteen soups in it.', v2_mm_novel: '{who} read all of it in {yr}, and left it alone.',
    v2_mm_truth: '{who} went through {your} book in {yr}, and it was a good deal thinner when it came back.', v2_mm_black: '{who} went through {your} book in {yr}, and there wasn\'t much left that {you} could read.', v2_mm_hand2: '{who} wrote half of {your} book in {yr}, down the side, in pencil.', v2_mm_in: '{who} saw to it in {yr} that {you} got into the book.', v2_mm_burnt: '{who} put {your} life in a stove in {yr}. There was a copy.',
  },
});

/** What sort of book it is, by what he has done to it. */
function verdict(s: Play): string {
  const struck = did(s, 'struck'), mine = did(s, 'mine');
  return s.x.his_ === 'put' ? 'shave' : struck >= 4 ? 'black' : mine >= 4 ? 'hand' : struck + mine >= 3 && read(s) >= 5 ? 'truth' : ['in', 'drove'].includes(String(s.x.out_)) ? 'guest' : struck + mine >= 3 ? 'truth' : 'novel';
}
/** Of the pages that he never got to, the one that he'd mind most is told him, and that's the last of these. */
const WORST = ['line', 'there', 'credit', 'saint', 'money', 'cried', 'hadit', 'named'];
/** Whatever he never got to stays as it was typed, and the story is told what became of each page. */
function rest(q: Stage) {
  const s = q as Play, late = undone(s), first = late.sort((a, b) => WORST.indexOf(kindOf(s, b)) - WORST.indexOf(kindOf(s, a)))[0];
  for (const i of list(s)) {
    const k = kindOf(s, i); if (late.includes(i)) { s.add('jury', SLANTS[k].left.jury / 2); s.x[`as_${k}`] = 'left'; }
    s.x[`n_${k}`] = s.x[`n${i}`]; s.x[`t_${k}`] = s.x[`l${i}`]; s.x[`own_${k}`] = s.x[`o${i}`]; if (s.x[`w${i}`] !== undefined) s.x[`who_${k}`] = s.x[`w${i}`];
  }
  if (first !== undefined) { turnTo(s, first); s.mark(`You never got as far as page ${s.x[`n${first}`]}. ${SLANTS[kindOf(s, first)].unread}`); }
  const said = list(s).find((i) => kindOf(s, i) === 'line'); if (said !== undefined) s.x.quip = s.x[`v${said}`] === 0 ? 'I only came for my hat.' : 'If I\'d known that it was you, I\'d have brought a cake.';
  s.x.jury_ = s.g('jury') >= 70 ? 'red' : 'no'; if (s.x.jury_ === 'red') s.mark(`If anybody ever reads it aloud in a courtroom, they won't need long.`);
  if (s.x.his_ === 'kept') s.mark(`You know where {captain.name} was at six o'clock, in {lost_year}, and {lost.first}'s people don't.`);
  if (s.x.out_ === 'read') s.mark(`{out.name} is telling people about a wet night and a locked gate. It isn't in there.`); if (s.x.out_ === 'no') s.mark(`{out.name} isn't in it.`);
  const cap = s.p('captain'); if (cap && isAlive(cap) && Number(s.x.calls) >= 3) { cap.health = Math.max(5, cap.health - 12); s.mark(`{captain.He} was on the telephone for half the night, and {captain.he} hasn't the breath for it.`); }
  if (s.x.as_credit === 'left') { const who = s.w.people[Number(s.x.who_credit ?? -1)]; if (who && isAlive(who)) remember(s.w, who.id, s.you.id, { kind: 'esteem', act: 'v2_mm_line', w: 4 }); }
}
