// Outfits: the organisations people belong to. Layer 1 runs ranks, making men and succession;
// Layer 2 adds turf, rackets, the Sunday table and the Commission on top.
import { brewSchism, shakyStart } from './schism';
import { followNewCapo, isPicked, keepBest, wantsChair } from './crews';
import { yearOf } from './calendar';
import type { Outfit, Person, Rank, World } from './types';
import { age, chron, ensureIndex, has, isAlive, loyalty, P, remember, skill, type Ctx } from './world';
import { passOver } from './acts';
import { nm, his, He } from './text';
import { marriedTo } from './unions';
import { heirClaim } from './heirs';
import { raise } from './events';
import { swearVendetta, definingMemory } from './hostility';
import { chairTaken } from './warbook';
import { booksOpen, makeMan, outfitName, splitOutfit } from './family';
import { madeChecks, OATH_AGE, voucherFor } from './oath';
import { promote } from './gen';
import { holdsSeat } from './threads/ladder';
import { harmless, roseOn, trickScore } from './schemers';
import { backing, promisedTo, seatFilled } from './talk/backing';
import { rose, slyNote, step, whyChosen } from './career';

let memberKey = '';
let memberIdx: object | undefined;
let memberCache = new Map<number, Person[]>();
/** Everyone in the life for an outfit. Cached per day; rebuilt when anyone joins, leaves or dies. */
export function members(w: World, o: Outfit): Person[] {
  const idx = ensureIndex(w);
  const key = `${w.seed}|${w.day}|${idx.alive.size}|${idx.gen}`;
  // the index is rebuilt with every world (a new game, a load, an undo), so a different index is a different world
  if (key !== memberKey || memberIdx !== idx) {
    memberKey = key;
    memberIdx = idx;
    memberCache = new Map();
    for (const id of idx.alive) {
      const p = w.people[id];
      if (p.outfitId === null || p.rank === 'none') continue;
      let list = memberCache.get(p.outfitId);
      if (!list) memberCache.set(p.outfitId, (list = []));
      list.push(p);
    }
  }
  return (memberCache.get(o.id) ?? []).filter((p) => p.outfitId === o.id && p.rank !== 'none' && p.died === undefined);
}

const RANK_ORDER: Rank[] = ['boss', 'underboss', 'consigliere', 'capo', 'soldier', 'associate', 'none'];
export const rankValue = (r: Rank) => 6 - RANK_ORDER.indexOf(r);

/** What a seat at the top table is worth when the chair falls empty: rank first, and standing only decides among equals. */
const CHAIR_PULL: Partial<Record<Rank, number>> = { underboss: 80, consigliere: 50, capo: 20 };

/** Succession is consent backed by force. Rank comes first: the underboss, the consigliere and the capos stand for the
 *  chair, and standing, backing and blood decide among them. A soldier, however well liked, does not jump the men above
 *  him; he stands only when there is nobody above him left. The losers remember. */
export function outfitSuccession(c: Ctx, o: Outfit, dead: Person) {
  const { w, rng } = c;
  if (!o || o.dissolved) return;
  const m = members(w, o).filter((p) => p.id !== dead.id && age(w, p) >= 21 && (p.sex === 'm' || womenRun(w, o)));
  let claimants = m.filter((p) => p.rank in CHAIR_PULL);
  // nobody at the top table: the best of the made men, then the best of whoever is left
  if (!claimants.length) claimants = m.filter((p) => p.rank === 'soldier' && p.standing >= 45 && p.traits.includes('made'));
  const claim = heirClaim(w, o, dead);
  if (claim && !claimants.includes(claim.heir)) claimants.push(claim.heir);
  if (!claimants.length) {
    const any = m.sort((a, b) => rankValue(b.rank) - rankValue(a.rank) || b.standing - a.standing)[0];
    if (!any) { o.dissolved = w.day; chron(w, { kind: 'outfit_end', text: `With ${nm(dead)} gone there is nobody left to run ${o.name}. Its rackets are being divided by people who were not invited to the funeral.`, people: [dead.id], houses: [dead.houseId], weight: 4, public: true }); return; }
    claimants.push(any);
  }
  // the boss may have named someone; the underboss is heir by default
  const support = new Map<number, number>();
  for (const cl of claimants) support.set(cl.id, (CHAIR_PULL[cl.rank] ?? 0) + cl.standing * 1.0 + skill(cl, 'presence') * 2 + trickScore(w, cl) + (cl.heritage === o.heritage ? 20 : -45));
  for (const voter of m) {
    if (!voter.traits.includes('made')) continue;
    let bestId = -1, best = -1e9;
    const married = marriedTo(w, voter.houseId);
    const lead = claim ? claim.leads.get(voter.id) ?? (voter.capo !== undefined ? claim.leads.get(voter.capo) : undefined) : undefined;
    const word = claim ? Math.max(0, loyalty(w, voter.id, dead.id)) * 0.25 : 0;   // some of them do as the old man said because he said it
    const pledged = promisedTo(w, voter.id);   // he gave somebody his word on it (talk/backing.ts)
    for (const cl of claimants) {
      const v = cl.id === voter.id ? 30 : loyalty(w, voter.id, cl.id) + rankValue(cl.rank) * 8 + (cl.houseId === voter.houseId ? 25 : married?.has(cl.houseId) ? 12 : 0) + (cl.heritage === voter.heritage ? 10 : -10) + (lead === cl.id ? 45 : 0) + (pledged === cl.id ? 55 : 0) + (cl.id === claim?.heir.id ? 10 + word : 0) + rng.gauss() * 6;
      if (v > best) { best = v; bestId = cl.id; }
    }
    support.set(bestId, (support.get(bestId) ?? 0) + 10 + voter.standing / 5);
  }
  // the dead boss was the player, and he had said who: his word is worth the men who are behind it
  if (claim) support.set(claim.heir.id, (support.get(claim.heir.id) ?? 0) + claim.pull);
  const ranked = claimants.sort((a, b) => (support.get(b.id) ?? 0) - (support.get(a.id) ?? 0));
  // two strong men and one chair: sometimes the table settles on the man neither of them is afraid of (schemers.ts)
  let mild: Person | undefined;
  const [top, next] = ranked;
  if (next && !claim && top.id !== w.player.charId && (support.get(next.id) ?? 0) > (support.get(top.id) ?? 0) * 0.62 && rng.chance(0.4)) {
    mild = harmless(w, claimants, top, next);
    if (mild) { ranked.splice(ranked.indexOf(mild), 1); ranked.unshift(mild); w.metrics.harmless = (w.metrics.harmless ?? 0) + 1; }
  }
  const winner = ranked[0];
  if (winner.sex === 'f') w.metrics.womenLeaders = (w.metrics.womenLeaders ?? 0) + 1;
  const losers = ranked.slice(1).filter((p) => (support.get(p.id) ?? 0) > (support.get(winner.id) ?? 0) * 0.55);
  const prevRank = winner.rank;
  const bossWhy = claim && claim.heir.id === winner.id ? 'The old boss had said it would be him, and the men behind that word carried it.' : mild && mild.id === winner.id ? 'Two stronger men could not sit under each other, so the table settled on the man neither was afraid of.' : winner.houseId === dead.houseId ? `He was the old boss's own blood, and the table counted most of its weight his way.` : `The table counted ${claimants.length} names and most of its weight went to him.`;
  step(w, winner, 'up', `boss of ${o.name}`, bossWhy, { sly: mild && mild.id === winner.id ? undefined : slyNote(w, winner), rank: 'boss', of: o.id });
  winner.rank = 'boss'; winner.standing = Math.max(winner.standing, 80);
  promote(c, winner);
  if (o.kind === 'family' && !winner.traits.includes('made')) winner.traits.push('made');
  o.boss = winner.id;
  const fresh = outfitName(o, winner);
  if (!Object.values(w.outfits).some((x) => x !== o && !x.dissolved && x.name === fresh)) o.name = fresh;
  w.metrics.successions++;
  passOver(c, winner, losers, 'boss');
  seatFilled(c, o, 'boss', winner, claimants);
  chairTaken(w, o, 'boss', winner, prevRank);
  // fill the seat he left
  if (prevRank === 'underboss' || prevRank === 'capo' || prevRank === 'consigliere') fillSeat(c, o, prevRank);
  chron(w, {
    kind: 'succession', outfit: o.id, about: dead.id, head: `${nm(winner)} takes ${nm(dead)}'s chair`,
    text: mild
      ? `${nm(top)} would not sit under ${nm(next)}, and ${nm(next)} would not sit under ${nm(top)}. So they gave ${nm(dead)}'s chair to ${nm(winner)}, who had offended nobody in ${his(winner)} life and brought both of them a drink. It was to be for a year or so.`
      : losers.length
      ? `${nm(winner)} sits in ${nm(dead)}'s chair now. ${losers.slice(0, 2).map(nm).join(' and ')} kissed ${his(winner)} cheek at the funeral. Nobody at the table believed it.`
      : `${nm(winner)} sits in ${nm(dead)}'s chair now. The table stood when ${he(winner)} came in, and it was not a vote.`,
    people: [winner.id, dead.id, ...losers.map((l) => l.id)], houses: [winner.houseId], weight: 5, public: true,
  });
  // a proud loser with a heavy grievance may never accept it
  for (const l of losers) {
    if ((has(l, 'proud') || has(l, 'hotblooded')) && rng.chance(0.25) && !l.vendetta) swearVendetta(c, l, winner, definingMemory(w, l.id, winner.id));
  }
  // a close vote can split the family: the loser walks out with the men who voted for him
  const runnerUp = losers[0];
  if (runnerUp && runnerUp.id !== w.player.charId && (support.get(runnerUp.id) ?? 0) > (support.get(winner.id) ?? 0) * 0.65 && (has(runnerUp, 'proud') || has(runnerUp, 'ambitious') || runnerUp.ambition.kind === 'chair') && rng.chance(0.45)) {
    const backers = m.filter((p) => p.id !== runnerUp.id && p.id !== winner.id && p.id !== w.player.charId && loyalty(w, p.id, runnerUp.id) > loyalty(w, p.id, winner.id) + 5);
    if (backers.length >= 2) brewSchism(c, o, runnerUp, 'the succession');
  }
  if (!mild) roseOn(c, o, winner, 'boss');
  shakyStart(w, o, winner);
  const pl = w.people[w.player.charId];
  if (isAlive(pl) && pl.outfitId === o.id) raise(c, 'new_boss', { boss: winner.id, dead: dead.id, lost: losers.slice(0, 3).map((l) => l.id).join(',') });
}
const he = (p: Person) => (p.sex === 'm' ? 'he' : 'she');
/** From the seventies a crew, a gang or a syndicate is run by whoever can run it. The old families are slower. */
export const womenRun = (w: World, o: Outfit) => o.kind !== 'family' && yearOf(w.day) >= 1970;

/** A capo for every five or six made men, and never fewer than two. */
export function capoWant(m: Person[]): number { return Math.max(2, Math.floor(m.filter((p) => p.rank === 'soldier' || p.rank === 'capo').length / 5.5)); }

/** Who is looked at for a seat, nearest rank first: a capo's seat goes to a soldier, an underboss's to a capo. A man two
 *  ranks down is looked at only when nobody nearer is left, so standing alone never carries a soldier past the capos. */
const FEEDERS: Partial<Record<Rank, Rank[]>> = { underboss: ['capo', 'consigliere', 'soldier'], consigliere: ['capo', 'soldier'], capo: ['soldier'] };
/** An underboss is never an ordinary soldier. After the capos and the consigliere come the picked men (the Button Men
 *  and the Bag Men) of good standing; failing them, a made soldier of very high standing; failing him, the seat stays
 *  empty and is looked at again next quarter. */
export const UNDERBOSS_PICKED_STANDING = 45, UNDERBOSS_SOLDIER_STANDING = 60;
/** After a year with the chair empty, the bar for a made soldier drops to this, so a family is not left without a second for years. */
export const UNDERBOSS_LATE_STANDING = 40;
const underbossOk = (w: World, p: Person, o: Outfit): boolean => {
  if (p.rank === 'capo' || p.rank === 'consigliere') return true;
  if (p.rank !== 'soldier') return false;
  const late = o.noUnderboss !== undefined && w.day - o.noUnderboss >= 365;
  return p.standing >= (isPicked(w, p) ? UNDERBOSS_PICKED_STANDING : late ? UNDERBOSS_LATE_STANDING : UNDERBOSS_SOLDIER_STANDING) && (!late || p.traits.includes('made') || o.kind !== 'family');
};

/** Fill a seat from the men below it. `forced` names the man the thing has already been decided for (a contest the player
 *  was in, see threads/ladder.ts); `quiet` leaves the letters to whoever decided it. */
export function fillSeat(c: Ctx, o: Outfit, seat: Rank, forced?: Person, quiet = false) {
  const { w, rng } = c;
  const m = members(w, o).filter((p) => (p.sex === 'm' || womenRun(w, o)) && age(w, p) >= 21);
  const fit = new Map<number, boolean>();
  for (const p of m) fit.set(p.id, o.kind === 'family' ? p.traits.includes('made') : p.heritage === o.heritage || rng.chance(0.2));
  let below: Person[] = [];
  for (const rank of FEEDERS[seat] ?? []) {
    below = m.filter((p) => p.rank === rank && fit.get(p.id)).sort((a, b) => scoreFor(w, o, b) - scoreFor(w, o, a));
    // the player has said he does not want it, and for a couple of years nobody asks him again
    if (!forced) below = below.filter((p) => p.id !== w.player.charId || (w.player.cool?.[`no:${seat}`] ?? 0) <= w.day);
    // a chair goes to somebody who put his name up. When nobody has, the best of them is told that it is his
    if (!forced && seat === 'capo') { const up = below.filter((p) => p.id === w.player.charId || wantsChair(w, p)); if (up.length) below = up; }
    if (seat === 'underboss') {
      below = below.filter((p) => underbossOk(w, p, o));
      // among soldiers, the picked men go first; a made soldier of very high standing only when there are none
      if (rank === 'soldier' && below.some((p) => isPicked(w, p))) below = below.filter((p) => isPicked(w, p));
    }
    if (below.length) break;
  }
  if (seat === 'underboss' && !forced) o.noUnderboss = below[0] ? undefined : (o.noUnderboss ?? w.day);
  const chosen = forced ?? below[0];
  if (!chosen) return;
  if (chosen.id === w.player.charId && !forced && !quiet && !w.player.auto) { raise(c, 'seat_offer', { seat, boss: o.boss ?? -1 }); return; }
  const passed = below.filter((p) => p.id !== chosen.id).slice(0, forced ? 3 : 2).filter((p) => forced || (p.standing > chosen.standing - 5 && age(w, p) > age(w, chosen)));
  chairTaken(w, o, seat, chosen, chosen.rank);
  const wasRank = chosen.rank, chosenWhy = forced ? 'A decision outside the usual count put him there.' : whyChosen(w, o, chosen, below, passed, wantsChair(w, chosen));
  chosen.rank = seat;
  step(w, chosen, rose(wasRank, seat) ? 'up' : 'down', `${seat} of ${o.name}`, chosenWhy, { sly: slyNote(w, chosen), rank: seat, of: o.id });
  if (seat === 'capo') followNewCapo(w, o, chosen);
  // a capo who goes upstairs keeps the best few of his men and leaves the crew
  else if (chosen.id === w.player.charId) keepBest(w, o, chosen);
  promote(c, chosen);
  chosen.standing = Math.max(chosen.standing, seat === 'underboss' ? 70 : seat === 'consigliere' ? 60 : 50);
  if (chosen.sex === 'f') w.metrics.womenLeaders = (w.metrics.womenLeaders ?? 0) + 1;
  passOver(c, chosen, passed, seat);
  seatFilled(c, o, seat, chosen, below);
  roseOn(c, o, chosen, seat);
  if (chosen.id === w.player.charId && !quiet) raise(c, 'promoted', { seat });
  for (const p of passed) if (p.id === w.player.charId && !quiet) raise(c, 'passed_over', { chosen: chosen.id, seat });
}

/** Among men of the same rank: standing first, then the boss's own regard, the years he has served, and whoever has promised to say his name. */
export function scoreFor(w: World, o: Outfit, p: Person): number {
  const boss = P(w, o.boss);
  const served = p.joined !== undefined ? Math.min(8, Math.max(0, (w.day - p.joined) / 365)) : 0;
  return p.standing + (boss ? loyalty(w, boss.id, p.id) * 0.4 : 0) + (boss && boss.houseId === p.houseId ? 15 : 0) + skill(p, 'acumen') + skill(p, 'presence') + served * 1.5 + backing(w, p) + trickScore(w, p) + (p.traits.includes('diligent') ? 4 : p.traits.includes('lazy') ? -4 : 0);
}

const STANDING_BASE: Record<Rank, number> = { boss: 82, underboss: 66, consigliere: 62, capo: 52, soldier: 30, associate: 14, none: 6 };
/** Standing is what the street thinks of you now; deeds fade, positions remain. Called yearly. */
export function settleStanding(w: World) {
  for (const id of ensureIndex(w).alive) {
    const p = w.people[id];
    const base = STANDING_BASE[p.rank] + (p.rank === 'soldier' && isPicked(w, p) ? 8 : 0) + (p.rank === 'none' ? Math.min(14, Math.max(0, p.wealth) / 1500) : 0) + Math.min(10, p.kills * 2);
    p.standing = Math.max(0, Math.min(100, Math.round(p.standing + (base - p.standing) * 0.18)));
  }
}

/** Quarterly: the boss makes men, fills empty capo seats, and the young earn standing. */
export function outfitTick(c: Ctx) {
  const { w, rng } = c;
  for (const o of Object.values(w.outfits)) {
    if (o.dissolved) continue;
    const boss = P(w, o.boss);
    const m = members(w, o);
    if (!isAlive(boss)) {
      const dead = boss ?? m[0];
      if (dead) outfitSuccession(c, o, dead);
      continue;
    }
    const capos = m.filter((p) => p.rank === 'capo').length;
    const madeMen = m.filter((p) => p.rank === 'soldier' || p.rank === 'capo').length;
    const boys = m.filter((p) => p.rank === 'associate').length;
    // a capo for every five or six made men
    const want = capoWant(m);
    // a chair the player is in the running for is not filled behind his back: the contest decides it (threads/ladder.ts)
    if (capos < want && !holdsSeat(c, o, capos, want)) fillSeat(c, o, 'capo');
    // the player names his own two men when he is the boss (fearedletters.ts)
    const mineToName = o.boss === w.player.charId && !w.player.auto;
    if (!mineToName && !m.some((p) => p.rank === 'underboss') && rng.chance(0.5)) fillSeat(c, o, 'underboss');
    // the old men keep a counsellor at the table: when the consigliere's chair is empty, one of the capos is given it
    if (!mineToName && o.kind === 'family' && capos >= 3 && !m.some((p) => p.rank === 'consigliere') && rng.chance(0.3)) fillSeat(c, o, 'consigliere');
    // making men: the books are open, two or three a year; a big outfit with too few made men for its boys makes them
    // faster (crews and gangs just promote their best)
    // the books shut behind an oath for the better part of a year, unless the outfit is short of made men
    const hungry = madeMen < boys * 0.45 + 2;
    if (hungry && o.booksShut) o.booksShut = undefined;
    let madeNow = 0;
    let nights = rng.chance(0.3) ? 1 : 0;
    if (m.length >= 24 && madeMen < boys * 0.8) nights += rng.chance(0.7) ? 1 : 0;
    if (m.length >= 24 && madeMen < boys * 0.45) nights += 1;
    for (let night = 0; night < nights && booksOpen(w, o) && !((o.booksShut ?? 0) > w.day); night++) {
      const assoc = m.filter((p) => p.rank === 'associate' && (p.sex === 'm' || womenRun(w, o)) && age(w, p) >= OATH_AGE && (o.kind !== 'family' || p.heritage === o.heritage) && !((p.noMakeUntil ?? 0) > w.day)).sort((a, b) => scoreFor(w, o, b) - scoreFor(w, o, a));
      // a man is ready when he has what the oath asks of him; the books are the boss's to open, so they are not his to be missing
      const ready = (p: Person) => madeChecks(w, o, p).every((k) => k.ok || k.key === 'books');
      const pick = assoc.find(ready);
      if (pick) {
        const spoke = voucherFor(w, o, pick)?.id;         // before the oath takes his sponsor away
        makeMan(c, o, pick, boss); madeNow++;
        const passed = assoc.filter((p) => p !== pick).slice(0, 2).filter((p) => age(w, p) > age(w, pick) + 2 && p.standing >= pick.standing - 6);
        for (const p of passed) remember(w, p.id, pick.id, { kind: 'slight', act: 'passed_over', w: 8 });
        // those made on the same night share something
        const same = assoc.find((p) => p !== pick && ready(p));
        if (same && rng.chance(0.3)) { makeMan(c, o, same, boss); madeNow++; remember(w, same.id, pick.id, { kind: 'bond', act: 'made_together', w: 15 }); remember(w, pick.id, same.id, { kind: 'bond', act: 'made_together', w: 15 }); }
        if (pick.id === w.player.charId) raise(c, 'made', spoke !== undefined ? { boss: boss.id, spoke } : { boss: boss.id });
        else if (passed.some((p) => p.id === w.player.charId)) raise(c, 'passed_over', { chosen: pick.id, seat: 'made' });
        else if (pick.standing > 20 && rng.chance(0.4)) chron(w, { kind: 'made', text: `${nm(pick)} was made in a back room on ${rng.pick(['a Tuesday', 'Good Friday', 'a wet night in November', 'the eve of the feast'])}. ${He(pick)} burned the card in ${his(pick)} palm and did not flinch.`, people: [pick.id, boss.id], houses: [pick.houseId], weight: 1, public: false });
      }
    }
    if (madeNow > 0 && o.kind === 'family' && !hungry) o.booksShut = w.day + rng.int(150, 420);
    // payroll: the men who are not earning still have to eat, and the family pays it out of the stash
    // (a big rank and file is mostly earning for itself, so the stash feeds no more than two dozen mouths' worth)
    const share = Math.min(1, 24 / Math.max(1, m.length));
    for (const p of m) {
      const base = { boss: 0, underboss: 160, consigliere: 140, capo: 60, soldier: 45, associate: 25, none: 0 }[p.rank] * share;
      if (o.cash > base * 3) { o.cash -= base * 3; p.wealth += base * 3; }
    }
  }
  // civilians earn their wages
  for (const id of ensureIndex(w).full) {
    const p = w.people[id];
    if (p.outfitId === null && age(w, p) >= 16 && p.role !== 'homemaker' && p.role !== 'child') p.wealth += 3 * (48 + skill(p, 'acumen') * 3);
  }
}
