// What the wars bring their letters with (crackdown.ts, war.ts, ops.ts), for npm run check:cards.
import type { Cast } from '../../sim/director';
import { bestString, startCrackdown, witnessesOf, feedable } from '../../sim/crackdown';
import { declareWar } from '../../sim/ops';
import { members } from '../../sim/outfits';
import type { Crackdown, Person, War } from '../../sim/types';
import { has, isAlive, isInside, type Ctx } from '../../sim/world';

const senior = (p: Person) => ['boss', 'underboss', 'consigliere', 'capo'].includes(p.rank);
/** A crackdown on his outfit, started if there is none. What starting it put on the desk is cleared off. */
function cdFor(c: Ctx, p: Person, n: number): Crackdown | undefined {
  const o = p.outfitId === null ? undefined : c.w.outfits[p.outfitId];
  if (!o) return;
  const cd = (c.w.crackdowns ?? []).find((y) => !y.ended && y.target === o.id) ?? startCrackdown(c, o, n % 2 ? 'federal' : 'city', 'the noise on the piers');
  c.w.pending = [];
  return cd;
}
function warFor(c: Ctx, p: Person): War | undefined {
  const o = p.outfitId === null ? undefined : c.w.outfits[p.outfitId];
  if (!o) return;
  let war = c.w.wars.find((y) => !y.ended && (y.a === o.id || y.b === o.id));
  if (!war) for (const x of Object.values(c.w.outfits)) if (x.id !== o.id && !x.dissolved && members(c.w, x).length > 3 && (war = declareWar(c, o, x, 'a parking space'))) break;
  c.w.pending = [];
  return war;
}
const them = (c: Ctx, p: Person, war: War) => c.w.outfits[war.a === p.outfitId ? war.b : war.a];
const pick = (c: Ctx, all: Person[]) => (all.length ? c.rng.pick(all) : undefined);
const theirs = (c: Ctx, p: Person, war: War, ranks: string[]) => pick(c, members(c.w, them(c, p, war)).filter((m) => ranks.includes(m.rank) && !isInside(c.w, m)));
const withCd = (ok: (p: Person) => boolean, more: (c: Ctx, p: Person, cd: Crackdown, n: number) => Cast | undefined = () => ({})) => (c: Ctx, p: Person, n: number): Cast | undefined => {
  if (!ok(p)) return;
  const cd = cdFor(c, p, n); if (!cd) return;
  const x = more(c, p, cd, n); return x && { cd: cd.id, ...x };
};
const withWar = (ok: (p: Person) => boolean, more: (c: Ctx, p: Person, war: War) => Cast | undefined = () => ({})) => (c: Ctx, p: Person): Cast | undefined => {
  if (!ok(p)) return;
  const war = warFor(c, p); if (!war) return;
  const x = more(c, p, war); return x && { war: war.id, ...x };
};
/** The ways that a war can come about: the first, one after another with the same people, one more on top, and one that somebody came into for a friend,
 *  on the other side or on this one. */
function breaksOut(c: Ctx, p: Person, n: number): Cast | undefined {
  const war = warFor(c, p); if (!war) return;
  const mine = p.outfitId!, other = war.a === mine ? war.b : war.a, k = Math.floor(n / 3) % 5, friend = Object.values(c.w.outfits).find((o) => !o.dissolved && o.id !== mine && o.id !== other);
  c.w.wars = c.w.wars.filter((q) => q === war);
  if (k === 1) c.w.wars.push({ ...structuredClone(war), id: -1, started: war.started - 900, ended: war.started - 400 });
  if (k === 2 && friend) c.w.wars.push({ ...structuredClone(war), id: -2, a: mine, b: friend.id });
  if (k >= 3 && friend) { war.cause = `what they are doing to ${friend.name}`; [war.a, war.b] = k === 3 ? [other, mine] : [mine, other]; } else { war.cause = 'a parking space'; if (n % 2) [war.a, war.b] = [war.b, war.a]; }
  return { war: war.id };
}

export const BROUGHT = {
  crackdown: withCd(() => true),
  cd_inside: withCd(senior, (c, _p, cd) => { const a = pick(c, cd.force.map((id) => c.w.people[id]).filter((q) => isAlive(q) && !isInside(c.w, q))); return a && { agent: a.id }; }),
  cd_witness: withCd(senior, (c, p, cd, n) => { const wit = witnessesOf(c.w, cd).find((q) => q.id !== p.id) ?? (n % 2 ? pick(c, members(c.w, c.w.outfits[p.outfitId!]).filter((q) => q.id !== p.id && !isInside(c.w, q))) : pick(c, Object.values(c.w.people).filter((q) => isAlive(q) && q.outfitId === null && q.role !== 'none' && !isInside(c.w, q)))); return wit && { witness: wit.id }; }),
  cd_lead: withCd((p) => p.rank === 'boss' || p.rank === 'underboss', (c, _p, cd, n) => { cd.routine = n % 2 === 1; return isAlive(c.w.people[cd.lead]) ? {} : undefined; }),
  cd_feed: withCd(senior, (c, p) => { const o = c.w.outfits[p.outfitId!], all = feedable(c.w, o); const r = all.length ? c.rng.pick(all) : undefined; return r && { rival: r.id }; }),
  cd_strings: withCd((p) => ['boss', 'underboss', 'consigliere'].includes(p.rank), (c, p, cd, n) => { const q = bestString(c.w, p.outfitId!, cd.level) ?? (n % 2 ? pick(c, Object.values(c.w.people).filter((r) => isAlive(r) && r.id !== p.id && ['alderman', 'judge', 'priest', 'editor'].includes(r.role))) : undefined); return { who: n % 4 === 3 ? -1 : q?.id ?? -1 }; }),
  cd_raid: withCd(senior, (c, p) => { const v = c.w.venues.find((q) => q.owner === p.outfitId && q.racket); return v && { venue: v.id }; }),
  cd_squeeze: withCd((p) => !senior(p)),
  cd_end: withCd(() => true, (c, _p, cd, n) => { cd.outcome = n % 2 ? 'victory' : 'collapse'; cd.log.push({ day: c.w.day, front: 'state', text: n % 2 ? 'The office declared victory on the courthouse steps.' : 'The inquiry ran out of money, and then out of friends.' }); return {}; }),
  // every third time it is read to a boss, who is the only one asked how to fight it
  war: (c: Ctx, p: Person, n: number) => (n % 3 === 2 && p.rank !== 'boss' ? undefined : breaksOut(c, p, n)),
  war_ambush: withWar(() => true),
  war_chance: withWar((p) => p.rank !== 'boss', (c, p, war) => { const t = theirs(c, p, war, ['capo', 'soldier']); return t && { target: t.id }; }),
  war_defector: withWar(senior, (c, p, war) => { let hid = c.rng.int(0, 2); for (const y of members(c.w, them(c, p, war))) { y.hiding = undefined; if (hid > 0 && y.rank !== 'boss') { y.hiding = c.w.day + 60; hid--; } } war.found = []; const all = members(c.w, them(c, p, war)).filter((m) => (m.rank === 'soldier' || m.rank === 'associate') && !isInside(c.w, m) && !has(m, 'made')); const m = pick(c, all); return m && { man: m.id }; }),
  war_feeler: withWar((p) => p.rank === 'boss', (_c, _p, war) => { war.losses = { a: 2, b: 1 }; return {}; }),
  war_restless: withWar((p) => p.rank === 'capo' || p.rank === 'boss'),
};
