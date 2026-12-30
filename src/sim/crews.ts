// The crew as a unit, and the men in it who are yours. A crew is tight or loose according to how its men are treated; the capo
// sets it one aim a season; it answers, or does not, when one of its own is wronged; and it gets a name for one kind of work.
// Inside it, a made man has associates of his own (Person.pledge), who are won, asked for or taken from other soldiers, and lost the same way.
// All of this is kept for the player's outfit alone: nobody could see it in a rival's, and it would be a month of sums for nothing.
import { mindCap, seniorRank } from './minding';
import { anew } from './again';
import { YEAR } from './calendar';
import type { CrewAim, CrewState, Outfit, Person, Venue, World } from './types';
import { age, bumpGen, chron, ensureIndex, getRel, hatred, isAlive, isInside, loyalty, P, recompute, remember, skill, has, siblings, type Ctx } from './world';
import { members } from './outfits';
import { fundCovers, infl, onWeekly } from './kit';
import { agree, Cap, first, He, he, him, his, nm } from './text';
import { startOp } from './ops';
import { outNow } from './out';

const me = (w: World): Person | undefined => w.people[w.player.charId];
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** Bound at startup (see crewletters.ts), so this file does not have to import the letters. */
export const crewHooks: { raise?: (c: Ctx, kind: string, ctx: Record<string, string | number>) => void } = {};

// ---------------------------------------------------------------- how tight it is

/** Whose crew a man is in, named by its capo. A capo is in his own. */
/** Who has men of his own to send: a capo with his crew, and the underboss and the consigliere with a few picked ones. */
export const leads = (p: Person): boolean => p.rank === 'capo' || p.rank === 'underboss' || p.rank === 'consigliere';
export const leadOf = (p: Person): number | undefined => (leads(p) ? p.id : p.rank === 'soldier' || p.rank === 'associate' ? p.capo : undefined);
/** The men of one crew, the capo not counted. */
export const crewMen = (w: World, lead: number): Person[] => {
  const k = P(w, lead);
  const o = k && k.outfitId !== null ? w.outfits[k.outfitId] : undefined;
  return o ? members(w, o).filter((x) => x.capo === lead && (x.rank === 'soldier' || x.rank === 'associate')) : [];
};

/** The most men a second can keep: the best few in the outfit, and never a crew. A small outfit can spare fewer. */
export const MAX_PICKED = 4;
export const pickedRoom = (men: number): number => (men >= 24 ? MAX_PICKED : men >= 16 ? 3 : men >= 10 ? 2 : 0);
/** What the street calls them. The underboss's are the ones who get out of the car; the consigliere's are polite. */
export const PICKED_NAME: Record<string, { all: string; one: string }> = { underboss: { all: 'the Button Men', one: 'a Button Man' }, consigliere: { all: 'the Bag Men', one: 'a Bag Man' } };
/** The work each of them is picked for, and is better at than anybody. A move on a place counts as strong-arm work. */
export const PICKED_WORK: Record<string, string[]> = { underboss: ['muscle'], consigliere: ['fix', 'paper', 'politics'] };
/** One of the few who answer to the underboss or the consigliere and to nobody else. */
export const isPicked = (w: World, x: Person): boolean => { const k = (x.rank === 'soldier' || x.rank === 'associate') ? P(w, x.capo) : undefined; return isAlive(k) && k.outfitId === x.outfitId && (k.rank === 'underboss' || k.rank === 'consigliere'); };
/** Below this many men an outfit can spare its picked men one place each; from here up, two. */
export const PICKED_TWO = 40;
/** What he counts as when it comes to minding places. A picked man holds one or two and no more, whatever his head for money, and
 *  his name brings in more from each: the places are for the crews, and the work is for him. */
export const mindRank = (w: World, x: Person): string => (isPicked(w, x) ? (members(w, w.outfits[x.outfitId!]).length >= PICKED_TWO ? 'picked2' : 'picked1') : x.rank);
/** The same, for how many places he can keep: the associate the soldier leans on is a step above the rest. */
export const capRank = (w: World, x: Person): string => { const r = mindRank(w, x); return r === 'associate' ? seniorRank(w, x) : r; };
/** Good enough for a chair of his own: a made man, grown, with a name in the outfit. Only such a man is picked. */
export const PICK_STANDING = 32;
export const pickable = (w: World, x: Person): boolean => x.rank === 'soldier' && x.standing >= PICK_STANDING && age(w, x) >= 23 && (x.traits.includes('made') || (x.outfitId !== null && w.outfits[x.outfitId]?.kind !== 'family'));
/** He was passed over for a chair these last three years and still feels it. A place among the few is the usual cure. */
const smarting = (w: World, x: Person): boolean => {
  for (const r of ensureIndex(w).rm.get(x.id)?.values() ?? []) if (r.mems.some((m) => m.act === 'passed_over' && w.day - m.day < 3 * YEAR && m.w >= 8)) return true;
  return false;
};
/** Does he put his name up for a chair? Most who want to rise do. Some like it where they are, and say so. */
export function wantsChair(w: World, x: Person): boolean {
  let n = 1 + (x.id * 37 % 5) - 2;      // a man's own mind, the same every time he is asked
  if (x.ambition.kind === 'rise' || x.ambition.kind === 'chair') n += 5;
  if (x.ambition.kind === 'legit' || x.ambition.kind === 'peace') n -= 3;
  for (const [t, v] of [['proud', 2], ['ambitious', 5], ['twofaced', 2], ['envious', 2], ['greedy', 1], ['content', -5], ['humble', -3], ['lonewolf', -2], ['familyman', -1], ['addict', -2], ['drinker', -1], ['patient', 1]] as const) if (has(x, t)) n += v;
  if (isPicked(w, x)) n -= 2;           // he has a good place already
  if (age(w, x) > 62) n -= 2;
  return n > 0;
}
const pickScore = (w: World, x: Person, k: Person) => skill(x, k.rank === 'consigliere' ? 'cunning' : 'nerve') * 3 + skill(x, 'discretion') + x.standing * 0.5 + loyalty(w, x.id, k.id) * 0.4 + (x.rank === 'soldier' ? 12 : 0) + (x.capo === k.id ? 25 : 0);
/** He leaves the crew he was in, and the associates who were with him stay behind in it. */
export function pickMan(w: World, x: Person, k: Person) {
  if (x.outfitId !== null) for (const a of members(w, w.outfits[x.outfitId])) if (a.sponsor === x.id) a.sponsor = undefined;
  x.sponsor = undefined; x.capo = k.id;
  // whatever chair he did not get, he has something the others have not
  for (const r of ensureIndex(w).rm.get(x.id)?.values() ?? []) { let any = false; for (const m of r.mems) if (m.act === 'passed_over') { m.w *= 0.3; any = true; } if (any) recompute(r); }
  bumpGen(w);
}
/** The underboss and the consigliere keep their few. The player chooses his own, once he has been given the first of them. */
export function fillPicked(w: World, o: Outfit, k: Person) {
  const m = members(w, o), room = pickedRoom(m.length);
  const has_ = m.filter((x) => (x.rank === 'soldier' || x.rank === 'associate') && x.capo === k.id).sort((a, b) => pickScore(w, b, k) - pickScore(w, a, k) || a.id - b.id);
  // too many, or a man whose name has gone: he goes back to a crew
  const kept = has_.filter((x, i) => i < room && (k.id === w.player.charId || (x.rank === 'soldier' && x.standing >= PICK_STANDING - 10)));
  for (const x of has_.filter((y) => !kept.includes(y))) { x.capo = undefined; x.pledge = undefined; }
  // once the city is running, an open place is stood for (pickedMonthly below, and threads/place.ts)
  if (k.id === w.player.charId || kept.length >= room || w.day > 30) return;
  topUp(w, o, k, room - kept.length);
}
/** Is he the only man in his capo's crew who could follow the capo? Then he stays where he is. */
export const lastHeir = (w: World, x: Person): boolean => { const k = P(w, x.capo); return k?.rank === 'capo' && pickable(w, x) && !crewMen(w, k.id).some((y) => y.id !== x.id && pickable(w, y)); };
/** A picked man with more places than he may hold gives the least of them back to the crews. Nobody holds it against anybody. */
function handBack(w: World, o: Outfit) {
  const ms = members(w, o), few = ms.filter((x) => isPicked(w, x) && x.id !== w.player.charId);
  if (!few.length) return;
  const load = new Map<number, number>();
  for (const v of w.venues) if (v.manager !== undefined) load.set(v.manager, (load.get(v.manager) ?? 0) + 1);
  for (const x of few) {
    const room = mindCap(skill(x, 'acumen'), mindRank(w, x));
    if ((load.get(x.id) ?? 0) <= room) continue;
    const vs = w.venues.filter((v) => v.manager === x.id && v.owner === o.id).sort((a, b) => Number(!!b.book?.on) - Number(!!a.book?.on) || (b.earned ?? 0) - (a.earned ?? 0) || a.id - b.id);
    for (const v of vs.slice(room)) {
      const to = ms.filter((y) => (y.rank === 'soldier' || y.rank === 'associate') && !isPicked(w, y) && !isInside(w, y) && y.id !== w.player.charId && (load.get(y.id) ?? 0) < mindCap(skill(y, 'acumen'), capRank(w, y)))
        .sort((a, b) => skill(b, 'acumen') - (load.get(b.id) ?? 0) * 5 - skill(a, 'acumen') + (load.get(a.id) ?? 0) * 5 || a.id - b.id)[0];
      if (!to) break;
      v.manager = to.id; load.set(to.id, (load.get(to.id) ?? 0) + 1); load.set(x.id, load.get(x.id)! - 1);
    }
  }
}
/** He could be taken tomorrow: good enough, free, and not a man of his own father's crew or of the player's. */
const mayAsk = (w: World, x: Person): boolean => pickable(w, x) && x.id !== w.player.charId && !x.pledge && !isPicked(w, x) && !isInside(w, x) && P(w, x.capo)?.houseId !== x.houseId && P(w, x.capo)?.id !== w.player.charId && !lastHeir(w, x);

const FOR_BUTTON: [string, number][] = [['cruel', 2], ['hotblooded', 1.5], ['hardened', 1.5], ['veteran', 1], ['merciful', -4], ['devout', -1], ['familyman', -1]];
const FOR_BAG: [string, number][] = [['greedy', 1.5], ['patient', 1.5], ['connected', 1.5], ['crooked', 1], ['sharp', 1], ['hotblooded', -3], ['honest', -3], ['drinker', -1.5]];
/** How much he wants a place with this man: what he is after in life, whether the work suits him, and how he feels about the man himself. */
export function placeWish(w: World, x: Person, k: Person): { up: number; work: number; him: number; n: number } {
  const a = x.ambition.kind, bag = k.rank === 'consigliere';
  let up = a === 'rise' || a === 'chair' ? 3 : a === 'legit' || a === 'peace' ? -4 : 0;
  for (const [t, v] of [['climber', 2], ['proud', 1], ['humble', -1.5]] as const) if (has(x, t)) up += v;
  if (smarting(w, x)) up += 3;
  let work = bag ? (skill(x, 'cunning') - 8) * 0.5 + (skill(x, 'discretion') - 8) * 0.3 : (skill(x, 'nerve') - 8) * 0.7;
  for (const [t, v] of bag ? FOR_BAG : FOR_BUTTON) if (has(x, t)) work += v;
  const him = clamp((loyalty(w, x.id, k.id) - 14) / 5, -5, 5);    // fourteen is what a man thinks of anybody in his own outfit
  return { up, work, him, n: up + work + him };
}
/** Why he has put his name up, in a few words. */
export const placeWhy = (w: World, x: Person, k: Person): string => agree(whyHe(w, x, k), x);
function whyHe(w: World, x: Person, k: Person): string {
  const v = placeWish(w, x, k), best = Math.max(v.up, v.work, v.him);
  const you = k.id === w.player.charId;
  if (best === v.him) return you ? 'he likes you' : `he thinks a lot of ${nm(k)}`;
  if (best === v.work) return k.rank === 'consigliere' ? 'he keeps his mouth shut and he can count' : 'it is the kind of work he likes';
  return smarting(w, x) ? 'he was passed over for a chair, and he wants something to show for it' : 'he wants to get on';
}
/** What he is worth to the man who chooses. */
export const placeScore = (w: World, x: Person, k: Person): number => skill(x, k.rank === 'consigliere' ? 'cunning' : 'nerve') * 3 + skill(x, 'discretion') + x.standing * 0.5 + loyalty(w, k.id, x.id) * 0.6 + (smarting(w, x) ? 8 : 0);
/** Everybody who has put his name up for a place with this man, best first. */
export const placeField = (w: World, o: Outfit, k: Person): Person[] => members(w, o).filter((x) => mayAsk(w, x) && placeWish(w, x, k).n >= 1)
  .map((x) => ({ x, n: placeScore(w, x, k) })).sort((a, b) => b.n - a.n || a.x.id - b.x.id).map((y) => y.x);
export const placeRoom = (w: World, o: Outfit, k: Person): number => pickedRoom(members(w, o).length) - crewMen(w, k.id).length;
/** Monthly, everywhere the player is not: each of the seconds with room takes the best man who has asked. */
export function pickedMonthly(c: Ctx) {
  const { w } = c, mine = w.player.auto ? undefined : me(w)?.outfitId;
  for (const o of Object.values(w.outfits)) {
    if (o.dissolved || o.id === mine) continue;
    for (const k of members(w, o)) {
      if ((k.rank !== 'underboss' && k.rank !== 'consigliere') || isInside(w, k) || placeRoom(w, o, k) < 1) continue;
      const x = placeField(w, o, k)[0];
      if (x) pickMan(w, x, k);
    }
  }
  // last, so that a man taken this month hands back what is over his limit this month
  for (const o of Object.values(w.outfits)) if (!o.dissolved) handBack(w, o);
}
function topUp(w: World, o: Outfit, k: Person, n: number) {
  const m = members(w, o);
  const free = m.filter((x) => mayAsk(w, x))
    .map((x) => ({ x, n: pickScore(w, x, k) + (smarting(w, x) ? 30 : 0) })).sort((a, b) => b.n - a.n || a.x.id - b.x.id).map((y) => y.x);
  for (const x of free.slice(0, n)) pickMan(w, x, k);
}

/** The player goes upstairs: the best of the men who were with him come along, and the rest go to whoever has the crew next. */
export function keepBest(w: World, o: Outfit, k: Person) {
  const m = members(w, o), room = pickedRoom(m.length);
  const mine = m.filter((x) => (x.rank === 'soldier' || x.rank === 'associate') && x.id !== k.id && (x.capo === k.id || x.pledge?.to === k.id)).sort((a, b) => pickScore(w, b, k) - pickScore(w, a, k) || a.id - b.id);
  let n = 0;
  mine.forEach((x) => { if (n < room && pickable(w, x)) { n++; pickMan(w, x, k); } else if (x.capo === k.id) x.capo = undefined; });
  // nobody goes upstairs quite alone: he is lent a couple to start with
  if (n < Math.min(2, room)) topUp(w, o, k, Math.min(2, room) - n);
}

function outfitOf(w: World): Outfit | undefined { const p = me(w); return p && p.outfitId !== null ? w.outfits[p.outfitId] : undefined; }

export function crewState(w: World, lead: number | undefined): CrewState | undefined {
  return lead === undefined ? undefined : outfitOf(w)?.crews?.[lead];
}
/** How tight the crew a man works in is, 0 to 100. Fifty when nobody is counting. */
export const tightOf = (w: World, p: Person): number => crewState(w, leadOf(p))?.tight ?? 50;
export const tightWord = (n: number): string => (n < 25 ? 'strangers' : n < 45 ? 'loose' : n < 65 ? 'a crew' : n < 82 ? 'tight' : 'brothers');
/** The player's own crew as the screens show it: the word, what it means, and the number. A crew nobody has counted stands at fifty. */
export function myCrewTight(w: World): { word: string; note: string; n: number } | undefined {
  const p = me(w);
  if (!p || leadOf(p) === undefined) return undefined;
  const n = tightOf(w, p), word = tightWord(n);
  return { word, note: TIGHT_NOTE[word], n: Math.round(n) };
}
export const TIGHT_NOTE: Record<string, string> = {
  strangers: 'They share a capo and not much else. They say no more often, keep money back, and talk when they are squeezed.',
  loose: 'They turn up when it suits them. Some of what they earn does not reach the table.',
  'a crew': 'They do the work and split the money. Nobody has asked more of them than that.',
  tight: 'They come when they are called and work better side by side. A man who is squeezed thinks of the others first.',
  brothers: 'They would go through a wall for one another. The police get nothing out of men like these.',
};

export function bump(w: World, lead: number | undefined, n: number) {
  const s = crewState(w, lead);
  if (s) s.tight = clamp(s.tight + n, 0, 100);
}

/** What a tight crew, or a loose one, does to the odds of work its men do together. */
export function crewOdds(w: World, men: Person[], cat = 'muscle'): { odds: number; note?: string } {
  if (men.length < 2) return { odds: 0 };
  const lead = leadOf(men[0]);
  const s = crewState(w, lead);
  if (!s || men.filter((x) => leadOf(x) === lead).length < 2) return { odds: 0 };
  const odds = clamp((s.tight - 50) / 50, -1, 1) * 0.04;
  const few = men.find((x) => isPicked(w, x)), over = few && P(w, few.capo)!.rank;
  if (over && PICKED_WORK[over].includes(cat)) return { odds: odds + 0.04, note: `${PICKED_NAME[over].one} on it` };
  return { odds, note: odds >= 0.012 ? 'the crew is tight' : odds <= -0.012 ? 'the crew is loose' : undefined };
}

// ---------------------------------------------------------------- what it is known for

const WORK_NAME: Record<string, string> = {
  heist: 'big scores', theft: 'things that go missing', hustle: 'cards and dice', fix: 'putting trouble right', muscle: 'strong-arm work', paper: 'paper', smuggling: 'loads that come in at night', politics: 'votes', family: 'errands for the table',
};
/** The kind of work the crew has a name for: most of what it has done lately, and enough of it. */
export function knownFor(w: World, lead: number | undefined): string | undefined {
  const k = crewState(w, lead)?.known;
  if (!k) return undefined;
  let sum = 0, best: string | undefined, bv = 0;
  for (const c in k) { sum += k[c]; if (k[c] > bv) { bv = k[c]; best = c; } }
  return bv >= 5 && bv / sum >= 0.45 ? best : undefined;
}
export const knownName = (cat: string): string => WORK_NAME[cat] ?? cat;
export function noteWork(w: World, leader: Person, cat: string, n = 1) {
  const s = crewState(w, leadOf(leader));
  if (s) (s.known ??= {})[cat] = (s.known[cat] ?? 0) + n;
}

// ---------------------------------------------------------------- the season's aim

const SEASON = 100;
const crewPlaces = (w: World, lead: number): Venue[] => w.venues.filter((v) => { const m = P(w, v.manager); return !!m && isAlive(m) && (m.id === lead || m.capo === lead) && v.owner === m.outfitId; });

/** What a capo could ask of his crew this season. */
export function aimChoices(w: World, lead: number): CrewAim[] {
  const places = crewPlaces(w, lead);
  const base = { got: 0, since: w.day, until: w.day + SEASON, mine: 0 };
  const month = places.reduce((n, v) => n + (v.earned ?? 0), 0);
  const out: CrewAim[] = [
    { ...base, kind: 'cash', goal: Math.max(900, Math.round((month * 3.6 + 600 * infl(w)) / 100) * 100) },
    { ...base, kind: 'work', goal: 2 + Math.floor(crewMen(w, lead).length / 8) },
  ];
  const hot = places.map((v) => v.hood).sort((a, b) => w.hoodState[b].heat - w.hoodState[a].heat)[0];
  if (hot !== undefined && w.hoodState[hot].heat > 30) out.push({ ...base, kind: 'cool', hood: hot, goal: Math.round(Math.max(18, w.hoodState[hot].heat * 0.6)) });
  const o = outfitOf(w);
  const open = (h: number, rivals: boolean) => w.venues.some((v) => v.hood === h && v.owner !== o?.id && (rivals || v.owner === undefined));
  const near = o?.turf.find((h) => open(h, false)) ?? o?.turf.find((h) => open(h, true));
  if (near !== undefined) out.push({ ...base, kind: 'take', hood: near, goal: 1 });
  return out;
}
const lowFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
export function aimLine(w: World, a: CrewAim): string {
  const hood = a.hood !== undefined ? w.hoods[a.hood]?.name ?? 'the neighbourhood' : '';
  switch (a.kind) {
    case 'cash': return `Bring in $${a.goal.toLocaleString()} between them`;
    case 'work': return `Pull off ${a.goal} jobs`;
    case 'cool': return `Get the police out of ${hood}`;
    case 'take': return `Take a place in ${hood}`;
  }
}
export function aimProgress(w: World, a: CrewAim): string {
  switch (a.kind) {
    case 'cash': return `$${Math.round(a.got).toLocaleString()} so far`;
    case 'work': return `${Math.floor(a.got)} so far`;
    case 'cool': { const h = w.hoodState[a.hood ?? 0]?.heat ?? 0; return h > a.goal * 1.6 ? 'a long way to go' : 'nearly there'; }
    case 'take': return 'not yet';
  }
}
export function setAim(w: World, lead: number, a: CrewAim) { const s = crewState(w, lead); if (s) s.aim = a; }

/** Something a man did that may count toward what his crew was asked for. */
export function towardAim(w: World, p: Person, kind: CrewAim['kind'], n: number, hood?: number) {
  const a = crewState(w, leadOf(p))?.aim;
  if (!a || a.kind !== kind || (kind === 'take' && a.hood !== hood)) return;
  a.got += n;
  if (p.id === w.player.charId) a.mine += n;
}
/** A man of the player who cooled a neighbourhood did what was asked, whatever the thermometer says at the end. */
export function helpedCool(w: World, p: Person, hood: number) {
  const a = crewState(w, leadOf(p))?.aim;
  if (a?.kind === 'cool' && a.hood === hood && p.id === w.player.charId) a.mine++;
}
/** A fix done in the neighbourhood the crew was asked to cool takes some of the heat off it, whoever of the crew did it. */
export function coolBy(w: World, p: Person, cat: string, hood: number) {
  const a = crewState(w, leadOf(p))?.aim;
  if (a?.kind !== 'cool' || a.hood !== hood || cat !== 'fix') return;
  const st = w.hoodState[hood];
  st.heat = Math.max(0, st.heat - Math.min(8, st.heat * 0.15 + 2));
  if (p.id === w.player.charId) a.mine++;
}
/** The sorts of work that serve the aim, so the capo hands out more of them. */
export function aimCats(w: World, lead: number | undefined): string[] {
  const a = crewState(w, lead)?.aim;
  return !a ? [] : a.kind === 'cool' ? ['fix'] : a.kind === 'take' ? ['muscle'] : a.kind === 'cash' ? ['hustle', 'smuggling', 'heist'] : [];
}

/** Its name at the head of a sentence, if it has one (crewnames.ts). */
const crewWord = (w: World, lead: number, or: string): string => Cap(outfitOf(w)?.crewNames?.[lead]?.name ?? or);

function settleAim(c: Ctx, lead: Person, s: CrewState) {
  const { w } = c;
  const a = s.aim!;
  const met = a.kind === 'cool' ? w.hoodState[a.hood ?? 0].heat <= a.goal : a.got >= a.goal;
  if (!met && w.day < a.until) return;
  s.aim = undefined;
  const tally = ((w.metrics.aims ??= {})[a.kind] ??= [0, 0]); tally[0]++; if (met) tally[1]++;
  const pl = me(w)!;
  const mineCrew = leadOf(pl) === lead.id;
  s.tight = clamp(s.tight + (met ? 8 : -3), 0, 100);
  if (!mineCrew) return;
  const low = lowFirst(aimLine(w, a));
  let text: string;
  if (lead.id === pl.id) {
    if (met) for (const x of crewMen(w, lead.id)) remember(w, x.id, pl.id, { kind: 'esteem', act: 'met_the_aim', w: 5 });
    text = met ? `${crewWord(w, lead.id, 'Your crew')} did what you asked of it this season: ${low}. They drank on it until the bartender put the chairs up.` : `The season's over, and the crew didn't do what you asked: ${low}. Nobody brought it up, and everybody was home by ten.`;
  } else {
    const helped = a.mine > 0;
    if (met && helped) { remember(w, lead.id, pl.id, { kind: 'esteem', act: 'met_the_aim', w: 10 }); pl.standing = Math.min(100, pl.standing + 2); }
    text = met ? `${nm(lead)} asked one thing of the crew this season: ${low}. It's done. ${helped ? `${He(lead)} knows how much of it was you.` : `${He(lead)} also knows who had nothing to do with it.`}`
      : `${nm(lead)} asked one thing of the crew this season: ${low}. It didn't happen. ${He(lead)} read the paper through the whole of dinner.`;
  }
  chron(w, { kind: 'notice', head: `The crew's aim, ${met ? 'done' : 'missed'}: ${low}`, text, people: [lead.id], houses: [w.player.houseId], weight: 1, public: false });
}

/** The crew was asked to take a place: a man of it who is not the player goes and has a word with the owner. */
function askForTake(c: Ctx, lead: Person, o: Outfit, a: CrewAim) {
  const { w, rng } = c;
  if (a.got >= a.goal || a.hood === undefined || !rng.chance(0.6)) return;
  const v = w.venues.filter((x) => x.hood === a.hood && x.owner !== o.id).sort((x, y) => (x.owner === undefined ? 0 : 1) - (y.owner === undefined ? 0 : 1) || x.id - y.id)[0];
  if (!v || w.ops.some((x) => !x.done && x.venue === v.id)) return;
  const away = outNow(w);
  const men = [lead, ...crewMen(w, lead.id)].filter((x) => x.id !== w.player.charId && isAlive(x) && !isInside(w, x) && !away.has(x.id) && (x.rank === 'capo' || x.rank === 'soldier'));
  const go = men.sort((x, y) => skill(y, 'presence') + skill(y, 'nerve') - skill(x, 'presence') - skill(x, 'nerve') || x.id - y.id)[0];
  // the capo has been asking round for a while, so the ground is half walked already
  const op = go ? startOp(c, o, v.owner === undefined ? 'shakedown' : 'takeover', go, { venue: v.id }) : undefined;
  if (op) op.progress = 55;
}

// ---------------------------------------------------------------- your own men

export const MAX_OWN = 5;
/** Rank for having men of your own: a made man has associates with him, and a capo keeps the ones he brought. */
export const canHold = (p: Person) => p.rank === 'soldier' || p.rank === 'capo';
export const isOwn = (w: World, x: Person): boolean => x.pledge?.to === w.player.charId;
export function ownMen(w: World): Person[] {
  const o = outfitOf(w);
  return o ? members(w, o).filter((x) => isOwn(w, x)) : [];
}
const ownAssociates = (w: World) => ownMen(w).filter((x) => x.rank === 'associate');

/** Whose man an associate is now: the soldier he is with, or the capo when he is with nobody. */
export function ownerOf(w: World, x: Person): Person | undefined {
  const s = P(w, x.sponsor) ?? P(w, x.capo);
  return s && isAlive(s) && s.outfitId === x.outfitId ? s : undefined;
}

/** Has the player room for another man of his own? */
export const roomForOwn = (w: World): boolean => { const pl = me(w); return !!pl && canHold(pl) && ownAssociates(w).length < MAX_OWN; };

/** Why this man cannot be yours, if he cannot. `asking`: his own capo can be asked for a man who is with nobody, though never robbed of one. */
export function whyNotOwn(w: World, x: Person, asking = false): string | undefined {
  const pl = me(w);
  if (!pl || !canHold(pl)) return 'Only a made man has men of his own.';
  if (x.rank !== 'associate' || x.outfitId !== pl.outfitId) return 'He is not an associate of the outfit.';
  if (isOwn(w, x)) return `${He(x)} is already with you.`;
  if (ownAssociates(w).length >= MAX_OWN) return `You have ${MAX_OWN} men of your own, which is as many as anybody can look after.`;
  const s = ownerOf(w, x);
  if (!s || s.id === pl.id) return undefined;
  if (x.father === s.id || x.mother === s.id) return `${He(x)} is with ${his(x)} own father. You don't come between those.`;
  if (pl.rank === 'soldier' && s.rank !== 'soldier' && !(asking && s.id === pl.capo)) return `${He(x)} answers to ${nm(s)}, who's above you. Those aren't yours to take.`;
  return undefined;
}

/** He is yours from today: he moves to your crew, and stands under your name in it. */
export function makeOwn(w: World, x: Person) {
  const pl = me(w)!;
  x.pledge = { to: pl.id, since: w.day, last: w.day };
  seat(w, x, pl);
}
function seat(w: World, x: Person, holder: Person) {
  x.capo = holder.rank === 'capo' ? holder.id : holder.capo ?? x.capo;
  x.sponsor = holder.rank === 'soldier' && x.rank === 'associate' ? holder.id : undefined;
}

/** Quarterly, and whenever the seats change: a man's own men go where he goes. Pledges to dead men, or by made ones, are over. */
export function keepMen(w: World, o: Outfit) {
  for (const x of members(w, o)) {
    if (x.rank === 'associate' && x.sponsor === w.player.charId && !x.pledge && w.people[x.sponsor]?.rank === 'soldier') x.pledge = { to: x.sponsor, since: w.day, last: w.day };
    if (!x.pledge) continue;
    const h = P(w, x.pledge.to);
    if (!h || !isAlive(h) || h.outfitId !== o.id || !canHold(h) || (x.rank !== 'associate' && !(x.rank === 'soldier' && h.rank === 'capo'))) { x.pledge = undefined; continue; }
    if (h.capo !== undefined || h.rank === 'capo') seat(w, x, h);
  }
}

/** A soldier has been given a crew: the associates who were with him come along, and so do the men who ran with the player. */
export function followNewCapo(w: World, o: Outfit, chosen: Person) {
  const guys = chosen.id === w.player.charId ? w.player.guys ?? [] : [];
  for (const x of members(w, o)) {
    if (x.id === chosen.id || (x.rank !== 'associate' && x.rank !== 'soldier')) continue;
    const with_ = x.rank === 'associate' && (x.sponsor === chosen.id || x.pledge?.to === chosen.id);
    if (!with_ && !guys.includes(x.id)) continue;
    if (chosen.id === w.player.charId) x.pledge ??= { to: chosen.id, since: w.day, last: w.day };
    x.capo = chosen.id;
    x.sponsor = undefined;
  }
}

/** He worked with you, or you sat with him: he has nothing to complain about for a while. */
export function sawHim(w: World, x: Person) { if (isOwn(w, x)) { x.pledge!.last = w.day; x.pledge!.warned = undefined; } }

/** Your piece of what a man of yours earns, and your own soldier's piece of what you do. */
export const PIECE = 0.1;
export function pieceTo(w: World, x: Person): Person | undefined {
  const pl = me(w);
  if (!pl) return undefined;
  if (x.id === pl.id) { const s = pl.rank === 'associate' ? P(w, pl.sponsor) : undefined; return s && isAlive(s) && s.outfitId === pl.outfitId ? s : undefined; }
  return isOwn(w, x) && x.rank === 'associate' && x.outfitId === pl.outfitId ? pl : undefined;
}

/** Two men want the same one. The capo they share settles it, or the boss when it is between crews: how far he leans to the player, and what he would call fair. */
export function leanOf(w: World, x: Person, old: Person): { judge: Person | undefined; n: number; price: number } {
  const pl = me(w)!;
  const o = outfitOf(w)!;
  const mine = leadOf(pl), theirs = leadOf(old);
  const judge = P(w, mine === theirs ? mine : o.boss) ?? P(w, o.boss);
  const price = Math.round((120 + x.standing * 12) * infl(w) / 10) * 10;
  if (!judge || judge.id === pl.id) return { judge, n: 99, price };
  return { judge, price, n: (loyalty(w, judge.id, pl.id) - loyalty(w, judge.id, old.id)) * 0.5 + (pl.standing - old.standing) / 3 + (loyalty(w, x.id, pl.id) - loyalty(w, x.id, old.id)) / 4 + skill(pl, 'presence') - 8 };
}
/** And how he rules, on the day. */
export function ruling(c: Ctx, x: Person, old: Person): { how: 'keep' | 'pay' | 'back'; judge: Person | undefined; price: number } {
  const { judge, n, price } = leanOf(c.w, x, old);
  if (!judge || n === 99) return { how: 'keep', judge, price };
  const s = n + c.rng.gauss() * 6;
  return { how: s > 9 ? 'keep' : s > -9 && me(c.w)!.wealth >= price ? 'pay' : 'back', judge, price };
}

// ---------------------------------------------------------------- a man who said he would come (talk/hire.ts)

/** He is the player's from today, whoever's he was: into his crew if he has one, under his name if he has not. */
export function joinYou(w: World, x: Person) {
  const pl = me(w)!, was = leadOf(x);
  if (pl.rank === 'capo') {
    const held = isOwn(w, x) || x.rank === 'soldier' || ownAssociates(w).length < MAX_OWN;
    x.capo = pl.id; x.sponsor = undefined;
    x.pledge = held ? { to: pl.id, since: w.day, last: w.day } : undefined;
  } else makeOwn(w, x);
  if (was !== undefined && was !== leadOf(x)) bump(w, was, -3);
  bumpGen(w);
}
/** Is he still with the player? */
export const withYou = (w: World, x: Person): boolean => { const pl = me(w); return !!pl && (leads(pl) ? x.capo === pl.id : isOwn(w, x)); };

/** What the man who has him now would want for the loss of him. A place he runs goes with him, and that is in the price. */
export function squarePrice(w: World, x: Person, old: Person): number {
  const pl = me(w)!;
  const place = w.venues.reduce((n, v) => n + (v.manager === x.id ? v.earned ?? 0 : 0), 0);
  const mood = clamp(1.1 - loyalty(w, old.id, pl.id) / 110 + hatred(w, old.id, pl.id) / 50, 0.6, 2.2) * (has(old, 'greedy') ? 1.25 : 1) * (x.houseId === old.houseId ? 1.5 : 1);
  return Math.max(20, Math.round(((90 + x.standing * 8) * (x.rank === 'soldier' ? 1.2 : 1) * infl(w) + Math.min(place, 250 * infl(w))) * mood / 10) * 10);
}
/** Too sore at the player to take his money for anything. */
export const wontDeal = (w: World, old: Person): boolean => hatred(w, old.id, me(w)!.id) >= 26;

/** The player took him and told nobody. The one who had him will count his men sooner or later (crew_even). */
export function tookHim(w: World, x: Person, old: Person) {
  (w.player.taken ??= []).push({ who: x.id, from: old.id, at: w.day });
}
function countedMen(c: Ctx, o: Outfit) {
  const { w, rng } = c;
  if (!w.player.taken?.length) return;
  const live = w.player.taken.filter((t) => { const x = P(w, t.who), k = P(w, t.from); return w.day - t.at < 240 && isAlive(x) && isAlive(k) && x.outfitId === o.id && k.outfitId === o.id && withYou(w, x); });
  const t = live.find((q) => w.day - q.at >= 25 && !isInside(w, w.people[q.from]));
  const now = t && rng.chance(0.6) ? t : undefined;
  w.player.taken = live.filter((q) => q !== now);
  if (now) crewHooks.raise?.(c, 'crew_even', { who: now.who, from: now.from });
}

/** He goes to this one from today, or back to him. */
export function sendTo(w: World, x: Person, to: Person) {
  x.pledge = undefined;
  if (to.rank === 'soldier') { x.sponsor = to.id; x.capo = to.capo; } else { x.sponsor = undefined; x.capo = to.id; }
  bumpGen(w);
}
/** He has had something for the man he lost: he is less sore about it. */
export function evenWith(w: World, old: Person) {
  const r = getRel(w, old.id, w.player.charId);
  if (!r) return;
  for (const m of r.mems) if (m.act === 'took_his_man') m.w *= 0.3;
  recompute(r);
}

/** Losing one: he goes to whoever has treated him better. */
export function loseMan(c: Ctx, x: Person): Person | undefined {
  const { w } = c;
  const o = outfitOf(w);
  x.pledge = undefined; x.sponsor = undefined;
  if (!o) return undefined;
  const to = members(w, o).filter((s) => s.rank === 'soldier' && s.id !== w.player.charId && s.capo !== undefined && !isInside(w, s)).sort((a, b) => loyalty(w, x.id, b.id) - loyalty(w, x.id, a.id))[0];
  if (to) { x.sponsor = to.id; x.capo = to.capo; }
  return to;
}

// ---------------------------------------------------------------- one of ours was wronged

export interface Wrong { victim: number; by: number; act: string }
/** The freshest thing done to a man of the crew by somebody who is not in the outfit. */
function freshWrong(w: World, men: Person[], days: number): Wrong | undefined {
  let best: Wrong | undefined, bw = 9;
  const rm = ensureIndex(w).rm;
  for (const x of men) {
    for (const r of rm.get(x.id)?.values() ?? []) {
      for (const m of r.mems) {
        if ((m.kind !== 'wound' && m.kind !== 'humiliation') || m.inherited || w.day - m.day > days || m.w <= bw || (m.victim !== undefined && m.victim !== x.id)) continue;
        const by = P(w, m.subject);
        if (!by || !isAlive(by) || by.outfitId === x.outfitId || by.houseId === x.houseId || by.houseId === w.player.houseId || isInside(w, by)) continue;
        best = { victim: x.id, by: by.id, act: m.act }; bw = m.w;
      }
    }
  }
  return best;
}

export type Answer = 'money' | 'table' | 'men' | 'nothing';
export const wrongPrice = (w: World, by: Person) => Math.max(40, Math.round(Math.min(500 * infl(w), by.wealth * 0.25) / 10) * 10);

/** The crew answers for one of its own. Whatever is done, he is less sore for it: standing up for a man settles things more often than it starts them. */
export function standUp(c: Ctx, wr: { victim: number; by: number }, by: Person, how: Answer): string {
  const { w, rng } = c;
  const v = w.people[wr.victim], t = w.people[wr.by];
  const lead = leadOf(v) ?? leadOf(by);
  const s = crewState(w, lead);
  if (s) s.wrongAt = w.day;
  if (!v || !t || !isAlive(v) || !isAlive(t)) return 'It settled itself before anybody could get to it.';
  const you = by.id === w.player.charId;
  const who = you ? 'You' : first(by);
  /** The player hears of it whoever answered for him, and not twice in the same words: a line is known by its place, as the names change. */
  const told = (key: string, ...all: string[]) => (w.player.auto ? all[0] : all[anew(c, `stood:${key}`, all.map((_, i) => i))]);
  const ease = (k: number) => { const r = getRel(w, v.id, t.id); if (r) { for (const m of r.mems) if (m.kind === 'wound' || m.kind === 'humiliation') m.w *= k; recompute(r); } };
  const grateful = (n: number) => { if (v.id !== by.id) remember(w, v.id, by.id, { kind: 'debt', act: 'answered_for', w: n }); };
  if (how === 'nothing') {
    bump(w, lead, -6);
    if (v.id !== by.id) remember(w, v.id, by.id, { kind: 'slight', act: 'left_to_it', w: 6 });
    return told('nothing',
      `${who} let it go. ${first(v)} sat at the end of the bar that week with ${his(v)} coat on, and the others looked at their cards.`,
      `Nothing was done. Somebody bought ${first(v)} a drink, and then somebody else did, and nobody told ${him(v)} what for.`,
      `“These things happen.” ${first(v)} said yes, they do, and went home early. Two of the others walked ${him(v)} to the corner, which they never do.`);
  }
  const pull = skill(by, 'presence') * 0.03 + tightOf(w, v) / 250 + (by.standing - t.standing) / 250;
  if (how === 'money') {
    const amt = wrongPrice(w, t);
    if (t.wealth >= amt && rng.chance(clamp(0.35 + pull, 0.2, 0.92))) {
      t.wealth -= amt; v.wealth += amt; ease(0.45); grateful(9); bump(w, lead, 4);
      return told('paid',
        `${first(t)} paid. $${amt.toLocaleString()}, in tens, in an envelope from the gas company. ${first(v)} counted it twice in front of everybody.`,
        `$${amt.toLocaleString()} came round on a Wednesday with ${first(t)}'s compliments. ${first(v)} has bought a coat with it, and wears it past ${first(t)}'s door.`,
        `${first(t)} argued about the number, and then about the day, and then paid $${amt.toLocaleString()}. ${first(v)} said that it had stopped hurting before ${he(v)} got to the end of the pile.`);
    }
    bump(w, lead, 1); grateful(4);
    return told('unpaid',
      `${who} asked ${nm(t)} for $${amt.toLocaleString()} and got a long story about a sick aunt. ${first(v)} heard that somebody asked, anyway.`,
      `${nm(t)} sent back a dollar, folded very small. ${first(v)} has it pinned up over the coffee pot. ${He(v)} says ${he(v)} is glad somebody asked.`);
  }
  if (how === 'table') {
    if (rng.chance(clamp(0.4 + pull, 0.25, 0.94))) {
      ease(0.35);
      const back = getRel(w, t.id, v.id);
      if (back) { for (const m of back.mems) if (m.kind === 'wound' || m.kind === 'humiliation' || m.kind === 'slight') m.w *= 0.6; recompute(back); }
      grateful(8); bump(w, lead, 4);
      return told('sat',
        `They sat down in a back room over a plate of cold cuts, ${first(v)} on one side and ${first(t)} on the other. ${first(t)} said ${he(t)} was sorry, to the salami mostly. It counted.`,
        `It took two hours and a pot of coffee. ${first(t)} said that ${he(t)} had been having a bad week. ${first(v)} said that ${he(v)} had too, since Tuesday. They shook on it.`,
        `${first(t)} came, and brought cake, and nobody touched the cake until ${he(t)} had said it. Then ${first(v)} cut it, and gave ${him(t)} the end piece.`);
    }
    bump(w, lead, 1); grateful(4);
    return told('alone',
      `${nm(t)} never came to the table. The cold cuts went home in wax paper with ${first(v)}, who at least got asked.`,
      `There were three chairs, and one of them stayed empty till closing. ${nm(t)} sent word that ${he(t)} had a cold. ${first(v)} said ${he(v)} would have liked to see it.`);
  }
  // men: a scuffle, and never more than that
  const crew = lead !== undefined ? crewMen(w, lead).filter((x) => x.id !== v.id && x.id !== w.player.charId && !isInside(w, x)) : [];
  const hand = crew.sort((a, b) => skill(b, 'nerve') - skill(a, 'nerve'))[0] ?? v;
  t.health = Math.max(5, t.health - rng.int(2, 8));
  remember(w, t.id, hand.id, { kind: 'wound', act: 'scuffled', w: 8 });
  ease(0.4); grateful(10); bump(w, lead, 6);
  return told('men',
    `${nm(hand)} found ${nm(t)} outside a barber's with the towel still round ${his(t)} neck. ${He(t)} lost a tooth and the argument. ${first(v)} has the towel.`,
    `${nm(hand)} waited in ${nm(t)}'s own hallway, behind the pram. It took less time than climbing the stairs. ${He(t)} has been telling people that it was the banister.`,
    `${nm(t)} was coming out of a diner with a toothpick in ${his(t)} mouth. ${nm(hand)} took the toothpick out first. ${first(v)} wanted to know every bit of it, and then wanted to hear it again.`);
}

function npcAnswer(c: Ctx, k: Person): Answer {
  const { rng } = c;
  if (has(k, 'hotblooded') || has(k, 'ruthless')) return rng.chance(0.4) ? 'men' : 'table';
  if (has(k, 'greedy')) return 'money';
  if (has(k, 'cautious') || has(k, 'coward')) return rng.chance(0.5) ? 'nothing' : 'table';
  return rng.chance(0.2) ? 'nothing' : rng.chance(0.5) ? 'table' : 'money';
}

// ---------------------------------------------------------------- the month

export function crewsMonthly(c: Ctx, month: number) {
  const { w, rng } = c;
  const o = outfitOf(w);
  const pl = me(w);
  if (!o || !pl || !isAlive(pl) || o.dissolved) return;
  const crews = (o.crews ??= {});
  const m = members(w, o);
  const heads = m.filter(leads);
  for (const k in crews) if (!heads.some((p) => p.id === Number(k))) delete crews[k];
  const mineLead = leadOf(pl);
  for (const k of heads) {
    const s = (crews[k.id] ??= { tight: 50 });
    const men = m.filter((x) => x.capo === k.id && (x.rank === 'soldier' || x.rank === 'associate'));
    if (s.known) for (const cat in s.known) { s.known[cat] *= 0.95; if (s.known[cat] < 0.2) delete s.known[cat]; }
    // where it settles, left alone: what the men think of the man they work for
    if (men.length) {
      const avg = men.reduce((n, x) => n + loyalty(w, x.id, k.id), 0) / men.length;
      const rest = clamp(38 + avg * 0.55, 12, 80);
      s.tight = clamp(s.tight + (rest - s.tight) * 0.06, 0, 100);
    }
    // two men in the same crew who cannot be in the same room
    for (const x of men) if (x.rivals?.some((id) => id > x.id && men.some((y) => y.id === id))) s.tight = Math.max(0, s.tight - 1);
    for (const x of m) if (x.capo === k.id && isInside(w, x)) s.tight = clamp(s.tight + (k.id === mineLead && (fundCovers(w, x) || onWeekly(w, x.id)) ? 0.5 : -0.4), 0, 100);
    if (s.aim?.kind === 'cash') { const got = crewPlaces(w, k.id).reduce((n, v) => n + (v.earned ?? 0), 0); s.aim.got += got; for (const v of w.venues) if (v.manager === pl.id && k.id === mineLead) s.aim.mine += v.earned ?? 0; }
    if (s.aim?.kind === 'cool' && k.id === mineLead && s.aim.hood !== undefined) {
      // the crew's places there run quiet, and the heat goes down by as much as they can manage
      const mine = crewPlaces(w, k.id).filter((v) => v.hood === s.aim!.hood);
      for (const v of mine) v.heat *= 0.7;
      const st = w.hoodState[s.aim.hood];
      st.heat = Math.max(0, st.heat - 2 - Math.min(3, mine.length) * 2);
    }
    if (s.aim?.kind === 'take' && k.id === mineLead) askForTake(c, k, o, s.aim);
    if (s.aim) settleAim(c, k, s);
  }
  keepMen(w, o);
  const s = mineLead !== undefined ? crews[mineLead] : undefined;
  if (s && !s.aim && month % 3 === 0) {
    const all = aimChoices(w, mineLead!);
    const cool = all.find((a) => a.kind === 'cool');
    const pick = cool && rng.chance(0.6) ? cool : rng.pick(all);
    if (mineLead === pl.id) { if (w.day - (w.player.marks?.aim ?? -999) > 170 && crewMen(w, pl.id).some((x) => x.id !== pl.id && !isInside(w, x))) { (w.player.marks ??= {}).aim = w.day; crewHooks.raise?.(c, 'crew_aim', { lead: pl.id }); } }
    else {
      s.aim = pick;
      const k = w.people[mineLead!];
      chron(w, { kind: 'notice', head: `The crew's aim: ${lowFirst(aimLine(w, pick))}`, text: `${nm(k)} had the crew in the back room on Sunday and said there was one thing ${he(k)} wanted by the end of the season. ${aimLine(w, pick)}.`, people: [k.id], houses: [w.player.houseId], weight: 1, public: false });
    }
  }
  if (isInside(w, pl)) return;
  // one of ours was wronged
  const own = ownMen(w);
  if (s && w.day - (s.wrongAt ?? -999) > 130) {
    const men = m.filter((x) => x.capo === mineLead && x.id !== pl.id);
    const lead = w.people[mineLead!];
    const wr = freshWrong(w, lead.id === pl.id ? men : [pl, ...men], 45);
    if (wr) {
      if (lead.id === pl.id || own.some((x) => x.id === wr.victim)) { s.wrongAt = w.day; crewHooks.raise?.(c, 'crew_wrong', { who: wr.victim, by: wr.by }); }
      else if (!isInside(w, lead)) {
        const v = w.people[wr.victim];
        const said = standUp(c, wr, lead, npcAnswer(c, lead));
        chron(w, { kind: 'notice', text: `${nm(w.people[wr.by])} had it coming from ${o.crewNames?.[lead.id]?.name ?? 'the crew'}, for what was done to ${v.id === pl.id ? 'you' : nm(v)}. ${said}`, people: [v.id, wr.by, lead.id], houses: [w.player.houseId], weight: 1, public: false });
      }
    }
  }
  countedMen(c, o);
  // your own men: their trouble is yours, and a man nobody looks after looks around
  for (const x of own) {
    const held = isInside(w, x);
    if (held && !x.pledge!.held) {
      x.pledge!.held = true;
      if (fundCovers(w, x) || onWeekly(w, x.id)) { remember(w, x.id, pl.id, { kind: 'debt', act: 'looked_after_inside', w: 8 }); chron(w, { kind: 'notice', text: `${nm(x)}, who's with you, has been locked up. There was a lawyer in the corridor before ${he(x)} had ${his(x)} belt off, because you pay for that sort of thing.`, people: [x.id], houses: [w.player.houseId], weight: 1, public: false }); }
      else if (x.held !== w.day) crewHooks.raise?.(c, 'man_inside', { who: x.id });   // he knows things: knows.ts has already sent word
    } else if (!held) x.pledge!.held = undefined;
  }
  const last = w.player.cool?.['own:drift'] ?? 0;
  if (last <= w.day) {
    const adrift = own.filter((x) => x.rank === 'associate' && !isInside(w, x) && w.day - x.pledge!.last > 240 && x.father !== pl.id && x.houseId !== pl.houseId && loyalty(w, x.id, pl.id) < 22 && !onWeekly(w, x.id))[0];
    if (adrift) { (w.player.cool ??= {})['own:drift'] = w.day + 90; adrift.pledge!.warned = w.day; crewHooks.raise?.(c, 'man_drifting', { who: adrift.id }); }
  }
  // and the other way about: somebody else's man who would sooner be yours
  if (canHold(pl) && ownAssociates(w).length < MAX_OWN && (w.player.cool?.['own:asks'] ?? 0) <= w.day) {
    const cand = m.filter((x) => x.rank === 'associate' && !isInside(w, x) && (w.player.set?.[x.id] ?? 0) >= 2 && !whyNotOwn(w, x, true)).filter((x) => { const s2 = ownerOf(w, x); const l = loyalty(w, x.id, pl.id); return l >= 22 && (!s2 || l >= loyalty(w, x.id, s2.id) + 10) && !siblings(w, x).some((b) => b.id === s2?.id) && hatred(w, x.id, pl.id) < 10; })
      .sort((a, b) => loyalty(w, b.id, pl.id) - loyalty(w, a.id, pl.id))[0];
    if (cand && rng.chance(0.4)) { (w.player.cool ??= {})['own:asks'] = w.day + 150; crewHooks.raise?.(c, 'man_asks', { who: cand.id }); }
  }
}
export const yearsWith = (w: World, x: Person) => Math.floor((w.day - (x.pledge?.since ?? w.day)) / YEAR);
