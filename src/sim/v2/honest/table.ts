// The Sunday table. There's one dinner in a month that counts, and three sides who'd like to be at it. Whoever comes is pleased, and
// somebody on another side hears who it was. Nobody is a number here: they're all people from the city, with their own trade.
import { newcomer, somebody } from '../../somebody';
import { he, He, his, him, nm } from '../../text';
import { age, remember } from '../../world';
import { acts, anew, free, isAlive, me, P, type Ctx, type Person, type World, type Z } from '../kit';
import { first, honestOf, side } from './state';
import { GUESTS, type GuestDef } from './data/guests';
import type { Side } from './types';

const defOf = (w: World, p: Person, s: Side): GuestDef => GUESTS.find((g) => g.side === s && g.is(w, p)) ?? GUESTS.find((g) => g.side === s && g.any)!;
/** Who'd come this month, if they were asked. Two sides out of the three are always there, and mostly all of them. */
export function invite(c: Ctx) {
  const { w, rng } = c, h = honestOf(w)!, s = first(w), p = me(w), hood = s?.hood ?? p.hood, out: { id: number; side: Side }[] = [], last = new Set(h.table.past.slice(-2).map((x) => x.id));
  const add = (k: Side, q: Person | undefined) => { if (q && free(w, q) && q.id !== p.id && !out.some((x) => x.id === q.id)) out.push({ id: q.id, side: k }); };
  const find = (roles: string[], anywhere = false) => somebody(c, { age: [22, 78], also: (q) => roles.includes(q.role) && q.outfitId === null && (anywhere || q.hood === hood) && !last.has(q.id) && q.houseId !== p.houseId }, { hood, not: out.map((x) => x.id) });
  const city = rng.shuffle([['patrolman', 'sergeant', 'captain'], ['priest', 'bishop'], ['politician', 'wardheeler', 'official'], ['reporter', 'editor'], ['judge', 'lawyer', 'prosecutor']]);
  add('city', find(city[0], true)); add('city', find(city[1], true));
  const hand = s?.hands.length ? P(w, rng.pick(s.hands).id) : undefined; if (hand && !last.has(hand.id)) add('trade', hand);
  add('trade', find(rng.pick([['shopkeeper', 'baker'], ['unionman', 'dockworker'], ['clerk']])) ?? newcomer(c, { role: 'clerk', heritage: rng.pick(w.hoods[hood].heritage), years: rng.int(30, 60), hood }));
  const e = h.envelope, col = e && e.stands !== 'free' ? P(w, e.who) : undefined, kin = Object.values(w.people).filter((q) => isAlive(q) && q.outfitId !== null && (q.houseId === p.houseId || q.birthHouse === p.houseId) && q.id !== p.id);
  add('street', kin.length && rng.chance(0.5) ? rng.pick(kin) : col && !last.has(col.id) ? col : somebody(c, { age: [22, 75], also: (q) => q.outfitId !== null && q.hood === hood && !last.has(q.id) }, { hood }));
  h.table.asked = out; h.table.sat = undefined; h.table.month++;
}
/** Somebody on another side, who hears about it. */
const hears = (d: GuestDef): [Side, number][] => d.hears;
export function sit(c: Ctx, id: number): string {
  const { w } = c, h = honestOf(w)!, a = h.table.asked.find((x) => x.id === id), p = P(w, id); if (!a || !p) return 'Nobody came.';
  const d = defOf(w, p, a.side), s = first(w); h.table.sat = id; h.table.past.push({ d: w.day, id }); if (h.table.past.length > 12) h.table.past.shift();
  side(w, a.side, 11); for (const [k, n] of hears(d)) side(w, k, -n); remember(w, p.id, me(w).id, { kind: 'bond', act: 'v2_sunday', w: 8 });
  d.gives(c, p, h); if (s) for (const x of [...s.hands, ...s.regulars]) if (x.id === id) x.glad = Math.min(100, x.glad + 22);
  return `${anew(c, `v2:sunday:${d.key}`, d.told).replace(/\{n\}/g, nm(p)).replace(/\{f\}/g, p.first).replace(/\{he\}/g, he(p)).replace(/\{He\}/g, He(p)).replace(/\{his\}/g, his(p)).replace(/\{him\}/g, him(p))}\n\n${d.after}`;
}
acts('ht', {
  sit: { label: 'Have somebody to dinner', hint: 'There\'s one Sunday a month that people remember.', hours: 2, tip: 'Whoever sits down thinks better of you, and does something small for you. Somebody else hears who it was. You can\'t please everybody, because they don\'t like each other.', can: (z) => { const h = honestOf(z.w); return !h ? '' : h.table.sat !== undefined ? 'You\'ve had this month\'s.' : undefined; },
    subs: (z) => [...honestOf(z.w)!.table.asked.filter((a) => free(z.w, P(z.w, a.id))).map((a) => { const p = P(z.w, a.id)!, d = defOf(z.w, p, a.side); return { key: String(p.id), label: `${nm(p)}, ${d.who(z.w, p)}`, hint: `${d.offers} ${d.heard}` }; }), { key: 'home', label: 'Just the family', hint: 'Nobody hears about it. They\'ve missed you.' }],
    run: (z, _t, a) => { if (a !== 'home') return sit(z.c, Number(a)); const { w } = z; honestOf(w)!.table.sat = -1; for (const q of Object.values(w.people)) if (isAlive(q) && q.houseId === z.me.houseId && q.id !== z.me.id && age(w, q) > 4) remember(w, q.id, z.me.id, { kind: 'bond', act: 'v2_sunday', w: 5 }); return anew(z.c, 'v2:sunday:home', ['Nobody came. You had seconds, and somebody fell asleep in the chair by the window, and it was you.', 'It was only the family. There was an argument about a saucepan that began before you were born.', 'You ate late, and nobody asked you for anything. You washed up together, and it took twice as long.']); } },
});
/** Each month the three of them forget him a little. */
export function fade(w: World) { const h = honestOf(w)!; for (const k of ['city', 'trade', 'street'] as Side[]) h.sides[k] += (36 - h.sides[k]) * 0.055; }
