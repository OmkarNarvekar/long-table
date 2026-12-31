// Everybody's own front door. An address isn't kept anywhere: it's worked out from who he is, whom he lives with and which neighbourhood he's in,
// so that when he moves he has a new one, and the whole city can have one for nothing.
import { HOODS } from '../../data/places';
import { age, bumpGen, houseMembers } from '../../world';
import { place, useOf } from '../own/state';
import { era, isAlive, leads, me, members, mine, orgOf, P, v2, type Person, type World } from '../kit';
import type { HomesV2, Removal } from './types';

export const homesOf = (w: World): HomesV2 => (v2(w).homes ??= { bunk: [], coming: {}, since: {}, no: {}, packing: {}, moves: [] });
export const inBunk = (w: World, id: number) => !!w.v2?.homes?.bunk.includes(id);

/** Still at home with a parent: a child, or grown and single and not in the life. */
const atHome = (w: World, p: Person) => p.spouse === undefined && p.outfitId === null && age(w, p) < 25;
/** Whose name is on the door. */
export function doorOf(w: World, p: Person): Person {
  if (inBunk(w, p.id)) return me(w);
  if (atHome(w, p)) { const up = [P(w, p.father), P(w, p.mother)].find((q) => isAlive(q) && q.hood === p.hood); if (up) return doorOf(w, up); }
  const s = P(w, p.spouse); if (isAlive(s) && s.hood === p.hood) return s.id === w.player.charId || (p.id !== w.player.charId && s.id < p.id) ? s : p;
  return p;
}
/** Whoever goes when he goes: his wife or her husband, and the children who are still at home. */
export function household(w: World, p: Person): Person[] {
  const s = P(w, p.spouse), kids = [...new Set([...p.children, ...(s?.children ?? [])])].map((id) => P(w, id)).filter((q): q is Person => isAlive(q) && atHome(w, q) && q.hood === p.hood && q.id !== w.player.charId);
  const out = [p, ...(isAlive(s) && s.id !== w.player.charId ? [s] : []), ...kids];
  // his parents have a room of their own in the player's house
  if (p.id === w.player.charId && w.v2?.own && useOf(w, 'mother')) for (const q of [P(w, p.father), P(w, p.mother)]) if (isAlive(q) && q.outfitId === null) out.push(q);
  return out;
}
const GRADES: [number, string][] = [[1400, 'A house'], [220, 'A flat'], [-Infinity, 'A room']];
const YOURS = ['Two rooms', 'A flat', 'A house', 'A big house'];
/** "A flat at 41 Cask Street". */
export function addressOf(w: World, p: Person): string {
  const d = doorOf(w, p), def = HOODS[p.hood], n = d.id * 37 + p.hood * 11, st = def.streets[(d.id * 7 + p.hood * 3) % def.streets.length];
  const at = st.startsWith('the ') ? `behind ${st}` : `at ${1 + (n % 180)} ${st}`;
  if (inBunk(w, p.id)) return `Your spare room, ${at}`;
  return `${d.id === w.player.charId ? YOURS[place(w)] : GRADES.find(([k]) => d.wealth >= k * (era(w, 100) / 100))![1]} ${at}`;
}

/** The player's own: anybody under him who could be given a bed. */
export function isUnder(w: World, p: Person): boolean {
  const y = me(w), o = mine(w);
  return !!o && p.id !== y.id && p.outfitId === o.id && (p.rank === 'soldier' || p.rank === 'associate') && (p.capo === y.id || p.sponsor === y.id || p.pledge?.to === y.id || leads(w, o));
}
/** One who'd say so to the player's face before he moved. The rest of a big family have captains of their own to tell. */
export const tellsYou = (w: World, p: Person): boolean => { const y = me(w), o = mine(w); return isUnder(w, p) && (p.capo === y.id || p.sponsor === y.id || p.pledge?.to === y.id || (!!o && orgOf(w, o).tier >= 3)); };
export const under = (w: World): Person[] => { const o = mine(w); return o ? members(w, o).filter((p) => isUnder(w, p)) : []; };

/** They're in the new place from tonight. Everything that asks where he lives is told by `hood` alone. */
export function settle(w: World, p: Person, to: number, why: string): Person[] {
  const h = homesOf(w), from = p.hood, all = household(w, p), o = mine(w);
  for (const q of all) { if (q.id !== p.id && q.outfitId === null) h.bunk = h.bunk.filter((x) => x !== q.id); q.hood = to; }
  const house = w.houses[p.houseId]; if (house?.seat === from && !houseMembers(w, p.houseId).some((q) => q.hood === from)) house.seat = to;
  h.since[p.id] = w.day; delete h.coming[p.id]; delete h.packing[p.id];
  const row: Removal = { id: p.id, d: w.day, from, to, why, ours: !!o && p.outfitId === o.id }; h.moves.push(row); if (h.moves.length > 60) h.moves.shift();
  bumpGen(w); return all;
}
/** A gang is of the streets that its leader lives on, until it has places of its own to be of. */
export function gangGoes(w: World, p: Person) {
  const o = p.outfitId === null ? undefined : w.outfits[p.outfitId]; if (!o || o.dissolved || o.boss !== p.id) return;
  const g = orgOf(w, o); if (g.tier >= 3 && !w.venues.some((v) => v.owner === o.id && v.hood === g.hood)) g.hood = p.hood;
}
