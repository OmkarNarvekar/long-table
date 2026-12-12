// News travels through people, not by magic. Each telling can blur it.
import { YEAR } from './calendar';
import type { Deed, Person, World } from './types';
import { closeKin, ensureIndex, getRel, hatred, isAlive, P, remember, skill, type Ctx } from './world';

export const VIOLENT = new Set(['murder', 'beating', 'slap', 'tried_to_kill']);

/** Who the victim's people will believe did it. Usually the truth, sometimes the man they already hated. */
export function suspect(c: Ctx, deed: Deed, observer: Person): number {
  const { w, rng } = c;
  if (deed.public || deed.witnesses.includes(observer.id) || observer.id === deed.actor) return deed.actor;
  const actor = w.people[deed.actor];
  const disc = actor ? skill(actor, 'discretion') : 10;
  const pTrue = Math.min(0.95, 0.38 + (10 - disc) * 0.035 + (deed.witnesses.length ? 0.25 : 0));
  if (rng.chance(pTrue)) return deed.actor;
  // otherwise: the man the observer (or the victim) already had reason to suspect
  const target = w.people[deed.target];
  const pool: number[] = [];
  const idx = ensureIndex(w);
  for (const who of [observer.id, deed.target]) {
    const bs = idx.relsBy.get(who);
    if (!bs) continue;
    for (const b of bs) {
      if (b === deed.target || b === observer.id) continue;
      if (!idx.alive.has(b)) continue;
      const q = w.people[b];
      if (q.sex !== 'm' || q.tier !== 'full') continue;
      if (hatred(w, b, deed.target) > 10 || hatred(w, who, b) > 25) pool.push(b);
    }
  }
  // a member of a house the victim's house is at feud with
  if (target) for (const f of w.feuds) {
    if (f.ended) continue;
    const other = f.a === target.houseId ? f.b : f.b === target.houseId ? f.a : -1;
    if (other < 0) continue;
    for (const id of idx.full) { const q = w.people[id]; if (q.houseId === other && q.sex === 'm' && q.born < w.day - 18 * YEAR) pool.push(id); }
  }
  if (!pool.length) return deed.actor;
  return rng.pick(pool);
}

/** Someone learns of a deed. Writes the memories and reputation that follow from what they believe. */
export function learn(c: Ctx, deed: Deed, who: Person, believed: number) {
  const { w } = c;
  if (deed.known[who.id] !== undefined) return;
  deed.known[who.id] = believed;
  if (believed !== deed.actor) w.metrics.wrongBeliefs++;
  const culprit = w.people[believed];
  if (!culprit || who.id === believed) return;
  const target = w.people[deed.target];
  const kinOfTarget = target && (closeKin(w, target).some((k) => k.id === who.id) || (target.houseId === who.houseId && who.tier === 'full'));
  const sev = deed.severity;
  // reputation is built from what people believe they know
  repFromDeed(w, culprit, deed, 1);
  if (kinOfTarget && who.id !== deed.target) {
    if (deed.act === 'murder') remember(w, who.id, culprit.id, { kind: 'wound', act: 'killed_kin', w: kinWeight(w, who, target!), victim: deed.target, place: deed.place, witnesses: deed.witnesses.length, deed: deed.id, day: deed.day });
    else if (deed.act === 'beating') remember(w, who.id, culprit.id, { kind: 'wound', act: 'beat_kin', w: 14 + sev * 2, victim: deed.target, place: deed.place, deed: deed.id, day: deed.day });
    else if (deed.act === 'slap') remember(w, who.id, culprit.id, { kind: 'slight', act: 'slapped_public', w: 8, victim: deed.target, place: deed.place, witnesses: deed.witnesses.length, deed: deed.id, day: deed.day });
    else if (deed.act === 'tried_to_kill') remember(w, who.id, culprit.id, { kind: 'wound', act: 'tried_to_kill', w: 30, victim: deed.target, place: deed.place, deed: deed.id, day: deed.day });
  } else if (VIOLENT.has(deed.act) && who.id !== deed.target) {
    // the street's reaction: dread of the man who did it, and a cooler eye
    if (sev >= 3 && who.tier === 'full') remember(w, who.id, culprit.id, { kind: 'dread', act: 'reputation', w: 3 + sev * 2, deed: deed.id, day: deed.day });
  } else if ((deed.act === 'funeral_paid' || deed.act === 'generosity') && who.tier === 'full') {
    remember(w, who.id, culprit.id, { kind: 'esteem', act: 'paid_funeral', w: 4, victim: deed.target, deed: deed.id, day: deed.day });
  }
}

function kinWeight(w: World, who: Person, victim: Person): number {
  if (who.spouse === victim.id) return 75;
  if (victim.father === who.id || victim.mother === who.id) return 90;
  if (who.father === victim.id || who.mother === victim.id) return 80;
  if (who.father !== undefined && who.father === victim.father) return 70;
  return 40;
}

export function repFromDeed(w: World, culprit: Person, deed: Deed, scale: number) {
  const known = Object.keys(deed.known).length;
  const dim = 1 / Math.sqrt(Math.max(1, known));
  const s = deed.severity * scale * dim * 2.2;
  const r = culprit.rep;
  switch (deed.act) {
    case 'murder': r.menace += s * 2.5; break;
    case 'tried_to_kill': r.menace += s * 1.2; break;
    case 'beating': r.menace += s * 1.4; break;
    case 'slap': r.menace += s * 0.6; break;
    case 'funeral_paid': case 'generosity': r.generosity += s * 2; break;
    case 'favour': r.generosity += s; r.honour += s * 0.4; break;
    case 'broke_word': r.honour -= s * 2; break;
    case 'kept_word': r.honour += s * 1.2; break;
    case 'scheme': r.cunning += s * 1.5; break;
    case 'betrayal': r.honour -= s * 2.5; break;
  }
  for (const k of ['honour', 'menace', 'generosity', 'cunning'] as const) r[k] = Math.max(-100, Math.min(100, r[k]));
}

/** Monthly: those who know tell a few of the people they talk to. Each telling can distort. */
export function spreadRumours(c: Ctx) {
  const { w, rng } = c;
  const idx = ensureIndex(w);
  for (const d of w.deeds) {
    if (d.spread <= 0) continue;
    const knowers = Object.keys(d.known).map(Number);
    const tellers = knowers.length > 12 ? rng.shuffle(knowers.slice()).slice(0, 12) : knowers;
    for (const t of tellers) {
      const teller = w.people[t];
      if (!isAlive(teller) || teller.tier !== 'full') continue;
      // the man who did it does not talk about it, unless he wants it known
      if (t === d.actor && !d.public) continue;
      const talk = 0.55 - skill(teller, 'discretion') * 0.02;
      if (!rng.chance(talk)) continue;
      const bs = idx.relsBy.get(t);
      if (!bs || !bs.size) continue;
      const pool = [...bs];
      for (let i = 0; i < 2; i++) {
        const listenerId = pool[Math.floor(rng.next() * pool.length)];
        if (!idx.alive.has(listenerId) || d.known[listenerId] !== undefined) continue;
        const listener = w.people[listenerId];
        if (listener.tier !== 'full') continue;
        let version = d.known[t];
        // distortion: the teller's own enemies make convenient culprits
        if (!d.public && rng.chance(0.03 + (10 - skill(teller, 'cunning')) * 0.002)) {
          const r = idx.relsBy.get(t);
          if (r) {
            const enemies = [...r].filter((b) => b !== d.target && idx.alive.has(b) && hatred(w, t, b) > 30 && w.people[b].sex === 'm');
            if (enemies.length) version = rng.pick(enemies);
          }
        }
        learn(c, d, listener, version);
      }
    }
    d.spread--;
  }
  // forget the details of old news, keep the deed itself for the record
  const cutoff = w.day - 3 * YEAR;
  w.deeds = w.deeds.filter((d) => d.day >= cutoff || d.severity >= 4);
  if (w.deeds.length > 900) w.deeds = w.deeds.slice(-900);
}

export function believedCulprit(w: World, deedId: number | undefined, who: number): number | undefined {
  if (deedId === undefined) return undefined;
  const d = w.deeds.find((x) => x.id === deedId);
  return d?.known[who];
}

export function personalRel(w: World, a: number, b: number) { return getRel(w, a, b); }
export { P };
