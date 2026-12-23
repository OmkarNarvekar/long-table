// From a job on the board to a building a man can walk about in: which plan it is, what is in it and what that is worth, who
// works there, and the men who are going. All of it comes out of the job's own dice, so the plan somebody studies on Monday is
// the building he breaks into on Friday, and looking at it changes nothing.
import { JOB, type JobApproach, type JobDef, type Role } from '../data/jobs';
import { TRADE_KEYS } from '../data/trades';
import { labelOf, oddsOf, streetOf } from '../jobs';
import { KITS } from '../kit';
import { Rng, seedRng } from '../rng';
import { nm } from '../text';
import { tradeLevel } from '../trades';
import type { Job, Person, SkillKey, World } from '../types';
import { yearOf } from '../calendar';
import { age, closeKin, ensureIndex, has, isAlive, isInside, isLawman, P, skill, type Ctx } from '../world';
import { mirror, PLANS } from './plans';
import type { FolkKind, Man, Place, Plan, Post, Score, Way } from './types';
import { WAYS } from './ways';
import type { NightIn } from './night';

const me = (w: World) => w.people[w.player.charId];

/** Is this the sort of work that is drawn, walked and played? The big scores are; an evening's errand is not. */
export const isScore = (job: Job | undefined): job is Job => !!job && JOB[job.def]?.cat === 'heist' && JOB[job.def].approaches.some((a) => WAYS[`${job.def}.${a.key}`]);
export const waysIn = (job: Job): JobApproach[] => JOB[job.def].approaches.filter((a) => (!a.twist || a.twist === job.twist) && WAYS[`${job.def}.${a.key}`]);
export const wayOf = (job: Job, approach?: string): Way => WAYS[`${job.def}.${approach ?? ''}`] ?? WAYS[`${job.def}.${waysIn(job)[0].key}`];
export const approachOf = (job: Job, key?: string): JobApproach => JOB[job.def].approaches.find((a) => a.key === key) ?? waysIn(job)[0];

const seedOf = (job: Job) => (Math.imul(job.id + 11, 2654435761) ^ Math.imul(job.offered + 3, 40503) ^ (job.hood * 7919)) >>> 0;
const MAKERS = ['Harriman', 'Colby', 'Ostrander', 'Tiverton', 'Blackwell', 'Marchbanks'];

/** The file on a job: the one that has been started, or a clean one. Reading it does nothing. */
export function scoreOf(w: World, job: Job): Score {
  if (job.score) return job.score;
  const seed = seedOf(job), r = new Rng(seedRng(seed));
  const v = job.venue !== undefined ? w.venues.find((x) => x.id === job.venue) : undefined;
  return { v: 1, seed, title: labelOf(job), street: v?.street ?? streetOf(w, job.hood), maker: r.pick(MAKERS), known: {}, have: {}, wary: 0, legs: [], notes: [], real: {}, worth: 0 };
}
/** The file, opened for good: the watchman and whoever keeps the keys are people of the neighbourhood from now on. */
export function openScore(w: World, job: Job): Score {
  if (job.score) return job.score;
  const s = scoreOf(w, job);
  s.real = whoWorksThere(w, job, s);
  return (job.score = s);
}
/** People of the neighbourhood who could be the watchman and the manager. Picked by the job's dice from whoever lives there now. */
function whoWorksThere(w: World, job: Job, s: Score): Score['real'] {
  const r = new Rng(seedRng(s.seed ^ 0x5bd1e995));
  const idx = ensureIndex(w);
  const near: Person[] = [];
  for (const id of idx.alive) { const p = w.people[id]; if (p.hood === job.hood && p.outfitId === null && p.rank === 'none' && p.houseId !== w.player.houseId && !isLawman(w, p) && !isInside(w, p) && p.father !== w.player.charId) near.push(p); }
  const old = (a: number, b: number, sex?: 'm' | 'f') => near.filter((p) => { const y = age(w, p); return y >= a && y <= b && (!sex || p.sex === sex); });
  const house = JOB[job.def].key === 'gallery';
  const v = job.venue !== undefined ? w.venues.find((x) => x.id === job.venue) : undefined;
  const keeper = v && JOB[job.def].key === 'jeweller' ? P(w, v.proprietor) : undefined;
  const boss = keeper && isAlive(keeper) && keeper.outfitId === null ? keeper : pickOf(r, house ? old(48, 88, 'f') : old(34, 66));
  const watch = pickOf(r, old(42, 72, 'm').filter((p) => p.id !== boss?.id));
  for (const p of [boss, watch]) if (p && p.tier !== 'full') { p.tier = 'full'; idx.full.add(p.id); }
  return { ...(watch ? { watch: watch.id } : {}), ...(boss ? { boss: boss.id } : {}) };
}
const pickOf = (r: Rng, xs: Person[]): Person | undefined => (xs.length ? xs[Math.floor(r.next() * xs.length)] : undefined);

// ---------------------------------------------------------------- the money

/** What is in the place by this way in, if all of it comes out. It is somewhere in what the job was said to pay, and which end of that is fixed from the start. */
export function worthOf(w: World, job: Job, s: Score, approach: string): number {
  const [lo, hi] = oddsOf(w, job, approach, [], 'even').pay;
  const q = 0.25 + new Rng(seedRng(s.seed ^ 0x9e3779b9)).next() * 0.6;
  return Math.round((lo + (hi - lo) * q) / 10) * 10;
}
/** The building for one way in, with money where the shares were. */
export function placeOf(w: World, job: Job, s: Score, approach: string): { place: Place; worth: number } {
  const way = wayOf(job, approach);
  const raw = PLANS[way.t]();
  raw.fixes.push(...structuredClone(way.fixes ?? []));
  const worth = worthOf(w, job, s, approach);
  // a way in goes for some of what is there: the part it goes for is what the job was said to pay
  const goes = raw.fixes.filter((f) => f.goods && (way.want ? way.want.includes(f.id) : !f.extra));
  const sum = goes.reduce((n, f) => n + f.goods!.each, 0) || 1;
  for (const f of raw.fixes) if (f.goods) f.goods.each = Math.max(1, Math.round((worth * f.goods.each) / sum / f.goods.u));
  const drawn = way.t !== 'street' && s.seed % 2 === 1 ? mirror(raw) : raw;
  return { place: drawn, worth };
}

// ---------------------------------------------------------------- the men

const SKILLS: SkillKey[] = ['nerve', 'cunning', 'acumen', 'presence', 'discretion'];
export const levelsOf = (p: Person): Partial<Record<Role, number>> => { const out: Partial<Record<Role, number>> = {}; for (const r of TRADE_KEYS) { const l = tradeLevel(p, r); if (l) out[r] = l; } return out; };

/** Whom each post wants: a trade, and the head for it. */
export const POST: Record<Post, { n: string; say: string; role: Role; or?: Role; sk: SkillKey }> = {
  lead: { n: 'Leads', say: 'talks, and decides', role: 'talker', or: 'gun', sk: 'presence' },
  locks: { n: 'Locks', say: 'doors, wires and the box', role: 'mechanic', sk: 'cunning' },
  bags: { n: 'Bags', say: 'fills and carries', role: 'muscle', sk: 'nerve' },
  watch: { n: 'Lookout', say: 'stands where he can see', role: 'eyes', sk: 'discretion' },
  wheel: { n: 'Wheel', say: 'stays with the car', role: 'wheelman', sk: 'nerve' },
  mind: { n: 'The room', say: 'keeps the people quiet', role: 'gun', or: 'muscle', sk: 'presence' },
};
export const fitFor = (p: Person, post: Post): number => { const q = POST[post]; return Math.max(tradeLevel(p, q.role), q.or ? tradeLevel(p, q.or) - 0.5 : 0) * 5 + skill(p, q.sk) * 0.5; };

/** Who stands where when nobody has said: the scarce trades first, and the player leads unless there is nobody else for the door or the wheel. */
export function postsFor(way: Way, you: Person, crew: Person[]): Record<number, Post> {
  const men = [you, ...crew];
  const list = way.posts.slice(0, Math.max(1, men.length));
  while (list.length < men.length) list.push('bags');
  const out: Record<number, Post> = {};
  const left = new Set(men);
  const order: Post[] = ['wheel', 'locks', 'watch', 'mind', 'lead', 'bags'];
  for (const post of [...list].sort((a, b) => order.indexOf(a) - order.indexOf(b))) {
    let top: Person | undefined, v = -99;
    for (const p of left) {
      const f = fitFor(p, post) + (p === you ? (post === 'lead' ? 9 : post === 'locks' && way.posts[0] === 'locks' ? 0 : -4) : 0);
      if (f > v) { v = f; top = p; }
    }
    if (top) { out[top.id] = post; left.delete(top); }
  }
  return out;
}

export function manOf(w: World, p: Person, post: Post, men: Person[]): Man {
  const sk = Object.fromEntries(SKILLS.map((k) => [k, skill(p, k)])) as Record<SkillKey, number>;
  const twin = men.filter((x) => x.first === p.first).length > 1;
  const kin = closeKin(w, p).filter((k) => men.some((x) => x.id === k.id)).map((k) => k.id);
  const seen = Math.min(4, p.scores ?? 0);
  return {
    id: p.id, n: twin ? `${p.first} ${p.last[0]}.` : p.first, ...(p.id === w.player.charId ? { you: 1 as const } : {}), sex: p.sex, post, lv: levelsOf(p), sk, tr: [...p.traits], ...(kin.length ? { kin } : {}),
    x: 0, y: 0, r: '', st: 'in', load: 0, v: 0, hurt: p.health < 35 ? 1 : 0, calm: Math.max(35, Math.min(95, Math.round(54 + (sk.nerve - 8) * 4 + seen * 3 + (has(p, 'veteran') ? 8 : 0) - (has(p, 'drinker') || has(p, 'addict') ? 6 : 0)))), did: p.health < 35 ? { sore: 1 } : {},
  };
}

// ---------------------------------------------------------------- the car, and the police

/** What it will hold and how it goes: his own car if he keeps one, the clean one somebody found, or a cousin's. */
export function carOf(w: World, s: Score): { cap: number; fast: number; n: string } {
  const k = w.player.spend?.car;
  const own = k && k !== 'boat' ? KITS[k] : undefined;
  if (s.have.car) return { cap: k === 'truck' ? 90 : 48, fast: k === 'fast' || k === 'hidden' ? 2 : 1, n: k === 'truck' ? 'your truck, with somebody else\'s plates on it' : 'a clean car, that nobody will miss until Monday' };
  if (own) return { cap: k === 'truck' ? 90 : k === 'hidden' ? 48 : 44, fast: k === 'fast' || k === 'hidden' ? 2 : 0, n: `${own.label.replace(/^A /, 'your ').replace(/^An /, 'your ').replace(' of your own', '')}` };
  return { cap: 42, fast: 0, n: 'a borrowed car' };
}

/** What his own gun is worth to him when it is a matter of guns, in hundredths. */
export const PIECE: Record<string, number> = { shotgun: 8, automatic: 6, tommy: 12, carbine: 10, silenced: 5 };

export interface Response { minutes: number; men: number; blind: boolean; hot: boolean; captain?: number; beat?: number; word: string; shoot: number; lead: number }
/** How the precinct would answer. The police have their own rules for this (force/response.ts), bound in at the start; without them it is a car and four men. */
export const law: {
  response: (w: World, hood: number, outfit: number | null) => Response;
  /** A policeman was hurt or killed, once for each. */
  hurt?: (c: Ctx, o: { hood: number; outfit: number | null; by?: Person; dead: boolean; place?: string; seen?: boolean }) => void;
  /** The quiet night a captain promised has been used. */
  spent?: (c: Ctx, hood: number, outfit: number | null) => void;
} = {
  response: (w, hood) => { const rich = (w.hoods[hood]?.wealth ?? 2) >= 3; const m = rich ? 5 : 7; return { minutes: m, men: 4, blind: false, hot: false, word: `The precinct is about ${m} minutes away, and sends a car with four men in it.`, shoot: 0.35, lead: 0 }; },
};

/** What anybody in the building is called by the men who are robbing it, and who he really is. */
const BOSS: Record<string, string> = { shop: 'the jeweller', bank: 'the manager', plant: 'the paymaster', house: 'the widow', track: 'the cash room manager', depot: 'the superintendent', loft: 'the furrier', freight: 'the night manager' };
export function namer(w: World, s: Score, t: string): NightIn['name'] {
  return (k: FolkKind, sex) => {
    if (k === 'boss') { const p = P(w, s.real.boss); return { n: BOSS[t] ?? 'the owner', ...(p && isAlive(p) ? { name: nm(p), pid: p.id, sex: p.sex } : { sex }) }; }
    if (k === 'watch') { const p = P(w, s.real.watch); return { n: 'the watchman', ...(p && isAlive(p) ? { name: nm(p), pid: p.id, sex: p.sex } : { sex }) }; }
    return { n: '', sex };
  };
}
export const yearNow = (w: World) => yearOf(w.day);
export const youOf = me;
export type { JobDef, Plan };
