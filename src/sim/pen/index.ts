// Doing time, month by month: the letters that ask him out into the yard, what an hour out there leaves behind it, what his rooms
// bring in, and who plays what when he would sooner not. The rules of the hour are in hour.ts and of getting something done in
// fix.ts. What it is made of is in docs/YARD.md.
import { he, He } from '../text';
import type { EventSpec } from '../events';
import { evOpt as opt, raise, registerSpecs } from '../events';
import { allowWait } from '../directors/window';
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
import { bossName, cap, carKey, grudge, inHole, makePen, muster, newKeeper, note, penOf, prisonOf, RIVALS, worst, youIn } from './kit';
import { GOALS, type Goal, type Role } from './people';
import { askRound, atTheGate, HOME_SPECS, homeMonthly, scar, tellMinder, whisperer } from './home';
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
  else if (quiet && (pen.month % 2 === 1 || rng.chance(0.3))) offer(c, pen);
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
  return rng.chance(Math.min(0.85, (since < 1.5 ? 0 : 0.08) + g * 0.055 + Math.max(0, t - 45) / 250 + Object.keys(pen.rooms).length * 0.04));
}
/** Yard time, and somebody wants something. `by` is a man who has said that he'd hurt him. */
export function callYard(c: Ctx, by?: number): void {
  const { w } = c, pen = penOf(w), me = youIn(w); if (!pen || !me || pen.hour || w.pending.some((d) => d.kind === 'pen_yard')) return;
  pen.sought = by; pen.lastYard = w.day;
  const k = seeker(pen);
  if (pen.danger === 'auto' && !(pen.wake && (by !== undefined || (pen.crews[k].grudge.me ?? 0) >= 7 || me.health < 35))) { note(w, `Yard time. ${goOut(c, true)}`); return; }
  raise(c, 'pen_yard', { k }, true);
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
const why = (c: Ctx, pen: Pen, k: CrewKey): string => {
  const b = bossName(pen, k), g = pen.crews[k].grudge.me ?? 0;
  return pen.sought !== undefined || g >= 6 ? anew(c, 'pen:hot', [`${b}'s men have come out with their jackets on, and it's warm.`, `${b} hasn't looked at you once. He's looked at everybody else.`, `Somebody told you at breakfast to stay in today. He wouldn't say who had told him.`, `The men who usually play cards by the wall have taken their cards in.`])
    : g >= 3 ? anew(c, 'pen:warm', [`${b} has been asking people where you like to stand.`, `One of ${b}'s men spat near your foot in the mess. It might have been an accident.`, `${b} sent you a good morning by three different men.`])
      : anew(c, 'pen:cool', ['It\'s a fine day, and nobody trusts it.', 'Forty minutes of sky. Everybody has been waiting for it since yesterday.', 'They\'ve hosed down the court. Nobody has said why.', 'There\'s a new man in the tower, and he\'s eating a sandwich.']);
};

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
    t.push(anew(c, 'pen:down', ['You came round in the infirmary with a tube in your arm. The orderly said that you\'d been asking for your mother.', 'You woke up on your side. They\'d sewn you with black thread, and not very straight.', 'It was the bed by the window. A man in the next one said that he\'d seen the whole thing, and that he hadn\'t seen a thing.'])); if (mark) t.push(mark);
  } else if (o.k === 'shot' && o.by === 'me') { my.hole = w.day + rng.int(12, 24); my.at = 'hole'; my.record = (my.record ?? 0) + 1; my.scrut = Math.min(100, my.scrut + 15); loseJuice(me, 2); t.push('The tower fired once, over your heads, and everybody pointed at you. They took your belt and your laces, and shut the door.'); }
  else if (o.k === 'shot') { const cr = pen.crews[o.by!]; for (const m of cr.men) m.back ??= w.day + 25; t.push(`${bossName(pen, o.by!)}'s men went to the hole in a line, with their hands on their heads. You stood and watched them go by.`); }
  if (o.k !== 'down' && !(o.k === 'shot' && o.by === 'me')) {
    if (o.keys) {
      const had = pen.keys !== undefined && w.day - pen.keys < 130; pen.keys = w.day; earnJuice(w, me, 'keys', 15); my.fear = Math.min(100, my.fear + 4); if (ps.sec?.yard) { const i = ps.sec.yard.inf, k = carKey(w); i[k] = Math.min(100, (i[k] ?? 0) + 25); } pen.smokes += 3;
      t.push(had ? anew(c, 'pen:kept', ['It\'s still your yard. A man moved off the bench when he saw you coming, and he was on your side.', 'You kept it. Three men brought you tribute, and one of them brought you a pear.', 'Nobody has asked who has the keys since the spring.']) : anew(c, 'pen:keys', ['You\'ve got the keys to the yard. There aren\'t any keys. There\'s only that everybody stops talking when you walk over.', 'When the bell went they waited for you to go in first. That\'s how you found out that it\'s your yard.', 'The yard\'s yours. A man you\'d never met came over to ask if he could stand by the wall.']));
    } else { if (o.n) earnJuice(w, me, 'yard_hour', 3 + o.n); else loseJuice(me, 3); t.push(o.n === 2 ? 'Two places, and your own legs under you. It wasn\'t a bad hour.' : o.n === 1 ? `You came in with ${placeList(h)}, and nothing else. It'll do.` : anew(c, 'pen:none', ['You came in with nothing. You\'ll be standing by the drain tomorrow.', 'There isn\'t a place out there that\'s yours. You walked round the edge till the bell went.'])); }
  }
  if (down.length) t.push(down.length === 1 ? `${down[0]} is in the infirmary. You'll be without him for a month or two.` : `${down.slice(0, -1).join(', ')} and ${down[down.length - 1]} are in the infirmary. You'll be without them for a month or two.`);
  for (const k of RIVALS) if (h.owed[k]) t.push(`${bossName(pen, k)} says that you owe him one. He says it to everybody.`);
  if (h.pact) t.push(`${bossName(pen, h.pact)} has had his place off you, as agreed.`);
  o.text = t;
  chron(w, { kind: 'prison', text: t.join(' '), people: [me.id], houses: [me.houseId], weight: o.k === 'down' ? 2 : 1, public: false });
  return t.join(' ');
}
const placeList = (h: Hour) => (Object.keys(SPOTS) as Spot[]).filter((p) => h.held[p] === 'me').map((p) => SPOTS[p]).join(' and ');

/** Somebody stood his men down because he was asked. He'd like something for it. */
function collect(c: Ctx, pen: Pen) { const k = RIVALS.find((x) => (pen.crews[x].owed ?? 0) > 0); if (!k || !c.rng.chance(0.6)) return; if (pen.biz === 'auto') { settleUp(c, k, pen.smokes >= 4 ? 'pay' : 'work'); return; } raise(c, 'pen_owed', { k }); }
function settleUp(c: Ctx, k: CrewKey, how: string): string {
  const pen = penOf(c.w); if (!pen) return ''; const b = bossName(pen, k); pen.crews[k].owed = undefined;
  if (how === 'pay' && pen.smokes >= 4) { pen.smokes -= 4; grudge(pen, k, -2); return `${b} counted them, and shook your hand. You don't owe him anything.`; }
  if (how === 'work') { const m = pen.crews.me.men.find((x) => !x.boss && !x.back); if (m) { m.back = c.w.day + 30; grudge(pen, k, -2); return `${m.n} has gone to stand with ${b}'s men for a month. He didn't say anything. He took his own cup.`; } }
  grudge(pen, k, 4); return `“I see,” says ${b}. He went on nodding for some time.`;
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
const yardSpec: EventSpec = {
  title: (c, x) => { const pen = penOf(c.w); return pen && (pen.crews[x.k as CrewKey].grudge.me ?? 0) >= 5 ? anew(c, 'pen:t1', ['Somebody is waiting for you', 'They\'ve taken their cards in', 'Don\'t go out today']) : anew(c, 'pen:t2', ['Yard time', 'An hour of sky', 'The gate is open']); },
  text: (c, x) => {
    const pen = penOf(c.w); if (!pen) return gone; const k = x.k as CrewKey, b = bossName(pen, k), s = P(c.w, pen.sought);
    const first = s ? `${s.first} ${s.last} has told people what ${he(s)}'s going to do to you. ${He(s)}'s going to do it out there, in front of everybody, because otherwise what's the use.` : anew(c, 'pen:call', [`${b}'s men are going out today, all of them, and two of them hate the cold.`, `“Is it true that you're leaving us the bench?” one of ${b}'s men asked you at breakfast. He wouldn't say where he'd heard it.`, `The yard is being cut up again. ${b} has been seen drawing it on a table with his finger, in the soup.`, `${b} sent word that he'd like to see you by the wall, for a talk. He sent it by the biggest man he's got.`]);
    return `${first}\n\nYou've got an hour out there, and ${pen.crews.me.men.filter((m) => !m.boss && !m.back).length} men who'd stand with you.`;
  },
  options: (c) => [opt('go', 'Go out', 'You play the hour yourself. The clock stops until you come in.'), ...asking(c.w), opt('auto', 'Go out, and do what you usually do', 'It plays itself, in your usual manner, and you\'re told.'), opt('stay', 'Stay on the tier', 'Nobody can touch you in there. You\'d lose a place, and some of your name.')],
  auto: () => 'auto',
  resolve: (c, x, key) => {
    const pen = penOf(c.w), me = youIn(c.w); if (!pen || !me) return gone;
    if (key === 'ask') { askRound(c.w); goOut(c); return ''; }
    if (key === 'go') { goOut(c); return ''; }
    if (key === 'auto') return goOut(c, true);
    pen.sought = undefined; const mine = (Object.keys(SPOTS) as Spot[]).filter((s) => pen.held[s] === 'me'), k = x.k as CrewKey; loseJuice(me, 5); grudge(pen, k, -1);
    if (mine.length) pen.held[mine[mine.length - 1]] = k;
    return `You said that you had a cold. ${mine.length ? `${cap(SPOTS[mine[mine.length - 1]])} ${mine[mine.length - 1] === 'weights' || mine[mine.length - 1] === 'dice' || mine[mine.length - 1] === 'steps' ? 'are' : 'is'} ${bossName(pen, k)}'s now. ` : ''}For a week, people asked you how the cold was.`;
  },
};
const fixSpec: EventSpec = {
  title: (c) => anew(c, 'pen:t3', ['Something to do', 'It can\'t all be cards', 'You\'ve been lying there thinking', 'What a man could get done in here']),
  text: (c, x) => { const pen = penOf(c.w); if (!pen) return gone; return `${anew(c, 'pen:fixopen', ['There\'s a crack in the ceiling the shape of a boot, and you\'ve been looking at it since the count. You\'ve had an idea. You\'ve had more than one.', 'You\'ve got nothing in here except time, a few friends, and a fair idea of what people want.', 'A man can lie on his bunk and be a number. You\'ve never been any good at sums.'])}\n\nIt would mean going to see people. Every one of them wants something.${x.b ? '' : ' There\'s only the one thing worth doing at present.'}`; },
  options: (_c, x) => [...[x.a, x.b, x.c].filter(Boolean).map((g) => opt(`g:${g}`, GOALS[g as Goal].title, `${GOALS[g as Goal].win}. ${GOALS[g as Goal].pays}`)), opt('no', 'Not this month', 'Something else will come up.')],
  auto: (_c, x) => `g:${x.a}`,
  resolve: (c, _x, key) => { const pen = penOf(c.w); if (!pen) return gone; if (key === 'no') return 'You turned over and looked at the wall instead.'; const f = startFix(c, key.slice(2) as Goal); return f ? `${goalText(pen, f, f.news)}\n\nIt's on the Yard page. You've got five days' worth of talking to do.` : gone; },
};
const owedSpec: EventSpec = {
  title: (c, x) => { const pen = penOf(c.w); return pen ? `${bossName(pen, x.k as CrewKey)} has come to collect` : 'An old debt'; },
  text: (c, x) => { const pen = penOf(c.w); return pen ? `You asked ${bossName(pen, x.k as CrewKey)} to leave it for a day, and he left it. Now he has sat down on the end of your bunk, without being asked, and he's admiring your blanket.\n\n“You said that you'd owe me,” he says.` : gone; },
  options: (c) => { const pen = penOf(c.w); return [{ ...opt('pay', 'Four cartons', 'You\'d be square, and he\'d think better of you.'), off: (pen?.smokes ?? 0) < 4 }, { ...opt('work', 'Lend him a man for a month', 'You\'d have one fewer in the yard.'), off: !pen?.crews.me.men.some((m) => !m.boss && !m.back) }, opt('no', '“I don\'t remember that.”', 'He\'d remember it for you.')]; },
  auto: () => 'pay', resolve: (c, x, key) => settleUp(c, x.k as CrewKey, key) || gone,
};
const doneSpec: EventSpec = { title: (_c, x) => GOALS[x.k as Goal]?.title ?? 'The night', text: (_c, x) => `You left it so long that it went ahead without you.\n\n${x.t}`, options: () => [opt('ok', 'So that was that')], auto: () => 'ok', resolve: () => '' };
export function wirePen() { sought.call = (c, by) => { const pen = penOf(c.w); if (!pen) return false; callYard(c, by); return true; }; allowWait('pen_fix', 20); allowWait('pen_owed', 20); registerSpecs({ pen_yard: yardSpec, pen_fix: fixSpec, pen_owed: owedSpec, pen_done: doneSpec, ...HOME_SPECS }); allowWait('pen_minder', 20); allowWait('pen_visit', 15); allowWait('pen_friend', 40); gateHook.out = atTheGate; }
