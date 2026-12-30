// What brings each of the crew's letters, for the check of the cards (cards.ts): the same keys that the real callers give.
import { MATTER_KEYS } from '../../sim/houseletters';
import { HEARD } from '../../sim/gripes';
import { TURNINGS } from '../../sim/turnings';
import type { Cast } from '../../sim/director';
import { crewMen } from '../../sim/crews';
import { JOBS } from '../../sim/data/jobs';
import { tieMark } from '../../sim/ties';
import { age, isAlive, isInside, remember, type Ctx } from '../../sim/world';
import type { Person, Venue } from '../../sim/types';

const living = (c: Ctx) => Object.values(c.w.people).filter((q) => isAlive(q) && q.id !== c.w.player.charId && age(c.w, q) >= 17);
const one = (c: Ctx, ok: (q: Person) => boolean) => { const all = living(c).filter(ok); return all.length ? c.rng.pick(all) : undefined; };
const fellow = (c: Ctx, p: Person, ok: (q: Person) => boolean = () => true) => one(c, (q) => q.outfitId === p.outfitId && p.outfitId !== null && !isInside(c.w, q) && ok(q)) ?? one(c, (q) => q.outfitId !== null && !isInside(c.w, q) && ok(q));
/** Whoever can have men of his own: a soldier, or a capo with a crew. */
const holds = (p: Person) => p.outfitId !== null && (p.rank === 'soldier' || p.rank === 'capo');
const leads = (c: Ctx, p: Person) => p.outfitId !== null && p.rank === 'capo' && crewMen(c.w, p.id).length > 0;
const two = (c: Ctx, p: Person) => {
  if (!holds(p)) return undefined;
  const ours = (ok: (q: Person) => boolean) => one(c, (q) => q.outfitId === p.outfitId && !isInside(c.w, q) && ok(q));
  const who = ours((q) => q.rank === 'associate'), from = who && ours((q) => q.id !== who.id && ['soldier', 'capo'].includes(q.rank));
  return who && from ? { who: who.id, from: from.id } : undefined;
};
/** One of the player's own crew. */
const mine = (c: Ctx, p: Person) => { const all = crewMen(c.w, p.id).filter((q) => !isInside(c.w, q)); return all.length ? c.rng.pick(all) : undefined; };
const man = (c: Ctx, p: Person) => (holds(p) ? one(c, (q) => q.outfitId === p.outfitId && q.rank === 'associate') : undefined);
/** A place in hand. */
function inHand(c: Ctx, n: number): Venue {
  const all = c.w.venues, v = all.find((q) => q.book?.on && q.manager !== undefined && isAlive(c.w.people[q.manager])) ?? all.find((q) => q.racket && q.manager !== undefined && isAlive(c.w.people[q.manager])) ?? all[n % all.length];
  v.book = { since: c.w.day, back: 1, crowd: 'any', posts: {}, fit: [], hist: [], ...v.book, on: true, till: n % 2 ? 100_000 : 0, cond: 75, reg: 60 };
  return v;
}
const GRIPES = ['cut', 'outgrown', 'war', 'drugs', 'inside'] as const;
/** A capo of the player's house with a complaint, when the player is its boss. */
function complaint(c: Ctx, p: Person, n: number): Cast | undefined {
  const o = p.outfitId === null ? undefined : c.w.outfits[p.outfitId]; if (!o || o.boss !== p.id) return undefined;
  const k = one(c, (q) => q.outfitId === o.id && q.rank === 'capo'); if (!k) return undefined;
  const key = GRIPES[n % 5];
  (k.gripes ??= {})[key] = n % 2 ? 40 : HEARD + 1;
  return { who: k.id, key };
}

const ALL_SORTS = ['greedy', 'proud', 'hotblooded', 'shy', 'drinker', 'gambler', 'lonewolf', 'veteran', 'paranoid', 'devout', 'oldschool', 'familyman', 'smooth', 'vindictive'], TRADES = ['baker', 'dockworker', 'captain', 'judge', 'homemaker'];
/** Somebody who offers his hand, with something behind it: jobs, a cell, the stoop, a good turn, a wake, or that he has asked before. */
function handOut(c: Ctx, p: Person, n: number): Cast | undefined {
  const { w } = c, q = one(c, (d) => (n % 3 ? d.outfitId === p.outfitId : d.outfitId !== p.outfitId)) ?? one(c, () => true); if (!q) return undefined;
  const both = (act: string) => { remember(w, q.id, p.id, { kind: 'bond', act, w: 9 }); remember(w, p.id, q.id, { kind: 'bond', act, w: 9 }); };
  const job = (result: 'clean' | 'failed') => { w.player.set = { [q.id]: 2 + (n % 7) }; (w.jobs ??= []).push({ id: w.nextId++, def: JOBS[0].key, leader: p.id, crew: [q.id], outfit: p.outfitId, hood: p.hood, source: 'own', offered: w.day - 60, expires: w.day - 30, started: w.day - 40, due: w.day - 30, done: true, result }); };
  const told = (k: 'no' | 'later') => { (w.player.marks ??= {})[tieMark(w, k, q.id)] = Math.max(1, w.day - (k === 'no' ? 2100 : 260)); if (n % 2) w.people[p.id].friends = [one(c, (d) => d.id !== q.id)!.id]; };
  w.player.set = undefined; both('friends');
  [
    () => { q.traits = ALL_SORTS; q.role = TRADES[n % 5]; }, () => job('clean'), () => both('did_time_together'), () => { q.born = p.born + 90; both('grew_up_together'); }, () => remember(w, q.id, p.id, { kind: 'debt', act: 'table_helped', w: 14 }),
    () => told('no'), () => told('later'), () => job('failed'), () => remember(w, p.id, q.id, { kind: 'debt', act: 'gift', w: 14 }), () => remember(w, q.id, p.id, { kind: 'esteem', act: 'paid_respects', w: 9 }), () => { q.role = TRADES[n % 5]; },
  ][n % 11]();
  return { who: q.id };
}

export const BROUGHT: Record<string, (c: Ctx, p: Person, n: number) => Cast | undefined> = {
  crew_aim: (c, p) => (leads(c, p) ? { lead: p.id } : undefined),
  crew_name: (c, p, n): Cast | undefined => {
    if (!leads(c, p)) return undefined;
    const x: Cast = { n0: 'the Cellar Boys' };
    if (n % 2) { x.n1 = 'the Ice House crowd'; x.n2 = 'the Night Shift'; }
    return x;
  },
  crew_wrong: (c, p) => { const v = leads(c, p) ? mine(c, p) : undefined, t = v && one(c, (q) => q.outfitId !== v.outfitId && !isInside(c.w, q)); return v && t && { who: v.id, by: t.id }; },
  man_asks: (c, p) => { const m = man(c, p); return m && { who: m.id }; },
  man_inside: (c, p) => { const m = man(c, p); return m && { who: m.id }; },
  man_drifting: (c, p) => { const m = man(c, p); if (!m) return undefined; m.pledge = { to: p.id, since: c.w.day, last: c.w.day }; return { who: m.id }; },
  crew_square: (c, p, n) => { const x = two(c, p); if (x && n % 2) c.w.venues[n % c.w.venues.length].manager = x.who; return x; },
  crew_even: (c, p) => two(c, p),
  gripe_ask: complaint,
  gripe_mine: (c, p, n) => {
    if (!leads(c, p)) return undefined;
    const key = GRIPES[n % 5];
    (p.gripes ??= {})[key] = HEARD + 1;
    return { key };
  },
  tie_offer: handOut,
  tie_news: (c, _p, n) => {
    const what = ['broken', 'died', 'rival'][n % 3];
    const q = what === 'died' ? Object.values(c.w.people).find((d) => d.died !== undefined && d.id !== c.w.player.charId) : one(c, () => true);
    const how = ['done', 'drift', ''][Math.floor(n / 3) % 3];
    return q && { who: q.id, what, why: what === 'broken' ? 'It was about money.' : '', ...(what === 'broken' ? { how } : {}) };
  },
  hat_pass: (c, p, n) => {
    const o = p.outfitId === null ? undefined : c.w.outfits[p.outfitId]; if (!o) return undefined;
    const b = ['capo', 'underboss', 'consigliere', 'soldier'].includes(p.rank) && o.boss !== undefined && o.boss !== p.id ? c.w.people[o.boss] : undefined; return b && isAlive(b) ? { o: o.id, boss: b.id, why: ['law', 'heat', 'wanted'][n % 3], pot: 500, skim: 50, share: n % 2 ? 100 : 1_000_000 } : undefined;
  },
  turning: (_c, _p, n) => ({ turn: TURNINGS[n % TURNINGS.length].key }),
  house_matter: (c, _p, n) => ({ venue: inHand(c, n).id, m: MATTER_KEYS[n % MATTER_KEYS.length] }),
  house_name: (c, _p, n) => ({ venue: inHand(c, n).id }),
};
