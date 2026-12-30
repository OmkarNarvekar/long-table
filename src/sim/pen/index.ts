// Doing time, month by month: the letters that ask him out into the yard, what an hour out there leaves behind it, what his rooms
// bring in, and who plays what when he would sooner not. The rules of the hour are in hour.ts and of getting something done in
// fix.ts. What it is made of is in docs/YARD.md.
import { he, He, him, his, His, numberWord } from '../text';
import { dateOf } from '../calendar';
import { director } from '../director';
import { Notice } from '../cards/live';
import { Inside } from './inside';
import { evOpt as opt, raise } from '../events';
import { die } from '../life';
import { murder } from '../acts';
import { mannerOf } from '../manner';
import { infl } from '../kit';
import { anew } from '../again';
import { earnJuice, loseJuice } from '../prison/juice';
import { sought } from '../prison/danger';
import { meOf } from '../prison/state';
import type { World } from '../types';
import { chron, P, remember, writing, type Ctx } from '../world';
import { act as hourAct, finish as closeBooks, openHour, pass, playOut, send, SPOTS, undo } from './hour';
import { deal, goalsNow, goalText, night, nightAct, playFix, startFix } from './fix';
import { bossName, carKey, fill, grudge, inHole, makePen, muster, newKeeper, note, penOf, prisonOf, RIVALS, worst, youIn } from './kit';
import { GOALS, type Goal, type Role } from './people';
import { askRound, atTheGate, HOME_LETTERS, homeMonthly, scar, tellMinder, whisperer } from './home';
import { gateHook } from '../prison';
import type { CrewKey, Hour, Pen, Room, Spot } from './types';

export const hourOf = (w: World): Hour | undefined => penOf(w)?.hour;
/** How hard he plays the yard when it plays itself. */
const bold = (w: World): [number, boolean] => ({ warm: [0.5, false], open: [0.5, false], careful: [0, false], hard: [2, true], business: [1.5, true] } as Record<string, [number, boolean]>)[mannerOf(w)];

// ---------------------------------------------------------------- the month

export function penMonthly(c: Ctx) {
  const { w, rng } = c;
  if (!w.player.auto && !w.player.pen?.hour) homeMonthly(c);
  if (w.player.pen && !penOf(w)) w.player.pen = undefined;
  const me = youIn(w); if (w.player.auto || !me) return;
  const pen = penOf(w) ?? makePen(c); if (!pen || pen.hour) return;
  pen.month++; pen.favour = true; pen.asked = false;
  muster(c, pen);
  for (const k of RIVALS) { const g = pen.crews[k].grudge; for (const x of Object.keys(g) as CrewKey[]) g[x] = Math.max(x === 'me' ? 0 : 1, (g[x] ?? 0) - 0.8); if (rng.chance(0.3)) { const o = rng.pick(RIVALS.filter((x) => x !== k)); g[o] = Math.min(8, (g[o] ?? 0) + rng.int(1, 3)); } }
  for (const k of pen.keepers) { if (k.sore && --k.sore <= 0) k.sore = undefined; }
  // a keeper goes home, or is sent somewhere else, and there's a new man in his chair who owes nobody anything
  if (!pen.fix || pen.fix.phase === 'done') { const old = pen.keepers.findIndex((k) => w.day - k.since > 420 && rng.chance(0.12)); if (old >= 0) { const was = pen.keepers[old]; pen.keepers[old] = newKeeper(c, pen, was.role); note(w, `${was.n} has gone${was.role === 'guard' || was.role === 'priest' ? ', to another post' : ' home'}. ${pen.keepers[old].n} has his chair.`); } }
  income(c, pen);
  if (inHole(w)) return;
  pen.menu = goalsNow(c, pen);
  collect(c, pen);
  if (pen.fix && pen.fix.phase !== 'done' && w.day >= pen.fix.due) { const t = playFix(c); if (t) raise(c, 'pen_done', { t, k: pen.fix.goal }); }
  const quiet = !pen.fix || pen.fix.phase === 'done';
  if (trouble(c, pen)) callYard(c);
  else if (quiet && pen.month >= (pen.rest ?? 0) && (pen.month % 2 === 1 || rng.chance(0.3))) offer(c, pen);
}
/** What his places in the yard and his rooms bring him, and what being somebody costs. */
function income(c: Ctx, pen: Pen) {
  const { w, rng } = c, me = youIn(w)!, my = meOf(me.inside!), ps = prisonOf(w)!, has = (s: Spot) => pen.held[s] === 'me';
  if (has('dice')) pen.smokes += 2;
  if (has('tap')) me.wealth += Math.round(8 * infl(w));
  if (has('weights')) { my.fear = Math.min(100, my.fear + 3); earnJuice(w, me, 'weights', 2); }
  if (has('steps')) my.scrut = Math.max(0, my.scrut - 6);
  if (has('court')) earnJuice(w, me, 'court', 2);
  pen.smokes += 1;
  for (const r of Object.keys(pen.rooms) as Room[]) {
    const s = pen.rooms[r]!; if (!ps.sec?.[r]) { delete pen.rooms[r]; continue; }
    // somebody who can't stand him gets a man into the kitchen one night
    const k = worst(pen), g = pen.crews[k].grudge.me ?? 0;
    if (g >= 5 && rng.chance(0.03 + g * 0.008)) { delete pen.rooms[r]; note(w, `${bossName(pen, k)}'s men walked into the ${ROOM[r]} and your man walked out of it. You were told at breakfast.`); loseJuice(me, 4); continue; }
    ps.sec[r].inf[carKey(w)] = Math.max(ps.sec[r].inf[carKey(w)] ?? 0, 80 * s);
    if (r === 'laundry') pen.smokes += Math.round(2 * s);
    if (r === 'commissary') me.wealth += Math.round(22 * s * infl(w));
    if (r === 'mess') { me.wealth += Math.round(12 * s * infl(w)); earnJuice(w, me, 'mess', 2 * s); }
  }
  pen.smokes = Math.min(30, pen.smokes);
}
const ROOM: Record<Room, string> = { mess: 'kitchen', laundry: 'laundry', commissary: 'commissary' };

/** Whether this is a month when somebody means something. Quiet men are left alone for a long time. */
function trouble(c: Ctx, pen: Pen): boolean {
  const { w, rng } = c, g = pen.crews[worst(pen)].grudge.me ?? 0, since = (w.day - pen.lastYard) / 30, t = prisonOf(w)?.tension ?? 30;
  return w.day - (pen.called ?? -9999) >= 28 && rng.chance(Math.min(0.85, (since < 1.5 ? 0 : 0.08) + g * 0.055 + Math.max(0, t - 45) / 250 + Object.keys(pen.rooms).length * 0.04));
}
/** Yard time, and somebody wants something. `by` is a man who has said that he'd hurt him, and `over` is what it's about. */
export function callYard(c: Ctx, by?: number, over?: 'war' | 'owed'): void {
  const { w } = c, pen = penOf(w), me = youIn(w); if (!pen || !me || pen.hour || w.pending.some((d) => d.kind === 'pen_yard')) return;
  const my = meOf(me.inside!), again = by !== undefined && my.came?.[by] !== undefined ? 1 : 0;
  if (by !== undefined) (my.came ??= {})[by] = w.day;
  pen.sought = by; pen.called = pen.lastYard = w.day;
  const k = seeker(pen);
  if (pen.danger === 'auto' && !(pen.wake && (by !== undefined || (pen.crews[k].grudge.me ?? 0) >= 7 || me.health < 35))) { note(w, `Yard time. ${goOut(c, true)}`); return; }
  raise(c, 'pen_yard', { k, again, over: over ?? '' }, true);
}
const seeker = (pen: Pen): CrewKey => (pen.sought !== undefined ? RIVALS.find((k) => pen.crews[k].men.some((m) => m.pid === pen.sought)) : undefined) ?? worst(pen);

/** Out into it. Left to itself it is played there and then, and he is told. */
export function goOut(c: Ctx, itself = false): string {
  const { w, rng } = c, pen = penOf(w); if (!pen || pen.hour) return '';
  muster(c, pen);
  const k = seeker(pen);
  pen.hour = openHour(pen, rng.int(1, 2 ** 30), itself ? '' : why(c, pen, k), pen.sought !== undefined || (pen.crews[k].grudge.me ?? 0) >= 6 ? k : undefined, w.day, { heard: pen.heard, league: league(c, pen, k) });
  pen.heard = undefined;
  pen.walked = pen.month; pen.lastYard = w.day;
  if (!itself) return '';
  const [b, fights] = bold(w); pen.hour = playOut(pen.hour, b, fights);
  const t = comeIn(c); pen.hour = undefined; return t;
}
/** Whoever has the keys has given the other three something to talk about. Two of them may have stopped fighting each other. */
function league(c: Ctx, pen: Pen, k: CrewKey): CrewKey[] | undefined { return pen.keys !== undefined && c.w.day - pen.keys < 130 && c.rng.chance(0.6) ? RIVALS.filter((x) => x !== k) : undefined; }
/** A line, or one that is only so today if the first part of it is. `{b}` is the boss it's about: the line is remembered without his name. */
type Said = string | [so: boolean, line: string];
const say = (c: Ctx, key: string, l: readonly Said[], m: Record<string, string> = {}): string => fill(anew(c, `pen:${key}`, l.flatMap((x) => (typeof x === 'string' ? [x] : x[0] ? [x[1]] : []))), m);
const HOT = ['{b}\'s men have come out with their jackets on, and it\'s warm.', '{b} hasn\'t looked at you once. He\'s looked at everybody else.', 'Somebody told you at breakfast to stay in today. He wouldn\'t say who had told him.', 'The men who usually play cards by the wall have taken their cards in.',
  'You came through the gate, and a football stopped rolling, and nobody went to get it.', '{b} is sitting where you sit. He\'s got your newspaper as well.', 'There\'s an empty ring round you of about five yards. When you move, it moves.'];
const WARM = ['{b} has been asking people where you like to stand.', 'One of {b}\'s men spat near your foot in the mess. It might have been an accident.', '{b} sent you a good morning by three different men.', 'Two of {b}\'s men walked down the stairs behind you, in step.', 'Somebody has moved your stone. It was only a stone, but you\'d put it there.', '{b} waved to you from the far side. He went on waving until you\'d waved back.'];
const COOL = ['It\'s a fine day, and nobody trusts it.', 'There\'s an hour of it. Everybody has been waiting since yesterday, and nobody says so.', 'They\'ve hosed down the court. Nobody has said why.', 'There\'s a new man in the tower, and he\'s eating a sandwich.', 'A pigeon has got in over the wall. Four men are pretending not to feed it.', 'Somebody\'s washing has come down off a window, and nobody will say whose drawers they are.', 'The chaplain is out here in his coat, watching a game of dice and not saying anything about it.', 'They\'ve painted a new white line along the wall. Everybody is standing on it.', 'You can smell bread from over the wall, and it\'s very quiet while you can.'];
const why = (c: Ctx, pen: Pen, k: CrewKey): string => { const g = pen.crews[k].grudge.me ?? 0, [key, l] = pen.sought !== undefined || g >= 6 ? ['hot', HOT] as const : g >= 3 ? ['warm', WARM] as const : ['cool', COOL] as const; return say(c, key, l, { b: bossName(pen, k) }); };

const DOWN = ['You came round in the infirmary with a tube in your arm. The orderly said that you\'d been asking for your mother.', 'You woke up on your side. They\'d sewn you with black thread, and not very straight.', 'It was the bed by the window. A man in the next one said that he\'d seen the whole thing, and that he hadn\'t seen a thing.',
  'They\'d cut your shirt off, and washed it, and it was on the end of the bed in two halves.', 'You counted the tiles. There were more on the second day, and the doctor said that that was a good sign.', 'A man was mopping under you when you woke up. He said that you\'d come in by that door, and he pointed at it with the mop.'];
const SHOT = ['The tower fired once, over your heads, and everybody pointed at you. They took your belt and your laces, and shut the door.', 'There was one shot. When you got up off the ground you were the only one that they were looking at. The stairs go down a long way.', 'They blew a whistle first, and then they fired. You were told that you\'d be down there until you\'d learnt to listen for the whistle.'];
const THEIRS = ['{b}\'s men went to the hole in a line, with their hands on their heads. You stood and watched them go by.', 'The tower fired, and it was {b} who had to explain it. He\'s explaining it downstairs, in the dark.', 'They took {b}\'s men away. One of them had left his cap on the ground, and somebody was wearing it by the time that the bell went.'];
const KEPT = ['It\'s still your yard. A man moved off the bench when he saw you coming, and he was on your side.', 'You kept it. Three men brought you tribute, and one of them brought you a pear.', 'Nobody asks who has the keys any more. They ask you if they can have the bench.', 'You\'ve kept the yard. A guard asked you what time you thought that they should ring the bell.', 'It\'s yours for another while. Somebody had swept round where you stand.', 'They all knew where to stand, and none of it was near you. You had the sun to yourself.'];
const KEYS = ['You\'ve got the keys to the yard. There aren\'t any keys. There\'s only that everybody stops talking when you walk over.', 'When the bell went they waited for you to go in first. That\'s how you found out that it\'s your yard.', 'The yard\'s yours. A man you\'d never met came over to ask if he could stand by the wall.', 'You\'ve got the yard. Somebody had wiped the bench, and they\'d wiped all of it.', 'It\'s your yard now. The dice stopped, and a man held them out to you, in case you\'d like to go first.'];
const TWO = ['Two places, and your own legs under you. It wasn\'t a bad hour.', 'You\'ve got {p}. You\'d have had the third as well, if it had been a longer hour.', 'It came to two in the end, {p}. Two\'s respectable.', 'You held on to {p}, and nobody\'s asking for either of them back until next time.', 'You went in with {p}, and with somebody else\'s hat.'];
const ONE = ['You came in with {p}, and nothing else. It\'ll do.', 'You\'ve got {p}. It\'s somewhere to stand.', 'It was {p} or nothing for most of the hour, and it was nearly nothing.', 'You kept {p}. A man told you that he\'d have picked the same one.', 'One place, and it\'s {p}. Your men are telling people that you chose it.'];
const NONE = ['You came in with nothing. You\'ll be standing by the drain tomorrow.', 'There isn\'t a place out there that\'s yours. You walked round the edge till the bell went.', 'You had an hour of the wall, and it was the side that doesn\'t get the sun.', 'You haven\'t got so much as the tap. You were thirsty all the way up the stairs.', 'It was cold, and there was nowhere to stand. A man of seventy offered you half of his step.', 'You\'ve got the drain, and the smell of it, and it wasn\'t even contested.'];
const HURT = ['{n} is in the infirmary. You\'ll be without him for a month or two.', '{n} went in on a door, with four men carrying it. He\'ll be back on his feet in a month or two.', 'They\'ve got {n} in a bed with the sides up. It\'ll be a month or two.', '{n} walked in by himself, and then he sat down on the stairs. The orderly says a month, or two.'];
const OWE = ['{b} says that you owe him one. He says it to everybody.', '{b} winked at you, going in. That\'s one that you owe him.', 'You owe {b} for today. He held up a finger to you across the yard, to show you how many.'];
/** The bell. What was done out there follows everybody back in. */
export function comeIn(c: Ctx): string {
  const { w, rng } = c, pen = penOf(w), h = pen?.hour, me = youIn(w); if (!pen || !h?.over || !me) return '';
  if (h.over.text.length) return h.over.text.join(' ');
  const o = h.over, my = meOf(me.inside!), ps = prisonOf(w)!, t: string[] = [], pidOf = (id: number) => { for (const k of ['me', ...RIVALS] as CrewKey[]) { const m = pen.crews[k].men.find((x) => x.id === id); if (m) return m; } return undefined; };
  pen.sought = undefined; pen.held = { ...h.held }; pen.smokes = h.cartons;
  for (const k of RIVALS) { pen.crews[k].grudge = Object.fromEntries(Object.entries(h.grudge[k]).map(([x, n]) => [x, Math.min(10, Math.max(0, n ?? 0))])); if (h.owed[k]) pen.crews[k].owed = (pen.crews[k].owed ?? 0) + 1; }
  if (h.pact) grudge(pen, h.pact, -3);
  const down: string[] = [];
  for (const x of h.men) { if (!x.hurt || (x.c === 'me' && x.boss)) continue; const m = pidOf(x.id); if (!m) continue; m.back = w.day + rng.int(35, 75); if (x.c === 'me') down.push(m.n); const p = P(w, m.pid); if (p) p.health = Math.max(8, p.health - rng.int(8, 20)); }
  ps.tension = Math.max(0, Math.min(100, ps.tension + h.strikes * 3 - 1));
  if (o.k === 'down') {
    const byBoss = pen.crews[o.by ?? 'a'].men.find((m) => m.pid !== undefined && !m.back), who = P(w, byBoss?.pid), weak = me.health;
    me.health = Math.max(5, me.health - rng.int(22, 38)); my.hurtUntil = w.day + rng.int(12, 26); if (ps.sec?.infirmary) my.at = 'infirmary'; loseJuice(me, 7);
    if (weak < 45 && rng.chance(weak < 25 ? 0.6 : 0.25)) { o.text = ['They carried you in by the laundry door. It was raining, and somebody had put his cap over your face.']; pen.hour = undefined; if (who) murder(c, who, me, { place: 'in the yard' }); else die(c, me, 'stabbed in the yard'); return o.text[0]; }
    if (who) remember(w, me.id, who.id, { kind: 'wound', act: 'beat', w: 30, place: 'the yard' });
    const mark = scar(c, me);
    t.push(say(c, 'down', DOWN)); if (mark) t.push(mark);
  } else if (o.k === 'shot' && o.by === 'me') { my.hole = w.day + rng.int(12, 24); my.at = 'hole'; my.record = (my.record ?? 0) + 1; my.scrut = Math.min(100, my.scrut + 15); loseJuice(me, 2); t.push(say(c, 'shot', SHOT)); }
  else if (o.k === 'shot') { const cr = pen.crews[o.by!]; for (const m of cr.men) m.back ??= w.day + 25; t.push(say(c, 'theirs', THEIRS, { b: bossName(pen, o.by!) })); }
  if (o.k !== 'down' && !(o.k === 'shot' && o.by === 'me')) {
    if (o.keys) {
      const had = pen.keys !== undefined && w.day - pen.keys < 130; pen.keys = w.day; earnJuice(w, me, 'keys', 15); my.fear = Math.min(100, my.fear + 4); if (ps.sec?.yard) { const i = ps.sec.yard.inf, k = carKey(w); i[k] = Math.min(100, (i[k] ?? 0) + 25); } pen.smokes += 3;
      t.push(had ? say(c, 'kept', KEPT) : say(c, 'keys', KEYS));
    } else { if (o.n) earnJuice(w, me, 'yard_hour', 3 + o.n); else loseJuice(me, 3); t.push(o.n ? say(c, o.n === 2 ? 'two' : 'one', o.n === 2 ? TWO : ONE, { p: placeList(h) }) : say(c, 'none', NONE)); }
  }
  if (down.length) t.push(down.length === 1 ? say(c, 'hurt', HURT, { n: down[0] }) : `${down.slice(0, -1).join(', ')} and ${down[down.length - 1]} are in the infirmary. You'll be without them for a month or two.`);
  for (const k of RIVALS) if (h.owed[k]) t.push(say(c, 'owe', OWE, { b: bossName(pen, k) }));
  if (h.pact) t.push(say(c, 'pact', ['{b} has had his place off you, as agreed.', 'You gave {b} his place, and he counted the paces.'], { b: bossName(pen, h.pact) }));
  o.text = t;
  chron(w, { kind: 'prison', text: t.join(' '), people: [me.id], houses: [me.houseId], weight: o.k === 'down' ? 2 : 1, public: false });
  return t.join(' ');
}
const placeList = (h: Hour) => (Object.keys(SPOTS) as Spot[]).filter((p) => h.held[p] === 'me').map((p) => SPOTS[p]).join(' and ');

/** Somebody stood his men down because he was asked. He'd like something for it. */
function collect(c: Ctx, pen: Pen) { const k = RIVALS.find((x) => (pen.crews[x].owed ?? 0) > 0); if (!k || !c.rng.chance(0.6)) return; if (pen.biz === 'auto') { settleUp(c, k, pen.smokes >= 4 ? 'pay' : 'work'); return; } raise(c, 'pen_owed', { k }); }
function settleUp(c: Ctx, k: CrewKey, how: string): string {
  const pen = penOf(c.w); if (!pen) return ''; const b = bossName(pen, k); pen.crews[k].owed = undefined;
  if (how === 'pay' && pen.smokes >= 4) { pen.smokes -= 4; grudge(pen, k, -2); return say(c, 'owed.pay', ['{b} counted them, and shook your hand. You don\'t owe him anything.', '{b} put two in each pocket, and walked off very upright. You\'re square.', '“It\'s a pleasure,” says {b}, “to do business with a memory.” You don\'t owe him anything.'], { b }); }
  if (how === 'work') { const m = pen.crews.me.men.find((x) => !x.boss && !x.back); if (m) { m.back = c.w.day + 30; grudge(pen, k, -2); return say(c, 'owed.work', ['{n} has gone to stand with {b}\'s men for a month. He didn\'t say anything. He took his own cup.', 'You lent {b} a man until the end of the month, and it was {n}. {b} looked at his teeth.', '{n} is with {b} for a month. He nods to you across the mess, and then he looks round to see if that\'s allowed.'], { b, n: m.n }); } }
  grudge(pen, k, 4); return say(c, 'owed.no', ['“I see,” says {b}. He went on nodding for some time.', '{b} said that it was easily done, forgetting. He scratched the date into your wall, to help you.'], { b });
}
function offer(c: Ctx, pen: Pen) {
  const g = pen.menu; if (!g.length) return;
  if (pen.biz === 'auto') { writing('quiet', () => { startFix(c, g[0]); playFix(c); }); return; }
  raise(c, 'pen_fix', { a: g[0], b: g[1] ?? '', c: g[2] ?? '' });
}

// ---------------------------------------------------------------- what the page sends

/** Every button of the Yard page while he is inside. What comes back is the line to show, or nothing. */
export function penAct(c: Ctx, key: string): string {
  const { w } = c, pen = penOf(w); if (!pen) return 'The moment for that has gone.';
  const [a, b, d] = key.split(':'), h = pen.hour;
  switch (a) {
    case 'way': return tellMinder(w, b);
    case 'biz': pen.biz = b === 'auto' ? 'auto' : 'me'; return '';
    case 'danger': pen.danger = b === 'auto' ? 'auto' : 'me'; return '';
    case 'wake': pen.wake = !pen.wake; return '';
    case 'walk': if (canWalk(w, pen)) return canWalk(w, pen)!; goOut(c); return '';
    case 'goal': if (inHole(w)) return 'You\'re in the hole.'; if (pen.menu.includes(b as Goal)) startFix(c, b as Goal); return '';
    case 'deal': return deal(c, b as Role, d);
    case 'night': night(c); return '';
    case 'on': return nightAct(c, key.slice(3));
    case 'myway': return pen.fix && pen.fix.phase !== 'done' ? playFix(c) : '';
    // the hour
    case 'send': if (h) send(h, Number(b), d as Spot); return '';
    case 'do': if (h) { hourAct(h, key.slice(3)); if (h.over) { closeBooks(h); comeIn(c); } } return '';
    case 'undo': if (h) pen.hour = undo(h); return '';
    case 'pass': if (h) { pass(h); if (h.over) comeIn(c); } return '';
    case 'leaveit': if (h && !h.over) { const [x, f] = bold(w); pen.hour = playOut(h, x, f); comeIn(c); } return '';
    case 'in': if (h?.over) pen.hour = undefined; return '';
  }
  return '';
}
export const canWalk = (w: World, pen: Pen): string | undefined => (inHole(w) ? 'You\'re in the hole.' : (prisonOf(w)?.lock ?? 0) >= 2 ? 'The yard is shut while the lockdown lasts.' : (youIn(w)?.health ?? 100) < 20 ? 'You can\'t stand up for an hour.' : pen.walked === pen.month ? 'You\'ve had your hour this month.' : undefined);

// ---------------------------------------------------------------- the letters

const gone = 'It\'s past now, whatever it was.';
const asking = (w: World) => { const pen = penOf(w), p = pen && whisperer(pen); return !pen || pen.heard ? [] : [{ ...opt('ask', p ? `Ask ${p.n} first, and then go out` : 'Ask round first, for two cartons', 'You\'d know what everybody means to do for the first twenty minutes.'), off: !p && pen.smokes < 2 }]; };
/** How it's called: what somebody has seen of {b} and his men since the morning. */
const calls = (w: World, pen: Pen, k: CrewKey): Said[] => {
  const { m } = dateOf(w.day), g = pen.crews[k].grudge.me ?? 0, cold = m < 3 || m > 9, some = pen.crews.me.men.some((x) => !x.boss && !x.back), has = (Object.keys(SPOTS) as Spot[]).some((p) => pen.held[p] === 'me');
  return [`{b}'s men are going out today, all of them, and two of them hate the ${cold ? 'cold' : 'heat'}.`, [has, '“Is it true that you\'re leaving us {p}?” one of {b}\'s men asked you at breakfast. He wouldn\'t say where he\'d heard it.'],
    'The yard is being cut up again. {b} has been seen drawing it on a table with his finger, in the soup.', '{b} sent word that he\'d like to see you by the wall, for a talk. He sent it by the biggest man he\'s got.',
    'Somebody has left a brick on your bunk. It\'s out of the yard wall, and you can tell which end from the moss. That\'s {b}\'s end.', '{b}\'s barber was cutting hair until midnight. They do that when they think that people will be looking at them.',
    'There are four guards on the gate today, and as a rule there are two. One of them asked {b} if he\'d slept well.', '{b} has given up smoking. He told everybody that he wants his wind back by this afternoon.',
    'Somebody has been good to the tower. A man saw the parcel go up, and the string come down.', '{b}\'s table didn\'t eat its breakfast. They wrapped the bread up in handkerchiefs, as you would for a long day.',
    'One of {b}\'s men has written to his mother. He isn\'t a man who writes to his mother.', 'The chaplain stopped {b} on the stairs, and asked him what sort of a day it was going to be. {b} asked him what he\'d heard.',
    'Two of {b}\'s men were measuring the yard yesterday, in paces, and writing it down.', 'Nobody borrowed anything at breakfast. It means that nobody wants to owe anybody, and that isn\'t a good sign.',
    '{b} has had his boots mended. He went from table to table and showed everybody the soles.', '{b} has asked for the loan of a watch. He wants to know how long an hour is, he says, when it\'s done properly.',
    [m > 1 && m < 5 || m > 7 && m < 11, 'It has rained for three days, and nobody has been let out. {b} has been walking up and down in his cell. You can hear him turn.'], [m === 11 || m < 2, 'There\'s snow in the yard, and not a mark on it yet. {b} has told his men where he wants the first ones.'],
    [m > 4 && m < 8, 'There\'s one strip of shade out there at this time of year, along the wall. {b} means to have the wall.'], [g >= 3, '{b} has let it be known that he\'s got nothing against you. He told your men first, one at a time.'],
    [pen.keys !== undefined && w.day - pen.keys < 130, 'People still call it your yard. {b} asked a guard who had signed for it.'], [some, 'Your men asked you this morning if they were going out. They only ask when they\'d like to be told no.'],
    [(prisonOf(w)?.tension ?? 0) > 45, 'Somebody threw a tray last night, and by lights out everybody had thrown one. They\'re letting you all into the yard today, to get over it.']];
};
/** A man has said what he's going to do to him, and today's the day. */
const promised = (again: boolean, over: string): Said[] => [
  '{s} has told people what {he}\'s going to do to you. {He}\'s going to do it out there, in front of everybody, because otherwise what\'s the use.', 'There\'s a man selling places on the steps for this afternoon, at a cigarette each. It\'s you and {s} that they\'re coming to see.',
  'The man in the next cell has asked if he can have your blanket, after. He\'d heard {s} talking in the showers.', '{s} sent somebody up to ask which hand you write with. {He}\'d like to leave you that one.', 'They\'re giving three to one on {s}. You had it from a man who\'s put four cigarettes on you, and wanted to know how you\'d been sleeping.',
  '{s} has borrowed a pair of boots for today. {His} own are good enough to walk in.', 'Nobody sat across from you at breakfast. {s} was two tables off, and they didn\'t want to be in {his} way when {he} looked up.',
  [again, 'It\'s {s} again. {He} let it lie after the last time, and now {he} has told people that {he} only ever stopped for breath.'], [again, '{s} has been out there for you once already. This morning {he} went round and told the same people to keep the same afternoon free.'],
  [over === 'owed', 'You owe {s}, and it\'s late. {He} has stopped asking you for it. {He}\'ll take it off you out there, {he} says, and people can count along.'], [over === 'war', 'Your people and {s}\'s are at war outside. In here the whole of it comes down to {him} and you, and {he}\'d like to get on with it.'],
];
/** And who he'd have beside him. */
const beside = (c: Ctx, pen: Pen): string => {
  const l = pen.crews.me.men.filter((m) => !m.boss && !m.back).map((m) => m.n), n = l.length; if (!n) return say(c, 'alone', ['You\'ve got an hour out there, and nobody who\'d stand with you.', 'There\'s nobody left on his feet who\'d stand next to you. It\'s a long hour.', 'You\'d be down there by yourself, for an hour, with your back to something.']);
  return say(c, 'beside', ['You\'ve got an hour out there, and {who} to stand with you.', '{who} would go down with you. After that it\'s an hour until the bell.', 'You could count on {who}, and on having a wall behind you. It\'s an hour.', `{who} ${n > 1 ? 'have' : 'has'} asked you where you'll want ${n > 1 ? 'them' : 'him'}.`, 'It\'s only an hour. You\'d have {who} next to you for it.'], { who: n < 3 ? l.join(' and ') : n === 3 ? `${l[0]}, ${l[1]} and ${l[2]}` : `${l[0]}, ${l[1]} and ${numberWord(n - 2)} more` });
};
const YARD = new Inside('pen_yard', {
  stamp: 'YARD TIME',
  title: ({ c, x }, pen) => (pen.sought !== undefined || (pen.crews[x.k as CrewKey].grudge.me ?? 0) >= 5 ? say(c, 't1', ['Somebody is waiting for you', 'They\'ve taken their cards in', 'Don\'t go out today', 'Jackets on', 'It\'s very quiet by the wall', 'Nobody will look at you']) : say(c, 't2', ['Yard time', 'An hour of sky', 'The gate is open', 'Down the stairs, in twos', 'Caps on', 'Fresh air', 'Six places and a wall', 'Until the bell'])),
  words: ({ c, w, x }, pen) => {
    const k = x.k as CrewKey, b = bossName(pen, k), s = P(w, pen.sought), p = (Object.keys(SPOTS) as Spot[]).find((q) => pen.held[q] === 'me');
    const first = s ? say(c, 'sought', promised(!!x.again, String(x.over ?? '')), { s: `${s.first} ${s.last}`, he: he(s), He: He(s), his: his(s), His: His(s), him: him(s) }) : say(c, 'call', calls(w, pen, k), { b, p: p ? SPOTS[p] : '' });
    return `${first}\n\n${beside(c, pen)}`;
  },
  choices: ({ w }) => [opt('go', 'Go out', 'You play the hour yourself. The clock stops until you come in.'), ...asking(w), opt('auto', 'Go out, and do what you usually do', 'It plays itself, in your usual manner, and you\'re told.'), opt('stay', 'Stay on the tier', 'Nobody can touch you in there. You\'d lose a place, and some of your name.')],
  auto: 'auto',
  chosen: ({ c, w, x }, pen, key) => {
    if (key === 'ask') { askRound(w); goOut(c); return ''; }
    if (key === 'go') { goOut(c); return ''; }
    if (key === 'auto') return goOut(c, true);
    pen.sought = undefined; const mine = (Object.keys(SPOTS) as Spot[]).filter((s) => pen.held[s] === 'me'), k = x.k as CrewKey; loseJuice(youIn(w)!, 5); grudge(pen, k, -1);
    const p = mine[mine.length - 1]; if (p) pen.held[p] = k;
    const lost = p ? ` ${say(c, 'lost', [`{p} ${p === 'weights' || p === 'dice' || p === 'steps' ? 'are' : 'is'} {b}'s now.`, '{b} had {p} before the bell.', 'You could see from the landing that {b} had {p}.'], { p: SPOTS[p], b: bossName(pen, k) })}` : '';
    return say(c, 'stay', ['You said that you had a cold.{lost} For a week, people asked you how the cold was.', 'You had letters to write, you said. You don\'t write letters, and everybody knows it.{lost}', 'It was your knee. It was the left one on Monday, and by the Thursday it was the right one.{lost}', 'You lay there with your eyes shut until they\'d all gone down. Nobody tried to wake you, and people have mentioned it.{lost}', 'The guard asked if you were coming, and you turned a page. It was a hymn book.{lost}'], { lost });
  },
});
/** How he comes to be thinking about it. */
const idle = (pen: Pen): Said[] => [
  'There\'s a crack in the ceiling the shape of a boot, and you\'ve been looking at it since the count. You\'ve had an idea. You\'ve had more than one.', 'You\'ve got nothing in here except time, a few friends, and a fair idea of what people want.', 'You can lie on your bunk in here and be a number. You\'ve never been any good at sums.',
  'The man in the next cell has made a ship out of matches. It has taken him four years. You told him that it was very fine, and went back and thought of something else to do.', 'You\'ve read the newspaper, and you\'ve read the piece of it that was round the soap. Somewhere between the two you had an idea.',
  'The lights went out at nine. By ten you had it all worked out but the one part, and you lay there and walked round the one part.', 'Somebody asked you at supper what you do. You told him what you used to do. “No,” he said, “in here.”',
  'There are four hundred men in here, and every one of them is short of something. You\'ve been making a list.', 'You\'ve started to know people by their feet, going past. It\'s time that you found yourself something to do.', 'A guard told you that you\'d settled in nicely. You\'ve been thinking about that ever since.',
  'You won a pencil at cards. You\'ve been drawing the building on the underside of the shelf, from memory, and you\'ve got as far as the stairs.', 'They kept you all in today, and you heard a good deal through the wall about who owes what to whom.',
  [!!pen.fix?.won, 'They still talk about the last thing, on the landing below yours. They\'ve got most of it wrong. You\'ve been wondering if it could be done again, and better.'],
];
const FIX = new Inside('pen_fix', {
  waits: 20,
  title: ({ c }) => say(c, 't3', ['Something to do', 'It can\'t all be cards', 'You\'ve been lying there thinking', 'What could be got done in here', 'Something better than patience', 'After lights out', 'An idea, about half past two', 'You\'ve been counting doors', 'What everybody is short of']),
  words: ({ c, x }, pen) => `${say(c, 'fixopen', idle(pen))}\n\n${say(c, 'fixhow', ['It would mean going to see people. Every one of them wants something.', 'You\'d have to go and ask, door by door, and nobody in here does anything for nothing.', 'You couldn\'t do it by yourself. You\'d need the men with the keys and the aprons, and they\'d each need something from you.', 'It would be five days of talking, and most of that would be listening.', 'None of it can be done lying down. There are people to see, and they\'ve all got something on their minds.', 'It would have to go through other men\'s hands, and they\'re all holding them out.'])}${x.b ? '' : ' There\'s only the one thing worth doing at present.'}`,
  choices: ({ x }) => [...[x.a, x.b, x.c].filter(Boolean).map((g) => opt(`g:${g}`, GOALS[g as Goal].title, `${GOALS[g as Goal].win}. ${GOALS[g as Goal].pays}`)), opt('no', 'Not this month', 'Something else will come up.')],
  auto: ({ x }) => `g:${x.a}`,
  chosen: ({ c }, pen, key) => {
    // he isn't asked again before he has had time to change his mind; the page still has them
    if (key === 'no') { pen.rest = pen.month + 2; return say(c, 'fixno', ['You turned over and looked at the wall instead.', 'You played patience until lights out. It came out twice, and nobody saw it.', 'You slept on it. You mean to sleep on it for some time.', 'You went back to looking at the ceiling. There\'s a new crack.', 'Two floors down, somebody else had an idea. You lay and listened to them come for him.', 'You told yourself that you\'d think about it. You were very understanding.']); }
    const f = startFix(c, key.slice(2) as Goal); return f ? `${goalText(pen, f, f.news)}\n\n${say(c, 'fixgo', ['It\'s on the Yard page. You\'ve got five days\' worth of talking to do.', 'You\'ve got five days to see people in. They\'re all on the Yard page.', 'The ones that you\'d have to see are on the Yard page, and you\'ve got five days.'])}` : gone;
  },
});
const OWED = new Inside('pen_owed', {
  stamp: 'A DEBT', waits: 20, gone: { title: 'An old debt', words: gone },
  title: ({ x }, pen) => `${bossName(pen, x.k as CrewKey)} has come to collect`,
  words: ({ c, x }, pen) => say(c, 'owed', ['You asked {b} to leave it for a day, and he left it. Now he has sat down on the end of your bunk, without being asked, and he\'s admiring your blanket.\n\n“You said that you\'d owe me,” he says.', '{b} has sent you a cup of coffee with sugar in it. He came up behind it, to see you drink it.\n\n“So,” he says, “about that day in the yard.”', '{b} is in your doorway with his cap in his hands, like somebody who has come about the rent.\n\n“I told my men to stand still for you,” he says. “It isn\'t good for them. It makes them think.”'], { b: bossName(pen, x.k as CrewKey) }),
  choices: (_s, pen) => [{ ...opt('pay', 'Four cartons', 'You\'d be square, and he\'d think better of you.'), off: pen.smokes < 4 }, { ...opt('work', 'Lend him a man for a month', 'You\'d have one fewer in the yard.'), off: !pen.crews.me.men.some((m) => !m.boss && !m.back) }, opt('no', '“I don\'t remember that.”', 'He\'d remember it for you.')],
  auto: 'pay', chosen: ({ c, x }, _pen, key) => settleUp(c, x.k as CrewKey, key) || gone,
});
/** He never played it out, so it went ahead without him. */
const DONE = new Notice('pen_done', { stamp: 'THE YARD', art: 'bars', title: ({ x }) => GOALS[x.k as Goal]?.title ?? 'The night', words: ({ c, x }) => `${say(c, 'late', ['You left it so long that it went ahead without you.', 'They couldn\'t wait for you any longer, and it was done on the Tuesday.', 'It was all arranged, and you were on your bunk with your boots off, and it went off without you.', 'You\'d meant to see to it yourself. The others saw to it.', 'Somebody woke you up to tell you that it was over.'])}\n\n${x.t}`, ok: 'So that was that' });
export const PEN_LETTERS = [YARD, FIX, OWED, DONE, ...HOME_LETTERS];
export function wirePen() { sought.call = (c, by, over) => { const pen = penOf(c.w); if (!pen) return false; callYard(c, by, over); return true; }; director.add(...PEN_LETTERS); gateHook.out = atTheGate; }
