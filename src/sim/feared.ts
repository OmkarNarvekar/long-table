// What a man's place is worth in fear. A capo has men on your street, an underboss says who is sent, and a consigliere has the
// boss's ear, so crossing one of them is never only between two people. This file keeps each holder's name (how frightened
// the street is, `word`) apart from his nature (what he will really do, `temper`), and runs the reckonings: a warning, a price,
// then what comes of it. The letters, the player's own powers and the boss's choice of men are in fearedletters.ts.
//
// Nothing here writes a wound or a humiliation. Those drive plots across the whole city (mind.ts); fear is written as dread.
import { infl } from './kit';
import { crewMen, PICKED_NAME } from './crews';
import { yearOf } from './calendar';
import { members } from './outfits';
import { moveSentiment } from './street';
import { startScheme, activeScheme } from './schemes';
import { He, he, his, nm } from './text';
import type { Outfit, Person, Reckoning, SeatName, World } from './types';
import { age, chron, ensureIndex, getRel, has, hatred, isAlive, isInside, isLawman, loyalty, P, recompute, remember, skill, type Ctx } from './world';

const SEATS = new Set(['capo', 'underboss', 'consigliere']);
export const holdsPlace = (p: Person | undefined): p is Person => !!p && p.outfitId !== null && SEATS.has(p.rank);
export type Temper = SeatName['temper'];

const START: Record<Temper, number> = { terror: 74, steady: 46, easy: 18 };
/** What the street believes, which is the name and not the man. */
export const believed = (word: number): Temper => (word >= 62 ? 'terror' : word >= 32 ? 'steady' : 'easy');

const HARD: Record<string, number> = { cruel: 6, vindictive: 5, hardened: 4, raisedinside: 3, kinslayer: 3, paranoid: 2, veteran: 2, proud: 1,
  merciful: -6, forgiving: -6, trusting: -4, addict: -4, humble: -3, drinker: -3, slow: -3, generous: -2, sickly: -2, familyman: -1 };
/** How hard a man he is to cross, for the place he holds: nerve makes a capo, presence an underboss, cunning a consigliere. */
function hardness(w: World, p: Person): number {
  let n = skill(p, p.rank === 'capo' ? 'nerve' : p.rank === 'underboss' ? 'presence' : 'cunning') * 1.2 + Math.min(8, p.kills * 2) + p.rep.menace / 10 - Math.max(0, age(w, p) - 58) * 0.4;
  for (const t of p.traits) n += HARD[t] ?? 0;
  if (has(p, p.rank === 'capo' ? 'hotblooded' : 'patient')) n += 3;
  return n;
}

/** Everybody who holds a place gets a nature, by thirds of the city: the worst third are terrors, the mildest take their cut. */
function sortOut(c: Ctx, yearly: boolean) {
  const { w, rng } = c;
  const all: { p: Person; n: number }[] = [];
  let fresh = false;
  for (const id of ensureIndex(w).full) {
    const p = w.people[id];
    if (!isAlive(p) || !holdsPlace(p)) continue;
    if (!p.seat) fresh = true;
    all.push({ p, n: hardness(w, p) });
  }
  if (!fresh && !yearly) return;
  all.sort((a, b) => b.n - a.n || a.p.id - b.p.id);
  all.forEach(({ p }, i) => {
    const temper: Temper = i < all.length / 3 ? 'terror' : i < all.length * 2 / 3 ? 'steady' : 'easy';
    if (p.seat) { if (yearly) p.seat.temper = temper; return; }
    // one name in five is wrong: a hollow man everybody crosses the street for, or a sleepy one nobody has tried
    const said: Temper = p.id !== w.player.charId && rng.chance(0.2) ? rng.pick((['terror', 'steady', 'easy'] as Temper[]).filter((t) => t !== temper)) : temper;
    p.seat = { temper, word: p.id === w.player.charId ? 35 : START[said] + rng.int(-8, 8), did: [] };
  });
}

export function moveWord(p: Person, n: number) { if (p.seat) p.seat.word = Math.max(0, Math.min(100, p.seat.word + n)); }
/** What his place adds to the fear of him, 0 to 30. */
export const placeFear = (p: Person): number => (p.seat && holdsPlace(p) ? p.seat.word * 0.3 : 0);
/** A top man of another outfit has the whole of it behind him, and people know that before they lift a hand. In what mind.ts weighs. */
const BEHIND: Record<string, number> = { capo: 4, consigliere: 8, underboss: 9 };
export const behindHim = (p: Person, by: Person): number => (p.outfitId !== null && p.outfitId !== by.outfitId ? BEHIND[p.rank] ?? 0 : 0);
/** What it adds to one outfit's grievance with another when a top man is killed, over and above what any man is worth. */
export const TOP_BLOOD: Record<string, number> = { capo: 20, consigliere: 45, underboss: 50 };

/** Shut out by a consigliere's word: the work stops coming. */
export const frozenOut = (w: World, p: Person): boolean => (p.frozen ?? 0) > w.day;
export const isSpared = (w: World, p: Person, by: Person): boolean => !!p.spared && p.spared.until > w.day && p.spared.outfit === by.outfitId;

/** The player's own feelings, and his men's toward him, carry the fear that goes with a place. */
function wear(w: World, holder: number, subject: Person) {
  const r = getRel(w, holder, subject.id);
  if (!r) return;
  const n = Math.round(placeFear(subject));
  if (n === (r.place ?? 0)) return;
  r.base.fear += n - (r.place ?? 0);
  r.place = n || undefined;
  recompute(r);
}

// ---------------------------------------------------------------- crossing one of them

const HOSTILE = new Set(['wound', 'humiliation', 'slight', 'betrayal']);
/** Bad luck, and rulings by people entitled to make them, are not somebody crossing him. */
const NOT_A_CROSSING = /^(passed_over|lost_war|ruled_|denied_|lost_the_seat|squeezed)/;
const BAR: Record<Temper, number> = { terror: 7, steady: 14, easy: 26 };

const warring = (w: World, a: number, b: number) => w.wars.some((x) => !x.ended && (x.a === a && x.b === b || x.a === b && x.b === a));
const COUNT: Record<string, number> = { capo: 1, consigliere: 2, underboss: 3, boss: 4 };
/** Can he call this person to account at all? Not his boss, not his betters at home, not his blood. */
function mayCall(w: World, p: Person, t: Person | undefined): t is Person {
  if (!isAlive(t) || t.id === p.id || t.houseId === p.houseId || age(w, t) < 18 || isInside(w, t) || isLawman(w, t) || p.friends?.includes(t.id)) return false;
  if (t.outfitId === p.outfitId) return (COUNT[t.rank] ?? 0) <= (COUNT[p.rank] ?? 0) && t.rank !== 'boss';
  return t.outfitId === null || !warring(w, p.outfitId!, t.outfitId);
}

/** What somebody has done to him this past month, if it is more than he will put up with. */
export function crossing(w: World, p: Person): { t: Person; n: number } | undefined {
  const rels = ensureIndex(w).rm.get(p.id);
  if (!rels) return undefined;
  let best: { t: Person; n: number } | undefined;
  for (const [b, r] of rels) {
    if (w.day - r.contact > 31) continue;
    let n = 0;
    for (const m of r.mems) if (w.day - m.day <= 31 && !m.inherited && HOSTILE.has(m.kind) && !NOT_A_CROSSING.test(m.act)) n += m.kind === 'slight' ? m.w * 0.6 : m.w;
    // an outsider gets less rope than one of his own
    if (b !== p.id && w.people[b]?.outfitId !== p.outfitId) n *= 1.3;
    if (n < BAR[p.seat!.temper] || (best && best.n >= n)) continue;
    const t = P(w, b);
    if (mayCall(w, p, t)) best = { t, n };
  }
  return best;
}

/** His own family answers for a top man who has been killed: whoever is left at the table takes it up (from ops.ts). */
export function answerFor(c: Ctx, dead: Person, killer: Person) {
  const { w } = c;
  if (!COUNT[dead.rank] || dead.outfitId === null || dead.outfitId === killer.outfitId || !isAlive(killer)) return;
  if (killer.outfitId !== null && warring(w, dead.outfitId, killer.outfitId)) return;    // in a war it is only the war
  const by = members(w, w.outfits[dead.outfitId]).filter((q) => q.id !== dead.id && holdsPlace(q) && q.seat && q.id !== w.player.charId && !isInside(w, q))
    .sort((a, b) => COUNT[b.rank] - COUNT[a.rank] || b.seat!.word - a.seat!.word || a.id - b.id)[0];
  if (!by) return;
  const old = reckoningWith(w, by.id, killer.id);
  if (old) { old.end = w.day; old.how = 'nothing'; }
  (w.reckonings ??= []).push({ id: w.nextId++, by: by.id, who: killer.id, n: 70, day: w.day, stage: 'last', due: w.day + 20, dead: dead.id });
}

export const reckonHooks: { step?: (c: Ctx, r: Reckoning) => void } = {};
export const reckoningWith = (w: World, by: number, who: number): Reckoning | undefined => (w.reckonings ?? []).find((r) => !r.end && r.by === by && r.who === who);

export function closeReckoning(w: World, r: Reckoning, how: NonNullable<Reckoning['how']>) {
  r.end = w.day; r.how = how;
  if (how === 'struck' || how === 'blood') return;
  // it is settled, so he stops carrying most of it
  const rel = getRel(w, r.by, r.who);
  if (rel) { for (const m of rel.mems) if (HOSTILE.has(m.kind) && m.day >= r.day - 40) m.w *= 0.4; recompute(rel); }
}
function noted(w: World, by: Person, t: Person, what: string) {
  const did = by.seat!.did;
  did.push({ who: t.id, day: w.day, what });
  if (did.length > 3) did.shift();
}

/** The reckoning itself. A capo sends men to the door, an underboss takes away what he can take, a consigliere says a word.
 *  Returns what happened, told to the player when it is his. */
export function strikeBack(c: Ctx, by: Person, t: Person): string {
  const { w, rng } = c;
  const you = t.id === w.player.charId;
  const ts = you ? 'your' : his(t);
  const place = w.venues.find((v) => v.manager === t.id && !((v.closedUntil ?? 0) > w.day));
  const home = t.outfitId !== null && t.outfitId === by.outfitId;
  let line: string, what: string;
  const men = by.rank !== 'capo' && crewMen(w, by.id).length ? PICKED_NAME[by.rank].all : undefined;
  if (by.rank === 'consigliere') {
    t.frozen = w.day + 150;
    t.standing = Math.max(0, t.standing - 8);
    const boss = t.outfitId !== null ? P(w, w.outfits[t.outfitId]?.boss) : undefined;
    if (isAlive(boss) && boss.id !== t.id) remember(w, boss.id, t.id, { kind: 'slight', act: 'quiet_word', w: 8 });
    line = `Nobody has said a thing to ${you ? 'you' : him(t)}. Two men who had work for ${you ? 'you' : him(t)} have given it to somebody else, and the barber was full on a Tuesday. ${nm(by)} had lunch with three people last week.`;
    what = `${nm(t)} was frozen out for five months.`;
  } else if (by.rank === 'underboss' && home && place) {
    const to = members(w, w.outfits[by.outfitId!]).filter((q) => q.id !== t.id && q.id !== w.player.charId && (q.rank === 'soldier' || q.rank === 'associate') && !isInside(w, q)).sort((a, b) => loyalty(w, b.id, by.id) - loyalty(w, a.id, by.id) || a.id - b.id)[0];
    if (to) place.manager = to.id; else place.closedUntil = w.day + 45;
    line = to ? `A man came to ${place.name} at noon with a new set of keys. ${nm(to)} runs it now. ${nm(by)} decided it, and nobody was asked.` : `${place.name} is shut, and ${nm(by)} has the keys.`;
    what = `${nm(t)} lost ${place.name}.`;
  } else if (place) {
    place.closedUntil = w.day + 45;
    const lost = Math.min(Math.max(0, t.wealth), Math.round(250 * infl(w) / 10) * 10);
    t.wealth -= lost;
    line = `${men ? `${men.charAt(0).toUpperCase() + men.slice(1)} went into ${place.name} at closing, in no hurry, with` : `Four men went into ${place.name} at closing with`} pick handles and did the bar, the mirror and the icebox. One of them paid for a beer first. It'll be shut six weeks${lost ? `, and the glazier wants $${lost.toLocaleString('en-US')}` : ''}. They said ${nm(by)} sends regards.`;
    what = `${nm(t)} had ${place.name} broken up.`;
  } else {
    t.health = Math.max(20, t.health - rng.int(12, 22));
    line = `Two men were waiting by ${ts} door with their sleeves rolled. It took under a minute. They picked ${you ? 'your' : `${nm(t)}'s`} hat up afterwards and put it on the railing. They were ${men ? `two of ${men}, and ${men} answer to ${nm(by)}` : `${nm(by)}'s`}.`;
    what = `${nm(t)} was beaten at ${his(t)} own door.`;
  }
  t.standing = Math.max(0, t.standing - 4);
  remember(w, t.id, by.id, { kind: 'dread', act: 'made_example', w: 16 });
  // the men around him saw it
  if (t.outfitId !== null) for (const q of members(w, w.outfits[t.outfitId]).filter((q) => q.id !== t.id && q.id !== by.id && q.capo !== undefined && q.capo === t.capo).slice(0, 4)) remember(w, q.id, by.id, { kind: 'dread', act: 'saw_example', w: 7, victim: t.id });
  // somebody from outside: it is between the two outfits now as well, and his own boss hears about it
  if (!home && t.outfitId !== null) {
    const o = w.outfits[by.outfitId!], b = P(w, w.outfits[t.outfitId]?.boss);
    (o.grudges ??= {})[t.outfitId] = (o.grudges[t.outfitId] ?? 0) + 6;
    if (isAlive(b) && b.id !== t.id) remember(w, b.id, t.id, { kind: 'slight', act: 'brought_trouble', w: by.rank === 'capo' ? 7 : 12 });
  }
  moveSentiment(w, t.hood, by.outfitId, -1, 2);
  moveWord(by, 9);
  noted(w, by, t, what);
  if (!you) chron(w, { kind: 'example', text: `${nm(t)} crossed ${nm(by)}. ${line}`, people: [by.id, t.id], houses: [by.houseId, t.houseId], weight: 2, public: by.outfitId === P(w, w.player.charId)?.outfitId });
  return line;
}
const him = (p: Person) => (p.sex === 'm' ? 'him' : 'her');

/** Two people who are not the player: he pays, or he learns. */
function settleOthers(c: Ctx, r: Reckoning, by: Person, t: Person) {
  const { w, rng } = c;
  if (by.seat!.temper === 'easy' && !r.dead) { moveWord(by, -5); closeReckoning(w, r, 'nothing'); return; }
  const yields = 0.45 + by.seat!.word / 200 - skill(t, 'nerve') * 0.02 - (has(t, 'proud') ? 0.15 : 0) + (t.rank === 'none' ? 0.2 : 0);
  if (rng.chance(yields)) {
    const n = Math.max(0, Math.round(Math.min(t.wealth * 0.2, 400 * infl(w))));
    t.wealth -= n; by.wealth += n;
    moveWord(by, 2); noted(w, by, t, `${nm(t)} came with an envelope and an apology.`);
    closeReckoning(w, r, 'paid');
    return;
  }
  if (!activeScheme(w, by.id) && (r.dead ? rng.chance(0.3) : by.seat!.temper === 'terror' && r.n >= 25 && t.rank !== 'boss' && rng.chance(0.04))) {
    startScheme(c, 'murder', by, t, 'he crossed the wrong man');
    closeReckoning(w, r, 'blood');
    return;
  }
  strikeBack(c, by, t);
  closeReckoning(w, r, 'struck');
}

/** How well a man handles what he is given, 0 to 20: the underboss on nerve and presence, the consigliere on cunning and presence. */
export const handling = (p: Person): number => (skill(p, p.rank === 'consigliere' ? 'cunning' : 'nerve') + skill(p, 'presence')) / 2;
/** The chance that the man answering for the boss gets it wrong. */
export const misjudges = (w: World, who: Person, boss: Person): number => Math.max(0.02, Math.min(0.4, 0.34 - (handling(who) - 5) * 0.032 - loyalty(w, who.id, boss.id) * 0.001));
export const secondOf = (w: World, o: Outfit, seat: 'underboss' | 'consigliere'): Person | undefined => members(w, o).find((p) => p.rank === seat && !isInside(w, p));
/** What a consigliere is worth at a sit-down, in the terms the table weighs. */
export const counsel = (w: World, o: Outfit): number => { const k = secondOf(w, o, 'consigliere'); return k ? (handling(k) - 6) * 0.5 : -1; };

export function fearedMonthly(c: Ctx, month: number) {
  const { w, rng } = c;
  sortOut(c, month === 0);
  const pl = P(w, w.player.charId);
  const list = (w.reckonings ??= []);
  for (const r of list) {
    if (r.end || r.due > w.day) continue;
    const by = P(w, r.by), t = P(w, r.who);
    if (!isAlive(by) || !isAlive(t) || !holdsPlace(by) || !by.seat) { r.end = w.day; r.how = 'nothing'; continue; }
    if (isInside(w, by) || isInside(w, t)) continue;       // it keeps until he is out
    if (t.id === w.player.charId && !w.player.auto) reckonHooks.step?.(c, r);
    else settleOthers(c, r, by, t);
  }
  w.reckonings = list.filter((r) => !r.end || w.day - r.end < 400);
  const busy = new Set<number>(), done = new Set<string>();
  let mine = -999;
  for (const r of w.reckonings) {
    if (!r.end) { busy.add(r.by); busy.add(-1 - r.who); }
    else done.add(`${r.by}:${r.who}`);
    if (r.who === pl?.id) mine = Math.max(mine, r.end ?? w.day);
  }
  for (const id of ensureIndex(w).full) {
    const p = w.people[id];
    if (!isAlive(p) || !p.seat || !holdsPlace(p) || p.id === w.player.charId) continue;
    // a name drifts back toward the man
    p.seat.word += (START[p.seat.temper] - p.seat.word) * 0.008;
    if (busy.has(id) || isInside(w, p)) continue;
    const x = crossing(w, p);
    if (!x || busy.has(-1 - x.t.id) || done.has(`${id}:${x.t.id}`)) continue;
    const you = x.t.id === pl?.id && !w.player.auto;
    if (you && w.day - mine < 120) continue;
    // an old man with no name to keep up lets most things go by
    if (p.seat.temper === 'easy' && !(you && believed(p.seat.word) !== 'easy') && rng.chance(0.6)) { moveWord(p, -3); continue; }
    w.reckonings.push({ id: w.nextId++, by: id, who: x.t.id, n: Math.round(x.n), day: w.day, stage: x.n >= 45 && x.t.outfitId !== p.outfitId ? 'last' : 'warning', due: you ? w.day : w.day + 30 });
    busy.add(id); busy.add(-1 - x.t.id);
  }
  // an ambitious second is the price of a frightening one
  if (month === 0) for (const id of ensureIndex(w).full) {
    const p = w.people[id];
    if (!isAlive(p) || p.rank !== 'underboss' || p.seat?.temper !== 'terror' || p.ambition.kind === 'chair' || p.id === pl?.id) continue;
    const boss = P(w, w.outfits[p.outfitId!]?.boss);
    if (boss && loyalty(w, p.id, boss.id) < 35 && rng.chance(boss.id === pl?.id ? 0.3 : 0.05)) p.ambition = { kind: 'chair', since: w.day };
  }
  if (!pl || !isAlive(pl)) return;
  for (const [b] of ensureIndex(w).rm.get(pl.id) ?? []) { const q = P(w, b); if (q?.seat) wear(w, pl.id, q); }
  if (pl.seat && pl.outfitId !== null) for (const q of members(w, w.outfits[pl.outfitId])) wear(w, q.id, pl);
}

// ---------------------------------------------------------------- what the page says

const NAME: Record<string, Record<Temper, string>> = {
  capo: {
    terror: 'The shops on {his} streets pay early, and nobody parks in {his} spot. {He} has men, and {he} sends them.',
    steady: 'A working capo. Do right by {him} and you will not hear from {him}. Do wrong and you will hear from {him} once.',
    easy: 'Comes in at noon for {his} envelope and {his} soup. People say {he} has not raised a hand to anybody in years.',
  },
  underboss: {
    terror: 'When {he} sends for a man, the man kisses his wife before he goes. Nobody is told what it is about.',
    steady: 'Says who goes and who stays at home. {He} is fair about it, mostly, and {he} does not say it twice.',
    easy: 'Has the title and the good chair. People go round {him} to get things done, and {he} lets them.',
  },
  consigliere: {
    terror: 'Never raises {his} voice. {He} knows who you owe and what you did, and after {he} has lunch with somebody the telephone stops ringing.',
    steady: 'The boss listens to {him}, and {he} is careful what {he} says. You would want {him} to think well of you.',
    easy: 'Gives advice nobody asked for and falls asleep at christenings. The boss keeps {him} for old times.',
  },
};
const fill = (t: string, p: Person) => t.replace(/\{He\}/g, He(p)).replace(/\{he\}/g, he(p)).replace(/\{him\}/g, him(p)).replace(/\{his\}/g, his(p));

export interface SeatView { behind?: string; said: string; word: number; truth?: string; last: string; you?: string; frozen?: boolean }
export function seatView(w: World, p: Person, level: number): SeatView | undefined {
  if (!p.seat || !holdsPlace(p)) return undefined;
  const me = p.id === w.player.charId, said = believed(p.seat.word), d = p.seat.did[p.seat.did.length - 1];
  const r = reckoningWith(w, p.id, w.player.charId);
  const truth = me || level < 3 || said === p.seat.temper ? undefined
    : p.seat.temper === 'easy' ? `You know better. ${He(p)} would not do much about it.` : p.seat.temper === 'terror' ? `You know better. ${He(p)} is far worse than people think.` : `You know better. ${He(p)} is an ordinary capable man, and the talk is wrong.`;
  const pl = P(w, w.player.charId), o = w.outfits[p.outfitId!];
  const behind = me || !pl || pl.outfitId === p.outfitId || !o ? undefined
    : p.rank === 'capo' ? `Lay a hand on ${him(p)} and ${his(p)} crew comes for it, with ${o.name} behind them.` : `Lay a hand on ${him(p)} and all of ${o.name} comes for it. Men have been killed for less than hitting ${p.rank === 'underboss' ? 'an underboss' : 'a consigliere'}.`;
  return {
    behind, said: me ? (said === 'terror' ? 'People stop talking when you come in.' : said === 'steady' ? 'People take you at your word, so far.' : 'You have the title. Nobody is afraid of it yet.') : fill(NAME[p.rank][said], p),
    word: Math.round(p.seat.word), truth,
    last: d ? `The last one to cross ${me ? 'you' : him(p)}, in ${yearOf(d.day)}: ${d.what}` : me ? 'Nobody has crossed you and paid for it.' : `Nobody can name a man who crossed ${him(p)} and paid for it.`,
    you: r ? (r.stage === 'warning' ? `${He(p)} is not happy with you.` : r.stage === 'price' ? `${He(p)} has asked you for something, and is waiting.` : r.stage === 'last' ? `${He(p)} has stopped asking.` : `${He(p)} has run out of patience with you.`) : hatred(w, p.id, w.player.charId) >= 22 && !me ? `${He(p)} has something against you.` : undefined,
  };
}
