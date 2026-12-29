// Where the long run is kept.
import { isAlive, me, P, v2, type Person, type World } from '../kit';
import type { FirmV2 } from './types';
export function firm(w: World): FirmV2 { return (v2(w).firm ??= { nine: [], laws: [], promises: [], had: {}, log: [], total: { since: w.day, heads: [w.player.charId], outfits: [], open: 0, other: 0, ends: [] } }); }
export const jot = (w: World, t: string) => { const f = firm(w); f.log.push({ d: w.day, t: t.charAt(0).toUpperCase() + t.slice(1) }); if (f.log.length > 40) f.log.shift(); };
export const since = (w: World, k: string) => w.day - (firm(w).had[k] ?? -99999);
export const mark = (w: World, k: string) => { firm(w).had[k] = w.day; };
export const alive = (w: World, id: unknown): Person | undefined => { const p = P(w, Number(id)); return isAlive(p) ? p : undefined; };
export const named = (w: World) => me(w).last;
