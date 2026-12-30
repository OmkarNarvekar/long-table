// The cameras. Ten questions in front of the Senate, and one more that's folded up in the Senator's breast pocket. He's the witness, so it's a
// trial the wrong way round: he makes the statements, and they've got the exhibits. Four things hold it together, and each can be seen:
//  - the Senator puts his pencil down before he asks when he has the answer already, and picks it up when he hasn't. A lie is safe in the second
//    case and comes back after lunch in the first (`lie`)
//  - `ohio` is how much of the country has stopped to look, and it's one kitchen. It drifts off by itself with every question. Whoever is ironing in it is a real person (`wife`), and writes to
//    him in the last chapter of the story. If they're still watching at ten to four, the Senator has to ask about his mother
//  - somebody drew the chart for the Senate, and left himself off it: `them`, and `drew` is whoever runs them. The typed sheet in the folder is
//    theirs as well
//  - there's a sentence that he's allowed to say instead, and it gets shorter (`n40` is how often)
import '../../../cards/family/card';
import { Bond, Dread, Esteem, Heat, Marker, Name, OutfitHeat, Slight, Wound } from '../../../cards/results';
import type { Stage } from '../../../cards/stage';
import { atOdds, Close, outranks, RING } from '../../../directors/close';
import { Later, NotePart, OutfitPart, PersonPart, PlacePart, SumPart } from '../../../directors/parts';
import type { Cast } from '../../../director';
import { liveOutfits } from '../../../family';
import { casesAgainst, openCase } from '../../../law';
import { bookWords, favoursOwedTo, grantFavour } from '../../../favours';
import { chron, P } from '../../../world';
import { era, free, isAlive, list, me, mine, yearOf, type Ctx, type Person, type World } from '../../kit';
import { arrival, DeadPart } from '../../scenes/cast';
import { lived, metIn, pastOf, tellings } from '../../scenes/kit';
import { unlike } from './woods';
import { Ends, Keeps, Logs, Moves, Passes, Tally, To, Vigil, type Play, type VigilAnswer } from '../kit';

/** What somebody owes him, if anything. */
export const owed = (w: World, p: Person | undefined) => (p ? favoursOwedTo(w, me(w).houseId).find((f) => f.creditor === me(w).id && f.debtor === p.id) : undefined);
const killing = (w: World, id: unknown) => (w.killings ?? []).find((k) => k.victim === Number(id ?? -1));
const bornIn = (p: Person) => yearOf(p.born);
/** How old he was that day. */
const then = (w: World, day: number) => Math.floor((day - me(w).born) / 365.25);
/** What has been written about him in the papers, a sentence of each, and his own stories before anything else. */
function clippings(w: World): string[] {
  const you = me(w), name = `${you.first} `, last = you.last;
  const own = tellings(w, 'v2_cameras').map((t) => t.line.split(/(?<=[a-z]{2}\.) /)[0]).reverse();
  const paper = w.chronicle.filter((x) => x.public && x.people.includes(you.id) && x.text.startsWith(name) && x.text.slice(0, 60).includes(last)).sort((a, b) => b.weight - a.weight || b.day - a.day).map((x) => `${yearOf(x.day)}: ${x.text.split(/(?<=[a-z]{2}\.) /)[0]}`);
  return [...own, ...paper].filter((t) => t.length < 190);
}
/** The register, for somebody whom nobody has written about yet. */
const register = (w: World) => { const p = me(w), pa = P(w, p.father), ma = P(w, p.mother); return `${bornIn(p)}: ${p.first} ${p.last} born${pa ? `, to ${pa.first} ${pa.last}` : ma ? `, to ${ma.first} ${ma.last}` : ''}, ${p.sex === 'm' ? 'a boy' : 'a girl'}, seven pounds.`; };
const outfitName = (w: World, id: unknown) => w.outfits[Number(id)]?.name ?? 'nobody';
/** Everybody on the chart: everybody who counts, without the ones who drew it, and his own at the end. */
export const charted = (w: World, them: unknown) => { const o = mine(w), size = (id: number) => Object.values(w.people).filter((p) => p.outfitId === id && isAlive(p)).length; return [...liveOutfits(w).filter((q) => q.id !== Number(them) && q.id !== o?.id && isAlive(P(w, q.boss))).sort((a, b) => size(b.id) - size(a.id)).slice(0, 7).map((q) => q.id), ...(o ? [o.id] : [])]; };

// ---------------------------------------------------------------- the sentence

const TIMES = [1, 4, 8, 12, 17, 22, 27, 32, 36, 39];
const SAID = ['I respectfully decline to answer, on the ground that it might tend to incriminate me.', 'I respectfully decline, on the same ground.', 'I decline. Same ground.', 'Same ground, Senator.', 'Same.', 'Ground.'];
const WHEN_SAID = [
  'You say all of it, and get it right. It takes eleven seconds. {senator.last} makes a little stroke in the margin of {senator.his} blotter.',
  '{senator.He} asks it three ways, and you say it three times. That makes four.',
  'That makes eight. There\'s a row of strokes on {senator.last}\'s blotter, and a man from the district attorney\'s has moved up to read them.',
  'That makes twelve. Somebody in the front row says it with you, under their breath, and is looked at.',
  'That makes seventeen. The typist had it down before you opened your mouth.',
  'Twenty-two. In the bars they\'ve begun to shout it.',
  'You nod. "Let the record show that the witness nodded," says {senator.last}. Twenty-seven.',
  '"The witness respectfully declines," says {senator.last}, for you, to save time. "Thank you," you say. Thirty-two.',
  'You only look at {senator.him}, and {senator.he} nods. Thirty-six.',
  'Neither of you says anything. The typist types it. Thirty-nine.',
];
/** What's said of it while he still hasn't. */
const UNSAID = ['You haven\'t used it yet. It\'s still in the box.', 'It\'s on a card in your pocket, in capitals.', 'The typist would be glad of it. She knows it by heart.', 'It\'s what everybody else has said, and they\'ve all gone home.', 'It isn\'t much to look at, on television.'];
const count = (s: Stage) => (s.n('n40') ? TIMES[Math.min(TIMES.length, s.n('n40')) - 1] : 0);
/** The sentence, as he'd say it this time. First it bores them, and then it's what they stay in for. */
const fifth = (s: Play): VigilAnswer => {
  const i = Math.min(s.n('n40'), TIMES.length - 1);
  return { say: i < SAID.length ? `"${SAID[i]}"` : i === 6 ? 'Nod.' : i === 7 ? 'Let {senator.last} say it for you.' : 'Look at {senator.him}.',
    hint: [i || s.at < 1 ? 'You\'re allowed to. People at home may wonder why you needed to.' : UNSAID[Math.min(s.at, 11) % UNSAID.length], 'It gets you past this one. Somebody\'s counting how often.', 'Honest people don\'t say it three times. That\'s what they think at home.', 'There can\'t be many people left who are listening to it.', 'It\'s started to be what you\'re known for.', 'They\'ve begun to look forward to it.', 'You don\'t have to say it any more.', 'It saves your throat.', 'You both know how it goes.', 'You both know how it goes.'][i],
    noise: 'ask', does: [(q) => { q.x.n40 = i + 1; }, new Moves('ohio', i < 4 ? -4 : 13), new Passes()], ends: WHEN_SAID[i] };
};
/** A lie that they've got the answer to. It's written down, and it comes back. */
const lies = (what: string, line: string, part?: string) => [(s: Stage) => { s.x[`lie_${what}`] = 'yes'; s.x.lies = s.n('lies') + 1; (s as Play).note(line, part ? s.p(part)?.id : undefined); }];
const joke = (s: Stage) => { s.x.jokes = s.n('jokes') + 1; };
/** With somebody beside him who knows what pencils are for. */
const lean = (to: string, told: string): Record<string, VigilAnswer> => ({ lean: { say: 'Lean over to {lawyer.first}.', hint: { cheese: 'The country would see a hand over a microphone. It has seen a lot of those.', folder: 'He has read more of these than you have.', suit: 'He pays more than that for his own.', dead: 'He\'s been watching the Senator\'s hands.', pal: 'He\'s polishing his glasses, which he does when he\'s worried.', chart: 'He charges by the word, and it might only take two.' }[to], once: true, if: 'ready:lawyer', noise: 'page', does: [new Moves('ohio', -6), (s) => (s as Play).note('When {senator.last} puts {senator.his} pencil down before {senator.he} asks, {senator.he} has the answer already.', s.p('senator')?.id), new To(to)], ends: told } });
/** He has leaned over to his lawyer, or asked something, and it's the same question that he has come back to. */
const again = (beat: string) => (s: Stage) => (s as Play).times(beat) > 1;
const ORDER = ['oath', 'cheese', 'folder', 'suit', 'dead', 'pal', 'lunch', 'back', 'old', 'chart', 'say', 'last'];
const VIEW: Record<string, string> = { pal: 'bar', owner: 'bar', lunch: 'room', stairs: 'stairs', ring: 'bar', old: 'chair', chart: 'chart', who: 'chart', lasthere: 'gallery', lasthome: 'kitchen' };
const DOWN = ['cheese', 'folder', 'suit', 'pal', 'back'];
const lied = (s: Stage) => s.n('lies') > 0;
const where = (s: Stage) => (s.x.mumat === 'here' ? 'lasthere' : s.x.mumat === 'home' ? 'lasthome' : 'lastgone');
const mood = (s: Play) => (s.g('pencils') <= 20 ? 'angry' as const : s.g('pencils') <= 60 ? 'wary' as const : 'calm' as const);

/** What all those refusals come to, when the lamps are off. Once or twice is a man's right. After that it's read as guilt, at home and downtown. */
const reckoned = (s: Stage) => {
  const n = Math.min(s.n('n40'), 8), q = s as Play;
  if (n < 3) return;
  new Heat(2 * n).run(s);
  if (n < 4) return;
  if (s.there('mum')) { new Slight('mum', 'v2_cam_guilt', n + 2).run(s); q.mark('{mum.first} counted them. {mum.He} says that people with nothing to hide don\'t talk like that, and asks what you\'ve done.'); }
  else if (s.there('pal')) { new Slight('pal', 'v2_cam_guilt', n + 2).run(s); q.mark('{pal.first} counted them, and has been asking people what it is that you did.'); }
  const o = mine(s.w);
  if (n >= 6 && o && s.rng.chance(0.5) && casesAgainst(s.w, o.id).length < 3) { openCase(s.c, 'federal', o, 'all the things that you would not answer'); q.mark('A prosecutor has had the strokes from the blotter, and opened a file.'); }
};

export const HEARING = new Vigil('cameras', {
  name: 'The cameras', about: 'Ten questions in front of the Senate, on television, and one more that\'s folded in the Senator\'s pocket.',
  cast: {
    pal: new Close([RING.friends, RING.men, RING.mates, RING.siblings, RING.cousins], { age: [18, 80], never: [outranks, atOdds] }),
    oldman: new PersonPart({ age: [50, 90], also: (p, { w }) => p.houseId !== me(w).houseId && (p.outfitId === null || p.outfitId !== me(w).outfitId || !!owed(w, p)), better: (p, { w }) => (owed(w, p) ? 4000 : w.day - p.born > 62 * 365 ? 3 : 1) }),
    them: new OutfitPart({ also: (o, { w }) => o.id !== me(w).outfitId && !o.small && free(w, P(w, o.boss)) && !P(w, o.boss)!.turned, better: (o, { w }) => 1 + (w.killings ?? []).filter((k) => k.killerOutfit === o.id).length }),
    drew: new PersonPart({ age: [16, 99], also: (p, { w }, so) => w.outfits[Number(so.them)]?.boss === p.id }),
  },
  later: {
    senator: new Later(), dairy: new Later(), marshal: new Later(), driver: new Later(), wife: new Later(),
    lawyer: new PersonPart({ roles: ['lawyer'], optional: true }),
    mum: new Close([RING.parents, RING.grandparents, RING.mate, RING.uncles, RING.matesParents, RING.siblings], { sex: 'f', age: [24, 120], optional: true, never: [] }),
    kin: new Close([RING.siblings, RING.children, RING.mate, RING.nephews, RING.cousins], { to: 'oldman', optional: true, never: [] }),
    elder: new PersonPart({ optional: true, age: [20, 99], also: (p, { w }, so) => { const o = mine(w); return o && o.boss !== me(w).id ? o.boss === p.id : p.rank === 'boss' && p.outfitId !== Number(so.them) && p.id !== me(w).id; } }),
    dead: new DeadPart((p, { w }) => { const k = killing(w, p.id); return !!k?.place && k.day > w.day - 25 * 365 && k.day < w.day - 60 && w.day - p.born > 18 * 365 && k.day > me(w).born + 12 * 365; }, { optional: true, better: (p, { w }) => { const k = killing(w, p.id)!; return k.killer === me(w).id ? 90 : k.said === me(w).id ? 60 : p.houseId === me(w).houseId ? 40 : k.killerOutfit !== null && k.killerOutfit === me(w).outfitId ? 14 : p.hood === me(w).hood ? 3 : 0.3; } }),
    killer: new PersonPart({ optional: true, also: (p, { w }, so) => killing(w, so.dead)?.killer === p.id && p.houseId !== me(w).houseId && (p.outfitId === null || p.outfitId !== me(w).outfitId) }),
    fallen: new DeadPart((p, { w }, so) => { const k = killing(w, p.id); return !!k && k.killerOutfit === Number(so.them) && k.killer !== me(w).id && k.said !== me(w).id && p.id !== Number(so.dead ?? -1) && then(w, k.day) > 1; }, { optional: true, better: (p, { w }) => { const n = then(w, killing(w, p.id)!.day); return n >= 5 && n <= 12 ? 200 : 1; } }),
    bar: new PlacePart({ also: (v) => /bar|club|tavern|saloon|cafe|grill|lunch|restaurant|pool/i.test(`${v.kind} ${v.name}`), better: (v, { w }) => (v.owner !== undefined && v.owner === me(w).outfitId ? 30 : v.hood === me(w).hood ? 8 : 0.1), optional: true }),
    deed: new NotePart(({ w }, so) => { const p = P(w, Number(so.oldman)), f = owed(w, p); return f ? bookWords(f.what, p) : ''; }),
    owes: new NotePart(({ w }, so) => (owed(w, P(w, Number(so.oldman))) ? 'yes' : 'no')),
    oldyr: new NotePart(({ w }, so) => yearOf(owed(w, P(w, Number(so.oldman)))?.day ?? w.day)),
    deadyr: new NotePart(({ w }, so) => yearOf(killing(w, so.dead)?.day ?? w.day)), deadage: new NotePart(({ w }, so) => { const p = P(w, Number(so.dead ?? -1)); return p ? Math.floor((p.died! - p.born) / 365.25) : 0; }),
    place: new NotePart(({ w }, so) => killing(w, so.dead)?.place ?? 'in the street'), again: new NotePart(({ w }, so) => (yearOf(w.day) - yearOf(killing(w, so.dead)?.day ?? w.day) > 1 ? 'yes' : 'no')), years: new NotePart(({ w }, so) => Math.max(1, yearOf(w.day) - yearOf(killing(w, so.dead)?.day ?? w.day))),
    closer: new NotePart(({ w }, so) => { const p = P(w, Number(so.dead ?? -1)), k = killing(w, so.dead); return !p ? 'no' : k?.killer === me(w).id ? 'me' : p.houseId === me(w).houseId ? 'ours' : 'no'; }),
    fallyr: new NotePart(({ w }, so) => yearOf(killing(w, so.fallen)?.day ?? w.day)), aged: new NotePart(({ w }, so) => (so.fallen === undefined ? 99 : then(w, killing(w, so.fallen)!.day))),
    small: new NotePart(({ w }, so) => (so.fallen !== undefined && then(w, killing(w, so.fallen)!.day) <= 13 ? 'yes' : 'no')),
    one_: new NotePart(({ w }) => register(w)), two_: new NotePart(({ w }) => clippings(w)[0] ?? `${yearOf(w.day) - 1}: ${me(w).first} ${me(w).last} seen in conversation with ${P(w, mine(w)?.boss)?.id !== me(w).id && isAlive(P(w, mine(w)?.boss)) ? `${P(w, mine(w)?.boss)!.first} ${P(w, mine(w)?.boss)!.last}` : 'a number of persons'}, outside a church.`),
    chart: new NotePart(({ w }, so) => list(charted(w, so.them).slice(0, 5).map((id) => outfitName(w, id)))),
    wage: new SumPart(({ w }) => era(w, 1450)), price: new SumPart(({ w }) => era(w, 85)),
    // asked for on the day, because the Senator only comes into it then
    knew: new NotePart(({ w }, so) => (so.senator !== undefined && metIn(w, 'v2_cleanman', 'young') === Number(so.senator) ? 'yes' : 'no')),
    mydeed: new NotePart(({ w }, so) => (owed(w, P(w, Number(so.oldman)))?.what ?? '').replace(/\bhis\b/g, 'my').replace(/\bhim\b/g, 'me')),
    older: new NotePart(({ w }, so) => ((P(w, Number(so.oldman))?.born ?? 0) + 14 * 365 < me(w).born ? 'yes' : 'no')),
    green: new NotePart(({ w }) => (w.day - me(w).born < 30 * 365.25 && !(mine(w)?.boss === me(w).id) ? 'yes' : 'no')),
  },
  title: `The cameras`,
  where: [[(s) => (s as Play).at === 6, `One o'clock, and there's an hour for lunch`], [(s) => (s as Play).at === 11, `Ten to four`], [(s) => ![6, 11].includes((s as Play).at), `Question {now} of ten, and it's hot`]],
  clock: ['1', '2', '3', '4', '5', '6', 'Lunch', '7', '8', '9', '10', 'Ten to four'], clockTip: 'Ten questions, with an hour for lunch in the middle. The lamp is on until four.',
  gauges: {
    ohio: { label: 'Ohio', tip: 'Somewhere in Ohio there\'s a woman with a basket of ironing and a set on the shelf. When she stops, the whole country has stopped. She drifts back to the shirts by herself, a little with every question. If she turns over, the red lamp goes out.', start: (s) => (s.x.ready === 'suit' ? 58 : s.x.ready === 'lawyer' ? 44 : 50), words: [[14, 'reaching for the dial'], [32, 'ironing'], [56, 'iron down'], [80, 'called him in'], [100, 'neighbours in']], red: ['above', 101] },
    pencils: { label: 'Pencils', tip: 'There were five of them this morning, sharpened. One goes whenever the Senator has been crossed. When they\'ve all gone so has the Senator\'s temper, and there\'s a marshal at the door.', start: 100, words: [[0, 'none left'], [20, 'the last one'], [40, 'two left'], [60, 'three left'], [80, 'four left'], [100, 'all five']], red: ['below', 35] },
  },
  things: {
    lawyer: { label: 'Somebody to whisper to', tip: 'In the next chair, and paid by the word.' },
    books: { label: 'A box of receipts', tip: 'All the tax, back to the war, and paid. It can be put on a table once.' },
    suit: { label: 'The good suit', tip: 'You came by yourself. There\'s nobody to whisper to, and you can ask them things.' },
  },
  sets: (s) => {
    const { x, c, w } = s;
    // by itself, without the story, somebody has to have settled what she's been told, and once in a while there isn't anybody
    if (x.mumat === undefined) { if (s.rng.chance(0.2)) delete x.mum; else if (s.rng.chance(0.35)) { x.mumat = 'here'; x.told = 'yes'; } }
    x.ready ??= s.rng.pick(['lawyer', 'books', 'suit']); x.way ??= s.rng.pick(['carried', 'street', 'coffee', 'left']); x.lies = 0; x.jokes = 0; x.n40 = 0; x.picks = 0;
    comeFrom(c, x);
    if (x.ready === 'lawyer') x.lawyer ??= unlike(c, arrival(c, { role: 'lawyer', ages: [40, 62], sex: 'm' }), x);
    if (!s.there('mum')) x.mumat = 'none'; else x.mumat ??= s.rng.pick(['here', 'home']);
    x.old ??= x.owes === 'yes' ? s.rng.pick(['parcel', 'sister', 'nothing', 'thanks']) : s.rng.pick(['sister', 'nothing', 'fair']); if (x.old === 'sister' && !s.there('kin')) x.old = 'nothing';
    x.typed = x.small === 'yes' ? 3 : s.rng.pick([2, 3]); s.gets(String(x.ready)); void w;
  },
  first: 'oath',
  // nobody looks at anything for ever, and at one o'clock they've got lunch to get
  hour: (s) => { s.add('ohio', s.at === 7 ? -10 : -5); },
  hub: (s) => { const b = ORDER[s.at]; return b === 'back' ? (lied(s) ? 'back' : 'owner') : b === 'say' ? (s.x.deal === 'yes' ? 'top' : 'say') : b === 'last' ? where(s) : b; },
  done: (s) => (s.g('pencils') <= 0 ? 'contempt' : s.g('ohio') <= 0 ? 'quiet' : s.n('jokes') >= 4 && s.g('ohio') >= 72 ? 'laugh' : s.at === 11 && s.g('ohio') <= 30 ? 'quiet' : undefined),
  beats: {
    oath: {
      words: `There are four lamps on stands, and it's as hot as a bakery. There's a machine with a red light on it, and a man in shirtsleeves who only ever looks at you through that. In front of you are nine microphones, and behind them are five Senators with their names on cards.\n\nThe one in the middle is {senator.name}. [knew:yes? You knew {senator.him} when {senator.he} had one suit. |]{senator.He} has five new pencils in a row, and a sheet of paper folded small in {senator.his} breast pocket. {senator.He} touches the pocket, and picks up the first of the pencils.`,
      says: { who: 'senator', t: `State your name, and tell the country what you do for a living.` }, who: 'senator', mood: 'calm', noise: 'gavel',
      answers: (s) => ({
        business: { say: `"I'm in business."`, hint: `Everybody has said that since Monday.`, does: [new Moves('ohio', 3), new Keeps('trade', 'in business'), new Passes()], ends: `"What business?" "It comes and goes," you say. {senator.He} writes that down.` },
        cheese: { say: `"Cheese, just lately."`, if: '!way:left', hint: `It'd wake them up. You'd have said it before you'd been asked.`, does: [new Moves('ohio', 11), new Keeps('trade', 'in cheese'), joke, new Passes()], ends: `Somebody laughs. At the end of the bench an old Senator who'd been asleep opens one eye.` },
        people: { say: `"I look after people."`, hint: `It's nearly true. {senator.He}'d want to know from what.`, does: [new Moves('ohio', 7), new Keeps('trade', 'looking after people'), new Passes()], ends: `"After what?" says {senator.last}. You say that it depends on the week. The typist looks up, and then she types it.` },
        ask: { say: `"What do you do, Senator?"`, needs: 'suit', hint: `Nobody can have asked {senator.him} since the election. There are only five pencils.`, does: [new Moves('ohio', 14), new Moves('pencils', -20), joke, new Keeps('trade', 'asking the questions'), new Passes()], noise: 'crowd', ends: `It's the first time that anybody has laughed in here since Monday. {senator.last} looks at {senator.his} pencil, and it's in two pieces.` },
        fifth: fifth(s),
      }),
    },
    cheese: {
      words: [[again('cheese'), `{dairy.last} is still leaning into his microphone. "My sixty wheels," he says. The thing under the cloth hasn't moved, and neither has the front row.`], `At the far end there's an old Senator from a dairy state, {dairy.name}, who leans into his microphone. On the table under him there's something round with a cloth over it, and the front row has moved its chairs back.\n\n"It was a good truck," he says. "There was a man called {driver.name} driving it, eleven years with one firm, and they've let him go. Where are my sixty wheels? And who had the other thirty?"\n\n{senator.last} puts {senator.his} pencil down, and brings the gavel down on the second question like somebody with a wasp. "The witness will answer the first."`],
      who: 'dairy', mood: 'respect', noise: 'gavel',
      answers: (s) => ({
        ate: { say: `"We ate it, Senator. It was very good."`, if: '!way:left', hint: `He'd like to hear that. The others would like to have it in writing.`, does: [new Moves('ohio', 12), new Heat(3), joke, new Passes()], ends: `"It's the grass," says {dairy.last}. He looks at the cloth, and then he looks at you as one looks at a customer. "Was it a bit salt?"` },
        mine: { say: `"I never touched it."`, if: 'way:left', hint: `It's true. It may be the truest thing that you say all day, and the next question would be who did.`, does: [new Moves('ohio', 4), new Keeps('clean', 'yes'), new Passes()], ends: `Nobody believes you. You can hear them not doing it. {senator.last} has a photograph under {senator.his} hand, and {senator.he} looks quite sorry for you.` },
        marshal: { say: `"Your marshal had some."`, hint: `He's on the door. He had three pieces, and he took one home.`, noise: 'crowd', does: [new Moves('ohio', 18), new Moves('pencils', -20), joke, new Slight('marshal', 'v2_cam_marshal', 6), new Passes()], ends: `The whole room turns round. {marshal.name} is by the door with his hands behind him, looking straight in front. A crumb falls off him. "It was a bit salt," he says.` },
        what: { say: `"What cheese?"`, hint: `There's something round under a cloth, and nobody up there has picked up a pencil.`, does: [...lies('cheese', 'You\'ve sworn that you don\'t know about any cheese. There\'s something round under a cloth.', 'dairy'), new Moves('ohio', 5), new Passes()], ends: `The old man looks at you, and he looks at the cloth. "What cheese," he says.` },
        milk: { say: `"It begins with the milk, Senator."`, hint: `Leave nothing out. He'd love it. A lot of other people would put the kettle on.`, does: [new Moves('ohio', -20), new Moves('pencils', -10), new Esteem('dairy', 'v2_cam_milk', 8), new Passes()], ends: `You do the milk, and the rennet, and the turning. {dairy.last} nods all the way through with his eyes shut, and puts you right once, about salt. By the time that you get to the rind there are two empty chairs in the second row.` },
        ...lean('cheese', `{lawyer.first} doesn't move his lips. "{senator.He} has put {senator.his} pencil down," he says. "{senator.He} only does that when {senator.he} knows. And I can smell what's under there from here."`),
        fifth: fifth(s),
      }),
    },
    folder: {
      words: [[(s) => s.x.typed === 2 && s.x.fallen !== undefined, `{senator.last} opens a folder with your name on it. It's thicker than you'd have thought. {senator.He} puts {senator.his} pencil down, and reads you three sheets out of it. Two are yellow, and one has been typed.\n\nOne. "{one_}"\n\nTwo. "{fallyr}: {fallen.name} shot dead, by {you.name}."\n\nThree. "{two_}"`], [(s) => s.x.typed === 3 && s.x.fallen !== undefined, `{senator.last} opens a folder with your name on it. It's thicker than you'd have thought. {senator.He} puts {senator.his} pencil down, and reads you three sheets out of it. Two are yellow, and one has been typed.\n\nOne. "{one_}"\n\nTwo. "{two_}"\n\nThree. "{fallyr}: {fallen.name} shot dead, by {you.name}."`], ['!fallen', `{senator.last} opens a folder with your name on it, puts {senator.his} pencil down, and reads you two sheets out of it.\n\nOne. "{one_}"\n\nTwo. "{two_}"`]],
      says: { who: 'senator', t: `Is that you?` }, who: 'senator', mood, noise: 'page',
      answers: (s) => {
        const right = `[small:yes? "What makes you so sure?" says {senator.last}. "I was {aged}," you say. {senator.He} does the sum in the margin. {senator.He} does it again. In the front row a man from a newspaper has got up to find a telephone.|"What makes you so sure?" says {senator.last}. "Read me who typed it," you say. {senator.He} turns the sheet over, and there's nothing on the back. {senator.He} looks along the bench at a young man with a briefcase, who's looking at his shoes.]`;
        const wrong = (n: number) => (n === 1 ? `{senator.He} holds it up. It's from the register of births, with a stamp on it. "It's a common name," you say. "On the same day?" says {senator.last}.` : `{senator.He} holds it up. It's out of a newspaper, and it's yellow, and nothing on it was typed by anybody here. "I don't remember that," you say. "They did," says {senator.last}.`);
        const pick = (n: number, say: string): VigilAnswer => ({ say, hint: ['', 'It\'d be a strange thing to be wrong about.', 'They\'re sworn to have come from somewhere.', 'You\'d know. It\'s your life.'][n], blind: true, noise: 'flash', goes: [
          { when: (q) => q.x.typed === n, does: [new Moves('ohio', 16), new Moves('pencils', -20), new Keeps('saw', 'yes'), (q) => (q as Play).note('Somebody typed that you\'d shot {fallen.name}. It was {them}\'s work, and half of New Harrow knows it. Somebody wants it to have been you.', q.p('fallen')?.id), new Passes()], ends: right },
          { does: [new Moves('ohio', 4), new Moves('pencils', 10), (q) => { q.x.lies = q.n('lies') + 1; q.x.lie_paper = 'yes'; }, new Passes()], ends: wrong(n) } ] });
        return {
          all: { say: s.there('fallen') ? `"All three of them are."` : `"Both of them are."`, hint: `{senator.He}'d have it in your own voice.`, goes: [
            { when: ['small:yes', 'fallen'], does: [new Moves('ohio', 10), new Keeps('saw', 'yes'), (q) => (q as Play).note('Somebody typed that you\'d shot {fallen.name}, when you were {aged}. It was {them}\'s work.', q.p('fallen')?.id), new Passes()], ends: `{senator.last} does a sum in the margin, and looks at you, and does it again. "You'd have been {aged}," {senator.he} says. "I was big for it," you say.` },
            { when: 'fallen', does: [new Moves('ohio', 9), new Heat(8), new Name('menace', 3), new Passes()], ends: `It has gone very quiet. You go back over them. One of those was {fallen.name}, and you never met {fallen.him}. The typist has got it down by now.` },
            { does: [new Moves('ohio', 3), new Passes()], ends: `"Seven pounds," says {senator.last}. "It says here."` } ] },
          ...(s.there('fallen') ? { one: pick(1, `"The first one isn't me."`), two: pick(2, `"The second one isn't me."`), three: pick(3, `"The third one isn't me."`) } : {}),
          ...lean('folder', `"Two out of a newspaper," says {lawyer.first} behind his hand, "and one off a typewriter. I'd want to know whose."`), fifth: fifth(s),
        };
      },
    },
    suit: {
      words: [[again('suit'), `The tailor's bill is still on the bench, with the pencil beside it. {senator.last} is still looking at your cuffs.`], `"You've told the Treasury that you made {wage} last year," says {senator.last}. {senator.He} lays {senator.his} pencil down beside a long thin bill with a tailor's name at the top of it. {senator.He} looks at your collar, and your cuffs, and what there is in between.`],
      says: { who: 'senator', t: `What did you pay for what you've got on?` }, who: 'senator', mood,
      answers: (s) => ({
        price: { say: `"{price}. It's a good one."`, hint: `It's on the bill. {senator.He}'s only waiting to see if you'll say it.`, does: [new Moves('ohio', 6), new Heat(2), new Passes()], ends: `{senator.He} turns the bill over. That was what it was for, and now {senator.he} hasn't got a use for it. "It hangs well," says {dairy.last}, from the end.` },
        gift: { say: `"It was a present."`, hint: `You'd have to remember who from.`, does: [...lies('suit', 'You\'ve sworn that your suit was a present. There\'s a bill on the bench, face up.', 'senator'), new Moves('ohio', 2), new Passes()], ends: `"From somebody who's fond of you," says {senator.last}, and squares the bill up with the edge of the blotter.` },
        yours: { say: `"What did you pay for yours?"`, needs: 'suit', hint: `There's a thread in {senator.his} sleeve. It's new.`, noise: 'crowd', does: [new Moves('ohio', 16), new Moves('pencils', -20), joke, new Passes()], ends: `{senator.He} had it made for this. There's still a thread in the sleeve, and the machine has gone in to have a look at it. {senator.last} tells you. {senator.He} has to: it's on television. It was more than yours.` },
        books: { say: `Put the box on the table.`, needs: 'books', hint: `You'd only get to do it once.`, noise: 'slam', does: [new Moves('ohio', 15), new Moves('pencils', -20), (q) => { (q as Play).uses('books'); q.x.shown = 'yes'; }, new Name('honour', 3), new Passes()], ends: `It's a shoe box. Five Senators go through it, looking for something wrong. "They're in order," says {senator.last} in the end, like somebody who's found a pearl in the soup and broken a tooth on it.` },
        read: { say: `Read them out. All of them.`, needs: 'books', hint: `Back to the war. You'd begin with the coal.`, does: [new Moves('ohio', -26), new Moves('pencils', -10), (q) => { (q as Play).uses('books'); q.x.shown = 'yes'; }, new Passes()], ends: `You begin with the coal. By the spring of the second year the man at the machine is resting his head on it, and somebody has gone out for ice.` },
        ...lean('suit', `"That's the bill," says {lawyer.first}. "I can read it upside down. Say what's on it."`), fifth: fifth(s),
      }),
    },
    dead: {
      words: [[again('dead'), `{senator.last} still has the pencil in {senator.his} hand. The typist's waiting, with her fingers up.`], [['dead', 'closer:me'], `{senator.last} turns a page over, and keeps {senator.his} hand on it. {senator.He} has picked up a pencil. "{dead.name}," {senator.he} says. "{deadage} years old. Killed in {deadyr}. It says here that nobody saw anything."\n\nThe typist has stopped. Somebody at the back has put out a cigarette. You haven't heard that name said aloud for a long time.`], [['dead', 'closer:ours'], `{senator.last} turns a page over, and keeps {senator.his} hand on it. {senator.He} has picked up a pencil, and {senator.he} isn't enjoying this one. "{dead.name}," {senator.he} says. "{deadage} years old. Killed in {deadyr}. {dead.He} was your {dead.kin}."\n\nThe typist has stopped. She's looking at her keys.`], [['dead', 'closer:no'], `{senator.last} turns a page over, and keeps {senator.his} hand on it. {senator.He} has picked up a pencil. "{dead.name}," {senator.he} says. "{deadage} years old. Killed in {deadyr}. It says here that nobody saw anything."\n\nThe typist has stopped. Somebody at the back has put out a cigarette.`], ['!dead', `{senator.last} turns a page over, and picks up a pencil. "People get hurt in New Harrow," {senator.he} says. "And nobody ever sees it."`]],
      says: { who: 'senator', t: `What do you know about it?` }, who: 'senator', mood: 'hard', noise: 'heart',
      answers: (s) => ({
        paper: { say: `"What was in the paper."`, hint: `{senator.He} has a pencil in {senator.his} hand. {senator.He} may not know any more than that either.`, does: [new Moves('ohio', -4), new Passes()], ends: `{senator.He} waits, to see if there's any more of it. There isn't. {senator.He} hasn't written anything down.` },
        found: { say: `"{dead.He} was found {place}, wasn't {dead.he}? A terrible thing."`, if: 'dead', hint: `People like somebody who's sorry.`, noise: 'gasp', does: [new Moves('ohio', 12), new Moves('pencils', 20), new Heat(9), new Keeps('slip', 'yes'), new Passes()], ends: `"I didn't say where," says {senator.last}. {senator.He} writes for some time. {senator.He} has a very small, clear hand, and you can read it from here.` },
        first: { say: `"You're the first person who's asked."`, if: 'dead', hint: `[again:yes? It was {years} years ago.|It hasn't been so very long.]`, does: [new Moves('ohio', 9), new Name('honour', 2), new Passes()], ends: `Nobody coughs. {senator.He} writes something down, and underlines it, and it isn't about you.` },
        name: { say: `"Ask {killer.name}."`, if: ['dead', 'killer'], hint: `You'd be saying it to the whole country. There's no way to have said it quietly afterwards.`, hard: true, sure: 'It\'s a name, and you\'d be the one who said it.', noise: 'gasp', does: [new Moves('ohio', 20), new Moves('pencils', 20), new Heat(24, 'killer'), new Wound('killer', 'v2_cam_named', 26), new Name('honour', -14), new Keeps('told_', 'yes'), new Tally(`{killer.name} was at home when you said {killer.his} name. {killer.He} had the sound up.`), new Passes()], ends: `It's a very short name, for the time that it takes to get round the room. {senator.last}'s hand is shaking so much that the pencil goes through the paper.` },
        ...lean('dead', `"{senator.He}'s holding a pencil," says {lawyer.first}. "{senator.He} hasn't got anything. {senator.He} hasn't even got where."`), fifth: fifth(s),
      }),
    },
    pal: {
      words: [[again('pal'), `Forty people in a bar have watched you put your hand over the microphone. {pal.name} still has the glass halfway up.`], [lived('v2_falls'), `[bar? In {bar}|In a bar on {you.hood}] they've put a set over the counter, and there are forty people under it with their hats pushed back. You're on it. You're nine inches high, and grey, and your collar's too tight.\n\n{pal.name} is on the end stool with a glass halfway up. "Sixty people in good shoes ran through a wood at Alder Falls," says the small grey Senator. "The troopers wrote down fifty-nine." There's a photograph under {senator.his} hand, and {senator.his} pencil's beside it.`], [(s) => s.x.clean === 'yes', `[bar? In {bar}|In a bar on {you.hood}] they've put a set over the counter, and there are forty people under it with their hats pushed back. You're on it. You're nine inches high, and grey, and your collar's too tight.\n\n{pal.name} is on the end stool with a glass halfway up. "You never touched it," says the small grey Senator. "But it went." {senator.His} pencil's on the blotter, and there's a photograph next to it.`], [(s) => s.x.clean !== 'yes', `[bar? In {bar}|In a bar on {you.hood}] they've put a set over the counter, and there are forty people under it with their hats pushed back. You're on it. You're nine inches high, and grey, and your collar's too tight.\n\n{pal.name} is on the end stool with a glass halfway up. "It takes more than one to lift sixty wheels of cheese," says the small grey Senator. {senator.His} pencil's on the blotter, and there's a photograph next to it.`]],
      says: { who: 'senator', t: `Do you know a {pal.man} called {pal.name}?` }, who: 'pal', mood: 'uneasy', noise: 'glass',
      answers: (s) => ({
        friend: { say: `"{pal.He}'s a friend of mine."`, hint: `It's true, and {senator.he} knows it. {pal.first} would have a policeman at the door by supper.`, does: [new Moves('ohio', 8), new Keeps('six', 'friend'), new Heat(7, 'pal'), new Bond('pal', 'v2_cam_friend', 14), new Passes()], ends: `Forty heads turn round. {pal.first} drinks what's in the glass, and puts it down on the counter, and somebody fills it up again without being asked.` },
        never: { say: `"I've never met {pal.him}."`, hint: `It'd keep {pal.his} name out of it. {pal.He}'s watching.`, does: [...lies('pal', 'You\'ve sworn that you never met {pal.name}. There was a photograph on the blotter, face down.', 'pal'), new Keeps('six', 'denied'), new Slight('pal', 'v2_cam_never', 14), new Moves('ohio', 3), new Passes()], ends: `Forty heads turn round. {pal.first} goes on looking at the set. "Well," {pal.he} says, "how do you do."` },
        cards: { say: `"I know that {pal.he} can't play cards."`, hint: `It'd get a laugh in two places. {pal.He} thinks that {pal.he} can.`, noise: 'crowd', does: [new Moves('ohio', 14), new Moves('pencils', -20), joke, new Keeps('six', 'cards'), new Heat(4, 'pal'), new Esteem('pal', 'v2_cam_cards', 6), new Passes()], ends: `They have to hold on to the counter. {pal.first} has gone a dark colour. "Who said that?" {pal.he} says. "Who's been saying that?"` },
        alone: { say: s.x.clean === 'yes' ? `"All right. It was me."` : `"I carried it myself."`, if: (q) => pastOf(q.w, 'v2_falls') === undefined, hint: `They'd have one name in place of two, and it'd be yours.`, does: [new Moves('ohio', 13), new Heat(7), new Bond('pal', 'v2_cam_alone', 24), new Name('honour', 6), new Keeps('six', 'shield'), new Passes()], ends: `"All sixty?" says {senator.last}. "I went back for them," you say. In the bar nobody laughs until they've looked at {pal.first}, and {pal.he} has got {pal.his} hat over {pal.his} face.` },
        he: { say: `"It was {pal.him} who took it. I was asleep."`, if: 'clean:yes', hint: `It's the truth. You've sworn to tell it.`, hard: true, sure: '{pal.first} is sitting under the set.', noise: 'gasp', does: [new Moves('ohio', 10), new Moves('pencils', 20), new Heat(16, 'pal'), new Wound('pal', 'v2_cam_he', 26), new Name('honour', -10), new Keeps('six', 'named'), new Passes()], ends: `Nobody turns round. They all look at their drinks, and leave some room on each side of the end stool.` },
        ...lean('pal', `"There's a photograph," says {lawyer.first}. "There's always a photograph. I'd know {pal.him}, if I were you."`),
        fifth: { ...fifth(s), does: [(q) => { q.x.n40 = q.n('n40') + 1; q.x.six = 'fifth'; }, new Moves('ohio', s.n('n40') < 4 ? -4 : 13), new Slight('pal', 'v2_cam_fifth', 3), new Passes()] },
      }),
    },
    lunch: {
      words: [[(s) => s.n('picks') === 0, `The red light goes out, and all at once you can hear the traffic. There's an hour. {marshal.last} is on the door, looking at the thing under the cloth. The easel with a sheet over it is for this afternoon. There's a telephone in the corridor, and there are the back stairs.`], [(s) => s.n('picks') > 0, `There's half an hour of it left. They've opened a window, and it hasn't helped.`]],
      who: 'marshal', mood: 'easy', noise: 'shut',
      answers: {
        stairs: { say: `Go and sit on the back stairs.`, hint: `It's cool there. You wouldn't be the only one who'd thought of it.`, once: true, spot: 'door', does: [new To('stairs')] },
        ring: { say: `Ring [bar? {bar}|the bar], and ask how you look.`, hint: `They've been watching you since ten.`, once: true, noise: 'phone', does: [new To('ring')] },
        easel: { say: `Have a look under the sheet.`, hint: `It's only a chart. You'd have seen it before they'd meant you to.`, once: true, spot: 'easel', does: [picked, (s) => { s.x.looked = 'yes'; (s as Play).note('The chart is done with a ruler, in green ink. Every outfit in the city is on it, with whoever runs it. Every one except {them}.', s.p('drew')?.id); }], ends: `It's the whole city, in boxes, in green ink, and whoever drew it knew what they were doing. It has got {chart}. You go over it twice. It's like looking at a family photograph and working out who was holding the camera.` },
        cloth: { say: `"Have you had your lunch, {marshal.last}?"`, hint: `He's been looking at that cloth since ten o'clock, and you've got a penknife.`, once: true, spot: 'cloth', noise: 'glass', does: [picked, (s) => { s.x.ate = 'yes'; }, new Bond('marshal', 'v2_cam_ate', 14), new Logs('You and {marshal.last} had lunch.')], ends: `He says that it's Exhibit One. You say that you know. He locks the door, and finds a loaf. It's a very good cheese, and it goes a long way, and by ten to two it's very nearly all gone. You put the cloth back over what there is.` },
        air: { say: `Stay where you are, and shut your eyes.`, hint: `You've been sat under four lamps since ten.`, once: true, does: [picked, new Moves('pencils', 10)], ends: `When you open them there's somebody's sandwich in front of you, with one bite out of it. You never find out whose it was.` },
      },
    },
    stairs: {
      words: [['mumat:here', `They're both there. {senator.name} is on the fourth step with a napkin on {senator.his} knee, eating one of your {mum.kin}'s sandwiches, and she's on the fifth, watching {senator.him} do it. "{senator.He} hasn't got anybody," she says. "{senator.He} has a woman who comes in." She goes to find you a chair.\n\nThe Senator stands up with {senator.his} mouth full. {senator.He} takes the folded paper out of {senator.his} pocket, and looks at it, and doesn't open it. "They wrote me one about her," {senator.he} says. "They say that it'll play. If anybody's still watching at ten to four, I'll have to ask it."`], ['!mumat:here', `{senator.name} is on the fourth step, with {senator.his} jacket off, eating an egg out of a paper bag. "My mother rang," {senator.he} says. "I'm to sit up straight." {senator.He} moves over.\n\nThen {senator.he} takes the folded paper out of {senator.his} pocket, and looks at it, and doesn't open it. "They wrote me one about yours," {senator.he} says. "They say that it'll play. If anybody's still watching at ten to four, I'll have to ask it."`]],
      who: 'senator', mood: 'uneasy',
      answers: {
        ask: { say: `"Then you'd better ask it."`, hint: `{senator.He} was hoping that you'd say something else.`, does: [picked, folded, new Esteem('senator', 'v2_cam_stairs', 8)], ends: `"Yes," {senator.he} says. {senator.He} folds up the bag, very small, and puts it in the pocket with the other thing.` },
        bore: { say: `"And if they've turned over?"`, hint: `{senator.He}'d have nobody to ask it for.`, does: [picked, folded, new Keeps('plan', 'yes'), new Esteem('senator', 'v2_cam_stairs', 10)], ends: `{senator.He} thinks about it, and for a moment {senator.he} looks about twelve. "I couldn't be blamed for that," {senator.he} says. "You'd have to be very dull."` },
        deal: { say: `"What would you take for it?"`, hint: `{senator.He}'d want a name, at question ten, out loud.`, does: [picked, folded, new Keeps('deal', 'yes')], ends: `"One name," {senator.he} says. "At the top. Somebody they've heard of. Then this stays where it is." {senator.He} holds out {senator.his} hand, and there's egg on it, and {senator.he} wipes it, and holds it out again.` },
        mother: { say: `"What does yours think that you do?"`, hint: `It's a long way down to the street, and nobody's listening.`, does: [picked, folded, new Keeps('asked', 'yes'), new Bond('senator', 'v2_cam_yours', 12)], ends: `{senator.He} looks at the wall. "She thinks that I'm helping people," {senator.he} says after a time. Then somebody shouts for {senator.him} from upstairs.` },
      },
    },
    ring: {
      words: [[(s) => s.x.six === 'denied', `It rings for a long time. "Who?" says somebody, and then there's a lot of noise, and then there isn't. {pal.first} has come to the telephone. "Is that somebody I know?" {pal.he} says.\n\nThey've got a book open. It's eight to one that you'll say that sentence forty times.`], [(s) => s.x.six !== 'denied', `It takes them a while to hear it. "It's {you.him}!" shouts {pal.first}. "It's {you.him}, on the telephone! No, {you.he}'s stopped, it's the weather." You ask how you look. "Shorter," {pal.he} says.\n\nThey've got a book open. It's eight to one that you'll say that sentence forty times.`]],
      who: 'pal', mood: (s) => (s.x.six === 'denied' || s.x.six === 'named' ? 'hard' : 'easy'), noise: 'bell',
      answers: {
        bet: { say: `"Put something on it for me."`, hint: `It'd be your own mouth that you were betting on.`, does: [picked, new Keeps('bet', 'yes')], ends: `There's a silence. "Is that allowed?" says {pal.first}.` },
        who: { say: `"What do they say about the chart?"`, hint: `It's been in the paper that there's a chart.`, does: [picked, new Keeps('heard', 'yes'), (s) => (s as Play).note('{drew.name} hasn\'t been seen since Monday, and hasn\'t sent a doctor\'s letter either. Everybody else has.', s.p('drew')?.id)], ends: `"Everybody's on it," {pal.first} says. "They've all got doctors' letters. All except {drew.last}. Nobody knows what {drew.he}'s got."` },
        home: { say: `"Go home, {pal.first}. Stay off the street."`, hint: `If they come for {pal.him}, it'll be tonight.`, does: [picked, new Heat(-5, 'pal'), new Bond('pal', 'v2_cam_home', 8)], ends: `"And miss the afternoon?" {pal.he} says. But you can hear {pal.him} looking for {pal.his} hat.` },
      },
    },
    back: {
      words: [
        [(s) => s.x.lie_pal === 'yes', `Two o'clock, and the light's back on. {senator.last} asks for the easel to be moved, so that everybody can see. {senator.He} has had the photograph made larger over lunch. It's you and {pal.name}, at a table, with your arms round each other's necks. There's a cake.\n\n"This is the {pal.man} whom you've never met," {senator.he} says.`],
        [(s) => s.x.lie_pal !== 'yes' && s.x.lie_cheese === 'yes' && s.x.ate === 'yes', `Two o'clock, and the light's back on. "This morning the witness asked us what cheese," says {senator.last}. {senator.He} walks all the way round the table, and takes hold of the cloth by one corner, and looks into the machine.\n\nThen {senator.he} pulls it off. There's a rind. There's a penknife, and some crumbs, and a napkin that has been folded.`],
        [(s) => s.x.lie_pal !== 'yes' && s.x.lie_cheese === 'yes' && s.x.ate !== 'yes', `Two o'clock, and the light's back on. "This morning the witness asked us what cheese," says {senator.last}. {senator.He} takes hold of the cloth by one corner, and pulls it off, and everybody in the first three rows leans back.\n\nIt's the size of a tyre. It has been under four lamps since ten. "This cheese," {senator.he} says.`],
        [(s) => s.x.lie_pal !== 'yes' && s.x.lie_cheese !== 'yes', `Two o'clock, and the light's back on. {senator.last} has been over what you said this morning, and {senator.he} has marked it in red. "You were asked a simple thing, and you gave the committee an answer," {senator.he} says. {senator.He} holds up a piece of paper, and lets the machine come right up to it. "Would you like to read that to the country?"`],
      ],
      who: 'senator', mood: 'sly', noise: 'flash',
      answers: (s) => ({
        rind: { say: `"What cheese?"`, if: (q) => q.x.lie_pal !== 'yes' && q.x.lie_cheese === 'yes' && q.x.ate === 'yes', hint: `You could just say it again.`, noise: 'crowd', does: [new Moves('ohio', 30), new Moves('pencils', -20), joke, new Esteem('marshal', 'v2_cam_rind', 6), new Passes()], ends: `It's a full minute before anybody can hear anything. {marshal.last} is looking at the ceiling, and his lips are moving. "Was it any good?" says {dairy.last}, from the end of the bench, and nobody has the heart to tell him.` },
        sorry: { say: `"I'd like to change my answer."`, hint: `It'd cost you more on Thursday.`, does: [new Moves('ohio', 6), new Moves('pencils', 10), new Heat(4), (q) => { q.x.lies = 0; if (q.x.lie_pal === 'yes') q.x.six = 'friend'; }, new Passes()], ends: [[(q) => q.x.lie_pal === 'yes', `"I know {pal.him}," you say. "I was hoping that you didn't." {senator.last} looks at the photograph again. It's a good cake.`], [(q) => q.x.lie_pal !== 'yes', `"Which one?" says {senator.last}. "Whichever you've got there," you say. Somebody laughs, and {senator.he} lets them.`]] },
        shame: { say: `"I said it for {pal.his} sake. Look at {pal.him}."`, if: (q) => q.x.lie_pal === 'yes', hint: `It's nearly true, and {pal.he} has got icing on {pal.his} chin.`, does: [new Moves('ohio', 12), new Bond('pal', 'v2_cam_sake', 8), (q) => { q.x.lies = 0; }, new Passes()], ends: `They look at {pal.him}. The machine goes in. There's a long table, and a lot of people who are fond of each other, and it's very hard to see it as evidence.` },
        same: { say: `"That's not me."`, if: (q) => !(q.x.lie_pal !== 'yes' && q.x.lie_cheese === 'yes'), hint: `It's a very good likeness.`, hard: true, sure: 'You\'re under oath, and they\'ve got the paper.', does: [new Ends('caught')] },
        never: { say: `"I've never seen that before in my life."`, if: (q) => q.x.lie_pal !== 'yes' && q.x.lie_cheese === 'yes' && q.x.ate !== 'yes', hint: `Everybody within thirty feet has.`, hard: true, sure: 'You\'re under oath, and it\'s the size of a tyre.', does: [new Ends('caught')] },
        fifth: fifth(s),
      }),
    },
    owner: {
      words: `Two o'clock, and the light's back on. {senator.last} takes a brown envelope out of the folder, and looks inside it, and puts it back. It was for something that you haven't said. {senator.He} finds {senator.his} pencil.\n\n"I'm told that they've got one of these over the counter [bar? in {bar}|in a bar on {you.hood}]," {senator.he} says, and {senator.he} looks into the machine. Forty people look at their shoes.`,
      says: { who: 'senator', t: `Who owns that bar? Are they watching you now?` }, who: 'pal', mood: 'uneasy', noise: 'glass',
      answers: (s) => ({
        wave: { say: `Wave.`, hint: `They'd have to decide if they were there.`, noise: 'crowd', does: [new Moves('ohio', 14), new Moves('pencils', -20), joke, new Passes()], ends: `On the other side of town forty people get down behind a counter. {pal.first} waves back, and is pulled down by the belt.` },
        widow: { say: `"Whoever's name is on the licence."`, hint: `{senator.He}'s holding a pencil. {senator.He}'d have to go and look.`, does: [new Moves('ohio', -5), new Passes()], ends: `{senator.He} writes it down. There's a licence. It's in the name of somebody who's been dead since the war, and {senator.he}'ll be a week finding that out.` },
        list: { say: `Tell {senator.him} who has ever owned it.`, hint: `There've been seven of them, and a fire.`, does: [new Moves('ohio', -18), new Moves('pencils', -10), new Passes()], ends: `You've got as far as the second brother-in-law when the man at the machine sits down.` },
        fifth: fifth(s),
      }),
    },
    old: {
      words: [
        ['old:parcel', `Here's the committee's own witness. They bring {oldman.name}, from {oldman.hood}, in by the side door, in a collar that somebody else has done up, and put {oldman.him} in the chair next to yours. {oldman.He} doesn't look at you.\n\n"You told us on Friday about {oldyr}," says {senator.last}. "You were with us for four hours."\n\n{oldman.first} looks at the microphone. "Did I?" {oldman.he} says. "I get people mixed up." {oldman.He} has got something in {oldman.his} hand, folded small.`],
        ['old:sister', `Here's the committee's own witness. They bring {oldman.name}, from {oldman.hood}, in by the side door, and {oldman.his} {kin.kin}, {kin.first}, has got a seat at the front. {oldman.He} looks very well. {oldman.He} sits down beside you, and pulls the microphone towards {oldman.him}.\n\n"In your own words," says {senator.last}, "and from the beginning."\n\n"Well," says {oldman.first}. "I was born in a room over a stable." That was forty minutes ago. {oldman.He} has just got to the boat.`],
        [['old:nothing,thanks', 'owes:yes'], `Here's the committee's own witness. They bring {oldman.name}, from {oldman.hood}, in by the side door, and put {oldman.him} in the chair next to yours. {oldman.He} pats your arm, on television.\n\n"I asked to come," {oldman.he} says. "You people have got {you.him} wrong. When I had nobody, {you.he} {mydeed}. That was {oldyr}. {you.He} never asked me for a cent, and I kept waiting for {you.him} to."\n\n{senator.last} has picked up a pencil. "And how did {you.he} manage that?" {senator.he} says.`],
        [['old:nothing', 'owes:no', '!older:yes'], `Here's the committee's own witness. They bring {oldman.name}, from {oldman.hood}, in by the side door, and put {oldman.him} in the chair next to yours. {oldman.He} remembers all of it. {oldman.He} remembers what people had on.\n\nIt takes an hour. "And I'll tell you what {you.he}'s like," {oldman.he} says at the end. "The wind took {you.his} hat once, on the bridge. {you.He} went after it for half a mile, between the trams. It was a terrible hat. We all stood and watched, and nobody liked to laugh."`],
        [['old:nothing', 'owes:no', 'older:yes'], `Here's the committee's own witness. They bring {oldman.name}, from {oldman.hood}, in by the side door, and put {oldman.him} in the chair next to yours. {oldman.He} remembers all of it. {oldman.He} remembers what people had on.\n\nIt takes an hour. "And I knew what {you.he}'d be," {oldman.he} says at the end. "I said so at the time. {you.He} used to stand outside the poulterer's and count other people's change. And {you.he} was frightened of the geese."`],
        ['old:fair', `Here's the committee's own witness. They bring {oldman.name}, from {oldman.hood}, in by the side door, and put {oldman.him} in the chair next to yours. {oldman.He} remembers all of it, and says so. {oldman.He} stops, now and then, and looks at you.\n\n"But {you.he} came up to see me," {oldman.he} says. "Nobody else has been up all those stairs. You ought to put that down as well."`],
      ],
      who: 'oldman', mood: (s) => (s.x.old === 'parcel' ? 'grief' : s.x.owes === 'yes' || s.x.old === 'sister' ? 'warm' : 'calm'), noise: 'shut',
      answers: (s) => ({
        paid: { say: `Hold out your hand.`, if: 'old:parcel', hint: `It's under the table. The machine can't see.`, does: [new Moves('ohio', 4), new Moves('pencils', -20), new Bond('oldman', 'v2_cam_page', 20), (q) => { const p = q.p('oldman'); if (p) grantFavour(q.c, q.you, p, 'large', 'would have let him off, and wrote "paid" across his page'); }, new Tally(`{oldman.name} owes you a favour. {oldman.He} wouldn't have it any other way.`), new Passes()], ends: `It's the page that you sent. Where you'd written "paid" {oldman.he} has put a line through it. {oldman.He}'d sooner owe it. Then they help {oldman.him} up, and {oldman.he} says good afternoon to the wrong Senator.` },
        go: { say: `"Let {oldman.him} finish."`, if: 'old:sister', hint: `{oldman.He}'s only got as far as the boat.`, does: [new Moves('ohio', -28), new Moves('pencils', -20), new Esteem('oldman', 'v2_cam_finish', 10), new Passes()], ends: `They let {oldman.him} finish. The boat takes until ten past three. {kin.first} puts {oldman.him} right about the name of a cat. When {senator.last} asks where you come into it, {oldman.he} says that {oldman.he} was getting to that.` },
        true_: { say: `Let it stand.`, if: ['old:nothing,thanks', 'owes:yes'], hint: `It was a kindness. There'd be some years in it, if anybody added it up.`, does: [new Moves('ohio', 20), new Heat(8), new Bond('oldman', 'v2_cam_stand', 14), new Name('generosity', 8), new Passes()], ends: `You say that it was a long time ago. {senator.last} has stopped writing. In the front row a man from a newspaper is blowing his nose, and {oldman.first} is looking round to see if everybody has heard.` },
        deny: { say: `"I think that {oldman.he}'s mistaken, Senator."`, if: ['old:nothing,thanks', 'owes:yes'], hint: `It'd keep you out of it. {oldman.He}'s looking at you.`, does: [new Moves('ohio', -8), new Slight('oldman', 'v2_cam_deny', 6), new Passes()], ends: `{oldman.He} looks at you, and you see {oldman.him} get there. "That's right," {oldman.he} tells them. "It was somebody else. I'm an old {oldman.man}." {oldman.He} doesn't pat your arm this time.` },
        geese: { say: s.x.older === 'yes' ? `"They were very big geese."` : `"It was a very good hat."`, if: (q) => q.x.old === 'nothing' && q.x.owes === 'no', hint: `The country would rather have that than the rest of it.`, noise: 'crowd', does: [new Moves('ohio', 15), new Moves('pencils', -10), joke, new Name('menace', -4), new Passes()], ends: `And that's what's in the paper. {oldman.He} had told them about four robberies and a fire, and that's what's in the paper.` },
        coffee: { say: `"How are your stairs, {oldman.first}?"`, if: 'owes:no', hint: `{oldman.He} has been talking to strangers for nine days.`, does: [new Moves('ohio', 7), new Esteem('oldman', 'v2_cam_asked', 10), new Passes()], ends: `{oldman.He} tells you about the stairs. {senator.last} has to bring the gavel down on the pair of you.` },
        thank: { say: `Do up {oldman.his} collar for {oldman.him}.`, if: '!old:sister', hint: `Whoever did it this morning was in a hurry.`, does: [new Moves('ohio', 9), new Bond('oldman', 'v2_cam_collar', 8), new Passes()], ends: `It takes some doing, with nine microphones in the way. {oldman.He} holds {oldman.his} chin up. Nobody up there can think of a way to object to it.` },
        fifth: fifth(s),
      }),
    },
    chart: {
      words: [[(s) => again('chart')(s) && (s as Play).v.seen.slice(-2)[0] === 'chart:neat', `The chart's still on its easel. {senator.last} has the new pencil in {senator.his} hand, and {senator.he} isn't looking at the chart.`], [again('chart'), `The chart's still on its easel, and {senator.last} is still waiting. {senator.He} isn't looking at it.`], `Two people carry the easel in, and {senator.last} takes the sheet off it. It's the whole city, in boxes, with a ruler, in green ink. {senator.He} reads it out for the people at home: {chart}. There's a line from every box to every other box. It must have taken somebody weeks.\n\n"That's all of them," says {senator.last}. {senator.He} still has the pencil in {senator.his} hand, and {senator.he} isn't looking at the chart.`],
      says: { who: 'senator', t: `Is there anything on it that you'd like to correct?` }, noise: 'page',
      answers: (s) => ({
        missing: { say: `"There's somebody missing."`, hint: `You'd have to say who.`, does: [new To('who')] },
        neat: { say: `"It's very neat. Who drew it?"`, hint: `{senator.He} isn't looking at it.`, once: true, does: [new Moves('ohio', 7), new Moves('pencils', -20), (q) => (q as Play).note('You asked who drew the chart, and {senator.last} looked at the door.', q.p('senator')?.id), new To('chart')], ends: `"A friend of the committee," says {senator.last}, much too quickly. {senator.He} has looked at the door. The pencil snaps, and {senator.he} takes another.` },
        right: { say: `"That's about right."`, hint: `You'd be the first person who has ever said so. Everybody on it has a set.`, hard: true, sure: 'You\'d be swearing to every box on it.', does: [new Moves('ohio', 14), new Moves('pencils', 20), new OutfitHeat(12), new Name('honour', -10), new Slight('elder', 'v2_cam_right', 12), new Passes()], ends: `You can hear pencils all the way to the back of the room. A number of telephones begin to ring in a number of kitchens.` },
        spell: { say: `Go through it with {senator.him}, box by box.`, hint: `The spelling, to begin with. There are a good many boxes.`, does: [new Moves('ohio', -20), new Moves('pencils', -10), new Passes()], ends: `There's an e where there should be an i. There's a man who died in the spring, and a man who was only ever a caterer. {senator.last} thanks you. Somebody in the second row has begun to snore.` },
        ...lean('chart', `"Count them," says {lawyer.first}, and shuts his eyes.`), fifth: fifth(s),
      }),
    },
    who: {
      words: `It goes quiet from the front to the back. The machine has turned round to look at the chart, and so has everybody else. {senator.last} hasn't. {senator.He}'s looking at you, and very slightly {senator.he}'s shaking {senator.his} head.`,
      says: { who: 'senator', t: `And who would that be?` }, noise: 'heart',
      answers: (s) => {
        const { w } = s, ids = [Number(s.x.them), ...charted(w, s.x.them).filter((id) => id !== me(w).outfitId).slice(0, 4)].sort((a, b) => a - b);
        return {
          ...Object.fromEntries(ids.map((id): [string, VigilAnswer] => [`o${id}`, { say: `"{one.outfit}."`, of: w.outfits[id].boss, hint: `{one.name} runs that.`, blind: true, noise: 'gavel', goes: [
            { when: () => id === Number(s.x.them), does: [new Ends('missing')] },
            { does: [new Moves('ohio', 6), new Moves('pencils', -20), joke, new Passes()], ends: `"{one.last}," says {senator.last}, and {senator.he} lets out {senator.his} breath. "Second row." So it is. The machine goes in to look at it, and then it comes back to look at you.` } ] }])),
          ...(s.x.looked === 'yes' || s.seen('chart:lean') || s.seen('chart:neat') ? { pocket: { say: `Say nothing, and look at {senator.his} breast pocket.`, hint: `You know something that {senator.he} wouldn't like read out, and so does {senator.he}.`, noise: 'heart', does: [new Keeps('kept', 'yes'), new Keeps('swap', 'yes'), new Marker('senator', 'large', 'didn\'t say on television what was missing from the chart'), new Name('cunning', 6), new Ends('quiet')] } } : {}),
          back: { say: `"I must have counted wrong."`, hint: `You'd know, and so would {senator.he}.`, does: [new Moves('ohio', -4), new Esteem('senator', 'v2_cam_kept', 12), new Keeps('kept', 'yes'), new Passes()], ends: `{senator.last} sits back. {senator.He} has gone a bad colour, and it's coming back slowly. "It's easily done," {senator.he} says.` },
        };
      },
    },
    say: {
      words: [[(s) => count(s) >= 26, `It's a quarter to four. {senator.last} has a sheet of questions left over, and {senator.he} reads them out one after the other without looking up, and you say "Same" after each of them. It takes no time at all. You sound like two people folding a sheet.\n\n"Thirty-nine," says the typist. She hadn't meant to say it aloud.\n\n{senator.last} puts a hand up to {senator.his} breast pocket. "It's usual to ask," {senator.he} says.`], [(s) => s.x.folded === 'yes', `It's a quarter to four. {senator.last} has put all of {senator.his} papers together. {senator.He} looks at the red light, to see if it's still on, and {senator.he} touches {senator.his} breast pocket.\n\n"It's usual to ask," {senator.he} says.`], [(s) => s.x.folded !== 'yes', `It's a quarter to four. {senator.last} has put all of {senator.his} papers together, except the one that's folded in {senator.his} breast pocket. {senator.He}'s had {senator.his} hand up to it all day. {senator.He} looks at the red light, to see if it's still on.\n\n"It's usual to ask," {senator.he} says.`]],
      says: { who: 'senator', t: `Is there anything that you'd like to say to the country?` }, who: 'senator', mood: 'uneasy',
      answers: (s) => ({
        driver: { say: `"There was a driver. {driver.name}. It wasn't his fault."`, hint: `You'd be saying whose it was.`, does: [new Moves('ohio', 14), new Heat(6), new Name('honour', 8), new Keeps('driven', 'yes'), new Logs('You said {driver.name}\'s name to the whole country.'), new Passes()], ends: `Nobody can remember who that is, except the old man at the end. "Eleven years," says {dairy.last}, and he takes his glasses off. In Ohio somebody has put an iron down on a shirt.` },
        hello: { say: `"I'd like to say hello to my {mum.kin}."`, if: 'mum', hint: `Everybody does. It'd be putting it into {senator.his} hand.`, does: [new Moves('ohio', 12), new Keeps('hello', 'yes'), new Passes()], ends: `They like that. You can hear them liking it. {senator.last} has shut {senator.his} eyes for a second.` },
        buy: { say: `"Eat more cheese."`, hint: `There's an old man at the end who'd frame it.`, noise: 'crowd', does: [new Moves('ohio', 12), new Moves('pencils', -10), joke, new Esteem('dairy', 'v2_cam_milk', 8), new Passes()], ends: `{dairy.last} gets to his feet, and claps. He's the only one, and he goes on for some time.` },
        no: { say: `"No."`, hint: `It's a hot day, and people have got dinners to cook.`, does: [new Moves('ohio', -16), new Passes()], ends: `Nobody was ready for that. There's nothing on for a quarter of a minute except a glass of water, and a fly.` },
        fifth: fifth(s),
      }),
    },
    top: {
      words: `It's a quarter to four. {senator.last} looks at the clock, and then {senator.he} looks at you. The paper's still in {senator.his} breast pocket, and you shook hands on it. {senator.He} picks up a pencil, and holds it like a match.`,
      says: { who: 'senator', t: `Who's at the top of it?` }, who: 'senator', mood: 'wary', noise: 'heart',
      answers: (s) => ({
        elder: { say: `"{elder.name}."`, if: 'elder', hint: `{elder.He}'s at home, and {elder.he}'s got the sound up.`, hard: true, sure: 'You can\'t have said it quietly.', does: [new Keeps('named', 'elder'), new Heat(26, 'elder'), new Wound('elder', 'v2_cam_named', 34), new Name('honour', -20), new Ends('named')] },
        drew: { say: `"{drew.name}."`, hint: `It isn't on the chart. It'd be news to everybody except the Senator.`, hard: true, sure: 'It\'s a name, all the same.', does: [new Keeps('named', 'drew'), new Heat(22, 'drew'), new Wound('drew', 'v2_cam_named', 24), new Name('honour', -10), new Name('cunning', 4), new Ends('named')] },
        dead: { say: `"{dead.name}."`, if: 'dead', hint: `{senator.He} asked for a name. {senator.He} never said alive.`, does: [new Keeps('named', 'dead'), new Name('cunning', 6), new Ends('named')] },
        me: { say: `"I am."`, hint: `Nobody could say that you'd given anybody away.`, hard: true, sure: 'To the whole country?', does: [new Keeps('named', 'me'), new Heat(16), new Name('menace', 8), new Bond('pal', 'v2_cam_alone', 12), new Ends('named')] },
        no: { say: `"Nobody. Ask me the other one."`, hint: `You shook hands on it. {senator.He} has it in {senator.his} pocket.`, does: [new Moves('ohio', 35), new Name('honour', 4), new Keeps('broke', 'yes'), new Slight('senator', 'v2_cam_broke', 14), new Heat(8), new Tally(`You shook hands with {senator.name} on a name, and didn't give one. {senator.He} has a lot of people who work for the city.`), new Passes()], ends: `{senator.He} looks at {senator.his} own right hand, and wipes it down {senator.his} trousers. {senator.He} puts the pencil down. {senator.He} squares it up with the blotter, and then {senator.he} puts two fingers into {senator.his} breast pocket.` },
      }),
    },
    lasthere: {
      words: `{senator.last} unfolds the paper. {senator.He} reads it to {senator.self} first, and you see {senator.him} think about not doing it.\n\nThe machine swings round. It's the first time that it's been off you since ten this morning. It goes along the rows, over the hats, and stops at a blue one. On the small screen by the door there's your {mum.kin}, sitting up straight, with her bag on her knees. She doesn't know that it's her. She's watching you.`,
      says: { who: 'senator', t: `[hello:yes? What does she think that you do?|What does your {mum.kin} think that you do for a living?]` }, who: 'mum', mood: 'calm', noise: 'page',
      answers: (s) => ({
        told: { say: `"I told her on Sunday."`, if: 'told:yes', hint: `You did. You looked at the hats while you did it.`, does: [new Ends('told')] },
        washing: { say: `"She does my washing, Senator. She's never asked."`, hint: `It's the truth. You wouldn't have to say any more.`, does: [new Ends('liked')] },
        ask: { say: `"Ask her. She's behind me."`, hint: `Nobody has sworn her in.`, does: [new Ends('her')] },
        cheese: { say: `"She thinks that I'm in cheese."`, hint: `It'd get the biggest laugh of the day. She'd be sitting in the middle of it.`, does: [new Ends('cheese')] },
        home: { say: `Get up, and give her your arm.`, hint: `There's a marshal on the door, and four o'clock's the law.`, does: [new Ends('home')] },
        ...(count(s) >= 26 ? { forty: { say: `"I respectfully decline to answer, on the ground that it might tend to incriminate me."`, hint: `It'd have to be all of it, this time. It'd be the fortieth.`, does: [new Ends('forty')] } } : {}),
      }),
    },
    lasthome: {
      words: `{senator.last} unfolds the paper. {senator.He} reads it to {senator.self} first, and you see {senator.him} think about not doing it.\n\nThere's a kitchen on the other side of the city with the light off, to see better. She has pulled a chair up to the set that you bought her. She has washed two cups, and there's nobody else there. She has put her hat on.`,
      says: { who: 'senator', t: `[hello:yes? What does she think that you do?|What does your {mum.kin} think that you do for a living?]` }, who: 'mum', mood: 'calm', noise: 'page',
      answers: (s) => ({
        told: { say: `"I told her on Sunday."`, if: 'told:yes', hint: `You did. You looked at the hats while you did it.`, does: [new Ends('told')] },
        washing: { say: `"She does my washing, Senator. She's never asked."`, hint: `It's the truth. You wouldn't have to say any more.`, does: [new Ends('liked')] },
        ask: { say: `"Ring her up and ask her. She's in the book."`, hint: `There's a telephone on the clerk's table, and the whole country would hear it.`, noise: 'phone', does: [new Ends('her')] },
        cheese: { say: `"She thinks that I'm in cheese."`, hint: `It'd get the biggest laugh of the day. She'd be sitting there by herself.`, does: [new Ends('cheese')] },
        home: { say: `Get up, and go home.`, hint: `There's a marshal on the door, and four o'clock's the law.`, does: [new Ends('home')] },
        ...(count(s) >= 26 ? { forty: { say: `"I respectfully decline to answer, on the ground that it might tend to incriminate me."`, hint: `It'd have to be all of it, this time. It'd be the fortieth.`, does: [new Ends('forty')] } } : {}),
      }),
    },
    lastgone: {
      words: `{senator.last} unfolds the paper. {senator.He} reads it to {senator.self} first, and you see {senator.him} think about not doing it. {senator.He} looks along the rows behind you, over the hats, for somebody who might be yours.\n\nThere isn't anybody. The machine has come in as close as it can, and there's only you on the small screen by the door.`,
      says: { who: 'senator', t: `If your mother could see you now, what would she say?` }, who: 'senator', mood: 'uneasy', noise: 'page',
      answers: (s) => ({
        close: { say: `"She'd say that you were all sitting too close to it."`, hint: `She would.`, does: [new Ends('liked')] },
        cheese: { say: `"She'd ask if there was any left."`, hint: `It'd get the biggest laugh of the day.`, does: [new Ends('cheese')] },
        home: { say: `Get up, and take your hat.`, hint: `There's a marshal on the door, and four o'clock's the law.`, does: [new Ends('home')] },
        ...(count(s) >= 26 ? { forty: { say: `"I respectfully decline to answer, on the ground that it might tend to incriminate me."`, hint: `It'd have to be all of it, this time. It'd be the fortieth.`, does: [new Ends('forty')] } } : {}),
      }),
    },
  },
  ends: {
    liked: { word: 'Four o\'clock', good: true, words: [['mumat:none', `Nobody says anything. One of the lamps ticks. In a great many front rooms people move their chairs back from the set, a foot or so, without noticing that they've done it.\n\n"No further questions," says {senator.last}. {senator.He} folds the paper up again along the same lines.`], ['!mumat:none', `{senator.last} looks as if there were another line on the paper, and there isn't. The typist's hands have stopped above the keys. You don't say any more, and {senator.he} doesn't ask.\n\n[mumat:here? She moves her bag from one knee to the other.|She'll have heard it.] That evening there are your things on the back of the door, ironed, and she wants to know if you've eaten.`]],
      does: [reckoned, new Name('honour', 6), new Esteem('senator', 'v2_cam_liked', 14), new Heat(4), new Tally(`The country rather likes you. It doesn't know why.`), new Tally(`{senator.name} said "good night" to you in the corridor, and meant it.`)] },
    told: { word: 'On Sunday', good: true, words: `"You told her," says {senator.last}. {senator.He} has to look at the paper again. "And what did she say?"\n\n"She was relieved," you say. "She'd thought that it was my health."\n\nIt begins at the back. It isn't laughing, quite. The old Senator has got his handkerchief out. Your {mum.kin} looks round to see what it is that everybody finds so funny, since it was a perfectly reasonable thing to have thought.`,
      does: [reckoned, new Bond('mum', 'v2_cam_told', 16), new Name('honour', 10), new Esteem('senator', 'v2_cam_liked', 18), new Heat(5), new Tally(`They ran it again at six, and at ten.`), new Tally(`{senator.name} went out to a telephone, and rang {senator.his} mother.`)] },
    her: { word: 'Her turn', good: true, words: [['mumat:here', `They give her a microphone, and she holds it like a jug. "What does {you.he} do, ma'am?" says {senator.last}.\n\n"Sundays," she says. "{you.He} comes on Sundays." She looks up at {senator.him}, with the lights behind {senator.him}. "You had two of my sandwiches. When did you last go and see your mother?"\n\nThere's a silence in which a Senator of the United States looks at {senator.his} blotter. "Christmas," {senator.he} says.`], ['!mumat:here', `They ring her up. The whole country sits and listens to a telephone in a kitchen in New Harrow. It rings and rings. The Senator looks at the clerk, and the clerk looks at the telephone.\n\n"She won't answer it," you say. "She's watching this."\n\nIt was four minutes before {senator.last} could make {senator.self} heard, and by then the lamp had gone out.`]],
      does: [reckoned, new Bond('mum', 'v2_cam_her', 14), new Name('honour', 6), new Esteem('senator', 'v2_cam_her', 16), new Tally(`{mum.first} has had fifty letters, and two of them were proposals.`), new Tally(`{senator.name} caught the evening train to see {senator.his} mother.`)] },
    cheese: { word: 'In cheese', good: true, words: [['mumat:here', `It's the biggest laugh of the day, and it goes on until the machine finds her in the third row. She has stood up. She's five foot one, with the hat.\n\n"{you.He} IS in cheese," says your {mum.kin}, to all five of them, in the voice that she keeps for the landlord.\n\nNobody laughs after that. She isn't under oath. She sits down again, and puts her bag back on her knees, and looks at nobody.`], ['mumat:home', `It's the biggest laugh of the day. The old Senator has to be hit on the back. On the other side of the city, in a dark kitchen, somebody takes her hat off, and puts it back in its box.\n\nWhen you get there at six she has the dinner on. "I told next door that it was cheese," she says. She doesn't turn round. "So that's all right."`], ['mumat:none', `It's the biggest laugh of the day. {senator.last} laughs too, with {senator.his} hand over {senator.his} eyes. You drink some water. It's four minutes to four, and nobody can think of anything to ask you after that.`]],
      does: [reckoned, new Bond('mum', 'v2_cam_cheese', 10), new Name('cunning', 4), new Esteem('senator', 'v2_cam_liked', 6), new Heat(3), new Tally(`[mum? {mum.first} told one lie, to the whole country, and she's been to see {clergy} about it.|People shout "cheese" at you in the street. They mean it nicely.]`)] },
    forty: { word: 'Forty', words: [['!mumat:none', `You say all of it. You haven't said all of it since ten this morning. It takes eleven seconds, and it's about your {mum.kin}, and she's listening.\n\nNobody shouts it with you this time. In the bars they've put their glasses down. Since eleven o'clock the typist has had it down before you opened your mouth. This time she waits until you've finished, and then she types it, word by word.`], ['mumat:none', `You say all of it. You haven't said all of it since ten this morning. It takes eleven seconds, and it's about your mother.\n\nNobody shouts it with you this time. Since eleven o'clock the typist has had it down before you opened your mouth. This time she waits until you've finished, and then she types it, word by word.`]],
      does: [reckoned, new Name('honour', 4), new Name('menace', 4), new Heat(8), new Slight('mum', 'v2_cam_forty', 6), new Tally(`There are children in this city who won't tell their teacher where their homework is, on the ground that it might tend to incriminate them.`), (s) => { if (s.x.bet === 'yes') { const n = era(s.w, 400); s.you.wealth += n; (s.w.ledger ??= []).push({ day: s.w.day, line: 'forty, at eight to one', amount: n }); (s as Play).mark('You had something on it, at eight to one.'); } }] },
    home: { word: 'Home', good: true, words: [[(s) => (s as Play).at < 11, `"Where are you going?" says {senator.last}. "Home," you say.\n\n{marshal.last} is in front of the door. He looks at the bench, and at you, and it's clear that nobody has ever told him what to do about this. "Is it locked?" you say. He tries it. It isn't.\n\nThe machine follows you as far as it can. It's on wheels, but there's a cable. They leave your chair where it is for the rest of the day, with the lights on it, and ask it things.`], ['mumat:here', `You go along the third row, past nine pairs of knees, and she gets up and takes your arm as if you'd come to fetch her from church. {senator.last} has got the gavel in {senator.his} hand. {marshal.last} is in front of the door.\n\n"Let the lady through," says the old Senator from the end of the bench.\n\n{marshal.last} opens it for her. He takes his hat off.`], ['mumat:home', `"Where are you going?" says {senator.last}. "Home," you say. "She'll have the dinner on."\n\n{marshal.last} is in front of the door. He looks at the Senator, and at you, and then he opens it. She has watched you go out of the picture. By the time that you've found a cab she's got the water boiling.`], ['mumat:none', `"Where are you going?" says {senator.last}.\n\n"To ask her," you say.\n\n{marshal.last} opens the door for you. The machine follows you as far as it can. It's on wheels, but there's a cable. You stay until they want to shut the gates.`]],
      does: [reckoned, new Name('honour', 8), new Bond('mum', 'v2_cam_home', 14), new Esteem('senator', 'v2_cam_home', 6), (s) => { const early = (s as Play).at < 11; new Heat(early ? 16 : 6).run(s); (s as Play).mark(early ? 'There\'ll be a letter about it. There\'s a fine, and it\'s a large one.' : 'They could have had you for it. Nobody has written the letter.'); if (early) { const n = Math.min(s.you.wealth, era(s.w, 500)); s.you.wealth -= n; (s.w.ledger ??= []).push({ day: s.w.day, line: 'going home early', amount: -Math.round(n) }); } }] },
    quiet: { word: 'Off the air', good: true, words: [['swap:yes', `{senator.He} sees where you're looking. {senator.He} puts {senator.his} hand over the pocket, and takes it away again.\n\n"I'm told that there's something wrong with the light," says {senator.last}. There's nothing wrong with the light. The man in shirtsleeves looks at it, and at {senator.him}, and shrugs, and it goes out.\n\nWhen they've carried the easel off, with its face to the wall, {senator.he} comes round the bench and gives you the piece of paper. It has one line on it, in somebody else's writing. It's about your mother. "We're even," {senator.he} says. You say that you can count.`], `The red light goes out. The man in shirtsleeves straightens his back, and says that they've gone over to a woman who's making an omelette. The whole country has.\n\n{senator.last} looks at the light, and puts two fingers in {senator.his} breast pocket. {senator.He} comes round the bench and gives you the paper. "You'd better have this," {senator.he} says. You don't read it until you're on the stairs. It has one line on it, in somebody else's writing. It's about your mother.`],
      does: [reckoned, new Keeps('off', 'yes'), new Esteem('senator', 'v2_cam_quiet', 20), new Name('cunning', 5), new Heat(-4), new Tally(`[swap:yes? {them.boss} will never know how close it was.|Nobody in this country could say what you look like.]`), new Tally(`[mum? {mum.first} saw all of it. She thought that you spoke very nicely.|You've still got the paper.]`)] },
    missing: { word: 'One short', good: true, words: `You can hear it go across the room, row by row, like people sitting down. {them.boss}. Then everybody's writing.\n\n{senator.last} is the only one who isn't surprised. {senator.He} has the look of somebody who's been told in confidence. The gavel comes down, and there's a point of order, and the lamp goes out in the middle of it.\n\n{senator.He} never did unfold that piece of paper. By five o'clock there isn't an outfit in the city that hasn't counted the boxes for itself.`,
      does: [reckoned, new Name('cunning', 12), new Heat(18, 'drew'), new Slight('senator', 'v2_cam_short', 10), new Dread('drew', 'v2_cam_drew', 16), new Wound('drew', 'v2_cam_drew', 14), new Tally(`{drew.name} drew it for them, and thought that nobody would count.`), new Tally(`It was on the front page, with a hole in it, and a question mark in the hole.`)] },
    named: { word: 'A name', words: [['named:elder', `It isn't loud. {senator.last} writes it down, and turns the paper round, so that you can see how {senator.he}'s spelt it. "No further questions," {senator.he} says.\n\nIn a house that you know well somebody has got up and turned off the set. {elder.He} sits for a time, and looks at the small white dot in the middle of it, until that's gone as well.`], ['named:drew', `It isn't loud. {senator.last} has gone quite white. {senator.He} writes it down, very slowly, because {senator.he} knows how it's spelt already. "No further questions," {senator.he} says.\n\nThat's the name of whoever drew {senator.his} chart, and now it's in the record, and {senator.he} put it there {senator.self}.`], ['named:dead', `{senator.last} writes it down, and underlines it twice. The machine goes in on it. "No further questions," {senator.he} says, and {senator.he} looks ten years younger.\n\nIt's in all the evening papers, with an arrow. It's nearly midnight before a marshal rings {senator.him} up to ask where he's to serve the warrant. He's been given a plot, and a row.`], ['named:me', `[green:yes? {senator.last} looks at you, over the pencil. You're {you.age}. "You," {senator.he} says. "Since when?" You say that it was a slow week.|Nobody breathes. {senator.last} looks at you, over the pencil, and it isn't until {senator.he}'s written it down that {senator.he} sees you weren't joking.]\n\n{senator.He} shook hands on a name, and that's a name. The paper stays where it is.`]],
      does: [reckoned, new Tally(`The folded paper stayed in {senator.his} pocket.`), new Tally(`[named:dead? {dead.name} is wanted for questioning.|It's in the record, and there isn't a rubber for that.]`)] },
    laugh: { word: '(Laughter.)', good: true, words: `It gets {senator.him} on the fourth one. {senator.He} holds it for as long as {senator.he} can. Then {senator.he} puts {senator.his} hand over {senator.his} face, and {senator.his} shoulders go, and {senator.he} has to be given water, and the water makes it worse.\n\nThe committee stands adjourned. On the front page the next morning there's a Senator of the United States with tears running down {senator.his} face, and you beside {senator.him}, looking concerned. {senator.He} sees it before {senator.he}'s had {senator.his} coffee.`,
      does: [reckoned, new Name('cunning', 5), new Slight('senator', 'v2_cam_laugh', 26), new Keeps('sore', 'yes'), new Heat(3), new Tally(`{senator.name} will never forgive you for it.`), new Tally(`The typist put it in brackets.`)] },
    caught: { word: 'Under oath', good: false, words: `"Would you say that again?" says {senator.last}. {senator.He} says it kindly. You say it again.\n\nThe typist reads it back, from this morning and from now, in the same flat voice, one after the other. The country looks at you, and at what {senator.he}'s holding, and at you. Nobody laughs. You can hear a set being turned off in the next room.`,
      does: [reckoned, new Heat(18), new Name('honour', -12), new Name('cunning', -4), new OutfitHeat(5), (s) => { const o = mine(s.w); if (o && casesAgainst(s.w, o.id).length < 3) openCase(s.c, 'federal', o, 'something sworn on television that wasn\'t so'); }, new Tally(`They've sent the record to a prosecutor, with two lines marked in red.`)] },
    contempt: { word: 'Contempt', good: false, words: `That was the last of the pencils. {senator.last} looks at the pieces, and then {senator.he} says something that they can't print, and the machine has got all of it.\n\n{marshal.last} takes you down in the service lift. You're the guest of the United States until a lawyer has found a judge, and that's half past ten the next morning. {marshal.last} wants to know if you'd sign something for a friend of his.`,
      does: [reckoned, new Heat(10), new Name('menace', 4), new Slight('senator', 'v2_cam_temper', 14), new Tally(`You spent a night downtown, for contempt.`), new Tally(`{senator.name} has had to write to fourteen churches.`)] },
  },
  seats: (s) => [{ id: s.n('senator') }, { id: s.n('dairy') }, ...(s.x.ready === 'lawyer' ? [{ id: s.n('lawyer') }] : []), ...(s.x.mumat === 'here' ? [{ id: s.n('mum') }] : []), { id: s.n('pal') }, { id: s.n('marshal') }],
  drawn: (s) => ({
    view: VIEW[s.v.beat] ?? (s.v.end === 'quiet' ? 'dark' : 'bench'), lamp: s.g('ohio') > 0 && s.at !== 6 && s.v.end === undefined, left_: Math.ceil(s.g('pencils') / 20), down: DOWN.includes(s.v.beat), folded: !['lasthere', 'lasthome', 'lastgone'].includes(s.v.beat) && s.v.end === undefined,
    cloth: s.x.lie_cheese === 'yes' && s.x.lie_pal !== 'yes' && s.seen('back') ? (s.x.ate === 'yes' ? 'rind' : 'off') : 'on', counted: s.seen('lunch:ring') ? count(s) : 0, chart: charted(s.w, s.x.them).map((id) => outfitName(s.w, id).replace(/^the /i, '').replace(/ (family|gang|combination|bank|crew|outfit|mob|lads|boys)$/i, '')),
    seats: { senator: { id: s.n('senator') }, dairy: { id: s.n('dairy') }, pal: { id: s.n('pal') }, ...(s.x.ready === 'lawyer' ? { lawyer: { id: s.n('lawyer') } } : {}), ...(s.x.mumat === 'here' ? { mum: { id: s.n('mum') } } : {}) },
  }),
  // with a lawyer beside him he says the sentence, as he's paid to. With a box of receipts he's careful, and with neither he's good company
  sense: (s, open) => {
    const take = (...ks: string[]) => ks.find((k) => open.includes(k)) ?? open[open.length - 1], b = s.v.beat, law = s.x.ready === 'lawyer', odd = s.n('senator') % 2 === 1;
    if (b === 'lunch') return law ? take('ring', 'air', 'cloth') : take('stairs', 'easel', 'ring', 'cloth');
    if (b === 'ring') return law ? 'bet' : 'who';
    if (b === 'stairs') return take('mother');
    if (law && open.includes('forty')) return 'forty';
    if (law && open.includes('fifth')) return 'fifth';
    if (b === 'folder') return s.x.small === 'yes' ? take('three', 'all') : take('fifth');
    if (b === 'chart') return s.x.looked === 'yes' && (odd || s.x.ready === 'suit') ? take('missing') : take('neat', 'spell');
    if (b === 'who') return s.x.ready === 'books' ? take('pocket') : take(`o${s.n('them')}`, 'back');
    if (!law && s.x.ready === 'suit') { const k = ['cheese', 'ate', 'yours', 'cards', 'geese', 'buy'].find((q) => open.includes(q)); if (k && s.g('pencils') > 40 && odd) return k; }
    return take('people', 'ate', 'mine', 'books', 'price', 'first', 'paper', 'alone', 'friend', 'sorry', 'widow', 'paid', 'go', 'true_', 'geese', 'thank', 'driver', 'told', 'washing', 'close');
  },
  leave: 'Somebody sensible answers the rest for you: plainly, and never against a pencil that has been put down.',
  walk: { end: 'home', tip: 'Get up, and go home. Nobody does that. There\'d be a letter about it.', sure: 'In front of the whole country?' },
  arranges: (c) => arranged(c),
  tune: 'press', gives: ['swap', 'senator', 'oldman', 'pal', 'drew', 'them', 'mum', 'driver', 'wife', 'marshal', 'dairy', 'elder', 'six', 'driven', 'named', 'off', 'sore', 'asked', 'kept', 'mumat', 'dead'],
  memories: {
    v2_cam_marshal: '{who} told the whole country in {yr} that {you} had had some of the cheese.', v2_cam_milk: '{who} stood up for cheese in front of the Senate in {yr}, and {you} has never forgotten it.', v2_cam_named: '{who} said {your} name to the whole country in {yr}.',
    v2_cam_friend: '{who} was asked about {you} in front of the whole country in {yr}, and said that they were friends.', v2_cam_never: '{who} told the whole country in {yr} that they\'d never met.', v2_cam_cards: '{who} told the whole country in {yr} that {you} can\'t play cards.',
    v2_cam_alone: '{who} was asked about {you} in front of the whole country in {yr}, and took all of it.', v2_cam_he: '{who} told the whole country what {you} did in {yr}, with {you} sitting under the set.', v2_cam_fifth: '{who} was asked about {you} in {yr}, and wouldn\'t say. Everybody drew their own conclusions.',
    v2_cam_guilt: '{who} heard {you} decline to answer, over and over, in {yr}, and drew a conclusion.', v2_cam_broke: '{who} shook hands with {you} on a name in {yr}, and did not get one.', v2_cam_ate: '{who} and {you} ate Exhibit One, in {yr}, with a penknife.', v2_cam_stairs: '{who} and {you} sat on some back stairs in {yr}, and talked about a question.', v2_cam_yours: '{who} asked {you} on some back stairs in {yr} what {your} mother thought.', v2_cam_home: '{who} got up in front of the whole country in {yr}, and went home.',
    v2_cam_rind: '{who} never said in {yr} who had helped with the cheese. It was {you}.', v2_cam_sake: '{who} told a lie for {you} in {yr}, on television, and was caught, and said why.', v2_cam_page: '{who} tried to let {you} off a debt in {yr}. {you} sent the page back.', v2_cam_finish: '{who} let {you} finish, in {yr}. It took an hour and a half.',
    v2_cam_stand: '{you} told the whole country in {yr} what {who} had done for {you}, and {who} let it stand.', v2_cam_deny: '{who} said in {yr} that {you} was mistaken. {you} said so too.', v2_cam_asked: '{who} asked after {your} stairs in {yr}, in front of the Senate.', v2_cam_collar: '{who} did up {your} collar in {yr}, on television.',
    v2_cam_right: '{who} told the Senate in {yr} that the chart was about right.', v2_cam_kept: '{who} could have ruined {you} in {yr}, and said that it was a mistake in the counting.', v2_cam_liked: '{who} answered {you} in {yr}, and {you} has thought about it since.', v2_cam_told: '{who} sat {you} down one Sunday in {yr}, and said it.',
    v2_cam_her: '{who} let {you} hear from somebody\'s mother in {yr}.', v2_cam_cheese: '{who} was in cheese, in {yr}. {you} will tell anybody.', v2_cam_forty: '{who} wouldn\'t say in {yr} what {you} thought that {who} did.', v2_cam_quiet: '{who} was so dull in {yr} that {you} didn\'t have to ask it.', v2_cam_short: '{who} counted the boxes in {yr}, in front of the whole country.',
    v2_cam_drew: '{you} left somebody off a chart in {yr}, and {who} counted.', v2_cam_laugh: '{who} made {you} laugh in {yr}. It was on the front page.', v2_cam_temper: '{you} lost {your} temper with {who} in {yr}, on television.',
  },
});

/** Half an hour goes by. After the second time they put the light on again. */
function picked(s: Stage) { s.x.picks = s.n('picks') + 1; if (s.n('picks') >= 2) (s as Play).pass(); }
function folded(s: Stage) { s.x.folded = 'yes'; (s as Play).note('The paper in {senator.last}\'s pocket is a question about your mother. {senator.He}\'ll have to ask it, if anybody\'s still watching at ten to four.', s.p('senator')?.id); }
/** Whoever has come from somewhere else for this: the Senators, the marshal, and two people in Ohio, who have never been to New Harrow. */
export function comeFrom(c: Ctx, x: Cast): Cast {
  const { w } = c, far = (id: number, where_: string) => { const p = w.people[id]; p.away = { since: w.day, until: w.day + 60 * 365, why: 'home', where: where_ }; return id; };
  // the clean young prosecutor of the thirties, if he's about and not too old for it. He keeps his rooms here afterwards, since it's his state
  const young = P(w, metIn(w, 'v2_cleanman', 'young')); if (x.senator === undefined && free(w, young) && w.day - young.born < 66 * 365) x.senator = young.id;
  x.senator ??= arrival(c, { role: 'politician', ages: [38, 50], sex: 'm' }); x.dairy ??= arrival(c, { role: 'politician', ages: [71, 77], sex: 'm' }); x.marshal ??= arrival(c, { role: 'guard', ages: [34, 52], sex: 'm' });
  const fresh = [x.dairy, x.marshal, x.senator].filter((id) => id !== young?.id);
  if (x.driver === undefined) { x.driver = far(arrival(c, { role: 'dockworker', ages: [31, 44], sex: 'm' }), 'Ohio'); const he = w.people[Number(x.driver)]; x.wife = far(arrival(c, { role: 'homemaker', ages: [28, 40], sex: 'f' }), 'Ohio'); fresh.push(x.driver, x.wife); const she = w.people[Number(x.wife)]; he.spouse = she.id; she.spouse = he.id; she.last = he.last; he.wedOn = she.wedOn = w.day - 9 * 365; }
  for (const id of fresh) unlike(c, Number(id), x);
  return x;
}
/** Something for it to be about: half of the time somebody owes him something large, and once in a while he's been in the paper. */
export function arranged(c: Ctx) {
  const { w, rng } = c, you = me(w), old = Object.values(w.people).filter((p) => free(w, p) && p.houseId !== you.houseId && p.outfitId === null && w.day - p.born > 58 * 365);
  if (old.length && rng.chance(0.55)) { const p = rng.pick(old); const f = grantFavour(c, you, p, 'large', 'put him into the hospital under the name of somebody who had paid'); f.day = Math.max(you.born + 16 * 365, w.day - 9 * 365); }
  if (rng.chance(0.4)) chron(w, { kind: 'life', text: `${you.first} ${you.last} pulled two people out of a fire on Alexander Walk, and went back for a birdcage. The bird is doing well.`, people: [you.id], houses: [you.houseId], weight: 2, public: true });
}
