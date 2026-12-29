// What the law's letters are brought with, for the check of the cards. The cases made here are closed ones, so that the city does nothing
// with them when the check moves on; and whoever is jailed for the yard is let out again at the next telling.
import { addEvidence } from '../../sim/law';
import { seatsOf } from '../../sim/seats';
import { JOBS } from '../../sim/data/jobs';
import { isAlive, isInside, nid, type Ctx } from '../../sim/world';
import type { Cast } from '../../sim/director';
import type { Investigation, Person } from '../../sim/types';

type Bring = (c: Ctx, p: Person, n: number) => Cast | undefined;
const folk = (c: Ctx, p: Person, ok: (q: Person) => boolean = () => true) => { const all = Object.values(c.w.people).filter((q) => isAlive(q) && q.id !== p.id && !isInside(c.w, q) && ok(q)); return all.length ? c.rng.pick(all) : undefined; };
const mate = (c: Ctx, p: Person) => (p.outfitId === null ? undefined : folk(c, p, (q) => q.outfitId === p.outfitId && (q.rank === 'soldier' || q.rank === 'capo')));

function file(c: Ctx, p: Person, n: number, who = p): Investigation | undefined {
  const o = p.outfitId === null ? undefined : c.w.outfits[p.outfitId], lead = folk(c, p, (q) => q.outfitId === null);
  if (!o || !lead) return undefined;
  if (n % 3) lead.traits = [...lead.traits.filter((t) => t !== 'honest' && t !== 'crooked'), n % 3 === 1 ? 'honest' : 'crooked'];
  const rat = mate(c, p);
  const inv: Investigation = { id: nid(c.w), agency: n % 2 ? 'federal' : 'police', lead: lead.id, outfit: o.id, targets: [who.id], evidence: [], phase: 'closed', started: c.w.day, phaseSince: c.w.day, sources: rat ? [rat.id] : [], knownBy: [o.id], why: 'a truck of furs', defendants: [{ id: who.id, charge: 'extortion', bail: n % 2 === 0 }] };
  for (let i = 0; i < [1, 4, 8][n % 3]; i++) addEvidence(inv, 'physical', who.id, 8, c.w.day, 'a car');
  if (rat) (c.w.informants ??= []).push({ person: rat.id, outfit: o.id, kind: 'flipped', since: c.w.day - 800, burned: c.w.day } as never);
  (c.w.cases ??= []).push(inv);
  return inv;
}

let held: Person | undefined;
function jailed(c: Ctx, p: Person) {
  if (held) held.inside = undefined;
  held = p;
  p.inside = { prison: 'coldwater', since: c.w.day, until: c.w.day + 30, juice: 30, crime: 'a job' };
}

export const BROUGHT: Record<string, Bring> = {
  case_known: (c, p, n) => { const i = file(c, p, n); return i && { inv: i.id }; },
  indicted: (c, p, n) => { const i = file(c, p, n); return i && { inv: i.id }; },
  trial_lawyer: (c, p, n) => { const i = file(c, p, n); return i && { inv: i.id }; },
  trial_witness: (c, p, n) => { const i = file(c, p, n), r = folk(c, p); return i && r && { inv: i.id, rat: r.id }; },
  verdict: (c, p, n) => { const i = file(c, p, n); return i && { inv: i.id, verdict: ['guilty', 'acquitted', 'plea', 'dropped'][n % 4], years: [1, 6, 3, 0][n % 4], charge: 'extortion' }; },
  law_trouble: (c, p, n) => { const m = mate(c, p) ?? folk(c, p, (q) => q.houseId === p.houseId), i = m && file(c, p, n, m); return m && i ? { inv: i.id, man: m.id } : undefined; },
  witness: (c, p, n) => { const r = mate(c, p), i = file(c, p, n); return r && i ? { inv: i.id, rat: r.id } : undefined; },
  rat_sign: (c, p) => { const o = p.outfitId; if (o === null) return undefined; const team = Object.values(c.w.people).filter((q) => isAlive(q) && q.outfitId === o && q.id !== p.id).slice(0, 4); return team.length > 1 ? { names: JSON.stringify(team.map((q) => q.id)), text: `The police were waiting at the meet. Only ${team.length} men knew about it.` } : undefined; },
  rat_found: (c, p) => { const r = mate(c, p); return r && { rat: r.id }; },
  test_result: () => ({ text: 'Nothing came back. Either they are clean, or they are careful.' }),
  flip_offer: (c, p, n) => { const i = file(c, p, n); return i && { inv: i.id }; },
  exposed: () => ({}),
  yard_test: (c, p) => { const o = folk(c, p, (q) => q.sex === 'm' && q.outfitId !== p.outfitId); if (!o) return undefined; jailed(c, p); return { other: o.id }; },
  guard_offer: (c, p, n) => { const s = seatsOf(c.w).filter((q) => q.kind === 'guards'); if (!s.length || p.outfitId === null) return undefined; jailed(c, p); return { guard: s[n % s.length].id }; },
  pinched: (c, p, n) => { const id = nid(c.w); if (n % 2) (c.w.jobs ??= []).push({ id, def: JOBS[n % JOBS.length].key, hood: p.hood, crew: [], done: true } as never); return { job: id, years: 1 + (n % 5) }; },
};
