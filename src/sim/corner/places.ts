// What goes on inside his places: the work each buildup opens, one big night at a time, the people who come in too often, the room at
// the back, the man whose name is over the door, whoever is stealing, and running a place into the ground for the money.
import { fmtMonth, YEAR } from '../calendar';
import { POST, POSTS, type Fit } from '../data/houses';
import { SPECIAL } from '../data/ladders';
import { RACKETS } from '../data/rackets';
import type { Work, Yield } from '../data/rackets/kit';
import { dropMan, nextDoor } from '../connected';
import { clearPlace } from '../ground';
import { inHand } from '../house';
import { addHeat as manHeat } from '../law';
import { addHeat, moveSentiment, usualGross } from '../street';
import { first, He, he, him, His, his, nm } from '../text';
import type { Person, Venue, World } from '../types';
import { age, ensureIndex, has, hoursFor, isAlive, isInside, loyalty, noHours, P, remember, skill, spendHours, type Ctx } from '../world';
import { tell } from './court';
import { $, busy, cap, cornerOf, deed, earn, era, fresh, lim, mark, me, monthNo, odds, oldMan, once, purse, rest, rested, say, spend, spendQuiet, tale } from './kit';
import { ownPlaces, venueOf } from './raids';
import type { Corner, Night, Regular } from './types';

type Raise = (c: Ctx, kind: string, ctx: Record<string, string | number>) => void;
export const placeHooks: { raise?: Raise } = {};
const hour = (w: World): string | undefined => { const h = hoursFor('racket_word'); if ((w.player.ap ?? 0) < h) return noHours(h); spendHours(w, h); return undefined; };

// ---------------------------------------------------------------- the work

export const workOf = (k: string): Work | undefined => { if (k.startsWith('rm_')) return SPECIAL[k.slice(3) as keyof typeof SPECIAL]; const m = /^up_(\w+?)(\d)$/.exec(k); return m ? RACKETS[m[1] as keyof typeof RACKETS]?.ladder[Number(m[2]) - 1] : undefined; };
/** What each of his places can be put to this month. */
export function worksOf(w: World, v: Venue): { key: string; x: Work; odds: number; block?: string }[] {
  const k = cornerOf(w), moved = k.moved === monthNo(w);
  return (v.book?.fit ?? []).filter((f) => f.startsWith('up_') || f.startsWith('rm_')).filter((f) => !f.startsWith('up_') || f.startsWith(`up_${v.racket}`)).flatMap((f) => { const x = workOf(f); return x ? [{ key: f, x, odds: odds(w, x.skill, 0.36), block: moved ? 'You have done your one big thing this month.' : !rested(w, `wk:${v.id}:${f}`) ? `Not again before ${fmtMonth(k.used[`wk:${v.id}:${f}`])}.` : (v.closedUntil ?? 0) > w.day ? 'The place is shut.' : !inHand(v) ? 'Take the place in hand first.' : undefined }] : []; });
}
const YIELD: Record<keyof Yield, (n: number) => string> = { $: (n) => (n > 0 ? 'money' : 'it costs you'), q: () => 'money that nobody hears about', h: (n) => (n > 0 ? 'heat' : 'less heat'), r: (n) => (n > 0 ? 'the street thinks better of you' : 'the street minds'), f: () => 'people are more afraid of you', s: () => 'you hear things', p: (n) => (n > 0 ? 'more people come back' : 'fewer people come back'), d: () => 'it is watched for a season' };
export const yieldLine = (x: Work): string => `${cap(Object.entries(x.good).map(([k, n]) => YIELD[k as keyof Yield](n)).join(', '))}. If it goes wrong: ${Object.entries(x.bad).map(([k, n]) => YIELD[k as keyof Yield](n)).join(', ')}.`;
export function workAct(c: Ctx, id: number, key: string): string {
  const { w, rng } = c, v = venueOf(w, id), k = cornerOf(w), no = busy(w), q = v && worksOf(w, v).find((x) => x.key === key);
  if (no) return no;
  if (!v || !q) return 'Not possible.';
  if (q.block) return q.block;
  const h = hour(w); if (h) return h;
  k.moved = monthNo(w); rest(w, `wk:${v.id}:${key}`, 150);
  const ok = rng.chance(q.odds), y = ok ? q.x.good : q.x.bad, g = Math.max(era(w, 60), usualGross(w, v)) * 0.6;
  if (y.$) earn(w, g * y.$, `${v.name}: ${q.x.label.toLowerCase()}`);
  if (y.q) { k.env.stash += Math.round(g * y.q); if (oldMan(w)) k.env.sus = lim(k.env.sus + 1.5, 0, 100); }
  if (y.h) { v.heat = lim(v.heat + y.h * 1.4, 0, 100); if (y.h < 0) manHeat(me(w), y.h / 3); }
  if (y.r || y.f) moveSentiment(w, v.hood, me(w).outfitId, (y.r ?? 0) * 0.9, (y.f ?? 0) * 0.9);
  if (y.p && v.book) v.book.reg = lim(v.book.reg + y.p * 1.5, 0, 100);
  if (y.d) v.guardUntil = Math.max(v.guardUntil ?? 0, w.day + y.d * 30);
  deed(w, { love: (y.r ?? 0) * 0.5, fear: (y.f ?? 0) * 0.6, secrets: (y.s ?? 0) * 0.9, money: (y.$ ?? 0) > 0 ? 1.5 : 0, self: y.q ? 1.5 : 0 });
  if ((y.s ?? 0) >= 2) for (const r of k.raids) if (r.known < 2 && rng.chance(0.4)) r.known++;
  const t = ok ? q.x.won : q.x.lost; tale(w, v, t);
  return say(w, t);
}

// ---------------------------------------------------------------- the night

/** What happens in the next hour: how it is told, what it does to the money and to the risk, and sometimes something to say to it. */
type Ev = [text: string, pot: number, risk: number, a?: [string, string, number, number], b?: [string, string, number, number]];
const EVENTS: Ev[] = [
  ['The room fills. Somebody has told somebody.', 0.25, 0.01], ['A man in a white suit is winning, and he isn\'t looking at his cards. He\'s looking at the clock.', -0.05, 0.03, ['Change the deck', 'He\'s stopped winning, and stopped looking at the clock.', 0.35, 0.02], ['Buy him a drink and let it ride', 'He took it off you, tipped the boy with half of it, and he\'s promised to bring his brother.', -0.2, -0.02]],
  ['A police car has gone by with its lights off. It went by quite slowly.', 0, 0.06], ['The band has found something that it likes.', 0.2, 0], ['Two lads from the shipyard have started on each other. It\'s about a girl or a hat.', -0.05, 0.03, ['Put them both out', 'They\'ve made it up on the pavement, and they\'re singing.', 0.05, -0.03], ['Take bets on it', 'The small one won. Nobody had the small one except the girl.', 0.35, 0.05]],
  ['A dentist has put his car keys on the table. He isn\'t sober, and it\'s a very good car.', 0.1, 0.02, ['Take the bet', 'You own a car. He\'s asked for a lift.', 0.5, 0.04], ['Give him his keys and his coat', 'His wife rang to say thank you. She has a sister with money.', 0, -0.03]],
  ['Somebody\'s wife is at the door. She\'s asking for him by his whole name.', -0.05, 0.02, ['Say that he isn\'t here', 'He\'s been in the coal hole for an hour, losing by post.', 0.15, 0.03], ['Take her to his table', 'She sat down in his chair. She\'s four hundred up.', -0.1, -0.01]],
  ['It\'s hot. They\'ve taken their jackets off, and they\'re drinking faster than you can wash glasses.', 0.3, 0.02], ['There\'s a quiet hour, with rain on the skylight. The ones who stay for the quiet hour are the ones who pay.', 0.15, -0.02],
  ['A young man is losing somebody else\'s money. You can always tell. He\'s counting it as it goes.', 0.2, 0.02, ['Let him lose it', 'He lost it. He thanked the dealer, and he went out without his hat.', 0.3, 0.04], ['Send him home with half', 'He looked at you as if you\'d hit him. He\'ll light a candle for you, or his mother will.', -0.15, -0.03]],
  ['The alderman has come in, with a lady who\'s taller than he is.', 0.25, -0.02], ['The lights went out. They came on again. Everybody\'s where they were, and there\'s less on the tables.', -0.2, 0.02],
  ['An old man has asked for credit. He says that he knew your grandfather. He describes the wrong grandfather.', 0, 0, ['Give it to him anyway', 'He won. He\'s paid you back, and he\'s told the whole bar about your grandfather.', 0.1, -0.01], ['"My grandfather would\'ve said no."', 'He laughed so hard that he had to be sat down.', 0.05, 0]],
  ['A stranger wants to know who owns the place. He asked the coat girl, and she said the bishop.', 0, 0.05, ['Go over and introduce yourself', 'He sells cash registers. You\'ve bought one.', -0.1, -0.05], ['Have him followed', 'He went into the station house on Fifth. He came out with a sandwich.', 0, 0.03]],
  ['There\'s a birthday. There\'s a cake with sixty candles on it, and somebody has opened a window just in time.', 0.2, 0], ['Four men have come in who don\'t look at anything. They\'ve sat down with their backs to the wall, and ordered milk.', 0, 0.05, ['Send over a bottle of the good stuff', 'They\'re undertakers. It\'s been a long week.', 0.1, -0.05], ['Stand where they can see you', 'They finished their milk. One of them nodded to you as he left, and you\'d like to know why.', 0, 0]],
  ['The cook has walked out. He took the ladle.', -0.15, 0.01, ['Cook', 'You made the one thing that you know how to make. There\'s been a queue for it.', 0.2, 0], ['Go after him', 'He was on the corner, waiting for somebody to come. He\'d like it known that it\'s about the oven.', 0.05, 0]],
  ['Somebody has been sick in the piano.', -0.1, 0], ['A man bet his shop, and won it back, and bet it again. You\'ve owned a shop twice tonight.', 0.35, 0.03], ['The boy on the roof has whistled. It was the short whistle. That\'s either a policeman or his sister.', 0, 0.05],
  ['A girl is crying in the kitchen, and all the waiters are helping.', -0.1, 0, ['Ask her what it is', 'She\'s been offered a part. She\'s crying because she\'ll miss the waiters.', 0.05, -0.02], ['Send the waiters back out', 'They went. They\'re crying as well.', 0.1, 0]],
  ['They\'re four deep. A man has bought a drink for everybody, and then asked how many that is.', 0.4, 0.03], ['The priest is here, by the back. He\'s only come for the raffle.', 0.1, -0.04], ['It\'s past three. The ones who are left have stopped counting it.', 0.45, 0.05], ['Your lucky dealer has gone home ill. The other one has six fingers, and people like to watch him.', 0.1, 0.02],
];
const HOURS = ['nine', 'ten', 'eleven', 'midnight', 'one', 'two', 'three', 'four', 'five'];
export const clockOf = (n: Night) => HOURS[Math.min(HOURS.length - 1, n.hour)];
export const nightEvent = (n: Night): Ev | undefined => EVENTS[n.ev];
export function nightBar(w: World, v: Venue): string | undefined { const k = cornerOf(w); return busy(w) ?? (k.moved === monthNo(w) ? 'You have done your one big thing this month.' : (k.nightRest ?? 0) > w.day ? `You need your sleep. Not before ${fmtMonth(k.nightRest!)}.` : (v.closedUntil ?? 0) > w.day ? 'The place is shut.' : !v.racket || v.turning ? 'There is nothing on there.' : undefined); }
function turnHour(c: Ctx, n: Night) {
  const { w, rng } = c, v = venueOf(w, n.venue)!, left = EVENTS.map((_, i) => i).filter((i) => !n.seen.includes(i) && !(EVENTS[i][0].startsWith('It\'s past three') && n.hour < 6)); n.hour++;
  n.ev = left.length ? rng.pick(left) : 0; n.seen.push(n.ev); n.v = 0;
  const e = EVENTS[n.ev], base = Math.max(era(w, 40), usualGross(w, v) * 0.11);
  n.pot = Math.max(0, Math.round(n.pot + base * (1 + n.hour * 0.12) * (1 + e[1] * 1.6))); n.risk = lim(n.risk + 0.016 + e[2], 0.02, 0.6);
}
export function nightAct(c: Ctx, what: string, id?: number): string {
  const { w, rng } = c, k = cornerOf(w), no = busy(w);
  if (no) return no;
  if (what === 'open') {
    const v = venueOf(w, id ?? -1); if (!v || !ownPlaces(w).includes(v)) return 'That is not yours to open.';
    const bar = nightBar(w, v) ?? hour(w); if (bar) return bar;
    k.moved = monthNo(w); k.nightRest = w.day + 75;
    k.night = { venue: v.id, hour: 0, pot: 0, risk: 0.02 + v.heat / 700, ev: 0, v: 0, seen: [], log: [] };
    turnHour(c, k.night); return '';
  }
  const n = k.night, v = n && venueOf(w, n.venue);
  if (!n || !v) return 'It is over.';
  if (what === 'close') {
    k.night = undefined; earn(w, n.pot, `a night at ${v.name}`); deed(w, { show: 2 + n.hour * 0.5, money: 2 }); if (v.book) v.book.reg = lim(v.book.reg + 2, 0, 100);
    const t = fresh(c, 'close', [`You put the chairs up yourself. ${$(n.pot)}, in all sorts, and one glove.`, `You shut the door on it at ${clockOf(n)} with ${$(n.pot)} in your shirt. The street was quite empty, and there was a cat.`, `${$(n.pot)}. The band played you out, and you pretended that you hadn't noticed.`, `You counted ${$(n.pot)} on the bar while somebody mopped round your feet.`]);
    if (n.hour >= 7) once(w, 'dawn', `The night at ${v.name} that went on until it was light.`);
    tale(w, v, `You worked it yourself until ${clockOf(n)}, and took ${$(n.pot)}.`); return say(w, t);
  }
  const e = EVENTS[n.ev];
  if ((what === 'a' || what === 'b') && !n.v) { const o = what === 'a' ? e[3] : e[4]; if (!o) return ''; const base = Math.max(era(w, 40), usualGross(w, v) * 0.11); n.v = 1; n.pot = Math.max(0, Math.round(n.pot + base * o[2] * 1.6)); n.risk = lim(n.risk + o[3], 0.02, 0.6); n.log.push(o[1]); return o[1]; }
  if (what !== 'more') return '';
  if (n.hour >= HOURS.length - 1) return 'It is light out. There is nobody left to take it from.';
  if (rng.chance(n.risk)) {
    k.night = undefined; v.heat = Math.min(100, v.heat + 18); addHeat(w, v.hood, 6); manHeat(me(w), 5); deed(w, { show: 4 });
    const keep = Math.round(n.pot * 0.15); if (keep) earn(w, keep, `what was in your shoe after a night at ${v.name}`);
    const t = fresh(c, 'bust', [`One more hour, you said. They came in by the front, the back and the skylight. The ${$(n.pot)} was on the table, and it's evidence now. You had ${$(keep)} in your shoe.`, `You'd just said how well it was going. There was a whistle and then an axe. They took the ${$(n.pot)} and the piano, and you went home over the roofs with ${$(keep)}.`, `The man who had been asking for matches all night stood up, and showed you what was in his wallet. ${$(n.pot)}, gone. They missed ${$(keep)}, which was in the flowers.`]);
    tale(w, v, `It was raided while you were behind the bar. ${$(n.pot)} went with them.`); return say(w, t);
  }
  turnHour(c, n); return '';
}

// ---------------------------------------------------------------- the ones who come in too often

interface RegDef { k: string; roles: string[]; line: string; tip: string; ask: string; hint: string; got: string; does: (c: Ctx, v: Venue, p: Person) => void }
export const REGS: RegDef[] = [
  { k: 'cards', roles: ['judge', 'lawyer', 'prosecutor'], line: 'Plays cards at the end table, badly, with great dignity.', tip: 'He knows how the law works, because he is some of it.', ask: 'Ask for something to be mislaid', hint: 'Your own heat drops.', got: '{f} didn\'t look up from {his} hand. A file has gone down behind a radiator.', does: (c) => { manHeat(me(c.w), -18); } },
  { k: 'drinks', roles: ['patrolman', 'sergeant', 'detective', 'captain'], line: 'Comes in for one, in a coat over the uniform.', tip: 'He can look the other way, because he is the one looking.', ask: 'Ask {him} to walk round the other way', hint: 'The heat on the place and on the street drops.', got: '{f} has found that {his} beat goes round by the park. {He} says that it\'s better for {his} back.', does: (c, v) => { v.heat *= 0.4; addHeat(c.w, v.hood, -10); } },
  { k: 'debt', roles: ['clerk', 'teacher', 'student', 'baker', 'shopkeeper'], line: 'Has a tab, and has stopped asking how much it is.', tip: 'He could be made to pay it, or to work it off.', ask: 'Have {him} work it off', hint: 'He would take a post with you, if one is going.', got: '{f} was so relieved that {he} took {his} coat off then and there.', does: (c, _v, p) => { cornerOf(c.w).won[p.id] = c.w.day + 3 * YEAR; } },
  { k: 'talks', roles: ['reporter', 'editor'], line: 'Writes on napkins and leaves them behind.', tip: 'What he hears first, he can print or not.', ask: 'Ask {him} to leave something out', hint: 'The city calms down, and so does your street.', got: '{f} crossed something out. There was a piece about a lost parrot on page five.', does: (c, v) => { c.w.law && (c.w.law.outrage = Math.max(0, c.w.law.outrage - 14)); addHeat(c.w, v.hood, -6); } },
  { k: 'votes', roles: ['politician', 'wardheeler', 'official'], line: 'Shakes hands with the coat stand on a good night.', tip: 'He gives things away that are not his, which is most of his work.', ask: 'Ask for a contract', hint: 'A lump of money from the city.', got: 'You\'re repairing a bridge. {f} says that there isn\'t anything wrong with the bridge, so it oughtn\'t to take you long.', does: (c, v) => { earn(c.w, era(c.w, 260 + v.tier * 60), 'repairs to a bridge'); } },
  { k: 'lonely', roles: ['homemaker', 'retired', 'seamstress', 'priest', 'landlord'], line: 'Takes the table by the window, and makes one drink last until the chairs go up.', tip: 'He sees the whole street from there, and nobody sees him.', ask: 'Ask what {he} has seen', hint: 'You hear if anybody has been looking at your places.', got: '{f} told you what everybody on the street had for supper, and with whom. There was one thing in it that you wanted.', does: (c) => { for (const r of cornerOf(c.w).raids) r.known = Math.max(r.known, 2); deed(c.w, { secrets: 5 }); } },
  { k: 'horses', roles: ['dockworker', 'unionman', 'guard', 'idle'], line: 'Is going to stop on Friday. It is always going to be Friday.', tip: 'He knows what comes off the boats.', ask: 'Ask about the next boat', hint: 'Something falls off it.', got: 'There were forty cases of it, and it fell very gently. {f} said that it was Friday tomorrow.', does: (c, v) => { cornerOf(c.w).env.stash += Math.round(era(c.w, 130 + v.tier * 40)); } },
];
export const regDef = (k: string) => REGS.find((x) => x.k === k);
const plain = (t: string, p: Person) => tell(p.sex === 'f' ? t.replace(/(?<!\{)\b(He|he|his|him)\b/g, '{$1}') : t, p);
export const regTell = plain;
function regsMonthly(c: Ctx) {
  const { w, rng } = c, k = cornerOf(w);
  k.regs = k.regs.filter((r) => { const v = venueOf(w, r.venue), p = P(w, r.id); return v && isAlive(p) && !isInside(w, p) && ownPlaces(w).includes(v) && w.day - r.since < 12 * YEAR; });
  for (const r of k.regs) r.owes = lim(r.owes + 3 + rng.int(0, 5), 0, 100);
  const own = ownPlaces(w).filter((v) => v.book?.on && v.racket);
  if (!own.length || k.regs.length >= Math.min(7, own.length * 2) || !rng.chance(0.14 + Math.max(0, ((own[0].book?.reg ?? 40) - 40) / 300))) return;
  const v = rng.pick(own), had = new Set(k.regs.map((r) => r.id)), kinds = new Set(k.regs.filter((r) => r.venue === v.id).map((r) => r.k)), near = nextDoor(w, v.hood);
  const folk = [...ensureIndex(w).alive].map((id) => w.people[id]).filter((p) => p.outfitId === null && !p.conn && !had.has(p.id) && p.houseId !== me(w).houseId && age(w, p) >= 21 && !isInside(w, p) && !has(p, 'devout') && !has(p, 'honest'));
  for (const d of rng.shuffle([...REGS]).filter((x) => !kinds.has(x.k))) {
    const far = d.k === 'cards' || d.k === 'votes' || d.k === 'talks' || d.k === 'drinks', l = folk.filter((p) => d.roles.includes(p.role) && (far || p.hood === v.hood || near.has(p.hood)));
    if (!l.length) continue;
    const p = rng.pick(l); k.regs.push({ id: p.id, venue: v.id, k: d.k, since: w.day, owes: rng.int(15, 35) }); tale(w, v, `${nm(p)} started coming in.`);
    if (['judge', 'captain', 'politician', 'bishop'].includes(p.role)) once(w, `reg:${p.role}`, `The first ${p.role} to sit down in a place of yours, and order.`);
    return;
  }
}
export function regAct(c: Ctx, r: Regular, what: string): string {
  const { w, rng } = c, k = cornerOf(w), p = P(w, r.id), v = venueOf(w, r.venue), d = regDef(r.k), no = busy(w);
  if (no) return no;
  if (!isAlive(p) || !v || !d) return 'They haven\'t been in.';
  if (what === 'house') { if ((r.used ?? 0) > w.day) return 'Not again so soon.'; r.used = w.day + 60; const n = era(w, 25); if (purse(w) < n) return `It would take ${$(n)}.`; spend(w, n, `on the house at ${v.name}`); r.owes = lim(r.owes + 14, 0, 100); remember(w, p.id, me(w).id, { kind: 'bond', act: 'night_out', w: 4 }); return say(w, fresh(c, 'house', [`“This one's on the house.” ${first(p)} looked at it as if there might be something written at the bottom.`, `You sat down, and sent the bill away. ${first(p)} said that you shouldn't, and moved ${his(p)} chair over.`, `${first(p)} had the good bottle, and told you about somebody called Lucille.`]), p); }
  if (what === 'ask') {
    if (r.owes < 40) return `${He(p)} doesn't owe you enough for that yet.`;
    if (rng.chance(lim(0.45 + r.owes / 180 + loyalty(w, p.id, me(w).id) / 200, 0.2, 0.96))) { r.owes -= 40; d.does(c, v, p); deed(w, { secrets: 4 }); return say(w, plain(d.got, p), p); }
    r.owes = Math.max(0, r.owes - 15); return say(w, `${first(p)} went grey, and said that ${he(p)} couldn't, and that there was a pension. ${He(p)} had another one, and paid for it.`, p);
  }
  if (what === 'call') { const n = Math.round(era(w, 2.2) * Math.max(20, r.owes)); k.regs = k.regs.filter((x) => x !== r); earn(w, n, `what ${nm(p)} owed at ${v.name}`); remember(w, p.id, me(w).id, { kind: 'dread', act: 'threatened', w: 10 }); deed(w, { fear: 4, love: -2, money: 2 }); return say(w, `You had the tab added up and put by ${his(p)} plate. It came to ${$(n)}. ${first(p)} paid it on the Friday, in an envelope with somebody else's name on it, and ${he(p)} drinks at home now.`, p); }
  return '';
}

// ---------------------------------------------------------------- the room at the back

export const ROOMS: Record<Corner['rooms'][number], { label: string; hint: string }> = {
  hide: { label: 'A bed, for a man who isn\'t there', hint: 'Your own heat goes down faster every month. The place gets a little warmer.' },
  store: { label: 'Boxes', hint: 'You hold other people\'s goods for a fee. It is paid to you quietly, and it draws heat.' },
  sit: { label: 'A round table', hint: 'People settle things in there. The street thinks better of you, a little every month.' },
  listen: { label: 'A thin wall', hint: 'You hear what is said on the other side of it: who is coming for your places, and who is stealing.' },
};
export function setRoom(c: Ctx, id: number, k: string | undefined): string {
  const { w } = c, v = venueOf(w, id), co = cornerOf(w), no = busy(w);
  if (no) return no;
  if (!v || !ownPlaces(w).includes(v)) return 'That is not yours.';
  if (!k) { delete co.rooms[id]; return 'It is a room with a mop in it again.'; }
  if (!(k in ROOMS)) return 'Not possible.';
  if (!rested(w, `room:${id}`)) return `They have only just moved the furniture. Leave it until ${fmtMonth(co.used[`room:${id}`])}.`;
  const n = era(w, 45); if (purse(w) < n) return `It would take ${$(n)}.`;
  spendQuiet(w, n, `the back room at ${v.name}`); rest(w, `room:${id}`, 120); co.rooms[id] = k as Corner['rooms'][number];
  return say(w, { hide: `There's a bed in the back at ${v.name}, a basin, and a picture of a lake. The cook has been told that there's nobody in there, and he takes nobody a plate at seven.`, store: `You had the shelves out at ${v.name}. By the Friday there was something on the floor under a sheet, and by the Sunday it had gone.`, sit: `They got a round table into the back at ${v.name} by taking off the door, the frame and part of a carpenter.`, listen: `The wall at ${v.name} is four inches thinner than it was. There's a boy on the other side with a glass, who says that he's doing his homework.` }[k as 'hide']);
}
function roomsMonthly(c: Ctx) {
  const { w, rng } = c, k = cornerOf(w), pl = me(w);
  for (const v of ownPlaces(w)) { const r = k.rooms[v.id]; if (!r) continue;
    if (r === 'hide') { manHeat(pl, -2.2); v.heat = Math.min(100, v.heat + 0.8); }
    if (r === 'store') { k.env.stash += era(w, 13 + v.tier * 6); v.heat = Math.min(100, v.heat + 2.2); if (oldMan(w)) k.env.sus = lim(k.env.sus + 0.3, 0, 100); }
    if (r === 'sit') { moveSentiment(w, v.hood, pl.outfitId, 0.7, 0.1); if (rng.chance(0.3)) deed(w, { friends: 1 }); }
    if (r === 'listen') { if (rng.chance(0.35)) for (const q of k.raids) if (q.known < 2) { q.known = 2; break; } if (rng.chance(0.3)) deed(w, { secrets: 1.5 }); } }
}

// ---------------------------------------------------------------- the name over the door

export const ownerOf = (w: World, v: Venue): Person | undefined => { const p = P(w, v.proprietor); return isAlive(p) && p.outfitId === null ? p : undefined; };
/** How much more of it he can take: 0 is a happy man, 100 is the morning that he goes to the police. */
export const strain = (w: World, v: Venue): number => { const p = ownerOf(w, v), k = cornerOf(w); return p ? lim((k.owner[v.id] ?? 25) - loyalty(w, p.id, me(w).id) * 0.5, 0, 100) : 0; };
export function ownerAct(c: Ctx, id: number, what: string): string {
  const { w, rng } = c, v = venueOf(w, id), k = cornerOf(w), p = v && ownerOf(w, v), no = busy(w);
  if (no) return no;
  if (!v || !p) return 'There is nobody by that name.';
  if (!rested(w, `own:${id}`)) return 'You saw him only the other day.'.replace('him', him(p));
  const put = (n: number) => { k.owner[id] = lim((k.owner[id] ?? 25) + n, 0, 100); };
  if (what === 'kind') { const n = era(w, 45); if (purse(w) < n) return `It would take ${$(n)}.`; rest(w, `own:${id}`, 75); spend(w, n, `for ${nm(p)}, at ${v.name}`); put(-22); remember(w, p.id, me(w).id, { kind: 'debt', act: 'gift', w: 7 }); deed(w, { love: 2 }); return say(w, fresh(c, 'okind', [`You had the window mended, and the name over it painted again. ${nm(p)} stood across the road and read it out loud.`, `You remembered ${his(p)} daughter's birthday. ${first(p)} had forgotten it, and has asked you never to say.`, `You sent ${him(p)} and ${his(p)} sister to the sea for a week. They've come back pink, and they aren't speaking.`, `“You don't have to do that,” said ${first(p)}. You said that that was why.`]), p); }
  if (what === 'lean') { const n = Math.round(Math.max(era(w, 70), usualGross(w, v) * 0.35)); rest(w, `own:${id}`, 75); put(30); earn(w, n, `out of the till of ${nm(p)}`); moveSentiment(w, v.hood, me(w).outfitId, -2, 1.5); deed(w, { money: 2, fear: 2, love: -2 }); return say(w, fresh(c, 'olean', [`${$(n)}, out of ${his(p)} own end. ${nm(p)} counted it into your hand and went on counting after it had finished.`, `${nm(p)} had been putting it by for a new oven. ${He(p)} showed you the picture of the oven. ${$(n)}.`, `You asked, and ${he(p)} paid. ${$(n)}. ${His(p)} name's still over the door, and ${he(p)} went out to look at it.`]), p); }
  if (what === 'buy') { const n = era(w, 520 * v.tier); if (purse(w) < n) return `It would take ${$(n)}.`; const ok = rng.chance(lim(0.4 + strain(w, v) / 200 + skill(me(w), 'presence') * 0.02, 0.1, 0.92)); rest(w, `own:${id}`, 200); if (!ok) return say(w, `${nm(p)} said that ${his(p)} father had put that name up, and that when it came down it would be ${his(p)} own children who dropped it on somebody.`, p); spend(w, n, `for ${v.name}, from ${nm(p)}`); p.wealth += n; v.proprietor = undefined; delete k.owner[id]; v.front = true; deed(w, { clean: 6, money: 3 }); tale(w, v, `You bought it from ${nm(p)}, with a lawyer there.`); return say(w, `It's yours on paper, with a stamp. ${nm(p)} took the money, and the bell off the door. ${He(p)} had asked if ${he(p)} could.`, p); }
  return '';
}
function ownersMonthly(c: Ctx) {
  const { w, rng } = c, k = cornerOf(w);
  for (const v of ownPlaces(w)) {
    const p = ownerOf(w, v); if (!p) continue;
    const to = v.pace === 'squeeze' ? 70 : k.bleed[v.id] ? 90 : v.pace === 'quiet' ? 15 : 28, n = (k.owner[v.id] = lim((k.owner[v.id] ?? 25) + (to - (k.owner[v.id] ?? 25)) * 0.05, 0, 100));
    if (n > 62 && strain(w, v) > 60 && rested(w, `snap:${v.id}`) && rng.chance((strain(w, v) - 55) / 400)) { rest(w, `snap:${v.id}`, 3 * YEAR); placeHooks.raise?.(c, 'cn_owner', { venue: v.id, who: p.id }); return; }
  }
}
export function ownerSnaps(c: Ctx, id: number, key: string): string {
  const { w, rng } = c, v = venueOf(w, id), p = v && ownerOf(w, v), k = cornerOf(w);
  if (!v || !p) return 'The shop was empty when you got there, and the bell was gone.';
  if (key === 'let') { k.owner[id] = 5; if (v.pace === 'squeeze') v.pace = undefined; delete k.bleed[id]; remember(w, p.id, me(w).id, { kind: 'debt', act: 'took_my_part', w: 14 }); deed(w, { love: 6, fear: -2 }); return `You told ${him(p)} that it would stop, and it did. ${first(p)} sat down on a crate. After a time ${he(p)} asked if you wanted some coffee, seeing that you were there.`; }
  if (key === 'pay') { const n = era(w, 200); spend(w, Math.min(n, Math.max(0, me(w).wealth)), `to send ${nm(p)} to ${his(p)} sister's`); v.proprietor = undefined; delete k.owner[id]; return `${first(p)} has gone to live by a lake with ${his(p)} sister. There's a cousin of a cousin behind the counter, and nobody asks him anything.`; }
  if (rng.chance(odds(w, 'nerve', 0.3))) { k.owner[id] = 45; remember(w, p.id, me(w).id, { kind: 'dread', act: 'threatened', w: 14 }); deed(w, { fear: 6, love: -5 }); return `You walked ${him(p)} back from the corner with your arm round ${his(p)} shoulders. You could feel ${his(p)} heart going. ${He(p)} opened up as usual, and sold somebody the wrong change.`; }
  v.heat = Math.min(100, v.heat + 34); manHeat(me(w), 9); addHeat(w, v.hood, 6); tale(w, v, `${nm(p)} went to the police about you.`); v.proprietor = undefined; delete k.owner[id];
  return `${first(p)} listened to you, and nodded, and went round the block and in at the station. ${He(p)} was there for four hours. They bought ${him(p)} a sandwich.`;
}

// ---------------------------------------------------------------- bleeding it

export function bleedAct(c: Ctx, id: number): string {
  const { w } = c, v = venueOf(w, id), k = cornerOf(w), no = busy(w);
  if (no) return no;
  if (!v || !ownPlaces(w).includes(v) || !v.racket) return 'That is not yours to spend.';
  if (k.bleed[id]) { delete k.bleed[id]; tale(w, v, 'You stopped, in time.'); return say(w, `You told them to stop. There's a pale square on the wall at ${v.name} where the mirror was, and the regulars are coming back in ones and twos, to see.`); }
  if (ownPlaces(w).length < 2) return 'It is the only one that you have.';
  k.bleed[id] = 1; tale(w, v, 'You decided to spend it.');
  return say(w, `They're ordering on the credit of ${v.name}, and selling it out of the back. Nothing gets paid for and nothing gets mended. It'll last four or five months, and then there won't be a place there.`);
}
function bleedMonthly(c: Ctx) {
  const { w } = c, k = cornerOf(w);
  for (const s of Object.keys(k.bleed)) {
    const id = Number(s), v = venueOf(w, id);
    if (!v || !ownPlaces(w).includes(v)) { delete k.bleed[id]; continue; }
    const n = (k.bleed[id] = k.bleed[id] + 1), got = Math.round(Math.max(era(w, 90), usualGross(w, v)) * 1.15);
    earn(w, got, `everything that wasn't nailed down at ${v.name}`); v.heat = Math.min(100, v.heat + 5); moveSentiment(w, v.hood, me(w).outfitId, -1.6, 0.6); if (v.book) { v.book.cond = Math.max(0, v.book.cond - 13); v.book.reg = Math.max(0, v.book.reg - 11); }
    if (n < 6) continue;
    delete k.bleed[id]; for (const x of staffOfPlace(w, v)) if (x.conn) dropMan(w, v, x);
    const name = v.name; tale(w, v, 'There was nothing left of it, and it burned.'); clearPlace(w, v); v.owner = undefined; v.manager = undefined; v.closedUntil = w.day + 400; v.heat = 0; addHeat(w, v.hood, 6); deed(w, { love: -8, fear: 5, money: 6 });
    mark(w, `${cap(name)} burned down, with nothing in it.`); say(w, `${cap(name)} went up on a Sunday night, and it went up very quickly, because there was nothing in it. The insurance man asked if you'd noticed anything. You said that it had been a slow month.`);
  }
}
const staffOfPlace = (w: World, v: Venue): Person[] => [...new Set([v.pit, ...POSTS.map((p) => v.book?.posts[p])])].map((id) => P(w, id)).filter((p): p is Person => isAlive(p));

// ---------------------------------------------------------------- somebody is stealing

const CLUES: [(w: World, v: Venue, p: Person) => boolean, string, string][] = [
  [(_w, _v, p) => p.sex === 'm', 'It\'s a man. Somebody left a cigar in the cash drawer.', 'It\'s a woman. There was a hairpin in the lock of the cash drawer.'],
  [(w, _v, p) => age(w, p) >= 40, 'It\'s somebody of forty or more. They had to move the lamp to see what they were taking.', 'It\'s somebody under forty. They went out by the transom.'],
  [(_w, v, p) => v.book?.posts.book === p.id || v.book?.posts.deal === p.id || v.pit === p.id, 'It comes off before it\'s written down, so it\'s somebody who handles the money.', 'The books are straight. It goes afterwards, so it isn\'t anybody who handles the money.'],
  [(_w, _v, p) => has(p, 'drinker') || has(p, 'gambler') || has(p, 'greedy') || has(p, 'spendthrift'), 'It\'s spent as soon as it\'s taken. Somebody has a habit to feed.', 'It isn\'t being spent. Whoever it is has nothing to show for it, and no bad habits.'],
  [(_w, v, p) => skill(p, 'nerve') >= 9, 'They took it with you in the next room. It\'s somebody with nerve.', 'There were drops of sweat on the ledger. It\'s somebody without much nerve.'],
  [(w, v, p) => p.hood === v.hood, 'It goes home on foot. It\'s somebody from the neighbourhood.', 'It goes home by tram. It\'s somebody from outside the neighbourhood.'],
];
export const suspects = (w: World, v: Venue): Person[] => staffOfPlace(w, v).filter((p) => p.id !== me(w).id);
function theftMonthly(c: Ctx) {
  const { w, rng } = c, k = cornerOf(w), t = k.theft;
  if (t) {
    const v = venueOf(w, t.venue), p = P(w, t.who);
    if (!v || !ownPlaces(w).includes(v) || !isAlive(p) || !suspects(w, v).includes(p)) { k.theft = undefined; return; }
    const n = Math.round(usualGross(w, v) * 0.09); t.n += n; p.wealth += n; spend(w, Math.min(n, Math.max(0, me(w).wealth)), `missing at ${v.name}`);
    const left = CLUES.map((_, i) => String(i)).filter((i) => !t.clues.includes(i)), quick = (v.book?.fit.includes('counting') ? 0.3 : 0) + (k.rooms[v.id] === 'listen' ? 0.25 : 0);
    if (left.length && rng.chance(0.5 + quick)) t.clues.push(rng.pick(left));
    if (w.day - t.since > 14 * 30) { k.theft = undefined; const name = nm(p); dropMan(w, v, p); k.near.push({ d: w.day, t: `${name} left ${v.name} without notice, with ${$(t.n)} of yours. There was a postcard.` }); }
    return;
  }
  if (!rested(w, 'theft') || !rng.chance(0.05)) return;
  for (const v of rng.shuffle([...ownPlaces(w)])) {
    const l = suspects(w, v); if (l.length < 3 || !v.book?.on) continue;
    const bad = l.filter((p) => p.conn && (has(p, 'greedy') || has(p, 'twofaced') || has(p, 'gambler') || loyalty(w, p.id, me(w).id) < 6) && !has(p, 'honest'));
    if (!bad.length) continue;
    const p = rng.pick(bad); rest(w, 'theft', 900); k.theft = { venue: v.id, who: p.id, since: w.day, n: Math.round(usualGross(w, v) * 0.08), clues: [] };
    k.theft.clues.push(String(rng.int(0, CLUES.length - 1)));
    placeHooks.raise?.(c, 'cn_theft', { venue: v.id }); return;
  }
}
export function clueLines(w: World): string[] { const t = cornerOf(w).theft, v = t && venueOf(w, t.venue), p = t && P(w, t.who); return t && v && p ? t.clues.map((i) => CLUES[Number(i)]).map(([f, yes, no]) => (f(w, v, p) ? yes : no)) : []; }
export function accuse(c: Ctx, id: number, how: 'home' | 'keep' | 'hurt'): string {
  const { w } = c, k = cornerOf(w), t = k.theft, v = t && venueOf(w, t.venue), p = P(w, id), no = busy(w);
  if (no) return no;
  if (!t || !v || !isAlive(p) || !suspects(w, v).includes(p)) return 'Nobody is missing anything.';
  if (p.id !== t.who) {
    remember(w, p.id, me(w).id, { kind: 'humiliation', act: 'wrongly_called', w: 12 }); (t.said ??= []).push(String(p.id)); for (const x of suspects(w, v)) if (x.id !== p.id && x.id !== t.who) remember(w, x.id, me(w).id, { kind: 'slight', act: 'wrongly_called', w: 3 });
    deed(w, { fear: 2, love: -3 }); if (how !== 'keep') dropMan(w, v, p);
    return say(w, `It wasn't ${nm(p)}. ${He(p)} turned out ${his(p)} pockets on the bar, and there was a rosary, a tram ticket and a photograph of you at the feast. ${how === 'keep' ? 'Nobody has said anything to you since.' : `${He(p)} went home. On the Friday it was short again.`}`, p);
  }
  k.theft = undefined; const back = Math.round(t.n * (how === 'keep' ? 0.9 : 0.6)); earn(w, back, `what ${nm(p)} had taken`); p.wealth = Math.max(0, p.wealth - back);
  const by = P(w, p.conn?.by), vouch = by && isAlive(by) ? ` ${nm(by)}, who had vouched for ${him(p)}, has asked to have it taken out of ${his(by)} own wage.` : ''; if (by && isAlive(by)) remember(w, by.id, me(w).id, { kind: 'debt', act: 'table_helped', w: 4 });
  tale(w, v, `${nm(p)} had been stealing, and you found out.`);
  if (how === 'keep') { remember(w, p.id, me(w).id, { kind: 'debt', act: 'took_my_part', w: 22 }); deed(w, { love: 5, secrets: 3 }); return say(w, `You put the clues down on the bar, one at a time. ${nm(p)} had it all back to you by the evening, less a hat. You told ${him(p)} to be in at nine as usual. ${He(p)} was in at seven.${vouch}`, p); }
  dropMan(w, v, p); if (how === 'hurt') { p.health = Math.max(10, p.health - 25); remember(w, p.id, me(w).id, { kind: 'wound', act: 'beaten_for_it', w: 18 }); deed(w, { fear: 8, love: -3 }); manHeat(me(w), 2); return say(w, `It was ${nm(p)}. It was done in the cellar, with the music on. ${He(p)} won't be holding a pen for a while, and the others have started to count the change out loud.${vouch}`, p); }
  deed(w, { fear: 3 }); return say(w, `It was ${nm(p)}. You said so quietly, and held out your hand for the key. ${He(p)} gave you two, and you'd only ever cut the one.${vouch}`, p);
}

/** Everything in here, once a month. */
export function placesMonthly(c: Ctx) { regsMonthly(c); roomsMonthly(c); ownersMonthly(c); bleedMonthly(c); theftMonthly(c); }
export { hoursFor, POST, type Fit, monthNo };
