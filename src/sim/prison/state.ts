// What the prison is made of at any moment: the sections as turf, the cars that hold them, the guards who walk them,
// and who is standing where. Everything here is derived from the people inside and from the stored state on
// PrisonState; the daily and monthly passes move it.
import { yearOf } from '../calendar';
import { FIRST, LAST } from '../data/names';
import type { Heritage, InsideMe, Inmate, Person, PrisonKey, PrisonState, Screw, ScrewTrait, SectionState, World } from '../types';
import { isAlive, type Ctx } from '../world';
import { inmates } from '../prison';
import { GOODS, sectionDef, sectionsOf, type Car } from './kit';

/** A man's own inside ledger. */
export function meOf(ins: Inmate): InsideMe {
  return (ins.me ??= { fear: 0, scrut: 0, stash: {}, owes: [], owed: [], log: {} });
}

/** The sections this prison has this year. */
export const sectionKeys = (k: PrisonKey, year: number) => sectionsOf(k, year).map((s) => s.key);

export function ensureSections(w: World, ps: PrisonState): Record<string, SectionState> {
  const keys = sectionKeys(ps.key, yearOf(w.day));
  const sec = (ps.sec ??= {});
  for (const k of keys) if (!sec[k]) sec[k] = { inf: {}, scrut: sectionDef(k)!.scrut * 0.6, flow: 0 };
  ps.market ??= {};
  for (const g of GOODS) ps.market[g.key] ??= 1;
  ps.lock ??= 0;
  return sec;
}

// ---------------------------------------------------------------- where a man works and stands

const POSTS = ['mess', 'laundry', 'library', 'shop', 'commissary', 'chapel', 'infirmary'];
const FREE = ['yard', 'block', 'showers', 'yard', 'mess', 'yard', 'visiting', 'block'];

/** The section a man works in. The same man works in the same place until something moves him. */
export function postOf(ps: PrisonState, p: Person): string {
  if (p.inside?.post && ps.sec?.[p.inside.post]) return p.inside.post;
  const keys = POSTS.filter((k) => ps.sec?.[k]);
  const k = keys.length ? keys[(p.id * 7 + 3) % keys.length] : 'yard';
  if (p.inside) p.inside.post = k;
  return k;
}

/** Where a man is in a block of the day: at his post in the working hours, somewhere else in free time. */
export function whereIs(w: World, ps: PrisonState, p: Person, block: 'work' | 'free' | 'night'): string {
  if (p.inside?.me?.hole && p.inside.me.hole > w.day) return 'hole';
  if (block === 'night') return 'block';
  if (block === 'work') return postOf(ps, p);
  const free = FREE.filter((k) => ps.sec?.[k]);
  return free[(p.id * 13 + w.day * 5) % free.length] ?? 'yard';
}

/** Everyone who is in a section now: those who work there, and those who have drifted in. */
export function hereIn(w: World, ps: PrisonState, sec: string): Person[] {
  const out: Person[] = [];
  for (const p of inmates(w, ps.key)) {
    if (!isAlive(p) || !p.inside || p.inside.pretrial) continue;
    if (p.id === w.player.charId) { if (p.inside.me?.at === sec) out.push(p); continue; }
    if (whereIs(w, ps, p, 'work') === sec || whereIs(w, ps, p, 'free') === sec) out.push(p);
  }
  return out;
}

// ---------------------------------------------------------------- the cars

const carCache = new WeakMap<PrisonState, { day: number; n: number; cars: Car[] }>();

/** The crews in a prison today. An outfit with a man inside is a car; unaffiliated men fall in with the boys from their neighbourhood, or stand alone. */
export function carsOf(w: World, ps: PrisonState): Car[] {
  const all = inmates(w, ps.key).filter((p) => isAlive(p) && p.inside && !p.inside.pretrial);
  const hit = carCache.get(ps);
  if (hit && hit.day === w.day && hit.n === all.length) return hit.cars;
  const byKey = new Map<string, Car>();
  const add = (key: string, make: () => Car, p: Person) => { let c = byKey.get(key); if (!c) byKey.set(key, (c = make())); c.men.push(p); };
  const solo = (p: Person) => p.outfitId === null || !w.outfits[p.outfitId] || w.outfits[p.outfitId].dissolved;
  const hoodCount = new Map<number, number>();
  for (const p of all) if (solo(p)) hoodCount.set(p.hood, (hoodCount.get(p.hood) ?? 0) + 1);
  for (const p of all) {
    if (!solo(p)) { const o = w.outfits[p.outfitId!]; add(`o${o.id}`, () => ({ key: `o${o.id}`, name: o.name, kind: 'outfit', oid: o.id, men: [], power: 0 }), p); }
    else if ((hoodCount.get(p.hood) ?? 0) >= 2) add(`h${p.hood}`, () => ({ key: `h${p.hood}`, name: `the ${w.hoods[p.hood]?.name ?? 'neighbourhood'} boys`, kind: 'hood', men: [], power: 0 }), p);
    else add('loners', () => ({ key: 'loners', name: 'the independents', kind: 'loners', men: [], power: 0 }), p);
  }
  const cars = [...byKey.values()];
  for (const c of cars) {
    c.men.sort((a, b) => b.inside!.juice - a.inside!.juice || a.id - b.id);
    c.boss = c.men[0];
    c.power = c.men.reduce((n, m) => n + 8 + m.inside!.juice, 0) * (c.kind === 'loners' ? 0.4 : 1);
  }
  cars.sort((a, b) => b.power - a.power || a.key.localeCompare(b.key));
  carCache.set(ps, { day: w.day, n: all.length, cars });
  return cars;
}

export const carOf = (cars: Car[], p: Person): Car | undefined => cars.find((c) => c.men.includes(p));

/** Who holds a section: the car with the most influence, if it leads by enough. */
export function holderOf(s: SectionState): string | undefined {
  const rows = Object.entries(s.inf).sort((a, b) => b[1] - a[1]);
  if (!rows.length || rows[0][1] < 30) return undefined;
  if (rows.length > 1 && rows[0][1] - rows[1][1] < 8) return undefined;
  return rows[0][0];
}

// ---------------------------------------------------------------- the guards

const TRAITS: [ScrewTrait, number][] = [['straight', 3], ['bent', 3], ['lazy', 2], ['sadistic', 1], ['green', 1.5], ['oldhand', 1.5]];
const ERA_BENT = (year: number) => (year < 1950 ? 1.3 : year < 1990 ? 1 : 0.8);
const GUARD_HERITAGE: Heritage[] = ['irish', 'italian', 'anglo', 'irish', 'jewish', 'russian'];

/** Six to ten guards, once, the first time anybody looks. Small records, not people. */
export function ensureStaff(c: Ctx, ps: PrisonState) {
  if (ps.staff) return ps.staff;
  const { w, rng } = c;
  const year = yearOf(w.day);
  const n = ps.key === 'halloran' ? 6 : 9;
  const keys = Object.keys(ensureSections(w, ps)).filter((k) => k !== 'hole');
  const total = TRAITS.reduce((s, [t, wt]) => s + (t === 'bent' ? wt * ERA_BENT(year) : wt), 0);
  const staff: Screw[] = [];
  for (let i = 0; i < n; i++) {
    const h = rng.pick(GUARD_HERITAGE);
    let r = rng.next() * total, trait: ScrewTrait = 'straight';
    for (const [t, wt] of TRAITS) { r -= t === 'bent' ? wt * ERA_BENT(year) : wt; if (r <= 0) { trait = t; break; } }
    staff.push({
      id: i, name: `${rng.pick(FIRST[h].m)} ${rng.pick(LAST[h])}`, trait, post: keys[(i * 5 + 1) % keys.length],
      price: Math.round((trait === 'bent' ? 55 : trait === 'straight' ? 140 : trait === 'sadistic' ? 90 : 70) * (0.7 + rng.next() * 0.8)), grudge: 0,
    });
  }
  return (ps.staff = staff);
}

export const staffAt = (ps: PrisonState, sec: string) => (ps.staff ?? []).filter((g) => g.post === sec);

/** The guards a purse can reach: not the straight ones. */
export const buyable = (g: Screw) => g.trait !== 'straight' && g.trait !== 'oldhand';
