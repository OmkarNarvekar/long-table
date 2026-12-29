// The shape of the story over the years. It rises to something, it breaks, and it rests. The Director doesn't decide what breaks: it reads
// how loud things have been and for how long, and so knows whether the player is ready for a bigger scene or is owed a smaller one.
import type { World } from '../types';
import type { Dir } from './pace';

export type Phase = 'resting' | 'building' | 'breaking';
/** `wants`: how big the next scene should be, 0 to 1. `strain`: how much there has been lately, where 1 is one very big thing today. */
export interface Arc { phase: Phase; wants: number; strain: number }

/** Days in which the memory of a scene falls to a third, and in which the wish for a bigger one comes most of the way back. */
const FADES = 75, RISES = 240;
const LOUD = 0.65;

export function arcOf(w: World, d: Dir): Arc {
  const told = d.told ?? [];
  // small talk is no strain: a scene counts for the square of its size
  const strain = told.reduce((s, t) => s + t.size * t.size * Math.exp(-(w.day - t.day) / FADES), 0);
  const loud = told.reduce((day, t) => (t.size >= LOUD ? Math.max(day, t.day) : day), d.since ?? w.day);
  const ready = 1 - Math.exp(-(w.day - loud) / RISES);
  const wants = Math.max(0.15, Math.min(0.85, 0.2 + 0.7 * ready - 0.25 * Math.max(0, strain - 0.9)));
  return { phase: w.day < (d.quietUntil ?? 0) || strain > 1.5 ? 'resting' : wants > 0.6 ? 'breaking' : 'building', wants, strain };
}
