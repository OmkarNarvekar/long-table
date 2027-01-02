// The Family: crews and kick-ups, recruiting, the Sunday table, factions, splits, and the birth and death
// of outfits. Layer 2.
import { crewWork } from './livings';
import { ext, rules } from './ext';
import { shakyStart } from './schism';
import { keepShare, mindCap } from './minding';
import { fillPicked, keepMen, makeOwn, capRank, mindRank, roomForOwn } from './crews';
import { dateOf, liveIn, yearOf } from './calendar';
import { eraMod } from './era';
import { HOODS } from './data/places';
import { LAST } from './data/names';
import { CREW_WORDS } from './data/titles';
import type { Faction, FactionKind, Heritage, House, Memory, Outfit, OutfitKind, Person, Venue, World } from './types';
import { age, bumpGen, chron, ensureIndex, getRel, has, hatred, isAlive, isInside, isJailed, isLawman, kinLabel, loyalty, nid, P, recompute, remember, siblings, skill, type Ctx } from './world';
import { anew } from './again';
import { assignSponsors } from './org';
import { madeChecks, missing } from './oath';
import { windfall } from './standing';
import { promote } from './gen';
import { members, rankValue } from './outfits';
import { claimVenue, refreshTurf, releaseVenue, streetYouth, venuesOf, moveSentiment } from './street';
import { nm, he, his, him, He, first, Cap } from './text';
import { step } from './career';
import { raise } from './events';
import { moodOf } from './mood';
import { declareWar, startOp } from './ops';
import { closeBook } from './warbook';
import { startScheme } from './schemes';
import { bloodBackers, giveWay } from './heirs';
import { bossHearsOf, courtViaThread } from './threads/courting';
import { isA } from './data/rackets';

// ---------------------------------------------------------------- names and strength

const TONGS = ['the Five Winds Tong', 'the Jade Gate Tong', 'the Golden Lantern Tong', 'the Iron Lotus Tong'];
const CREW_OF: Partial<Record<Heritage, string>> = { russian: 'brotherhood', irish: 'gang', albanian: 'clan', anglo: 'company' };
/** What people might call it, the likeliest first: by the boss's name or the corner it stands on, then by his whole name, or the next street along. */
function outfitNames(o: Pick<Outfit, 'kind' | 'heritage'>, boss: Person | undefined, hood?: number): string[] {
  const after = (what: string) => [`the ${boss?.last ?? 'nameless'} ${what}`, ...(boss ? [`the ${boss.first} ${boss.last} ${what}`] : [])];
  if (o.kind === 'family') return after('family');
  if (o.kind === 'syndicate') return after(o.heritage === 'black' ? 'bank' : 'combination');
  if (o.kind === 'crew') return after(CREW_OF[o.heritage] ?? 'crew');
  const words = CREW_WORDS[o.heritage] ?? ['Boys'], [corner, ...along] = (hood !== undefined && HOODS[hood]?.streets) || [];
  const streets = corner ? [corner.replace(/^the /, ''), ...along.filter((s) => !s.startsWith('the '))] : [];
  const boys = words.flatMap((x) => streets.map((s) => `the ${s} ${x}`)), n = (boss?.id ?? 0) % TONGS.length;
  return [...(o.heritage === 'chinese' ? [...TONGS.slice(n), ...TONGS.slice(0, n)] : []), ...boys, ...after(words[0].toLowerCase())];
}
export const outfitName = (o: Pick<Outfit, 'kind' | 'heritage'>, boss: Person | undefined, hood?: number): string => outfitNames(o, boss, hood)[0];
/** The likeliest name that no other outfit in the city goes by. */
function freeName(w: World, o: Outfit, boss: Person | undefined, hood?: number): string {
  const names = outfitNames(o, boss, hood), used = new Set(allOutfits(w).filter((x) => x !== o).map((x) => x.name));
  return [...names, ...w.hoods.map((h) => `${names[0]} of ${h.name}`)].find((n) => !used.has(n)) ?? names[0];
}

export function outfitStrength(w: World, o: Outfit): number {
  if (o.dissolved) return 0;
  const m = members(w, o);
  const vs = venuesOf(w, o);
  // past two dozen, every extra head counts for a third: the numbers on the page grew, the fighting strength did not grow with them
  const heads = m.length + m.filter((p) => p.traits.includes('made')).length * 0.5;
  const count = heads > 24 ? 24 + (heads - 24) * 0.35 : heads;
  return count + vs.reduce((n, v) => n + v.tier * 0.8, 0) + Math.sqrt(Math.max(0, o.cash + o.clean)) / 60;
}

/** The outfits that sit at the big table's level. A small one (corner boys, a street gang) looks after itself: see v2/. */
export const liveOutfits = (w: World) => Object.values(w.outfits).filter((o) => !o.dissolved && !o.small);
/** Every outfit in the city, down to four kids on a step. */
export const allOutfits = (w: World) => Object.values(w.outfits).filter((o) => !o.dissolved);

// ---------------------------------------------------------------- crews

/** Every soldier and associate answers to a capo; every venue has a man running it. */
export function assignCrews(c: Ctx, o: Outfit) {
  const { w, rng } = c;
  const m = members(w, o);
  const boss = P(w, o.boss);
  let capos = m.filter((p) => p.rank === 'capo');
  if (!capos.length) capos = m.filter((p) => p.rank === 'underboss' || p.rank === 'boss');
  if (!capos.length) return;
  const capoIds = new Set(capos.map((p) => p.id));
  // the underboss and the consigliere take their few first, and what they have is theirs
  const seconds = capos[0].rank === 'capo' ? m.filter((p) => p.rank === 'underboss' || p.rank === 'consigliere') : [];
  for (const k of seconds) { capoIds.add(k.id); fillPicked(w, o, k); }
  const size = new Map<number, number>();
  for (const p of m) if (p.capo !== undefined && capoIds.has(p.capo)) size.set(p.capo, (size.get(p.capo) ?? 0) + 1);
  for (const p of m) if (p.rank !== 'soldier' && p.rank !== 'associate') p.capo = undefined;
  // soldiers first, so the boys can follow their fathers and brothers into the same crew
  const order = m.filter((p) => p.rank === 'soldier' || p.rank === 'associate').sort((a, b) => Number(a.rank === 'associate') - Number(b.rank === 'associate'));
  for (const p of order) {
    if (rules.offCrew(w, p)) { p.capo = undefined; continue; }
    if (p.capo !== undefined && capoIds.has(p.capo)) continue;
    const kinCapo = new Set<number>();
    for (const q of [P(w, p.father), ...siblings(w, p)]) if (q && q.outfitId === o.id && q.capo !== undefined && q.id !== p.id) kinCapo.add(q.capo);
    let best = capos[0], bestScore = -1e9;
    for (const k of capos) {
      const s = -(size.get(k.id) ?? 0) * 6 + loyalty(w, p.id, k.id) * 0.3 + (k.houseId === p.houseId ? 12 : 0) + (kinCapo.has(k.id) ? 16 : 0) + (k.hood === p.hood ? 4 : 0) + rng.next();
      if (s > bestScore) { bestScore = s; best = k; }
    }
    p.capo = best.id;
    size.set(best.id, (size.get(best.id) ?? 0) + 1);
  }
  // a crew that has grown far past its neighbours gives men to the smallest (a new capo starts with nobody)
  for (let moves = 0; capos.length >= 2 && moves < 10; moves++) {
    // nobody moves a man out of the player's crew without a word to him
    const sorted = capos.slice().sort((a, b) => (size.get(b.id) ?? 0) - (size.get(a.id) ?? 0)).filter((k, i, all) => k.id !== w.player.charId || i === all.length - 1);
    if (sorted.length < 2) break;
    const big = sorted[0], small = sorted[sorted.length - 1];
    if ((size.get(big.id) ?? 0) <= (size.get(small.id) ?? 0) * 2 + 3) break;
    // the ones he is least bound to go first, and never a man of the capo's own house or the player
    const mover = m.filter((p) => p.capo === big.id && p.id !== w.player.charId && p.houseId !== big.houseId && !p.pledge).sort((a, b) => loyalty(w, a.id, big.id) - loyalty(w, b.id, big.id) || Number(b.rank === 'associate') - Number(a.rank === 'associate'))[0];
    if (!mover) break;
    mover.capo = small.id; size.set(big.id, (size.get(big.id) ?? 1) - 1); size.set(small.id, (size.get(small.id) ?? 0) + 1);
  }
  keepMen(w, o);
  assignSponsors(c, o);
  // venues need a man on the premises
  const load = new Map<number, number>();
  const vs = venuesOf(w, o);
  for (const v of vs) {
    const mg = P(w, v.manager);
    if (mg && isAlive(mg) && mg.outfitId === o.id && mg.rank !== 'none') load.set(mg.id, (load.get(mg.id) ?? 0) + 1);
    else v.manager = undefined;
  }
  const upstairs = (p: Person) => p.rank === 'capo' || p.rank === 'underboss' || p.rank === 'consigliere';
  const pool = m.filter((p) => (p.rank === 'associate' || p.rank === 'soldier' || (upstairs(p) && p.id !== w.player.charId)) && !(p.prisonUntil && p.prisonUntil > w.day));
  for (const v of vs) {
    if (v.manager !== undefined) continue;
    let best: Person | undefined, bestScore = -1e9;
    for (const p of pool) {
      const l = load.get(p.id) ?? 0;
      if (l >= mindCap(skill(p, 'acumen'), capRank(w, p))) continue;
      const s = skill(p, 'acumen') * 2 - l * 10 + (p.hood === v.hood ? 6 : 0) + rules.local(w, p, v.hood) + p.standing * 0.1 - (upstairs(p) && m.length >= 8 ? 16 : 0) + rng.next() * 3;
      if (s > bestScore) { bestScore = s; best = p; }
    }
    if (!best && boss && isAlive(boss)) best = boss;
    if (best) {
      v.manager = best.id; load.set(best.id, (load.get(best.id) ?? 0) + 1);
      if (best.id === w.player.charId && !w.player.auto) raise(c, 'racket_given', { venue: v.id, capo: best.capo ?? o.boss ?? -1 });
    }
  }
}

export function crewOf(w: World, capoId: number): Person[] {
  const out: Person[] = [];
  for (const id of ensureIndex(w).alive) { const p = w.people[id]; if (p.capo === capoId && (p.rank === 'soldier' || p.rank === 'associate')) out.push(p); }
  return out;
}
/** What he would keep of what a place takes, if he minded it. */
export const shareOf = (w: World, p: Person) => keepShare(mindRank(w, p));

// ---------------------------------------------------------------- recruiting

/** Outfits that are short of men take boys off the corners of their own neighbourhoods. */
export function recruitQuarterly(c: Ctx) {
  const { w, rng } = c;
  const youth = streetYouth(w);
  for (const o of liveOutfits(w)) {
    const m = members(w, o);
    const vs = venuesOf(w, o).length;
    const raw = Math.min(o.kind === 'gang' ? 24 : 90, (vs ? 8 : 5) + Math.round(vs * 1.5));
    // past forty the boss cannot know every man: the house stops filling up as fast as its rackets would let it (schism.ts)
    const want = raw > 40 ? Math.round(40 + (raw - 40) * 0.6) : raw;
    if (m.length >= want || o.cash < 150) continue;
    const rec = eraMod(w, o.id, 'recruit');
    const n = Math.min(Math.floor(rng.int(1, 3) * rec + rng.next() * Math.min(1, rec)), want - m.length);
    const hoods = o.turf.length ? o.turf : [P(w, o.boss)?.hood ?? 0];
    for (let i = 0; i < n; i++) {
      const hood = rng.weighted(hoods, (h) => { const m = moodOf(w, h, o.id); return 1 + m.warm * 2 - m.sour * 0.7; }) ?? hoods[0];
      const pool = (youth.get(hood) ?? []).filter((p) => p.outfitId === null && (p.sex === 'm' || (o.kind !== 'family' && rng.chance(0.4))) && (p.heritage === o.heritage || rng.chance(o.kind === 'family' ? 0.15 : 0.1)));
      if (!pool.length) continue;
      const kid = pool.sort((a, b) => (skill(b, 'nerve') + skill(b, 'cunning')) - (skill(a, 'nerve') + skill(a, 'cunning')) + (rng.next() - 0.5) * 8)[0];
      // boys off the corner are associates: they stay light until they are made, or something happens to them
      enlist(c, o, kid, undefined, m.filter((q) => q.tier === 'full').length >= Math.min(18, fullRoom(w, o)));
      o.cash -= 100;
    }
  }
}

export function enlist(c: Ctx, o: Outfit, p: Person, vouch?: Person, light = false) {
  const { w, rng } = c;
  if (!light) promote(c, p);
  // whoever signs a man off a task force takes him off its roster: he is a member of one side or the other, never both
  for (const cd of w.crackdowns ?? []) {
    if (cd.ended || !cd.force.includes(p.id)) continue;
    cd.force = cd.force.filter((id) => id !== p.id);
    if (cd.inside === p.id) cd.inside = undefined;
    cd.log.push({ day: w.day, front: 'shadow', text: `${p.first} ${p.last} left ${cd.name} and was not seen at the office again.` });
  }
  p.outfitId = o.id; p.rank = 'associate'; p.standing = Math.max(p.standing, 4); p.joined = w.day; p.legit = undefined;
  { const fa = P(w, p.father); step(w, p, 'in', `associate of ${o.name}`, vouch ? `${nm(vouch)} vouched for him.` : fa && fa.outfitId === o.id ? `He followed his father, ${nm(fa)}, into it.` : 'He came in off the street, with nobody speaking for him.', { rank: 'associate', of: o.id, by: vouch?.id }); }
  bumpGen(w);
  if (p.sex === 'f') w.metrics.womenInLife = (w.metrics.womenInLife ?? 0) + 1;
  p.role = crewWork(c, p);
  const capos = members(w, o).filter((q) => q.rank === 'capo');
  // a man you vouch for works beside you, and stands under your name if you are the one who found him
  const beside = vouch && vouch.outfitId === o.id ? (vouch.rank === 'capo' ? vouch : P(w, vouch.capo)) : undefined;
  const capo = beside && isAlive(beside) ? beside : capos.length ? rng.pick(capos) : P(w, o.boss);
  if (capo && isAlive(capo)) { p.capo = capo.id; remember(w, p.id, capo.id, { kind: 'bond', act: 'vouched', w: 10 }); }
  if (vouch) remember(w, p.id, vouch.id, { kind: 'bond', act: 'vouched', w: 12 });
  if (vouch && vouch.id === w.player.charId && roomForOwn(w)) makeOwn(w, p);
  w.metrics.recruits++;
  ext.joined(c, o, p);
}

// ---------------------------------------------------------------- making men

/** How many fully played men an outfit carries before the rest of its rank and file stays light. The outfit the player
 *  lives in gets the most; a rival's soldiers are played in full only while it has room, and its leaders always are.
 *  Every mind is a month of thinking for the whole century, and a rival's rank and file does not need one to be a name,
 *  a face and a crew. */
export const FULL_PER_OUTFIT = 26;
export const FULL_PER_RIVAL = 12;
export function fullRoom(w: World, o: Outfit): number {
  const pl = w.people[w.player.charId];
  return pl && pl.outfitId === o.id ? FULL_PER_OUTFIT : FULL_PER_RIVAL;
}

export function makeMan(c: Ctx, o: Outfit, p: Person, boss: Person) {
  const { w } = c;
  { const sp = P(w, p.sponsor); step(w, p, 'made', `soldier of ${o.name}`, sp && isAlive(sp) ? `${nm(sp)} proposed him, and ${nm(boss)} made him.${p.kills ? ' He had blood on his hands by then.' : ''}` : `${nm(boss)} made him.${p.kills ? ' He had blood on his hands by then.' : ''}`, { rank: 'soldier', of: o.id, by: boss.id }); }
  p.rank = 'soldier'; p.sponsor = undefined;
  // a made man gets a mind of his own while the outfit has room for one: every mind is a month of thinking, for the whole century
  if (members(w, o).filter((q) => q.tier === 'full').length < fullRoom(w, o)) promote(c, p);
  if (o.kind === 'family' && p.heritage === o.heritage && !p.traits.includes('made')) p.traits.push('made');
  windfall(w, p, 10);
  remember(w, p.id, boss.id, { kind: 'bond', act: 'vouched', w: 16 });
  w.metrics.madeMen++;
}

export const booksOpen = (w: World, o: Outfit) => rules.mayMake(w, o) && booksOpenAt(w, o);
const booksOpenAt = (w: World, o: Outfit) => o.kind !== 'family' || !w.commission || !w.commission.seats.includes(o.id) || w.commission.booksOpen;

// ---------------------------------------------------------------- the Sunday table

/** The first seven are heard at every table in the city. The rest are only brought to the player's own (further down). */
export type PetitionKind = 'dispute' | 'sanction' | 'marry_out' | 'widow' | 'made' | 'loan' | 'complaint' | 'retire' | 'boy' | 'apart' | 'ease' | 'sorry' | 'out';
/** `why`: what a loan is for. `last`: how it went the last time that he asked for the same. */
export interface Petition { kind: PetitionKind; a: number; b?: number; venue?: number; amount?: number; why?: string; last?: string }

/** What the people around the table come to ask for. */
// the widows of an outfit's murdered men, gathered once a day for every outfit
let widowKey = '';
let widowMap = new Map<number, Person[]>();
function widowsOf(w: World, oid: number): Person[] {
  const idx = ensureIndex(w);
  const key = `${w.seed}|${w.day}|${idx.gen}`;
  if (key !== widowKey) {
    widowKey = key;
    widowMap = new Map();
    for (const id of idx.alive) {
      const q = w.people[id];
      if (q.sex !== 'f' || q.tier !== 'full' || !q.traits.includes('widower')) continue;
      const h = P(w, q.spouse);
      if (!h || h.outfitId === null || h.cause !== 'murder' || w.day - (h.died ?? 0) >= 3 * 365) continue;
      let a = widowMap.get(h.outfitId); if (!a) widowMap.set(h.outfitId, (a = [])); a.push(q);
    }
  }
  return widowMap.get(oid) ?? [];
}

export function petitionsFor(c: Ctx, o: Outfit, n: number): Petition[] {
  const { w, rng } = c;
  const m = members(w, o).filter((p) => p.id !== o.boss);
  if (!m.length) return [];
  const out: Petition[] = [];
  const tries: (() => Petition | undefined)[] = [
    () => {   // two crews want the same venue
      const vs = venuesOf(w, o).filter((v) => v.manager !== undefined && v.racket);
      if (!vs.length) return;
      const v = rng.pick(vs);
      const holder = P(w, v.manager);
      const rival = rng.pick(m.filter((p) => p.id !== v.manager && p.capo !== holder?.capo && p.rank !== 'associate'));
      if (!holder || !rival || holder.id === o.boss) return;   // nobody asks the man at the head of the table for his own place
      return { kind: 'dispute', a: rival.id, b: holder.id, venue: v.id };
    },
    () => {   // a man wants permission to settle something
      const angry = m.filter((p) => p.vendetta || p.ambition.kind === 'avenge');
      const p = angry.length ? rng.pick(angry) : undefined;
      const t = p ? P(w, p.vendetta?.target ?? p.ambition.target) : undefined;
      if (!p || !t || !isAlive(t) || t.outfitId === o.id) return;
      return { kind: 'sanction', a: p.id, b: t.id };
    },
    () => {   // a soldier wants to marry outside
      // a man who has asked does not ask again for years, whatever was said
      const p = rng.pick(m.filter((x) => x.sex === 'm' && !isAlive(P(w, x.spouse)) && age(w, x) >= 20 && age(w, x) <= 40 && w.day - (w.player.marks?.[`mo:${x.id}`] ?? -9999) > 4 * 365));
      if (!p) return;
      return { kind: 'marry_out', a: p.id };
    },
    () => {   // a widow has not been paid
      const widows = widowsOf(w, o.id);
      if (!widows.length) return;
      const wd = rng.pick(widows);
      return { kind: 'widow', a: wd.id, b: wd.spouse };
    },
    () => {   // an associate asks to be made
      if (!rules.mayMake(w, o)) return;
      // a man who has the boss's word on it does not ask again
      const told = (x: Person) => (w.words ?? []).some((y) => y.done === undefined && y.by === o.boss && y.to === x.id && y.want === 'button');
      const p = rng.pick(m.filter((x) => x.rank === 'associate' && x.standing >= 12 && age(w, x) >= 21 && !told(x)));
      if (!p) return;
      return { kind: 'made', a: p.id };
    },
    () => {   // a loan
      const p = rng.pick(m.filter((x) => x.wealth < 300));
      if (!p) return;
      return { kind: 'loan', a: p.id, amount: rng.pick([500, 1000, 2000]) };
    },
    () => {   // a soldier complains about his capo
      const p = rng.pick(m.filter((x) => x.capo !== undefined && x.rank === 'soldier'));
      const capo = p ? P(w, p.capo) : undefined;
      if (!p || !capo || !isAlive(capo) || capo.id === o.boss || loyalty(w, p.id, capo.id) > 5) return;
      return { kind: 'complaint', a: p.id, b: capo.id };
    },
  ];
  for (let i = 0; i < 12 && out.length < n; i++) {
    const pet = rng.pick(tries)();
    if (pet && !out.some((x) => x.a === pet.a)) out.push(pet);
  }
  return out;
}

/** A month's envelope for a widow, and what goes in it when the stash is thin. */
const WIDOW = 1500, THIN = 500;
export const GANG_BOOKS = 'A street gang can\'t make anybody. It takes a bigger outfit.';
/** Why the boss can't say yes to it, however much he would like to. */
export function petitionBar(w: World, o: Outfit, pet: Petition): string | undefined {
  if (pet.kind === 'made') return !rules.mayMake(w, o) ? GANG_BOOKS : booksOpen(w, o) ? undefined : 'The books are shut.';
  const need = pet.kind === 'loan' ? (pet.amount ?? 1000) + 1 : pet.kind === 'widow' ? WIDOW : 0;
  return need > 0 && o.cash < need ? (o.cash >= 50 ? `There is $${Math.floor(o.cash).toLocaleString('en-US')} in the stash.` : 'There is nothing in the stash.') : undefined;
}
/** Bound in talk/, where promises are kept: the boss's word that a man will be made when the books open. */
export const tableHooks: { mayPromise?: (w: World, boss: Person, a: Person) => boolean; promise?: (c: Ctx, boss: Person, a: Person) => void } = {};

/** The boss rules. Every ruling is remembered by everyone at the table. `how`: out of his own pocket, less than was asked, or his word for later. */
export function rulePetition(c: Ctx, o: Outfit, boss: Person, pet: Petition, yes: boolean, how?: 'mine' | 'less' | 'first'): string {
  const { w, rng } = c;
  const a = P(w, pet.a), b = P(w, pet.b), mine = boss.id === w.player.charId;
  w.metrics.petitions++;
  if (!a || !isAlive(a)) return 'The man who asked is not here to hear it.';
  switch (pet.kind) {
    case 'dispute': {
      const v = w.venues.find((x) => x.id === pet.venue);
      if (!v || !b) return '';
      if (yes) {
        v.manager = a.id;
        remember(w, a.id, boss.id, { kind: 'esteem', act: 'ruled_for', w: 14 });
        remember(w, b.id, boss.id, { kind: 'slight', act: 'ruled_against', w: 14 });
        remember(w, b.id, a.id, { kind: 'wound', act: 'took_venue', w: 16 });
        return `${Cap(v.name)} goes to ${nm(a)}. ${first(b)} kissed the ring and did not look at ${a.first}.`;
      }
      remember(w, b.id, boss.id, { kind: 'esteem', act: 'ruled_for', w: 10 });
      remember(w, a.id, boss.id, { kind: 'slight', act: 'ruled_against', w: 10 });
      return `${Cap(v.name)} stays with ${nm(b)}. ${a.first} said the boss knew best, in a voice that did not mean it.`;
    }
    case 'sanction': {
      if (!b || !isAlive(b)) return '';
      if (yes) {
        remember(w, a.id, boss.id, { kind: 'debt', act: 'granted_sanction', w: 14 });
        if (b.outfitId !== null && b.outfitId !== o.id) { (o.grudges ??= {})[b.outfitId] = (o.grudges[b.outfitId] ?? 0) + 15; }
        startScheme(c, 'murder', a, b, 'the table said yes', {});
        return `The boss said yes with his eyes and nothing else. ${a.first} has been given ${nm(b)}.`;
      }
      remember(w, a.id, boss.id, { kind: 'slight', act: 'denied_sanction', w: 12 });
      return `"Not now," the boss said. ${a.first} heard "not ever".`;
    }
    case 'marry_out': {
      (w.player.marks ??= {})[`mo:${a.id}`] = w.day;
      if (yes) { remember(w, a.id, boss.id, { kind: 'bond', act: 'blessed_marriage', w: 10 }); return `The boss sent a case of wine to the engagement party.`; }
      remember(w, a.id, boss.id, { kind: 'slight', act: 'forbade_marriage', w: 12 });
      return `${a.first} was told to find a girl from the neighbourhood. ${He(a)} said yes, and went to see her anyway.`;
    }
    case 'widow': {
      const kids = a.children.map((id) => w.people[id]).filter((k) => isAlive(k) && age(w, k) >= 10);
      if (how === 'less') {
        o.cash -= Math.min(THIN, Math.max(0, o.cash));
        remember(w, a.id, boss.id, { kind: 'debt', act: 'paid_widow', w: 9 });
        for (const k of kids) remember(w, k.id, boss.id, { kind: 'debt', act: 'paid_widow', w: 6 });
        moveSentiment(w, a.hood, o.id, 1, 0);
        return `An envelope went to ${a.first} that month, and it was a thin one. ${He(a)} counted it in front of the boy who had brought it, and sent him home with a piece of cake.`;
      }
      if (yes) {
        o.cash -= WIDOW;
        remember(w, a.id, boss.id, { kind: 'debt', act: 'paid_widow', w: 18 });
        for (const k of kids) remember(w, k.id, boss.id, { kind: 'debt', act: 'paid_widow', w: 12 });
        moveSentiment(w, a.hood, o.id, 4, 0);
        return `An envelope went to ${a.first} that month, and every month after. The neighbourhood noticed.`;
      }
      remember(w, a.id, boss.id, { kind: 'betrayal', act: 'abandoned_widow', w: 26 });
      for (const k of kids) remember(w, k.id, boss.id, { kind: 'betrayal', act: 'abandoned_widow', w: 22 });
      moveSentiment(w, a.hood, o.id, -5, 0);
      return `Nothing went to ${a.first}. ${kids.length ? `${His(a)} ${kids.length === 1 ? 'son was' : 'children were'} old enough to understand that.` : ''}`;
    }
    case 'made': {
      if (how === 'first') { tableHooks.promise?.(c, boss, a); return `${a.first} said that was all ${he(a)} had wanted to hear. ${He(a)} sat up straighter for the rest of the meal, and so did the man next to ${him(a)}.`; }
      if (yes && booksOpen(w, o)) { makeMan(c, o, a, boss); if (a.id === w.player.charId) raise(c, 'made', { boss: boss.id }); return `${nm(a)} was made that Thursday.`; }
      remember(w, a.id, boss.id, { kind: 'slight', act: 'kept_waiting', w: booksOpen(w, o) ? 12 : 5 });
      if (a.id === w.player.charId) {
        const lack = missing(madeChecks(w, o, a));
        return `"Not yet," ${nm(boss)} said. ${He(boss)} did not say why. You knew: you are still short of ${lack.length > 1 ? lack.slice(0, -1).join(', ') + ' and ' + lack[lack.length - 1] : lack[0] ?? 'the right night'}.`;
      }
      return booksOpen(w, o) ? `"Next year," ${mine ? 'you said' : 'the boss said'}, the way it is always said.` : `The books are closed. Everyone knows the books are closed. ${a.first} asked anyway.`;
    }
    case 'loan': {
      const amt = pet.amount ?? 1000;
      if (how === 'mine') { boss.wealth = Math.max(0, boss.wealth - amt); a.wealth += amt; remember(w, a.id, boss.id, { kind: 'debt', act: 'favour', w: 16 }); return `You took it out of your own pocket at the table, and did not count it. ${a.first} counted it on the stairs.`; }
      if (yes && o.cash > amt) { o.cash -= amt; a.wealth += amt; remember(w, a.id, boss.id, { kind: 'debt', act: 'favour', w: 12 }); return `$${amt.toLocaleString()} from the stash, and no talk of interest. Not yet.`; }
      remember(w, a.id, boss.id, { kind: 'slight', act: 'refused_loan', w: 8 });
      return `"Go to the shylock like everyone else," ${mine ? 'you' : 'the boss'} said, and the table laughed.`;
    }
    case 'complaint': {
      if (!b) return '';
      if (yes) {
        remember(w, b.id, boss.id, { kind: 'humiliation', act: 'ruled_against', w: 18 });
        remember(w, b.id, a.id, { kind: 'wound', act: 'went_over_head', w: 20 });
        remember(w, a.id, boss.id, { kind: 'esteem', act: 'ruled_for', w: 12 });
        if (rng.chance(0.5)) { const others = members(w, o).filter((x) => x.rank === 'capo' && x.id !== b.id); if (others.length) a.capo = rng.pick(others).id; }
        return `The boss told ${nm(b)} to treat ${his(b)} men better, in front of them. ${b.first} will not forget who asked.`;
      }
      remember(w, a.id, boss.id, { kind: 'slight', act: 'ruled_against', w: 12 });
      remember(w, b.id, a.id, { kind: 'wound', act: 'went_over_head', w: 14 });
      return `The boss backed his capo. ${a.first} went back to ${b.first}'s crew, which is a different crew now.`;
    }
    // the ones that only come to the player's own table
    case 'retire': {
      if (how === 'less') {
        for (const v of w.venues) if (v.manager === a.id) v.manager = undefined;
        remember(w, a.id, boss.id, { kind: 'esteem', act: 'came_through', w: 9 });
        return `${nm(a)} gave up the keys and kept ${his(a)} chair.`;
      }
      if (yes) {
        goHome(w, o, a, 'retired', `${He(a)} asked at the table, and ${nm(boss)} let ${him(a)} stop.`);
        remember(w, a.id, boss.id, { kind: 'debt', act: 'let_him_stop', w: 16 });
        for (const id of a.children) if (P(w, id)?.outfitId === o.id) remember(w, id, boss.id, { kind: 'debt', act: 'let_him_stop', w: 6, victim: a.id });
        moveSentiment(w, a.hood, o.id, 2, 0);
        return `${nm(a)} went home, with the table's leave.`;
      }
      remember(w, a.id, boss.id, { kind: 'slight', act: 'turned_him_away', w: 10 });
      return `${nm(a)} was told that ${he(a)} was still needed.`;
    }
    case 'boy': {
      if (!b || !isAlive(b)) return '';
      if (how === 'mine') {
        boss.wealth = Math.max(0, boss.wealth - (pet.amount ?? 0));
        b.legit = true;
        remember(w, a.id, boss.id, { kind: 'debt', act: 'paid_for_school', w: 12 });
        remember(w, b.id, boss.id, { kind: 'slight', act: 'kept_out', w: 5 });
        return `${nm(b)} went to school, and the boss paid.`;
      }
      if (yes) {
        enlist(c, o, b, a);
        remember(w, a.id, boss.id, { kind: 'debt', act: 'took_my_boy_on', w: 12, victim: b.id });
        // nobody has asked his mother
        const mother = P(w, b.mother);
        if (isAlive(mother) && mother.id !== a.id && mother.outfitId === null) remember(w, mother.id, boss.id, { kind: 'slight', act: 'took_my_boy', w: 8, victim: b.id });
        return `${nm(b)} was taken on.`;
      }
      remember(w, a.id, boss.id, { kind: 'slight', act: 'turned_him_away', w: 8 });
      remember(w, b.id, boss.id, { kind: 'slight', act: 'kept_out', w: 5 });
      return `There was nothing for ${nm(b)}.`;
    }
    case 'apart': {
      if (!b || !isAlive(b)) return '';
      if (how === 'less') {
        // a hand on it takes half of it away, and less from a man who keeps lists
        for (const [x, y] of [[a, b], [b, a]] as const) {
          const r = getRel(w, x.id, y.id);
          if (r) { for (const q of r.mems) if (SORE.has(q.kind)) q.w *= has(x, 'vindictive') ? 0.8 : 0.5; recompute(r); }
          remember(w, x.id, y.id, { kind: 'bond', act: 'reconciled', w: 8 });
          remember(w, x.id, boss.id, { kind: 'esteem', act: 'settled_it', w: 6 });
        }
        return `${nm(a)} and ${nm(b)} shook hands on it.`;
      }
      const to = yes ? elsewhere(w, o, a) : undefined, from = P(w, a.capo);
      if (to) {
        a.capo = to.id;
        remember(w, a.id, boss.id, { kind: 'esteem', act: 'ruled_for', w: 10 });
        if (from && from.id !== boss.id) remember(w, from.id, boss.id, { kind: 'slight', act: 'took_my_men', w: 8 });
        return `${nm(a)} went to ${nm(to)}'s crew.`;
      }
      remember(w, a.id, boss.id, { kind: 'slight', act: 'ruled_against', w: 8 });
      remember(w, a.id, b.id, { kind: 'slight', act: 'cold_shoulder', w: 5 });
      return `${nm(a)} and ${nm(b)} were told to grow up.`;
    }
    case 'ease': {
      const v = w.venues.find((x) => x.id === pet.venue);
      if (!v) return '';
      if (yes) {
        v.pace = 'quiet';
        remember(w, a.id, boss.id, { kind: 'debt', act: 'took_less', w: 12 });
        moveSentiment(w, v.hood, o.id, 3, 0);
        return `${Cap(v.name)} pays less than it did.`;
      }
      remember(w, a.id, boss.id, { kind: 'slight', act: 'turned_him_away', w: 8 });
      moveSentiment(w, v.hood, o.id, -3, 1);
      return `${Cap(v.name)} pays what it paid.`;
    }
    case 'sorry': {
      if (yes) {
        const r = getRel(w, boss.id, a.id);
        if (r) { for (const q of r.mems) if (SORE.has(q.kind)) q.w *= 0.5; recompute(r); }
        remember(w, boss.id, a.id, { kind: 'bond', act: 'apologised', w: 8 });
        remember(w, a.id, boss.id, { kind: 'bond', act: 'heard_me_out', w: 10 });
        return `${nm(a)} said that ${he(a)} was sorry, and was let sit down again.`;
      }
      remember(w, a.id, boss.id, { kind: 'humiliation', act: 'refused_hand', w: 10 });
      return `${nm(a)} said that ${he(a)} was sorry, and nobody answered.`;
    }
    case 'out': {
      if (!b || !isAlive(b)) return '';
      if (yes) {
        goHome(w, o, b, 'clerk', `${nm(a)} came to the table for ${him(b)}, and ${nm(boss)} let ${him(b)} go.`);
        remember(w, a.id, boss.id, { kind: 'debt', act: 'gave_him_back', w: 18, victim: b.id });
        remember(w, b.id, boss.id, { kind: 'slight', act: 'cut_loose', w: 5 });
        moveSentiment(w, a.hood, o.id, 2, 0);
        return `${nm(b)} went home with ${his(b)} ${a.sex === 'm' ? 'father' : 'mother'}.`;
      }
      remember(w, a.id, boss.id, { kind: 'slight', act: 'turned_him_away', w: 12 });
      moveSentiment(w, a.hood, o.id, -1, 0);
      return `${nm(a)} went home alone.`;
    }
  }
  return '';
}

/** He leaves with the boss's blessing: out of the crew and the places that he ran, and nobody asks him in again. */
function goHome(w: World, o: Outfit, p: Person, role: string, why: string) {
  step(w, p, 'left', `left ${o.name}`, why);
  leaveFaction(w, p);
  for (const v of w.venues) { if (v.manager === p.id) v.manager = undefined; if (v.partner === p.id) v.partner = undefined; }
  p.outfitId = null; p.rank = 'none'; p.capo = undefined; p.sponsor = undefined; p.pledge = undefined; p.role = role; p.legit = true;
  bumpGen(w);
}
/** The capo that a man could be moved to: another one, with the fewest men. */
export function elsewhere(w: World, o: Outfit, p: Person): Person | undefined {
  return members(w, o).filter((x) => x.rank === 'capo' && x.id !== p.capo && x.id !== o.boss && !isInside(w, x)).sort((x, y) => crewOf(w, x.id).length - crewOf(w, y.id).length || x.id - y.id)[0];
}

const His = (p: Person) => (p.sex === 'm' ? 'His' : 'Her');

/** How an AI boss rules, from his nature and his feelings for the men asking. */
export function aiRuling(w: World, o: Outfit, boss: Person, pet: Petition): boolean {
  const a = P(w, pet.a), b = P(w, pet.b);
  if (!a) return false;
  const la = loyalty(w, boss.id, a.id), lb = b ? loyalty(w, boss.id, b.id) : 0;
  switch (pet.kind) {
    case 'dispute': return la > lb + (has(boss, 'just') ? 15 : 5);
    case 'sanction': return (has(boss, 'hotblooded') || has(boss, 'ruthless') || la > 30) && !has(boss, 'cautious') && !(b && b.traits.includes('made') && b.outfitId !== o.id);
    case 'marry_out': return !has(boss, 'oldschool') || la > 25;
    case 'widow': return o.cash >= 1500 && (o.cash > 3000 && !has(boss, 'greedy') || has(boss, 'generous') || has(boss, 'familyman'));   // never out of an empty stash
    case 'made': return la > -5 && !((a.noMakeUntil ?? 0) > w.day) && madeChecks(w, o, a).every((k) => k.ok);
    case 'loan': return o.cash > 5000 && la > 10;
    case 'complaint': return has(boss, 'just') ? la > lb - 10 : la > lb + 15;
    case 'retire': return !has(boss, 'greedy') && (la > 0 || has(boss, 'merciful') || has(boss, 'familyman'));
    case 'boy': return la > 5 || has(boss, 'oldschool');
    case 'apart': return la >= lb - 10;
    case 'ease': return has(boss, 'generous') || has(boss, 'merciful') || (la > 10 && !has(boss, 'greedy'));
    case 'sorry': return !has(boss, 'vindictive') && (la > 0 || !has(boss, 'proud'));
    case 'out': return has(boss, 'merciful') || has(boss, 'familyman') || has(boss, 'generous');
  }
  return false;
}

/** Quarterly for every AI-run outfit: a petition or two is heard. */
export function aiSundayTables(c: Ctx) {
  const { w, rng } = c;
  const pl = w.people[w.player.charId];
  for (const o of liveOutfits(w)) {
    const boss = P(w, o.boss);
    if (!boss || !isAlive(boss)) continue;
    if (boss.id === w.player.charId && !w.player.auto) continue;
    for (const pet of petitionsFor(c, o, rng.int(1, 2))) {
      const yes = boss.id === w.player.charId ? rng.chance(0.5) : aiRuling(w, o, boss, pet);
      const result = rulePetition(c, o, boss, pet, yes);
      const a = P(w, pet.a);
      if (a && pl && (a.houseId === pl.houseId || pet.b === pl.id) && result) {
        chron(w, { kind: 'table', head: petitionLine(w, pet), text: `At ${nm(boss)}'s table, ${petitionLine(w, pet)} ${result}`, people: [boss.id, pet.a, ...(pet.b !== undefined ? [pet.b] : [])], houses: [a.houseId], weight: 1, public: false });
      }
    }
    o.lastTable = w.day;
  }
}

export function petitionLine(w: World, pet: Petition): string {
  const a = P(w, pet.a), b = P(w, pet.b);
  if (!a) return '';
  const v = w.venues.find((x) => x.id === pet.venue);
  switch (pet.kind) {
    case 'dispute': return `${nm(a)} asked for ${v?.name ?? 'a venue'}, which ${b ? nm(b) : 'another man'} runs.`;
    case 'sanction': return `${nm(a)} asked permission to settle things with ${b ? nm(b) : 'a man outside the family'}.`;
    case 'marry_out': return `${nm(a)} asked to marry a girl from outside the neighbourhood.`;
    case 'widow': return `${nm(a)}, whose husband ${b ? b.first : ''} died in the life, came to say she had not been paid.`;
    case 'made': return `${nm(a)} asked, again, to be made.`;
    case 'loan': return `${nm(a)} asked for $${(pet.amount ?? 1000).toLocaleString()} from the stash.`;
    case 'complaint': return `${nm(a)} complained about ${his(a)} capo, ${b ? nm(b) : ''}.`;
    case 'retire': return `${nm(a)} asked to go home for good.`;
    case 'boy': return `${nm(a)} asked for something for ${his(a)} ${(b && kinLabel(w, a, b)) ?? 'friend'}, ${b ? nm(b) : ''}.`;
    case 'apart': return `${nm(a)} asked to be put in another crew than ${b ? nm(b) : ''}.`;
    case 'ease': return `${nm(a)} asked to pay less for ${v?.name ?? 'the shop'}.`;
    case 'sorry': return `${nm(a)} asked for something to be forgotten.`;
    case 'out': return `${nm(a)} asked for ${b ? nm(b) : 'a boy'} back.`;
  }
}

// ---------------------------------------------------------------- the player's own table
//
// The other tables of the city pull a name out of a hat, and nobody reads what was asked. The player reads all of it. So at his table a man isn't
// heard twice on the same thing until he has had his rest, whatever has been asked least lately is asked first, and six kinds are brought to
// him that nobody else hears. A widow who is paid is paid, and what is lent comes back when the man has it.

/** Days before the same thing is asked again: by anybody, and by the same man. */
const REST: Record<PetitionKind, readonly [anybody: number, him: number]> = {
  dispute: [120, 730], sanction: [60, 365], marry_out: [150, 4 * 365], widow: [45, 400], made: [120, 365], loan: [110, 600], complaint: [150, 730],
  retire: [200, 900], boy: [170, 730], apart: [150, 900], ease: [150, 900], sorry: [110, 730], out: [170, 730],
};
/** And before the same man comes with something else. */
const HAD_HIS_SAY = 150;
/** What four boys on a step can bring to the one who leads them. There are only four of them, and they are always short. */
const ON_THE_STEP: PetitionKind[] = ['loan', 'boy', 'ease', 'sorry', 'out'];
const restOf = (o: Outfit, k: PetitionKind) => (o.small && k === 'loan' ? [70, 300] as const : REST[k]);
/** Kept with the player's other marks: `pt:`, what it was about, and the day. */
const since = (w: World, what: string) => w.day - (w.player.marks?.[`pt:${what}`] ?? -1e5);
const note = (w: World, what: string) => { (w.player.marks ??= {})[`pt:${what}`] = w.day; };
/** Days since he was last told no, or given less than he asked for. */
export const lastTold = (w: World, pet: Petition) => Math.min(since(w, `no:${pet.kind}:${pet.a}`), since(w, `less:${pet.kind}:${pet.a}`));
/** What he still owes, to the house and to the player himself. */
export const owes = (w: World, id: number) => (w.player.marks?.[`owes:h:${id}`] ?? 0) + (w.player.marks?.[`owes:y:${id}`] ?? 0);

const SORE = new Set<Memory['kind']>(['wound', 'humiliation', 'betrayal', 'slight']);
/** The worst that one of them has against the other. `of`: only these. */
export const worstOf = (w: World, a: number, b: number, least = 0, of?: ReadonlySet<string>) => getRel(w, a, b)?.mems.filter((m) => SORE.has(m.kind) && m.w >= least && (!of || (of.has(m.act) && !m.inherited))).sort((x, y) => y.w - x.w)[0];
/** What a man can be sorry for: something that he did, and knows that he did. */
export const WRONGS: ReadonlySet<string> = new Set(['caught_lying', 'made_demands', 'skimmed', 'brought_trouble', 'fell_out', 'answered_back', 'short_split', 'broke_word', 'lied_to', 'insulted', 'called_out', 'stole_credit', 'whispered', 'blamed_him', 'set_at_odds', 'stirred_it', 'fudged_the_count', 'welshed', 'ducked_a_debt', 'came_up_short', 'fumbled_errand', 'made_excuses', 'seen_with_rivals', 'left_early', 'cheap', 'mocked', 'careless', 'overreached', 'refused_favour', 'refused_carry', 'refused_orders', 'would_not_stand', 'was_one_of_them', 'scuffled', 'cold_shoulder', 'botched_job', 'did_nothing', 'left_him_to_it', 'turned_down', 'went_over_head', 'complained']);

const one = <T>(c: Ctx, xs: readonly T[]): T | undefined => (xs.length ? c.rng.pick(xs) : undefined);
const isAbout = (w: World, p: Person | undefined): p is Person => isAlive(p) && !isInside(w, p);
const child = (w: World, p: Person, lo: number, hi: number) => p.children.map((id) => P(w, id)).find((k): k is Person => isAlive(k) && age(w, k) >= lo && age(w, k) <= hi);

/** What the money is for, where it is true of him, of the sum and of the year: who it is about, or which place. The words go by the name of it (cards/outfit/petitions.ts). */
type For = Record<string, (w: World, p: Person, sum: number, year: number) => { b?: number; venue?: number } | undefined | false>;
/** How many months of rent that would be, for a flat like his. */
export const monthsOfRent = (sum: number, year: number) => Math.round(sum / (year < 1945 ? 40 : year < 1965 ? 70 : year < 1980 ? 170 : year < 1995 ? 500 : 900));
const kin = (q: Person | undefined) => q && { b: q.id };
const jailed = (w: World, p: Person) => kin([P(w, p.father), ...siblings(w, p), ...p.children.map((id) => P(w, id))].find((q) => isAlive(q) && isJailed(w, q)));
const LOAN_FOR: For = {
  eyes: (w, p) => { const m = P(w, p.mother); return isAbout(w, m) && age(w, m) >= 50 && kin(m); },
  doctor: (_w, p) => p.health < 65 && {},
  baby: (w, p) => kin(child(w, p, 0, 1)),
  flat: (w, p) => isAlive(P(w, p.spouse)) && p.wedOn !== undefined && w.day - p.wedOn < 540 && kin(P(w, p.spouse)),
  undertaker: (w, p) => kin([P(w, p.father), P(w, p.mother), P(w, p.spouse), ...siblings(w, p)].find((q) => q?.died !== undefined && w.day - q.died >= 25 && w.day - q.died < 240)),
  lawyer: jailed,
  horse: (_w, p) => has(p, 'gambler') && {},
  game: (_w, p) => has(p, 'gambler') && {},
  curtains: (_w, p) => has(p, 'philanderer') && {},
  tailor: (_w, p, sum, y) => (has(p, 'spendthrift') || has(p, 'handsome')) && (sum <= 500 || y >= 1970) && {},
  slate: (_w, p, sum, y) => has(p, 'drinker') && (sum <= 500 || y >= 1960) && {},
  roof: (w, p) => { const v = w.venues.find((x) => x.manager === p.id && !((x.closedUntil ?? 0) > w.day)); return v && { venue: v.id }; },
  padlock: (w, p) => { const v = w.venues.find((x) => x.manager === p.id && (x.closedUntil ?? 0) > w.day); return v && { venue: v.id }; },
  school: (w, p) => kin(child(w, p, 11, 17)),
  communion: (w, p, sum, y) => (p.heritage === 'italian' || p.heritage === 'irish') && (sum <= 1000 || y >= 1955) && kin(child(w, p, 7, 9)),
  bell: (_w, p) => has(p, 'offtheboat') && {},
  rent: (_w, p, sum, y) => p.wealth < 120 && monthsOfRent(sum, y) >= 2 && monthsOfRent(sum, y) <= 14 && {},
  teeth: (w, p, sum, y) => age(w, p) >= 30 && (sum <= 500 || y >= 1955) && {},
  suit: (w, p, sum, y) => age(w, p) < 32 && sum <= 500 && y >= 1965 && {},
  ice: (_w, _p, _sum, y) => y < 1936 && {},
  truck: (_w, _p, _sum, y) => y < 1985 && {},
  phones: (_w, _p, _sum, y) => y >= 1993 && y < 2007 && {},
  website: (w, p, _sum, y) => y >= 1998 && y < 2013 && age(w, p) < 50 && {},
  boat: () => ({}), nothing: () => ({}),
};
/** The same on the step, out of the box. Nobody needs twenty dollars for a hat in 1925. */
const small = (sum: number, year: number, most: number) => sum <= most * (year < 1945 ? 1 : year < 1965 ? 2 : year < 1980 ? 4 : year < 1995 ? 9 : 14);
const BOX_FOR: For = {
  shoes: (w, p, sum, y) => small(sum, y, 12) && kin(siblings(w, p).find((q) => isAbout(w, q) && age(w, q) >= 5 && age(w, q) <= 13)),
  mother: (w, p) => isAbout(w, P(w, p.mother)) && kin(P(w, p.mother)),
  inside: (w, p, sum, y) => small(sum, y, 10) && jailed(w, p),
  picture: (w, p, sum, y) => small(sum, y, 8) && p.sex === 'm' && !isAlive(P(w, p.spouse)) && age(w, p) >= 15 && age(w, p) < 25 && {},
  window: (w, p) => age(w, p) < 20 && (kin([P(w, p.father), P(w, p.mother)].find((q) => isAbout(w, q))) ?? {}),
  hat: (_w, _p, sum, y) => small(sum, y, 12) && {},
  tooth: (_w, _p, sum, y) => small(sum, y, 12) && {},
  dog: (_w, _p, sum, y) => small(sum, y, 25) && {},
  coat: (w, _p, sum) => sum >= 6 && [10, 11, 0, 1, 2].includes(dateOf(w.day).m) && {},
  accordion: (_w, _p, sum) => sum >= 9 && {}, bicycle: (_w, _p, sum) => sum >= 9 && {},
  dice: () => ({}), fine: () => ({}), keys: () => ({}),
  photograph: (_w, _p, _sum, y) => y < 1965 && {}, pigeon: (_w, _p, _sum, y) => y < 1975 && {},
};
/** Whoever is the player's own isn't talked about to him as if he had never met them. */
const ours = (w: World, id: number | undefined) => id !== undefined && (id === w.player.charId || P(w, id)?.houseId === w.player.houseId);
/** Of the ones that are so, the one that the player has waited longest for. */
function forWhat(c: Ctx, o: Outfit, p: Person, sum: number): Partial<Petition> {
  const { w, rng } = c, all = Object.entries(o.small ? BOX_FOR : LOAN_FOR).flatMap(([why, is]) => { const x = is(w, p, sum, yearOf(w.day)); return x && !ours(w, x.b) ? [{ why, ...x }] : []; });
  const x = rng.shuffle(all).sort((a, b) => since(w, `why:${b.why}`) - since(w, `why:${a.why}`))[0];
  if (x) note(w, `why:${x.why}`);
  return x ?? {};
}

/** Whoever would come with each of them. `fresh`: he, or the place, hasn't been heard on it for long enough. */
type Finder = (c: Ctx, o: Outfit, m: Person[], fresh: (who: number | string) => boolean) => Petition | undefined;
const COMES: Record<PetitionKind, Finder> = {
  dispute: (c, o, m, fresh) => {
    const { w } = c, holder = (v: Venue) => P(w, v.manager), v = one(c, venuesOf(w, o).filter((x) => x.racket && isAbout(w, holder(x)) && holder(x)!.id !== o.boss && fresh(`v${x.id}`))), h = v && holder(v);
    const p = h && one(c, m.filter((x) => x.id !== h.id && x.capo !== h.capo && x.rank !== 'associate' && fresh(x.id)));
    return p && { kind: 'dispute', a: p.id, b: h.id, venue: v.id };
  },
  sanction: (c, o, m, fresh) => {
    const { w } = c, target = (x: Person) => { const t = P(w, x.vendetta?.target ?? (x.ambition.kind === 'avenge' ? x.ambition.target : undefined)); return isAlive(t) && t.outfitId !== o.id ? t : undefined; };
    const p = one(c, m.filter((x) => fresh(x.id) && target(x)));
    return p && { kind: 'sanction', a: p.id, b: target(p)!.id };
  },
  marry_out: (c, _o, m, fresh) => {
    const { w } = c, p = one(c, m.filter((x) => x.sex === 'm' && !isAlive(P(w, x.spouse)) && age(w, x) >= 20 && age(w, x) <= 40 && !w.matches?.some((y) => y.mine === x.id || y.other === x.id) && fresh(x.id)));
    return p && { kind: 'marry_out', a: p.id };
  },
  widow: (c, o, _m, fresh) => {
    const { w } = c, x = one(c, widowsOf(w, o.id).filter((q) => isAbout(w, q) && q.houseId !== w.player.houseId && since(w, `paid:${q.id}`) > 5 * 365 && fresh(q.id)));
    return x && { kind: 'widow', a: x.id, b: x.spouse };
  },
  made: (c, o, m, fresh) => {
    if (!rules.mayMake(c.w, o)) return undefined;
    const { w } = c, told = (x: Person) => (w.words ?? []).some((y) => y.done === undefined && y.by === o.boss && y.to === x.id && y.want === 'button');
    const p = one(c, m.filter((x) => x.rank === 'associate' && x.standing >= 12 && age(w, x) >= 21 && !told(x) && fresh(x.id)));
    return p && { kind: 'made', a: p.id };
  },
  loan: (c, o, m, fresh) => {
    const { w, rng } = c, p = one(c, m.filter((x) => x.wealth < 300 && fresh(x.id)));
    // the box under a step can lend some of what is in it
    const amount = o.small ? Math.round(o.cash * rng.pick([0.3, 0.45, 0.6])) : rng.pick([500, 1000, 2000]);
    return p && amount >= 2 ? { kind: 'loan', a: p.id, amount, ...forWhat(c, o, p, amount) } : undefined;
  },
  complaint: (c, o, m, fresh) => {
    const { w } = c, p = one(c, m.filter((x) => { const k = P(w, x.capo); return x.rank === 'soldier' && isAbout(w, k) && k.id !== o.boss && fresh(x.id) && (loyalty(w, x.id, k.id) <= 10 || !!worstOf(w, x.id, k.id, 5)); }));
    return p && { kind: 'complaint', a: p.id, b: p.capo };
  },
  retire: (c, _o, m, fresh) => {
    const { w } = c, p = one(c, m.filter((x) => (x.rank === 'soldier' || x.rank === 'associate') && age(w, x) >= 58 && fresh(x.id) && !w.factions.some((f) => !f.ended && f.leader === x.id)));
    return p && { kind: 'retire', a: p.id, venue: w.venues.find((v) => v.manager === p.id)?.id };
  },
  boy: (c, o, m, fresh) => {
    const { w } = c, young = (q: Person | undefined): q is Person => isAbout(w, q) && q.outfitId === null && q.houseId !== w.player.houseId && !q.legit && q.role !== 'priest' && !isLawman(w, q) && age(w, q) >= 16 && age(w, q) <= 25 && (q.sex === 'm' || yearOf(w.day) >= 1975) && fresh(q.id);
    const his = (x: Person) => [...x.children.map((id) => P(w, id)), ...siblings(w, x).flatMap((s) => [s, ...s.children.map((id) => P(w, id))])].filter((q): q is Person => young(q) && q.id !== x.id && age(w, q) < age(w, x));
    // on a step it may be a friend from the same street, while there's room for him
    const friends = o.small && m.length < 4 ? (streetYouth(w).get(P(w, o.boss)?.hood ?? -1) ?? []).filter((q) => age(w, q) <= 20 && q.heritage === o.heritage && young(q)) : [];
    const p = one(c, m.filter((x) => fresh(x.id) && (his(x).length || friends.length))), b = p && one(c, his(p).length ? his(p) : friends);
    // what a school asks, in the money of the year
    return p && b && { kind: 'boy', a: p.id, b: b.id, amount: Math.round((300 * (1 + Math.max(0, yearOf(w.day) - 1945) / 12)) / 50) * 50 };
  },
  apart: (c, o, m, fresh) => {
    const { w } = c, low = m.filter((x) => (x.rank === 'soldier' || x.rank === 'associate') && x.capo !== undefined && x.capo !== o.boss && fresh(x.id));
    const p = one(c, low.flatMap((x) => (elsewhere(w, o, x) ? low.filter((y) => y.id !== x.id && y.capo === x.capo && y.houseId !== x.houseId && !x.friends?.includes(y.id) && !!worstOf(w, x.id, y.id, 4)).map((y) => [x, y] as const) : [])));
    return p && { kind: 'apart', a: p[0].id, b: p[1].id };
  },
  ease: (c, o, _m, fresh) => {
    const { w } = c, v = one(c, venuesOf(w, o).filter((x) => { const k = P(w, x.proprietor); return x.racket && x.pace !== 'quiet' && !((x.closedUntil ?? 0) > w.day) && isAbout(w, k) && k.outfitId === null && fresh(k.id); }));
    return v && { kind: 'ease', a: v.proprietor!, venue: v.id };
  },
  sorry: (c, o, m, fresh) => {
    const p = one(c, m.filter((x) => fresh(x.id) && !!worstOf(c.w, o.boss!, x.id, 5, WRONGS)));
    return p && { kind: 'sorry', a: p.id };
  },
  out: (c, _o, m, fresh) => {
    const { w } = c, parent = (x: Person) => [P(w, x.mother), P(w, x.father)].find((q): q is Person => isAbout(w, q) && q.outfitId === null && q.houseId !== w.player.houseId && fresh(q.id));
    const b = one(c, m.filter((x) => x.rank === 'associate' && x.sex === 'm' && age(w, x) <= 28 && fresh(x.id) && parent(x)));
    return b && { kind: 'out', a: parent(b)!.id, b: b.id };
  },
};
const atHand = (w: World, o: Outfit) => members(w, o).filter((p) => p.id !== o.boss && !isInside(w, p));
/** One of this kind, if there is anybody to bring it. Two people with the same name would only be a riddle. */
function comes(c: Ctx, o: Outfit, kind: PetitionKind, m: Person[], fresh: (who: number | string) => boolean): Petition | undefined {
  const pet = COMES[kind](c, o, m, fresh);
  return pet && pet.b !== undefined && P(c.w, pet.a)?.first === P(c.w, pet.b)?.first ? undefined : pet;
}
/** The same whether it is time for it or not (for the checks). */
export const petitionOf = (c: Ctx, o: Outfit, kind: PetitionKind) => comes(c, o, kind, atHand(c.w, o), () => true);

/** What is brought to the player's table this month. */
export function petitionsForYou(c: Ctx, o: Outfit, n: number): Petition[] {
  const { w, rng } = c, marks = (w.player.marks ??= {}), m = atHand(w, o), out: Petition[] = [], heir = (marks['ptof'] ??= w.player.charId) !== w.player.charId;
  // what his father told them is not what he told them
  for (const k in marks) if (k.startsWith('pt:') && (w.day - marks[k] > 6 * 365 || (heir && /^pt:(?:no|less):/.test(k)))) delete marks[k];
  marks['ptof'] = w.player.charId;
  const order = (o.small ? ON_THE_STEP : Object.keys(REST) as PetitionKind[]).filter((k) => since(w, k) >= restOf(o, k)[0]).map((k) => ({ k, waited: since(w, k) + rng.int(0, 60) })).sort((x, y) => y.waited - x.waited);
  for (const { k } of order) {
    if (out.length >= n) break;
    const pet = comes(c, o, k, m, (who) => since(w, `${k}:${who}`) >= restOf(o, k)[1] && since(w, `any:${who}`) >= (o.small ? 60 : HAD_HIS_SAY));
    if (!pet || out.some((x) => [x.a, x.b].includes(pet.a) || (pet.b !== undefined && [x.a, x.b].includes(pet.b)))) continue;
    if (k === 'loan' && (owes(w, pet.a) || since(w, `back:${pet.a}`) < 5 * 365)) pet.last = owes(w, pet.a) ? 'owes' : 'paid';
    else if (lastTold(w, pet) < 1e4) pet.last = since(w, `no:${k}:${pet.a}`) < 1e4 ? 'no' : 'less';
    for (const x of [k, `${k}:${pet.a}`, `any:${pet.a}`, ...(k === 'dispute' ? [`${k}:v${pet.venue}`] : k === 'loan' || k === 'widow' ? [] : pet.b !== undefined ? [`${k}:${pet.b}`] : [])]) note(w, x);
    out.push(pet);
  }
  return out;
}

/** The player has ruled, and what he said is kept for the next time that the man comes. Says so when it could not be done after all. */
export function ruleYours(c: Ctx, o: Outfit, boss: Person, pet: Petition, key: string): 'short' | 'moved' | '' {
  const { w } = c, marks = (w.player.marks ??= {}), of = `${pet.kind}:${pet.a}`, amt = pet.amount ?? 1000, was = P(w, pet.a)?.capo;
  const short = key === 'yes' && (pet.kind === 'loan' || pet.kind === 'made') && !!petitionBar(w, o, pet);
  rulePetition(c, o, boss, pet, key !== 'no', key === 'mine' || key === 'less' || key === 'first' ? key : undefined);
  delete marks[`pt:no:${of}`]; delete marks[`pt:less:${of}`];
  if (key === 'no' || key === 'less') note(w, `${key}:${of}`);
  if (pet.kind === 'widow' && key === 'yes') note(w, `paid:${pet.a}`);
  if (pet.kind === 'loan' && key !== 'no' && !short) {
    const book = `owes:${key === 'mine' ? 'y' : 'h'}:${pet.a}`; marks[book] = (marks[book] ?? 0) + amt; note(w, `lent:${pet.a}`);
    if (key === 'mine') (w.ledger ??= []).push({ day: w.day, line: `lent to ${nm(P(w, pet.a)!)}`, amount: -amt });
  }
  return short ? 'short' : pet.kind === 'complaint' && P(w, pet.a)?.capo !== was ? 'moved' : '';
}

/** Monthly: whoever was lent something pays it back, once he has it to spare. Some are slower about it, and after three years the player starts to mind. */
export function loansBack(c: Ctx, you: Person) {
  const { w, rng } = c, marks = w.player.marks ?? {}, o = you.outfitId !== null ? w.outfits[you.outfitId] : undefined;
  for (const key of Object.keys(marks)) {
    const [book, whose, id] = key.split(':'), p = book === 'owes' ? P(w, Number(id)) : undefined; if (book !== 'owes') continue;
    if (!o || !isAlive(p) || p.outfitId !== o.id) { delete marks[key]; continue; }
    const n = marks[key], had = since(w, `lent:${p.id}`), slow = has(p, 'gambler') || has(p, 'spendthrift') || has(p, 'drinker') || has(p, 'addict');
    if (had >= 3 * 365 && had < 3 * 365 + 31) remember(w, you.id, p.id, { kind: 'slight', act: 'ducked_a_debt', w: 6, stack: 400 });
    // what came out of a box under a step goes back in, a few dollars at a time, however little he has. Anybody else has to have it to spare
    if (had < (slow ? 450 : 200) || (!o.small && p.wealth < n * (slow ? 2.5 : 1.6)) || isInside(w, p) || !rng.chance(0.4)) continue;
    p.wealth -= n; delete marks[key]; note(w, `back:${p.id}`);
    if (whose === 'y') { you.wealth += n; (w.ledger ??= []).push({ day: w.day, line: `${nm(p)}, paying back what ${he(p)} borrowed`, amount: n }); } else o.cash += n;
    remember(w, you.id, p.id, { kind: 'esteem', act: 'kept_word', w: 5 });
    const sum = `$${n.toLocaleString('en-US')}`;
    chron(w, {
      kind: 'table', head: `${nm(p)} pays back ${sum}`, people: [p.id, you.id], houses: [p.houseId], weight: 1, public: false,
      text: anew(c, 'pt:back', [
        `${nm(p)} paid back the ${sum}. It came in an envelope from an undertaker's, which was the only one that ${he(p)} had in the house.`,
        `The ${sum} that ${nm(p)} borrowed is back, in small notes, with a rubber band round them. ${He(p)} has asked for the rubber band.`,
        `${nm(p)} has settled up: ${sum}, to the dollar. ${He(p)} stood there until it had been counted, and then until it had been counted again.`,
        `${nm(p)} has paid back ${sum}, and has told four people so. The fifth was the one who had lent it.`,
      ]),
    });
  }
}

// ---------------------------------------------------------------- factions

const FACTION_LABEL: Record<FactionKind, string> = {
  young: 'the young men', old_guard: 'the old guard', narcotics: 'the men who want the drug money', claimant: 'a claimant\'s friends', legit: 'the men who want to go straight', blood: 'the passed-over son\'s friends',
};
export const factionLabel = (f: Faction, w: World) => f.kind === 'claimant' || f.kind === 'blood' ? `${nm(w.people[f.leader])}'s friends` : FACTION_LABEL[f.kind];

function interest(w: World, o: Outfit, p: Person, boss: Person): FactionKind | undefined {
  const a = age(w, p);
  const year = yearOf(w.day);
  const loy = loyalty(w, p.id, boss.id);
  const disloyal = loy < 0;
  const bossWeak = age(w, boss) >= 70 || (boss.prisonUntil !== undefined && boss.prisonUntil > w.day) || boss.health < 40;
  if ((p.rank === 'capo' || p.rank === 'underboss') && (p.ambition.kind === 'chair' || p.ambition.kind === 'rise' || has(p, 'ambitious') || has(p, 'proud')) && p.standing >= 45 && loy < (bossWeak ? 55 : 35)) return 'claimant';
  if (year >= 1950 && !o.narcotics && (has(p, 'greedy') || p.ambition.kind === 'wealth') && a < 45) return 'narcotics';
  if (o.narcotics && a >= 50 && (has(p, 'oldschool') || has(p, 'devout'))) return 'old_guard';
  if (a <= 34 && (p.rank === 'associate' || p.rank === 'soldier') && p.standing >= 8 && ((!booksOpen(w, o) && p.rank === 'associate' && a >= 24) || loy < 20 || o.kickup >= 0.38)) return 'young';
  if (p.ambition.kind === 'legit' && a >= 35 && (p.rank === 'capo' || p.rank === 'consigliere' || p.rank === 'underboss' || has(p, 'collegeman'))) return 'legit';
  if (o.kickup >= 0.4 && (p.rank === 'capo' || p.rank === 'soldier') && (has(p, 'greedy') || disloyal)) return 'young';
  return undefined;
}

export function factionsQuarterly(c: Ctx) {
  const { w, rng } = c;
  for (const o of liveOutfits(w)) {
    const boss = P(w, o.boss);
    if (!boss || !isAlive(boss)) continue;
    const m = members(w, o);
    if (m.length < 5) continue;
    const weight = (p: Person) => p.standing + 5 + (p.rank === 'capo' ? 8 * m.filter((x) => x.capo === p.id).length : 0);
    const totalStanding = m.reduce((n, p) => n + weight(p), 0);
    const mine = w.factions.filter((f) => f.outfit === o.id && !f.ended);
    // membership drifts
    const byKind = new Map<FactionKind, Person[]>();
    for (const p of m) {
      if (p.id === boss.id) continue;
      // a son with a grievance does not wander off from it, and his friends go only when he does
      const sore = p.faction !== undefined ? mine.find((f) => f.kind === 'blood' && f.id === p.faction) : undefined;
      if (sore && (sore.leader === p.id || rng.chance(0.85))) continue;
      const k = interest(w, o, p, boss);
      if (!k) { if (p.faction !== undefined && rng.chance(0.3)) leaveFaction(w, p); continue; }
      let list = byKind.get(k);
      if (!list) byKind.set(k, (list = []));
      list.push(p);
    }
    // a son who was passed over: his friends are the men who would sooner it had been him
    for (const f of mine) if (f.kind === 'blood') byKind.set('blood', bloodBackers(w, o, f));
    for (const [kind, people] of byKind) {
      let f = mine.find((x) => x.kind === kind);
      if (!f) {
        if (people.length < (kind === 'claimant' ? 1 : 2) || !rng.chance(0.35)) continue;
        const leader = people.slice().sort((a, b) => (skill(b, 'presence') + b.standing / 4) - (skill(a, 'presence') + a.standing / 4))[0];
        if (skill(leader, 'presence') < 6) continue;
        f = startFaction(c, o, kind, leader);
        mine.push(f);
      }
      const fl = w.people[f.leader];
      // a claimant's friends are whoever likes him better than the man in the chair; other factions share an interest
      const pool = kind === 'claimant' ? m.filter((p) => p.id !== boss.id && p.id !== fl.id && (p.capo === fl.id || loyalty(w, p.id, fl.id) > loyalty(w, p.id, boss.id) - 5)) : people;
      for (const p of pool) {
        if (p.faction === f.id || p.id === w.player.charId) continue;
        if ((kind === 'claimant' || kind === 'blood' || loyalty(w, p.id, fl.id) > loyalty(w, p.id, boss.id) - 20) && rng.chance(0.6)) { leaveFaction(w, p); p.faction = f.id; f.members.push(p.id); }
      }
      const pl = w.people[w.player.charId];
      if (pl && isAlive(pl) && pl.outfitId === o.id && pl.faction === undefined && people.includes(pl) && rng.chance(0.3) && !courtViaThread(c, f)) raise(c, 'faction_invite', { faction: f.id });
    }
    // demands, ultimatums and what follows
    for (const f of mine) {
      f.members = f.members.filter((id) => { const p = w.people[id]; return isAlive(p) && p.outfitId === o.id && p.faction === f.id; });
      const leader = w.people[f.leader];
      if (!isAlive(leader) || leader.outfitId !== o.id || (f.members.length < 2 && w.day - f.since > 365)) { endFaction(w, f, 'scattered'); continue; }
      if (f.members.length < 2) continue;
      const strength = f.members.reduce((n, id) => n + weight(w.people[id]), 0) / totalStanding;
      if (!f.demanded && strength >= 0.2) {
        putDemand(c, o, f, strength);
      } else if (f.demanded && !f.ultimatum && f.outcome === 'refused' && strength >= 0.3 && w.day - f.demanded > 120) {
        f.ultimatum = w.day;
        w.metrics.ultimatums++;
        const yours = boss.id === w.player.charId;
        talk(w, f, o, `${nm(leader)} sent word to ${yours ? 'you' : nm(boss)}: ${ultimatumLine(f)}. ${He(leader)} did not ask for an answer. ${He(leader)} said when ${he(leader)} would come for it.`, 3, true, `An ultimatum for ${yours ? 'you' : `${boss.first} ${boss.last}`}`);
      } else if (f.ultimatum && w.day - f.ultimatum > 150) {
        resolveUltimatum(c, o, f, strength);
      } else if (f.outcome === 'refused' && !f.ultimatum && f.demanded && w.day - f.demanded > 3 * 365) {
        endFaction(w, f, 'faded');
      }
    }
  }
}

export function factionStrength(w: World, o: Outfit, f: Faction): number {
  const m = members(w, o);
  const weight = (p: Person) => p.standing + 5 + (p.rank === 'capo' ? 8 * m.filter((x) => x.capo === p.id).length : 0);
  const total = m.reduce((n, p) => n + weight(p), 0);
  return f.members.reduce((n, id) => n + (w.people[id] ? weight(w.people[id]) : 0), 0) / Math.max(1, total);
}

/** How a boss of this temperament answers a faction: used by the AI and by the player's delegate. */
export function aiAnswer(w: World, boss: Person, f: Faction, strength: number, roll: number): 'concede' | 'refuse' | 'crush' {
  const old = age(w, boss) >= 68 || boss.health < 40;
  const concede = f.demand === 'step_aside' ? (old && strength > 0.3) || strength > 0.55 : has(boss, 'cautious') || has(boss, 'merciful') ? strength > 0.26 : strength > 0.42 || (has(boss, 'just') && roll < 0.35);
  if (concede) return 'concede';
  return (has(boss, 'ruthless') || has(boss, 'hotblooded') || has(boss, 'paranoid')) && strength < 0.4 ? 'crush' : 'refuse';
}

function leaveFaction(w: World, p: Person) {
  if (p.faction === undefined) return;
  const f = w.factions.find((x) => x.id === p.faction);
  if (f) f.members = f.members.filter((id) => id !== p.id);
  p.faction = undefined;
}

export function endFaction(w: World, f: Faction, outcome: string) {
  f.ended = w.day; f.outcome = outcome;
  for (const id of f.members) { const p = w.people[id]; if (p && p.faction === f.id) p.faction = undefined; }
  const o = w.outfits[f.outfit];
  const l = w.people[f.leader];
  const them = factionLabel(f, w);
  // a boss's answer and a split or a coup are told elsewhere; the rest of the endings are told here, as the street would tell them
  const line: Record<string, string | undefined> = {
    scattered: `The talk among ${them} has gone quiet. The men have drifted back to their own crews.`,
    faded: `Nobody speaks of ${them} any more. They asked, were refused, and found they could live with it.`,
    'backed down': `${l ? l.first : 'Their leader'} backed down, and ${them} went home.`,
    coup: `${them} have stopped talking. ${l ? l.first : 'Their leader'} has gone for the chair.`,
    split: `${l ? l.first : 'Their leader'} walked out with ${them} and took what they run.`,
  };
  if (o && line[outcome]) talk(w, f, o, line[outcome]!, 2, outcome !== 'coup' && outcome !== 'split');
}

function demandFor(f: Faction): string {
  switch (f.kind) {
    case 'young': return 'books';
    case 'narcotics': return 'narcotics';
    case 'old_guard': return 'no_narcotics';
    case 'claimant': return 'step_aside';
    case 'legit': return 'fronts';
    case 'blood': return 'name_heir';
  }
}

export function demandText(f: Faction, w?: World): string {
  const o = w?.outfits[f.outfit];
  switch (f.demand ?? demandFor(f)) {
    case 'books': return o?.small ? 'share out more of what is in the box' : o && o.kind !== 'family' ? 'give the young ones a proper place, and pay them what they earn' : o && !booksOpen(w!, o) ? 'pay the young ones what they earn, since nobody can make them' : 'make more men, and pay the young ones what they earn';
    case 'narcotics': return 'let them into the drug trade';
    case 'no_narcotics': return 'get the family out of narcotics';
    case 'step_aside': { const l = w?.people[f.leader], b = w && P(w, o?.boss); return l && b && l.born <= b.born ? 'step aside for somebody with more years at it' : `step aside for a younger ${l?.sex === 'f' ? 'woman' : 'man'}`; }
    case 'fronts': return o?.small ? 'put what is in the box into something honest' : 'put the family\'s money into honest businesses';
    case 'name_heir': return 'think again about who comes next';
    default: return 'listen to them';
  }
}

function ultimatumLine(f: Faction): string {
  return f.kind === 'claimant' ? 'the chair, or a war for it' : f.kind === 'blood' ? 'the word he should have had, or he would take his friends and go' : `${demandText(f)}, or they would find a boss who would`;
}

/** concede | refuse | crush */
export function answerDemand(c: Ctx, o: Outfit, f: Faction, answer: string): string {
  const { w } = c;
  const boss = P(w, o.boss)!;
  const leader = w.people[f.leader];
  if (answer === 'concede') {
    switch (f.demand) {
      case 'books': {
        o.kickup = Math.max(0.15, o.kickup - 0.06);
        const assoc = members(w, o).filter((p) => p.rank === 'associate' && p.standing >= 10 && !((p.noMakeUntil ?? 0) > w.day)).sort((a, b) => b.standing - a.standing).slice(0, 2);
        if (booksOpen(w, o)) for (const p of assoc) makeMan(c, o, p, boss);
        break;
      }
      case 'narcotics': o.narcotics = true; break;
      case 'no_narcotics': o.narcotics = false; for (const v of venuesOf(w, o)) if (isA(v.racket, 'drugs')) v.racket = undefined; break;
      case 'step_aside': {
        stepAside(c, o, boss, leader);
        endFaction(w, f, 'conceded');
        const stepped = `${boss.first} stepped aside. ${leader.first} has the chair.`;
        talk(w, f, o, stepped, 3, false);
        if (boss.id === w.player.charId) return `You got up and held the chair for ${him(leader)}. ${leader.first} sat down in it too fast, and then did not know what to do with ${his(leader)} hands. Somebody brought you another one from the kitchen.`;
        return stepped;
      }
      case 'name_heir': giveWay(c, leader); break;
      case 'fronts': for (const v of venuesOf(w, o)) if (!v.front && v.kind !== 'pier' && v.kind !== 'social_club') v.front = true; break;
    }
    for (const id of f.members) remember(w, id, boss.id, { kind: 'esteem', act: 'listened', w: 10 });
    remember(w, boss.id, leader.id, { kind: 'slight', act: 'made_demands', w: 8 });
    endFaction(w, f, 'conceded');
    const said = `${boss.first} gave them what they asked for. Some at the table called it wisdom.`;
    talk(w, f, o, said, 3, true, `${nm(boss)} gives ${nm(leader)} what ${he(leader)} asked for`);
    return said;
  }
  if (answer === 'crush') {
    remember(w, leader.id, boss.id, { kind: 'humiliation', act: 'crushed_faction', w: 24 });
    for (const id of f.members) if (id !== leader.id) remember(w, id, boss.id, { kind: 'dread', act: 'crushed_faction', w: 18 });
    const crew = leader.rank === 'capo' || leader.rank === 'underboss';
    if (crew) { step(w, leader, 'down', `soldier of ${o.name}`, `He led a faction against ${nm(boss)}, and ${he(boss)} crushed it.`, { rank: 'soldier', of: o.id }); leader.rank = 'soldier'; leader.standing = Math.max(0, leader.standing - 20); }
    if (has(boss, 'ruthless') && boss.id !== w.player.charId) startOp(c, o, 'hit', boss, { target: leader.id });
    endFaction(w, f, 'crushed');
    const broken = !crew ? `${leader.first} was told what ${he(leader)} was, in front of the men who had followed ${him(leader)}. Nobody followed ${him(leader)} home.` : `${leader.first} was broken back to soldier in front of the men who had followed ${him(leader)}. Nobody followed ${him(leader)} home.`;
    talk(w, f, o, broken, 3, true, crew ? `${nm(boss)} breaks ${nm(leader)} back to soldier` : `${nm(boss)} shames ${nm(leader)} at the table`);
    return broken;
  }
  remember(w, leader.id, boss.id, { kind: 'slight', act: 'refused_demands', w: 14 });
  for (const id of f.members) if (id !== leader.id) remember(w, id, boss.id, { kind: 'slight', act: 'refused_demands', w: 8 });
  f.outcome = 'refused';
  const no = `${boss.first} heard them out and said no. They left the way they came, together.`;
  talk(w, f, o, no, 3, true, `${nm(boss)} says no to ${nm(leader)}`);
  return no;
}

/** The boss retires to an armchair and a title; the claimant takes the chair without a funeral. */
export function stepAside(c: Ctx, o: Outfit, boss: Person, heir: Person) {
  const { w } = c;
  boss.rank = 'consigliere';
  heir.rank = 'boss';
  heir.standing = Math.max(heir.standing, 75);
  if (o.kind === 'family' && heir.heritage === o.heritage && !heir.traits.includes('made')) heir.traits.push('made');
  o.boss = heir.id;
  for (const p of members(w, o)) if (p.id !== boss.id && p.rank === 'consigliere') p.rank = 'capo';
  const fresh = outfitName(o, heir);
  if (!Object.values(w.outfits).some((x) => x !== o && !x.dissolved && x.name === fresh)) o.name = fresh;
  w.metrics.successions++;
  shakyStart(w, o, heir);
  remember(w, boss.id, heir.id, { kind: 'humiliation', act: 'made_demands', w: 16 });
  chron(w, {
    kind: 'succession', outfit: o.id, about: boss.id, head: `${nm(heir)} takes ${nm(boss)}'s chair`,
    text: `${nm(boss)} stepped aside for ${nm(heir)} at a dinner nobody will describe. ${He(boss)} keeps a chair at the table and the title of counsellor. They give a man that instead of a funeral.`,
    people: [heir.id, boss.id], houses: [heir.houseId, boss.houseId], weight: 4, public: true,
  });
  bumpGen(w);
}

function resolveUltimatum(c: Ctx, o: Outfit, f: Faction, strength: number) {
  const { w, rng } = c;
  const boss = P(w, o.boss)!;
  const leader = w.people[f.leader];
  const followers = f.members.map((id) => w.people[id]).filter((p) => isAlive(p) && p.id !== leader.id);
  // a coup if the leader wants the chair and has the nerve; otherwise they leave and take what they run
  const coup = f.kind !== 'blood' && (f.kind === 'claimant' || has(leader, 'ruthless') || has(leader, 'ambitious')) && skill(leader, 'nerve') >= 8 && strength >= 0.34;
  if (coup && boss.id !== w.player.charId || (coup && rng.chance(0.5))) {
    const s = startScheme(c, 'murder', leader, boss, 'the chair', { accomplices: followers.slice(0, 3), noRecruit: true });
    s.progress = 40;
    leader.standing = Math.max(leader.standing, 75);
    w.metrics.coups++;
    endFaction(w, f, 'coup');
    if (boss.id === w.player.charId) raise(c, 'plot_found', { plotter: leader.id });
    return;
  }
  if (strength < 0.25 || (!coup && rng.chance(0.4))) {
    remember(w, boss.id, leader.id, { kind: 'slight', act: 'made_demands', w: 12 });
    leader.standing = Math.max(0, leader.standing - 10);
    endFaction(w, f, 'backed down');
    return;
  }
  if (followers.length >= 2) {
    splitOutfit(c, o, leader, followers, f.kind === 'narcotics' ? 'the drug money' : f.kind === 'blood' ? 'who comes next' : 'the way the family was run');
    w.metrics.defections++;
    endFaction(w, f, 'split');
    return;
  }
  endFaction(w, f, 'faded');
}

/** Something said about a faction, in the outfit: kept with the faction, and put in the chronicle for the men of that outfit. */
function talk(w: World, f: Faction, o: Outfit, text: string, weight = 2, toChronicle = true, head?: string) {
  (f.talk ??= []).push({ day: w.day, text });
  if (f.talk.length > 12) f.talk.shift();
  const pl = w.people[w.player.charId];
  if (!toChronicle || !pl || pl.outfitId !== o.id) return;
  const l = w.people[f.leader];
  chron(w, { kind: 'faction', head, text, people: l ? [l.id] : [], houses: l ? [l.houseId] : [], weight, public: false, outfit: o.id });
}

/** What a faction says it is about, and what its leader wants for himself, from the state of the outfit and the men in it. */
export function reasonsFor(w: World, o: Outfit, f: Faction, boss: Person | undefined, l: Person): { why: string; behind: string } {
  const b = boss ? boss.first : 'the boss';
  switch (f.kind) {
    case 'young': {
      const shut = o.kind === 'family' && ((o.booksShut ?? 0) > w.day || !booksOpen(w, o));
      return {
        why: shut ? 'Nobody is being made. Young men who have carried envelopes for years want to know when it will be their turn.'
          : o.kickup >= 0.38 ? `The family takes ${Math.round(o.kickup * 100)} cents of every dollar off the top, and the young men say they are working for the stairs.`
            : 'The young men say the capos eat first and the street eats last, and that it has been that way long enough.',
        behind: `${nm(l)} buys the rounds, and the men who drink on ${his(l)} money are the ones who follow ${him(l)}.`,
      };
    }
    case 'narcotics':
      return {
        why: 'Other outfits are getting rich on narcotics, and the men who want in say the family is standing in the street with its hands in its pockets.',
        behind: `${nm(l)} has a head for money and no patience for the way the old men count it.`,
      };
    case 'old_guard':
      return {
        why: 'The family has gone into narcotics, and the old men say there was a time when it had a name for staying clear of it.',
        behind: `${nm(l)} has the respect of the men who remember how things used to be done, which is most of what an old man has.`,
      };
    case 'claimant': {
      const a = boss ? age(w, boss) : 0;
      const away = !!boss && boss.prisonUntil !== undefined && boss.prisonUntil > w.day;
      return {
        why: !boss ? 'The chair is empty, and more than one man thinks it is his.'
          : away ? `${b} is away, and a family does not like to be run from a cell.`
            : a >= 70 ? `${b} is ${a}, and the men are asking who comes next.`
              : boss.health < 40 ? `${b} is not well, and the men are asking who comes next.`
                : `Some of the men think ${b} has held the chair long enough.`,
        behind: `${nm(l)} wants the chair, and has started arriving at the club with men who used to arrive with ${b}.`,
      };
    }
    case 'blood':
      return {
        why: `${b} has said who comes next, and it is not ${nm(l)}. There are men who think ${b} has it the wrong way round.`,
        behind: `${nm(l)} wants to hear ${his(l)} own name said at the table, in front of the same people.`,
      };
    case 'legit':
      return {
        why: 'There is more money in restaurants and real estate than in the street, they say, and a great deal less time inside.',
        behind: `${nm(l)} talks about the day the family will not need the street.`,
      };
  }
}

/** A faction forms: what it is about is set down, and the first talk about it goes round the outfit. */
export function startFaction(c: Ctx, o: Outfit, kind: FactionKind, leader: Person): Faction {
  const { w } = c;
  const boss = P(w, o.boss);
  const f: Faction = { id: nid(w), outfit: o.id, kind, leader: leader.id, members: [leader.id], since: w.day };
  const r = reasonsFor(w, o, f, boss, leader);
  f.why = r.why;
  f.behind = r.behind;
  w.factions.push(f);
  leaveFaction(w, leader);
  leader.faction = f.id;
  w.metrics.factionsFormed++;
  talk(w, f, o, `${factionBirthLine(w, f, o)} ${r.why}`, 2, true, factionBirthHead(w, f));
  bossHearsOf(c, o, f);
  return f;
}

/** The faction puts its demand to the boss, and the boss answers (the player, if he is the boss, is asked). */
export function putDemand(c: Ctx, o: Outfit, f: Faction, strength: number) {
  const { w, rng } = c;
  const boss = P(w, o.boss)!;
  const leader = w.people[f.leader];
  f.demand = demandFor(f);
  f.demanded = w.day;
  talk(w, f, o, `${nm(leader)} took ${f.members.length - 1 > 0 ? numberWordOf(f.members.length - 1) + ' men' : 'nobody'} to ${nm(boss)} and asked ${him(boss)} to ${demandText(f, w)}.`, 3, true, `${nm(leader)} makes a demand of ${nm(boss)}`);
  if (boss.id === w.player.charId) { raise(c, 'faction_demand', { faction: f.id }); return; }
  answerDemand(c, o, f, aiAnswer(w, boss, f, strength, rng.next()));
}

const SMALL = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const numberWordOf = (n: number) => (n <= 10 ? SMALL[n] : n <= 15 ? 'a dozen' : 'a score of');

/** The same in a few words, for the paper on the right. */
function factionBirthHead(w: World, f: Faction): string {
  const l = w.people[f.leader], name = `${l.first} ${l.last}`;
  switch (f.kind) {
    case 'young': return 'The younger men are drinking on their own';
    case 'narcotics': return `${name} talks about powder`;
    case 'old_guard': return `The old men met at ${name}'s house`;
    case 'claimant': return `${name} has men of ${his(l)} own now`;
    case 'blood': return `${name} misses Sunday dinner`;
    case 'legit': return `${name} talks about restaurants`;
  }
}
function factionBirthLine(w: World, f: Faction, o: Outfit): string {
  const l = w.people[f.leader];
  switch (f.kind) {
    case 'young': return `In the back of ${venuesOf(w, o)[0]?.name ?? 'a club on the avenue'}, the younger men of ${o.name} have started drinking together without the capos. ${nm(l)} buys the rounds.`;
    case 'narcotics': return `${nm(l)} has been telling anyone who will listen how much money the other families are making from powder. More men are listening than the boss would like.`;
    case 'old_guard': return `The old men of ${o.name} met at ${nm(l)}'s house after a funeral and talked about how things used to be done. They meant it as a warning.`;
    case 'claimant': return `${nm(l)} has started arriving at the club with men who used to arrive with the boss.`;
    case 'blood': return `${nm(l)} has stopped coming to Sunday dinner. ${He(l)} eats at a place by the bridge now, and the table there gets longer every week.`;
    case 'legit': return `${nm(l)} has been talking about restaurants and real estate, and about the day the family will not need the street.`;
  }
}

// ---------------------------------------------------------------- the birth and death of outfits

export interface FoundOpts { kind: OutfitKind; heritage: Heritage; boss: Person; men: Person[]; venues: Venue[]; parent?: number; cash?: number; hood?: number }

export function foundOutfit(c: Ctx, f: FoundOpts): Outfit {
  const { w, rng } = c;
  const o: Outfit = {
    id: nid(w), name: '', heritage: f.heritage, turf: [], founded: w.day, kind: f.kind, cash: f.cash ?? 1500, clean: 0,
    kickup: f.kind === 'family' ? 0.35 : f.kind === 'syndicate' ? 0.3 : 0.25, narcotics: f.kind === 'gang' && yearOf(w.day) >= 1960, parent: f.parent,
  };
  w.outfits[o.id] = o;
  for (const p of [f.boss, ...f.men]) {
    promote(c, p);
    leaveFaction(w, p);
    p.outfitId = o.id; p.capo = undefined;
    if (p.rank === 'none') p.rank = 'associate';
  }
  bumpGen(w);
  f.boss.rank = 'boss'; f.boss.standing = Math.max(f.boss.standing, 60);
  o.boss = f.boss.id;
  const ranked = f.men.slice().sort((a, b) => b.standing - a.standing);
  if (ranked[0]) ranked[0].rank = 'underboss';
  for (const p of ranked.slice(1)) if (p.rank === 'underboss' || p.rank === 'consigliere' || p.rank === 'boss') p.rank = 'capo';
  for (const p of ranked.slice(1, 3)) if (rankValue(p.rank) < rankValue('capo') && p.standing >= 25) p.rank = 'capo';
  for (const v of f.venues) claimVenue(c, v, o, true);
  o.name = freeName(w, o, f.boss, f.hood ?? f.boss.hood);
  refreshTurf(w, o);
  if (f.parent !== undefined && w.outfits[f.parent]) refreshTurf(w, w.outfits[f.parent]);
  w.metrics.outfitsFounded++;
  assignCrews(c, o);
  void rng;
  return o;
}

/** A man leaves with the men who follow him and the rackets they run. There is usually a war. */
export function splitOutfit(c: Ctx, parent: Outfit, leader: Person, followers: Person[], over: string, stay?: Set<number>): Outfit {
  const { w } = c;
  const ids = new Set([leader.id, ...followers.map((p) => p.id)]);
  const taking = venuesOf(w, parent).filter((v) => v.manager !== undefined && (ids.has(v.manager) || ids.has(w.people[v.manager]?.capo ?? -1)));
  // the men under a departing capo mostly go with him
  const crewMen: Person[] = [];
  for (const p of members(w, parent)) if (!ids.has(p.id) && !stay?.has(p.id) && p.capo !== undefined && ids.has(p.capo) && loyalty(w, p.id, p.capo) > loyalty(w, p.id, parent.boss ?? -1)) crewMen.push(p);
  const kind: OutfitKind = parent.kind === 'family' && leader.heritage !== parent.heritage ? 'crew' : parent.kind;
  const o = foundOutfit(c, { kind, heritage: leader.heritage, boss: leader, men: [...followers, ...crewMen], venues: taking, parent: parent.id, cash: Math.round(Math.max(0, parent.cash) * 0.15) });
  parent.cash -= Math.round(Math.max(0, parent.cash) * 0.15);
  w.metrics.splits++;
  const boss = P(w, parent.boss);
  if (boss) for (const p of [leader, ...followers]) remember(w, boss.id, p.id, { kind: 'betrayal', act: 'walked_out', w: 30 });
  (parent.grudges ??= {})[o.id] = 70;
  (o.grudges ??= {})[parent.id] = 40;
  chron(w, {
    kind: 'split', head: `${leader.first} ${leader.last} walks out`,
    text: `${nm(leader)} walked out of ${parent.name} over ${over}, and took ${numberOf(followers.length + crewMen.length)} men and ${numberOf(taking.length)} ${taking.length === 1 ? 'racket' : 'rackets'} with ${him(leader)}. ${boss ? `${nm(boss)} has said nothing in public. In private ${he(boss)} has said one word, several times.` : ''} They are calling themselves ${o.name} now.`,
    people: [leader.id, ...(boss ? [boss.id] : [])], houses: [leader.houseId, ...(boss ? [boss.houseId] : [])], weight: 4, public: true,
  });
  if (boss && isAlive(boss)) declareWar(c, parent, o, 'the split');
  const pl = w.people[w.player.charId];
  if (pl && isAlive(pl) && (pl.outfitId === parent.id) && ids.has(pl.capo ?? -1) === false && pl.id !== leader.id) raise(c, 'notice', { text: `${nm(leader)} has walked out of ${parent.name} and taken ${his(leader)} men with ${him(leader)}. Everyone at the club is counting who is left.`, title: 'A split' });
  return o;
}
const numberOf = (n: number) => ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'][n] ?? String(n);

export function dissolveOutfit(c: Ctx, o: Outfit, reason: string, into?: Outfit) {
  const { w } = c;
  if (o.dissolved) return;
  o.dissolved = w.day;
  const his_ = w.people[w.player.charId]?.outfitId === o.id;   // somebody else's outfit is no news of his
  w.metrics.outfitsDissolved++;
  for (const v of venuesOf(w, o)) { if (into) claimVenue(c, v, into, true); else releaseVenue(w, v); }
  for (const id of ensureIndex(w).alive) {
    const p = w.people[id];
    if (p.outfitId !== o.id) continue;
    leaveFaction(w, p);
    if (into) { p.outfitId = into.id; if (rankValue(p.rank) > rankValue('capo')) p.rank = 'capo'; if (p.rank === 'capo' && into.kind !== o.kind) p.rank = 'soldier'; p.capo = undefined; }
    else { p.outfitId = null; p.rank = 'none'; p.capo = undefined; if (p.role === 'boss') p.role = 'earner'; }
  }
  for (const f of w.factions) if (f.outfit === o.id && !f.ended) endFaction(w, f, 'the outfit ended');
  for (const war of w.wars) if (!war.ended && (war.a === o.id || war.b === o.id)) { war.ended = w.day; war.terms = into ? 'absorbed' : 'there was nobody left to fight'; war.winner = war.a === o.id ? war.b : war.a; w.metrics.warsEnded++; closeBook(w, war); }
  if (w.commission) w.commission.seats = w.commission.seats.filter((s) => s !== o.id);
  bumpGen(w);
  if (into) { refreshTurf(w, into); assignCrews(c, into); w.metrics.absorbed++; }
  chron(w, {
    kind: 'outfit_end', head: into ? `${cap(o.name)} folded into ${into.name}` : `The end of ${o.name}`,
    text: into ? `What was left of ${o.name} sat down with ${into.name} and stood up part of it. ${reason}` : `${cap(o.name)} is finished. ${reason} Its rackets are being divided by people who were not invited to the funeral.`,
    people: [], houses: [], weight: 4, public: true,
  });
  const pl = w.people[w.player.charId];
  if (his_ && pl && isAlive(pl) && pl.outfitId === null && pl.rank === 'none' && pl.houseId === w.player.houseId && !into) {
    // the player's own outfit is gone: the player is a free man in a dangerous city
    raise(c, 'notice', { title: 'Nobody to answer to', text: `${cap(o.name)} is gone. You have no family to kick up to, and no family to protect you either.` });
  }
}
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Yearly: weak outfits die or are taken in, ambitious capos walk out, and new gangs rise in the gaps. */
export function familyYearly(c: Ctx) {
  const { w, rng } = c;
  const year = yearOf(w.day);
  const live = liveOutfits(w);
  // death: nobody left, or nothing left
  for (const o of live) {
    const m = members(w, o);
    const vs = venuesOf(w, o);
    if (!m.length) { dissolveOutfit(c, o, 'The last of its men are dead, inside, or gone straight.'); continue; }
    if (m.length <= 3 && !vs.length && o.cash < 500) { dissolveOutfit(c, o, 'There was no money left to pay anyone, and nobody left to pay.'); continue; }
    if (o.kind === 'gang' && m.length <= 2 && rng.chance(0.4)) { dissolveOutfit(c, o, 'The boys grew up, or went away, or were put away.'); continue; }
    if (vs.length <= 1 && o.cash + o.clean < 0 && o.boss !== w.player.charId && rng.chance(vs.length ? 0.5 : 0.8)) {
      const taker = liveOutfits(w).filter((x) => x !== o && x.heritage === o.heritage).sort((a, b) => outfitStrength(w, b) - outfitStrength(w, a))[0];
      dissolveOutfit(c, o, 'It owed more than it earned, and the men stopped coming to the club.', taker && rng.chance(0.5) ? taker : undefined);
      continue;
    }
  }
  // growth: a gang with real rackets becomes a crew
  for (const o of liveOutfits(w)) {
    if (o.kind === 'gang' && venuesOf(w, o).length >= 6 && members(w, o).length >= 8) {
      o.kind = o.heritage === 'italian' ? 'family' : 'crew';
      o.name = freeName(w, o, P(w, o.boss));
      chron(w, { kind: 'outfit', head: `${cap(o.name)} on the way up`, text: `Nobody calls them boys any more. ${cap(o.name)} holds ${venuesOf(w, o).length} rackets in ${o.turf.map((t) => w.hoods[t].name).slice(0, 2).join(' and ')}, and the older outfits have started inviting them to funerals.`, people: [o.boss ?? -1].filter((x) => x >= 0), houses: [], weight: 3, public: true });
    }
  }
  // breakaways are schism.ts now: a grievance, a season of bidding, and only then the split
  // absorption: the strong take in the weak, with a sit-down instead of a war
  const now = liveOutfits(w).sort((a, b) => outfitStrength(w, b) - outfitStrength(w, a));
  for (const weak of now.slice().reverse()) {
    const sw = outfitStrength(w, weak);
    if (sw > 8 || weak.dissolved) continue;
    const boss = P(w, weak.boss);
    const oldOrGone = !boss || !isAlive(boss) || age(w, boss) >= 70 || (boss.prisonUntil !== undefined && boss.prisonUntil > w.day);
    if (!oldOrGone && !rng.chance(0.12)) continue;
    const near = now.filter((o) => o !== weak && !o.dissolved && o.heritage === weak.heritage && outfitStrength(w, o) > sw * 2.5);
    const taker = near[0];
    if (taker && taker.boss !== w.player.charId && weak.boss !== w.player.charId && rng.chance(0.5)) dissolveOutfit(c, weak, `${boss ? nm(boss) : 'The old man'} kept a title and a table at the christenings.`, taker);
  }
  if (rules.ownGangs(w)) spawnGangs(c, year);
}

const WAVES: { heritage: Heritage; from: number; to: number }[] = [
  { heritage: 'irish', from: 1920, to: 1955 }, { heritage: 'jewish', from: 1920, to: 1950 }, { heritage: 'italian', from: 1920, to: 2019 },
  { heritage: 'black', from: 1920, to: 2019 }, { heritage: 'chinese', from: 1920, to: 2019 }, { heritage: 'puertorican', from: 1950, to: 2019 },
  { heritage: 'russian', from: 1975, to: 2019 }, { heritage: 'colombian', from: 1980, to: 2010 }, { heritage: 'dominican', from: 1984, to: 2019 },
  { heritage: 'albanian', from: 1992, to: 2019 },
];

/** In a neighbourhood nobody holds, the boys on the corner become something with a name. */
function spawnGangs(c: Ctx, year: number) {
  const { w, rng } = c;
  if (liveOutfits(w).length >= 14) return;
  const youth = streetYouth(w);
  for (const h of w.hoods) {
    if (HOODS[h.id].from && year < HOODS[h.id].from!) continue;
    let held = 0, total = 0;
    for (const v of w.venues) if (v.hood === h.id) { total += v.tier; if (v.owner !== undefined) held += v.tier; }
    if (total === 0 || held / total > 0.55) continue;
    const her = h.heritage.find((x) => WAVES.some((wv) => wv.heritage === x && year >= wv.from && liveIn(wv.to, year)));
    if (!her) continue;
    const exists = liveOutfits(w).some((o) => o.heritage === her && o.turf.includes(h.id));
    if (exists || !rng.chance(0.035)) continue;
    const boys = (youth.get(h.id) ?? []).filter((p) => p.heritage === her && p.outfitId === null);
    if (boys.length < 4) continue;
    const crew = rng.shuffle(boys).slice(0, rng.int(4, Math.min(7, boys.length)));
    const leader = crew.sort((a, b) => (skill(b, 'nerve') + skill(b, 'presence')) - (skill(a, 'nerve') + skill(a, 'presence')))[0];
    if (leader.sex === 'f') w.metrics.womenLeaders = (w.metrics.womenLeaders ?? 0) + 1;
    const free = w.venues.filter((v) => v.hood === h.id && v.owner === undefined);
    const take = rng.shuffle(free).slice(0, rng.int(1, 3));
    const o = foundOutfit(c, { kind: 'gang', heritage: her, boss: leader, men: crew.slice(1), venues: take, cash: 300, hood: h.id });
    chron(w, {
      kind: 'outfit', head: `A new name in ${h.name}`,
      text: `The boys who used to sit on the stoops along ${HOODS[h.id].streets[0]} have a name now: ${o.name}. ${nm(leader)} is ${age(w, leader)}. ${He(leader)} has already been to see the man at ${take[0]?.name ?? 'the candy store'} about the envelope.`,
      people: [leader.id], houses: [leader.houseId], weight: 3, public: true,
    });
    if (liveOutfits(w).length >= 14) return;
  }
}

/** Quarterly housekeeping for every outfit. */
export function familyQuarterly(c: Ctx) {
  const { w } = c;
  for (const o of liveOutfits(w)) assignCrews(c, o);
  recruitQuarterly(c);
  aiSundayTables(c);
  factionsQuarterly(c);
  // grudges between organisations fade, and are fed by the bosses' own feelings
  for (const o of liveOutfits(w)) {
    const g = (o.grudges ??= {});
    for (const k in g) { g[k] *= 0.9; if (g[k] < 2 || !w.outfits[Number(k)] || w.outfits[Number(k)].dissolved) delete g[k]; }
    const boss = P(w, o.boss);
    if (!boss || !isAlive(boss)) continue;
    for (const other of liveOutfits(w)) {
      if (other === o) continue;
      const ob = P(w, other.boss);
      if (!ob || !isAlive(ob)) continue;
      const h = hatred(w, boss.id, ob.id);
      if (h > 30) g[other.id] = (g[other.id] ?? 0) + (h - 30) / 6;
    }
  }
}

export function newHouseFor(c: Ctx, heritage: Heritage, hood: number): House {
  const { w, rng } = c;
  const h: House = { id: nid(w), name: rng.pick(LAST[heritage]), heritage, founded: w.day, seat: hood, telling: true, civilian: true };
  w.houses[h.id] = h;
  return h;
}
