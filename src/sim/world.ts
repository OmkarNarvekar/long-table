import { Rng } from './rng';
import { ageAt, YEAR } from './calendar';
import { suits, TRAITS } from './data/traits';
import type { ChronicleEntry, Feelings, House, Memory, MemoryKind, Person, Rel, SkillKey, World, WorldIndex } from './types';
import { tidy } from './prose';
import { ears } from './ears';

/** Everything a system needs: the world and its random stream. */
export interface Ctx { w: World; rng: Rng }

export function ctxOf(w: World): Ctx { ensureIndex(w); return { w, rng: new Rng(w.rng) }; }

export function nid(w: World): number { return w.nextId++; }

export function ensureIndex(w: World): WorldIndex {
  if (w.idx) return w.idx;
  const relsBy = new Map<number, Set<number>>();
  const rm = new Map<number, Map<number, Rel>>();
  for (const k in w.rels) {
    const r = w.rels[k];
    let s = relsBy.get(r.a); if (!s) relsBy.set(r.a, (s = new Set()));
    s.add(r.b);
    let m = rm.get(r.a); if (!m) rm.set(r.a, (m = new Map()));
    m.set(r.b, r);
  }
  const alive = new Set<number>(), full = new Set<number>();
  for (const k in w.people) { const p = w.people[k]; if (p.died === undefined) { alive.add(p.id); if (p.tier === 'full') full.add(p.id); } }
  Object.defineProperty(w, 'idx', { value: { relsBy, rm, alive, full, gen: 0 }, enumerable: false, writable: true, configurable: true });
  return w.idx!;
}

/** Call when outfit membership changes, so cached member lists are rebuilt. */
export function bumpGen(w: World) { ensureIndex(w).gen++; }

export const P = (w: World, id: number | undefined): Person | undefined => (id === undefined ? undefined : w.people[id]);
export const isAlive = (p: Person | undefined): p is Person => !!p && p.died === undefined;
export const age = (w: World, p: Person) => ageAt(p.born, w.day);
export const fullName = (p: Person) => (p.nick ? `${p.first} "${p.nick.replace(/^the /, 'the ')}" ${p.last}` : `${p.first} ${p.last}`);
export const shortName = (p: Person) => `${p.first} ${p.last}`;
/** Older code asks after temperaments by other names; they map onto the traits a person can actually have. */
const TRAIT_ALIAS: Record<string, string> = { cautious: 'patient', ruthless: 'cruel', vengeful: 'vindictive' };
export const has = (p: Person, t: string) => p.traits.includes(TRAIT_ALIAS[t] ?? t);
/** Two-faced men and cowards do not wear a sign. It shows once one of them has been caught at it (schemers.ts). */
export const masked = (p: Person, t: string): boolean => (t === 'twofaced' || t === 'coward') && !p.ploys?.some((x) => x.out !== undefined);
/** Something that happened to him leaves a mark, and he remembers what it was. An opposite goes when its opposite comes. */
export function gainTrait(w: World, p: Person, t: string, why: string): boolean {
  if (p.traits.includes(t)) return false;
  const opp = TRAITS[t]?.opposite;
  if (opp && p.traits.includes(opp)) loseTrait(p, opp);
  p.traits.push(t);
  (p.got ??= {})[t] = { d: w.day, w: why };
  return true;
}
export function loseTrait(p: Person, t: string) {
  // a new list, so what was worked out from the old one is worked out again
  if (p.traits.includes(t)) p.traits = p.traits.filter((x) => x !== t);
  if (p.got) delete p.got[t];
}
export const he = (p: Person) => (p.sex === 'm' ? 'he' : 'she');
export const him = (p: Person) => (p.sex === 'm' ? 'him' : 'her');
export const his = (p: Person) => (p.sex === 'm' ? 'his' : 'her');

/** What a man's traits add to each of his skills: worked out once for the traits he has, and again when he gains or loses one.
 *  (Whole numbers all of them, so adding them up first changes nothing.) */
const traitAdds = new WeakMap<string[], { n: number; add: Record<SkillKey, number> }>();
function addsOf(traits: string[]): Record<SkillKey, number> {
  let e = traitAdds.get(traits);
  if (!e || e.n !== traits.length) {
    const add: Record<SkillKey, number> = { nerve: 0, cunning: 0, acumen: 0, presence: 0, discretion: 0 };
    for (const t of traits) { const s = TRAITS[t]?.skills; if (s) for (const k of SKILL_KEYS) add[k] += s[k] ?? 0; }
    e = { n: traits.length, add };
    traitAdds.set(traits, e);
  }
  return e.add;
}
const SKILL_KEYS: SkillKey[] = ['nerve', 'cunning', 'acumen', 'presence', 'discretion'];

export function skill(p: Person, k: SkillKey): number {
  const v = p.skills[k] + (p.boost?.[k] ?? 0) + addsOf(p.traits)[k];
  return Math.max(0, Math.min(20, v));
}

export function aliveIds(w: World): number[] { return [...ensureIndex(w).alive]; }
export function fullIds(w: World): number[] { return [...ensureIndex(w).full]; }

let hmCache: { seed: number; day: number; births: number; deaths: number; marriages: number; alive: number; you: number; idx: object; map: Map<number, Person[]> } | undefined;
/** For the rare move between houses that is not a wedding or a birth (the Back Room's adoption). */
export function forgetHouseMembers() { hmCache = undefined; }
/** Living members of a house. Cached until someone is born, dies, marries or arrives. */
export function houseMembers(w: World, houseId: number, aliveOnly = true): Person[] {
  const idx = ensureIndex(w);
  const { births, deaths, marriages } = w.metrics, h = hmCache;
  // asked thousands of times a month, so the check is plain numbers and not a string built each time
  if (!h || h.idx !== idx || h.day !== w.day || h.births !== births || h.deaths !== deaths || h.marriages !== marriages || h.alive !== idx.alive.size || h.you !== w.player.charId || h.seed !== w.seed) {
    const map = new Map<number, Person[]>();
    for (const id of idx.alive) { const p = w.people[id]; let a = map.get(p.houseId); if (!a) map.set(p.houseId, (a = [])); a.push(p); }
    hmCache = { seed: w.seed, day: w.day, births, deaths, marriages, alive: idx.alive.size, you: w.player.charId, idx, map };
  }
  const out: Person[] = (hmCache!.map.get(houseId) ?? []).slice();
  if (!aliveOnly) for (const k in w.people) { const p = w.people[k]; if (p.houseId === houseId && p.died !== undefined) out.push(p); }
  return out;
}

export function houseOf(w: World, p: Person): House { return w.houses[p.houseId]; }

// ----- kinship -----------------------------------------------------------

export function parents(w: World, p: Person): Person[] { return [P(w, p.father), P(w, p.mother)].filter(Boolean) as Person[]; }
export function siblings(w: World, p: Person): Person[] {
  const out = new Set<Person>();
  for (const par of parents(w, p)) for (const c of par.children) if (c !== p.id) out.add(w.people[c]);
  return [...out];
}
/** Close blood and marriage: parents, children, siblings, spouse. */
export function closeKin(w: World, p: Person): Person[] {
  const out: Person[] = [...parents(w, p), ...siblings(w, p), ...p.children.map((c) => w.people[c])];
  const sp = P(w, p.spouse); if (sp) out.push(sp);
  return out.filter(Boolean);
}
export function kinLabel(w: World, of: Person, to: Person): string | undefined {
  if (of.father === to.id || of.mother === to.id) return to.sex === 'm' ? 'father' : 'mother';
  if (to.father === of.id || to.mother === of.id) return to.sex === 'm' ? 'son' : 'daughter';
  if (of.spouse === to.id) return to.sex === 'm' ? 'husband' : 'wife';
  if (siblings(w, of).includes(to)) return to.sex === 'm' ? 'brother' : 'sister';
  const gp = parents(w, of).flatMap((x) => parents(w, x));
  if (gp.includes(to)) return to.sex === 'm' ? 'grandfather' : 'grandmother';
  if (parents(w, to).some((x) => parents(w, x).includes(of))) return to.sex === 'm' ? 'grandson' : 'granddaughter';
  const unc = parents(w, of).flatMap((x) => siblings(w, x));
  if (unc.includes(to)) return to.sex === 'm' ? 'uncle' : 'aunt';
  if (parents(w, to).some((x) => siblings(w, x).includes(of))) return to.sex === 'm' ? 'nephew' : 'niece';
  if (unc.some((u) => u.children.includes(to.id))) return 'cousin';
  return undefined;
}

const living = (p: Person | undefined) => (isAlive(p) ? p : undefined);
/** What somebody is to a person, in a word that can follow "your" or a name: "nephew", "sister's husband". */
export function kinWord(w: World, of: Person, to: Person): string | undefined {
  const blood = kinLabel(w, of, to); if (blood) return blood;
  const m = to.sex === 'm', by = living(P(w, to.spouse)), mine = living(P(w, of.spouse));
  const his = by && kinLabel(w, of, by);
  if (his === 'son' || his === 'daughter') return m ? 'son-in-law' : 'daughter-in-law';
  if (his) return `${his}'s ${m ? 'husband' : 'wife'}`;
  const hers = mine && kinLabel(w, mine, to);
  return hers === 'father' || hers === 'mother' ? `${hers}-in-law` : hers ? `${mine!.sex === 'm' ? 'husband' : 'wife'}'s ${hers}` : undefined;
}

/** The same for somebody who may be no relative: one of his own men, or a friend. */
export const tieWord = (w: World, of: Person, to: Person): string => kinWord(w, of, to) ?? (to.capo === of.id || to.sponsor === of.id ? (to.sex === 'm' ? 'man' : 'associate') : 'friend');

// ----- relationships and feelings ---------------------------------------

const KIND_VEC: Record<MemoryKind, Feelings> = {
  wound:       { affection: -1.0, respect: -0.1, fear: 0.35, trust: -0.5 },
  debt:        { affection: 0.6, respect: 0.25, fear: 0, trust: 0.5 },
  betrayal:    { affection: -0.7, respect: -0.3, fear: 0, trust: -1.6 },
  humiliation: { affection: -0.9, respect: -0.3, fear: 0.15, trust: -0.3 },
  bond:        { affection: 0.8, respect: 0.3, fear: 0, trust: 0.8 },
  slight:      { affection: -0.6, respect: -0.2, fear: 0, trust: -0.2 },
  dread:       { affection: -0.2, respect: 0.4, fear: 1.0, trust: -0.1 },
  esteem:      { affection: 0.3, respect: 1.0, fear: 0, trust: 0.2 },
};
export const kindVec = (k: MemoryKind) => KIND_VEC[k];

export const relKey = (a: number, b: number) => `${a}>${b}`;
export function getRel(w: World, a: number, b: number): Rel | undefined { return ensureIndex(w).rm.get(a)?.get(b); }

export function rel(w: World, a: number, b: number): Rel {
  let r = getRel(w, a, b);
  if (r) return r;
  const k = relKey(a, b);
  const pa = w.people[a], pb = w.people[b];
  const base = baseFeelings(w, pa, pb);
  r = { a, b, base, mems: [], f: { ...base }, contact: w.day };
  w.rels[k] = r;
  const idx = ensureIndex(w);
  let s = idx.relsBy.get(a); if (!s) idx.relsBy.set(a, (s = new Set()));
  s.add(b);
  let m = idx.rm.get(a); if (!m) idx.rm.set(a, (m = new Map()));
  m.set(b, r);
  return r;
}

function baseFeelings(w: World, a: Person, b: Person): Feelings {
  const f: Feelings = { affection: 0, respect: 0, fear: 0, trust: 0 };
  const kin = kinLabel(w, a, b);
  if (kin === 'father' || kin === 'mother') { f.affection += 40; f.respect += 30; f.trust += 40; f.fear += 10; }
  else if (kin === 'son' || kin === 'daughter') { f.affection += 50; f.trust += 30; }
  else if (kin === 'husband' || kin === 'wife') { f.affection += 30; f.trust += 35; }
  else if (kin === 'brother' || kin === 'sister') { f.affection += 25; f.trust += 25; }
  else if (kin) { f.affection += 12; f.trust += 12; }
  else if (a.houseId === b.houseId) { f.affection += 10; f.trust += 10; }
  if (a.outfitId !== null && a.outfitId === b.outfitId) { f.trust += 8; f.respect += 5; }
  if (a.heritage === b.heritage) f.affection += 4;
  // temperament friction
  const unseen = (t: string) => masked(a, t) || masked(b, t);
  f.affection += suits(a.traits, b.traits, unseen);
  for (const t of b.traits) { const s = TRAITS[t]?.seen; if (s && !masked(b, t)) { f.affection += s.affection ?? 0; f.respect += s.respect ?? 0; f.trust += s.trust ?? 0; } }
  if (has(a, 'paranoid')) f.trust -= 12;
  if (has(a, 'trusting')) f.trust += 8;
  // standing and menace seen from outside
  f.respect += Math.min(30, b.standing / 4) + b.rep.cunning / 10;
  f.fear += Math.min(40, b.rep.menace / 3);
  f.affection += b.rep.generosity / 15;
  f.trust += b.rep.honour / 12;
  return f;
}

const clampF = (x: number) => (x > 100 ? 100 : x < -100 ? -100 : Math.round(x));
export function recompute(r: Rel): Feelings {
  const b = r.base;
  let af = b.affection, re = b.respect, fe = b.fear, tr = b.trust;
  for (let i = 0; i < r.mems.length; i++) {
    const m = r.mems[i];
    const v = KIND_VEC[m.kind];
    af += v.affection * m.w; re += v.respect * m.w; fe += v.fear * m.w; tr += v.trust * m.w;
  }
  const f = r.f;
  f.affection = clampF(af); f.respect = clampF(re); f.fear = Math.max(0, clampF(fe)); f.trust = clampF(tr);
  return f;
}

export function feel(w: World, a: number, b: number): Feelings {
  const r = getRel(w, a, b);
  return r ? r.f : { affection: 0, respect: 0, fear: 0, trust: 0 };
}

/** How badly a wants b harmed. */
export function hatred(w: World, a: number, b: number): number {
  const r = getRel(w, a, b);
  return r ? hatredOf(r) : 0;
}
/** The same, from the relationship itself, for the loops that already hold it. */
export function hatredOf(r: Rel): number {
  let h = 0;
  for (const m of r.mems) {
    if (m.kind === 'wound') h += m.w;
    else if (m.kind === 'betrayal') h += m.w * 1.2;
    else if (m.kind === 'humiliation') h += m.w;
    else if (m.kind === 'slight') h += m.w * 0.4;
    else if (m.kind === 'debt' || m.kind === 'bond') h -= m.w * 0.5;
  }
  h += Math.max(0, -r.f.affection) * 0.3;
  return Math.max(0, h);
}

/** Loyalty from the four feelings plus self-interest, as the design describes. */
export function loyalty(w: World, a: number, b: number): number {
  const f = feel(w, a, b);
  const pb = w.people[b];
  const interest = pb ? Math.min(20, pb.standing / 5) : 0;
  const tie = pb?.friends?.includes(a) ? 10 : 0;   // a sworn friend (ties.ts)
  return Math.round(f.affection * 0.3 + f.respect * 0.25 + f.fear * 0.25 + f.trust * 0.3 + interest + tie);
}

export function grudgeLevel(w: World, a: number, b: number): 'none' | 'grudge' | 'rival' | 'nemesis' {
  const pa = w.people[a];
  if (pa?.vendetta?.target === b) return 'nemesis';
  const h = hatred(w, a, b);
  if (h >= 60) return 'rival';
  if (h >= 22) return 'grudge';
  return 'none';
}

export interface MemSpec {
  kind: MemoryKind; act: string; w: number; victim?: number; place?: string; witnesses?: number; deed?: number; inherited?: number; day?: number; w0?: number; what?: string;
  /** A habit, not an event: when the same act is already remembered from within this many days, make that memory stronger
   *  (up to three times what one would be) instead of carrying another entry. Men who work together every month are one bond. */
  stack?: number;
}

/** Write a memory into `holder` about `subject` and update feelings. */
export function remember(w: World, holder: number, subject: number, spec: MemSpec): Memory | undefined {
  if (holder === subject) return undefined;
  const h = w.people[holder];
  if (!isAlive(h)) return undefined;
  let weight = spec.w;
  const wit = spec.witnesses ?? 0;
  if (spec.kind === 'humiliation') {
    weight *= 1 + Math.min(wit, 12) * 0.05;
    if (has(h, 'proud')) weight *= 1.4;
    if (has(h, 'humble')) weight *= 0.6;
  }
  if (spec.kind === 'wound' && has(h, 'familyman') && spec.victim !== undefined && spec.victim !== holder) weight *= 1.3;
  const r = rel(w, holder, subject);
  if (spec.stack) {
    const old = r.mems.find((m) => m.act === spec.act && m.victim === spec.victim && w.day - m.day < spec.stack!);
    if (old) { old.w = Math.min(spec.w * 3, old.w + weight); old.w0 = Math.max(old.w0, old.w); old.day = w.day; r.contact = w.day; recompute(r); return old; }
  }
  // the same act on the same day folds into one memory
  const same = r.mems.find((m) => m.act === spec.act && m.day === (spec.day ?? w.day) && m.victim === spec.victim);
  if (same) { same.w = Math.max(same.w, weight); same.w0 = Math.max(same.w0, weight); recompute(r); return same; }
  const m: Memory = {
    id: nid(w), kind: spec.kind, act: spec.act, day: spec.day ?? w.day, w: weight, w0: spec.w0 ?? weight, subject,
    victim: spec.victim, place: spec.place, witnesses: wit, inherited: spec.inherited, deed: spec.deed,
    told: undefined, orig: undefined, what: spec.what,   // fixed shape keeps the fade loop monomorphic
  };
  r.mems.push(m);
  if (r.mems.length > 12) { r.mems.sort((x, y) => y.w - x.w); r.mems.length = 12; }
  r.contact = w.day;
  recompute(r);
  return m;
}

/** Drop relationships nobody needs: the dead's own views, and empty acquaintances gone cold. */
export function pruneRels(w: World) {
  const idx = ensureIndex(w);
  for (const k in w.rels) {
    const r = w.rels[k];
    let drop = false;
    if (!idx.alive.has(r.a)) drop = true;
    else if (!idx.alive.has(r.b)) drop = !r.mems.some((m) => m.w >= 12);
    else if (!r.mems.length && w.day - r.contact > 6 * 365) {
      const a = w.people[r.a], b = w.people[r.b];
      drop = a.houseId !== b.houseId && a.outfitId !== b.outfitId;
    }
    if (drop) { delete w.rels[k]; idx.relsBy.get(r.a)?.delete(r.b); idx.rm.get(r.a)?.delete(r.b); }
  }
  for (const [a, s] of idx.relsBy) if (!idx.alive.has(a) || !s.size) { idx.relsBy.delete(a); idx.rm.delete(a); }
}

/** How whatever is being written just now came about. Nobody who writes a clipping has to say: whoever sets things going does, once.
 *  'told': the player has this moment read it, in the reply to a button he pressed or a letter he answered.
 *  'quiet': it goes on by itself, day after day, and keeps a log of its own. */
export type Under = 'told' | 'quiet' | 'news';
let under: Under = 'news';
export function writing<T>(how: Under, fn: () => T): T {
  const was = under;
  under = how;
  try { return fn(); } finally { under = was; }
}

export function chron(w: World, e: Omit<ChronicleEntry, 'id' | 'day'> & { day?: number }): ChronicleEntry {
  const entry: ChronicleEntry = { id: nid(w), day: e.day ?? w.day, ...e } as ChronicleEntry;
  entry.text = tidy(entry.text);
  if (entry.head) entry.head = tidy(entry.head);
  // the small change of something that keeps its own log is not written down a second time here
  if (under === 'quiet' && entry.weight <= 1 && !entry.public) return entry;
  // what he was just told is in the record, and is not news to him. Only what the whole city talks about makes the paper all the same
  if (under === 'told' && (entry.weight <= 2 || !entry.public)) entry.told = true;
  w.chronicle.push(entry); ears.line?.(w, entry);
  return entry;
}

/** True when the paper already ran this kind of item about these two people lately. The deed still happened; it is just not news again. */
export function lately(w: World, kind: string, a: number, b: number, days: number): boolean {
  for (let i = w.chronicle.length - 1; i >= 0; i--) {
    const e = w.chronicle[i];
    if (w.day - e.day > days) return false;
    if (e.kind === kind && e.people.includes(a) && e.people.includes(b)) return true;
  }
  return false;
}

export function yearsSince(w: World, day: number) { return Math.floor((w.day - day) / YEAR); }

export function newMetrics() {
  return {
    murders: 0, beatings: 0, betrayals: 0, insults: 0, favours: 0, favoursCalled: 0, favoursRefused: 0, feudsStarted: 0,
    feudsEnded: 0, nemesesFormed: 0, nemesesInherited: 0, rivalsFormed: 0, marriages: 0, births: 0, deaths: 0, tellings: 0,
    schemesExposed: 0, wrongBeliefs: 0, vendettasFulfilled: 0, successions: 0, inheritedActs: 0,
    outfitsFounded: 0, outfitsDissolved: 0, splits: 0, absorbed: 0, wars: 0, warsEnded: 0, warKillings: 0, takeovers: 0,
    venueChanges: 0, crackdowns: 0, commissionVotes: 0, factionsFormed: 0, ultimatums: 0, coups: 0, defections: 0,
    laundered: 0, recruits: 0, petitions: 0, madeMen: 0, opsLaunched: 0, opsFailed: 0, pivots: 0,
    seatChanges: 0, elections: 0, reformWaves: 0, payrolls: 0, payrollsRefused: 0, crusaders: 0, investigations: 0, indictments: 0,
    convictions: 0, acquittals: 0, casesDropped: 0, enterpriseCases: 0, bossesConvicted: 0, flips: 0, ratsKilled: 0, wrongRats: 0,
    undercover: 0, undercoverBurned: 0, witnessesKilled: 0, prisonKillings: 0, riots: 0, paroles: 0, releases: 0, recruitedInside: 0,
    escapes: 0, pardons: 0, sponsored: 0, careersLanded: 0, scandals: 0, arrests: 0,
    jobs: 0, jobsClean: 0, jobsFailed: 0, jobsBusted: 0, aiScores: 0, cutouts: 0, cutoutJobs: 0, cutoutsCaught: 0, cutoutsFlipped: 0,
    cutoutsSilenced: 0, cutoutsBroughtIn: 0, cutoutsAway: 0, proxyTraced: 0, turned: 0, turnedBurned: 0, framed: 0, rigged: 0, evenings: 0,
    crackdownsStarted: 0, crackdownsWon: 0, crackdownsBroken: 0, crackdownsDiverted: 0, crackdownRaids: 0, lawShootouts: 0, cutDown: 0,
    copsKilled: 0, officialsKilled: 0, bottlenecks: 0, insideMen: 0, insideBurned: 0, rivalsFed: 0, stringsPulled: 0, skirmishes: 0,
    frontsWon: 0, hidden: 0, found: 0, warLetters: 0, warJobs: 0,
    eraTurns: 0, stances: 0, misreads: 0, drafted: 0, warDead: 0, veterans: 0, islandStakes: 0, islandLost: 0, summitTaken: 0,
    hearings: 0, famousRats: 0, burned: 0, newOutfits: 0, deeds: 0, directorHeld: 0, directorReleased: 0, quietMonths: 0,
  };
}

export function isPlayer(w: World, id: number) { return w.player.charId === id; }
/** Out of reach: serving time, held for trial, or away at the war. Most of the city only needs to know a man cannot be
 *  used; for the prison itself, see isJailed. */
export function isInside(w: World, p: Person | undefined): boolean { return !!p && ((p.inside !== undefined) || (p.prisonUntil !== undefined && p.prisonUntil > w.day) || (p.away !== undefined && p.away.until > w.day)); }
/** Sworn to the state: a badge, a bench, a prosecutor's desk, a seat at City Hall, or a name on a crackdown's roster. Such a
 *  man cannot be signed up by an outfit, whatever he owes. (The federal agent the feds plant is the one exception,
 *  and his own code enlists him.) */
const LAW_ROLES = new Set(['patrolman', 'sergeant', 'detective', 'captain', 'agent', 'prosecutor', 'judge', 'politician', 'official']);
export function isLawman(w: World, p: Person | undefined): boolean {
  if (!p) return false;
  if (LAW_ROLES.has(p.role) || w.houses[p.houseId]?.law) return true;
  if ((w.seats ?? []).some((s) => s.holder === p.id)) return true;
  return (w.crackdowns ?? []).some((cd) => !cd.ended && (cd.lead === p.id || cd.force.includes(p.id)));
}
/** Behind walls, and only that. */
export function isJailed(w: World, p: Person | undefined): boolean { return !!p && ((p.inside !== undefined) || (p.prisonUntil !== undefined && p.prisonUntil > w.day)); }
/** In uniform, overseas. */
export function isAway(w: World, p: Person | undefined): boolean { return !!p && p.away !== undefined && p.away.until > w.day; }
export function inPlayerHouse(w: World, id: number) { return w.people[id]?.houseId === w.player.houseId; }

/** Six hours a day for people and business, whoever you are. Family and the people who make time for you cost an
 *  hour less (see player.ts); doing the same thing with the same person again within a month counts for less. */
export const DAY_HOURS = 6;
export function actionPoints(_w?: World): number { return DAY_HOURS; }
/** How long the player's business takes, in hours. Anything not listed takes two. */
export const HOURS: Record<string, number> = {
  ask_in: 2, ask_racket: 1, kickup: 1, ask_made: 1, kickup_up: 1, kickup_down: 1, mattresses: 1, mattresses_off: 1, narcotics: 1,
  shakedown: 3, takeover: 2, bombing: 2, take_over_running: 1, front: 2, hijack: 3, declare_war: 1, ask_sitdown: 2,
  order_hit: 1, propose_made: 1,
  yard: 2, job: 2, recruit: 2, hit_inside: 1, word_out: 1, parole: 3, escape: 6,
  plan_job: 3, own_job: 1, rat_test: 2, cutout: 1, house_night: 1, racket_word: 1, house_rival: 1,
};
export const hoursFor = (key: string) => HOURS[key] ?? 2;
export const noHours = (h: number) => `Not enough hours left today (${h} needed).`;
export function hoursLeft(w: World): number { return w.player.ap ?? 0; }
export function spendHours(w: World, h: number) { w.player.ap = Math.max(0, (w.player.ap ?? 0) - h); }
