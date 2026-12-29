// The letters of the corner: somebody is waiting, somebody is coming, somebody has noticed. A letter that only says that there is
// something to see to has `corner` for an answer, and the page opens on it (Decision.tsx). Most are cards. The ones about the evening at
// the table, a raid on one of his places and the name that he has are live cards: what can be answered is whatever is so when it is read.
import { director, type Part } from '../director';
import { Caught, EVENT, Reckoning, Summons } from '../cards/formula';
import { Live, Notice, type LiveDef } from '../cards/live';
import type { Stage } from '../cards/stage';
import { NotePart } from '../directors/parts';
import { evOpt as opt, raise } from '../events';
import { nm } from '../text';
import type { DecisionOption, Venue } from '../types';
import { isAlive, loyalty, P, type Ctx } from '../world';
import { fmtMonth } from '../calendar';
import { found, moneyHooks, soldOut, angleOf } from './money';
import { courtHooks, mannerWord, playTable } from './court';
import { ownerOf, ownerSnaps, placeHooks } from './places';
import { $, cornerOf, deed, era, fresh, lim, me, odds, oldMan, pct, purse, spend } from './kit';
import { Angled, CornerCard, go, goThere, keep, Kind, Named, names, Spot, then, Told, Unsaid } from './letterkit';
import { applyFall, dinner, nameHooks, ride, RULES, wouldFollow, writeRule } from './name';
import { backOdds, raidLead, raidLetters, raidOf, raidView, takeBack, venueOf } from './raids';
import { TYPES, type TypeDef } from './types2';
import type { Raid, TypeKey, Waiting } from './types';

const WAIT_LINES = ['It\'s the first cold night, and they\'ve all sat down by the stove.', 'Two of them came together, and are pretending that they didn\'t.', 'There\'s a bicycle in the doorway, and an umbrella that nobody will own to.', 'You could hear them from the street. They stopped when you came in.', 'The waiter has put out the good sugar.', 'One of them has been here since four, and has eaten nothing, and has said so.', 'Somebody has saved your chair by putting a cake on it.', 'They all stood up. You wish they wouldn\'t.', 'The barber has sent them over to you. He says that he only does hair.', 'There\'s a list on the back of a menu, in the order that they came, and two of them are arguing about it.', 'It\'s quieter than last month, and it\'s the sort of quiet with people in it.', 'A dog has come as well. It seems to be with somebody.', 'There are chairs along the wall, and all of them have somebody in them.', 'The boy put his head round the door and held up some fingers.', 'They\'ve been coming in since it got dark. None of them has ordered anything.', 'There\'s a hat on every hook.', 'Somebody has brought a baby, and somebody has brought a ham.', 'It\'s raining, and they\'re waiting inside, and the windows have steamed up.', 'The waiter has given them all water, and has told them that you won\'t be long.', 'Nobody\'s talking to anybody. They\'ve all worked out who was here first.'];
const URGENT_LINES = ['won\'t come another time.', 'can\'t wait much longer.', 'will be gone by the end of the month, one way or the other.', 'asked the boy to ask you if you\'d forgotten.'];
const RAID_LINES = ['It mightn\'t be anything.', 'You don\'t get told twice, as a rule.', 'Nobody counts doors for his health.', 'It\'s how you\'d have gone about it.'];
const N = (n: number) => ['Nobody', 'One person', 'Two people', 'Three people', 'Four people', 'Five people', 'Six people'][n] ?? `${n} people`;
/** Who can't come back next month, or how long they all have. */
const last = (c: Ctx, l: { who: number; until: number }[]) => { const soon = l.filter((q) => q.until - c.w.day <= 32); return soon.length ? `${soon.length === l.length ? (l.length > 1 ? 'None of them' : 'They') : names(c, soon)} ${soon.length === l.length && l.length > 1 ? 'will' : 'won\'t'} be here next month, so it's now or not at all.` : `They'll wait, until ${fmtMonth(Math.min(...l.map((q) => q.until)))} at the least, and you'll be told before anybody gives up.`; };

const venue = () => new Spot(), told = () => new Told();
/** The words are chosen when the letter is raised, so that it says the same thing however often it is read. */
const chosenOnce = (key: string, list: readonly string[]): Part => new NotePart((c) => fresh(c, key, list));

// ---------------------------------------------------------------- the evening at the table

/** Whoever is waiting to be seen. The chairs may be empty by the time that it is read. */
class Table extends Live<Waiting[]> {
  constructor(id: string, def: LiveDef<Waiting[]>) { super(id, { stamp: 'YOUR TABLE', art: 'table', waits: 25, auto: 'usual', ...def }); }
  protected matter(s: Stage) { return cornerOf(s.w).waiting; }
}
/** To go there, to have it done the usual way, or the third thing. With nobody waiting there is only home. */
const evening = (s: Stage, waiting: Waiting[], usual: string, third: DecisionOption, home: string): DecisionOption[] => (waiting.length ? [go(), opt('usual', `See them the way that you usually do (${mannerWord(s.w)})`, usual), third] : [opt(home, 'Go home', '')]);

const WAITING = new Table('cn_waiting', {
  cast: { l: chosenOnce('wait', WAIT_LINES) },
  title: ({ c, w }, waiting) => { const n = N(waiting.length); return waiting.length ? fresh(c, 't:wait', ['A fresh pot', 'The usual evening', 'Who\'s in tonight', 'They came in out of the wind', 'The back of the menu', `${n} at your table`, `${n} to see you`, 'Your table', 'They\'ve kept you a chair', 'Hats on the hooks', `${n}, and a pot of coffee`]) : 'The chairs are empty'; },
  words: ({ c, x }, waiting) => (!waiting.length ? 'By the time that you\'d put your hat down there was nobody left to see. The waiter is wiping the chairs.' : `${x.l} ${names(c, waiting)}. ${waiting.length > 3 ? 'You\'ve got time for three of them. ' : ''}${last(c, waiting)}`),
  choices: (s, waiting) => evening(s, waiting, 'You see the three who can least wait, and hear how it went.', opt('later', '"They can finish their coffee."', 'Nothing is lost yet.'), 'home'),
  chosen: ({ c }, _waiting, k) => (k === 'usual' ? playTable(c) : k === 'later' ? 'The boy told them. One of them had brought a book.' : ''),
});
const URGENT = new Table('cn_urgent', {
  cast: { l: chosenOnce('urg', URGENT_LINES) },
  title: ({ c }) => fresh(c, 't:urg', ['Somebody won\'t wait much longer', 'They\'ve been looking at the clock', 'The last of the coffee', 'A coat has gone from the hooks', 'Before they go home', 'Still in the chair']),
  words: ({ c, x }, waiting) => { const l = waiting.filter((q) => q.warned); return l.length ? `${names(c, l)} ${l.length > 1 && x.l === 'asked the boy to ask you if you\'d forgotten.' ? 'asked the boy to ask you if you\'d forgotten.' : x.l} This is the last month that there'll be anybody in the chair.` : 'The chairs are empty. Whoever it was has gone home.'; },
  choices: (s, waiting) => evening(s, waiting, 'You see as many as you have time for.', opt('let', '"Then they\'ll have to go."', 'They will do something about it for themselves.'), 'let'),
  chosen: ({ c }, _waiting, k) => (k === 'usual' ? playTable(c) : k === 'let' ? 'You put your coat on. They watched you do up the buttons.' : ''),
});
/** He had it set to run the way that he usually does, so this is only how it went. */
const PLAYED = new Notice('cn_played', { stamp: 'YOUR TABLE', art: 'table', waits: 60, title: 'How the evening went', words: ({ x }) => String(x.t) });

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
  cast: { l: chosenOnce('raid', RAID_LINES) },
  title: ({ w }, { r, v }) => (r && v ? (r.known > 1 ? `${raidLead(w, r) ? nm(raidLead(w, r)!) : 'Somebody'} wants ${v.name}` : `Somebody is looking at ${v.name}`) : 'It came to nothing'),
  words: ({ w, x }, { r }) => { const v = r && raidView(w, r); return v ? (v.who ? `${v.who.name}, of ${v.outfit}, means to have ${v.place}. ${v.why ?? ''} ${v.when}` : `There was a stranger at ${v.place} who asked what time it shut, and how many doors it had. ${x.l} ${v.when} You don't know whose man he was.`) : 'Whoever it was has found something else to do.'; },
  choices: ({ w }, { r }) => { const v = r && raidView(w, r); return v ? [go('Everything that you can do about it is there.'), ...(v.answers.some((a) => a.key.startsWith('raid.pit')) ? [opt('pit', 'Leave it to the pit boss', 'He does what he can with who is there.')] : []), opt('leave', '"Let them come."', 'It would be settled by whoever is there on the night.')] : [opt('leave', 'Good', '')]; },
  chosen: (_s, { r }, k) => { if (k === 'pit' && r) { r.told = 9; return 'He moved the good glasses downstairs, and sent the cat to his sister\'s.'; } return k === 'leave' && r ? 'You had the lock on the back door changed, and left the rest to whoever was there on the night.' : ''; },
});
const LOST = new Raiding('cn_lost', {
  stamp: 'IN THE NIGHT', art: 'alley', waits: 60, auto: 'let',
  cast: { venue: venue(), by: new Named(false, { optional: true }), inside: new Named(false, { optional: true }) },
  title: (_s, { v }) => `You have lost ${v?.name ?? 'the place'}`,
  words: ({ w, x }) => `${x.what}${Number(x.inside) >= 0 && isAlive(P(w, Number(x.inside))) ? ` ${nm(P(w, Number(x.inside))!)} has stayed on under them, and has sent you word. There's a side door.` : ''}`,
  choices: ({ w, x }, { v }) => [opt('now', 'Go straight back', `${pct(backOdds(w, Number(x.venue)))}. They don't know yet where the cups are kept.`), opt('table', 'Ask to sit down with them', `About ${$(era(w, 260 * (v?.tier ?? 1)))}, and ${pct(odds(w, 'presence', 0.2))}.`), go('You have about four months while they are still settling in.'), opt('let', 'Let it go', 'It would be over.')],
  chosen: ({ c, x }, _m, k) => { if (k === 'now' || k === 'table') return takeBack(c, Number(x.venue), k); if (k === 'let') { const co = cornerOf(c.w); co.lost = co.lost.filter((q) => q.venue !== Number(x.venue)); return 'You walked by it once, on the other side. They\'d changed the curtains.'; } return ''; },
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
      ends: 'You stood up and said {stood.his} name. Everybody in the room clapped, and {stood} looked behind {stood.him} to see who it was for.',
    },
    word: {
      say: 'Let it be known how it went', hint: 'People would think twice. So would your friends.',
      does: [({ w }) => { const co = cornerOf(w); co.hard = Math.min(5, (co.hard ?? 0) + 1); deed(w, { fear: 5, show: 2 }); }],
      ends: 'By the Friday there had been thirty of them, and you\'d done it with a chair.',
    },
    quiet: {
      say: 'Say nothing, and mop the floor', hint: 'It goes quiet sooner.',
      does: [(s) => { const v = venueOf(s.w, s.n('venue')); if (v) v.heat *= 0.8; }],
      ends: 'It was only a broken window. The insurance man was very interested in how it had been broken from the inside.',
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
      ends: 'You turned round when somebody said it. That\'s all that it takes.',
    },
    laugh: { say: '"Who, me?"', hint: 'You make a joke of it. It would take longer to stick.', does: [({ w }) => deed(w, { love: 4 })], ends: 'You looked over your shoulder for {you.him}, and they laughed. They\'ll say it again tomorrow.' },
    no: { say: 'Let it be known that you don\'t care for it', hint: 'Nobody will say it to your face. They will be a little afraid of you.', does: [({ w }) => deed(w, { fear: 6, love: -2 })], ends: 'It went very quiet. They call you mister now, and they call you the other thing when you\'ve gone round the corner.' },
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
  stamp: 'THE CORNER', art: 'car', waits: 20, formula: new Unsaid(new Summons('by')),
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
  stamp: 'LUNCH', art: 'table', waits: 40, formula: new Unsaid(new Summons('boss')),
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
  stamp: 'THE ENVELOPE', art: 'envelope', waits: 45, formula: new Unsaid(new Reckoning('who')),
  cast: { who: new Named() },
  title: 'About the envelope',
  words: '{who.full} had it on the table in front of {who.him} when you came in. {who.He} hadn\'t opened it. {who.He} had put it on the kitchen scales. “It used to weigh more,” {who.he} said. “I\'m not saying anything. I\'m an old {who.man}, and I\'ve got bad scales.”',
  auto: 'own',
  answers: {
    own: {
      is: 'own', say: '"I kept some back. Here it is."', hint: 'About {cn_220}, or all that you have put by. He might forgive a man who says so.',
      does: [(s) => { const { w, p, e, pl } = envelope(s), n = Math.min(Math.max(era(w, 220), Math.round(e.stash * 0.6)), purse(w)), stash = Math.min(e.stash, n); e.stash -= stash; if (n > stash) spend(w, n - stash, 'what was missing'); p.wealth += n; e.sus = Math.max(0, e.sus - 45); e.give = 'all'; pl.standing = Math.max(0, pl.standing - 3); deed(w, { family: 6 }); keep(s, 'sum', $(n)); }],
      ends: 'You put {cn_sum} next to it. {who.full} moved it on to the scales with one finger. “There,” {who.he} said. “They only needed adjusting.” It goes up whole from now on, until you say otherwise.',
    },
    slow: {
      is: 'deny', say: '"It\'s been a slow year."', hint: '{cn_cunning28} that you are believed.',
      goes: [
        { odds: (s) => odds(s.w, 'cunning', 0.28), does: [(s) => { const { e } = envelope(s); e.sus = Math.max(0, e.sus - 20); }], ends: 'You told {who.him} about the rain, the police and the price of veal. {who.He} said that {who.he} remembered years like that, and gave you ten dollars out of it for yourself.' },
        { does: [(s) => { const { e, pl } = envelope(s); e.sus = lim(e.sus + 18, 0, 100); pl.standing = Math.max(0, pl.standing - 7); }], ends: '{who.full} nodded all the way through. Then {who.he} took a piece of paper out of {who.his} pocket and read you your own figures. They were very good figures. They were better than yours.' },
      ],
    },
    hot: {
      is: 'stand', say: '"Then buy better scales."', hint: 'You could laugh it off with {who.him}, or not.',
      goes: [
        { when: (s) => loyalty(s.w, s.n('who'), s.you.id) > 20, does: [(s) => { const { w, e } = envelope(s); e.sus = Math.max(0, e.sus - 12); deed(w, { show: 2, self: 2 }); }], ends: 'There was a terrible silence. Then {who.full} laughed until {who.he} had to be thumped on the back. {who.He} has told everybody. {who.He}\'s bought the scales as well.' },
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
  words: '[k? {k.tell} Nobody else has seen it yet. It\'ll be there until {k.until}, or until somebody does.|It was a good idea. It was so good that it has been done.]',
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
  words: '[k? {k.copy} It has made you {k.made}, and it will make less than half as much from now on. You could sell it while it still looks like something.|It had a good run.]',
  auto: 'ok',
  answers: { corner: goThere('You can sell it there.'), ok: { say: 'It was good while it lasted', ends: '' } },
});
const informed = (how: string) => then((s) => soldOut(s.c, s.n('who'), how));
const SOLD = new CornerCard('cn_sold', {
  stamp: 'YOUR FRIENDS', art: 'telephone', waits: 30, formula: new Unsaid(new Caught('who')),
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
  stamp: 'YOUR FRIENDS', art: 'bar', waits: 45, formula: new Unsaid(new Reckoning('old')),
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
  stamp: 'THE CORNER', art: 'door', waits: 30, formula: new Unsaid(new Reckoning('who')),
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
  words: 'It was short on Friday, and it was short on the Friday before. It isn\'t much. It\'s just more than anybody could drop. [venue? {venue}|The place] has only so many people in it, and you know all of their mothers. It\'ll go on until you find out who it is, and you\'ll hear a bit more every month.',
  auto: 'wait',
  answers: {
    corner: goThere('What is known so far is there, and everybody who works in the place.'),
    wait: { say: 'Say nothing, and watch', hint: 'There will be more to go on next month.', ends: 'You counted it yourself, and put it back as you\'d found it.' },
  },
});

export const CORNER_LETTERS = [WAITING, URGENT, PLAYED, RAID, HELD, LOST, NAMED, FALL, HEIR, RIDE, DINNER, RULING, SHORT, ANGLE, COPIED, SOLD, FOUND, OWNER, THEFT];
export function wireCorner() {
  raidLetters.raise = raise; nameHooks.raise = raise; courtHooks.raise = raise; moneyHooks.raise = raise; placeHooks.raise = raise;
  director.add(...CORNER_LETTERS);
}
