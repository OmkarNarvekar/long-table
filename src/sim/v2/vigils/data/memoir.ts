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
import { feel, isAlive, kinWord, remember, skill } from '../../../world';
import { atOdds, Close, RING } from '../../../directors/close';
import { Later, NotePart, PersonPart, SumPart } from '../../../directors/parts';
import { era, me, yearOf } from '../../kit';
import { by, DeadPart } from '../../scenes/cast';
import { Ends, Keeps, Moves, Notices, Passes, Tally, To, Vigil, type Play, type VigilAnswer } from '../kit';
import { entry, is, kindOf, list, SLANTS, turnTo, undone, writes, type SlantKey } from './memoirpages';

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
  mm_telling: (s) => String(s.x.telling ?? ''), mm_stood: (s) => String(s.x.stood ?? ''), mm_see: (s) => String(s.x[`n${s.x.see ?? 0}`] ?? 12), mm_door: (s) => String(s.x.doorn ?? 12),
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
  const i = Number(s.x.cur), k = kindOf(s, i), knew = s.x.heardof === i, d = how === 'left' && knew ? SLANTS[k].knowing : SLANTS[k][how];
  s.add('jury', d.jury); s.add('his', d.his); s.x[`d${i}`] = how; s.x[`as_${k}`] = how; if (knew) s.x[`knew_${k}`] = 'yes'; if (s.x.rung === i) s.x[`q${i}`] = 'yes';
  if (how === 'mine') s.x[`m${i}`] = s.say(SLANTS[k].mine.margin);
  s.x.order = `${s.x.order ?? ''}${s.x.order ? ',' : ''}${i}`; s.pass();
  if (read(s) === 3) s.note(`You've read three of them, and {captain}'s in all three, standing next to somebody. So far {captain.he} has never once been late.`);
};
/** What a call takes out of him, and how many of them he's got in him. */
const CALL = 34, tired = (s: Play) => Number(s.x.calls ?? 0);
const PRICE = [`It'd take you an hour, and it'd take a third of {captain.his} breath.`, `{captain.He} was coughing at the end of the last one. {captain.He} wouldn't be as clear.`, `It'd be the last thing that anybody got out of {captain.him} tonight.`];
const answers = (s: Play): Record<string, VigilAnswer> => {
  const k = String(s.x.slant) as SlantKey, l = SLANTS[k], left = s.x.heardof === s.x.cur ? l.knowing : l.left, calls = tired(s);
  return {
    left: { say: left.say, hint: left.hint, ends: left.ends, spot: 'pile', does: [(q) => settle('left')(q as Play)] },
    struck: { say: l.struck.say, hint: l.struck.hint, ends: l.struck.ends, spot: 'line', noise: 'page', does: [(q) => settle('struck')(q as Play)] },
    mine: { say: l.mine.say, hint: l.mine.hint, ends: l.mine.ends, spot: 'margin', noise: 'page', does: [(q) => settle('mine')(q as Play)] },
    ...(s.x.rung === s.x.cur ? {} : { ask: { say: `Ring {captain.him} up, and ask.`, hint: `${l.ring} ${PRICE[Math.min(2, calls)]}`, spot: 'phone', noise: 'phone', shut: () => (s.g('breath') < 15 ? s.say('It\'s off the hook. Somebody has made {captain.him} lie down.') : s.left < 1 ? 'It\'s nearly morning.' : undefined),
      does: [(q) => { const p = q as Play, first = !tired(p); p.pass(); p.add('breath', -CALL); p.x.calls = tired(p) + 1; p.x.rung = Number(p.x.cur); if (first) { p.x.heardof = Number(p.x.cur); p.add('jury', l.adds ?? 0); } p.to(first ? 'rung' : tired(p) === 2 ? 'tired' : 'sleepy'); }] } satisfies VigilAnswer }),
    // somebody who has sat across a table from an accountant knows that it's never the crime, it's the date
    ...(['hadit', 'named', 'money', 'there'].includes(k) && skill(s.you, 'acumen') >= 10 && s.x.own === 'yes' && !s.x.dated ? { date: { say: `Change the year.`, hint: `You were in another state that year. You've still got the hotel bill, because you've still got all of them.`, spot: 'line', does: [(q) => { const p = q as Play; settle('left')(p); p.x.dated = 'yes'; p.x[`d${p.x.cur}`] = 'dated'; p.add('jury', -22); }], ends: `It's one stroke of the pencil, and a three will do for an eight. Everybody in it is a year older now, and you were four hundred miles away, eating a club sandwich.` } satisfies VigilAnswer } : {}),
  };
};
/** The index falls open at four of them, in the order of the alphabet, and not always at the same four. */
const openAt = (s: Play): number[] => { const open = undone(s), from = open.length > 4 ? s.v.dice % open.length : 0; return [...open.slice(from), ...open.slice(0, from)].slice(0, 4).sort((a, b) => entry(s, a).localeCompare(entry(s, b))); };
/** What he can do between two pages, wherever he is. */
const stops = (s: Play): Record<string, VigilAnswer> => ({
  ...(s.at >= 5 && s.left > 0 ? { sleep: s.x.nap ? { say: `Put your head down again.`, hint: `You know what'd happen.`, does: [new Ends('slept')] } : { say: `Put your head down, only for a minute.`, hint: [[(q) => (q as Play).g('breath') < 70, `Two hours would go. {captain.He} might get some sleep as well, and some of {captain.his} breath back.`], `Two hours would go. You'd be sharper for it. You've told other people that.`], does: [new Passes(2), new Moves('breath', 30), new Keeps('nap', 'yes')], ends: `When you lift it up it's {now}, and there's a paper clip stuck to your forehead. You've been dreaming about somebody's coat.` } } : {}),
  ...(read(s) >= 3 ? { enough: { say: `Put the pencil down.`, hint: undone(s).length ? `Whatever you haven't looked at would stay as it is.` : `You've done what you can to it.`, spot: 'pencil', does: [new Passes(9), new To('dawn')] } satisfies VigilAnswer } : {}),
});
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
    jury: { label: 'A jury would', tip: 'What twelve people would do if it was read to them. Anybody can read a book aloud in a courtroom. Money puts this up, and people who are still alive, and anything in your own writing. A black line brings it down. If it\'s in the red when the string goes on, somebody who reads for a living will be at your door before it\'s in the shops.', start: 48, words: [[20, 'prop a door with it'], [44, 'enjoy it'], [64, 'send out for sandwiches'], [84, 'have a few questions'], [100, 'be home for lunch']], red: ['above', 69] },
    his: { label: 'Left of the captain', tip: 'How much of the old captain is still in it. It\'s somebody\'s life, typed with two fingers. A black line takes a lot out of it, and a note in the margin takes less. If there\'s most of it left in the morning, there are nine other pages, and you might be shown them one day. If it goes into the red, the book isn\'t about anybody any more, and you\'ll be told so.', start: 100, words: [[24, 'a name on the front'], [49, 'about half'], [74, 'a good part'], [92, 'nearly all'], [100, 'every word']], red: ['below', 40] },
    breath: { label: 'The captain\'s breath', tip: 'A telephone call takes about a third of it. The first is as good as it gets, and by the third somebody else might have to answer. There\'s one thing in this book that\'s worth more of it than all the others, so don\'t spend it on suitcases.', start: 100, words: [[14, 'gone to bed'], [40, 'enough to say yes'], [70, 'getting short'], [100, 'enough for a long story']], red: ['below', 30] },
  },
  things: {
    pencil: { label: 'A pencil', tip: 'It came with the pages, tied on with string. It has been sharpened for you, with a kitchen knife.' },
    note: { label: 'The note', tip: '"Mark what\'s wrong," it says. "There isn\'t a last page. I\'m waiting to see how it comes out."' },
    photos: { label: 'Four photographs', tip: 'They were in the envelope that was left with you. There are a car, and a street, and people in hats.' },
  },
  sets: (s) => {
    writes(s.c, s.x, ['captain', 'lost', 'out', 'carer', 'house'].map((k) => s.p(k)?.id ?? -1)); s.x.calls = 0; s.x.temper = s.v.dice % 4; s.gets('pencil'); s.gets('note');
    s.x.lost_n = [3, 11, 19, 40, 58, 77, 90].slice(0, 5).concat(Number(s.x.of) - 6).join(', ');
  },
  // the book has its own way of being read: every other time it isn't the index that he comes back to, it's wherever the last page sends him
  first: 'start', hub: (s) => { const open = undone(s); if (s.left < 1) return 'dawn'; if (!open.length || read(s) % 2 === 0 || s.seen(`foot${read(s)}`)) return 'index'; s.v.seen.push(`foot${read(s)}`); s.x.see = open[(Number(s.x.cur ?? 0) + s.v.dice) % open.length]; return 'foot'; },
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
        [(s) => (s as Play).times('index') === 2, `It's gone {now}. The pile on the left has something in it. The index falls open by itself, where somebody has had a thumb, and it isn't always at the same place.`],
        [(s) => (s as Play).times('index') === 3, `It's gone {now}. You've licked your thumb so often that it tastes of carbon. You find that you're reading other people's entries too. "{out.last}," you look for, and there's nobody between the two names where it ought to be.`],
        [(s) => (s as Play).times('index') === 4, `It's gone {now}. There are crumbs on the index, and you don't remember having had anything. Somebody goes home along the street, singing one line of something.`],
        `It's gone {now}. The coffee has a skin on it. The refrigerator has stopped, and you can hear the clock in the next room.`,
      ],
      answers: (s) => {
        const show = openAt(s), last = s.p('lost')!, out_: Record<string, VigilAnswer> = {};
        for (const i of show) {
          const l = SLANTS[kindOf(s, i)], w = s.x[`w${i}`] === undefined ? undefined : Number(s.x[`w${i}`]), t = l.tempts.replace(/\{who/g, '{one').replace(/\[own:yes\? ([^|]*)\|([^\]]*)\]/, s.x[`o${i}`] === 'yes' ? '$1' : '$2');
          out_[`p${i}`] = { say: `"${entry(s, i)}"`, hint: i === show.find((q) => s.x[`o${q}`] !== 'yes') ? `${t} It's from before you had the house.` : t, of: w, noise: 'page', spot: `p${show.indexOf(i)}`, does: [(q) => { turnTo(q as Play, i); (q as Play).to('page'); }] };
        }
        return {
          ...out_,
          // nobody looks up a dead stranger until he has read enough to wonder about whoever is doing the talking
          ...(s.seen('lostpage') || read(s) < 1 ? {} : { lost: { say: `"${last.last}, ${last.first}, ${s.x.lost_n}"`, hint: `Nobody has more pages than that. Under it there's a line that says "${woman(s) ? 'Hairdressers' : 'Barbers'}, see ${last.last}."`, noise: 'page', spot: 'index', does: [new To('lostpage')] } satisfies VigilAnswer }),
          ...stops(s),
        };
      },
    },
    foot: {
      title: [[(s) => (s as Play).v.dice % 4 === 1, 'A soup spoon'], [(s) => (s as Play).v.dice % 4 === 2, 'Two pages that won\'t come apart'], [(s) => (s as Play).v.dice % 4 === 3, 'All over the floor'], 'The foot of page {mm_page}'],
      words: [
        `It's gone {now}. At the foot of page {mm_page} {captain.he} has typed, "See also page {mm_see}." {captain.He} can't leave anybody standing in one place for long.`,
        `It's gone {now}. There's a soup spoon in it, further on, keeping somebody's place. It's a good spoon, and it's at page {mm_see}. The page has taken the shape of it.`,
        `It's gone {now}. The next one won't come. It's stuck to the page behind it with barley, or somebody has stuck it. When you've got a knife in, and eased them, the one behind is page {mm_see}.`,
        `It's gone {now}. You reach for the coffee, and the whole of it goes on the floor. They're numbered, thank God. You get them back in order on your hands and knees, and the one that's left over, under the refrigerator, is page {mm_see}.`,
      ],
      answers: (s) => ({
        go: { say: ['Go where it says.', 'See what {captain.he} was keeping.', 'Read the one that was behind.', 'Read it, now that you\'re down there.'][s.v.dice % 4], hint: [`You'd be doing what {captain.he} wants. {captain.He} always wants something.`, `Somebody has been back to it, with soup.`, `It was barley, or it was on purpose. You'd know when you'd read it.`, `It's as good a way as any. Nobody writes an index for the ones that get away.`][s.v.dice % 4], noise: 'page', does: [(q) => { turnTo(q as Play, Number(q.x.see)); (q as Play).to('page'); }] },
        idx: { say: `Go back to the index.`, hint: `At least you'd know what you were turning to.`, noise: 'page', does: [new To('index')] },
        ...stops(s),
      }),
    },
    page: { title: [...slants.map(([k]) => [is(k), `Page {mm_page}`] as const), 'A page'], words: [...slants.flatMap(([k, l]) => [0, 1].map((v) => [(s: Stage) => s.x.slant === k && s.x[`v${s.x.cur}`] === v, `${l.typed[v]}\n\n${l.truth}`] as const)), 'It\'s blank.'], answers },
    rung: {
      title: 'Page {mm_page}', who: 'captain', mood: 'warm',
      says: { who: 'captain', t: [...slants.map(([k, l]) => [is(k), l.asked] as const), 'Who is this?'] },
      words: slants.map(([k, l]) => [is(k), `{captain.He} picks it up before it has rung once. {captain.He} knows who it is, and what page you've got to.\n\n${l.hears}`] as const),
      answers,
    },
    tired: {
      title: 'Page {mm_page}', who: 'captain', mood: 'uneasy',
      says: { who: 'captain', t: [...slants.map(([k, l]) => [is(k), l.tired] as const), 'Who is this?'] },
      words: [`It rings for some time. {captain.He} has to put the thing down to cough, and find it again. You read {captain.him} the page, and there's a long wait, and {captain.he} asks you to start from the top.`, `It rings eleven times. {captain.He} was in the chair, {captain.he} says, and it's a long way from the chair. You read {captain.him} the page. {captain.He} says "yes" in one or two places, and they aren't the right ones.`],
      answers,
    },
    sleepy: {
      title: 'Page {mm_page}', who: (s) => (s.there('carer') ? s.n('carer') : undefined), mood: 'wary',
      says: { who: 'carer', t: `{captain.He} says yes. I don't know what to.` },
      words: [[(s) => s.there('carer'), `It's {carer.first} who answers. {carer.He} listens to all of it, and then you can hear {carer.him} telling it to somebody in the next room, in a loud voice, a line at a time, and getting most of it wrong.`], `Somebody picks it up, and doesn't speak. You read the page out anyway. You can hear {captain.him} getting {captain.his} breath. "Yes," {captain.he} says. You don't know what to.`],
      answers,
    },

    // -------------------------------------------------------------- the only one that isn't about him
    lostpage: {
      title: `The last thing that {captain.he} typed`,
      words: `"I was with {lost.name} at the end. I had hold of {lost.his} hand. {lost.He} asked me what time it was, and I told {lost.him}."\n\n[lost_how:killed? {lost.first} was {captain}'s {lost_kin}, and was killed {lost_place}, in {lost_year}. The way that it's always been told, there was nobody there.|{lost.first} was {captain}'s {lost_kin}, and died in {lost_year}. The way that it's always been told, there was nobody with {lost.him}.] It isn't like the others. There isn't a joke on it, and {captain.he} hasn't said what anybody was wearing.`,
      answers: {
        ask: { say: `Ring {captain.him} up.`, hint: `You wouldn't have to say which page.`, spot: 'phone', noise: 'phone', shut: (s) => ((s as Play).g('breath') < 15 ? 'Nobody\'s answering now.' : undefined), does: [new Passes(), new Moves('breath', -20), new Keeps('calls', (s) => Number(s.x.calls) + 1), new To('chair')] },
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
        story: { say: `"What was the story?"`, once: true, hint: `{captain.He}'s never been asked. It'd be another hour, and most of what breath {captain.he} has got.`, shut: (s) => ((s as Play).left < 1 ? 'It\'s nearly morning.' : (s as Play).g('breath') < 40 ? s.p('captain')?.sex === 'f' ? 'She hasn\'t the breath for it. She has used it on the others.' : 'He hasn\'t the breath for it. He has used it on the others.' : undefined), does: [new Passes(), new Moves('breath', -40), new Moves('his', 6), new Esteem('captain', 'v2_mm_story', 12), new Keeps('heard', 'yes'), new To('chair2')] },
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
        line: { say: `Write {out.him} in, holding a door.`, hint: `It's the size of thing that nobody checks.`, does: [new Keeps('out_', 'in'), new Keeps('doorn', (s) => String(s.x[`n${s.x.cur ?? 0}`] ?? 12)), new Moves('jury', 4), new Moves('his', -4), new Esteem('out', 'v2_mm_line', 14)], ends: `You find a door on page {mm_page}, and put {out.him} on it. {out.He} reads it over your shoulder, twice. "Which hand?" {out.he} says.` },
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
        send: { say: `Put it back in order, and tie the string.`, hint: [[(s) => (s as Play).g('jury') > 69, `It'd go the way that you've left it, with all of that in it, and somebody would be round.`], [(s) => (s as Play).g('his') < 40, `It'd go the way that you've left it. {captain.He}'d have to look for {captain.self} in it.`], [(s) => (s as Play).g('his') >= 75, `It'd go the way that you've left it. {captain.He}'d hardly know that you'd been there.`], `It'd go the way that you've left it.`], noise: 'shut', does: [new Ends((s) => verdict(s))] },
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
    truth: { word: 'The truth', good: true, words: `When you take out everything that you've marked, it comes to {mm_thin} pages. Every word of that is so, as far as you got. It takes as long to read as it takes the water to boil. It's a good clean piece of work, and there's nobody in it whom you'd cross the road to meet.`,
      does: [new Esteem('captain', 'v2_mm_truth', 8), new Name('honour', 5), rest] },
    black: { word: 'A black book', good: false, words: `{captain.He} rings you when {captain.he} has seen it. {captain.He} isn't angry. {captain.He} asks if you'd mind telling {captain.him} which of them {captain.he}'s allowed to remember. There'd been {mm_of} pages, and you could read what's left through a hole in a fence.`,
      does: [new Shame('captain', 'v2_mm_black', 12), new Slight('captain', 'v2_mm_black', 8), new Name('honour', -4), rest] },
    hand: { word: 'In your own hand', good: false, words: `It's all true now, and it's all in pencil, and it's all yours. {captain.He}'s delighted. {captain.He} has rung four people to say that you've written half of it for {captain.him}. "In {you.his} own hand," {captain.he} tells them.`,
      does: [new Bond('captain', 'v2_mm_hand2', 14), new Name('honour', 8), new Heat(5), rest] },
    guest: { word: 'One more line', good: true, words: `[out_:drove? It says "{out.name} drove," on a page of its own, because it was {captain} who typed it in and {captain.he} didn't know what else to put with it.|There's a door on page {mm_door}, and {out.name} is holding it.] {out.He} has been into the shop where they do the photocopies, and had it done eleven times.`,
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
    const { beat } = s.v, lost_ = ['lostpage', 'chair', 'chair2'].includes(beat), cur = s.x.cur === undefined ? undefined : Number(s.x.cur), over = !!s.v.end, order = String(s.x.order ?? '').split(',').filter(Boolean).map(Number);
    // a page as it lies there: what's typed on it, and whatever he has done to it since
    const sheet = (i: number) => { const typed = typedOn(s, i), how = String(s.x[`d${i}`] ?? ''); return { n: Number(s.x[`n${i}`]), typed, how, margin: String(s.x[`m${i}`] ?? ''), rung: s.x[`q${i}`] === 'yes' || s.x.rung === i, cuts: how === 'struck' || how === 'mine' ? cuts(s, i, typed, how) : [] }; };
    const lostly = { n: Number(s.x.of) - 6, typed: s.say(`I was with {lost.name} at the end. I had hold of {lost.his} hand. {lost.He} asked me what time it was, and I told {lost.him}.`), how: s.x.his_ === 'mine' ? 'mine' : s.x.his_ === 'struck' ? 'struck' : '', margin: s.x.his_ === 'mine' ? 'Nobody was.' : '', rung: s.seen('chair'), cuts: s.x.his_ === 'struck' ? [[0, 999]] : [], goose: s.x.heard === 'yes', alone: true };
    const on = lost_ ? 'lost' : ['page', 'rung', 'tired', 'sleepy'].includes(beat) ? 'page' : beat === 'index' ? 'index' : beat === 'write' ? 'last' : beat === 'dawn' ? 'dawn' : cur === undefined ? 'title' : 'done';
    return {
      at: s.at, on: over ? 'over' : on, of: Number(s.x.of), left: undone(s).length, pile: order.map(sheet), sheet: on === 'lost' ? lostly : cur === undefined ? undefined : sheet(cur), lost: s.x.his_ === undefined ? undefined : lostly,
      foot: beat === 'foot' ? ['see', 'spoon', 'stuck', 'floor'][s.v.dice % 4] : undefined, see: Number(s.x[`n${s.x.see ?? 0}`] ?? 0), ring: s.x.house_ === 'read' || s.x.ring === 'yes',
      photos: !s.has('photos') ? '' : s.x.photo_ === 'yes' ? 'car' : 'all', call: ['rung', 'chair', 'chair2', 'rings'].includes(beat) ? { id: s.n('captain') } : beat === 'tired' ? { id: s.n('captain'), worse: true } : beat === 'sleepy' ? { id: s.there('carer') ? s.n('carer') : s.n('captain'), worse: true } : undefined, dead: s.g('breath') < 15,
      door: beat === 'bell' || beat === 'bell2', house: beat === 'house' ? { id: s.n('house') } : undefined, wrote: over ? ({ there: s.say('{captain.He} got there at six.'), soup: s.say('{captain.He} died owing for fourteen soups.'), none: s.say('I knew {captain.him}, and none of this is true.'), more: 'To be continued.' } as Record<string, string>)[String(s.x.wrote)] ?? (s.v.end === 'shave' ? s.say('I was across the road. I was {mm_shave}. {out.name} was outside, with the engine running.') : s.v.end === 'guest' ? s.say('[out_:drove? {out.name} drove.|The door was held by {out.name}.]') : undefined) : undefined,
      index: on === 'index' ? { you: `${s.you.last}, ${s.you.first}`, list: list(s).sort((x, y) => entry(s, x).localeCompare(entry(s, y))).map((i) => { const at = openAt(s).indexOf(i); return { t: entry(s, i), done: s.x[`d${i}`] !== undefined, ...(at < 0 ? {} : { spot: `p${at}` }) }; }), lost: `${s.p('lost')!.last}, ${s.p('lost')!.first}`, barbers: woman(s) ? 'Hairdressers' : 'Barbers' } : undefined, title: s.say('{captain.name}'),
    };
  },
  sense: (s, open) => {
    // four sensible people: one who's careful, one who's honest, one who's kind, and one who wants to know
    const take = (...ks: string[]) => ks.find((k) => open.includes(k)) ?? open[open.length - 1], b = s.v.beat, how = Number(s.x.temper ?? 3), k = String(s.x.slant), jury = s.g('jury');
    if (b === 'index' || b === 'foot') return open.includes('lost') && read(s) >= 2 + how % 2 ? 'lost' : how !== 1 && read(s) >= 5 ? take('enough', 'go') : take('go', ...open.filter((q) => /^p\d/.test(q)), 'lost', 'enough');
    if (b === 'page' || b === 'rung' || b === 'tired' || b === 'sleepy') {
      if (how === 0) return ['named', 'money', 'there', 'hadit', 'credit'].includes(k) && s.g('his') > 42 ? take('date', 'struck') : 'left';
      if (how === 1) return ['hadit', 'there', 'money', 'line', 'credit'].includes(k) ? 'mine' : 'left';
      if (how === 2) return k === 'named' ? 'struck' : 'left';
      return k === 'hadit' ? 'mine' : jury > 60 && ['named', 'money', 'there'].includes(k) ? take('date', 'struck') : 'left';
    }
    if (b === 'dawn') return how === 1 && s.v.dice % 2 === 0 ? 'write' : 'send';
    if (b === 'lostpage') return how === 1 ? (s.v.dice % 3 === 0 ? 'nobody' : 'leave') : how === 3 ? take('photos', 'ask', 'leave') : take('ask', 'leave');
    if (b === 'chair' || b === 'chair2') return how === 3 ? (b === 'chair2' && s.v.dice % 3 === 0 ? 'keep' : take('story', 'put')) : how === 0 ? (s.v.dice % 3 === 0 ? 'cross' : 'keep') : s.v.dice % 3 === 0 ? 'put' : 'keep';
    if (b === 'bell') return how === 0 ? 'read' : how === 2 ? 'line' : 'what';
    if (b === 'bell2') return s.v.dice % 4 === 0 ? 'no' : s.v.dice % 4 === 1 ? 'tell' : 'drove';
    if (b === 'rings') return [take('lost', 'half'), 'half', 'good'][Math.floor(s.v.dice / 4) % 3];
    if (b === 'write') return take('there', s.v.dice % 3 ? 'soup' : 'more');
    return take('index', how === 1 ? 'help' : 'page', 'send');
  },
  // it says which of the four it would be, because they'd each do something else to it
  leave: 'Somebody [temper:0? careful|][temper:1? honest|][temper:2? kind|][temper:3? nosy|] goes through the rest of it for you: [temper:0? names and money crossed out, and the harmless lies left in|][temper:1? it\'s put right in the margin, and nothing\'s blacked out|][temper:2? anybody living crossed out, and the rest left alone|][temper:3? the telephone rung, and a line through whatever a jury would like|].',
  arranges: (c) => {
    const { w, rng } = c, x = (w.v2!.scenes ??= { open: [], told: {} }), you = me(w); if (x.past?.length || rng.chance(0.3)) return;
    const some = Object.values(w.people), house = some.filter((p) => p.houseId === you.houseId), used = new Set<number>();
    const past = rng.shuffle([...LIVED]).slice(0, 15).flatMap(([story, from, to, line]) => {
      const last = Math.min(to, yearOf(w.day) - 1), day = Math.round((rng.int(Math.max(from, last - 30), Math.max(from, last)) - 1920) * 365.25) + rng.int(20, 340); if (yearOf(day) > last || day >= w.day) return [];
      // it was his, if he was grown. If he wasn't, it was whoever had the house
      const was = (p: Person) => day - p.born > 21 * 365 && (p.died === undefined || p.died > day), hero = was(you) ? you : rng.shuffle(house.filter(was))[0]; if (!hero) return [];
      const near = rng.shuffle(some.filter((p) => p.houseId !== you.houseId && !used.has(p.id) && was(p))), cast = [near.find((p) => isAlive(p) && !p.inside), near.find((p) => p.cause === 'murder')].flatMap((p) => (p ? [p.id] : [])); cast.forEach((id) => used.add(id));
      const m = hero.sex === 'm'; return [{ story, day, ending: 'over', said: [], you: hero.id, line: line.replace(/\{you\}/g, nm(hero)).replace(/\{he\}/g, m ? 'he' : 'she').replace(/\{him\}/g, m ? 'him' : 'her'), cast: Object.fromEntries(cast.map((id, i) => [`p${i}`, id])) }];
    });
    x.past = past.slice(0, rng.int(4, 10)).sort((p, q) => p.day - q.day);
  },
  tune: 'hush', gives: ['his_', 'left_', 'out_', 'driver', 'heard', 'calls', 'house_', 'wrote', 'jury_', 'quip', ...slants.flatMap(([k]) => [`as_${k}`, `who_${k}`, `n_${k}`, `t_${k}`, `own_${k}`]), 'knew_named', 'knew_credit'],
  memories: {
    v2_mm_put: '{you} told {who} in {yr} where {you} had really been, and {who} said to put it in.', v2_mm_story: '{who} asked {you} in {yr} how the story came out. Nobody ever had.', v2_mm_kept: '{who} knows where {you} really was, since {yr}, and has never said.',
    v2_mm_read: '{who} read {you} a page about {you} in {yr}, and it was four men.', v2_mm_caught: '{who} read {you} a page in {yr} that wasn\'t there.', v2_mm_line: '{who} put {you} on a door in {yr}, on paper.', v2_mm_no: '{you} went to {who} in {yr} with an envelope, and it wasn\'t {your} book.',
    v2_mm_drove: '{who} wrote it down in {yr} that {you} drove.', v2_mm_ask: '{who} borrowed four photographs from {you} in {yr}.', v2_mm_page: '{who} found {you} the page in {yr}, at the kitchen table.', v2_mm_sat: '{who} read {you} the worst ones aloud in {yr}, until it got light.', v2_mm_hand: '{who} put a hand over something in {yr}, when {you} came down for a glass of water.',
    v2_mm_good: '{who} couldn\'t put it down, in {yr}, and said which bit.', v2_mm_six: '{who} wrote the last page for {you} in {yr}. It says that {you} got there.', v2_mm_soup: '{who} wrote {you} an ending in {yr}, and it had fourteen soups in it.', v2_mm_novel: '{who} read all of it in {yr}, and left it alone.',
    v2_mm_truth: '{who} went through {your} book in {yr}, and it was a good deal thinner when it came back.', v2_mm_black: '{who} went through {your} book in {yr}, and there wasn\'t much left that {you} could read.', v2_mm_hand2: '{who} wrote half of {your} book in {yr}, down the side, in pencil.', v2_mm_in: '{who} saw to it in {yr} that {you} got into the book.', v2_mm_burnt: '{who} put {your} life in a stove in {yr}. There was a copy.',
  },
});

/** For the Back Room and the check: somebody who has been through a few things, each as its own story tells it afterwards (`after`). */
const LIVED: readonly (readonly [string, number, number, string])[] = [
  ['v2_ship', 1922, 1932, '{you} had a bell put on the wreck side of the Narrows, with somebody else\'s name on it, so that nobody would have to ask what it was like.'], ['v2_supper', 1926, 1933, '{you} once sat down to a supper that ordered three coffees, and saw to it that there were seven.'],
  ['v2_soup', 1930, 1938, 'In the worst week of one bad winter nine hundred people stood in the avenue with their bowls and asked for {you}, and {you} went down and walked them home.'], ['v2_ledgers', 1933, 1941, 'A jury looked at a seven, and found that it was a one, and {you} went home.'],
  ['v2_stamps', 1942, 1944, 'There was a Sunday in the war when six streets had roast beef, all at once, and {you} could say how.'], ['v2_s_tram', 1922, 1955, 'Somebody was paid to shoot {you} on the last tram, and got off it working for {him}.'],
  ['v2_cameras', 1951, 1964, '{you} told the whole country that {he} was in cheese.'], ['v2_falls', 1956, 1957, '{you} walked through a state police road block at Alder Falls in a paper mask, and was given an apple.'],
  ['v2_lift', 1963, 1965, '{you} spent thirteen hours in a lift with the man who was looking for {him}, and he never found out.'], ['v2_rubbish', 1968, 1981, 'A mayor went up {you}\'s back stairs with a handkerchief on, and it was the handkerchief that did it.'],
  ['v2_empty', 1970, 1979, 'One winter there was somebody sitting on every staircase in nine streets of Northmoor, all night, and it was {you} who had asked them to.'], ['v2_flour', 1970, 1977, 'In the year of the flour {you} took a beetle to the Herald, and the commissioner of police went home on a bus.'],
  ['v2_dark', 1976, 1977, 'It took somebody four matches to light a candle, on the night that the lights went out, and {you} was there.'], ['v2_eight', 1983, 1997, 'There were eight of them at one table for ten months, and {you} knew by the spring what number six was knitting.'],
  ['v2_goodsuit', 1985, 1993, 'Nobody could make the boss stop waving at the cameras, until {you} thought of a way.'], ['v2_s_piano', 1925, 2010, '{you} once took a piano away from a child, and paid to have a rope brought and a window taken out to give it back.'],
  ['v2_s_cake', 1925, 2010, 'A funeral cake once came to {you}\'s party by mistake, and the one whose name was on it came and had the first slice.'], ['v2_s_dog', 1925, 2010, 'The police once stood eleven people against a wall to see which of them a dog would choose, and {you} had been to the butcher first.'],
  ['v2_s_tailor', 1925, 2010, '{you} was going to be shot one Saturday, and went paddling.'], ['v2_s_coat', 1925, 2010, 'Somebody was once told on the telephone that {you} was dead, and it was {you} who rang to say so.'],
  ['v2_s_lent', 1928, 2010, 'A judge once slept until noon in the boot of {you}\'s car, and the whole court was sent home.'], ['v2_s_santa', 1925, 2010, 'A child asked Santa for a father, one Christmas, and {you} had him home by the Eve, and wouldn\'t take anything for it.'],
  ['v2_s_window', 1925, 2010, 'For a month there was a picture of {you} in a shop window, and nobody would say why.'], ['v2_a_ear', 1951, 1959, 'For one season {you} knew who had dinner with whom, in every hotel on Isla Dorada.'],
  ['v2_mountains', 1924, 1930, '{you} told all the families that it was a wedding, and got them round one table in the mountains, and there\'s been a table ever since.'], ['v2_isle', 1958, 1958, '{you} told every family that had money on Isla Dorada to get it out by Christmas, and two of them did.'],
  ['v2_seating', 1925, 2010, '{you} gave a dinner for seven people who didn\'t speak to each other, and they sang until two, and somebody left a gun behind.'], ['v2_versions', 1925, 2010, '{you} knew that one of five people was talking, and said that {he}\'d sooner not know which.'],
  ['v2_a_faraway', 1961, 1963, '{you} once won a Thursday from a general, and two hundred people walked home.'], ['v2_a_airfield', 1981, 1989, '{you} once stopped an air force with an exercise book. It was the neat copy.'],
];
/** What a page says, without its marks. */
const typedOn = (s: Play, i: number): string => {
  const keep = { ...s.x }; turnTo(s, i); const t = s.say(SLANTS[kindOf(s, i)].typed[Number(s.x[`v${i}`])]).replace(/^"|"$/g, '');
  for (const k of Object.keys(s.x)) if (!(k in keep)) delete s.x[k]; Object.assign(s.x, keep); return t;
};

/** Which of the letters on it are under a black line: [from, to]. When he only writes in the margin, it's no more than whatever he corrects. */
function cuts(s: Play, i: number, typed: string, how: string): [number, number][] {
  const k = kindOf(s, i), after = String(s.x[`l${i}`]).length + 1, twist = after + String(s.x[`s${i}`]).length + 1, all = (re: RegExp): [number, number][] => [...typed.matchAll(re)].map((m) => [m.index, m.index + m[0].length]);
  const who = s.x[`w${i}`] === undefined ? undefined : s.person(Number(s.x[`w${i}`])), called = who ? all(new RegExp(`${nm(who)}|\\b${who.first}\\b`, 'g')) : [], live = who ? s.w.hoods[who.hood]?.name : undefined;
  if (k === 'money') return all(/\$[\d,]+/g); if (k === 'credit') return how === 'mine' ? called : [[6, typed.length]]; if (how === 'mine') return [];
  return k === 'hadit' ? called : k === 'named' ? [...called, ...(live ? all(new RegExp(live, 'g')) : [])] : [[k === 'there' ? after : twist, typed.length]];
}

/** What sort of book it is, by what he has done to it. The old man goes first, if he has said where he was. Then it's what's left of him. */
function verdict(s: Play): string {
  const mine = did(s, 'mine'), marks = did(s, 'struck') + mine;
  return s.x.his_ === 'put' ? 'shave' : s.g('his') < 40 ? 'black' : mine >= 4 || (mine >= 3 && s.g('jury') > 60) ? 'hand' : ['in', 'drove'].includes(String(s.x.out_)) && marks < 4 ? 'guest' : marks >= 3 ? 'truth' : 'novel';
}
/** Of the pages that he never got to, the one that he'd mind most is told him, and that's the last of these. */
const WORST = ['line', 'there', 'credit', 'saint', 'money', 'cried', 'hadit', 'named'];
/** Whatever he never got to stays as it was typed, and the story is told what became of each page. */
function rest(q: Stage) {
  const s = q as Play, late = undone(s), was = s.x.cur, first = late.sort((a, b) => WORST.indexOf(kindOf(s, b)) - WORST.indexOf(kindOf(s, a)))[0];
  for (const i of list(s)) {
    const k = kindOf(s, i); if (late.includes(i)) { s.add('jury', SLANTS[k].left.jury / 2); s.x[`as_${k}`] = 'left'; }
    s.x[`n_${k}`] = s.x[`n${i}`]; s.x[`t_${k}`] = s.x[`l${i}`]; s.x[`own_${k}`] = s.x[`o${i}`]; if (s.x[`w${i}`] !== undefined) s.x[`who_${k}`] = s.x[`w${i}`];
  }
  if (first !== undefined) { turnTo(s, first); s.mark(`You never got as far as page ${s.x[`n${first}`]}, the one about ${s.x[`b${first}`]}. ${SLANTS[kindOf(s, first)].unread}`); if (was !== undefined) turnTo(s, Number(was)); }
  const said = list(s).find((i) => kindOf(s, i) === 'line'); if (said !== undefined) s.x.quip = s.x[`v${said}`] === 0 ? 'I only came for my hat.' : 'Don\'t get up. I counted you from the street.';
  s.x.left_ = s.g('his') >= 75 ? 'most' : s.g('his') < 40 ? 'little' : 'some'; s.x.jury_ = s.g('jury') >= 70 ? 'red' : 'no'; if (s.x.jury_ === 'red') s.mark(`If anybody ever reads it aloud in a courtroom, they won't need long.`);
  if (s.x.left_ === 'most' && s.v.end !== 'burnt') s.mark(`{captain.He} says that there are nine other pages. {captain.He} hasn't said who has seen them, and it's nobody.`);
  if (s.x.his_ === 'kept') s.mark(`You know where {captain.name} was at six o'clock, in {lost_year}, and {lost.first}'s people don't.`);
  if (s.x.out_ === 'read') s.mark(`{out.name} is telling people about a wet night and a locked gate. It isn't in there.`); if (s.x.out_ === 'no' && s.x.his_ !== 'put') s.mark(`{out.name} isn't in it.`);
  const cap = s.p('captain'); if (cap && isAlive(cap) && Number(s.x.calls) >= 3) { cap.health = Math.max(5, cap.health - 12); s.mark(`{captain.He} was on the telephone for half the night, and {captain.he} hasn't the breath for it.`); }
  if (s.x.as_credit === 'left') { const who = s.w.people[Number(s.x.who_credit ?? -1)]; if (who && isAlive(who)) remember(s.w, who.id, s.you.id, { kind: 'esteem', act: 'v2_mm_line', w: 4 }); }
}
