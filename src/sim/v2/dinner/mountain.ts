// Every family at one table in the mountains. There's one chair too few, so somebody has to be left out. Then there are three things to
// agree. Everybody comes with a mind of his own, but he listens to one of the others, and there's one that he'd never agree with. They
// speak in the order that they're sitting. So it depends on who sits where, who speaks first, and which way round it goes.
import { feel, hatred, loyalty, P } from '../../world';
import { me, type Ctx, type World } from '../kit';
import { MATTERS, WHY } from './data/mountain';
import { dinnerOf, fillWords, habitsFor, setTable } from './kit';
import type { DinnerV2, MatterV2, MountainV2 } from './types';

const warm = (w: World, a: number, b: number) => feel(w, a, b).respect + loyalty(w, a, b) - hatred(w, a, b) * 1.5;
/** What he'd say by himself, from -2 to 2 and never nothing. It comes from what he's like. */
function leanOf(c: Ctx, id: number, key: string): number {
  const p = P(c.w, id)!, t = (k: string) => (p.traits.includes(k) ? 1 : 0), o = p.outfitId === null ? undefined : c.w.outfits[p.outfitId], big = o ? Object.values(c.w.people).filter((q) => q.outfitId === o.id && q.died === undefined).length : 0;
  const n = key === 'peace' ? t('cautious') + t('merciful') + t('patient') - t('hotblooded') - t('vindictive') - t('cruel') : key === 'chairs' ? (big < 20 ? 1 : -1) + t('humble') - t('proud') - t('greedy') : t('oldschool') + t('paranoid') + t('cautious') - t('treacherous') - t('cruel') - t('hotblooded');
  const x = Math.round(n + (c.rng.next() - 0.5) * 2.4); return x === 0 ? (c.rng.chance(0.5) ? 1 : -1) : Math.max(-2, Math.min(2, x));
}
export function openMountain(c: Ctx, ids: number[]): void {
  const { w, rng } = c, heeds: Record<number, number> = {}, cant: Record<number, number> = {};
  for (const a of ids) { const rest = rng.shuffle(ids.filter((x) => x !== a)).sort((x, y) => warm(w, a, y) - warm(w, a, x)); heeds[a] = rest[0]; cant[a] = rest[rest.length - 1]; }
  setTable(w, { kind: 'mountain', stage: 'seats', guests: habitsFor(c, ids.map((id) => P(w, id)!)), chairs: ids.slice(1).map(() => null), calm: 60, log: [], mountain: { at: 0, heeds, cant, matters: MATTERS.map((m) => ({ key: m.key, lean: Object.fromEntries(ids.map((id) => [id, leanOf(c, id, m.key)])) })) } });
}
export interface Voice { who: number; yes: boolean; why: 'own' | 'follows' | 'against' | 'torn' }
/** Round the table from whoever is first. The player's own chair is between the last one and the first, and he always says yes to his own idea. */
export function round(w: World, d: DinnerV2, m: MatterV2, first: number, left: boolean): Voice[] {
  const x = d.mountain as MountainV2, you = me(w).id, ring = [you, ...d.chairs.filter((q): q is number => q !== null)], i = Math.max(0, ring.indexOf(first)), order = ring.map((_, k) => ring[(i + (left ? k : -k) + ring.length * 2) % ring.length]), out: Voice[] = [];
  for (const id of order) {
    if (id === you) { out.push({ who: you, yes: true, why: 'own' }); continue; }
    const had = m.lean[id], a = out.find((v) => v.who === x.heeds[id]), b = out.find((v) => v.who === x.cant[id]), n = had + (a ? (a.yes ? 2 : -2) : 0) + (b ? (b.yes ? -2 : 2) : 0);
    const yes = n === 0 ? out[out.length - 1]?.yes ?? had > 0 : n > 0; out.push({ who: id, yes, why: n === 0 ? 'torn' : yes === had > 0 ? 'own' : a && a.yes === yes ? 'follows' : 'against' });
  }
  return out;
}
export const carried = (v: Voice[]) => v.filter((x) => x.yes).length * 2 > v.length;
/** Everybody has a chair but one. */
export function shutDoor(c: Ctx): void {
  const d = dinnerOf(c.w), x = d?.mountain; if (!d || !x || d.stage !== 'seats' || d.chairs.some((q) => q === null)) return;
  x.out = d.guests.find((g) => !d.chairs.includes(g.id))?.id; d.stage = 'evening'; d.log = [];
}
export function put(c: Ctx, first: number, left: boolean): void {
  const { w } = c, d = dinnerOf(w), x = d?.mountain, m = x?.matters[x.at]; if (!d || !x || !m || d.stage !== 'evening' || m.said || !(first === me(w).id || d.chairs.includes(first))) return;
  const v = round(w, d, m, first, left), def = MATTERS.find((q) => q.key === m.key)!; m.passed = carried(v); let ny = 0, nn = 0;
  m.said = v.map((q) => { const p = P(w, q.who)!, b = q.why === 'follows' ? P(w, x.heeds[q.who]) : q.why === 'against' ? P(w, x.cant[q.who]) : undefined; return { who: q.who, yes: q.yes, why: q.who === me(w).id ? 'You said yes. It was your idea.' : q.why === 'own' ? (q.yes ? def.yes[ny++ % def.yes.length] : def.no[nn++ % def.no.length]) : `${p.first} ${fillWords(WHY[q.why].replace(/\{b\}/g, b?.first ?? ''), p)}` }; });
}
export function goOn(c: Ctx): void {
  const d = dinnerOf(c.w), x = d?.mountain; if (!d || !x || !x.matters[x.at]?.said) return;
  if (++x.at >= x.matters.length) { d.stage = 'over'; d.how = String(x.matters.filter((m) => m.passed).length); }
}
/** The first way of asking that carries it, if there is one. */
export function bestWay(w: World, d: DinnerV2, m: MatterV2): { first: number; left: boolean } | undefined {
  for (const first of [me(w).id, ...d.chairs.filter((q): q is number => q !== null)]) for (const left of [true, false]) if (carried(round(w, d, m, first, left))) return { first, left };
  return undefined;
}
export function byItself(c: Ctx): void {
  const { w } = c, d = dinnerOf(w), x = d?.mountain; if (!d || !x) return;
  if (d.stage === 'seats') { const ids = d.guests.map((g) => g.id).sort((a, b) => x.matters.reduce((s, m) => s + m.lean[b] - m.lean[a], 0)); d.chairs = d.chairs.map((_, i) => ids[i]); shutDoor(c); }
  while (d.stage === 'evening') { const m = x.matters[x.at], way = bestWay(w, d, m) ?? { first: me(w).id, left: true }; put(c, way.first, way.left); goOn(c); }
  d.end = d.how;
}
