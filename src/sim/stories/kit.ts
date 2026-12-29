// Storylets: the small scenes of a life, written as letters. Each one says where it happens (at home, on the street,
// at the table, with the law, inside, or in the times), who it needs, and how long it can wait for a quiet morning.
// Once a month the kit looks at the player's life and, when the desk has room, lets one of the scenes that could
// happen, happen. Nothing here decides anything for the player: every scene ends in a choice.
import { fmtMonth, YEAR, yearOf } from '../calendar';
import type { DecisionOption, Outfit, Person, World } from '../types';
import { age, bumpGen, chron, has, houseMembers, isAlive, isJailed, P, remember, siblings, type Ctx } from '../world';
import { makePerson, promote } from '../gen';
import { raise } from '../events';
import { PARISHES } from '../data/seats';
import type { EventCtx, EventSpec } from '../events';
import { directorCasts, type Casting } from '../director';
import { fits, holds } from '../fits';
import { realKin } from '../realkin';
import { ownWords } from '../text';

export type Where = 'family' | 'street' | 'table' | 'law' | 'inside' | 'era';
export type X = EventCtx;

export interface Story extends Casting {
  key: string;
  where: Where;
  /** How likely, against the other scenes that could happen this month. */
  weight?: number | ((c: Ctx, p: Person) => number);
  /** Months before the same scene can come round again (default 60). */
  every?: number;
  /** Most days the Director may hold it for a quiet morning (default 30). */
  wait?: number;
  stamp: string;
  art: string;
  /** Who is in it, and anything the text needs fixed at the start. Undefined: it cannot happen now. */
  cast: (c: Ctx, p: Person) => X | undefined;
  title: (c: Ctx, x: X) => string;
  /** The letter, without the date; the kit puts the month in front. */
  text: (c: Ctx, x: X) => string;
  options: (c: Ctx, x: X) => DecisionOption[];
  /** Scenes with a lane of their own (see orders.ts): picked on their own roll each month, not against the rest. */
  lane?: 'orders';
  /** What the autopilot answers (default: the last option that can be chosen, which is the careful one). */
  auto?: (c: Ctx, x: X) => string;
  resolve: (c: Ctx, x: X, key: string) => string | void;
}

export const me = (c: Ctx) => c.w.people[c.w.player.charId];
export const per = (c: Ctx, id: number | string | undefined): Person | undefined => (id === undefined || id === '' ? undefined : c.w.people[Number(id)]);
export const opt = (key: string, label: string, hint?: string): DecisionOption => ({ key, label, hint });
/** An option that may be closed: `why` says what is missing. */
export const off = (key: string, label: string, hint: string | undefined, why: string | undefined): DecisionOption => ({ key, label, hint, req: why, off: !!why });
export const money = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`;
/** Why an option costing this much is closed, if it is. */
export const short = (p: Person, n: number) => (p.wealth < n ? money(n) : undefined);
export const pay = (p: Person, n: number) => { p.wealth = Math.max(0, p.wealth - n); };
export const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
export function rep(p: Person, k: keyof Person['rep'], n: number) { p.rep[k] = clamp(p.rep[k] + n, k === 'honour' ? -100 : 0, 100); }
export function standing(p: Person, n: number) { p.standing = clamp(p.standing + n, 0, 100); }
export function health(p: Person, n: number) { p.health = clamp(p.health + n, 1, 100); }
export const year = (w: World) => yearOf(w.day);
export const ageOf = (w: World, p: Person) => age(w, p);
export const alive = (w: World, ids: number[] | undefined) => (ids ?? []).map((id) => w.people[id]).filter(isAlive);
export const kids = (w: World, p: Person) => alive(w, p.children);
export const spouseOf = (w: World, p: Person) => { const s = P(w, p.spouse); return isAlive(s) ? s : undefined; };
export const hoodName = (w: World, p: Person) => w.hoods[p.hood]?.name ?? 'the neighbourhood';
export const borough = (w: World, p: Person) => w.hoods[p.hood]?.borough ?? 'the city';
export const parish = (w: World, p: Person) => PARISHES[w.hoods[p.hood]?.borough ?? ''] ?? "St. Anthony's";
export const outfitOf = (w: World, p: Person): Outfit | undefined => (p.outfitId !== null ? w.outfits[p.outfitId] : undefined);
export const inLife = (p: Person) => p.outfitId !== null && p.rank !== 'none';
export const made = (p: Person) => ['soldier', 'capo', 'consigliere', 'underboss', 'boss'].includes(p.rank);
export const free = (w: World, p: Person | undefined): p is Person => isAlive(p) && !isJailed(w, p) && !(p.away && p.away.until > w.day);
export const sib = (w: World, p: Person) => siblings(w, p).filter(isAlive);
export const house = (w: World, p: Person) => houseMembers(w, p.houseId);
/** Bring somebody into the story properly: they get a full life (relations, a dossier) from here on. */
export function cast(c: Ctx, q: Person) { if (q.tier !== 'full') promote(c, q); return q; }
export const pickFrom = <T>(c: Ctx, xs: readonly T[]): T | undefined => (xs.length ? c.rng.pick(xs) : undefined);
export const variant = (c: Ctx, n: number) => c.rng.int(0, n - 1);
export const vary = <T>(x: X, xs: readonly T[]): T => xs[Number(x.v ?? 0) % xs.length];
export const yearsOld = (w: World, p: Person) => Math.floor(age(w, p));
export const daysSince = (w: World, d: number) => w.day - d;
export const ofSex = (p: Person, m: string, f: string) => (p.sex === 'm' ? m : f);
export function note(c: Ctx, p: Person, text: string, people: number[] = [], weight = 1, pub = false) {
  chron(c.w, { kind: 'life', text, people: [p.id, ...people], houses: [p.houseId], weight, public: pub });
}
export function bond(w: World, a: Person, b: Person, act: string, wt: number) { remember(w, a.id, b.id, { kind: 'bond', act, w: wt }); }
export function esteem(w: World, a: Person, b: Person, act: string, wt: number) { remember(w, a.id, b.id, { kind: 'esteem', act, w: wt }); }
export function slight(w: World, a: Person, b: Person, act: string, wt: number) { remember(w, a.id, b.id, { kind: 'slight', act, w: wt }); }
export function wound(w: World, a: Person, b: Person, act: string, wt: number) { remember(w, a.id, b.id, { kind: 'wound', act, w: wt }); }
export function owes(w: World, a: Person, b: Person, act: string, wt: number) { remember(w, a.id, b.id, { kind: 'debt', act, w: wt }); }
export function dread(w: World, a: Person, b: Person, act: string, wt: number) { remember(w, a.id, b.id, { kind: 'dread', act, w: wt }); }
export const devout = (p: Person) => has(p, 'devout');
export { has, isAlive, fmtMonth, YEAR };

/** People of the neighbourhood, outside the life and outside the player's house: the street's own. */
export function civilians(w: World, p: Person, test: (q: Person) => boolean, max = 60): Person[] {
  const out: Person[] = [];
  for (const id of w.idx?.alive ?? []) {
    const q = w.people[id];
    if (q.hood !== p.hood || q.houseId === p.houseId || q.outfitId !== null || w.houses[q.houseId]?.civilian !== true) continue;
    if (!test(q)) continue;
    out.push(q);
    if (out.length >= max) break;
  }
  return out;
}

/** Men of the player's own outfit, not the player. */
export function crew(w: World, p: Person, test: (q: Person) => boolean = () => true): Person[] {
  if (p.outfitId === null) return [];
  const out: Person[] = [];
  for (const id of w.idx?.alive ?? []) {
    const q = w.people[id];
    if (q.outfitId !== p.outfitId || q.id === p.id || q.rank === 'none' || isJailed(w, q)) continue;
    if (test(q)) out.push(q);
  }
  return out;
}

export const bossOf = (w: World, p: Person) => { const o = outfitOf(w, p); const b = o ? P(w, o.boss) : undefined; return isAlive(b) && b.id !== p.id ? b : undefined; };
export const capoOf = (w: World, p: Person) => { const k = P(w, p.capo); return isAlive(k) && k.id !== p.id ? k : undefined; };
/** The man above the player: his capo, or failing that his boss. */
export const above = (w: World, p: Person) => capoOf(w, p) ?? bossOf(w, p);

/** What a thing costs in this year's money (prices drift up after the war, as they do on the work board). */
export const price = (w: World, n: number) => { const v = n * (1 + Math.max(0, yearOf(w.day) - 1945) / 60); const step = v >= 2000 ? 100 : v >= 500 ? 50 : 10; return Math.max(step, Math.round(v / step) * step); };
/** What is asked of a man goes with his place, the way an envelope does. `n` is what would be asked of a capo, in the money of 1945. */
const PLACE: Record<string, number> = { boss: 2, underboss: 1.5, consigliere: 1.5, capo: 1, soldier: 0.5 };
export const asked = (w: World, p: Person, n: number) => price(w, n * (PLACE[p.rank] ?? 0.25));
/** The same, from somebody who knows what is in his pocket: never much more than half of it. */
export const askedOf = (w: World, p: Person, n: number) => Math.min(asked(w, p, n), Math.max(price(w, n * 0.08), Math.round(p.wealth * 0.06) * 10));
/** Marks the house keeps so that a thing happens once: a child's first rite, a cousin's arrival. */
export const marked = (w: World, k: string, withinDays = Infinity) => { const d = w.player.marks?.[k]; return d !== undefined && w.day - d < withinDays; };
export const mark = (w: World, k: string) => { (w.player.marks ??= {})[k] = w.day; };
/** Somebody leaves the life with the outfit's blessing (only ever an associate: a made man does not leave). */
export function leaveLife(c: Ctx, q: Person, legit = true) {
  q.outfitId = null; q.rank = 'none'; q.capo = undefined; q.faction = undefined;
  if (['runner', 'enforcer', 'earner', 'bookmaker', 'fixer'].includes(q.role)) q.role = 'clerk';
  if (legit) q.legit = true;
  bumpGen(c.w);
}
/** A new member of the house: a cousin off the boat, a nephew sent from another city. */
export function newKin(c: Ctx, p: Person, sex: 'm' | 'f', ageY: number, role = 'clerk'): Person {
  const q = makePerson(c, { sex, age: ageY, heritage: p.heritage, houseId: p.houseId, last: c.w.houses[p.houseId]?.name ?? p.last, hood: p.hood, tier: 'full', role });
  return q;
}
/** A second scene that follows from the first, at once. */
export function follow(c: Ctx, s: Story, x: X) {
  raise(c, storyKind(s.key), { ...x, me: c.w.player.charId, art: s.art, stamp: s.stamp }, true);
}

/** Who would do it for him: his own men, if any answer to him, and if not the men from the club. `n` for only some of them ("Two"). */
export const lads = (c: Ctx, n = '') => (holds(c.w, 'men who answer to him') ? (n ? `${n} of your men` : 'Your men') : n ? `${n} men from the club` : 'The men from the club');

/** The only way to cast a scene. It asks the scene for its people, and then asks whether they are who the words say they are. */
export function castStory(c: Ctx, s: Story, p: Person): X | undefined {
  const x = directorCasts(c.w, { needs: s.needs }, {}) ? s.cast(c, p) : undefined;
  if (!x || !directorCasts(c.w, s, x)) return undefined;
  // a scene the gate would turn away at the door is not cast, so that the month goes to another
  const y = { ...x, me: p.id };
  return fits(c.w, ownWords(c.w, realKin(c.w, `${s.title(c, y)}. ${s.text(c, y)}`))) ? x : undefined;
}

const ALL: Story[] = [];
export function stories(list: Story[]) { ALL.push(...list); return list; }
export const allStories = () => ALL;
export const storyKind = (key: string) => `st_${key}`;
export const yearsAgo = (w: World, d: number) => Math.max(1, Math.round((w.day - d) / YEAR));
export type { EventSpec };
