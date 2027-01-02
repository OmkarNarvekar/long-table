// What the month's work brings the letters of the feared and the jealous with (see the raise calls in fearedletters.ts,
// poach.ts, schemers.ts, schemes.ts and talk/plots.ts). The things that have to be going on are put into the city first.
import type { Cast } from '../../sim/director';
import { leadOf } from '../../sim/crews';
import { grantFavour } from '../../sim/favours';
import { startOp } from '../../sim/ops';
import { members } from '../../sim/outfits';
import type { Person, Rank } from '../../sim/types';
import { watchOf } from '../../sim/watch';
import { age, isAlive, isInside, P, type Ctx } from '../../sim/world';

type Bring = (c: Ctx, p: Person, n: number) => Cast | undefined;
const adults = (c: Ctx) => Object.values(c.w.people).filter((q) => isAlive(q) && q.id !== c.w.player.charId && age(c.w, q) >= 20 && !isInside(c.w, q));
const any = (c: Ctx, ok: (q: Person) => boolean = () => true) => { const all = adults(c).filter(ok); return all.length ? c.rng.pick(all) : undefined; };
const ours = (c: Ctx, p: Person, ok: (q: Person) => boolean = () => true) => any(c, (q) => p.outfitId !== null && q.outfitId === p.outfitId && ok(q));
const RANKS: Rank[] = ['capo', 'underboss', 'consigliere', 'boss'];
const TEMPERS = ['terror', 'steady', 'easy'] as const;
const seated = (q: Person, n: number) => { q.seat ??= { temper: TEMPERS[n % 3], word: [75, 45, 15][n % 3], did: [] }; return q; };

/** A man who has been crossed, and the count of it. */
const crossed = (stage: 'warning' | 'price' | 'due' | 'last'): Bring => (c, p, n) => {
  const rank = RANKS[n % 4], by = any(c, (q) => q.rank === rank) ?? any(c, (q) => RANKS.includes(q.rank));
  if (!by) return undefined;
  seated(by, n);
  const id = c.w.nextId++, gone = n % 2 ? Object.values(c.w.people).find((q) => q.died !== undefined) : undefined;
  (c.w.reckonings ??= []).push({ id, by: by.id, who: p.id, n: 50, day: c.w.day, stage, due: c.w.day + 30, ...(stage === 'last' && gone ? { dead: gone.id } : {}) });
  return { r: id, by: by.id, v: n % 2, ...(stage === 'price' || stage === 'last' ? { amount: 500 + 100 * n } : {}), ...(stage === 'due' ? { line: 'Two men broke your window and waited to be sure you had seen.' } : {}) };
};
/** Two capos of the player's outfit, one of whom has been at the other's work. */
const poached = (c: Ctx, taker: Person, from: Person, n: number) => {
  c.w.poached = [{ outfit: taker.outfitId!, taker: taker.id, from: from.id, sore: 50, days: Array(1 + (n % 3)).fill(c.w.day - 30), mine: 2 }];
};
const capos = (c: Ctx, p: Person) => (p.outfitId === null ? [] : members(c.w, c.w.outfits[p.outfitId]).filter((q) => q.rank === 'capo' && q.id !== p.id && !isInside(c.w, q)));
const plot = (c: Ctx, owner: number, target: number, n: number) => {
  const id = c.w.nextId++;
  c.w.schemes.push({ id, kind: (['murder', 'beating', 'oust'] as const)[n % 3], owner, target, accomplices: [], progress: 10, started: c.w.day, reason: ['hatred', 'feud', 'an answer for what he did', 'vendetta', 'he crossed the wrong man'][n % 5] });
  return id;
};

export const BROUGHT: Record<string, Bring> = {
  feared_warning: crossed('warning'),
  feared_price: crossed('price'),
  feared_due: crossed('due'),
  feared_last: crossed('last'),
  seat_offer: (c, p, n) => { const boss = ours(c, p, (q) => q.rank === 'boss'); return p.outfitId === null || p.rank === 'boss' ? undefined : { seat: (['capo', 'underboss', 'consigliere'] as const)[n % 3], boss: boss?.id ?? -1 }; },
  picked_offer: (c, p) => { const k = p.rank === 'soldier' ? ours(c, p, (q) => q.rank === 'underboss' || q.rank === 'consigliere') : undefined; return k && { by: k.id }; },
  feared_yours: (c, p, n) => { if (!['capo', 'underboss', 'consigliere'].includes(p.rank)) return undefined; seated(p, n); const t = n % 2 ? ours(c, p) : any(c, (q) => q.outfitId !== null); return t && { who: t.id }; },
  name_second: (c, p, n) => {
    if (p.rank !== 'boss' || !c.w.outfits[p.outfitId!]) return undefined;
    const seat = n % 2 ? 'consigliere' : 'underboss';
    // now and then he has been asked before, and said not yet
    if (n % 4 > 1) (c.w.player.marks ??= {})[`notyet:${seat}:${p.id}`] = c.w.day - 180;
    return { seat };
  },
  work_taken: (c, p, n) => {
    const lead = P(c.w, leadOf(p)), k = capos(c, p).find((q) => q.id !== lead?.id);
    if (!isAlive(lead) || !k) return undefined;
    poached(c, k, lead, n);
    return { taker: k.id, job: 'pawnshop', hood: p.hood };
  },
  work_mine: (c, p, n) => {
    const lead = P(c.w, leadOf(p)), k = capos(c, p).find((q) => q.id !== lead?.id);
    if (!lead || !k) return undefined;
    poached(c, lead, k, n);
    return { from: k.id, taker: lead.id };
  },
  work_rule: (c, p, n) => {
    const [a, b] = c.rng.shuffle(capos(c, p));
    if (p.rank !== 'boss' || !b) return undefined;
    poached(c, a, b, n);
    return { taker: a.id, from: b.id };
  },
  sly_word: (c, p, n) => { const q = p.rank === 'boss' ? undefined : ours(c, p, (x) => x.rank !== 'boss'); return q && { by: q.id, blame: n % 2 }; },
  sly_credit: (c, p) => { const q = p.rank === 'boss' ? undefined : ours(c, p, (x) => x.rank !== 'boss'); return q && { by: q.id }; },
  sly_friend: (c, p, n) => { const by = ours(c, p, (x) => x.rank !== 'boss'), a = by && ours(c, p, (x) => x.rank !== 'boss' && x.id !== by.id); return a && { by: by!.id, about: a.id, so: n % 2 }; },
  asked_to_join: (c, p, n) => {
    const o = any(c), t = o && any(c, (q) => q.id !== o.id);
    if (!o || !t) return undefined;
    // every other time, his house owes the man who asks
    if (n % 2) grantFavour(c, o, p, 'small', 'did him a good turn');
    return { owner: o.id, target: t.id, scheme: plot(c, o.id, t.id, n), favour: n % 2 ? c.w.favours[c.w.favours.length - 1].id : -1 };
  },
  chair_refused: (c, p, n) => {
    const b = ours(c, p, (q) => q.rank === 'boss');
    if (!b) return undefined;
    const id = plot(c, p.id, b.id, 2), s = c.w.schemes.find((q) => q.id === id)!;
    s.accomplices = c.rng.shuffle(adults(c).filter((q) => q.outfitId === p.outfitId && q.id !== b.id)).slice(0, n % 6).map((q) => q.id);
    return { boss: b.id, scheme: id };
  },
  move_heard: (c, p, n) => {
    const { w } = c, lead = any(c, (q) => q.outfitId !== null && q.outfitId !== p.outfitId && q.rank !== 'associate'), v = w.venues.find((x) => x.owner === p.outfitId);
    if (p.outfitId === null || !lead || !v) return undefined;
    const op = startOp(c, w.outfits[lead.outfitId!], n % 3 === 2 ? 'bombing' : 'takeover', lead, { venue: v.id });
    if (!op) return undefined;
    const sure = n % 4 !== 2;
    watchOf(w).seen[op.id] = { op: op.id, hood: v.hood, kind: op.kind, learned: w.day, stage: sure ? (n % 2 ? 'planned' : 'underway') : 'rumour', culprit: sure || n % 8 === 2 ? op.outfit : undefined, certain: sure, venue: v.id, against: true };
    return { op: op.id };
  },
  move_met: (c, p, n) => {
    const { w } = c, them = any(c, (q) => q.outfitId !== null && q.outfitId !== p.outfitId), lead = n % 4 === 3 ? p : ours(c, p), v = them && w.venues.find((x) => x.owner === them.outfitId);
    if (!them || !lead || lead.outfitId === null || !v) return undefined;
    const kind = (['takeover', 'hijack', 'hit', 'bombing'] as const)[n % 4], op = startOp(c, w.outfits[lead.outfitId], kind, lead, kind === 'hit' ? { target: them.id } : kind === 'hijack' ? {} : { venue: v.id });
    if (!op) return undefined;
    op.progress = 40; op.spoiled = true;
    return { op: op.id, them: them.outfitId! };
  },
  plot_seen: (c) => { const t = any(c); return t && { target: t.id }; },
};
