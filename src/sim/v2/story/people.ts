// Whom the story is about. Five or so, out of everybody he knows: the ones the letters have been about, who feel something for him one way or the
// other, and who are tied to each other. They are there before anything happens to them, and when one dies the place stays empty for a while.
import { themeOf } from './themes';
import { addSecret } from '../../acts';
import { age, closeKin, ensureIndex, getRel, hatredOf, isInside, type Ctx } from '../../world';
import type { Memory } from '../../types';
import { isAlive, lim, me, mine, members, P, type Person, type World } from '../kit';
import type { LeadV2, StoryV2 } from './types';

export const MOST = 5;
export const storyOf = (w: World): StoryV2 => {
  const v = w.v2!, had = v.story; if (had && had.you === w.player.charId) return had;
  // an heir has his own people. What was never answered stays on the books, for somebody to come to the door about
  const left = (had?.open ?? []).map((q) => ({ story: q.story, who: q.who, you: had!.you, since: q.since, day: w.day, ask: q.ask, left: true }));
  return (v.story = { you: w.player.charId, since: w.day, leads: [], open: [], done: [...(had?.done ?? []), ...left].slice(-60) });
};
const GOOD: readonly Memory['kind'][] = ['debt', 'bond', 'esteem'], BAD: readonly Memory['kind'][] = ['wound', 'betrayal', 'humiliation', 'slight'];
/** What they have to thank him for, less what they hold against him, over so many days. */
export function warmth(w: World, who: Person | undefined, days = 700): number {
  const r = who && getRel(w, who.id, w.player.charId); if (!r) return 0;
  return r.mems.reduce((n, m) => (w.day - m.day > days || m.inherited ? n : GOOD.includes(m.kind) ? n + m.w : BAD.includes(m.kind) ? n - m.w : n), 0);
}
/** What has to do with things: a present, a word about a hat, a good dinner. People are glad of it, and like him for it, but it isn't something that
 *  has happened between them, and it makes nobody part of the story. Hiding a man, robbing him and giving him money in a bad month are. */
const DEEDS = ['v2_o_hid', 'v2_o_caught', 'v2_o_kept_it'];
const trifle = (m: Memory) => m.act.startsWith('v2_o_') && !DEEDS.includes(m.act);
/** Everybody he has any business with. */
export function circle(w: World): Person[] {
  const y = me(w), ids = new Set<number>(closeKin(w, y).map((p) => p.id)), o = mine(w);
  if (o) for (const p of members(w, o)) ids.add(p.id);
  for (const id of y.friends ?? []) ids.add(id); for (const id of y.rivals ?? []) ids.add(id);
  for (const id of ensureIndex(w).relsBy.get(y.id) ?? []) if (getRel(w, y.id, id)?.mems.some((m) => !trifle(m))) ids.add(id);
  for (const t of w.director?.told ?? []) for (const id of t.who ?? []) ids.add(id);
  ids.delete(y.id); return [...ids].map((id) => w.people[id]).filter((p) => isAlive(p) && age(w, p) >= 17 && age(w, p) < 76);
}
/** Two people with something between them, for or against. */
export const tied = (w: World, a: Person, b: Person): number => {
  const r = getRel(w, a.id, b.id), q = getRel(w, b.id, a.id), one = (x: typeof r) => (x ? Math.max(hatredOf(x), x.mems.reduce((n, m) => Math.max(n, GOOD.includes(m.kind) ? m.w : 0), 0)) : 0);
  return Math.max(one(r), one(q), closeKin(w, a).includes(b) ? 18 : 0);
};
export function worth(w: World, p: Person, at: readonly Person[]): number {
  const y = me(w), r = getRel(w, p.id, y.id), mems = r?.mems.reduce((n, m) => n + (trifle(m) ? 0 : Math.min(30, m.w)), 0) ?? 0;
  const told = (w.director?.told ?? []).filter((t) => t.who?.includes(p.id)).length, others = at.filter((q) => q.id !== p.id);
  return Math.min(5, told) * 5 + Math.min(40, mems) * 0.5 + Math.min(40, r ? hatredOf(r) : 0) * 0.3 + Math.abs(r?.f.affection ?? 0) * 0.12 + Math.min(40, others.reduce((n, q) => n + tied(w, p, q), 0)) * 0.4 + (['chair', 'avenge', 'rise'].includes(p.ambition.kind) ? 5 : 0)
    // not all of one family, and not all men
    - Math.max(0, others.filter((q) => q.houseId === p.houseId).length - 1) * 14 + (others.length && others.every((q) => q.sex !== p.sex) ? 9 : 0) - (isInside(w, p) ? 8 : 0);
}
/** Something that they would rather nobody knew. Most people have one already. */
function hides(c: Ctx, p: Person) {
  if (p.secrets.length || !c.rng.chance(0.6)) return;
  addSecret(c.w, p, c.rng.chance(0.5) ? { kind: 'vice', severity: 1 } : { kind: 'record', severity: 1 });
}
/** Monthly: who is still in it, and whether there's room for one more. */
export function cast(c: Ctx) {
  const { w } = c, s = storyOf(w), busy = new Set(s.open.flatMap((q) => [q.who, q.other ?? -1]));
  s.leads = s.leads.filter((l) => isAlive(P(w, l.id)));
  const now = s.leads.map((l) => w.people[l.id]), all = circle(w).filter((p) => !now.includes(p)).map((p) => ({ p, n: worth(w, p, now) })).sort((a, b) => b.n - a.n), best = all[0]; if (!best) return;
  if (s.leads.length < MOST) { if (best.n >= 9 && (s.leads.length < 2 || c.rng.chance(0.5))) enter(c, best.p); return; }
  // somebody who has had nothing to do with him for years makes room for somebody who has
  const old = s.leads.filter((l) => w.day - l.since > 900 && !busy.has(l.id)).map((l) => ({ l, n: worth(w, w.people[l.id], now) })).sort((a, b) => a.n - b.n)[0];
  if (old && best.n > old.n * 1.7 + 6) { s.leads = s.leads.filter((l) => l !== old.l); enter(c, best.p); }
}
export function enter(c: Ctx, p: Person) {
  const s = storyOf(c.w); if (s.leads.some((l) => l.id === p.id)) return;
  if (s.leads.length >= MOST + 1) { const i = s.leads.findIndex((l) => !s.open.some((q) => q.who === l.id || q.other === l.id)); if (i >= 0) s.leads.splice(i, 1); }
  s.leads.push({ id: p.id, since: c.w.day, n: 0 } satisfies LeadV2); hides(c, p);
}

// ---------------------------------------------------------------- what he has become

export type Nature = 'soft' | 'hard' | 'false';
/** What people have to say about him, who have had to do with him: that he lets people off, that he hurts them, or that his word is no good. */
export function natures(w: World): Nature[] {
  let soft = 0, hard = 0, lies = 0; const y = w.player.charId;
  for (const r of Object.values(w.rels)) { if (r.b !== y || !isAlive(P(w, r.a))) continue; for (const m of r.mems) { if (m.inherited || w.day - m.day > 3650 || trifle(m)) continue; const n = Math.min(40, m.w); if (m.kind === 'debt' || m.kind === 'bond') soft += n; else if (m.kind === 'wound' || m.kind === 'dread') hard += n; else if (m.kind === 'betrayal') lies += n; } }
  const you = me(w); return [...(lies >= 45 || you.rep.honour < -25 ? ['false' as const] : []), ...(soft > 90 && soft > hard * 2.5 ? ['soft' as const] : []), ...(hard > 70 && hard > soft * 0.8 ? ['hard' as const] : [])];
}

// ---------------------------------------------------------------- knots

export interface Knot { k: 'blood' | 'two'; who: number; other?: number; dead?: number; n: number }
/** What is between the people near him, and could come undone: somebody whose own were killed by somebody he knows, and two he needs who can't stand each other. */
export function knots(w: World): Knot[] {
  const y = me(w), near = circle(w), ids = new Set(near.map((p) => p.id)), out: Knot[] = [], star = new Set(storyOf(w).leads.map((l) => l.id)), lead = (...xs: number[]) => xs.filter((x) => star.has(x)).length * 2;
  for (const a of near) {
    for (const q of closeKin(w, a)) if (q.died !== undefined && q.killer !== undefined && q.killer !== a.id && w.day - q.died < 12 * 365) { const k = P(w, q.killer); if (isAlive(k) && (k.id === y.id || ids.has(k.id)) && !closeKin(w, a).includes(k)) out.push({ k: 'blood', who: a.id, dead: q.id, ...(k.id === y.id ? {} : { other: k.id }), n: 6 + lead(a.id, k.id) }); }
    for (const id of ensureIndex(w).relsBy.get(a.id) ?? []) { const b = P(w, id); if (!ids.has(id) || !b) continue; const h = hatredOf(getRel(w, a.id, id)!); if (h >= 12 && !closeKin(w, a).includes(b)) out.push({ k: 'two', who: a.id, other: id, n: lim(h / 10, 1, 5) + lead(a.id, id) }); }
  }
  return out.sort((a, b) => b.n - a.n);
}
export { themeOf };
