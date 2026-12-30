// What the pages of v2 that are about the whole city, or the whole outfit, ask for.
import { inCourt } from './court/state';
import { nightOn } from './bail/kit';
import { honestBrief } from './honest/view';
import { dayOn } from './bigday/day';
import { booksBrief } from './books/books';
import { inBooks } from './books/view';
import { lawBrief } from './practice/practice';
import { inPractice } from './practice/state';
import { voting } from './firm/firm';
import { inLife, lifeBrief } from './lives/lives';
import { onAir } from './tape/kit';
import { dining } from './dinner/kit';
import { keeping } from './vigils/kit';
import { yearOf } from '../calendar';
import { RACKETS } from '../data/rackets';
import { ref, visibleChronicle } from '../view';
import { TIERS, PRESENCE_WORD, WORD_WORD, wordFor } from './data/tiers';
import { KINDS } from './data/kinds';
import { contact, dealOf, DEPTHS, POLICIES, patronOf, under, weightOf } from './affiliates';
import { coloursOf, NOBODYS } from './colours';
import { feudsOf, ownWars } from './mywars';
import { outNow } from './outing';
import { nextTier } from './gangs';
import { isSmall } from './small';
import { upstairs, deskRoom } from './office';
import { DESKS } from './data/desks';
import { crewMen } from '../crews';
import type { Org } from './types';
import { boss, cred, isAlive, isInside, officeOf, isMine, leads, loyalty, me, members, mine, offers, orgOf, orgs, v2, venuesOf, type Outfit, type Part, type Person, type World, type Z } from './kit';

/** On every frame: what the menu and the overlays need to know. */
export function briefOf(w: World) {
  const p = me(w), o = mine(w), g = o && orgOf(w, o), v = v2(w);
  return { tier: g?.tier, kind: g?.kind, small: isSmall(w), leads: leads(w, o), name: o?.name, alias: g?.alias?.name, rank: p?.rank, night: !!v.small?.night || !!outNow(w) || !!inCourt(w) || inBooks(w) || inPractice(w) || inLife(w) || voting(w) || !!nightOn(w) || !!dayOn(w) || onAir(w) || dining(w) || keeping(w), tape: onAir(w), dinner: dining(w), vigil: keeping(w), bigday: !!dayOn(w), bail: !!nightOn(w), out: !!outNow(w), court: !!inCourt(w), phase: v.cycle.phase, start: v.start, honest: honestBrief(w), books: booksBrief(w), practice: lawBrief(w), living: lifeBrief(w), vote: voting(w), lean: g?.lean, own: !!v.small, wars: ownWars(w, p) || feudsOf(w, p?.id ?? -1).length > 0 || v.feuds.some((f) => !f.done && f.kind === 'proxy' && f.push !== undefined) };
}
export type OutfitCard = ReturnType<typeof card>;
const card = (w: World, o: Outfit, hue = coloursOf(w)) => {
  const g = orgOf(w, o), b = boss(w, o), k = KINDS[g.kind], pat = patronOf(w, o), d = dealOf(w, o.id), n = members(w, o).length, seen = isMine(w, o) || g.presence > 14 || g.hood === me(w).hood;
  return { id: o.id, name: o.name, alias: isMine(w, o) ? g.alias?.name : undefined, tier: g.tier, size: TIERS[g.tier].label, kind: k.label, kindLine: k.line, boss: b && seen ? ref(w, b) : undefined, men: seen ? n : undefined, places: venuesOf(w, o).length, hood: w.hoods[g.hood]?.name, presence: Math.round(g.presence), word: Math.round(g.word), cred: cred(g), presenceWord: wordFor(PRESENCE_WORD, g.presence), wordWord: seen ? wordFor(WORD_WORD, g.word) : 'you could not say', patron: pat ? { id: pat.id, name: pat.name, depth: d!.depth, who: contact(w, d!)?.last } : undefined, under: under(w, o).length, weight: Math.round(weightOf(w, o)), mine: isMine(w, o), seen, code: g.code, lean: Math.round(g.lean), hue: hue.get(o.id) ?? NOBODYS };
};
export const outfitsView = (z: Z) => { const hue = coloursOf(z.w), all = orgs(z.w).map((o) => card(z.w, o, hue)).sort((a, b) => a.tier - b.tier || Number(b.mine) - Number(a.mine) || b.cred - a.cred), mineO = z.o; return { rows: all, counts: [1, 2, 3, 4].map((t) => all.filter((r) => r.tier === t).length), next: mineO && leads(z.w, mineO) ? nextTier(z.w, mineO) : undefined, me: mineO ? card(z.w, mineO) : undefined }; };
const CODE: Record<Org['code'], string> = { never: 'They leave wives, children and homes alone, and expect the same.', answer: 'They leave homes alone until somebody comes to one of theirs.', any: 'Nobody\'s home is safe from them.' };
const LEAN = (n: number) => (n > 62 ? 'The Office has the last word' : n < 38 ? 'The Street has the last word' : 'Neither side has the last word');
const FEEL = (n: number) => (n > 45 ? 'Would do a lot for you' : n > 15 ? 'Likes you' : n > -15 ? 'Knows you to nod to' : n > -45 ? 'Doesn\'t like you' : 'Wishes you were dead');
const SEATS: [Person['rank'], string][] = [['boss', 'Runs it'], ['underboss', 'Underboss'], ['consigliere', 'Consigliere'], ['capo', 'Capo']];
const DAYS = 365;
/** Everything the street could tell you about one outfit. What it would not know, for an outfit you have only heard of, is left out. */
export function outfitView(z: Z, id: unknown) {
  const { w, me: p } = z, o = w.outfits[Number(id)]; if (!o || o.dissolved) return null;
  const c = card(w, o), g = orgOf(w, o), kind = KINDS[g.kind], ms = members(w, o), d = dealOf(w, o.id), places = venuesOf(w, o), us = z.o && z.o.id !== o.id ? z.o : undefined;
  const wars = w.wars.filter((x) => x.a === o.id || x.b === o.id).map((x) => ({ x, vs: w.outfits[x.a === o.id ? x.b : x.a], lost: x.a === o.id ? x.losses.a : x.losses.b, took: x.a === o.id ? x.losses.b : x.losses.a }));
  const sore = us ? Math.max(us.grudges?.[o.id] ?? 0, o.grudges?.[us.id] ?? 0) : 0, fighting = us && wars.some(({ x, vs }) => x.ended === undefined && vs?.id === us.id);
  return {
    ...c, line: TIERS[g.tier].line, since: yearOf(o.founded), leanWord: LEAN(g.lean), codeLine: CODE[g.code], policyRule: POLICIES[g.policy], war: kind.war, passes: kind.passes,
    streak: (g.hot ?? 0) > 0 ? 'Everything they touch is coming off' : (g.hot ?? 0) < 0 ? 'Nothing is going right for them' : undefined,
    chairs: c.seen ? SEATS.flatMap(([rank, label]) => ms.filter((m) => m.rank === rank).map((m) => ({ p: ref(w, m), label, note: rank === 'capo' ? w.hoods[m.hood]?.name : undefined }))).slice(0, 12) : [],
    holds: c.seen ? places.slice(0, 12).map((v) => ({ id: v.id, name: v.name, what: v.racket ? RACKETS[v.racket].label : 'nothing on the side', hood: w.hoods[v.hood].name })) : [],
    deal: d && c.seen ? DEPTHS[d.depth] : undefined,
    gangs: under(w, o).map((x) => ({ id: x.gang, name: w.outfits[x.gang].name, who: contact(w, x)?.last })),
    known: ms.filter((m) => m.id !== p.id && w.rels[`${p.id}>${m.id}`]).map((m) => ({ p: ref(w, m), n: loyalty(w, m.id, p.id) })).sort((a, b) => Math.abs(b.n) - Math.abs(a.n)).slice(0, 6).map((x) => ({ p: x.p, line: FEEL(x.n) })),
    between: !us ? undefined : fighting ? 'You are at war with them.' : dealOf(w, us.id)?.to === o.id ? 'You answer to them.' : d?.to === us.id ? 'They answer to you.' : sore > 40 ? 'There is bad blood. It would not take much.' : sore > 12 ? 'There have been words, and nobody has taken them back.' : 'Nothing, so far.',
    wars: wars.filter(({ x, vs }) => vs && (x.ended === undefined || w.day - x.ended < DAYS * 10)).slice(-4).reverse().map(({ x, vs, lost, took }) => ({ id: x.id, vs: vs.name, on: x.ended === undefined, year: yearOf(x.started), lost, took })),
    news: visibleChronicle(w, { limit: 400 }).filter((e) => e.outfit === o.id || e.people.some((q) => w.people[q]?.outfitId === o.id && w.people[q].rank !== 'associate')).slice(0, 5).map((e) => ({ id: e.id, date: e.date, t: e.head ?? e.text })),
    acts: offers(z, o.id, 'ct.court', 'ct.office', 'ct.scare'),
  };
}
/** A few lines about an outfit for somebody pointing at its name, and what it has in one neighbourhood if that is where they are looking. */
export function blurbView(z: Z, arg: unknown) {
  const { w } = z, { id = -1, hood } = (arg ?? {}) as { id?: number; hood?: number }, o = w.outfits[id]; if (!o || o.dissolved) return null;
  const c = card(w, o), h = hood === undefined ? undefined : w.hoods[hood], places = h ? venuesOf(w, o).filter((v) => v.hood === h.id) : [], all = h ? w.venues.filter((v) => v.hood === h.id && v.owner !== undefined).length : 0;
  const men = h && members(w, o).filter((p) => p.hood === h.id && isAlive(p) && !isInside(w, p));
  return { ...c, line: TIERS[c.tier].line, here: h && { name: h.name, home: orgOf(w, o).hood === h.id, places: places.slice(0, 3).map((v) => v.name), n: places.length, of: all, men: c.seen ? men!.length : undefined, lead: c.seen ? men!.find((p) => p.rank === 'capo')?.last : undefined } };
}
/** The house your outfit lives in, floor by floor: who sits where, for the drawing at the top of The Family. */
export function clubView(z: Z) {
  const { w, o } = z; if (!o) return null;
  const g = orgOf(w, o), all = members(w, o), at = (r: string) => all.find((p) => p.rank === r)?.id, up = upstairs(w, o), f = officeOf(w, o), taken = new Set([at('boss'), at('underboss'), at('consigliere'), f.pencil]);
  const crew = (id: number) => crewMen(w, id).length;
  return {
    name: o.name, tier: g.tier, size: TIERS[g.tier].label, kind: KINDS[g.kind].label, line: KINDS[g.kind].line, lean: Math.round(g.lean), leads: leads(w, o), alias: g.alias?.name, place: venuesOf(w, o)[0]?.name, hood: w.hoods[g.hood].name, men: all.length,
    boss: at('boss'), under: at('underboss'), cons: at('consigliere'), pencil: f.pencil, me: z.me.id,
    desks: up.filter((p) => !taken.has(p.id)).map((p) => ({ id: p.id, desk: f.up[p.id]?.desk && DESKS[f.up[p.id].desk!].label })), empty: g.tier <= 2 ? Math.max(0, deskRoom(w, o) - up.filter((p) => f.up[p.id]?.desk).length) : 0,
    capos: all.filter((p) => p.rank === 'capo').map((p) => ({ id: p.id, men: crew(p.id), hood: w.hoods[p.hood].name })), loose: all.filter((p) => (p.rank === 'soldier' || p.rank === 'associate') && !f.up[p.id] && !taken.has(p.id) && (g.tier > 2 || w.people[p.capo ?? -1]?.rank !== 'capo')).map((p) => p.id).slice(0, 14),
    gangs: under(w, o).map((d) => ({ gang: d.gang, name: w.outfits[d.gang].name, who: contact(w, d)?.id, men: members(w, w.outfits[d.gang]).length })),
  };
}
export const views: Part = { key: 'views', pages: { club: clubView, outfits: outfitsView, outfit: outfitView, blurb: blurbView } };

