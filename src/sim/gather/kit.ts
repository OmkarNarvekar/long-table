// A room full of people, and the player walking through it: weddings, wakes, the street feast, Christmas at the old man's, and
// a party of his own. It is made of three lists. ROOMS says what each kind of evening looks like and where people stand in it
// (rooms.ts). BEATS are the things that happen there, each from something real between two people in the room (beats.ts,
// beats2.ts). And the people are the city's own, picked for whose evening it is and for what they have to do with the player
// (guests.ts). Going over to somebody opens an ordinary sit-down (talk/), so whatever can be said across a table can be said
// here, only shorter, and with other people listening.
import type { Person, Room, RoomBeat, RoomKind, TalkMove, World } from '../types';
import { feel, getRel, hatred, isAlive, P, skill, type Ctx } from '../world';
import { rankValue } from '../outfits';
import { sum } from '../talk/places';

export interface RoomDef {
  kind: RoomKind;
  /** How many things there is time for, and what it takes out of the day. */
  turns: number; hours: number;
  spots: { key: string; label: (w: World, r: Room) => string }[];
  /** Where whoever's evening it is stands, and where the player comes in. */
  host: string; door: string;
  /** Somewhere nobody can hear, for a word outside. */
  aside: string;
  scene: (c: Ctx, me: Person, r: Room) => string;
  /** Whoever's evening it is sees the player come in. */
  greet: (c: Ctx, host: Person, me: Person, r: Room) => string;
  /** Small things that happen in the room. */
  air: (w: World, r: Room) => readonly (string | false)[];
  coats: (w: World, r: Room) => readonly (string | false)[];
}
export const ROOMS = {} as Record<RoomKind, RoomDef>;
export function registerRooms(list: RoomDef[]) { for (const d of list) ROOMS[d.kind] = d; }

export interface BeatDef {
  k: string;
  kinds?: RoomKind[];
  /** 0 when there is nothing true to make it of. */
  weight: (w: World, me: Person, r: Room) => number;
  /** It happens: write it, and say who it is about. */
  open: (c: Ctx, me: Person, r: Room) => Omit<RoomBeat, 'k'> | void;
  answers: (w: World, me: Person, r: Room, b: RoomBeat) => TalkMove[];
  run: (c: Ctx, me: Person, r: Room, b: RoomBeat, key: string, sub?: string) => void;
}
export const BEATS: Record<string, BeatDef> = {};
export function registerBeats(list: BeatDef[]) { for (const d of list) BEATS[d.k] = d; }

// ---------------------------------------------------------------- writing it down

export const tell = (r: Room, text: string) => { const s = text.replace(/ {2,}/g, ' ').trim(); if (s) r.lines.push({ by: 'room', text: s }); };
export const says = (r: Room, x: Person, text: string) => { r.lines.push({ by: 'him', who: x.id, text }); };
export const does = (r: Room, text: string) => { r.lines.push({ by: 'you', text }); };
const PAST: Record<string, string> = {
  get: 'got', take: 'took', say: 'said', stay: 'stayed', lift: 'lifted', answer: 'answered', have: 'had', let: 'let', go: 'went', send: 'sent', stand: 'stood', give: 'gave', walk: 'walked', meet: 'met', shut: 'shut', cough: 'coughed', wait: 'waited',
  tell: 'told', shake: 'shook', sit: 'sat', keep: 'kept', find: 'found', look: 'looked', pay: 'paid', offer: 'offered', hold: 'held', pull: 'pulled', pick: 'picked', ask: 'asked', arrange: 'arranged', see: 'waited to see',
};
/** What he chose, as it is told afterwards: "Shake your head, and sit down" is "You shook your head, and sat down." */
export function past(label: string): string {
  const s = label.replace(/\s*\([^)]*\)$/, '').trim();
  if (/^["“]/.test(s)) { const q = s.replace(/[”"]$/, ''); return `${q}${/[.!?,]$/.test(q) ? '' : ','}” you said.`; }
  const t = s.replace(/^\w+/, (v) => PAST[v.toLowerCase()] ?? v.toLowerCase()).replace(/( and )(\w+)/g, (_m, a: string, v: string) => a + (PAST[v] ?? v))
    .replace(/\bisn't\b/g, "wasn't").replace(/\bis\b/g, 'was').replace(/\bare\b/g, 'were').replace(/\bhas been\b/g, 'had been').replace(/\bwill\b/g, 'would').replace(/'ll\b/g, "'d").replace(/\bcan\b/g, 'could').replace(/\bwants\b/g, 'wanted').replace(/\bsees\b/g, 'saw');
  return `You ${t}${/[.!?”]$/.test(t) ? '' : '.'}`;
}
/** A Jewish house buries its dead the next day and sits for a week: no box in the room, no flowers, no undertaker, and everybody brings food. */
export const shiva = (w: World, r: Room) => r.kind === 'wake' && P(w, r.host)?.heritage === 'jewish';
/** Who says the prayers for them. */
export const cleric = (h: Person | undefined) => (h?.heritage === 'jewish' ? 'the rabbi' : h?.heritage === 'black' ? 'the reverend' : h?.heritage === 'chinese' ? 'the old man with the incense' : 'the priest');
/** They know each other already: the same outfit, or something remembered between them. */
export const met = (w: World, a: Person, b: Person) => (a.outfitId !== null && a.outfitId === b.outfitId) || a.houseId === b.houseId || !!getRel(w, a.id, b.id)?.mems.length || !!getRel(w, b.id, a.id)?.mems.length;
/** One of several that has not been used this evening. */
export const fresh = (c: Ctx, r: Room, xs: string[]): string => { const ys = xs.filter((s) => !r.lines.some((l) => l.text.startsWith(s.slice(0, 24)))); return c.rng.pick(ys.length ? ys : xs); };
/** One of several, and none of them a second time until all of them have been used, over however many years. An entry that does
 *  not fit tonight is false, so that the rest keep their places in the list. */
export function turns(c: Ctx, key: string, xs: readonly (string | false | undefined)[]): string {
  const marks = (c.w.player.marks ??= {}), k = `turn:${key}`, fits = xs.map((s, i) => (s ? i : -1)).filter((i) => i >= 0);
  let free = fits.filter((i) => !((marks[k] ?? 0) & (1 << i)));
  if (!free.length) { marks[k] = 0; free = fits; }
  const i = c.rng.pick(free);
  marks[k] = (marks[k] ?? 0) | (1 << i);
  return xs[i] as string;
}
export const take = (r: Room, text: string) => { if (text && !r.got.includes(text)) r.got.push(text); };
export const mv = (key: string, label: string, hint?: string, off?: string, subs?: TalkMove[]): TalkMove => ({ key, label, hint, ...(off ? { req: off, off: true } : {}), ...(subs ? { subs } : {}) });

// ---------------------------------------------------------------- who is there

export const roomOf = (w: World): Room | undefined => w.player.room;
export const hostOf = (w: World, r: Room): Person | undefined => { const h = P(w, r.host); return isAlive(h) ? h : undefined; };
export const spotOf = (r: Room, id: number) => r.guests.find((g) => g.id === id)?.spot;
export function there(w: World, r: Room, spot?: string): Person[] {
  const out: Person[] = [];
  for (const g of r.guests) { const x = P(w, g.id); if (!g.gone && isAlive(x) && (!spot || g.spot === spot)) out.push(x); }
  return out;
}
export const isThere = (r: Room, id: number | undefined) => id !== undefined && r.guests.some((g) => g.id === id && !g.gone);
export function put(r: Room, id: number, spot: string) { const g = r.guests.find((q) => q.id === id); if (g) { g.spot = spot; g.gone = false; } else r.guests.push({ id, spot }); }
export function goes(r: Room, id: number) { const g = r.guests.find((q) => q.id === id); if (g) g.gone = true; }
/** Two of them who have something between them, the worst pair in the room first. The player is not one of them. */
export function sorePair(w: World, r: Room, least = 24): { a: Person; b: Person; h: number } | undefined {
  const xs = there(w, r);
  let best: { a: Person; b: Person; h: number } | undefined;
  for (const a of xs) for (const b of xs) if (a.id !== b.id && a.houseId !== b.houseId) { const h = hatred(w, a.id, b.id); if (h >= least && h > (best?.h ?? 0)) best = { a, b, h }; }
  return best;
}

// ---------------------------------------------------------------- odds

export const lim = (v: number, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, v));
export const chance = (n: number) => lim(n, 0.08, 0.95);
export const word = (p: number) => (p >= 0.8 ? 'Near certain' : p >= 0.62 ? 'Good odds' : p >= 0.45 ? 'Even odds' : p >= 0.3 ? 'Long odds' : 'A long shot');
/** How the player carries himself in a room, against an ordinary one: about 0.5 for a man of no weight and no charm. */
export const presence = (me: Person) => 0.5 + (skill(me, 'presence') - 8) * 0.03 + me.standing * 0.002;
export const nerve = (me: Person) => 0.5 + (skill(me, 'nerve') - 8) * 0.03 + me.standing * 0.001;
export const wits = (me: Person, x?: Person) => 0.5 + (skill(me, 'cunning') - (x ? skill(x, 'cunning') : 9)) * 0.03;
export const above = (me: Person, x: Person) => me.outfitId !== null && me.outfitId === x.outfitId && rankValue(x.rank) > rankValue(me.rank);
export const likes = (w: World, a: Person, b: Person) => feel(w, a.id, b.id).affection;
/** What a man of the player's place puts in an envelope for an evening like this: neither thin nor fat. */
const ENVELOPE: Record<string, number> = { boss: 300, underboss: 160, consigliere: 140, capo: 90, soldier: 30, associate: 12 };
export const fair = (w: World, me: Person) => sum(w, ENVELOPE[me.rank] ?? 10);
