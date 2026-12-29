// From grudge to rival to nemesis; and blood feuds between houses.
import { YEAR } from './calendar';
import type { BloodFeud, Memory, Person, World } from './types';
import { age, chron, ensureIndex, getRel, has, hatred, hatredOf, houseMembers, isAlive, nid, P, skill, type Ctx } from './world';
import { grudgeHeir } from './memory';
import { nm, he, his, him, He, yearOfDay, first, folk } from './text';

let feudKey = '';
let feudIdx = new Map<string, BloodFeud>();
export function activeFeud(w: World, h1: number, h2: number): BloodFeud | undefined {
  const key = `${w.seed}|${w.day}|${w.feuds.length}`;
  if (key !== feudKey) {
    feudKey = key; feudIdx = new Map();
    for (const f of w.feuds) if (!f.ended) { feudIdx.set(`${f.a}|${f.b}`, f); feudIdx.set(`${f.b}|${f.a}`, f); }
  }
  const f = feudIdx.get(`${h1}|${h2}`);
  return f && !f.ended ? f : undefined;
}

/** Blood between houses. Fed by killings, ended by a sit-down, a marriage, extinction or a deathbed. `over` is whoever was killed. */
export function feedFeud(c: Ctx, wronged: number, culprit: number, cause: string, death: boolean, over?: number): BloodFeud | undefined {
  const { w } = c;
  if (wronged === culprit) return undefined;
  const hw = w.houses[wronged], hc = w.houses[culprit];
  if (!hw || !hc) return undefined;
  // a feud needs a house with someone in it to carry it
  if (houseMembers(w, wronged).filter((p) => p.tier === 'full').length < 2) return undefined;
  let f = activeFeud(w, wronged, culprit);
  if (!f) {
    f = { id: nid(w), a: wronged, b: culprit, started: w.day, cause, deaths: { a: 0, b: 0 }, heat: 0, lastBlood: w.day };
    w.feuds.push(f);
    w.metrics.feudsStarted++;
    chron(w, {
      kind: 'feud', about: over, head: `Blood between the ${folk(hw.name)} and the ${folk(hc.name)}`,
      text: `There is blood now between the ${hw.name} family and the ${hc.name} family. It began with ${cause}. The old people on both sides have stopped going to the same church.`,
      people: [], houses: [wronged, culprit], weight: 4, public: true,
    });
  }
  if (death) { if (f.a === wronged) f.deaths.a++; else f.deaths.b++; f.lastBlood = w.day; }
  f.heat = Math.min(100, f.heat + (death ? 35 : 10));
  return f;
}

export function endFeud(c: Ctx, f: BloodFeud, reason: NonNullable<BloodFeud['endReason']>, detail: string) {
  const { w } = c;
  f.ended = w.day; f.endReason = reason;
  w.metrics.feudsEnded++;
  const A = w.houses[f.a], B = w.houses[f.b];
  const years = Math.max(1, Math.round((w.day - f.started) / YEAR));
  const dead = f.deaths.a + f.deaths.b;
  const heads: Record<string, string> = {
    sitdown: `The ${folk(A.name)} and the ${folk(B.name)} sit down`,
    marriage: `A wedding ends the feud of ${A.name} and ${B.name}`,
    extinction: `The feud of ${A.name} and ${B.name} ends with the last of a line`,
    forgiveness: `A deathbed forgiveness`,
    faded: `An old feud, quietly over`,
  };
  chron(w, {
    kind: 'feud_end', head: heads[reason],
    text: `${detail} The feud had lasted ${years} ${years === 1 ? 'year' : 'years'} and cost ${dead === 0 ? 'no lives, only years' : dead === 1 ? 'one life' : dead + ' lives'}.`,
    people: [], houses: [f.a, f.b], weight: 4, public: true,
  });
}

/** Monthly bookkeeping on feuds: cooling, and endings by extinction or time. */
export function tickFeuds(c: Ctx) {
  const { w } = c;
  for (const f of w.feuds) {
    if (f.ended) continue;
    f.heat *= 0.985;
    const am = houseMembers(w, f.a).filter((p) => p.tier === 'full');
    const bm = houseMembers(w, f.b).filter((p) => p.tier === 'full');
    if (!am.length || !bm.length) {
      const gone = !am.length ? w.houses[f.a] : w.houses[f.b];
      endFeud(c, f, 'extinction', `No one of the ${gone.name} name is left in the city to carry it.`);
      continue;
    }
    if (f.heat < 3 && w.day - f.lastBlood > 22 * YEAR) {
      // it only truly fades if nobody still holds a heavy wound
      const carriers = [...am, ...bm].filter((p) => carriesFeud(w, p, f));
      if (!carriers.length) endFeud(c, f, 'faded', `Nobody remembers anymore who owes whom. The ${w.houses[f.a].name} and ${w.houses[f.b].name} grandchildren went to the same school.`);
    }
  }
}

export function carriesFeud(w: World, p: Person, f: BloodFeud): boolean {
  const other = p.houseId === f.a ? f.b : f.a;
  const bs = ensureIndex(w).relsBy.get(p.id);
  if (!bs) return false;
  for (const b of bs) {
    const q = w.people[b];
    if (!q || q.houseId !== other) continue;
    if (hatred(w, p.id, b) > 35) return true;
  }
  return false;
}

/** The heaviest memory that defines a hatred. */
export function definingMemory(w: World, a: number, b: number): Memory | undefined {
  const r = getRel(w, a, b);
  if (!r) return undefined;
  let best: Memory | undefined;
  for (const m of r.mems) if ((m.kind === 'wound' || m.kind === 'betrayal' || m.kind === 'humiliation') && (!best || m.w0 > best.w0)) best = m;
  return best;
}

/**
 * Monthly (staggered): hostility climbs in steps. Grudge, then rival, then nemesis.
 * A nemesis is rare: one per person, a long plan, handed to the children.
 */
export function tickHostility(c: Ctx, people: Person[]) {
  const { w, rng } = c;
  const idx = ensureIndex(w);
  for (const p of people) {
    if (!isAlive(p) || age(w, p) < 15) continue;
    const bs = idx.relsBy.get(p.id);
    if (!bs) continue;
    let worst: { id: number; h: number } | undefined;
    for (const b of bs) {
      if (!idx.alive.has(b)) continue;
      const r = getRel(w, p.id, b)!;
      const h = hatredOf(r);
      if (h >= 60 && r.lvl !== 'rival') {
        r.lvl = 'rival';
        w.metrics.rivalsFormed++;
      } else if (h >= 22 && h < 60 && !r.lvl) r.lvl = 'grudge';
      else if (h < 12 && r.lvl) r.lvl = undefined;
      if (!worst || h > worst.h) worst = { id: b, h };
    }
    if (p.vendetta) continue;
    if (!worst || worst.h < 115) continue;
    const def = definingMemory(w, p.id, worst.id);
    if (!def || def.w0 < 60) continue;
    const target = w.people[worst.id];
    // the trigger: a vindictive man swears it sooner; a forgiving one rarely does
    let pr = 0.004 + (worst.h - 115) * 0.0002;
    if (has(p, 'vindictive')) pr *= 2.5;
    if (has(p, 'proud')) pr *= 1.4;
    if (has(p, 'forgiving')) pr *= 0.2;
    if (has(p, 'merciful')) pr *= 0.5;
    if (!rng.chance(pr)) continue;
    swearVendetta(c, p, target, def);
  }
}

export function swearVendetta(c: Ctx, p: Person, target: Person, def: Memory | undefined, inheritedFrom?: number) {
  const { w } = c;
  const plan: 'kill' | 'ruin' | 'humiliate' = skill(p, 'nerve') >= 9 && !has(p, 'merciful') ? 'kill' : skill(p, 'cunning') >= 10 ? 'ruin' : 'humiliate';
  p.vendetta = { target: target.id, since: w.day, origin: def ? def.act : 'old_blood', plan, inheritedFrom };
  if (inheritedFrom === undefined) w.metrics.nemesesFormed++; else w.metrics.nemesesInherited++;
  if (!target.traits.includes('marked') && plan === 'kill' && c.rng.chance(0.5)) target.traits.push('marked');
  const victim = def ? P(w, def.victim) : undefined;
  const why = def
    ? def.act === 'killed_kin' && victim ? `for ${victim.first}, killed in ${yearOfDay(def.day)}`
      : def.act === 'slapped_public' ? `for a slap in front of ${def.witnesses} people in ${yearOfDay(def.day)}`
        : def.act === 'refused_favour' ? `for a debt of honour refused in ${yearOfDay(def.day)}`
          : def.act === 'passed_over' ? `for the chair given to the wrong man in ${yearOfDay(def.day)}`
            : def.act === 'affair' || def.act === 'affair_spouse' ? `for what was done in ${his(p)} own bed in ${yearOfDay(def.day)}`
              : `for what happened in ${yearOfDay(def.day)}`
    : 'for the old blood';
  const text = inheritedFrom !== undefined
    ? `${nm(P(w, inheritedFrom))} made ${nm(p)} promise, at the end, that ${nm(target)} would answer ${why}. ${first(p)} promised.`
    : c.rng.pick([
      `Something settled in ${nm(p)} that season. ${He(p)} stopped speaking of ${nm(target)} at all. Those who knew ${him(p)} understood that was worse. It is ${why}.`,
      `${nm(p)} has sworn, in front of ${his(p)} family, that ${nm(target)} will answer ${why}. ${He(p)} is not a ${p.sex === 'm' ? 'man' : 'woman'} who swears often.`,
    ]);
  chron(w, { kind: 'nemesis', head: `${p.first} ${p.last} and ${target.first} ${target.last}`, text, people: [p.id, target.id], houses: [p.houseId, target.houseId], weight: 4, public: false });
}

/** When the holder of a vendetta dies, it passes to a child; when the target dies first, it may fall to his son. */
export function passVendetta(c: Ctx, dead: Person) {
  const { w, rng } = c;
  // the dead man's own vendetta
  if (dead.vendetta) {
    const target = P(w, dead.vendetta.target);
    if (isAlive(target)) {
      const heirs = dead.children.map((id) => w.people[id]).filter((x) => isAlive(x) && !x.vendetta && age(w, x) >= 10)
        .sort((a, b) => (b.sex === 'm' ? 1 : 0) - (a.sex === 'm' ? 1 : 0) || a.born - b.born);
      const heir = heirs.find((h) => !has(h, 'forgiving')) ?? undefined;
      if (heir && rng.chance(has(dead, 'vindictive') ? 0.9 : 0.6)) swearVendetta(c, heir, target, definingMemory(w, dead.id, target.id), dead.id);
    }
  }
  // anyone whose nemesis this was
  for (const id of ensureIndex(w).alive) {
    const p = w.people[id];
    if (p.vendetta?.target !== dead.id) continue;
    const byHand = dead.killer === p.id;
    if (byHand) {
      w.metrics.vendettasFulfilled++;
      p.vendetta = undefined;
      continue;
    }
    const heir = grudgeHeir(w, dead);
    if (heir && heir.houseId !== p.houseId && (has(p, 'vindictive') || rng.chance(0.3))) {
      p.vendetta = { ...p.vendetta, target: heir.id, since: w.day };
      chron(w, {
        kind: 'nemesis', head: `Cheated of it`,
        text: `${nm(dead)} died before ${nm(p)} could reach ${him(dead)}. ${nm(p)} did not go to the funeral. ${He(p)} has begun asking about ${nm(heir)} instead.`,
        people: [p.id, heir.id, dead.id], houses: [p.houseId, heir.houseId], weight: 3, public: false,
      });
    } else {
      p.vendetta = undefined;
      chron(w, {
        kind: 'nemesis_end', head: `${nm(p)} is too late for ${nm(dead)}`,
        text: `${nm(dead)} died before ${nm(p)} could reach ${him(dead)}. ${nm(p)} went to the funeral and stood at the back, and nobody could read ${his(p)} face.`,
        people: [p.id, dead.id], houses: [p.houseId, dead.houseId], weight: 2, public: false,
      });
    }
  }
}

export function feudsOf(w: World, houseId: number): BloodFeud[] { return w.feuds.filter((f) => !f.ended && (f.a === houseId || f.b === houseId)); }
export { he };
