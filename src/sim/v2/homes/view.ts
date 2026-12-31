// The page about who lives where: the city with a mark for each neighbourhood, one of them close up, and the player's own people with what each
// of them would say if they were asked.
import { groundOf } from '../../jobs';
import { fmtMonth } from '../../calendar';
import { sentiment } from '../../street';
import { BOROUGHS } from '../../data/places';
import { cap, free, me, members, mine, offer, offers, P, venuesOf, type Person, type World, type Z } from '../kit';
import { circle, isOpen, mindOf, sleeps } from './mind';
import { both, costOf, holder, willCome } from './move';
import { addressOf, homesOf, household, isUnder } from './where';

const RICH = ['', 'Poor', 'Plain', 'Decent', 'Good', 'Rich'];
const fronts = (w: World) => { const o = mine(w), out = new Set<number>(); if (o) for (const x of w.wars) if (!x.ended && (x.a === o.id || x.b === o.id)) for (const f of x.fronts ?? []) if (f.ended === undefined) out.add(f.hood); return out; };
const row = (z: Z, p: Person, to: number) => {
  const { w } = z, h = homesOf(w), m = p.hood === to ? undefined : mindOf(w, p, to);
  return { id: p.id, hood: w.hoods[p.hood].name, at: addressOf(w, p), near: p.hood === z.me.hood, there: p.hood === to, mine: isUnder(w, p), bunk: h.bunk.includes(p.id), coming: h.coming[p.id] === undefined ? undefined : w.hoods[h.coming[p.id]].name, brings: household(w, p).length - 1, mind: m && { ans: m.ans, word: m.word, notes: m.notes }, acts: [...offers(z, both(p.id, to), 'hm.ask'), ...offers(z, p.id, 'hm.stay', 'hb.out')] };
};
export function homesView(z: Z, arg?: unknown) {
  const { w, o } = z, y = me(w), h = homesOf(w), men = o ? members(w, o).filter((p) => p.id !== y.id) : [], at = typeof arg === 'number' && w.hoods[arg] && isOpen(w, arg) ? arg : y.hood, war = fronts(w), held = new Map<number, number>();
  if (o) for (const v of venuesOf(w, o)) held.set(v.hood, (held.get(v.hood) ?? 0) + 1);
  const by = new Map<number, number>(); for (const p of men) by.set(p.hood, (by.get(p.hood) ?? 0) + 1);
  const x = w.hoods[at], lord = holder(w, at), here = men.filter((p) => p.hood === at).sort((a, b) => b.standing - a.standing), s = o && sentiment(w, at, o.id), them = groundOf(w, at, o?.id);
  return {
    me: y.id, at, home: y.hood, name: w.hoods[y.hood].name, address: addressOf(w, y), since: h.since[y.id] === undefined ? undefined : fmtMonth(h.since[y.id]), life: !!o, free: free(w, y),
    hoods: w.hoods.filter((q) => isOpen(w, q.id)).map((q) => ({ hood: q.id, name: q.name, borough: q.borough, x: q.x, y: q.y, men: by.get(q.id) ?? 0, held: held.get(q.id) ?? 0, war: war.has(q.id) })), boroughs: [...BOROUGHS],
    sel: { hood: at, name: x.name, borough: x.borough, rich: RICH[x.wealth] ?? '', who: x.heritage, cost: costOf(w, at), held: held.get(at) ?? 0, lord: them && cap(them.name), theirs: !!lord, war: war.has(at), men: here.length, faces: here.slice(0, 12).map((p) => ({ id: p.id })), think: s && Math.round(s.respect), coming: willCome(w, at).map((p) => ({ id: p.id })), go: offers(z, at, 'hm.go') },
    // whoever sleeps here or has said that he'll come, and then the likeliest
    people: circle(w).filter((p) => free(w, p)).map((p) => ({ p, n: h.bunk.includes(p.id) || h.coming[p.id] !== undefined ? 99 : mindOf(w, p, at).n })).sort((a, b) => b.n - a.n).slice(0, 24).map(({ p }) => row(z, p, at)),
    bunk: { beds: sleeps(w), men: h.bunk.filter((id) => P(w, id)).map((id) => ({ id })), acts: [offer(z, 'hb.in', 0)].filter((a) => a.block !== '') },
    moves: h.moves.filter((m) => (m.ours || m.id === y.id) && w.people[m.id]).slice(-10).reverse().map((m) => ({ id: m.id, d: fmtMonth(m.d), from: w.hoods[m.from].name, to: w.hoods[m.to].name, why: m.why })),
  };
}
export type HomesView = ReturnType<typeof homesView>;
