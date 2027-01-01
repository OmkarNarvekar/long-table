// Supply lines. The player joins one of his places to another that can use what it has, and that one to the next. Everything that a joint is
// worth goes on every place in the line, so four places in a row are worth far more than four places. What a line makes is shared out evenly
// in dollars, so a cheap trade in the right spot earns like the dear one beside it. And two places in a line take up one place's worth of
// his attention, which is what makes it possible to go deep and not wide.
//
// This file is the sums and what is true of a line. What the player does to one is in acts.ts, and the page is in view.ts.
import { LINE_WAYS, type LineWay, linkOf, CARGO, COVER, JOINT, MOST_ON_ONE, UNDER, WAYS_FROM, type Link } from '../data/links';
import { FITS, grown, type Fit } from '../data/houses';
import { RACKETS } from '../data/rackets';
import { onRaid } from '../places/raided';
import { builtInto, close, gradeOf, handsFor, inHand, letTick } from '../house';
import { mayRun } from '../ground';
import { releaseVenue, TIER_MULT } from '../street';
import { outNow } from '../out';
import { first } from '../text';
import type { HouseBook, Person, Venue, World } from '../types';
import { chron, isAlive, isInside, P, skill, type Ctx } from '../world';
import { fameOf, namesMonthly, namesOn, namesWorth, perk, shaken } from './named';
import type { Fame } from '../data/named';
import type { Joint, SupplyLine } from './types';

const me = (w: World): Person | undefined => w.people[w.player.charId];
const lim = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));
export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
export const place = (w: World, id: number): Venue | undefined => w.venues.find((v) => v.id === id);
export const linesOf = (w: World): SupplyLine[] => w.player.supply?.lines ?? [];
export const lineAt = (w: World, id: number): SupplyLine | undefined => linesOf(w).find((l) => l.v.includes(id));
export const lineBy = (w: World, id: number): SupplyLine | undefined => linesOf(w).find((l) => l.id === id);
export const linkAt = (w: World, l: SupplyLine, i: number): Link | undefined => linkOf(place(w, l.v[i])?.racket, place(w, l.v[i + 1])?.racket);
/** Is anything going in and out of it today? */
export const shut = (w: World, v: Venue | undefined): boolean => !v || (v.closedUntil ?? 0) > w.day || (v.turning ?? 0) > w.day;

// ---------------------------------------------------------------- what a joint is worth

/** A place as it would be, for a sum about something that has not been done yet. */
export interface AsIf { id: number; b: HouseBook; reg: number }
export interface Part { t: string; n: number; tip: string }
/** Whoever carries it, if he is there to do it: one of the outfit, or somebody who stands at a post at either end. */
export function carrier(w: World, l: SupplyLine, i: number, out = outNow(w)): Person | undefined { const p = P(w, l.j[i].who); return stillHis(w, l, i) && p && !isInside(w, p) && !out.has(p.id) && !(p.away && p.away.until > w.day) ? p : undefined; }
export const stands = (w: World, id: number, who: number): boolean => { const v = place(w, id); return !!v && (v.manager === who || v.pit === who || Object.values(v.book?.posts ?? {}).includes(who)); };
function stillHis(w: World, l: SupplyLine, i: number): boolean { const p = P(w, l.j[i].who); return isAlive(p) && (p.outfitId === me(w)?.outfitId || stands(w, l.v[i], p.id) || stands(w, l.v[i + 1], p.id)); }
/** The best room for it at either end, and how many times it has been done. */
function room(k: Link, a: HouseBook | undefined, b: HouseBook | undefined): { fit: Fit; n: number } | undefined {
  let best: { fit: Fit; n: number } | undefined;
  for (const f of CARGO[k.sort].rooms) { const n = Math.max(gradeOf(a, f), gradeOf(b, f)); if (n > (best?.n ?? 0)) best = { fit: f, n }; }
  return best;
}
export const carried = (k: Link, p: Person | undefined, by = 1): number => (p ? by * lim(skill(p, CARGO[k.sort].skill) * JOINT.point, JOINT.nobody, JOINT.most) : JOINT.nobody);
/** Every reason that a joint is worth what it is. None, if nothing goes through it at the moment. */
export function jointParts(w: World, l: SupplyLine, i: number, as?: AsIf, out = outNow(w), fs: Fame[] = namesOn(w, l)): Part[] {
  const a = place(w, l.v[i]), b = place(w, l.v[i + 1]), k = linkOf(a?.racket, b?.racket);
  if (!a || !b || !k || shut(w, a) || shut(w, b)) return [];
  const ab = as?.id === a.id ? as.b : a.book, bb = as?.id === b.id ? as.b : b.book, reg = as?.id === a.id ? as.reg : a.book?.reg ?? 40;
  const who = carrier(w, l, i, out), r = room(k, ab, bb), run = l.j[i].run, sort = CARGO[k.sort];
  const parts: Part[] = [
    { t: 'They are joined up', n: JOINT.base, tip: `${k.line}.` },
    { t: who ? `${first(who)} takes it across` : 'Nobody in particular takes it', n: carried(k, who, perk(fs, 'carry')), tip: `${sort.tip} One man to a joint, and he is paid 2% of what the second place takes.` },
    { t: r ? `${FITS[r.fit].label}${r.n > 1 ? `, grade ${r.n}` : ''}` : 'No room made for it', n: r ? Math.min(JOINT.roomMost, JOINT.room * grown(r.n)) : 0, tip: `The best of these at either end counts, and doing it over makes it count for more: ${sort.rooms.map((f) => FITS[f].label.replace(/^(A|An) /, '').toLowerCase()).join(', ')}.` },
    { t: `${cap(a.name)} is busy`, n: JOINT.sent * lim((reg - JOINT.from) / (JOINT.full - JOINT.from), 0, 1), tip: `The more people come back to ${a.name}, the more it has to send. It counts from ${JOINT.from} upwards, and in full at ${JOINT.full}.` },
    { t: 'Worn in', n: JOINT.worn * Math.min(1, run / JOINT.months), tip: `${run >= JOINT.months ? 'It has worked for two years without a break, and nobody has to be told anything.' : `${run === 1 ? 'One month' : `${run} months`} without a break. It counts in full at ${JOINT.months}.`} A raid, a padlock or a change of trade sets it back.` },
  ];
  if (i >= JOINT.after && !perk(fs, 'far')) parts.push({ t: 'A long way down the line', n: -parts.reduce((n, p) => n + p.n, 0) * (1 - JOINT.far), tip: 'Nobody can see both ends of a long line. From the fourth joint on, each counts for half.' });
  return parts;
}
export const jointWorth = (w: World, l: SupplyLine, i: number, as?: AsIf, out = outNow(w), fs: Fame[] = namesOn(w, l)): number => jointParts(w, l, i, as, out, fs).reduce((n, p) => n + p.n, 0);
/** How many of its joints are working. */
export const working = (w: World, l: SupplyLine): number => l.j.filter((_, i) => !shut(w, place(w, l.v[i])) && !shut(w, place(w, l.v[i + 1])) && !!linkAt(w, l, i)).length;
export const wayOfLine = (w: World, l: SupplyLine) => (l.way && working(w, l) >= WAYS_FROM - 1 ? l.way : 'keep');
/** What who else may buy does to what it makes, and to the heat. */
const wayBy = (k: LineWay, fs: Fame[]) => (k === 'under' && perk(fs, 'under') ? 1 : LINE_WAYS[k].by);
const wayHeat = (k: LineWay, fs: Fame[]) => (k === 'sell' && perk(fs, 'sells') ? 1 : LINE_WAYS[k].heat) * (perk(fs, 'heat') ?? 1);
/** How many times over the one that looks after the others does it. */
export const coverBy = (w: World, l: SupplyLine): number => perk(namesOn(w, l), 'cover') ?? COVER.by;
/** What the whole line puts on an ordinary place, as a share of its month. */
export function lineTotal(w: World, l: SupplyLine, as?: AsIf, out = outNow(w)): number {
  const fs = namesOn(w, l), n = l.j.reduce((s, _, i) => s + jointWorth(w, l, i, as, out, fs), 0);
  if (n <= 0) return 0;
  return Math.max(0, (n + namesWorth(w, fs) + (l.mood && l.mood.until > w.day ? l.mood.n : 0)) * wayBy(wayOfLine(w, l), fs));
}
/** What it would take with nobody minding it and nothing done: the trade, the size and the neighbourhood. */
export const plain = (w: World, v: Venue): number => (v.racket ? RACKETS[v.racket].income : 0) * TIER_MULT[v.tier] * (0.7 + w.hoods[v.hood].wealth * 0.15);
/** Whoever looks after the rest of the line, and what it does for each of them: twice what is built into it. Two of them don't add up. The best one counts. */
export interface Cover { v: Venue; n: number }
export function coverOf(w: World, l: SupplyLine, as?: AsIf): Cover | undefined {
  let best: Cover | undefined; const by = coverBy(w, l);
  for (const id of l.v) {
    const v = place(w, id); if (!v?.racket || !RACKETS[v.racket].covers || shut(w, v)) continue;
    const b = as?.id === id ? as.b : v.book, n = b ? Math.min(COVER.most, builtInto(v, b) * by) : 0;
    if (!best || n > best.n) best = { v, n };
  }
  return best;
}
/** What it is worth to all of the others in a month, as it is, or with another book in it. */
export function coverWorth(w: World, l: SupplyLine, take: (v: Venue) => number, as?: AsIf): number {
  const now = coverOf(w, l), then = as ? coverOf(w, l, as) : now; if (!now || !then) return 0;
  return l.v.reduce((s, id) => { const v = place(w, id); return !v || shut(w, v) || v.id === then.v.id ? s : s + (take(v) / (1 + (v.id === now.v.id ? 0 : now.n))) * then.n; }, 0);
}
/** Something that a place needs to know about the line it is on, for its own sum (house.ts). */
export interface OnLine { share: number; total: number; heat: number; name: string; cover?: { n: number; name: string; by: number } }
export function onLine(w: World, v: Venue, out: Set<number>, as?: AsIf): OnLine | undefined {
  const l = lineAt(w, v.id); if (!l || shut(w, v)) return undefined;
  const total = lineTotal(w, l, as, out); if (total <= 0) return undefined;
  const open = l.v.map((id) => place(w, id)).filter((x): x is Venue => !!x && !shut(w, x)), mean = open.reduce((n, x) => n + plain(w, x), 0) / open.length;
  const c = coverOf(w, l), cover = c && c.v.id !== v.id && c.n > 0.004 ? { n: c.n, name: c.v.name, by: coverBy(w, l) } : undefined;
  return { share: Math.min(MOST_ON_ONE, total * mean / Math.max(1, plain(w, v))), total, heat: 1 + (total + (cover?.n ?? 0)) * 0.35 * wayHeat(wayOfLine(w, l), namesOn(w, l)), name: nameOf(w, l), cover };
}
const bare = (s: string) => s.replace(/^(the|a|an) /, '');
export function nameOf(w: World, l: SupplyLine): string {
  const f = fameOf(w, l); if (f) return f.label;
  const a = place(w, l.v[0]), b = place(w, l.v[l.v.length - 1]);
  return a?.racket && b?.racket ? `${cap(bare(RACKETS[a.racket].label))} to ${bare(RACKETS[b.racket].label)}` : 'A line';
}

// ---------------------------------------------------------------- his attention

/** Places by themselves take one each. Two on a line take one between them. */
export function attention(w: World, lines = linesOf(w), on?: Venue[]): number {
  const o = me(w)?.outfitId, vs = on ?? w.venues.filter((v) => inHand(v) && !v.book!.auto && v.pit === undefined && v.owner === o), tied = new Set(lines.flatMap((l) => l.v));
  return vs.filter((v) => !tied.has(v.id)).length + lines.reduce((n, l) => n + Math.ceil(l.v.length / 2), 0);
}

// ---------------------------------------------------------------- other people's places

/** What a line that undercuts takes off somebody else's place. */
export function undercut(w: World, v: Venue): number { return v.racket && linesOf(w).some((l) => hurts(w, l, v)) ? UNDER.take : 1; }
function hurts(w: World, l: SupplyLine, v: Venue): boolean {
  if (l.way !== 'under' || v.owner === undefined || v.owner === me(w)?.outfitId || wayOfLine(w, l) !== 'under') return false;
  return l.v.some((id) => { const x = place(w, id); return x?.racket === v.racket && !shut(w, x) && close(w, x!.hood, v.hood); });
}
export const hurting = (w: World, l: SupplyLine): Venue[] => w.venues.filter((v) => v.racket && hurts(w, l, v));
/** The outfits with something near the line. */
export const nearby = (w: World, l: SupplyLine): number[] => {
  const hoods = new Set(l.v.map((id) => place(w, id)?.hood).filter((h): h is number => h !== undefined)), mine = me(w)?.outfitId;
  return [...new Set(w.venues.filter((v) => v.owner !== undefined && v.owner !== mine && !w.outfits[v.owner]?.dissolved && [...hoods].some((h) => close(w, h, v.hood))).map((v) => v.owner!))];
};

// ---------------------------------------------------------------- when one comes apart

export const say = (w: World, text: string, people: (number | undefined)[] = [], weight = 2) => chron(w, { kind: 'notice', text, people: [w.player.charId, ...people.filter((p): p is number => p !== undefined)], houses: [w.player.houseId], weight, public: false });
/** Cuts a line in two at a joint. A piece with one place in it is not a line. */
export function cutAt(w: World, l: SupplyLine, i: number) {
  const s = w.player.supply!, rest: SupplyLine = { ...l, id: s.next++, v: l.v.slice(i + 1), j: l.j.slice(i + 1), load: undefined };
  l.v = l.v.slice(0, i + 1); l.j = l.j.slice(0, i); l.load = undefined;
  if (rest.v.length > 1) s.lines.push(rest); else (s.loose ??= []).push(...rest.v);
  if (l.v.length < 2) { s.lines = s.lines.filter((x) => x !== l); (s.loose ??= []).push(...l.v); }
}
/** A place comes out of it, whatever the reason. What was on either side goes on by itself. */
export function comesOut(w: World, id: number) {
  for (let l = lineAt(w, id); l; l = lineAt(w, id)) cutAt(w, l, Math.min(l.v.indexOf(id), l.j.length - 1));
  const s = w.player.supply; if (s?.loose) s.loose = s.loose.filter((x) => x !== id);
}
/** Whatever has changed since: a place lost, let go or turned to another trade. */
export function settleLines(w: World): string[] {
  const s = w.player.supply; if (!s) return [];
  const pl = me(w), gone: string[] = [];
  for (const l of [...s.lines]) for (const id of [...l.v]) { const v = place(w, id); if (!v || !pl || !isAlive(pl) || !inHand(v) || v.book!.auto || !mayRun(w, v)) { gone.push(v?.name ?? 'a place'); comesOut(w, id); } }
  for (let again = true; again;) { again = false; for (const l of s.lines) { const i = l.j.findIndex((_, k) => !linkAt(w, l, k)); if (i >= 0) { gone.push(place(w, l.v[i + 1])!.name); cutAt(w, l, i); again = true; break; } } }
  for (const l of s.lines) l.j.forEach((x: Joint, i) => { if (x.who !== undefined && !stillHis(w, l, i)) x.who = undefined; });
  return gone;
}
/** Is he carrying for the player already? */
export const carries = (w: World, who: number): boolean => linesOf(w).some((l) => l.j.some((x) => x.who === who));

// ---------------------------------------------------------------- the month

export function supplyMonthly(c: Ctx) {
  const { w, rng } = c, s = w.player.supply; if (!s) { if (w.player.names) namesMonthly(c); return; }
  const had = s.lines.length, gone = settleLines(w), pl = me(w);
  if (gone.length && had && pl && isAlive(pl) && !w.player.auto) say(w, `A supply line has come apart at ${gone[0]}. What it sent is standing in a yard, and somebody keeps moving it when it rains.`);
  if (!pl || !isAlive(pl)) return;
  const out = outNow(w);
  for (const l of s.lines) {
    const fs = namesOn(w, l), by = perk(fs, 'worn') ?? 1, back = perk(namesOn(w, l, true), 'holds') ? 0 : 2;
    l.j.forEach((x, i) => { x.run = jointWorth(w, l, i, undefined, out, fs) > 0 ? x.run + by : Math.max(0, x.run - back); });
    if (l.mood && l.mood.until <= w.day) l.mood = undefined;
    const way = wayOfLine(w, l), mine = pl.outfitId;
    if (mine === null || way === 'keep') continue;
    if (way === 'sell') for (const id of nearby(w, l)) { const g = w.outfits[id]?.grudges; if (g?.[mine]) g[mine] = Math.max(0, g[mine] - 1); }
    if (way === 'under') {
      const vs = hurting(w, l), sore = new Set(vs.map((v) => v.owner!));
      for (const id of sore) { const o = w.outfits[id]; if (o) (o.grudges ??= {})[mine] = (o.grudges[mine] ?? 0) + UNDER.grudge; }
      const v = vs.find((x) => x.kind !== 'track' && rng.chance(UNDER.gives));
      if (v) { const o = w.outfits[v.owner!]; say(w, `${cap(v.name)} has stopped paying ${o.name}. There was nothing in it any more at your prices. It belongs to nobody now, for as long as nobody notices.`, [o.boss], 3); releaseVenue(w, v); w.metrics.venueChanges++; }
    }
  }
  namesMonthly(c);
  // places that came off a line, if there are more of them now than he can keep his eye on
  const most = handsFor(pl);
  while (s.loose?.length && attention(w) > most) {
    const v = place(w, s.loose.shift()!);
    if (v && inHand(v) && !v.book!.auto && !lineAt(w, v.id)) { letTick(w, v); say(w, `You can't keep your eye on ${v.name} now that it isn't on a line. It ticks over by itself.`); }
  }
  if (attention(w) <= most) s.loose = undefined;
  if (!s.lines.length && !s.loose) w.player.supply = undefined;
}

/** The police have been through one of them. They follow what it sends to the next door, unless whoever carries it is careful. */
export function wireSupply() {
  onRaid((c, v) => {
    const { w } = c, l = lineAt(w, v.id); if (!l) return;
    const i = l.v.indexOf(v.id), next: string[] = [], fs = namesOn(w, l, true), holds = perk(fs, 'holds'), quiet = perk(fs, 'quiet');
    shaken(w, l);
    for (const k of [i - 1, i]) {
      const x = l.j[k]; if (!x) continue;
      const who = carrier(w, l, k), o = place(w, l.v[k === i ? i + 1 : i - 1]);
      if (!holds) x.run = Math.floor(x.run / 2);
      if (o && !quiet && !(who && skill(who, 'discretion') >= 11)) { o.heat = Math.min(100, o.heat + 10); next.push(o.name); }
    }
    if (l.load && l.load.at === i) { l.load = undefined; l.rest = w.day + 90; }
    if (next.length) say(w, `They found a receipt at ${v.name}, and followed it. There's a car outside ${next.join(' and another outside ')} now.`);
  });
}
