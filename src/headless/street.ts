// What men know, what the street thinks, word of a crackdown, and rivals' men being out. Part A sets each up by hand; part B plays
// years as a soldier, a capo and a boss, reads everything that came out, and counts how often each thing happens.
// Usage: npx tsx src/headless/street.ts [seed=4242] [years=6]
import { SimHost } from '../sim/host';
import { isAlive, isInside, P, remember } from '../sim/world';
import { fillSeat, members } from '../sim/outfits';
import { assignCrews } from '../sim/family';
import { venueActions } from '../sim/table';
import { autoParts, moveOdds, moveView, planMove } from '../sim/moves';
import { isOut, outsMonthly, sendOut } from '../sim/out';
import { manOutKnown, placeNotes } from '../sim/ground';
import { giveUp, hush, knowsMonthly, knowsView, noteJob, silenced, strain, tongueOf, whatHeKnows } from '../sim/knows';
import { answerBrew, brew, brewLine, brewMonthly, brewOdds, hottest } from '../sim/brew';
import { MOOD_LINE, leansOf, moodBust, moodOdds, moodOf } from '../sim/mood';
import { mapView } from '../sim/view2';
import { lawView } from '../sim/view3';
import { dossier } from '../sim/view';
import { crackdownOn } from '../sim/crackdown';
import { goesToThem } from '../sim/knows';
import { raise } from '../sim/events';
import { boardOf, crewCandidates, makeJob, oddsOf, planJob } from '../sim/jobs';
import { JOB, JOBS } from '../sim/data/jobs';
import { lint, report, type Slips } from './slips';

const seed = Number(process.argv[2] ?? 4242), years = Number(process.argv[3] ?? 6);
let failures = 0;
const slips: Slips = new Map();
const say = (ok: boolean, what: string, detail = '') => { console.log(`${ok ? '  ok  ' : '  FAIL'} ${what}${detail ? ` (${detail})` : ''}`); if (!ok) failures++; };
const read = (where: string, s: string | undefined) => { if (s) lint(slips, where, s); return s ?? ''; };

function game(rank: 'soldier' | 'capo' | 'boss') {
  const host = new SimHost();
  host.command({ c: 'new', opts: { seed } as never });
  const w = host.w!, c = host.c!;
  w.player.auto = true;
  for (let i = 0; i < 6; i++) host.step(60);
  w.player.auto = false; w.pending = [];
  const pl = w.people[w.player.charId], o = w.outfits[pl.outfitId!];
  if (pl.rank !== 'boss') {
    pl.rank = 'soldier'; pl.sponsor = undefined; pl.standing = 45;
    if (!pl.traits.includes('made')) pl.traits.push('made');
    if (rank !== 'soldier') fillSeat(c, o, rank, pl, true);
    assignCrews(c, o);
  }
  pl.wealth = 20000; w.player.ap = 8; pl.cheat = { immortal: true };
  return { host, w, c, pl, o };
}
/** Answers the top letter of a kind with one option, and reads all of it. */
function answer(g: ReturnType<typeof game>, kind: string, key: string): string {
  // the Director may be keeping it for a quiet morning
  const held = g.w.director?.held.findIndex((x) => x.kind === kind) ?? -1;
  if (held >= 0) { const x = g.w.director!.held.splice(held, 1)[0]; g.w.pending = []; g.w.director = undefined; raise(g.c, kind, x.ctx); }
  const d = g.w.pending.find((x) => x.kind === kind);
  if (!d) return '';
  read(kind, d.title); read(kind, d.text);
  for (const x of d.options) { read(kind, x.label.replace(/^[“"]/, '')); read(kind, x.hint); }
  const out = g.host.command({ c: 'decide', id: d.id, key });
  return read(`${kind} answered`, typeof out === 'string' ? out : (out as { text?: string } | undefined)?.text);
}

{
  const g = game('soldier'); const { w, c, pl, o } = g;
  console.log('A1. what men know');
  w.work = []; w.cases = [];
  const def = JOBS.filter((d) => d.danger > 0.1 && !d.war).sort((a, b) => b.danger - a.danger)[0];
  const [a, b] = members(w, o).filter((x) => x.id !== pl.id && x.houseId !== pl.houseId && !isInside(w, x) && x.rank !== 'boss');
  const job = makeJob(c, def, pl, pl.hood, 'own', undefined, true);
  job.crew = [a.id, b.id]; job.result = 'clean';
  noteJob(w, job, [pl, a, b]);
  say(whatHeKnows(w, a, pl.id).length === 1 && whatHeKnows(w, o.boss === undefined ? b : P(w, o.boss)!, pl.id).length === 0, 'the men who were there know, and nobody else does');
  const kv = knowsView(c, a)!;
  read('knows', `He knows about ${kv.list}, and ${kv.word}.`);
  say(!!dossier(w, a.id)?.knows, 'and his page says so', `${kv.list}: ${kv.word}`);
  const before = strain(c, a);
  remember(w, a.id, pl.id, { kind: 'slight', act: 'left_holding', w: 60 });
  const sore = strain(c, a);
  say(sore > before, 'a man you have wronged is nearer to talking', `${before.toFixed(0)} to ${sore.toFixed(0)}`);
  hush(w, a, 14);
  say(strain(c, a) < sore, 'a man who has been looked after is further from it');
  for (const key of ['lawyer', 'home', 'word', 'leave']) { a.hush = undefined; raise(c, 'held_knows', { who: a.id }); say(answer(g, 'held_knows', key).length > 0, `a man in a cell: ${key}`); }
  for (const key of ['pay', 'scare', 'no']) { a.hush = undefined; raise(c, 'wants_paying', { who: a.id }); say(answer(g, 'wants_paying', key).length > 0, `a man with a good memory: ${key}`); }
  w.work = []; w.cases = []; noteJob(w, job, [pl, a, b]);
  const heat = pl.heat ?? 0;
  const inv = giveUp(c, a, w.work[0])!;
  say(!!inv && inv.evidence.some((e) => e.against === pl.id && e.source === a.id) && inv.evidence.some((e) => e.against === b.id), 'what he says goes against everybody who was there');
  say((pl.heat ?? 0) > heat && whatHeKnows(w, a, pl.id).length === 0, 'it warms you up, and he can only sell it once');
  silenced(w, a.id);
  say(inv.evidence.filter((e) => e.source === a.id).every((e) => e.lost), 'a dead man cannot repeat it to a jury');
  read('goes', goesToThem(c, b));
  w.work = []; noteJob(w, job, [pl, a, b]);
  a.prisonUntil = w.day + 2000; a.hush = undefined; w.pending = [];
  remember(w, a.id, pl.id, { kind: 'wound', act: 'left_holding', w: 80 });
  knowsMonthly(c);
  say(w.pending.some((d) => d.kind === 'held_knows'), 'you hear when a man who knows things is locked up');
  w.pending = [];
  for (let i = 0; i < 200 && !w.pending.some((d) => d.kind === 'job_known'); i++) { w.work[0].told = undefined; a.held = w.day - 30; knowsMonthly(c); }
  say(answer(g, 'job_known', 'ok') !== undefined && (w.metrics.gaveUp ?? 0) > 1, 'and in the end he gives it up, if he hates you enough');

  console.log('A2. the street');
  const h = pl.hood, s = (w.hoodState[h].sent[o.id] ??= { respect: 0, fear: 0 });
  Object.assign(s, { respect: 0, fear: 0 });
  const plain = oddsOf(w, job);
  say(leansOf(moodOf(w, h, o.id)).length === 0, 'a street with no opinion does nothing');
  Object.assign(s, { respect: -25, fear: 2 });
  const hated = moodOf(w, h, o.id);
  say(leansOf(hated).includes('sour') && moodBust(hated) > 0 && moodOdds(hated) < 0 && oddsOf(w, job).p < plain.p, 'a street that hates you is worse to work on', `${Math.round(plain.p * 100)} to ${Math.round(oddsOf(w, job).p * 100)}`);
  Object.assign(s, { respect: -25, fear: 35 });
  const feared = moodOf(w, h, o.id);
  say(leansOf(feared).includes('silent') && feared.sour < hated.sour && moodBust(feared) < 0, 'one that fears you as well keeps quiet');
  Object.assign(s, { respect: 30, fear: 2 });
  say(leansOf(moodOf(w, h, o.id)).includes('warm') && mapView(w).hoods.find((x) => x.id === h)!.sentiment!.does.includes(MOOD_LINE.warm), 'one that respects you says so on the map');
  const kid = Object.values(w.people).find((p) => isAlive(p) && p.outfitId === null && p.sex === 'm' && w.day - p.born > 17 * 365 && w.day - p.born < 24 * 365 && !isInside(w, p))!;
  raise(c, 'corner_kid', { who: kid.id });
  say(answer(g, 'corner_kid', 'yes').length > 0 && kid.outfitId === o.id, 'a boy from the corner comes in');

  console.log('A3. their men are out');
  w.player.fog = false; w.player.ap = 8;
  w.outs = {}; w.ops = w.ops.filter((x) => x.done);
  const v = w.venues.find((x) => x.owner !== undefined && x.owner !== o.id && P(w, x.manager) && !isInside(w, P(w, x.manager)) && venueActions(w, x).some((y) => y.key === 'takeover' && y.enabled))!;
  const dm = P(w, v.manager)!;
  say(!manOutKnown(w, v) && !moveView(w, 'takeover', v.id, {})!.tonight, 'he is at home, and there is no going tonight');
  const parts = autoParts(w, 'takeover', v), alone = { front: pl.id };
  const slow = moveOdds(w, o, 'takeover', v, alone).p;
  say(planMove(c, 'takeover', v.id, parts, true).startsWith('He is back'), 'and it is refused if you try');
  sendOut(w, [dm.id], w.day, w.day + 12, v.hood);
  say(isOut(w, dm.id) && placeNotes(w, v).some((n) => n.includes('out on a job')), 'he goes out, and the place says so');
  placeNotes(w, v).forEach((n) => read('note', n));
  const mv = moveView(w, 'takeover', v.id, alone, true)!;
  read('tonight', mv.tonight?.line); mv.odds.notes.forEach((n) => read('odds', n.charAt(0).toUpperCase() + n.slice(1)));
  say(!!mv.tonight && mv.odds.p > slow, 'going tonight is better odds', `${Math.round(slow * 100)} to ${Math.round(mv.odds.p * 100)}`);
  say(mapView(w).marks.some((m) => m.id === `out${v.id}`), 'and the map shows it');
  w.pending = [];
  const night = read('plan', planMove(c, 'takeover', v.id, parts, true));
  say(w.ops.some((x) => x.venue === v.id && x.done && x.tonight), 'it is over the same night', night);
  w.day += 13; outsMonthly(w); say(!w.outs[dm.id], 'and he comes home'); w.day -= 13;
}
for (const rank of ['soldier', 'boss'] as const) {
  console.log(`A4. word of a crackdown, as a ${rank}`);
  const g = game(rank); const { w, c, pl, o } = g;
  for (const key of rank === 'boss' ? ['quiet', 'away', 'strings', 'ride'] : ['quiet', 'tell', 'ride']) {
    w.brew = undefined; w.pending = []; o.heat = 50; pl.wealth = 20000; pl.heat = 20;
    for (const v of w.venues) if (v.owner === o.id) v.pace = undefined;
    const m = members(w, o).find((x) => x.id !== pl.id && x.rank !== 'boss' && !isInside(w, x)); if (m) m.heat = 40;
    say(brew(c, o, 'city', 'the killing on Mott Row') && !!w.brew && !crackdownOn(w, o.id), 'word comes first');
    const p0 = brewOdds(w);
    if (key === 'away' && !hottest(w)) { say(false, 'somebody to send'); continue; }
    const t = answer(g, 'brewing', key);
    read('line', brewLine(w)); lawView(w).trouble.forEach((x) => read('trouble', x));
    const p1 = brewOdds(w);
    say(t.length > 0 && (key === 'ride' ? p1 === p0 : p1 <= p0), `${key}: ${Math.round(p0 * 100)} to ${Math.round(p1 * 100)}`);
  }
  o.heat = 5; w.pending = []; w.day += 200; brewMonthly(c);
  say(!w.brew && !w.upstate?.length, 'the day comes and it is settled, and men come home');
}

for (const rank of ['soldier', 'capo', 'boss'] as const) {
  const g = game(rank); const { host, w, pl, o } = g;
  console.log(`B. ${years} years as a ${rank}`);
  const seen: Record<string, number> = {}; let out = 0, n = 0, jobs = 0, nights = 0;
  const lean: Record<string, number> = {};
  const MINE = new Set(['held_knows', 'wants_paying', 'job_known', 'brewing', 'corner_kid']);
  for (let day = 0; day < years * 365 && isAlive(pl) && pl.outfitId === o.id && !o.dissolved; day += 10) {
    host.step(10);
    for (let k = 0; k < 60 && w.pending.length; k++) {
      const d = w.pending[0];
      if (MINE.has(d.kind)) seen[d.kind] = (seen[d.kind] ?? 0) + 1;
      const open = d.options.filter((x) => !x.off);
      const key = (open[(w.day + k) % open.length] ?? d.options[0]).key;
      if (MINE.has(d.kind)) answer(g, d.kind, key); else host.command({ c: 'decide', id: d.id, key });
      if (w.pending[0]?.id === d.id) w.pending.shift();
    }
    pl.wealth = Math.max(pl.wealth, 4000);
    if (isInside(w, pl)) continue;
    w.player.ap = 8;
    for (const j of boardOf(w).slice(0, 2)) if (j.started === undefined) {
      const men = crewCandidates(w, j).filter((x) => x.word === 'yes').slice(0, JOB[j.def].crew[1]).map((x) => x.id);
      planJob(g.c, j.id, JOB[j.def].approaches[0].key, men, 'even'); jobs++;
    }
    n++; const gone = w.venues.filter((v) => manOutKnown(w, v)); out += gone.length;
    for (const v of gone) placeNotes(w, v).forEach((t) => read('note', t));
    if (gone.length && day % 180 === 0 && venueActions(w, gone[0]).some((y) => y.key === 'takeover' && y.enabled)) { read('plan', planMove(g.c, 'takeover', gone[0].id, autoParts(w, 'takeover', gone[0]), true)); nights++; }
    for (const h of o.turf) for (const l of leansOf(moodOf(w, h, o.id))) lean[l] = (lean[l] ?? 0) + 1;
    read('brew', brewLine(w));
  }
  for (const e of w.chronicle.slice(-400)) if (e.kind === 'notice' || e.kind === 'action' || e.kind === 'law') read('chronicle', e.text);
  console.log(`       ${jobs} jobs tried, ${nights} nights; works kept ${w.work?.length ?? 0} (${w.work?.filter((x) => x.men.includes(pl.id)).length} his); given up ${w.metrics.gaveUp ?? 0}; places with nobody in them ${(out / Math.max(1, n)).toFixed(1)} known at a time`);
  console.log(`       letters: ${Object.entries(seen).map(([k, x]) => `${k} ${x}`).join(', ') || 'none'}; crackdowns called off ${w.metrics.crackdownsAverted ?? 0}; streets ${JSON.stringify(lean)} of ${n * o.turf.length}`);
}
failures += report(slips);
console.log(failures ? `street: ${failures} problems` : 'street: all well');
process.exit(failures ? 1 : 0);
