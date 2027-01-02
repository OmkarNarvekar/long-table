// Seats of power: offices held by named people. A small house that owns the right seats can outweigh a big one
// that owns streets. Holds are read off the person in the seat: an envelope, a secret, a debt, a feeling.
import { rules } from './ext';
import { eraMod, stanceMod } from './era';
import { dateOf, dayOf, YEAR, yearOf } from './calendar';
import { COURTS, holderHeritage, integrityOdds, PAPERS, PARISHES, SEAT_DEFS, UNIONS } from './data/seats';
import type { Election, Heritage, Hold, Institution, Ladder, Outfit, Person, RacketKind, Seat, SeatKind, World } from './types';
import { age, chron, ensureIndex, getRel, has, hatred, houseMembers, isAlive, isInside, nid, P, remember, skill, type Ctx } from './world';
import { first, nm, numberWord } from './text';
import { step } from './career';
import { ROLES } from './data/places';
import { members } from './outfits';
import { civicDebts, favoursOwedBy, grantFavour } from './favours';
import { makePerson, marry } from './gen';
import { newHouseFor } from './family';
import { cashReserve } from './street';
import { delegated, raise } from './events';
import { definingMemory } from './hostility';
import { memoryLine } from './text';
import { isA, RACKETS, under } from './data/rackets';

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
export const seatsOf = (w: World) => w.seats ?? [];
export const seatOpen = (w: World, s: Seat) => yearOf(w.day) >= s.opens;
export const holderOf = (w: World, s: Seat): Person | undefined => { const p = P(w, s.holder); return isAlive(p) ? p : undefined; };
export function seatOfPerson(w: World, id: number): Seat | undefined { return seatsOf(w).find((s) => s.holder === id); }
const liveOutfits = (w: World) => Object.values(w.outfits).filter((o) => !o.dissolved && !o.small);

// ---------------------------------------------------------------- the board

function precincts(w: World): number[][] {
  const byBorough = new Map<string, number[]>();
  for (const h of w.hoods) { let a = byBorough.get(h.borough); if (!a) byBorough.set(h.borough, (a = [])); a.push(h.id); }
  const out: number[][] = [];
  for (const ids of byBorough.values()) {
    const k = Math.max(1, Math.round(ids.length / 3));
    for (let i = 0; i < k; i++) out.push(ids.filter((_, j) => j % k === i));
  }
  return out;
}

const ordinal = (n: number) => `${n}${n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`;

/** Lay out the board of seats and put a person in each one that is open. */
export function seedSeats(c: Ctx) {
  const { w } = c;
  if (w.seats && w.seats.length) return;
  w.seats = [];
  w.elections = [];
  const add = (kind: SeatKind, title: string, opts: Partial<Seat> = {}) => {
    const def = SEAT_DEFS[kind];
    const s: Seat = { id: nid(w), kind, inst: def.inst, title, hoods: [], since: w.day, opens: def.opens ?? 1900, weight: def.weight, elected: def.elected, payroll: {}, history: [], ...opts };
    w.seats!.push(s);
    return s;
  };
  const boroughs = [...new Set(w.hoods.map((h) => h.borough))];
  add('commissioner', 'Police Commissioner');
  precincts(w).forEach((hoods, i) => add('captain', `Captain of the ${ordinal(i + 1)} Precinct`, { hoods, area: hoods.map((h) => w.hoods[h].name).join(', ') }));
  add('vice', 'Inspector of the Public Morals Squad');
  add('detectives', 'Chief of Detectives');
  add('da', 'District Attorney');
  for (const ct of COURTS) add('judge', ct.title, { key: ct.key, weight: ct.weight });
  add('clerk', 'Clerk of the Grand Jury');
  add('mayor', 'Mayor of New Harrow');
  add('council', 'President of the City Council');
  for (const b of boroughs) add('ward', `Ward boss of ${b}`, { hoods: w.hoods.filter((h) => h.borough === b).map((h) => h.id), area: b, key: b });
  UNIONS.forEach((u) => add('union', `President, ${u.name}`, { key: u.key, opens: u.opens ?? 1900, area: under(u.key).join(', ') }));
  for (const p of PAPERS) add('editor', `Editor of ${p.name}`, { key: p.key, weight: p.kind === 'broadsheet' ? 4 : 3 });
  add('columnist', 'Columnist at the Evening Clarion', { key: 'clarion' });
  add('bishop', 'Bishop of New Harrow');
  for (const b of boroughs) add('priest', `Pastor of ${PARISHES[b] ?? "St. Mary's"}, ${b}`, { hoods: w.hoods.filter((h) => h.borough === b).map((h) => h.id), area: b, key: b });
  add('warden', 'Warden of Coldwater', { key: 'coldwater' });
  add('warden', 'Warden of Halloran Island', { key: 'halloran', weight: 2 });
  add('guards', 'Captain of the Guard, Coldwater', { key: 'coldwater' });
  add('parole', 'Chairman of the Parole Board');
  add('governor', 'Governor of the State');
  add('usattorney', 'United States Attorney');
  add('tax', 'Special Agent in Charge, Treasury Intelligence');
  add('narcotics', 'District Supervisor, Bureau of Narcotics');
  add('fbi', "Special Agent in Charge, the Bureau's New Harrow office");
  // elections on the old calendar: the city in the year after a presidential one, the state in between
  const y = yearOf(w.day);
  let unionStagger = 0;
  for (const s of w.seats) {
    if (!s.elected) continue;
    if (s.kind === 'mayor' || s.kind === 'da') s.nextElection = dayOf(nextYearMod(y, 4, 1), 10, 7);
    else if (s.kind === 'governor') s.nextElection = dayOf(nextYearMod(y, 4, 2), 10, 7);
    else s.nextElection = dayOf(y + 1 + (unionStagger++ % 3), 5, 1);
  }
  for (const s of w.seats) if (seatOpen(w, s)) fillSeat(c, s, 'appointed', true);
}

function nextYearMod(y: number, mod: number, rem: number) { let n = y; while (((n % mod) + mod) % mod !== rem) n++; return n; }

// ---------------------------------------------------------------- holders

/** Someone new for a seat: a family of their own, a temperament, and an attitude to envelopes. */
function newHolder(c: Ctx, s: Seat, opts: { honest?: boolean } = {}): Person {
  const { w, rng } = c;
  const def = SEAT_DEFS[s.kind];
  const year = yearOf(w.day);
  const local = s.hoods.length ? s.hoods.flatMap((h) => w.hoods[h].heritage) : s.kind === 'union' ? UNIONS.find((u) => u.key === s.key)?.heritage : undefined;
  const her = holderHeritage(s.kind, year, (ws) => weighted(rng, ws), local as Heritage[] | undefined);
  const hood = s.hoods.length ? rng.pick(s.hoods) : rng.pick(w.hoods.filter((h) => h.wealth >= 3).map((h) => h.id).concat([rng.int(0, w.hoods.length - 1)]));
  const female = s.kind !== 'priest' && s.kind !== 'bishop' && year >= 1972 && rng.chance(year >= 1990 ? 0.28 : 0.15) && !(s.inst === 'police' && year < 1985);
  const house = newHouseFor(c, her, hood);
  house.law = true;   // founded for the seat: kept in detail while they hold it
  const a = rng.int(def.age[0], def.age[1]);
  const p = makePerson(c, { sex: female ? 'f' : 'm', age: a, heritage: her, houseId: house.id, last: house.name, hood, tier: 'full', role: def.role });
  house.head = p.id;
  p.skills.cunning = Math.min(20, p.skills.cunning + 2); p.skills.acumen = Math.min(20, p.skills.acumen + 2);
  p.standing = 18 + def.weight * 4;
  p.wealth = 400 + rng.int(0, 2500) + def.weight * 300;
  integrity(c, p, opts.honest);
  // everybody has something
  if (rng.chance(has(p, 'honest') ? 0.15 : 0.35)) p.secrets.push({ id: nid(w), kind: rng.pick(['vice', 'debt', 'affair', 'second_family', 'record'] as const), day: w.day - rng.int(100, 4000), severity: rng.int(2, 3), knownBy: [] });
  if (s.kind !== 'priest' && s.kind !== 'bishop' && rng.chance(0.85)) {
    const sp = makePerson(c, { sex: female ? 'm' : 'f', age: Math.max(25, a - rng.int(-2, 7)), heritage: her, houseId: house.id, last: house.name, hood, tier: 'light', role: female ? 'clerk' : 'homemaker' });
    marry(c, female ? sp : p, female ? p : sp);
    p.wedOn = sp.wedOn = w.day;
    const kids = rng.int(0, 3);
    for (let i = 0; i < kids; i++) {
      const ka = a - rng.int(22, 38);
      if (ka < 1) continue;
      const k = makePerson(c, { age: ka, heritage: her, houseId: house.id, last: house.name, hood, tier: 'light', father: female ? sp.id : p.id, mother: female ? p.id : sp.id });
      k.role = ka < 16 ? 'child' : k.sex === 'f' ? rng.pick(['teacher', 'clerk', 'reporter', 'homemaker']) : rng.pick(['lawyer', 'clerk', 'patrolman', 'reporter', 'student']);
    }
  }
  return p;
}

function integrity(c: Ctx, p: Person, honest?: boolean) {
  const { rng, w } = c;
  if (has(p, 'honest') || has(p, 'crooked')) return;
  const odds = integrityOdds(yearOf(w.day));
  const reform = (w.law?.reformUntil ?? 0) > w.day ? 0.15 : 0;
  if (honest || rng.chance(odds.honest + reform)) p.traits.push('honest');
  else if (rng.chance(odds.crooked / (1 - odds.honest))) p.traits.push('crooked');
  if (rng.chance(0.25)) p.traits.push('climber');
}

function weighted<T>(rng: Ctx['rng'], ws: [T, number][]): T {
  const tot = ws.reduce((n, [, x]) => n + x, 0);
  let r = rng.next() * tot;
  for (const [v, x] of ws) { r -= x; if (r <= 0) return v; }
  return ws[0][0];
}

/** Who could step up into a seat from inside the city: people on the right career, and sponsored ones first. */
function candidatesFor(w: World, s: Seat): { p: Person; sponsored: boolean }[] {
  const def = SEAT_DEFS[s.kind];
  const idx = ensureIndex(w);
  const out: { p: Person; sponsored: boolean }[] = [];
  const need = CAREER_NEED[s.kind];
  for (const id of idx.full) {
    const p = w.people[id];
    if (p.outfitId !== null && p.rank !== 'none') continue;
    if (p.career?.mine) continue;   // the player brings his own up, a rung at a time (sim/placed)
    if (seatOfPerson(w, p.id) || isInside(w, p) || p.inside) continue;
    const a = age(w, p);
    if (a < def.age[0] - 6 || a > def.age[1] + 4) continue;
    if (p.career && need && p.career.path === need.path && p.career.step >= need.step) { out.push({ p, sponsored: p.career.by !== undefined }); continue; }
    if (FEEDER[s.kind]?.includes(p.role) && p.id !== w.player.charId) out.push({ p, sponsored: false });
  }
  return out;
}

const FEEDER: Partial<Record<SeatKind, string[]>> = {
  captain: ['detective', 'captain'], vice: ['detective', 'captain'], detectives: ['detective', 'captain'], commissioner: ['captain', 'official'],
  da: ['lawyer', 'prosecutor'], judge: ['lawyer', 'prosecutor', 'judge'], clerk: ['clerk', 'lawyer'],
  council: ['wardheeler', 'politician'], ward: ['wardheeler'], mayor: ['politician'], union: ['unionman', 'dockworker'],
  editor: ['reporter', 'editor'], columnist: ['reporter'], bishop: ['priest'], priest: ['priest'], guards: ['guard'], warden: ['warden', 'official'],
};
const CAREER_NEED: Partial<Record<SeatKind, { path: Ladder; step: number }>> = {
  captain: { path: 'police', step: 2 }, vice: { path: 'police', step: 2 }, detectives: { path: 'police', step: 3 }, commissioner: { path: 'police', step: 3 },
  judge: { path: 'law', step: 2 }, clerk: { path: 'law', step: 1 }, da: { path: 'law', step: 2 }, usattorney: { path: 'law', step: 3 },
  ward: { path: 'politics', step: 2 }, council: { path: 'politics', step: 3 }, mayor: { path: 'politics', step: 3 }, governor: { path: 'politics', step: 3 },
  union: { path: 'union', step: 2 }, columnist: { path: 'press', step: 2 }, editor: { path: 'press', step: 3 },
};

/** The commissioner's chair is fought for before it is filled (force/chair.ts sets this). */
export const chairHook: { open?: (c: Ctx, s: Seat) => Person | undefined } = {};

/** Put somebody in an empty seat. Sponsored relatives get their chance first; then the city's own; then a stranger. */
export function fillSeat(c: Ctx, s: Seat, how: string, quiet = false, forced?: Person, honest?: boolean): Person {
  const { w, rng } = c;
  if (s.kind === 'commissioner' && how === 'appointed' && !quiet && !forced && !honest) { const acting = chairHook.open?.(c, s); if (acting) return acting; }
  let p = forced;
  if (!p && !honest) {
    const cands = candidatesFor(w, s);
    const sponsored = cands.filter((x) => x.sponsored);
    const appointer = appointerCover(w, s);
    if (sponsored.length && rng.chance(0.5 + Math.max(0, ...sponsored.map((x) => appointer.get(x.p.career!.by!) ?? 0)) * 0.35)) p = rng.pick(sponsored).p;
    else if (cands.length && rng.chance(0.4)) p = rng.pick(cands.filter((x) => !x.sponsored).map((x) => x.p).concat(sponsored.map((x) => x.p)));
  }
  const cameFrom = p ? (p.career && CAREER_NEED[s.kind] && p.career.path === CAREER_NEED[s.kind]!.path && p.career.step >= CAREER_NEED[s.kind]!.step ? 'career' : p.role) : 'outside';
  const wasRole = p?.role;
  const prev = s.history[s.history.length - 1];
  if (!p) p = newHolder(c, s, { honest });
  else { integrity(c, p, honest); p.role = SEAT_DEFS[s.kind].role; p.standing = Math.max(p.standing, 18 + s.weight * 4); }
  if (p.tier !== 'full') { p.tier = 'full'; ensureIndex(w).full.add(p.id); }
  { const gone = prev && prev.to >= w.day - 400 ? P(w, prev.holder) : undefined;
    const after = gone ? ` after ${nm(gone)} ${({ retired: 'retired', died: 'died', removed: 'was removed', resigned: 'resigned', jailed: 'was jailed', lost: 'lost it', rotated: 'was moved on' } as Record<string, string>)[prev!.how] ?? 'left'}` : '';
    const road = forced && how === 'appointed' && !p.career?.mine ? 'It was settled in a contest for the chair' : p.career?.by !== undefined && cameFrom === 'career' ? `A career ${w.outfits[p.career.by]?.name ?? 'the family'} paid for years before came to this` : cameFrom === 'career' ? 'He had worked his way up the same ladder, step by step' : cameFrom === 'outside' ? 'Nobody in the city was in line for it, so a stranger was brought in' : `He came up from ${ROLES[wasRole ?? '']?.label?.toLowerCase() ?? wasRole}`;
    step(w, p, 'seat', officeName(s.title), `${road}${after}${how === 'elected' ? ', and the vote went his way' : how === 'reform' ? ', and the reformers wanted their own man' : ''}.`, { by: p.career?.by });
  }
  s.holder = p.id;
  s.since = w.day;
  s.payroll = {};
  s.crusade = undefined;
  s.kin = p.career?.by !== undefined && w.outfits[p.career.by] && !w.outfits[p.career.by].dissolved ? p.career.by : kinOutfit(w, p);
  if (p.career?.by !== undefined) { w.metrics.careersLanded++; }
  w.metrics.seatChanges++;
  touchHolds();
  // a mayor's man in the commissioner's office owes the mayor's friends
  if (s.kind === 'commissioner' || s.kind === 'captain' || s.kind === 'detectives') {
    const mayor = seatsOf(w).find((x) => x.kind === 'mayor');
    const owner = mayor && ownerOf(w, mayor);
    const boss = owner ? P(w, w.outfits[owner]?.boss) : undefined;
    if (boss && isAlive(boss) && rng.chance(s.kind === 'commissioner' ? 0.6 : 0.25)) grantFavour(c, boss, p, 'large', `put in a word at City Hall for the ${officeName(s.title)}`);
  }
  if (!quiet) {
    const pl = w.people[w.player.charId];
    const mine = s.kin !== undefined && pl && s.kin === pl.outfitId;
    const kinOfPlayer = p.houseId === w.player.houseId;
    if (s.weight >= 5 || mine || kinOfPlayer || how !== 'appointed') chron(w, {
      kind: 'seat', head: s.weight >= 7 ? `${nm(p)} is the new ${SEAT_DEFS[s.kind].label.toLowerCase()}` : undefined,
      text: `${cap(how === 'elected' ? `${nm(p)} was sworn in as ${officeName(s.title)}` : how === 'reform' ? `The reformers put ${nm(p)} in as ${officeName(s.title)}` : `${nm(p)} was named ${officeName(s.title)}`)}.${kinOfPlayer ? ` ${first(p)} is family. It took years, and nobody at the table said a word about how.` : has(p, 'honest') && s.weight >= 5 ? ` People who know ${p.sex === 'm' ? 'him' : 'her'} say ${p.sex === 'm' ? 'he' : 'she'} cannot be bought.` : ''}`,
      people: [p.id], houses: [p.houseId], weight: s.weight >= 7 ? 3 : 2, public: true,
    });
  }
  return p;
}

function kinOutfit(w: World, p: Person): number | undefined {
  // a seat holder whose own house is a crime house belongs to that house's outfit in all but name
  const house = w.houses[p.houseId];
  if (!house || house.civilian) return undefined;
  const m = houseMembers(w, house.id).find((x) => x.outfitId !== null && x.rank !== 'none' && x.rank !== 'associate');
  return m?.outfitId ?? undefined;
}

/** Vacate a seat: the history keeps who sat in it and how they left. */
export function vacate(c: Ctx, s: Seat, how: string) {
  const { w } = c;
  if (s.holder !== undefined) s.history.push({ holder: s.holder, from: s.since, to: w.day, how });
  { const o = P(w, s.holder); if (o) step(w, o, 'left', `left ${officeName(s.title)}`, `${({ retired: 'He retired.', died: 'He died in office.', removed: 'He was removed.', resigned: 'He resigned.', jailed: 'He was jailed.', lost: 'He lost the vote.', rotated: 'He was moved on to another post.' } as Record<string, string>)[how] ?? `He left (${how}).`}`); }
  if (s.history.length > 12) s.history.shift();
  const h = P(w, s.holder);
  if (h && isAlive(h) && (how === 'retired' || how === 'lost' || how === 'resigned' || how === 'removed')) h.role = how === 'retired' ? 'retired' : h.role;
  s.holder = undefined;
  s.payroll = {};
  s.crusade = undefined;
  s.kin = undefined;
  touchHolds();
}

// ---------------------------------------------------------------- holds

let holdGen = 0;
export function touchHolds() { holdGen++; }
const holdCache = new WeakMap<World, { key: string; map: Map<number, Map<number, Hold>> }>();

export function holdOf(w: World, s: Seat, outfitId: number | null | undefined): Hold {
  if (outfitId === null || outfitId === undefined) return 'neutral';
  const key = `${w.day}|${holdGen}|${ensureIndex(w).gen}`;
  let cache = holdCache.get(w);
  if (!cache || cache.key !== key) { cache = { key, map: new Map() }; holdCache.set(w, cache); }
  let m = cache.map.get(s.id);
  if (!m) cache.map.set(s.id, (m = new Map()));
  let h = m.get(outfitId);
  if (h === undefined) { h = computeHold(w, s, outfitId); m.set(outfitId, h); }
  return h;
}

function computeHold(w: World, s: Seat, oid: number): Hold {
  const p = holderOf(w, s);
  if (!p) return 'neutral';
  if (s.crusade?.against === oid) return 'crusader';
  if (s.kin === oid || s.payroll[oid] !== undefined) return 'owned';
  const o = w.outfits[oid];
  if (!o || o.dissolved) return 'neutral';
  const ours = (k: number) => { const x = w.people[k]; return !!x && x.outfitId === oid && x.rank !== 'none' && isAlive(x); };
  for (const sec of p.secrets) if (sec.severity >= 2 && sec.knownBy.some(ours)) return 'compromised';
  for (const f of favoursOwedBy(w, p.houseId)) { const cr = w.people[f.creditor]; if (cr && cr.outfitId === oid && isAlive(cr)) return 'indebted'; }
  const boss = P(w, o.boss);
  if (boss && isAlive(boss)) {
    const r = getRel(w, p.id, boss.id);
    if (r && r.f.affection + r.f.respect + r.f.trust >= 70 && !has(p, 'honest')) return 'friendly';
  }
  if (!w.houses[p.houseId]?.civilian && houseMembers(w, p.houseId).some((x) => x.outfitId === oid)) return 'friendly';
  // family by marriage: a child, a parent, a brother or a sister of the holder married into a house of the outfit
  if (marriedInto(w, p, ours)) return 'friendly';
  return 'neutral';
}

function marriedInto(w: World, p: Person, ours: (id: number) => boolean): boolean {
  const near: number[] = [...p.children];
  for (const par of [P(w, p.father), P(w, p.mother)]) if (par) near.push(...par.children.filter((x) => x !== p.id));
  for (const id of near) {
    const k = w.people[id];
    if (!k || !isAlive(k) || k.spouse === undefined) continue;
    const sp = w.people[k.spouse];
    if (!sp || !isAlive(sp)) continue;
    // the in-law's own blood: the house they were born to, or the house they married into
    for (const hid of new Set([sp.birthHouse, sp.houseId, k.houseId])) if (hid !== p.houseId && houseMembers(w, hid).some((x) => ours(x.id))) return true;
  }
  return false;
}

export const HOLD_FACTOR: Record<Hold, number> = { owned: 1, compromised: 0.8, indebted: 0.45, friendly: 0.3, neutral: 0, crusader: -0.8 };
export const HOLD_LABEL: Record<Hold, string> = { owned: 'Owned', compromised: 'Compromised', indebted: 'Indebted', friendly: 'Friendly', neutral: 'Neutral', crusader: 'Crusader' };

/** The outfit that owns a seat outright, if any. */
export function ownerOf(w: World, s: Seat): number | undefined {
  if (s.kin !== undefined && w.outfits[s.kin] && !w.outfits[s.kin].dissolved) return s.kin;
  const ks = Object.keys(s.payroll);
  return ks.length ? Number(ks[0]) : undefined;
}

/** How much the seats of a kind lean toward (positive) or against (negative) an outfit. */
export function cover(w: World, oid: number | null | undefined, kinds: SeatKind[], hood?: number, weights?: Partial<Record<SeatKind, number>>): number {
  if (oid === null || oid === undefined) return 0;
  let best = 0, worst = 0;
  for (const s of seatsOf(w)) {
    if (!kinds.includes(s.kind) || !seatOpen(w, s) || s.holder === undefined) continue;
    if (hood !== undefined && s.hoods.length && !s.hoods.includes(hood)) continue;
    const f = HOLD_FACTOR[holdOf(w, s, oid)] * (weights?.[s.kind] ?? 1);
    if (f > best) best = f;
    if (f < worst) worst = f;
  }
  return best + worst;
}
export const policeCover = (w: World, oid: number | null | undefined, hood?: number) => cover(w, oid, ['captain', 'commissioner', 'detectives', 'vice'], hood, { commissioner: 0.7, detectives: 0.5, vice: 0.4 });
export const courtCover = (w: World, oid: number | null | undefined) => cover(w, oid, ['da', 'judge', 'clerk'], undefined, { judge: 0.8, clerk: 0.4 });
export const pressCover = (w: World, oid: number | null | undefined) => cover(w, oid, ['editor', 'columnist'], undefined, { columnist: 0.6 });
export const prisonCover = (w: World, oid: number | null | undefined, key?: string) => {
  let best = 0;
  for (const s of seatsOf(w)) if ((s.kind === 'warden' || s.kind === 'guards') && (!key || s.key === key) && s.holder !== undefined) best = Math.max(best, HOLD_FACTOR[holdOf(w, s, oid)]);
  return best;
};
export const fedCover = (w: World, oid: number | null | undefined) => cover(w, oid, ['usattorney', 'fbi', 'tax', 'narcotics'], undefined, { tax: 0.6, narcotics: 0.6 });
export function crusading(w: World, kinds: SeatKind[], oid: number): Seat | undefined {
  return seatsOf(w).find((s) => kinds.includes(s.kind) && s.crusade?.against === oid && s.holder !== undefined && seatOpen(w, s));
}

/** Unions and ward bosses make certain rackets pay better for the outfit that holds them. */
export function racketBoost(w: World, oid: number, racket: string, hood: number): number {
  let m = 1;
  for (const s of seatsOf(w)) {
    if (s.holder === undefined) continue;
    if (s.kind === 'union') {
      if (!s.key || !RACKETS[racket as RacketKind]?.unions?.includes(s.key)) continue;
      const f = HOLD_FACTOR[holdOf(w, s, oid)];
      if (f > 0) m += 0.3 * f;
      else if (f < 0) m -= 0.1;
    } else if (s.kind === 'ward' && s.hoods.includes(hood) && isA(racket, 'gambling', 'drink')) {
      const f = HOLD_FACTOR[holdOf(w, s, oid)];
      if (f > 0) m += 0.12 * f;
    }
  }
  return m * rules.income(w, oid, racket, hood);
}

function appointerCover(w: World, s: Seat): Map<number, number> {
  const out = new Map<number, number>();
  const by: SeatKind[] = s.inst === 'police' ? ['commissioner', 'mayor'] : s.inst === 'courts' ? ['governor', 'mayor'] : s.inst === 'prison' ? ['governor'] : ['mayor'];
  for (const o of liveOutfits(w)) out.set(o.id, Math.max(0, cover(w, o.id, by)));
  return out;
}

// ---------------------------------------------------------------- the monthly round

const payFor = (w: World, s: Seat) => Math.round(SEAT_DEFS[s.kind].pay * (s.kind === 'judge' || s.kind === 'editor' ? s.weight / 5 : 1) * (1 + (yearOf(w.day) - 1920) * 0.012) * eraMod(w, undefined, 'seatCost'));
export { payFor };

export function seatsMonthly(c: Ctx) {
  const { w, rng } = c;
  if (!w.seats) return;
  const year = yearOf(w.day);
  for (const s of w.seats) {
    if (year < s.opens) continue;
    const h = P(w, s.holder);
    if (!h || !isAlive(h)) { vacate(c, s, h ? 'died' : 'empty'); fillSeat(c, s, 'appointed'); continue; }
    if (h.inside) { vacate(c, s, 'jailed'); fillSeat(c, s, 'appointed'); continue; }
    // the envelopes
    for (const k of Object.keys(s.payroll)) {
      const oid = Number(k), amt = s.payroll[oid];
      if (amt === undefined || !Number.isFinite(amt)) { delete s.payroll[oid]; continue; }
      const o = w.outfits[oid];
      if (!o || o.dissolved) { delete s.payroll[oid]; touchHolds(); continue; }
      const can = o.cash + Math.max(0, o.clean);
      if (can < amt) {
        delete s.payroll[oid]; touchHolds();
        const boss = P(w, o.boss);
        if (boss) remember(w, h.id, boss.id, { kind: 'slight', act: 'stopped_paying', w: 12 });
        if (o.id === w.people[w.player.charId]?.outfitId) chron(w, { kind: 'seat', text: `The envelope for ${nm(h)} did not go out this month. ${first(h)} noticed.`, people: [h.id], houses: [w.player.houseId], weight: 2, public: false });
        continue;
      }
      if (o.cash >= amt) o.cash -= amt; else { o.clean -= amt - o.cash; o.cash = 0; }
      h.wealth += amt;
      if (o.id === w.people[w.player.charId]?.outfitId) ledgerLine(w, `envelope: ${officeName(s.title)}`, -amt);
      // envelopes come out, sooner or later
      const reform = (w.law?.reformUntil ?? 0) > w.day;
      const hunters = seatsOf(w).filter((x) => (x.kind === 'da' || x.kind === 'editor' || x.kind === 'usattorney') && x.crusade && x.holder !== undefined).length;
      // a scandal empties the seat and its envelopes: nobody else pays this month
      if (rng.chance(0.0025 + hunters * 0.004 + (reform ? 0.004 : 0))) { scandal(c, s, o); break; }
    }
    if (s.holder !== h.id) continue;
    // an honest official can turn crusader out of what he carries
    if (!s.crusade && has(h, 'honest') && (h.id % 3 === w.day % 3)) {
      for (const o of liveOutfits(w)) {
        const boss = P(w, o.boss);
        if (!boss) continue;
        if (hatred(w, h.id, boss.id) >= 45) { startCrusade(c, s, o, `what ${first(boss)} did`, definingMemory(w, h.id, boss.id) ? memoryLine(w, h, definingMemory(w, h.id, boss.id)!, false) : undefined); break; }
      }
    }
    if (s.crusade) {
      const o = w.outfits[s.crusade.against];
      if (!o || o.dissolved || w.day - s.crusade.since > rng.int(8, 15) * YEAR) { s.crusade = undefined; touchHolds(); }
    }
  }
}

export function startCrusade(c: Ctx, s: Seat, o: Outfit, why: string, line?: string) {
  const { w } = c;
  const h = holderOf(w, s);
  if (!h || s.crusade) return;
  s.crusade = { against: o.id, since: w.day, why };
  delete s.payroll[o.id];
  if (s.kin === o.id) s.kin = undefined;
  touchHolds();
  w.metrics.crusaders++;
  const pl = w.people[w.player.charId];
  const mine = pl?.outfitId === o.id;
  if (s.weight >= 4 || mine) chron(w, {
    kind: 'crusade', head: s.weight >= 6 ? `${nm(h)} goes after ${o.name}` : undefined,
    text: `${nm(h)}, ${officeName(s.title)}, has made ${o.name} ${h.sex === 'm' ? 'his' : 'her'} business. ${line ? line + ' ' : ''}${mine ? 'Nobody at your table thinks an envelope will fix it.' : ''}`.trim(),
    people: [h.id, ...(o.boss !== undefined ? [o.boss] : [])], houses: [h.houseId], weight: s.weight >= 6 ? 4 : 3, public: true,
  });
}

/** A payroll comes out in the papers. */
function scandal(c: Ctx, s: Seat, o: Outfit) {
  const { w, rng } = c;
  const h = holderOf(w, s);
  if (!h) return;
  delete s.payroll[o.id]; touchHolds();
  w.metrics.scandals++;
  const law = w.law;
  if (law) { law.outrage = Math.min(100, law.outrage + 6 + s.weight); law.scandals.push({ day: w.day, text: `${s.title} on ${o.name}'s payroll`, seat: s.id }); if (law.scandals.length > 30) law.scandals.shift(); }
  o.heat = Math.min(100, (o.heat ?? 0) + 8 + s.weight);
  const paper = rng.pick(PAPERS).name;
  const resigns = rng.chance(has(h, 'crooked') ? 0.55 : 0.75);
  chron(w, {
    kind: 'scandal', head: rng.pick([`${s.title} named in payoff story`, `Envelopes at the ${SEAT_DEFS[s.kind].label.toLowerCase()}'s office`, `${cap(paper)} prints the ledger`]),
    text: `${cap(paper)} printed photographs of ${nm(h)} leaving ${rng.pick(['a social club', 'a restaurant on Mulberry', 'a car with no plates', 'a steam bath'])} with an envelope. ${resigns ? `${first(h)} resigned before the week was out.` : `${first(h)} called it a smear and kept the job.`} ${cap(o.name)} was named in the second paragraph.`,
    people: [h.id, ...(o.boss !== undefined ? [o.boss] : [])], houses: [h.houseId], weight: 4, public: true,
  });
  if (resigns) { vacate(c, s, 'resigned'); fillSeat(c, s, 'appointed'); }
}

function ledgerLine(w: World, line: string, amount: number, clean = false) {
  (w.ledger ??= []).push({ day: w.day, line: clean ? `${line} (clean)` : line, amount });
  if (w.ledger.length > 400) w.ledger.splice(0, w.ledger.length - 400);
}

// ---------------------------------------------------------------- approaches

export type ApproachMethod = 'envelope' | 'secret' | 'favour' | 'threat';

/** Try to bring a seat holder onto the payroll, or under your thumb. */
export function approachSeat(c: Ctx, o: Outfit, by: Person, s: Seat, method: ApproachMethod): { ok: boolean; text: string } {
  const { w, rng } = c;
  const h = holderOf(w, s);
  if (!h) return { ok: false, text: 'The seat is empty this month.' };
  const hold = holdOf(w, s, o.id);
  const def = SEAT_DEFS[s.kind];
  if (hold === 'crusader') {
    h.heat = h.heat ?? 0;
    remember(w, h.id, by.id, { kind: 'slight', act: 'offered_bribe', w: 15 });
    return { ok: false, text: `${first(h)} did not let ${by.id === w.player.charId ? 'you' : first(by)} finish the sentence.` };
  }
  if (hold === 'owned' && method === 'envelope') return { ok: true, text: `${first(h)} is already on the payroll.` };
  const reform = (w.law?.reformUntil ?? 0) > w.day;
  const other = ownerOf(w, s);
  const poach = other !== undefined && other !== o.id;
  let chance = 0.18 * def.crookedness + (has(h, 'crooked') ? 0.42 : 0) - (has(h, 'honest') ? 0.6 : 0) + (has(h, 'greedy') ? 0.12 : 0)
    + (h.wealth < 0 ? 0.15 : 0) + (has(h, 'gambler') || has(h, 'spendthrift') ? 0.08 : 0)
    + ({ friendly: 0.15, indebted: 0.25, compromised: 0.3, owned: 0.3, neutral: 0, crusader: 0 }[hold])
    + (skill(by, 'presence') + skill(by, 'cunning') - 16) * 0.012 - (reform ? 0.2 : 0) - (poach ? 0.12 : 0) - (s.inst === 'federal' ? 0.2 : 0);
  // a name carries into the room: a man the street is afraid of is easier to say yes to, and the consigliere who keeps the list knows the going rate
  const dread = by.seat ? Math.max(-0.1, Math.min(0.14, (by.seat!.word - 40) * 0.004)) : 0;
  const counsel = members(w, o).find((m) => m.rank === 'consigliere' && isAlive(m) && !m.inside);
  const haggle = counsel ? Math.max(0, Math.min(0.12, (skill(counsel, 'cunning') - 8) * 0.015)) : 0;
  if (method === 'envelope') chance += dread * 0.5 + (counsel && counsel.id !== by.id ? haggle * 0.5 : 0);
  let text = '';
  if (method === 'secret') {
    if (hold !== 'compromised') return { ok: false, text: `You know nothing about ${first(h)} worth the trouble.` };
    chance = 0.75 - (has(h, 'honest') ? 0.35 : 0) + (skill(by, 'cunning') - 8) * 0.02;
  } else if (method === 'favour') {
    if (hold !== 'indebted') return { ok: false, text: `${first(h)} owes you nothing.` };
    chance = 0.7 - (has(h, 'honest') ? 0.3 : 0);
  } else if (method === 'threat') {
    chance = 0.25 + (skill(by, 'nerve') - 8) * 0.03 + (h.fear === 'bullet' || h.fear === 'children' ? 0.2 : 0) - (has(h, 'honest') ? 0.15 : 0) - s.weight * 0.03 + dread * 1.5;
  }
  const ok = rng.chance(Math.max(0.03, Math.min(0.93, chance)));
  if (ok) {
    if (poach) { delete s.payroll[other!]; const ot = w.outfits[other!]; if (ot) (ot.grudges ??= {})[o.id] = (ot.grudges[o.id] ?? 0) + 15; }
    s.payroll[o.id] = Math.round((method === 'envelope' ? payFor(w, s) : method === 'threat' ? payFor(w, s) * 0.3 : payFor(w, s) * 0.5) * stanceMod(w, o.id, 'seatCost') * (1 - haggle));
    touchHolds();
    w.metrics.payrolls++;
    if (method === 'threat') remember(w, h.id, by.id, { kind: 'dread', act: 'threatened', w: 30 });
    else remember(w, h.id, by.id, { kind: 'esteem', act: 'did_business', w: 6 });
    text = method === 'envelope'
      ? `${first(h)} put the envelope in a drawer without looking at it. ${poach ? `Somebody else's envelope stopped coming the same month. They will notice.` : `It will be $${s.payroll[o.id]} a month.`}`
      : method === 'secret' ? `${first(h)} went grey, and then asked what you wanted. You told ${h.sex === 'm' ? 'him' : 'her'}.`
      : method === 'favour' ? `${first(h)} remembered what was done for ${h.sex === 'm' ? 'him' : 'her'}. The account is open again, on new terms.`
      : `${first(h)} listened to what could happen, and to whom, and agreed to be reasonable.`;
  } else {
    w.metrics.payrollsRefused++;
    by.heat = Math.min(100, (by.heat ?? 0) + 6);
    const isPlayer = by.id === w.player.charId;
    if (has(h, 'honest') && rng.chance(method === 'threat' ? 0.6 : isPlayer ? 0.4 : 0.22)) {
      startCrusade(c, s, o, method === 'threat' ? `a threat made to ${h.sex === 'm' ? 'him' : 'her'} in ${yearOf(w.day)}` : `an envelope left on ${h.sex === 'm' ? 'his' : 'her'} desk in ${yearOf(w.day)}`);
      text = `${first(h)} sent it back with a note. Then ${h.sex === 'm' ? 'he' : 'she'} started asking questions about ${o.name}.`;
    } else {
      remember(w, h.id, by.id, { kind: method === 'threat' ? 'wound' : 'slight', act: method === 'threat' ? 'threatened' : 'offered_bribe', w: method === 'threat' ? 25 : 10 });
      text = method === 'threat' ? `${first(h)} did not frighten. ${cap(h.sex === 'm' ? 'he' : 'she')} will remember it.` : `${first(h)} pushed the envelope back across the table. Nothing was said, which was worse.`;
    }
  }
  return { ok, text };
}

/** Each season the outfits look at the board and buy what they can afford and what they need. */
export function seatsQuarterly(c: Ctx) {
  const { w, rng } = c;
  if (!w.seats) return;
  const pl = w.people[w.player.charId];
  for (const o of liveOutfits(w)) {
    const boss = P(w, o.boss);
    if (!boss || !isAlive(boss) || isInside(w, boss)) continue;
    const isPlayers = pl && o.id === pl.outfitId && o.boss === pl.id;
    if (isPlayers && !delegated(w, 'seats')) continue;
    if (pl && o.id === pl.outfitId && !isPlayers && !w.player.auto && rng.chance(0.5)) continue;
    const men = members(w, o);
    const monthly = (o.income ?? []).slice(-6).reduce((n, x) => n + x, 0) / Math.max(1, Math.min(6, o.income?.length ?? 0));
    const payroll = seatsOf(w).reduce((n, s) => n + (s.payroll[o.id] ?? 0), 0);
    if (payroll > monthly * 0.22 || o.cash + o.clean < cashReserve(men.length) + 1500) continue;
    if (!rng.chance(0.55)) continue;
    let best: { s: Seat; v: number } | undefined;
    for (const s of seatsOf(w)) {
      if (!seatOpen(w, s) || s.holder === undefined) continue;
      const hold = holdOf(w, s, o.id);
      if (hold === 'owned' || hold === 'crusader') continue;
      const hh = holderOf(w, s);
      if (!hh || (has(hh, 'honest') && hold !== 'compromised' && rng.chance(0.85))) continue;
      const v = (seatValue(w, s, o) + rules.seatWorth(w, s, o)) / Math.max(60, payFor(w, s)) * (hold === 'friendly' || hold === 'indebted' ? 1.3 : 1) * (0.7 + rng.next() * 0.6);
      if (!best || v > best.v) best = { s, v };
    }
    if (!best || best.v < 0.008) continue;
    const by = men.filter((m) => m.rank === 'consigliere' || m.rank === 'underboss').sort((a, b) => skill(b, 'presence') - skill(a, 'presence'))[0] ?? boss;
    const hold = holdOf(w, best.s, o.id);
    const r = approachSeat(c, o, by, best.s, hold === 'compromised' ? 'secret' : hold === 'indebted' ? 'favour' : 'envelope');
    if (isPlayers) chron(w, { kind: 'delegated', text: `${nm(by)} went to see ${nm(holderOf(w, best.s))}, ${officeName(best.s.title)}, in your name. ${r.text}`, people: [by.id, best.s.holder!], houses: [w.player.houseId], weight: 1, public: false });
  }
}

/** What a seat is worth to an outfit, given its turf, its rackets and its troubles. */
export function seatValue(w: World, s: Seat, o: Outfit): number {
  const turf = new Set(o.turf);
  const venues = w.venues.filter((v) => v.owner === o.id);
  let v = s.weight * 0.5;
  switch (s.kind) {
    case 'captain': v += venues.filter((x) => s.hoods.includes(x.hood)).length * 1.2; break;
    case 'ward': case 'priest': v += s.hoods.filter((h) => turf.has(h)).length * 0.8; break;
    case 'vice': v += venues.filter((x) => isA(x.racket, 'gambling', 'drugs')).length * 0.5; break;
    case 'union': { const line = under(s.key ?? ''); v += venues.filter((x) => x.racket && line.includes(x.racket)).length * 1.5; break; }
    case 'da': case 'judge': case 'clerk': case 'detectives': v += (o.heat ?? 0) / 12 + (w.cases ?? []).filter((x) => x.outfit === o.id && x.phase !== 'closed').length * 4; break;
    case 'warden': case 'guards': case 'parole': v += members(w, o).filter((m) => m.inside).length * 2.5; break;
    case 'editor': case 'columnist': v += (o.heat ?? 0) / 20 + (w.law?.outrage ?? 0) / 25; break;
    case 'commissioner': case 'mayor': v += venues.length * 0.15; break;
    default: break;
  }
  return v;
}

// ---------------------------------------------------------------- careers

const CAREER_ROLE: Record<string, string[]> = {
  police: ['patrolman', 'patrolman', 'detective', 'captain'],
  law: ['student', 'lawyer', 'lawyer', 'prosecutor'],
  politics: ['wardheeler', 'wardheeler', 'politician', 'politician'],
  union: ['dockworker', 'unionman', 'unionman', 'unionman'],
  press: ['reporter', 'reporter', 'reporter', 'editor'],
  prison: ['guard', 'guard', 'guard', 'warden'],
};
const CAREER_YEARS: Record<string, number[]> = { police: [0, 1, 5, 11], law: [0, 3, 9, 16], politics: [0, 1, 5, 10], union: [0, 1, 4, 9], press: [0, 1, 5, 11], prison: [0, 2, 6, 12] };
export const CAREER_STEPS = CAREER_YEARS;
/** A seat's title as it reads in a sentence: "was named mayor of New Harrow", "the chief of detectives". */
const TITLE_WORDS = new Set(['Police', 'Commissioner', 'Captain', 'Inspector', 'Chief', 'Detectives', 'District', 'Attorney', 'Judge', 'Justice', 'Magistrate', 'Clerk', 'Grand', 'Jury', 'Mayor', 'President', 'City', 'Council', 'Ward', 'Editor', 'Columnist', 'Bishop', 'Pastor', 'Warden', 'Guard', 'Chairman', 'Parole', 'Board', 'Governor', 'Special', 'Agent', 'Charge', 'Supervisor']);
export function officeName(title: string): string { return title.split(' ').map((x) => (TITLE_WORDS.has(x) ? x.toLowerCase() : x)).join(' '); }

/** The year each road opens to a woman: politics and the papers from the start, the bar after the war, the force and the locals in the seventies. */
export const WOMEN_FROM: Record<Ladder, number> = { politics: 1920, press: 1920, law: 1946, police: 1970, union: 1970, prison: 1972 };
export const CAREER_LABEL: Record<string, string> = { police: 'the police academy', law: 'law school', politics: 'the ward club', union: 'a union card', press: 'a job at the paper', prison: 'a guard\'s uniform' };

/** Put a young relative on the long road into a seat. */
export function sponsor(c: Ctx, p: Person, path: Person['career'] extends infer C ? C extends { path: infer P } ? P : never : never, by: number | undefined) {
  const { w } = c;
  p.career = { path, by, since: w.day, step: 0 };
  p.role = CAREER_ROLE[path][0];
  if (p.tier !== 'full') { p.tier = 'full'; ensureIndex(w).full.add(p.id); }
  w.metrics.sponsored++;
}

/** Yearly: careers advance; outfits with money put a nephew through the academy. */
export function careersYearly(c: Ctx) {
  const { w, rng } = c;
  const idx = ensureIndex(w);
  for (const id of idx.full) {
    const p = w.people[id];
    // a law student who came into the outfit does not go on to be a prosecutor
    if (!p.career || p.career.mine || p.inside || (p.outfitId !== null && p.rank !== 'none')) continue;
    const yrs = (w.day - p.career.since) / YEAR;
    const steps = CAREER_YEARS[p.career.path];
    let step = 0;
    for (let i = 0; i < steps.length; i++) if (yrs >= steps[i] * (0.85 + rng.next() * 0.3)) step = i;
    if (step > p.career.step) {
      p.career.step = step;
      if (!seatOfPerson(w, p.id)) p.role = CAREER_ROLE[p.career.path][step];
      if (p.houseId === w.player.houseId && step >= 2) chron(w, { kind: 'career', text: `${nm(p)} ${p.career.path === 'police' ? 'made detective' : p.career.path === 'law' ? 'passed the bar and hung out a shingle' : p.career.path === 'politics' ? 'was given a desk at the ward club' : p.career.path === 'union' ? 'was voted onto the local\'s executive board' : 'got a byline'}. The family sent a cake.`, people: [p.id], houses: [p.houseId], weight: 1, public: false });
    }
  }
  // outfits invest in the long play
  const pl = w.people[w.player.charId];
  for (const o of liveOutfits(w)) {
    if (o.clean < 5000 || !rng.chance(0.4)) continue;
    if (pl && o.id === pl.outfitId && o.boss === pl.id && !delegated(w, 'seats')) continue;
    const kin = members(w, o).filter((m) => m.rank !== 'associate' && m.rank !== 'none').flatMap((m) => houseMembers(w, m.houseId))
      .filter((k) => k.rank === 'none' && k.outfitId === null && !k.career && age(w, k) >= 18 && age(w, k) <= 30 && (k.skills.cunning + k.skills.acumen >= 13) && k.id !== w.player.charId && !seatOfPerson(w, k.id) && k.role !== 'priest' && k.spouse === undefined);
    if (!kin.length) continue;
    const k = rng.pick(kin);
    const y = yearOf(w.day);
    const roads = ([['police', 3.5], ['law', 3], ['politics', 2], ['union', 1], ['press', 0.5]] as ['police' | 'law' | 'politics' | 'union' | 'press', number][]).filter(([r]) => k.sex === 'm' || y >= WOMEN_FROM[r]);
    if (!roads.length) continue;
    const path = weighted(rng, roads);
    sponsor(c, k, path, o.id);
    o.clean -= 1500;
    if (o.id === pl?.outfitId) chron(w, { kind: 'career', text: `${cap(o.name)} paid for ${nm(k)} to go to ${CAREER_LABEL[path]}. It is the kind of money that comes back in twenty years.`, people: [k.id], houses: [k.houseId], weight: 1, public: false });
  }
}

// ---------------------------------------------------------------- elections and reform

/** September: candidates declare. The outfits pick their horses. */
export function callElections(c: Ctx) {
  const { w, rng } = c;
  if (!w.seats) return;
  const y = yearOf(w.day), far: [Election, number][] = [];
  for (const s of w.seats) {
    if (!s.elected || s.nextElection === undefined || !seatOpen(w, s)) continue;
    // an office that opened after its first election would have been (the carters', in 1930) has one two years on
    if (yearOf(s.nextElection) < y) s.nextElection = dayOf(y + 2, 5, 1);
    if (yearOf(s.nextElection) !== y || (w.elections ?? []).some((e) => e.seat === s.id && e.day === s.nextElection)) continue;
    const inc = holderOf(w, s);
    const outrage = w.law?.outrage ?? 0;
    const scandals = (w.law?.scandals ?? []).filter((x) => w.day - x.day < 4 * YEAR).length;
    const reformMood = Math.min(0.75, Math.max(0, outrage - 22) / 80 + scandals * 0.05);
    const reformer = s.kind !== 'union' && rng.chance(reformMood);
    const cands: Election['candidates'] = [];
    if (inc && age(w, inc) < 72 && rng.chance(0.85)) cands.push({ id: inc.id, backers: [], share: 0.5 + 0.06 - scandals * 0.03 - (reformer ? outrage / 300 : 0), reformer: has(inc, 'honest') });
    const challenger = challengerFor(c, s, reformer);
    cands.push({ id: challenger.id, backers: [], share: cands.length ? 0.44 + (reformer ? outrage / 250 : 0) : 0.5, reformer });
    if (cands.length === 1) cands.push({ id: challengerFor(c, s, false).id, backers: [], share: 0.45 });
    const e: Election = { id: nid(w), day: s.nextElection, seat: s.id, office: s.title, candidates: cands, winner: -1, reform: false };
    (w.elections ??= []).push(e);
    // the outfits pick sides
    for (const o of liveOutfits(w)) {
      const pl = w.people[w.player.charId];
      if (pl && o.id === pl.outfitId && o.boss === pl.id && !delegated(w, 'seats')) continue;
      const pick = preferredCandidate(w, e, o);
      if (pick === undefined) continue;
      const spend = Math.min(Math.max(0, o.cash - cashReserve(members(w, o).length)) * 0.25, s.weight * 600);
      if (spend < 500) continue;
      o.cash -= Math.round(spend);
      const cd = e.candidates.find((x) => x.id === pick)!;
      cd.backers.push(o.id);
      cd.share += Math.min(0.08, spend / 25000);
    }
    const pl = w.people[w.player.charId];
    if (pl && isAlive(pl) && pl.outfitId !== null && (pl.rank === 'boss' || pl.rank === 'underboss' || pl.rank === 'consigliere' || (pl.rank === 'capo' && s.kind === 'union')) && s.weight >= 4) {
      // boys on a step can't pay for a campaign: of the ones that are too dear they hear of one, the biggest
      const o = w.outfits[pl.outfitId];
      if (o.small && o.cash + o.clean < electionCost(w, e)) far.push([e, s.weight]); else raise(c, 'election', { election: e.id });
    }
  }
  const big = far.sort((a, b) => b[1] - a[1])[0];
  if (big) raise(c, 'election', { election: big[0].id });
}

function challengerFor(c: Ctx, s: Seat, reformer: boolean): Person {
  const { w, rng } = c;
  const cands = candidatesFor(w, s).filter((x) => x.p.id !== s.holder);
  if (!reformer && cands.length && rng.chance(0.6)) { const p = rng.pick(cands).p; integrity(c, p); return p; }
  if (s.kind === 'mayor' && !reformer) {
    const council = seatsOf(w).find((x) => x.kind === 'council');
    const h = council && holderOf(w, council);
    if (h && rng.chance(0.5)) return h;
  }
  const p = newHolder(c, s, { honest: reformer });
  p.role = SEAT_DEFS[s.kind].role;
  return p;
}

/** What it costs to back a candidate for this office. */
export function electionCost(w: World, e: Election | undefined): number {
  const s = e ? seatsOf(w).find((x) => x.id === e.seat) : undefined;
  return Math.round((s?.weight ?? 4) * 700 * (1 + (yearOf(w.day) - 1920) * 0.01) / 100) * 100;
}
export function preferredCandidateFor(w: World, e: Election, o: Outfit): number | undefined { return preferredCandidate(w, e, o); }

function preferredCandidate(w: World, e: Election, o: Outfit): number | undefined {
  const s = seatsOf(w).find((x) => x.id === e.seat)!;
  let best: number | undefined, bestV = 0;
  for (const cd of e.candidates) {
    const p = w.people[cd.id];
    if (!p) continue;
    let v = 0;
    if (s.holder === p.id) { const h = holdOf(w, s, o.id); v += HOLD_FACTOR[h] * 2; }
    if (has(p, 'honest') || cd.reformer) v -= 1.2;
    if (has(p, 'crooked')) v += 0.6;
    if (p.career?.by === o.id || kinOutfit(w, p) === o.id) v += 3;
    if (v > bestV) { bestV = v; best = p.id; }
  }
  return bestV >= 0.5 ? best : undefined;
}

/** November: the votes are counted. Ward bosses deliver, unions march, the papers endorse. */
export function resolveElections(c: Ctx) {
  const { w, rng } = c;
  for (const e of w.elections ?? []) {
    if (e.winner !== -1 || e.day > w.day + 40) continue;
    const s = seatsOf(w).find((x) => x.id === e.seat);
    if (!s) { e.winner = -2; continue; }
    for (const cd of e.candidates) {
      for (const oid of cd.backers) {
        for (const x of seatsOf(w)) {
          const f = HOLD_FACTOR[holdOf(w, x, oid)];
          if (f <= 0) continue;
          if (x.kind === 'ward') cd.share += 0.02 * f;
          if (x.kind === 'union' && (s.kind === 'mayor' || s.kind === 'governor' || s.kind === 'da')) cd.share += 0.012 * f;
          if (x.kind === 'editor') cd.share += 0.02 * f;
        }
      }
      if (cd.reformer) for (const x of seatsOf(w)) if (x.kind === 'editor' && x.crusade) cd.share += 0.02;
      // every family that owes you a favour owes you a vote
      if (s.kind !== 'union') for (const oid of cd.backers) {
        const debts = civicDebts(w, oid).filter((f) => !s.hoods.length || s.hoods.includes(w.houses[f.debtorHouse]?.seat ?? -1)).length;
        cd.share += Math.min(0.06, debts * 0.0025);
      }
      if (!isAlive(w.people[cd.id]) || w.people[cd.id].inside) cd.share = 0;
    }
    const scores = e.candidates.map((cd) => cd.share + rng.gauss() * 0.04);
    const total = scores.reduce((n, x) => n + Math.max(0.01, x), 0);
    e.candidates.forEach((cd, i) => { cd.share = Math.max(0.01, scores[i]) / total; });
    const fixed = e.fixed !== undefined ? e.candidates.find((cd) => cd.id === e.fixed && isAlive(w.people[cd.id])) : undefined;
    if (fixed) { for (const cd of e.candidates) cd.share = cd === fixed ? 0.58 : 0.42 / Math.max(1, e.candidates.length - 1); }
    const win = fixed ?? e.candidates.slice().sort((a, b) => b.share - a.share)[0];
    e.winner = win.id;
    w.metrics.elections++;
    const winner = w.people[win.id];
    const loser = e.candidates.find((x) => x.id !== win.id);
    const incumbentWon = s.holder === win.id;
    const margin = Math.round((win.share - (loser?.share ?? 0)) * 100);
    if (!incumbentWon) { vacate(c, s, 'lost'); fillSeat(c, s, 'elected', true, winner); }
    s.nextElection = s.kind === 'union' ? dayOf(yearOf(w.day) + 3, 5, 1) : dayOf(yearOf(w.day) + 4, 10, 7);
    const backers = win.backers.map((id) => w.outfits[id]?.name).filter(Boolean);
    const pl = w.people[w.player.charId];
    const playerBacked = pl && pl.outfitId !== null && e.candidates.some((cd) => cd.backers.includes(pl.outfitId!));
    if ((s.kind !== 'union' && s.weight >= 4) || playerBacked || (s.kind === 'union' && e.candidates.some((cd) => cd.backers.length))) chron(w, {
      kind: 'election', head: s.kind === 'mayor' ? (win.reformer && !incumbentWon ? 'The reformers take City Hall' : `${winner.last} wins City Hall`) : s.kind === 'union' ? `${winner.last} ${incumbentWon ? 'keeps' : 'takes'} ${s.title.replace(/^President, /, '')}` : `${winner.last} elected ${SEAT_DEFS[s.kind].label.toLowerCase()}`,
      text: `${cap(s.kind === 'union' ? `the members of ${s.title.replace(/^President, /, '')} voted` : 'election night')}. ${nm(winner)} ${incumbentWon ? 'held on' : 'won'}${loser ? ` over ${nm(w.people[loser.id])}` : ''} by ${numberWord(Math.max(1, margin))} ${margin > 1 ? 'points' : 'point'}.${backers.length && rng.chance(0.5) ? ` In the back rooms they say ${backers[0]} paid for the sound trucks.` : ''}${win.reformer && !incumbentWon ? ' The reformers stayed up until dawn singing in a hotel ballroom.' : ''}`,
      people: e.candidates.map((cd) => cd.id), houses: [winner.houseId], weight: s.kind === 'mayor' ? 4 : 3, public: true,
    });
    if (win.reformer && !incumbentWon && (s.kind === 'mayor' || s.kind === 'governor')) reformWave(c, s);
    else if (win.reformer && !incumbentWon && s.kind === 'da') {
      // a reform DA comes in with a name already picked out
      const worst = liveOutfits(w).sort((a, b) => (b.heat ?? 0) - (a.heat ?? 0))[0];
      if (worst) startCrusade(c, s, worst, 'a campaign promise');
    }
  }
  if (w.elections && w.elections.length > 60) w.elections = w.elections.slice(-60);
}

/** A reform administration: a decade of envelopes can be gone in a night. */
export function reformWave(c: Ctx, why: Seat) {
  const { w, rng } = c;
  const law = w.law!;
  law.reformUntil = w.day + 4 * YEAR;
  law.outrage *= 0.5;
  w.metrics.reformWaves++;
  let purged = 0;
  for (const s of seatsOf(w)) {
    if (!seatOpen(w, s) || s.holder === undefined) continue;
    const owned = Object.keys(s.payroll).length > 0 || s.kin !== undefined;
    if (why.kind === 'mayor' && (s.kind === 'commissioner' || s.kind === 'vice' || (s.kind === 'captain' && rng.chance(owned ? 0.6 : 0.3)) || (s.kind === 'detectives' && rng.chance(0.6)))) {
      vacate(c, s, 'removed'); fillSeat(c, s, 'reform', true, undefined, rng.chance(0.7)); purged++;
    } else if (why.kind === 'governor' && (s.kind === 'parole' || s.kind === 'warden') && rng.chance(0.6)) {
      vacate(c, s, 'removed'); fillSeat(c, s, 'reform', true, undefined, rng.chance(0.6)); purged++;
    } else if (owned && s.inst === 'police' && rng.chance(0.4)) { s.payroll = {}; touchHolds(); purged++; }
  }
  chron(w, {
    kind: 'reform', head: 'A new broom at City Hall',
    text: `The reformers moved in on a Monday. By Friday ${numberWord(purged)} ${purged === 1 ? 'office had' : 'offices had'} new names on the doors, and envelopes were coming back unopened all over the city. Men who had been paying the same captain for ten years did not know whom to pay.`,
    people: [], houses: [], weight: 5, public: true,
  });
}

/** Retirements, rotations and the yearly shuffle of the board. */
export function seatsYearly(c: Ctx) {
  const { w, rng } = c;
  if (!w.seats) return;
  for (const s of w.seats) {
    if (!seatOpen(w, s)) continue;
    const h = holderOf(w, s);
    if (!h) { fillSeat(c, s, 'appointed'); continue; }
    const a = age(w, h);
    const limit = s.kind === 'judge' || s.kind === 'bishop' ? 76 : s.kind === 'priest' ? 74 : 68;
    if (a >= limit && rng.chance(0.5)) { vacate(c, s, 'retired'); fillSeat(c, s, 'appointed'); continue; }
    // captains rotate; appointed offices turn over with administrations
    if ((s.kind === 'captain' && w.day - s.since > rng.int(6, 11) * YEAR) || ((s.kind === 'usattorney' || s.kind === 'fbi' || s.kind === 'tax' || s.kind === 'narcotics') && w.day - s.since > rng.int(6, 10) * YEAR) || (!s.elected && s.kind !== 'judge' && s.kind !== 'bishop' && s.kind !== 'priest' && w.day - s.since > rng.int(10, 16) * YEAR)) {
      vacate(c, s, 'rotated'); fillSeat(c, s, 'appointed');
    }
  }
  careersYearly(c);
  // a climber in a small seat reaches for a bigger one
  void dateOf;
}

export function institutionOf(s: Seat): Institution { return s.inst; }

/** Outfits dig. A man in a seat has a past, and somebody in the neighbourhood remembers it. */
export function discoverSecrets(c: Ctx) {
  const { w, rng } = c;
  const pl = w.people[w.player.charId];
  for (const s of seatsOf(w)) {
    const h = holderOf(w, s);
    if (!h || !h.secrets.length || !rng.chance(0.05)) continue;
    const sec = rng.pick(h.secrets);
    if (sec.kind === 'informant') continue;
    const outfits = liveOutfits(w).filter((o) => !(pl && o.id === pl.outfitId && o.boss === pl.id && !delegated(w, 'seats')));
    const o = outfits.find((x) => s.hoods.some((hh) => x.turf.includes(hh))) ?? (outfits.length ? rng.pick(outfits) : undefined);
    if (!o) continue;
    const who = members(w, o).find((m) => m.rank === 'consigliere') ?? P(w, o.boss);
    if (who && !sec.knownBy.includes(who.id)) { sec.knownBy.push(who.id); touchHolds(); }
  }
}

/** The player sends someone to look into a seat holder's past. */
export function digInto(c: Ctx, by: Person, s: Seat): string {
  const { w, rng } = c;
  const h = holderOf(w, s);
  if (!h) return 'The seat is empty.';
  const hidden = h.secrets.filter((x) => x.kind !== 'informant' && !x.knownBy.includes(by.id));
  if (!hidden.length || !rng.chance(0.35 + skill(by, 'cunning') / 50)) return `Nothing on ${first(h)}. Either ${h.sex === 'm' ? 'he' : 'she'} is clean, or ${h.sex === 'm' ? 'he' : 'she'} is careful.`;
  const sec = rng.pick(hidden);
  sec.knownBy.push(by.id);
  touchHolds();
  const what = { vice: 'a taste for the card rooms on Gaslight Row', debt: 'debts to the wrong people', affair: 'an apartment on the West Side the family does not know about', romance: 'an understanding with a family that is not his own', second_family: 'a second family in Kingsferry', record: 'an arrest in 1911 that was never on any record', skim: 'money that went missing', body: 'a body', informant: '' }[sec.kind];
  return `It took a few weeks and a few drinks. ${first(h)} has ${what}. That is worth something.`;
}
