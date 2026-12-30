// The letters about the people who stand at the player's posts (connected.ts): somebody has laid a hand on one of them, one of them
// has been taken in a raid, one owes money or has been at the till, one would like to come in properly, and a man of the crew who
// has stood in another man's place for long enough. Registered at startup (see wire.ts).
import { Caller, type Offer } from './directors/caller';
import { connAt, connOf, openAndHis, pitOf, dropMan, type Stand, stoodLong } from './connected';
import { POSTS } from './data/houses';
import { raise } from './events';
import { mayRun, mindBar } from './ground';
import { onRaid } from './places/raided';
import { infl } from './kit';
import { addEvidence, addHeat as manHeat, casesAgainst } from './law';
import { members } from './outfits';
import { He, he, his, nm } from './text';
import { scuffle } from './threads/rivalry';
import type { Person, Venue, World } from './types';
import { ensureIndex, has, isAlive, isInside, isLawman, loyalty, P, remember, skill, type Ctx } from './world';
import { YEAR } from './calendar';

type X = Record<string, number | string>;
const me = (w: World): Person => w.people[w.player.charId];
export const place = (c: Ctx, x: X): Venue | undefined => c.w.venues.find((v) => v.id === Number(x.venue) && (v.book?.on || v.pit !== undefined));
/** Whoever the letter is about, if he is still standing where he was. */
export const at = (c: Ctx, x: X): { v: Venue; p: Person; k: Stand } | undefined => {
  const v = place(c, x), p = P(c.w, Number(x.man)), k: Stand | undefined = !v || !p ? undefined : v.pit === p.id ? 'pit' : POSTS.find((q) => v.book?.posts[q] === p.id);
  return v && k && isAlive(p) ? { v, p, k } : undefined;
};
export const era = (c: Ctx, n: number) => Math.max(10, Math.round((n * infl(c.w)) / 10) * 10);
export const reg = (v: Venue, n: number) => { if (!v.book) return; v.book!.reg = Math.max(v.book!.name === 'straight' ? 60 : 0, Math.min(100, v.book!.reg + n)); };
export const short = (c: Ctx, v: Venue, n: number) => (v.book?.till ?? 0) + me(c.w).wealth < n;
const WHERE: Record<Stand, string> = { pit: 'runs the place for you', book: 'keeps the book', floor: 'looks after the floor', door: 'stands on the door', deal: 'does the buying', street: 'stands on the pavement', front: 'has his name on the licence' };
export const does = (p: Person, k: Stand) => WHERE[k].replace('his', his(p));

/** Everybody else who works for the player hears how it was handled. */
export function word(c: Ctx, not: Person, w: number) {
  const { w: world } = c, pl = me(world);
  if (pl.outfitId === null) return;
  for (const x of connOf(world, pl.outfitId)) if (x.id !== not.id && x.tier === 'full') remember(world, x.id, pl.id, w > 0 ? { kind: 'bond', act: 'took_my_part', w, victim: not.id } : { kind: 'slight', act: 'shrugged_off', w: -w, victim: not.id });
}
/** How many of the others go home for good, when one of them has been left to it. */
export function walk(c: Ctx, not: Person, odds: number): number {
  const { w } = c, pl = me(w);
  let n = 0;
  if (pl.outfitId !== null) for (const v of w.venues) if (v.owner === pl.outfitId && !v.book?.auto) for (const { p } of connAt(w, v)) if (p.id !== not.id && c.rng.chance(odds * (has(p, 'coward') ? 2 : has(p, 'fearless') ? 0.3 : 1))) { dropMan(w, v, p); n++; }
  return n;
}
export const went = (n: number) => (n === 0 ? '' : n === 1 ? ' One of the others handed in his apron the same week.' : ` ${n} of the others handed in their aprons the same week.`);

/** The strongest man the player could send, besides himself. */
export const heavy = (w: World): Person | undefined => {
  const pl = me(w), o = pl.outfitId !== null ? w.outfits[pl.outfitId] : undefined;
  return o && members(w, o).filter((x) => x.id !== pl.id && (x.rank === 'associate' || x.rank === 'soldier') && (x.capo === pl.id || x.sponsor === pl.id || pl.rank === 'boss' || (w.player.guys ?? []).includes(x.id)) && !isInside(w, x)).sort((a, b) => skill(b, 'nerve') - skill(a, 'nerve') || a.id - b.id)[0];
};
/** The places he could be given: one nobody minds, or one of the player's own. */
export const openPlace = (w: World, x: Person): Venue | undefined => w.venues.filter((v) => v.racket && mayRun(w, v) && (v.manager === undefined || v.manager === w.player.charId) && !((v.closedUntil ?? 0) > w.day) && !mindBar(w, v, x)).sort((a, b) => Number(a.manager !== undefined) - Number(b.manager !== undefined) || Number(!!a.book?.on) - Number(!!b.book?.on) || a.tier - b.tier || a.id - b.id)[0];

/** What he could tell them, and about whom. A man sees what goes past his post, and one who did work for you before remembers that as well. */
const SAW: Record<Stand, number> = { pit: 10, book: 9, front: 7, deal: 6, floor: 4, door: 3, street: 2 };
export function talks(c: Ctx, v: Venue, p: Person, k: Stand): string {
  const { w } = c, pl = me(w), old = (p.cutout?.jobs ?? 0) > 0, m = P(w, v.manager);
  // the book leads to whoever reads it; the rest only ever saw the man who runs the place
  const who = old || k === 'book' || k === 'pit' || !isAlive(m) ? pl : m, n = SAW[k] + (old ? 8 : 0);
  const inv = v.owner !== undefined ? casesAgainst(w, v.owner)[0] : undefined;
  if (inv) { addEvidence(inv, 'witness', who.id, n, w.day, `what ${nm(p)} saw at ${v.name}`, p.id); if (old && !inv.targets.includes(pl.id)) inv.targets.push(pl.id); }
  manHeat(who, inv ? n : n * 1.5); v.heat = Math.min(100, v.heat + n);
  return `${He(p)} told them what ${he(p)} had seen from where ${he(p)} stood${old ? `, and then ${he(p)} told them about the work ${he(p)} used to do for you` : ''}. It points at ${who.id === pl.id ? 'you' : nm(who)}.`;
}

/** Things done to a man that his friends would be expected to do something about. */
const HURT = new Set(['beat', 'slapped_public', 'squeezed', 'scuffled']);
function hurtBy(w: World, p: Person): Person | undefined {
  const mine = me(w).outfitId;
  for (const r of ensureIndex(w).rm.get(p.id)?.values() ?? []) for (const m of r.mems) if (w.day - m.day <= 31 && HURT.has(m.act) && (m.kind === 'wound' || m.kind === 'humiliation') && m.victim === undefined) {
    const x = P(w, m.subject);
    if (isAlive(x) && x.id !== w.player.charId && x.outfitId !== mine && !isLawman(w, x)) return x;
  }
  return undefined;
}
/** Somebody else's man, from round there if there is one, who has had a drink. */
function stranger(c: Ctx, v: Venue): Person | undefined {
  const { w, rng } = c, all: Person[] = [];
  for (const id of ensureIndex(w).alive) { const x = w.people[id]; if (x.outfitId !== null && x.outfitId !== v.owner && (x.rank === 'associate' || x.rank === 'soldier') && !isInside(w, x) && !w.outfits[x.outfitId]?.dissolved) all.push(x); }
  const near = all.filter((x) => x.hood === v.hood);
  return near.length ? rng.pick(near) : all.length ? rng.pick(all) : undefined;
}

interface Trouble { when: (c: Ctx, v: Venue, p: Person) => boolean; title: string }
const TROUBLES: Record<string, Trouble> = {
  shylock: { title: 'What he owes', when: (_c, _v, p) => has(p, 'gambler') || has(p, 'spendthrift') || has(p, 'addict') || p.wealth < 40 },
  fingers: { title: 'The till is short', when: (c, v, p) => !v.book?.fit.includes('counting') && loyalty(c.w, p.id, c.w.player.charId) < 25 && (has(p, 'greedy') || has(p, 'crooked') || has(p, 'addict') || has(p, 'gambler')) },
  join: { title: 'He would like to come in', when: (c, _v, p) => p.sex === 'm' && c.w.day - (p.conn?.since ?? c.w.day) > 3 * YEAR && !has(p, 'content') && !has(p, 'honest') && Math.max(skill(p, 'nerve'), skill(p, 'cunning'), skill(p, 'acumen')) >= 10 },
};
export const TROUBLE_KEYS = Object.keys(TROUBLES);

/** What the people he knows have to say to him, for the Director to choose from: the worst of it first. */
function offers(c: Ctx): Offer[] {
  const { w, rng } = c, cool = (w.player.cool ??= {}), own = openAndHis(w), live = w.player.auto ? [] : w.venues.filter((v) => own.includes(v) || pitOf(w, v));
  if (!live.length) return [];
  const men = live.flatMap((v) => connAt(w, v).map((x) => ({ v, ...x })));
  // somebody has had a go at one of them
  if ((cool.conn_touched ?? 0) <= w.day) {
    for (const { v, p } of men) {
      const by = hurtBy(w, p);
      if (by) return [{ kind: 'conn_touched', with: { venue: v.id, man: p.id, by: by.id }, matters: 0.8, taken: () => { cool.conn_touched = w.day + 60; } }];
    }
    if (men.length && rng.chance(Math.min(0.06, men.length * 0.012))) {
      const { v, p } = rng.pick(men), by = stranger(c, v);
      if (by) return [{ kind: 'conn_touched', with: { venue: v.id, man: p.id, by: by.id }, matters: 0.8, taken: () => { scuffle(c, by, p, false); cool.conn_touched = w.day + 200; } }];
    }
  }
  // a man of the crew who has stood there long enough
  for (const v of live) for (const k of POSTS) {
    const p = P(w, v.book?.posts[k]);
    if (p && !p.conn && isAlive(p) && (cool[`post:${p.id}`] ?? 0) <= w.day && stoodLong(w, p)) return [{ kind: 'post_restless', with: { venue: v.id, man: p.id }, taken: () => { cool[`post:${p.id}`] = w.day + 240; } }];
  }
  if ((cool.conn_trouble ?? 0) > w.day || !rng.chance(0.09 + men.length * 0.011)) return [];
  return men.flatMap(({ v, p }) => TROUBLE_KEYS.filter((m) => (cool[`${m}:${p.id}`] ?? 0) <= w.day && TROUBLES[m].when(c, v, p)).map((m) => ({
    kind: 'conn_trouble', with: { venue: v.id, man: p.id, m }, taken: () => { cool.conn_trouble = w.day + 150; cool[`${m}:${p.id}`] = w.day + 4 * YEAR; },
  })));
}
export const CONN_CALLS = new Caller('the people he knows', { offers });

/** The morning after the law has been through a place. */
function raided(c: Ctx, v: Venue) {
  const { w, rng } = c;
  if (w.player.auto || (!v.book?.on && v.pit === undefined) || v.owner !== me(w).outfitId) return;
  const there = connAt(w, v);
  for (const { p } of there) if (has(p, 'coward') && rng.chance(0.5)) dropMan(w, v, p);
  // the front man is in the file already, and the man on the pavement saw them coming
  const got = there.filter((x) => x.p.conn && x.k !== 'street' && !isInside(w, x.p));
  if (!got.length || (v.book?.auto && v.pit === undefined) || !rng.chance(0.45) || w.pending.some((d) => d.kind === 'conn_pinched')) return;
  const x = got.find((y) => y.k === 'pit') ?? rng.pick(got);
  raise(c, 'conn_pinched', { venue: v.id, man: x.p.id });
}

export function wireConnected() {
  onRaid(raided);
}
