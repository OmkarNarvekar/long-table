// The letters of the corner: somebody is waiting, somebody is coming, somebody has noticed. A letter that only says that there is
// something to see to has `corner` for an answer, and the page opens on it (Decision.tsx). Most are cards. The ones about the evening at
// the table, a raid on one of his places and the name that he has are live cards: what can be answered is whatever is so when it is read.
import { director, type Part } from '../director';
import { asWritten, Caught, EVENT, Reckoning, Summons } from '../cards/formula';
import { Live, Notice, type LiveDef } from '../cards/live';
import type { Stage } from '../cards/stage';
import { NotePart } from '../directors/parts';
import { evOpt as opt, raise } from '../events';
import { He, he, him, his, nm, numberWord } from '../text';
import type { DecisionOption, Person, Venue, World } from '../types';
import { age, has, isAlive, loyalty, P, type Ctx } from '../world';
import { dateOf, fmtMonth, MONTHS } from '../calendar';
import { ABOUT, ABOUT_LIGHT, ABOUT_NOTHING, EMPTY, HEADED, LATER, LET_GO, NO_HURRY, PLAYED_HEADED, ROLL_ALL_LAST, ROLL_ALL_NEW, ROLL_LAST, ROLL_NEW, ROLL_STILL, ROOM, SEATED, TOO_MANY, URGENT, URGENT_HEADED, type Line, type Room, type Seat } from './asks';
import { found, moneyHooks, soldOut, angleOf } from './money';
import { about, courtHooks, familiar, isLight, lineOf, mannerWord, playTable, tell } from './court';
import { ownerOf, ownerSnaps, placeHooks } from './places';
import { $, cap, cornerOf, deed, era, fresh, lim, me, odds, oldMan, pct, purse, SEATS, spend } from './kit';
import { Angled, CornerCard, go, goThere, keep, Kind, Kept, Named, names, Offered, Spot, then, Told } from './letterkit';
import { holdHooks, offerOf } from './holdings';
import { applyFall, dinner, nameHooks, ride, RULES, wouldFollow, writeRule } from './name';
import { wireWarned } from '../warned';
import { backOdds, ownPlaces, raidLead, raidLetters, raidOf, raidView, takeBack, venueOf } from './raids';
import { TYPES, type TypeDef } from './types2';
import type { Raid, TypeKey, Waiting } from './types';

/** Somebody has looked a place over, and nobody knows who. */
const LOOKED = [
  'There was a stranger at {place} who asked what time it shut, and how many doors it had. Nobody counts doors for his health. You don\'t know whose man he was.',
  'A man in new shoes has stopped outside {place} three nights running to tie his lace. He looks at the hinges while he\'s down there. You don\'t know whose man he is.',
  'Somebody walked the length of {place} and back, on the other side of the road, moving his lips. The boy says that he was counting. You\'d know him again, but you don\'t know who sent him.',
  'Two men had a flat tyre outside {place}, and took an hour over it. Somebody went to help, and there was nothing wrong with the tyre. You don\'t know who they\'re with.',
  'Whoever rang {place} last night asked how many would be working on Friday, and after that he asked what sort of place it was. He didn\'t leave a name.',
  'A coat was left at {place} on Tuesday, and nobody has come back for it. There was a drawing of the place in the pocket, with the doors marked. There was no name in the collar.',
];
/** It has been called off, for all that he'll ever hear of it. */
const CAME_TO_NOTHING = ['Whoever it was has found something else to do.', 'They got as far as the corner, somebody says, and stopped to argue about it, and went home.', 'Nobody has asked about the doors for a month. You had the locks changed for nothing.'];

const venue = () => new Spot(), told = () => new Told();
/** The words are chosen when the letter is raised, so that it says the same thing however often it is read. */
const chosenOnce = (key: string, list: readonly string[]): Part => new NotePart((c) => fresh(c, key, list));

// ---------------------------------------------------------------- the evening at the table

/** Somebody who is there, and all that a line could ask about him. */
interface Here { x: Waiting; p: Person; s: Seat }
/** The room as he comes in, and everybody who is in it for him. The new ones came on the day that the month's pot was put on. */
function tonight(w: World, waiting: readonly Waiting[]): { r: Room; l: Here[] } {
  const k = cornerOf(w), { y, m, d } = dateOf(w.day), pot = (k.stand ?? w.day + 30) - 30, r: Room = { m, d, y, n: waiting.length, at: ownPlaces(w).find((v) => v.hood === k.hood)?.kind ?? 'stool', mass: w.hoods[k.hood].heritage.some((h) => h === 'italian' || h === 'irish' || h === 'puertorican') };
  return { r, l: waiting.flatMap((x) => {
    const p = P(w, x.who); if (!p) return [];
    return [{ x, p, s: { r, age: age(w, p), role: p.role, is: (...t: string[]) => t.some((q) => has(p, q)), still: x.since < pot, last: !!x.warned, again: x.was !== undefined, k: x.back ? (x.back.k === 'stood' ? 'door' : 'back') : x.k.startsWith('n:') ? 'need' : x.k.startsWith('q:') ? 'quarrel' : 'case', light: isLight(x) } }];
  }) };
}
/** A line about one of them, whoever it is so of. */
function ofOne(c: Ctx, key: string, list: readonly Line<Seat>[], l: readonly Here[]): { text: string; of: Here } | undefined {
  const line = lineOf(c, key, list, (so) => l.some((h) => so(h.s))), so = list.find(([, t]) => t === line)?.[0], can = l.filter((h) => !so || so(h.s));
  if (line === undefined || !can.length) return undefined;
  const of = c.rng.pick(can), back = of.x.back; return { of, text: tell(line, of.p, P(c.w, of.x.about), '', { age: numberWord(of.s.age), a: about(c.w, of.x) ?? '', then: back ? fmtMonth(back.day) : '' }) };
}
/** Some of them by name, in a sentence that goes by how many there are. */
function called(c: Ctx, line: string, l: readonly Here[], more: Record<string, string> = {}): string {
  const one = l.length === 1, p = l[0].p, m: Record<string, string> = { N: names(c, l.map((h) => h.x)), n: nm(p), He: one ? He(p) : 'They', he: one ? he(p) : 'they', him: one ? him(p) : 'them', his: one ? his(p) : 'their', ...more };
  return line.replace(/\[([^|\]]*)\|([^\]]*)\]/g, (_, a: string, b: string) => (one ? a : b)).replace(/\{(\w+)\}/g, (_, k: string) => m[k] ?? '');
}
/** What the evening looks like: the day, or one of the people in it; then who can't come again, who has come back, and who is new; and what one of them wants. */
function evening(c: Ctx, waiting: readonly Waiting[]): string {
  const { w } = c, { r, l } = tonight(w, waiting); if (!l.length) return fresh(c, 'empty', EMPTY);
  const count = numberWord(r.n), next = MONTHS[(r.m + 1) % 12], seated = c.rng.chance(0.4) ? ofOne(c, 'seat', SEATED, l) : undefined;
  const last = l.filter((h) => h.s.last), still = l.filter((h) => h.s.still && !h.s.last), late = [...last, ...still], come = l.filter((h) => !late.includes(h) && h !== seated?.of);
  const out = [seated?.text ?? (lineOf(c, 'room', ROOM, (so) => so(r)) ?? '').replace('{count}', count)], head = (t: string) => t.split(' ')[0];
  // no two of the sentences begin in the same way
  const add = (key: string, list: readonly string[], of: readonly Here[], more?: Record<string, string>) => { const l = list.filter((t) => t[0] === '{' || !out.some((o) => head(o) === head(t))); if (of.length) out.push(called(c, fresh(c, key, l.length ? l : list), of, more)); };
  if (last.length === l.length && l.length > 1) add('all.last', ROLL_ALL_LAST, last); else add('last', ROLL_LAST, last, { month: next });
  add('still', ROLL_STILL, still);
  if (late.length || seated) add('new', ROLL_NEW, come, { count }); else add('all.new', ROLL_ALL_NEW, come);
  // what one of them has come about: somebody new, if there is anybody
  const words = () => out.join(' ').split(' ').length, quiet = l.filter((h) => h !== seated?.of), h = c.rng.pick(quiet.filter((q) => !q.s.still).length ? quiet.filter((q) => !q.s.still) : quiet.length ? quiet : l), a = about(w, h.x);
  if (h !== seated?.of && words() < 46) { if (a) add('about', h.s.light ? [...ABOUT, ...ABOUT_LIGHT] : ABOUT, [h], { a }); else add('about.no', ABOUT_NOTHING, [h]); }
  if (l.length > SEATS) out.push(lineOf(c, 'many', TOO_MANY, (so) => so(r)) ?? '');
  else if (!last.length && words() < 40) add('wait', NO_HURRY, l, { month: MONTHS[dateOf(Math.min(...waiting.map((x) => x.until))).m] });
  return familiar(out.join(' '), l.map((q) => q.p));
}

/** Whoever is waiting to be seen. The chairs may be empty by the time that it is read. */
class Table extends Live<Waiting[]> {
  constructor(id: string, def: LiveDef<Waiting[]>) { super(id, { stamp: 'YOUR TABLE', art: 'table', waits: 25, auto: 'usual', post: true, ...def }); }
  protected matter(s: Stage) { return cornerOf(s.w).waiting; }
}
/** To go there, to have it done the usual way, or the third thing. With nobody waiting there is only home. */
const tableAnswers = (s: Stage, waiting: Waiting[], usual: string, third: DecisionOption, home: string): DecisionOption[] => (waiting.length ? [go(), opt('usual', `See them the way that you usually do (${mannerWord(s.w)})`, usual), third] : [opt(home, 'Go home', '')]);
/** What came of leaving them there, or of letting them go. It is told of whoever it mattered to the most. */
const left = (c: Ctx, key: string, list: readonly Line<Seat>[], waiting: readonly Waiting[]): string => { const { l } = tonight(c.w, waiting), last = l.filter((h) => h.s.last); return l.length ? ofOne(c, key, list, last.length ? last : l)?.text ?? '' : ''; };

const WAITING = new Table('cn_waiting', {
  title: ({ c, w }, waiting) => {
    if (!waiting.length) return 'The chairs are empty';
    const { r, l } = tonight(w, waiting), n = numberWord(r.n);
    return called(c, lineOf(c, 't:wait', HEADED, (so) => so(r)) ?? 'Your table', l.slice(0, 1), { Count: `${cap(n)} ${r.n === 1 ? 'person' : 'people'}`, others: numberWord(r.n - 1), month: MONTHS[r.m] });
  },
  words: ({ c }, waiting) => evening(c, waiting),
  choices: (s, waiting) => tableAnswers(s, waiting, 'You see the three who can least wait, and hear how it went.', opt('later', '"They can finish their coffee."', 'Nothing is lost yet.'), 'home'),
  chosen: ({ c }, waiting, k) => (k === 'usual' ? playTable(c) : k === 'later' ? left(c, 'later', LATER, waiting) : ''),
});
const LEAVING = new Table('cn_urgent', {
  title: ({ c }) => fresh(c, 't:urg', URGENT_HEADED),
  words: ({ c, w }, waiting) => {
    const l = tonight(w, waiting).l.filter((h) => h.s.last); if (!l.length) return fresh(c, 'empty', EMPTY);
    const line = fresh(c, 'urg', URGENT.filter(([one]) => !one || l.length === 1).map(([, t]) => t));
    return familiar(called(c, line, l, { month: MONTHS[(dateOf(w.day).m + 1) % 12], since: MONTHS[dateOf(l[0].x.since).m] }), l.map((h) => h.p));
  },
  choices: (s, waiting) => tableAnswers(s, waiting, 'You see as many as you have time for.', opt('let', '"Then they\'ll have to go."', 'They will do something about it for themselves.'), 'let'),
  chosen: ({ c }, waiting, k) => (k === 'usual' ? playTable(c) : k === 'let' ? left(c, 'let', LET_GO, waiting) : ''),
});
/** He had it set to run the way that he usually does, so this is only how it went. */
const PLAYED = new Notice('cn_played', { stamp: 'YOUR TABLE', art: 'table', waits: 60, title: ({ c }) => fresh(c, 't:played', PLAYED_HEADED), words: ({ x }) => String(x.t) });

// ---------------------------------------------------------------- a raid on one of his places

/** The one that is coming, and the place that it is about. It may have come to nothing by the time that it is read. */
interface Trouble { r?: Raid; v?: Venue }
class Raiding extends Live<Trouble> {
  constructor(id: string, def: LiveDef<Trouble>) { super(id, def); }
  protected matter({ w, x }: Stage): Trouble {
    if (x.op === undefined) return { v: venueOf(w, Number(x.venue)) };
    const r = raidOf(w, Number(x.op));
    return { r, v: r && venueOf(w, r.venue) };
  }
}
const RAID = new Raiding('cn_raid', {
  stamp: 'TROUBLE COMING', art: 'street', waits: 25, auto: 'leave',
  cast: { l: chosenOnce('raid', LOOKED) },
  title: ({ w }, { r, v }) => (r && v ? (r.known > 1 ? `${raidLead(w, r) ? nm(raidLead(w, r)!) : 'Somebody'} wants ${v.name}` : `Somebody is looking at ${v.name}`) : 'It came to nothing'),
  words: ({ c, w, x }, { r }) => { const v = r && raidView(w, r); return v ? (v.who ? `${v.who.name}, of ${v.outfit}, means to have ${v.place}. ${v.why ?? ''} ${v.when}` : `${String(x.l).replace('{place}', v.place)} ${v.when}`) : fresh(c, 'raid.off', CAME_TO_NOTHING); },
  choices: ({ w }, { r }) => { const v = r && raidView(w, r); return v ? [go('Everything that you can do about it is there.'), ...(v.answers.some((a) => a.key.startsWith('raid.pit')) ? [opt('pit', 'Leave it to the pit boss', 'He does what he can with who is there.')] : []), opt('leave', '"Let them come."', 'It would be settled by whoever is there on the night.')] : [opt('leave', 'Good', '')]; },
  chosen: ({ c, w }, { r, v }, k) => {
    if (!r) return '';
    const pit = P(w, v?.pit), m = (t: string) => (pit ? tell(t, pit) : '');
    if (k === 'pit') { r.told = 9; return m(fresh(c, 'raid.pit', ['{n} moved the good glasses downstairs, and sent the cat to {his} sister\'s.', '{n} said that {he} had it. {He} took off {his} rings, and put them in the till.', '{n} has asked everybody who works there which hand they write with.'])); }
    return k === 'leave' ? fresh(c, 'raid.leave', ['You had the lock on the back door changed, and left the rest to whoever was there on the night.', 'You told them that it\'d be soon, and to leave the lights on. Somebody asked if there\'d be sandwiches.', 'You had the best chairs carried upstairs. Everybody watched you do it, and nobody asked.']) : '';
  },
});
const LOST = new Raiding('cn_lost', {
  stamp: 'IN THE NIGHT', art: 'alley', waits: 60, auto: 'let',
  cast: { venue: venue(), by: new Named(false, { optional: true }), inside: new Named(false, { optional: true }) },
  title: (_s, { v }) => `You have lost ${v?.name ?? 'the place'}`,
  words: ({ w, x }) => `${x.what}${Number(x.inside) >= 0 && isAlive(P(w, Number(x.inside))) ? ` ${nm(P(w, Number(x.inside))!)} has stayed on under them, and has sent you word. There's a side door.` : ''}`,
  choices: ({ w, x }, { v }) => [opt('now', 'Go straight back', `${pct(backOdds(w, Number(x.venue)))}. They don't know yet where the cups are kept.`), opt('table', 'Ask to sit down with them', `About ${$(era(w, 260 * (v?.tier ?? 1)))}, and ${pct(odds(w, 'presence', 0.2))}.`), go('You have about four months while they are still settling in.'), opt('let', 'Let it go', 'It would be over.')],
  chosen: ({ c, x }, _m, k) => { if (k === 'now' || k === 'table') return takeBack(c, Number(x.venue), k); if (k === 'let') { const co = cornerOf(c.w); co.lost = co.lost.filter((q) => q.venue !== Number(x.venue)); return fresh(c, 'lost.let', ['You walked by it once, on the other side. They\'d changed the curtains.', 'They sent your hat round, in a box. It had been brushed.', 'It\'s busier than it was. People make a point of not telling you.', 'You\'ve still got the key. It\'s in the drawer with the others that don\'t open anything.']); } return ''; },
});
const HELD = new CornerCard('cn_held', {
  stamp: 'IN THE NIGHT', art: 'alley', waits: 60, formula: EVENT,
  cast: { venue: venue(), by: new Named(false, { optional: true }), stood: new Named(false, { optional: true }), dead: new Named(true, { optional: true }), what: told() },
  title: '[venue? They came for {venue}, and went home|They came for the place, and went home]',
  words: '{what}',
  auto: 'quiet',
  answers: {
    widow: {
      if: 'dead', say: 'Look after the family of {dead.full}', hint: 'About {cn_260}. The others will hear of it.',
      does: [({ w }) => { spend(w, Math.min(era(w, 260), Math.max(0, me(w).wealth)), 'for a widow'); deed(w, { love: 9, family: 3 }); }],
      goes: [
        { when: (s) => s.p('dead')?.sex === 'm', ends: 'You went yourself, with your hat in your hand and an envelope in your hat. The widow didn\'t look inside it. She asked you if {dead.he}\'d said anything, and you told her that {dead.he} had.' },
        { ends: 'You went yourself, with your hat in your hand and an envelope in your hat. {dead.His} mother didn\'t look inside it. She asked you if {dead.he}\'d said anything, and you told her that {dead.he} had.' },
      ],
    },
    thank: {
      if: ['!dead', 'stood', (s) => isAlive(s.p('stood'))], say: 'See that {stood.full} is thanked', hint: 'About {cn_80}, in front of everybody.',
      does: [(s) => { const { w } = s, p = s.p('stood')!; spend(w, Math.min(era(w, 80), Math.max(0, me(w).wealth)), `for ${nm(p)}`); cornerOf(w).won[p.id] = w.day + 3650; deed(w, { love: 5 }); }],
      ends: ['You stood up and said {stood.his} name. Everybody in the room clapped, and {stood} looked behind {stood.him} to see who it was for.', 'It was a watch, with the date on the back, and you had {stood} read it out. Everybody in the room has been shown it twice.', 'You poured {stood.him} the first glass out of the good bottle, before anybody else in the room, the priest included. {stood} didn\'t know what to do with it, and drank it.'],
    },
    word: {
      say: 'Let it be known how it went', hint: 'People would think twice. So would your friends.',
      does: [({ w }) => { const co = cornerOf(w); co.hard = Math.min(5, (co.hard ?? 0) + 1); deed(w, { fear: 5, show: 2 }); }],
      ends: ['By the Friday there had been thirty of them, and you\'d done it with a chair.', 'You only told the barber. A woman stopped you on Sunday, and asked which hand it was.', 'The children were playing at it in the street by the weekend. They\'d drawn lots for who had to be the other side.'],
    },
    quiet: {
      say: 'Say nothing, and mop the floor', hint: 'It goes quiet sooner.',
      does: [(s) => { const v = venueOf(s.w, s.n('venue')); if (v) v.heat *= 0.8; }],
      ends: ['It was only a broken window. The insurance man was very interested in how it had been broken from the inside.', 'The floor was done by six, and you opened at nine. The first customer in asked if you\'d been painting.', 'You said that it was the cat, and the policeman took down a description of the cat.'],
    },
  },
});

// ---------------------------------------------------------------- his name

/** What he has come to be called, and what comes of being it. */
class OfHisName extends Live<TypeDef | null> {
  constructor(id: string, def: LiveDef<TypeDef | null>) { super(id, { stamp: 'THE CORNER', ...def }); }
  protected matter({ x }: Stage) { return TYPES[x.t as TypeKey] ?? null; }
}
const FALL = new OfHisName('cn_fall', {
  art: 'street', waits: 60,
  title: (_s, t) => t!.fall.title, words: (_s, t) => t!.fall.text,
  choices: ({ w }, t) => t!.fall.opts.map((o) => opt(o.k, o.label, `${o.hint}${o.cost ? o.cost > 0 ? ` About ${$(era(w, o.cost))}.` : ` About ${$(era(w, -o.cost))} to you.` : ''}`, o.cost && o.cost > 0 && me(w).wealth < era(w, o.cost) ? 'You haven\'t got it' : undefined)),
  auto: (_s, t) => t!.fall.opts[0].k,
  chosen: ({ c, x }, _t, k) => applyFall(c, x.t as TypeKey, k),
});
const RULING = new OfHisName('cn_rules', {
  stamp: 'THE MOUNTAINS', art: 'table', waits: 90, auto: 'none',
  title: 'What everybody will live by',
  words: () => 'There\'s no family in the city now that does anything without wondering what you\'d think of it. They\'ve asked for a meeting. It\'s to be at a hotel in the mountains, with fishing rods in the cars, in case anybody should ask. They want to know how it\'s going to be, and they\'re going to agree to it. You can have one rule. It\'ll last about thirty years.',
  choices: () => [...Object.entries(RULES).slice(0, 5).map(([k, r]) => opt(k, r.label, r.hint)), opt('none', '"Everybody go home and mind his own business."', 'There is no rule, and nobody can say that you made one.')],
  chosen: ({ c }, _t, k) => (k === 'none' ? 'They looked at each other. One of them had brought a pen. There was some very good fishing.' : writeRule(c, k)),
});
const NAMED = new CornerCard('cn_name', {
  stamp: 'THE CORNER', art: 'street', waits: 90, formula: EVENT,
  cast: { t: new Kind(), n: told(), was: new Kind() },
  title: 'They have started to call you “{n}”',
  words: '{t.becomes} [was? They used to say other things about you. {was}, it was. Not now.|You never asked for a name. Nobody does.] {t.opens} {t.shuts}',
  auto: 'wear',
  answers: {
    wear: {
      say: '"I\'ve been called worse."', hint: 'It sticks. More of the people who come to you will be of that kind.',
      does: [({ w, x }) => { const ax = Object.entries(TYPES[x.t as TypeKey].likes).filter(([, n]) => n! > 0.6).map(([a]) => a); deed(w, Object.fromEntries(ax.map((a) => [a, 5]))); }],
      ends: ['You turned round when somebody said it. That\'s all that it takes.', 'Your dentist has used it, and so has his nurse. You\'ve stopped looking round to see who they mean.', 'It was on a cake by the Sunday, in icing. There was a piece left over with half of it on.'],
    },
    laugh: { say: '"Who, me?"', hint: 'You make a joke of it. It would take longer to stick.', does: [({ w }) => deed(w, { love: 4 })], ends: ['You looked over your shoulder for {you.him}, and they laughed. They\'ll say it again tomorrow.', 'You said that they must be thinking of somebody taller. They thought it over, and said no.'] },
    no: { say: 'Let it be known that you don\'t care for it', hint: 'Nobody will say it to your face. They will be a little afraid of you.', does: [({ w }) => deed(w, { fear: 6, love: -2 })], ends: ['It went very quiet. They call you mister now, and they call you the other thing when you\'ve gone round the corner.', 'You said it once, to the barber, and not loudly. He shaved you as if you were made of glass.'] },
  },
});
const HEIR = new CornerCard('cn_heir', {
  stamp: 'THE CORNER', art: 'table', waits: 120, formula: EVENT,
  cast: { t: new Kind(), n: told(), who: new Named(true) },
  title: '[n? The one after “{n}”|{who.His} chair]',
  words: '{t.heir} The chair is where {who.full} left it. There\'s a cushion on it that you never liked.',
  auto: 'same',
  answers: {
    same: {
      say: 'Sit in it', hint: 'People expect you to be the same. Some of them would rather you were.',
      does: [({ w, x }) => { deed(w, Object.fromEntries(Object.entries(TYPES[x.t as TypeKey].likes).filter(([, n]) => n! > 0.3).map(([a]) => [a, 12]))); }],
      ends: 'It was still warm, or you thought that it was. The first of them had started talking before you\'d got the cushion straight.',
    },
    new: {
      say: 'Have it taken out and burned', hint: 'They will have to make up their minds about you from the start.',
      does: [({ w }) => { const a = cornerOf(w).axis; for (const q of Object.keys(a) as (keyof typeof a)[]) a[q] = (a[q] ?? 0) * 0.5; deed(w, { self: 6, reach: 4 }); }],
      ends: 'It burned blue, from the varnish. You bought a plain one. Three people came in that week to look at it.',
    },
  },
});

// ---------------------------------------------------------------- the road

const RIDE = new CornerCard('cn_ride', {
  stamp: 'THE CORNER', art: 'car', waits: 20, formula: asWritten(new Summons('by')),
  title: 'A car has pulled up',
  words: 'It\'s ten at night, and you\'re forty yards from your door. The back window\'s down. There are three of them in it, and you know the one in front; you\'ve had Christmas at his house. “Get in,” he says. “{cn_wants} wants a word.” {cn_otherway} You\'ve got too big too quickly, and somebody has been counting.',
  auto: 'in',
  answers: {
    in: { is: 'please', say: 'Get in', hint: 'You\'d be hurt. You\'d probably live, and they\'d know that you got in.', ...then(({ c }) => ride(c, 'in')) },
    run: { is: 'cool', say: 'Run', hint: '{cn_run}. If they catch you, they will be out of breath and out of temper.', ...then(({ c }) => ride(c, 'run')) },
    talk: { is: 'dare', say: 'Get in, and keep talking', hint: '{cn_talk}. The one in front has a brother who owes you something.', ...then(({ c }) => ride(c, 'talk')) },
  },
});
const lunch = (how: 'loyal' | 'walk' | 'kill') => then((s) => dinner(s.c, how, s.n('boss')));
const DINNER = new CornerCard('cn_dinner', {
  stamp: 'LUNCH', art: 'table', waits: 40, formula: asWritten(new Summons('boss')),
  cast: { boss: new Named() },
  title: 'A table for three o\'clock',
  words: '{boss.full} has asked you to have lunch, just the two of you, at the place by the water that does the clams. {cn_heard} Somebody has pointed out that {boss.he} always sits with {boss.his} back to the window, that the washroom\'s at the rear, and that a man who went to wash his hands at ten past three wouldn\'t see anything at all.',
  auto: 'eat',
  answers: {
    loyal: { is: 'please', say: 'Tell {boss.him} everything, over the fish', hint: 'Your friends would be finished with you. {boss.He} would never doubt you again.', ...lunch('loyal') },
    eat: { is: 'cool', say: 'Have lunch', hint: 'You eat, you pay, and you go home. The question will come round again in some years.', does: [({ w }) => deed(w, { family: 5 })], ends: 'You had the clams. You talked about gardens. At ten past three nobody went anywhere, and you\'ve never been so aware of a clock.' },
    walk: { is: 'offend', say: 'Put your napkin down and walk out for good', hint: 'You start an outfit of your own with those who would follow you: {cn_follow}. There would be a war.', shut: ({ w }) => (wouldFollow(w).length < 2 ? 'Nobody would follow you' : undefined), ...lunch('walk') },
    wash: { is: 'dare', say: 'Get up at ten past three to wash your hands', hint: '{cn_wash}. You would have the chair, or they would have you.', ...lunch('kill') },
  },
});

// ---------------------------------------------------------------- the envelope, the angles and his friends

/** The one above him who had the envelope, and the sum that was made up to him. */
const envelope = (s: Stage) => ({ w: s.w, p: s.p('who')!, e: cornerOf(s.w).env, pl: me(s.w) });
const SHORT = new CornerCard('cn_short', {
  stamp: 'THE ENVELOPE', art: 'envelope', waits: 45, formula: asWritten(new Reckoning('who')),
  cast: { who: new Named() },
  title: ['About the envelope', 'What you send up', 'It has been counted'],
  words: [
    [(s) => age(s.w, s.p('who')!) >= 52, '{who.full} had it on the table in front of {who.him} when you came in. {who.He} hadn\'t opened it. {who.He} had put it on the kitchen scales. “It used to weigh more,” {who.he} said. “I\'m not saying anything. I\'m an old {who.man}, and I\'ve got bad scales.”'],
    '{who.full} asked what you\'d paid for your shoes, and for dinner on Saturday, and wrote the two of them down on the back of your envelope. {who.He} added them up. “It\'s lucky that you don\'t have to live on what\'s in here,” {who.he} said.',
    'They had a game with your envelope last night, says {who.full}. Everybody had to guess what was in it before it was opened, and nobody guessed low enough. It got a big laugh, {who.he} says. {who.He} hasn\'t got one for you.',
    '{who.full} took you for a walk, and counted out loud everybody that you saw spending money. {who.He} had got to ninety by the bridge. “So I must have read your envelope wrong,” {who.he} said. {who.He} had it with {who.him}.',
  ],
  auto: 'own',
  answers: {
    own: {
      is: 'own', say: '"I kept some back. Here it is."', hint: 'About {cn_220}, or all that you have put by. He might forgive a man who says so.',
      does: [(s) => { const { w, p, e, pl } = envelope(s), n = Math.min(Math.max(era(w, 220), Math.round(e.stash * 0.6)), purse(w)), stash = Math.min(e.stash, n); e.stash -= stash; if (n > stash) spend(w, n - stash, 'what was missing'); p.wealth += n; e.sus = Math.max(0, e.sus - 45); e.give = 'all'; pl.standing = Math.max(0, pl.standing - 3); deed(w, { family: 6 }); keep(s, 'sum', $(n)); }],
      ends: ['You put {cn_sum} next to it. {who.full} moved the two of them together with one finger. “There,” {who.he} said. “I knew that I\'d been reading it wrong.” It goes up whole from now on, until you say otherwise.', 'You counted {cn_sum} on to the table, as if it had only been in your other coat. {who.full} said that {who.he} had a coat like that once. It goes up whole from now on, until you say otherwise.'],
    },
    slow: {
      is: 'deny', say: '"It\'s been a slow year."', hint: '{cn_cunning28} that you are believed.',
      goes: [
        { odds: (s) => odds(s.w, 'cunning', 0.28), does: [(s) => { const { e } = envelope(s); e.sus = Math.max(0, e.sus - 20); }], ends: ['You told {who.him} about the rain, the police and the price of veal. {who.He} said that {who.he} remembered years like that, and gave you ten dollars out of it for yourself.', '“It has,” said {who.full}, and told you about {who.his} own. It took until dinner, and you paid for dinner.'] },
        { does: [(s) => { const { e, pl } = envelope(s); e.sus = lim(e.sus + 18, 0, 100); pl.standing = Math.max(0, pl.standing - 7); }], ends: ['{who.full} nodded all the way through. Then {who.he} took a piece of paper out of {who.his} pocket and read you your own figures. They were very good figures. They were better than yours.', '“Slow,” said {who.full}, and called your barber in from the next room. The barber wouldn\'t look at you. He says that you\'ve been tipping like a wedding.'] },
      ],
    },
    hot: {
      is: 'stand', say: '"Then count it again."', hint: 'You could laugh it off with {who.him}, or not.',
      goes: [
        { when: (s) => loyalty(s.w, s.n('who'), s.you.id) > 20, does: [(s) => { const { w, e } = envelope(s); e.sus = Math.max(0, e.sus - 12); deed(w, { show: 2, self: 2 }); }], ends: ['There was a terrible silence. Then {who.full} laughed until {who.he} had to be thumped on the back. {who.He} has told everybody. {who.He} does your voice.', '{who.full} did count it again, all of it, wetting {who.his} thumb. Then {who.he} gave you one back, for the cheek.'] },
        { does: [(s) => { const { w, e, pl } = envelope(s); e.sus = lim(e.sus + 22, 0, 100); pl.standing = Math.max(0, pl.standing - 9); deed(w, { self: 5, family: -8 }); }], ends: '{who.full} didn\'t laugh. {who.He} said that {who.he} would do that.' },
      ],
    },
  },
});
const unrun = (s: Stage) => { const q = angleOf(s.w, s.n('k')); return !!q && !q.a.open; };
const START = '“{k.do}.” {k.odds}, about {k.cost} to start, and about {k.pay} a month.';
const ANGLE = new CornerCard('cn_angle', {
  stamp: 'AN ANGLE', art: 'piers', waits: 60, formula: EVENT,
  cast: { k: new Angled() },
  title: '[k? {k}|Somebody else thought of it]',
  words: [
    ['!k', 'It was a good idea. It was so good that it has been done.'],
    ['k', '{k.tell} Nobody else has seen it yet. It\'ll be there until {k.until}, or until somebody does.'],
    ['k', '{k.tell} It won\'t keep past {k.until}.'],
    ['k', '{k.tell} You looked round to see who else had heard. There was only the cat. Call it {k.until}, before somebody tells the cat.'],
    ['k', '{k.tell} If you say nothing to the barber, you\'ve got it to yourself till {k.until}.'],
    ['k', '{k.tell} So that\'s two of you who know. By {k.until} it\'ll be all of them.'],
    ['k', '{k.tell} You wrote it down on a matchbook, and “{k.until}” under it, and put that in your other pocket.'],
  ],
  auto: 'later',
  answers: {
    corner: goThere([[(s) => !!oldMan(s.w), `${START} You can tell the old man, or not.`], [(s) => !oldMan(s.w), START]], { if: unrun }),
    later: { say: [[unrun, 'Turn it over in your mind'], [(s) => !unrun(s), 'Well']], hint: [[unrun, 'It stays on the Corner until then.']], ends: '' },
  },
});
const COPIED = new CornerCard('cn_copied', {
  stamp: 'AN ANGLE', art: 'street', waits: 60, formula: EVENT,
  cast: { k: new Angled() },
  title: '[k? {k}|It]: they have caught on',
  words: [
    ['!k', 'It had a good run.'],
    ['k', '{k.copy} It has made you {k.made}, and it will make less than half as much from now on. You could sell it while it still looks like something.'],
    ['k', '{k.copy} You\'ve had {k.made} out of it. A month of it is worth less than half of what it was, and there are still people who haven\'t heard, and one of them might buy it.'],
    ['k', '{k.copy} That was {k.made}, all told. You can keep it for less than half as much, or find somebody who only knows what it used to pay.'],
  ],
  auto: 'ok',
  answers: { corner: goThere('You can sell it there.'), ok: { say: 'It was good while it lasted', ends: '' } },
});
const informed = (how: string) => then((s) => soldOut(s.c, s.n('who'), how));
const SOLD = new CornerCard('cn_sold', {
  stamp: 'YOUR FRIENDS', art: 'telephone', waits: 30, formula: asWritten(new Caught('who')),
  cast: { who: new Named() },
  needs: ['people of his own'],
  title: '{who.full} has been talking',
  words: 'You hadn\'t seen {who.him} for a while, and you\'d wondered. {who.full} has told {who.his} own people about your suppers, and {who.he} has told them as if they\'d been your idea. It\'ll be across the river by Friday, and with your own people by Sunday.',
  auto: 'let',
  answers: {
    pay: { is: 'spare', say: 'Pay to have it forgotten', hint: 'About {cn_260}. It would mostly work.', ...informed('pay') },
    kill: { is: 'punish', say: 'Go and see {who.him}', hint: '{cn_nerve30}. It would be a murder, and {who.he} is somebody\'s man.', ...informed('kill') },
    let: { is: 'leave', say: 'Let it come', hint: 'Your old man would hear most of it.', ...informed('let') },
  },
});
const asked = (how: string) => then((s) => found(s.c, s.n('who'), how));
const FOUND = new CornerCard('cn_table_found', {
  stamp: 'YOUR FRIENDS', art: 'bar', waits: 45, formula: asWritten(new Reckoning('old')),
  cast: { who: new Named(false, { sex: 'm' }), old: new Named(true) },
  title: 'Who you have been eating with',
  words: '{old.full} poured you a glass first. “A man I know was at the pictures,” {old.he} said, “and he saw you in the third row, next to {who.full}. Now, I like the pictures. What was it about?”',
  auto: 'swear',
  answers: {
    swear: { is: 'own', say: 'Swear to it that you will never see any of them again', hint: 'You would have to mean it. They would all be gone.', ...asked('swear') },
    lie: { is: 'deny', say: '"He\'s trying to sell me a horse."', hint: '{cn_cunning25} that it holds.', ...asked('lie') },
    stand: { is: 'stand', say: '"He\'s a friend of mine."', hint: 'Your friends would hear that you said so. So would everybody else.', ...asked('stand') },
  },
});

// ---------------------------------------------------------------- his places

/** Is it still his name over the door? */
const keeper = (s: Stage) => { const v = venueOf(s.w, s.n('venue')), p = v && ownerOf(s.w, v); return !!p && p.id === s.n('who'); };
const gone = (s: Stage) => !keeper(s);
const snapped = (how: string) => then((s) => ownerSnaps(s.c, s.n('venue'), how));
const OWNER = new CornerCard('cn_owner', {
  stamp: 'THE CORNER', art: 'door', waits: 30, formula: asWritten(new Reckoning('who')),
  cast: { venue: venue(), who: new Named() },
  title: [[keeper, '{who.full} is standing on the corner'], [gone, 'The name over the door']],
  words: [[keeper, 'It\'s {who.his} name over the door at {venue}. {who.He} went out this morning without a coat and left the till open, and {who.he}\'s been on the corner for an hour, across from the station house, looking at the lamp. One of the boys is with {who.him}. He says that {who.he} isn\'t crying. {who.He} only keeps saying what the place used to take on a Saturday.'], [gone, 'The shop was empty, and the bell was gone.']],
  auto: 'let',
  answers: {
    let: { is: 'own', say: [[keeper, '"Tell them to leave the till alone."'], [gone, 'Go home']], hint: [[keeper, 'The squeezing stops. {who.He} would remember it.']], ...snapped('let') },
    pay: { is: 'pay', if: keeper, say: 'Send {who.him} somewhere quiet', hint: 'About {cn_200}. There would be another name over the door.', ...snapped('pay') },
    walk: { is: 'stand', if: keeper, say: 'Go down and walk {who.him} home', hint: '{cn_nerve30}. If it goes wrong, {who.he} crosses the road.', ...snapped('walk') },
  },
});
const THEFT = new CornerCard('cn_theft', {
  stamp: 'THE CORNER', art: 'bar', waits: 60, formula: EVENT,
  cast: { venue: venue() },
  title: '[venue? It is short at {venue}|It is short at the place]',
  words: [
    'It was short on Friday, and it was short on the Friday before. It isn\'t much. It\'s just more than anybody could drop. [venue? {venue}|The place] has only so many people in it, and you know all of their mothers. It\'ll go on until you find out who it is, and you\'ll hear a bit more every month.',
    'You counted it, and then you sent out for a coffee and counted it again. Somebody at [venue? {venue}|the place] has been taking a little off every week, and never a round sum. That\'s what gave it away. You\'ll hear a bit more every month, for as long as it goes on.',
  ],
  auto: 'wait',
  answers: {
    corner: goThere('What is known so far is there, and everybody who works in the place.'),
    wait: { say: 'Say nothing, and watch', hint: 'There will be more to go on next month.', ends: ['You counted it yourself, and put it back as you\'d found it.', 'You said that it must have been your own adding up. Everybody was very kind about it, and one of them was relieved.'] },
  },
});

// ---------------------------------------------------------------- his clean money

const OPEN = (s: Stage) => !!offerOf(s.w, s.n('k'));
const CHANCE = new CornerCard('cn_chance', {
  stamp: 'A CHANCE', art: 'street', waits: 60, formula: EVENT,
  cast: { k: new Offered() },
  title: '[k? {k}|Somebody else got there]',
  words: [
    ['!k', 'It would have been a sound thing to do. Somebody else has done it.'],
    ['k', '{k.tell} {k.pays} It will be there until {k.until}.'],
    ['k', '{k.tell} Nobody is making anybody. It is {k.risk}, and {k.pays} There is time to think until {k.until}.'],
    ['k', '{k.tell} It would be about {k.cost} for a piece that is not too small and not too large. You have until {k.until}, and then it will be somebody else\'s.'],
    ['k', 'You were not looking for it. It was put in front of you at the end of a dinner, between the fruit and the coffee. {k.tell} {k.pays} Until {k.until}.'],
  ],
  auto: 'later',
  answers: {
    corner: goThere([[OPEN, 'Look into it first, if you like. Then put in a little, or a great deal, or nothing. It is clean money whatever it is, and nobody above you has a say in it.']], { if: OPEN }),
    later: { say: [[OPEN, 'Turn it over in your mind'], [(s) => !OPEN(s), 'Well']], hint: [[OPEN, 'It stays on the Corner until then.']], ends: '' },
  },
});
const QUIET = new CornerCard('cn_quiet', {
  stamp: 'YOUR MONEY', art: 'telephone', waits: 60, formula: EVENT,
  cast: { k: new Kept() },
  title: '[k? {k}|What you put away]',
  words: [
    ['!k', 'It had been put away, and then it had been dealt with.'],
    ['k', '{k.tell} You put in {k.put}. It is worth {k.worth} now, and it has paid {k.made} since you began. {k.pays}'],
    ['k', '{k.tell} That is {k.put} that went in and {k.made} that has come out, and what is left is worth {k.worth}. {k.pays}'],
    ['k', 'They telephoned you about it at supper, and you took it in the hall. {k.tell} It is worth {k.worth} against {k.put}. {k.pays}'],
  ],
  auto: 'ok',
  answers: { corner: goThere('You can sell it there, or leave it. Whatever it is worth is only on paper until you do.'), ok: { say: 'There is nothing to be done tonight', ends: '' } },
});
export const CORNER_LETTERS = [WAITING, LEAVING, PLAYED, RAID, HELD, LOST, NAMED, FALL, HEIR, RIDE, DINNER, RULING, SHORT, ANGLE, COPIED, SOLD, FOUND, OWNER, THEFT, CHANCE, QUIET];
export function wireCorner() {
  raidLetters.raise = raise; nameHooks.raise = raise; courtHooks.raise = raise; moneyHooks.raise = raise; holdHooks.raise = raise; placeHooks.raise = raise;
  wireWarned();
  director.add(...CORNER_LETTERS);
}
