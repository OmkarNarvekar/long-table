// How the era, and each outfit's stance toward it, bends the rules. Pure lookups with no side effects, so that the
// street, the law, the seats and the families can all ask without importing the era engine (see eras.ts).
import { ERA, stanceOf, type EraDef, type EraMods, type StanceDef } from './data/eras';
import { yearOf } from './calendar';
import type { EraKey, RacketKind, World } from './types';
import { isA } from './data/rackets';

type MulKey = 'heat' | 'fed' | 'tax' | 'recruit' | 'war' | 'seatCost' | 'draft' | 'commission' | 'all';

export const eraKey = (w: World): EraKey => w.eras?.key ?? 'dry';
export const eraDef = (w: World): EraDef => ERA[eraKey(w)];

/** The stance an outfit took toward the present era, if it has taken one. */
export function stanceFor(w: World, oid: number | null | undefined): StanceDef | undefined {
  const e = w.eras;
  if (!e || oid === undefined || oid === null) return undefined;
  return stanceOf(e.key, e.stance[oid]);
}

/** The era's rule for the whole city, times the outfit's own stance (when an outfit is named). */
export function eraMod(w: World, oid: number | null | undefined, k: MulKey): number {
  const e = w.eras;
  if (!e) return 1;
  let m = (ERA[e.key] as EraMods)[k] ?? 1;
  const s = stanceFor(w, oid);
  if (s && s[k] !== undefined) m *= s[k]!;
  if (k === 'fed') {
    if (e.fedsElsewhere !== undefined && w.day >= e.fedsElsewhere) m *= 0.6;
    if (e.key === 'war' && oid !== undefined && oid !== null && e.navy === oid) m *= 0.5;
  }
  return m;
}

/** The stance alone, without the era's city-wide rule (for prices the era already sets for everyone). */
export function stanceMod(w: World, oid: number | null | undefined, k: MulKey): number {
  const s = stanceFor(w, oid);
  return s?.[k] ?? 1;
}

/** Added terms: how easily men are turned, and how much a boss thinks of honest business. */
export function eraAdd(w: World, oid: number | null | undefined, k: 'flip' | 'legit'): number {
  const e = w.eras;
  if (!e) return 0;
  return ((ERA[e.key] as EraMods)[k] ?? 0) + (stanceFor(w, oid)?.[k] ?? 0);
}

/** What a racket pays now, against what it paid in the abstract: the era's appetite and the outfit's bet. */
export function eraRacket(w: World, oid: number, r: RacketKind): number {
  const e = w.eras;
  if (!e) return 1;
  const era = ERA[e.key];
  const s = stanceFor(w, oid);
  let m = (era.racket?.[r] ?? 1) * (era.all ?? 1) * (s?.racket?.[r] ?? 1) * (s?.all ?? 1);
  if (isA(r, 'waterfront') && e.key === 'war' && e.navy === oid) m *= 1.1;
  return m;
}

/** An outfit that kept its stills after Repeal still sells untaxed liquor, for a few years. */
export function stillsAlive(w: World, oid: number | undefined): boolean {
  if (oid === undefined || w.eras?.key !== 'hard') return false;
  return !!stanceFor(w, oid)?.stills && yearOf(w.day) <= 1937;
}
