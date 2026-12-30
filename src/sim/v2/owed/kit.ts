// Money between people. The page, the letters and the months all go through here.
import { Live, type LiveDef } from '../../cards/live';
import type { Stage } from '../../cards/stage';
import type { Cast } from '../../director';
import { He, he, him, His, his } from '../../text';
import { anew, free, isAlive, me, P, v2, type Ctx, type Person, type World } from '../kit';
import type { PurseV2 } from './types';
export const owedNow = (w: World): PurseV2 => (v2(w).purse ??= { lent: [], owes: [], tins: [], had: {}, log: [] });
export const owedOf = (w: World): PurseV2 | undefined => w.v2?.purse;
export const jot = (w: World, t: string) => { const o = owedNow(w); o.log.push({ d: w.day, t }); if (o.log.length > 30) o.log.shift(); };
export class AboutMoney<M> extends Live<M> {
  /** `way`: which of the ways of telling it this is. It's settled when the letter is brought, so that the title goes with the words, and kept in it as `f`. */
  constructor(id: string, def: LiveDef<M>, private readonly find: (s: Stage) => M | undefined, private readonly way?: (c: Ctx, x: Cast) => number) { super(id, { waits: null, stamp: 'MONEY', art: 'table', ...def }); }
  ready(c: Ctx, given: Cast): Cast { return super.ready(c, this.way && given.f === undefined ? { ...given, f: this.way(c, given) } : given); }
  protected matter(s: Stage) { return this.find(s); }
}
/** One of these that he hasn't had lately, of the ones that are so today: where it is in the list. */
export const pick = <T extends { t: string }>(c: Ctx, key: string, list: readonly T[], so: (x: T) => boolean = () => true): number => { const t = anew(c, key, list.filter(so).map((x) => x.t)); return list.findIndex((x) => x.t === t); };
/** Somebody that he could be dealing with: alive, about, and not already in the book. */
export const inBook = (w: World): Set<number> => { const o = owedOf(w); return new Set([me(w).id, ...(o?.lent ?? []).map((x) => x.id), ...(o?.owes ?? []).map((x) => x.id), ...(o?.tins ?? []).flatMap((x) => [x.id, x.to])]); };
export const about = (c: Ctx, ok: (p: Person) => boolean): Person | undefined => { const { w, rng } = c, not = inBook(w), l = Object.values(w.people).filter((p) => isAlive(p) && free(w, p) && !not.has(p.id) && ok(p)); return l.length ? rng.pick(l) : undefined; };
export const person = (w: World, id: number | undefined) => { const p = P(w, id); return isAlive(p) ? p : undefined; };
const FORMS: Record<string, (p: Person) => string> = { He, he, him, His, his, self: (p) => (p.sex === 'm' ? 'himself' : 'herself'), first: (p) => p.first };
/** Fills in a line from data/: {p} is whoever has come, and {He} and {his} are theirs; {mate}, {to} and {to.he} are the others that it's about; the rest are words. */
export const fill = (t: string, p: Person, words: Record<string, string> = {}, who: Record<string, Person | undefined> = {}) => t.replace(/\[(\w+)\?([^|\]]*)\|([^\]]*)\]/g, (_m, k: string, yes: string, no: string) => (who[k] ? yes : no))
  .replace(/\{(\w+)(?:\.(\w+))?\}/g, (m, k: string, f?: string) => { const q = k === 'p' ? p : who[k]; return words[k] ?? (FORMS[k] ? FORMS[k](p) : !q ? m : f ? FORMS[f](q) : k === 'mate' ? (q.sex === 'm' ? 'husband' : 'wife') : `${q.first} ${q.last}`); });
