// Where an honest life is kept, and the small things that everything in it does.
import { nid, isAlive, lim, me, P, v2, type World } from '../kit';
import type { HonestV2, ShopV2, Side } from './types';

export const honestOf = (w: World): HonestV2 | undefined => w.v2?.honest;
/** Is he living like that now? It ends when he joins somebody, or goes into the other trade. */
export const isHonest = (w: World): boolean => { const h = honestOf(w), p = me(w); return !!h && h.over === undefined && !!p && p.outfitId === null; };
export const jotShop = (w: World, t: string) => { const h = honestOf(w); if (h) { h.log.push({ d: w.day, t }); if (h.log.length > 40) h.log.shift(); } };
/** The better something already stands, the harder it is to better it. */
const rise = (at: number, n: number) => lim(at + (n > 0 ? n * Math.max(0.08, 1 - at / 112) * 1.25 : n));
export function side(w: World, k: Side, n: number) { const h = honestOf(w); if (h) h.sides[k] = rise(h.sides[k], n); }
export const first = (w: World): ShopV2 | undefined => honestOf(w)?.shops[0];
export const shopAt = (w: World, id: number): ShopV2 | undefined => honestOf(w)?.shops.find((s) => s.id === id);
export const named = (s: ShopV2 | undefined, n: number) => { if (s) s.name_ = rise(s.name_, n); };
/** What people say about him, through all that he keeps. */
export const standing = (w: World) => { const h = honestOf(w); return h?.shops.length ? h.shops.reduce((a, s) => a + s.name_, 0) / h.shops.length : 0; };
export function glad(w: World, id: number | undefined, n: number) { for (const s of honestOf(w)?.shops ?? []) for (const x of [...s.hands, ...s.regulars]) if (x.id === id) x.glad = lim(x.glad + n); }
export const allGlad = (w: World, n: number) => { for (const s of honestOf(w)?.shops ?? []) for (const x of s.hands) x.glad = lim(x.glad + n); };

// ---------------------------------------------------------------- his hands

/** Something that he did, as a plain fact. `crossed`: it was against the law, or it was a lie, and somebody may know. */
export function did(w: World, t: string, o: { crossed?: boolean; knows?: number } = {}) { const h = honestOf(w); if (!h || h.hands.some((x) => x.t === t && w.day - x.d < 400)) return; h.hands.push({ d: w.day, t, ...(o.crossed ? { crossed: true } : {}), ...(o.knows !== undefined ? { knows: o.knows } : {}) }); if (h.hands.length > 80) h.hands.splice(h.hands.findIndex((x) => !x.crossed), 1); }
/** Something that somebody could still use. */
export const hooks = (w: World) => (honestOf(w)?.hands ?? []).filter((x) => x.crossed && !x.out && x.knows !== undefined && isAlive(P(w, x.knows)));
export const crossed = (w: World) => (honestOf(w)?.hands ?? []).some((x) => x.crossed);
export const newId = nid; void v2;
