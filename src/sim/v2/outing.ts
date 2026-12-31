// A job, done by the player himself, tonight. The clock stops. Who comes and which way in, then whatever was waiting for him there,
// the thing itself, what his own people are like, the one thing more, the goods, the split, and the morning. The complications
// are the job's own (data/jobs.ts), so every kind of work plays as itself, and it is settled by the base game's own books
// (`finishJob`), so the street, the family, the paper and everybody's memory hear of it as they would of any other.
import { lentOdds } from './day/post';
import { remember, spendHours } from '../world';
import type { SkillKey } from '../types';
import { BEATS, JOB, ROLE_LABEL } from '../data/jobs';
import { CAUTION } from '../data/cautions';
import { isScore } from '../heist/build';
import { answerBeat, approachOk, beatFits, beatText, cautionCost, cautionsFor, cautionWhy, crewCandidates, endEarly, finishJob, hasWay, labelOf, noteBeat, oddsOf, oneMoreFor, pinch, setOut, streetOf, usualPlan } from '../jobs';
import type { Job } from '../types';
import { nm } from '../text';
import { FAMILIAR } from './data/casting';
import { castNow, castOf, known, past, treated } from './casting';
import { askable, FEE, leave, tellView } from './hunt';
import type { Tell } from './types';
import { TELLS } from './data/hunt';
import { buyersFor, loose, sellNow, tally, tipPaid } from './after';
import { DARK, HELD, HELD_LOST, LEFT, MEN, MORE, PUSH_LOST, PUSHED, RAN, THING, TURN, type ManFx } from './data/outing';
import { about, askOf, faceView, jobAt, knowOdds, learn, work } from './heard';
import { tired } from './night';
import type { Outing } from './types';
import { craftOdds, kindOf, learnt } from './craft';
import { NIGHT } from './data/craft';
import { read } from './regard';
import { gearFor } from './gear';
import { offBooks } from './high/captain';
import { begin, press, show, tableOf, wisest, type Board } from './plays';
import { acts, anew, boss, free, has, isAlive, lim, list, me, mine, oddsWord, P, skill, v2, type Ctx, type Part, type Person, type World, type Z, $ } from './kit';

const MIDNIGHT = 6;
/** One that can be done in a night. A month's work is still put together over a month, and the big scores have a plan of their own. */
export const goable = (w: World, j: Job): boolean => !JOB[j.def].months && !isScore(j) && ways(w, j).length > 0;
const ways = (_w: World, j: Job) => JOB[j.def].approaches.filter((a) => hasWay(j, a) && !a.months);
const dark = (j: Job) => DARK.has(JOB[j.def].cat);
/** The night that is open, if the man who went out on it is still the one we are following. */
export const outNow = (w: World): { o: Outing; job: Job } | undefined => { const o = v2(w).work?.outing, job = o ? jobAt(w, o.job) : undefined; return o && job && job.leader === w.player.charId && isAlive(me(w)) ? { o, job } : undefined; };
const crewOf = (w: World, job: Job) => job.crew.map((id) => w.people[id]).filter((p) => isAlive(p));
const fill = (w: World, job: Job, s: string, p?: Person) => { const v = w.venues.find((x) => x.id === job.venue); return (p ? about(p, s) : s).replace(/\{n\}/g, p?.first ?? 'Somebody').replace(/\{place\}/g, v?.name ?? 'the place').replace(/\{street\}/g, v?.street ?? streetOf(w, job.hood)); };

/** How the thing itself stands: the crew and the way in, the streets, the hour, and how much noise there has been. */
const ready = (w: World, job: Job, men: Person[]) => knowOdds(w, job.hood) + leave(w, job) + craftOdds(w, job, men) + lentOdds(w, job);
function chance(w: World, o: Outing, job: Job, by = 0): number {
  const late = Math.max(0, o.hour - MIDNIGHT) * (dark(job) ? 0.05 : 0.02);
  return lim(oddsOf(w, job).p + ready(w, job, [me(w), ...crewOf(w, job)]) + by - late - o.noise / 400, 0.05, 0.96);
}
const louder = (o: Outing, n: number) => { o.noise = lim(o.noise + n); };
const pays = (job: Job, n: number) => { job.payMod = (job.payMod ?? 1) * n; };

function open(z: Z, job: Job) {
  const { w } = z, u = usualPlan(w, job), usual = u && ways(w, job).some((a) => a.key === u.approach) ? u.approach : undefined, first = ways(w, job).find((a) => !approachOk(w, job, a, z.me)) ?? ways(w, job)[0];
  work(w).outing = { job: job.id, day: w.day, stage: 'who', way: usual ?? first.key, crew: u?.crew ?? [], care: [], cut: 'even', hour: 0, noise: 0, at: 0, log: [], marks: [], tip: true, short: false };
}
function shut(w: World) { const x = work(w); x.outing = undefined; }

// ------------------------------------------------------------------ the steps

type Step = (c: Ctx, o: Outing, job: Job, k: string) => string | void;
const table = (c: Ctx, o: Outing, job: Job) => tableOf(c, o, job, chance(c.w, o, job));
/** How many things are done before the next surprise. */
const BETWEEN = 4;
/** On to the next thing that was waiting for him, or to what he came for. The first of them comes at the door, and the others in the middle of it. */
function next(c: Ctx, o: Outing, job: Job) {
  const { w } = c, f = work(w).faces[job.id];
  if (o.play && o.play.n < (o.play.cut ?? 0)) { job.beat = undefined; o.stage = 'thing'; return; }
  while (f && o.at < f.scenes.length && (o.play || o.at < 1 || kindOf(JOB[job.def]) === 'quick')) { const b = f.scenes[o.at]; if (beatFits(w, job, b)) { job.beat = b; o.stage = 'scene'; return; } o.at++; }
  job.beat = undefined; o.stage = 'thing';
  if (!o.play && kindOf(JOB[job.def]) !== 'quick') { o.hour = Math.max(o.hour, dark(job) ? 4 : 1); if (begin(table(c, o, job))) o.play!.cut = BETWEEN; }
}
/** It came off. Somebody may be about to show what he is like. */
/** The same thing, when it was a letter about a job that he had left to run. */
export function answered(c: Ctx, job: Job, beat: string, key: string, r: { good: boolean; fx?: string }): string | undefined {
  const who = castOf(c.w, job, beat); if (!who) return undefined;
  const t = treated(c, job, who, key, r.good, r.fx); if (t.talks) loose(c, 'face', who.id, labelOf(job), job.hood, 0, work(c.w).faces[job.id]?.firm);
  return t.talks ? `${nm(who)} knows your face now, and has begun to talk about it.` : t.line;
}
function won(c: Ctx, o: Outing, job: Job) {
  const { w, rng } = c, men = crewOf(w, job), odd = men.flatMap((p) => MEN.filter((m) => has(p, m.trait)).map((m) => ({ who: p.id, key: m.trait })));
  job.luck ??= rng.next(); o.end = 'won';
  if (odd.length && rng.chance(0.7)) { o.man = rng.pick(odd); o.stage = 'man'; return; }
  more(c, o, job);
}
function more(c: Ctx, o: Outing, job: Job) {
  const { w, rng } = c, own = oneMoreFor(w, job), all = MORE[dark(job) ? 'dark' : 'day'], men = crewOf(w, job);
  // in a building the one thing more was in the rooms
  if (JOB[job.def].pay[1] <= 0 || o.play?.k === 'in') { goods(c, o, job); return; }
  o.stage = 'more';
  if (own && rng.chance(0.65)) { job.beat = own; job.sure = 1; noteBeat(w, own); castNow(c, job, own); return; }
  const open = all.map((_, i) => i).filter((i) => men.length || !/\{n\}/.test(all[i].x)), last = v2(w).taught;
  const i = [...open].sort((a, b) => (last[`more${dark(job) ? '' : 'd'}${a}`] ?? 0) - (last[`more${dark(job) ? '' : 'd'}${b}`] ?? 0))[0]; last[`more${dark(job) ? '' : 'd'}${i}`] = w.day;
  o.extra = { i, who: men.length ? rng.pick(men).id : undefined };
}
function goods(c: Ctx, o: Outing, job: Job) {
  job.beat = undefined; job.sure = undefined; o.extra = undefined; for (const g of gearFor(c.w, job)) { pays(job, g.pay); o.log.push(g.say); }
  if (JOB[job.def].goods && buyersFor(c).length) { o.stage = 'goods'; return; }
  split(c, o, job);
}
function split(c: Ctx, o: Outing, job: Job) { const { w } = c; if (job.crew.length || (askOf(w, work(w).faces[job.id]) && JOB[job.def].pay[1] > 0) || (above(w) && JOB[job.def].pay[1] > 0)) { o.stage = 'split'; return; } settle(c, o, job, o.noise >= 50 ? 'messy' : 'clean'); }
const above = (w: World) => { const o = mine(w), b = boss(w, o); return b && b.id !== w.player.charId ? b : undefined; };

/** The accounts, done the way the base game does them, with the night that he had instead of dice. */
function settle(c: Ctx, o: Outing, job: Job, fate: NonNullable<Job['fate']>) {
  const { w } = c, came = fate === 'clean' || fate === 'messy', men = [me(w), ...crewOf(w, job)], met = o.play?.met ?? [];
  job.fate = fate; job.beat = undefined; job.sure = undefined; job.cut = o.cut;
  if (came && o.short) job.told = 0.5;
  if (came && offBooks(w, job)) job.told = 0;
  job.heatMod = (job.heatMod ?? 0) + (o.noise - 25) / 6;
  o.story = finishJob(c, job, true); o.end = fate;
  if (!isAlive(me(w)) || w.player.charId !== job.leader) { shut(w); return; }
  if (came) { o.marks.push(...tipPaid(c, job, o.tip, o.short)); if (o.buyer !== undefined) o.marks.push(...sellNow(c, job, o.buyer)); }
  learn(w, job.hood, 8); tally(c, came ? (fate === 'clean' ? 'good' : 'poor') : 'bad', labelOf(job), came && !job.held ? job.take ?? 0 : 0);
  o.marks.push(...learnt(c, job, men, { bad: !came, met }), ...read(c, job, { came, clean: fate === 'clean', noise: o.noise, sold: o.buyer }));
  work(w).out = w.day; o.stage = 'morning';
}
function over(c: Ctx, o: Outing, job: Job, how: 'off' | 'fail', said: string) { o.story = endEarly(c, job, how, said); o.end = how === 'off' ? 'off' : 'failed'; tally(c, how === 'off' ? 'poor' : 'bad', labelOf(job), 0); work(c.w).out = c.w.day; o.stage = 'morning'; }

const STEP: Record<Outing['stage'], Step> = {
  who: (c, o, job, k) => {
    const { w } = c, [op, arg] = k.split(':');
    if (k === 'back') { shut(w); return; }
    if (op === 'way' && ways(w, job).some((a) => a.key === arg)) { o.way = arg; return; }
    if (op === 'care' && cautionsFor(job).some((x) => x.key === arg && !x.days)) { o.care = o.care.includes(arg) ? o.care.filter((x) => x !== arg) : [...o.care, arg]; return; }
    if (op === 'man') { const id = Number(arg), most = JOB[job.def].crew[1]; if (o.crew.includes(id)) o.crew = o.crew.filter((x) => x !== id); else if (o.crew.length < most && crewCandidates(w, job).some((x) => x.id === id && x.word !== 'no')) o.crew = [...o.crew, id]; return; }
    if (op === 'tell' && arg in TELLS && askable(w, job)) { const f = work(w).faces[job.id]; if (f) f.tell = arg as Tell; return; }
    if (k !== 'go') return;
    const care = o.care.map((x) => CAUTION[x]).filter(Boolean), hours = 3 + care.reduce((n, x) => n + (x.hours ?? 0), 0), cost = care.reduce((n, x) => n + cautionCost(w, job, x), 0) + (work(w).faces[job.id]?.tell === 'small' && askable(w, job) ? FEE(w) : 0), way = ways(w, job).find((a) => a.key === o.way);
    if ((w.player.ap ?? 0) < hours) return `It takes ${hours} hours, and you haven't got them today.`;
    if (cost + (way?.cost ?? 0) > 0 && cost + (way?.cost ?? 0) > me(w).wealth) return `That comes to ${$(cost + (way?.cost ?? 0))} before you've started, and you haven't got it.`;
    const r = setOut(c, job, o.way, o.crew); if ('why' in r) return r.why;
    spendHours(w, hours); if (cost) { me(w).wealth -= cost; (w.ledger ??= []).push({ day: w.day, line: 'arrangements before a job', amount: -cost }); }
    job.cautions = care.length ? care.map((x) => x.key) : undefined; o.hour = 1;
    if (r.no.length) o.log.push(`${list(r.no.map((p) => p.first))} didn't come. ${r.no.length > 1 ? 'They' : 'Somebody'} sent a message about a sore throat.`);
    if (r.whose) o.log.push(r.whose.trim());
    next(c, o, job);
  },
  scene: (c, o, job, k) => {
    const { w } = c, f = work(w).faces[job.id], seen = !!f && o.at < f.seen; if (!beatText(w, job).opts.some((x) => x.key === k && !x.why)) return;
    const beat = job.beat!, who = castOf(w, job, beat); job.about = who?.id;
    const r = answerBeat(c, job, k, (seen ? SEEN : 0) + known(w, job, beat, k)); job.about = undefined; if (!isAlive(me(w)) || w.player.charId !== job.leader) { shut(w); return; }
    if (!r) { o.at++; next(c, o, job); return; }
    if (who) { const t = treated(c, job, who, k, r.good, r.fx.fx); if (t.line) o.marks.push(t.line); if (t.talks) { loose(c, 'face', who.id, labelOf(job), job.hood, 0, f?.firm); o.marks.push(`${nm(who)} knows your face now, and has begun to talk about it.`); } }
    o.log.push(r.said); o.at++; o.hour += r.good ? 1 : 2; louder(o, (r.fx.heat ?? 0) * 2.5 + (r.good ? 0 : 10));
    if (r.fx.end) { over(c, o, job, r.fx.end, r.said); return; }
    if (r.fx.fx === 'arrest_one' && !job.crew.length) { over(c, o, job, 'fail', r.said); return; }
    if (r.fx.fx === 'bust') { turn(c, o, job); return; }
    job.crew = job.crew.filter((id) => free(w, w.people[id]));
    // it can wait: everybody goes home, and the lead is still good
    if (r.fx.fx === 'delay') { job.started = undefined; job.crew = []; job.approach = undefined; job.beat = undefined; job.expires = Math.max(job.expires, w.day + 25); if (f) { f.scenes = f.scenes.slice(o.at); f.seen = Math.max(0, f.seen - o.at); } o.story = `${r.said} So it won't be tonight.`; o.end = 'later'; work(w).out = w.day; o.stage = 'morning'; return; }
    next(c, o, job);
  },
  thing: (c, o, job, k) => {
    if (o.play) {
      const e = press(table(c, o, job), k); if (!isAlive(me(c.w)) || c.w.player.charId !== job.leader) { shut(c.w); return; }
      job.crew = job.crew.filter((id) => free(c.w, c.w.people[id]));
      if (!e) { if (o.play.n >= (o.play.cut ?? 0) && o.at < (work(c.w).faces[job.id]?.scenes.length ?? 0) && calm(o)) { o.play.cut = o.play.n + BETWEEN; interrupt(c, o, job); } return; }
      if (e.end === 'turn') { turn(c, o, job); return; }
      if (e.end === 'home') { o.log.push(e.said); settle(c, o, job, 'failed'); return; }
      pays(job, e.pay); louder(o, oddsOf(c.w, job).heat * 0.7); won(c, o, job); return;
    }
    const { rng, w } = c, by = BY[k as keyof typeof BY]; if (!by) return;
    const p = chance(w, o, job, by.odds); o.hour += by.hour; louder(o, by.noise + oddsOf(w, job).heat * 0.7); pays(job, by.pay);
    if (rng.chance(p)) { o.log.push(anew(c, `v2:did:${dark(job) ? 'd' : ''}`, dark(job) ? DID : DID_DAY)); won(c, o, job); } else turn(c, o, job);
  },
  turn: (c, o, job, k) => {
    const { w, rng } = c, men = crewOf(w, job), p = me(w), [op, arg] = k.split(':');
    if (op === 'run') { o.log.push(anew(c, 'v2:ran', RAN)); settle(c, o, job, 'failed'); return; }
    if (op === 'push') {
      if (rng.chance(chance(w, o, job, -0.1))) { o.log.push(anew(c, 'v2:pushed', PUSHED)); louder(o, 30); pays(job, 0.9); job.luck ??= rng.next(); goods(c, o, job); return; }
      o.log.push(anew(c, 'v2:pushlost', PUSH_LOST)); hurt(c, o, job, 0.35);
      const gone = [p, ...men].filter(() => rng.chance(0.45)); job.nabbed = (gone.length ? gone : [rng.pick([p, ...men])]).map((x) => x.id); settle(c, o, job, spared(w) ? 'failed' : 'busted'); return;
    }
    if (op === 'door' && men.length) {
      for (const x of men) remember(w, x.id, p.id, { kind: 'debt', act: 'stood_up', w: 14 });
      if (rng.chance(doorOdds(w))) { o.log.push(anew(c, 'v2:held', HELD)); louder(o, 25); pays(job, 0.5); job.luck ??= rng.next(); goods(c, o, job); return; }
      o.log.push(anew(c, 'v2:heldlost', HELD_LOST)); p.health = Math.max(25, p.health - rng.int(12, 30)); job.nabbed = [p.id]; settle(c, o, job, spared(w) ? 'failed' : 'busted'); return;
    }
    const x = op === 'leave' ? men.find((q) => q.id === Number(arg)) : undefined; if (!x) return;
    o.log.push(fill(w, job, anew(c, 'v2:left', LEFT), x)); remember(w, x.id, p.id, { kind: 'betrayal', act: 'left_holding', w: 24 }); for (const y of men) if (y !== x) remember(w, y.id, p.id, { kind: 'slight', act: 'left_holding', w: 7 });
    job.crew = job.crew.filter((id) => id !== x.id); pinch(c, x, JOB[job.def], job); louder(o, 20); job.luck ??= rng.next(); o.marks.push(`${nm(x)} was left behind, and knows who left ${x.sex === 'f' ? 'her' : 'him'}.`); goods(c, o, job);
  },
  man: (c, o, job, k) => {
    const { w, rng } = c, p = P(w, o.man?.who), m = MEN.find((x) => x.trait === o.man?.key), q = m?.opts.find((x) => x.key === k); if (!p || !m) { more(c, o, job); return; } if (!q) return;
    const good = q.base === undefined || rng.chance(manOdds(w, q)), fx: ManFx = good ? q.ok : q.bad ?? q.ok;
    o.log.push(fill(w, job, good ? q.okText : q.badText ?? q.okText, p)); louder(o, fx.noise ?? 0); o.hour += fx.hour ?? 0; if (fx.take) pays(job, fx.take);
    if (fx.bond) remember(w, p.id, me(w).id, fx.bond > 0 ? { kind: 'bond', act: 'stood_by_me', w: fx.bond } : { kind: 'slight', act: 'v2_shown_up', w: -fx.bond });
    if (fx.home) { job.crew = job.crew.filter((id) => id !== p.id); }
    o.man = fx.spend ? { who: p.id, key: 'spend' } : undefined; more(c, o, job);
  },
  more: (c, o, job, k) => {
    const { w, rng } = c;
    if (job.beat) {
      if (!beatText(w, job).opts.some((x) => x.key === k && !x.why)) return;
      const who = castOf(w, job, job.beat); job.about = who?.id;
      const r = answerBeat(c, job, k); job.about = undefined; if (!isAlive(me(w)) || w.player.charId !== job.leader) { shut(w); return; }
      if (r && who) { const t = treated(c, job, who, k, r.good, r.fx.fx); if (t.line) o.marks.push(t.line); }
      if (r) { o.log.push(r.said); o.hour++; louder(o, (r.fx.heat ?? 0) * 2.5 + (r.good ? 0 : 22)); if (r.fx.end) { over(c, o, job, r.fx.end, r.said); return; } job.crew = job.crew.filter((id) => free(w, w.people[id])); }
      goods(c, o, job); return;
    }
    const m = MORE[dark(job) ? 'dark' : 'day'][o.extra?.i ?? 0], p = P(w, o.extra?.who);
    if (k === 'go') { o.hour++; if (rng.chance(chance(w, o, job, MORE_ODDS))) { pays(job, 1.5); louder(o, 6); o.log.push(fill(w, job, m.ok, p)); } else { louder(o, 32); pays(job, 0.6); o.log.push(`${fill(w, job, m.bad, p)} You got out with what you could carry.`); hurt(c, o, job, 0.25); } }
    else if (k !== 'stay') return; else o.log.push(`${m.stay}.`);
    goods(c, o, job);
  },
  goods: (c, o, job, k) => {
    if (k === 'sit') { job.held = true; split(c, o, job); return; }
    const id = Number(k.split(':')[1]); if (!buyersFor(c).some((b) => b.who === id && !b.block)) return;
    job.held = true; o.buyer = id; split(c, o, job);
  },
  split: (c, o, job, k) => {
    if (k === 'tip') { o.tip = !o.tip; return; } if (k === 'short') { o.short = !o.short; return; }
    if (k !== 'even' && k !== 'big' && k !== 'small') return;
    o.cut = k; settle(c, o, job, o.noise >= 50 ? 'messy' : 'clean');
  },
  morning: (c, _o, _job) => { shut(c.w); },
};
/** Nobody rings the doorbell while the watchman is standing in the room. */
const calm = (o: Outing) => { const s = o.play?.s as { guard?: { face?: boolean }; hold?: unknown; how?: boolean; chase?: boolean; check?: unknown; done?: boolean } | undefined; return !(s?.guard?.face || s?.hold || s?.how || s?.chase || s?.check || s?.done); };
function interrupt(c: Ctx, o: Outing, job: Job) {
  const f = work(c.w).faces[job.id]; while (f && o.at < f.scenes.length) { const b = f.scenes[o.at]; if (beatFits(c.w, job, b)) { job.beat = b; o.stage = 'scene'; return; } o.at++; }
}
const DID = ['It took nineteen minutes. It felt like a christening.', 'It went the way you\'d said it would. Everybody looked at you as if you\'d done a trick.', 'Nobody dropped anything. Nobody spoke. Somebody hiccuped, once.', 'You\'d thought about this so often that doing it was dull. That\'s how it ought to be.'];
const DID_DAY = ['He shook your hand, and held on to it for longer than he needed to. That was a yes.', 'It went through. The girl stamped it twice, for luck.', 'You were out on the pavement again before you believed it.', 'Nobody asked a single question. You\'d practised the answers to eleven.'];
/** The three ways of doing the thing itself. */
const BY = { plan: { odds: 0, hour: 1, noise: 4, pay: 1 }, slow: { odds: 0.09, hour: 3, noise: -10, pay: 0.9 }, all: { odds: -0.13, hour: 2, noise: 16, pay: 1.4 } };
const SEEN = 0.2, MORE_ODDS = -0.12;
const doorOdds = (w: World) => lim(0.45 + (skill(me(w), 'nerve') - 8) * 0.035, 0.15, 0.9);
const manOdds = (w: World, q: { skill?: SkillKey; base?: number }) => lim((q.base ?? 1) + (q.skill ? (skill(me(w), q.skill) - 9) * 0.035 : 0), 0.1, 0.96);
/** In the first years a bad night is never everything. */
const spared = (w: World) => { const g = v2(w).small; if (!g || g.chances <= 0) return false; g.chances--; return true; };
function turn(c: Ctx, o: Outing, job: Job) { const d = dark(job); o.stage = 'turn'; job.beat = undefined; o.log.push(anew(c, `v2:turn${d ? '' : ':day'}`, d ? TURN.dark : TURN.day)); louder(o, 14); }
function hurt(c: Ctx, o: Outing, job: Job, p: number) { const { w, rng } = c; if (!dark(job) || !rng.chance(p + JOB[job.def].danger)) return; const x = rng.pick([me(w), ...crewOf(w, job)]); x.health = Math.max(20, x.health - rng.int(10, 32)); o.marks.push(x.id === w.player.charId ? 'You were hurt, and you\'ll feel it when it rains.' : `${nm(x)} was hurt. ${x.sex === 'f' ? 'She' : 'He'} says that it's nothing, in a high voice.`); }

/** The night plays itself: whatever a sensible man would do, all the way to the morning. */
function sensible(c: Ctx, o: Outing, job: Job): string {
  const { w } = c, best = <T extends { key: string; facts?: { odds?: number }; why?: string }>(xs: T[]) => [...xs].filter((x) => !x.why).sort((a, b) => (b.facts?.odds ?? 70) - (a.facts?.odds ?? 70))[0]?.key ?? xs[0].key;
  switch (o.stage) {
    case 'who': return 'go';
    case 'scene': return best(beatText(w, job).opts);
    case 'thing': if (o.play) return wisest(table(c, o, job)); return chance(w, o, job) > 0.7 ? 'plan' : 'slow';
    case 'turn': return 'run';
    case 'man': return MEN.find((x) => x.trait === o.man?.key)?.opts[0].key ?? '';
    case 'more': return job.beat ? best(beatText(w, job).opts) : 'stay';
    case 'goods': { const b = buyersFor(c).filter((x) => !x.block)[0]; return b ? `buyer:${b.who}` : 'sit'; }
    case 'split': return 'even';
    default: return 'done';
  }
}
export const sense = (c: Ctx): string => { const x = outNow(c.w); return x ? sensible(c, x.o, x.job) : ''; };
export function answer(c: Ctx, k: string): string {
  const at = outNow(c.w); if (!at) { shut(c.w); return ''; }
  if (k === 'auto') { for (let i = 0; i < 160; i++) { const x = outNow(c.w); if (!x || x.o.stage === 'morning') break; const s = STEP[x.o.stage](c, x.o, x.job, sensible(c, x.o, x.job)); if (s) return s; } return ''; }
  return STEP[at.o.stage](c, at.o, at.job, k) ?? '';
}

// ------------------------------------------------------------------ the page

const QUARTER = ['', 'a quarter past', 'half past', 'nearly'];
const HOURS = ['six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'midnight', 'one', 'two', 'three', 'four', 'five', 'six in the morning'];
const DAY = ['nine', 'ten', 'eleven', 'noon', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine at night'];
export const noiseLine = (n: number) => (n < 15 ? 'Nobody has heard a thing' : n < 35 ? 'A curtain has moved' : n < 50 ? 'Somebody is listening' : n < 75 ? 'People are awake' : 'The whole street is at the window');
interface Doing { title?: string; seen: boolean; text: string; opts: { key: string; label: string; hint?: string; odds?: string; p?: number; block?: string }[]; /** Who it is, what he remembers about you, and if he was expecting you. */ who?: number; past?: string; wary?: boolean }
export function outingView(z: Z) {
  const { w } = z, at = outNow(w); if (!at) return null; const { o, job } = at, def = JOB[job.def], f = work(w).faces[job.id], d = dark(job), hrs = d ? HOURS : DAY, h = Math.min(hrs.length - 1, Math.floor(o.hour));
  const opt = (key: string, label: string, hint?: string, p?: number, block?: string) => ({ key, label, hint, odds: p === undefined ? undefined : oddsWord(p), p, block });
  const seen = !!f && o.at < f.seen, face = faceView(w, job), man = P(w, o.man?.who), ask = askOf(w, f), up = above(w), odds = oddsOf(w, job, o.way, o.stage === 'who' ? o.crew : undefined, o.cut, o.care);
  const sure = lim(odds.p + ready(w, job, [z.me, ...o.crew.map((id) => w.people[id])]), 0.05, 0.96);
  const beatOpts = () => beatText(w, job).opts.map((x) => opt(x.key, x.label, [x.hint, x.facts?.because].filter(Boolean).join(' '), x.facts?.odds !== undefined ? lim(x.facts.odds / 100 + (o.stage === 'scene' ? (seen ? SEEN : 0) + known(w, job, job.beat!, x.key) : 0), 0, 0.97) : undefined, x.why ? (x.why.startsWith('$') ? `You haven't got ${x.why}.` : 'You\'ve nobody to go to.') : undefined));
  const text = () => beatText(w, job).text.split('\n\n').slice(1).join(' ');
  const T = THING[def.cat], th = o.stage === 'thing' ? chance(w, o, job) : 0, worth = Math.round((odds.pay[0] + (job.luck ?? 0.5) * (odds.pay[1] - odds.pay[0])) * (job.payMod ?? 1) / 10) * 10;
  const M = o.extra && MORE[d ? 'dark' : 'day'][o.extra.i], S = o.man && MEN.find((x) => x.trait === o.man!.key), men = crewOf(w, job);
  const who = o.stage === 'scene' || o.stage === 'more' ? castOf(w, job, job.beat) : undefined;
  const play = o.stage === 'thing' && o.play ? show(tableOf(z.c, o, job, th)) : undefined, kind = kindOf(def);
  const doing: Doing | undefined = play ? { title: undefined, seen: false, text: play.text, opts: play.opts.map((x) => opt(x.key, x.label, x.hint, x.p, x.block)) } : o.stage === 'scene' ? { title: BEATS[job.beat!]?.title, seen, who: who?.id, past: who && (past(w, who) ?? (FAMILIAR.has(job.beat!) ? 'It was a long time ago.' : undefined)), wary: !!f?.wary?.includes(job.beat!), text: text(), opts: beatOpts() }
    : o.stage === 'thing' ? { title: undefined, seen: false, text: fill(w, job, T.x[job.id % T.x.length]), opts: [opt('plan', T.plan.label, T.plan.hint, th), opt('slow', T.slow.label, T.slow.hint, lim(th + BY.slow.odds, 0, 0.97)), opt('all', T.all.label, T.all.hint, lim(th + BY.all.odds, 0.05, 1))] }
    : o.stage === 'turn' ? { title: 'It has turned', seen: false, text: o.log[o.log.length - 1] ?? '', opts: [opt('run', 'Everybody home, now', 'You leave it all where it is, and nobody is caught.'), opt('push', 'Finish it', 'If it goes wrong now, somebody will be going downtown.', chance(w, o, job, -0.1)), ...(men.length ? [opt('door', 'Hold the door yourself, and send them out', 'Half of it goes with them. They won\'t forget it, whatever happens to you.', doorOdds(w)), ...men.map((p) => opt(`leave:${p.id}`, `Go without ${p.first}`, 'It all comes home, and one of you doesn\'t. Everybody will have seen you do it.'))] : [])] }
    : o.stage === 'man' && S && man ? { title: undefined, seen: false, text: fill(w, job, S.x, man), opts: S.opts.map((x) => opt(x.key, fill(w, job, x.label, man), fill(w, job, x.hint, man), x.base === undefined ? undefined : manOdds(w, x))) }
    : o.stage === 'more' ? (job.beat ? { title: 'There\'s always one more thing', seen: false, who: who?.id, past: who && past(w, who), text: text(), opts: beatOpts() } : M ? { title: 'There\'s always one more thing', seen: false, text: fill(w, job, M.x, P(w, o.extra?.who)), opts: [opt('go', M.go, 'Half as much again, if it comes off.', chance(w, o, job, MORE_ODDS)), opt('stay', M.stay, 'You keep all of what you have.')] } : undefined)
    : undefined;
  return {
    stage: o.stage, job: job.id, label: labelOf(job), hood: w.hoods[job.hood].name, day: o.day, dark: d, hour: Math.min(12, Math.floor(o.hour)), quarter: QUARTER[Math.floor((o.hour % 1) * 4)], clock: hrs[h], late: d && o.hour > MIDNIGHT, noise: Math.round(o.noise), noiseLine: noiseLine(o.noise), log: o.stage === 'turn' ? o.log.slice(0, -1) : o.log,
    kind: kind === 'quick' ? undefined : { key: kind, label: NIGHT[kind].label, tip: NIGHT[kind].tip }, play: play && o.play ? { k: o.play.k, board: play.board as Board } : undefined,
    inRoom: [who?.id, ...(play ? [(play.board as { who?: number }).who, (play.board as { guard?: { who?: number } }).guard?.who] : [])],
    face, crew: men.map((p) => p.id), worth: o.end && o.stage !== 'morning' && def.pay[1] > 0 ? worth : undefined, doing,
    who: o.stage === 'who' ? {
      ways: ways(w, job).map((a) => ({ key: a.key, label: a.label, hint: a.hint, on: a.key === o.way, cost: a.cost, block: approachOk(w, job, a, z.me) })), need: def.crew, roles: [...new Set([...def.roles, ...(ways(w, job).find((a) => a.key === o.way)?.roles ?? [])])].map((r) => ({ label: ROLE_LABEL[r], missing: odds.missing.includes(r) })),
      men: crewCandidates(w, job).map((x) => ({ id: x.id, in: o.crew.includes(x.id), word: x.word, why: x.why, roles: x.roles.map((r) => ROLE_LABEL[r]), odd: MEN.find((m) => has(w.people[x.id], m.trait))?.trait })), odds: oddsWord(sure), p: sure, tell: tellView(w, job), pay: odds.pay, danger: odds.danger, notes: odds.notes,
      care: cautionsFor(job).filter((x) => !x.days).map((x) => ({ key: x.key, label: x.label, hint: cautionWhy(w, job, x, z.me) ?? x.hint, on: o.care.includes(x.key), off: !!cautionWhy(w, job, x, z.me), cost: cautionCost(w, job, x), hours: x.hours ?? 0 })), hours: 3 + o.care.reduce((n, x) => n + (CAUTION[x]?.hours ?? 0), 0), have: w.player.ap ?? 0,
    } : undefined,
    goods: o.stage === 'goods' ? { worth, rows: buyersFor(z.c).map((b) => ({ ...b, pays: Math.round(worth * b.rate / 10) * 10 })) } : undefined,
    split: o.stage === 'split' ? { crew: men.length, tip: ask && def.pay[1] > 0 ? { by: ask.p.id, on: o.tip, ask: ask.ask } : undefined, up: up && def.pay[1] > 0 ? { by: up.id, on: o.short } : undefined, sold: o.buyer !== undefined || !job.held } : undefined,
    story: o.stage === 'morning' ? o.story : undefined, marks: o.stage === 'morning' ? o.marks : [], end: o.end, take: o.stage === 'morning' ? job.take ?? 0 : 0, held: !!job.held,
  };
}

acts('out', {
  go: { label: (z, t) => { const j = jobAt(z.w, t); return j && !dark(j) ? 'See to it yourself, today' : 'Go yourself, tonight'; }, hint: 'You choose who comes and how it\'s done, and you\'re there for all of it.', tip: 'The clock stops and you play it. Each surprise is a choice, and the ones that you\'ve scouted go better. It takes three hours of the day, and you can only be out once in a night.',
    can: (z, t) => { const j = jobAt(z.w, t); return !j || j.started !== undefined || j.done || !goable(z.w, j) ? '' : tired(z) ?? ((z.w.player.ap ?? 0) < 3 ? 'It takes three hours, and you haven\'t got them today.' : undefined); }, run: (z, t) => { open(z, jobAt(z.w, t)!); return ''; } },
});
export const outing: Part = {
  key: 'outing', holding: (w) => !!outNow(w), pages: { outing: outingView }, commands: { outing: (c, k) => answer(c, String(k)) },
  // a night can't outlive the man who was having it
  day: (c) => { const x = v2(c.w).work; if (x?.outing && !outNow(c.w)) { const j = jobAt(c.w, x.outing.job); if (j && !j.done && j.started !== undefined) endEarly(c, j, 'off', 'Nobody went, in the end.'); x.outing = undefined; } },
};
