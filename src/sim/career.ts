// A man's career, written down as it happens. Every rise, fall and office is noted at the place where it is decided,
// with the reason the game really used (who was passed over, who spoke for him, which seat he came from). Nothing is
// invented afterwards: a save that began before this file has no steps, and the dossier says so (careerview.ts).
// Quiet work (schemers.ts) is kept apart in `sly`, so the page can leave it out until the man looking has earned it.
import type { CareerStep, Outfit, Person, Rank, World } from './types';
import { loyalty, P } from './world';
import { nm } from './text';
import { trickScore } from './schemers';

const MAX = 16;

/** Put a step on his record. The same step noted twice on one day is kept once, the first (and most specific) wording. */
export function step(w: World, p: Person, k: CareerStep['k'], what: string, why: string, extra: { sly?: string; by?: number; rank?: Rank; of?: number } = {}) {
  const path = (p.path ??= []);
  if (path.some((x) => x.d === w.day && x.k === k && x.what === what)) return;
  path.push({ d: w.day, k, what, why, ...(extra.sly ? { sly: extra.sly } : {}), ...(extra.by !== undefined ? { by: extra.by } : {}), ...(extra.rank ? { rank: extra.rank } : {}), ...(extra.of !== undefined ? { of: extra.of } : {}) });
  if (path.length > MAX) path.splice(1, 1);   // the first step, how he came in, is kept
}

/** What the quiet work was worth when the seat was given out, in words for a man who knows. */
export function slyNote(w: World, p: Person): string | undefined {
  if (trickScore(w, p) <= 0) return undefined;
  return 'He had been working on the quiet, and it paid.';
}

/** Why this man and not another, from what the count really read: standing, the boss's regard, years served, who put a name up. */
export function whyChosen(w: World, o: Outfit, chosen: Person, field: Person[], passed: Person[], wanted: boolean): string {
  const boss = P(w, o.boss);
  const bits: string[] = [];
  const others = field.filter((q) => q.id !== chosen.id);
  if (others.length && others.every((q) => chosen.standing >= q.standing)) bits.push(`Of ${field.length} in line, he stood highest`);
  else if (others.length) bits.push(`He was one of ${field.length} in line`);
  if (wanted) bits.push('he had put his name up');
  if (boss && boss.id !== chosen.id) {
    if (boss.houseId === chosen.houseId) bits.push("he was the boss's own blood");
    else if (loyalty(w, boss.id, chosen.id) >= 25) bits.push('the boss thought well of him');
  }
  if (chosen.joined !== undefined && w.day - chosen.joined >= 6 * 365) bits.push(`he had ${Math.floor((w.day - chosen.joined) / 365)} years in`);
  if (passed.length) bits.push(`${passed.map(nm).join(' and ')} ${passed.length > 1 ? 'were' : 'was'} passed over`);
  if (!bits.length) return 'The seat was empty and he was the man at hand.';
  return bits.map((b) => `${b[0].toUpperCase()}${b.slice(1)}.`).join(' ');
}

const ORDER: Record<Rank, number> = { boss: 6, underboss: 5, consigliere: 4, capo: 3, soldier: 2, associate: 1, none: 0 };
export const rose = (from: Rank, to: Rank) => ORDER[to] > ORDER[from];
