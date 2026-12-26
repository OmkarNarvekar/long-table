// What the pages of v2 that are about the whole city, or the whole outfit, ask for.
import { ref } from '../view';
import { TIERS, PRESENCE_WORD, WORD_WORD, wordFor } from './data/tiers';
import { KINDS } from './data/kinds';
import { contact, dealOf, patronOf, under, weightOf } from './affiliates';
import { feudsOf, ownWars } from './mywars';
import { nextTier } from './gangs';
import { isSmall } from './small';
import { boss, cred, isMine, leads, me, members, mine, orgOf, orgs, v2, venuesOf, type Outfit, type Part, type World, type Z } from './kit';

/** On every frame: what the menu and the overlays need to know. */
export function briefOf(w: World) {
  const p = me(w), o = mine(w), g = o && orgOf(w, o), v = v2(w);
  return { tier: g?.tier, kind: g?.kind, small: isSmall(w), leads: leads(w, o), name: o?.name, alias: g?.alias?.name, rank: p?.rank, night: !!v.small?.night, phase: v.cycle.phase, start: v.start, lean: g?.lean, own: !!v.small, wars: ownWars(w, p) || feudsOf(w, p?.id ?? -1).length > 0 || v.feuds.some((f) => !f.done && f.kind === 'proxy' && f.push !== undefined), inside: Object.values(w.people).some((q) => q.inside && q.died === undefined && (q.outfitId === p?.outfitId && p?.outfitId !== null || q.houseId === p?.houseId)) };
}
export type OutfitCard = ReturnType<typeof card>;
const card = (w: World, o: Outfit) => {
  const g = orgOf(w, o), b = boss(w, o), k = KINDS[g.kind], pat = patronOf(w, o), d = dealOf(w, o.id), n = members(w, o).length, seen = isMine(w, o) || g.presence > 14 || g.hood === me(w).hood;
  return { id: o.id, name: o.name, alias: isMine(w, o) ? g.alias?.name : undefined, tier: g.tier, size: TIERS[g.tier].label, kind: k.label, kindLine: k.line, boss: b && seen ? ref(w, b) : undefined, men: seen ? n : undefined, places: venuesOf(w, o).length, hood: w.hoods[g.hood]?.name, presence: Math.round(g.presence), word: Math.round(g.word), cred: cred(g), presenceWord: wordFor(PRESENCE_WORD, g.presence), wordWord: seen ? wordFor(WORD_WORD, g.word) : 'you could not say', patron: pat ? { id: pat.id, name: pat.name, depth: d!.depth, who: contact(w, d!)?.last } : undefined, under: under(w, o).length, weight: Math.round(weightOf(w, o)), mine: isMine(w, o), seen, code: g.code, lean: Math.round(g.lean), hue: o.hue };
};
export const outfitsView = (z: Z) => { const all = orgs(z.w).map((o) => card(z.w, o)).sort((a, b) => a.tier - b.tier || Number(b.mine) - Number(a.mine) || b.cred - a.cred), mineO = z.o; return { rows: all, counts: [1, 2, 3, 4].map((t) => all.filter((r) => r.tier === t).length), next: mineO && leads(z.w, mineO) ? nextTier(z.w, mineO) : undefined, me: mineO ? card(z.w, mineO) : undefined }; };
export const outfitView = (z: Z, id: unknown) => { const o = z.w.outfits[Number(id)]; return o && !o.dissolved ? { ...card(z.w, o), gangs: under(z.w, o).map((d) => ({ id: d.gang, name: z.w.outfits[d.gang].name, depth: d.depth, who: contact(z.w, d)?.last })), war: KINDS[orgOf(z.w, o).kind].war, passes: KINDS[orgOf(z.w, o).kind].passes } : null; };
export const views: Part = { key: 'views', pages: { outfits: outfitsView, outfit: outfitView } };

