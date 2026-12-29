// What the set pieces share when they cast somebody or weigh something up.
import type { Stage } from '../../cards/stage';
import type { Cast, Ref } from '../../director';
import { NotePart, PersonPart, SumPart } from '../../directors/parts';
import { askedOf } from '../../scenekit';
import { newcomer } from '../../somebody';
import { makePerson } from '../../gen';
import { newHouseFor } from '../../family';
import type { Heritage, MemoryKind, Person, World } from '../../types';
import { bumpGen, closeKin, ensureIndex, isAlive, P, remember, skill, type Ctx } from '../../world';
import { addWords } from '../../cards/say';
import { me, mine } from '../kit';

export const stranger = (w: World, p: Person) => p.houseId !== me(w).houseId;
/** Nobody has two parts in one story. */
export const notIn = (...keys: string[]) => (p: Person, _c: Ctx, so: Cast) => !keys.some((k) => Number(so[k] ?? -1) === p.id);
export const single = (w: World, p: Person | undefined): p is Person => isAlive(p) && !isAlive(P(w, p.spouse));
/** Whoever is asked for the price of this can find it, though he may feel it. */
export const sum = (n: number) => new SumPart(({ w }) => askedOf(w, me(w), n));
/** How likely he is to bring it off, by what he's good at. */
export const by = (k: 'nerve' | 'presence' | 'cunning' | 'acumen' | 'discretion', base: number, top = 0.9) => (s: Stage) => Math.max(0.1, Math.min(top, base + skill(s.you, k) * 0.035));
/** Everybody who was close to that person holds it against somebody, or thanks them for it. The player's own house is left out unless it's asked for. */
export function kinFeel(w: World, of: Person | undefined, about: Person, kind: MemoryKind, act: string, n: number, all = false) {
  if (of) for (const q of closeKin(w, of)) if (isAlive(q) && q.id !== about.id && (all || q.id !== me(w).id)) remember(w, q.id, about.id, { kind, act, w: n });
}
/** Somebody new in the city, with a name and a house, of either sex. */
export function arrival(c: Ctx, o: { role: string; heritage?: Heritage; ages: readonly [number, number]; sex?: 'm' | 'f'; hood?: number }): number {
  const { w, rng } = c, hood = o.hood ?? me(w).hood, heritage = o.heritage ?? 'anglo', years = rng.int(o.ages[0], o.ages[1]);
  if (o.sex === 'm') return newcomer(c, { role: o.role, heritage, years, hood }).id;
  const house = newHouseFor(c, heritage, hood), p = makePerson(c, { sex: o.sex ?? (rng.chance(0.5) ? 'm' : 'f'), age: years, heritage, houseId: house.id, last: house.name, hood, tier: 'full', role: o.role });
  house.head = p.id; return p.id;
}
/** Two of them are free and alive at once, and still in the city. */
export const about = (...keys: string[]) => (s: Stage) => keys.every((k) => isAlive(s.p(k)));

/** Somebody who's dead. Everything that a letter can say of the living it can say of them, and nobody can be asked for them twice. */
export class DeadPart extends PersonPart {
  constructor(private readonly who: (p: Person, c: Ctx, so: Cast) => boolean, private readonly how: { optional?: boolean; better?: (p: Person, c: Ctx) => number } = {}) { super({ optional: how.optional, anywhere: true }); }
  fits(c: Ctx, so: Cast): [Ref, number][] { return Object.values(c.w.people).filter((p) => p.died !== undefined && this.who(p, c, so)).map((p) => [p.id, this.how.better?.(p, c) ?? 1]); }
  holds(c: Ctx, who: Ref) { return !!c.w.people[Number(who)]; }
  there(c: Ctx, who: Ref | undefined) { return who !== undefined && who !== '' && !!c.w.people[Number(who)]; }
}
/** Somebody that everybody had buried has walked up the street. */
export function comesBack(w: World, p: Person) {
  if (p.died === undefined) return; const idx = ensureIndex(w), house = w.houses[p.houseId];
  p.died = p.cause = p.killer = p.death = p.away = undefined; idx.alive.add(p.id); if (p.tier === 'full') idx.full.add(p.id);
  if (house) house.extinctDay = undefined; bumpGen(w);
}
/** It turns out that they were never married, or aren't any more. */
export function part(w: World, a: Person | undefined, b: Person | undefined) {
  if (a && a.spouse === b?.id) { (a.exSpouses ??= []).push(b!.id); a.spouse = undefined; }
  if (b && b.spouse === a?.id) { (b.exSpouses ??= []).push(a!.id); b.spouse = undefined; }
  bumpGen(w);
}

// ---------------------------------------------------------------- where they pray, and what's on the wall

const FAITH: Partial<Record<Heritage, readonly [clergy: string, service: string, church: string]>> = {
  jewish: ['the rabbi', 'the evening service', 'synagogue'], black: ['the reverend', 'the ten o\'clock service', 'church'], anglo: ['the minister', 'the ten o\'clock service', 'church'], chinese: ['the minister', 'the Sunday service', 'church'],
};
const faith = (s: Stage, form: string, n: 0 | 1 | 2) => (FAITH[(form ? s.p(form) : s.you)?.heritage ?? 'italian'] ?? ['the priest', 'Mass', 'church'])[n];
export const christian = (p: Person) => p.heritage !== 'jewish' && p.heritage !== 'chinese';
/** What hangs in the back room, by whose room it is. */
const onWall = (s: Stage) => (['italian', 'irish', 'puertorican', 'dominican', 'colombian'].includes(mine(s.w)?.heritage ?? 'italian') ? 'the Pope' : 'the President');
addWords({ clergy: (s, form) => faith(s, form, 0), service: (s, form) => faith(s, form, 1), church: (s, form) => faith(s, form, 2), portrait: onWall });

/** Something that has to be so before the story can begin, when it isn't about a person. */
export class Only extends NotePart {
  constructor(private readonly so_: (c: Ctx) => boolean) { super(() => 'yes'); }
  fits(c: Ctx, so: Cast): [Ref, number][] { return this.so_(c) ? super.fits(c, so) : []; }
}
