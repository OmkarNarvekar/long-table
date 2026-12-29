// The other half of the trade: he writes the books himself, and somebody else reads them. What he makes up has to be made of something, by
// somebody, in a place that could hold it. The questions are in data/checks.ts, and whoever asks them remembers what he was told last time.
import { infl } from '../../kit';
import { seatsOf } from '../../seats';
import { newcomer } from '../../somebody';
import { addHeat } from '../../law';
import { era, isAlive, lim, me, nid, P, pay, raise, skill, $, type Ctx, type Person, type World } from '../kit';
import { CHAINS } from './data/chains';
import { CHECKS, COVERS, coverPrice, madeUp, type Read } from './data/checks';
import { booksOf, clientOf, jot, talk, trusts } from './state';
import type { ClientV2, ForgeV2, PlanV2 } from './types';

/** The questions are written for a man. Some years it's a woman who asks them. */
const hers = (t: string) => t.replace(/\bHe\b/g, 'She').replace(/\bhe\b/g, 'she').replace(/\bHis\b/g, 'Her').replace(/\bhis\b/g, 'her').replace(/\bhim\b/g, 'her');
const as = (p: Person | undefined, t: string) => (p?.sex === 'f' ? hers(t) : t);
export const examiner = (w: World): Person | undefined => { const p = P(w, seatsOf(w).find((s) => s.kind === 'tax')?.holder); return isAlive(p) && p!.id !== w.player.charId ? p : undefined; };
/** Trades whose books somebody might want to be better than they were. */
export const canLie = (k: ClientV2) => k.chain !== 'church' && k.chain !== 'union';
/** How much of it there is: something like a fifth of what the place really takes. */
export const asked = (c: Ctx, k: ClientV2, big = false) => { const d = CHAINS.get(k.chain).def; return Math.round(d.units * d.price * infl(c.w) * (big ? 0.24 : 0.16) * (0.85 + c.rng.next() * 0.3) / 5) * 5; };
export function begin(c: Ctx, k: ClientV2, want: number, big = false): ForgeV2 {
  const { w, rng } = c, d = CHAINS.get(k.chain).def, price = d.price * infl(w), rate = 0.4 * infl(w), units = Math.round(d.units * (0.85 + rng.next() * 0.3)), per = CHAINS.get(k.chain).makes(0), hours = Math.round(units * price * 0.3 / rate), bigPrice = era(w, d.big.price), many = rng.int(3, 6);
  // it can always be done: what the place can still make, and what could have been ordered
  const cap = Math.round((units + Math.max(units * (0.1 + rng.next() * 0.06), (want - many * bigPrice * 0.7) / price * 1.12)) / 10) * 10;
  const f: ForgeV2 = { id: nid(w), client: k.id, stage: 'desk', want, plan: { units: 0, big: 0, buy: 0, ghosts: 0, covers: [] }, base: { units, goods: Math.ceil(units / per * 1.006), hours, cap, pace: units / hours * 1.05, big: many, price, bigPrice, cost: price * per * 0.35, rate }, eye: examiner(w)?.id ?? newcomer(c, { hood: k.hood, heritage: 'irish', years: 48, role: 'agent' }).id, asked: [], fee: Math.max(era(w, 40), Math.round(want * (big ? 0.34 : 0.26) / 5) * 5) };
  booksOf(w)!.forge = f; return f;
}
export const steps = (f: ForgeV2) => { const d = Math.pow(10, Math.floor(Math.log10(Math.max(10, f.base.units / 40)))); return { units: d * (f.base.units / 40 / d >= 5 ? 5 : f.base.units / 40 / d >= 2 ? 2 : 1), big: 1, buy: Math.max(1, Math.round(f.base.goods / 50)), ghosts: Math.max(1, Math.round(f.base.hours / 60 / 5) * 5) }; };
const reading = (w: World, f: ForgeV2): Read => { const k = clientOf(w, f.client)!, ch = CHAINS.get(k.chain), b = booksOf(w)!; return { w, f, d: ch.def, seen: b.eye.seen, reads: b.eye.reads, per: ch.makes(0) }; };
/** What it costs to be believed: what was bought for nothing, wages for nobody, and whoever has to say so. */
export const waste = (w: World, f: ForgeV2) => Math.round(f.plan.buy * f.base.cost + f.plan.ghosts * f.base.rate + f.plan.covers.reduce((a, k) => a + coverPrice(w, k), 0));
export const asks = (w: World, f: ForgeV2) => { const r = reading(w, f); return CHECKS.filter((x) => x.when?.(r) ?? true); };
/** The covers that are worth offering, because he has begun to ask. */
export const offered = (w: World) => { const b = booksOf(w)!; return Object.keys(COVERS).filter((k) => (b.eye.seen[{ spare: 'buy', man: 'ghosts', guest: 'big' }[k]!] ?? 0) >= 2); };
export const looksLeft = (w: World, f: ForgeV2) => Math.max(0, (skill(me(w), 'acumen') >= 13 ? 3 : 2) + ((booksOf(w)?.eye.reads ?? 0) === 0 ? 1 : 0) - f.asked.length);

type Press = string | { k: string; key?: string; n?: number };
export function pressForge(c: Ctx, arg: Press): unknown {
  const { w } = c, b = booksOf(w), f = b?.forge, k = f && clientOf(w, f.client); if (!b || !f) return undefined; if (!k) { b.forge = undefined; return undefined; }
  const q = typeof arg === 'string' ? { k: arg } : arg as Exclude<Press, string>;
  if (q.k === 'turn' && f.stage === 'desk') { const key = q.key as keyof Omit<PlanV2, 'covers'>; if (!['units', 'big', 'buy', 'ghosts'].includes(key)) return undefined; const st = steps(f)[key]; f.plan[key] = Math.max(0, Math.min(key === 'units' ? f.base.units : key === 'big' ? 12 : key === 'buy' ? f.base.goods : f.base.hours, f.plan[key] + Math.sign(Number(q.n)) * st)); f.hint = undefined; return true; }
  if (q.k === 'cover' && f.stage === 'desk' && q.key && offered(w).includes(q.key)) { const on = f.plan.covers.includes(q.key); f.plan.covers = on ? f.plan.covers.filter((x) => x !== q.key) : [...f.plan.covers, q.key]; f.hint = undefined; return true; }
  if (q.k === 'try' && f.stage === 'desk' && looksLeft(w, f) > 0) { const r = reading(w, f), bad = asks(w, f).find((x) => !x.ok(r)); f.asked.push(bad?.key ?? 'fine'); f.hint = as(P(w, f.eye), madeUp(f) < f.want ? `It's still ${$(f.want - madeUp(f))} short. ${bad ? bad.hint(r) : 'What there is of it would pass.'}` : bad ? bad.hint(r) : 'You read it through the way that he would, twice, with your coat on. You\'d have believed it.'); return true; }
  if (q.k === 'sign' && f.stage === 'desk' && madeUp(f) >= f.want) { sign(c, f, k); return true; }
  if (q.k === 'no' && f.stage === 'desk') { b.forge = undefined; trusts(k, -14); jot(w, `Told ${k.name} that you couldn't make it look right.`); if (b.family?.client === k.id) b.family.trust = lim(b.family.trust - 16); return true; }
  if (q.k === 'home' && f.stage !== 'desk') { b.forge = undefined; return true; }
  return undefined;
}
function sign(c: Ctx, f: ForgeV2, k: ClientV2) {
  const { w } = c, b = booksOf(w)!, r = reading(w, f), eye = P(w, f.eye), used = (['units', 'big', 'buy', 'ghosts'] as const).filter((x) => f.plan[x] > 0), fam = b.family?.client === k.id;
  f.found = asks(w, f).map((x) => { const ok = x.ok(r); return { key: x.label, ok, t: as(eye, ok ? x.yes(r) : x.no(r)) }; }); f.stage = 'read'; const bad = f.found.filter((x) => !x.ok).length;
  b.eye.reads++; for (const x of used) b.eye.seen[x] = (b.eye.seen[x] ?? 0) + 1; b.signed.push({ d: w.day, client: k.name, owner: k.owner, n: f.want, false: true, how: used, ...(bad > 1 ? { read: w.day } : {}) });
  const cost = waste(w, f), name = eye ? eye.last : 'The examiner';
  if (!bad) { pay(w, f.fee, `${k.name}, for a very good month`); trusts(k, 18); talk(w, 2); b.eye.doubt = lim(b.eye.doubt - 4); if (b.family && fam) b.family.trust = lim(b.family.trust + 14); f.ends = as(eye, `${name} closed the book and squared it up with the edge of the table. "I wish they were all like this," he said.\n\nYou got ${$(f.fee)}. It cost ${k.name} ${$(cost)} to be believed. Your name is at the bottom of the page, and it'll be there for longer than he will.`); }
  else if (bad === 1) { pay(w, Math.round(f.fee / 2), `${k.name}, for a good month`); trusts(k, 2); b.eye.doubt = lim(b.eye.doubt + 24); f.ends = as(eye, `${name} let it go. But he wrote something in a small book of his own first, and he asked you how you spell your name.\n\nYou got ${$(f.fee / 2)}, which was half of it. He'll read the next one with his coat off.`); }
  else { trusts(k, -20); b.eye.doubt = lim(b.eye.doubt + 40); talk(w, -5); addHeat(me(w), 14); if (b.family && fam) b.family.trust = lim(b.family.trust - 25); f.ends = as(eye, `${name} didn't raise his voice. He put the books in a box, and tied it up with string, and gave you a receipt for it. It had your name on it, spelled correctly.`); raise(c, 'v2_b_offer', { who: f.eye, owner: k.owner, k: k.id, n: f.want, shop: k.name }); }
}
