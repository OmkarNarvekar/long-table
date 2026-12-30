// What whoever brings the outfit's letters says about them.
import { petitionOf, type Petition, type PetitionKind } from '../../sim/family';
import { seatsOf } from '../../sim/seats';
import { age, isAlive, remember, type Ctx } from '../../sim/world';
import type { Cast } from '../../sim/director';
import type { Outfit, Person } from '../../sim/types';

const others = (c: Ctx, p: Person, ok: (q: Person) => boolean = () => true) => Object.values(c.w.people).filter((q) => isAlive(q) && q.id !== p.id && age(c.w, q) >= 18 && ok(q));
const mates = (c: Ctx, p: Person) => others(c, p, (q) => p.outfitId !== null && q.outfitId === p.outfitId);
const one = (c: Ctx, all: Person[]) => (all.length ? c.rng.pick(all) : undefined);
const bossOf = (c: Ctx, p: Person) => (p.outfitId === null ? undefined : c.w.people[c.w.outfits[p.outfitId].boss ?? -1]);
const dead = (c: Ctx, p: Person) => one(c, Object.values(c.w.people).filter((q) => q.died !== undefined && q.id !== p.id));
const rival = (c: Ctx, p: Person) => one(c, Object.values(c.w.outfits).filter((o) => o.id !== p.outfitId) as never) as unknown as { id: number } | undefined;

const ASKED: PetitionKind[] = ['dispute', 'sanction', 'marry_out', 'widow', 'made', 'loan', 'complaint', 'retire', 'boy', 'apart', 'ease', 'sorry', 'out'];
let step: Outfit | undefined, campaign: Outfit | undefined;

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
    const o = p.outfitId === null ? undefined : c.w.outfits[p.outfitId], kind = ASKED[n % ASKED.length], round = Math.floor(n / ASKED.length);
    if (step) step.small = undefined; step = undefined;
    if (!o) return undefined;
    // every third time it's four boys on a step, for the things that are asked there
    if (round % 3 === 2 && ['loan', 'boy', 'ease', 'sorry', 'out'].includes(kind)) { o.small = true; step = o; }
    let pet: Petition | undefined;
    if (kind === 'sorry') { const a = one(c, mates(c, p)); if (a) { remember(c.w, p.id, a.id, { kind: 'slight', act: ['answered_back', 'skimmed', 'broke_word', 'caught_lying'][round % 4], w: 12 }); pet = { kind, a: a.id }; } }
    else for (let i = 0; i < 6 && !pet; i++) { const q = petitionOf(c, o, kind); if (q && q.a !== p.id && q.b !== p.id) pet = q; }
    // the ones that are rare enough to need some help
    const m = mates(c, p), a = one(c, m);
    if (!pet && a && kind === 'sanction') { const b = one(c, others(c, p, (q) => q.outfitId !== o.id && q.first !== a.first)); if (b) { remember(c.w, a.id, b.id, { kind: 'wound', act: 'slapped_public', w: 20 }); pet = { kind, a: a.id, b: b.id }; } }
    if (!pet && kind === 'complaint') { const x = m.find((q) => q.rank === 'soldier' && q.capo !== undefined && q.capo !== o.boss && q.capo !== p.id && isAlive(c.w.people[q.capo])); if (x) pet = { kind, a: x.id, b: x.capo }; }
    if (!pet) return undefined;
    // how it went the last time, in turn
    const marks = (c.w.player.marks ??= {}), last = [undefined, 'no', kind === 'loan' ? 'owes' : 'less', kind === 'loan' ? 'paid' : 'no'][round % 4];
    if (last === 'no' || last === 'less') marks[`pt:${last}:${kind}:${pet.a}`] = c.w.day - 380 - n * 7;
    if (last === 'owes') marks[`owes:h:${pet.a}`] = 500;
    return { outfit: o.id, kind, a: pet.a, b: pet.b ?? -1, venue: pet.venue ?? -1, amount: step && kind === 'loan' ? 4 + n % 50 : pet.amount ?? 0, ...(pet.why ? { why: pet.why } : {}), ...(last ? { last } : {}) };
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
  commission_vote: (c, p, n) => (p.outfitId === null ? undefined : { motion: JSON.stringify([{ kind: 'books', text: 'open the books' }, { kind: 'narcotics', text: 'ban narcotics' }, { kind: 'seat', text: 'give the Vogel combination a chair' }, { kind: 'sanction', text: 'sanction a man for a killing', about: n % 2 ? p.id : -1 }, { kind: 'peace', text: 'end the war', war: -1 }][n % 5]), ayes: n % 3 ? '[1,2]' : '[]', nays: '[3]', nth: n % 2 }),
  election: (c, p, n) => {
    const o = p.outfitId === null ? undefined : c.w.outfits[p.outfitId], all = seatsOf(c.w).filter((y) => y.elected && y.weight >= 4), seat = all[n % all.length];
    if (campaign) campaign.small = undefined; campaign = undefined;
    if (!o || !seat) return undefined;
    if (n % 4 === 3) { o.small = true; campaign = o; }
    const who = c.rng.shuffle(others(c, p)).slice(0, 2).map((q, i) => (i === 0 && n % 3 ? seat.holder ?? q.id : q.id));
    const e = { id: 900000 + (c.w.elections ??= []).length, seat: seat.id, office: seat.title, day: c.w.day + 60, winner: -1, reform: false, candidates: who.map((id, i) => ({ id, share: 0.5, backers: [], reformer: n % 5 === i })) };
    c.w.elections.push(e);
    return { election: e.id };
  },
};
function faction(c: Ctx, p: Person): Cast | undefined {
  if (p.outfitId === null) return undefined;
  let f = c.w.factions.find((y) => !y.ended && y.outfit === p.outfitId);
  const m = mates(c, p);
  if (!f && m.length > 2) { f = { id: 900000 + c.w.factions.length, outfit: p.outfitId, leader: m[0].id, members: [m[0].id, m[1].id, m[2].id], demand: c.rng.pick(['books', 'narcotics', 'step_aside', 'fronts']), kind: 'young', since: c.w.day } as never; c.w.factions.push(f!); }
  return f && { faction: f.id };
}
