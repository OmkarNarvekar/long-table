// What other people have got, and how they come by it. They buy with their own money, by what they're like, what's expected of them and what
// they can afford, out of the same shops as the player. What they've bought they wear (wears.ts), can be asked for or relieved of (round.ts),
// and leave to somebody when they die.
import { age, ensureIndex } from '../../world';
import { era, free, has, isAlive, me, nid, P, yearOf, type Ctx, type Person, type World } from '../kit';
import { DEALERS } from './data/dealers';
import { SORTS, THING, THINGS, type ThingDef } from './data/things';
import { add, family, ownOf, wearing } from './state';
import { clothes, dressed, ordinary } from './wears';
import { due } from './show';
import type { Bought, Item, Sort, Theirs } from './types';

export const listOf = (w: World, p: Person): Theirs[] => ownOf(w).theirs?.[p.id] ?? [];
export const fitsOn = (p: Person, t: ThingDef) => !t.sex || t.sex === p.sex;
/** How many of a sort one person keeps. The old one goes to somebody's cousin. */
const KEEPS: Partial<Record<Sort, number>> = { art: 3, room: 2, place: 2, drink: 1 };
export function got(w: World, p: Person, k: string, x: { how: Theirs['how']; paid?: number; from?: number; day?: number }): Theirs {
  const all = (ownOf(w).theirs ??= {}), sort = THING[k].sort, it: Theirs = { id: nid(w), k, day: x.day ?? w.day, paid: Math.round(x.paid ?? 0), how: x.how, ...(x.from !== undefined ? { from: x.from } : {}) }, list = [...(all[p.id] ?? []), it];
  // what somebody was given or left is kept in the drawer when the new one comes. There's room in the drawer for one.
  const same = list.filter((y) => THING[y.k]?.sort === sort), most = (KEEPS[sort] ?? 1) + (same.some((y) => y !== it && (y.how === 'gift' || y.how === 'left')) && SORTS[sort].worn && !SORTS[sort].self ? 1 : 0);
  const out = same.length > most ? same.filter((y) => y !== it).sort((a, b) => Number(a.how === 'gift' || a.how === 'left') - Number(b.how === 'gift' || b.how === 'left') || a.day - b.day).slice(0, same.length - most) : [];
  all[p.id] = list.filter((y) => THING[y.k] && !out.includes(y)).slice(-12); return it;
}
export function lose(w: World, p: Person, x: Theirs) { const all = ownOf(w).theirs; if (!all?.[p.id]) return; all[p.id] = all[p.id].filter((y) => y.id !== x.id); if (!all[p.id].length) delete all[p.id]; }
export const price = (w: World, t: ThingDef) => Math.max(1, Math.round(era(w, 1000) / 1000 * t.price));
/** Everybody whose shopping is kept: the life, whoever is married to it, and the player's own. */
export function crowd(w: World): Person[] {
  const out = new Set<Person>(), you = me(w)?.id;
  for (const id of ensureIndex(w).alive) { const p = w.people[id]; if (p.outfitId === null) continue; out.add(p); const q = P(w, p.spouse); if (isAlive(q)) out.add(q); }
  if (you !== undefined) for (const q of family(w)) out.add(q);
  return [...out].filter((p) => p.id !== you && age(w, p) >= 16);
}
/** Whoever he'd hear about: his own side, his own house, and anybody he has had to do with. */
export function near(w: World): Set<number> {
  const p = me(w), out = new Set<number>(family(w).map((q) => q.id)); for (const f of w.v2?.small?.friends ?? []) out.add(f.id); for (const id of w.player.guys ?? []) out.add(id);
  if (p.outfitId !== null) for (const id of ensureIndex(w).alive) if (w.people[id].outfitId === p.outfitId) out.add(id);
  out.delete(p.id); return out;
}

/** And anybody in the life who lives in the same few streets, whom he'd see going past. */
export function about(w: World): Set<number> { const out = near(w), p = me(w); for (const q of crowd(w)) if (q.hood === p.hood) out.add(q.id); return out; }

// ---------------------------------------------------------------- what they'd like

const LIKES: Partial<Record<Sort, number>> = { coat: 3, suit: 3, hat: 3, watch: 2, ring: 1.6, neck: 2, lapel: 1, eyes: 0.5, smoke: 0.9, hair: 0.8, beard: 0.5, car: 2, room: 0.6, art: 0.5, drink: 0.5, beast: 0.4, place: 0.5 };
/** What each sort of person goes for, against everybody else. */
const TASTES: Record<string, Partial<Record<Sort, number>>> = {
  handsome: { hair: 2.5, suit: 1.6, lapel: 2 }, philanderer: { lapel: 2.5, hair: 2, ring: 1.6, drink: 2 }, gambler: { beast: 4, ring: 1.6 }, drinker: { drink: 6 }, proud: { hat: 1.5, watch: 1.8, car: 1.5 }, patient: { art: 2.5, place: 2 }, familyman: { room: 3, beast: 2.5 }, smooth: { neck: 1.8, lapel: 1.6 }, fearless: { car: 2 }, lazy: { room: 2, place: 2 }, lonewolf: { beast: 3, place: 2 }, sharp: { suit: 1.6, watch: 1.4 },
};
const TOP = (p: Person) => p.rank === 'boss' || p.rank === 'underboss' || p.rank === 'capo' || p.rank === 'consigliere';
/** What one of them would put down money for today, out of what there is. `purse` is the most that they'd spend. */
function wants(c: Ctx, p: Person, purse: number, of: ThingDef[], by: Person = p): ThingDef | undefined {
  const { w, rng } = c, year = yearOf(w.day), have = listOf(w, p), sorts = new Map<Sort, number>();
  for (const [s, n] of Object.entries(LIKES) as [Sort, number][]) {
    const last = have.filter((x) => THING[x.k].sort === s).slice(-1)[0], old = last ? (w.day - last.day) / 365 : 99, worn = THING[last?.k ?? '']?.to !== undefined && THING[last!.k].to! < year;
    // nobody buys a second hat in the same year, unless the first one has gone out of fashion
    let m = n * (!last ? 1 : worn ? 1.4 : old < 1.5 ? 0 : Math.min(1, old / 9)); for (const t of by.traits) m *= TASTES[t]?.[s] ?? 1; if ((s === 'art' || s === 'place') && !TOP(by)) m *= 0.25; if (s === 'beard' && p.sex === 'f' || s === 'hair' && p.sex === 'm' && age(w, p) > 44) m = 0; if (m > 0) sorts.set(s, m);
  }
  // a boss doesn't go in for a three dollar cap, and nobody who carries a gun goes about on a tricycle
  const least = TOP(by) ? Math.min(purse * 0.02, era(w, 12)) : 0, all = of.filter((t) => sorts.has(t.sort) && (t.from ?? 0) <= year && (t.to ?? 9999) >= year && fitsOn(p, t) && !have.some((x) => x.k === t.key) && price(w, t) <= purse && price(w, t) >= least && (t.sort !== 'car' || t.show >= 4)); if (!all.length) return undefined;
  const there = [...sorts].filter(([s]) => all.some((t) => t.sort === s)), pick = rng.weighted(there, ([, n]) => n)![0], row = all.filter((t) => t.sort === pick);
  // the proud want the best that they can pay for, the careful want the least, and the old want what they had
  const up = (has(by, 'proud') || has(by, 'spendthrift') ? 1.3 : 0) + (TOP(by) ? 0.5 : 0) - (has(by, 'greedy') || has(by, 'humble') || has(by, 'plain') ? 0.9 : 0);
  const plain = TOP(by) && !has(by, 'spendthrift') ? 45 : has(by, 'spendthrift') || has(by, 'fearless') ? 3 : has(by, 'handsome') || has(by, 'philanderer') ? 6 : 14;
  return rng.weighted(row, (t) => (clothes(t.key) && ordinary.has(t.key) ? plain : 1) * (0.1 + price(w, t) / Math.max(1, purse)) ** (0.35 + up) * (has(by, 'modern') ? 1 + Math.max(0, 12 - (year - (t.from ?? 1900))) / 4 : has(by, 'oldschool') ? 1 + Math.min(4, (year - (t.from ?? 1900)) / 12) : 1));
}

// ---------------------------------------------------------------- a week at the shops

const shopFor = (s: Sort) => DEALERS.find((d) => d.key !== 'pawn' && d.sorts.includes(s))!;
function news(w: World, x: Bought) { const o = ownOf(w); o.town = [x, ...(o.town ?? []).filter((y) => w.day - y.d < 200)].slice(0, 30); }
/** The money goes over the counter, and it's theirs. */
export function buys(c: Ctx, p: Person, t: ThingDef, x: { paid?: number; to?: Person; like?: boolean; gone?: boolean; quiet?: boolean } = {}): Theirs {
  const { w } = c, n = Math.round(x.paid ?? price(w, t)), d = shopFor(t.sort), who = P(w, ownOf(w).dealers[d.key]?.who), to = x.to ?? p;
  p.wealth -= n; if (who && isAlive(who)) who.wealth += n; const it = got(w, to, t.key, { how: to === p ? 'bought' : 'gift', paid: n, from: to === p ? undefined : p.id });
  if (!x.quiet) news(w, { id: it.id, who: p.id, k: t.key, price: n, d: w.day, shop: d.key, ...(to !== p ? { to: to.id } : {}), ...(x.like ? { like: true } : {}), ...(x.gone ? { gone: true } : {}) }); return it;
}
/** What they'd keep back whatever happened, and how much of the rest they'd spend on one thing. */
/** How likely they are to be in a shop this month. */
const chanceOf = (w: World, p: Person, n: number) => Math.max(0.01, 0.1 + (n < 2 ? 0.06 : n > 6 ? -0.05 : 0) + (has(p, 'spendthrift') ? 0.16 : 0) + (has(p, 'proud') || has(p, 'envious') || has(p, 'handsome') ? 0.04 : 0) + (TOP(p) ? 0.06 : 0) - (has(p, 'greedy') || has(p, 'content') || has(p, 'humble') ? 0.05 : 0) + (p.wealth > era(w, 4000) ? 0.05 : 0));
export const purseOf = (w: World, p: Person) => Math.max(0, p.wealth - era(w, 90)) * (has(p, 'spendthrift') ? 0.45 : has(p, 'greedy') ? 0.07 : 0.17);
export function shopping(c: Ctx, part: number) {
  const { w, rng } = c, o = ownOf(w), mine = about(w), you = me(w), worn = wearing(w).filter((x) => SORTS[THING[x.k].sort].worn && !SORTS[THING[x.k].sort].self && THING[x.k].show >= 3);
  const year = yearOf(w.day), now = THINGS.filter((t) => (t.from ?? 0) <= year && (t.to ?? 9999) >= year), all = crowd(w); let taken = 0;
  for (const p of all) {
    if (p.id % 4 !== part || !free(w, p)) continue; const purse = purseOf(w, p); if (purse < era(w, 5) || !rng.chance(chanceOf(w, p, listOf(w, p).length))) continue;
    const near1 = mine.has(p.id), shown = listOf(w, p).reduce((n, x) => n + THING[x.k].show, 0);
    // most people know better than to look like the one they work for
    const most = has(p, 'proud') || has(p, 'ambitious') || has(p, 'spendthrift') || p.rank === 'boss' ? 99 : Math.max(4, due(w, p) * 1.5 - shown * 0.5);
    // somebody who'd like to be him begins with the hat
    const like = near1 && worn.length && (has(p, 'envious') || has(p, 'climber') || rng.chance(0.12)) ? worn.find((x) => fitsOn(p, THING[x.k]) && price(w, THING[x.k]) <= purse * 2 && !listOf(w, p).some((y) => y.k === x.k)) : undefined;
    if (like && rng.chance(0.5)) { buys(c, p, THING[like.k], { like: true }); continue; }
    const q = P(w, p.spouse), to = q && q.id !== you.id && free(w, q) && rng.chance(has(p, 'familyman') ? 0.45 : 0.18) ? q : p;
    // on his own street they come out of the same window as his
    if (near1 && to === p && taken < 2 && rng.chance(0.5)) {
      const stock = Object.entries(o.dealers).filter(([k]) => k !== 'pawn').flatMap(([k, d]) => d.stock.filter((f) => !f.best && !f.whose && d.stock.length > 3).map((f) => ({ k, d, f }))), t = wants(c, p, purse, stock.map((s) => THING[s.f.k]).filter((s) => s.show <= most)), s = t && stock.find((y) => y.f.k === t.key);
      if (s) { s.d.stock = s.d.stock.filter((f) => f !== s.f); (s.d.sold ??= []).push({ k: t!.key, who: p.id, price: s.f.price, d: w.day }); buys(c, p, t!, { paid: Math.min(s.f.price, p.wealth), gone: true }); taken++; continue; }
    }
    const t = wants(c, to, purse, now.filter((y) => y.show <= most), p); if (t) buys(c, p, t, { to, quiet: !near1 });
  }
}
/** What they had already, on the day that anybody first looked. Nobody gets to be a captain in his brother's coat. */
export function begin(c: Ctx) {
  const { w, rng } = c, o = ownOf(w); if (o.theirs) return; o.theirs = {};
  for (const [id, keys] of Object.entries(o.given ?? {})) { const p = w.people[Number(id)]; if (p) for (const k of keys) if (THING[k]) got(w, p, k, { how: 'gift', from: me(w).id }); } delete o.given;
  const year = yearOf(w.day), now = THINGS.filter((t) => t.sort !== 'car' && (t.from ?? 0) <= year && (t.to ?? 9999) >= year);
  for (const p of crowd(w)) { const n = p.rank === 'boss' || p.rank === 'underboss' ? 3 : TOP(p) ? 2 : rng.chance(0.25) ? 1 : 0, size = p.rank === 'boss' ? 260 : TOP(p) ? 130 : 30; for (let i = 0; i < n; i++) { const t = wants(c, p, era(w, size), now); if (t) got(w, p, t.key, { how: 'had', day: w.day - rng.int(200, 2400) }); } }
}

// ---------------------------------------------------------------- what becomes of it

/** Whoever it would go to: whoever they were married to, then the eldest. */
const heirOf = (w: World, p: Person) => [P(w, p.spouse), ...p.children.map((id) => P(w, id)).sort((a, b) => (a?.born ?? 0) - (b?.born ?? 0))].find((q): q is Person => isAlive(q) && age(w, q) >= 14);
/** Things that come to the player: looked at once, by whoever brings them to him (own.ts). */
export function buried(c: Ctx): Item[] {
  const { w } = c, o = ownOf(w), out: Item[] = [], you = me(w);
  for (const [key, list] of Object.entries(o.theirs ?? {})) {
    const p = w.people[Number(key)]; if (p && p.died === undefined) continue; delete o.theirs![Number(key)]; if (!p) continue;
    const last = dressed({ ...o, theirs: { [p.id]: list } }, p); if (last.length) (o.sat ??= {})[p.id] = last;
    const q = heirOf(w, p); if (!q) continue;
    for (const x of list.filter((y) => !SORTS[THING[y.k].sort].self && THING[y.k].show >= 3 && !['drink', 'beast'].includes(THING[y.k].sort)).slice(-4)) {
      if (q.id !== you.id) { if (fitsOn(q, THING[x.k]) || ['watch', 'ring'].includes(THING[x.k].sort)) got(w, q, x.k, { how: 'left', from: p.id }); continue; }
      const it = add(w, x.k, { say: `${p.first} left it to you.`, from: x.how === 'gift' && x.from === you.id ? `You gave it to ${p.first}.` : x.how === 'left' && x.from !== undefined && w.people[x.from] ? `${w.people[x.from].first} had it before ${p.first} did.` : `${p.first} bought it with ${p.sex === 'f' ? 'her' : 'his'} own money.` }); it.had = [p.id, you.id]; out.push(it);
    }
  }
  for (const k of Object.keys(o.sat ?? {})) if (!w.people[Number(k)]) delete o.sat![Number(k)];
  return out;
}
