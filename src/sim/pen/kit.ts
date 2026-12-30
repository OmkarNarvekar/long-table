// Making the pen, and the small things every part of it uses.
import { FIRST, LAST } from '../data/names';
import { nm } from '../text';
import type { Heritage, Person, PrisonState, World } from '../types';
import { isAlive, type Ctx } from '../world';
import { carOf, carsOf, meOf } from '../prison/state';
import { ROLE_KEYS, ROLES, WANTS, type Role, type Tag } from './people';
import type { Crew, CrewKey, Keeper, Pal, Pen, Spot } from './types';

export const RIVALS: CrewKey[] = ['a', 'b', 'c'];
export const WEEK = 5, CHAIRS = 3, PAY = 4;
export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
export const youIn = (w: World): Person | undefined => { const p = w.people[w.player.charId]; return p && isAlive(p) && p.inside && !p.inside.pretrial ? p : undefined; };
export const prisonOf = (w: World): PrisonState | undefined => { const p = youIn(w); return p && w.prisons?.find((x) => x.key === p.inside!.prison); };
export const inHole = (w: World): boolean => { const p = youIn(w); return !!p && (meOf(p.inside!).hole ?? 0) > w.day; };
export const penOf = (w: World): Pen | undefined => { const p = youIn(w), x = w.player.pen; return p && x && x.stint === p.inside!.since ? x : undefined; };
export const note = (w: World, t: string) => { const l = w.player.pen?.log; if (l && t) { l.push({ d: w.day, t }); if (l.length > 40) l.splice(0, l.length - 40); } };

const NAMES: Heritage[] = ['irish', 'italian', 'anglo', 'jewish', 'russian'];
export function name(c: Ctx, used: Set<string>): string {
  for (let i = 0; i < 40; i++) { const n = c.rng.pick(LAST[c.rng.pick(NAMES)]); if (!used.has(n)) { used.add(n); return n; } }
  return c.rng.pick(FIRST.irish.m);
}
export const usedNames = (pen: Pen) => new Set([...Object.values(pen.crews).flatMap((x) => x.men.map((m) => m.n)), ...pen.keepers.map((k) => k.n)]);
export const fill = (t: string, m: Record<string, string>): string => t.replace(/\{(\w+)\}/g, (_, k: string) => m[k] ?? '').replace(/(^|[.!?]\s+|“)([a-z])/g, (all, a: string, b: string, i: number, whole: string) => (a === '“' && whole.slice(0, i).endsWith(', ') ? all : a + b.toUpperCase()));

/** Who the yard is divided between. Real crews first, by weight; the gaps are filled with men nobody outside has heard of. */
function crews(c: Ctx, ps: PrisonState, me: Person, pen: Pen) {
  const { w, rng } = c, cars = carsOf(w, ps), mine = carOf(cars, me), others = cars.filter((x) => x !== mine && x.kind !== 'loners' && x.boss), used = new Set<string>([me.last, ...cars.flatMap((x) => x.men.map((m) => m.last))]);
  const pal = (n: string, o: Partial<Pal> = {}): Pal => ({ id: ++pen.nid, n, ...o }), real = (p: Person, taken: Set<string>): Pal => { const n = taken.has(p.last) ? `${p.first} ${p.last}` : p.last; taken.add(n); return pal(n, { pid: p.id }); };
  const taken = new Set<string>(), you = pal('You', { pid: me.id, boss: true });
  const mates = (mine && mine.kind !== 'loners' ? mine.men : []).filter((m) => m.id !== me.id).slice(0, 4).map((m) => real(m, taken));
  while (mates.length < 3) mates.push(pal(name(c, used)));
  pen.crews.me.men = [you, ...mates]; pen.crews.me.car = mine?.key;
  RIVALS.forEach((k, i) => {
    const car = others[i], men = car ? car.men.slice(0, 5).map((m) => real(m, taken)) : [pal(name(c, used))]; men[0].boss = true;
    const size = Math.max(men.length, 5 - i + (i === 2 ? 1 : 0)); while (men.length < size) men.push(pal(name(c, used)));
    pen.crews[k] = { men, car: car?.key, grudge: { me: i === 0 ? 2 : 1, ...Object.fromEntries(RIVALS.filter((x) => x !== k).map((x) => [x, rng.int(1, 3)])) } };
  });
}
export function newKeeper(c: Ctx, pen: Pen, role: Role): Keeper { const k: Keeper = { role, n: name(c, usedNames(pen)), want: '', warm: 0, since: c.w.day }; if (role === 'priest') k.n = `Father ${k.n}`; k.want = freshWant(c, pen, k); return k; }
export function freshWant(c: Ctx, pen: Pen, k: Keeper): string {
  const had = new Set(pen.keepers.map((x) => x.want)), l = WANTS.filter((x) => !x.not?.includes(k.role) && x.k !== k.told && x.by !== ROLES[k.role].can && !had.has(x.k) && !((k.role === 'guard' || k.role === 'priest') && ['corner', 'name', 'boots', 'watch', 'cell', 'board', 'stew', 'parcel', 'debt', 'brother'].includes(x.k)));
  return c.rng.pick(l.length ? l : WANTS).k;
}
export function makePen(c: Ctx): Pen | undefined {
  const { w } = c, me = youIn(w), ps = prisonOf(w); if (!me || !ps) return undefined;
  const none = (): Crew => ({ men: [], grudge: {} }), held: Record<Spot, CrewKey | null> = { weights: 'a', bench: 'me', dice: 'b', tap: 'me', court: null, steps: 'c' };
  const pen: Pen = { stint: me.inside!.since, crews: { me: none(), a: none(), b: none(), c: none() }, held, smokes: 6, keepers: [], did: {}, biz: 'me', danger: 'me', wake: true, month: 0, lastYard: w.day, walked: 0, nid: 0, log: [], favour: true, rooms: {}, menu: [], visits: {} };
  crews(c, ps, me, pen);
  for (const r of ROLE_KEYS) pen.keepers.push(newKeeper(c, pen, r));
  return (w.player.pen = pen);
}
/** The men who have gone home are replaced, and new ones he knows from the street come and stand with him. */
export function muster(c: Ctx, pen: Pen) {
  const { w } = c, me = youIn(w), ps = prisonOf(w); if (!me || !ps) return;
  const cars = carsOf(w, ps), here = new Set(cars.flatMap((x) => x.men.map((m) => m.id)));
  for (const k of ['me', ...RIVALS] as CrewKey[]) {
    const cr = pen.crews[k]; cr.men = cr.men.filter((m) => m.pid === undefined || here.has(m.pid) || m.pid === me.id);
    for (const m of cr.men) if (m.back && m.back <= w.day) m.back = undefined;
    const car = cars.find((x) => x.key === (k === 'me' ? carOf(cars, me)?.key : cr.car)), known = new Set(Object.values(pen.crews).flatMap((x) => x.men.map((m) => m.pid)));
    if (car && car.kind !== 'loners') for (const p of car.men) if (!known.has(p.id) && cr.men.length < 6) { const n = Object.values(pen.crews).some((x) => x.men.some((m) => m.n === p.last)) ? nm(p) : p.last; cr.men.push({ id: ++pen.nid, n, pid: p.id }); }
    const least = k === 'me' ? 4 : 3; while (cr.men.length < least) cr.men.push({ id: ++pen.nid, n: name(c, usedNames(pen)) });
    if (k !== 'me' && !cr.men.some((m) => m.boss)) (cr.men.find((m) => m.pid !== undefined) ?? cr.men[0]).boss = true;
  }
}
export const bossName = (pen: Pen, k: CrewKey): string => pen.crews[k].men.find((m) => m.boss)?.n ?? 'Somebody';
/** The strongest crew that isn't his: the one whose rooms he would be taking. */
export const topRival = (pen: Pen): CrewKey => RIVALS.slice().sort((x, y) => pen.crews[y].men.length + Object.values(pen.held).filter((h) => h === y).length - pen.crews[x].men.length - Object.values(pen.held).filter((h) => h === x).length)[0];
export const worst = (pen: Pen): CrewKey => RIVALS.slice().sort((x, y) => (pen.crews[y].grudge.me ?? 0) - (pen.crews[x].grudge.me ?? 0))[0];
export const mateOf = (pen: Pen, day: number): Pal | undefined => pen.crews.me.men.find((m) => !m.boss && !(m.back && m.back > day));
export const grudge = (pen: Pen, k: CrewKey, n: number) => { const g = pen.crews[k].grudge; g.me = Math.max(0, Math.min(10, (g.me ?? 0) + n)); };
export const withYou = (pen: Pen, t: Tag, not?: Role): Keeper | undefined => pen.keepers.find((k) => ROLES[k.role].can === t && k.role !== not && k.st !== 'scared' && (k.st === 'owes' || k.warm >= 2));
export const carKey = (w: World): string => { const me = youIn(w)!, ps = prisonOf(w)!; return carOf(carsOf(w, ps), me)?.key ?? 'loners'; };
