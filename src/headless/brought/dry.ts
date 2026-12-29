// The chapters of a headline story, for the check of the cards (cards.ts): each is told to somebody who has got that far, by any of the roads
// that lead there, with people of the city in the parts that it has from before.
import { SAGAS } from '../../sim/directors/subjects';
import type { Cast } from '../../sim/director';
import { civilians } from '../../sim/scenekit';
import type { Person } from '../../sim/types';
import { age, type Ctx } from '../../sim/world';

type Bring = (c: Ctx, p: Person, n: number) => Cast | undefined;
export const BROUGHT: Record<string, Bring> = Object.fromEntries(SAGAS.flatMap((saga) => saga.def.chapters.map((ch, i): [string, Bring] => [ch.id, (c, p) => {
  const { w } = c, all = saga.def.chapters, need = ch.own.after ?? [], cast: Cast = {}, said: string[] = [];
  if (p.outfitId === null || p.rank === 'none') return undefined;
  const someone = (ok: (q: Person) => boolean) => { const q = civilians(w, p, (x) => ok(x) && age(w, x) > 25 && !Object.values(cast).includes(x.id), 200); return q.length ? c.rng.pick(q) : undefined; };
  for (const was of all.slice(0, i)) {
    const forced = need.find((x) => x.split(':')[0] === was.key), { after = [], not = [], ends = [], keeps = [], drops } = was.own;
    const did = (x: string) => said.some((y) => y === x || y.startsWith(`${x}:`));
    if (!forced && (c.rng.chance(0.3) || !after.every(did) || not.some(did))) continue;
    const answer = forced?.split(':')[1] ?? c.rng.pick(Object.keys(was.own.answers).filter((k) => !ends.includes(k)));
    said.push(`${was.key}:${answer}`);
    for (const k of keeps) { const q = someone((x) => k !== 'captain' || x.sex === 'm'); if (q) cast[k] = q.id; }
    for (const k of drops?.[answer] ?? []) delete cast[k];
  }
  if (!need.every((x) => said.some((y) => y === x || y.startsWith(`${x}:`)))) return undefined;
  (w.player.sagas ??= {})[saga.def.key] = { of: p.id, since: w.day - 2000, last: w.day - 300, paidAt: w.day - 300, paid: 1200, cast, said, told: [] };
  if (!ch.own.after) delete w.player.sagas[saga.def.key];
  const given: Cast = {};
  for (const k of ch.own.who ?? []) if (cast[k] !== undefined) given[k] = cast[k]; else if (!ch.parts[k].optional) return undefined;
  return given;
}])));
