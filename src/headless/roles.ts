// What a man can do and what he is like: the nine trades (seeded from his history, practised on jobs, taught, paid for, carried
// five at a time), the turnings that change his nature, and what his page says about both.
// Usage: npx tsx src/headless/roles.ts [seed=4242]
import { newWorld } from '../sim/gen';
import { ctxOf, isAlive } from '../sim/world';
import { advanceDay } from '../sim/tick';
import { members } from '../sim/outfits';
import { dossier, tradeViews } from '../sim/view';
import { beginLife, PATHS } from '../sim/paths';
import { jobPlanView, workView } from '../sim/view3';
import { makeJob, oddsOf, specialities } from '../sim/jobs';
import { cmdTrade, learnFromJob, practise, settle, tradeLevel, tradesOf } from '../sim/trades';
import { TRADE_KEYS } from '../sim/data/trades';
import { JOBS, type Role } from '../sim/data/jobs';
import { TRAITS } from '../sim/data/traits';
import { traitDoes } from '../sim/traitinfo';
import { myTurnings, turn, TURNINGS } from '../sim/turnings';
import { resolveDecision } from '../sim/events';
import { approachActions, runApproach } from '../sim/approaches';
import { wire } from '../sim/wire';
import { lint, report, type Slips } from './slips';
import type { Person, World } from '../sim/types';

const seed = Number(process.argv[2] ?? 4242);
wire();
let failures = 0;
const say = (ok: boolean, what: string, detail = '') => {
  console.log(`${ok ? '  ok  ' : '  FAIL'} ${what}${detail ? ` (${detail})` : ''}`);
  if (!ok) failures++;
};
const seen: string[] = [];
const read = (s: string | void) => { if (s) seen.push(s); return s ?? ''; };

const w: World = newWorld({ seed });
const c = ctxOf(w);
w.player.auto = true;
for (let i = 0; i < 45; i++) advanceDay(c);
w.player.auto = false;
w.pending = [];
const pl = w.people[w.player.charId];
const o = w.outfits[pl.outfitId as number];
const mates = members(w, o).filter((x) => x.id !== pl.id && isAlive(x) && x.sex === 'm');
const blank = (p: Person, t: Partial<Record<Role, number>> = {}) => { p.trades = { ...t }; p.got = {}; };

console.log('A. where trades come from');
{
  const men = Object.values(w.people).filter((p) => isAlive(p) && p.outfitId !== null && p.rank !== 'none');
  say(men.every((p) => !!p.trades), 'every man in the life has his trades written down', `${men.length}`);
  say(men.every((p) => Object.keys(tradesOf(p)).length <= 5), 'nobody carries more than five');
  const some = men.filter((p) => specialities(p).length > 0).length / men.length;
  say(some > 0.6, 'most of them can do something', `${Math.round(some * 100)} per cent`);
  const v = mates[0];
  blank(v, { wheelman: 5 });
  const cunning = v.skills.cunning = 9;
  read(practise(c, v, 'wheelman', 2, 'on the truck, 1920'));
  say(tradeLevel(v, 'wheelman') === 1 && v.skills.cunning === cunning + 1, 'enough practice makes him able, and adds a point of cunning');
  blank(v, { wheelman: 30, muscle: 30, books: 30, gun: 30, talker: 30 });
  practise(c, v, 'eyes', 2, 'x');
  say(tradesOf(v).eyes === undefined, 'a sixth trade does not stick');
  blank(v, { wheelman: 30, muscle: 30, books: 3, gun: 30, talker: 30 });
  practise(c, v, 'eyes', 2, 'x');
  say(tradesOf(v).eyes !== undefined && tradesOf(v).books === undefined, 'unless one of the five never came to anything');
}

console.log('B. on a job');
{
  const def = JOBS.find((d) => d.roles.length >= 2 && !d.war && d.crew[1] >= 2)!;
  const job = makeJob(c, def, pl, pl.hood, 'own');
  const [r1, r2] = def.roles;
  const [a, b] = mates;
  blank(pl); blank(a); blank(b);
  const p0 = oddsOf(w, job, undefined, [a.id, b.id]).p;
  blank(a, { [r1]: 10 }); const p1 = oddsOf(w, job, undefined, [a.id, b.id]).p;
  blank(a, { [r1]: 80 }); const p3 = oddsOf(w, job, undefined, [a.id, b.id]).p;
  say(p0 < p1 && p1 < p3, 'an able man helps, and a master helps more', `${[p0, p1, p3].map((x) => x.toFixed(2)).join(', ')}`);
  const pv = jobPlanView(w, job.id, undefined, [a.id, b.id])!;
  say(pv.parts.some((x) => x.level === 3 && x.who) && pv.parts.some((x) => x.level === 0 && x.who), 'the plan says who does what, and who is learning', pv.parts.map((x) => `${x.label}: ${x.who} ${x.word}`).join('; '));
  for (let i = 0; i < 5; i++) learnFromJob(c, def, [r1, r2], pl, [a, b], true, 'the test').forEach(read);
  say([pl, a, b].some((x) => tradeLevel(x, r2) >= 1), 'five jobs later somebody can fill the empty place');
}

console.log('C. lessons');
{
  blank(pl); pl.wealth = 5000; w.player.ap = 20;
  const r = TRADE_KEYS[0];
  read(cmdTrade(c, 'learn', r));
  say(!!pl.course, 'the player can pay to learn one');
  say(/One thing at a time/.test(read(cmdTrade(c, 'learn', TRADE_KEYS[1]))), 'one at a time');
  w.player.auto = true; for (let i = 0; i < 110; i++) advanceDay(c); w.player.auto = false; w.pending = [];
  say(!isAlive(pl) || tradeLevel(pl, r) >= 1, 'and comes out able');
  const t = mates.find((x) => isAlive(x) && x.outfitId === pl.outfitId && !x.inside && (x.rank === 'associate') && x.houseId !== pl.houseId);
  if (t && isAlive(pl)) {
    blank(pl, { mechanic: 30 }); blank(t);
    pl.wealth = 5000; w.player.ap = 20;
    const acts = approachActions(w, pl, t, 20, 0);
    say(acts.some((x) => x.key === 'teachtrade') && acts.some((x) => x.key === 'schooltrade'), 'his page offers to teach him or send him to lessons');
    for (const x of acts.filter((y) => y.key === 'teachtrade' || y.key === 'schooltrade')) { read(x.label); read(x.hint); for (const q of x.opts ?? []) { read(q.label); read(q.hint); } }
    for (let i = 0; i < 8 && !tradesOf(t).mechanic; i++) { w.player.taught = {}; w.player.ap = 20; read(runApproach(c, 'teachtrade', 'mechanic', t, 0).text); }
    say((tradesOf(t).mechanic ?? 0) >= 6, 'and the lesson takes');
    w.player.ap = 20; read(runApproach(c, 'schooltrade', 'books', t, 0).text);
    say(t.course?.role === 'books', 'and the paid one starts');
  }
}

console.log('D. what changes a man');
{
  const him = mates.find((x) => isAlive(x) && x.traits.filter((q) => TRAITS[q]?.group === 'temperament').length <= 1)!;
  for (const t of TURNINGS) for (const way of t.ways) { read(t.title); read(t.text(w, him)); read(way.label); read(way.hint); read(turn(c, structuredClone(him), t, way.key)); }
  pl.kills = 3; pl.turns = TURNINGS.map((t) => t.key).filter((k) => k !== 'blood'); pl.traits = []; pl.inside = undefined; pl.away = undefined;
  w.player.cool = {}; w.pending = [];
  myTurnings(c);
  if (!w.pending.length) for (let i = 0; i < 70 && !w.pending.some((x) => x.kind === 'turning'); i++) { advanceDay(c); w.pending = w.pending.filter((x) => x.kind === 'turning'); }
  const d = w.pending.find((x) => x.kind === 'turning');
  say(!!d, 'the third killing brings the player a letter');
  if (d) { read(resolveDecision(c, d.id, 'easy')); say(pl.traits.includes('cruel') && !!pl.got?.cruel, 'and what he picks is what he becomes', pl.got?.cruel?.w); }
  w.player.cool = {}; w.pending = []; myTurnings(c);
  say(!w.pending.some((x) => x.kind === 'turning'), 'and it does not come twice');
}

console.log('E. what the page says');
{
  const d = dossier(w, pl.id)!;
  say(!!d.knownFor?.length && d.knownFor.every((k) => k.use.length > 8 && k.from.length > 3), 'your trades say what they are for and where you got them');
  say(d.traits.every((t) => t.does.length > 0), 'every trait says what it does');
  say(workView(w)?.trades.length === 9, 'the Work screen explains all nine');
  const mute = Object.keys(TRAITS).filter((k) => !traitDoes(k, false) && TRAITS[k].group !== 'office');
  say(mute.length === 0, 'no trait in the game is only a word', mute.join(', '));
  for (const k of Object.keys(TRAITS)) { read(traitDoes(k, false)); read(traitDoes(k, true)); }
  const stranger = Object.values(w.people).find((x) => isAlive(x) && x.outfitId !== null && x.outfitId !== pl.outfitId && x.rank === 'soldier');
  if (stranger) { settle(stranger); const s = dossier(w, stranger.id)!; say(s.intel >= 1 || s.knownFor === undefined, 'a man you know nothing about shows no trades'); }
}

console.log('F. every way in');
for (const p of PATHS) {
  const sw = newWorld({ seed: seed + 1, path: p.key, heritage: 'italian' });
  const sc = ctxOf(sw);
  beginLife(sc, { path: p.key, heritage: 'italian', houseName: 'Test', firstName: 'Sal' } as Parameters<typeof beginLife>[1]);
  const v = tradeViews(sw, sw.people[sw.player.charId]);
  v.forEach((x) => read(x.from.charAt(0).toUpperCase() + x.from.slice(1)));
  say(v.length >= 1 && v[0].level === 1, `${p.label}: starts able in a trade`, v.map((x) => `${x.name} ${x.word}, ${x.from}`).join('; '));
}

console.log('G. the words');
const slips: Slips = new Map();
for (const s of seen) lint(slips, 'roles', s);
say(report(slips) === 0, 'no slips in the text', `${seen.length} lines`);

if (failures) { console.log(`\nroles: ${failures} FAILED`); process.exit(1); }
console.log('\nroles: all well');
