// What people do to each other. Each act writes memories, deeds, reputation and a line in the record.
import type { Deed, FavourSize, Person, Secret, World } from './types';
import { markBeating } from './face';
import { yearOf } from './calendar';
import { gainTrait } from './world';
import {
  age, chron, closeKin, ensureIndex, has, houseMembers, isAlive, lately, nid, P, recompute, rel, remember, skill, type Ctx,
} from './world';
import { learn, repFromDeed, suspect } from './rumour';
import { feedFeud, activeFeud, endFeud } from './hostility';
import { grantFavour } from './favours';
import { die } from './life';
import { promote } from './gen';
import { NICKS } from './data/names';
import { defenceText } from './deaths';
import {
  beatingText, Cap, failedHitText, favourText, first, He, him, his, murderText, nm, numberWord, slapText, venue, yearOfDay, he } from './text';
import { raise } from './events';
import { isPicked } from './crews';
import { afterKilling } from './ops';
import { killedAcross } from './unions';
import { addHeat } from './street';

export function makeDeed(c: Ctx, act: string, actor: Person, target: Person, severity: number, place: string, witnesses: Person[], pub: boolean): Deed {
  const { w } = c;
  const d: Deed = {
    id: nid(w), act, actor: actor.id, target: target.id, day: w.day, place, severity, public: pub,
    witnesses: witnesses.map((x) => x.id), known: {}, spread: severity * 3 + (pub ? 5 : 0),
  };
  w.deeds.push(d);
  d.known[actor.id] = actor.id;
  return d;
}

/** Bystanders: people who live or work near where it happened. Sometimes an ordinary person is pulled into the story. */
// who lives where, gathered once a day: witnesses are picked often, and the city is large
const hoodCache = new WeakMap<World, { key: string; by: Map<number, Person[]> }>();
function peopleIn(w: World, hood: number): Person[] {
  const idx = ensureIndex(w);
  const key = `${w.day}`;   // the newborn and the newly moved can wait a day to be witnesses
  let hc = hoodCache.get(w);
  if (!hc || hc.key !== key) {
    hc = { key, by: new Map() };
    for (const id of idx.alive) { const p = w.people[id]; let a = hc.by.get(p.hood); if (!a) hc.by.set(p.hood, (a = [])); a.push(p); }
    hoodCache.set(w, hc);
  }
  return hc.by.get(hood) ?? [];
}

export function pickWitnesses(c: Ctx, hood: number, exclude: number[], n: number): Person[] {
  const { w, rng } = c;
  if (n <= 0) return [];
  const pool: Person[] = [];
  for (const p of peopleIn(w, hood)) {
    if (p.hood !== hood || !isAlive(p) || exclude.includes(p.id) || age(w, p) < 14) continue;
    pool.push(p);
  }
  const out: Person[] = [];
  rng.shuffle(pool);
  for (const p of pool) {
    if (out.length >= n) break;
    if (p.tier === 'light' && !rng.chance(0.35)) continue;
    if (p.tier === 'light') promote(c, p);
    out.push(p);
  }
  return out;
}

function kinAndHouse(w: World, target: Person): Person[] {
  const set = new Map<number, Person>();
  for (const k of closeKin(w, target)) if (isAlive(k)) set.set(k.id, k);
  for (const m of houseMembers(w, target.houseId)) if (m.tier === 'full' && age(w, m) >= 8) set.set(m.id, m);
  set.delete(target.id);
  return [...set.values()];
}

/** Answering a grievance spends some of it. Not all: vindictive men keep the change. */
function spend(w: World, actor: Person, target: Person, factor: number) {
  const r = w.idx?.rm.get(actor.id)?.get(target.id);
  if (!r) return;
  const f = has(actor, 'vindictive') ? Math.sqrt(factor) : factor;
  for (const m of r.mems) if (m.kind === 'humiliation' || m.kind === 'slight' || (m.kind === 'wound' && m.w0 < 50)) m.w *= f;
  recompute(r);
}

export function standingGain(p: Person, n: number) { p.standing = Math.max(0, Math.min(100, p.standing + n)); }

export function maybeNickname(c: Ctx, p: Person) {
  const { rng, w } = c;
  if (p.nick || !isAlive(p) || p.tier !== 'full' || age(w, p) < 18) return;
  let pool: string[] | undefined;
  let why = '';
  if (p.kills === 2 && rng.chance(0.3)) { pool = NICKS.twokills; why = 'for the two killings the street puts down to this name'; }
  else if (p.kills >= 3 && rng.chance(0.25)) { pool = NICKS.killer; why = 'for the killings the street puts down to this name'; }
  else if (p.rep.menace > 55 && has(p, 'cruel') && rng.chance(0.1)) { pool = NICKS.cruel; why = 'for a cruelty the street has seen'; }
  else if (p.rep.generosity > 40 && rng.chance(0.08)) { pool = NICKS.generous; why = 'for an open hand'; }
  else if (skill(p, 'acumen') >= 16 && p.standing > 40 && rng.chance(0.03)) { pool = NICKS.acumen; why = 'for a head for money'; }
  else if (skill(p, 'presence') >= 17 && p.standing > 50 && rng.chance(0.03)) { pool = NICKS.presence; why = 'for the way a room goes quiet at the door'; }
  else if (skill(p, 'cunning') >= 17 && rng.chance(0.02)) { pool = NICKS.cunning; why = 'for being cleverer than the men around'; }
  else if (has(p, 'hotblooded') && p.rep.menace > 30 && rng.chance(0.03)) { pool = NICKS.temper; why = 'for a temper'; }
  if (!pool) return;
  const nick = rng.pick(pool);
  const taken = [...ensureIndex(w).alive].some((id) => w.people[id].nick === nick && w.people[id].last === p.last);
  if (taken) return;
  p.nick = nick;
  p.nickWhy = `${yearOf(w.day)}: ${why}`;
  chron(w, { kind: 'nickname', text: `The street has started calling ${p.first} ${p.last} "${nick}". ${He(p)} has not asked them to stop.`, people: [p.id], houses: [p.houseId], weight: 1, public: true });
}

// ---------------------------------------------------------------- violence

/** `scene` says what the dead man was doing (a hit, a job, the war); `defence` is a hitman shot by the man he came for. */
export interface MurderOpts { accomplices?: Person[]; place?: string; reason?: string; sanctioned?: boolean; scene?: string; defence?: boolean; war?: number }

export function murder(c: Ctx, actor: Person, target: Person, o: MurderOpts = {}) {
  const { w, rng } = c;
  if (!isAlive(target) || target.cheat?.immortal) return;
  const place = o.place ?? venue(w, rng, target.hood);
  const witnesses = pickWitnesses(c, target.hood, [actor.id, target.id, ...(o.accomplices ?? []).map((a) => a.id)], rng.chance(0.55) ? rng.int(1, 3) : 0);
  const disc = skill(actor, 'discretion');
  const pub = (witnesses.length > 0 && rng.chance(0.15 + (10 - disc) * 0.03)) || (has(actor, 'hotblooded') && rng.chance(0.15));
  const deed = makeDeed(c, 'murder', actor, target, 5, place, witnesses, pub);
  for (const a of o.accomplices ?? []) deed.known[a.id] = actor.id;
  for (const wi of witnesses) deed.known[wi.id] = rng.chance(0.6) ? actor.id : suspect(c, deed, wi);
  w.metrics.murders++;
  if (w.hoodState?.[target.hood]) w.hoodState[target.hood].blood = (w.hoodState[target.hood].blood ?? 0) + 1;
  actor.kills++;
  if (actor.houseId === target.houseId) {
    gainTrait(w, actor, 'kinslayer', `killed ${first(target)}, his own blood`.replace('his', actor.sex === 'm' ? 'his' : 'her'));
  }
  die(c, target, 'murder', actor.id, { place, scene: o.defence ? 'defence' : o.scene, reason: o.reason, war: o.war, accomplices: (o.accomplices ?? []).map((a) => a.id) });
  // the family learns at the wake; what they believe is what matters
  const kin = kinAndHouse(w, target);
  const beliefs = new Map<number, number>();
  for (const k of kin) {
    const b = suspect(c, deed, k);
    learn(c, deed, k, b);
    beliefs.set(b, (beliefs.get(b) ?? 0) + 1);
  }
  for (const wi of witnesses) {
    learn(c, deed, wi, deed.known[wi.id] ?? actor.id);
    remember(w, wi.id, deed.known[wi.id] ?? actor.id, { kind: 'dread', act: 'saw_kill', w: 25, place, deed: deed.id });
  }
  for (const a of o.accomplices ?? []) {
    remember(w, a.id, actor.id, { kind: 'bond', act: 'friends', w: 10 });
    remember(w, actor.id, a.id, { kind: 'bond', act: 'friends', w: 10 });
    a.kills += 0;
  }
  const streetBelief = [...beliefs.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
  const believed = P(w, streetBelief);
  const entry = w.killings?.[w.killings.length - 1];
  if (believed && entry?.victim === target.id) entry.said = believed.id;
  repFromDeed(w, believed ?? actor, deed, 2);
  standingGain(actor, 6);
  if (believed && believed.houseId !== target.houseId) feedFeud(c, target.houseId, believed.houseId, `the killing of ${nm(target)} in ${yearOfDay(w.day)}`, true, target.id);
  afterKilling(c, actor, target, believed);
  killedAcross(c, actor, target, believed);
  onMurder(c, actor, target, deed);
  chron(w, {
    kind: 'murder', head: rng.pick([`${target.first} ${target.last} killed`, `Death in ${w.hoods[target.hood]?.name ?? 'the city'}`, `A shooting on a quiet morning`]),
    text: o.defence ? defenceText(w, rng, target, actor, place) : murderText(w, rng, target, believed, place, pub, actor), people: [target.id, actor.id, ...(believed ? [believed.id] : [])],
    houses: [target.houseId, actor.houseId], weight: target.tier === 'full' && target.standing > 40 ? 5 : 4, public: true,
  });
  maybeNickname(c, actor);
  // the player's family: a decision
  const pl = w.people[w.player.charId];
  if (isAlive(pl) && pl.houseId === target.houseId && pl.id !== actor.id) {
    const b = deed.known[pl.id] ?? suspect(c, deed, pl);
    raise(c, 'kin_killed', { victim: target.id, believed: b, deed: deed.id });
  }
}

export function failedHit(c: Ctx, actor: Person, target: Person, place?: string, quiet = false) {
  const { w, rng } = c;
  const pl = place ?? venue(w, rng, target.hood);
  const deed = makeDeed(c, 'tried_to_kill', actor, target, 4, pl, [], false);
  target.health = Math.max(5, target.health - rng.int(15, 40));
  const b = suspect(c, deed, target);
  learn(c, deed, target, b);
  remember(w, target.id, b, { kind: 'wound', act: 'tried_to_kill', w: 55, place: pl, deed: deed.id });
  for (const k of closeKin(w, target)) if (isAlive(k)) learn(c, deed, k, suspect(c, deed, k));
  if (!target.traits.includes('scarred') && rng.chance(0.4)) gainTrait(w, target, 'scarred', `lived through an attempt on ${his(target)} life ${pl}, ${yearOf(w.day)}`);
  if (!target.nick && rng.chance(0.3)) { target.nick = rng.pick(NICKS.survivor); target.nickWhy = `${yearOf(w.day)}: a try on a life was lived through ${pl}`; }
  if (!quiet) chron(w, { kind: 'attempt', head: `${target.first} ${target.last} survives`, text: failedHitText(rng, target, pl), people: [target.id, actor.id], houses: [target.houseId], weight: 3, public: true });
  if (target.id === w.player.charId) raise(c, 'survived_attempt', { believed: b, deed: deed.id });
}

export function beating(c: Ctx, actor: Person, target: Person, place?: string) {
  const { w, rng } = c;
  if (!isAlive(target)) return;
  spend(w, actor, target, 0.55);
  const pl = place ?? venue(w, rng, target.hood);
  const witnesses = pickWitnesses(c, target.hood, [actor.id, target.id], rng.int(0, 3));
  const deed = makeDeed(c, 'beating', actor, target, 3, pl, witnesses, true);
  w.metrics.beatings++;
  addHeat(w, target.hood, 4);
  target.health -= rng.int(10, 35);
  markBeating(w, target);
  learn(c, deed, target, actor.id);
  remember(w, target.id, actor.id, { kind: 'wound', act: 'beat', w: 30 + (has(target, 'proud') ? 10 : 0), place: pl, witnesses: witnesses.length, deed: deed.id });
  if (witnesses.length) remember(w, target.id, actor.id, { kind: 'humiliation', act: 'slapped_public', w: 10, place: pl, witnesses: witnesses.length, deed: deed.id });
  for (const wi of witnesses) { learn(c, deed, wi, actor.id); remember(w, wi.id, actor.id, { kind: 'dread', act: 'saw_beating', w: 12, place: pl }); }
  for (const k of closeKin(w, target)) if (isAlive(k)) learn(c, deed, k, actor.id);
  standingGain(actor, 2);
  const f = activeFeud(w, target.houseId, actor.houseId);
  if (f) feedFeud(c, target.houseId, actor.houseId, '', false);
  chron(w, { kind: 'beating', head: `${target.first} ${target.last} beaten`, text: beatingText(rng, actor, target, pl), people: [target.id, actor.id], houses: [target.houseId, actor.houseId], weight: 2, public: true });
  if (target.health <= 0) {
    target.health = 1;
    if (rng.chance(0.5)) { die(c, target, 'beating', actor.id, { place: pl, scene: 'beating' }); w.metrics.murders++; actor.kills++; }
  }
  if (target.id === w.player.charId) raise(c, 'beaten', { by: actor.id });
}

export function slap(c: Ctx, actor: Person, target: Person, place?: string) {
  const { w, rng } = c;
  spend(w, actor, target, 0.7);
  const pl = place ?? venue(w, rng, target.hood);
  const n = rng.int(3, 14);
  const witnesses = pickWitnesses(c, target.hood, [actor.id, target.id], Math.min(3, n));
  const deed = makeDeed(c, 'slap', actor, target, 2, pl, witnesses, true);
  w.metrics.insults++;
  learn(c, deed, target, actor.id);
  remember(w, target.id, actor.id, { kind: 'humiliation', act: 'slapped_public', w: 24, place: pl, witnesses: n, deed: deed.id });
  for (const wi of witnesses) learn(c, deed, wi, actor.id);
  for (const k of closeKin(w, target)) if (isAlive(k)) learn(c, deed, k, actor.id);
  // the room thinks a little less of the man who took it
  target.standing = Math.max(0, target.standing - 2);
  const notable = (p: Person) => p.standing >= 35 || p.rank === 'boss' || p.rank === 'underboss' || p.rank === 'capo' || p.houseId === w.player.houseId || w.houses[p.houseId]?.head === p.id;
  const stale = lately(w, 'slap', actor.id, target.id, 150), head = `${actor.first} ${actor.last} shames ${target.first} ${target.last} in public`;
  if (stale) { /* the same two men, again: it happened, and the street shrugged */ }
  else if (notable(actor) || notable(target)) chron(w, { kind: 'slap', head, text: slapText(rng, actor, target, pl, n), people: [target.id, actor.id], houses: [target.houseId, actor.houseId], weight: 2, public: true });
  else if (rng.chance(0.2)) chron(w, { kind: 'slap', head, text: slapText(rng, actor, target, pl, n), people: [target.id, actor.id], houses: [target.houseId, actor.houseId], weight: 1, public: false });
  if (target.id === w.player.charId) raise(c, 'insulted', { by: actor.id, place: pl, n });
}

export function insult(c: Ctx, actor: Person, target: Person) {
  const { w, rng } = c;
  spend(w, actor, target, 0.85);
  w.metrics.insults++;
  remember(w, target.id, actor.id, { kind: 'slight', act: 'insulted', w: 10 + (has(target, 'proud') ? 6 : 0) });
  if ((actor.standing >= 30 || target.standing >= 30 || actor.houseId === w.player.houseId || target.houseId === w.player.houseId) && rng.chance(0.25) && !lately(w, 'insult', actor.id, target.id, 150)) chron(w, {
    kind: 'insult', head: `${actor.first} ${actor.last} insults ${target.first} ${target.last}`, text: rng.pick([
      `${nm(actor)} said something about ${nm(target)}'s ${rng.pick(['mother', 'wife', 'brother', 'business'])} that was repeated before the evening was out.`,
      `${nm(actor)} kept ${nm(target)} waiting an hour outside the club, then sent word ${he(actor)} was busy.`,
      `${nm(actor)} did not stand when ${nm(target)} came into the room.`,
    ]), people: [actor.id, target.id], houses: [actor.houseId, target.houseId], weight: 1, public: false,
  });
}

export function threaten(c: Ctx, actor: Person, target: Person, children: boolean) {
  const { w, rng } = c;
  const fearKids = target.fear === 'children';
  remember(w, target.id, actor.id, { kind: 'dread', act: children ? 'threatened_children' : 'threatened', w: children ? (fearKids ? 40 : 22) : 16 });
  remember(w, target.id, actor.id, { kind: 'wound', act: children ? 'threatened_children' : 'threatened', w: children ? 26 : 10 });
  chron(w, {
    kind: 'threat', text: children
      ? `${nm(actor)} stopped ${nm(target)} on ${his(target)} own stoop and asked after ${his(target)} children by name. Then ${he(actor)} asked again.`
      : rng.pick([`${nm(actor)} told ${nm(target)}, quietly, what happens to men who forget what they owe.`, `${nm(actor)} sent a man to stand across from ${nm(target)}'s door for a week. Just stand.`]),
    people: [actor.id, target.id], houses: [actor.houseId, target.houseId], weight: 1, public: false,
  });
}

// ---------------------------------------------------------------- kindness

/** A good turn done outside the ordinary run of troubles: on a job, in a war, at a table. The street hears of the bigger ones. */
export function doFavour(c: Ctx, giver: Person, receiver: Person, size: FavourSize, what = 'did him a good turn') {
  const { w, rng } = c;
  grantFavour(c, giver, receiver, size, what);
  if (size !== 'small' || rng.chance(0.2)) standingGain(giver, size === 'small' ? 1 : 2);
  const notable = (p: Person) => p.standing >= 40 || p.houseId === w.player.houseId;
  if (giver.houseId !== receiver.houseId && size !== 'small' && (notable(giver) || notable(receiver)) && rng.chance(0.25)) chron(w, { kind: 'favour', text: favourText(rng, giver, receiver, what), people: [giver.id, receiver.id], houses: [giver.houseId, receiver.houseId], weight: 1, public: false });
}

export function gift(c: Ctx, giver: Person, receiver: Person, amount: number) {
  const { w } = c;
  giver.wealth -= amount;
  receiver.wealth += amount;
  remember(w, receiver.id, giver.id, { kind: 'debt', act: 'gift', w: Math.min(25, 4 + amount / 40) });
  giver.rep.generosity = Math.min(100, giver.rep.generosity + amount / 200);
}

export function befriend(c: Ctx, a: Person, b: Person) {
  const { w } = c;
  remember(w, a.id, b.id, { kind: 'bond', act: 'friends', w: 6 });
  remember(w, b.id, a.id, { kind: 'bond', act: 'friends', w: 6 + (has(b, 'trusting') ? 3 : 0) });
}

export function mentor(c: Ctx, m: Person, y: Person) {
  const { w, rng } = c;
  y.mentor = m.id;
  remember(w, y.id, m.id, { kind: 'bond', act: 'mentored', w: 22 });
  // the teacher's own memory of the boy is that he came to learn, never that the boy took anybody under a wing
  remember(w, m.id, y.id, { kind: 'bond', act: 'took_a_pupil', w: 14 });
  chron(w, {
    kind: 'mentor', text: rng.pick([
      `${nm(m)} has taken ${nm(y)} under ${his(m)} wing. ${y.sex === 'm' ? 'The boy' : 'The girl'} runs ${his(m)} errands and keeps ${his(y)} mouth shut, which is the whole of the first lesson.`,
      `${nm(y)} has started sitting at ${nm(m)}'s elbow at the club. ${nm(m)} talks; the young one listens.`,
    ]).replace(/the boy/g, y.sex === 'm' ? 'the boy' : 'the girl').replace(/his mouth/g, `${his(y)} mouth`),
    people: [m.id, y.id], houses: [m.houseId, y.houseId], weight: 1, public: false,
  });
}

export function reconcile(c: Ctx, a: Person, b: Person, how: string) {
  const { w, rng } = c;
  for (const [x, y] of [[a, b], [b, a]] as const) {
    const r = rel(w, x.id, y.id);
    for (const m of r.mems) if (m.kind === 'wound' || m.kind === 'humiliation' || m.kind === 'slight' || m.kind === 'betrayal') m.w *= has(x, 'vindictive') ? 0.8 : 0.5;
    recompute(r);
    remember(w, x.id, y.id, { kind: 'bond', act: 'reconciled', w: 10 });
  }
  if (a.vendetta?.target === b.id && !has(a, 'vindictive')) a.vendetta = undefined;
  if (b.vendetta?.target === a.id && !has(b, 'vindictive')) b.vendetta = undefined;
  const f = activeFeud(w, a.houseId, b.houseId);
  const heads = f && (w.houses[a.houseId].head === a.id || w.houses[b.houseId].head === b.id);
  if (f && heads) {
    endFeud(c, f, 'sitdown', `${nm(a)} and ${nm(b)} sat down ${how}. Terms were agreed that neither family will repeat. They embraced at the door, and both of them counted the men outside.`);
  } else {
    chron(w, {
      kind: 'reconcile', text: rng.pick([
        `${nm(a)} and ${nm(b)} shook hands ${how}. It was noted who smiled.`,
        `${nm(a)} sent word to ${nm(b)} that it had gone on long enough. They met ${how}. Whatever was between them is, for now, set down.`,
      ]), people: [a.id, b.id], houses: [a.houseId, b.houseId], weight: 2, public: true,
    });
  }
}

// ---------------------------------------------------------------- secrets and betrayals

export function addSecret(w: World, owner: Person, s: Omit<Secret, 'id' | 'day' | 'knownBy'>): Secret {
  const sec: Secret = { id: nid(w), day: w.day, knownBy: [], ...s };
  owner.secrets.push(sec);
  return sec;
}

export function startAffair(c: Ctx, a: Person, b: Person) {
  const { w } = c;
  addSecret(w, a, { kind: 'affair', about: b.id, severity: 2 });
  addSecret(w, b, { kind: 'affair', about: a.id, severity: 2 });
  befriend(c, a, b);
  remember(w, a.id, b.id, { kind: 'bond', act: 'friends', w: 14 });
  remember(w, b.id, a.id, { kind: 'bond', act: 'friends', w: 14 });
}

/** A secret comes out. Who finds out decides what happens next. */
export function revealSecret(c: Ctx, owner: Person, s: Secret, by: Person | undefined, publicly: boolean) {
  const { w, rng } = c;
  if (s.kind === 'affair') {
    const lover = P(w, s.about);
    const spouse = P(w, owner.spouse);
    if (isAlive(spouse) && lover) {
      w.metrics.betrayals++;
      remember(w, spouse.id, owner.id, { kind: 'betrayal', act: 'affair_spouse', w: 45 });
      remember(w, spouse.id, lover.id, { kind: 'wound', act: 'affair', w: 55, victim: spouse.id });
      if (publicly) remember(w, spouse.id, lover.id, { kind: 'humiliation', act: 'slapped_public', w: 20, witnesses: 8 });
      // the spouse's own blood takes it personally too
      for (const k of closeKin(w, spouse)) if (isAlive(k) && k.id !== owner.id && k.sex === 'm') remember(w, k.id, lover.id, { kind: 'wound', act: 'affair', w: 30, victim: spouse.id });
      chron(w, {
        kind: 'affair', head: publicly ? `A scandal on the avenue: ${owner.first} ${owner.last} and ${lover.first} ${lover.last}` : undefined, text: rng.pick([
          `${nm(spouse)} found out about ${nm(owner)} and ${nm(lover)}. ${publicly ? 'So did everyone else.' : 'For now, only the family knows.'}`,
          `A letter in the wrong coat pocket. ${nm(spouse)} read it twice at the kitchen table. ${nm(lover)} has not been seen on ${his(spouse)} side of the street since.`,
        ]), people: [owner.id, lover.id, spouse.id], houses: [owner.houseId, lover.houseId], weight: publicly ? 3 : 2, public: publicly,
      });
      if (spouse.id === w.player.charId) raise(c, 'betrayed_spouse', { lover: lover.id, spouse: owner.id });
      else if (lover.id === w.player.charId || owner.id === w.player.charId) raise(c, 'affair_found', { spouse: spouse.id });
    }
  } else if (s.kind === 'romance') {
    const lover = P(w, s.about);
    if (lover && isAlive(lover)) {
      const [her, him_] = owner.sex === 'f' ? [owner, lover] : [lover, owner];
      const men = closeKin(w, her).filter((k) => isAlive(k) && k.sex === 'm' && k.id !== him_.id && age(w, k) >= 16);
      for (const k of men) remember(w, k.id, him_.id, { kind: 'wound', act: 'courted_my_daughter', w: 38, victim: her.id });
      chron(w, {
        kind: 'romance', head: publicly ? `A scandal on the avenue: ${owner.first} ${owner.last} and ${lover.first} ${lover.last}` : undefined, text: rng.pick([
          `${nm(him_)} and ${nm(her)} were seen together where nobody was supposed to be looking. The men of ${her.last}'s house have been told. ${publicly ? 'So has everybody else.' : 'For now, only the family knows.'}`,
          `Somebody's aunt saw ${nm(her)} on the pier with ${nm(him_)}, and a piece of news does not stay in an aunt. ${publicly ? 'By Sunday it was in the church porch.' : 'It is being kept inside the house, for the moment.'}`,
        ]), people: [owner.id, lover.id], houses: [owner.houseId, lover.houseId], weight: publicly ? 3 : 2, public: publicly,
      });
      if (owner.id === w.player.charId || lover.id === w.player.charId) raise(c, 'romance_found', { lover: owner.id === w.player.charId ? lover.id : owner.id, kin: men[0]?.id ?? '', pub: publicly ? 1 : 0 });
    }
  } else if (s.kind === 'skim') {
    const boss = P(w, s.about);
    if (isAlive(boss)) {
      w.metrics.betrayals++;
      remember(w, boss.id, owner.id, { kind: 'betrayal', act: 'skimmed', w: 30 + s.severity * 10 });
      chron(w, {
        kind: 'skim', text: rng.pick([
          `${nm(boss)} counted it twice. Then ${he2(boss)} sent for ${nm(owner)}.`,
          `The envelopes from ${nm(owner)} had been light for a year. ${nm(boss)} knows now. ${nm(owner)} does not yet know that ${he2(boss)} knows.`,
        ]), people: [boss.id, owner.id], houses: [boss.houseId, owner.houseId], weight: 2, public: false,
      });
      if (owner.id === w.player.charId) raise(c, 'skim_found', { boss: boss.id });
    }
  } else if (publicly) {
    remember(w, owner.id, by?.id ?? owner.id, { kind: 'humiliation', act: 'exposed_secret', w: 25, witnesses: 10 });
    owner.rep.honour -= 8;
  }
  owner.secrets = owner.secrets.filter((x) => x.id !== s.id);
  if (s.kind === 'affair' || s.kind === 'romance') { const lover = P(w, s.about); if (lover) lover.secrets = lover.secrets.filter((x) => !(x.kind === s.kind && x.about === owner.id)); }
  void by;
}
const he2 = (p: Person) => (p.sex === 'm' ? 'he' : 'she');

/** Someone close to the target tells him what is planned. A betrayal of the plotter, a debt to the target. */
export function warn(c: Ctx, informer: Person, target: Person, plotter: Person) {
  const { w, rng } = c;
  w.metrics.betrayals++;
  remember(w, target.id, informer.id, { kind: 'debt', act: 'warned', w: 30 });
  remember(w, target.id, plotter.id, { kind: 'wound', act: 'plotted_murder', w: 50 });
  remember(w, target.id, plotter.id, { kind: 'betrayal', act: 'plotted_murder', w: plotter.outfitId === target.outfitId && plotter.outfitId !== null ? 25 : 5 });
  chron(w, {
    kind: 'warning', text: rng.pick([
      `${nm(informer)} went to ${nm(target)} with ${his(informer)} hat in ${his(informer)} hands and told ${him(target)} everything about ${nm(plotter)}'s plan.`,
      `${nm(target)} got a telephone call late on a Sunday. The voice was ${nm(informer)}'s. It said a name: ${nm(plotter)}.`,
    ]), people: [informer.id, target.id, plotter.id], houses: [informer.houseId, target.houseId, plotter.houseId], weight: 3, public: false,
  });
}

export function plotDiscovered(c: Ctx, target: Person, plotter: Person) {
  const { w } = c;
  remember(w, target.id, plotter.id, { kind: 'wound', act: 'plotted_murder', w: 45 });
  chron(w, {
    kind: 'plot', text: `${nm(target)} learned that ${nm(plotter)} had been asking about ${his(target)} habits: what time ${he2(target)} leaves the house, which barber, which church. ${Cap(he2(target))} has changed all three.`,
    people: [target.id, plotter.id], houses: [target.houseId, plotter.houseId], weight: 3, public: false,
  });
  if (target.id === w.player.charId) raise(c, 'plot_found', { plotter: plotter.id });
}

export function passOver(c: Ctx, chosen: Person, passed: Person[], seat: string) {
  const { w, rng } = c;
  for (const p of passed) {
    if (!isAlive(p)) continue;
    // a picked man has a good place to go back to, and it takes most of the sting out
    const sting = isPicked(w, p) ? 0.4 : 1;
    remember(w, p.id, chosen.id, { kind: 'humiliation', act: 'passed_over', w: (18 + (has(p, 'proud') ? 12 : 0) + Math.max(0, p.standing - chosen.standing) / 2) * sting, witnesses: 6 });
  }
  if (passed.length && seat !== 'boss' && rng.chance(0.8)) chron(w, {
    kind: 'promotion', text: `${nm(chosen)} was made ${seat}. ${passed.slice(0, 2).map(nm).join(' and ')} ${passed.length > 1 ? 'had' : 'had'} waited longer for it, and everyone at the table knew it.`,
    people: [chosen.id, ...passed.map((p) => p.id)], houses: [chosen.houseId], weight: 2, public: true,
  });
}

export function praise(w: World, a: Person, b: Person) { remember(w, a.id, b.id, { kind: 'esteem', act: 'spoke_for', w: 8 }); }

export { first, numberWord, yearOfDay, him };

import { onMurder } from './law';
