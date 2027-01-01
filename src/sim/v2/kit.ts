// What every part of v2 shares: the state, the outfits by size, money, and the one way that anything the player can press is
// declared (`acts`), shown (`offer`) and done (`perform`). A part never checks hours or prices itself.
import { director } from '../director';
import { oddsWord } from './oddsword';
import { anew } from '../again';
import { yearOf } from '../calendar';
import { allOutfits } from '../family';
import { infl } from '../kit';
import type { Rng } from '../rng';
import { members } from '../outfits';
import { raise } from '../events';
import type { Decision, Investigation, Job, Outfit, Person, World } from '../types';
import { chron, has, isAlive, isInside, isAway, loyalty, nid, P, skill, spendHours, type Ctx } from '../world';
import { venuesOf } from '../street';
import type { NewGameOpts } from '../gen';
import type { CallCount } from '../viewtypes';
import { KINDS, kindFor } from './data/kinds';
import { TIERS } from './data/tiers';
import type { Office, Org, Tier, V2 } from './types';

export { anew, chron, has, isAlive, isInside, loyalty, members, nid, P, raise, skill, venuesOf, yearOf };
export type { Ctx, Outfit, Person, World };

export const v2 = (w: World): V2 => w.v2!;
export const me = (w: World): Person => w.people[w.player.charId];
export const mine = (w: World): Outfit | undefined => { const p = me(w); const o = p && p.outfitId !== null ? w.outfits[p.outfitId] : undefined; return o && !o.dissolved ? o : undefined; };
export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
export const lim = (n: number, a = 0, b = 100) => Math.max(a, Math.min(b, n));
export const $ = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`;
/** Of the ones who came over with him, the ones who were born to the same mother: whoever has married one of them wasn't. */
export const bornTo = (kin: Person[]): Person[] => kin.filter((q) => !kin.some((x) => x.id === q.spouse && x.id < q.id));
/** Dollars of 1920 in the money of the day, to the nearest five. */
export const era = (w: World, n: number) => Math.max(5, Math.round((n * infl(w)) / 5) * 5);
export const free = (w: World, p: Person | undefined): p is Person => isAlive(p) && !isInside(w, p) && !isAway(w, p);
export const boss = (w: World, o: Outfit | undefined) => P(w, o?.boss);
export const leads = (w: World, o: Outfit | undefined) => !!o && o.boss === w.player.charId;
export const isMine = (w: World, o: Outfit | undefined) => !!o && me(w)?.outfitId === o.id;
export const orgs = (w: World, ...tiers: Tier[]) => allOutfits(w).filter((o) => !tiers.length || tiers.includes(orgOf(w, o).tier));
/** Everybody in the player's hands is spared from what the machine decides for other outfits, unless he has handed the game over. */
export const hands = (w: World, o: Outfit | undefined) => leads(w, o) && !w.player.auto;
export const list = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);
export const monthsSince = (w: World, d: number) => (w.day - d) / 30.44;

/** What v2 keeps about an outfit. One the base game has made on its own (a split, a famous new crew) is measured on sight. */
export function orgOf(w: World, o: Outfit): Org {
  const had = v2(w).orgs[o.id];
  if (had) return had;
  const tier = sizeOf(w, o); if (tier >= 3) o.small = true;
  return (v2(w).orgs[o.id] = { ...makeOrg(w, o, tier), fresh: true });
}
/** The corner gangs and the street outfits have no capos: what "your capo" is there. A gang's own leader has only his friends. */
export function above(w: World): string | undefined {
  const o = mine(w);
  if (!o) return 'whoever has work to give';
  const { tier } = orgOf(w, o);
  return tier < 3 ? undefined : leads(w, o) ? 'a friend who hears of things' : tier === 3 ? 'the boss' : 'the one who leads you';
}
/** What size it is taken for on sight: who walked out with him, and what they brought. */
export const sizeOf = (w: World, o: Outfit): Tier => { const n = members(w, o).length, p = venuesOf(w, o).length; return o.small ? (n >= 6 && p ? 3 : 4) : n >= 26 && p >= 7 ? 1 : n >= 9 || p >= 4 ? 2 : n >= 5 ? 3 : 4; };
export function makeOrg(w: World, o: Outfit, tier: Tier): Org {
  const kind = kindOf(w, o, tier);
  return { id: o.id, tier, kind, lean: KINDS[kind].lean, presence: [0, 85, 52, 28, 7][tier], word: 45, noise: { jobs: 0, rackets: tier === 1 ? 30 : tier === 2 ? 16 : 4 }, hood: o.turf[0] ?? boss(w, o)?.hood ?? 0, policy: KINDS[kind].policy, code: KINDS[kind].code, hot: 0 };
}
const kindOf = (w: World, o: Outfit, tier: Tier): Org['kind'] => kindFor(o, tier, yearOf(w.day));

export const cred = (g: Org) => Math.round(g.presence * 0.55 + g.word * 0.45 * Math.min(1, g.presence / 30));
/** A name spreads quickly at first. How far it can go depends on how big they are. */
export function known(w: World, o: Outfit | undefined, presence: number, word = 0) { if (!o) return; const g = orgOf(w, o), top = TIERS[g.tier].fame, slow = (n: number, at: number, max: number) => (n > 0 ? n * Math.max(0.06, 1 - at / max) : n); g.presence = lim(g.presence + slow(presence, g.presence, top)); g.word = lim(g.word + slow(word, g.word, 105)); }
export function lean(w: World, o: Outfit | undefined, n: number) { if (o) { const g = orgOf(w, o); g.lean = lim(g.lean + n, 5, 95); } }
/** What the law has heard of them: jobs and rackets are two different files. */
export function noise(w: World, o: Outfit | undefined, k: 'jobs' | 'rackets', n: number) { if (o) { const g = orgOf(w, o); g.noise[k] = lim(g.noise[k] + n); } }

export const officeOf = (w: World, o: Outfit): Office => (v2(w).offices[o.id] ??= { up: {}, book: 2, schemes: [], matters: [], counts: {} });

export function pay(w: World, n: number, line: string) { const v = Math.round(n), p = me(w); p.wealth += v; (w.ledger ??= []).push({ day: w.day, line, amount: v }); }
export function note(w: World, text: string, people: (Person | undefined)[] = [], weight = 2, pub = true, head?: string, kind = 'outfit') {
  const ps = people.filter((p): p is Person => !!p);
  return chron(w, { kind, head, text, people: ps.map((p) => p.id), houses: [...new Set(ps.map((p) => p.houseId))], weight, public: pub });
}
/** A plain letter: something the player needs to hear, with nothing to decide. */
export const tell = (c: Ctx, title: string, text: string) => { if (!c.w.player.auto) raise(c, 'v2_note', { title, text }); };
/** Has a kind of news had its rest since it last came by letter? What isn't told is still on its page, and in the paper. */
/** The same as `anew`, for lines that have the names in them already: it goes by which of them it is, since the words are never quite the same twice. */
export const another = (c: Ctx, key: string, lines: readonly string[]): string => lines[anew(c, key, lines.map((_x, i) => i))];
export const rested = (w: World, kind: string, days: number) => w.day - (v2(w).rests?.[kind] ?? -9999) >= days;
export const rest = (w: World, kind: string) => { const r = (v2(w).rests ??= {}); r[kind] = w.day; const ks = Object.keys(r); if (ks.length > 90) for (const k of ks) if (w.day - r[k] > 1600) delete r[k]; };
/** Two big things never open in the same week. Smaller news does not ask. */
export function big(w: World, days = 9): boolean { const v = v2(w); if (!director.clear(w) || (v.big ?? 0) > w.day) return false; v.big = w.day + days; return true; }
/** The first time the player meets a system, somebody in the story explains it, once. */
export function teach(c: Ctx, key: string, title: string, text: string) { const t = v2(c.w).taught; if (t[key] !== undefined || t.all !== undefined || c.w.player.auto) return; t[key] = c.w.day; raise(c, 'v2_teach', { key, title, text }); }

/** How well a man listens to another when he is out of his sight: he respects him, or is afraid of him, or both. */
export function heeds(w: World, who: Person, leader: Person): number {
  const r = loyalty(w, who.id, leader.id), f = w.rels[`${who.id}>${leader.id}`]?.f;
  return lim(38 + r * 0.45 + (f?.respect ?? 0) * 0.25 + Math.max(0, f?.fear ?? 0) * 0.35 + skill(leader, 'presence') * 1.4 - (has(who, 'arbitrary') ? 10 : 0) - (has(who, 'proud') ? 6 : 0), 3, 98);
}

// ------------------------------------------------------------------ what the player can press

export interface Z { c: Ctx; w: World; rng: Rng; me: Person; o?: Outfit; v: V2 }
export const zOf = (c: Ctx): Z => ({ c, w: c.w, rng: c.rng, me: me(c.w), o: mine(c.w), v: v2(c.w) });

export interface Sub { key: string; label: string; hint?: string; /** What this one costs, when the choices differ: the act's own price is then the cheapest. */ price?: number }
/** One thing to press, as the page shows it. */
export interface Act { key: string; label: string; hint: string; hours: number; price?: number; odds?: string; block?: string; hard?: boolean; subs?: Sub[]; tip?: string }
type By<T> = T | ((z: Z, t: number) => T);
export interface ActDef {
  label: By<string>; hint: By<string>; hours?: number; price?: By<number>; hard?: boolean; tip?: string;
  odds?: (z: Z, t: number) => number;
  /** Why not, if not. Money, hours and being locked up are looked at first. */
  can?: (z: Z, t: number, arg?: string) => string | undefined;
  subs?: (z: Z, t: number) => Sub[];
  /** Can be done from a cell or a sickbed. */
  anywhere?: boolean;
  run: (z: Z, t: number, arg: string) => string;
}
const ACTS = new Map<string, ActDef>();
export function acts(prefix: string, defs: Record<string, ActDef>) { for (const [k, d] of Object.entries(defs)) ACTS.set(`${prefix}.${k}`, d); }
const by = <T,>(x: By<T>, z: Z, t: number): T => (typeof x === 'function' ? (x as (z: Z, t: number) => T)(z, t) : x);

export { oddsWord } from './oddsword';
export function offer(z: Z, key: string, t = 0): Act {
  const d = ACTS.get(key);
  if (!d) throw new Error(`no such act: ${key}`);
  const why = d.can?.(z, t); if (why === '') return { key: `${key}:${t}`, label: '', hint: '', hours: 0, block: '' };
  const hours = d.hours ?? 0, subs = why ? undefined : d.subs?.(z, t), priced = subs?.filter((x) => x.price !== undefined).map((x) => x.price!), price = priced?.length ? Math.min(...priced) : d.price ? by(d.price, z, t) : undefined;
  const block = !d.anywhere && !free(z.w, z.me) ? 'Not from where you are.' : why ?? (subs && !subs.length ? 'There is nobody and nothing for it now.' : undefined) ?? ((z.w.player.ap ?? 0) < hours ? `Not enough hours left today (${hours} needed).` : undefined) ?? (price && z.me.wealth < price ? `You haven't got ${$(price)}.` : undefined);
  return { key: `${key}:${t}`, label: by(d.label, z, t), hint: by(d.hint, z, t), hours, price, odds: d.odds && !why ? oddsWord(d.odds(z, t)) : undefined, block, hard: d.hard, subs, tip: d.tip };
}
/** Several at once, leaving out what makes no sense here at all (a `can` that answers with an empty string). */
export const offers = (z: Z, t: number, ...keys: string[]): Act[] => keys.map((k) => offer(z, k, t)).filter((a) => a.block !== '');
export function perform(c: Ctx, id: string, arg = ''): string {
  const [key, n] = id.split(':'), t = Number(n) || 0, z = zOf(c), d = ACTS.get(key);
  if (!d) return 'Not possible.';
  const a = offer(z, key, t);
  if (a.block !== undefined) return a.block || 'Not possible.';
  if (a.subs && !a.subs.some((s) => s.key === arg)) return 'Not possible.';
  const no = d.can?.(z, t, arg);
  if (no !== undefined) return no;
  const cost = a.subs?.find((s) => s.key === arg)?.price ?? a.price;
  if (cost && z.me.wealth < cost) return `You haven't got ${$(cost)}.`;
  if (a.hours) spendHours(c.w, a.hours);
  if (cost) pay(c.w, -cost, a.label.toLowerCase());
  return d.run(z, t, arg);
}

/** One system of v2. The index composes them; nothing else needs to know that a new one exists. */
export interface Part {
  key: string;
  wire?(): void;
  found?(c: Ctx, opts: NewGameOpts): void;
  joined?(c: Ctx, o: Outfit, p: Person): void;
  day?(c: Ctx): void; week?(c: Ctx): void; month?(c: Ctx, m: number): void; quarter?(c: Ctx): void; year?(c: Ctx): void;
  pages?: Record<string, (z: Z, arg?: unknown) => unknown>;
  commands?: Record<string, (c: Ctx, arg: unknown) => unknown>;
  calls?(w: World): Record<string, CallCount | undefined>;
  keep?(w: World): Iterable<number>;
  begin?(c: Ctx, opts: NewGameOpts, year?: number): boolean;
  /** A big case has just been brought against an outfit. */
  charged?(c: Ctx, inv: Investigation): void;
  /** Somebody in office has just done something for the player, on whatever page. `size` is how big a thing, 0 to 100. */
  leaned?(c: Ctx, who: number, size: number, what: string): void;
  /** Work that the player was on is over. What comes back is said in the morning. */
  jobOver?(c: Ctx, job: Job): string[];
  /** A letter is about to be put in front of him, and he has answered one. */
  lettered?(c: Ctx, d: Decision): void;
  lettersAnswered?(c: Ctx, d: Decision, label: string): void;
  /** The clock waits for this. */
  holding?(w: World): boolean;
}
