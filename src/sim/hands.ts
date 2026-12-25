// Whose word it was. A serious order comes down through somebody, and each man on the way can name only the one who spoke to him:
// the soldier names his capo, the capo names whoever told him. A capo speaks to his own men himself unless he keeps a right hand,
// a soldier like any other whom his orders go through. He names one, changes him or does without in a moment, on nobody's say but
// his own, and looks at it again every month. A careful man picks one who will not talk; a cruel or two-faced one picks a man
// nobody would miss. What the law does with all this is chain.ts.
import type { Job, Person, World } from './types';
import { liveOutfits } from './family';
import { members } from './outfits';
import { tightOf } from './crews';
import { closeKin, feel, has, hatred, isAlive, isInside, loyalty, P, remember, skill, type Ctx } from './world';
import { first, him, nm } from './text';

const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));
/** An order worth less than this to a detective leaves no trail: it is a day's work. */
export const SERIOUS = 5;
const TOP = new Set(['boss', 'underboss', 'consigliere']);
export const gives = (p: Person) => p.outfitId !== null && (TOP.has(p.rank) || p.rank === 'capo');

/** Could this man carry that one's word? A capo's comes from his own soldiers; the men above use the men just under them. */
export function couldCarry(w: World, by: Person, p: Person | undefined): p is Person {
  if (!p || !isAlive(p) || p.id === by.id || p.outfitId === null || p.outfitId !== by.outfitId || isInside(w, p) || by.rivals?.includes(p.id)) return false;
  if (by.rank === 'capo') return p.rank === 'soldier' && p.capo === by.id;
  if (by.rank === 'boss') return p.rank === 'underboss' || p.rank === 'consigliere' || p.rank === 'capo';
  return TOP.has(by.rank) && (p.rank === 'capo' || p.rank === 'soldier');
}
export function handOf(w: World, by: Person | undefined): Person | undefined {
  const p = by && P(w, by.hand?.who);
  return by && p && couldCarry(w, by, p) ? p : undefined;
}
/** Who an order from one man reaches another through, nearest the man who does it first, and the man who gave it last. */
export function relay(w: World, by: Person, doer: Person): number[] {
  if (by.id === doer.id) return [];
  const up: number[] = [];
  const add = (p: Person | undefined) => { if (p && isAlive(p) && p.id !== doer.id && p.id !== by.id && !isInside(w, p) && !up.includes(p.id)) up.push(p.id); };
  // a boss doesn't telephone a soldier: he tells the soldier's capo, who has ways of his own
  const cap = TOP.has(by.rank) && doer.capo !== undefined && doer.capo !== by.id ? P(w, doer.capo) : undefined;
  if (cap && cap.outfitId === by.outfitId) { add(handOf(w, cap)); add(cap); }
  add(handOf(w, by));
  return [...up, by.id];
}
/** Whose word a job was done on, all the way up as far as anybody told anybody. */
export function wordBehind(w: World, job: Job, leader: Person): number[] {
  const by = P(w, job.by), sent = by && isAlive(by) && by.id !== leader.id ? by : undefined;
  const giver = job.source === 'capo' || job.source === 'boss' ? P(w, job.giver) : undefined;
  const up = sent ? relay(w, sent, leader) : [], last = sent ?? leader;
  if (giver && isAlive(giver) && giver.id !== last.id && giver.id !== leader.id && giver.outfitId === last.outfitId && !up.includes(giver.id)) for (const id of relay(w, giver, last)) if (id !== leader.id && !up.includes(id)) up.push(id);
  return up;
}

// ---------------------------------------------------------------- passing it on

/** The chance one man gets it wrong on the way down. */
export const muddle = (p: Person) => clamp(0.07 - (skill(p, 'cunning') - 7) * 0.01 + (has(p, 'slow') ? 0.05 : 0) + (has(p, 'drinker') ? 0.03 : 0) - (has(p, 'sharp') ? 0.03 : 0), 0.01, 0.14);
/** The chance an order arrives as something else, over everybody it goes through. */
export const muddleOf = (w: World, via: number[]) => 1 - via.slice(0, -1).reduce((n, id) => n * (1 - muddle(w.people[id])), 1);
export function whoMuddled(c: Ctx, via: number[]): number | undefined { return via.slice(0, -1).find((id) => c.rng.chance(muddle(c.w.people[id]))); }
/** What went wrong with it. */
export function muddleLine(c: Ctx, m: Person, leader: Person): string {
  return c.rng.pick([
    `${nm(m)} had passed it on as Wednesday. It was Thursday. ${first(leader)} went on the Wednesday, and there was a wedding party in the street.`,
    `${nm(m)} had told ${him(leader)} the green door. There were two green doors. A dentist on the second floor has seen ${first(leader)}'s face.`,
    `The word was to go easy. It reached ${first(leader)}, by way of ${nm(m)}, as go hard, and a man who wanted a talking to is drinking his dinner through a straw.`,
    `${nm(m)} forgot the part about the watchman's brother. The watchman's brother is on nights now, and he has a whistle.`,
  ]);
}
/** A little of his name for carrying a serious word, once a month at the most. */
export function thank(w: World, via: number[]) {
  for (let i = 0; i < via.length - 1; i++) {
    const p = P(w, via[i]);
    if (!p || P(w, via[i + 1])?.hand?.who !== p.id || w.day - (p.passed ?? -99) < 28) continue;
    p.passed = w.day; p.standing = Math.min(100, p.standing + 1);
  }
}

// ---------------------------------------------------------------- who he picks

/** What kind of right hand a man like this keeps, if he keeps one at all. */
export function handStyle(p: Person): 'trust' | 'patsy' | 'none' {
  if (has(p, 'cruel') || has(p, 'twofaced')) return 'patsy';
  if (has(p, 'proud') || has(p, 'hotblooded') || has(p, 'fearless') || has(p, 'lonewolf')) return 'none';
  return 'trust';
}
/** How badly he wants somebody between himself and the work: the law, a jumpy nature, and how much of it he orders. */
export function needOfHand(w: World, p: Person): number {
  let n = (p.heat ?? 0) / 2;
  if (p.outfitId !== null) {
    n += (w.outfits[p.outfitId]?.heat ?? 0) / 5;
    for (const inv of w.cases ?? []) if (inv.outfit === p.outfitId && inv.phase !== 'closed' && inv.knownBy.includes(p.outfitId)) n += inv.targets.includes(p.id) ? 14 : 5;
  }
  n += (skill(p, 'cunning') - 8) * 1.5;
  if (has(p, 'paranoid')) n += 12;
  if (has(p, 'coward')) n += 10;
  if (has(p, 'patient')) n += 5;
  if (has(p, 'trusting')) n -= 4;
  if (TOP.has(p.rank)) n += 12;
  return n - (handStyle(p) === 'none' ? 18 : 0);
}
/** How safe his mouth looks to the man choosing. He goes by what a man shows, so two faces fool him. */
export function trustScore(w: World, by: Person, p: Person): number {
  return loyalty(w, p.id, by.id) * 0.7 - hatred(w, p.id, by.id) + skill(p, 'discretion') * 2 + skill(p, 'cunning') + (tightOf(w, p) - 50) * 0.1
    + (has(p, 'oldschool') ? 10 : 0) + (has(p, 'standup') ? 14 : 0) - (has(p, 'drinker') ? 8 : 0) - (has(p, 'addict') ? 14 : 0) - (has(p, 'greedy') ? 6 : 0) + (p.houseId === by.houseId ? 12 : 0) + (by.friends?.includes(p.id) ? 12 : 0);
}
/** How little would be said if he were gone: few people, small name, nobody at home. */
export function nobodyScore(w: World, by: Person, p: Person): number {
  const kin = closeKin(w, p).filter(isAlive), men = kin.filter((k) => k.sex === 'm' && k.outfitId !== null).length;
  return 40 - p.standing * 0.7 - kin.length * 3 - men * 14 - (p.friends?.length ?? 0) * 7 - Math.max(0, skill(p, 'cunning') - 7) * 2 + (has(p, 'trusting') ? 8 : 0) + (has(p, 'slow') ? 6 : 0)
    - (p.houseId === by.houseId ? 80 : 0) - (by.friends?.includes(p.id) ? 40 : 0) - Math.max(0, feel(w, by.id, p.id).affection) * 0.3;
}
export const looksTo = (w: World, by: Person, p: Person, why: 'trust' | 'patsy') => (why === 'patsy' ? nobodyScore(w, by, p) : trustScore(w, by, p));

export function nameHand(w: World, by: Person, p: Person, why: 'trust' | 'patsy' = 'trust') { by.hand = { who: p.id, since: w.day, why }; w.metrics.handsNamed = (w.metrics.handsNamed ?? 0) + 1; }
export function dropHand(w: World, by: Person) { if (by.hand) w.metrics.handsDropped = (w.metrics.handsDropped ?? 0) + 1; by.hand = undefined; }

export const handHooks: { offer?: (c: Ctx, by: Person, why: 'trust' | 'patsy') => void; lost?: (c: Ctx, who: Person) => void } = {};

/** Every man who gives orders looks at it for a minute: does he want one, and is this still the one. No vote, no talk, and it holds from today. */
export function handsMonthly(c: Ctx) {
  const { w } = c, pl = w.people[w.player.charId];
  for (const o of liveOutfits(w)) {
    const men = members(w, o);
    for (const by of men) if (gives(by) && isAlive(by)) consider(c, men, by);
  }
  // the player chooses for himself, and only hears when the man he had is gone
  // a capo's hand who has been made capo himself can no longer carry his word: the player is told, and chooses when he likes
  const was = pl?.hand && P(w, pl.hand.who);
  if (pl && was && !handOf(w, pl) && pl.rank === 'capo' && isAlive(was) && was.rank === 'capo' && was.outfitId === pl.outfitId) { dropHand(w, pl); if (!w.player.auto) handHooks.lost?.(c, was); return; }
  if (pl?.hand && !handOf(w, pl) && !(isInside(w, P(w, pl.hand.who)) && isAlive(P(w, pl.hand.who)))) dropHand(w, pl);
}
function consider(c: Ctx, men: Person[], by: Person) {
  const { w, rng } = c;
  if (by.id === w.player.charId && !w.player.auto || isInside(w, by)) return;
  const now = handOf(w, by), need = needOfHand(w, by);
  if (by.hand && !now) dropHand(w, by);
  const style = handStyle(by) === 'patsy' ? 'patsy' : 'trust';
  if (now) {
    // it has gone quiet, or he has thought again about the man
    if (need < 2 && rng.chance(0.2)) return dropHand(w, by);
    const soured = by.hand!.why === 'trust' ? trustScore(w, by, now) < 8 || hatred(w, by.id, now.id) > 25 : now.standing > 55;
    if (!soured || !rng.chance(0.5)) return;
    dropHand(w, by);
  }
  if (need < 9) return;
  const pick = men.filter((p) => couldCarry(w, by, p)).map((p) => ({ p, n: looksTo(w, by, p, style) + rng.gauss() * 4 })).sort((a, b) => b.n - a.n)[0];
  if (!pick || pick.n < (style === 'patsy' ? 8 : 22)) return;
  if (pick.p.id === w.player.charId && !w.player.auto) { if ((w.player.cool?.hand ?? 0) <= w.day) { (w.player.cool ??= {}).hand = w.day + 540; handHooks.offer?.(c, by, style); } return; }
  // the last one came to a bad end, and everybody can count
  if ((by.handsLost ?? 0) > 0 && rng.chance(Math.min(0.75, 0.25 * by.handsLost!)) && loyalty(w, pick.p.id, by.id) < 40) { remember(w, by.id, pick.p.id, { kind: 'slight', act: 'refused_carry', w: 5 }); return; }
  nameHand(w, by, pick.p, style);
}
