// Somebody comes for one of the player's places. A takeover takes a rival about three months to get ready (ops.ts), so what
// matters is whether anybody notices, how soon, and what he does with the time. `defence` is the one sum behind the page, the
// letters and the night itself, and every line of it is shown. Places with nothing on the door are the ones that get looked at.
import { fmtMonth, YEAR } from '../calendar';
import { nextDoor, pitOf, runner } from '../connected';
import { FITS, POST, POSTS } from '../data/houses';
import type { Sub } from '../force/collar';
import type { Choice } from '../force/view';
import { liveOutfits, outfitStrength } from '../family';
import { grantFavour } from '../favours';
import { mayRun } from '../ground';
import { beating, murder } from '../acts';
import { addHeat as manHeat } from '../law';
import { startOp } from '../ops';
import { crewMen, ownMen } from '../crews';
import { GUARD, groundDef, outNow, sendOut } from '../out';
import { members } from '../outfits';
import { standLines } from '../stand';
import { addHeat, claimVenue, moveSentiment, sentiment } from '../street';
import { first, He, he, him, his, nm, numberWord } from '../text';
import type { Operation, Person, Venue, World } from '../types';
import { outfitHold } from '../unions';
import { hatred, hoursFor, isAlive, isInside, loyalty, noHours, P, remember, skill, spendHours, type Ctx } from '../world';
import { ref } from '../view';
import type { PersonRef } from '../viewtypes';
import { $, busy, cap, cornerOf, deed, era, fresh, lim, mark, me, odds, oldMan, once, pct, rest, rested, say, spend, tale } from './kit';
import { TYPES, typeOf } from './types2';
import type { Foe, Raid } from './types';

type Raise = (c: Ctx, kind: string, ctx: Record<string, string | number>, now?: boolean) => void;
export const raidLetters: { raise?: Raise; inside?: (c: Ctx, op: number) => void } = {};
const opOf = (w: World, r: Raid): Operation | undefined => w.ops.find((x) => x.id === r.op && !x.done);
export const venueOf = (w: World, id: number): Venue | undefined => w.venues.find((v) => v.id === id);
/** Places he answers for himself: the ones he minds, has in hand, or has a pit boss in. */
export function ownPlace(w: World, v: Venue): boolean {
  const pl = me(w);
  return !!v.racket && !!pl && isAlive(pl) && pl.outfitId !== null && v.owner === pl.outfitId && (v.manager === pl.id || v.pit !== undefined || (!!v.book?.on && !v.book.auto)) && mayRun(w, v);
}
export const ownPlaces = (w: World): Venue[] => w.venues.filter((v) => ownPlace(w, v));

// ---------------------------------------------------------------- how a place stands

/** One thing that stands between them and the place. `how` is what it's called when the night is told: "Mario Russo on the door". */
export interface Line { t: string; n: number; how?: string }
const staff = (w: World, v: Venue): Person[] => (v.book?.on ? POSTS.map((k) => P(w, v.book!.posts[k])) : []).filter((p): p is Person => !!p && isAlive(p) && !isInside(w, p) && !(p.away && p.away.until > w.day));
const has = (v: Venue, k: string) => !!v.book?.fit.some((x) => x === k);

/** Everything that stands between a place and somebody who wants it. */
export function defence(w: World, v: Venue, by: number | undefined, r?: Raid): { n: number; lines: Line[] } {
  const out = outNow(w), pl = me(w), run = runner(w, v), lines: Line[] = [], add = (t: string, n: number, how?: string) => { if (Math.abs(n) >= 0.3) lines.push({ t, n: Math.round(n * 10) / 10, how }); };
  const there = run && isAlive(run) && !isInside(w, run) && !out.has(run.id);
  if (r?.self && isAlive(pl) && !isInside(w, pl)) add('You are standing there yourself', 3 + skill(pl, 'nerve') * 0.8, 'you on a chair facing the door');
  if (there && !(r?.self && run.id === pl.id)) add(run.id === pl.id ? 'You mind it, and look in at night' : `${nm(run)}, who runs it`, skill(run, 'nerve') * (r?.self ? 0.3 : 0.8), run.id === pl.id ? 'you looking in on your way home' : nm(run));
  else if (!r?.self) add('Nobody is running it', 2);
  const men = staff(w, v).filter((p) => p.id !== run?.id && p.id !== r?.bought), door = v.book?.on ? P(w, v.book.posts.door) : undefined;
  if (door && men.includes(door)) add(`${nm(door)} on the door`, 1 + skill(door, 'nerve') / 4, `${nm(door)} on the door`);
  const rest = men.filter((p) => p !== door);
  if (rest.length) add(rest.length === 1 ? 'One other on the staff' : `${rest.length} others on the staff`, rest.reduce((n, p) => n + 0.4 + skill(p, 'nerve') / 20, 0), rest.length === 1 ? nm(rest[0]) : `the ${numberWord(rest.length)} of them who work there`);
  if (has(v, 'steel')) add(FITS.steel.label, 3, 'the steel door');
  if (has(v, 'gun')) add(FITS.gun.label, 5, 'the gun under the counter');
  if (has(v, 'upstairs')) add(FITS.upstairs.label, 2, 'whoever was awake upstairs');
  if (has(v, 'buzzer')) add(r && !r.known ? 'The buzzer brings help' : FITS.buzzer.label, r && !r.known ? 4 : 1.5, 'the buzzer');
  if ((v.guardUntil ?? 0) > w.day) add('Men are watching it', GUARD, 'the men in the car across the road');
  const s = v.owner !== undefined ? sentiment(w, v.hood, v.owner) : undefined;
  if (s) add(s.respect > 0 ? 'The street would come out for you' : 'The street would watch', lim(s.respect / 18, -2, 4), s.respect > 0 ? 'the neighbours' : 'the street stood at its windows and watched');
  for (const id of r?.men ?? []) { const p = P(w, id); if (p && isAlive(p) && !isInside(w, p)) add(`${nm(p)}, sleeping there`, 1 + skill(p, 'nerve') / 4, `${nm(p)} on a cot`); }
  if (r?.copper) add('A policeman outside', 5, 'the policeman outside');
  if (r?.bluff === 'weak' && ((r.men?.length ?? 0) > 0 || r.self)) add('They think that it is empty', 5, 'men where there weren\'t supposed to be any');
  for (const x of r ? standLines(w, w.ops.find((q) => q.id === r.op)) : []) add(x.t, x.n, x.how);
  const o = v.owner !== undefined ? w.outfits[v.owner] : undefined;
  if (o) { add(`The name of ${o.name}`, outfitStrength(w, o) / 6); if (o.mattresses && o.mattresses > w.day) add('Everybody is sleeping with his shoes on', 3); }
  if (by !== undefined && v.weak && v.weak.by === by && v.weak.until > w.day) add('Somebody has been softening it up', -GUARD, 'somebody had been softening it up for weeks');
  if (r?.bought !== undefined) add(r.seen ? `${nm(P(w, r.bought))} has been bought` : 'Something about it bothers you', -5, `${nm(P(w, r.bought))} had been paid to leave it on the latch`);
  return { n: lines.reduce((n, x) => n + x.n, 0), lines };
}
/** What anybody can see from across the road: enough to make a man look for an easier place. */
export function hardness(w: World, v: Venue): number {
  const b = v.book;
  if (!b) return (v.guardUntil ?? 0) > w.day ? 4 : 0;
  return (b.on && b.posts.door !== undefined ? 2 : 0) + (has(v, 'steel') ? 2.5 : 0) + (has(v, 'gun') ? 2.5 : 0) + (has(v, 'upstairs') ? 1 : 0) + ((v.guardUntil ?? 0) > w.day ? 4 : 0) + Math.min(5, ownsIt(w, v) ? w.player.corner?.hard ?? 0 : 0);
}
const ownsIt = (w: World, v: Venue) => { const pl = me(w); return !!pl && pl.outfitId !== null && v.owner === pl.outfitId; };
/** Is it a place nobody notices, one nobody tries, or one everybody looks out for? Out of ten each, and they pull against one another. */
export function manner(w: World, v: Venue): { hidden: number; tough: number; loved: number } {
  const b = v.book, s = v.owner !== undefined ? sentiment(w, v.hood, v.owner) : undefined, reg = b?.reg ?? 40, quiet = ['curtains', 'backway', 'lookout'].filter((k) => has(v, k)).length;
  const loud = hardness(w, v);
  const hidden = 4 + quiet * 1.5 + (b?.posts.front !== undefined ? 1.5 : 0) + (v.pace === 'quiet' ? 1.5 : v.pace === 'squeeze' ? -1 : 0) - v.heat / 20 - loud * 0.5 - Math.max(0, reg - 50) / 12 - (v.tier - 1);
  return { hidden: lim(Math.round(hidden), 0, 10), tough: lim(Math.round(loud), 0, 10), loved: lim(Math.round(2 + (s?.respect ?? 0) / 10 + Math.max(0, reg - 40) / 15 - (has(v, 'gun') ? 1.5 : 0) - (v.pace === 'squeeze' ? 2 : 0)), 0, 10) };
}
/** The chance in a month that somebody notices, and who it would be. */
export function ears(w: World, v: Venue): { n: number; who: string; missing: string } {
  const k = cornerOf(w), b = v.book, m = manner(w, v), pave = b?.on ? P(w, b.posts.street) : undefined, on = pave && staff(w, v).includes(pave);
  let n = 0.1 + m.loved * 0.022;
  if (on) n += 0.16 + skill(pave, 'discretion') * 0.02;
  if (has(v, 'lookout')) n += 0.14;
  n += Math.min(0.15, staff(w, v).filter((p) => loyalty(w, p.id, me(w).id) > 20).length * 0.05);
  if (k.rooms[v.id] === 'listen') n += 0.12;
  if (k.partners.some((p) => p.as === 'talker')) n += 0.08;
  const who = on ? nm(pave) : has(v, 'lookout') ? 'the boy on the roof' : staff(w, v).length ? nm(staff(w, v)[0]) : m.loved >= 4 ? 'the woman across the street' : 'a customer';
  return { n: lim(n, 0.05, 0.92), who, missing: !on ? 'Nobody was on the pavement' : !has(v, 'lookout') ? 'There was nobody on the roof' : `${first(pave)} was looking the other way` };
}

// ---------------------------------------------------------------- who comes, and why

const WHY: Record<Raid['why'], (w: World, p: Person) => string> = {
  greed: (_w, p) => `He's seen what it takes on a Friday, and he likes money. Money could change his mind.`.replace(/\bHe\b/g, He(p)).replace(/\bhe\b/g, he(p)).replace(/\bhis\b/g, his(p)),
  grudge: (_w, p) => `It isn't about the place. ${He(p)} has something against you, and paying won't help.`,
  blood: (_w, p) => `${His2(p)} family and yours have buried people over less. Money is the wrong thing to offer.`,
  rise: (_w, p) => `${He(p)} wants to be noticed by ${his(p)} own boss. ${He(p)} would settle for a different way of doing it.`,
};
const His2 = (p: Person) => cap(his(p));
export const whyLine = (w: World, r: Raid, p: Person) => WHY[r.why](w, p);
function reason(w: World, p: Person): Raid['why'] {
  const pl = me(w), h = hatred(w, p.id, pl.id);
  if (h > 25 || cornerOf(w).foes.some((f) => f.id === p.id)) return 'grudge';
  if (w.feuds.some((f) => f.ended === undefined && ((f.a === p.houseId && f.b === pl.houseId) || (f.b === p.houseId && f.a === pl.houseId)))) return 'blood';
  return p.traits.includes('greedy') || p.traits.includes('gambler') ? 'greed' : p.traits.includes('ambitious') || p.rank === 'soldier' ? 'rise' : 'greed';
}
const quietSpell = (w: World) => cornerOf(w).raidRest ?? 0;
/** Leave the player's places out of another outfit's plans for now: one at a time, and then a quiet spell. */
export const leaveAlone = (w: World, v: Venue): boolean => !w.player.auto && !!w.player.corner && ownPlace(w, v) && (w.player.corner.raids.length > 0 || quietSpell(w) > w.day);

/** Another outfit looks at what he has. The easiest door is the one they choose. */
function somebodyLooks(c: Ctx) {
  const { w, rng } = c, k = cornerOf(w), pl = me(w), mine = ownPlaces(w).filter((v) => !((v.closedUntil ?? 0) > w.day));
  if (!mine.length || k.raids.length || quietSpell(w) > w.day || w.day - k.since < 200) return;
  const weak = isInside(w, pl) || w.wars.some((x) => !x.ended && (x.a === pl.outfitId || x.b === pl.outfitId)) || (w.crackdowns ?? []).some((x) => !x.ended);
  const worth = mine.map((v) => ({ v, n: 2 + v.tier * 1.5 + (v.earned ?? 0) / 900 - hardness(w, v) * 0.7 - manner(w, v).hidden * 0.25 }));
  const best = rng.weighted(worth, (x) => Math.max(0.1, x.n)) ?? worth[0];
  if (!rng.chance(lim(0.02 + best.n * 0.009 + Math.min(0.03, mine.length * 0.006) + (k.axis.reach ?? 0) / 2500, 0.01, 0.12) * (weak ? 1.7 : 1))) return;
  const v = best.v, near = new Set([v.hood, ...nextDoor(w, v.hood)]);
  const foe = k.foes.find((f) => f.how !== 'respect' && w.day - f.last > 300 && isAlive(P(w, f.id)) && !isInside(w, P(w, f.id)) && P(w, f.id)!.outfitId !== null && P(w, f.id)!.outfitId !== pl.outfitId);
  let lead = foe && rng.chance(0.6) ? P(w, foe.id) : undefined;
  if (!lead) {
    const ring = liveOutfits(w).filter((o) => o.id !== pl.outfitId && o.turf.some((h) => near.has(h) || w.hoods[h].borough === w.hoods[v.hood].borough) && !w.wars.some((x) => x.truce && x.truce > w.day && [x.a, x.b].includes(o.id) && [x.a, x.b].includes(pl.outfitId!)));
    const men = ring.flatMap((o) => members(w, o)).filter((p) => (p.rank === 'soldier' || p.rank === 'capo') && !isInside(w, p) && !(p.away && p.away.until > w.day) && !k.partners.some((q) => q.id === p.id) && loyalty(w, p.id, pl.id) < 25 && !k.foes.some((f) => f.id === p.id && f.how === 'respect'));
    if (!men.length) return;
    lead = rng.weighted(men, (p) => 1 + hatred(w, p.id, pl.id) / 8 + (p.traits.includes('greedy') || p.traits.includes('ambitious') ? 2 : 0));
  }
  if (!lead || lead.outfitId === null) return;
  const op = startOp(c, w.outfits[lead.outfitId], 'takeover', lead, { venue: v.id });
  if (op && foe && foe.id === lead.id && foe.how === 'more') op.team.push(...members(w, w.outfits[lead.outfitId]).filter((p) => p.rank === 'soldier' && p.id !== lead!.id && !op.team.includes(p.id) && !isInside(w, p)).slice(0, 2).map((p) => p.id));
}

export function raidsMonthly(c: Ctx) {
  const { w, rng } = c;
  if (w.player.auto || !w.player.corner) return;
  const k = cornerOf(w), pl = me(w);
  k.raids = k.raids.filter((r) => { const op = opOf(w, r), v = venueOf(w, r.venue); return op && v && ownsIt(w, v); });
  k.lost = k.lost.filter((x) => x.until > w.day && venueOf(w, x.venue)?.owner !== pl.outfitId);
  if ((k.hard ?? 0) > 0 && rng.chance(0.1)) k.hard = Math.max(0, k.hard! - 0.2);
  somebodyLooks(c);
  for (const op of w.ops) {
    if (op.done || op.kind !== 'takeover' || op.outfit === pl.outfitId || k.raids.some((r) => r.op === op.id)) continue;
    const v = op.venue === undefined ? undefined : venueOf(w, op.venue), lead = P(w, op.leader);
    if (!v || !lead || !ownPlace(w, v)) continue;
    written(c, op, v, lead);
  }
  for (const r of k.raids) {
    const op = opOf(w, r)!, v = venueOf(w, r.venue)!, was = r.told === undefined ? 0 : r.known, e = ears(w, v);   // one that leaked is known before he has been told
    if (r.bought !== undefined && !isAlive(P(w, r.bought))) r.bought = undefined;
    if (r.known < 2 && rng.chance(e.n)) r.known++;
    if (r.known === 1 && was < 1 && rng.chance(e.n * 0.45)) r.known = 2;
    if (r.known === 0 && k.partners.some((p) => P(w, p.id)?.outfitId === op.outfit)) r.known = 2;
    if (r.known >= 2 && op.progress >= 60) r.known = 3;
    if (r.bought !== undefined && !r.seen && r.known && staff(w, v).some((p) => p.id !== r.bought && loyalty(w, p.id, pl.id) > 20) && rng.chance(0.5)) r.seen = true;
    if (r.known > was && (was === 0 || (was === 1 && r.known >= 2))) tellHim(c, r);
  }
}
/** The Corner's own note of a takeover that is aimed at one of his places. */
function written({ w, rng }: Ctx, op: Operation, v: Venue, lead: Person): Raid {
  const k = cornerOf(w), pl = me(w), sore = staff(w, v).filter((p) => p.conn && loyalty(w, p.id, pl.id) < 4 && !p.conn.more);
  const r: Raid = { op: op.id, venue: v.id, why: reason(w, lead), since: w.day, known: op.leaked ? 2 : 0 };
  if (sore.length && rng.chance(0.4)) r.bought = rng.pick(sore).id;
  k.raids.push(r);
  return r;
}
/** He is told what is known of it, unless he has left orders for such things. `now`: the letter isn't held for a quiet morning. */
function tellHim(c: Ctx, r: Raid, now = false) {
  const { w } = c, k = cornerOf(w), pl = me(w), op = opOf(w, r)!, v = venueOf(w, r.venue)!, pit = pitOf(w, v);
  if (op.team.length <= 1 && k.order === 'pit' && pit) { if (!r.told) say(w, `Somebody has been looking at ${v.name}. ${nm(pit)} says it's one man and a cousin, and to leave it with ${him(pit)}.`, pit); r.told = r.known; return; }
  if (k.order === 'pay' && r.known >= 2 && r.why === 'greed' && pl.wealth > payPrice(w, v)) { raidAct(c, r, 'pay'); if (!k.raids.includes(r)) return; }
  r.told = r.known;
  if (isInside(w, pl)) raidLetters.inside?.(c, r.op); else raidLetters.raise?.(c, 'cn_raid', { op: r.op }, now);
}
/** Word of a takeover has come from outside (warned.ts): 1 that there is one, 2 whose it is. He is told today, if it is more than he knew.
 *  False: it isn't about a place that the Corner looks after. */
export function raidHeard(c: Ctx, op: Operation, known: 1 | 2): boolean {
  const { w } = c, v = op.venue === undefined ? undefined : venueOf(w, op.venue), lead = P(w, op.leader);
  if (w.player.auto || !w.player.corner || op.done || op.kind !== 'takeover' || !v || !lead || !ownPlace(w, v)) return false;
  const r = raidOf(w, op.id) ?? written(c, op, v, lead);
  r.known = Math.max(r.known, known);
  if (r.told === undefined || (r.told < 2 && r.known >= 2)) tellHim(c, r, true);
  return true;
}

// ---------------------------------------------------------------- what he can do about it

const payPrice = (w: World, v: Venue) => era(w, 220 * v.tier);
const guardPrice = (w: World, v: Venue) => era(w, 90 * v.tier);
const PAY_ODDS: Record<Raid['why'], number> = { greed: 0.9, rise: 0.55, grudge: 0.12, blood: 0.2 };
/** Men of his who are not doing anything else. */
export function freeMen(w: World): Person[] {
  const pl = me(w), out = outNow(w), busyMen = new Set<number>(w.player.corner?.raids.flatMap((r) => r.men ?? []) ?? []);
  const all = [...crewMen(w, pl.id), ...ownMen(w), ...(w.player.guys ?? []).map((id) => P(w, id))];
  return [...new Map(all.filter((p): p is Person => !!p && isAlive(p) && p.id !== pl.id && p.outfitId === pl.outfitId && !isInside(w, p) && !(p.away && p.away.until > w.day) && !out.has(p.id) && !busyMen.has(p.id) && !w.venues.some((v) => v.book?.on && POSTS.some((q) => v.book!.posts[q] === p.id))).map((p) => [p.id, p])).values()].sort((a, b) => skill(b, 'nerve') - skill(a, 'nerve') || a.id - b.id);
}
function calledOff(c: Ctx, r: Raid, how: Foe['how'] | undefined, days = 300) {
  const { w } = c, op = opOf(w, r), k = cornerOf(w);
  if (op) { op.done = true; op.result = 'called off'; if (how) foe(w, op.leader, how); }
  k.raids = k.raids.filter((x) => x !== r); k.raidRest = w.day + days + c.rng.int(0, 200);
}
function foe(w: World, id: number, how: Foe['how']) { const f = cornerOf(w).foes, x = f.find((y) => y.id === id); if (x) { x.tries++; x.last = w.day; x.how = how; } else { f.push({ id, tries: 1, last: w.day, how }); if (f.length > 12) f.shift(); } }
/** Somebody on their side who would put in a word. */
function friendThere(w: World, op: Operation): { p: Person; odds: number; line: string } | undefined {
  const pl = me(w), o = w.outfits[op.outfit], owe = w.favours.find((f) => f.status === 'open' && f.creditor === pl.id && f.debtor !== op.leader && P(w, f.debtor)?.outfitId === op.outfit && isAlive(P(w, f.debtor)));
  if (owe) { const p = P(w, owe.debtor)!; return { p, odds: p.rank === 'boss' ? 0.9 : p.rank === 'capo' || p.rank === 'underboss' ? 0.75 : 0.45, line: `${He(p)} owes you.` }; }
  const boss = P(w, o?.boss);
  if (o && isAlive(boss) && pl.outfitId !== null && outfitHold(w, pl.outfitId, o.id) > 0.25) return { p: boss, odds: 0.65, line: 'There has been a marriage between the houses.' };
  return undefined;
}

interface Do { key: string; label: string; hint: string; hours?: number; price?: number; odds?: number; hard?: boolean; subs?: Sub[]; block?: string; run: (c: Ctx, ok: boolean, arg?: string) => string }
export function answers(w: World, r: Raid): Do[] {
  const v = venueOf(w, r.venue)!, op = opOf(w, r)!, lead = P(w, op.leader)!, pl = me(w), k = cornerOf(w), out: Do[] = [], pit = pitOf(w, v), done = (x: string) => r.tried?.includes(x), tried = (x: string) => { (r.tried ??= []).push(x); };
  const men = freeMen(w).slice(0, 8), sent = r.men?.length ?? 0, named = r.known >= 2;
  if (!named && !done('name')) out.push({ key: 'name', label: 'Find out who it is', hint: 'With a name you can go to him, or pay him, or hit him first.', hours: 1, odds: odds(w, 'cunning', 0.3), run: (_c, ok) => { if (ok) { r.known = op.progress >= 60 ? 3 : 2; return `It took two evenings and a barber. It's ${nm(lead)}, of ${w.outfits[op.outfit].name}. ${whyLine(w, r, lead)}`; } tried('name'); return 'You asked in four bars. Everybody had seen the man, and he was tall in two of them.'; } });
  if (sent < 4) out.push({ key: 'men', label: sent ? 'Put another man in it' : 'Put men in it', hint: `He sleeps there until it's over and can't go on a job.${sent ? ` There ${sent === 1 ? 'is one' : `are ${sent}`} there now.` : ''}`, subs: men.map((p) => ({ key: String(p.id), label: nm(p), hint: `nerve ${skill(p, 'nerve')}` })), block: men.length ? undefined : 'You have nobody free.', run: (_c, _ok, a) => { const p = men.find((x) => String(x.id) === a); if (!p) return 'He is busy.'; (r.men ??= []).push(p.id); sendOut(w, [p.id], w.day, w.day + 100, v.hood); return `${nm(p)} has taken a cot, a radio and a baseball bat to ${v.name}. ${He(p)} wants to know about breakfast.`; } });
  out.push(r.self ? { key: 'self', label: 'Go home', hint: 'You stop standing there at night.', run: () => { r.self = false; return 'You went home. Your own bed seemed very quiet.'; } } : { key: 'self', label: 'Stand there yourself', hint: `Your own nerve counts for most of it, and you could be hurt.`, run: () => { r.self = true; deed(w, { love: 2, fear: 1 }); return `You've been sitting at ${v.name} every night with your back to the wall. People have noticed, and they bring you coffee without being asked.`; } });
  if (!r.copper && !done('copper')) out.push({ key: 'copper', label: 'Ask for a policeman outside', hint: 'He stands under the lamp and is no trouble to anybody. The street gets a little warmer.', price: guardPrice(w, v), odds: lim(odds(w, 'presence', 0.35) + ((k.axis.secrets ?? 0) > 30 ? 0.15 : 0), 0, 0.95), run: (_c, ok) => { spend(w, guardPrice(w, v), `a policeman outside ${v.name}`); if (ok) { r.copper = true; addHeat(w, v.hood, 2); return 'He\'s twenty-two and has a new whistle. The captain said to give him soup.'; } tried('copper'); return 'The captain took the money and sent a man, and the man was asleep in the doorway by eleven.'; } });
  if (named && !done('pay')) out.push({ key: 'pay', label: 'Pay them to go away', hint: r.why === 'greed' ? 'He wants money, so it would likely work. People will hear that you paid.' : 'It isn\'t about money, so it would likely be wasted.', price: payPrice(w, v), odds: PAY_ODDS[r.why], hard: true, run: (c, ok) => { spend(w, payPrice(w, v), `to be left alone at ${v.name}`); lead.wealth += payPrice(w, v); moveSentiment(w, v.hood, v.owner, -3, -4); deed(w, { fear: -4, money: 2 }); if (ok) { calledOff(c, r, 'more', 260); return `${nm(lead)} counted it, thanked you, and said that it was a pleasure to deal with a businessman. ${He(lead)}'ll be back when it's spent.`; } tried('pay'); return `${nm(lead)} took the money. ${He(lead)} said that it was very decent of you, and it changes nothing.`; } });
  if (!done('tip')) out.push({ key: 'tip', label: 'Tell the police about it', hint: 'If they listen, it is over. They will be on your street as well.', odds: odds(w, 'cunning', named ? 0.35 : 0.15), hard: true, run: (c, ok) => { addHeat(w, v.hood, 7); v.heat = Math.min(100, v.heat + 8); deed(w, { secrets: 3, self: 2 }); if (ok) { if (named) manHeat(lead, 12); calledOff(c, r, named ? 'wiser' : undefined); return named ? `They stopped ${nm(lead)}'s car on the bridge, and there were things in it. ${He(lead)} has been wondering who'd ring them about a thing like that.` : 'A car sat at the end of the street for three weeks. Whoever it was thought better of it.'; } tried('tip'); return 'The sergeant wrote it all down, and then he asked how you came to know.'; } });
  const f = named && !done('friend') ? friendThere(w, op) : undefined;
  if (f) out.push({ key: 'friend', label: `Have ${nm(f.p)} speak to them`, hint: `${f.line} You could ask once.`, odds: f.odds, run: (c, ok) => { const fav = w.favours.find((x) => x.status === 'open' && x.creditor === pl.id && x.debtor === f.p.id); if (fav) { fav.status = 'paid'; fav.closed = w.day; fav.used = 'spoke up over a place'; } deed(w, { friends: 2, secrets: 1 }); if (ok) { calledOff(c, r, 'respect'); return `${nm(f.p)} had one conversation, in a car. ${nm(lead)} has remembered that ${he(lead)} never liked the neighbourhood.`; } tried('friend'); return `${nm(f.p)} tried. ${He(f.p)} says that ${nm(lead)} listened to all of it and ate a whole plate of clams.`; } });
  const old = oldMan(w);
  if (old && !done('lent')) out.push({ key: 'lent', label: `Ask ${nm(old)} for men`, hint: `You would owe ${him(old)} for it.`, odds: lim(0.45 + loyalty(w, old.id, pl.id) / 120 + cornerOf(w).env.credit / 150, 0.1, 0.95), run: (c, ok) => { tried('lent'); if (!ok) return `${nm(old)} said that a man who can't hold a place shouldn't have one. Then ${he(old)} asked how your mother was.`; const x = members(w, w.outfits[pl.outfitId!]).filter((p) => p.rank === 'soldier' && p.id !== pl.id && !isInside(w, p) && !r.men?.includes(p.id) && !outNow(w).has(p.id) && !freeMen(w).includes(p)).sort((a, b) => skill(b, 'nerve') - skill(a, 'nerve')).slice(0, 2); if (!x.length) return `${nm(old)} would have, but there's nobody to send.`; (r.men ??= []).push(...x.map((p) => p.id)); sendOut(w, x.map((p) => p.id), w.day, w.day + 100, v.hood); grantFavour(c, old, pl, 'large', `lent him men when somebody came for ${v.name}`); deed(w, { family: 3 }); return `${nm(old)} sent ${x.map(nm).join(' and ')}. They've eaten everything in the place, and nobody has come near it.`; } });
  if (!r.bluff) out.push({ key: 'bluff', label: 'Let it be known how things stand', hint: 'Look weak, and they come sooner and with fewer. Look strong, and they may not come at all.', subs: [{ key: 'weak', label: 'Put it about that the place is empty', hint: 'only worth it with men inside' }, { key: 'strong', label: 'Put it about that you have twenty men in there', hint: pct(odds(w, 'cunning', 0.12)) }], run: (c, _ok, a) => { if (a === 'weak') { r.bluff = 'weak'; op.progress = Math.min(99, op.progress + 25); op.team = op.team.slice(0, Math.max(1, op.team.length - 1)); deed(w, { secrets: 2 }); return 'You had the lamp over the door taken down and told the barber that you were short of men. The barber was very sorry to hear it, and by six so was everybody.'; } r.bluff = 'strong'; if (c.rng.chance(odds(w, 'cunning', 0.12))) { calledOff(c, r, undefined); return 'You sent out for twenty dinners, five nights running, and had them carried in at the front. The car across the road has gone. You\'ve got a great deal of lasagne.'; } return 'You sent out for twenty dinners. A boy counted who came out in the morning, and it was you.'; } });
  if (r.seen && r.bought !== undefined) { const b = P(w, r.bought)!; out.push({ key: 'rat', label: `Send ${nm(b)} home`, hint: `${He(b)} has been paid to leave the door open.`, run: () => { const bk = v.book; if (bk) for (const q of POSTS) if (bk.posts[q] === b.id) { delete bk.posts[q]; } b.conn = undefined; r.bought = undefined; remember(w, b.id, pl.id, { kind: 'slight', act: 'cut_loose', w: 8 }); return `You asked ${first(b)} for ${his(b)} key. There were two of them on the ring, and one was new. ${He(b)} left ${his(b)} hat.`; } }); }
  const t = k.type && TYPES[k.type].answer;
  if (t && named && !done('way') && (k.axis[t.axis] ?? 0) >= 20) out.push({ key: 'way', label: t.label, hint: `${t.hint} People expect it of you.`, odds: lim(0.3 + (k.axis[t.axis] ?? 0) / 160, 0.3, 0.88), hours: 1, run: (c, ok) => { tried('way'); deed(w, { [t.axis]: ok ? 4 : -4 }); if (ok) { calledOff(c, r, t.how); return t.won(nm(lead), v.name); } return t.lost(nm(lead), v.name); } });
  if (pit) out.push({ key: 'pit', label: `Leave it to ${nm(pit)}`, hint: `${He(pit)} does what ${he(pit)} can with who is there.`, run: () => { r.told = 9; return `${first(pit)} said, “I've got it.” ${He(pit)} has moved the good glasses downstairs.`; } });
  return out;
}
export function raidAct(c: Ctx, r: Raid, key: string, arg?: string): string {
  const { w } = c, no = busy(w), op = opOf(w, r);
  if (no) return no;
  if (!op) return 'It was over before you got there.';
  const d = answers(w, r).find((x) => x.key === key);
  if (!d) return 'Not possible.';
  if (d.block) return d.block;
  if (d.price && me(w).wealth < d.price) return `It would take ${$(d.price)}, and you haven't got it.`;
  const h = d.hours ? hoursFor('racket_word') : 0;
  if (h && (w.player.ap ?? 0) < h) return noHours(h);
  if (h) spendHours(w, h);
  return say(w, d.run(c, d.odds === undefined || c.rng.chance(d.odds), arg), P(w, op.leader));
}

// ---------------------------------------------------------------- hitting them first

export type Force = 'warn' | 'beat' | 'kill';
/** The men who would go, against the men they would be going to see. */
export function strikeOdds(w: World, r: Raid, how: Force, ids: number[], self: boolean): { p: number; half: number; lines: Line[]; guess: boolean } {
  const op = opOf(w, r)!, lead = P(w, op.leader)!, pl = me(w), k = cornerOf(w), men = [...ids.map((id) => P(w, id)), ...(self ? [pl] : [])].filter((p): p is Person => !!p && isAlive(p)), lines: Line[] = [], add = (t: string, n: number) => { if (Math.abs(n) >= 0.3) lines.push({ t, n: Math.round(n * 10) / 10 }); };
  if (!men.length) return { p: 0, half: 0, lines, guess: r.known < 2 };
  const best = Math.max(...men.map((p) => skill(p, 'nerve')));
  add('The best nerve among you', best); if (men.length > 1) add('More than one of you', (men.length - 1) * 2.5);
  if (how === 'warn') add('Somebody who can talk', Math.max(...men.map((p) => skill(p, 'presence'))) / 4 - 3);
  if (how === 'beat') add('Nobody stops to discuss it', 2);
  if (k.partners.some((p) => p.as === 'gun')) add('Your friend with the gun comes along', 3);
  if (k.type === 'terror') add('They know who you are', 3);
  add(`${w.outfits[pl.outfitId!]?.name ?? 'Your people'} behind you`, outfitStrength(w, w.outfits[pl.outfitId!]) / 8);
  add(`${nm(lead)}'s nerve`, -skill(lead, 'nerve')); add(op.team.length === 1 ? 'One man with him' : `${op.team.length} men with him`, -2 * op.team.length); add(w.outfits[op.outfit].name, -outfitStrength(w, w.outfits[op.outfit]) / 8);
  if (how === 'kill') add('He would have to be got alone', -2);
  const p = lim(0.5 + lines.reduce((n, x) => n + x.n, 0) / 30, 0.08, 0.9);
  return { p, half: Math.min(0.2, 1 - p), lines, guess: r.known < 2 };
}
/** Would the man above him say yes to a killing? He is asked first, or he hears about it afterwards. */
const wouldAllow = (w: World) => { const o = oldMan(w), pl = me(w); return !o ? 1 : lim(0.2 + pl.standing / 110 + loyalty(w, o.id, pl.id) / 130 + cornerOf(w).env.credit / 140, 0.05, 0.9); };
export function strike(c: Ctx, r: Raid, how: Force, ids: number[], self: boolean, ask: boolean): string {
  const { w, rng } = c, no = busy(w), op = opOf(w, r), pl = me(w);
  if (no) return no;
  if (!op) return 'It was over before you got there.';
  if (r.tried?.includes('strike')) return 'They are looking over their shoulders now. It won\'t work twice.';
  const free = new Set(freeMen(w).map((p) => p.id)), men = ids.filter((id) => free.has(id)).slice(0, 3).map((id) => P(w, id)!);
  if (!men.length && !self) return 'Somebody has to go.';
  const h = hoursFor('racket_word');
  if ((w.player.ap ?? 0) < h) return noHours(h);
  const lead = P(w, op.leader)!, v = venueOf(w, r.venue)!, old = oldMan(w);
  if (how === 'kill' && ask && old && !rng.chance(wouldAllow(w))) { spendHours(w, h); deed(w, { family: 2 }); return say(w, `${nm(old)} heard you out and cut up a pear. “No,” ${he(old)} said. “Find another way.” ${He(old)} gave you a piece of the pear.`, old); }
  spendHours(w, h);
  const o = strikeOdds(w, r, how, men.map((p) => p.id), self), all = [...men, ...(self ? [pl] : [])], front = all.reduce((a, b) => (skill(b, 'nerve') > skill(a, 'nerve') ? b : a));
  (r.tried ??= []).push('strike');
  // a guess can land on somebody who had nothing to do with it, and he has friends
  if (o.guess && !rng.chance(0.35)) {
    const other = rng.pick(liveOutfits(w).filter((x) => x.id !== pl.outfitId && x.id !== op.outfit)), wrong = other && members(w, other).find((p) => (p.rank === 'soldier' || p.rank === 'associate') && !isInside(w, p));
    if (wrong) { beating(c, front, wrong, `outside a pool room in ${w.hoods[wrong.hood].name}`); (other.grudges ??= {})[pl.outfitId!] = (other.grudges[pl.outfitId!] ?? 0) + 14; deed(w, { fear: 2, love: -2 }); return say(w, `It was the wrong man. ${nm(wrong)} of ${other.name} had never heard of ${v.name}, and ${he(wrong)} has now. Whoever it is that wants it still wants it.`, wrong); }
  }
  const roll = rng.next(), word = { warn: 'warn', beat: 'beat', kill: 'kill' }[how];
  if (how === 'kill' && old && !ask) { pl.standing = Math.max(0, pl.standing - 5); remember(w, old.id, pl.id, { kind: 'slight', act: 'shrugged_off', w: 14 }); deed(w, { family: -5, self: 4 }); }
  if (roll < o.p) {
    deed(w, how === 'warn' ? { secrets: 1, love: 1 } : { fear: how === 'kill' ? 10 : 5 });
    cornerOf(w).hard = Math.min(5, (cornerOf(w).hard ?? 0) + (how === 'warn' ? 0.5 : 1));
    const place = `behind a garage in ${w.hoods[lead.hood].name}`;
    if (how === 'kill') { calledOff(c, r, undefined, 420); murder(c, front, lead, { accomplices: all.filter((x) => x !== front), reason: 'business', place, sanctioned: ask }); (w.outfits[op.outfit].grudges ??= {})[pl.outfitId!] = (w.outfits[op.outfit].grudges![pl.outfitId!] ?? 0) + 30; return say(w, `${nm(lead)} was found ${place}, with ${his(lead)} hat put back on. Nobody is coming to ${v.name}. Somebody will come to you.`, lead); }
    if (how === 'beat') { calledOff(c, r, rng.chance(0.4) ? 'respect' : 'more', 360); beating(c, front, lead, place); return say(w, `You found ${nm(lead)} ${place} the week before ${he(lead)}'d meant to find you. ${He(lead)}'s in St Brendan's with ${his(lead)} jaw wired, and ${he(lead)} has nodded.`, lead); }
    calledOff(c, r, 'respect'); return say(w, `${nm(lead)} was having a shave. You waited until the towel was on ${his(lead)} face, and then you told ${him(lead)} the date ${he(lead)}'d picked, and the names of the men. The barber has never been so careful. It's off.`, lead);
  }
  if (roll < o.p + o.half) { op.progress = Math.max(5, op.progress - 45); if (op.team.length > 1) op.team.pop(); return say(w, `You went to ${word} ${nm(lead)}, and got as far as the car. One of ${his(lead)} men has gone to his sister's in the country. They'll still come, but not this month, and there'll be fewer of them.`, lead); }
  op.progress = Math.min(99, op.progress + 30);
  const hurt = rng.pick(all); hurt.health = Math.max(5, hurt.health - rng.int(12, 30)); for (const p of all) manHeat(p, 5);
  for (const p of men) sendOut(w, [p.id], w.day, w.day + 45, v.hood);
  if (how !== 'warn') remember(w, lead.id, pl.id, { kind: 'wound', act: 'tried_to_kill', w: how === 'kill' ? 40 : 15 });
  deed(w, { fear: -3 });
  return say(w, `They were waiting. ${hurt.id === pl.id ? 'You were' : `${nm(hurt)} was`} hurt getting back to the car, and now everybody has to lie low. ${nm(lead)} is coming sooner than ${he(lead)}'d planned.`, lead, hurt);
}

// ---------------------------------------------------------------- the night itself (called from ops.ts)

export interface Snap { r: Raid; lines: Line[]; n: number; staff: { p: Person; as: string }[]; run?: Person }
/** Before it is settled: how the place stands tonight. Nothing for anybody else's place. */
export function raidNight(w: World, v: Venue, op: Operation): Snap | undefined {
  if (w.player.auto || !w.player.corner || !ownPlace(w, v)) return undefined;
  const k = cornerOf(w), r = k.raids.find((x) => x.op === op.id) ?? { op: op.id, venue: v.id, why: 'greed' as const, since: w.day, known: 0 }, d = defence(w, v, op.outfit, r);
  return { r, ...d, run: runner(w, v), staff: POSTS.flatMap((q) => { const p = v.book?.on ? P(w, v.book.posts[q]) : undefined; return p && isAlive(p) ? [{ p, as: POST[q].label }] : []; }) };
}
/** What decided it, said honestly: the two or three things that weighed most, and what was missing. */
function account(c: Ctx, v: Venue, s: Snap, win: boolean): string {
  const { w } = c, said = s.lines.filter((x) => x.how), up = said.filter((x) => x.n > 0).sort((a, b) => b.n - a.n).map((x) => x.how!), down = said.filter((x) => x.n < 0).sort((a, b) => a.n - b.n)[0]?.how, best = up[0], deaf = s.r.known ? '' : ears(w, v).missing;
  if (!win) {
    const all = up.slice(0, 3), l = all.length > 1 ? `${all.slice(0, -1).join(', ')} and ${all[all.length - 1]}` : best, warned = deaf ? ` ${deaf}, so you'd had no warning.` : '';
    return `${best ? fresh(c, 'held', [`What held it was ${l}.`, `They got as far as ${best}, and no further.`, `It held. Ask anybody how, and you'll be told about ${best}.`, `They'd come ready for a lot of things, and not for ${best}.`]) : 'It held, and nobody could tell you how.'}${warned}`;
  }
  const wood = !has(v, 'steel'), open = !s.staff.some((x) => x.as === POST.door.label);
  const miss = [deaf, wood && open ? 'The door was only wood, and nobody was minding it' : wood ? 'The door was only wood' : open ? 'Nobody was minding the door' : '', down ? cap(down) : ''].filter(Boolean).slice(0, 2);
  return `${best ? fresh(c, 'lost', [`The best that you had there was ${best}.`, `They'd heard about ${best}, and had allowed for it.`, `There was one thing to get by, and it was ${best}.`, `It took them four minutes, and two of those were ${best}.`]) : 'There was nothing there to stop them.'}${miss.map((x) => ` ${x}.`).join('')}`;
}

export function raidOver(c: Ctx, v: Venue, op: Operation, win: boolean, lead: Person, s: Snap): boolean {
  const { w, rng } = c, k = cornerOf(w), pl = me(w), what = account(c, v, s, win), door = s.staff.find((x) => x.as === POST.door.label)?.p ?? s.staff[0]?.p;
  k.raids = k.raids.filter((x) => x.op !== op.id); k.raidRest = w.day + 260 + rng.int(0, 260);
  let extra = '', dead = -1, stood = -1, inside = -1;
  const gun = has(v, 'gun');
  if (win) {
    if (rng.chance(gun ? 0.3 : 0.06) && door && isAlive(door)) { murder(c, lead, door, { reason: 'business', place: `inside ${v.name}`, scene: 'hit' }); dead = door.id; extra = `${nm(door)} is dead. ${He(door)} was behind the counter.`; }
    else if (door && rng.chance(0.4)) { door.health = Math.max(5, door.health - rng.int(10, 30)); extra = `${nm(door)} was hurt. ${He(door)} wants you to know that ${he(door)} got one of them with a chair.`; }
    const loyal = s.staff.filter((x) => isAlive(x.p) && x.p.conn === undefined && x.p.outfitId === null).map((x) => x.p).filter((p) => loyalty(w, p.id, pl.id) > 12);
    if (loyal.length && rng.chance(0.6)) inside = rng.pick(loyal).id;
    k.lost.push({ venue: v.id, day: w.day, until: w.day + 130, to: op.outfit, by: lead.id, ...(inside >= 0 ? { inside } : {}) });
    pl.standing = Math.max(0, pl.standing - 3); k.hard = Math.max(0, (k.hard ?? 0) - 1.5); deed(w, { fear: -5, reach: -4 }); foe(w, lead.id, 'more');
    tale(w, v, `${nm(lead)} of ${w.outfits[op.outfit].name} took it from you.`); mark(w, `You lost ${v.name} to ${nm(lead)}.`);
  } else {
    if (gun && rng.chance(0.3) && door && isAlive(lead)) { const who = op.team.map((id) => P(w, id)).find((p) => isAlive(p)) ?? lead; murder(c, door, who, { reason: 'business', place: `on the floor of ${v.name}`, scene: 'hit' }); v.heat = Math.min(100, v.heat + 25); extra = `${nm(who)} is dead, on your floor. ${nm(door)} is sitting down. There'll be police.`; }
    else if (s.r.self && rng.chance(0.25)) { pl.health = Math.max(10, pl.health - rng.int(8, 22)); extra = 'You were hurt, and you didn\'t notice until somebody pointed at your shirt.'; }
    const brave = s.staff.filter((x) => isAlive(x.p)).sort((a, b) => skill(b.p, 'nerve') - skill(a.p, 'nerve'))[0]?.p ?? (s.run && s.run.id !== pl.id ? s.run : undefined);
    if (brave) { stood = brave.id; remember(w, brave.id, pl.id, { kind: 'bond', act: 'held_the_door', w: 10 }); tale(w, v, `${nm(brave)} held it when ${nm(lead)} came.`); k.seeds.push({ k: 'stood', o: 'held', who: brave.id, about: v.id, day: w.day, due: w.day + rng.int(200, 700) }); }
    k.hard = Math.min(5, (k.hard ?? 0) + 1.5); deed(w, { fear: 4, love: 2 }); pl.standing = Math.min(100, pl.standing + 2);
    foe(w, lead.id, rng.weighted([['wiser', 3], ['more', 3], ['respect', 3]] as const, (x) => x[1])?.[0] ?? 'more');
    once(w, 'held', `The first time that somebody came for a place of yours, and went home without it. It was ${v.name}.`);
  }
  if (isInside(w, pl)) { say(w, `${win ? `${cap(v.name)} was taken` : `Somebody came for ${v.name} and it held`}. ${what} ${extra}`, lead); return true; }
  raidLetters.raise?.(c, win ? 'cn_lost' : 'cn_held', { venue: v.id, by: lead.id, what: `${what}${extra ? ` ${extra}` : ''}`, dead, stood, inside, warned: s.r.known });
  return true;
}

// ---------------------------------------------------------------- getting it back

export function backOdds(w: World, id: number): number {
  const x = cornerOf(w).lost.find((y) => y.venue === id), v = venueOf(w, id);
  if (!x || !v || v.owner === undefined || me(w).outfitId === null) return 0;
  const men = freeMen(w).slice(0, 3), best = Math.max(skill(me(w), 'nerve'), ...men.map((p) => skill(p, 'nerve'))), m = P(w, v.manager), soon = w.day - x.day < 45;
  return lim(0.42 + (best + men.length * 2 + outfitStrength(w, w.outfits[me(w).outfitId!]) / 8 - (m ? skill(m, 'nerve') : 6) - 5 - outfitStrength(w, w.outfits[v.owner]) / 8) / 30 + (soon ? 0.12 : 0) + (x.inside !== undefined ? 0.15 : 0), 0.08, 0.88);
}
export function takeBack(c: Ctx, id: number, how: 'now' | 'table'): string {
  const { w, rng } = c, k = cornerOf(w), x = k.lost.find((y) => y.venue === id), v = venueOf(w, id), pl = me(w), no = busy(w);
  if (no) return no;
  if (!x || !v || pl.outfitId === null) return 'It has been theirs for too long. It would have to be taken like any other place, off the map.';
  const by = P(w, x.by), o = w.outfits[pl.outfitId], price = era(w, 260 * v.tier), h = hoursFor('racket_word');
  if ((w.player.ap ?? 0) < h) return noHours(h);
  if (how === 'table') {
    if (pl.wealth < price) return `They'd want ${$(price)}, and you haven't got it.`;
    spendHours(w, h);
    if (rng.chance(odds(w, 'presence', 0.2))) { spend(w, price, `to have ${v.name} back`); claimVenue(c, v, o); v.manager = pl.id; k.lost = k.lost.filter((y) => y !== x); deed(w, { love: 2, money: 2 }); tale(w, v, 'You talked it back, over veal.'); return say(w, `Three hours, and everybody was very sorry. It cost you ${$(price)}, and ${v.name} is yours. They've left it clean, and taken the clock.`, by); }
    k.lost = k.lost.filter((y) => y !== x); return say(w, 'They listened to it all and passed you the bread. It\'s staying where it is.', by);
  }
  spendHours(w, h);
  const p = backOdds(w, id), men = freeMen(w).slice(0, 3), ok = rng.chance(p);
  k.lost = k.lost.filter((y) => y !== x);
  for (const m of men) sendOut(w, [m.id], w.day, w.day + 20, v.hood);
  if (ok) { claimVenue(c, v, o); v.manager = pl.id; deed(w, { fear: 6, reach: 3 }); k.hard = Math.min(5, (k.hard ?? 0) + 1.5); tale(w, v, `You took it back${x.inside !== undefined ? `, and ${nm(P(w, x.inside))} had left the side door open` : ''}.`); if (isAlive(by)) foe(w, by.id, 'wiser'); addHeat(w, v.hood, 5); return say(w, `You went in at eight in the morning, while they were still finding out where the cups were kept. ${x.inside !== undefined ? `${nm(P(w, x.inside))} had stayed on under them, and left the side door off the latch. ` : ''}${cap(v.name)} is yours.`, by); }
  const hurt = men.length ? rng.pick(men) : pl; hurt.health = Math.max(5, hurt.health - rng.int(12, 28)); deed(w, { fear: -3 });
  return say(w, `They'd thought that you might. ${hurt.id === pl.id ? 'You were' : `${nm(hurt)} was`} carried out to the car, and it's still theirs.`, by, hurt);
}

// ---------------------------------------------------------------- the same thing done to somebody else

/** Places nearby that belong to somebody else, and what can be seen of them from the pavement. */
export function targets(w: World): Venue[] {
  const pl = me(w), k = cornerOf(w), near = new Set([k.hood, ...nextDoor(w, k.hood), ...ownPlaces(w).map((v) => v.hood)]);
  return pl.outfitId === null ? [] : w.venues.filter((v) => v.racket && v.owner !== undefined && v.owner !== pl.outfitId && near.has(v.hood)).sort((a, b) => hardness(w, a) - hardness(w, b) || b.tier - a.tier || a.id - b.id).slice(0, 8);
}
export const doorWord = (w: World, v: Venue) => { const n = hardness(w, v) + (P(w, v.manager) ? skill(P(w, v.manager)!, 'nerve') / 4 : 0); return n < 2.5 ? 'You could walk in' : n < 4.5 ? 'One man and a stool' : n < 7 ? 'They would hear you coming' : 'Shut up like a bank'; };
export function buyStaff(c: Ctx, id: number): string {
  const { w } = c, no = busy(w), v = venueOf(w, id), price = v ? era(w, 110 * v.tier) : 0, pl = me(w);
  if (no) return no;
  if (!v || v.owner === undefined || v.owner === pl.outfitId || pl.outfitId === null) return 'Not possible.';
  if (v.weak && v.weak.by === pl.outfitId && v.weak.until > w.day) return 'Somebody there is yours already.';
  if (pl.wealth < price) return `It would take ${$(price)}, and you haven't got it.`;
  if (!rested(w, `buy:${id}`)) return 'They are being careful who they talk to. Give it a few months.';
  const h = hoursFor('racket_word');
  if ((w.player.ap ?? 0) < h) return noHours(h);
  spendHours(w, h); spend(w, price, `a friend inside ${v.name}`); rest(w, `buy:${id}`, 200); deed(w, { secrets: 3 });
  if (c.rng.chance(odds(w, 'cunning', 0.3))) { v.weak = { by: pl.outfitId, until: w.day + 150 }; return say(w, `There's a boy at ${v.name} who washes the glasses and hasn't had a rise since he started. He'll leave the side door on the latch any night that you like, until about ${fmtMonth(w.day + 150)}.`); }
  (w.outfits[v.owner].grudges ??= {})[pl.outfitId] = (w.outfits[v.owner].grudges![pl.outfitId] ?? 0) + 5;
  return say(w, `The boy took the money, and told his uncle. The uncle runs ${v.name}.`);
}

// ---------------------------------------------------------------- what the page and the letters show

export interface RaidView {
  op: number; venue: number; place: string; hood: string; who?: PersonRef; outfit?: string; kind?: string; why?: string; when: string; known: number; hold?: string; surprise: string; lines: Line[]; answers: Choice[];
  strike?: { men: { ref: PersonRef; n: number }[]; ask?: string; done: boolean };
}
export function raidView(w: World, r: Raid): RaidView | undefined {
  const op = opOf(w, r), v = venueOf(w, r.venue);
  if (!op || !v || !r.known) return undefined;
  const lead = P(w, op.leader)!, d = defence(w, v, op.outfit, r), named = r.known >= 2, months = op.progress >= 60 ? 'within the month' : op.progress >= 30 ? 'in a month or two' : 'in two or three months', old = oldMan(w);
  return {
    op: r.op, venue: v.id, place: v.name, hood: w.hoods[v.hood].name, known: r.known, ...(named ? { who: ref(w, lead), outfit: w.outfits[op.outfit].name, kind: TYPES[typeOf(lead)].name, why: whyLine(w, r, lead) } : {}),
    when: `They'd be ready ${months}.`, lines: d.lines, surprise: '', hold: named ? pct(1 - winOdds(w, v, op, d.n)) : undefined,
    answers: answers(w, r).map((x) => ({ key: `raid.${x.key}:${r.op}`, label: x.label, hint: x.hint, hours: x.hours ? hoursFor('racket_word') : 0, price: x.price, odds: x.odds === undefined ? undefined : pct(x.odds), hard: x.hard, subs: x.subs, block: x.block ?? (x.price && me(w).wealth < x.price ? 'You haven\'t got it.' : undefined) })),
    strike: { men: freeMen(w).slice(0, 8).map((p) => ({ ref: ref(w, p), n: skill(p, 'nerve') })), ask: old ? nm(old) : undefined, done: !!r.tried?.includes('strike') },
  };
}
/** The chance that they get it, the way ops.ts settles it. */
export function winOdds(w: World, _v: Venue, op: Operation, def: number): number {
  const lead = P(w, op.leader)!, o = w.outfits[op.outfit];
  return lim(0.5 + (skill(lead, 'nerve') + op.team.length * 3 + outfitStrength(w, o) / 6 - def) / 30, 0.08, 0.88);
}
export const raidOf = (w: World, op: number): Raid | undefined => cornerOf(w).raids.find((r) => r.op === op && opOf(w, r));
export const raidLead = (w: World, r: Raid): Person | undefined => P(w, opOf(w, r)?.leader);
export { YEAR };
