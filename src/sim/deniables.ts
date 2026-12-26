// The deniables: ordinary people who owe your house enough, or fear you enough, to do work off the books. A baker's
// son who drives, a cousin who can swing a bat, a widow's boy with nothing to lose. Nobody can connect them to you,
// until one of them is caught. Then everybody can.
import { favoursOwedTo } from './favours';
import type { Outfit, Person, ProxyJob, ProxyKind, World } from './types';
import { age, chron, ensureIndex, has, hatred as hatredOf, isAlive, isInside, isLawman, loyalty, nid, P, remember, skill, type Ctx } from './world';
import { first, nm, he, him, his, He, His } from './text';
import { members } from './outfits';
import { beating, failedHit, murder } from './acts';
import { enlist } from './family';
import { sendToPrison, releaseFromPrison, jail } from './prison';
import { addEvidence, addHeat, casesAgainst, openCase } from './law';
import { raise } from './events';
import { addHeat as hoodHeat } from './street';
import { YEAR } from './calendar';

const NOT_FOR_HIRE = new Set(['priest', 'patrolman', 'detective', 'captain', 'agent', 'prosecutor', 'judge', 'reporter', 'politician', 'official', 'nun', 'child']);

/** Someone who could be pulled into the work: an ordinary grown person, outside the life, with nothing official about them. */
export function eligibleCutout(w: World, p: Person | undefined): boolean {
  if (!p || !isAlive(p)) return false;
  const a = age(w, p);
  if (a < 16 || a > 58) return false;
  if (p.rank !== 'none' || p.outfitId !== null || isInside(w, p) || p.turned) return false;
  if (p.conn || (p.cutout && !p.cutout.done)) return false;
  if (isLawman(w, p)) return false;
  if (p.houseId === w.player.houseId || NOT_FOR_HIRE.has(p.role)) return false;
  if ((w.seats ?? []).some((s) => s.holder === p.id)) return false;
  return true;
}

/** The deniables a man is running now. */
export function deniablesOf(w: World, by: number): Person[] {
  return (w.deniables ?? []).map((id) => w.people[id]).filter((p) => isAlive(p) && p.cutout && p.cutout.by === by && !p.cutout.done);
}
/** One who is free for a job tonight: not busy, not caught, the steadiest first. */
export function freeDeniable(w: World, by: Person): Person | undefined {
  return deniablesOf(w, by.id).filter((p) => !p.cutout!.busy && !p.cutout!.caught && !isInside(w, p))
    .sort((a, b) => (skill(b, 'nerve') - b.cutout!.nerves / 10) - (skill(a, 'nerve') - a.cutout!.nerves / 10))[0];
}

/** Pull them in. Debt is the steadiest hold; fear and blackmail work faster and fray sooner. */
export function pullIn(c: Ctx, by: Person, x: Person, hold: 'debt' | 'fear' | 'blackmail', via?: Person): string {
  const { w } = c;
  if (!eligibleCutout(w, x)) return `${first(x)} cannot be used for that.`;
  if (x.tier !== 'full') { x.tier = 'full'; ensureIndex(w).full.add(x.id); }
  x.cutout = { by: by.id, outfit: by.outfitId, since: w.day, jobs: 0, nerves: hold === 'debt' ? 12 : hold === 'blackmail' ? 25 : 32, hold };
  (w.deniables ??= []).push(x.id);
  w.metrics.cutouts++;
  const head = via && via.id !== x.id ? via : P(w, x.father) ?? P(w, w.houses[x.houseId]?.head);
  if (head && head.id !== x.id && isAlive(head)) remember(w, head.id, by.id, { kind: 'wound', act: 'pulled_in', w: 12, victim: x.id });
  remember(w, x.id, by.id, { kind: hold === 'debt' ? 'debt' : 'dread', act: 'pulled_in', w: 10 });
  chron(w, { kind: 'action', text: `${nm(x)} works for ${nm(by)} now, off the books.`, people: [by.id, x.id], houses: [by.houseId], weight: 1, public: false });
  if (hold === 'debt') return `${first(x)} came round on a Tuesday night, hat in ${his(x)} hands. ${via && via.id !== x.id ? `${first(via)} had told ${him(x)} what the family owed.` : `${He(x)} knows what the family owes.`} ${He(x)} will do what you ask. Nobody will ever connect ${him(x)} to you, unless ${he(x)} is caught.`;
  if (hold === 'fear') return `${first(x)} said yes the way people say yes to the weather. ${He(x)} will do what you ask, for as long as ${he(x)} is more afraid of you than of anything else.`;
  return `${first(x)} understood what you knew, and what it would cost ${him(x)} if anybody else knew it. ${He(x)} works for you now. A man held like that is steady until the day he is not.`;
}

/** Let them go. A man let go after good work is grateful; a man let go after dirty work remembers. */
export function cutLoose(c: Ctx, by: Person, x: Person): string {
  const { w } = c;
  if (!x.cutout || x.cutout.done) return '';
  x.cutout.done = 'loose'; x.cutout.ended = w.day;
  if (x.cutout.jobs >= 2) remember(w, x.id, by.id, { kind: 'slight', act: 'cut_loose', w: 8 });
  else remember(w, x.id, by.id, { kind: 'bond', act: 'cut_loose', w: 4 });
  return `You told ${first(x)} it was finished, and to forget your name. ${He(x)} looked relieved, and then ${he(x)} looked afraid, and then ${he(x)} went home.`;
}

/** Calm them down: money, a drink, a talk about the old days. */
export function calm(c: Ctx, by: Person, x: Person): string {
  if (!x.cutout || x.cutout.done) return '';
  by.wealth -= 300;
  x.cutout.nerves = Math.max(0, x.cutout.nerves - 30 - skill(by, 'presence'));
  x.wealth += 300;
  remember(c.w, x.id, by.id, { kind: 'bond', act: 'night_out', w: 5 });
  return `Three hundred dollars and a long night at a bar where nobody knows either of you. ${first(x)} stopped shaking somewhere around the fourth drink.`;
}

/** Send them out of the city: a bus ticket and an address in another state. */
export function sendAway(c: Ctx, by: Person, x: Person): string {
  const { w, rng } = c;
  if (!x.cutout || x.cutout.done) return '';
  by.wealth -= 800;
  x.cutout.done = 'away'; x.cutout.ended = w.day;
  const far = w.hoods.filter((h, i) => i !== x.hood && h.borough !== w.hoods[x.hood]?.borough);
  if (far.length) x.hood = w.hoods.indexOf(rng.pick(far));
  w.metrics.cutoutsAway++;
  return `${first(x)} took the night bus with eight hundred dollars and an address in another state. ${His(x)} mother does not know why, and will not be told.`;
}

/** Bring them into the outfit properly. */
export function bringIn(c: Ctx, by: Person, x: Person): string {
  const { w } = c;
  if (!x.cutout || x.cutout.done || by.outfitId === null) return '';
  const o = w.outfits[by.outfitId];
  if (!o || o.dissolved) return '';
  x.cutout.done = 'brought_in'; x.cutout.ended = w.day;
  enlist(c, o, x, by);
  w.metrics.cutoutsBroughtIn++;
  remember(w, x.id, by.id, { kind: 'debt', act: 'vouched', w: 16 });
  return `${first(x)} works for ${o.name} now, with your name behind ${him(x)}. Nobody needs to know what ${he(x)} did before.`;
}

/** Make sure they never talk. */
export function silence(c: Ctx, by: Person, x: Person): string {
  const { w, rng } = c;
  if (!x.cutout || x.cutout.done) return '';
  const o = by.outfitId !== null ? w.outfits[by.outfitId] : undefined;
  const shooter = o ? members(w, o).filter((m) => m.id !== by.id && (m.rank === 'soldier' || m.rank === 'capo') && !isInside(w, m)).sort((a, b) => skill(b, 'nerve') - skill(a, 'nerve'))[0] : undefined;
  const killer = shooter ?? by;
  x.cutout.done = 'silenced'; x.cutout.ended = w.day;
  w.metrics.cutoutsSilenced++;
  if (isInside(w, x)) {
    // inside, it costs more and leaks more
    if (rng.chance(0.65)) { murder(c, killer, x, { place: 'in the pens at Halloran', reason: 'he knew too much' }); return `${first(x)} was found in the shower block at Halloran. The guards saw nothing, which is what they were paid for.`; }
    x.cutout.done = 'flipped'; x.cutout.flipped = true;
    return `The man you sent could not get near ${first(x)}. ${He(x)} knows now what you tried, and ${he(x)} has asked to see the district attorney.`;
  }
  murder(c, killer, x, { reason: 'he knew too much' });
  for (const k of [P(w, x.father), P(w, x.mother), P(w, x.spouse)]) if (k && isAlive(k) && rng.chance(0.35)) remember(w, k.id, by.id, { kind: 'wound', act: 'silenced', w: 30, victim: x.id });
  return `${first(x)} was found in a car by the river. ${His(x)} mother will light candles for ${him(x)} for the rest of her life, and ask God who did it.`;
}

// ---------------------------------------------------------------- jobs for a deniable

const NOUN: Record<ProxyKind, string> = { beat: 'a beating', kill: 'a killing', torch: 'a fire' };

/** Send a deniable to do it. They need a few days, a name and an address. */
export function proxy(c: Ctx, by: Person, target: Person, kind: ProxyKind): string {
  const { w, rng } = c;
  const x = freeDeniable(w, by);
  if (!x) return 'You have nobody free to send.';
  const v = kind === 'torch' ? w.venues.find((y) => y.manager === target.id) : undefined;
  const job: ProxyJob = { id: nid(w), kind, cutout: x.id, by: by.id, outfit: by.outfitId, target: target.id, venue: v?.id, day: w.day, due: w.day + rng.int(4, 18) };
  x.cutout!.busy = job.id;
  (w.proxyJobs ??= []).push(job);
  w.metrics.cutoutJobs++;
  return kind === 'kill' ? `${first(x)} has a name, an address, and a gun nobody can trace. ${He(x)} did not ask why.`
    : kind === 'beat' ? `${first(x)} has a name and an address, and a length of pipe in a paper bag.`
    : `${first(x)} has a can of gasoline and the name of the place.`;
}

/** Daily: proxy jobs come due. */
export function proxyDaily(c: Ctx) {
  const { w } = c;
  if (!w.proxyJobs?.length) return;
  for (const job of w.proxyJobs) if (!job.done && job.due <= w.day) runProxy(c, job);
  if (w.proxyJobs.length > 60) w.proxyJobs = w.proxyJobs.filter((j) => !j.done || w.day - j.due < YEAR).slice(-60);
}

function runProxy(c: Ctx, job: ProxyJob) {
  const { w, rng } = c;
  job.done = true;
  const x = w.people[job.cutout];
  const by = w.people[job.by];
  const t = P(w, job.target);
  if (x?.cutout) x.cutout.busy = undefined;
  if (!isAlive(x) || !x.cutout || x.cutout.done || !isAlive(by) || !t || !isAlive(t) || isInside(w, x)) { job.result = 'off'; return; }
  const cut = x.cutout;
  const steady = (skill(x, 'nerve') - 10) * 0.025 - cut.nerves * 0.003 + (has(x, 'veteran') ? 0.08 : 0) + (has(x, 'hardened') || has(x, 'raisedinside') ? 0.06 : 0);
  let ok: boolean;
  let story: string;
  if (job.kind === 'kill') {
    ok = rng.chance(Math.max(0.1, Math.min(0.85, 0.42 + steady - (has(t, 'paranoid') ? 0.12 : 0) - (t.rank === 'boss' ? 0.2 : t.rank !== 'none' ? 0.06 : 0) - (skill(t, 'nerve') - 10) * 0.01)));
    if (ok && !t.cheat?.immortal) { murder(c, x, t, { reason: 'a stranger with a grudge, the police think' }); story = `${nm(t)} is dead. The papers say the police are looking for a stranger with a grudge. ${first(x)} came home and sat in the dark.`; }
    else { ok = false; failedHit(c, x, t); story = `${first(x)} lost ${his(x)} nerve, or ${his(x)} aim. ${nm(t)} is alive, and asking who sent a nobody with a pistol.`; }
    cut.nerves = Math.min(100, cut.nerves + (ok ? 32 : 40));
  } else if (job.kind === 'beat') {
    ok = rng.chance(Math.max(0.15, Math.min(0.9, 0.62 + steady - (skill(t, 'nerve') - 10) * 0.02)));
    if (ok) { beating(c, x, t); story = `${nm(t)} was found on the sidewalk outside ${his(t)} building, alive, and in no hurry to say what happened.`; }
    else { beating(c, t, x); story = `${nm(t)} was ready for ${first(x)}. ${first(x)} came home with a broken arm and a story about falling down the stairs.`; }
    cut.nerves = Math.min(100, cut.nerves + 12);
  } else {
    const v = w.venues.find((y) => y.id === job.venue) ?? w.venues.find((y) => y.manager === t.id);
    ok = !!v && rng.chance(Math.max(0.2, Math.min(0.92, 0.7 + steady)));
    if (ok && v) { v.closedUntil = Math.max(v.closedUntil ?? 0, w.day + rng.int(60, 200)); hoodHeat(w, v.hood, 8); story = `${v.name} burned in the small hours. ${first(x)} smelled of gasoline for a week.`; }
    else story = `${first(x)} stood across the street from the place for an hour with the can in ${his(x)} hand, and then went home.`;
    cut.nerves = Math.min(100, cut.nerves + 15);
  }
  cut.jobs++; cut.lastJob = w.day;
  job.result = ok ? 'done' : 'failed';
  // caught?
  const heat = (w.hoodState[t.hood]?.heat ?? 0) / 300;
  const pCaught = (job.kind === 'kill' ? 0.22 : job.kind === 'torch' ? 0.14 : 0.1) + (10 - skill(x, 'discretion')) * 0.012 + heat + (ok ? 0 : 0.1);
  if (rng.chance(Math.max(0.03, pCaught))) { caught(c, x, by, job, ok); story += ` The police picked ${first(x)} up ${rng.pick(['two days later', 'the next morning', 'at ' + his(x) + ' mother\'s'])}.`; }
  // traced?
  else if (rng.chance((job.kind === 'kill' ? 0.08 : 0.05) + (ok ? 0 : 0.08))) traced(c, by, t, job);
  if (by.id === w.player.charId && !w.player.auto) raise(c, 'deniable_report', { man: x.id, text: story });
}

/** Somebody worked out who sent them. */
function traced(c: Ctx, by: Person, t: Person, job: ProxyJob) {
  const { w } = c;
  w.metrics.proxyTraced++;
  remember(w, t.id, by.id, { kind: 'wound', act: job.kind === 'kill' ? 'plotted_murder' : 'beat', w: job.kind === 'kill' ? 30 : 16 });
  const theirs = t.outfitId !== null ? w.outfits[t.outfitId] : undefined;
  if (theirs && job.outfit !== null && theirs.id !== job.outfit) (theirs.grudges ??= {})[job.outfit] = (theirs.grudges[job.outfit] ?? 0) + (job.kind === 'kill' ? 25 : 10);
}

/** Arrested: held at Halloran for trial. The handler decides how much to stand behind them. */
function caught(c: Ctx, x: Person, by: Person, job: ProxyJob, ok: boolean) {
  const { w, rng } = c;
  const cut = x.cutout!;
  w.metrics.cutoutsCaught++;
  cut.caught = w.day;
  cut.trial = w.day + rng.int(50, 110);
  cut.nerves = Math.min(100, cut.nerves + 20);
  addHeat(x, 30);
  sendToPrison(c, x, 'halloran', cut.trial, job.kind === 'kill' ? (ok ? 'murder' : 'attempted murder') : job.kind === 'torch' ? 'arson' : 'assault', undefined, true);
  if (by.id === w.player.charId && !w.player.auto) raise(c, 'deniable_caught', { man: x.id, kind: job.kind });
  else {
    // the AI: rich and careful men stand behind them; cruel men make sure
    if (has(by, 'cruel') && rng.chance(0.4)) silence(c, by, x);
    else if (by.wealth > 3000 && rng.chance(0.6)) standBehind(c, by, x, 1);
  }
}

/** Lawyer and a family looked after: the cheapest insurance there is. */
export function standBehind(c: Ctx, by: Person, x: Person, lawyer: 0 | 1 | 2): string {
  const { w } = c;
  if (!x.cutout || x.cutout.done) return '';
  const cost = lawyer === 2 ? 2500 : lawyer === 1 ? 600 : 0;
  by.wealth -= cost + 200;
  x.cutout.lawyer = lawyer; x.cutout.support = true;
  x.cutout.nerves = Math.max(0, x.cutout.nerves - 25);
  remember(w, x.id, by.id, { kind: 'debt', act: 'stood_behind', w: 18 });
  return lawyer === 2 ? `A lawyer who wins went to see ${first(x)} at Halloran, and an envelope went to ${his(x)} mother every Friday. ${He(x)} will keep ${his(x)} mouth shut. ${He(x)} has every reason to.` : `A lawyer from the neighbourhood took the case, and ${first(x)}'s family will not go without. It may be enough.`;
}

/** Monthly: nerves, cracks, trials, and the end of the arrangement. */
export function deniablesMonthly(c: Ctx) {
  const { w, rng } = c;
  if (!w.deniables?.length) { aiPullIn(c); return; }
  for (const id of w.deniables) {
    const x = w.people[id];
    const cut = x?.cutout;
    if (!x || !cut || cut.done) continue;
    const by = w.people[cut.by];
    if (!isAlive(x)) { cut.done = 'dead'; cut.ended = w.day; continue; }
    if (!isAlive(by)) { cut.done = 'loose'; cut.ended = w.day; continue; }
    if (!cut.caught && (cut.lastJob === undefined || w.day - cut.lastJob > 90)) cut.nerves = Math.max(0, cut.nerves - 4);
    // on trial
    if (cut.caught && cut.trial !== undefined && w.day >= cut.trial) { trialOf(c, x, by); continue; }
    if (cut.caught) {
      // waiting for trial: does he start doing arithmetic?
      const risk = (cut.support ? 0.01 : 0.05) + cut.nerves * 0.0008 + (cut.hold === 'debt' ? 0 : 0.03) - loyalty(w, x.id, by.id) * 0.0005;
      if (!cut.flipped && rng.chance(Math.max(0.005, risk))) flipOn(c, x, by);
      continue;
    }
    // cracking
    if (cut.nerves >= 70 && (cut.crackedAt === undefined || w.day - cut.crackedAt > 120)) {
      cut.crackedAt = w.day;
      if (by.id === w.player.charId && !w.player.auto) raise(c, 'deniable_cracking', { man: x.id });
      else if (has(by, 'cruel') || has(by, 'paranoid')) silence(c, by, x);
      else if (by.wealth > 1500) sendAway(c, by, x);
      else calm(c, by, x);
      continue;
    }
    // a frightened man bolts
    if (cut.nerves >= 90 && rng.chance(0.15)) { cut.done = 'bolted'; cut.ended = w.day; if (by.id === w.player.charId) chron(w, { kind: 'action', text: `${nm(x)} packed a bag one night and was gone. Nobody on the block knows where.`, people: [by.id, x.id], houses: [by.houseId], weight: 1, public: false }); }
    // the AI uses its own
    if (by.id !== w.player.charId || w.player.auto) aiUse(c, by, x);
  }
  w.deniables = w.deniables.filter((id) => { const x = w.people[id]; return x?.cutout && (!x.cutout.done || w.day - (x.cutout.ended ?? w.day) < YEAR); });
  aiPullIn(c);
}

function trialOf(c: Ctx, x: Person, by: Person) {
  const { w, rng } = c;
  const cut = x.cutout!;
  const convict = 0.6 - (cut.lawyer ?? 0) * 0.13 - (cut.flipped ? 0.4 : 0) + (x.heat ?? 0) / 400;
  if (rng.chance(Math.max(0.1, Math.min(0.92, convict)))) {
    const years = cut.flipped ? rng.int(1, 3) : rng.int(3, 12);
    releaseFromPrison(c, x, 'dropped');
    jail(c, x, years, 'what he did for someone else');
    cut.done = cut.flipped ? 'flipped' : 'served'; cut.ended = w.day;
    if (!cut.support && !cut.flipped) remember(w, x.id, by.id, { kind: 'betrayal', act: 'hung_out', w: 30 });
    if (by.id === w.player.charId) chron(w, { kind: 'action', text: `${nm(x)} got ${years} ${years === 1 ? 'year' : 'years'}. ${cut.flipped ? `${He(x)} gave them your name for it.` : cut.support ? `${He(x)} never said your name. ${His(x)} mother gets an envelope every Friday.` : `${He(x)} never said your name. ${He(x)} has a long time to think about why you did nothing for ${him(x)}.`}`, people: [by.id, x.id], houses: [by.houseId], weight: 2, public: false });
  } else {
    releaseFromPrison(c, x, 'acquitted');
    cut.caught = undefined; cut.trial = undefined; cut.nerves = Math.min(100, cut.nerves + 15);
    if (by.id === w.player.charId) chron(w, { kind: 'action', text: `The jury acquitted ${nm(x)}. ${He(x)} walked out of the courthouse and did not look for you.`, people: [by.id, x.id], houses: [by.houseId], weight: 1, public: false });
  }
}

/** A deniable facing years gives the district attorney the man who sent him. */
function flipOn(c: Ctx, x: Person, by: Person) {
  const { w } = c;
  const cut = x.cutout!;
  cut.flipped = true;
  w.metrics.cutoutsFlipped++;
  addHeat(by, 30);
  const o = by.outfitId !== null ? w.outfits[by.outfitId] : undefined;
  if (o) {
    const inv = casesAgainst(w, o.id)[0] ?? openCase(c, 'da', o, `a man held for ${NOUN.kill.replace('a ', '')} named who sent him`);
    if (inv) { addEvidence(inv, 'witness', by.id, 14, w.day, `the testimony of ${nm(x)}, who did the work`, x.id); if (!inv.targets.includes(by.id)) inv.targets.push(by.id); }
  }
  if (by.id === w.player.charId && !w.player.auto) raise(c, 'deniable_flipped', { man: x.id });
}

/** The AI pulls in people who owe it, now and then: a capo with debts owed on his block and a use for them. */
function aiPullIn(c: Ctx) {
  const { w, rng } = c;
  if (!rng.chance(0.13)) return;
  const outfits = Object.values(w.outfits).filter((o) => !o.dissolved);
  if (!outfits.length) return;
  const o: Outfit = rng.pick(outfits);
  const owedTo = (m: Person) => favoursOwedTo(w, m.houseId).filter((f) => w.houses[f.debtorHouse]?.civilian);
  const capos = members(w, o).filter((m) => (m.rank === 'capo' || m.rank === 'soldier') && m.id !== w.player.charId && !isInside(w, m) && deniablesOf(w, m.id).length < 2 && owedTo(m).length > 0);
  if (!capos.length) return;
  const by = rng.pick(capos);
  const owed = owedTo(by);
  for (const f of owed.slice(0, 4)) {
    const kid = [P(w, f.debtor), ...(P(w, f.debtor)?.children ?? []).map((id) => w.people[id])].find((p) => eligibleCutout(w, p));
    if (kid) { f.status = 'paid'; f.closed = w.day; f.used = kid.id === f.debtor ? `went to work for ${nm(by)}, off the books` : `sent ${nm(kid)} to work for ${nm(by)}`; pullIn(c, by, kid, 'debt'); return; }
  }
}

/** The AI spends its deniables on people it hates, keeping its own hands clean. */
function aiUse(c: Ctx, by: Person, x: Person) {
  const { w, rng } = c;
  if (x.cutout!.busy || !rng.chance(0.08)) return;
  const idx = ensureIndex(w);
  const rels = idx.relsBy.get(by.id);
  if (!rels) return;
  let best: Person | undefined, bh = 45;
  for (const tid of rels) {
    const t = w.people[tid];
    if (!isAlive(t) || t.id === x.id || (t.outfitId !== null && t.outfitId === by.outfitId) || t.id === w.player.charId) continue;
    const h = hatredOf(w, by.id, tid);
    if (h > bh) { bh = h; best = t; }
  }
  if (best) proxy(c, by, best, bh > 75 && has(by, 'cruel') ? 'kill' : 'beat');
}


/** For a dossier and the Work screen. */
export function deniableLine(w: World, x: Person): string {
  const cut = x.cutout;
  if (!cut) return '';
  const hold = cut.hold === 'debt' ? 'owes your house' : cut.hold === 'fear' ? 'is afraid of you' : 'is held by what you know';
  const n = cut.nerves >= 70 ? 'coming apart' : cut.nerves >= 45 ? 'jumpy' : cut.nerves >= 20 ? 'steady enough' : 'steady';
  return `${hold}; ${cut.jobs} ${cut.jobs === 1 ? 'job' : 'jobs'}; nerves ${n}${cut.caught ? '; held for trial' : ''}${cut.flipped ? '; talking to the district attorney' : ''}`;
}

// ---------------------------------------------------------------- men turned inside other outfits

/** Monthly: a man turned inside another outfit passes word of what is coming. Some are found out. */
export function turnedMonthly(c: Ctx) {
  const { w, rng } = c;
  const idx = ensureIndex(w);
  for (const id of [...idx.full]) {
    const p = w.people[id];
    const t = p.turned;
    if (!t) continue;
    const by = w.people[t.by];
    const o = p.outfitId !== null ? w.outfits[p.outfitId] : undefined;
    if (!isAlive(p) || !isAlive(by) || !o || o.dissolved || o.id === t.outfit || isInside(w, p)) { p.turned = undefined; continue; }
    const mine = by.id === w.player.charId && !w.player.auto;
    // what is coming: their operations against the handler's people
    if (t.outfit !== null) {
      for (const op of w.ops) {
        if (op.done || op.leaked || op.outfit !== o.id) continue;
        const tp = P(w, op.target);
        const v = op.venue !== undefined ? w.venues.find((x) => x.id === op.venue) : undefined;
        const victim = op.kind === 'hit' ? tp?.outfitId : v?.owner;
        if (victim !== t.outfit || !rng.chance(0.55)) continue;
        op.leaked = true;
        if (tp && isAlive(tp)) remember(w, tp.id, by.id, { kind: 'debt', act: 'warned', w: 10 });
        if (mine) raise(c, 'notice', { title: `Word from ${p.first}`, text: `${fmtMonth(w.day)}. ${nm(p)} got word to you through a cousin who drives a bread truck: ${o.name} ${op.kind === 'hit' && tp ? `have given a contract on ${nm(tp)}` : v ? `are moving on ${v.name}` : 'are moving against your people'}. Now you know, and they do not know you know.` });
      }
    }
    // found out
    const risk = 0.012 + (has(p, 'drinker') ? 0.008 : 0) + Math.max(0, 10 - skill(p, 'discretion')) * 0.0012 + (o.heat ?? 0) / 4000;
    if (!rng.chance(risk)) continue;
    w.metrics.turnedBurned++;
    p.turned = undefined;
    if (t.outfit !== null) (o.grudges ??= {})[t.outfit] = (o.grudges[t.outfit] ?? 0) + 25;
    remember(w, o.boss ?? p.id, by.id, { kind: 'wound', act: 'tried_to_turn', w: 30, victim: p.id });
    const killer = members(w, o).filter((m) => m.id !== p.id && (m.rank === 'soldier' || m.rank === 'capo') && !isInside(w, m)).sort((a, b) => skill(b, 'nerve') - skill(a, 'nerve'))[0];
    const killed = !!killer && rng.chance(0.75);
    if (killed) murder(c, killer!, p, { reason: 'he was working for another outfit' });
    if (mine) raise(c, 'notice', { title: `${p.first} ${p.last} was found out`, text: `${fmtMonth(w.day)}. ${killed ? `${nm(p)} was found in the trunk of a car at the long-term lot by the airfield, with a canary in ${his(p)} mouth.` : `${nm(p)} ran in the middle of the night and has not been seen since.`} ${capFirst(o.name)} know who ${he(p)} was talking to.` });
  }
}
import { fmtMonth } from './calendar';
const capFirst = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
