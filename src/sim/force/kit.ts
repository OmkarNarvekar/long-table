// The Department: the biggest outfit in the city, and the only one nobody beats. It has a boss with a chair, captains who
// hold ground, men who want to move up, and money that goes upstairs every month. A house lives next to it. This folder is how.
//
//   kit.ts       who is who, the three sides, what things cost, and the limits that keep it a game
//   precinct.ts  the captains: what they need, the raids, the terms a house can have with one, and what breaks them
//   collar.ts    what a captain can be given, and services.ts what he can be asked for
//   moves.ts     what can be done to a policeman, and what comes of it; hunt.ts is what comes of a dead one
//   chair.ts     the fight for the commissioner's chair
//   feds.ts      the other gang with badges, and what a house can do between the two
//   arcs.ts      the three long stories (they live in threads/: file, squad, blue)
//   response.ts  how fast they come when somebody telephones (the work asks this)
//   letters.ts, view.ts, cmds.ts   what the player reads, sees and does (the page is ui/screens/Law.tsx)
//
// Two rules hold everywhere. The Department cannot be wiped out: a chair that is emptied is filled, by somebody who
// remembers how. And it may not bury the player: one blow, then a breath (BREATH), never more than a third of his places
// shut at once (SHUT), and only one large thing at a time (bigMatter).
import { yearOf } from '../calendar';
import { anew } from '../again';
import type { ForceSide, ForceState, Outfit, Person, Precinct, Seat, Venue, World } from '../types';
import { chron, feel, has, isAlive, isInside, P, type Ctx } from '../world';
import { infl } from '../kit';
import { He, he, him, his } from '../text';
import { tidy } from '../prose';
import { delegated } from '../events';
import { holderOf, seatOpen, seatsOf } from '../seats';
import { venuesOf } from '../street';
import { crackdownOn } from '../crackdown';
import { addHeat } from '../law';
import { bookWords, favoursOwedBy, holderOf as sideHolder } from '../favours';

export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
export const lim = (v: number, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, v));
const SHE: Record<string, string> = { he: 'she', his: 'her', him: 'her', He: 'She', His: 'Her', Him: 'Her' };
/** Words about one policeman, for when the policeman is a woman. Only for a line that has no other man in it. */
export const ofHer = (p: Person, s: string) => (p.sex === 'f' ? s.replace(/\b(he|his|him)\b/gi, (x) => SHE[x] ?? x) : s);
export const money = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`;
/** One of several tellings of the same thing: of the ones that are so today, one that the player has gone longest without. What is remembered is its
 *  place in the list, so a telling that isn't so today is left in as `false`. */
export function telling(c: Ctx, key: string, list: readonly (false | (() => string))[]): string {
  const at = anew(c, `fp:${key}`, list.flatMap((one, i) => (one ? [`${i}`] : [])));
  return (list[Number(at)] as () => string)();
}
export const me = (w: World): Person => w.people[w.player.charId];

export const forceOf = (w: World): ForceState => (w.force ??= { pre: {}, dead: [], sore: {}, log: [] });

// ---------------------------------------------------------------- the player's side of the table

export interface Mine { p: Person; o: Outfit; /** He speaks for the whole outfit. */ top: boolean }
/** The player, if he is a man the police would bother with: alive, at large, in an outfit, and playing his own hand. */
export function mine(w: World): Mine | undefined {
  const p = me(w);
  if (w.player.auto || !p || !isAlive(p) || p.outfitId === null || p.rank === 'none' || isInside(w, p)) return undefined;
  const o = w.outfits[p.outfitId];
  return o && !o.dissolved ? { p, o, top: p.rank === 'boss' || p.rank === 'underboss' || p.rank === 'consigliere' } : undefined;
}
/** The player keeps the police himself, and has not handed them to somebody. */
export const handles = (w: World): boolean => !!mine(w) && !delegated(w, 'seats');

/** Is this place his to answer for? */
export function answersFor(w: World, m: Mine, v: Venue): boolean {
  if (v.owner !== m.o.id) return false;
  return m.top || v.manager === m.p.id || v.partner === m.p.id || (m.p.rank === 'capo' && P(w, v.manager)?.capo === m.p.id);
}
export const running = (w: World, v: Venue) => !!v.racket && v.owner !== undefined && !(v.closedUntil && v.closedUntil > w.day);

// ---------------------------------------------------------------- precincts

const maps = new WeakMap<Seat[], (Seat | undefined)[]>();
/** The captain's desk that covers a neighbourhood. */
export function deskAt(w: World, hood: number): Seat | undefined {
  const all = seatsOf(w);
  let m = maps.get(all);
  if (!m) { m = []; for (const s of all) if (s.kind === 'captain') for (const h of s.hoods) m[h] = s; if (all.length) maps.set(all, m); }
  return m[hood];
}
export const desks = (w: World): Seat[] => seatsOf(w).filter((s) => s.kind === 'captain');
export const deskById = (w: World, id: number | string | undefined): Seat | undefined => (id === undefined ? undefined : seatsOf(w).find((s) => s.id === Number(id)));
/** "the 9th" */
export const house9 = (s: Seat): string => `the ${/(\d+\w\w)/.exec(s.title)?.[1] ?? 'precinct'}`;
export const chair = (w: World): Seat | undefined => seatsOf(w).find((s) => s.kind === 'commissioner');
export const POLICE_SEATS = new Set(['commissioner', 'captain', 'vice', 'detectives']);

/** Some of them are comfortable when you meet them, and some have had a bad year already. */
const settle = (s: Seat, h: Person | undefined, old?: Precinct): Precinct => ({ who: s.holder ?? -1, need: 34 + ((s.holder ?? 0) * 7 + s.id * 13) % 38 + (h && has(h, 'climber') ? 10 : 0), beat: old?.beat, sarge: old?.sarge, last: old?.last });
/** One precinct's own page, opened afresh when the captain changes. */
export function preOf(w: World, s: Seat): Precinct {
  const f = forceOf(w), x = f.pre[s.id];
  return x && x.who === s.holder ? x : (f.pre[s.id] = settle(s, holderOf(w, s), x));
}
/** The same, to look at. Changes nothing. */
export function seePre(w: World, s: Seat): Precinct {
  const x = w.force?.pre[s.id];
  return x && x.who === s.holder ? x : settle(s, holderOf(w, s), x);
}
/** The terms the player's outfit has with this captain. */
export function dealOf(w: World, s: Seat | undefined) {
  if (!s) return undefined;
  const d = seePre(w, s).deal, p = me(w);
  return d && p && d.outfit === p.outfitId ? d : undefined;
}

export interface Ground { s: Seat; places: Venue[]; home: boolean }
/** The precincts he lives or works in: where he has most to lose first, and his own street among them. */
export function groundOf(w: World, m: Mine): Ground[] {
  const by = new Map<number, Ground>();
  const at = (hood: number) => { const s = deskAt(w, hood); if (!s) return undefined; let g = by.get(s.id); if (!g) by.set(s.id, (g = { s, places: [], home: false })); return g; };
  for (const v of venuesOf(w, m.o)) if (v.racket && answersFor(w, m, v)) at(v.hood)?.places.push(v);
  const h = at(m.p.hood); if (h) h.home = true;
  return [...by.values()].sort((a, b) => b.places.length - a.places.length || (b.home ? 1 : 0) - (a.home ? 1 : 0) || a.s.id - b.s.id);
}
/** What an outfit has open on a captain's ground. */
export const placesOn = (w: World, oid: number, s: Seat): Venue[] => w.venues.filter((v) => v.owner === oid && s.hoods.includes(v.hood) && running(w, v));

// ---------------------------------------------------------------- the three sides

export const SIDE: Record<ForceSide, { name: string; one: string; lives: string }> = {
  friday: { name: 'the Friday men', one: 'a Friday man', lives: 'Friday is when the envelopes come. They have boats, and brothers-in-law with contracts, and they want nothing to change.' },
  front: { name: 'the Front Page', one: 'a Front Page man', lives: 'They count arrests the way other men count money. They know every photographer by his first name.' },
  school: { name: 'the Sunday School', one: 'a Sunday School man', lives: 'They live on their pay and iron their own shirts. The others lower their voices when they come in.' },
};
/** Which side a policeman is on. Nobody signs anything: it can be seen from how he lives. */
export function sideOf(p: Person): ForceSide {
  if (has(p, 'honest')) return 'school';
  if (has(p, 'climber') || (p.role === 'detective' && !has(p, 'crooked'))) return 'front';
  return 'friday';
}
/** Whose turn it is downtown. */
export function chairSide(w: World): ForceSide {
  const s = chair(w), h = s && holderOf(w, s);
  return h ? sideOf(h) : 'friday';
}
/** What the city's weather does with each of them in the chair. */
export const WEATHER: Record<ForceSide, { need: number; money: number; line: string }> = {
  friday: { need: 0.75, money: 1, line: 'Captains are left alone as long as Friday comes. Envelopes are easy to pass, and some of his detectives have gone into business for themselves.' },
  front: { need: 1.35, money: 1, line: 'He wants numbers, and every captain in the city is short of an arrest. A man who can supply one has never been so popular.' },
  school: { need: 1, money: 1.35, line: 'Captains are moved about before they can make friends. An envelope costs more, and is refused more often.' },
};
export function sideCounts(w: World): Record<ForceSide, number> {
  const n = { friday: 0, front: 0, school: 0 };
  for (const s of seatsOf(w)) if (POLICE_SEATS.has(s.kind)) { const h = holderOf(w, s); if (h) n[sideOf(h)]++; }
  return n;
}

// ---------------------------------------------------------------- how big it is

const COUNT: [number, number][] = [[1920, 980], [1930, 1740], [1945, 1480], [1960, 2360], [1974, 3020], [1981, 2210], [2000, 3930], [2019, 3540]];
/** Men and women on the force. */
export function headcount(w: World): number {
  const y = yearOf(w.day);
  for (let i = 1; i < COUNT.length; i++) if (y <= COUNT[i][0]) { const [a, m] = COUNT[i - 1], [b, n] = COUNT[i]; return Math.round((m + (n - m) * ((y - a) / (b - a))) / 10) * 10; }
  return COUNT[COUNT.length - 1][1];
}
/** What goes up the stairs in a month, across the whole city: the envelopes that are known, and the ones that are only talked about. */
export function pad(w: World): number {
  let n = 0;
  for (const s of seatsOf(w)) if (POLICE_SEATS.has(s.kind)) for (const k in s.payroll) n += s.payroll[k];
  const bent = desks(w).filter((s) => { const h = holderOf(w, s); return h && sideOf(h) === 'friday'; }).length;
  return Math.round((n * 1.6 + bent * 900 * infl(w)) / 100) * 100;
}

// ---------------------------------------------------------------- money

/** A price in this year's dollars, rounded as a man would say it. */
export function cost(w: World, n: number): number { const v = n * infl(w), st = v >= 2000 ? 100 : v >= 400 ? 50 : v >= 80 ? 10 : 5; return Math.max(5, Math.round(v / st) * st); }
/** The man who runs the outfit pays from the outfit; anybody else pays from his pocket. */
const purse = (m: Mine) => m.p.rank === 'boss' || m.p.rank === 'underboss';
export function short(w: World, n: number): string | undefined {
  const m = mine(w);
  if (!m) return 'Not now.';
  return (purse(m) ? Math.max(m.p.wealth, m.o.cash + Math.max(0, m.o.clean)) : m.p.wealth) < n ? `You do not have ${money(n)}.` : undefined;
}
export function spend(w: World, n: number, line: string) {
  const m = mine(w);
  if (!m || n <= 0) return;
  if (purse(m) && m.o.cash + Math.max(0, m.o.clean) >= n) { const d = Math.min(n, Math.max(0, m.o.cash)); m.o.cash -= d; m.o.clean -= n - d; }
  else m.p.wealth -= n;
  (w.ledger ??= []).push({ day: w.day, line, amount: -Math.round(n) });
}

// ---------------------------------------------------------------- who may speak to whom

const STEP: Record<string, number> = { none: -1, associate: 0, soldier: 1, capo: 2, consigliere: 3, underboss: 3, boss: 3 };
/** Like deals with like: a boy with the man on the beat, a made man with the captain, a capo with the squads, and the chair with the head of the house. */
export function tooSmall(p: Person, kind: string): string | undefined {
  const r = STEP[p.rank] ?? -1;
  if (kind === 'commissioner') return r >= 3 ? undefined : 'The commissioner does not know your name. He knows your boss\'s.';
  if (kind === 'vice' || kind === 'detectives') return r >= 2 ? undefined : 'A squad downtown talks to a capo, or to nobody.';
  if (kind === 'captain') return r >= 1 ? undefined : 'A captain does not sit down with an associate. His sergeant might.';
  return undefined;
}

// ---------------------------------------------------------------- what he is like

/** One thing everybody at the house knows about him. It reads after "He". */
const QUIRKS: ((p: Person) => string)[] = [
  (p) => `keeps two canaries in ${his(p)} office and says good morning to them before ${he(p)} says it to the sergeant`,
  () => 'owns half a racehorse, and the horse has never once come in',
  (p) => `has been writing a novel for eleven years, about a police captain, and ${he(p)} asks people what they think of it`,
  (p) => `chews parsley all day for ${his(p)} breath, and there is always some on ${his(p)} teeth`,
  (p) => `has six daughters, and a low opinion of everybody who ever married one`,
  (p) => `builds ships in bottles at ${his(p)} desk, and will not be spoken to while the mast is going up`,
  (p) => `writes everything in green ink so that nobody can say later it was somebody else`,
  (p) => `won't sit with ${his(p)} back to a window, and has had the desk moved four times`,
  (p) => `eats a boiled egg at eleven and a boiled egg at three, and writes both of them down`,
  (p) => `sings bass in the police glee club, and hums the bass part when ${he(p)} is lying`,
  (p) => `has a set of teeth that doesn't fit, and takes them out to think`,
  (p) => `wears a hairpiece that forty men have sworn never to mention`,
  (p) => `feeds the precinct cat off ${his(p)} own fork, and uses the fork after`,
  (p) => `calls everybody by the wrong name on purpose, to see who will correct ${him(p)}`,
  (p) => `has never been seen to pay for a haircut, and has a great many haircuts`,
  (p) => `keeps a photograph on ${his(p)} desk facing outwards, so that you look at the children while ${he(p)} looks at you`,
  (p) => `reads the obituaries first, with a pencil`,
  (p) => `polishes ${his(p)} own shoes, at ${his(p)} desk, while you talk`,
];
export const quirkOf = (p: Person): string => QUIRKS[p.id % QUIRKS.length](p);
/** Has the player not been told yet what this one is like? */
export const odd = (w: World, p: Person): boolean => w.player.marks?.[`odd:${p.id}`] === undefined;
/** What he is like, as a sentence with a space after it, and only once: whoever has heard about the canaries knows about the canaries. */
export function oddity(w: World, p: Person): string { if (!odd(w, p)) return ''; (w.player.marks ??= {})[`odd:${p.id}`] = w.day; return `${He(p)} ${quirkOf(p)}. `; }
/** What he is called to his face. */
export const callHim = (p: Person | undefined): string => (p ? `Captain ${p.last}` : 'the captain');

// ---------------------------------------------------------------- how he sees you

/** The open debt a policeman owes the player, if there is one. The book of favours keeps it (favours.ts). */
export function owes(w: World, cop: Person) {
  const you = w.player.charId, house = w.player.houseId;
  return favoursOwedBy(w, cop.houseId).filter((f) => f.debtor === cop.id && (f.creditor === you || f.creditorHouse === house)).sort((a, b) => WT[b.size] - WT[a.size])[0];
}
/** The open debt the player owes this man, if there is one. */
export const youOwe = (w: World, q: Person) => favoursOwedBy(w, w.player.houseId).find((f) => f.creditor === q.id && sideHolder(w, f.debtor, f.debtorHouse)?.id === w.player.charId);
/** The same in words: what he did, and that it is still owed. */
export function oweLine(w: World, q: Person): string | undefined {
  const f = youOwe(w, q), z = q.sex === 'f';
  return f && `${z ? 'She' : 'He'} ${bookWords(f.what, P(w, f.debtor), w.player.charId)}. You owe ${z ? 'her' : 'him'} for it.`;
}
const WT = { small: 1, large: 2, life: 3 } as const;
export const covers = (size: 'small' | 'large' | 'life') => ({ small: 22, large: 48, life: 100 })[size];

/** A chance, as the dossier says it. */
export const oddsOf = (p: number): string => (p >= 0.8 ? 'near certain' : p >= 0.62 ? 'good odds' : p >= 0.45 ? 'even odds' : p >= 0.3 ? 'long odds' : 'a long shot');

/** How far he trusts the player, 0 to 100: by their terms if they have any, by how he feels if not. */
export function trustIn(w: World, cop: Person, s?: Seat): number {
  const d = s && dealOf(w, s);
  const f = feel(w, cop.id, w.player.charId);
  const warm = f.affection * 0.25 + f.trust * 0.3 + f.respect * 0.1;
  return lim(d ? d.trust + warm * 0.3 : 22 + warm + (owes(w, cop) ? 12 : 0));
}
export const trustWord = (n: number, p?: Person) => { const z = p?.sex === 'f'; return n >= 80 ? 'would do most things for you' : n >= 60 ? `trusts you, with one hand on ${z ? 'her bag' : 'his wallet'}` : n >= 40 ? 'does business with you' : n >= 20 ? 'is careful around you' : 'would sell you for a good headline'; };
export const needWord = (n: number, p?: Person) => { const z = p?.sex === 'f', H = z ? 'She' : 'He'; return n >= 80 ? `${H} has to have an arrest this month` : n >= 60 ? `Downtown has started ringing ${z ? 'her' : 'him'}` : n >= 35 ? `${z ? 'Her' : 'His'} numbers are thin` : `${H} has all the arrests ${z ? 'she' : 'he'} needs`; };

// ---------------------------------------------------------------- where the player's outfit stands with them

export const LADDER: { at: number; key: string; label: string; line: string }[] = [
  { at: 0, key: 'alone', label: 'Left alone', line: 'Your name does not come up downtown. A captain raids you only when he has nobody else.' },
  { at: 15, key: 'watched', label: 'Watched', line: 'There is a folder with your name on it. It is thin, and somebody else\'s lunch is on top of it.' },
  { at: 35, key: 'leaned', label: 'Leaned on', line: 'The folder has a man of its own. Enough noise now, and somebody will be given an office and a squad.' },
  { at: 55, key: 'wanted', label: 'Wanted', line: 'They have your photograph on a wall, with string. A squad is a matter of months unless it goes quiet.' },
  { at: 75, key: 'hunted', label: 'Hunted', line: 'Every detective who wants to be a captain wants you first.' },
];
export function rungOf(heat: number): number { let r = 0; LADDER.forEach((x, i) => { if (heat >= x.at) r = i; }); return r; }

// ---------------------------------------------------------------- the limits

/** Days they leave the player's outfit in peace after a blow. */
export const BREATH = 120;
/** The most of the player's places they may have shut at once. */
export const SHUT = 0.35;
export function shutShare(w: World, o: Outfit): number {
  const vs = venuesOf(w, o).filter((v) => v.racket);
  return vs.length ? vs.filter((v) => v.closedUntil !== undefined && v.closedUntil > w.day).length / vs.length : 0;
}
/** The one large thing the police have on with the player's outfit. There is never a second. */
export function bigMatter(w: World, o: Outfit): 'crackdown' | 'hunt' | 'squad' | 'file' | undefined {
  if (crackdownOn(w, o.id) || w.brew?.outfit === o.id) return 'crackdown';
  if (w.force?.hunt && !w.force.hunt.ended) return 'hunt';
  for (const t of w.threads ?? []) if (!t.done && (t.kind === 'squad' || t.kind === 'file')) return t.kind;
  return undefined;
}
/** The day they may come at the player's outfit again. */
export const calmUntil = (w: World): number => (w.force?.breath !== undefined ? w.force.breath + BREATH : 0);
/** May a captain kick in the player's outfit's doors this month? */
export function mayHit(w: World, o: Outfit): boolean {
  const p = me(w);
  if (w.player.auto || !p || p.outfitId !== o.id) return true;
  return w.day >= calmUntil(w) && shutShare(w, o) < SHUT && !crackdownOn(w, o.id);
}
export const struck = (w: World) => { forceOf(w).breath = w.day; };

// ---------------------------------------------------------------- the book

/** A line for the Department's own page: only what the player would hear. */
export function note(w: World, text: string, seat?: number) {
  const f = forceOf(w);
  f.log.push({ day: w.day, text: tidy(text), seat });
  if (f.log.length > 40) f.log.splice(0, f.log.length - 40);
}
export function paper(w: World, text: string, people: (Person | undefined)[], weight = 2, pub = true, head?: string, kind = 'law') {
  const ps = people.filter((p): p is Person => !!p);
  chron(w, { kind, head, text: tidy(text), people: ps.map((p) => p.id), houses: [...new Set(ps.map((p) => p.houseId))], weight, public: pub });
}
export const soreOf = (w: World, oid: number | null | undefined): number => (oid === null || oid === undefined ? 0 : w.force?.sore[oid] ?? 0);
export function addSore(w: World, oid: number | null | undefined, n: number) { if (oid === null || oid === undefined) return; const f = forceOf(w); f.sore[oid] = lim((f.sore[oid] ?? 0) + n); }

/** Taken in for a few weeks: a cell at the precinct, then the island while somebody finds the papers. */
export function pinch(c: Ctx, p: Person, days: number): boolean {
  const { w } = c;
  if (!isAlive(p) || isInside(w, p)) return false;
  p.prisonUntil = w.day + days;
  addHeat(p, 6);
  w.metrics.arrests++;
  return true;
}
export { seatOpen, seatsOf, holderOf };
