import { TRAITS } from './data/traits';
import { YEAR } from './calendar';
import type { Memory, MemoryKind, Person, World } from './types';
import { age, chron, ensureIndex, getRel, has, houseMembers, isAlive, isInside, P, recompute, rel, remember, skill, type Ctx } from './world';

// Monthly fade rates by kind. Grievances last; gratitude does not.
const FADE: Record<MemoryKind, number> = {
  wound: 0.0045, debt: 0.009, betrayal: 0.0035, humiliation: 0.007, bond: 0.0022, slight: 0.055, dread: 0.018, esteem: 0.014,
};

function fadeMult(p: Person): number {
  let m = 1;
  for (const t of p.traits) { const f = TRAITS[t]?.fade; if (f) m *= f; }
  return m;
}

/** Monthly: every memory held by a living, fully simulated person loses a little weight. */
export function fadeMemories(w: World, months = 1) {
  const idx = ensureIndex(w);
  for (const [a, byB] of idx.rm) {
    if (!idx.alive.has(a)) continue;
    const mult = fadeMult(w.people[a]);
    for (const r of byB.values()) {
      if (!r.mems.length) continue;
      for (let i = r.mems.length - 1; i >= 0; i--) {
        const m = r.mems[i];
        let rate = FADE[m.kind] * mult;
        if (m.kind === 'humiliation' && m.witnesses > 0) rate *= 0.5;
        if (m.inherited) rate *= 1.4; // a story heard fades faster than a wound felt, unless it is told again
        if (m.w0 >= 60) rate *= 0.6;   // the worst things fade slowest
        const k = 1 - rate;
        m.w *= months === 1 ? k : months === 3 ? k * k * k : Math.pow(k, months);
        if (m.w < 1.5) r.mems.splice(i, 1);
      }
      recompute(r);
    }
  }
}

/** The heir a grudge against a dead man passes onto: his eldest living son, or the head of his house. */
export function grudgeHeir(w: World, dead: Person): Person | undefined {
  const sons = dead.children.map((c) => w.people[c]).filter((c) => isAlive(c) && c.sex === 'm').sort((a, b) => a.born - b.born);
  if (sons.length) return sons[0];
  const kids = dead.children.map((c) => w.people[c]).filter(isAlive).sort((a, b) => a.born - b.born);
  if (kids.length) return kids[0];
  const house = w.houses[dead.houseId];
  const head = P(w, house?.head);
  if (isAlive(head) && head.id !== dead.id) return head;
  const members = houseMembers(w, dead.houseId).filter((p) => p.sex === 'm').sort((a, b) => a.born - b.born);
  return members[0];
}

/** A man's friends come to the house when he is dead, and some of them go on coming. His children start with a little of what
 *  was between them, and so do the friends with the children: only the best three, and only where it was real. */
export function inheritFriends(c: Ctx, dead: Person) {
  const { w } = c;
  const kids = dead.children.map((id) => w.people[id]).filter((p) => isAlive(p) && age(w, p) >= 6);
  if (!kids.length) return;
  const near: { q: Person; n: number }[] = [];
  for (const id of ensureIndex(w).relsBy.get(dead.id) ?? []) {
    const q = w.people[id], r = getRel(w, dead.id, id);
    if (!r || !isAlive(q) || q.houseId === dead.houseId || q.tier !== 'full') continue;
    const n = Math.max(0, ...r.mems.filter((m) => m.kind === 'bond' && !m.inherited).map((m) => m.w)) + (dead.friends?.includes(id) ? 14 : 0);
    // it has to have gone both ways
    if (n >= 16 && r.f.affection >= 24 && (getRel(w, id, dead.id)?.f.affection ?? 0) >= 24) near.push({ q, n });
  }
  near.sort((a, b) => b.n - a.n || a.q.id - b.q.id);
  for (const { q, n } of near.slice(0, 3)) {
    for (const k of kids) {
      const weight = Math.min(18, 6 + n * 0.3);
      remember(w, k.id, q.id, { kind: 'bond', act: 'fathers_friend', w: weight, victim: dead.id, inherited: 1 });
      remember(w, q.id, k.id, { kind: 'bond', act: 'friends_child', w: weight, victim: dead.id, inherited: 1 });
    }
    if (dead.houseId === w.player.houseId) chron(w, { kind: 'life', text: `${q.first} ${q.last} stayed after the others had gone, and did the washing up, and told ${kids[0].first} a story about ${dead.first} that nobody in the house had heard.`, people: [q.id, kids[0].id, dead.id], houses: [dead.houseId, q.houseId], weight: 1, public: false });
  }
}

/** Children (and a spouse) receive a dying person's heaviest grievances at reduced weight. */
export function inheritGrievances(c: Ctx, dead: Person) {
  const { w } = c;
  const heirs = dead.children.map((id) => w.people[id]).filter((p) => isAlive(p) && age(w, p) >= 6);
  const spouse = P(w, dead.spouse);
  if (isAlive(spouse)) heirs.push(spouse);
  if (!heirs.length) return;
  const idx = ensureIndex(w);
  const bs = idx.relsBy.get(dead.id);
  if (!bs) return;
  for (const b of bs) {
    const r = getRel(w, dead.id, b);
    if (!r) continue;
    for (const m of r.mems) {
      if (m.kind !== 'wound' && m.kind !== 'betrayal' && m.kind !== 'humiliation') continue;
      if (m.w < 18) continue;
      let subject = w.people[m.subject];
      let orig = m.orig;
      if (subject.died !== undefined) {
        const h = grudgeHeir(w, subject);
        if (!h) continue;
        orig = orig ?? subject.id;
        subject = h;
      }
      for (const heir of heirs) {
        if (heir.id === subject.id) continue;
        if (heir.houseId === subject.houseId && heir.id !== spouse?.id) continue; // no grudges inside the bloodline by inheritance
        const factor = heir.id === spouse?.id ? 0.4 : 0.55;
        remember(w, heir.id, subject.id, {
          kind: m.kind, act: m.act, w: m.w * factor, w0: m.w0, day: m.day, victim: m.victim ?? dead.id, place: m.place,
          witnesses: m.witnesses, inherited: (m.inherited ?? 0) + 1, deed: m.deed, what: m.what,
        });
        const nm = latestMem(w, heir.id, subject.id, m.act);
        if (nm && orig !== undefined) nm.orig = orig;
      }
    }
  }
}

function latestMem(w: World, a: number, b: number, act: string): Memory | undefined {
  const r = getRel(w, a, b);
  if (!r) return undefined;
  for (let i = r.mems.length - 1; i >= 0; i--) if (r.mems[i].act === act) return r.mems[i];
  return undefined;
}

export interface TellingResult { elder: Person; told: { subject: Person; act: string; day: number; victim?: number }[]; young: Person[] }

/** Who tells it at this table, and what: of the three oldest who are there, the one who carries the most, with the heaviest of it first. */
export function tellerOf(w: World, houseId: number): { elder: Person; mems: Memory[] } | undefined {
  const elders = houseMembers(w, houseId).filter((p) => age(w, p) >= 45 && p.tier === 'full' && !isInside(w, p)).sort((a, b) => a.born - b.born);
  let best: { elder: Person; mems: Memory[] } | undefined;
  for (const e of elders.slice(0, 3)) {
    const mems = heavyGrievances(w, e).filter((m) => m.w >= 15);
    if (mems.length && (!best || sum(mems) > sum(best.mems))) best = { elder: e, mems };
  }
  return best && { elder: best.elder, mems: best.mems.slice(0, 2) };
}
/** Who is hated for it now: the one who did it, or whoever has his name since he died. */
export function blamed(w: World, m: Memory): Person | undefined { const s = w.people[m.subject]; return s.died === undefined ? s : grudgeHeir(w, s); }

/**
 * The Telling: at Easter, Christmas, weddings and wakes the old people retell the family's grievances,
 * and the young carry them a little further.
 */
export function performTelling(c: Ctx, houseId: number, occasion: string): TellingResult | undefined {
  const { w } = c;
  const young = houseMembers(w, houseId).filter((p) => { const a = age(w, p); return a >= 7 && a <= 35; });
  const best = young.length ? tellerOf(w, houseId) : undefined;
  if (!best) return undefined;
  const elder = best.elder;
  const told: TellingResult['told'] = [];
  for (const m of best.mems) {
    const subject = blamed(w, m);
    if (!subject) continue;
    const orig = m.orig ?? (subject.id === m.subject ? undefined : m.subject);
    if (subject.houseId === houseId) continue;
    for (const y of young) {
      if (y.id === subject.id) continue;
      const r = rel(w, y.id, subject.id);
      const existing = r.mems.find((x) => x.act === m.act && x.day === m.day);
      const gain = m.w0 * (has(elder, 'vindictive') ? 0.22 : 0.15) * (has(y, 'forgiving') ? 0.5 : 1) * (0.8 + skill(elder, 'presence') / 50);
      if (existing) {
        existing.w = Math.min(existing.w0 * 0.8, existing.w + gain);
        existing.told = (existing.told ?? 0) + 1;
        recompute(r);
      } else {
        const nm = remember(w, y.id, subject.id, {
          kind: m.kind, act: m.act, w: gain * 1.6, w0: m.w0, day: m.day, victim: m.victim ?? (m.inherited ? undefined : elder.id), place: m.place,
          witnesses: m.witnesses, inherited: (m.inherited ?? 0) + 1, deed: m.deed, what: m.what,
        });
        if (nm) { nm.told = 1; if (orig !== undefined) nm.orig = orig; }
      }
    }
    // the elder's own memory is refreshed by the telling, too
    m.w = Math.min(m.w0, m.w + m.w0 * 0.05);
    told.push({ subject, act: m.act, day: m.day, victim: m.victim });
  }
  if (!told.length) return undefined;
  w.metrics.tellings++;
  void occasion;
  return { elder, told, young };
}

export function heavyGrievances(w: World, p: Person): Memory[] {
  const out: Memory[] = [];
  const bs = ensureIndex(w).relsBy.get(p.id);
  if (!bs) return out;
  for (const b of bs) {
    const r = getRel(w, p.id, b);
    if (!r) continue;
    for (const m of r.mems) if ((m.kind === 'wound' || m.kind === 'betrayal' || m.kind === 'humiliation') && m.w0 >= 30) out.push(m);
  }
  return out.sort((a, b) => b.w - a.w);
}

const sum = (ms: Memory[]) => ms.reduce((a, m) => a + m.w, 0);

/** A house that stops telling the story lets its young forget faster. */
export function letStoryRest(w: World, houseId: number) {
  for (const y of houseMembers(w, houseId)) {
    if (age(w, y) > 35) continue;
    const bs = ensureIndex(w).relsBy.get(y.id);
    if (!bs) continue;
    for (const b of bs) {
      const r = getRel(w, y.id, b);
      if (!r) continue;
      let ch = false;
      for (const m of r.mems) if (m.inherited) { m.w *= 0.75; ch = true; }
      if (ch) recompute(r);
    }
  }
}

export function memoryAgeYears(w: World, m: Memory) { return (w.day - m.day) / YEAR; }

export { chron };
