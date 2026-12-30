// The captains. A captain holds his ground the way a capo holds his: somebody above him wants something every month, and he
// gets it from the people below. What downtown wants is arrests. So each house on the map has a number that climbs (`need`),
// and when it is high enough a door is kicked in, and it is usually the door of whoever has not made himself a friend.
//
// A house may come to terms with a captain. He says what he takes and what he won't have. Keep to it and the phone rings
// before the wagons. Break it three times and he is worse than a stranger, because he knows where everything is.
import { Caller, type Offer } from '../directors/caller';
import { frontHelp } from '../connected';
import { afterRaid } from '../places/raided';
import { yearOf } from '../calendar';
import type { ForceRule, Hold, Outfit, Person, Precinct, Seat, Venue } from '../types';
import { has, isAlive, isInside, P, remember, skill, type Ctx } from '../world';
import { first, he, him, his, nm, numberWord } from '../text';
import { raise } from '../events';
import { holdOf, payFor, policeCover, touchHolds, officeName } from '../seats';
import { holderHeritage, integrityOdds } from '../data/seats';
import { makePerson } from '../gen';
import { newHouseFor } from '../family';
import { members } from '../outfits';
import { addHeat as hoodHeat, moveSentiment } from '../street';
import { addHeat, addOutfitHeat, ensureLaw } from '../law';
import { moodOf } from '../mood';
import { beatCover } from '../precautions';
import { isA } from '../data/rackets';
import {
  addSore, answersFor, cap, chairSide, dealOf, deskAt, desks, forceOf, groundOf, handles, holderOf, house9, lim, mayHit, me, mine, note, owes, paper, pinch, placesOn, preOf,
  running, seatOpen, seePre, sideOf, soreOf, struck, trustIn, WEATHER, youOwe, type Mine,
} from './kit';

// ---------------------------------------------------------------- the men at the house

/** Somebody for the beat or the desk: a patrolman, the sergeant who carries things up the stairs, or a detective in a brown suit. */
export function officer(c: Ctx, s: Seat, role: 'patrolman' | 'sergeant' | 'detective', age?: number): Person {
  const { w, rng } = c;
  const y = yearOf(w.day), odds = integrityOdds(y);
  const her = holderHeritage('captain', y, (ws) => rng.weighted(ws, (x) => x[1])![0]);
  const hood = rng.pick(s.hoods), house = newHouseFor(c, her, hood);
  house.law = true;
  const p = makePerson(c, { sex: y >= 1975 && rng.chance(0.15) ? 'f' : 'm', age: age ?? (role === 'patrolman' ? rng.int(23, 36) : rng.int(38, 51)), heritage: her, houseId: house.id, last: house.name, hood, tier: 'light', role });
  house.head = p.id;
  p.traits = p.traits.filter((t) => t !== 'honest' && t !== 'crooked');
  if (rng.chance(role === 'patrolman' ? odds.honest : odds.honest * 0.5)) p.traits.push('honest');
  else if (rng.chance(role === 'patrolman' ? odds.crooked : 0.6)) p.traits.push('crooked');
  return p;
}
const serves = (c: Ctx, id: number | undefined, role: string) => { const p = P(c.w, id); return isAlive(p) && p.role === role && !isInside(c.w, p) && c.w.day - p.born < 58 * 365.25 ? p : undefined; };
/** The patrolman and the sergeant of a house, by name. They are made up the first time anybody needs to know them. */
export function known(c: Ctx, s: Seat): { beat: Person; sarge: Person } {
  const x = preOf(c.w, s);
  const beat = serves(c, x.beat, 'patrolman') ?? officer(c, s, 'patrolman'), sarge = serves(c, x.sarge, 'sergeant') ?? officer(c, s, 'sergeant');
  x.beat = beat.id; x.sarge = sarge.id;
  return { beat, sarge };
}

// ---------------------------------------------------------------- terms

type Says = readonly ((h: Person, what: string) => string)[];
/** `wont`: how he says it, always to be read after "And" as well. `broke`: that it has happened (`what`: who was killed, if somebody was). */
export const RULE: Record<ForceRule, { short: string; wont: Says; broke: Says }> = {
  blood: { short: 'No bodies', wont: [
    (h) => `No bodies on ${his(h)} ground. A body means a detective, and a detective means a second set of books.`,
    (h) => `Nobody turns up dead in ${his(h)} streets. There's a river, and the river belongs to the harbour squad.`,
    (h) => `Whoever has to be shot gets shot over the bridge. The captain over there is a man ${he(h)} can't stand.`,
    (h) => `No killings on ${his(h)} side of the avenue. The last one took forty-one forms, and ${he(h)} typed them with two fingers.`,
    (h) => `Anybody who's alive on ${his(h)} ground in the evening is to be alive on it in the morning.`,
  ], broke: [
    (h, v) => `There was a body on ${his(h)} ground${v ? `: ${v}` : ''}`,
    (h, v) => (v ? `${v} lived on ${his(h)} ground, and has stopped` : `Somebody has stopped living on ${his(h)} ground`),
    (h, v) => `Somebody killed ${v || 'a man'}, and the forms are on ${his(h)} desk`,
  ] },
  dope: { short: 'No heroin', wont: [
    (h) => `No heroin on ${his(h)} ground. ${h.sex === 'f' ? 'She' : 'He'} has said so to better people than you.`,
    (h) => `If ${he(h)} finds a needle in a doorway, ${he(h)}'ll come and see you about it first, whoever's needle it is.`,
    () => `No heroin, not a spoon of it. Two boys were carried down the stairs this year, and one of them was the grocer's.`,
    (h) => `No heroin, and no telling ${him(h)} that it's only to get people through the week. ${h.sex === 'f' ? 'She' : 'He'} has heard that from a doctor.`,
  ], broke: [
    (h) => `There is heroin being sold on ${his(h)} ground`,
    (h) => `One of ${his(h)} patrolmen bought heroin on ${his(h)} ground, in uniform, to see if it could be done`,
    (h) => `Somebody is selling heroin from a door that ${he(h)} walks past`,
  ] },
  noise: { short: 'Nothing for the papers', wont: [
    () => 'Nothing that gets into the papers. If a photographer comes, somebody has to have been arrested.',
    (h) => `Nothing that wakes the monsignor. The rectory is on ${his(h)} ground, and the monsignor has the commissioner's private number.`,
    (h) => `No broken windows, and no ladies writing to the newspaper about them. ${h.sex === 'f' ? 'She' : 'He'} reads the letters page first.`,
    (h) => `Whatever you do is to be done quietly. If downtown rings up to ask what the noise was, ${he(h)}'s going to tell them.`,
  ], broke: [
    (h) => `${h.sex === 'f' ? 'Her' : 'His'} streets have been in the papers`,
    (h) => `Downtown rang ${him(h)} up to ask what the noise was`,
    (h) => `There was a reporter on ${his(h)} stairs this morning, asking how to spell ${his(h)} name`,
  ] },
  badge: { short: 'Hands off his men', wont: [
    (h) => `Nobody lays a hand on a policeman. ${h.sex === 'f' ? 'She' : 'He'} was one.`,
    (h) => `Nobody touches ${his(h)} men. They can be insulted, if it's done politely.`,
    (h) => `A policeman on ${his(h)} ground gets hit by his sergeant, and by nobody else.`,
    (h) => `If one of ${his(h)} men goes home with a black eye, ${he(h)} wants it to be from a door.`,
  ], broke: [
    (h) => `Somebody laid a hand on one of ${his(h)} men`,
    (h) => `One of ${his(h)} men went home with the print of somebody's ring on one cheek`,
    (h) => `A policeman got hurt on ${his(h)} ground, and ${he(h)} knows which table it came from`,
  ] },
  season: { short: 'An arrest every half-year', wont: [() => 'An arrest every half-year, with a face people will recognise.'], broke: [
    () => 'Six months went by without an arrest',
    (h) => `${h.sex === 'f' ? 'She' : 'He'} was promised a face every half-year, and the half-year has been and gone`,
    (h) => `The arrest you promised ${him(h)} is late`,
    (h) => `${h.sex === 'f' ? 'She' : 'He'} had ${his(h)} hair cut in good time, and nobody was arrested`,
  ] },
};
export const RULES = Object.keys(RULE) as ForceRule[];
/** How long he waits for the arrest he was promised. */
export const SEASON = 190;

/** What this captain would ask of this outfit: a good or a bad price, by how he lives, what there is to look away from, and what they have done to him. */
export function termsFor(w: Ctx['w'], s: Seat, o: Outfit): { pay: number; rules: ForceRule[] } {
  const h = holderOf(w, s);
  if (!h) return { pay: 0, rules: [] };
  const side = sideOf(h), places = placesOn(w, o.id, s), loud = places.filter((v) => isA(v.racket, 'drugs')).length;
  const size = lim(0.55 + places.length * 0.13 + loud * 0.25, 0.55, 2.4);
  const pay = side === 'school' ? 0 : Math.max(10, Math.round((payFor(w, s) * size * (side === 'front' ? 0.6 : 1.05) * (has(h, 'greedy') || has(h, 'spendthrift') ? 1.25 : 1) * WEATHER[chairSide(w)].money * (1 + soreOf(w, o.id) / 130) * (seePre(w, s).scared && o.id === me(w)?.outfitId ? 0.6 : 1)) / 5) * 5);
  const wants: ForceRule[] = [];
  if (has(h, 'devout') || has(h, 'oldschool') || side === 'school') wants.push('dope');
  if (has(h, 'proud') || has(h, 'veteran') || has(h, 'hotblooded')) wants.push('badge');
  wants.push('blood', 'noise', 'badge', 'dope');
  // he does not make a rule about a thing they are doing already: he puts it on the bill
  const fair = [...new Set(wants)].filter((r) => r !== 'dope' || side === 'school' || !loud);
  const n = side === 'friday' ? 1 : side === 'front' ? 1 : 2;
  const rules = fair.slice(0, n);
  if (side === 'front') rules.unshift('season');
  return { pay, rules };
}

/** Shake on it. */
export function comeToTerms(c: Ctx, s: Seat, o: Outfit, pay: number, rules: ForceRule[], trust: number) {
  const { w } = c, x = preOf(w, s), h = holderOf(w, s);
  x.deal = { outfit: o.id, since: w.day, pay, trust: lim(trust), rules, strikes: 0, gave: w.day };
  x.met = true;
  if (x.aim?.at === o.id) x.aim = undefined;
  if (pay > 0) { s.payroll[o.id] = pay; w.metrics.payrolls++; }
  touchHolds();
  if (h) note(w, `You came to terms with Captain ${h.last} of ${house9(s)}. ${pay ? `$${pay.toLocaleString('en-US')} a month, on the first Friday.` : `${cap(he(h))} takes nothing, and has said what ${he(h)} will not have.`}`, s.id);
}

/** It is over: by his choice, by yours, or because he has gone. */
export function endTerms(c: Ctx, s: Seat, how: 'broken' | 'dropped' | 'gone') {
  const { w } = c, x = preOf(w, s), d = x.deal;
  if (!d) return;
  x.deal = undefined;
  if (s.payroll[d.outfit] !== undefined) { delete s.payroll[d.outfit]; touchHolds(); }
  // a captain who has been made a fool of knows which doors are yours
  if (how === 'broken') { x.aim = { at: d.outfit, until: w.day + 150 }; x.need = lim(x.need + 15); }
}

/** He keeps count. */
export function strike(c: Ctx, s: Seat, rule: ForceRule, what = '') {
  const { w } = c, x = preOf(w, s), d = x.deal, m = mine(w);
  if (!d || (d.broke?.[rule] !== undefined && w.day - d.broke[rule]! < 180)) return;
  (d.broke ??= {})[rule] = w.day;
  d.strikes++;
  d.trust = lim(d.trust - 16);
  if (d.strikes >= 3) {
    endTerms(c, s, 'broken');
    if (m && d.outfit === m.o.id) raise(c, 'fp_over', { seat: s.id, rule, what });
    return;
  }
  if (m && d.outfit === m.o.id) raise(c, 'fp_strike', { seat: s.id, rule, what, n: d.strikes });
}

/** Has anything he said he would not have been going on? */
function watchRules(c: Ctx, s: Seat, x: Precinct) {
  const { w } = c, d = x.deal;
  if (!d) return;
  if (d.rules.includes('blood')) {
    const k = (w.killings ?? []).filter((q) => q.day > w.day - 32 && q.day >= d.since && q.killerOutfit === d.outfit).find((q) => { const v = w.people[q.victim]; return v && s.hoods.includes(v.hood); });
    if (k) return strike(c, s, 'blood', nm(w.people[k.victim]));
  }
  if (d.rules.includes('dope') && w.venues.some((v) => v.owner === d.outfit && isA(v.racket, 'drugs') && s.hoods.includes(v.hood) && running(w, v))) return strike(c, s, 'dope');
  if (d.rules.includes('noise') && s.hoods.some((h) => (w.hoodState[h]?.heat ?? 0) > 66)) return strike(c, s, 'noise');
  if (d.rules.includes('season') && w.day - (d.gave ?? d.since) > SEASON) { d.gave = w.day - 60; return strike(c, s, 'season'); }
}

// ---------------------------------------------------------------- raids

const PAYS: Record<Hold, number> = { owned: 0.12, compromised: 0.35, indebted: 0.45, friendly: 0.65, neutral: 1, crusader: 3 };

interface Mark { o: Outfit; places: Venue[]; wt: number }
/** Whose doors are nearest when a captain wants one kicked in. */
export function marksOf(w: Ctx['w'], s: Seat, x: Precinct): Mark[] {
  const by = new Map<number, Venue[]>();
  for (const v of w.venues) if (running(w, v) && s.hoods.includes(v.hood)) { const a = by.get(v.owner!); if (a) a.push(v); else by.set(v.owner!, [v]); }
  const out: Mark[] = [], you = me(w)?.outfitId;
  for (const [oid, places] of by) {
    const o = w.outfits[oid];
    if (!o || o.dissolved || !mayHit(w, o)) continue;
    let wt = places.reduce((n, v) => n + v.tier * (0.6 + v.heat / 60), 0) * (0.5 + (o.heat ?? 0) / 50) * (1 + soreOf(w, oid) / 50) * PAYS[holdOf(w, s, oid)];
    if (x.aim && x.aim.until > w.day && x.aim.at === oid) wt *= 5;
    if (x.deal?.outfit === oid) wt *= x.deal.strikes >= 2 ? 0.8 : x.deal.trust >= 35 ? 0.12 : 0.4;
    if (oid === you && !w.player.auto && (x.shy ?? 0) > w.day) continue;
    if (oid === you && (w.force?.careful ?? 0) > w.day) wt *= 0.5;       // they are looking in their own drawers (moves.ts)
    if (oid === you && s.hoods.some((i) => beatCover(w, i) > 0)) wt *= 0.65;   // the patrolman on his street is on a retainer (precautions.ts)
    if (wt > 0) out.push({ o, places, wt });
  }
  return out.sort((a, b) => b.wt - a.wt);
}

export interface Blow { places: Venue[]; taken: Person[]; seized: number; text: string }
const AXES = ['axes and a photographer', 'two wagons and a man from the Ledger', 'warrants that nobody had seen a judge sign', 'a locksmith, because the last door had cost them $40', 'eleven men and a dog that was supposed to be able to smell whiskey',
  'sledgehammers, and an inspector who kept his gloves on', 'a list, and read from it', 'forty years of service between them and one good flashlight', 'half the day shift, on overtime'];
const LATER = ['radios on their belts and a television truck behind', 'a battering ram with a face painted on it', 'windcheaters that said POLICE on the back in yellow', 'a warrant from a judge who had been got out of bed', 'a van that said BREAD on the side', 'a camera crew who asked them to do the door again'];

/** They come through the door. Whoever it belongs to loses the place for a while, and what was on the tables. */
export function raidOn(c: Ctx, s: Seat, o: Outfit, places: Venue[], how: { days?: [number, number]; arrest?: number; staged?: boolean; quiet?: boolean } = {}): Blow {
  const { w, rng } = c, x = preOf(w, s), you = me(w);
  const taken: Person[] = [];
  let seized = 0;
  for (const v of places) {
    const [lo, hi] = how.days ?? [30, 90];
    v.closedUntil = Math.max(v.closedUntil ?? 0, w.day + Math.round(rng.int(lo, hi) * (v.book?.fit.includes('steel') ? 0.5 : 1) * frontHelp(w, v)));
    afterRaid(c, v);
    seized += v.stash; v.stash = 0;
    if (v.book?.till) { const n = Math.round(v.book.till * (v.book.fit.includes('safe') ? 0.25 : 0.5)); seized += n; v.book.till -= n; } v.heat *= 0.35;
    const cut = Math.round(Math.min(Math.max(0, o.cash), 260 * v.tier) * 0.5);
    o.cash -= cut; seized += cut;
    const g = v.pit === undefined ? P(w, v.manager) : undefined;   // with a pit boss, it is he who is standing there
    if (g && isAlive(g) && !isInside(w, g) && rng.chance((how.arrest ?? 0.5) * (v.book?.fit.includes('backway') ? 0.5 : 1))) {
      if (g.id === you?.id) { addHeat(g, 7); taken.push(g); w.metrics.arrests++; }
      else if (pinch(c, g, rng.int(25, 130))) taken.push(g);
    }
  }
  for (const h of new Set(places.map((v) => v.hood))) { const st = w.hoodState[h]; if (st) st.heat *= 0.6; }
  x.need = lim(x.need - 26 - places.length * 6 - taken.length * 6);
  x.last = w.day;
  w.metrics.crackdowns++;
  if (you?.outfitId === o.id && !w.player.auto && !how.staged) struck(w);
  const h = holderOf(w, s), where = w.hoods[places[0].hood]?.name ?? 'the neighbourhood', year = yearOf(w.day);
  const names = places.slice(0, 3).map((v) => v.name).join(' and ');
  const shut = `${cap(names)} ${places.length === 1 ? 'was' : 'were'} padlocked`;
  const cell = taken.length ? ` ${taken.map((p) => (p.id === you?.id ? 'You' : nm(p))).join(' and ')} ${taken.length === 1 && taken[0].id !== you?.id ? 'was' : 'were'} taken away.` : '';
  const kit = rng.pick(year >= 1968 ? LATER : AXES);
  const text = rng.pick([
    `${h ? `Captain ${h.last}'s men` : 'The precinct'} came through ${where} with ${kit}. ${shut}.${cell}`,
    `${cap(house9(s))} went into ${names} at ${rng.pick(['six in the morning', 'ten at night', 'a quarter to four', 'the end of the last race'])} with ${kit}.${cell || ' The place was full, and everybody in it was named Smith.'} There is a padlock on the door and a policeman beside it, eating.`,
    `A raid on ${names}, in ${where}. They brought ${kit}.${cell}${seized > 400 ? ` They counted $${(Math.round(seized / 50) * 50).toLocaleString('en-US')} onto a table for the cameras. It had been more before they counted it.` : ' They took the tables out to the pavement and broke them there, where people could see.'}`,
  ]);
  if (!how.quiet) paper(w, text, [...taken.filter((p) => p.id !== you?.id), h], you?.outfitId === o.id || places.length > 1 ? 3 : 2, true, rng.pick([`Raid in ${where}`, `Police padlock ${places.length === 1 ? 'a place' : `${numberWord(places.length)} places`} in ${where}`, `${cap(house9(s))} makes its numbers`]), 'raid');
  return { places, taken, seized, text };
}

/** Which doors, when he has made up his mind whose. The loudest first. */
export function doors(c: Ctx, s: Seat, places: Venue[]): Venue[] {
  const n = 1 + (c.rng.chance(0.3) ? 1 : 0) + (s.crusade && c.rng.chance(0.5) ? 1 : 0);
  return places.slice().sort((a, b) => b.heat * b.tier - a.heat * a.tier || a.id - b.id).slice(0, Math.max(3, n)).sort(() => c.rng.next() - 0.5).slice(0, n);
}

/** How good a warning he would get: a call from the captain's own desk, a word from the man on the beat, or only a smell. */
export function noticeOf(w: Ctx['w'], s: Seat, m: Mine): 'call' | 'beat' | 'smell' {
  const h = holderOf(w, s), d = dealOf(w, s), x = seePre(w, s), f = Math.max(0, policeCover(w, m.o.id, s.hoods[0]));
  if ((d && d.trust >= 30 && d.pay > 0) || (h && owes(w, h)) || (!d && f >= 0.8)) return 'call';
  const beat = P(w, x.beat);
  if ((beat && isAlive(beat) && trustIn(w, beat) >= 38) || (x.ring ?? 0) > w.day || f >= 0.3 || s.hoods.some((i) => beatCover(w, i) > 0 || moodOf(w, i, m.o.id).warm > 0.4)) return 'beat';
  return 'smell';
}

/** Send a captain's men to an outfit, if they may go. The manhunt uses this for the player's side, so that its limits hold. */
export function visit(c: Ctx, s: Seat, o: Outfit) { const places = placesOn(c.w, o.id, s); if (places.length && mayHit(c.w, o)) goFor(c, s, { o, places, wt: 1 }); }

/** A captain has made up his mind. If it is the player's door, the player is told, one way or another, before the axes. */
function goFor(c: Ctx, s: Seat, k: Mark) {
  const { w, rng } = c, m = mine(w);
  if (m && k.o.id === m.o.id) {
    const his9 = k.places.filter((v) => answersFor(w, m, v));
    if (his9.length) { const vs = doors(c, s, his9), { aim } = seePre(w, s); raise(c, 'fp_raid', { seat: s.id, places: vs.map((v) => v.id).join(','), how: noticeOf(w, s, m), aimed: aim?.at === m.o.id ? (aim.by !== undefined && aim.by !== m.o.id ? 1 : 2) : 0 }); struck(w); return; }
  }
  const f = Math.max(0, policeCover(w, k.o.id, k.places[0].hood));
  if (f >= 0.45 && rng.chance(f * 0.4)) {
    preOf(w, s).need -= 12; preOf(w, s).last = w.day;
    if (m && k.o.id === m.o.id) note(w, `${cap(house9(s))} hit ${k.places[0].name} and found coffee cups. Somebody on your side had made a telephone call.`, s.id);
    return;
  }
  raidOn(c, s, k.o, doors(c, s, k.places));
}

// ---------------------------------------------------------------- pointing them

/** Point a captain at an outfit. `by` is whoever asked. */
export function aimAt(w: Ctx['w'], s: Seat, at: number, by: number | undefined, days = 120) { preOf(w, s).aim = { at, by, until: w.day + days }; }

/** The other houses use their captains too, on each other and on the player. */
function othersAim(c: Ctx) {
  const { w, rng } = c;
  for (const s of desks(w)) {
    const x = preOf(w, s);
    if (x.aim && x.aim.until <= w.day) x.aim = undefined;
    if (x.aim) continue;
    for (const k of Object.keys(s.payroll)) {
      const o = w.outfits[Number(k)];
      if (!o || o.dissolved || o.id === me(w)?.outfitId || !rng.chance(0.18)) continue;
      const at = marksOf(w, s, x).filter((q) => q.o.id !== o.id && ((o.grudges?.[q.o.id] ?? 0) >= 18 || w.wars.some((y) => !y.ended && ((y.a === o.id && y.b === q.o.id) || (y.b === o.id && y.a === q.o.id))))).sort((a, b) => (o.grudges?.[b.o.id] ?? 0) - (o.grudges?.[a.o.id] ?? 0))[0];
      if (at) { aimAt(w, s, at.o.id, o.id); break; }
    }
  }
}

/** An outfit that pays a captain keeps him in arrests as well: one of its own nobodies, or somebody else's man. */
function othersFeed(c: Ctx, s: Seat, x: Precinct) {
  const { w, rng } = c;
  if (x.need < 68) return;
  const payer = Object.keys(s.payroll).map((k) => w.outfits[Number(k)]).find((o) => o && !o.dissolved && o.id !== me(w)?.outfitId);
  if (!payer || !rng.chance(0.3)) return;
  const local = (o: Outfit) => members(w, o).filter((q) => (q.rank === 'associate' || q.rank === 'soldier') && s.hoods.includes(q.hood) && !isInside(w, q) && q.id !== w.player.charId && q.houseId !== w.player.houseId);
  const other = Object.values(w.outfits).filter((o) => !o.dissolved && o.id !== payer.id && mayHit(w, o) && placesOn(w, o.id, s).length > 0);
  const from = rng.chance(0.55) && other.length ? rng.pick(other) : payer;
  const who = local(from).sort((a, b) => a.standing - b.standing)[0];
  if (!who || !pinch(c, who, rng.int(45, 150))) return;
  x.need = lim(x.need - 32);
  const m = mine(w);
  if (from.id === m?.o.id) {
    x.fed = { who: who.id, by: payer.id, day: w.day };
    struck(w);
    paper(w, `They came for ${nm(who)} at ${rng.pick(['his mother\'s', 'the barber\'s', 'breakfast', 'the ball game'])}, two detectives from ${house9(s)} who knew which chair he would be in. Somebody had told them.`.replace('his mother', `${his(who)} mother`), [who], 2, false);
    note(w, `${nm(who)} of ${m.o.name} was handed to ${house9(s)}. Captains do not find a man that quickly on their own.`, s.id);
  }
}

// ---------------------------------------------------------------- the month

/** Every captain has his month: the number climbs, the rules are looked at, and somebody's door may go in. */
export function precinctsMonthly(c: Ctx, month: number) {
  const { w, rng } = c, f = forceOf(w), law = ensureLaw(w), m = mine(w);
  const air = WEATHER[chairSide(w)], reform = (law.reformUntil ?? 0) > w.day;
  for (const k in f.sore) { f.sore[k] *= 0.965; if (f.sore[k] < 1) delete f.sore[k]; }
  if (month % 3 === 0) othersAim(c);
  // the player's own precincts are looked at more often than the rest of the city's: he is there to see it
  const near = new Set(m ? groundOf(w, m).map((g) => g.s.id) : []);
  for (const s of desks(w)) {
    const h = holderOf(w, s);
    if (!h || !seatOpen(w, s)) continue;
    const was = f.pre[s.id];
    if (was && was.who !== s.holder) changed(c, s, was);
    const x = preOf(w, s);
    if (x.blind && x.blind.until <= w.day) x.blind = undefined;
    const hot = s.hoods.reduce((n, i) => Math.max(n, w.hoodState[i]?.heat ?? 0), 0);
    x.need = lim(x.need * 0.988 + (1.7 + law.outrage / 40 + (sideOf(h) === 'front' ? 0.8 : 0) + Math.max(0, hot - 35) / 30 + (reform ? 0.8 : 0)) * air.need);
    if (x.deal) { terms(c, s, x); watchRules(c, s, x); }
    othersFeed(c, s, x);
    const urge = x.need + (hot - 40) * 0.5 + (s.crusade ? 22 : 0) + (x.aim ? 20 : 0);
    if (urge > 50 && rng.chance(Math.min(0.28, (urge - 50) / 100 * (near.has(s.id) ? 0.6 : 0.13)))) {
      const marks = marksOf(w, s, x), pick = rng.weighted(marks, (q) => q.wt);
      if (pick) goFor(c, s, pick); else x.need = lim(x.need - 8);
    }
  }
  if (m && handles(w)) toKnow(c, m);
}

/** The envelope, and what a month of keeping to it is worth. */
function terms(c: Ctx, s: Seat, x: Precinct) {
  const { w } = c, d = x.deal!, o = w.outfits[d.outfit], h = holderOf(w, s)!;
  if (!o || o.dissolved || s.crusade?.against === d.outfit) return endTerms(c, s, 'dropped');
  if (d.pay > 0 && s.payroll[d.outfit] === undefined) {
    // the envelope did not come, or somebody else's was fatter
    d.trust = lim(d.trust - 14);
    if (d.trust <= 6) { endTerms(c, s, 'dropped'); note(w, `Captain ${h.last} of ${house9(s)} has stopped expecting anything on a Friday, and has stopped looking away.`, s.id); }
    return;
  }
  // keeping to it is worth something every month, and it is worth less the better he knows you
  if (d.trust < 70) d.trust = lim(d.trust + (d.pay > 0 ? 1.1 : 0.7) * (1 - d.trust / 100) * 1.6);
  if (d.strikes && w.day - Math.max(...Object.values(d.broke ?? { a: 0 })) > 900) { d.strikes--; note(w, `Captain ${h.last} has decided to forget one of the things he was holding against you. He mentioned it, so that you would know what he had forgotten.`, s.id); }
}

/** Nothing else about the police is waiting to be read. */
const near1 = (c: Ctx, s: Seat) => s.hoods.includes(me(c.w)?.hood ?? -1) || !c.w.pending.some((d) => d.kind === 'fp_newcap');
/** A different man behind the desk. What was agreed was agreed with the last one. */
function changed(c: Ctx, s: Seat, was: Precinct) {
  const { w } = c, m = mine(w), h = holderOf(w, s), old = P(w, was.who);
  const had = was.deal, x = preOf(w, s), g = w.force?.gone?.[s.id];
  if (g) delete w.force!.gone![s.id];
  if (!m || !h) return;
  const places = placesOn(w, m.o.id, s).filter((v) => answersFor(w, m, v));
  if (!places.length && s.hoods.includes(m.p.hood) === false && !had) return;
  if (h.houseId === w.player.houseId) return;
  if (handles(w) && (had || places.length >= 2 || (places.length && near1(c, s)))) { x.met = true; raise(c, 'fp_newcap', { seat: s.id, old: old?.id ?? '', had: had && had.outfit === m.o.id ? (had.pay > 0 ? 2 : 1) : 0, how: g?.how ?? '', by: g?.by ?? '', from: g?.from ?? '' }); }
  else note(w, `${cap(house9(s))} has a new man behind the desk: ${nm(h)}, ${officeName(s.title)}.`, s.id);
}

/** The outfit had a captain already, by an envelope that somebody else arranged: now there is a man to deal with. And talk about the player dies down. */
function toKnow(c: Ctx, m: Mine) {
  const { w } = c, f = forceOf(w);
  if (m.top) for (const { s } of groundOf(w, m)) {
    const x = preOf(w, s), h = holderOf(w, s);
    if (!h || h.houseId === w.player.houseId || dealOf(w, s) || s.payroll[m.o.id] === undefined) continue;
    x.deal = { outfit: m.o.id, since: w.day, pay: s.payroll[m.o.id], trust: 42, rules: termsFor(w, s, m.o).rules.filter((r) => r !== 'season'), strikes: 0, gave: w.day };
    x.met = true;
  }
  if (f.whisper) f.whisper = Math.max(0, f.whisper - 1.4);
}
/** The captains who have a reason to come and see the player, for the Director to choose from. */
export const CAPTAIN_CALLS = new Caller('the captains', {
  offers: (c) => {
    const { w, rng } = c, m = mine(w), out: Offer[] = [];
    if (!m || !handles(w) || (w.player.cool?.force ?? 0) > w.day) return out;
    const hush = (days: number) => { (w.player.cool ??= {}).force = w.day + days; };
    for (const { s, places } of groundOf(w, m)) {
      const x = preOf(w, s), h = holderOf(w, s);
      if (!h || h.houseId === w.player.houseId) continue;
      const d = dealOf(w, s), friend = d ? d.trust : trustIn(w, h);
      // a captain who is on terms, and short of an arrest, asks before he goes looking
      if (x.need >= 58 && (d || friend >= 45 || owes(w, h) || youOwe(w, h)) && w.day - (x.asked ?? -999) > 230 && sideOf(h) !== 'school' && rng.chance(0.5)) out.push({ kind: 'fp_need', with: { seat: s.id }, weight: 2, taken: () => { x.asked = w.day; hush(70); } });
      // and one who has never met you sends his compliments, once you have something on his ground worth his while
      else if (!x.met && !d && places.length && m.p.rank !== 'associate' && s.payroll[m.o.id] === undefined && s.crusade?.against !== m.o.id && rng.chance(0.12 + places.length * 0.055)) out.push({ kind: 'fp_terms', with: { seat: s.id }, taken: () => { x.met = true; hush(60); } });
    }
    if ((forceOf(w).whisper ?? 0) >= 34 && m.p.rank !== 'boss' && rng.chance(0.33)) out.push({ kind: 'fp_whisper', taken: () => hush(60) });
    return out;
  },
});

/** A policeman was hurt. It is felt in one house: harder months, and a captain who takes it personally. */
export function felt(c: Ctx, s: Seat | undefined, oid: number | null, n: number) {
  const { w } = c;
  addSore(w, oid, n);
  if (!s) return;
  const x = preOf(w, s);
  x.need = lim(x.need + n);
  if (oid !== null && (!x.aim || x.aim.at !== oid)) x.aim = { at: oid, until: w.day + 120 };
  if (x.deal && x.deal.outfit === oid) strike(c, s, 'badge');
}

/** For the street: whatever cools a neighbourhood. */
export function cool(c: Ctx, s: Seat, by: number) { for (const h of s.hoods) { const st = c.w.hoodState[h]; if (st) st.heat *= by; } }
export { hoodHeat, moveSentiment, addOutfitHeat, remember, skill, deskAt, first, he, him, his };
