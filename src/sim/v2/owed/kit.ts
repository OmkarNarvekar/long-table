// Money between people. The page, the letters and the months all go through here.
import { Live, type LiveDef } from '../../cards/live';
import type { Stage } from '../../cards/stage';
import { free, isAlive, me, P, v2, type Ctx, type Person, type World } from '../kit';
import type { PurseV2 } from './types';
export const owedNow = (w: World): PurseV2 => (v2(w).purse ??= { lent: [], owes: [], tins: [], had: {}, log: [] });
export const owedOf = (w: World): PurseV2 | undefined => w.v2?.purse;
export const jot = (w: World, t: string) => { const o = owedNow(w); o.log.push({ d: w.day, t }); if (o.log.length > 30) o.log.shift(); };
export class AboutMoney<M> extends Live<M> { constructor(id: string, def: LiveDef<M>, private readonly find: (s: Stage) => M | undefined) { super(id, { waits: null, stamp: 'MONEY', art: 'table', ...def }); } protected matter(s: Stage) { return this.find(s); } }
/** Somebody that he could be dealing with: alive, about, and not already in the book. */
export const inBook = (w: World): Set<number> => { const o = owedOf(w); return new Set([me(w).id, ...(o?.lent ?? []).map((x) => x.id), ...(o?.owes ?? []).map((x) => x.id), ...(o?.tins ?? []).flatMap((x) => [x.id, x.to])]); };
export const about = (c: Ctx, ok: (p: Person) => boolean): Person | undefined => { const { w, rng } = c, not = inBook(w), l = Object.values(w.people).filter((p) => isAlive(p) && free(w, p) && !not.has(p.id) && ok(p)); return l.length ? rng.pick(l) : undefined; };
export const person = (w: World, id: number | undefined) => { const p = P(w, id); return isAlive(p) ? p : undefined; };
