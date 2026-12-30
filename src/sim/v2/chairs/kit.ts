// What the chairs share: the state, how strong an outfit is and how strong a man thinks it is, who has an understanding with whom, and
// the city's own diary of who did what to whom, and why.
import { outfitHold } from '../../unions';
import { outfitStrength } from '../../family';
import { atWar } from '../../ops';
import { officeName } from '../../seats';
import { He, he, him, his, nm } from '../../text';
import type { Seat } from '../../types';
import { patronOf } from '../affiliates';
import type { CityV2, Pact, PactKind, Reckoning } from '../types';
import { $, boss, cap, hands, has, isAlive, lim, mine, orgOf, orgs, P, v2, type Outfit, type Person, type World } from '../kit';

export const city = (w: World): CityV2 => (v2(w).city ??= { heads: {}, caps: {}, pacts: [], borders: [], beside: [], errands: [], sizes: {}, known: {}, seen: [], wars: w.wars.map((x) => x.id), slow: {}, broke: {}, log: [], carried: 0, lost: 0, next: 0 });
/** The outfits whose bosses reckon: the street outfits and the big ones. */
export const powers = (w: World): Outfit[] => orgs(w, 1, 2).filter((o) => isAlive(boss(w, o)));
export const isPower = (w: World, o: Outfit | undefined): o is Outfit => !!o && !o.dissolved && orgOf(w, o).tier <= 2 && isAlive(boss(w, o));

const cache = new WeakMap<World, { day: number; m: Map<number, number> }>();
/** As it really is. Worked out once a day. */
export function strength(w: World, o: Outfit): number {
  let x = cache.get(w); if (!x || x.day !== w.day) cache.set(w, (x = { day: w.day, m: new Map() }));
  let n = x.m.get(o.id); if (n === undefined) x.m.set(o.id, (n = Math.max(1, outfitStrength(w, o)))); return n;
}
export const headOf = (w: World, o: Outfit): Reckoning | undefined => { const r = o.boss !== undefined ? city(w).heads[o.boss] : undefined; return r && r.of === o.id ? r : undefined; };
/** As he sees it: his nature, and what he has been told. */
export function seems(w: World, o: Outfit, other: Outfit): number {
  const b = boss(w, o), t = headOf(w, o)?.told[other.id]; let x = strength(w, other); if (!b) return x;
  if (o !== other) x *= (has(b, 'coward') || has(b, 'paranoid') ? 1.2 : 1) * (has(b, 'proud') ? 0.88 : 1) * (t && t.until > w.day ? t.x : 1); else if (has(b, 'proud')) x *= 1.15;
  return x;
}
export const near = (w: World, a: Outfit, b: Outfit): boolean => a.turf.some((h) => b.turf.includes(h) || b.turf.some((k) => w.hoods[k].borough === w.hoods[h].borough));
export const grudge = (a: Outfit, b: Outfit) => a.grudges?.[b.id] ?? 0;
export const hurt = (a: Outfit, b: Outfit, n: number) => { (a.grudges ??= {})[b.id] = Math.max(0, grudge(a, b) + n); };

export const livePacts = (w: World) => (v2(w).city?.pacts ?? []).filter((p) => !p.over);
export const between = (w: World, a: number, b: number, k?: PactKind): Pact | undefined => livePacts(w).find((p) => ((p.a === a && p.b === b) || (p.a === b && p.b === a)) && (!k || p.k === k));
export const pactsOf = (w: World, o: number) => livePacts(w).filter((p) => p.a === o || p.b === o);
export const otherIn = (w: World, p: Pact, o: number): Outfit => w.outfits[p.a === o ? p.b : p.a];
/** Who has said that they would stand with him against that one. */
export const standing = (w: World, o: number, against: number): Outfit[] => pactsOf(w, o).filter((p) => p.k === 'stand' && p.against === against).map((p) => otherIn(w, p, o)).filter((q) => q && !q.dissolved);
export const breaks = (w: World, o: Outfit) => (v2(w).city?.broke[o.id] ?? []).filter((d) => w.day - d < 3650).length;
export const sellable = (w: World, o: Outfit) => !hands(w, o);
export const kinOrPatron = (w: World, a: Outfit, b: Outfit) => patronOf(w, a)?.id === b.id || patronOf(w, b)?.id === a.id || outfitHold(w, a.id, b.id) > 0.45;
export const atPeace = (w: World, a: Outfit, b: Outfit) => a !== b && !atWar(w, a.id, b.id);

/** `why` is for later, when somebody finds out. `open`: everybody saw it. */
export function jot(w: World, o: Outfit, t: string, why: string, open = false, who = o.boss) { const l = city(w).log; l.push({ d: w.day, o: o.id, who, t: cap(t).replace(/\.$/, ''), why: cap(P(w, who)?.sex === 'f' ? put(w, why, {}, P(w, who)) : why), open }); if (l.length > 160) l.splice(0, l.length - 160); }

export const officeOf = (s: Seat) => `the ${officeName(s.title).replace(/^the /i, '')}`;
export interface Fill { x?: Outfit; a?: Outfit; b?: Outfit; o?: Outfit; n?: Person; m?: Person; c?: Person; p?: string; h?: number; s?: string; w?: string; v?: string; sum?: number; pct?: string }
/** Puts the names in. Pronouns that the text writes as "he" belong to `man`, and are turned for a woman. */
export function put(w: World, s: string, f: Fill, man?: Person): string {
  const turned = man && man.sex === 'f' ? s.replace(/\bHe\b/g, He(man)).replace(/\bhe\b/g, he(man)).replace(/\bHis\b/g, cap(his(man))).replace(/\bhis\b/g, his(man)).replace(/\bhimself\b/g, 'herself').replace(/\bhim\b/g, him(man)) : s;
  const t = turned.replace(/\{(x|a|b|o)\}/g, (_m, k: 'x' | 'a' | 'b' | 'o') => f[k]?.name ?? 'somebody').replace(/\{(n|m|c)\}/g, (_m, k: 'n' | 'm' | 'c') => (f[k] ? nm(f[k]!) : 'somebody'))
    .replace(/\{h\}/g, f.h !== undefined ? w.hoods[f.h].name : 'the river').replace(/\{s\}/g, f.s ?? 'a chair').replace(/\{w\}/g, f.w ?? 'something').replace(/\{v\}/g, f.v ?? 'a place').replace(/\{p\}/g, f.p ?? '').replace(/\{sum\}/g, $(f.sum ?? 0)).replace(/\{pct\}/g, f.pct ?? 'a lot');
  return cap(t).replace(/([.?!]["”]? )([a-z])/g, (_m, a: string, d: string) => a + d.toUpperCase());
}
export const what = (w: World, p: { hood?: number; seat?: number }) => { const s = p.seat !== undefined ? w.seats?.find((x) => x.id === p.seat) : undefined; return s ? officeOf(s) : p.hood !== undefined ? w.hoods[p.hood].name : 'a pier'; };
export const mineIn = (w: World, p: Pact) => { const o = mine(w); return !!o && (p.a === o.id || p.b === o.id); };
export const isBossOf = (w: World, id: number): Outfit | undefined => { const p = P(w, id), o = p && p.outfitId !== null ? w.outfits[p.outfitId] : undefined; return o && o.boss === id && isPower(w, o) ? o : undefined; };
export const chance = (n: number) => lim(n, 0.03, 0.94);
/** How the last one that he was given by this man went. It's remembered for as long as anybody would. */
export function went(w: World, from: number, how: NonNullable<CityV2['runs']>[number]['how']) { const r = (city(w).runs ??= {}); r[from] = { d: w.day, how }; for (const k of Object.keys(r)) if (w.day - r[Number(k)].d > 3650) delete r[Number(k)]; }
