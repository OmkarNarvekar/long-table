// What an office does to you when somebody else holds it, or when the man in it has had enough. The union shuts your places, the
// ward boss finds a drain, the pastor preaches, the paper prints. There is always a warning and a way out, one at a time, and then
// a breath. A friend in another office is the best way out there is.
import type { Outfit, Person, Seat, Venue } from '../types';
import { crackdownOn } from '../crackdown';
import { has, skill, type Ctx } from '../world';
import { nm, he, his, He } from '../text';
import { moveSentiment } from '../street';
import { addOutfitHeat, addOutrage } from '../law';
import { UNIONS } from '../data/seats';
import { liveOutfits } from '../family';
import { ownerOf, payFor } from '../seats';
import { cap, cost, lim, mine, money, oddsOf, short, SHUT, shutShare, spend, struck, type Mine } from '../force/kit';
import { atOdds, BREATH, called, fill, holderOf, log, offices, pays, rivalOwner, seeOff, sour, stands, stateOf, warm } from './kit';

type W = Ctx['w'];
export type BlowKind = 'strike' | 'inspect' | 'sermon' | 'series' | 'hearing';
const KIND: Partial<Record<Seat['kind'], BlowKind>> = { union: 'strike', ward: 'inspect', priest: 'sermon', bishop: 'sermon', editor: 'series', columnist: 'series', council: 'hearing', da: 'hearing', mayor: 'hearing' };
const open = (w: W, v: Venue) => !!v.racket && !((v.closedUntil ?? 0) > w.day);

/** What of an outfit's he could shut. */
export function reachOf(w: W, s: Seat, oid: number): Venue[] {
  const line = s.kind === 'union' ? UNIONS.find((u) => u.key === s.key)?.rackets ?? [] : undefined;
  return w.venues.filter((v) => v.owner === oid && open(w, v) && (line ? line.includes(v.racket!) : !s.hoods.length || s.hoods.includes(v.hood))).sort((a, b) => b.tier - a.tier || a.id - b.id);
}
/** Could he hurt this outfit today, and how? */
export function blowOf(w: W, s: Seat, o: Outfit): { k: BlowKind; at: Venue[] } | undefined {
  const k = KIND[s.kind];
  if (!k) return undefined;
  if (k === 'strike' || k === 'inspect') { const at = reachOf(w, s, o.id).slice(0, k === 'strike' ? 3 : 2); return at.length ? { k, at } : undefined; }
  if (k === 'sermon' && s.hoods.length && !o.turf.some((h) => s.hoods.includes(h))) return undefined;
  return { k, at: [] };
}

/** It lands. */
export function land(c: Ctx, s: Seat, o: Outfit, k: BlowKind, at: Venue[]): string {
  const { w, rng } = c, h = holderOf(w, s), who = h ? called(s, h) : 'He', list = at.map((v) => v.name), names = list.length < 2 ? list[0] ?? '' : `${list.slice(0, -1).join(', ')} and ${list[list.length - 1]}`;
  if (k === 'strike' || k === 'inspect') {
    for (const v of at) v.closedUntil = Math.max(v.closedUntil ?? 0, w.day + (k === 'strike' ? rng.int(25, 45) : rng.int(18, 35)));
    return k === 'strike' ? `The men walked out at ${names} on Monday. It is about the drinking water. Nothing goes in or comes out, and somebody has painted a rat on the door.` : `Four men with clipboards looked at ${names} for a morning and found a drain. ${at.length === 1 ? 'It is' : 'They are'} shut until somebody answers a letter.`;
  }
  if (k === 'sermon') {
    const hs = (s.hoods.length ? s.hoods : o.turf).filter((x) => w.hoodState[x]);
    for (const x of hs) { moveSentiment(w, x, o.id, s.kind === 'bishop' ? -8 : -13, 0); w.hoodState[x].heat = Math.min(150, w.hoodState[x].heat + 10); }
    return `${who} preached on thirty pieces of silver, and gave the address. Women have started crossing the street, and one of them crossed it twice, to be sure that you had seen.`;
  }
  if (k === 'series') { addOutfitHeat(o, s.kind === 'editor' ? 9 : 5); addOutrage(w, 5, o.id); return `It ran for five days, with a map. On the fifth day there was a photograph of your front door, and the number was quite clear. People have been writing in to say that they always knew.`; }
  addOutfitHeat(o, 7);
  const n = Math.min(Math.max(0, o.clean), cost(w, 500)); o.clean -= n;
  return `There was a hearing, with a jug of water and nine microphones. Your bookkeeper was asked what he did for a living and took forty minutes to say that he didn't remember. The lawyers cost ${money(n)}.`;
}

export interface Threat { s: Seat; h: Person; by?: Outfit; k: BlowKind; at: Venue[] }
/** Somebody turns an office on the player, if the last time is long enough ago. */
export function threatNow(c: Ctx): Threat | undefined {
  const { w, rng } = c, m = mine(w);
  if (!m || w.day < (stateOf(w).blow ?? -999) + BREATH || crackdownOn(w, m.o.id) || w.day < (w.force?.breath ?? -999) + 45) return undefined;
  const out: { t: Threat; p: number }[] = [], full = shutShare(w, m.o) >= SHUT;
  for (const s of offices(w)) {
    const h = holderOf(w, s);
    if (!h || pays(w, m, s) || h.houseId === w.player.houseId) continue;
    const b = blowOf(w, s, m.o);
    if (!b || (full && b.at.length)) continue;
    const r = rivalOwner(w, m, s), sr = r ? sour(w, m, r) : 0, own = s.crusade?.against === m.o.id || seeOff(w, s).trust <= -22;
    if (r && sr >= 18) out.push({ t: { s, h, by: r, ...b }, p: Math.min(0.2, 0.05 + sr / 500) });
    else if (own) out.push({ t: { s, h, ...b }, p: 0.12 });
  }
  for (const x of rng.shuffle(out)) if (rng.chance(x.p)) return x.t;
  return undefined;
}

export interface WayOut { key: string; label: string; hint: string; block?: string }
/** The friend in another office who could stop it. */
export function friendFor(w: W, m: Mine, s: Seat): { s: Seat; h: Person } | undefined {
  const over: Partial<Record<Seat['kind'], Seat['kind'][]>> = { priest: ['bishop'], ward: ['mayor', 'council', 'priest'], union: ['union', 'ward', 'mayor', 'priest'], editor: ['editor', 'mayor', 'bishop'], columnist: ['editor'], council: ['mayor', 'editor'], da: ['judge', 'mayor', 'governor'], bishop: ['mayor'], mayor: ['governor', 'bishop', 'editor'] };
  return offices(w).filter((x) => x.id !== s.id && over[s.kind]?.includes(x.kind)).map((x) => ({ s: x, h: holderOf(w, x)! })).filter((x) => x.h && pays(w, m, x.s) && stands(w, m, x.s, x.h) >= 30).sort((a, b) => stands(w, m, b.s, b.h) - stands(w, m, a.s, a.h))[0];
}
const offP = (w: W, s: Seat) => Math.max(cost(w, 120), Math.round(payFor(w, s) * 1.6 / 10) * 10);
const leanP = (m: Mine, h: Person) => lim(0.36 + skill(m.p, 'nerve') * 0.024 + (m.p.seat ? (m.p.seat.word - 40) / 300 : 0) - (has(h, 'honest') ? 0.25 : 0), 0.15, 0.85);

export function waysOut(w: W, s: Seat, by: Outfit | undefined): WayOut[] {
  const m = mine(w), h = holderOf(w, s);
  if (!m || !h) return [{ key: 'let', label: 'Good', hint: '' }];
  const out: WayOut[] = [], f = friendFor(w, m, s), n = offP(w, s), honest = has(h, 'honest');
  if (f) out.push({ key: 'friend', label: `Ask ${called(f.s, f.h)} to stop it`, hint: `It costs you some of ${his(f.h)} goodwill, and nothing else.` });
  if (!honest) out.push({ key: 'pay', label: `Pay ${h.sex === 'f' ? 'her' : 'him'} to be ill that week (${money(n)})`, hint: 'It doesn\'t happen, this time.', block: short(w, n) });
  out.push({ key: 'lean', label: `(Nerve) Go and see ${h.sex === 'f' ? 'her' : 'him'}`, hint: `${cap(oddsOf(leanP(m, h)))}. If it goes wrong it is worse, and ${he(h)} has a story to tell.` });
  if (by && m.top) out.push({ key: 'back', label: `Do the same to ${by.name}`, hint: `It still lands on you. Theirs lands as well, from whoever you hold.`, block: answer(w, m, by) ? undefined : 'You hold nobody who could reach them.' });
  out.push({ key: 'let', label: '“Let it come”', hint: 'You take it, and then they leave you alone for a season.' });
  return out;
}
/** An office of the player's that can reach an outfit. */
function answer(w: W, m: Mine, o: Outfit): Threat | undefined {
  for (const s of offices(w)) { const h = holderOf(w, s); if (!h || !pays(w, m, s)) continue; const b = blowOf(w, s, o); if (b) return { s, h, ...b }; }
  return undefined;
}

export function takeWay(c: Ctx, s: Seat, by: Outfit | undefined, k: BlowKind, ids: number[], key: string): string {
  const { w, rng } = c, m = mine(w), h = holderOf(w, s);
  if (!m || !h) return 'It came to nothing. There is a different man in the office.';
  const at = ids.map((i) => w.venues.find((v) => v.id === i)).filter((v): v is Venue => !!v && v.owner === m.o.id && open(w, v));
  const hit = (more = 0) => { if ((k === 'strike' || k === 'inspect') && !at.length) return 'They came for places that weren\'t open, and went away again.'; if (at.length) struck(w); const t = land(c, s, m.o, k, at); if (more) for (const v of at) v.closedUntil = v.closedUntil! + more; log(w, `${called(s, h)} came at you${by ? `, for ${by.name}` : ''}.`, s.id); return t; };
  if (key === 'friend') { const f = friendFor(w, m, s); if (!f) return hit(); warm(w, f.s, -10); log(w, `${called(f.s, f.h)} stopped ${called(s, h)} for you.`, f.s.id); return `${called(f.s, f.h)} had a word. It was four words, and ${he(f.h)} told you what they were. Nothing is going to happen${by ? `, and ${by.name} have paid for it` : ''}.`; }
  if (key === 'pay') { const n = offP(w, s); if (short(w, n)) return hit(); spend(w, n, `${nm(h)}, to be ill for a week`); warm(w, s, 5); return `${called(s, h)} has a chill, and has gone to bed with ${money(n)} and a hot brick.${by ? ` ${cap(by.name)} have sent grapes.` : ''}`; }
  if (key === 'lean') {
    if (rng.chance(leanP(m, h))) { warm(w, s, -4); return fill(h, `You found {him} at breakfast. You asked after the family, by name, and helped yourself to toast. {He} thinks now that it was all a misunderstanding.`); }
    warm(w, s, -10); addOutfitHeat(m.o, 3);
    return `${He(h)} didn't frighten. ${He(h)} asked you to repeat it for the stenographer. ${hit(12)}`;
  }
  if (key === 'back' && by) { const t = answer(w, m, by); const mineOut = hit(); if (t) { land(c, t.s, by, t.k, t.at); warm(w, t.s, -6); (by.grudges ??= {})[m.o.id] = (by.grudges[m.o.id] ?? 0) + 8; return `${mineOut} And ${called(t.s, t.h)} did the same for them, the next morning. ${cap(by.name)} thought that you wouldn't.`; } return mineOut; }
  return hit();
}

/** The other families do it to each other, where the player can read about it. */
export function othersMonthly(c: Ctx) {
  const { w, rng } = c, you = mine(w)?.o.id ?? w.people[w.player.charId]?.outfitId;
  if (!rng.chance(0.3)) return;
  for (const s of rng.shuffle(offices(w))) {
    const own = ownerOf(w, s), o = own !== undefined ? w.outfits[own] : undefined, h = holderOf(w, s);
    if (!o || !h || o.id === you) continue;
    const foe = liveOutfits(w).find((r) => r.id !== o.id && r.id !== you && (atOdds(w, o.id, r.id) || (o.grudges?.[r.id] ?? 0) >= 30)), b = foe && blowOf(w, s, foe);
    if (!foe || !b || b.k === 'hearing' || shutShare(w, foe) >= SHUT) continue;
    if (b.k === 'series') { addOutfitHeat(foe, 6); log(w, `The paper has been at ${foe.name} all week. ${cap(o.name)} have ${called(s, h)}.`, s.id); }
    else if (b.k === 'sermon') { land(c, s, foe, b.k, b.at); log(w, `${called(s, h)} preached against ${foe.name}. ${cap(o.name)} paid for the flowers that week.`, s.id); }
    else { land(c, s, foe, b.k, b.at); log(w, `${b.k === 'strike' ? 'There is a strike on' : 'The inspectors are in'} at ${b.at[0].name}, which is ${foe.name}'s. ${cap(o.name)} have ${called(s, h)}.`, s.id); }
    return;
  }
}
