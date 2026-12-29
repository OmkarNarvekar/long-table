// The small things every part of the corner uses: the state, money of the day, what the street remembers.
import { anew } from '../again';
import { yearOf } from '../calendar';
import { infl } from '../kit';
import { realKin } from '../realkin';
import { moveSentiment } from '../street';
import { ownWords } from '../text';
import type { Outfit, Person, Venue, World } from '../types';
import { chron, isAlive, isInside, P, skill, type Ctx } from '../world';
import type { Axis, Corner } from './types';

export const me = (w: World): Person => w.people[w.player.charId];
export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
export const low = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
export const lim = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));
export const $ = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`;
/** Dollars of 1920 in today's money, to the nearest ten. */
export const era = (w: World, n: number) => Math.max(10, Math.round((n * infl(w)) / 10) * 10);
export const monthNo = (w: World) => Math.floor(w.day / 30.44);
export const pct = (n: number) => `${Math.round(n * 100)} in 100`;
export const myOutfit = (w: World): Outfit | undefined => { const p = me(w); return p && p.outfitId !== null ? w.outfits[p.outfitId] : undefined; };
/** The one the player hands his envelope to: his capo, or the boss. Nobody, if he sits in the chair himself. */
export const oldMan = (w: World): Person | undefined => { const p = me(w), o = myOutfit(w); if (!o || o.boss === p.id) return undefined; const k = p.rank === 'associate' || p.rank === 'soldier' ? P(w, p.capo) : undefined; return isAlive(k) && k.id !== p.id ? k : isAlive(P(w, o.boss)) ? P(w, o.boss) : undefined; };
/** Set for as long as somebody else is sitting in his chair, so that the corner goes on although he can't be there. */
export const standIn: { id?: number } = {};
export const busy = (w: World): string | undefined => { if (standIn.id !== undefined) return undefined; const p = me(w); return !p || !isAlive(p) ? 'Not possible.' : isInside(w, p) ? 'You are locked up. It will wait.' : p.away && p.away.until > w.day ? 'You are away. It will wait.' : undefined; };

/** The player's corner, made the first time anybody asks for it. */
export function cornerOf(w: World): Corner {
  const p = me(w);
  return (w.player.corner ??= {
    char: p.id, since: w.day, hood: p.hood, axis: {}, waiting: [], seats: SEATS, month: monthNo(w), seeds: [], recent: [], near: [],
    env: { give: 'all', due: 0, gave: 0, stash: 0, sus: 0, expect: 0, credit: 0 }, angles: [], partners: [], raids: [], lost: [], foes: [], won: {},
    rooms: {}, regs: [], bleed: {}, owner: {}, tale: {}, firsts: {}, story: [], look: [], used: {},
  });
}
/** How many people he has time for in an evening. */
export const SEATS = 3;

/** Something he did says something about him. */
export function deed(w: World, a: Partial<Record<Axis, number>>) { const x = cornerOf(w).axis; for (const k of Object.keys(a) as Axis[]) x[k] = lim((x[k] ?? 0) + a[k]!, 0, 100); }
/** What the player's neighbourhood thinks of him. */
export const street = (w: World, respect: number, fear = 0) => moveSentiment(w, cornerOf(w).hood, me(w).outfitId, respect, fear);
export function earn(w: World, n: number, line: string) { const v = Math.round(n); me(w).wealth += v; (w.ledger ??= []).push({ day: w.day, line, amount: v }); }
export const spend = (w: World, n: number, line: string) => earn(w, -n, line);
/** His secret money first, and his pocket for the rest. For what the old man would forbid. */
export function spendQuiet(w: World, n: number, line: string) { const e = cornerOf(w).env, s = Math.min(e.stash, n); e.stash -= s; if (n > s) spend(w, n - s, line); }
export const purse = (w: World) => cornerOf(w).env.stash + Math.max(0, me(w).wealth);

/** The table's words, about people that he has, and in the words of his own outfit: what `raise` does for a letter. */
export const own = (w: World, t: string) => ownWords(w, realKin(w, t));
export function say(w: World, t0: string, ...people: (Person | undefined)[]) { const t = own(w, t0); if (t) chron(w, { kind: 'action', text: t, people: [me(w).id, ...people.filter((x): x is Person => !!x).map((x) => x.id)], houses: [me(w).houseId], weight: 1, public: false }); return t; }
/** A line in the story of the street, and one in the story of a place. */
export function mark(w: World, t: string) { const s = cornerOf(w).story; s.push({ d: w.day, t: own(w, t) }); if (s.length > 60) s.splice(6, 1); }
export function tale(w: World, v: Venue, t: string) { const s = (cornerOf(w).tale[v.id] ??= []); s.push({ d: w.day, t: own(w, t) }); if (s.length > 24) s.splice(2, 1); }
/** The first time something happens to him. */
export function once(w: World, k: string, t: string): boolean { const f = cornerOf(w).firsts; if (f[k] !== undefined) return false; f[k] = w.day; mark(w, t); return true; }
export const rested = (w: World, k: string) => (cornerOf(w).used[k] ?? 0) <= w.day;
export const rest = (w: World, k: string, days: number) => { cornerOf(w).used[k] = w.day + days; };
/** One of a list, and not the one that came up last time. */
export function fresh<T>(c: Ctx, k: string, list: readonly T[]): T {
  return anew(c, `cn:${k}`, list);
}
export const odds = (w: World, k: 'nerve' | 'presence' | 'cunning' | 'acumen' | 'discretion', base = 0.25, per = 0.035) => lim(base + skill(me(w), k) * per, 0.08, 0.92);
export const yr = (w: World) => yearOf(w.day);
