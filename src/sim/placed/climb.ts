// Getting in, getting on and coming down. Nobody is put on a ladder who couldn't be there, and nobody is made anything on the day that it
// is asked for: his name goes on a list, and the list is read out in a couple of months. What the player does in between is the game.
import type { Ladder, Person, Placed, Seat, World } from '../types';
import { age, bumpGen, chron, ensureIndex, has, hatred, isAlive, isInside, kinWord, P, remember, skill, type Ctx } from '../world';
import { promote } from '../gen';
import { step } from '../career';
import { SEAT_DEFS } from '../data/seats';
import { fillSeat, officeName, touchHolds, vacate, WOMEN_FROM } from '../seats';
import { leaveLife } from '../scenekit';
import { livingOf } from '../livings';
import { deskAt, forceOf, preOf } from '../force/kit';
import { under } from '../data/rackets';
import { venuesOf } from '../street';
import { He, he, him, his, nm } from '../text';
import { LADDERS, type Rung } from './data';
import { atLarge, friendsIn, holderOf, holdOn, ladderOf, lim, man, many, MOST, move, nextOf, note, outfit, over, placed, placedAs, price, rungOf, seatOfPerson, seatOpen, seatsOf, serves, spend, stateOf, tieTo, warmth, you, YEAR, yearsAt, yours, yr } from './kit';

// ---------------------------------------------------------------- who could go

export type From = 'family' | 'friend' | 'crew' | 'known' | 'street';
export interface Hopeful { p: Person; from: From; what: string }
/** Everybody whom the player could put forward: his family, his friends, his own men, whoever owes him, and a few from his streets who are looking for a start. */
export function hopefuls(w: World): Hopeful[] {
  const me = you(w), out: Hopeful[] = [], o = outfit(w), guys = new Set(w.player.guys ?? []), top = me.rank === 'boss' || me.rank === 'underboss' || me.rank === 'consigliere';
  for (const id of ensureIndex(w).alive) {
    const p = w.people[id];
    if (p.id === me.id || placedAs(w, id) || !atLarge(w, p)) continue;
    const a = age(w, p); if (a < 17 || a > 60) continue;
    const life = p.outfitId !== null && p.rank !== 'none';
    if (life && (p.outfitId !== o?.id || p.rank === 'boss' || p.rank === 'underboss' || p.rank === 'consigliere')) continue;
    const from: From | undefined = life ? (top || guys.has(id) || p.capo === me.id || p.sponsor === me.id || p.pledge?.to === me.id || kinWord(w, me, p) ? 'crew' : undefined)
      : kinWord(w, me, p) ? 'family' : me.friends?.includes(id) ? 'friend' : w.rels[`${id}>${me.id}`] && warmth(w, p) >= 28 ? 'known' : undefined;
    if (from && (LADDER_LIST.some((k) => !blockFor(w, p, k)) || alreadyIn(w, p))) out.push({ p, from, what: tieTo(w, p) });
  }
  // and a few who are looking for a start: from his own streets, and then his own sort of people from the next ones. Two are the quickest of them, and
  // the rest have the most doors open to them, since in the early years most are shut to a woman
  const have = new Set(out.map((h) => h.p.id)), near = (p: Person) => (p.hood === me.hood ? 2 : p.heritage === me.heritage ? 1 : 0), doors = new Map<number, number>(), street: Person[] = [];
  for (const id of ensureIndex(w).alive) {
    const p = w.people[id]; if (have.has(id) || id === me.id || p.outfitId !== null || p.houseId === me.houseId || !near(p) || p.role === 'homemaker' || placedAs(w, id)) continue;
    const a = age(w, p); if (a < 18 || a > 26 || !atLarge(w, p) || alreadyIn(w, p)) continue;
    const n = LADDER_LIST.filter((k) => !blockFor(w, p, k)).length; if (n) { doors.set(id, n); street.push(p); }
  }
  street.sort((a, b) => near(b) - near(a) || wits(b) - wits(a) || a.id - b.id);
  const keen = street.slice(0, 2), free = street.slice(2, 40).sort((a, b) => doors.get(b.id)! - doors.get(a.id)! || near(b) - near(a) || wits(b) - wits(a) || a.id - b.id).slice(0, 5);
  for (const p of [...keen, ...free]) out.push({ p, from: 'street', what: p.hood === me.hood ? 'from your streets, looking for a start' : `from ${w.hoods[p.hood]?.name ?? 'the next streets'}, looking for a start` });
  const order: From[] = ['family', 'friend', 'crew', 'known', 'street'];
  return out.sort((a, b) => order.indexOf(a.from) - order.indexOf(b.from) || warmth(w, b.p) - warmth(w, a.p) || a.p.id - b.p.id);
}
const LADDER_LIST = Object.keys(LADDERS) as Ladder[];
const wits = (p: Person) => skill(p, 'cunning') + skill(p, 'acumen') + skill(p, 'presence');

/** Somebody who is on a ladder already, without the player's help, and where. */
const ROLE_AT: Record<string, [Ladder, number]> = { patrolman: ['police', 1], sergeant: ['police', 2], detective: ['police', 3], lawyer: ['law', 1], prosecutor: ['law', 2], unionman: ['union', 1], reporter: ['press', 1], guard: ['prison', 0] };
const STEP_AT: Record<Ladder, number[]> = { police: [0, 1, 3, 3], law: [0, 1, 2, 3], politics: [0, 1, 2, 2], union: [0, 1, 2, 3], press: [0, 1, 2, 2], prison: [0, 1, 2, 2] };
export function alreadyIn(w: World, p: Person): { path: Ladder; rung: number } | undefined {
  const s = seatOfPerson(w, p.id);
  if (s) { for (const k of LADDER_LIST) { const i = LADDERS[k].rungs.findIndex((r) => r.seat === s.kind); if (i >= 0) return { path: k, rung: i }; } return undefined; }
  if (p.career && !p.career.mine) return { path: p.career.path, rung: STEP_AT[p.career.path][Math.min(3, p.career.step)] };
  const r = ROLE_AT[p.role]; return r && { path: r[0], rung: r[1] };
}

/** Why he couldn't go in at the bottom of this ladder, if he couldn't. */
export function blockFor(w: World, p: Person, path: Ladder): string | undefined {
  const d = LADDERS[path], a = age(w, p), y = yr(w), sworn = p.outfitId !== null && p.rank !== 'none' && p.rank !== 'associate';
  if (a < d.age[0]) return `Too young. They take them at ${d.age[0]}.`;
  if (a > d.age[1]) return `Too old. They stop at ${d.age[1]}.`;
  if (p.sex === 'f' && y < WOMEN_FROM[path]) return 'They don’t take women yet.';
  if (sworn && !d.sworn) return `${He(p)} has sworn to something else already.`;
  if (d.prints && (has(p, 'raisedinside') || (p.heat ?? 0) >= 30 || p.secrets.some((s) => s.kind === 'record' && s.knownBy.length > 1))) return 'They’d take fingerprints, and they’d know them.';
  if (seatOfPerson(w, p.id) || p.role === 'priest' || p.role === 'bishop') return `${He(p)} has a calling already.`;
  if ((p.career && !p.career.mine && p.career.step > 0) || (ROLE_AT[p.role] && ROLE_AT[p.role][0] !== path && p.role !== 'guard')) return `${He(p)} has gone another way.`;
  return undefined;
}

// ---------------------------------------------------------------- the ways in

export type Way = 'exam' | 'fee' | 'word';
/** How hard the door is for his people, and easier for each one of them who is through it. */
export function doorFor(w: World, p: Person, path: Ladder): number {
  const d = LADDERS[path].door(p.heritage, yr(w)), n = placed(w, path).filter((m) => m.rung >= 1 && man(w, m).heritage === p.heritage).length;
  return Math.max(0, d * (1 - n * 0.3));
}
export const feeFor = (w: World, path: Ladder) => price(w, LADDERS[path].fee);
/** Who could hold the door: one of his own who is on that ladder or at City Hall, and then any office that is his. */
export function openers(w: World, path: Ladder): { id: number; p: Person; m?: Placed; as: string }[] {
  return [
    ...placed(w).filter((m) => (m.path === path && m.rung >= 1) || (m.path === 'politics' && m.rung >= 2)).filter((m) => (m.cool?.word ?? 0) <= w.day).sort((a, b) => b.rung - a.rung).map((m) => ({ id: m.who, p: man(w, m), m, as: rungOf(m).is })),
    ...friendsIn(w, path).filter(({ p }) => (w.player.cool?.[`plw:${p.id}`] ?? 0) <= w.day).map(({ s, p }) => ({ id: p.id, p, as: `the ${officeName(s.title)}` })),
  ];
}
export function examOdds(w: World, p: Person, path: Ladder): number {
  const s = (skill(p, 'acumen') + skill(p, 'cunning') + skill(p, 'discretion')) / 3, base = { police: 0.42, law: 0.3, politics: 0.85, union: 0.72, press: 0.6, prison: 0.8 }[path];
  return lim(base + (s - 9) * 0.035 + (has(p, 'sharp') ? 0.1 : 0) - (has(p, 'slow') ? 0.15 : 0) - doorFor(w, p, path), 0.05, 0.95);
}
export const full = (w: World) => (placed(w).length >= MOST ? 'You have as many as one person can look after.' : undefined);

function begin(c: Ctx, p: Person, path: Ladder, rung: number, set: Partial<Placed>): Placed {
  const { w } = c, st = stateOf(w);
  const m: Placed = { who: p.id, path, rung, from: w.day, since: w.day, record: 14, tie: 30, talk: 0, bent: 0, log: [], ...set };
  st.men = st.men.filter((x) => x.who !== p.id); st.men.push(m);
  if (p.tier !== 'full') promote(c, p);
  p.career = { path, by: outfit(w)?.id, since: w.day, step: stepOf(m), mine: true };
  p.legit = p.outfitId === null ? true : p.legit;
  return m;
}
/** The city's own count of a career, which has four steps, kept in time with the ladder. */
function stepOf(m: Placed): number { const r = LADDERS[m.path].rungs, i = r.findIndex((x) => x.seat); return m.rung >= i ? 3 : m.rung >= i - 1 ? 2 : m.rung > 0 ? 1 : 0; }

/** He goes in at the bottom. `behind` is whoever held the door. Returns him, or nothing if he was turned away. */
export function enter(c: Ctx, p: Person, path: Ladder, way: Way, behind?: number): Placed | undefined {
  const { w, rng } = c, d = LADDERS[path], me = you(w);
  if (way === 'exam' && !rng.chance(examOdds(w, p, path))) { (w.player.cool ??= {})[`plx:${p.id}:${path}`] = w.day + 330; remember(w, p.id, me.id, { kind: 'bond', act: 'put_forward', w: 4 }); return undefined; }
  if (way === 'fee') spend(w, feeFor(w, path), `getting ${nm(p)} into ${d.into}`);
  if (p.outfitId !== null && !d.sworn) leaveLife(c, p);
  const held = way === 'word' ? placedAs(w, behind) : undefined;
  const m = begin(c, p, path, 0, way === 'exam' ? { record: 24, tie: 22 } : way === 'fee' ? { record: 12, tie: 40, talk: 8, bent: 5 } : { record: 16, tie: 36, talk: held ? 5 : 8, behind });
  if (held) { move(held, { talk: 4 }); rest(w, held, 'word', 200); note(w, held, `Spoke for ${nm(p)}.`); }
  else if (way === 'word' && behind !== undefined) (w.player.cool ??= {})[`plw:${behind}`] = w.day + 300;
  p.role = d.rungs[0].role;
  remember(w, p.id, me.id, way === 'exam' ? { kind: 'bond', act: 'put_forward', w: 9 } : { kind: 'debt', act: 'opened_the_door', w: 16 });
  const how = way === 'exam' ? `${He(p)} got in by ${him(p) === 'her' ? 'herself' : 'himself'}, and you put ${him(p)} up to it.` : way === 'fee' ? 'You paid for it.' : `${nm(P(w, behind))} held the door.`;
  step(w, p, 'in', `went into ${d.into}`, how, { by: outfit(w)?.id });
  note(w, m, how); w.metrics.sponsored++; w.metrics.playerSponsored = (w.metrics.playerSponsored ?? 0) + 1;
  return m;
}
const rest = (w: World, m: Placed, k: string, days: number) => { (m.cool ??= {})[k] = w.day + days; };
/** Somebody who got there without him, and would take a hand from him now. */
export function takeUp(c: Ctx, p: Person): Placed | undefined {
  const at = alreadyIn(c.w, p); if (!at) return undefined;
  const { w } = c, since = p.career?.since, s = seatOfPerson(w, p.id);
  const m = begin(c, p, at.path, at.rung, { record: 30, tie: lim(warmth(w, p) * 0.3, 10, 34), talk: 4 });
  m.since = Math.round(w.day - LADDERS[at.path].rungs[at.rung].years * YEAR * 0.35); if (since !== undefined) m.from = since;
  remember(w, p.id, w.player.charId, { kind: 'bond', act: 'put_forward', w: 7 });
  note(w, m, `Was ${rungOf(m).is} before you ever had a hand in it.`); if (s) keep(w, m);
  return m;
}
export const takeUpBlock = (w: World, p: Person): string | undefined => full(w) ?? (warmth(w, p) < 28 ? `${He(p)} doesn’t know you well enough to want a hand from you.` : hatred(w, p.id, w.player.charId) > 20 ? `${He(p)} wouldn’t take water from you.` : undefined);

// ---------------------------------------------------------------- the list

/** The office he would have next, if it is one: on the player's own ground first, and never one that somebody of his is in already. */
export function chairFor(w: World, m: Placed, r: Rung | undefined = nextOf(m), at?: 'home' | 'away'): Seat | undefined {
  if (!r?.seat) return undefined;
  const me = you(w), o = outfit(w), home = r.seat === 'captain' ? deskAt(w, me.hood) : undefined;
  const score = (s: Seat) => (s === home ? 50 : 0) + (s.hoods.includes(me.hood) ? 20 : 0) + (r.seat === 'union' && o ? venuesOf(w, o).filter((v) => v.racket && under(s.key ?? '').includes(v.racket)).length * 6 : 0) - s.weight + (s.holder === undefined ? 4 : 0);
  return seatsOf(w).filter((s) => s.kind === r.seat && seatOpen(w, s) && (at !== 'away' || (s !== home && !s.hoods.includes(me.hood)))).filter((s) => { const h = holderOf(w, s); return !h || (h.id !== m.who && !placedAs(w, h.id) && h.houseId !== me.houseId); }).sort((a, b) => score(b) - score(a) || a.id - b.id)[0];
}
export interface Cause { label: string; n: number }
/** What is for him and against him on the list, the biggest first. */
export function causes(w: World, m: Placed): Cause[] {
  const p = man(w, m), ahead = over(w, m).length, hall = m.path !== 'politics' && placed(w, 'politics').some((x) => x.rung >= 2), wit = (skill(p, 'presence') + skill(p, 'acumen') + skill(p, 'cunning')) / 3;
  const list: Cause[] = [
    { label: `${m.rung >= 3 ? 'Nobody gives away a chair like that' : 'There are more names than places'}`, n: [0.5, 0.3, 0.22, 0.16, 0.12, 0.09][m.rung] ?? 0.08 },
    { label: m.record >= 30 ? 'The record' : 'Hardly any record', n: (m.record - 30) * 0.007 },
    { label: wit >= 9 ? 'Quick, and looks the part' : 'Slow to shine', n: (wit - 9) * 0.012 },
    { label: 'Your people above', n: Math.min(0.18, ahead * 0.06) + (many(w, m.path, 6) ? 0.06 : 0) },
    { label: 'Somebody of yours at City Hall', n: hall ? 0.05 : 0 },
    { label: 'Wants it badly', n: has(p, 'climber') ? 0.05 : 0 },
    { label: 'People have noticed whose', n: -m.talk * 0.003 },
    { label: 'Not many of that name get up there yet', n: -doorFor(w, p, m.path) * 0.6 },
    { label: 'Passed over before, and it’s remembered', n: Math.min(0.15, (m.tried ?? 0) * 0.06) },
    { label: 'What you’ve done about it', n: m.help ?? 0 },
  ];
  return list.filter((x) => Math.abs(x.n) >= 0.01);
}
export const upOdds = (w: World, m: Placed): number => lim(causes(w, m).reduce((n, x) => n + x.n, 0), 0.03, 0.95);
/** Is it time for his name to go on a list? */
export const ready = (w: World, m: Placed): boolean => { const n = nextOf(m); return !!n && m.list === undefined && m.rung > 0 && yearsAt(w, m) >= serves(m) && (!n.seat || (!!chairFor(w, m) && age(w, man(w, m)) >= SEAT_DEFS[n.seat].age[0] - 10)); };

/** The outfit that his office counts as. He has to be the player's still. */
export function keep(w: World, m: Placed) {
  const s = seatOfPerson(w, m.who), o = outfit(w), p = man(w, m); if (p.career) p.career.by = o?.id;
  if (!s || s.crusade) return;
  const to = o && yours(w, m) >= 30 ? o.id : undefined;
  if (s.kin !== to) { s.kin = to; touchHolds(); }
}
/** One rung up. `at` is where he would like his precinct, when it is one. */
export function rise(c: Ctx, m: Placed, at?: 'home' | 'away', tell = true): string {
  const { w } = c, p = man(w, m), r = nextOf(m), was = rungOf(m); if (!r) return '';
  const s = chairFor(w, m, r, at) ?? chairFor(w, m, r); if (r.seat && !s) return '';
  const held = seatOfPerson(w, p.id); if (held) vacate(c, held, 'rotated');
  m.rung++; m.since = w.day; m.list = undefined; m.help = undefined; m.tried = undefined;
  move(m, { record: -m.record * 0.45, tie: -3 }); p.career = { ...(p.career ?? { path: m.path, since: m.from, step: 0 }), step: stepOf(m), mine: true, by: outfit(w)?.id };
  let what = r.is;
  if (s) {
    if (holderOf(w, s)) vacate(c, s, s.elected ? 'lost' : 'rotated');
    if (m.bent >= 30 && !has(p, 'honest') && !has(p, 'crooked')) p.traits.push('crooked');
    fillSeat(c, s, s.elected ? 'elected' : 'appointed', true, p); keep(w, m);
    if (s.inst === 'police') { const f = forceOf(w); if (f.gone) delete f.gone[s.id]; preOf(w, s).met = true; }
    what = officeName(s.title);
    bumpGen(w);
  } else { p.role = r.role; step(w, p, 'seat', r.name.toLowerCase(), `${He(p)} had been ${was.is}, and ${his(p)} name came up on the list.`, { by: outfit(w)?.id }); }
  p.standing = Math.max(p.standing, 8 + m.rung * 9);
  note(w, m, `Made ${s ? what : r.name.toLowerCase()}.`);
  if (tell) chron(w, { kind: 'career', head: `${nm(p)} goes up`, text: `${nm(p)} is ${s ? `the new ${what}` : r.is} now. ${LINES[m.rung % LINES.length](p)}`, people: [p.id, w.player.charId], houses: [p.houseId], weight: r.seat ? 3 : 2, public: !!r.seat });
  return s ? what : r.name.toLowerCase();
}
const LINES: ((p: Person) => string)[] = [
  (p) => `${He(p)} has bought new shoes for it, and they hurt.`, (p) => `${He(p)} rang you before ${he(p)} rang home.`, (p) => `There was a cake, and somebody had spelled ${his(p)} name wrong.`,
  (p) => `People who never used to see ${him(p)} hold the door.`, () => 'You had a glass of something by yourself when you heard.',
];
/** The list is read out. */
export function read(c: Ctx, m: Placed): boolean { const { w } = c, ok = c.rng.chance(upOdds(w, m)) && (!nextOf(m)?.seat || !!chairFor(w, m)); m.list = undefined; if (!ok) passedOver(w, m); return ok; }
export function passedOver(w: World, m: Placed) {
  m.tried = (m.tried ?? 0) + 1; m.help = undefined; m.since = Math.round(w.day - Math.max(0, serves(m) - 1.6) * YEAR); move(m, { tie: -2 });
  note(w, m, 'Passed over.');
}

// ---------------------------------------------------------------- coming down

/** One rung down: he has lost his office, or somebody has thought better of him. */
export function down(c: Ctx, m: Placed, why: string) {
  const { w } = c, p = man(w, m), s = seatOfPerson(w, p.id); if (s) vacate(c, s, 'removed');
  m.rung = Math.max(0, m.rung - 1); while (m.rung > 0 && rungOf(m).seat) m.rung--;
  m.since = w.day; m.list = undefined; m.help = undefined; p.role = rungOf(m).role; if (p.career) p.career.step = stepOf(m);
  step(w, p, 'left', `went back to being ${rungOf(m).is}`, why); note(w, m, why); bumpGen(w);
}
/** He is off the ladder for good. */
export function out(c: Ctx, m: Placed, how: string, role?: string) {
  const { w } = c, p = man(w, m); if (m.left) return;
  const s = isAlive(p) ? seatOfPerson(w, p.id) : undefined; if (s) { vacate(c, s, how === 'retired' ? 'retired' : 'removed'); }
  m.left = { day: w.day, how }; m.list = undefined; note(w, m, how); p.career = undefined;
  if (isAlive(p)) { if (!isInside(w, p) && p.outfitId === null) p.role = role ?? (how === 'retired' ? 'retired' : livingOf(c, p)); step(w, p, 'left', `left ${ladderOf(m).into}`, `${how[0].toUpperCase()}${how.slice(1)}.`); }
  touchHolds(); bumpGen(w);
}
export { holdOn };
