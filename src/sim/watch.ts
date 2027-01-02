// The watch: what the player's outfit hears of other outfits' operations, how soon it hears, and what it can do about them.
// How much you know follows how well you hold the ground: at dominion you hear of a job while it is being planned, at control
// while it is under way (and you can miss some), at a foothold you hear after the fact and sometimes only as a rumour, and with
// nothing there only the big things reach you, as news. Friends, your own men and a paid officer on the street add to your ears.
// Where you hold dominion or control you can get in the way of an operation you know of in time: break it up, spoil it, tip off
// the police, or take a cut and look away. When it is a place of your own they are after, you need hold nothing but the place, and there
// are more answers, which go by skill (stand.ts). Rivals do the same to the jobs of yours that run on their ground.
import type { OpIntel, OpKind, Operation, Outfit, Person, WatchState, World } from './types';
import { chron, isAlive, isInside, P, remember, skill, type Ctx } from './world';
import { members } from './outfits';
import { addHeat, claimVenue, controlLevel, hoodShares, moveSentiment, venuesOf } from './street';
import { atWar, OP_SPEED, opLabel, startOp } from './ops';
import { outfitStrength } from './family';
import { seesDouble, standAct, standAnswers, standPlace, WARNED_OF } from './stand';
import { first, nm } from './text';
import { raise } from './events';
import { scuffle } from './threads/rivalry';
import { ARCS, live, openThread } from './threads/kit';

/** The kinds of operation the watch follows and a player can get in the way of. */
export const INTERFERABLE: ReadonlySet<OpKind> = new Set<OpKind>(['takeover', 'shakedown', 'hit', 'hijack', 'bombing']);
export type Grade = 'dominion' | 'medium' | 'foothold' | 'thin' | 'none';
export const GRADE_WORD: Record<Grade, string> = { dominion: 'dominion', medium: 'control', foothold: 'a foothold', thin: 'a presence', none: 'nothing' };
/** Favours a month: more would make a chore of it. */
export const MONTHLY_LIMIT = 2;
/** How far into an operation you can still get at it: wider at dominion. */
export const WINDOW: Record<string, number> = { dominion: 92, medium: 62 };

export type Key = 'break' | 'spoil' | 'tip' | 'cut';
export const KEYS: Key[] = ['break', 'spoil', 'tip', 'cut'];

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const me = (w: World) => w.people[w.player.charId];
const mineOf = (w: World): number | undefined => me(w)?.outfitId ?? undefined;
const monthNo = (w: World) => Math.floor(w.day / 30.44);

export function watchOf(w: World): WatchState { return (w.watch ??= { seen: {}, feed: [] }); }

/** Whoever wants to be told when the watch first hears of a live operation aimed at the player's own outfit (see sim/warned.ts). Set from outside, so the watch names no letter. */
export const watchHooks: { heard?: (c: Ctx, op: Operation, it: OpIntel) => void; /** Another outfit has got at one of his outfit's own. True: he has been told, and can do something about it. */ met?: (c: Ctx, op: Operation, them: Outfit, kin: boolean) => boolean } = {};

/** Where an operation happens: the venue it is about, the man it is after, or the leader's own streets. */
export function opHood(w: World, op: Operation): number | undefined {
  if (op.venue !== undefined) { const v = w.venues.find((x) => x.id === op.venue); if (v) return v.hood; }
  const t = P(w, op.target);
  if (t && op.kind === 'hit') return t.hood;
  return P(w, op.leader)?.hood;
}

/** Does the operation go after the player's own outfit: its venues or its men? */
export function againstYou(w: World, op: Operation): boolean {
  const mine = mineOf(w);
  if (mine === undefined) return false;
  const v = op.venue !== undefined ? w.venues.find((x) => x.id === op.venue) : undefined;
  if (v && v.owner === mine) return true;
  const t = P(w, op.target);
  return !!t && (t.outfitId === mine || t.houseId === w.player.houseId);
}

// ---------------------------------------------------------------- what the player can hear

export interface Ears { share: number; grade: Grade; score: number; why: string[] }

/** Friends and men of the player's own who live in each neighbourhood, and paid officers who walk it. Built once per use. */
interface Eyes { friends: Map<number, number>; men: Map<number, number>; cops: Map<number, number>; cityCop: number }
export function eyesOf(w: World): Eyes {
  const mine = mineOf(w);
  const pl = me(w);
  const friends = new Map<number, number>(), men = new Map<number, number>(), cops = new Map<number, number>();
  const bump = (m: Map<number, number>, k: number) => m.set(k, (m.get(k) ?? 0) + 1);
  if (pl) {
    for (const id of pl.friends ?? []) { const f = w.people[id]; if (f && isAlive(f)) bump(friends, f.hood); }
    for (const [id, n] of Object.entries(w.player.set ?? {})) { if (n < 2) continue; const f = w.people[Number(id)]; if (f && isAlive(f) && !(pl.friends ?? []).includes(f.id)) bump(friends, f.hood); }
  }
  if (mine !== undefined) {
    const o = w.outfits[mine];
    if (o) for (const p of members(w, o)) if (p.id !== w.player.charId) bump(men, p.hood);
  }
  let cityCop = 0;
  if (mine !== undefined) {
    for (const s of w.seats ?? []) {
      if (s.inst !== 'police' || !s.holder || !(s.payroll[mine] > 0)) continue;
      if (s.hoods.length === 0) cityCop = 1; else for (const h of s.hoods) cops.set(h, 1);
    }
  }
  return { friends, men, cops, cityCop };
}

/** How well the player's outfit holds a neighbourhood, and how good its ears are there. */
export function earsIn(w: World, hood: number, eyes: Eyes = eyesOf(w), shares: Map<number, number> = hoodShares(w, hood)): Ears {
  const mine = mineOf(w);
  const share = mine !== undefined ? shares.get(mine) ?? 0 : 0;
  const lvl = controlLevel(share);
  const grade: Grade = lvl === 'dominion' ? 'dominion' : lvl === 'control' ? 'medium' : lvl === 'foothold' ? 'foothold' : lvl === 'presence' ? 'thin' : 'none';
  let score = Math.min(1, share * 1.15);
  const why: string[] = [];
  const f = Math.min(3, eyes.friends.get(hood) ?? 0);
  if (f) { score += f * 0.08; why.push(f === 1 ? 'a friend lives here' : 'friends live here'); }
  const m = Math.min(3, eyes.men.get(hood) ?? 0);
  if (m) { score += m * 0.05; why.push('your own men live here'); }
  if (eyes.cops.get(hood)) { score += 0.12; why.push('an officer on your payroll walks it'); }
  else if (eyes.cityCop) { score += 0.05; why.push('the precinct is in your pocket'); }
  return { share, grade, score: Math.min(1.25, score), why };
}

const pLearn = (score: number) => Math.min(0.95, 0.95 * Math.pow(Math.max(0, score), 1.3));
/** Months before an operation lands, as near as anyone could say. */
export const monthsLeft = (op: Operation) => Math.max(1, Math.ceil((100 - op.progress) / (OP_SPEED[op.kind] + 9)));

const nameOf = (w: World, id: number | undefined) => (id !== undefined ? w.outfits[id]?.name : undefined);

function placeOf(w: World, it: OpIntel): string {
  const v = it.venue !== undefined ? w.venues.find((x) => x.id === it.venue) : undefined;
  return v ? `${v.name} on ${v.street}` : `the streets of ${w.hoods[it.hood]?.name ?? 'the city'}`;
}

/** What the player is told about an operation, in the voice of the thing he actually knows. */
export function intelLine(w: World, it: OpIntel, op?: Operation): string {
  const who = nameOf(w, it.culprit);
  const hood = w.hoods[it.hood]?.name ?? 'the city';
  const place = placeOf(w, it);
  const t = op ? P(w, op.target) : undefined;
  const mine = op && againstYou(w, op);
  const what = (k: OpKind) => k === 'takeover' ? `to take ${place}` : k === 'shakedown' ? `to lean on ${place}` : k === 'bombing' ? `to blow up ${place}` : k === 'hijack' ? `a hijacking out of ${hood}` : t && it.stage === 'planned' ? `to kill ${nm(t)}` : `a killing in ${hood}`;
  const extra = op?.stand?.doubled && op.stand.seen ? ` They are sending ${op.stand.doubled === 1 ? 'one more man' : 'two more men'} than they were.` : '';
  if (it.stage === 'planned') return `${cap(who ?? 'somebody')} means ${what(it.kind)}${mine ? ' (against you)' : ''}.${op ? ` About ${monthsLeft(op) === 1 ? 'a month' : `${monthsLeft(op)} months`} away.` : ''}${extra}`;
  if (it.stage === 'underway') return `${cap(who ?? 'somebody')} is moving ${what(it.kind).replace(/^to /, 'to ')}${mine ? ' (against you)' : ''}. It could come at any time.${extra}`;
  if (it.stage === 'rumour') return `Talk in ${hood}: someone is making a move${it.kind === 'hit' ? ' on a man' : it.venue !== undefined ? ` on ${place}` : ''}. ${who ? `They say it is ${who}, though nobody will swear to it.` : 'Nobody will say who.'}`;
  if (it.stage === 'news') return `${cap(hood)} is talking of ${it.kind === 'bombing' ? 'a bombing' : 'a killing'}. ${who ? `The word is ${who}.` : 'Nobody is saying whose work it was.'}`;
  // after the fact
  const done = it.result === 'done';
  const head = who ? cap(who) : 'Somebody';
  if (it.kind === 'takeover') return done ? `${head} took ${place}.` : `${head} went for ${place} and came away without it.`;
  if (it.kind === 'shakedown') return done ? `${head} put the arm on ${place}.` : `${head} tried to lean on ${place} and was sent off.`;
  if (it.kind === 'hijack') return done ? `A truck left ${hood} and did not arrive. The word is ${who ?? 'nobody you could name'}.` : `${head}'s truck job in ${hood} came to nothing.`;
  if (it.kind === 'bombing') return `${cap(place)} came apart one night. ${who ? `${head}'s work, they say.` : 'Nobody will say whose.'}`;
  return done ? `A man was killed in ${hood}. ${who ? `${head}'s work, they say.` : 'Nobody will say whose.'}` : `Someone was shot at in ${hood} and walked away.`;
}

function pushFeed(w: World, e: WatchState['feed'][number]) {
  const S = watchOf(w);
  S.feed.push(e);
  if (S.feed.length > 80) S.feed.splice(0, S.feed.length - 80);
}

/** They have answered what he did by sending more men, and he is good enough to have seen it: the map says so, and a letter does. */
function tellDoubled(c: Ctx, op: Operation, it: OpIntel) {
  const { w } = c, v = standPlace(w, op);
  if (!v || w.player.auto || !op.stand?.doubled || op.stand.seen || !seesDouble(w, op)) return;
  op.stand.seen = true;
  const line = `${cap(w.outfits[op.outfit].name)} knows that you're ready at ${v.name}, and is sending ${op.stand.doubled === 1 ? 'one more man' : 'two more men'}.`;
  pushFeed(w, { day: w.day, hood: v.hood, kind: op.kind, text: line, sure: true, op: op.id });
  watchHooks.heard?.(c, op, it);
  // the Corner has told him about this one already and won't write again, and some moves are not his to have a letter about
  if (!w.pending.some((d) => d.kind === 'move_heard' && d.ctx.op === op.id)) raise(c, 'notice', { title: 'They are sending more', text: `${line} You could send more of your own. It can be seen to from the map.` });
}

function believed(c: Ctx, op: Operation, sure: boolean, mine: number): number | undefined {
  if (sure) return op.outfit;
  const { w, rng } = c;
  const r = rng.next();
  if (r < 0.62) return op.outfit;
  if (r < 0.8) return undefined;
  const others = Object.values(w.outfits).filter((o) => !o.dissolved && o.id !== op.outfit && o.id !== mine);
  return others.length ? rng.pick(others).id : undefined;
}

/** Monthly, after the operations have moved: who hears of what. And the rivals get their turn at the player's jobs. */
export function watchMonthly(c: Ctx) {
  const { w, rng } = c;
  for (const hs of w.hoodState) if (hs.blood) hs.blood = hs.blood < 0.3 ? 0 : hs.blood * 0.7;
  const mine = mineOf(w);
  if (mine === undefined || !w.ops.length) return;
  const S = watchOf(w);
  for (const k of Object.keys(S.seen)) if (w.day - S.seen[Number(k)].learned > 540) delete S.seen[Number(k)];
  const eyes = eyesOf(w);
  const cache = new Map<number, Ears>();
  const ears = (h: number) => { let e = cache.get(h); if (!e) { e = earsIn(w, h, eyes); cache.set(h, e); } return e; };
  for (const op of w.ops) {
    if (!INTERFERABLE.has(op.kind)) continue;
    if (op.outfit === mine) { rivalsGetAt(c, op, ears); continue; }
    if (op.done && op.noted) continue;
    if (!op.done && S.seen[op.id]) { if (op.stand) tellDoubled(c, op, S.seen[op.id]); continue; }
    if (op.done && w.day - op.started > 420) { op.noted = true; continue; }
    const hood = opHood(w, op);
    if (hood === undefined) continue;
    const e = ears(hood);
    const against = againstYou(w, op);
    const score = e.score + (against ? 0.3 : 0);
    const v = op.venue;
    if (!op.done) {
      if (!rng.chance(pLearn(score))) continue;
      const sure = score >= 0.5;
      const stage: OpIntel['stage'] = score >= 0.75 && op.progress < 40 ? 'planned' : sure ? 'underway' : 'rumour';
      const it: OpIntel = { op: op.id, hood, kind: op.kind, learned: w.day, stage, culprit: believed(c, op, sure, mine), certain: sure, venue: v, against };
      S.seen[op.id] = it;
      pushFeed(w, { day: w.day, hood, kind: op.kind, text: intelLine(w, it, op), sure, op: op.id });
      if (against) watchHooks.heard?.(c, op, it);
    } else {
      op.noted = true;
      const big = op.kind === 'bombing' || (op.kind === 'hit' && op.result === 'done');
      const after = rng.chance(Math.min(0.95, 0.1 + score * 0.85));
      if (!after && !(big && rng.chance(0.9))) continue;
      const sure = score >= 0.5 && after;
      const seen = S.seen[op.id];
      const stage: OpIntel['stage'] = after ? (sure ? 'after' : 'rumour') : 'news';
      if (seen) { seen.stage = stage === 'rumour' ? seen.stage : 'after'; seen.result = op.result; if (op.result === 'done' || op.result === 'failed') pushFeed(w, { day: w.day, hood, kind: op.kind, text: intelLine(w, { ...seen, stage: 'after', result: op.result }, op), sure: seen.certain, op: op.id }); continue; }
      const it: OpIntel = { op: op.id, hood, kind: op.kind, learned: w.day, stage, culprit: believed(c, op, sure, mine), certain: sure, venue: v, against, result: op.result };
      S.seen[op.id] = it;
      pushFeed(w, { day: w.day, hood, kind: op.kind, text: intelLine(w, it, op), sure, op: op.id });
    }
  }
}

/** The rivals' side of it: an outfit that holds the ground where one of the player's jobs is running may spoil it. */
function rivalsGetAt(c: Ctx, op: Operation, ears: (h: number) => Ears) {
  const { w, rng } = c;
  if (op.done || op.spoiled || op.progress < 15 || op.tried?.includes('met')) return;   // `met`: they had their look at it, and he got round them
  const hood = opHood(w, op);
  if (hood === undefined) return;
  const mine = op.outfit;
  const shares = hoodShares(w, hood);
  let best: Outfit | undefined, bs = 0;
  for (const [id, s] of shares) {
    if (id === mine || s < 0.5) continue;
    const o = w.outfits[id];
    if (!o || o.dissolved) continue;
    const bad = (o.grudges?.[mine] ?? 0) + (w.outfits[mine]?.grudges?.[id] ?? 0) + (atWar(w, id, mine) ? 40 : 0);
    const sc = s * (0.4 + bad / 80);
    if (sc > bs) { best = o; bs = sc; }
  }
  if (!best || !rng.chance(Math.min(0.2, 0.025 + bs * 0.12))) return;
  op.spoiled = true;
  (best.grudges ??= {})[mine] = (best.grudges[mine] ?? 0) + 6;
  const leader = P(w, op.leader);
  const e = ears(hood);
  pushFeed(w, { day: w.day, hood, kind: 'spoiled', text: `${cap(best.name)} got at the ${opLabel(op.kind).replace(/^an? /, '')} in ${w.hoods[hood].name}. They hold the streets there and they knew.`, sure: true, op: op.id });
  if (watchHooks.met?.(c, op, best, !!op.player || shouldTell(w, op))) return;   // what he ordered himself is his business, whoever leads it
  if (leader && leader.outfitId === mine && (op.player || e.grade === 'dominion' || e.grade === 'medium' || shouldTell(w, op))) {
    raise(c, 'notice', { title: 'Someone got there first', text: `${nm(leader)}'s ${opLabel(op.kind).replace(/^an? /, '')} in ${w.hoods[hood].name} has gone wrong before it started. ${cap(best.name)} holds those streets and was waiting. It will not come off the way it was meant to.` });
  }
}
const shouldTell = (w: World, op: Operation) => P(w, op.leader)?.houseId === w.player.houseId || P(w, op.leader)?.id === w.player.charId;

// ---------------------------------------------------------------- what the player can do about it

export interface FavourOption { key: string; label: string; blurb: string; odds: 'good' | 'fair' | 'long'; men: number; ok: boolean; why?: string; tip?: string; price?: number; sure?: boolean }
export interface FavourView { op: number; left: number; window: number; options: FavourOption[]; reason?: string; own?: boolean }

const bestMen = (w: World, hood: number, n: number): Person[] => {
  const mine = mineOf(w);
  const o = mine !== undefined ? w.outfits[mine] : undefined;
  if (!o) return [];
  return members(w, o)
    .filter((p) => p.id !== w.player.charId && !isInside(w, p) && !((p.tiedUntil ?? 0) > w.day) && p.tier === 'full')
    .sort((a, b) => Number(b.hood === hood) - Number(a.hood === hood) || skill(b, 'nerve') - skill(a, 'nerve'))
    .slice(0, n);
};
const NEED: Record<Key, number> = { break: 2, spoil: 1, tip: 0, cut: 0 };

function odds(w: World, op: Operation, key: Key, men: Person[], grade: Grade): number {
  const mine = mineOf(w);
  const o = mine !== undefined ? w.outfits[mine] : undefined;
  const them = w.outfits[op.outfit];
  const leader = P(w, op.leader);
  const dom = grade === 'dominion';
  if (!o || !them || !leader) return 0;
  if (key === 'break') {
    const m = men.reduce((s, p) => s + skill(p, 'nerve'), 0) + (dom ? 6 : 3) + outfitStrength(w, o) / 14;
    const t = skill(leader, 'nerve') + op.team.reduce((s, id) => s + (w.people[id] ? skill(w.people[id], 'nerve') : 4), 0) + outfitStrength(w, them) / 14;
    return Math.max(0.12, Math.min(0.88, 0.5 + (m - t) / 32 + (dom ? 0.05 : 0)));
  }
  if (key === 'spoil') {
    const m = men.length ? Math.max(...men.map((p) => skill(p, 'cunning'))) : 6;
    return Math.max(0.15, Math.min(0.9, 0.55 + (m - skill(leader, 'cunning')) / 30 + (dom ? 0.1 : 0)));
  }
  if (key === 'tip') return dom ? 0.72 : 0.58;
  return 0.9;
}
/** What decides each of the old four, for the hover helper. */
const TIP: Record<Key, string> = {
  break: 'The nerve of your two best free men and the size of your outfit, against their nerve and the size of theirs.',
  spoil: 'The cunning of the man you send, against the cunning of the man who leads it.',
  tip: 'The police decide it, and they listen better where you hold dominion. Your own cunning keeps your name out of it.',
  cut: 'They nearly always pay. It costs you a little respect on the street.',
};
/** On his own place no favour is counted, but he gets one rolled answer a month for each operation. What needs no roll, and asking who it is, are free. */
const MOVED = 'You have made your move this month. See what comes of it.';
const ONE_A_MONTH = ' You get one try of this kind a month.';
const oddsWord = (p: number): FavourOption['odds'] => (p >= 0.62 ? 'good' : p >= 0.4 ? 'fair' : 'long');

/** Can the player get in the way of this operation now? Everything the buttons and the command both check. */
function gate(w: World, opId: number): { ok: false; why: string } | { ok: true; op: Operation; it: OpIntel; grade: Grade; hood: number; own: boolean } {
  const mine = mineOf(w);
  const S = watchOf(w);
  const op = w.ops.find((x) => x.id === opId);
  const it = S.seen[opId];
  if (mine === undefined) return { ok: false, why: 'You have no outfit behind you.' };
  if (!op || !it) return { ok: false, why: 'You know nothing of that.' };
  if (op.done) return { ok: false, why: 'It is over.' };
  if (op.outfit === mine) return { ok: false, why: 'It is one of yours.' };
  const own = !!standPlace(w, op);   // his own door: he needs no hold on the streets around it to stand in it
  if (it.stage !== 'planned' && it.stage !== 'underway' && !(own && it.stage === 'rumour')) return { ok: false, why: 'You have only rumours. Nobody will move on a rumour.' };
  const e = earsIn(w, it.hood);
  if (!own && e.grade !== 'dominion' && e.grade !== 'medium') return { ok: false, why: 'You do not hold these streets, so you cannot lift a hand in them.' };
  if (op.progress >= (own ? WINDOW.dominion : WINDOW[e.grade])) return { ok: false, why: 'Too late. It is as good as done.' };
  return { ok: true, op, it, grade: e.grade, hood: it.hood, own };
}

const usedThisMonth = (w: World) => { const u = watchOf(w).used; return u && u.m === monthNo(w) ? u.n : 0; };

/** What the dossier of an operation offers the player, with the odds in words. */
export function favourView(w: World, opId: number): FavourView | undefined {
  const g = gate(w, opId);
  const op = w.ops.find((x) => x.id === opId);
  if (!op) return undefined;
  if (!g.ok) return { op: opId, left: 0, window: 0, options: [], reason: g.why };
  const left = Math.max(0, MONTHLY_LIMIT - usedThisMonth(w));
  const pool = bestMen(w, g.hood, 2);
  const them = P(w, op.leader);
  const tried = (key: string) => g.own && !!op.tried?.includes(key);
  const moved = g.own && op.rolled === monthNo(w);
  const mk = (key: Key, label: string, blurb: string, canCut = true): FavourOption => {
    const need = NEED[key];
    const men = pool.slice(0, need);
    let ok = g.own || left > 0, why: string | undefined = ok ? undefined : 'You have done what you can this month.';
    if (ok && tried(key)) { ok = false; why = 'You have tried that.'; }
    if (ok && moved && key !== 'cut') { ok = false; why = MOVED; }
    if (ok && men.length < need) { ok = false; why = 'You have not the men free.'; }
    if (ok && !canCut) { ok = false; why = key === 'cut' && againstYou(w, op) ? 'It is aimed at your own people. You cannot sell that.' : 'Nobody sells a killing.'; }
    const p = odds(w, op, key, men, g.grade);
    return { key, label, blurb, odds: oddsWord(p), men: need, ok, why, tip: TIP[key] + (g.own && key === 'break' ? WARNED_OF : '') + (g.own && key !== 'cut' ? ONE_A_MONTH : '') };
  };
  const stand: FavourOption[] = g.own ? standAnswers(w, op, g.it).map((a) => {
    const rolled = a.p !== undefined && a.key !== 'ask';
    const why = tried(a.key) ? 'You have tried that.' : a.why ?? (rolled && moved ? MOVED : undefined);
    return { key: a.key, label: a.label, blurb: a.blurb, odds: a.p === undefined ? 'good' : oddsWord(a.p), men: a.men ?? (a.by && a.by.id !== w.player.charId ? 1 : 0), ok: !why, why, tip: a.tip + (rolled ? ONE_A_MONTH : ''), price: a.price, sure: a.p === undefined ? true : undefined };
  }) : [];
  if (g.own && g.it.stage === 'rumour') return { op: opId, left, window: WINDOW.dominion, options: stand, own: true };
  const options: FavourOption[] = [
    ...stand,
    mk('break', 'Break it up', `Send ${NEED.break} men to meet them. A fight, and a skirmish if it does not end clean.`),
    mk('spoil', 'Spoil it', 'One man with a quiet hand: a lock, a tip, a wrong address. It fails, or pays less.'),
    mk('tip', 'Tip off the police', `Heat on the street, and ${them ? first(them) : 'the man'} may be taken. If it is traced to you, you are a rat.`),
    mk('cut', 'Take a cut', 'Let it go on, and be paid to look the other way. The grudge between you cools.', op.kind !== 'hit' && op.kind !== 'bombing' && !againstYou(w, op)),
  ];
  return { op: opId, left, window: g.own ? WINDOW.dominion : WINDOW[g.grade], options, ...(g.own ? { own: true } : {}) };
}

/** Does a successful favour shift the street? The winner may take one small place from the other, and the loser may lose one, though never `except`, the place they were fighting over. */
function shift(c: Ctx, hood: number, rival: Outfit, win: boolean, grade: Grade, except?: number): string | undefined {
  const { w, rng } = c;
  const mine = mineOf(w);
  if (mine === undefined) return undefined;
  const o = w.outfits[mine];
  if (!o) return undefined;
  moveSentiment(w, hood, mine, win ? 3 : -3, win ? 3 : -1);
  moveSentiment(w, hood, rival.id, win ? -3 : 3, 0);
  if (win) {
    if (!rng.chance(grade === 'dominion' ? 0.3 : 0.18)) return undefined;
    const v = w.venues.filter((x) => x.hood === hood && x.owner === rival.id).sort((a, b) => a.tier - b.tier)[0];
    if (!v) return undefined;
    claimVenue(c, v, o);
    return `${v.name} on ${v.street} has changed hands. It is yours now.`;
  }
  if (!rng.chance(0.15)) return undefined;
  const sh = hoodShares(w, hood);
  if ((sh.get(rival.id) ?? 0) <= 0) return undefined;
  const v = venuesOf(w, o).filter((x) => x.hood === hood && x.id !== except).sort((a, b) => a.tier - b.tier)[0];
  if (!v || v.tier > 1) return undefined;
  claimVenue(c, v, rival);
  return `${v.name} on ${v.street} went to ${rival.name} while you were looking the other way.`;
}

/** Bad blood grows with every favour: past three in a year, the other outfit comes at one of your places. */
function crossed(c: Ctx, rival: Outfit): string | undefined {
  const { w, rng } = c;
  const S = watchOf(w);
  const mine = mineOf(w);
  if (mine === undefined) return undefined;
  const rec = ((S.crossed ??= {})[rival.id] ??= { n: 0, last: w.day });
  if (w.day - rec.last > 365) rec.n = 0;
  rec.n++; rec.last = w.day;
  if (rec.n < 3 || !rng.chance(Math.min(0.7, 0.2 * (rec.n - 2))) || atWar(w, rival.id, mine)) return undefined;
  const o = w.outfits[mine];
  const boss = P(w, rival.boss);
  if (!o || !boss || !isAlive(boss)) return undefined;
  const v = venuesOf(w, o).sort((a, b) => a.tier - b.tier)[0];
  if (!v) return undefined;
  const op = startOp(c, rival, 'takeover', boss, { venue: v.id });
  if (!op) return undefined;
  rec.n = 0;
  pushFeed(w, { day: w.day, hood: v.hood, kind: 'retaliation', text: `${cap(rival.name)} is coming for ${v.name}. They have had enough of you.`, sure: true, op: op.id });
  return `${cap(rival.name)} has had enough. Word is they mean to come for ${v.name}.`;
}

function hurt(c: Ctx, men: Person[], bad: number): string {
  const { rng } = c;
  if (!men.length) return '';
  const p = rng.pick(men);
  p.health = Math.max(5, p.health - rng.int(4, bad));
  if (rng.chance(0.14)) { p.prisonUntil = c.w.day + rng.int(30, 120); return ` ${nm(p)} was lifted by the law and is in the cells.`; }
  return p.health < 40 ? ` ${nm(p)} came away badly marked.` : '';
}

/** Gets in the way of a rival's operation. Returns what happened, in a few lines. */
export function cmdInterfere(c: Ctx, opId: number, k: string): { ok: boolean; text: string } {
  const { w, rng } = c;
  const g = gate(w, opId);
  if (!g.ok) return { ok: false, text: g.why };
  const view = favourView(w, opId);
  const opt = view?.options.find((x) => x.key === k);
  if (!opt || !opt.ok) return { ok: false, text: opt?.why ?? 'You cannot do that now.' };
  const { op, hood, grade } = g;
  const pl = me(w)!;
  const mineO = w.outfits[mineOf(w)!];
  const rival = w.outfits[op.outfit];
  const leader = P(w, op.leader);
  if (!rival || !leader) return { ok: false, text: 'There is nobody to deal with.' };
  if (g.own) {
    (op.tried ??= []).push(k);
    if (!opt.sure && k !== 'ask') op.rolled = monthNo(w);
    const a = standAnswers(w, op, g.it).find((x) => x.key === k);
    if (a) {
      const r = standAct(c, a, op.id), blind = k === 'ask' && !r.ok, at = w.venues.find((x) => x.id === op.venue)!.name;   // he can't be told whose it was when he hasn't found out
      chron(w, { kind: 'interference', head: undefined, text: r.text, people: blind ? [pl.id] : [pl.id, leader.id], houses: [], weight: k === 'ask' ? 1 : 2, public: false });
      pushFeed(w, { day: w.day, hood, kind: 'spoiled', text: blind ? `You asked who wants ${at}, and nobody would say.` : op.done ? `${cap(rival.name)} has called off its move on ${at}.` : k === 'ask' ? `It is ${rival.name} that wants ${at}.` : k === 'first' || k === 'kill' || k === 'burn' ? `You went after ${rival.name} before they could come for ${at}.` : `You have been getting ready for ${rival.name} at ${at}.`, sure: true, op: op.id });
      return { ok: true, text: r.text };
    }
  }
  const key = k as Key;
  const men = bestMen(w, hood, NEED[key]);
  const S = watchOf(w);
  if (!g.own) {
    const u = (S.used = S.used && S.used.m === monthNo(w) ? S.used : { m: monthNo(w), n: 0 });
    u.n++;
  }
  const place = op.venue !== undefined ? (w.venues.find((x) => x.id === op.venue)?.name ?? 'the place') : `the job in ${w.hoods[hood].name}`;
  const p = odds(w, op, key, men, grade);
  const win = rng.chance(p);
  for (const m of men) m.tiedUntil = w.day + 30;
  let text = '';
  const note = (weight = 2) => chron(w, { kind: 'interference', head: undefined, text, people: [pl.id, leader.id], houses: [], weight, public: false });
  let stake: string | undefined;

  if (key === 'break') {
    const best = men[0];
    if (win) {
      op.done = true; op.result = 'broken'; w.metrics.opsFailed++;
      if (best) scuffle(c, best, leader, rng.chance(0.4));
      (rival.grudges ??= {})[mineO.id] = (rival.grudges[mineO.id] ?? 0) + 14;
      remember(w, leader.id, pl.id, { kind: 'humiliation', act: 'broke_up_job', w: 12 });
      addHeat(w, hood, 4);
      text = `Your men were waiting for ${nm(leader)}'s crew at ${place}. There was a short, ugly quarter hour, and ${first(leader)} went home with nothing done.${hurt(c, men, 10)}`;
      stake = shift(c, hood, rival, true, grade);
      // a clean win is the end of it; a close one leaves a quarrel that the street will want settled
      if (rng.chance(0.4)) startSkirmish(c, pl, men, leader, rival, mineO);
    } else {
      op.progress = Math.min(99, op.progress + 8);
      if (g.own) (op.stand ??= {}).noticed = true;
      (rival.grudges ??= {})[mineO.id] = (rival.grudges[mineO.id] ?? 0) + 18;
      remember(w, leader.id, pl.id, { kind: 'wound', act: 'broke_up_job', w: 10 });
      addHeat(w, hood, 8);
      text = `Your men met ${nm(leader)}'s crew at ${place} and came off worse. They had more men than you were told, and the job goes on.${hurt(c, men, 22)}`;
      stake = shift(c, hood, rival, false, grade, op.venue);
      startSkirmish(c, pl, men, leader, rival, mineO);
    }
  } else if (key === 'spoil') {
    const seen = rng.chance(win ? 0.3 : 0.7);
    if (win) { op.spoiled = true; text = `A quiet hand did its work at ${place}. ${cap(first(leader))} will find out when it matters, and not before.`; }
    else text = `Your man was seen at ${place} and told them nothing. The job goes on.`;
    if (seen) {
      (rival.grudges ??= {})[mineO.id] = (rival.grudges[mineO.id] ?? 0) + (win ? 12 : 18);
      remember(w, leader.id, pl.id, { kind: 'humiliation', act: 'spoiled_job', w: win ? 8 : 12 });
      text += ' Somebody on their side put a name to it, all the same.';
    }
    if (!win) text += hurt(c, men, 12);
    addHeat(w, hood, 2);
    if (win) stake = shift(c, hood, rival, true, grade);
  } else if (key === 'tip') {
    const cun = skill(pl, 'cunning');
    addHeat(w, hood, 14);
    if (win) {
      if (rng.chance(0.55)) { leader.prisonUntil = w.day + rng.int(30, 150); text = `A telephone call, and ${nm(leader)} was lifted by detectives with the job half done. The precinct is loud in ${w.hoods[hood].name} for a month.`; }
      else { op.done = true; op.result = 'abandoned'; text = `A telephone call, and a radio car sat outside ${place} for three days. ${nm(leader)} called it off.`; w.metrics.opsFailed++; }
    } else text = `You made the call and nothing came of it. A sergeant took the message and the job goes on, with more heat around it.`;
    if (rng.chance(Math.max(0.08, 0.3 - cun * 0.01))) {
      (rival.grudges ??= {})[mineO.id] = (rival.grudges[mineO.id] ?? 0) + 30;
      moveSentiment(w, hood, mineO.id, -6, 0);
      remember(w, leader.id, pl.id, { kind: 'wound', act: 'tipped_police', w: 20 });
      text += ' It came back to you. In the back rooms of New Harrow you are a man who telephones the police.';
      pushFeed(w, { day: w.day, hood, kind: 'rat', text: `Word is you put the police on ${rival.name}. Not everybody is pleased.`, sure: true, op: op.id });
    }
    if (win) stake = shift(c, hood, rival, true, grade);
  } else {
    const pay = Math.round((100 + rng.next() * 260) * (1 + (op.venue !== undefined ? (w.venues.find((x) => x.id === op.venue)?.tier ?? 1) - 1 : 0) * 0.5));
    op.cut = true;
    pl.wealth += pay;
    (w.ledger ??= []).push({ day: w.day, line: `a cut for looking away in ${w.hoods[hood].name}`, amount: pay });
    if ((rival.grudges?.[mineO.id] ?? 0) > 0) rival.grudges![mineO.id] = Math.max(0, rival.grudges![mineO.id] - 6);
    moveSentiment(w, hood, mineO.id, -1, 0);
    text = `${nm(leader)} sent an envelope with $${pay.toLocaleString()} in it, and your men were somewhere else on the night. ${cap(rival.name)} will remember that you can be reasonable.`;
  }
  if (stake) text += ` ${stake}`;
  const back = crossed(c, rival);
  if (back) text += ` ${back}`;
  note(key === 'cut' ? 1 : 2);
  pushFeed(w, { day: w.day, hood, kind: key === 'cut' ? 'cut' : 'spoiled', text: `You ${key === 'break' ? 'broke up' : key === 'spoil' ? 'went at' : key === 'tip' ? 'tipped the police on' : 'looked away from'} ${rival.name}'s ${opLabel(op.kind).replace(/^an? /, '')} in ${w.hoods[hood].name}.`, sure: true, op: op.id });
  return { ok: true, text };
}

/** A quarrel left over from a fight over a job: the existing skirmish thread picks it up. */
function startSkirmish(c: Ctx, pl: Person, men: Person[], leader: Person, rival: Outfit, mineO: Outfit) {
  const { w } = c;
  const arc = ARCS.skirmish;
  if (!arc || live(w, 'skirmish').length >= (arc.cap ?? 3) || live(w, 'skirmish').some((t) => (t.outfit === mineO.id && t.other === rival.id) || (t.outfit === rival.id && t.other === mineO.id))) return;
  const a = pl.rank === 'boss' || !men.length ? (men[0] ?? pl) : pl;
  openThread(c, 'skirmish', { a: a.id, b: leader.id, c: a.capo ?? mineO.boss, outfit: mineO.id, other: rival.id, stage: 'incident', wait: [15, 40], heat: 14, vars: { cause: 'job' } });
}

/** Used by the resolver in ops.ts: what a spoiled operation turns into. Returns true when it has dealt with the operation. */
export function spoiledResolve(c: Ctx, op: Operation): boolean {
  if (!op.spoiled || op.done) return false;
  if (op.kind === 'hijack') return false; // pays less, handled where the take is worked out
  op.done = true; op.result = 'spoiled'; c.w.metrics.opsFailed++;
  return true;
}
export const spoiledShare = (op: Operation) => (op.spoiled ? 0.35 : 1);

// ---------------------------------------------------------------- what the map shows

export interface Marker { op: number; hood: number; kind: OpKind; stage: OpIntel['stage']; sure: boolean; text: string; against: boolean; who?: string; ageDays: number; mine: boolean }

/** Every operation the player has heard of that is still worth marking: live ones, and the ones that ended in the last three months. */
export function markersOf(w: World): Marker[] {
  const S = w.watch;
  if (!S) return [];
  const out: Marker[] = [];
  for (const it of Object.values(S.seen)) {
    const op = w.ops.find((x) => x.id === it.op);
    const active = !!op && !op.done;
    if (!active && w.day - it.learned > 90) continue;
    out.push({ op: it.op, hood: it.hood, kind: it.kind, stage: active ? it.stage : it.stage === 'rumour' ? 'rumour' : 'after', sure: it.certain, text: intelLine(w, active ? it : { ...it, stage: it.stage === 'rumour' ? 'rumour' : it.stage === 'news' ? 'news' : 'after', result: op?.result ?? it.result }, op), against: !!it.against, who: nameOf(w, it.culprit), ageDays: w.day - it.learned, mine: false });
  }
  return out;
}
