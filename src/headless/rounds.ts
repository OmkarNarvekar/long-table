// The rounds: the auto mode for days inside. A day spends only the hours a man has; it picks from a short list of safe
// things; priority and then the longest wait decide who gets the day; the clock is handed back for a hearing, a hurt or
// the gate; and the log reads like the game.
// Usage: npx tsx src/headless/rounds.ts [seed=4242]
import { newWorld } from '../sim/gen';
import { ctxOf, isAlive } from '../sim/world';
import { advanceDay } from '../sim/tick';
import { sendToPrison } from '../sim/prison';
import { cmdRounds, defaultTreat, doRounds, rosterOf, roundsLog } from '../sim/rounds';
import { YEAR } from '../sim/calendar';
import { wire } from '../sim/wire';
import { lint, report, type Slips } from './slips';

const seed = Number(process.argv[2] ?? 4242);
wire();
let failures = 0;
const say = (ok: boolean, what: string, detail = '') => { console.log(`${ok ? '  ok  ' : '  FAIL'} ${what}${detail ? ` (${detail})` : ''}`); if (!ok) failures++; };
const slips: Slips = new Map();

const w = newWorld({ seed });
const c = ctxOf(w);
w.player.auto = true;
for (let i = 0; i < 90; i++) advanceDay(c);
w.player.auto = false;
const pl = w.people[w.player.charId];
const others = Object.values(w.people).filter((p) => p.id !== pl.id && p.sex === 'm' && p.tier === 'full' && isAlive(p) && !p.inside && p.houseId !== pl.houseId).slice(0, 6);
for (const o of others) sendToPrison(c, o, 'coldwater', w.day + 4 * YEAR, 'a warehouse job');
sendToPrison(c, pl, 'coldwater', w.day + 6 * YEAR, 'a payroll robbery');
pl.inside!.juice = 40;
pl.wealth = 400;
pl.health = 100;

console.log('who gets the day');
const roster = rosterOf(w).filter((x) => !x.guard);
say(roster.length >= 4, 'there are men on the tier to deal with', String(roster.length));
for (const x of roster) cmdRounds(w, { who: x.p.id, treat: 'leave' });
const [a, b, d] = roster.map((x) => x.p);
cmdRounds(w, { who: a.id, treat: 'neutral', pri: 3 });
cmdRounds(w, { who: b.id, treat: 'neutral', pri: 3 });
cmdRounds(w, { who: d.id, treat: 'neutral', pri: 1 });
cmdRounds(w, { on: true, focus: 'balanced' });
const seen: number[] = [];
let maxAcc = 0;
for (let i = 0; i < 6; i++) {
  w.player.ap = 6;
  const before = w.player.rounds!.log.length;
  doRounds(c);
  maxAcc = Math.max(maxAcc, 6 - (w.player.ap ?? 0));
  const e = w.player.rounds!.log[before];
  if (e?.p) seen.push(e.p.id);
  w.day++;
}
say(seen.length >= 4 && seen.every((id) => id === a.id || id === b.id), 'only the high priority men are seen while they can be', seen.join(','));
say(new Set(seen).size === 2 && seen.every((id, i) => i === 0 || id !== seen[i - 1]), 'they take turns: the one seen longest ago goes first', seen.join(','));
say(maxAcc <= 6 && (w.player.ap ?? 0) >= 0, 'a day never spends more than six hours', String(maxAcc));

console.log('what it will not do');
const bad = new Set(['hit_inside', 'escape', 'recruit']);
cmdRounds(w, { who: a.id, treat: 'threaten', pri: 3 });
cmdRounds(w, { who: b.id, treat: 'fawn', pri: 3 });
const allowed = /^(yard|job|word_out|parole)$/;
w.player.rounds!.log = [];
for (let i = 0; i < 80; i++) {
  w.player.ap = 6; w.player.cool = {}; w.pending = [];
  pl.health = 100;
  doRounds(c);
  w.day++;
}
const log = w.player.rounds!.log;
say(log.length > 40, 'it works most days', String(log.length));
say(log.every((e) => !e.a || (allowed.test(e.a) && !bad.has(e.a))), 'it only ever holds court, works, sends word or goes to the board');
say(log.every((e) => !e.p || /^(in_lean:(cut|stare)|in_share:(table|smokes)|in_tier:|in_back:|in_pass:|in_aloof:)/.test(e.p.k)), 'with a man it never fights');
say(!log.some((e) => e.a === 'parole'), 'no parole board unless the clock was stopped for it first');
say(new Set(log.filter((e) => e.a).map((e) => e.a)).size >= 2, 'the days vary', [...new Set(log.map((e) => e.a))].join(','));
say(pl.wealth >= 20, 'it did not spend the man into the ground', String(Math.round(pl.wealth)));

console.log('when it hands the day back');
pl.health = 60;
w.player.rounds!.health = 100;
w.player.ap = 6;
doRounds(c);
say(!!w.player.rounds!.halt && /hurt/.test(w.player.rounds!.halt!), 'a beating stops the clock', w.player.rounds!.halt);
cmdRounds(w, { on: true });
say(!w.player.rounds!.halt, 'turning it on again clears the stop');
pl.inside!.parole = w.day;
pl.health = 100; w.player.rounds!.health = 100;
doRounds(c);
say(!!w.player.rounds!.halt && /parole/.test(w.player.rounds!.halt!), 'the parole board stops the clock');
w.player.rounds!.halt = undefined;

console.log('defaults and the log');
say(defaultTreat(w, pl, a, true) === 'neutral', 'a guard is met neutrally');
say(others.every((o) => defaultTreat(w, pl, o, false) !== 'threaten'), 'nobody is threatened until the player says so');
const lines = roundsLog(w, pl.inside!.job);
say(lines.length > 0 && lines.some((l) => l.head.startsWith('Week of')), 'the log rolls the older days up by the week', String(lines.length));
for (const l of lines) lint(slips, 'rounds log', l.text);
say(lines.every((l) => !/undefined|NaN|\[object|—|–|\s{2,}/.test(l.text)), 'the log is clean');
console.log(lines.slice(0, 3).map((l) => `    ${l.head}: ${l.text}`).join('\n'));
say(report(slips) === 0, 'no slips in the text');
console.log(failures ? `\n${failures} FAILED` : '\nall ok');
process.exit(failures ? 1 : 0);
