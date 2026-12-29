// The work. Jobs come down from the capo, in as tips from people who owe you, or out of your own head. Who leads,
// who comes along, where it happens and how you go about it decide the odds, the take and the story afterwards.
import { aimCats, bump, coolBy, crewOdds, crewState, isOwn, knownFor as crewName, leadOf, noteWork, PIECE, pieceTo, sawHim, tightOf, towardAim } from './crews';
import { rateOf } from './gripes';
import { eyeJob, eyesDaily, maybeTook, tookOn, whoseWork } from './poach';
import { applyMark, helpAt, troubled } from './ground';
import { outNow, sendOut } from './out';
import { noteJob } from './knows';
import { muddleLine, relay, SERIOUS, whoMuddled } from './hands';
import { frozenOut } from './feared';
import { leansOf, moodBust, moodOdds, moodFrom, moodOf, MOOD_NOTE } from './mood';
import { favoursOwedTo } from './favours';
import { YEAR, dateOf, liveIn, yearOf } from './calendar';
import { ANY_BEATS, BEATS, GOODS, JOB, JOBS, PAPERS, payScale, ROLE_LABEL, WRONG_GOODS, type BeatDef, type BeatFx, type BeatOpt, type JobApproach, type JobDef, type Role, type Twist } from './data/jobs';
import { TALES } from './data/tales';
import { TRAIT_BEATS } from './data/beattraits';
import { TRAITS } from './data/traits';
import { LEVEL_BEAT, LEVEL_ODDS, LEVEL_ODDS_OTHERS } from './data/trades';
import { aRole, learnFromJob, levelAt, partsOf, specialities, tradesOf, type Part } from './trades';
import { SKILLS, type DecisionFacts, type Job, type Outfit, type Person, type SkillKey, type Venue, type World } from './types';
import { age, chron, closeKin, ensureIndex, feel, has, isAlive, isInside, isLawman, loyalty, nid, P, remember, siblings, skill, type Ctx } from './world';
import { allowance, windfall, worth } from './standing';
import { fundCovers, kitAfterJob, kitEffect, onWeekly, owns } from './kit';
import { CAUTION, MAX_CAUTIONS, stack, type Caution } from './data/cautions';
import { members, rankValue } from './outfits';
import { ext, rules } from './ext';
import { agree, nm, first, he, him, his, He, numberWord, Cap } from './text';
import { jobDeathLine, jobPlace, type Scene } from './deaths';

const me = (w: World) => w.people[w.player.charId];
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** Lower-case the first letter only, so Harrow Field and Rum Row keep their capitals. */
const low = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
/** A street in the neighbourhood, for stories that need one. */
export function streetOf(w: World, hood: number): string {
  const vs = w.venues.filter((v) => v.hood === hood && v.street);
  return vs.length ? vs[hood % vs.length].street : 'the avenue';
}

/** What the job is called once it has happened: the payroll, the fur loft, the whisky run. */
export const JOB_NOUN: Record<string, string> = {
  payroll: 'the payroll', bank: 'the bank job', armored: 'the armoured car', jeweller: 'the jeweller', loft: 'the fur loft', airfield: 'the night freight',
  bonds: 'the bonds', truck: 'the truck', cars: 'the cars', warehouse: 'the warehouse', stamps: 'the ration stamps', pilfer: 'the short cargo',
  cards: 'the card game', dice: 'the crap game', afterhours: 'the after-hours spot', book: 'the book on the fight', fight: 'the fix', race: 'the race',
  points: 'the point-shaving', collect: 'the collection', lesson: 'the lesson', strike: 'the strike', union_vote: 'the union vote', evict: 'the building',
  shapeup: 'the shape-up', shotgun: 'the load', torch: 'the fire', bustout: 'the bust-out', queer: 'the twenties', plastic: 'the credit cards',
  stock: 'the stock', fuel: 'the daisy chain', bid: 'the bid', pension: 'the pension loan', gas: 'the coupons', rumrun: 'the whisky run', still: 'the still',
  cigs: 'the cigarettes', guns: 'the guns', package: 'the package', ballots: 'the ballot boxes', inspector: 'the inspector', windows: 'the message',
  body: 'the body', driver: 'the driving',
  war_hit: 'the hit', war_burn: 'the fire', war_hold: 'the corners', war_drive: 'the drive', war_snatch: 'the satchel', war_find: 'the search',
  cd_books: 'the books', cd_witness: 'the witness', cd_tail: 'the tail', cd_story: 'the story', cd_plant: 'the tip', cd_bail: 'the bail money',
};
export const jobNoun = (key: string) => JOB_NOUN[key] ?? JOB[key]?.noun ?? 'the job';

// ---------------------------------------------------------------- the same work, told differently

/** The premise a job is, if it has one. */
export const twistOf = (job: Job): Twist | undefined => job.spin ?? (job.twist ? JOB[job.def]?.twists?.find((t) => t.key === job.twist) : undefined);
/** Is this way in open on this job? One that belongs to a premise is only there with it. */
export const hasWay = (job: Job, a: JobApproach): boolean => !a.twist || a.twist === job.twist || !!job.spin?.ways?.includes(a.twist);
/** What the job is called: the premise's own title if it has one. */
export const labelOf = (job: Job): string => twistOf(job)?.label ?? JOB[job.def]?.label ?? 'the job';
/** The man who keeps the place, if it is a shop with a keeper. */
export function keeperName(w: World, v?: Venue): string { const k = v ? P(w, v.proprietor) : undefined; return k ? nm(k) : 'the owner'; }

// ---------------------------------------------------------------- who a man is, for the work

/** 'A, B and C'. */
const listNames = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);

export { specialities };

export type Archetype = 'tough' | 'brain' | 'suit' | 'charmer' | 'ghost';
/** How a man goes about things, which colours how the story is told. */
export function archetype(p: Person): Archetype {
  if (has(p, 'collegeman')) return 'suit';
  const s = { tough: skill(p, 'nerve') + (has(p, 'hotblooded') || has(p, 'raisedinside') || has(p, 'hardened') ? 3 : 0), brain: skill(p, 'cunning') + (has(p, 'sharp') ? 2 : 0),
    suit: skill(p, 'acumen'), charmer: skill(p, 'presence') + (has(p, 'handsome') ? 2 : 0), ghost: skill(p, 'discretion') + (has(p, 'plain') ? 2 : 0) };
  return (Object.entries(s).sort((a, b) => b[1] - a[1])[0][0]) as Archetype;
}
export const ARCHETYPE_WORD: Record<Archetype, string> = { tough: 'a hard man', brain: 'a schemer', suit: 'a man with a head for paper', charmer: 'a talker', ghost: 'a quiet one' };

const CAT_PREF: Record<Archetype, Partial<Record<JobDef['cat'], number>>> = {
  tough: { heist: 1.6, theft: 1.4, muscle: 1.7, smuggling: 1.2, paper: 0.4, fix: 0.7 },
  brain: { heist: 1.3, theft: 1.3, fix: 1.6, paper: 1.2, hustle: 1.1 },
  suit: { paper: 2.2, fix: 1.5, politics: 1.5, hustle: 1.2, muscle: 0.5, heist: 0.6, theft: 0.6 },
  charmer: { hustle: 1.7, fix: 1.4, politics: 1.3, paper: 1.1, muscle: 0.8 },
  ghost: { smuggling: 1.6, theft: 1.3, family: 1.4, heist: 1.1 },
};

/** How well the job suits the man leading it: his traits and his own skills. Roughly -0.15 to +0.3. */
export function leaderFit(p: Person, def: JobDef, sk?: Record<SkillKey, number>): number {
  let f = 0;
  for (const t of p.traits) f += def.fits[t] ?? 0;
  // sk: his five skills, when the caller is going down the whole list of jobs for the same man
  for (const k in def.lead) f += ((sk ? sk[k as SkillKey] : skill(p, k as SkillKey)) - 10) * 0.012 * (def.lead[k as SkillKey] ?? 0);
  return f;
}

// ---------------------------------------------------------------- where

// the places in a neighbourhood, remembered for the day: a month of other men's jobs asks the same question hundreds of times
let hvWorld: World | undefined, hvDay = -1, hvLen = -1, hvMap = new Map<number, Venue[]>();
// and how good each place is for each kind of work, asked for by every man who goes looking
let fits = new Map<JobDef, number[]>();
function freshPlaces(w: World) {
  if (hvWorld !== w || hvDay !== w.day || hvLen !== w.venues.length) { hvWorld = w; hvDay = w.day; hvLen = w.venues.length; hvMap = new Map(); fits = new Map(); }
}
function hoodVenues(w: World, hood: number): Venue[] {
  freshPlaces(w);
  let list = hvMap.get(hood);
  if (!list) { list = w.venues.filter((v) => v.hood === hood && !(v.closedUntil && v.closedUntil > w.day)); hvMap.set(hood, list); }
  return list;
}

/** Can it happen in this neighbourhood, and how good a place is it for it? 0 means no. */
export function placeFit(w: World, def: JobDef, hood: number, o?: Outfit): number {
  const h = w.hoods[hood];
  if (!h) return 0;
  if (!cityFit(w, def, o)) return 0;
  return hoodFit(w, def, hood, h, yearOf(w.day));
}
/** The part of it that is the same all over the city: the season, an election on, and what the outfit already has. */
function cityFit(w: World, def: JobDef, o?: Outfit): boolean {
  const pl = def.place;
  if (pl.months && !pl.months.includes(Math.floor(((w.day % YEAR) / YEAR) * 12))) return false;
  if (pl.electionYear && !(w.elections ?? []).some((e) => e.winner === -1)) return false;
  if (pl.racket && !(o && w.venues.some((v) => v.owner === o.id && v.racket === pl.racket))) return false;
  if (pl.seat === 'union' && !(o && (w.seats ?? []).some((s) => s.kind === 'union' && s.payroll?.[o.id]))) return false;
  return true;
}
/** The part that belongs to the neighbourhood. */
function hoodFit(w: World, def: JobDef, hood: number, h: World['hoods'][number], yr: number): number {
  const pl = def.place;
  if (pl.docks && !h.docks) return 0;
  if (pl.night && !h.night && !hoodVenues(w, hood).some((v) => v.kind === 'nightclub')) return 0;
  if (pl.wealthMin && h.wealth < pl.wealthMin) return 0;
  if (pl.wealthMax && h.wealth > pl.wealthMax) return 0;
  if (pl.hoods && !pl.hoods.includes(h.name)) return 0;
  if (pl.heritage && !pl.heritage.some((x) => h.heritage.includes(x as never))) return 0;
  if (pl.venues && !hoodVenues(w, hood).some((v) => pl.venues!.includes(v.kind))) return 0;
  let f = 1;
  if (def.cat === 'heist' || def.cat === 'theft') f *= 0.7 + h.wealth * 0.15;
  if (h.name === 'Airfield' && yr < 1939) return 0;
  return f;
}

// ---------------------------------------------------------------- what can be done

export function liveDef(w: World, def: JobDef, o?: Outfit): boolean {
  const yr = yearOf(w.day);
  if (yr < def.from || !liveIn(def.to, yr)) return false;
  if (def.narcotics && !(o && o.narcotics)) return false;
  if (def.war && !(o && hooks.warLive?.(w, o, def))) return false;
  return true;
}

const RANKS = ['none', 'associate', 'soldier', 'capo', 'consigliere', 'underboss', 'boss'];
const rankAt = (p: Person, r: 'soldier' | 'capo') => RANKS.indexOf(p.rank) >= RANKS.indexOf(r);

export function approachOk(w: World, job: Job, a: JobApproach, pl: Person): string | undefined {
  if (!hasWay(job, a)) return 'Not this time.';
  if (a.from && yearOf(w.day) < a.from) return 'Not in these years.';
  if (a.need === 'tip' && job.source !== 'tip' && job.source !== 'crew') return 'Needs somebody on the inside: a tip from someone who owes you.';
  if (a.need === 'debt' && !(w.favours.some((f) => f.status === 'open' && f.creditorHouse === pl.houseId))) return 'Needs someone who owes you.';
  if (a.cost && pl.wealth < a.cost) return `Costs $${a.cost.toLocaleString()} up front.`;
  return undefined;
}

// ---------------------------------------------------------------- the board

export function boardOf(w: World): Job[] {
  const pl = me(w);
  return (w.jobs ?? []).filter((j) => j.started === undefined && !j.done && j.leader === pl?.id && j.expires > w.day);
}
export function runningJobs(w: World, pid?: number): Job[] { return (w.jobs ?? []).filter((j) => j.started !== undefined && !j.done && (pid === undefined || j.leader === pid || j.crew.includes(pid))); }

// ---------------------------------------------------------------- how much a man can carry

/** What a piece of work weighs on a man: an errand is over by the next night, most work takes his week, and the big scores and
 *  the paper schemes keep him a month. */
export function jobLoad(def: JobDef): number {
  const p = paceOf(def.key);
  return (p === 'quick' ? 1 : p === 'week' ? 2 : 3) + ((def.months ?? 0) > 1 ? 1 : 0);
}

const BASE_LOAD: Record<string, number> = { none: 2, associate: 3, soldier: 4, capo: 5, consigliere: 5, underboss: 6, boss: 7 };

/** How much he can carry at once, in the units above: his place in the outfit, what he is made of, and the men who run with him
 *  and take a share of it off his hands. A street hoodlum with the hands for it can keep five errands going, or give a month
 *  to one big job; a made man can carry more of both. */
export function jobCapacity(w: World, p: Person): number {
  const own = rules.carry(w, p);
  if (own !== undefined) return own;
  const avg = SKILLS.reduce((n, k) => n + skill(p, k), 0) / SKILLS.length;
  const made = Math.max(-1, Math.min(4, Math.round((avg - 6) / 2)));
  const help = p.id === w.player.charId ? Math.min(2, Math.floor((w.player.guys ?? []).length / 3)) : 0;
  return Math.max(2, (BASE_LOAD[p.rank] ?? 2) + made + help);
}

/** What he is carrying now: the jobs he leads that are under way. */
export function loadOf(w: World, p: Person): number {
  return runningJobs(w, p.id).filter((j) => j.leader === p.id).reduce((n, j) => n + jobLoad(JOB[j.def]), 0);
}

export function pickVictim(c: Ctx, hood: number, kind: JobDef['victim']): Person | undefined {
  const { w, rng } = c;
  const idx = ensureIndex(w);
  const pool: Person[] = [];
  for (const id of idx.alive) {
    const p = w.people[id];
    if (p.hood !== hood || p.outfitId !== null || p.rank !== 'none' || p.id === w.player.charId) continue;
    const a = age(w, p);
    if (kind === 'boxer' ? (p.sex !== 'm' || a < 19 || a > 32) : (a < 22 || a > 64)) continue;
    pool.push(p);
    if (pool.length > 60) break;
  }
  const v = pool.length ? rng.pick(pool) : undefined;
  if (v && v.tier !== 'full') { v.tier = 'full'; idx.full.add(v.id); }
  return v;
}

/** Which premise of this kind turns up now and here: one that fits the year, the month and the neighbourhood, and that he has not just seen. */
function pickTwist(w: World, rng: Ctx['rng'], def: JobDef, hood: number, seen?: string[]): Twist | undefined {
  const list = def.twists;
  const h = w.hoods[hood];
  if (!list?.length || !h) return undefined;
  const yr = yearOf(w.day), m = dateOf(w.day).m, near = hoodVenues(w, hood);
  const fits = list.filter((t) =>
    (t.from === undefined || yr >= t.from) && (t.to === undefined || liveIn(t.to, yr)) && (!t.months || t.months.includes(m))
    && (t.wealthMin === undefined || h.wealth >= t.wealthMin) && (t.wealthMax === undefined || h.wealth <= t.wealthMax)
    && (!t.docks || h.docks) && (!t.night || h.night || near.some((v) => v.kind === 'nightclub'))
    && (!t.venues || near.some((v) => t.venues!.includes(v.kind))));
  if (!fits.length) return undefined;
  // never one of the last dozen the board showed him, unless there is no other
  const lately = new Set((seen ?? []).slice(-rules.boardMemory.premises));
  const fresh = fits.filter((t) => !lately.has(`${def.key}:${t.key}`));
  return rng.weighted(fresh.length ? fresh : fits, (t) => t.wt ?? 1);
}

/** What the board has shown him, kept so that it does not show it again. */
function noteSeen(w: World, job: Job) {
  if (job.leader !== w.player.charId) return;
  const list = (w.player.boardSeen ??= []);
  list.push(`${job.def}:${job.twist ?? ''}`);
  if (list.length > rules.boardMemory.keep) list.splice(0, list.length - rules.boardMemory.keep);
}

export function makeJob(c: Ctx, def: JobDef, leader: Person, hood: number, source: Job['source'], giver?: number, npc = false, plain = false, told?: Twist): Job {
  const { w, rng } = c;
  const o = leader.outfitId !== null ? w.outfits[leader.outfitId] : undefined;
  // the premise only matters to the man whose board it is on: other men's jobs are not told
  const usual = leader.id === w.player.charId && !npc && !plain ? () => pickTwist(w, rng, def, hood, w.player.boardSeen) : undefined;
  const tw = usual && (rules.premise(c, def, hood, usual, told) ?? told ?? usual());
  const kinds = tw?.venues ?? def.place.venues;
  const vs = kinds ? hoodVenues(w, hood).filter((v) => kinds.includes(v.kind)) : hoodVenues(w, hood);
  let venue: Venue | undefined = vs.length ? rng.pick(vs) : undefined;
  if (def.victim === 'rival') {
    const rivals = w.venues.filter((v) => v.owner !== undefined && v.owner !== o?.id && (o ? o.turf.includes(v.hood) || v.hood === hood : true));
    venue = rivals.length ? rng.pick(rivals) : venue;
  }
  if (def.victim === 'shop') {
    const shops = vs.filter((v) => v.owner === undefined || v.owner === o?.id);
    venue = shops.length ? rng.pick(shops) : venue;
  }
  // another man's job is not worth waking a stranger for: nobody is made a full person to be somebody else's victim
  const victim = !npc && (def.victim === 'civilian' || def.victim === 'boxer') ? pickVictim(c, venue?.hood ?? hood, def.victim) : undefined;
  const job: Job = {
    id: nid(w), def: def.key, leader: leader.id, crew: [], outfit: o?.id ?? null, hood: venue?.hood ?? hood, venue: venue?.id, target: victim?.id,
    source, giver, offered: w.day, expires: w.day + rng.int(40, 75), player: leader.id === w.player.charId,
  };
  if (tw) { job.twist = tw.key; if (!def.twists?.includes(tw)) job.spin = tw; }
  (w.jobs ??= []).push(job);
  if (def.war) { hooks.warTarget?.(c, job, def, leader); job.expires = w.day + rng.int(25, 45); }
  if (job.player) ext.jobMade(c, job);
  return job;
}

/** Reach: how near each neighbourhood of the city is to a man, from 1 (his own corner and his outfit's ground) down to the far
 *  side of the river. Work comes up anywhere in the city, thickest where he lives; the further he goes the less of it he is
 *  offered, and the higher his place the further he is known. */
export type Reach = Map<number, number>;
export function reachOf(w: World, p: Person): Reach {
  const o = p.outfitId !== null ? w.outfits[p.outfitId] : undefined;
  const own = new Set<number>([p.hood, ...(o ? o.turf : [])]);
  const home = [...own].map((h) => w.hoods[h]).filter(Boolean);
  const boroughs = new Set(home.map((h) => h.borough));
  const far = 0.05 + rankValue(p.rank) * 0.02;
  const out: Reach = new Map();
  for (const h of w.hoods) {
    if (own.has(h.id)) { out.set(h.id, 1); continue; }
    let d = Infinity;
    for (const x of home) d = Math.min(d, Math.hypot(x.x - h.x, x.y - h.y));
    out.set(h.id, rules.reach(w, p, h.id, d <= 90 ? 0.35 : boroughs.has(h.borough) ? 0.15 : far));
  }
  return out;
}

/** Who holds a neighbourhood other than the man's own outfit: the one with the most places in it. */
export function groundOf(w: World, hood: number, mine?: number | null): Outfit | undefined {
  let best: Outfit | undefined, bn = 0;
  for (const o of Object.values(w.outfits)) {
    if (o.dissolved || o.id === mine || !o.turf.includes(hood)) continue;
    let n = 0;
    for (const v of w.venues) if (v.owner === o.id && v.hood === hood) n++;
    if (n > bn) { bn = n; best = o; }
  }
  return best;
}

/** A number between 0 and 1 that is the same all month for the same kind of work in the same place, and different next month. */
function jit(key: string, hood: number, month: number): number {
  let h = 2166136261 ^ (hood * 7919) ^ (month * 104729);
  for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619);
  return ((h >>> 0) % 1000) / 1000;
}

/** The jobs a man like this would be offered, or think of, around here. `hoods` is a list of his own ground (every place equal)
 *  or his reach over the whole city. With `spread`, the place each kind is set in drifts from month to month rather than
 *  always being the single best one. */
function weightedDefs(w: World, p: Person, hoods: number[] | Reach, o?: Outfit, left?: (def: JobDef) => boolean, spread = false): { def: JobDef; hood: number; wt: number }[] {
  const arch = archetype(p);
  const sk = { nerve: skill(p, 'nerve'), cunning: skill(p, 'cunning'), acumen: skill(p, 'acumen'), presence: skill(p, 'presence'), discretion: skill(p, 'discretion') };
  const out: { def: JobDef; hood: number; wt: number }[] = [];
  // his own ground first and the rest of the city after, so that the search can stop when nothing further out could beat what it has
  const reach: [number, number][] = Array.isArray(hoods) ? hoods.map((h) => [h, 1]) : [...hoods].sort((a, b) => b[1] - a[1]);
  freshPlaces(w);
  const month = Math.floor(w.day / 30), yr = yearOf(w.day);
  for (const def of JOBS) {
    if (left && !left(def)) continue;
    if (!liveDef(w, def, o)) continue;
    if (def.rank && !rankAt(p, def.rank)) continue;
    if (def.key === 'driver' && !(o && P(w, o.boss) && o.boss !== p.id && (p.rank === 'associate' || p.rank === 'soldier'))) continue;
    if ((def.key === 'body' || def.key === 'windows') && !o) continue;
    // a message to a rival's place is for when somebody is selling on your corner or the families are at odds, and never a routine
    if (def.key === 'windows' && o) {
      const friction = w.wars.some((x) => !x.ended && (x.a === o.id || x.b === o.id)) || o.goal?.kind === 'expand' || o.goal?.kind === 'avenge';
      const lately = (w.jobs ?? []).some((j) => j.def === 'windows' && j.leader === p.id && w.day - j.offered < 150);
      if (!friction || lately) continue;
    }
    if (!cityFit(w, def, o)) continue;   // asked once a job, not once a neighbourhood
    let best = 0, bh = reach[0]?.[0] ?? 0, bs = 0;
    let known = fits.get(def); if (!known) fits.set(def, (known = []));
    for (const [h, r] of reach) {
      // no place is worth more than 1.45 of a neighbourhood (a rich one, for a heist), and the month's drift can add two fifths
      if (r * 1.5 <= best && r * 1.5 * (spread ? 1.4 : 1) <= bs) break;
      const f = (known[h] ??= w.hoods[h] ? hoodFit(w, def, h, w.hoods[h], yr) : 0) * r;
      if (f <= 0) continue;
      if (f > best) best = f;
      // the place is the best one, or with `spread` a good one this month: his own ground first, the rest of the city when it has what the work needs
      const s = spread ? f * (0.6 + 0.8 * jit(def.key, h, month)) : f;
      if (s > bs) { bs = s; bh = h; }
    }
    if (best <= 0) continue;
    const wt = best * Math.max(0.15, 1 + leaderFit(p, def, sk) * 4) * (CAT_PREF[arch][def.cat] ?? 1);
    out.push({ def, hood: bh, wt });
  }
  return out;
}

/** His own ground and what lies close to it. */
function playerHoods(w: World, p: Person): number[] {
  return [...reachOf(w, p)].filter(([, r]) => r >= 0.35).map(([h]) => h);
}

/** Where a piece of work is set once the kind is chosen: anywhere in his reach that suits it, and near whoever brought it
 *  (a tip from a man who owes him is a job close to where that man lives; a capo's is on ground the capo knows). */
function sampleHood(c: Ctx, def: JobDef, o: Outfit | undefined, reach: Reach, giver?: Person): number | undefined {
  const { w, rng } = c;
  const gOutfit = giver && giver.outfitId !== null ? w.outfits[giver.outfitId] : undefined;
  const cands: { h: number; wt: number }[] = [];
  for (const [h, r] of reach) {
    const f = placeFit(w, def, h, o);
    if (f <= 0) continue;
    let wt = f * r;
    if (giver) {
      if (giver.hood === h) wt *= 4;
      else if (gOutfit && gOutfit.turf.includes(h)) wt *= 1.5;
    }
    cands.push({ h, wt });
  }
  return cands.length ? rng.weighted(cands, (x) => x.wt)?.h : undefined;
}

/** Monthly: new work comes onto the player's board. */
export function offerJobsMonthly(c: Ctx) {
  const { w, rng } = c;
  if (w.player.auto) return;
  const p = me(w);
  if (!p || !isAlive(p) || isInside(w, p) || age(w, p) < 16) return;
  // offers that were left to rot lapse, and the man who offered notices
  for (const j of w.jobs ?? []) if (j.started === undefined && !j.done && j.expires <= w.day) {
    j.done = true; j.result = 'lapsed';
    if (j.leader === p.id) ext.jobLapsed(c, j);
    if (j.leader === p.id && j.giver !== undefined && (j.source === 'capo' || j.source === 'crew') && isAlive(P(w, j.giver))) remember(w, j.giver, p.id, { kind: 'slight', act: 'let_job_go', w: j.source === 'capo' ? 6 : 3 });
  }
  w.jobs = (w.jobs ?? []).filter((j) => !j.done || (j.result !== 'lapsed' && w.day - (j.due ?? j.offered) < 2 * YEAR));
  if (w.jobs.length > 160) w.jobs = w.jobs.filter((j) => !j.done || j.player).slice(-160);
  const board = boardOf(w);
  if (board.length >= rules.boardMost) return;
  if (frozenOut(w, p) && rng.chance(0.65)) return;   // a consigliere has said a word, and nobody has anything for him
  const o = p.outfitId !== null ? w.outfits[p.outfitId] : undefined;
  const reach = reachOf(w, p);
  let pool = weightedDefs(w, p, reach, o).filter((x) => !board.some((j) => j.def === x.def.key));
  if (!pool.length) return;
  // a man who has just been shown a kind of work is not shown it again: not one of the last eight
  const lastKinds = new Set((w.player.boardSeen ?? []).slice(-rules.boardMemory.kinds).map((x) => x.split(':')[0]));
  const rested = pool.filter((x) => !lastKinds.has(x.def.key));
  if (rested.length >= 6) pool = rested;
  const capo = P(w, p.capo) ?? (o && o.boss !== p.id ? P(w, o.boss) : undefined);
  // a telephone in the hall: men who used to have to find him can ring, about one more offer every other month
  const ring = owns(w, 'telephone') && rng.chance(0.5) ? 1 : 0;
  const want = Math.min(rules.boardMost + 1 - board.length, (board.length < 2 ? 2 : 1) + ring);
  // the board leans toward a place in trouble, the season's aim, and the work the crew has a name for
  const sore = troubled(w), aims = aimCats(w, leadOf(p)), name = crewName(w, leadOf(p));
  const lean = (def: JobDef, source: Job['source']) => (helpAt(w, def, sore) ? 1.7 : 1) * (source === 'capo' && aims.includes(def.cat) ? 1.6 : 1) * (name === def.cat ? 1.35 : 1);
  for (let i = 0; i < want; i++) {
    const roll = rng.next();
    const tipster = tipsterFor(w, p);
    let source: Job['source'] = 'own', giver: number | undefined;
    if (capo && isAlive(capo) && roll < 0.5) { source = 'capo'; giver = capo.id; }
    else if (tipster && roll < 0.75) { source = 'tip'; giver = tipster.id; }
    else {
      const mate = Object.entries(w.player.set ?? {}).filter(([id, n]) => n >= 2 && isAlive(P(w, Number(id)))).map(([id]) => w.people[Number(id)]);
      if (mate.length && roll < 0.9) { source = 'crew'; giver = rng.pick(mate).id; }
    }
    // and a lean away from one sort of work over and over: each of the last six of its sort weighs it down
    const sorts: Record<string, number> = {};
    for (const k of (w.player.boardSeen ?? []).slice(-6)) { const cat = JOB[k.split(':')[0]]?.cat; if (cat) sorts[cat] = (sorts[cat] ?? 0) + 1; }
    const pick = rng.weighted(pool, (x) => lean(x.def, source) * x.wt / (1 + 0.35 * (sorts[x.def.cat] ?? 0)) * (source === 'capo' && (x.def.cat === 'family' || x.def.cat === 'muscle') ? 1.5 : 1) * (source === 'tip' && x.def.approaches.some((a) => a.need === 'tip') ? 2 : 1) * (x.def.war ? (source === 'capo' ? 4 : 1.5) : 1));
    if (!pick) break;
    const hood = sampleHood(c, pick.def, o, reach, giver !== undefined ? P(w, giver) : undefined) ?? pick.hood;
    const made = makeJob(c, pick.def, p, hood, source, giver);
    // when one of his places is in trouble, the work that would help it is found there
    const at = pick.def.war ? undefined : helpAt(w, pick.def, sore);
    const kinds = twistOf(made)?.venues;
    if (at && (!kinds || kinds.includes(at.kind)) && rng.chance(0.7)) { made.venue = at.id; made.hood = at.hood; }
    noteSeen(w, made);
    if (!pick.def.war && pick.def.cat !== 'family' && source !== 'crew') eyeJob(c, made, p);
    pool.splice(pool.indexOf(pick), 1);
  }
  if (rng.chance(0.14)) { const k = whoseWork(c, p); if (k) meantJob(c, k); }
}

/** A piece of work that is another capo's by rights, where the player can see it. It is on top of what he would have been offered. */
export function meantJob(c: Ctx, k: Person): Job | undefined {
  const { w, rng } = c;
  const p = me(w);
  const board = boardOf(w);
  if (!p || isInside(w, p) || board.length >= rules.boardMost + 2 || board.some((j) => j.meant === k.id)) return undefined;
  const o = p.outfitId !== null ? w.outfits[p.outfitId] : undefined;
  const reach = reachOf(w, p);
  const lately = new Set((w.player.boardSeen ?? []).slice(-rules.boardMemory.kinds).map((x) => x.split(':')[0]));
  const pick = rng.weighted(weightedDefs(w, p, reach, o).filter((x) => !x.def.war && x.def.cat !== 'family' && !lately.has(x.def.key) && !board.some((j) => j.def === x.def.key)), (x) => x.wt);
  if (!pick) return undefined;
  const job = makeJob(c, pick.def, p, sampleHood(c, pick.def, o, reach, k) ?? pick.hood, 'own');
  job.meant = k.id;
  job.expires = w.day + rng.int(20, 35);   // he will get round to it himself
  noteSeen(w, job);
  return job;
}

/** The player asked for war work: the capo finds some. */
export function offerWarJob(c: Ctx, kind: 'war' | 'crackdown', only?: string, target?: number): Job | undefined {
  const { w, rng } = c;
  const p = me(w);
  if (!p || !isAlive(p) || isInside(w, p)) return undefined;
  const o = p.outfitId !== null ? w.outfits[p.outfitId] : undefined;
  const board = boardOf(w);
  const pool = weightedDefs(w, p, reachOf(w, p), o).filter((x) => x.def.war === kind && (only ? x.def.key === only : !board.some((j) => j.def === x.def.key)));
  // war does not care what a man is good at: whatever the war has on offer, any of it is as likely as the next
  const pick = rng.pick(pool);
  if (!pick) return undefined;
  const capo = P(w, p.capo) ?? (o && o.boss !== p.id ? P(w, o.boss) : undefined);
  const job = makeJob(c, pick.def, p, pick.hood, capo && isAlive(capo) ? 'capo' : 'own', capo?.id);
  // a particular man: the one the player asked for
  const t = P(w, target);
  if (t && isAlive(t)) { job.target = t.id; job.hood = t.hood; if (t.tier !== 'full') { t.tier = 'full'; ensureIndex(w).full.add(t.id); } }
  noteSeen(w, job);
  return job;
}

/** On a street that respects you, somebody behind a counter will pass on what he hears without owing you a thing. */
function friendlyEar(w: World, p: Person): Person | undefined {
  if (p.outfitId === null) return undefined;
  const warm = [...new Set([p.hood, ...w.outfits[p.outfitId].turf])].filter((h) => moodOf(w, h, p.outfitId).warm >= 0.3);
  if (!warm.length) return undefined;
  const near = [...ensureIndex(w).alive].filter((id) => { const x = w.people[id]; return warm.includes(x.hood) && x.outfitId === null && x.houseId !== p.houseId && age(w, x) >= 25 && age(w, x) < 75 && !isLawman(w, x) && !isInside(w, x); });
  return near.length ? w.people[near[Math.floor(w.day / 30) % near.length]] : undefined;
}

/** Somebody who owes the player's house and lives close enough to hear things. */
function tipsterFor(w: World, p: Person): Person | undefined {
  for (const f of favoursOwedTo(w, p.houseId)) { const d = P(w, f.debtor); if (isAlive(d) && d.outfitId === null && d.id !== p.id) return d; }
  return friendlyEar(w, p);
}

/** Work the player can think up for himself, around here, today. */
export function ownIdeas(w: World): { def: JobDef; hood: number; fit: number; about?: Twist }[] {
  const p = me(w);
  if (!p || !isAlive(p) || isInside(w, p)) return [];
  const o = p.outfitId !== null ? w.outfits[p.outfitId] : undefined;
  const pool = weightedDefs(w, p, reachOf(w, p), o, undefined, true).filter((x) => x.def.cat !== 'family' && x.def.key !== 'union_vote' && x.def.key !== 'ballots');
  // where there are kinds enough, what he thinks of drifts from month to month
  const month = Math.floor(w.day / 30);
  if (rules.boardMemory.drift) for (const x of pool) x.wt *= 0.3 + 1.7 * jit(x.def.key, 97, month);
  return pool.sort((a, b) => b.wt - a.wt).slice(0, 8).map((x) => ({ def: x.def, hood: x.hood, fit: x.wt, about: rules.idea(w, x.def, month) }));
}

export function startOwnIdea(c: Ctx, key: string, hood: number): Job | undefined {
  const p = me(c.w);
  const def = JOB[key];
  if (!p || !def || isInside(c.w, p)) return undefined;
  const ok = ownIdeas(c.w).find((x) => x.def.key === key);
  if (!ok) return undefined;
  const job = makeJob(c, def, p, hood ?? ok.hood, 'own', undefined, false, false, ok.about);
  noteSeen(c.w, job);
  return job;
}

/** From a dossier: a man you trust brings you a piece of work, or you bring one to him. */
export function jobWith(c: Ctx, other: Person): Job | undefined {
  const { w, rng } = c;
  const p = me(w);
  if (!p || isInside(w, p)) return undefined;
  const existing = boardOf(w).find((j) => j.giver === other.id);
  if (existing) return existing;
  if (boardOf(w).length >= rules.boardMost + 3) return undefined;
  const o = p.outfitId !== null ? w.outfits[p.outfitId] : undefined;
  const reach = reachOf(w, p);
  const pool = weightedDefs(w, p, reach, o).filter((x) => x.def.crew[1] >= 1 && x.def.cat !== 'family');
  const pick = rng.weighted(pool, (x) => x.wt * (1 + Math.max(0, roleBest(other, x.def)) * 0.3));
  if (!pick) return undefined;
  const job = makeJob(c, pick.def, p, sampleHood(c, pick.def, o, reach, other) ?? pick.hood, 'crew', other.id);
  noteSeen(w, job);
  return job;
}
function roleBest(p: Person, def: JobDef): number { const sp = specialities(p); return def.roles.filter((r) => sp.includes(r)).length; }

// ---------------------------------------------------------------- the crew

export interface CrewCand { id: number; roles: Role[]; will: number; word: 'yes' | 'maybe' | 'no'; why: string; rel: string; jobs: number }

function relWord(w: World, pl: Person, x: Person): string {
  if (siblings(w, pl).some((s) => s.id === x.id)) return x.sex === 'm' ? 'your brother' : 'your sister';
  if (pl.children.includes(x.id)) return x.sex === 'm' ? 'your son' : 'your daughter';
  if (closeKin(w, pl).some((k) => k.id === x.id)) return 'family';
  if (isOwn(w, x)) return 'with you';
  if (runsWith(w, pl, x)) return 'runs with you';
  if (x.cutout && x.cutout.by === pl.id && !x.cutout.done) return 'one of your deniables';
  if (x.capo === pl.id) return 'your man';
  if (pl.capo !== undefined && x.capo === pl.capo) return 'same crew';
  if (x.outfitId !== null && x.outfitId === pl.outfitId) return x.rank === 'associate' ? 'an associate' : x.rank === 'soldier' ? 'a soldier' : x.rank;
  return 'a friend';
}

/** A man the player has asked to run with him: he comes when called, without going through the capo. */
export const runsWith = (w: World, pl: Person, x: Person) => pl.outfitId !== null && x.outfitId === pl.outfitId && (w.player.guys ?? []).includes(x.id);

export function willCome(w: World, pl: Person, x: Person, def: JobDef, cut: Job['cut'] = 'even'): { will: number; why: string } {
  const f = feel(w, x.id, pl.id);
  let s = loyalty(w, x.id, pl.id) * 0.8 + f.respect * 0.25;
  const why: string[] = [];
  if (isOwn(w, x)) { s += 22; why.push('with you'); }
  else if (runsWith(w, pl, x)) { s += 18; why.push('runs with you'); }
  // a tight crew says yes, and a loose one has something on that night
  if (leadOf(x) !== undefined && leadOf(x) === leadOf(pl)) { const t = tightOf(w, x) - 50; s += t / 5; if (t >= 20) why.push('a tight crew'); else if (t <= -20) why.push('a loose crew'); }
  if (onWeekly(w, x.id)) { s += 10; why.push('on your weekly'); }
  if (pl.friends?.includes(x.id)) { s += 15; why.push('a friend'); }
  if (pl.rivals?.includes(x.id)) { s -= 60; why.push('your rival'); }
  const jobs = w.player.set?.[x.id] ?? 0;
  if (jobs) { s += Math.min(5, jobs) * 6; why.push(`${numberWord(jobs)} ${jobs === 1 ? 'job' : 'jobs'} together`); }
  const kin = closeKin(w, pl).some((k) => k.id === x.id);
  if (kin) { s += 25; why.push('blood'); }
  if (x.cutout && x.cutout.by === pl.id && !x.cutout.done) { s += 40; why.push('owes you'); }
  else if (x.houseId !== pl.houseId && w.favours.some((fv) => fv.status === 'open' && fv.creditorHouse === pl.houseId && fv.debtorHouse === x.houseId)) { s += 15; why.push(`${x.sex === 'f' ? 'her' : 'his'} family owes yours`); }
  const greed = has(x, 'greedy') ? 1.6 : has(x, 'generous') ? 0.5 : 1;
  if (cut === 'big') { s += 12 * greed; why.push('a big end'); }
  if (cut === 'small') { s -= 12 * greed; why.push('a small end'); }
  const nerveGap = skill(x, 'nerve') - 8 - def.danger * 25;
  s += nerveGap;
  if (nerveGap < -4) why.push('scared of it');
  if (RANKS.indexOf(x.rank) > RANKS.indexOf(pl.rank) && !kin) { s -= 12; why.push('outranks you'); }
  if (f.affection < -20) why.push('does not like you');
  if (x.outfitId === null && !x.cutout && !kin) { s -= 15; }
  return { will: Math.round(s), why: why.slice(0, 3).join(', ') };
}

export function crewCandidates(w: World, job: Job, cut: Job['cut'] = 'even'): CrewCand[] {
  const pl = me(w);
  const def = JOB[job.def];
  if (!pl || !def) return [];
  const o = pl.outfitId !== null ? w.outfits[pl.outfitId] : undefined;
  const busy = new Set<number>();
  for (const j of runningJobs(w)) { if (j === job) continue; busy.add(j.leader); for (const id of j.crew) busy.add(id); }
  for (const id of outNow(w, job)) busy.add(id);   // out on a move: a man is in one place at a time
  const pool = new Map<number, Person>();
  const okP = (x: Person | undefined): x is Person => !!x && isAlive(x) && x.id !== pl.id && x.id !== pl.mother && x.id !== pl.spouse && !(closeKin(w, pl).some((k) => k.id === x.id) && !(x.sex === 'm' && x.outfitId !== null && x.outfitId === pl.outfitId)) && !isInside(w, x) && !busy.has(x.id) && !((x.tiedUntil ?? 0) > w.day) && age(w, x) >= 16 && age(w, x) <= 70;
  if (o) {
    const high = pl.rank === 'boss' || pl.rank === 'underboss' || pl.rank === 'consigliere';
    for (const x of members(w, o)) {
      if (!okP(x)) continue;
      if (high ? x.rank === 'soldier' || x.rank === 'associate' || x.rank === 'capo' : x.capo === pl.id || (pl.capo !== undefined && x.capo === pl.capo) || (w.player.set?.[x.id] ?? 0) > 0 || x.id === pl.capo) pool.set(x.id, x);
    }
  }
  for (const k of [...siblings(w, pl), ...pl.children.map((id) => w.people[id]), ...closeKin(w, pl)]) if (okP(k) && k.sex === 'm' && k.outfitId !== null && k.outfitId === pl.outfitId && age(w, k) >= 17 && age(w, k) <= 55) pool.set(k.id, k);
  for (const id of Object.keys(w.player.set ?? {})) { const x = P(w, Number(id)); if (okP(x) && (x.outfitId === null || x.outfitId === pl.outfitId)) pool.set(x.id, x); }
  for (const id of w.player.guys ?? []) { const x = P(w, id); if (okP(x) && runsWith(w, pl, x)) pool.set(x.id, x); }
  for (const id of w.deniables ?? []) { const x = P(w, id); if (okP(x) && x.cutout && x.cutout.by === pl.id && !x.cutout.done && !x.cutout.busy) pool.set(x.id, x); }
  if (job.giver !== undefined) { const g = P(w, job.giver); if (okP(g) && g.id !== pl.capo && (g.outfitId === pl.outfitId || g.outfitId === null)) pool.set(g.id, g); }
  // work handed down comes with the captain's say-so: a man of his who has nothing against the player goes because he was told to
  const from = job.source === 'capo' ? P(w, job.giver) : undefined;
  if (from && from.outfitId !== null) for (const x of members(w, w.outfits[from.outfitId])) if (!pool.has(x.id) && okP(x) && (x.rank === 'associate' || x.rank === 'soldier') && x.capo === from.id) pool.set(x.id, x);
  const out: CrewCand[] = [];
  for (const x of pool.values()) {
    let { will, why } = willCome(w, pl, x, def, cut);
    if (from && x.id !== from.id && x.capo === from.id && !pl.rivals?.includes(x.id) && feel(w, x.id, pl.id).affection > -15) { will += 14; why = [`${first(from)} told ${x.sex === 'f' ? 'her' : 'him'} to`, why].filter(Boolean).join(', '); }
    out.push({ id: x.id, roles: specialities(x), will, word: will >= 15 ? 'yes' : will >= 0 ? 'maybe' : 'no', why, rel: relWord(w, pl, x), jobs: w.player.set?.[x.id] ?? 0 });
  }
  const need = new Set(def.roles);
  return out.sort((a, b) => (b.roles.some((r) => need.has(r)) ? 1 : 0) - (a.roles.some((r) => need.has(r)) ? 1 : 0) || b.will - a.will).slice(0, 16);
}

// ---------------------------------------------------------------- the odds

export interface Odds { p: number; word: string; pay: [number, number]; heat: number; danger: string; notes: string[]; missing: Role[] }

const inflation = (w: World) => 1 + Math.max(0, yearOf(w.day) - 1945) / 60;

// How long a piece of work takes from the day it is planned. Errands are over by the next night, most work is a week of
// getting ready, and the big scores and the paper schemes keep their month. The quick ones pay less for it.
export type Pace = 'quick' | 'week' | 'month';
const PACE: Record<string, Pace> = {
  collect: 'quick', lesson: 'quick', package: 'quick', body: 'quick', war_find: 'quick', cd_witness: 'quick', cd_story: 'quick', cd_bail: 'quick',
  cd_books: 'quick', inspector: 'quick', dice: 'quick', cards: 'quick',
  windows: 'week', truck: 'week', cars: 'week', warehouse: 'week', pilfer: 'week', fight: 'week', race: 'week', shotgun: 'week', war_hit: 'week', war_burn: 'week',
  war_hold: 'week', war_drive: 'week', afterhours: 'week', torch: 'week', queer: 'week', cigs: 'week', guns: 'week', stamps: 'week', gas: 'week',
};
export const paceOf = (key: string): Pace => PACE[key] ?? JOB[key]?.pace ?? 'month';
/** What the load is, when the work is about one thing: the whisky run is about whisky, whatever else the city is moving this year. */
const CARGO: Record<string, string> = { rumrun: 'Scotch', still: 'rye', cigs: 'cigarettes', guns: 'rifles', gas: 'gasoline coupons' };
const cargoOf = (job: Job) => CARGO[job.def] ?? JOB[job.def]?.cargo ?? GOODS[job.id % GOODS.length];
const LEAD: Record<Pace, [number, number]> = { quick: [1, 3], week: [4, 9], month: [8, 26] };
const PACE_PAY: Record<Pace, number> = { quick: 0.6, week: 0.85, month: 1 };
/** In words, for the card and for the letter that says when it happens. */
export const paceWord = (key: string, months = 0): string => {
  if (months > 0) return months > 1 ? `${months + 1} months` : 'a month or two';
  const p = paceOf(key);
  return p === 'quick' ? 'a day or two' : p === 'week' ? 'about a week' : 'a month of getting ready';
};

/** The trades a job wants done this way. */
export const needOf = (def: JobDef, a: JobApproach): Role[] => [...new Set([...def.roles, ...(a.roles ?? [])])];
/** How good the best man for a place is, of the men who are going. */
function bestLevel(r: Role, leader: Person, crew: Person[]): number {
  let xp = tradesOf(leader)[r] ?? 0;
  for (const x of crew) xp = Math.max(xp, tradesOf(x)[r] ?? 0);
  return levelAt(xp);
}
/** How he would do it without thinking about it: the way in that suits him best, and the men who always say yes, beginning with the trades it asks for. */
export function usualPlan(w: World, job: Job): { approach: string; crew: number[]; odds: Odds } | undefined {
  const pl = me(w), def = JOB[job.def];
  if (!pl || !def) return undefined;
  const sure = crewCandidates(w, job).filter((x) => x.word === 'yes').sort((x, y) => y.jobs - x.jobs || y.will - x.will);
  let best: { approach: string; crew: number[]; odds: Odds; v: number } | undefined;
  for (const a of def.approaches) {
    if (!hasWay(job, a) || approachOk(w, job, a, pl) || (a.cost ?? 0) > pl.wealth) continue;
    const crew: number[] = [];
    for (const r of needOf(def, a)) {
      if (crew.length >= def.crew[1] || bestLevel(r, pl, crew.map((id) => w.people[id])) > 0) continue;
      const good = (id: number) => bestLevel(r, w.people[id], []);
      const one = sure.filter((x) => !crew.includes(x.id) && good(x.id) > 0).sort((x, y) => good(y.id) - good(x.id))[0];
      if (one) crew.push(one.id);
    }
    for (const x of sure) { if (crew.length >= def.crew[0]) break; if (!crew.includes(x.id)) crew.push(x.id); }
    const odds = oddsOf(w, job, a.key, crew, 'even');
    const v = odds.p ** 1.5 * Math.max(1, (odds.pay[0] + odds.pay[1]) / 2 / (1 + crew.length));
    if (!best || v > best.v) best = { approach: a.key, crew, odds, v };
  }
  return best && { approach: best.approach, crew: best.crew, odds: best.odds };
}
// ---------------------------------------------------------------- sending a man

/** A man who has men under him does not have to go himself. A captain gives the work to one of his own and takes his piece of it. */
export const canSend = (w: World, p: Person) => p.outfitId !== null && (p.rank === 'capo' || p.rank === 'underboss' || p.rank === 'consigliere' || p.rank === 'boss');
/** What the man who sent him takes off the top, before the leader and the crew divide the rest. */
const SENT_CUT = 0.2;

function freeMen(w: World, o: Outfit, but: Job): Person[] {
  const busy = new Set<number>();
  for (const j of runningJobs(w)) { if (j === but) continue; busy.add(j.leader); for (const id of j.crew) busy.add(id); }
  for (const id of outNow(w, but)) busy.add(id);
  return members(w, o).filter((x) => isAlive(x) && !busy.has(x.id) && !isInside(w, x) && !((x.tiedUntil ?? 0) > w.day) && age(w, x) >= 18 && age(w, x) <= 65);
}
/** The men a deputy would take with him: his own, and the ones who answer to the man who sent him. */
function deputyCrew(job: Job, dep: Person, pool: Person[], def: JobDef, a: JobApproach, sender: Person): number[] {
  const need = needOf(def, a);
  const mates = pool.filter((x) => x.id !== dep.id && x.id !== sender.id && (x.rank === 'soldier' || x.rank === 'associate') && (x.capo === dep.id || x.capo === dep.capo));
  const fit = (x: Person) => need.reduce((n, r) => n + (tradesOf(x)[r] ?? 0), 0);
  return mates.sort((x, y) => fit(y) - fit(x) || x.id - y.id).slice(0, def.crew[0]).map((x) => x.id);
}
/** The ways in a man would take when it is his to run: nothing that needs a favour only the sender holds. */
function deputyWays(w: World, job: Job, def: JobDef, sender: Person): JobApproach[] {
  return def.approaches.filter((a) => !a.need && hasWay(job, a) && !(a.from && yearOf(w.day) < a.from) && (a.cost ?? 0) <= sender.wealth);
}
/** Who would take it, and how it would go in his hands: the best of the men he has free, or of the ones that he has in mind. */
export function sendPlan(w: World, job: Job, only?: number[]): { dep: Person; approach: string; crew: number[]; odds: Odds } | undefined {
  const pl = me(w), def = JOB[job.def];
  if (!pl || !def || !canSend(w, pl) || pl.outfitId === null || job.score) return undefined;
  const pool = freeMen(w, w.outfits[pl.outfitId], job).filter((x) => x.id !== pl.id);
  let best: { dep: Person; approach: string; crew: number[]; odds: Odds; v: number } | undefined;
  for (const dep of pool) {
    if (only && !only.includes(dep.id)) continue;
    if (!only && (pl.rank === 'capo' ? !(dep.capo === pl.id && (dep.rank === 'soldier' || dep.rank === 'associate')) : !(dep.rank === 'capo' || dep.rank === 'soldier'))) continue;
    if (feel(w, dep.id, pl.id).affection < -20 || pl.rivals?.includes(dep.id)) continue;
    for (const a of deputyWays(w, job, def, pl)) {
      const crew = deputyCrew(job, dep, pool, def, a, pl);
      const odds = oddsOf(w, { ...job, leader: dep.id }, a.key, crew, 'even', []);
      const v = odds.p ** 1.5;
      if (!best || v > best.v) best = { dep, approach: a.key, crew, odds, v };
    }
  }
  return best && { dep: best.dep, approach: best.approach, crew: best.crew, odds: best.odds };
}
/** The captain does not go. One of his men does, with his own, and the job is that man's. */
export function sendOn(c: Ctx, jobId: number, only?: number[]): string {
  const { w, rng } = c;
  const pl = me(w);
  const job = (w.jobs ?? []).find((j) => j.id === jobId);
  if (!pl || !job || job.started !== undefined || job.done || job.leader !== pl.id) return 'That job is gone.';
  if (!canSend(w, pl)) return 'You have nobody to send.';
  if (job.score) return 'A job like this is not sent. You go yourself or you do not go.';
  if ((w.player.ap ?? 0) < 1) return 'Sending a man takes an hour, and you do not have one today.';
  const plan = sendPlan(w, job, only);
  if (!plan) return 'There is nobody of yours free who would take it.';
  const def = JOB[job.def], a = def.approaches.find((x) => x.key === plan.approach)!;
  if (a.cost) { pl.wealth -= a.cost; (w.ledger ??= []).push({ day: w.day, line: `expenses on a job: ${low(a.label)}`, amount: -a.cost }); }
  w.player.ap = Math.max(0, (w.player.ap ?? 0) - 1);
  job.by = pl.id;
  job.leader = plan.dep.id;
  job.crew = plan.crew;
  job.approach = a.key;
  job.cut = 'even';
  job.started = w.day;
  job.due = w.day + (a.months ?? def.months ?? 0) * 30 + rng.int(...LEAD[paceOf(def.key)]);
  w.metrics.jobs++;
  const via = seriousWork(def) ? relay(w, pl, plan.dep) : [], mid = via.length > 1 ? w.people[via[0]] : undefined;
  job.garbled = whoMuddled(c, via);
  const whose = tookOn(c, job);
  const crew = plan.crew.map((id) => w.people[id]);
  const when = job.due - w.day <= 3 ? 'in a day or two' : job.due - w.day <= 10 ? 'within the week' : job.due - w.day < 20 ? 'within the fortnight' : 'within the month';
  return `${def.label}: ${low(a.label)}. ${nm(plan.dep)} takes it${crew.length ? `, with ${listNames(crew.map((x) => first(x)))}` : ', alone'}. You stay home. It happens ${when}, and a fifth of what is left after the house's share comes up to you.${mid ? ` ${first(mid)} told ${him(plan.dep)}. You never spoke to ${him(plan.dep)}.` : ''}${whose}`;
}
/** Work that is worth a detective's while, and so leaves a trail behind it. */
export const seriousWork = (def: JobDef) => Math.round(2 + def.danger * 16 + (def.cat === 'heist' || def.cat === 'smuggling' ? 2 : 0)) >= SERIOUS;
function whoCanSay(w: World, job: Job, leader: Person, by: Person): string {
  if (!seriousWork(JOB[job.def])) return 'Nothing has your name on it.';
  const via = relay(w, by, leader), m = via.length > 1 ? w.people[via[via.length - 2]] : leader;
  return `Nothing on paper has your name on it. ${first(m)} could put it there.`;
}
/** How the work looks from the chair of the man who did not go: the money that comes up, the name that does not, and the man who might talk. */
function sentAfter(c: Ctx, job: Job, result: NonNullable<Job['result']>, leader: Person, caught: Person[]): string | undefined {
  const { w, rng } = c;
  const by = P(w, job.by);
  if (!by || !isAlive(by) || by.id === leader.id) return undefined;
  const you = by.id === w.player.charId;
  if (result === 'clean' || result === 'messy') return you ? `${first(leader)} ran it, and $${(job.byTake ?? 0).toLocaleString('en-US')} came up to you. ${whoCanSay(w, job, leader, by)}` : undefined;
  if (result === 'failed') return you ? `${first(leader)} made a mess of it, and everybody knows whose work it was.` : undefined;
  if (!caught.some((x) => x.id === leader.id)) return undefined;
  // a man the police have may talk, the more so the less he loves the man who sent him
  if (rng.chance(0.14 + Math.max(0, 40 - loyalty(w, leader.id, by.id)) / 250)) { hooks.addHeat?.(by, 10); return you ? `${first(leader)} was taken, and there is talk at the precinct that ${he(leader)} gave up the man who sent ${him(leader)}.` : undefined; }
  return you ? `${first(leader)} was taken. ${He(leader)} said nothing, which is what you pay ${him(leader)} for.` : undefined;
}

/** Who does what, for the planning table. */
export function jobParts(w: World, job: Job, approachKey: string | undefined, crewIds: number[]): Part[] {
  const def = JOB[job.def];
  const a = def.approaches.find((x) => x.key === (approachKey ?? job.approach)) ?? def.approaches[0];
  return partsOf(needOf(def, a), w.people[job.leader], crewIds.map((id) => w.people[id]).filter(isAlive));
}

export function oddsOf(w: World, job: Job, approachKey?: string, crewIds?: number[], cut?: Job['cut'], cautions?: string[]): Odds {
  const def = JOB[job.def];
  const leader = w.people[job.leader];
  const a = def.approaches.find((x) => x.key === (approachKey ?? job.approach)) ?? def.approaches[0];
  const crew = (crewIds ?? job.crew).map((id) => w.people[id]).filter(isAlive);
  const notes: string[] = [];
  const tw = twistOf(job);
  let p = def.base + (a.odds ?? 0) + (tw?.odds ?? 0);
  if (tw?.note) notes.push(tw.note);
  const lf = leaderFit(leader, def);
  p += lf;
  if (lf >= 0.08) notes.push(`suits ${leader.id === w.player.charId ? 'you' : first(leader)}`);
  if (lf <= -0.04) notes.push(`not ${leader.id === w.player.charId ? 'your' : his(leader)} kind of work`);
  p += (skill(leader, a.skill) - 10) * 0.015;
  if (a.trait && has(leader, a.trait)) { p += 0.06; notes.push('made for it'); }
  const missing: Role[] = [];
  const worthOf = leader.id === w.player.charId ? LEVEL_ODDS : LEVEL_ODDS_OTHERS;
  for (const r of needOf(def, a)) { const l = bestLevel(r, leader, crew); p += worthOf[l]; if (!l) missing.push(r); }
  if (missing.length) notes.push(`no ${missing.map((r) => ROLE_LABEL[r]).join(', no ')}`);
  const short = def.crew[0] - crew.length;
  if (short > 0) { p -= short * 0.12; notes.push(`${numberWord(short)} short`); }
  const set = crew.reduce((n, x) => n + Math.min(4, w.player.set?.[x.id] ?? 0), 0) / Math.max(1, crew.length);
  const friends = leader.id === w.player.charId ? crew.filter((x) => leader.friends?.includes(x.id)).length : 0;
  if (friends) { p += Math.min(0.06, friends * 0.03); notes.push(friends === 1 ? 'a friend at your back' : 'friends at your back'); }
  if (leader.id === w.player.charId && crew.length && set >= 1) { p += Math.min(0.08, set * 0.02); notes.push('a crew that knows each other'); }
  if (leader.id === w.player.charId) { const t = crewOdds(w, [leader, ...crew], def.cat); p += t.odds; if (t.note) notes.push(t.note); }
  const known = crewName(w, leadOf(leader)) === def.cat;
  if (known) { p += P(w, leadOf(leader))?.rank === 'capo' ? 0.05 : 0.03; notes.push('the crew is known for it'); }
  if (job.source === 'tip' || job.source === 'crew') { p += 0.05; notes.push('inside information'); }
  const heatH = w.hoodState[job.hood]?.heat ?? 0;
  p -= heatH / 400;
  if (heatH >= 40) notes.push('the precinct is watching this neighbourhood');
  const cover = coverIn(w, job.outfit, job.hood);
  p += cover * 0.08;
  if (cover >= 0.4) notes.push('the precinct is ours');
  if (crusaderIn(w, job.hood, job.outfit)) { p -= 0.08; notes.push('an honest captain'); }
  const mood = moodOf(w, job.hood, job.outfit);
  p += moodOdds(mood);
  if (leader.id === w.player.charId) for (const l of leansOf(mood)) notes.push(MOOD_NOTE[l]);
  p += job.mod ?? 0;
  const st = stack(cautionList(cautions ?? job.cautions));
  p += st.odds;
  // what he carries and what he drives, when the work is his own
  const kit = leader.id === w.player.charId ? kitEffect(w, def) : undefined;
  if (kit) { p += kit.odds; if (kit.note) notes.push(kit.note); }
  p = Math.max(0.06, Math.min(0.95, p));
  const yr = yearOf(w.day);
  const wealth = def.cat === 'heist' || def.cat === 'theft' ? 0.7 + (w.hoods[job.hood]?.wealth ?? 2) * 0.15 : 1;
  const fence = def.goods ? 0.85 + skill(leader, 'acumen') / 60 : 1;
  const m = (a.pay ?? 1) * wealth * fence * inflation(w) * (a.months ?? def.months ? 1 : PACE_PAY[paceOf(def.key)]) * st.pay * payScale(def) * (tw?.pay ?? 1);
  const cutM = cut === 'big' ? 0.75 : cut === 'small' ? 1.15 : 1;
  const heat = Math.max(0, def.heat + (a.heat ?? 0) + (tw?.heat ?? 0)) * (def.federal && yr >= def.federal ? 1.3 : 1) * st.heat * (kit?.heat ?? 1) * (known ? 1.1 : 1);
  const dg = def.danger * st.hurt;
  return {
    p, word: p >= 0.8 ? 'near certain' : p >= 0.62 ? 'good odds' : p >= 0.45 ? 'even odds' : p >= 0.3 ? 'long odds' : 'a long shot',
    pay: [Math.round(def.pay[0] * m * cutM / 10) * 10, Math.round(def.pay[1] * m * cutM / 10) * 10], heat: Math.round(heat),
    danger: dg >= 0.3 ? 'men could die' : dg >= 0.15 ? 'dangerous' : dg >= 0.07 ? 'some risk' : 'quiet', notes, missing,
  };
}

function coverIn(w: World, oid: number | null, hood: number): number {
  if (oid === null) return 0;
  let best = 0;
  for (const s of w.seats ?? []) {
    if (!((s.kind === 'captain' && s.hoods.includes(hood)) || s.kind === 'commissioner' || s.kind === 'detectives')) continue;
    if (s.payroll?.[oid]) best = Math.max(best, s.kind === 'captain' ? 1 : 0.6);
  }
  return best;
}
function crusaderIn(w: World, hood: number, oid: number | null): boolean {
  for (const s of w.seats ?? []) if (s.kind === 'captain' && s.hoods.includes(hood) && s.crusade && (oid === null || s.crusade.against === oid)) return true;
  return false;
}

// ---------------------------------------------------------------- precautions

const cautionList = (keys?: string[]): Caution[] => (keys ?? []).map((k) => CAUTION[k]).filter((x): x is Caution => !!x);

/** What a precaution costs in cash today: era money, and nothing at all where the precinct is already ours. */
export function cautionCost(w: World, job: Job, c: Caution): number {
  if (!c.cost) return 0;
  if (c.ownsPrecinct && coverIn(w, job.outfit, job.hood) >= 0.4) return 0;
  return Math.round((c.cost * inflation(w)) / 10) * 10;
}

/** Why a man cannot take this precaution on this job, if he cannot. Nothing when it is not for this kind of work: it is not offered. */
export function cautionWhy(w: World, job: Job, c: Caution, pl: Person): string | undefined {
  if (c.skill && skill(pl, c.skill.key) < c.skill.min) return `It takes a head for it: ${cap(c.skill.key)} ${c.skill.min}, and you have ${skill(pl, c.skill.key)}.`;
  const cost = cautionCost(w, job, c);
  if (cost > pl.wealth) return `It costs $${cost.toLocaleString()} and you do not have it.`;
  return undefined;
}

/** The precautions that make sense for this job at all. */
export function cautionsFor(job: Job): Caution[] {
  const cat = JOB[job.def].cat;
  return Object.values(CAUTION).filter((c) => !c.cats || c.cats.includes(cat));
}

// ---------------------------------------------------------------- planning

export function planJob(c: Ctx, jobId: number, approach: string, crewIds: number[], cut: Job['cut'], cautions: string[] = []): string {
  const { w, rng } = c;
  const pl = me(w);
  const job = (w.jobs ?? []).find((j) => j.id === jobId);
  if (!pl || !job || job.started !== undefined || job.done || job.leader !== pl.id) return 'That job is gone.';
  const def = JOB[job.def];
  const a = def.approaches.find((x) => x.key === approach) ?? def.approaches[0];
  const why = approachOk(w, job, a, pl);
  if (why) return why;
  const carrying = loadOf(w, pl);
  const room = jobCapacity(w, pl);
  if (carrying > 0 && carrying + jobLoad(def) > room) return `That is more than you can carry on top of what is on your plate (${carrying} of ${room}). Finish something first.`;
  // the precautions: a few, real ones, for this kind of work, that he can afford in cash and in hours
  const keys = [...new Set(cautions)];
  if (keys.length > MAX_CAUTIONS) return 'Three precautions at most. Past that you are not planning a job, you are staging a play.';
  const picked: Caution[] = [];
  for (const k of keys) {
    const ca = CAUTION[k];
    if (!ca || !cautionsFor(job).includes(ca)) return 'That is not a thing a man does on this kind of work.';
    const no = cautionWhy(w, job, ca, pl);
    if (no) return no;
    picked.push(ca);
  }
  const st = stack(picked);
  const spend = picked.reduce((n, ca) => n + cautionCost(w, job, ca), 0);
  if ((a.cost ?? 0) + spend > pl.wealth) return `That comes to $${((a.cost ?? 0) + spend).toLocaleString()} up front, and you do not have it.`;
  if ((w.player.ap ?? 0) < 3 + st.hours) return st.hours ? `Planning it that carefully takes ${numberWord(3 + st.hours)} hours, and you do not have them today.` : 'Planning a job takes three hours, and you do not have them today.';
  w.player.ap = Math.max(0, (w.player.ap ?? 0) - 3 - st.hours);
  const cands = new Map(crewCandidates(w, job, cut).map((x) => [x.id, x]));
  const yes: Person[] = [], no: Person[] = [];
  for (const id of crewIds.slice(0, def.crew[1])) {
    const cand = cands.get(id);
    const x = P(w, id);
    if (!cand || !x) continue;
    const agree = cand.word === 'yes' || (cand.word === 'maybe' && rng.chance(Math.min(0.85, (cand.will + 6) / 24)));
    if (agree) yes.push(x);
    else { no.push(x); remember(w, pl.id, x.id, { kind: 'slight', act: 'turned_down_job', w: 4 }); }
  }
  if (a.cost) { pl.wealth -= a.cost; (w.ledger ??= []).push({ day: w.day, line: `expenses on a job: ${low(a.label)}`, amount: -a.cost }); }
  if (spend) { pl.wealth -= spend; (w.ledger ??= []).push({ day: w.day, line: `precautions on a job: ${picked.filter((ca) => cautionCost(w, job, ca) > 0).map((ca) => low(ca.label)).join(', ')}`, amount: -spend }); }
  job.cautions = picked.length ? picked.map((ca) => ca.key) : undefined;
  job.approach = a.key;
  job.crew = yes.map((x) => x.id);
  job.cut = cut;
  job.started = w.day;
  const lead = LEAD[paceOf(def.key)];
  job.due = w.day + (a.months ?? def.months ?? 0) * 30 + rng.int(lead[0], lead[1]) + st.days;
  for (const x of yes) if (x.cutout && x.cutout.by === pl.id) x.cutout.busy = job.id;
  w.metrics.jobs++;
  const whose = tookOn(c, job);
  const said = yes.length ? `${yes.map((x) => first(x)).join(' and ')} ${yes.length === 1 ? 'is' : 'are'} in.` : 'You are doing it alone.';
  const refused = no.length ? ` ${no.map((x) => first(x)).join(' and ')} said no${no.length === 1 ? `, and did not say why` : ''}.` : '';
  const careful = picked.length ? ` Precautions: ${listNames(picked.map((ca) => low(ca.label)))}.` : '';
  return `${def.label}: ${low(a.label)}. ${said}${refused}${careful} It happens ${job.due - w.day <= 3 ? 'in a day or two' : job.due - w.day <= 10 ? 'within the week' : job.due - w.day < 20 ? 'within the fortnight' : 'within the month'}.${whose}`;
}

/** He goes himself, tonight: who said yes, what it cost to get ready, and the job is under way with no day on it but this one. */
export function setOut(c: Ctx, job: Job, approach: string, crewIds: number[]): { why: string } | { yes: Person[]; no: Person[]; whose: string } {
  const { w, rng } = c, pl = me(w), def = JOB[job.def];
  const a = def.approaches.find((x) => x.key === approach) ?? def.approaches[0];
  const why = approachOk(w, job, a, pl) ?? ((a.cost ?? 0) > pl.wealth ? `It costs $${(a.cost ?? 0).toLocaleString()} to get ready, and you do not have it.` : undefined);
  if (why) return { why };
  const cands = new Map(crewCandidates(w, job).map((x) => [x.id, x])), yes: Person[] = [], no: Person[] = [];
  for (const id of crewIds.slice(0, def.crew[1])) {
    const cand = cands.get(id), x = P(w, id);
    if (!cand || !x) continue;
    if (cand.word === 'yes' || (cand.word === 'maybe' && rng.chance(Math.min(0.85, (cand.will + 6) / 24)))) yes.push(x);
    else { no.push(x); remember(w, pl.id, x.id, { kind: 'slight', act: 'turned_down_job', w: 4 }); }
  }
  if (a.cost) { pl.wealth -= a.cost; (w.ledger ??= []).push({ day: w.day, line: `expenses on a job: ${low(a.label)}`, amount: -a.cost }); }
  job.approach = a.key; job.crew = yes.map((x) => x.id); job.started = w.day; job.cut = 'even';
  for (const x of yes) if (x.cutout && x.cutout.by === pl.id) x.cutout.busy = job.id;
  w.metrics.jobs++;
  return { yes, no, whose: tookOn(c, job) };
}
/** The goods are sold, and there is something to share at last. */
export function shareOut(c: Ctx, job: Job, take: number) {
  const { w } = c, leader = w.people[job.leader], o = job.outfit !== null ? w.outfits[job.outfit] : undefined;
  job.held = undefined; job.take = take;
  share(c, job, take, leader, job.crew.map((id) => w.people[id]).filter(isAlive), o && !o.dissolved ? o : undefined);
}
/** What he turns up when he goes and looks in one neighbourhood. */
export function findWork(c: Ctx, hood: number): Job | undefined {
  const { w, rng } = c, p = me(w), o = p.outfitId !== null ? w.outfits[p.outfitId] : undefined, board = boardOf(w);
  const lately = new Set((w.player.boardSeen ?? []).slice(-rules.boardMemory.kinds).map((x) => x.split(':')[0]));
  const pool = weightedDefs(w, p, [hood], o).filter((x) => !x.def.war && x.def.cat !== 'family' && !board.some((j) => j.def === x.def.key)), rested = pool.filter((x) => !lately.has(x.def.key));
  const pick = rng.weighted(rested.length ? rested : pool, (x) => x.wt);
  if (!pick) return undefined;
  const job = makeJob(c, pick.def, p, hood, 'own');
  noteSeen(w, job);
  return job;
}

// ---------------------------------------------------------------- doing it

/** The big scores have a file, a night and a table of their own (sim/heist/), and settle there. Bound at startup. */
export const scoreHooks: { daily?: (c: Ctx) => void; due?: (c: Ctx, job: Job) => boolean } = {};

/** Daily: jobs come due. The player's own often stop on a complication; everyone else's just happen. */
export function jobsDaily(c: Ctx) {
  const { w, rng } = c;
  if (!w.jobs?.length) return;
  scoreHooks.daily?.(c);
  eyesDaily(c);
  for (const job of w.jobs) {
    if (job.started === undefined || job.done || job.due === undefined || job.due > w.day || job.beatOpen) continue;
    const leader = P(w, job.leader);
    if (!isAlive(leader) || isInside(w, leader)) { job.done = true; job.result = 'called_off'; freeCrew(w, job); continue; }
    if (job.score && scoreHooks.due?.(c, job)) continue;
    const def = JOB[job.def];
    if (job.player && job.leader === w.player.charId && !w.player.auto && !job.beat) {
      // now and then it comes off, and what is in front of him is not trouble. It is more
      const odds = oddsOf(w, job), extra = oneMoreFor(w, job);
      if (extra && rng.chance(0.34)) {
        const roll = rng.next();
        if (roll < odds.p * 0.72) { job.beat = extra; job.sure = 1; job.luck = rng.next(); noteBeat(w, job.beat); raiseBeat(c, job); continue; }
        job.roll = roll;
      }
      if (rng.chance(0.66)) {
        const own = twistOf(job)?.beats;
        const mine = own ? def.beats.concat(own) : def.beats;
        const beats = (rng.chance(0.4) ? mine.concat(ANY_BEATS) : mine).filter((b) => beatFits(w, job, b));
        // the same thing does not go wrong twice in three years while there is anything else that could
        const last = (b: string) => w.player.beats?.[b] ?? -1e9, fresh = beats.filter((b) => w.day - last(b) > 3 * YEAR);
        const pick = fresh.length ? rng.pick(fresh) : beats.length && rng.chance(0.4) ? [...beats].sort((a, b) => last(a) - last(b))[0] : undefined;
        if (pick) { job.beat = pick; noteBeat(w, pick); raiseBeat(c, job); continue; }
      }
    }
    finishJob(c, job);
  }
}

/** What there is more of on this kind of work, if he has not been offered it these dozen years. */
export function oneMoreFor(w: World, job: Job): string | undefined {
  const yr = yearOf(w.day), way = JOB[job.def].approaches.findIndex((a) => a.key === job.approach);
  return [`more_${job.def}`, `more_${job.def}2`].find((k) => { const b = BEATS[k]; return b && (!b.ways || b.ways.includes(way)) && (b.from === undefined || yr >= b.from) && (b.to === undefined || yr <= b.to) && w.day - (w.player.beats?.[k] ?? -1e9) > 12 * YEAR && (!/\{victim\}/.test(b.text) || isAlive(P(w, job.target))); });
}
export const noteBeat = (w: World, b: string) => { (w.player.beats ??= {})[b] = w.day; };

export function beatFits(w: World, job: Job, b: string): boolean {
  if (b === 'split' || b === 'nerves' || b === 'drunk' || b === 'cop_cousin' || b === 'telegram') return job.crew.length > 0;
  if (b === 'dog' || b === 'flat') return job.venue !== undefined || ['heist', 'theft'].includes(JOB[job.def]?.cat ?? '');
  if (b === 'getaway') return job.crew.length > 0;
  if (b === 'fighter_balks' || b === 'bodyguard') return job.target !== undefined;
  if (b === 'sob_story') { const t = P(w, job.target); return t?.sex === 'm' && isAlive(P(w, t.spouse)); }
  if (b === 'hard_case') return job.target !== undefined;
  if (b === 'fire' || b === 'rival_men' || b === 'partner_skims') return job.venue !== undefined;
  return !!BEATS[b] && (!BEATS[b].crew || job.crew.length > 0);
}

// the event system is imported lazily to keep module evaluation order safe
let raiseFn: ((c: Ctx, kind: string, ctx: Record<string, string | number>) => void) | undefined;
export function bindRaise(fn: (c: Ctx, kind: string, ctx: Record<string, string | number>) => void) { raiseFn = fn; }
function raiseBeat(c: Ctx, job: Job) {
  if (!raiseFn) { finishJob(c, job); return; }
  job.beatOpen = true; ext.beatRaised(c, job);
  raiseFn(c, 'job_beat', { job: job.id, cat: JOB[job.def].cat });
}

/** Puts the names into a complication: the street, the place, the man it is about. The question and the answer to it are filled in the same way. */
function beatFill(w: World, job: Job, b: BeatDef): (s: string) => string {
  const v = job.venue !== undefined ? w.venues.find((x) => x.id === job.venue) : undefined;
  const crew1 = P(w, job.crew[0]);
  const victim = P(w, job.target);
  const rival = v?.owner !== undefined ? w.outfits[v.owner]?.name : 'another outfit';
  const fill0 = (s: string) => s.replace(/\{street\}/g, v?.street ?? streetOf(w, job.hood)).replace(/\{place\}/g, v?.name ?? 'the place')
    .replace(/\{hood\}/g, w.hoods[job.hood]?.name ?? 'the neighbourhood').replace(/\{crew1\}/g, crew1 ? first(crew1) : 'One of the crew')
    .replace(/\{victim\}/g, victim ? nm(victim) : 'He').replace(/\{goods\}/g, cargoOf(job)).replace(/\{wrong\}/g, WRONG_GOODS[job.id % WRONG_GOODS.length])
    .replace(/\{paper\}/g, PAPERS[job.id % PAPERS.length]).replace(/\{rival\}/g, rival ?? 'another outfit')
    .replace(/\{owner\}/g, keeperName(w, v)).replace(/\{giver\}/g, P(w, job.giver) ? first(P(w, job.giver)!) : 'a friend');
  // a beat drafted about one man must still be true when that person is a woman
  const rawAll = [b.text, ...b.opts.map((o) => `${o.label ?? ''} ${(o as { text?: string }).text ?? ''}`)].join(' ');
  const about = /\{crew1\}/.test(rawAll) && !/\{victim\}/.test(rawAll) ? crew1 : /\{victim\}/.test(rawAll) && !/\{crew1\}/.test(rawAll) ? victim : undefined;
  return (s: string) => Cap(agree(fill0(s), about)).replace(/([.?!]\s+)(the owner|the place|another outfit)\b/g, (_, a: string, t: string) => a + Cap(t));
}
/** What a job that has come off is worth as it stands, to the nearest thing a man would say out loud. */
function soFar(w: World, job: Job): string {
  const [lo, hi] = oddsOf(w, job).pay, n = (lo + (job.luck ?? 0.5) * (hi - lo)) * (job.payMod ?? 1), to = n < 200 ? 10 : n < 2000 ? 50 : 100;
  return `$${Math.max(to, Math.round(n / to) * to).toLocaleString('en-US')}`;
}

export function beatText(w: World, job: Job): { title: string; text: string; opts: (BeatOpt & { why?: string; facts?: DecisionFacts })[] } {
  const b = BEATS[job.beat!];
  const def = JOB[job.def];
  const fill = beatFill(w, job, b);
  const pl = w.people[job.leader];
  const crew = job.crew.map((id) => w.people[id]).filter(isAlive);
  const roles = new Set<Role>(); for (const x of [pl, ...crew]) for (const r of specialities(x, 3)) roles.add(r);
  const opts = beatOptsOf(w, job).map((o) => {
    let why: string | undefined;
    if (o.cost && pl.wealth < o.cost) why = `$${o.cost}`;
    if (o.need === 'cover' && coverIn(w, job.outfit, job.hood) <= 0 && !(w.seats ?? []).some((s) => job.outfit !== null && s.payroll?.[job.outfit])) why = 'nobody to go to';
    const facts: DecisionFacts = {};
    if (o.base !== undefined) { facts.odds = Math.round(beatChance(w, job, o) * 100); facts.basis = beatBasis(w, job, o); }
    facts.good = fxWords(o.ok);
    if (o.bad) facts.bad = fxWords(o.bad);
    if (o.who) facts.because = `Open to ${o.who.id === pl.id ? 'you' : first(o.who)} because ${o.who.id === pl.id ? 'you are' : `${he(o.who)} is`} ${TRAITS[o.trait!]?.label.toLowerCase() ?? o.trait}.`;
    return { ...o, label: fill(o.label), hint: fill(o.hint) + (o.role && roles.has(o.role) ? ` You have ${ROLE_LABEL[o.role]}.` : o.role ? ` You have no ${ROLE_LABEL[o.role]}.` : ''), why, facts };
  });
  const so = job.sure ? `\n\nThere is about ${soFar(w, job)} in it so far, before anybody is paid.` : '';
  return { title: b.title, text: `${labelOf(job)}, ${w.hoods[job.hood]?.name ?? ''}.\n\n${rules.scene(w, job, b.key, fill(b.text))}${so}`, opts };
}

/** The options of a complication: the ordinary ones, and whatever a trait on the leader or the crew opens. */
function beatOptsOf(w: World, job: Job): (BeatOpt & { trait?: string; who?: Person })[] {
  const b = BEATS[job.beat ?? ''];
  if (!b) return [];
  const pl = w.people[job.leader];
  const crew = [pl, ...job.crew.map((id) => w.people[id])].filter(isAlive);
  const extra = (TRAIT_BEATS[b.key] ?? []).flatMap((t) => { const who = crew.find((x) => has(x, t.trait)); return who ? [{ ...t, who }] : []; });
  return [...b.opts, ...extra];
}

const SKILL_NAME: Record<string, string> = { nerve: 'nerve', cunning: 'cunning', acumen: 'a head for money', presence: 'presence', discretion: 'discretion' };
/** The odds of a choice in the middle of a job, from the best man on it. */
function beatChance(w: World, job: Job, o: BeatOpt): number {
  const pl = w.people[job.leader];
  const crew = job.crew.map((id) => w.people[id]).filter(isAlive);
  let chance = o.base ?? 1;
  if (o.skill) chance += (Math.max(skill(pl, o.skill), ...crew.map((x) => skill(x, o.skill!))) - 10) * 0.025;
  if (o.role) chance += LEVEL_BEAT[bestLevel(o.role, pl, crew)];
  if (o.need === 'cover') chance += coverIn(w, job.outfit, job.hood) * 0.3;
  return Math.max(0.05, Math.min(0.97, chance));
}
/** What the odds lean on, in a phrase. */
function beatBasis(w: World, job: Job, o: BeatOpt): string {
  const pl = w.people[job.leader];
  const crew = job.crew.map((id) => w.people[id]).filter(isAlive);
  const parts: string[] = [];
  if (o.skill) {
    const best = [pl, ...crew].reduce((b, x) => (skill(x, o.skill!) > skill(b, o.skill!) ? x : b), pl);
    parts.push(`leans on ${SKILL_NAME[o.skill] ?? o.skill}, ${best.id === pl.id ? `yours is ${skill(pl, o.skill)}` : `${first(best)}'s ${skill(best, o.skill)} is the best on the job`}`);
  }
  if (o.role) parts.push(bestLevel(o.role, pl, crew) ? `you have ${aRole(o.role)}` : `you have no ${ROLE_LABEL[o.role]}`);
  if (o.need === 'cover') parts.push(coverIn(w, job.outfit, job.hood) > 0 ? 'a man on the payroll helps' : 'nobody on the payroll to go to');
  return parts.join('; ');
}
const FX_WORDS: Record<string, string> = {
  beat_civ: 'a civilian is beaten', beat_victim: 'the mark is beaten', kill_civ: 'a dead civilian and a front page', civ_die: 'people die', cop_shot: 'a policeman is shot and the whole city comes down on you',
  dread_civ: 'a witness is frightened', dread_victim: 'the mark is frightened', seen: 'somebody has your face', witness: 'there is a witness', menace: 'a harder name on the street',
  mercy: 'somebody owes you for it', hard: 'a name for hardness', honour: 'a little honour', outrage: 'the neighbourhood is angry', standing: 'standing for the whole crew', 'standing-': 'a little standing lost',
  boss_esteem: 'the boss hears who did it', crew1_bond: 'a man of yours is in your debt', crew1_slight: 'a man of yours resents it', crew1_grudge: 'a man of yours will not forget it',
  crew1_beaten: 'you put one of your own on the floor', hurt_crew: 'one of the crew is hurt', shootout: 'shooting, and not everybody walks away', arrest_one: 'one of the crew is picked up',
  bust: 'the police are waiting', debtor: 'a man owes the family', delay: 'it happens later',
};
const heatWords = (n: number) => (n >= 25 ? 'a great deal of heat' : n >= 12 ? 'a lot of heat' : n >= 6 ? 'some heat' : n > 0 ? 'a little heat' : n <= -6 ? 'much less heat' : 'less heat');
/** What a choice does, in plain words, for the player before he chooses. */
function fxWords(fx: BeatFx): string {
  const out: string[] = [];
  if (fx.end === 'off') out.push('the job is called off');
  if (fx.end === 'fail') out.push('the job is lost');
  if (fx.pay !== undefined) out.push(fx.pay <= 0 ? 'no money from it' : fx.pay >= 1 ? (fx.pay > 1 ? 'a bigger end than planned' : 'the full pay') : `${Math.round(fx.pay * 100)} per cent of the pay`);
  if (fx.mod) out.push(fx.mod > 0 ? (fx.mod >= 0.08 ? 'much better odds for the job itself' : 'slightly better odds for the job itself') : (fx.mod <= -0.15 ? 'much worse odds for the job itself' : 'worse odds for the job itself'));
  if (fx.heat) out.push(heatWords(fx.heat));
  if (fx.fx && FX_WORDS[fx.fx]) out.push(FX_WORDS[fx.fx]);
  return out.length ? out.join(', ') : 'nothing much changes';
}

/** The player chose. Apply it and then finish the job, unless the choice ended it. */
/** The player has answered. What was said, and whether that was the end of it: the job itself is still to be settled. `plus` is for a
 *  thing he had seen coming. */
export function answerBeat(c: Ctx, job: Job, key: string, plus = 0): { said: string; good: boolean; fx: BeatFx } | undefined {
  const { w, rng } = c;
  job.beatOpen = undefined;
  const b = BEATS[job.beat ?? ''];
  const all = beatOptsOf(w, job);
  const o = all.find((x) => x.key === key) ?? b?.opts[b.opts.length - 1];
  const pl = w.people[job.leader];
  if (!b || !o) return undefined;
  if (o.cost) { pl.wealth -= o.cost; (w.ledger ??= []).push({ day: w.day, line: 'money spent on a job gone sideways', amount: -o.cost }); }
  const good = rng.chance(beatChance(w, job, o) + plus);
  const fx = good ? o.ok : (o.bad ?? o.ok);
  const said = beatFill(w, job, b)(good ? o.okText : (o.badText ?? o.okText));
  // it had come off already, and staying for more is all that could spoil it
  if (job.sure && !good) job.sure = 2;
  job.mod = (job.mod ?? 0) + (fx.mod ?? 0);
  if (fx.pay !== undefined) job.payMod = (job.payMod ?? 1) * fx.pay;
  job.heatMod = (job.heatMod ?? 0) + (fx.heat ?? 0);
  const extra = applyFx(c, job, fx.fx);
  return { said: `${said}${extra ? ' ' + extra : ''}`, good, fx };
}
/** It was called off, or lost, on the way there. */
export function endEarly(c: Ctx, job: Job, how: 'off' | 'fail', text: string): string {
  const { w } = c, pl = w.people[job.leader];
  job.done = true; job.result = how === 'off' ? 'called_off' : 'failed';
  if (how === 'fail') w.metrics.jobsFailed++;
  freeCrew(w, job);
  addJobHeat(c, job, Math.max(0, job.heatMod ?? 0));
  job.text = text;
  chron(w, { kind: 'action', head: jobLine(w, job), text, people: [pl.id, ...job.crew], houses: [pl.houseId], weight: 1, public: false });
  return text;
}

export function resolveBeat(c: Ctx, jobId: number, key: string): string {
  const { w, rng } = c;
  const job = (w.jobs ?? []).find((j) => j.id === jobId);
  if (!job || job.done) return '';
  const beat = job.beat ?? '', r = answerBeat(c, job, key), more = r && ext.beatAnswered(c, job, beat, key, { good: r.good, fx: r.fx.fx }); if (r && more) r.said += ` ${more}`;
  if (!r) { finishJob(c, job); return job.text ?? ''; }
  if (r.fx.end) return endEarly(c, job, r.fx.end, r.said);
  if (r.fx.fx === 'delay') { job.due = w.day + rng.int(12, 20); job.beat = 'done'; return `${r.said} It happens later in the month.`; }
  const after = finishJob(c, job, true);
  return `${r.said}\n\n${after}`;
}

/** The named consequences of a choice in the middle of a job. Returns a sentence when it needs one. */
function applyFx(c: Ctx, job: Job, fx?: string): string {
  if (!fx) return '';
  const { w, rng } = c;
  const pl = w.people[job.leader];
  const crew = job.crew.map((id) => w.people[id]).filter(isAlive);
  const victim = P(w, job.target);
  const o = job.outfit !== null ? w.outfits[job.outfit] : undefined;
  const named = P(w, job.about), civ = () => named && isAlive(named) ? named : victim && isAlive(victim) ? victim : pickVictim(c, job.hood, 'civilian');
  switch (fx) {
    case 'beat_civ': case 'beat_victim': { const v = civ(); if (v) { hooks.beating?.(c, pl, v); } return ''; }
    case 'kill_civ': { const v = civ(); if (v) { hooks.murder?.(c, pl, v); hooks.outrage?.(w, 8, job.outfit); } return ''; }
    case 'civ_die': { hooks.outrage?.(w, 14, job.outfit); chron(w, { kind: 'fire', head: `Fire on ${w.hoods[job.hood]?.name ?? 'the avenue'}`, text: `A fire in the night on ${w.hoods[job.hood]?.name}. Two people on the top floor did not get out. The fire marshal has found the gasoline can.`, people: [], houses: [], weight: 3, public: true }); return ''; }
    case 'cop_shot': { hooks.outrage?.(w, 18, job.outfit); hooks.addHeat?.(pl, 40); if (o) hooks.outfitHeat?.(o, 15); chron(w, { kind: 'law', head: 'Patrolman shot', text: `A patrolman was shot on ${w.hoods[job.hood]?.name} in the early hours. The commissioner has cancelled all leave.`, people: [], houses: [], weight: 4, public: true }); return ''; }
    case 'dread_civ': case 'dread_victim': { const v = civ(); if (v) remember(w, v.id, pl.id, { kind: 'dread', act: 'threatened', w: 22 }); return ''; }
    case 'seen': case 'witness': hooks.addHeat?.(pl, 10); return '';
    case 'menace': pl.rep.menace = Math.min(100, pl.rep.menace + 3); return '';
    case 'mercy': { pl.rep.generosity = Math.min(100, pl.rep.generosity + 3); pl.rep.honour = Math.min(100, pl.rep.honour + 2); const v = civ(); if (v) { remember(w, v.id, pl.id, { kind: 'debt', act: 'showed_mercy', w: 20 }); hooks.favour?.(c, pl, v, 'small', 'let them off with what they had, on a job'); } return ''; }
    case 'hard': pl.rep.menace = Math.min(100, pl.rep.menace + 2); pl.rep.honour = Math.max(-100, pl.rep.honour - 2); { const v = civ(); if (v) remember(w, v.id, pl.id, { kind: 'wound', act: 'took_rent', w: 14 }); } return '';
    case 'honour': pl.rep.honour = Math.min(100, pl.rep.honour + 3); return '';
    case 'outrage': hooks.outrage?.(w, 6, job.outfit); return '';
    case 'standing': pl.standing = Math.min(100, pl.standing + 3); for (const x of crew) x.standing = Math.min(100, x.standing + 2); return '';
    case 'standing-': pl.standing = Math.max(0, pl.standing - 2); return '';
    case 'boss_esteem': { const boss = o ? P(w, o.boss) : undefined; if (boss && boss.id !== pl.id) remember(w, boss.id, pl.id, { kind: 'esteem', act: 'kicked_up', w: 10 }); return ''; }
    case 'crew1_bond': { const x = crew[0]; if (x) { remember(w, x.id, pl.id, { kind: 'bond', act: 'fair_end', w: 10 }); } return ''; }
    case 'crew1_slight': { const x = crew[0]; if (x) remember(w, x.id, pl.id, { kind: 'slight', act: 'short_end', w: 8 }); return ''; }
    case 'crew1_grudge': { const x = crew[0]; if (x) remember(w, x.id, pl.id, { kind: 'humiliation', act: 'short_end', w: 18, witnesses: crew.length }); return ''; }
    case 'crew1_beaten': { const x = crew[0]; if (x) { hooks.beating?.(c, pl, x); for (const y of crew.slice(1)) remember(w, y.id, pl.id, { kind: 'dread', act: 'saw_beating', w: 10 }); } return ''; }
    case 'hurt_crew': { const x = crew.length ? rng.pick(crew) : undefined; if (x) { x.health -= rng.int(15, 40); return `${first(x)} was hurt.`; } return ''; }
    case 'shootout': {
      if (rng.chance(0.35)) { const x = [pl, ...crew].filter((y) => y.id !== w.player.charId || rng.chance(0.3)); const v = x.length ? rng.pick(x) : undefined; if (v) { v.health -= rng.int(20, 55); if (v.health <= 0 && hooks.die) { const where = jobPlace(w, job); hooks.die(c, v, 'killed in a robbery', { place: where, scene: 'job', job: job.def }); return jobDeathLine(rng, w, v, v.id === w.player.charId, where); } return `${first(v)} was hit.`; } }
      if (rng.chance(0.25)) { hooks.outrage?.(w, 10, job.outfit); return 'A guard died on the sidewalk. It was in every paper.'; }
      return '';
    }
    case 'arrest_one': { const x = crew.length ? rng.pick(crew) : pl; pinch(c, x, JOB[job.def], job); return x.id === pl.id ? '' : `${first(x)} was picked up.`; }
    case 'bust': { job.mod = (job.mod ?? 0) - 0.6; job.heatMod = (job.heatMod ?? 0) + 6; return ''; }
    case 'debtor': { const v = civ(); if (v) hooks.favour?.(c, pl, v, 'large', 'left them their money, on a night when nobody else would have'); return ''; }
    case 'boss_saved': case 'boss_life': case 'boss_life_hurt': case 'boss_hurt': {
      const boss = o ? P(w, o.boss) : undefined;
      if (!boss || boss.id === pl.id) return '';
      if (fx === 'boss_hurt') { boss.health -= rng.int(20, 40); remember(w, boss.id, pl.id, { kind: 'esteem', act: 'stood_by_me', w: 8 }); return ''; }
      if (fx === 'boss_life_hurt') pl.health -= rng.int(20, 40);
      remember(w, boss.id, pl.id, { kind: fx === 'boss_saved' ? 'esteem' : 'debt', act: fx === 'boss_saved' ? 'stood_by_me' : 'saved_life', w: fx === 'boss_saved' ? 24 : 45 });
      if (fx !== 'boss_saved') hooks.lifeDebt?.(c, pl, boss);
      windfall(w, pl, fx === 'boss_saved' ? 6 : 10);
      chron(w, { kind: 'attempt', head: 'Shots on the avenue', text: `Somebody tried for ${nm(boss)} at a red light. ${nm(pl)} was driving. ${He(boss)} is alive.`, people: [boss.id, pl.id], houses: [boss.houseId, pl.houseId], weight: 3, public: true });
      return '';
    }
  }
  return '';
}

/** The pieces of other modules the work needs, bound at startup to keep the import graph free of cycles. */
export const hooks: {
  beating?: (c: Ctx, a: Person, b: Person, place?: string) => void; murder?: (c: Ctx, a: Person, b: Person, at?: { place: string }) => void; die?: (c: Ctx, p: Person, cause: string, at?: Scene) => void;
  outrage?: (w: World, n: number, oid: number | null) => void; addHeat?: (p: Person, n: number) => void; outfitHeat?: (o: Outfit, n: number) => void;
  hoodHeat?: (w: World, hood: number, n: number) => void; favour?: (c: Ctx, giver: Person, receiver: Person, size?: 'small' | 'large', what?: string) => void;
  lifeDebt?: (c: Ctx, saver: Person, saved: Person) => void; sendToPrison?: (c: Ctx, p: Person, years: number, crime: string) => void;
  pinched?: (c: Ctx, p: Person, job: Job, years: number) => void; /** Somebody else will see to it: a court that is going to hear it properly. */ arrested?: (c: Ctx, p: Person, job: Job, years: number) => boolean; openCase?: (c: Ctx, o: Outfit, why: string) => void;
  sentiment?: (w: World, hood: number, oid: number, respect: number, fear: number) => void; union?: (c: Ctx, o: Outfit) => void; election?: (c: Ctx, o: Outfit) => void;
  warLive?: (w: World, o: Outfit, def: JobDef) => boolean; warTarget?: (c: Ctx, job: Job, def: JobDef, leader: Person) => void;
  warJob?: (c: Ctx, job: Job, def: JobDef, ok: boolean) => string;
} = {};

function freeCrew(w: World, job: Job) {
  for (const id of job.crew) { const x = P(w, id); if (x?.cutout && x.cutout.busy === job.id) x.cutout.busy = undefined; }
}

function addJobHeat(c: Ctx, job: Job, n: number) {
  const { w } = c;
  if (n <= 0) return;
  hooks.hoodHeat?.(w, job.hood, n);
  const people = [job.leader, ...job.crew].map((id) => w.people[id]).filter(isAlive);
  const home = rules.follows(w, job);
  for (const p of people) hooks.addHeat?.(p, (n / 2) * home);
  const o = job.outfit !== null ? w.outfits[job.outfit] : undefined;
  if (o) hooks.outfitHeat?.(o, (n / 6) * home);
}

const YEARS: Record<JobDef['cat'], [number, number]> = { heist: [4, 15], theft: [1, 5], hustle: [0, 1], fix: [1, 3], muscle: [1, 4], paper: [2, 8], smuggling: [2, 8], politics: [0, 2], family: [1, 4] };

/** Caught. A man from the crew goes to Halloran; the player gets a decision about his own lawyer. */
export function pinch(c: Ctx, p: Person, def: JobDef, job: Job) {
  const { w, rng } = c;
  w.metrics.arrests++;
  const [lo, hi] = YEARS[def.cat];
  const raw = rng.int(lo, hi) + (def.federal && yearOf(w.day) >= def.federal ? 2 : 0);
  // an outfit's men are defended by the outfit's lawyers: the others' terms come out shorter than the player's would
  const years = p.id === w.player.charId ? raw : Math.ceil(raw * 0.6);
  if (!w.player.auto && hooks.arrested?.(c, p, job, years)) return;
  if (p.id === w.player.charId && !w.player.auto) { hooks.pinched?.(c, p, job, years); return; }
  // an outfit looks after its own: the lawyer, the bondsman and the judge's clerk, out of the stash
  const own = job.outfit !== null ? w.outfits[job.outfit] : undefined;
  const fee = Math.round(450 * inflation(w));
  // a man the player looks after: his lawyer is on the telephone before the sergeant has finished the paperwork
  const patron = p.id !== w.player.charId && fundCovers(w, p) ? me(w) : undefined;
  if (patron && patron.wealth >= fee && rng.chance(0.85)) {
    patron.wealth -= fee;
    (w.ledger ??= []).push({ day: w.day, line: `a lawyer for ${first(p)}`, amount: -fee });
    remember(w, p.id, patron.id, { kind: 'debt', act: 'bailed_out', w: 12 });
    hooks.addHeat?.(p, 6);
    return;
  }
  if (own && !own.dissolved && p.outfitId === own.id) {
    if (own.cash >= fee && rng.chance(0.7)) { own.cash -= fee; hooks.addHeat?.(p, 6); return; }
    if (rng.chance(0.25)) { hooks.addHeat?.(p, 8); return; }   // a judge who owes somebody a favour
  }
  const acquit = 0.3 + (has(p, 'didtime') ? 0.05 : 0) - (def.federal && yearOf(w.day) >= def.federal ? 0.1 : 0);
  if (years <= 0 || rng.chance(acquit)) { hooks.addHeat?.(p, 10); return; }
  hooks.sendToPrison?.(c, p, years, `${low(def.label)}`);
  // a man facing years thinks about who sent him
  const o = job.outfit !== null ? w.outfits[job.outfit] : undefined;
  if (o && p.id !== job.leader && !has(p, 'made') && loyalty(w, p.id, job.leader) < 5 && rng.chance(0.12)) hooks.openCase?.(c, o, `a man picked up for ${low(def.label)} started talking`);
}

/** The job happens. Returns the story. */
export function finishJob(c: Ctx, job: Job, fromBeat = false, worked?: Odds): string {
  const { w, rng } = c;
  const def = JOB[job.def];
  const leader = w.people[job.leader];
  const crew = job.crew.map((id) => w.people[id]).filter((x) => isAlive(x) && !isInside(w, x));
  const all = [leader, ...crew];
  const o = job.outfit !== null ? w.outfits[job.outfit] : undefined;
  const odds = worked ?? oddsOf(w, job);
  const a = def.approaches.find((x) => x.key === job.approach) ?? def.approaches[0];
  job.done = true;
  freeCrew(w, job);
  const r = job.roll ?? rng.next();
  let result: Job['result'] = job.fate ?? (job.sure ? (job.sure === 1 ? 'clean' : 'messy') : r < odds.p * 0.72 ? 'clean' : r < odds.p ? 'messy' : 'failed');
  const care = stack(cautionList(job.cautions));
  if (!job.fate && result === 'failed' && rng.chance(Math.max(0.02, 0.22 + (w.hoodState[job.hood]?.heat ?? 0) / 220 - coverIn(w, job.outfit, job.hood) * 0.2 + (def.danger > 0.2 ? 0.08 : 0) - care.bust + moodBust(moodOf(w, job.hood, job.outfit)) - (leader.id === w.player.charId ? 0 : 0.06)))) result = 'busted';
  // it was passed on wrong: what should have been quiet was not
  const muddled = job.garbled !== undefined && result === 'clean' ? P(w, job.garbled) : undefined;
  if (muddled) { result = 'messy'; w.metrics.garbled = (w.metrics.garbled ?? 0) + 1; }
  job.result = result;
  const mine = leader.id === w.player.charId;
  // other men's jobs make the street warm, not hot: there are a great many more of them than there are of yours
  const heat = (odds.heat * (result === 'messy' ? 1.6 : result === 'busted' ? 1.4 : 1) + (job.heatMod ?? 0)) * (mine ? 1 : NPC_HEAT);
  addJobHeat(c, job, heat);
  for (const x of all) x.scores = (x.scores ?? 0) + 1;
  let take = 0, taken: Person[] = [];
  const lines: string[] = [];
  if (result === 'clean' || result === 'messy') {
    w.metrics.jobsClean++;
    const [lo, hi] = odds.pay;
    take = Math.round((lo + (job.luck ?? rng.next()) * (hi - lo)) * (job.payMod ?? 1) * (result === 'messy' && !job.sure && !job.fate ? 0.8 : 1));
    job.take = take;
    if (!job.held) share(c, job, take, leader, crew, o);
    gainStanding(c, leader, def.respect);
    for (const x of crew) gainStanding(c, x, Math.max(1, Math.round(def.respect / 2)));
    if (a.menace) leader.rep.menace = Math.min(100, leader.rep.menace + a.menace);
    if (a.honour) leader.rep.honour = Math.max(-100, leader.rep.honour + a.honour);
    didItTogether(w, job, def, leader, crew);
    victimFx(c, job, def, leader, a, true);
    if (def.key === 'union_vote' && o) hooks.union?.(c, o);
    if (def.key === 'ballots' && o) hooks.election?.(c, o);
    if (def.key === 'inspector' && o) for (const v of w.venues) if (v.owner === o.id && v.hood === job.hood) v.heat = Math.max(0, v.heat - 15);
    if (def.key === 'driver' && o) { const boss = P(w, o.boss); if (boss && boss.id !== leader.id) remember(w, boss.id, leader.id, { kind: 'esteem', act: 'drove_for_me', w: 14 }); }
    lines.push(storyOf(w, job, def, a, leader, crew, job.held ? 0 : take, true));
    if (def.war) { const t = hooks.warJob?.(c, job, def, true); if (t) lines.push(t); }
    if (muddled) lines.push(muddleLine(c, muddled, leader));
    else if (result === 'messy' && !job.sure && !job.fate) {
      const tw = twistOf(job);
      const loud = [...(TALES[def.key]?.mess ?? []), ...(tw?.mess ?? [])].map((t) => fillTale(w, job, job.venue !== undefined ? w.venues.find((x) => x.id === job.venue) : undefined, '', leader, crew, a, t));
      lines.push(rng.pick(loud.length ? loud : ['It was not pretty. The street will be talking about it.', 'It went off, but loud. Too many people saw too much.', 'It worked, more or less. The precinct is very interested in the neighbourhood now.']));
    }
  } else {
    w.metrics.jobsFailed++;
    leader.standing = Math.max(0, leader.standing - 1);
    for (const x of crew) if (rng.chance(0.5)) remember(w, x.id, leader.id, { kind: 'slight', act: 'botched_job', w: 6 });
    const giver = P(w, job.by ?? job.giver);
    if (giver && isAlive(giver) && giver.id !== leader.id && (job.source === 'capo' || job.by !== undefined)) remember(w, giver.id, leader.id, { kind: 'slight', act: 'botched_job', w: 5 });
    victimFx(c, job, def, leader, a, false);
    lines.push(storyOf(w, job, def, a, leader, crew, 0, false));
    if (def.war) { const t = hooks.warJob?.(c, job, def, false); if (t) lines.push(t); }
    if (result === 'busted') {
      w.metrics.jobsBusted++;
      const careful = leader.id === w.player.charId ? 0 : 0.1;   // other men run when they hear the sirens, and know a back way
      const caught = job.nabbed ? all.filter((x) => job.nabbed!.includes(x.id)) : all.filter((x) => rng.chance((x.id === leader.id ? 0.5 : 0.6) - careful));
      if (!caught.length) caught.push(rng.pick(all));
      taken = caught;
      for (const x of caught) pinch(c, x, def, job);
      for (const x of caught) if (x.id !== leader.id && !caught.includes(leader)) remember(w, x.id, leader.id, { kind: 'slight', act: 'left_holding', w: 10 });
      lines.push(caught.length === 1 && caught[0].id === leader.id ? `The police were waiting. ${mine ? 'You' : first(leader)} went to Halloran in the back of a van.` : `The police were waiting. ${Cap(listNames(caught.map((x) => x.id === w.player.charId ? 'you' : caught.filter((y) => y.first === x.first).length > 1 ? `${x.first} ${x.last}` : first(x))))} went to Halloran in the back of a van.`);
    }
    if (!job.fate && def.danger > 0.1 && rng.chance(def.danger * 0.6 * care.hurt)) { const x = rng.pick(all); x.health -= rng.int(10, 40); if (x.health <= 0 && hooks.die) { const where = jobPlace(w, job); hooks.die(c, x, 'killed on a job', { place: where, scene: 'job', job: job.def }); lines.push(jobDeathLine(rng, w, x, x.id === w.player.charId, where)); } else lines.push(`${x.id === w.player.charId ? 'You' : first(x)} came home hurt.`); }
  }
  const sent = job.by === w.player.charId && !mine ? ext.sentOver(c, job, taken) ?? sentAfter(c, job, result, leader, taken) : sentAfter(c, job, result, leader, taken);
  if (sent) lines.push(sent);
  return afterwards(c, job, def, a, result, leader, crew, all, o, take, lines, fromBeat);
}

/** Everything that follows a job whoever did it and however it was settled: the crew, the street, what was learned, what was left lying
 *  about, and the paper. `print` is what the paper says when the night was played out and there is more to tell. */
function afterwards(c: Ctx, job: Job, def: JobDef, a: JobApproach, result: NonNullable<Job['result']>, leader: Person, crew: Person[], all: Person[], o: Outfit | undefined, take: number, lines: string[], fromBeat: boolean, print?: { head: string; text: string }): string {
  const { w } = c;
  const mine = leader.id === w.player.charId;
  if (mine) for (const x of crew) (w.player.set ??= {})[x.id] = (w.player.set?.[x.id] ?? 0) + 1;
  crewAfter(c, job, def, result, leader, crew, take);
  noteJob(w, job, all);
  if (mine && job.outfit !== null) { const m = moodFrom(def, a, result); hooks.sentiment?.(w, job.hood, job.outfit, m.respect, m.fear); }
  if (mine) { const t = applyMark(c, job, leader); if (t) lines.push(t); }
  // the work is where a man learns the work
  const taught = learnFromJob(c, def, needOf(def, a), leader, crew, result === 'clean' || result === 'messy', jobNoun(def.key));
  if (mine) lines.push(...taught);
  if (mine && o) { const t = trespass(c, job, def, result, leader, o); if (t) lines.push(t); }
  if (mine) leaveLead(c, job, def, result, leader, crew);
  // the police keep what they find in the car and under the seat; a bad night costs a car now and then
  if (mine) for (const l of kitAfterJob(c, leader, def, result)) lines.push(l);
  for (const x of crew) if (x.cutout && x.cutout.by === leader.id) { x.cutout.jobs++; x.cutout.lastJob = w.day; x.cutout.nerves = Math.min(100, x.cutout.nerves + 8 + def.danger * 40 + (result === 'busted' ? 15 : 0)); }
  if (mine) lines.push(...ext.jobOver(c, job));
  const text = lines.join(' ');
  job.text = text;
  const big = ((def.cat === 'heist' && (result === 'clean' || result === 'messy')) || (result === 'busted' && def.cat === 'heist')) && (mine || result === 'busted' || take >= 1200 * inflation(w));
  if (big) chron(w, { kind: 'score', head: print?.head ?? headline(def, w, job), text: print?.text ?? publicStory(w, job, def, take, result), people: [], houses: [], weight: take > 20000 ? 4 : 3, public: true });
  const sentByYou = job.by === w.player.charId && !mine;
  if (mine || sentByYou) {
    chron(w, { kind: 'action', head: jobLine(w, job), text, people: [leader.id, ...job.crew], houses: [leader.houseId], weight: 1, public: false });
    if (!fromBeat && raiseFn) raiseFn(c, 'job_done', { job: job.id, cat: JOB[job.def].cat });
  }
  return text;
}

/** The crew: men who pulled something off together. Other men's crews work together month after month: what they feel for one another is
 *  one bond that grows, kept between the leader and each man, and never a page of memories for every pair. */
function didItTogether(w: World, job: Job, def: JobDef, leader: Person, crew: Person[]) {
  const mine = leader.id === w.player.charId;
  const habit = mine ? 0 : 5 * YEAR;
  for (const x of crew) {
    remember(w, x.id, leader.id, { kind: 'esteem', act: 'pulled_off_job', w: 6 + def.respect * 1.5, stack: habit });
    remember(w, x.id, leader.id, { kind: 'bond', act: 'worked_together', w: 5, stack: habit });
    remember(w, leader.id, x.id, { kind: 'bond', act: 'worked_together', w: 4, stack: habit });
    if (mine) for (const y of crew) if (y.id !== x.id) remember(w, x.id, y.id, { kind: 'bond', act: 'worked_together', w: 3 });
  }
  const giver = P(w, job.by ?? job.giver);
  if (giver && isAlive(giver) && giver.id !== leader.id && !crew.includes(giver)) remember(w, giver.id, leader.id, { kind: 'esteem', act: (job.source === 'capo' || job.by !== undefined) ? 'kicked_up' : 'pulled_off_job', w: 6 });
}

/** A score that was played out on the floor (sim/heist/): what the dice would have said is already known. */
export interface Played {
  result: 'clean' | 'messy' | 'failed' | 'busted';
  take: number; heat: number;
  /** Every man who has an envelope coming, and how heavy it is: 1 is as agreed. The dead and the taken have one too, and it goes to their people. */
  env: Record<number, number>;
  /** The part of the take the house is told about. */
  told: number;
  /** Who the police have. */
  caught: number[];
  lines: string[];
  print?: { head: string; text: string };
  /** The wounds, the dead and everything else, once the money has been shared out. Says anything more there is to say. */
  then: () => string[];
}
/** A night that was played: the same accounts as finishJob, with the result the player made instead of one the dice did. Returns the story. */
export function finishScore(c: Ctx, job: Job, pd: Played): string {
  const { w, rng } = c;
  const def = JOB[job.def], a = def.approaches.find((x) => x.key === job.approach) ?? def.approaches[0];
  const leader = w.people[job.leader];
  const crew = job.crew.map((id) => w.people[id]).filter((x) => isAlive(x) && !isInside(w, x));
  const all = [leader, ...crew];
  const o = job.outfit !== null ? w.outfits[job.outfit] : undefined;
  job.done = true; job.result = pd.result;
  freeCrew(w, job);
  addJobHeat(c, job, pd.heat);
  for (const x of all) x.scores = (x.scores ?? 0) + 1;
  const came = pd.result === 'clean' || pd.result === 'messy';
  const lines = [...pd.lines];
  if (came) {
    w.metrics.jobsClean++;
    job.take = pd.take;
    share(c, job, pd.take, leader, crew, o, pd);
    gainStanding(c, leader, def.respect);
    for (const x of crew) gainStanding(c, x, Math.max(1, Math.round(def.respect / 2)));
    if (a.menace) leader.rep.menace = Math.min(100, leader.rep.menace + a.menace);
    if (a.honour) leader.rep.honour = Math.max(-100, leader.rep.honour + a.honour);
    didItTogether(w, job, def, leader, crew);
  } else {
    w.metrics.jobsFailed++;
    if (pd.result === 'busted') w.metrics.jobsBusted++;
    leader.standing = Math.max(0, leader.standing - 1);
    for (const x of crew) if (rng.chance(0.5)) remember(w, x.id, leader.id, { kind: 'slight', act: 'botched_job', w: 6 });
    const giver = P(w, job.giver);
    if (giver && isAlive(giver) && giver.id !== leader.id && job.source === 'capo') remember(w, giver.id, leader.id, { kind: 'slight', act: 'botched_job', w: 5 });
  }
  victimFx(c, job, def, leader, a, came);
  lines.push(...pd.then());
  for (const id of pd.caught) { const x = P(w, id); if (x && isAlive(x)) pinch(c, x, def, job); }
  return afterwards(c, job, def, a, pd.result, leader, crew.filter(isAlive), all.filter(isAlive), o, pd.take, lines, true, pd.print);
}

/** What the work does to the crew that did it: closer or further apart, a name for it, and a step toward what the capo asked for. */
function crewAfter(c: Ctx, job: Job, def: JobDef, result: Job['result'], leader: Person, crew: Person[], take: number) {
  const { w } = c;
  const lead = leadOf(leader), mine = leader.id === w.player.charId;
  if (!crewState(w, lead)) return;
  const good = result === 'clean' || result === 'messy';
  // other men of the crew work every month whatever is asked of them, so what they do counts for a part of it
  if (good) { noteWork(w, leader, def.cat, mine ? 1 : 0.3); towardAim(w, leader, 'work', 1); coolBy(w, leader, def.cat, job.hood); if (take > 0) towardAim(w, leader, 'cash', take); }
  if (!mine) return;
  for (const x of crew) sawHim(w, x);
  if (!crew.some((x) => leadOf(x) === lead)) return;
  bump(w, lead, (result === 'clean' ? 2 : result === 'messy' ? 1 : -1) + (good && job.cut === 'small' ? -3 : good && job.cut === 'big' ? 1 : 0));
}

/** Work on ground another outfit holds. A quiet night goes unremarked; a loud one gets about, and the men who hold the ground keep the account. */
function trespass(c: Ctx, job: Job, def: JobDef, result: Job['result'], leader: Person, o: Outfit): string | undefined {
  const { w, rng } = c;
  if (def.victim === 'rival' || def.war || o.turf.includes(job.hood) || !rules.trespass(w, job)) return undefined;
  const owner = groundOf(w, job.hood, o.id);
  if (!owner) return undefined;
  if (!rng.chance(result === 'clean' ? 0.1 : result === 'messy' ? 0.5 : 0.35)) return undefined;
  const loud = result === 'messy';
  (owner.grudges ??= {})[o.id] = (owner.grudges[o.id] ?? 0) + (loud ? 9 : 5);
  const boss = P(w, owner.boss);
  if (boss && isAlive(boss)) remember(w, boss.id, leader.id, { kind: 'slight', act: 'worked_our_ground', w: loud ? 9 : 5 });
  return `${cap(owner.name)} hold ${w.hoods[job.hood]?.name ?? 'that ground'}, and word of the work reached them. They have said nothing yet.`;
}

/** A loose end: a job of his that came off can leave another on the board, with its own account of where it came from. */
function leaveLead(c: Ctx, job: Job, def: JobDef, result: Job['result'], leader: Person, crew: Person[]) {
  const { w, rng } = c;
  if (!def.leads?.length) return;
  const came = result === 'clean' || result === 'messy';
  const board = boardOf(w);
  if (board.length > rules.boardMost) return;
  const o = leader.outfitId !== null ? w.outfits[leader.outfitId] : undefined;
  for (const l of def.leads) {
    if (!came && l.on !== 'any') continue;
    const to = JOB[l.def];
    if (!to || !liveDef(w, to, o) || board.some((x) => x.def === l.def)) continue;
    if (!rng.chance(l.chance)) continue;
    const hood = [job.hood, ...playerHoods(w, leader)].find((h) => placeFit(w, to, h, o) > 0);
    if (hood === undefined) continue;
    const mate = crew.find((x) => isAlive(x));
    const next = makeJob(c, to, leader, hood, mate ? 'crew' : 'tip', mate?.id, false, true);
    next.note = l.note;
    next.expires = w.day + rng.int(60, 110);
    noteSeen(w, next);
    return;
  }
}

function share(c: Ctx, job: Job, take: number, leader: Person, crew: Person[], o: Outfit | undefined, pd?: Played) {
  const { w } = c;
  let rest = take;
  if (o && leader.id !== o.boss) {
    const up = Math.round((pd ? pd.told : take * (job.told ?? 1)) * rateOf(o, leader.rank === 'capo' ? leader.id : leader.capo));
    o.cash += up; rest -= up;
    const capo = P(w, leader.capo);
    if (capo && isAlive(capo) && capo.id !== leader.id && capo.id !== job.by && (job.source === 'capo' || rest > 2000)) { const k = Math.round(rest * 0.1); capo.wealth += k; rest -= k; }
  } else if (o) { o.cash += Math.round(take * 0.5); rest -= Math.round(take * 0.5); }
  const sender = P(w, job.by);
  if (sender && isAlive(sender) && sender.id !== leader.id) {
    const k = Math.round(rest * SENT_CUT); sender.wealth += k; rest -= k; job.byTake = k;
    if (sender.id === w.player.charId && k) (w.ledger ??= []).push({ day: w.day, line: `your cut of what ${nm(leader)} brought in`, amount: k });
  }
  const wt = (x: Person) => (x.id === leader.id ? 1 : job.cut === 'big' ? 1.5 : job.cut === 'small' ? 0.5 : 1) * (pd?.env[x.id] ?? 1);
  const tot = [leader, ...crew].reduce((n, x) => n + wt(x), 0);
  for (const x of [leader, ...crew]) {
    let s = Math.round(rest * wt(x) / tot);
    // the man he is with has a small piece of it
    const over = pieceTo(w, x);
    if (over && s > 0) { const k = Math.round(s * PIECE); s -= k; over.wealth += k; if (over.id === w.player.charId && k) (w.ledger ??= []).push({ day: w.day, line: `your piece of what ${nm(x)} earned`, amount: k }); }
    x.wealth += s;
    if (x.id === w.player.charId) (w.ledger ??= []).push({ day: w.day, line: `your end of ${jobNoun(job.def)}`, amount: s });
  }
}

function victimFx(c: Ctx, job: Job, def: JobDef, leader: Person, a: JobApproach, ok: boolean) {
  const { w, rng } = c;
  const v = P(w, job.target);
  const venue = job.venue !== undefined ? w.venues.find((x) => x.id === job.venue) : undefined;
  if (v && isAlive(v) && def.victim === 'civilian') {
    if (a.key === 'lean' || a.key === 'bat' || a.key === 'fists' || a.key === 'wife' || a.key === 'freeze') { if (ok && (a.key === 'bat' || a.key === 'fists' || a.key === 'wife')) hooks.beating?.(c, leader, v); remember(w, v.id, leader.id, { kind: 'dread', act: 'threatened', w: 18 }); }
    else remember(w, v.id, leader.id, { kind: 'slight', act: 'squeezed', w: 8 });
    if (a.key === 'wife') for (const k of closeKin(w, v)) if (isAlive(k)) remember(w, k.id, leader.id, { kind: 'wound', act: 'beat_kin', w: 20, victim: v.id });
    if (rng.chance(has(v, 'honest') ? 0.3 : 0.06)) hooks.addHeat?.(leader, 8);
  }
  if (def.victim === 'rival' && venue && venue.owner !== undefined && job.outfit !== null) {
    const rival = w.outfits[venue.owner];
    if (rival && ok) { (rival.grudges ??= {})[job.outfit] = (rival.grudges[job.outfit] ?? 0) + 10; venue.closedUntil = Math.max(venue.closedUntil ?? 0, w.day + rng.int(7, 30)); hooks.sentiment?.(w, venue.hood, job.outfit, 0, 3); }
  }
  if (def.victim === 'shop' && venue && ok && (def.key === 'torch' || a.key === 'burn')) { venue.closedUntil = w.day + rng.int(90, 240); venue.tier = Math.max(1, venue.tier - 1); }
  if (def.victim === 'boxer' && v && isAlive(v)) remember(w, v.id, leader.id, { kind: a.key === 'scare' ? 'dread' : 'debt', act: a.key === 'scare' ? 'threatened' : 'paid_off', w: 12 });
}

// ---------------------------------------------------------------- the writing

export const OPEN: Record<string, string[]> = {
  tough: ['You went in first. You always go in first.', 'There is no clever way to do it, and you did not look for one.', 'You did it the way you were taught on the street: fast, and without discussion.'],
  brain: ['You had walked it twice the week before, and timed the lights.', 'You had planned it on the back of a menu, down to the minute.', 'Everything that could go wrong had been thought about, and most of it had an answer.'],
  suit: ['You read the paperwork twice and found the place where nobody was looking.', 'It was a matter of knowing which signature mattered.', 'You treated it like a business, because it is one.'],
  charmer: ['You talked your way in, and nobody thought to stop a man who smiled like that.', 'Half of it was done before anybody realised it had started, because you were talking.', 'People like you. It is the most useful thing about you.'],
  ghost: ['Nobody saw you arrive and nobody saw you leave.', 'You were the kind of man nobody looks at twice, which was the point.', 'Quiet, careful, and gone by morning.'],
};

function storyOf(w: World, job: Job, def: JobDef, a: JobApproach, leader: Person, crew: Person[], take: number, ok: boolean): string {
  const rng = { pick: <T,>(xs: T[]) => xs[(job.id * 7 + xs.length) % xs.length] };
  const you = leader.id === w.player.charId;
  const v = job.venue !== undefined ? w.venues.find((x) => x.id === job.venue) : undefined;
  const where = v ? `${v.name} on ${v.street}` : w.hoods[job.hood]?.name ?? 'the neighbourhood';
  const crewS = crew.length ? `${crew.map((x) => first(x)).join(' and ')} ${crew.length === 1 ? 'was' : 'were'} with ${you ? 'you' : him(leader)}.` : '';
  const open = you ? rng.pick(OPEN[archetype(leader)]) : '';
  // how this kind of work ends, in its own words: for the way in that was taken, and for the premise it was
  const tale = TALES[def.key], tw = twistOf(job);
  const fill = (t: string) => fillTale(w, job, v, where, leader, crew, a, t);
  if (!ok) {
    const lost = [...(tale?.fail ?? []), ...(tw?.fail ?? [])];
    const fails = lost.length ? lost.map(fill) : [`${def.label} at ${where} came to nothing.`, `It went wrong at ${where}, the way these things go wrong: all at once.`, `Nothing came of ${low(def.label)} at ${where} except a long night.`];
    return `${open} ${crewS} ${rng.pick(fails)}`.replace(/\s+/g, ' ').trim();
  }
  const money = take > 0 ? `$${take.toLocaleString()} came off it.` : '';
  const won = [...(tale?.win[a.key] ?? tale?.win['*'] ?? []), ...(tw?.win ?? [])];
  const line = won.length ? rng.pick(won.map(fill)) : `${cap(jobNoun(def.key))} at ${where} went the way you planned it: ${low(a.label)}.`;
  return `${open} ${crewS} ${line} ${money} ${tw?.after ? fill(tw.after) : ''}`.replace(/\s+/g, ' ').trim();
}

/** The blanks in a line about how a job ended. */
function fillTale(w: World, job: Job, v: Venue | undefined, where: string, leader: Person, crew: Person[], a: JobApproach, t: string): string {
  const you = leader.id === w.player.charId;
  return t.replace(/\{where\}/g, where).replace(/\{street\}/g, v?.street ?? streetOf(w, job.hood)).replace(/\{place\}/g, v?.name ?? 'the place')
    .replace(/\{hood\}/g, w.hoods[job.hood]?.name ?? 'the neighbourhood').replace(/\{owner\}/g, keeperName(w, v))
    .replace(/\{leader\}/g, you ? 'you' : first(leader)).replace(/\{crew1\}/g, crew[0] ? first(crew[0]) : you ? 'a friend' : first(leader))
    .replace(/\{giver\}/g, P(w, job.giver) ? first(P(w, job.giver)!) : 'a friend').replace(/\{approach\}/g, low(a.label))
    .replace(/(^|[.!?] )([a-z])/g, (_m, x: string, y: string) => x + y.toUpperCase());
}

const WENT: Record<NonNullable<Job['result']>, string> = { clean: 'it went clean', messy: 'it was messy', failed: 'nothing came of it', busted: 'the police were there', called_off: 'called off', lapsed: 'nobody went' };
/** What the player's own list calls it: which job, where, and how it went. */
const jobLine = (w: World, job: Job) => `${cap(jobNoun(job.def))}${w.hoods[job.hood] ? ` in ${w.hoods[job.hood].name}` : ''}: ${WENT[job.result ?? 'failed']}`;
function headline(def: JobDef, w: World, job: Job): string {
  const h = w.hoods[job.hood]?.name ?? 'the city';
  const k: Record<string, string> = { payroll: `Payroll taken in ${h}`, bank: `Bank robbed in ${h}`, armored: 'Armoured car taken', jeweller: `Jewel robbery in ${h}`, loft: 'Fur loft emptied', airfield: 'Cargo theft at Harrow Field', bonds: 'Bonds stolen' };
  return k[def.key] ?? (def.head ? def.head.replace(/\{hood\}/g, h) : `Robbery in ${h}`);
}
function publicStory(w: World, job: Job, def: JobDef, take: number, result: Job['result']): string {
  const h = w.hoods[job.hood]?.name ?? 'the city';
  const n = jobNoun(def.key).replace(/^the /, '');
  if (result === 'busted') return `Detectives were waiting in ${h} when men came for the ${n}. Arrests were made.`;
  return `${cap(jobNoun(def.key))} in ${h}: ${take > 0 ? `$${take.toLocaleString()} gone, by the police estimate,` : 'nothing taken, by the police estimate,'} and no arrests. The detective bureau says it has leads. Nobody on ${h} believes it.`;
}

// ---------------------------------------------------------------- the rest of the city works too

/** Men who go looking for a job in a month, across all the rival outfits, at most. About a third of them look the work over and
 *  pass on it (the odds are not good enough), so the city does about two thirds of this a month: a pace the player can feel, and
 *  that the world can afford to keep up for a hundred years. */
const NPC_BUDGET = 30;
/** How much of a job's heat reaches the street when it is somebody else's. */
const NPC_HEAT = 0.12;
const NPC_RATE: Record<string, number> = { associate: 0.2, soldier: 0.24, capo: 0.2, underboss: 0.05, consigliere: 0.03, boss: 0.02 };
const EAGER: Record<string, number> = { climber: 1.6, greedy: 1.3, crooked: 1.2, sharp: 1.15, hotblooded: 1.1, lonewolf: 1.1, honest: 0.7, devout: 0.85, familyman: 0.85, sickly: 0.6, slow: 0.8, patient: 0.9 };

/** How likely a man is to go out and do a job this month, before the city's budget is shared out: his rank, his hands, his
 *  appetite, his age, and whether his outfit is short of money. */
function npcRate(w: World, x: Person, o: Outfit): number {
  let r = NPC_RATE[x.rank] ?? 0;
  const a = age(w, x);
  if (r <= 0 || a < 18) return 0;
  if (a > 55) r *= a > 65 ? 0.2 : 0.6;
  for (const t of x.traits) r *= EAGER[t] ?? 1;
  const avg = SKILLS.reduce((n, k) => n + skill(x, k), 0) / SKILLS.length;
  // the budget goes to the men who are good at it: a sharp, hungry soldier is out several times a year, a clumsy one hardly at all.
  // (A steep curve, so the looking goes to the men who will say yes: a few names do most of the work, as they do in a real city.)
  r *= Math.pow(0.55 + Math.max(0, avg - 3) * 0.17, 4);
  if (x.traits.includes('diligent')) r *= 1.2;
  if (x.traits.includes('lazy') || x.traits.includes('coward')) r *= 0.75;
  if (o.cash < 1500) r *= 1.35;
  if ((x.heat ?? 0) > 40) r *= 0.6;
  // a crew that has been asked for something goes out more: that is what being asked means
  const aim = crewState(w, leadOf(x))?.aim;
  if (aim && (aim.kind === 'work' || aim.kind === 'cash' || aim.kind === 'cool')) r *= 3;
  return r;
}

/** A rival's standing from a job comes the way the player's does: all of a deed's worth up to a name, then less and less, and no
 *  more than a month's allowance before the rest counts for a sliver. The player's own is eased by the daily governor. */
function gainStanding(c: Ctx, x: Person, raw: number) {
  const { w, rng } = c;
  if (x.id === w.player.charId) { x.standing = Math.min(100, x.standing + raw); return; }
  const month = Math.floor(w.day / 30);
  if (!x.sg || x.sg[0] !== month) x.sg = [month, 0];
  const want = raw * worth(x.standing);
  const room = Math.max(0, allowance(x.standing) - x.sg[1]);
  const eff = Math.min(want, room) + Math.max(0, want - room) * 0.02;
  x.sg[1] += eff;
  const whole = Math.floor(eff) + (rng.chance(eff - Math.floor(eff)) ? 1 : 0);
  x.standing = Math.min(100, x.standing + whole);
}

/** Monthly: the other outfits' men go out and work, at a pace the player can feel. A man who is good with his hands and hungry
 *  does it often; a big score makes the papers; a bad one sends somebody to Halloran. Cheap on purpose, and budgeted. */
export function aiScoresMonthly(c: Ctx) {
  const { w, rng } = c;
  const pool = new Map<number, Person[]>();
  const away = outNow(w);
  const cands: { x: Person; o: Outfit; r: number }[] = [];
  let total = 0;
  for (const o of Object.values(w.outfits)) {
    if (o.dissolved) continue;
    const ready = members(w, o).filter((x) => x.id !== w.player.charId && !isInside(w, x) && !away.has(x.id) && (x.rank === 'capo' || x.rank === 'soldier' || x.rank === 'associate'));
    if (!ready.length) continue;
    pool.set(o.id, ready);
    for (const x of ready) { const r = npcRate(w, x, o); if (r > 0) { cands.push({ x, o, r }); total += r; } }
  }
  if (!cands.length) return;
  const k = Math.min(1, NPC_BUDGET / total);
  for (const { x, o, r } of cands) if (rng.chance(r * k)) npcJob(c, x, o, pool.get(o.id)!);
}

/** How often a captain keeps off the street and sends a man: the careful, the old and the greedy do; the proud and the hard-blooded go in person. */
const CLEAR: Record<string, number> = { paranoid: 0.2, patient: 0.15, familyman: 0.1, greedy: 0.1, sickly: 0.2, humble: 0.05, oldschool: 0.1, sharp: 0.05, hotblooded: -0.2, proud: -0.1, cruel: -0.1, gambler: -0.1, lonewolf: -0.25, climber: -0.1, hardened: -0.1, hero: -0.15 };
function staysClear(w: World, x: Person): number {
  let p = 0.4 + (age(w, x) - 40) * 0.01;
  for (const t of x.traits) p += CLEAR[t] ?? 0;
  return Math.max(0.08, Math.min(0.9, p));
}

function npcJob(c: Ctx, leader: Person, o: Outfit, men: Person[]) {
  const { w, rng } = c;
  const aim = crewState(w, leadOf(leader))?.aim;
  const hoods = [leader.hood, ...(o.turf.length ? rng.shuffle(o.turf.slice()).slice(0, 2) : [])];
  if (aim?.kind === 'cool' && aim.hood !== undefined && !hoods.includes(aim.hood)) hoods.push(aim.hood);
  // the work a man does for himself: not the family's, not politics, not the work that only exists in a war
  const defs = weightedDefs(w, leader, hoods, o, (d) => d.cat !== 'family' && d.cat !== 'politics' && !d.war);
  const lean = aimCats(w, leadOf(leader));
  const pick = rng.weighted(defs, (x) => x.wt * (lean.includes(x.def.cat) ? (aim?.kind === 'cool' && x.hood === aim.hood ? 6 : 2.5) : 1));
  if (!pick) return;
  const job = makeJob(c, pick.def, leader, pick.hood, 'own', undefined, true);
  job.player = false;
  const mates = men.filter((x) => x.id !== leader.id && (x.capo === leader.id || x.capo === leader.capo));
  // a captain who keeps clear sends one of his own and takes his piece; a hard, proud, restless one goes himself
  const dep = leader.rank === 'capo' ? mates.filter((x) => x.capo === leader.id && (x.rank === 'soldier' || x.rank === 'associate')).sort((x, y) => (y.scores ?? 0) - (x.scores ?? 0))[0] : undefined;
  if (dep && rng.chance(staysClear(w, leader))) {
    job.by = leader.id; job.leader = dep.id;
    if (seriousWork(pick.def)) job.garbled = whoMuddled(c, relay(w, leader, dep));
    job.crew = rng.shuffle(mates.filter((x) => x.id !== dep.id)).slice(0, rng.int(pick.def.crew[0], pick.def.crew[1])).map((x) => x.id);
  } else job.crew = rng.shuffle(mates).slice(0, rng.int(pick.def.crew[0], pick.def.crew[1])).map((x) => x.id);
  const aps = pick.def.approaches.filter((a) => !a.need && !a.twist && !(a.from && yearOf(w.day) < a.from));
  // a man picks the way he has the best chance with, and passes on a job he would probably lose
  let best = aps[0] ?? pick.def.approaches[0], bp = -1, bo: Odds | undefined;
  for (const a of aps) { const o2 = oddsOf(w, job, a.key, job.crew, 'even', []); if (o2.p > bp) { bp = o2.p; best = a; bo = o2; } }
  if (bp >= 0 && bp < 0.55) { const i = (w.jobs ?? []).lastIndexOf(job); if (i >= 0) w.jobs!.splice(i, 1); return; }
  job.approach = best.key;
  job.started = w.day; job.due = w.day; job.cut = 'even';
  w.metrics.aiScores++;
  // they are gone for a week or three, and whatever they mind at home is not minded
  const from = w.day + rng.int(0, 10);
  if (o.id !== w.people[w.player.charId]?.outfitId && (pick.def.danger > 0.06 || job.crew.length > 1)) sendOut(w, [job.leader, ...job.crew], from, from + rng.int(8, 20), job.hood);
  finishJob(c, job, false, bo);
  maybeTook(c, job, o);
  const i = (w.jobs ?? []).lastIndexOf(job);
  if (i >= 0) w.jobs!.splice(i, 1);
}

export { ROLE_LABEL };
