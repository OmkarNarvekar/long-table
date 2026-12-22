// Crews, places and the work between them: moves the player plans, men of his own, how tight a crew is, how a place is run, and
// what a job does to the place it happens at. Part A sets each thing up by hand; part B plays years as a soldier and as a capo and
// reads everything that came out.
// Usage: npx tsx src/headless/crews.ts [seed=4242] [years=5]
import { SimHost } from '../sim/host';
import { feel, getRel, hatredOf, isAlive, isInside, loyalty, P, remember } from '../sim/world';
import { fillSeat, members } from '../sim/outfits';
import { assignCrews, enlist } from '../sim/family';
import { venueActions } from '../sim/table';
import { autoParts, moveCandidates, moveOdds, moveView, planMove } from '../sim/moves';
import { isOut } from '../sim/out';
import { opsMonthly } from '../sim/ops';
import { claimVenue, releaseVenue, streetMonthly } from '../sim/street';
import { applyMark, groundLine, mayRun, placeNotes, placeView, racketsAt, setPlace } from '../sim/ground';
import { aimLine, crewMen, crewsMonthly, crewState, isOwn, keepMen, knownFor, leadOf, makeOwn, noteWork, ownerOf, ownMen, standUp, whyNotOwn } from '../sim/crews';
import { performAction } from '../sim/player';
import { orgView } from '../sim/orgview';
import { venueView } from '../sim/view2';
import { JOB, JOBS } from '../sim/data/jobs';
import { boardOf, finishJob, makeJob, offerJobsMonthly } from '../sim/jobs';
import { lint, report, type Slips } from './slips';
import type { Job, Person, Venue } from '../sim/types';

const FIX = JOBS.find((d) => d.cat === 'fix')!.key;
const seed = Number(process.argv[2] ?? 4242);
const years = Number(process.argv[3] ?? 5);
let failures = 0;
const slips: Slips = new Map();
const say = (ok: boolean, what: string, detail = '') => { console.log(`${ok ? '  ok  ' : '  FAIL'} ${what}${detail ? ` (${detail})` : ''}`); if (!ok) failures++; };
const read = (where: string, s: string | undefined) => { if (s) lint(slips, where, s); return s ?? ''; };

function game(rank: 'soldier' | 'capo') {
  const host = new SimHost();
  host.command({ c: 'new', opts: { seed } as never });
  const w = host.w!, c = host.c!;
  w.player.auto = true;
  for (let i = 0; i < 6; i++) host.step(60);
  w.player.auto = false; w.pending = [];
  const pl = w.people[w.player.charId];
  const o = w.outfits[pl.outfitId!];
  if (pl.rank !== 'boss') {
    pl.rank = 'soldier'; pl.sponsor = undefined; pl.standing = 45; pl.wealth = 20000;
    if (!pl.traits.includes('made')) pl.traits.push('made');
    if (rank === 'capo') fillSeat(c, o, 'capo', pl, true);
    assignCrews(c, o);
  }
  w.player.ap = 6;
  pl.cheat = { immortal: true };
  return { host, w, c, pl, o };
}

// ---------------------------------------------------------------- A. by hand
{
  const { w, c, pl, o } = game('soldier');
  say(pl.rank === 'soldier' && leadOf(pl) !== undefined, 'the player is a soldier in a crew');
  console.log('A1. planning a move');
  const rival = w.venues.find((v) => v.owner !== undefined && v.owner !== o.id && P(w, v.manager) && venueActions(w, v).some((a) => a.key === 'takeover' && a.enabled))!;
  say(!!rival, 'there is a place to take');
  const mv = moveView(w, 'takeover', rival.id, { front: pl.id })!;
  say(mv.parts.length === 3 && mv.men.length > 0, 'three parts, and men to ask', `${mv.men.length} men`);
  mv.odds.notes.forEach((n) => read('odds', n.charAt(0).toUpperCase() + n.slice(1)));
  const best = autoParts(w, 'takeover', rival);
  say(moveOdds(w, o, 'takeover', rival, best).p > moveOdds(w, o, 'takeover', rival, { front: pl.id }).p, 'filling the parts helps');
  const men = moveCandidates(w, rival);
  const brave = men.slice().sort((a, b) => b.nerve - a.nerve)[0], meek = men.slice().sort((a, b) => a.nerve - b.nerve)[0];
  if (brave.nerve > meek.nerve) say(moveOdds(w, o, 'takeover', rival, { front: brave.id }).p > moveOdds(w, o, 'takeover', rival, { front: meek.id }).p, 'nerve at the door counts', `${brave.nerve} against ${meek.nerve}`);
  const quiet = men.slice().sort((a, b) => b.discretion - a.discretion)[0];
  say(moveOdds(w, o, 'takeover', rival, { door: quiet.id }).quiet > moveOdds(w, o, 'takeover', rival, {}).quiet, 'a man on the street keeps it quiet');
  // three willing men, and a place for one of them
  const three = men.slice(0, 3).map((x) => P(w, x.id)!);
  for (const x of three) remember(w, x.id, pl.id, { kind: 'bond', act: 'worked_together', w: 80 });
  const place = w.venues.find((v) => v.owner === o.id && !three.some((x) => x.id === v.manager))!;
  place.manager = three[0].id;
  const said = read('plan', planMove(c, 'takeover', rival.id, { front: three[0].id, door: three[1].id, stay: three[2].id }));
  const op = w.ops.find((x) => !x.done && x.leader === pl.id && x.venue === rival.id)!;
  say(!!op && op.team.length === 3, 'the men who were chosen are the men who go', said);
  say(isOut(w, three[0].id) && !moveCandidates(w, rival).some((x) => x.id === three[0].id), 'a man who is out is not free for anything else');
  say(placeNotes(w, place).some((n) => n.includes('out on other work')), 'and his place says so');
  // it comes off: played until it does, from the same table
  op.progress = 99; let won = false;
  for (let i = 0; i < 40 && !won; i++) {
    op.done = false; op.result = undefined; op.progress = 100; op.kind = 'takeover'; op.leaked = true;
    if (rival.owner === undefined || rival.owner === o.id) claimVenue(c, rival, Object.values(w.outfits).find((x) => !x.dissolved && x.id !== o.id)!);
    for (const x of three) { x.prisonUntil = undefined; x.health = 80; }
    opsMonthly(c); won = op.result === 'done';
  }
  for (const d of w.pending) { read('letter', d.title); read('letter', d.text); }
  say(won && rival.manager === three[2].id, 'the man who was to stay has the place');
  say(getRel(w, three[2].id, pl.id)!.mems.some((m) => m.act === 'given_place' && m.kind === 'debt'), 'and remembers who gave it to him');
  w.player.ap = 6;
  pl.capo = three[2].capo;
  const other = members(w, o).find((x) => x.rank === 'associate' && !three.includes(x) && !isInside(w, x))!;
  makeOwn(w, three[2]); makeOwn(w, other);
  for (const v of w.venues) if (v.manager === other.id) v.manager = undefined;
  read('mind', setPlace(c, rival.id, 'mind', other.id));
  say(rival.manager === other.id && getRel(w, three[0].id, pl.id)!.mems.some((m) => m.act === 'passed_over_place'), 'the ones who went mind it going to somebody who did not');

  console.log('A2. men of your own');
  w.pending = [];
  for (const x of ownMen(w)) { x.pledge = undefined; x.sponsor = undefined; }
  assignCrews(c, o);
  say(ownMen(w).length === 0, 'nobody is handed to you');
  const theirs = members(w, o).filter((x) => x.rank === 'associate' && !whyNotOwn(w, x) && ownerOf(w, x) && ownerOf(w, x)!.id !== pl.id && !isInside(w, x) && x.houseId !== pl.houseId);
  say(theirs.length > 0, 'there are men who could be yours', `${theirs.length}`);
  const t = theirs[0];
  const boss = theirs.find((x) => ownerOf(w, x)!.rank === 'capo');
  say(!boss, 'none of them answers to somebody above you');
  remember(w, t.id, pl.id, { kind: 'bond', act: 'worked_together', w: 90 });
  const old = ownerOf(w, t)!;
  let r = { ok: false, text: '' };
  for (let i = 0; i < 12 && !isOwn(w, t); i++) { w.player.ap = 6; w.player.cool = {}; r = performAction(c, 'runwith', t.id, 'own_take'); read('take', r.text); }
  say(isOwn(w, t), 'a man can be taken', r.text);
  say(t.sponsor === pl.id && t.capo === pl.capo, 'he stands under your name in your crew');
  say(getRel(w, old.id, pl.id)!.mems.filter((m) => m.act === 'took_his_man').every((m) => m.kind === 'slight' && m.w <= 9), 'his old soldier holds a slight and nothing worse');
  for (const k of ['own_ask', 'own_favour', 'own_place']) for (const y of theirs.slice(1, 8)) { w.player.ap = 6; w.player.cool = {}; if (!isOwn(w, y)) read(k, performAction(c, 'runwith', y.id, k).text); }
  say(ownMen(w).length <= 5, 'never more than five', `${ownMen(w).length}`);
  assignCrews(c, o); keepMen(w, o);
  say(isOwn(w, t) && t.sponsor === pl.id, 'the quarter does not take him away');
  const ch = orgView(w).chart!;
  say(!!ch.own?.men.some((x) => x.id === t.id), 'the chart shows him under you');
  const kid = Object.values(w.people).find((p) => isAlive(p) && p.outfitId === null && p.sex === 'm' && p.houseId !== pl.houseId && w.day - p.born > 20 * 365 && w.day - p.born < 30 * 365)!;
  for (const x of ownMen(w)) if (x !== t) { x.pledge = undefined; x.sponsor = undefined; }
  enlist(c, o, kid, pl);
  say(isOwn(w, kid) && kid.capo === pl.capo, 'a man you bring in off the street is yours from the first day');
  fillSeat(c, o, 'capo', pl, true); assignCrews(c, o);
  say(t.capo === pl.id && kid.capo === pl.id && t.sponsor === undefined, 'they come with you when you make capo', `${crewMen(w, pl.id).length} men`);

  console.log('A3. the crew');
  crewsMonthly(c, 1);
  const s = crewState(w, pl.id)!;
  say(!!s, 'the crew has a standing');
  const before = s.tight;
  const enemy = Object.values(w.people).find((p) => isAlive(p) && p.outfitId !== null && p.outfitId !== o.id && p.houseId !== pl.houseId && !isInside(w, p))!;
  for (const how of ['money', 'table', 'men'] as const) {
    for (let i = 0; i < 3; i++) {
      remember(w, t.id, enemy.id, { kind: 'wound', act: 'beat', w: 24 });
      const h = hatredOf(getRel(w, t.id, enemy.id)!);
      read(how, standUp(c, { victim: t.id, by: enemy.id }, pl, how));
      if (how === 'men') say(hatredOf(getRel(w, t.id, enemy.id)!) < h, 'he is less sore for it, whatever was done');
    }
  }
  say(s.tight > before, 'standing up for a man brings them closer', `${Math.round(before)} to ${Math.round(s.tight)}`);
  const mid = s.tight; read('nothing', standUp(c, { victim: t.id, by: enemy.id }, pl, 'nothing'));
  say(s.tight < mid, 'letting it go does the opposite');
  for (let i = 0; i < 6; i++) noteWork(w, pl, 'smuggling');
  say(knownFor(w, pl.id) === 'smuggling', 'six loads and they are known for it');

  console.log('A4. how a place is run');
  const v = w.venues.find((x) => x.owner === o.id && x.racket)!;
  v.manager = pl.id; w.player.ap = 6;
  say(mayRun(w, v), 'a man settles his own place');
  const pv = placeView(w, v)!;
  say(pv.rackets.length > 0 && (pv.should ?? 0) > 0, 'the card has its books', `$${pv.should}`);
  const run = (pace: 'quiet' | 'steady' | 'squeeze') => { setPlace(c, v.id, 'pace', pace); v.heat = 0; let e = 0, h = 0; for (let i = 0; i < 24; i++) { v.heat = 0; w.hoodState[v.hood].heat = 10; v.closedUntil = undefined; if (v.owner !== o.id) claimVenue(c, v, o); v.manager = pl.id; v.pace = pace === 'steady' ? undefined : pace; streetMonthly(c); e += v.earned ?? 0; h += v.heat; } return { e, h }; };
  const q = run('quiet'), st = run('steady'), sq = run('squeeze');
  say(q.h < st.h && st.h < sq.h && q.e < sq.e, 'quiet is cool, squeezed is hot, and money goes with it', `$${q.e}, $${st.e}, $${sq.e}`);
  const alt = racketsAt(w, v, o).find((k) => k !== v.racket);
  if (alt) { read('racket', setPlace(c, v.id, 'racket', alt)); streetMonthly(c); say(v.racket === alt && !v.earned, 'a new trade earns nothing at first'); }
  read('pace', setPlace(c, v.id, 'pace', 'quiet'));
  const theirsV = w.venues.find((x) => x.owner !== undefined && x.owner !== o.id)!;
  say(!mayRun(w, theirsV) && setPlace(c, theirsV.id, 'pace', 'quiet') !== '' && theirsV.pace === undefined, 'and not somebody else\'s');

  console.log('A5. work moves the ground');
  const job = (def: string, x: Venue, result: Job['result']): Job => ({ id: 9e6, def, leader: pl.id, crew: [], outfit: o.id, hood: x.hood, venue: x.id, source: 'own', offered: w.day, expires: w.day, player: true, done: true, result });
  const go = (def: string, x: Venue, result: Job['result']) => { read('line', groundLine(w, job(def, x, result))); return read('mark', applyMark(c, job(def, x, result), pl)); };
  v.heat = 60; go(FIX, v, 'clean'); say(v.heat < 30, 'a clean fix cools your place');
  v.heat = 20; go(FIX, v, 'busted'); say(v.heat > 30, 'a bad one heats it');
  go('lesson', v, 'clean'); say((v.guardUntil ?? 0) > w.day, 'muscle guards it');
  go('dice', v, 'clean'); say((v.boostUntil ?? 0) > w.day, 'a game lifts its takings');
  const free = w.venues.find((x) => x.owner === undefined)!;
  go('dice', free, 'clean'); say(free.owes?.outfit === o.id, 'the owner of a free place owes you');
  w.player.ap = 6; say(venueActions(w, free).some((a) => a.key === 'callin'), 'and can be asked');
  read('callin', setPlace(c, free.id, 'callin')); say(free.owner === (o.id as number), 'and comes in without a shakedown');
  const p0 = moveOdds(w, o, 'takeover', theirsV, best).p;
  go('windows', theirsV, 'clean'); const p1 = moveOdds(w, o, 'takeover', theirsV, best).p;
  go('windows', theirsV, 'failed'); const p2 = moveOdds(w, o, 'takeover', theirsV, best).p;
  say(p1 > p0 && p2 < p0, 'a rival\'s place is easier after a clean job, and harder after a bad one', [p0, p1, p2].map((n) => n.toFixed(2)).join(', '));
  read('drop', setPlace(c, v.id, 'drop')); say(v.owner === undefined, 'a place can be let go');
  releaseVenue(w, free);

  console.log('A6. the board and the split');
  const hot = w.venues.filter((x) => x.owner === o.id && x.kind !== 'track').slice(0, 6); for (const x of hot) { x.heat = 80; x.manager = pl.id; }
  let lines = 0, all = 0, helps = 0;
  for (let i = 0; i < 24; i++) { for (const j of boardOf(w)) j.done = true; w.day += 30; for (const x of hot) x.heat = 80; offerJobsMonthly(c); for (const j of boardOf(w)) { all++; const l = groundLine(w, j); if (l) { lines++; read('card', l); } if (JOB[j.def].cat === 'fix' && hot.some((x) => x.id === j.venue)) helps++; } }
  say(lines > 0 && lines < all, 'some work moves the ground, and the card says which', `${lines} of ${all}, ${helps} to cool a hot place`);
  const jb = makeJob(c, JOB.cigs ?? JOBS.find((d) => d.cat === 'smuggling')!, pl, pl.hood, 'own');
  jb.crew = [t.id]; jb.approach = JOB[jb.def].approaches[0].key; jb.started = w.day; jb.due = w.day + 8;
  t.prisonUntil = undefined; t.inside = undefined; makeOwn(w, t);
  say(isOut(w, t.id), 'a man on a job is out');
  const had = pl.wealth; finishJob(c, jb, false, { p: 1.5, word: '', pay: [1000, 1000], heat: 0, danger: '', notes: [], missing: [] });
  say((w.ledger ?? []).some((l) => l.line.startsWith('your piece of what')) && pl.wealth > had, 'you have a piece of what your man earns');
  void loyalty; void feel;
}

// ---------------------------------------------------------------- B. years of it
for (const rank of ['soldier', 'capo'] as const) {
  const { host, w, pl, o } = game(rank);
  console.log(`B. ${years} years as a ${rank}`);
  const seen: Record<string, number> = {}; let moves = 0, aims = new Set<string>();
  const answer = () => {
    for (let g = 0; g < 60 && w.pending.length; g++) {
      const d = w.pending[0];
      seen[d.kind] = (seen[d.kind] ?? 0) + 1;
      const mine = d.kind.startsWith('crew_') || d.kind.startsWith('man_') || d.kind === 'op_result';
      if (mine) { read(d.kind, d.title); read(d.kind, d.text); for (const x of d.options) { read(d.kind, x.label.replace(/^[“"]/, '')); read(d.kind, x.hint); } }
      const open = d.options.filter((x) => !x.off);
      const out = host.command({ c: 'decide', id: d.id, key: (open[(w.day + g) % open.length] ?? d.options[0]).key });
      if (mine && typeof out === 'string') read(`${d.kind} answered`, out);
      if (w.pending[0]?.id === d.id) w.pending.shift();
    }
  };
  for (let day = 0; day < years * 365 && isAlive(pl) && pl.outfitId === o.id && !o.dissolved; day += 15) {
    host.step(15); answer();
    pl.wealth = Math.max(pl.wealth, 4000);
    if (isInside(w, pl)) continue;
    w.player.ap = 6;
    const a = crewState(w, leadOf(pl))?.aim; if (a) aims.add(aimLine(w, a));
    if (day % 60 === 0) {
      const v = w.venues.find((x) => venueActions(w, x).some((y) => (y.key === 'takeover' || y.key === 'shakedown') && y.enabled));
      if (v) { const key = v.owner === undefined ? 'shakedown' : 'takeover'; read('plan', host.command({ c: 'move', key, venue: v.id, parts: autoParts(w, key, v) }) as string); moves++; }
    }
    const x: Person | undefined = members(w, o).find((y) => !whyNotOwn(w, y) && y.rank === 'associate' && !isInside(w, y));
    if (x && day % 90 === 0) read('ask', (host.command({ c: 'act', key: 'runwith', target: x.id, opt: 'own_ask' }) as { text: string }).text);
    for (const e of w.venues) if (e.owner === o.id) for (const n of venueView(w, e).notes ?? []) read('note', n.charAt(0).toUpperCase() + n.slice(1));
  }
  for (const e of w.chronicle.slice(-400)) if (e.kind === 'notice' || e.kind === 'action') read('chronicle', e.text);
  for (const l of aims) read('aim', l);
  const s = crewState(w, leadOf(pl));
  say(moves > 3, 'moves were planned', `${moves}, now ${w.venues.filter((v) => v.manager === pl.id).length} places his own`);
  say(!!s && s.tight >= 0 && s.tight <= 100, 'the crew has a standing', s ? `${Math.round(s.tight)}; ${[...aims].slice(0, 3).join('; ')}` : `${pl.rank}, alive ${isAlive(pl)}`);
  console.log(`       letters: ${Object.entries(seen).filter(([k]) => /^(crew|man)_/.test(k)).map(([k, n]) => `${k} ${n}`).join(', ') || 'none'}; own men ${ownMen(w).length}`);
}
failures += report(slips);
console.log(failures ? `crews: ${failures} problems` : 'crews: all well');
process.exit(failures ? 1 : 0);
