// What whoever brings the outfit's letters says about them.
import { petitionsFor } from '../../sim/family';
import { seatsOf } from '../../sim/seats';
import { age, isAlive, type Ctx } from '../../sim/world';
import type { Cast } from '../../sim/director';
import type { Person } from '../../sim/types';

const others = (c: Ctx, p: Person, ok: (q: Person) => boolean = () => true) => Object.values(c.w.people).filter((q) => isAlive(q) && q.id !== p.id && age(c.w, q) >= 18 && ok(q));
const mates = (c: Ctx, p: Person) => others(c, p, (q) => p.outfitId !== null && q.outfitId === p.outfitId);
const one = (c: Ctx, all: Person[]) => (all.length ? c.rng.pick(all) : undefined);
const bossOf = (c: Ctx, p: Person) => (p.outfitId === null ? undefined : c.w.people[c.w.outfits[p.outfitId].boss ?? -1]);
const dead = (c: Ctx, p: Person) => one(c, Object.values(c.w.people).filter((q) => q.died !== undefined && q.id !== p.id));
const rival = (c: Ctx, p: Person) => one(c, Object.values(c.w.outfits).filter((o) => o.id !== p.outfitId) as never) as unknown as { id: number } | undefined;

export const BROUGHT: Record<string, (c: Ctx, p: Person, n: number) => Cast | undefined> = {
  skim_found: (c, p) => { const b = bossOf(c, p); return b && b.id !== p.id && isAlive(b) ? { boss: b.id } : undefined; },
  new_boss: (c, p, n) => {
    const d = dead(c, p), b = n % 2 ? p : one(c, mates(c, p));
    return d && b && p.outfitId !== null ? { boss: b.id, dead: d.id, lost: mates(c, p).slice(0, n % 4).map((q) => q.id).join(',') } : undefined;
  },
  promoted: (c, p, n) => (p.outfitId === null ? undefined : { seat: ['capo', 'underboss', 'consigliere'][n % 3] }),
  made: (c, p, n) => { const b = bossOf(c, p), s = n % 2 ? one(c, mates(c, p)) : undefined; return b && b.id !== p.id ? { boss: b.id, ...(s ? { spoke: s.id } : {}) } : undefined; },
  passed_over: (c, p, n) => { const m = one(c, mates(c, p)); return m && { chosen: m.id, seat: ['made', 'capo', 'underboss'][n % 3] }; },
  succession: (c, p, n) => { const d = dead(c, p); return d && { dead: d.id, heir: p.id, named: n % 2 }; },
  notice: () => ({ title: 'A split', text: 'Everyone at the club is counting who is left.' }),
  op_result: () => ({ title: 'A shakedown', text: 'The man paid, and asked for a receipt.' }),
  petition: (c, p, n) => {
    const o = p.outfitId === null ? undefined : c.w.outfits[p.outfitId];
    if (!o) return undefined;
    const want = ['dispute', 'sanction', 'marry_out', 'widow', 'made', 'loan', 'complaint'][n % 7];
    let pet;
    for (let i = 0; i < 6 && !pet; i++) pet = petitionsFor(c, o, 4).find((q) => q.kind === want && q.a !== p.id);
    const m = mates(c, p), a = one(c, m), b = one(c, m.filter((q) => q.id !== a?.id)), v = one(c, c.w.venues as never) as unknown as { id: number };
    pet ??= a && { kind: want, a: a.id, b: ['marry_out', 'made', 'loan'].includes(want) ? undefined : b?.id, venue: want === 'dispute' ? v.id : undefined, amount: want === 'loan' ? 1000 : undefined };
    return pet && { outfit: o.id, kind: pet.kind, a: pet.a, b: pet.b ?? -1, venue: pet.venue ?? -1, amount: pet.amount ?? 0 };
  },
  racket_given: (c, p) => { const v = c.rng.pick(c.w.venues), k = one(c, mates(c, p)); return { venue: v.id, capo: k?.id ?? -1 }; },
  faction_invite: (c, p) => faction(c, p),
  faction_demand: (c, p) => faction(c, p),
  sitdown: (c, p) => {
    const r = rival(c, p);
    if (p.outfitId === null || !r) return undefined;
    let war = c.w.wars.find((y) => !y.ended && (y.a === p.outfitId || y.b === p.outfitId));
    if (!war) { war = { id: 900000 + c.w.wars.length, a: p.outfitId, b: r.id, started: c.w.day, cause: 'a slight', losses: { a: 2, b: 1 }, leaders: { a: 0, b: 0 } } as never; c.w.wars.push(war!); }
    return { war: war!.id };
  },
  commission_vote: (c, p) => (p.outfitId === null ? undefined : { motion: JSON.stringify({ kind: 'books', text: 'open the books' }), ayes: '[1,2]', nays: '[3]' }),
  election: (c) => {
    let e = (c.w.elections ?? []).find((y) => y.winner === -1);
    if (!e) { const who = c.rng.shuffle(others(c, c.w.people[c.w.player.charId])).slice(0, 2); e = { id: 900000 + (c.w.elections ??= []).length, seat: seatsOf(c.w)[0].id, office: 'mayor', day: c.w.day + 60, winner: -1, candidates: who.map((q) => ({ id: q.id, share: 0.5, backers: [], reformer: false })) } as never; c.w.elections!.push(e!); }
    return { election: e!.id };
  },
};
function faction(c: Ctx, p: Person): Cast | undefined {
  if (p.outfitId === null) return undefined;
  let f = c.w.factions.find((y) => !y.ended && y.outfit === p.outfitId);
  const m = mates(c, p);
  if (!f && m.length > 2) { f = { id: 900000 + c.w.factions.length, outfit: p.outfitId, leader: m[0].id, members: [m[0].id, m[1].id, m[2].id], demand: c.rng.pick(['books', 'narcotics', 'step_aside', 'fronts']), kind: 'young', since: c.w.day } as never; c.w.factions.push(f!); }
  return f && { faction: f.id };
}
