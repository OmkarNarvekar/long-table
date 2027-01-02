// The two figures that everybody carries: what people can see him spending, and how much of it he could explain. Every other rule here is
// about the gap between them. Whatever pays him openly says so in ../openly.ts; this file never asks who that is.
import { rankValue } from '../../outfits';
import { cap, era, isAlive, leads, lim, me, mine, orgOf, P, yearOf, type Person, type World, $ } from '../kit';
import { payOf } from '../openly';
import { BOARD, PLACES, USE } from './data/homes';
import { def, ownOf, place, useOf, wearing } from './state';
import { looksOf } from './wears';
import { THING } from './data/things';
import type { Item } from './types';

export interface Seen { t: string; n: number }

/** What a thing says about whoever has it on. An old one with names in it says more than it did in the shop. */
export const shows = (x: Item) => def(x).show + (def(x).show ? Math.min(5, (x.had.length - 1) * 2) : 0);
export function seenOf(w: World): Seen[] {
  const o = ownOf(w), out: Seen[] = wearing(w).map((x) => ({ t: cap(def(x).n), n: shows(x) }));
  out.push({ t: PLACES[place(w)].label, n: PLACES[place(w)].show }); for (const u of Object.values(o.rooms)) if (USE[u!]?.show) out.push({ t: USE[u!].label, n: USE[u!].show! });
  for (const l of looksOf(o, () => true).done) out.push({ t: l.label, n: 5 });
  out.push({ t: 'What your family eats', n: BOARD[o.board].show }); return out.filter((x) => x.n > 0).sort((p, q) => q.n - p.n);
}
export const show = (w: World) => lim(seenOf(w).reduce((n, x) => n + x.n, 0));
/** What people would expect of somebody in that position. */
const DUE = [8, 13, 22, 36, 44, 46, 56];
export function due(w: World, p: Person): number { const o = p.outfitId === null ? undefined : w.outfits[p.outfitId], t = o && orgOf(w, o).tier; return p.rank === 'boss' && t && t >= 3 ? (t === 4 ? 15 : 27) : DUE[Math.max(0, Math.min(6, rankValue(p.rank)))] ?? 8; }
/** What somebody else shows: his place, whatever he has to spend, and what he's been seen to spend it on. */
export const showOf = (w: World, p: Person) => (p.id === me(w).id ? show(w) : lim(due(w, p) + Math.log10(1 + Math.max(0, p.wealth) / era(w, 400)) * 9 - 6 + (p.traits.includes('spendthrift' as never) ? 10 : 0) + (p.traits.includes('greedy' as never) ? -5 : 0) + Math.min(22, (ownOf(w).theirs?.[p.id] ?? []).reduce((n, x) => n + (THING[x.k]?.show ?? 0), 0) * 0.4)));
/** Whoever he answers to. */
export const over = (w: World) => { const o = mine(w), p = me(w); if (!o || leads(w, o)) return undefined; const q = P(w, p.capo) ?? P(w, o.boss); return isAlive(q) && q.id !== p.id ? q : undefined; };

/** How much noise the unexplained part of it makes, 0 to 100. */
export const loudness = (w: World) => { const o = ownOf(w), g = useOf(w, 'garage') ? 0.85 : 1; return lim(Math.log10(1 + o.loud / era(w, 45)) * 44 * g); };
export const LOUD: [number, string][] = [[75, 'Everybody is asking'], [50, 'Somebody will ask'], [25, 'One or two have wondered'], [0.5, 'You could explain all of it'], [0, 'You haven\'t spent anything they\'d ask about']];
export const SHOW: [number, string][] = [[80, 'Children follow you'], [58, 'People point out the house'], [38, 'People move over for you'], [22, 'You\'re doing well'], [10, 'You get by'], [0, 'Nobody looks twice']];
export const wordAt = (t: [number, string][], n: number) => t.find(([at]) => n >= at)![1];
/** He has spent this where people could see. What he can explain goes first. */
export function spent(w: World, n: number) { const o = ownOf(w), k = Math.min(o.can, n); o.can -= k; o.loud += n - k; }
/** How much of a month's open money can stand for something that was bought. The rest went on soup. */
const KEPT = 0.8;
/** A month: what came in openly pays for what was spent openly, and people forget. */
export function reckon(w: World) {
  const o = ownOf(w), n = payOf(w).reduce((s, x) => s + x.n, 0); o.loud = Math.max(0, o.loud * 0.965 - n * KEPT); if (o.loud < era(w, 5)) o.loud = 0;
  if (!o.loud) o.can = Math.min(Math.max(era(w, 60), n * 30), o.can + n * KEPT);
}
/** Where he stands, in one sentence. */
export function corner(w: World): { key: 'known' | 'loud' | 'quiet' | 'miser' | 'even'; t: string } {
  const s = show(w), d = due(w, me(w)), l = loudness(w), rich = me(w).wealth > era(w, 1500) && s < d;
  if (l >= 45) return { key: 'loud', t: `There's ${$(ownOf(w).loud)} on show that you couldn't account for.` };
  if (rich) return { key: 'miser', t: 'Nobody would think that you had it. You look like last winter.' };
  if (s > d + 12) return { key: 'known', t: 'You live better than your neighbours do, and you can say why.' };
  if (s < d - 10) return { key: 'quiet', t: 'You don\'t look like much. People have begun to wonder if it\'s true.' };
  return { key: 'even', t: 'You look like what you are.' };
}
export { yearOf };
