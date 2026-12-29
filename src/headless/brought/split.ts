// What the letters about splits, and about who knows what, are brought with. Most of them are about something that a mechanic has going
// on, so it is set going here first: a house with a capo counting men, a case that is climbing, a job that others were on, a place with
// people at its posts.
import { takeOn } from '../../sim/connected';
import { begin } from '../../sim/chain';
import { enlist } from '../../sim/family';
import { flip } from '../../sim/informants';
import { openCase } from '../../sim/law';
import { members } from '../../sim/outfits';
import { age, isAlive, isInside, P, type Ctx } from '../../sim/world';
import type { Cast } from '../../sim/director';
import type { Outfit, Person, Schism, Venue, Work } from '../../sim/types';

const anyone = (c: Ctx, p: Person, ok: (q: Person) => boolean = () => true) => c.rng.shuffle(Object.values(c.w.people).filter((q) => isAlive(q) && q.id !== p.id && q.houseId !== p.houseId && age(c.w, q) >= 19 && age(c.w, q) < 60 && !isInside(c.w, q) && !q.away && ok(q)));
/** The player's outfit, or the first that is going, with him in it. */
function outfit(c: Ctx, p: Person): Outfit | undefined {
  const o = p.outfitId !== null ? c.w.outfits[p.outfitId] : Object.values(c.w.outfits).find((q) => !q.dissolved);
  if (o && p.outfitId === null) enlist(c, o, p);
  return o;
}
const two = (c: Ctx, p: Person, o: Outfit) => c.rng.shuffle(members(c.w, o).filter((q) => q.id !== p.id && !isInside(c.w, q)));

function schism(c: Ctx, p: Person, as: 'boss' | 'asked' | 'lead'): Cast | undefined {
  const o = outfit(c, p); if (!o) return undefined;
  c.w.schisms = [];
  const [a, b, third] = two(c, p, o); if (!b) return undefined;
  // a house that splits has other capos to bid for
  if (third) third.rank = 'capo';
  const leader = as === 'lead' ? p : a, boss = as === 'boss' ? p : b;
  const s: Schism = { id: c.w.nextId++, outfit: o.id, leader: leader.id, boss: boss.id, cause: 'the cut', start: c.w.day, until: c.w.day + 90, paid: {} };
  c.w.schisms = [s];
  // who is told what goes by where he stands
  p.rank = as === 'boss' ? 'boss' : as === 'lead' ? 'capo' : 'soldier'; boss.rank = 'boss'; o.boss = boss.id;
  return { s: s.id };
}

/** A capo who could leave, in a house with another capo to take with him. */
function walker(c: Ctx, p: Person): boolean {
  const o = outfit(c, p); if (!o) return false;
  c.w.schisms = [];
  const [q, boss] = two(c, p, o); if (!boss) return false;
  p.rank = 'capo'; q.rank = 'capo'; boss.rank = 'boss'; o.boss = boss.id;
  return true;
}

/** A case that has climbed as far as a man who did a thing: `via` is whose word it was, from the nearest up. */
function trail(c: Ctx, p: Person, where: 'sign' | 'squeeze' | 'counsel' | 'kind') {
  const o = outfit(c, p); if (!o) return undefined;
  const [hand, doer, up] = two(c, p, o); if (!up) return undefined;
  c.w.cases = []; c.w.informants = []; c.w.work = [];
  const inv = openCase(c, 'police', o, 'the check'); if (!inv) return undefined;
  const via = where === 'counsel' ? [hand.id, up.id] : [hand.id, p.id, up.id];
  const work: Work = { id: c.w.nextId++, day: c.w.day, what: 'the warehouse on Pier 9', hood: p.hood, outfit: o.id, leader: doer.id, men: [doer.id], wt: 14, via };
  c.w.work = [work];
  flip(c, doer, inv); begin(c, inv, work, doer.id);
  return inv.trail ? { inv: inv.id, hand, up } : undefined;
}

function place(c: Ctx, p: Person, n: number, post: 'deal' | 'floor' = 'deal'): Cast | undefined {
  const o = outfit(c, p); if (!o) return undefined;
  // an answer that sent an earlier player to prison handed the street over, and the next one has not
  c.w.player.delegate = undefined;
  const v: Venue | undefined = c.w.venues.find((q) => q.racket && (q.book?.on || q.pit !== undefined)) ?? c.w.venues.find((q) => q.racket);
  if (!v) return undefined;
  v.owner = o.id; p.wealth = 50000;
  v.book ??= { on: true, since: c.w.day, cond: 50, reg: 40, till: 500, back: 1, crowd: 'any', posts: {}, fit: [], hist: [] };
  v.book!.on = true; v.book!.till = 500; v.manager = p.id;
  const x = anyone(c, p, (q) => q.sex === 'm' && q.outfitId === null && !q.conn && !q.cutout && q.rank === 'none')[0];
  if (!x) return undefined;
  // the one at the door of the place is hired; the one who is tired of standing there is one of the crew
  if (post === 'deal') { v.book!.posts.deal = x.id; takeOn(c, v, x); }
  else { p.rank = 'boss'; o.boss = p.id; enlist(c, o, x, p); x.rank = 'associate'; x.capo = p.id; v.book!.posts.floor = x.id; (v.book!.at ??= {}).floor = c.w.day - 900; }
  // and somewhere else for him to be given
  const spare = c.w.venues.find((q) => q !== v && q.racket); if (spare) { spare.owner = o.id; spare.manager = undefined; spare.closedUntil = undefined; }
  if (n % 2) x.cutout = { ...x.cutout, jobs: 2 } as Person['cutout'];
  return { venue: v.id, man: x.id };
}

export const BROUGHT: Record<string, (c: Ctx, p: Person, n: number) => Cast | undefined> = {
  schism_boss: (c, p) => schism(c, p, 'boss'),
  schism_asked: (c, p) => schism(c, p, 'asked'),
  schism_lead: (c, p) => schism(c, p, 'lead'),
  schism_walk: (c, p, n) => (walker(c, p) ? { why: 'work that keeps going to another crew', ...(n % 2 ? { gripe: 'cut' } : {}) } : undefined),
  // only a man who gives orders loses his right hand, and he has soldiers to choose from
  hand_lost: (c, p) => {
    const o = outfit(c, p); if (!o) return undefined;
    const [q, ...rest] = two(c, p, o); if (!rest.length) return undefined;
    p.rank = 'capo'; q.rank = 'capo';
    for (const m of rest.slice(0, 3)) { m.rank = 'soldier'; m.capo = p.id; }
    return { who: q.id };
  },
  chain_sign: (c, p) => { const t = trail(c, p, 'sign'); return t && { inv: t.inv, who: t.hand.id }; },
  chain_squeeze: (c, p) => { const t = trail(c, p, 'squeeze'); return t && { inv: t.inv }; },
  chain_kind: (c, p, n) => { const t = trail(c, p, 'kind'); return t && { inv: t.inv, by: t.up.id, how: ['kill', 'pay', 'none'][n % 3] }; },
  chain_counsel: (c, p) => { const t = trail(c, p, 'counsel'); return t && { inv: t.inv, who: t.hand.id }; },
  hand_offer: (c, p, n) => { const o = outfit(c, p); if (!o) return undefined; const by = two(c, p, o)[0]; if (by) by.handsLost = n % 3 ? 1 : 0; return by && { by: by.id, patsy: n % 2 }; },
  hand_offer2: (c, p, n) => { const o = outfit(c, p); if (!o) return undefined; const by = two(c, p, o)[0]; return by && { by: by.id, patsy: n % 2, saw: (n >> 1) % 2 }; },
  carry_missed: (c, p, n) => { const q = anyone(c, p)[0]; return q && { who: q.id, n: 1 + (n % 2) }; },
  held_knows: (c, p, n) => {
    const o = outfit(c, p); if (!o) return undefined;
    const q = two(c, p, o)[0]; if (!q) return undefined;
    c.w.work = [{ id: c.w.nextId++, day: c.w.day, what: 'the payroll on Dock Street', hood: p.hood, outfit: o.id, leader: q.id, men: n % 2 ? [q.id, p.id] : [q.id], wt: 14, ...(n % 2 ? {} : { via: [p.id] }) }];
    q.prisonUntil = c.w.day + 400;
    return { who: q.id };
  },
  wants_paying: (c, p) => { const q = anyone(c, p)[0]; if (!q) return undefined; c.w.work = [{ id: c.w.nextId++, day: c.w.day, what: 'the payroll on Dock Street', hood: p.hood, outfit: p.outfitId, leader: p.id, men: [p.id, q.id], wt: 14 }]; return { who: q.id }; },
  job_known: (c, p, n) => {
    const [a, b] = anyone(c, p); if (!b) return undefined;
    const sent = n % 4 === 0, men = sent ? [a.id] : n % 4 === 3 ? [p.id, a.id, b.id] : [p.id, a.id];
    const id = c.w.nextId++; c.w.work = [{ id, day: c.w.day, what: 'the payroll on Dock Street', hood: p.hood, outfit: p.outfitId, leader: a.id, men, wt: 14, ...(sent ? { via: [p.id] } : {}) }];
    return { work: id, ...(n % 4 === 1 ? { rat: a.id } : {}) };
  },
  brewing: (c, p, n) => {
    const o = outfit(c, p); if (!o) return undefined;
    p.rank = n % 2 ? 'boss' : 'soldier'; o.boss = n % 2 ? p.id : two(c, p, o)[0]?.id ?? o.boss;
    for (const q of two(c, p, o).slice(0, 2)) { q.heat = 40; q.capo = p.id; if (q.rank === 'boss' && n % 2) q.rank = 'soldier'; }
    c.w.brew = { outfit: o.id, level: n % 3 ? 'city' : 'federal', why: 'three killings in a month', since: c.w.day, due: c.w.day + 60, heat0: 50, did: [] } as unknown as typeof c.w.brew;
    return {};
  },
  corner_kid: (c, p) => { if (!outfit(c, p)) return undefined; const q = anyone(c, p, (x) => x.sex === 'm' && x.outfitId === null && x.rank === 'none')[0]; return q && { who: q.id }; },
  conn_touched: (c, p, n) => { const x = place(c, p, n); const by = x && anyone(c, p, (q) => q.outfitId !== null && q.outfitId !== p.outfitId)[0]; return by && { ...x, by: by.id }; },
  conn_pinched: (c, p, n) => place(c, p, n),
  post_restless: (c, p, n) => place(c, p, n, 'floor'),
  conn_trouble: (c, p, n) => { const x = place(c, p, n); return x && { ...x, m: ['shylock', 'fingers', 'join'][n % 3] }; },
};
