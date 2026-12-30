// Whose work it was. The crews of one outfit live off the same streets, so sooner or later one capo's men do a job that another
// capo had put his hat on. `w.poached` keeps the count for each pair of capos: who took, who lost, how sore the loser is. The more
// crews an outfit has the more often it happens, a boss who rules well puts a stop to it, and one who cannot leaves a capo with a
// grievance, which schism.ts reads. The player's board is part of it: a job there can have another crew asking after it
// (`Job.eye`), and one can be another capo's by rights (`Job.meant`). The letters are in poachletters.ts.
// The only memories written here are slights and small ones, so none of this feeds the murder numbers. Keep it that way.
import { anew } from './again';
import { YEAR } from './calendar';
import { bump, leadOf } from './crews';
import { members } from './outfits';
import { he, nm } from './text';
import type { Job, Outfit, Person, Poaching, World } from './types';
import { chron, has, isAlive, isInside, loyalty, P, remember, skill, type Ctx } from './world';

const me = (w: World) => w.people[w.player.charId];
const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));

/** Bound at startup (see poachletters.ts), so this file does not have to import the letters. */
export const poachHooks: { raise?: (c: Ctx, kind: string, ctx: Record<string, string | number>) => void } = {};

/** What one lost job adds to a man's soreness, out of 100, and where it starts to matter. */
const ONE = 13;
export const TALKED = 15, SORE = 28, BITTER = 50;
export const soreWord = (n: number): string => (n < SORE ? 'grumbling' : n < BITTER ? 'sore' : 'bitter');

export const pairOf = (w: World, taker: number, from: number): Poaching | undefined => (w.poached ?? []).find((x) => x.taker === taker && x.from === from);
/** How sore `from` is about the work `taker` has had off him, 0 to 100. */
export const soreAt = (w: World, from: number, taker: number): number => pairOf(w, taker, from)?.sore ?? 0;
/** The jobs that went that way in the last two years. */
export const takenLately = (w: World, x: Poaching): number => x.days.filter((d) => w.day - d < 2 * YEAR).length;
/** The capo who has cost a man the most work, when he minds. */
export function worstFor(w: World, from: number): Poaching | undefined {
  let best: Poaching | undefined;
  for (const x of w.poached ?? []) if (x.from === from && x.sore >= SORE && (!best || x.sore > best.sore)) best = x;
  return best;
}

const capos = (w: World, o: Outfit) => members(w, o).filter((k) => k.rank === 'capo' && isAlive(k) && !isInside(w, k));
/** The other crews of the player's outfit that could want what he wants. None for a boss: it is all his. */
export function otherCrews(w: World, p: Person): Person[] {
  const lead = leadOf(p), o = p.outfitId !== null ? w.outfits[p.outfitId] : undefined;
  return o && lead !== undefined && lead !== o.boss ? capos(w, o).filter((k) => k.id !== lead && k.id !== p.id) : [];
}

const REACH: Record<string, number> = { greedy: 1.5, climber: 1.5, ambitious: 1.4, crooked: 1.3, ruthless: 1.2, proud: 1.1, honest: 0.5, humble: 0.5, oldschool: 0.7, patient: 0.8, generous: 0.7 };
/** How ready a capo is to help himself to another man's work. */
const grabby = (k: Person): number => k.traits.reduce((n, t) => n * (REACH[t] ?? 1), 1);

/** One crew did another crew's work. `by` is the man who did it, when that is worth remembering by itself. */
export function took(c: Ctx, o: Outfit, taker: Person, from: Person, by?: Person): Poaching {
  const { w } = c;
  let x = pairOf(w, taker.id, from.id);
  if (!x) (w.poached ??= []).push(x = { outfit: o.id, taker: taker.id, from: from.id, sore: 0, days: [] });
  x.outfit = o.id;
  x.sore = clamp(x.sore + ONE * (has(from, 'proud') ? 1.3 : has(from, 'humble') ? 0.6 : 1), 0, 100);
  x.days = [...x.days.filter((d) => w.day - d < 2 * YEAR), w.day].slice(-12);
  w.metrics.poached = (w.metrics.poached ?? 0) + 1;
  remember(w, from.id, taker.id, { kind: 'slight', act: 'took_our_work', w: 4, stack: YEAR });
  if (by && by.id !== taker.id) remember(w, from.id, by.id, { kind: 'slight', act: 'took_our_work', w: 5, stack: YEAR });
  if (by && by.id === w.player.charId) x.mine = (x.mine ?? 0) + 1;
  return x;
}

/** The matter is closed, for a while: what is left of it, and how long the taker keeps his hands off. */
export function settle(w: World, x: Poaching, keep: number, quiet: number) {
  x.sore *= keep; x.quiet = w.day + quiet; x.mine = undefined;
}

// ---------------------------------------------------------------- everybody else's

/** After another man's job in the city: now and then it was work a capo of the same outfit had his eye on. */
export function maybeTook(c: Ctx, job: Job, o: Outfit) {
  const { w, rng } = c;
  const lead = P(w, job.by) ?? P(w, leadOf(w.people[job.leader]));
  if (!lead || lead.rank !== 'capo' || lead.outfitId !== o.id) return;
  const ks = capos(w, o);
  if (ks.length < 2) return;
  const wronged = worstFor(w, lead.id);   // a man who has lost work helps himself to some
  if (!rng.chance(clamp((ks.length - 1) * 0.06, 0, 0.42) * grabby(lead) * (wronged ? 1.4 : 1))) return;
  const pl = me(w), board = !w.player.auto && isAlive(pl) ? leadOf(pl) : undefined;   // the player's own crew loses work off his board, where he can see it go
  const pool = ks.filter((k) => k.id !== lead.id && k.id !== board && k.id !== pl?.id && (pairOf(w, lead.id, k.id)?.quiet ?? 0) <= w.day);
  const from = rng.weighted(pool, (k) => (k.hood === job.hood ? 3 : 1) * (1 + soreAt(w, k.id, lead.id) / 20) * (1 + soreAt(w, lead.id, k.id) / 20) * (loyalty(w, lead.id, k.id) > 45 ? 0.4 : 1));
  if (from) took(c, o, lead, from);
}

/** How likely a boss is to make a ruling stick: his presence, his name, and what the two of them think of him. */
export function rulingOdds(w: World, boss: Person, x: Poaching): number {
  return clamp(0.18 + skill(boss, 'presence') * 0.025 + boss.standing / 400 + (loyalty(w, x.taker, boss.id) + loyalty(w, x.from, boss.id)) / 500 - x.sore / 400, 0.1, 0.9);
}

/** Monthly: soreness wears off, bosses rule on the worst of it, and the player hears about his own. */
export function poachMonthly(c: Ctx) {
  const { w, rng } = c;
  if (!w.poached?.length) return;
  const pl = me(w);
  const leads = (id: number, o: number) => { const k = P(w, id); return isAlive(k) && k.outfitId === o && leadOf(k) === k.id ? k : undefined; };
  w.poached = w.poached.filter((x) => leads(x.taker, x.outfit) && leads(x.from, x.outfit) && (x.sore >= 2 || (x.quiet ?? 0) > w.day));
  const mine = isAlive(pl) && !isInside(w, pl) ? pl : undefined;
  const lead = mine && leadOf(mine);
  let asked = false;
  for (const x of [...w.poached].sort((a, b) => b.sore - a.sore)) {
    x.sore = Math.max(0, x.sore * 0.97 - 0.3);
    const o = w.outfits[x.outfit], boss = P(w, o?.boss);
    if (!o || !isAlive(boss) || x.sore < SORE) continue;
    if (boss.id === mine?.id) {
      if (!asked && (x.ruled ?? -1e9) < w.day - 300 && (w.player.cool?.work_rule ?? 0) <= w.day && !w.pending.some((d) => d.kind === 'work_rule')) {
        asked = true; x.ruled = w.day; (w.player.cool ??= {}).work_rule = w.day + 100;
        poachHooks.raise?.(c, 'work_rule', { taker: x.taker, from: x.from });
      }
      continue;
    }
    // the player has been at another crew's work, and its capo has come to say so
    if (mine && x.taker === lead && (x.mine ?? 0) >= 2 && (w.player.cool?.work_mine ?? 0) <= w.day && !w.pending.some((d) => d.kind === 'work_mine')) {
      (w.player.cool ??= {}).work_mine = w.day + 240;
      poachHooks.raise?.(c, 'work_mine', { from: x.from, taker: x.taker });
      continue;
    }
    // what the player's own crew has lost is the player's to bring up
    if (mine && !w.player.auto && x.from === lead) continue;
    if (x.sore < 36 || isInside(w, boss) || (x.ruled ?? -1e9) > w.day - 200 || !rng.chance(0.3)) continue;
    x.ruled = w.day;
    if (rng.chance(rulingOdds(w, boss, x))) { settle(w, x, 0.3, YEAR); w.metrics.workRuled = (w.metrics.workRuled ?? 0) + 1; continue; }
    // he said something, and nothing changed
    remember(w, x.from, boss.id, { kind: 'slight', act: 'let_it_ride', w: 7 });
    if (mine && mine.outfitId === o.id) chron(w, { kind: 'crew', text: `${nm(w.people[x.from])} went to ${nm(boss)} about the work ${nm(w.people[x.taker])}'s crew keeps taking. ${nm(boss)} said ${he(boss)} would look into it, and asked if there was any more of the veal.`, people: [x.from, x.taker, boss.id], houses: [], weight: 1, public: false });
  }
}

// ---------------------------------------------------------------- the player's board

/** A new job on the board may have another crew asking after it. They will have it by a certain day if he has not moved. */
export function eyeJob(c: Ctx, job: Job, p: Person) {
  const { w, rng } = c;
  const ks = otherCrews(w, p).filter((k) => (pairOf(w, k.id, leadOf(p)!)?.quiet ?? 0) <= w.day);
  if (!ks.length || !rng.chance(clamp(0.12 + ks.length * 0.05, 0, 0.35))) return;
  const k = rng.weighted(ks, (x) => grabby(x) * (x.hood === job.hood ? 2 : 1) * (1 + soreAt(w, x.id, leadOf(p)!) / 25));
  if (k) job.eye = { by: k.id, day: w.day + rng.int(10, 24) };
}

/** Whose work a man might be shown that is not his: a capo of another crew, sooner one who has been taking his. */
export function whoseWork(c: Ctx, p: Person): Person | undefined {
  const { w, rng } = c;
  const lead = leadOf(p);
  const ks = otherCrews(w, p).filter((k) => !p.friends?.includes(k.id) && (pairOf(w, lead!, k.id)?.quiet ?? 0) <= w.day);
  return rng.weighted(ks, (k) => 1 + soreAt(w, lead!, k.id) / 12);
}

/** The player has taken a job on, or sent a man: nobody else can have it now, and if it was another capo's he will hear. */
export function tookOn(c: Ctx, job: Job): string {
  const { w } = c;
  job.eye = undefined;
  const from = P(w, job.meant), p = me(w), o = p && p.outfitId !== null ? w.outfits[p.outfitId] : undefined;
  if (!from || !isAlive(from) || !o || from.outfitId !== o.id || leadOf(p) === undefined || leadOf(p) === from.id) return '';
  took(c, o, w.people[leadOf(p)!], from, p);
  return ` It was ${nm(from)}'s work, and by Friday ${he(from)} will know who has it.`;
}

/** Daily: the crews that were asking after the player's work stop asking and take it. */
export function eyesDaily(c: Ctx) {
  const { w } = c;
  const p = me(w);
  if (!isAlive(p)) return;
  for (const job of w.jobs ?? []) {
    if (!job.eye || job.done || job.started !== undefined || job.leader !== p.id || job.eye.day > w.day || job.expires <= w.day) continue;
    const k = P(w, job.eye.by), lead = P(w, leadOf(p)), o = p.outfitId !== null ? w.outfits[p.outfitId] : undefined;
    job.eye = undefined;
    // he is dead, or inside, or somebody else's: nobody comes for it after all
    if (!k || !isAlive(k) || isInside(w, k) || !lead || !o || k.outfitId !== o.id || k.id === lead.id) continue;
    job.done = true; job.result = 'lapsed';
    k.scores = (k.scores ?? 0) + 1;
    if (w.player.auto || isInside(w, p)) continue;
    const x = took(c, o, k, lead);
    if (p.id !== lead.id) remember(w, p.id, k.id, { kind: 'slight', act: 'took_our_work', w: 4, stack: YEAR });
    bump(w, lead.id, -2);
    // a letter once in a season, and not twice in a year about the same capo. The rest of it he reads in the paper
    if ((x.told === undefined || w.day - x.told > 300) && (w.player.cool?.work_taken ?? 0) <= w.day) { x.told = w.day; (w.player.cool ??= {}).work_taken = w.day + 100; poachHooks.raise?.(c, 'work_taken', { taker: k.id, job: job.def, hood: job.hood }); }
    else { const at = w.hoods[job.hood]?.name ?? 'the neighbourhood', n = takenLately(w, x); chron(w, { kind: 'crew', text: [`${nm(k)}'s crew did the job in ${at} that was on your table. That's ${n} in two years.`, `The job in ${at} that you'd been thinking about is done. ${nm(k)}'s crew didn't think about it. ${n === 1 ? 'It\'s the first that they\'ve had off you' : `They've had ${n} off you`}, in two years.`, `${nm(k)}'s people were in ${at} before you were, and it was your job. They've done that ${n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`} in two years.`][anew(c, 'eyed', [0, 1, 2])], people: [k.id, p.id], houses: [], weight: 1, public: false }); }
  }
}
