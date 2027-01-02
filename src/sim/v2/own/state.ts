// What he owns: finding it, adding to it, writing down what happens to it, and telling the base game, which knows only a car, a gun and a
// list of things about the house.
import { KITS, refreshBoost, spendOf } from '../../kit';
import { an, nm } from '../../text';
import { parents, siblings } from '../../world';
import { cap, isAlive, me, nid, P, v2, type Person, type World } from '../kit';
import { EXTRAS, PLACES, USE, USES } from './data/homes';
import { SORTS, THING, THINGS, type ThingDef } from './data/things';
import type { Item, OwnV2, SpotKey } from './types';

export const def = (x: { k: string }): ThingDef => THING[x.k];
/** Some of them come in twos, some are counted already, and the rest there's one of. */
const PAIR = /^(?!pair of|work shirt|morning coat)[\w' -]*?\b(?:glasses|sunglasses|spectacles|goggles|frames|aviators|cufflinks|slippers|overalls|pyjamas|trousers)\b/, MANY = /^(?:two|three|four|five|nine) /, SOME = /^(?:long jet beads|plastic beads|emeralds|plastic cherries|plans)\b/;
export const a = (k: string) => { const n = THING[k].n; return MANY.test(n) ? n : SOME.test(n) ? `some ${n}` : PAIR.test(n) ? `a pair of ${n}` : `${an(n)} ${n}`; };
export const the = (x: { k: string }) => `the ${def(x).n}`;
export const A = (k: string) => cap(a(k));
export const thing = (w: World, id: number): Item | undefined => ownOf(w).things.find((x) => x.id === id);
export const wearing = (w: World) => ownOf(w).things.filter((x) => x.on && !x.pawn);
export const sortOf = (x: { k: string }) => SORTS[def(x).sort];
/** How many of one sort he can have out at once, in the house that he lives in. */
export const most = (w: World, sort: ThingDef['sort']) => SORTS[sort].most?.(place(w)) ?? 1;
/** There's no wall left, or no floor. One of a kind is no trouble: it takes the other one's place. */
export const full = (w: World, k: string) => { const s = THING[k].sort, n = most(w, s); return n > 1 && wearing(w).filter((x) => def(x).sort === s).length >= n; };
/** Nobody at dinner is looking at a cabin on a lake. */
export const indoors = (w: World) => wearing(w).filter((x) => sortOf(x).inside);
export const inUse = (w: World, sort: string) => wearing(w).find((x) => def(x).sort === sort);
export const place = (w: World) => { const h = w.player.spend?.home ?? []; return h.includes('address3') ? 3 : h.includes('address2') ? 2 : h.includes('address1') ? 1 : 0; };
export const useOf = (w: World, key: string): SpotKey | undefined => (Object.entries(ownOf(w).rooms) as [SpotKey, string][]).find(([, u]) => u === key)?.[0];
export const wrote = (w: World, x: Item, t: string) => { x.log.push({ d: w.day, t }); if (x.log.length > 24) x.log.splice(2, 1); };
/** Whoever lives in the house, or could walk into it without knocking. */
export function family(w: World): Person[] { const p = me(w); return [...new Set([P(w, p.spouse), ...p.children.map((id) => w.people[id]), ...parents(w, p), ...siblings(w, p)])].filter((q): q is Person => isAlive(q) && q.id !== p.id); }

export function ownOf(w: World): OwnV2 {
  const v = v2(w); if (v.own) return v.own;
  const p = me(w), o: OwnV2 = v.own = { of: p.id, n: 0, things: [], lost: [], rooms: {}, board: 1, lay: 1, dealers: {}, can: 40, loud: 0, told: {}, talk: [], wants: {}, had: {} };
  // what an older game had bought already
  const s = w.player.spend ?? {};
  for (const [sort, k] of [['car', s.car], ['gun', s.gun]] as const) { const d = k && THINGS.find((t) => t.sort === sort && t.kit === k); if (d) add(w, d.key, { on: true, say: 'You\'ve had it for some time.' }); }
  const free = [...PLACES[place(w)].spots]; for (const u of USES) if (u.base && s.home?.includes(u.base)) { const at = u.spots.find((q) => free.includes(q)); if (at) { o.rooms[at] = u.key; free.splice(free.indexOf(at), 1); } }
  add(w, 'cap', { on: true, say: 'It was on the hook by the door.' });
  return o;
}
/** Whether it was cut for somebody of his shape. Anybody can own a dress. */
export const fits = (w: World, k: string) => !THING[k].sex || THING[k].sex === me(w).sex;
export function add(w: World, k: string, x: { on?: boolean; paid?: number; whose?: number; say: string; from?: string }): Item {
  const o = ownOf(w), it: Item = { id: nid(w), k, paid: x.paid ?? 0, had: [me(w).id], log: [], ...(x.whose !== undefined ? { whose: x.whose } : {}) };
  if (x.from) it.log.push({ d: w.day, t: x.from }); wrote(w, it, x.say); o.things.push(it); const s = SORTS[THING[k].sort]; if (fits(w, k) && !s.waits && (x.on || s.always || !inUse(w, THING[k].sort))) use(w, it); return it;
}
/** One of each at a time, but for the sorts that there can be several of. Where there's no room for another, it stays in its paper. */
export function use(w: World, x: Item, on = true) {
  if (on && most(w, def(x).sort) < 1) return; if (on && !x.on && full(w, x.k)) return;
  if (on && most(w, def(x).sort) === 1) for (const y of ownOf(w).things) if (y !== x && def(y).sort === def(x).sort) y.on = false;
  x.on = on; tellBase(w);
}
export function gone(w: World, x: Item, t: string) { const o = ownOf(w); o.things = o.things.filter((y) => y !== x); o.lost.push({ d: w.day, t: `${cap(the(x))}: ${t}` }); if (o.lost.length > 12) o.lost.shift(); tellBase(w); }
/** The base game's own idea of what he has. */
export function tellBase(w: World) {
  const o = v2(w).own; if (!o) return; const s = spendOf(w), kit = (sort: string) => { const x = o.things.find((y) => y.on && !y.pawn && def(y).sort === sort); return x && def(x).kit; };
  s.car = kit('car'); s.gun = kit('gun');
  const mine = new Set([...USES, ...EXTRAS].flatMap((u) => (u.base ? [u.base] : []))), rooms = Object.values(o.rooms).flatMap((u) => { const b = USE[u!]?.base; return b ? [b] : []; });
  s.home = [...new Set([...(s.home ?? []).filter((h) => !mine.has(h) || EXTRAS.some((e) => e.base === h)), ...rooms])]; refreshBoost(w);
}
/** What the base game has taken away since: a car on a bad night, a gun as evidence, a room that he couldn't pay for. */
export function hearBase(w: World): string[] {
  const o = v2(w).own, s = w.player.spend, out: string[] = []; if (!o) return out;
  for (const sort of ['car', 'gun'] as const) { const x = o.things.find((y) => y.on && !y.pawn && def(y).sort === sort && def(y).kit); if (x && s?.[sort] !== def(x).kit) { const k = KITS[def(x).kit!]; const t = k ? 'it was lost on a bad night, or somebody in uniform has it' : 'it has gone'; gone(w, x, t); out.push(cap(the(x))); } }
  for (const [spot, u] of Object.entries(o.rooms) as [SpotKey, string][]) if (USE[u]?.base && !s?.home?.includes(USE[u].base!)) { delete o.rooms[spot]; out.push(USE[u].label); }
  return out;
}
export const say = (w: World, id: number, t: string, good: boolean) => { const o = ownOf(w); o.talk = [{ d: w.day, id, t, good }, ...o.talk.filter((x) => x.id !== id)].slice(0, 9); };
export const owner = (w: World, id: number) => { const p = w.people[id]; return p ? nm(p) : 'somebody'; };
