// Who is on the stairs. Everybody who comes up them lives in the city, and has a reason to. If he sends them away, or keeps them waiting,
// they go to somebody else, and their paper is written by whoever that was.
import { He, he, him, his, nm } from '../../text';
import { age, ensureIndex, isInside } from '../../world';
import { jobNoun } from '../../jobs';
import { newcomer, somebody } from '../../somebody';
import { anew, era, free, isAlive, me, nid, P, yearOf, type Ctx, type Person, type World } from '../kit';
import { PAPERS, paperOf } from './data/papers';
import { BLAMED } from './data/blamed';
import { NATURES } from './data/foes';
import { fill, type Paper, type Want } from './kit';
import { foeOf, practiceOf, rung } from './state';
import type { CallerV2, FoeV2 } from './types';

export const NEVER = ['child', 'priest', 'bishop', 'judge', 'prosecutor', 'patrolman', 'sergeant', 'detective', 'captain', 'agent', 'warden', 'guard', 'official', 'lawyer', 'editor'];
const PLAIN = ['shopkeeper', 'clerk', 'baker', 'teacher', 'dockworker', 'seamstress', 'landlord', 'mechanic', 'teamster', 'laborer', 'factory', 'driver', 'carpenter', 'bricklayer', 'butcher', 'grocer', 'tailor', 'barber', 'hairdresser', 'waiter', 'waitress', 'cook', 'nurse', 'retired', 'homemaker'];
const busy = (w: World) => { const b = practiceOf(w)!; return [...b.waiting.flatMap((x) => [x.who, x.other]), ...b.deals.flatMap((d) => [d.client, d.other]), ...(w.v2?.court?.docket ?? []).map((d) => d.matter.who)]; };
const plain = (w: World, also?: (p: Person) => boolean) => (p: Person) => !NEVER.includes(p.role) && p.houseId !== w.player.houseId && (also?.(p) ?? true);
/** Somebody for the part. If nobody in the city does that for a living this year, somebody does something near it. */
function cast(c: Ctx, want: Want, not: (number | undefined)[]): Person {
  const { w } = c, o = { not, hood: me(w).hood }, base = { age: want.age, also: plain(w) };
  return (want.roles && somebody(c, { ...base, roles: want.roles }, o)) ?? somebody(c, { ...base, roles: PLAIN }, o) ?? newcomer(c, { role: 'shopkeeper', heritage: me(w).heritage, years: c.rng.int(Math.max(22, want.age[0]), Math.min(60, want.age[1])), hood: me(w).hood });
}
const grown = (w: World, p: Person) => p.children.map((k) => w.people[k]).filter((q) => q && free(w, q) && age(w, q) >= 18 && q.outfitId === null);
/** Somebody old, with grown children who are about. */
function oldOne(c: Ctx, p: Paper, not: Set<number | undefined>): [Person, Person] | undefined {
  const { w, rng } = c, xs: Person[] = []; for (const id of ensureIndex(w).alive) { const q = w.people[id]; if (age(w, q) >= p.def.client.age[0] && !not.has(id) && q.outfitId === null && plain(w)(q) && free(w, q) && grown(w, q).length) xs.push(q); }
  const who = rng.weighted(xs, (q) => (q.hood === me(w).hood ? 12 : 1) * (grown(w, q).length > 1 ? 4 : 1)); if (!who) return undefined; const kids = grown(w, who).sort((a, b) => a.born - b.born); return [who, kids[0]];
}
export const usualFee = (w: World, p: Paper) => era(w, p.def.fee * (0.8 + (practiceOf(w)!.name / 100) * 1.7));
/** Somebody with something to be written down. */
export function paperCaller(c: Ctx, want?: string): CallerV2 | undefined {
  const { w, rng } = c, b = practiceOf(w)!, y = yearOf(w.day), not = new Set(busy(w)), pool = PAPERS.filter((q) => q.open(y) && !q.def.crooked && !b.waiting.some((x) => x.paper === q.key));
  const p = want ? paperOf(want) : rng.weighted(pool, (q) => (q.def.weight ?? 1) * (b.seen.slice(-3).includes(q.key) ? 0.12 : 1)); if (!p || !p.open(y)) return undefined;
  const pair = p.def.heir ? oldOne(c, p, not) : undefined; if (p.def.heir && !pair) return undefined;
  const who = pair?.[0] ?? cast(c, p.def.client, [...not]), other = pair?.[1] ?? cast(c, p.def.other, [...not, who.id]); if (who.id === other.id) return undefined;
  return made(c, p, who, other);
}
export function made(c: Ctx, p: Paper, who: Person, other: Person): CallerV2 {
  const { w, rng } = c, words = { ...Object.fromEntries(Object.entries(p.def.words ?? {}).map(([k, v]) => [k, rng.pick([...v])])), age: String(age(w, who)) };
  return { id: nid(w), kind: 'paper', paper: p.key, who: who.id, other: other.id, fee: usualFee(w, p), until: w.day + rng.int(40, 70), t: fill(w, { c: who.id, o: other.id, f: other.id }, anew(c, `p:asks:${p.key}`, p.def.asks), words), hood: who.hood, words };
}

const SAYS = [
  '"They say that I was in on {crime}," {full} says. {He} has got {his} best shoes on. "I wouldn\'t know how. I can\'t even get the lid off a jar."', '{full} was picked up on Tuesday, about {crime}, and let out again to find a lawyer. {He} has written down where {he} was, and what {he} had for {his} supper, and what it cost.',
  '"I was asleep," says {full}. It was {crime}, over on {where}, and somebody says that they saw {him}. "I\'m always asleep. Ask anybody."', '{full} hasn\'t sat down. It\'s about {crime}, on {where}. There\'s a witness, and {he} has never seen them before in {his} life, and {he} says that that\'s the worst part of it.',
  '{full} has got a letter from a priest that says {he} is honest, and another one from a landlord, which is shorter. They want {him} for {crime}, over on {where}.', '"I ran," says {full}. "Everybody ran. I was the one who fell over." It\'s about {crime}.',
  'They read it all out to {full} at the station, and {he} signed to say that {he}\'d heard it. "Was that wrong?" {he} says. It was about {crime}. {He} hasn\'t been near {where} since a wedding.', 'It was a row of eight people, and {full} was the third from the left. Somebody pointed. It\'s for {crime}, and {he} would like to know what they\'d have done if {he}\'d stood fourth.'];
/** Somebody who has been picked up for something that somebody else did. Whoever did it is somebody too. */
export function caseCaller(c: Ctx, near = false): CallerV2 | undefined {
  const { w, rng } = c, not = busy(w), jobs = (w.jobs ?? []).filter((q) => q.done && ['clean', 'messy'].includes(q.result ?? '') && q.leader !== me(w).id && w.day - (q.due ?? q.offered) < 120 && isAlive(P(w, q.leader)));
  const mine = (p: Person) => (near ? (p.houseId === w.player.houseId || w.rels[`${p.id}>${me(w).id}`]?.mems?.length ? 40 : p.hood === me(w).hood ? 8 : 1) : 1);
  const j = rng.weighted(jobs, (q) => mine(P(w, q.leader)!)), y = yearOf(w.day);
  // Somebody honest hears of no jobs. Then it's a man from one of the families, and one of the things that the families do.
  const did = j ? P(w, j.leader)! : rng.weighted([...ensureIndex(w).alive].map((id) => w.people[id]).filter((p) => p.outfitId !== null && p.id !== me(w).id && age(w, p) >= 18 && free(w, p) && !not.includes(p.id)), mine); if (!did) return undefined;
  const hood = j?.hood ?? did.hood, who = somebody(c, { age: [18, 70], also: plain(w, (p) => p.houseId !== did.houseId && p.outfitId === null) }, { not: [...not, did.id], hood }); if (!who) return undefined;
  const crime = j ? jobNoun(j.def) : rng.pick(BLAMED.filter((q) => (q.from ?? 0) <= y && y <= (q.to ?? 9999))).crime, t = anew(c, 'p:says', SAYS).replace(/\{(\w+)\}/g, (_, k: string) => ({ crime, full: nm(who), He: He(who), he: he(who), him: him(who), his: his(who), where: w.hoods[hood].name })[k] ?? '');
  return { id: nid(w), kind: 'case', who: who.id, fee: era(w, 45 + 15 * rng.int(0, 5) + practiceOf(w)!.name * 0.8), until: w.day + rng.int(24, 40), t, job: j?.id, did: did.id, years: rng.int(1, 4), hood, words: { crime } };
}

/** The other lawyers. There are four that he keeps meeting, for as long as they live. */
export function opponent(c: Ctx, not: number[] = []): FoeV2 {
  const { w, rng } = c, b = practiceOf(w)!; b.foes = b.foes.filter((f) => isAlive(P(w, f.id)) && !isInside(w, w.people[f.id]) && P(w, f.id)!.role === 'lawyer');
  while (b.foes.length < 4) {
    const used = [me(w).id, w.player.counsel, ...b.foes.map((f) => f.id)], p = somebody(c, { roles: ['lawyer'], age: [24, 88], also: (q) => q.houseId !== w.player.houseId }, { not: used }) ?? newcomer(c, { role: 'lawyer', heritage: rng.pick(['italian', 'irish', 'jewish'] as const), years: rng.int(29, 58), hood: me(w).hood });
    const free_ = NATURES.filter((n) => !b.foes.some((f) => f.nature === n.key)), n = free_.find((x) => p.traits.some((t) => x.traits.includes(t))) ?? rng.pick(free_); b.foes.push({ id: p.id, nature: n.key, met: 0, won: 0, lost: 0 });
  }
  return rng.weighted(b.foes.filter((f) => !not.includes(f.id)), (f) => 1 / (1 + f.met * 0.15)) ?? b.foes[0];
}
export const regular = (w: World, id: number) => foeOf(w, id);

/** The stairs, once a month: some have given up waiting, and somebody new has come. */
export const chairs = (w: World) => 2 + Math.min(2, rung(w)) + (practiceOf(w)!.clerks.length ? 1 : 0);
export function stairs(c: Ctx) {
  const { w, rng } = c, b = practiceOf(w)!; const gone = b.waiting.filter((x) => x.until <= w.day || !free(w, P(w, x.who)) || (x.other !== undefined && !free(w, P(w, x.other)))); b.waiting = b.waiting.filter((x) => !gone.includes(x));
  const n = chairs(w), cases = b.waiting.filter((x) => x.kind === 'case').length + (w.v2?.court?.docket ?? []).filter((d) => d.matter.key === 'client').length;
  for (let i = 0; i < 2 && b.waiting.length < n; i++) { if (!rng.chance(i ? 0.15 + rung(w) * 0.08 : 0.72)) break; const x = !cases && w.day - (b.had.case ?? -99) > 80 && rng.chance(0.5) ? caseCaller(c, rng.chance(0.45)) : paperCaller(c); if (!x) continue; if (x.kind === 'case') b.had.case = w.day; b.waiting.push(x); }
  return gone;
}
