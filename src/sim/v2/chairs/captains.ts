// Captains with a policy of their own. Each wants something for himself, and it need not suit his boss. Two on a border may have a quiet
// deal that neither boss knows about. One who earns on those streets is slow in a war there, and one who is too well liked is sent to the worst of it.
import { beside } from '../homes/ground';
import { warsOf } from '../../ops';
import { diary } from '../../war';
import { nm, him } from '../../text';
import { age, remember } from '../../world';
import type { War } from '../../types';
import { BORDER_T, POLICY, SLOW, WORST } from '../data/chairs';
import type { Border, Captain, PolicyKind } from '../types';
import { boss, free, hands, has, isAlive, loyalty, members, nid, P, type Ctx, type Outfit, type Person, type World, me } from '../kit';
import { city, isPower, jot, powers, put } from './kit';

export const capos = (w: World, o: Outfit): Person[] => members(w, o).filter((p) => p.rank === 'capo' && isAlive(p));
export const captain = (w: World, p: Person | undefined): Captain | undefined => { const x = p && w.v2?.city?.caps[p.id]; return x && x.of === p!.outfitId ? x : undefined; };
export const borderOf = (w: World, id: number): Border | undefined => (w.v2?.city?.borders ?? []).find((b) => b.a === id || b.b === id);
export const policyLine = (w: World, p: Person, x: Captain) => put(w, POLICY[x.k].t[p.id % POLICY[x.k].t.length], { n: P(w, x.who), h: x.hood }, p);
export const borderLine = (w: World, p: Person, b: Border) => put(w, BORDER_T[b.id % BORDER_T.length], { n: P(w, b.a === p.id ? b.b : b.a), h: b.hood }, p);

function wants(c: Ctx, o: Outfit, p: Person): Captain {
  const { w, rng } = c, t = (k: string, n: number) => (has(p, k) ? n : 0), worst = P(w, p.vendetta?.target), foe = isAlive(worst) ? worst : undefined;
  const child = p.children.some((id) => isAlive(P(w, id)));
  const out: [PolicyKind, number][] = [['chair', 0.5 + t('ambitious', 1.2) + (p.ambition.kind === 'chair' ? 1 : 0) + p.standing / 120], ['own', 0.4 + t('proud', 0.5) + t('ambitious', 0.4) + (loyalty(w, p.id, o.boss ?? -1) < 0 ? 0.6 : 0)], ['safe', 0.4 + t('shy', 0.7) + t('coward', 0.9) + Math.max(0, age(w, p) - 52) / 14], ['son', child ? 0.5 + t('devout', 0.5) + (p.ambition.kind === 'legit' ? 1 : 0) : 0], ['dead', foe ? 1.6 : 0], ['street', 0.5 + t('greedy', 0.8)]];
  const k = rng.weighted(out, (x) => x[1])?.[0] ?? 'safe'; return { of: o.id, k, who: k === 'dead' ? foe!.id : undefined, hood: k === 'street' ? rng.pick(w.hoods.filter((h) => !o.turf.includes(h.id) && o.turf.some((q) => beside(w, q).has(h.id))))?.id ?? p.hood : undefined, since: w.day };
}
/** What a war against that one is to him: above nothing he gains, below nothing he loses. */
/** What his boss has said to him about it, when the boss is the player (high/line.ts). */
const toldBy = (w: World, p: Person) => { const s = w.v2?.high?.said[p.id]; return s && s.until > w.day && p.outfitId === me(w).outfitId ? s.n : 0; };
export function stake(w: World, p: Person, e: Outfit): number {
  const x = captain(w, p), b = borderOf(w, p.id), with_ = b && P(w, b.a === p.id ? b.b : b.a);
  return 6 + (has(p, 'hotblooded') ? 12 : 0) + (x?.k === 'street' && x.hood !== undefined && e.turf.includes(x.hood) ? 26 : 0) + (x?.k === 'dead' && P(w, x.who)?.outfitId === e.id ? 34 : 0) + (x?.k === 'chair' ? 6 : 0) - (x?.k === 'safe' ? 20 : 0) - (x?.k === 'son' ? 10 : 0) - (with_?.outfitId === e.id ? 38 : 0) - (e.turf.includes(p.hood) ? 9 : 0) + toldBy(w, p);
}
/** What the captains between them make of a war, as a factor on how much the boss wants one. */
export function council(w: World, o: Outfit, e: Outfit): number { if (!w.v2?.city) return 1; const m = capos(w, o); if (!m.length) return 1; return Math.max(0.65, Math.min(1.3, 1 + m.reduce((n, p) => n + stake(w, p, e), 0) / m.length / 70)); }

function newWar(c: Ctx, war: War) {
  const { w, rng } = c, ct = city(w), slow: number[] = [];
  for (const [o, e] of [[w.outfits[war.a], w.outfits[war.b]], [w.outfits[war.b], w.outfits[war.a]]] as const) { if (!isPower(w, o) || !e) continue; for (const p of capos(w, o)) if (p.id !== w.player.charId && stake(w, p, e) < -9 && loyalty(w, p.id, o.boss!) < 45) { slow.push(p.id); if (slow.length < 3) jot(w, o, put(w, rng.pick(SLOW), { n: p }), `A war with ${e.name} costs him money every week that it goes on.`, false, p.id); } }
  ct.slow[war.id] = slow;
}
export function monthly(c: Ctx) {
  const { w, rng } = c, ct = city(w);
  for (const war of w.wars) {
    if (war.ended) { delete ct.slow[war.id]; continue; } if (!ct.slow[war.id]) newWar(c, war);
    for (const id of ct.slow[war.id]) { const p = P(w, id), f = rng.pick((war.fronts ?? []).filter((x) => x.ended === undefined)); if (isAlive(p) && f) f.push = (f.push ?? 0) + (p.outfitId === war.a ? -3 : 3); }
    for (const o of [w.outfits[war.a], w.outfits[war.b]]) {
      if (!isPower(w, o) || hands(w, o) || !rng.chance(0.05)) continue; const b = boss(w, o)!, p = capos(w, o).filter((x) => x.id !== w.player.charId && free(w, x) && x.standing > 45 && captain(w, x)?.k === 'chair').sort((x, y) => y.standing - x.standing)[0];
      if (p && (has(b, 'paranoid') || has(b, 'envious') || loyalty(w, b.id, p.id) < 20)) { p.health = Math.max(20, p.health - rng.int(5, 30)); remember(w, p.id, b.id, { kind: 'slight', act: 'v2_worst_corner', w: 12 }); const t = put(w, WORST, { n: p }, p); jot(w, o, t, `${nm(b)} had heard people cheering, and it wasn't for ${him(b)}.`); diary(war, w.day, t); }
    }
  }
  for (const b of [...ct.borders]) {
    const x = P(w, b.a), y = P(w, b.b); if (!isAlive(x) || !isAlive(y) || x.rank !== 'capo' && !isLead(w, x) || y.rank !== 'capo' && !isLead(w, y) || x.outfitId === y.outfitId) { ct.borders = ct.borders.filter((q) => q !== b); continue; }
    if (rng.chance(0.014)) found(c, b, rng.chance(0.5) ? x : y);
  }
}
const isLead = (w: World, p: Person) => p.id === w.player.charId;
/** His boss hears of it. */
export function found(c: Ctx, b: Border, p: Person) {
  const { w } = c, ct = city(w), o = p.outfitId !== null ? w.outfits[p.outfitId] : undefined, h = boss(w, o), q = P(w, b.a === p.id ? b.b : b.a); ct.borders = ct.borders.filter((x) => x !== b); if (!o || !h || h.id === p.id) return;
  remember(w, h.id, p.id, { kind: 'betrayal', act: 'v2_border', w: 20 }); p.standing = Math.max(0, p.standing - 14); jot(w, o, `${nm(p)} has been asked to explain some lunches`, `${nm(h)} had found out about ${q ? nm(q) : 'a man'}, and about ${w.hoods[b.hood].name}.`, true, p.id); const k = ct.known[p.id]; if (k?.own) k.own = { d: w.day, t: `It came out about ${q ? nm(q) : 'the other one'}, and ${w.hoods[b.hood].name}. That's over.`, how: 'everybody knows' };
}
export function strikeBorder(w: World, a: Person, b: Person, hood: number): Border { const x: Border = { id: nid(w), a: a.id, b: b.id, hood, since: w.day }; city(w).borders.push(x); return x; }
export function quarter(c: Ctx) {
  const { w, rng } = c, ct = city(w), all = powers(w), caps = all.flatMap((o) => capos(w, o).map((p) => ({ o, p })));
  for (const id of Object.keys(ct.caps)) { const p = P(w, Number(id)); if (!isAlive(p) || p.rank !== 'capo' || p.outfitId !== ct.caps[Number(id)].of) delete ct.caps[Number(id)]; }
  for (const { o, p } of caps) if (p.id !== w.player.charId && (!ct.caps[p.id] || (w.day - ct.caps[p.id].since > 1800 && rng.chance(0.3)) || (ct.caps[p.id].k === 'dead' && !isAlive(P(w, ct.caps[p.id].who))))) ct.caps[p.id] = wants(c, o, p);
  for (const { o, p } of caps) {
    if (borderOf(w, p.id) || p.id === w.player.charId || !rng.chance(0.022 + (['safe', 'own', 'son'].includes(captain(w, p)?.k ?? '') ? 0.05 : 0) + (has(p, 'greedy') ? 0.03 : 0) - (loyalty(w, p.id, o.boss ?? -1) > 45 ? 0.04 : 0))) continue;
    const q = rng.pick(caps.filter((x) => x.o !== o && x.p.id !== w.player.charId && !borderOf(w, x.p.id) && !warsOf(w, o.id).some((g) => g.a === x.o.id || g.b === x.o.id) && x.o.turf.some((h) => o.turf.includes(h) || w.hoods[h].borough === w.hoods[p.hood].borough))); if (!q) continue;
    const hood = q.o.turf.find((h) => o.turf.includes(h)) ?? rng.pick(q.o.turf.filter((h) => w.hoods[h].borough === w.hoods[p.hood].borough)) ?? p.hood; strikeBorder(w, p, q.p, hood); jot(w, o, `${nm(p)} and ${nm(q.p)} have stopped arguing about ${w.hoods[hood].name}`, 'They eat together, and neither has told his boss.', false, p.id);
  }
}
