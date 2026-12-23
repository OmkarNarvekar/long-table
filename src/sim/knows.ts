// What men know. Every man remembers the work he was on: the job, the place, and who else was standing there. While he is content
// and at liberty it stays with him. A man in a cell with a detective across the table has something to sell, and so has a man who
// feels he was cheated. Work is written down once, on the world, with the men who were there; a man knows what he was at.
import type { Investigation, Job, Operation, Person, Work, World } from './types';
import { YEAR, yearOf } from './calendar';
import { JOB } from './data/jobs';
import { chron, hatred, isAlive, isInside, isJailed, loyalty, nid, P, remember, type Ctx } from './world';
import { jobNoun } from './jobs';
import { addEvidence, addHeat, casesAgainst, openCase } from './law';
import { activeInformant, pressure, suspect } from './informants';
import { fundCovers, infl, onWeekly } from './kit';
import { policeCover } from './seats';
import { first, he, him, nm, numberWord } from './text';

/** After this long nobody can be charged with it, and nobody much cares. */
const STALE = 7 * YEAR;
/** Other men's work is only worth writing down when it was worth hiding. */
const NPC_FLOOR = 5;
const me = (w: World) => w.people[w.player.charId];
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

// ---------------------------------------------------------------- writing it down

function write(w: World, x: Omit<Work, 'id' | 'day'>) {
  if (x.men.length < 2) return;   // a thing a man did alone is known to nobody
  (w.work ??= []).push({ id: nid(w), day: w.day, ...x });
}
/** How much a detective would give to hear about it. */
const weigh = (danger: number, big: boolean, loud: boolean) => Math.round(2 + danger * 16 + (big ? 2 : 0) + (loud ? 1 : 0));

export function noteJob(w: World, job: Job, men: Person[]) {
  const def = JOB[job.def];
  if (!def) return;
  const wt = weigh(def.danger, def.cat === 'heist' || def.cat === 'smuggling', job.result === 'messy');
  if (!men.some((x) => x.id === w.player.charId) && wt < NPC_FLOOR) return;
  write(w, { what: jobNoun(job.def), hood: job.hood, outfit: job.outfit, leader: job.leader, men: men.map((x) => x.id), wt });
}
const MOVE_WT: Partial<Record<Operation['kind'], number>> = { takeover: 5, shakedown: 3, hijack: 5, bombing: 9 };
export function noteMove(w: World, op: Operation, men: Person[], place: string, hood: number) {
  const what = op.kind === 'bombing' ? `the bomb at ${place}` : op.kind === 'hijack' ? `the truck off ${place}` : `the business at ${place}`;
  write(w, { what, hood, outfit: op.outfit, leader: op.leader, men: [...new Set([op.leader, ...men.map((x) => x.id)])], wt: MOVE_WT[op.kind] ?? 3 });
}

// ---------------------------------------------------------------- what he could say

/** What is still worth hearing about a piece of work: less every year. */
export const worthNow = (w: World, x: Work): number => { const a = (w.day - x.day) / STALE; return a >= 1 ? 0 : x.wt * (1 - a * 0.8); };

/** What he could still tell somebody, the worst of it first. With `about`, only what that man was at as well. */
export function whatHeKnows(w: World, p: Person, about?: number): Work[] {
  return (w.work ?? []).filter((x) => x.men.includes(p.id) && (about === undefined || (about !== p.id && x.men.includes(about))) && !x.told?.includes(p.id) && worthNow(w, x) > 0)
    .sort((a, b) => worthNow(w, b) - worthNow(w, a) || b.id - a.id);
}

/** How near he is to talking about the player, on the scale informants.ts uses for a man under the lamp. */
export function strain(c: Ctx, p: Person): number {
  const { w } = c;
  const pl = me(w);
  const o = p.outfitId !== null ? w.outfits[p.outfitId] : undefined;
  const boss = o ? P(w, o.boss) : undefined;
  let x = pressure(c, p);
  // what holds his tongue about you is what he thinks of you, and not what he thinks of the boss
  if (boss && boss.id !== p.id && isAlive(boss)) x += loyalty(w, p.id, boss.id) * 0.45 - hatred(w, p.id, boss.id) * 0.35;
  x += hatred(w, p.id, pl.id) * 0.35 - loyalty(w, p.id, pl.id) * 0.45;
  if (p.houseId === pl.houseId) x -= 15;
  if (fundCovers(w, p) || onWeekly(w, p.id)) x -= 10;
  if ((p.hush?.until ?? 0) > w.day) x -= p.hush!.n;
  return x;
}
export type Tongue = 'holds' | 'might' | 'talks';
export const tongueOf = (c: Ctx, p: Person): Tongue => { const x = strain(c, p); return x < 2 ? 'holds' : x < 16 ? 'might' : 'talks'; };
export const TONGUE: Record<Tongue, string> = { holds: 'would keep it to himself', might: 'might talk, if they leaned on him', talks: 'would talk, if they leaned on him' };

/** "The truck, the payroll and two more." */
export function workList(xs: Work[], n = 2): string {
  const seen = xs.map((x) => x.what).filter((t, i, a) => a.indexOf(t) === i);
  const shown = seen.slice(0, n), more = seen.length - shown.length;
  if (!more) return shown.length < 2 ? shown.join('') : `${shown.slice(0, -1).join(', ')} and ${shown[shown.length - 1]}`;
  return `${shown.join(', ')} and ${numberWord(more)} more`;
}
export interface KnowsView { n: number; list: string; tongue: Tongue; word: string }
/** What a man has on the player, for the planning tables and his page. Only for men the player could read: his own outfit, his blood, and those who work with him. */
export function knowsView(c: Ctx, p: Person): KnowsView | undefined {
  const { w } = c;
  const pl = me(w);
  if (!pl || p.id === pl.id || !isAlive(p)) return undefined;
  const xs = whatHeKnows(w, p, pl.id);
  if (!xs.length) return undefined;
  const t = tongueOf(c, p);
  return { n: xs.length, list: workList(xs, 3), tongue: t, word: TONGUE[t].replace('himself', p.sex === 'm' ? 'himself' : 'herself').replace('him', him(p)) };
}

// ---------------------------------------------------------------- giving it up

/** He tells them about one piece of work. It goes against everybody who was there, and hardest against the man who led it. */
export function giveUp(c: Ctx, p: Person, x: Work, to?: Investigation): Investigation | undefined {
  const { w } = c;
  const o = x.outfit !== null ? w.outfits[x.outfit] : undefined;
  if (!o || o.dissolved) return undefined;
  (x.told ??= []).push(p.id);
  const open = casesAgainst(w, o.id).filter((i) => i.phase !== 'indicted');
  const inv = to ?? open.find((i) => i.agency === 'police' || i.agency === 'da') ?? open[0] ?? openCase(c, 'police', o, `a man talked about ${x.what}`);
  if (!inv) return undefined;
  const n = Math.max(2, Math.round(worthNow(w, x)));
  for (const id of x.men) {
    const t = P(w, id);
    if (!t || t.id === p.id || !isAlive(t)) continue;
    addEvidence(inv, 'witness', t.id, t.id === x.leader ? n : Math.max(1, Math.round(n * 0.5)), w.day, `what a man who was there said about ${x.what}, ${yearOf(x.day)}`, p.id);
    addHeat(t, t.id === x.leader ? 7 : 4);
  }
  w.metrics.gaveUp = (w.metrics.gaveUp ?? 0) + 1;
  return inv;
}

/** What a man inside tells his handler, when he has something better to tell than gossip: the worst thing he was at that he has not told yet. */
export function handlersPick(w: World, p: Person): { x: Work; against: Person } | undefined {
  for (const x of whatHeKnows(w, p)) {
    if (x.outfit !== p.outfitId) continue;
    const t = [x.leader, ...x.men].map((id) => P(w, id)).find((t) => t && t.id !== p.id && isAlive(t) && t.outfitId === p.outfitId);
    if (t) return { x, against: t };
  }
  return undefined;
}

/** A dead man cannot repeat it in front of a jury. */
export function silenced(w: World, dead: number) {
  for (const inv of w.cases ?? []) if (inv.phase !== 'closed') for (const e of inv.evidence) if (e.source === dead && e.kind === 'witness' && e.what.startsWith('what a man who was there')) e.lost = true;
}

export const knowHooks: { raise?: (c: Ctx, kind: string, ctx: Record<string, number | string>) => void } = {};

/** What reaches the player when somebody has talked: the job they asked about, and who was there. The rest he works out for himself. */
function wordOfIt(c: Ctx, p: Person, x: Work) {
  const { w, rng } = c;
  const pl = me(w);
  const there = x.men.filter((id) => id !== pl.id && isAlive(P(w, id))).map((id) => w.people[id]);
  const friend = policeCover(w, pl.outfitId, pl.hood) > 0.25 && rng.chance(0.6);
  for (const t of there) if (pl.outfitId !== null && t.outfitId === pl.outfitId) suspect(c, pl.outfitId, t.id, t.id === p.id ? 16 : 9, 'the detectives knew about a job only a few men were on');
  if (friend) remember(w, pl.id, p.id, { kind: 'betrayal', act: 'gave_me_up', w: 24 });
  knowHooks.raise?.(c, 'job_known', { work: x.id, ...(friend ? { rat: p.id } : {}) });
}

// ---------------------------------------------------------------- the month

/** Days a man who has been squared, or frightened, stays that way. */
export const HUSH = 420;
export const hush = (w: World, p: Person, n: number, days = HUSH) => { p.hush = { n: Math.max(n, (p.hush?.until ?? 0) > w.day ? p.hush!.n : 0), until: w.day + days }; };
/** What he would want for forgetting it. */
export const hushPrice = (w: World, p: Person): number => {
  const n = whatHeKnows(w, p, w.player.charId).slice(0, 5).reduce((s, x) => s + worthNow(w, x), 0);
  return Math.round((80 + n * 22) * infl(w) / 10) * 10;
};

export function knowsMonthly(c: Ctx) {
  const { w, rng } = c;
  if (w.work?.length) w.work = w.work.filter((x) => w.day - x.day < (x.men.includes(w.player.charId) ? STALE : STALE / 2));
  const pl = me(w);
  if (!pl || !isAlive(pl) || w.player.auto || !w.work?.length) return;
  // everybody who has something on the player
  const ids = new Set<number>();
  for (const x of w.work) if (x.men.includes(pl.id) && worthNow(w, x) > 0) for (const id of x.men) if (id !== pl.id && !x.told?.includes(id)) ids.add(id);
  const cool = (w.player.cool ??= {});
  let sore: { p: Person; s: number } | undefined;
  for (const id of ids) {
    const p = P(w, id);
    if (!p || !isAlive(p) || p.outfitId !== null && activeInformant(w, id)) continue;   // a man who has turned has a handler to tell (informants.ts)
    const held = isJailed(w, p);
    if (!held) {
      if (p.held !== undefined) p.held = undefined;
      const s = hatred(w, id, pl.id) - loyalty(w, id, pl.id) * 0.8;
      if (s > 10 && (p.hush?.until ?? 0) <= w.day && p.houseId !== pl.houseId && (!sore || s > sore.s)) sore = { p, s };
      continue;
    }
    if (p.held === undefined) {
      // the first month: somebody comes to tell the player, and there is time to do something about it
      p.held = w.day;
      const xs = whatHeKnows(w, p, pl.id);
      if (xs.reduce((n, x) => n + worthNow(w, x), 0) < 4) { p.held = w.day - 1; continue; }   // nothing they would give him a day off for
      if (fundCovers(w, p) || onWeekly(w, id)) { if (p.pledge?.to !== pl.id) chron(w, { kind: 'notice', text: `${nm(p)} is in a cell, and knows about ${workList(whatHeKnows(w, p, pl.id))}. The lawyer you keep was there before the coffee.`, people: [id], houses: [pl.houseId], weight: 1, public: false }); continue; }
      if (!isInside(w, pl)) knowHooks.raise?.(c, 'held_knows', { who: id });
      continue;
    }
    // they work on him hardest while there is still something to trade
    const early = w.day - p.held < 200 || p.inside?.pretrial;
    const x = strain(c, p) + (p.inside ? 0 : 6);
    if (!rng.chance((early ? 0.2 : 0.04) / (1 + Math.exp(-(x - 8) / 6)))) continue;
    const it = whatHeKnows(w, p, pl.id)[0];
    if (it && giveUp(c, p, it)) wordOfIt(c, p, it);
  }
  if (sore && (cool['knows:sore'] ?? 0) <= w.day && !isInside(w, pl) && rng.chance(0.18)) {
    cool['knows:sore'] = w.day + 270;
    knowHooks.raise?.(c, 'wants_paying', { who: sore.p.id });
  }
}

/** He goes to them of his own accord. */
export function goesToThem(c: Ctx, p: Person): string {
  const it = whatHeKnows(c.w, p, c.w.player.charId)[0];
  if (!it || !giveUp(c, p, it)) return '';
  return `${cap(he(p))} went down to the precinct on ${he(p) === 'he' ? 'his' : 'her'} lunch hour and told them about ${it.what}. ${first(p)} was there, so they wrote it down.`;
}
