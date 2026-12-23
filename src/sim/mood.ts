// The mood of a neighbourhood. Every street has an opinion of the outfits on it, kept as respect and fear (see street.ts). Here is
// what the opinion does: a street that is afraid of you saw nothing, one that respects you talks to you, and one that hates you
// talks to the precinct.
import type { World } from './types';
import { YEAR } from './calendar';
import { ensureIndex, isAlive, isInside, isLawman, type Ctx } from './world';

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export interface Mood {
  /** 0 to 0.6: how sure it is that nobody saw anything. */
  silent: number;
  /** 0 to 1: how glad they are of you. Tips, recruits, a telephone that rings before a raid. */
  warm: number;
  /** 0 to 1: how likely somebody is to pick up the telephone and ask for a sergeant. Fear keeps most of them off it. */
  sour: number;
}
const NONE: Mood = { silent: 0, warm: 0, sour: 0 };

export function moodOf(w: World, hood: number | undefined, oid: number | null | undefined): Mood {
  if (hood === undefined || oid === null || oid === undefined) return NONE;
  const s = w.hoodState?.[hood]?.sent[oid];
  if (!s) return NONE;
  const silent = clamp((s.fear - 8) / 26, 0, 0.6);
  return { silent, warm: clamp((s.respect - 3) / 17, 0, 1), sour: clamp((-s.respect - 4) / 14, 0, 1) * (1 - silent) };
}

/** Which way a street leans, when it leans at all. */
export type Lean = 'warm' | 'silent' | 'sour';
export function leansOf(m: Mood): Lean[] {
  const out: Lean[] = [];
  if (m.warm >= 0.3) out.push('warm');
  if (m.silent >= 0.45) out.push('silent');
  if (m.sour >= 0.3) out.push('sour');
  return out;
}

/** What it means for you, for the panel of a neighbourhood. */
export const MOOD_LINE: Record<Lean, string> = {
  warm: 'They tell you things. Work comes to you from here, boys ask to run errands for you, and somebody may ring before a raid.',
  silent: 'Hardly anybody saw anything. A job that goes wrong here is less likely to end in handcuffs, and a killing is less likely to have a witness.',
  sour: 'Somebody here has the precinct\'s number by the telephone. Work goes wrong more often, the heat climbs, and people will talk to a detective.',
};
/** The same, short, for the odds on a piece of work. */
export const MOOD_NOTE: Record<Lean, string> = {
  warm: 'the street is with you', silent: 'nobody on this street will have seen anything', sour: 'somebody on this street will ring the precinct',
};
/** What it does to the odds of work done there, and to the chance that a failure ends in arrests. */
export const moodOdds = (m: Mood): number => m.warm * 0.03 - m.sour * 0.05;
export const moodBust = (m: Mood): number => m.sour * 0.1 - m.silent * 0.14;

export const moodHooks: { raise?: (c: Ctx, kind: string, ctx: Record<string, number | string>) => void } = {};
/** Now and then a boy from a street that thinks well of you turns up at the door. */
export function moodMonthly(c: Ctx) {
  const { w, rng } = c;
  const pl = w.people[w.player.charId];
  if (!pl || !isAlive(pl) || w.player.auto || pl.outfitId === null || pl.rank === 'associate' || isInside(w, pl)) return;
  const cool = (w.player.cool ??= {});
  if ((cool['mood:kid'] ?? 0) > w.day) return;
  const o = w.outfits[pl.outfitId];
  const warm = o.turf.filter((h) => moodOf(w, h, o.id).warm >= 0.3);
  if (!warm.length || !rng.chance(0.12)) return;
  const kids = [...ensureIndex(w).alive].map((id) => w.people[id]).filter((p) => warm.includes(p.hood) && p.sex === 'm' && p.outfitId === null && p.rank === 'none' && p.heritage === o.heritage && !p.legit && p.houseId !== pl.houseId && w.day - p.born >= 17 * YEAR && w.day - p.born < 24 * YEAR && !isLawman(w, p) && !isInside(w, p));
  if (!kids.length) return;
  cool['mood:kid'] = w.day + 330;
  moodHooks.raise?.(c, 'corner_kid', { who: rng.pick(kids).id });
}

/** What a street makes of the player's own work there: it respects a thing done decently, and is afraid of a thing done with a bat. */
export function moodFrom(def: { cat: string; victim?: string }, how: { menace?: number; honour?: number }, result: string | undefined): { respect: number; fear: number } {
  const rough = (how.menace ?? 0) > 0 || def.cat === 'muscle';
  const kind = (how.honour ?? 0) > 0 || def.cat === 'fix' || def.cat === 'family';
  const good = result === 'clean' || result === 'messy';
  const respect = (kind && good ? 2.5 : 0) - (rough && !kind && def.victim !== 'rival' ? 1.5 : 0) - (result === 'messy' ? 0.5 : result === 'busted' ? 1.5 : 0);
  return { respect, fear: rough && good ? 3 : 0 };
}
