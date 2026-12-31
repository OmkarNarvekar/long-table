// A score from the day it is taken on to the day the money is divided. The board offers it; taking it on opens a file; the men
// go and look; on the night there is a letter on the desk, and behind the letter is the building. Everything the screens send
// comes through cmdScore, and everything that waits for the player waits as a letter, so the clock of the city stops for it.
import { director } from '../director';
import { tookOn } from '../poach';
import { JOB } from '../data/jobs';
import { raise } from '../events';
import { approachOk, crewCandidates, jobCapacity, jobLoad, jobNoun, labelOf, loadOf, pickVictim, scoreHooks } from '../jobs';
import { seedRng } from '../rng';
import { first, he, He, his } from '../text';
import type { Job, Person, World } from '../types';
import { nm } from '../text';
import { age, isAlive, isInside, P, remember, type Ctx } from '../world';
import { yearOf } from '../calendar';
import { afterNight, afterRoad, countNow, settle, strangers } from './after';
import { carOf, isScore, law, manOf, namer, openScore, PIECE, placeOf, postsFor, scoreOf, wayOf, waysIn, youOf } from './build';
import { everybodyOut, driveNow, envOf, hush, openNight, order, tick } from './night';
import { choose } from './trouble';
import { now } from './kerb';
import { finishNight, play } from './robot';
import { bagFor, BAG_ROOM, dear, legBack, maxCrew, plainPlan, sendLeg } from './prep';
import { answerRoad, driveTo, robotRoad, shootBack, throwOut, wait } from './road';
import { bestWay, ordersView, scoreScreen, stageOf, type ScoreScreen } from './view';
import type { Env } from './env';
import type { Count, Env4, Plan, Post, Score } from './types';
import { wireAfterLetters } from './letters';

export type ScoreAct =
  // the file
  | { do: 'take'; way?: string } | { do: 'plan'; plan: Plan } | { do: 'ask'; who: number } | { do: 'leg'; k: string; by: number } | { do: 'off' }
  // the letter on the night
  | { do: 'go' } | { do: 'later' }
  // the night
  | { do: 'tick'; n: number } | { do: 'order'; man: number; on: string; verb: string } | { do: 'choose'; key: string }
  | { do: 'hush' } | { do: 'out' } | { do: 'drive' } | { do: 'now' } | { do: 'run' }
  // the road
  | { do: 'turn'; to: number; burst?: boolean } | { do: 'wait' } | { do: 'throw' } | { do: 'shoot' } | { do: 'stand'; key: string } | { do: 'lose' }
  // the table
  | { do: 'weigh'; env: Record<number, Env4>; up: Count['up'] } | { do: 'count' };

export const scoreJob = (w: World, id: number): Job | undefined => { const j = (w.jobs ?? []).find((x) => x.id === id); return isScore(j) ? j : undefined; };
/** Acts that move the clock of the night and touch nothing else: the host need not tell the rest of the screens about them. */
export const isNightAct = (a: ScoreAct) => ['tick', 'order', 'hush', 'out', 'drive', 'now', 'choose', 'turn', 'wait', 'throw', 'shoot', 'stand', 'weigh', 'lose'].includes(a.do);

export function cmdScore(c: Ctx, id: number, a: ScoreAct): ScoreScreen | undefined {
  const { w } = c;
  const job = scoreJob(w, id);
  const pl = youOf(w);
  if (!job || job.leader !== pl?.id) return undefined;
  const show = (msg?: string, map?: boolean) => scoreScreen(w, job, { ...(msg ? { msg } : {}), ...(map ? { map } : {}) });
  const s = job.score, stage = stageOf(s);
  switch (a.do) {
    case 'take': return show(takeOn(c, job, a.way));
    case 'plan': return show(s && stage === 'file' && !job.done ? setPlan(c, job, a.plan) : '');
    case 'ask': return show(s && stage === 'file' ? askMan(c, job, a.who) : '');
    case 'leg': return show(s && stage === 'file' ? sendLeg(c, job, a.k, a.by, s.plan?.approach ?? waysIn(job)[0].key) : '');
    case 'off': if (stage === 'file' && !job.done) { callOff(c, job); closeLetters(w, job); } return show();
    case 'go': { if (stage !== 'file' || !tonight(w, job)) return show(); const why = whyNot(w, job); if (why) return show(why); closeLetters(w, job); return show(goIn(c, job), true); }
    case 'later': { if (stage !== 'file' || !tonight(w, job)) return show(); const m = putOff(c, job); return show(m); }
  }
  if (!s) return show();
  if (stage === 'night') {
    const e = nightOf(w, job)!;
    switch (a.do) {
      case 'tick': for (let i = 0; i < Math.max(1, Math.min(12, a.n)) && !e.n.stop && !e.n.over; i++) tick(e); break;
      case 'order': { const why = order(e, a.man, a.on, a.verb); if (why) { return show(why); } break; }
      case 'choose': if (e.n.stop && !choose(e, a.key)) return show(); break;
      case 'hush': hush(e); break;
      case 'out': everybodyOut(e); break;
      case 'drive': driveNow(e); break;
      case 'now': now(e); break;
      case 'run': finishNight(e); break;
    }
    if (e.n.over) nightDone(c, job, s);
    return show();
  }
  if (stage === 'road') {
    const r = s.road!;
    switch (a.do) {
      case 'turn': driveTo(r, a.to, a.burst); break;
      case 'wait': wait(r); break;
      case 'throw': throwOut(r); break;
      case 'shoot': shootBack(r); break;
      case 'stand': answerRoad(r, a.key); break;
      case 'lose': case 'run': robotRoad(r); break;
    }
    if (r.over) { afterRoad(s); s.count = countNow(s); }
    return show();
  }
  if (stage === 'count') {
    if (a.do === 'weigh' && s.count) { s.count.env = cleanEnv(s, a.env); s.count.up = a.up === 'short' ? 'short' : 'true'; }
    if (a.do === 'count') { closeLetters(w, job); settle(c, job, s.count); }
    return show();
  }
  return show();
}
const cleanEnv = (s: Score, env: Record<number, Env4>): Count['env'] => Object.fromEntries(s.night!.men.filter((m) => !m.you).map((m) => { const v = Number(env?.[m.id] ?? 0); const lo = m.end === 'home' || m.end === 'foot' ? -1 : -2; return [m.id, Math.max(lo, Math.min(1, Math.round(v) || 0)) as Env4]; }));
const tonight = (w: World, job: Job) => w.pending.some((d) => d.kind === 'score_tonight' && Number(d.ctx.job) === job.id);
function closeLetters(w: World, job: Job) { w.pending = w.pending.filter((d) => !((d.kind === 'score_tonight' || d.kind === 'score_night') && Number(d.ctx.job) === job.id)); }
export function nightOf(w: World, job: Job): Env | undefined { return job.score ? envOf(job.score, wayOf(job, job.approach), yearOf(w.day)) : undefined; }

// ---------------------------------------------------------------- taking it on, and the table

/** He says he will do it. The file is open, the watchman has a name, and there is a night in the calendar. */
export function takeOn(c: Ctx, job: Job, way?: string): string {
  const { w } = c, pl = youOf(w), def = JOB[job.def];
  if (job.started !== undefined || job.done || job.leader !== pl.id) return 'That is gone.';
  if (isInside(w, pl) || age(w, pl) < 16) return 'Not from here.';
  const carrying = loadOf(w, pl), room = jobCapacity(w, pl);
  if (carrying > 0 && carrying + jobLoad(def) > room) return `That is more than you can carry on top of what is on your plate (${carrying} of ${room}). Finish something first.`;
  if ((w.player.ap ?? 0) < 1) return 'It takes an hour to set going, and you do not have one left today.';
  const open = waysIn(job).filter((a) => !approachOk(w, job, a, pl));
  if (!open.length) return 'There is no way in that you could manage yet.';
  w.player.ap = Math.max(0, (w.player.ap ?? 0) - 1);
  const s = openScore(w, job);
  const key = open.some((a) => a.key === way) ? way! : bestWay(w, job);
  s.plan = plainPlan(w, job, key);
  job.started = w.day;
  s.base = w.day + c.rng.int(11, 23);
  w.metrics.jobs++;
  tookOn(c, job);
  sync(w, job);
  return '';
}
/** What the rest of the game sees of the plan: the men are spoken for, and the night is the night. */
function sync(w: World, job: Job) {
  const s = job.score!, p = s.plan!, a = JOB[job.def].approaches.find((x) => x.key === p.approach)!;
  job.approach = p.approach; job.crew = [...p.crew]; job.cut = p.cut;
  job.due = Math.max(w.day + 1, (s.base ?? w.day + 10) + (a.months ?? 0) * 30);
}
export function setPlan(c: Ctx, job: Job, p: Plan): string {
  const { w } = c, s = job.score!, pl = youOf(w), old = s.plan ?? plainPlan(w, job, bestWay(w, job));
  const a = waysIn(job).find((x) => x.key === p.approach);
  const why = a && approachOk(w, job, a, pl);
  const approach = a && !why ? a.key : old.approach;
  const way = wayOf(job, approach);
  const cut: Plan['cut'] = p.cut === 'big' || p.cut === 'small' ? p.cut : 'even';
  const cands = new Map(crewCandidates(w, job, cut).map((x) => [x.id, x]));
  let msg = why ?? '';
  const crew: Person[] = [];
  for (const id of [...new Set(p.crew ?? [])]) {
    const cand = cands.get(id), x = P(w, id);
    if (!cand || !x || crew.length >= maxCrew(job)) continue;
    // a man who only might has to be asked, and a man who has said no has said no
    if (cand.word === 'no' || s.asked?.[id] === -1 || (cand.word === 'maybe' && !s.asked?.[id])) { msg ||= cand.word === 'maybe' && !s.asked?.[id] ? `${first(x)} would have to be asked.` : `${first(x)} will not come.`; continue; }
    crew.push(x);
  }
  // posts: as they were put, and anybody without one is found one
  const auto = postsFor(way, pl, crew);
  const moved = approach !== old.approach;
  const posts: Record<number, Post> = {};
  for (const x of [pl, ...crew]) { const q = p.posts?.[x.id]; posts[x.id] = !moved && q && ['lead', 'locks', 'bags', 'watch', 'wheel', 'mind'].includes(q) ? q : auto[x.id] ?? 'bags'; }
  const fits = new Set(bagFor(w, job, s, approach).map((b) => b.k));
  s.plan = { approach, crew: crew.map((x) => x.id), posts, bag: [...new Set(p.bag ?? [])].filter((k) => fits.has(k)).slice(0, BAG_ROOM), cut };
  sync(w, job);
  return msg;
}
/** A man who might. He is asked once. */
function askMan(c: Ctx, job: Job, id: number): string {
  const { w, rng } = c, s = job.score!, pl = youOf(w), x = P(w, id);
  const cand = crewCandidates(w, job, s.plan?.cut ?? 'even').find((q) => q.id === id);
  if (!x || !cand) return '';
  if (cand.word === 'yes') return setPlan(c, job, { ...s.plan!, crew: [...s.plan!.crew, id] });
  if (s.asked?.[id] === -1 || cand.word === 'no') return `${first(x)} has said no.`;
  const yes = rng.chance(Math.min(0.85, (cand.will + 6) / 24));
  (s.asked ??= {})[id] = yes ? 1 : -1;
  if (!yes) { remember(w, pl.id, x.id, { kind: 'slight', act: 'turned_down_job', w: 4 }); return rng.pick([`${first(x)} said ${he(x)} would think about it. ${He(x)} has thought about it.`, `${first(x)} looked at ${his(x)} shoes for a while, and then said no.`, `"Not this one," said ${first(x)}, and did not say why.`]).replace(/\bhe\b/g, x.sex === 'f' ? 'she' : 'he').replace(/\bhis\b/g, x.sex === 'f' ? 'her' : 'his').replace(/\. He has/, x.sex === 'f' ? '. She has' : '. He has'); }
  setPlan(c, job, { ...s.plan!, crew: [...s.plan!.crew, id] });
  return rng.pick([`${first(x)} is in.`, `"What time?" said ${first(x)}. That is a yes.`, `${first(x)} asked who else was coming, and then said all right.`]);
}
const days = (n: number) => (n === 1 ? 'a day' : `${n} days`);
export function callOff(c: Ctx, job: Job) {
  const { w } = c, s = job.score;
  job.done = true; job.result = 'called_off';
  job.text = `You had the file on ${jobNoun(job.def)} for ${s ? days(Math.max(1, w.day - (job.started ?? w.day))) : 'a while'}, and put it in the stove.`;
  if (s) { s.legs = []; s.plan = undefined; s.place = undefined; s.night = undefined; }
  const g = P(w, job.giver), pl = youOf(w);
  if (g && isAlive(g) && job.source === 'capo') remember(w, g.id, pl.id, { kind: 'slight', act: 'turned_down_job', w: 6 });
}
/** Another night. The money comes round again, and the place has another week to notice things. */
function putOff(c: Ctx, job: Job): string {
  const { w, rng } = c, s = job.score!;
  s.put = (s.put ?? 0) + 1;
  if (s.put > 2) { callOff(c, job); closeLetters(w, job); return 'It has been put off twice. The third time, nobody asks what night it is.'; }
  s.base = (s.base ?? w.day) + (w.day - (s.base ?? w.day)) - (JOB[job.def].approaches.find((x) => x.key === s.plan?.approach)?.months ?? 0) * 30 + rng.int(6, 10);
  closeLetters(w, job); sync(w, job); job.beatOpen = undefined;
  return `Not tonight. It comes round again in ${job.due! - w.day} days.`;
}

// ---------------------------------------------------------------- every day

/** Once a day, for the jobs that have a file: whoever is back with something, and whatever is still to come of the old ones. */
export function scoreDaily(c: Ctx) {
  const { w } = c;
  for (const job of w.jobs ?? []) {
    const s = job.score;
    if (!s || !job.player) continue;
    if (!job.done && job.started !== undefined && s.legs.length) {
      const back = s.legs.filter((l) => l.due <= w.day || (job.due !== undefined && job.due <= w.day));
      for (const l of back) { const r = legBack(c, job, l); (s.fresh ??= []).push(r.say); }
      if (back.length && !s.legs.length && s.fresh?.length && (job.due === undefined || job.due > w.day)) { raise(c, 'score_word', { job: job.id, n: s.notes.length }, true); s.fresh = undefined; }
    }
    if (s.after?.length) {
      const up = s.after.find((x) => x.day <= w.day);
      if (up && director.clear(w)) { s.after = s.after.filter((x) => x !== up); if (!s.after.length) s.after = undefined; raise(c, up.k, { job: job.id, ...(up.who !== undefined ? { who: up.who } : {}), ...(up.n !== undefined ? { n: up.n } : {}) }, true); }
    }
  }
}
/** It is the night. A letter, or (when the game is playing itself) the old way of settling it. True when it has been dealt with here. */
export function scoreDue(c: Ctx, job: Job): boolean {
  const { w } = c;
  if (!job.score || !job.player || w.player.auto) return false;
  if (job.score.night) { raise(c, 'score_night', { job: job.id }, true); return true; }
  raise(c, 'score_tonight', { job: job.id }, true);
  return true;
}

// ---------------------------------------------------------------- going in

/** Why it cannot be tonight, if it cannot. */
export function whyNot(w: World, job: Job): string | undefined {
  const s = job.score!, pl = youOf(w), p = s.plan!, a = JOB[job.def].approaches.find((x) => x.key === p.approach)!;
  const no = approachOk(w, job, a, pl);
  if (no) return no;
  const cost = upFront(w, job);
  return cost > 0 && cost > pl.wealth ? `It comes to $${cost.toLocaleString('en-US')} before anybody gets out of the car, and you do not have it. Leave something out of the bag.` : undefined;
}
const upFront = (w: World, job: Job): number => { const s = job.score!, p = s.plan!; const bag = bagFor(w, job, s, p.approach); return p.bag.reduce((n, k) => n + dear(w, bag.find((b) => b.k === k)?.cost ?? 0), 0) + (JOB[job.def].approaches.find((x) => x.key === p.approach)?.cost ?? 0); };

/** The car is at the kerb. Whoever said he would come has come, or has not. Returns what there is to say about it. */
export function goIn(c: Ctx, job: Job): string {
  const { w } = c, s = job.score!, pl = youOf(w), out: string[] = [];
  s.plan ??= plainPlan(w, job, bestWay(w, job));
  const cands = new Map(crewCandidates(w, job, s.plan.cut).map((x) => [x.id, x]));
  const lost = s.plan.crew.filter((id) => { const x = P(w, id), k = cands.get(id); return !x || !isAlive(x) || isInside(w, x) || !k || k.word === 'no'; });
  for (const id of lost) {
    const x = w.people[id] as Person | undefined;
    if (x) out.push(x.died !== undefined ? `${x.first} is dead, and nobody had taken the name off the list.` : isInside(w, x) ? `${x.first} is in a cell.` : !cands.has(id) ? `${x.first} is out on other work, and sent a boy to say so.` : `${x.first} did not come, and has not said why.`);
  }
  const crew = s.plan.crew.filter((id) => !lost.includes(id)).map((id) => w.people[id]);
  const posts = { ...s.plan.posts };
  if (lost.length) Object.assign(posts, postsFor(wayOf(job, s.plan.approach), pl, crew));
  // a robot, or a man in a hurry, may not have looked at what it costs
  const a0 = JOB[job.def].approaches.find((x) => x.key === s.plan!.approach)!;
  if (approachOk(w, job, a0, pl)) s.plan.approach = waysIn(job).find((x) => !approachOk(w, job, x, pl))?.key ?? s.plan.approach;
  while (s.plan.bag.length && upFront(w, job) > Math.max(0, pl.wealth)) s.plan.bag.pop();
  const cost = Math.min(upFront(w, job), Math.max(0, Math.round(pl.wealth)));
  if (cost > 0) { pl.wealth -= cost; (w.ledger ??= []).push({ day: w.day, line: `what it took to get ready for ${jobNoun(job.def)}`, amount: -cost }); }
  s.plan.crew = crew.map((x) => x.id); s.plan.posts = posts;
  sync(w, job); job.due = w.day;
  for (const x of crew) if (x.cutout && x.cutout.by === pl.id) x.cutout.busy = job.id;
  for (const k of s.plan.bag) s.have[k] = 1;
  const gun = w.player.spend?.gun; if (gun) { s.have.piece = PIECE[gun] ?? 5; if (gun === 'silenced') s.have.hush = 1; }
  const way = wayOf(job, job.approach), { place, worth } = placeOf(w, job, s, job.approach!);
  s.place = place; s.worth = worth;
  const r = law.response(w, job.hood, job.outfit), car = carOf(w, s);
  const people = [pl, ...crew];
  openNight(s, {
    way, year: yearOf(w.day), seed: seedRng((s.seed ^ 0x51ed270b ^ w.day) >>> 0), men: people.map((x) => manOf(w, x, posts[x.id] ?? 'bags', people)),
    law: { mins: r.minutes, men: r.men, shoot: r.shoot }, car: { cap: car.cap, fast: car.fast }, name: namer(w, s, way.t),
  });
  if (r.lead) s.night!.had.lead = r.lead;
  if (r.beat && isAlive(r.beat)) s.night!.walks = { id: r.beat.id, n: nm(r.beat), sex: r.beat.sex };
  if (r.blind) s.night!.had.blind = 1;
  raise(c, 'score_night', { job: job.id }, true);
  return out.join(' ');
}
/** The night is over: the road if there is one, and then the table. */
function nightDone(c: Ctx, job: Job, s: Score) {
  if (s.night!.had.blind) law.spent(c, job.hood, job.outfit);
  afterNight(c.w, job, s);
  if (!s.road) s.count = countNow(s);
}
/** All of it, from wherever it has got to, with nobody holding the phone. Returns the story. */
export function letItRun(c: Ctx, job: Job, style: 'careful' | 'random' | 'bold' = 'careful'): string {
  const { w } = c, s = job.score;
  if (!s || s.end) return job.text ?? '';
  if (s.night && !s.night.over) { finishNight(nightOf(w, job)!, style); nightDone(c, job, s); }
  if (s.road && !s.road.over) { robotRoad(s.road); afterRoad(s); s.count = countNow(s); }
  closeLetters(w, job);
  return settle(c, job, s.count);
}

// ---------------------------------------------------------------- startup

export function wireScores() {
  strangers.pick = (c, hood) => pickVictim(c, hood, 'civilian');
  scoreHooks.daily = scoreDaily;
  scoreHooks.due = scoreDue;
  wireAfterLetters({ goIn, putOff, callOff, letItRun, whyNot });
}
export { isScore, labelOf, ordersView, play, scoreOf, scoreScreen, stageOf };
