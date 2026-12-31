// The shapes a trouble is written in, and the tools its words and its cures need: the right name for a relative, the price in
// that year's money, and who, by name, a man could ring about it. Nothing in here invents anybody. A trouble is about people the
// city already has, and a way to mend it is open to a man only if he has the money, the office, the shop or the friend for it.
import { dateOf, MONTHS, yearOf } from '../calendar';
import type { FavourSize, Person, Seat, SeatKind, SkillKey, Trouble, TroubleKind, Venue, World } from '../types';
import { age, closeKin, ensureIndex, feel, has, him, his, houseMembers, isAlive, isInside, kinLabel, P, skill, type Ctx } from '../world';
import { HOLD_FACTOR, holderOf, holdOf, seatOpen, seatsOf } from '../seats';
import { owedBy } from '../favours';
import { members } from '../outfits';
import { nm } from '../text';

/** Everything the words of a trouble may need. */
export interface Z {
  w: World; t: Trouble; yr: number;
  who: Person;              // whose trouble it is
  about: Person;            // whom it is about: a relative, or himself
  self: boolean;
  named?: boolean;          // told on the page of the one it is about: he is Paul, and not "his boy Paul"
  other?: Person;           // the landlord, the lender, the husband, the groom, the man who wants him dead
  venue?: Venue;
}

/** One way of putting it right, open to whoever has the means. */
export interface WayDef {
  key: string;
  /** Can this helper do it? True; a reason he can't just now, shown greyed; or false, and it is not spoken of. */
  can: (z: Z, h: Person) => boolean | string;
  /** How the helper offers it. */
  label: (z: Z, h: Person) => string;
  hint: (z: Z, h: Person) => string;
  /** What he can do about it, said of him by somebody else: "can have Paul home tonight". */
  able: (z: Z, h: Person) => string;
  cost?: (z: Z, h: Person) => number;
  stat?: SkillKey;
  odds?: (z: Z, h: Person) => number;
  size: FavourSize;
  /** What the book says he did, about the debtor as "his" and "him", never "he", with everybody else named. */
  what: (z: Z, h: Person) => string;
  good: (c: Ctx, z: Z, h: Person) => void;
  /** Tried, and it went wrong. True when that is the end of the trouble as well. */
  bad?: (c: Ctx, z: Z, h: Person) => boolean;
  /** Money was spent and the man knows it: he owes for the trying. */
  tried?: (z: Z, h: Person) => string;
  /** What the player reads when he has done it himself, and when it went wrong. */
  told: (z: Z, h: Person) => string[];
  missed?: (z: Z, h: Person) => string[];
}

export interface Found { about?: number; other?: number; venue?: number; cost: number; was?: string; v?: number; days?: number }

export interface KindDef {
  key: TroubleKind;
  /** For a list: "Paul in the lockup". */
  title: (z: Z) => string;
  /** What he comes about: "his boy Paul", "the rent". */
  topic: (z: Z) => string;
  /** One sentence of what is wrong, about him. */
  line: (z: Z) => string[];
  /** The same as he tells it at the door. */
  ask: (z: Z) => string[];
  /** The same when it has happened in the player's own house. */
  home?: (z: Z) => string[];
  /** How long before it goes bad, in days. */
  days: [number, number];
  /** What this person could truly have wrong with him today. Nothing is changed by looking. */
  find: (c: Ctx, p: Person) => Found | undefined;
  /** Makes it so. */
  start?: (c: Ctx, z: Z) => void;
  /** It has settled itself: the boy is home, the shop is open, the man is dead. */
  over: (z: Z) => boolean;
  ways: WayDef[];
  /** The way a man with money takes on his own account. */
  pays?: string;
  /** Nobody helped. Changes the world, and says what came of it. */
  worse: (c: Ctx, z: Z) => string;
}

// ---------------------------------------------------------------- words

/** A price in 1920s money, in the money of the year. */
export const price = (w: World, n: number) => Math.round((n * (1 + Math.max(0, yearOf(w.day) - 1945) / 60)) / 5) * 5;
export const money = (n: number) => `$${n.toLocaleString('en-US')}`;
export const pick = <T,>(list: T[], n: number): T => list[((n % list.length) + list.length) % list.length];
export const mister = (p: Person) => `${p.sex === 'm' ? 'Mr' : 'Mrs'} ${p.last}`;

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const nth = (n: number) => `${n}${n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th'}`;
/** "since Tuesday", "since the 14th", "since March". */
export function sinceWhen(w: World, day: number): string {
  const d = dateOf(day), wd = DAYS[d.wd], dd = d.d, m = d.m;
  const gone = w.day - day;
  return gone <= 0 ? 'since this morning' : gone <= 6 ? `since ${wd}` : gone <= 26 ? `since the ${nth(dd)}${m === dateOf(w.day).m ? '' : ' of last month'}` : `since ${MONTHS[m]}`;
}
/** When it happened: "this morning", "on Sunday", "on the 14th", "in March". */
export function backWhen(w: World, day: number): string {
  const s = sinceWhen(w, day).slice(6);
  return s === 'this morning' ? s : s.startsWith('the ') || s.endsWith('day') ? `on ${s}` : `in ${s}`;
}
/** "on Friday", "on the 14th", "in June". */
export function onWhen(w: World, day: number): string {
  const d = dateOf(day), wd = DAYS[d.wd], dd = d.d, m = d.m;
  const left = day - w.day;
  return left <= 0 ? 'today' : left <= 6 ? `on ${wd}` : left <= 26 ? `on the ${nth(dd)}` : `in ${MONTHS[m]}`;
}
export const byWhen = (w: World, day: number) => { const s = onWhen(w, day); return s === 'today' ? 'by tonight' : s.replace(/^on |^in /, 'by '); };

/** What the street calls a relative of his: his boy, his girl, his wife, his cousin. Empty when they are not kin. */
export function kinWord(w: World, of: Person, to: Person): string {
  const k = kinLabel(w, of, to) ?? '';
  const a = age(w, to);
  return k === 'son' && a < 25 ? 'boy' : k === 'daughter' && a < 20 ? 'girl' : k;
}
/** "his boy Paul"; "him" when the trouble is his own; the whole name when the two are not kin the street has a word for. */
export const theirs = (z: Z) => { if (z.self) return him(z.who); if (z.named) return z.about.first; const k = kinWord(z.w, z.who, z.about); return k ? `${his(z.who)} ${k} ${z.about.first}` : nm(z.about); };
export const Theirs = (z: Z) => { const s = theirs(z); return s.charAt(0).toUpperCase() + s.slice(1); };
/** The same as the book writes it, where the man who owes is always "his" and "him". */
export const booked = (z: Z) => { if (z.self) return him(z.who); const k = kinWord(z.w, z.who, z.about); return k ? `${his(z.who)} ${k} ${z.about.first}` : nm(z.about); };
/** The same from the player's own table: "your brother Paul". */
export const yours = (z: Z) => { const pl = z.w.people[z.w.player.charId]; const k = pl ? kinLabel(z.w, pl, z.about) : undefined; return z.about.id === pl?.id ? 'you' : k ? `your ${k} ${z.about.first}` : nm(z.about); };
export const Yours = (z: Z) => { const s = yours(z); return s.charAt(0).toUpperCase() + s.slice(1); };
/** The trouble is the player's own, and is told to him about himself. */
export const isYou = (z: Z) => z.who.id === z.w.player.charId;
/** It is somebody of the player's own house. */
export const ourHouse = (z: Z) => z.who.houseId === z.w.player.houseId;
export const hoodOf = (z: Z, p: Person = z.who) => z.w.hoods[p.hood]?.name ?? 'the block';

// ---------------------------------------------------------------- people who could be asked

export const GROWN = 21;
export const free = (w: World, p: Person | undefined): p is Person => isAlive(p) && !isInside(w, p);
export const inLife = (p: Person) => p.outfitId !== null && p.rank !== 'none';
export const POLICE = new Set(['patrolman', 'detective', 'captain']);
export const CITY = new Set(['politician', 'wardheeler', 'official', 'judge', 'prosecutor']);
export const CLERGY = new Set(['priest', 'bishop']);
/** An ordinary person of the street: grown, in nobody's outfit, of a civilian house. */
export const civilian = (w: World, p: Person) => p.outfitId === null && p.rank === 'none' && w.houses[p.houseId]?.civilian === true && !w.houses[p.houseId]?.law;

/** What the richest grown member of a house could put down today: a family pays its own bills before it asks a stranger. */
export function houseMoney(w: World, p: Person): number {
  let best = p.wealth;   // asked on any day of the month, so it goes by the family and not by the roll of the house
  for (const m of closeKin(w, p)) if (m.wealth > best && m.houseId === p.houseId && m.hood === p.hood && age(w, m) >= GROWN && free(w, m)) best = m.wealth;
  return best;
}

export interface Friend { p: Person; s: Seat; self: boolean }
/** The official of these kinds who would take this man's call, by name: himself, somebody who owes him or likes him, or, for a
 *  man with a rank, one his outfit has a hold on. The captain does not come to the telephone for an associate. */
export function friendIn(w: World, h: Person, kinds: SeatKind[], hood?: number): Friend | undefined {
  let best: Friend | undefined, bf = 0.29;
  for (const s of seatsOf(w)) {
    if (!kinds.includes(s.kind) || s.holder === undefined || !seatOpen(w, s)) continue;
    if (hood !== undefined && s.hoods.length && !s.hoods.includes(hood)) continue;
    const p = holderOf(w, s);
    if (!p) continue;
    if (p.id === h.id) return { p, s, self: true };
    if (isInside(w, p)) continue;
    let f = 0;
    if (h.outfitId !== null && h.rank !== 'none' && h.rank !== 'associate') f = HOLD_FACTOR[holdOf(w, s, h.outfitId)];
    if (f < 0.5 && f >= 0 && (feel(w, p.id, h.id).affection >= 30 || owedBy(w, h.houseId, p.houseId).some((x) => x.creditor === h.id))) f = 0.5;
    if (f > bf) { bf = f; best = { p, s, self: false }; }
  }
  return best;
}
/** Would there be a friend if he had the rank to ring him? The reason an associate reads. */
export function overHisHead(w: World, h: Person, kinds: SeatKind[], hood?: number): boolean {
  if (h.outfitId === null || h.rank !== 'associate') return false;
  return seatsOf(w).some((s) => kinds.includes(s.kind) && s.holder !== undefined && seatOpen(w, s) && (hood === undefined || !s.hoods.length || s.hoods.includes(hood)) && HOLD_FACTOR[holdOf(w, s, h.outfitId)] >= 0.3);
}
/** How an official is spoken of: "Captain Brody", "Father Lisi", "Judge Hale", or his whole name. */
export function titled(f: { p: Person; s?: Seat }): string {
  const k = f.s?.kind, p = f.p;
  if (k === 'captain' || p.role === 'captain') return `Captain ${p.last}`;
  if (k === 'judge' || p.role === 'judge') return `Judge ${p.last}`;
  if (k === 'priest' || p.role === 'priest') return `Father ${p.last}`;
  if (k === 'bishop' || p.role === 'bishop') return `Bishop ${p.last}`;
  if (k === 'warden') return `Warden ${p.last}`;
  return nm(p);
}

/** The same the second time he is mentioned: "Father Lisi" still, but Peter, not Peter Vitale. */
export const brief = (p: Person): string => { const t = titled({ p }); return t === nm(p) ? p.first : t; };

/** A place where this man could put somebody to work on Monday: his own shop, the place he runs, or one of his outfit's nearby. */
export function placeOf(w: World, h: Person, near: number): Venue | undefined {
  const open = (v: Venue) => !(v.closedUntil && v.closedUntil > w.day);
  const own = w.venues.find((v) => v.proprietor === h.id && open(v)) ?? w.venues.find((v) => v.manager === h.id && open(v));
  if (own) return own;
  if (h.outfitId === null || h.rank === 'none' || h.rank === 'associate') return undefined;
  const ours = w.venues.filter((v) => v.owner === h.outfitId && open(v) && v.kind !== 'social_club' && v.kind !== 'track');
  return ours.find((v) => v.hood === near) ?? ours.find((v) => v.hood === h.hood);
}
/** The trade a man learns at a place. */
export const tradeAt = (v: Venue): string => (v.kind === 'bakery' ? 'baker' : v.kind === 'pier' || v.kind === 'warehouse' || v.kind === 'yard' || v.kind === 'union_hall' ? 'dockworker' : 'clerk');

/** The outfit that holds a neighbourhood, if one does. */
export const turfOf = (w: World, hood: number) => Object.values(w.outfits).find((o) => !o.dissolved && o.turf.includes(hood));

/** The man who lends money on that street: somebody real, out of the outfit that holds it. */
export function lenderOn(w: World, hood: number, salt: number, not: Person): Person | undefined {
  const o = turfOf(w, hood);
  if (!o) return undefined;
  const pool = members(w, o).filter((m) => free(w, m) && m.id !== w.player.charId && m.houseId !== not.houseId && m.id !== not.id && m.sex === 'm' && age(w, m) >= 24 && (m.rank === 'soldier' || m.rank === 'associate' || m.rank === 'capo'));
  const near = pool.filter((m) => m.hood === hood);
  const list = near.length ? near : pool;
  return list.length ? pick(list, salt) : undefined;
}

const LETS = new Set(['shopkeeper', 'clerk', 'baker', 'retired', 'lawyer', 'homemaker', 'dockworker', 'laborer', 'factory', 'teamster', 'mechanic', 'carpenter', 'bricklayer', 'driver', 'grocer', 'butcher', 'tailor', 'barber', 'cook']);
/** Who owns the building. Each neighbourhood has one landlord worth cursing, and it is a real person with a door of his own. */
export function landlordOf(w: World, hood: number): Person | undefined {
  const ls = (w.landlords ??= {});
  const old = P(w, ls[hood]);
  if (old && isAlive(old) && old.hood === hood && old.outfitId === null) return old;
  let best: Person | undefined, bs = -1;
  const keepers = new Set(w.venues.map((v) => v.proprietor));
  for (const id of ensureIndex(w).alive) {
    const p = w.people[id];
    if (p.hood !== hood || !civilian(w, p) || p.houseId === w.player.houseId || !LETS.has(p.role) || keepers.has(id)) continue;
    const a = age(w, p);
    if (a < 40 || a > 72) continue;
    const s = p.wealth + (p.sex === 'm' ? 60 : 0) + (has(p, 'greedy') ? 120 : 0) + (id % 37);
    if (s > bs) { bs = s; best = p; }
  }
  if (!best) return undefined;
  ls[hood] = best.id;
  best.role = 'landlord';
  best.wealth = Math.max(best.wealth, 900);
  return best;
}

/** The family goes where the rent is lower: everybody who lives with him, and what fits on a cart. Returns where. */
export function moveOut(w: World, p: Person): string | undefined {
  const here = w.hoods[p.hood];
  if (!here) return undefined;
  const far = (h: { x: number; y: number }) => (h.x - here.x) ** 2 + (h.y - here.y) ** 2;
  const poorer = w.hoods.filter((h) => h.id !== here.id && h.wealth <= here.wealth);
  const kin = poorer.filter((h) => h.heritage.includes(p.heritage));
  const to = (kin.length ? kin : poorer).sort((a, b) => far(a) - far(b))[0];
  if (!to) return undefined;
  for (const m of houseMembers(w, p.houseId)) if (m.hood === here.id && m.outfitId === null) m.hood = to.id;
  const h = w.houses[p.houseId];
  if (h && h.seat === here.id) h.seat = to.id;
  return to.name;
}

/** A chance, from a skill: 10 is an ordinary man. */
export const oddsOf = (p: Person, k: SkillKey, base: number, per = 0.035) => Math.max(0.08, Math.min(0.95, base + (skill(p, k) - 10) * per));
