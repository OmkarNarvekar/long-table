// What the top of the ladder and the bottom of it share: the state, how a line gets its names, and a job against one family in particular.
import { liveDef, makeJob } from '../../jobs';
import { JOBS } from '../../data/jobs';
import { nm } from '../../text';
import type { Job } from '../../types';
import { hurt } from '../chairs/kit';
import { CROOKS_OF } from '../data/whose';
import { about, work } from '../heard';
import type { HighV2 } from '../types';
import { boss, cap, me, mine, orgOf, v2, venuesOf, type Ctx, type Outfit, type Person, type World } from '../kit';

export const high = (w: World): HighV2 => (v2(w).high ??= { sent: {}, ladders: [], kept: 0, broke: 0, own: [], said: {}, falls: [], seen: [], log: [] });
export const jotHigh = (w: World, t: string) => { const l = high(w).log; l.push({ d: w.day, t }); if (l.length > 24) l.shift(); };

export interface Names { n?: Person; m?: Person; x?: string; h?: string; v?: string; j?: string; k?: string; a?: string; y?: string }
/** A line with its names in it. Every he and his is {n}'s, and a sentence begins with a capital. */
export function say(s: string, x: Names): string {
  const t = (x.n ? about(x.n, s) : s).replace(/\{n\}/g, x.n ? nm(x.n) : 'somebody').replace(/\{m\}/g, x.m ? nm(x.m) : 'somebody').replace(/\{([xhvjkay])\}/g, (_m, k: 'x') => x[k] ?? '');
  return cap(t).replace(/(^(?=["“])|[.?!]["”]? |\n)(["“]?)([a-z])/g, (_m, a: string, q: string, d: string) => a + q + d.toUpperCase());
}
/** The same words about a woman. */
export const flip = (p: Person | undefined, s: string) => (p?.sex === 'f' ? s.replace(/\bhim\b/g, 'her').replace(/\bHe\b/g, 'She').replace(/\bhe\b/g, 'she').replace(/\bhis\b/g, 'her').replace(/\bHis\b/g, 'Her').replace(/\bA man\b/g, 'A woman') : s);
export const flipActs = <A extends { label: string; hint?: string; tip?: string; block?: string }>(p: Person | undefined, list: A[]): A[] => (p?.sex === 'f' ? list.map((a) => ({ ...a, label: flip(p, a.label), hint: a.hint && flip(p, a.hint), tip: a.tip && flip(p, a.tip), block: a.block && flip(p, a.block) })) : list);
/** His people, if he has a rank in a family with a table: the ones who answer to him. */
export const under = (w: World, o: Outfit | undefined): boolean => !!o && o.boss !== w.player.charId && orgOf(w, o).tier <= 2;
export const isCaptain = (w: World) => { const o = mine(w), p = me(w); return under(w, o) && (p.rank === 'capo' || p.rank === 'underboss'); };

/** Work that takes something from that family. It goes on his list like any other, with the name of whoever thought of it. */
export function jobAgainst(c: Ctx, x: Outfit, by?: number): Job | undefined {
  const { w, rng } = c, p = me(w), o = mine(w), theirs = venuesOf(w, x); if (!theirs.length && !x.turf.length) return undefined;
  const defs = JOBS.filter((d) => !d.war && (d.victim === 'rival' || CROOKS_OF.has(d.key)) && liveDef(w, d, o)), def = rng.pick(defs); if (!def) return undefined;
  const v = rng.pick(theirs), hood = v?.hood ?? rng.pick(x.turf), j = makeJob(c, def, p, hood, 'crew', by); // makeJob looks for any rival's place, and this has to be theirs
  if (v && (def.victim === 'rival' || (j.venue !== undefined && w.venues.find((q) => q.id === j.venue)?.owner !== x.id))) { j.venue = v.id; j.hood = v.hood; }
  j.expires = Math.max(j.expires, w.day + 70);
  const f = work(w).faces[j.id]; if (f) { f.whose = 'crooks'; f.loser = boss(w, x)?.id; f.firm = x.name; if (by !== undefined) { f.by = by; f.want = undefined; } }
  return j;
}
/** The family that this job takes from, if it does. */
export const hitOf = (w: World, job: Job): Outfit | undefined => { const f = work(w).faces[job.id]; return f?.whose === 'crooks' ? Object.values(w.outfits).find((q) => !q.dissolved && q.boss === f.loser) : undefined; };
export { hurt };
