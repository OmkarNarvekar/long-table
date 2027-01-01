// Working two offers together. When more than one sub-director has something this month, the Director needn't take one and send the rest
// home: if one person could be in both, it plays the first, and the second some days later with the same one in it. Somebody from outside
// (a `Weaver`) says who the story would like to see again, which offers would go well together, and what is made of it once they are.
// Nothing here knows what either scene is about.
import type { Ctx } from '../world';
import type { Ref } from './casting';
import type { CastIt, Choice } from './chooser';
import type { Cast, Pitch, Scene, SubDirector } from './scene';

export interface Weaver {
  /** Is it at work in this world? */
  on(c: Ctx): boolean;
  /** People the story would like to see again, the ones it wants most first. */
  faces(c: Ctx): readonly number[];
  /** How often a scene that could be played by anybody is played by one of them, 0 to 1, and how often two offers are joined when they can be. */
  readonly again: number; readonly joins: number;
  /** What it would be worth to play that after this, with the same person in both. 0: they have nothing to say to each other. */
  worth(c: Ctx, first: Choice, then: Pitch): number;
  /** They have been joined. */
  joined(c: Ctx, first: Choice, then: Choice, who: number): void;
}
/** What was last joined, for the Back Room. */
export interface Woven { a: string; b: string; who: number; day: number }

const people = (c: Ctx, s: Scene, x: Cast) => [...new Set(s.who(x))].filter((id) => id !== c.w.player.charId);

/** Something else that is on offer this month and could follow this one, with the same person in both. The first may be cast again for it, if
 *  somebody the story would like to see could be in the two of them. */
export function partner(c: Ctx, by: Weaver, first: Choice, subs: readonly SubDirector[], cast: CastIt): { first: Choice; then: Choice; who: number } | undefined {
  if (!c.rng.chance(by.joins)) return undefined;
  const left = new Map<{ by: SubDirector; p: Pitch }, number>();
  for (const s of subs) { const all = s.pitches(c).filter((p) => p.weight > 0 && p.scene.id !== first.pitch.scene.id), sum = all.reduce((n, p) => n + p.weight, 0); for (const p of all) { const n = by.worth(c, first, p); if (n > 0) left.set({ by: s, p }, n * p.weight / sum); } }
  if (!left.size) return undefined;
  // everybody who could be in the first, and how it would be cast with them
  const with_ = new Map<number, Cast>(people(c, first.pitch.scene, first.cast).map((id) => [id, first.cast]));
  for (const id of by.faces(c).slice(0, 6)) { if (with_.has(id)) continue; const x = cast(first.by, first.pitch, [id]); if (x) for (const q of people(c, first.pitch.scene, x)) if (q === id) with_.set(q, x); }
  if (!with_.size) return undefined;
  for (let i = 0; i < 8 && left.size; i++) {
    const o = c.rng.weighted([...left.keys()], (k) => left.get(k)!); if (!o) return undefined;
    left.delete(o);
    const x = cast(o.by, o.p, [...with_.keys()]), who = x && people(c, o.p.scene, x).find((id) => with_.has(id));
    if (x && who !== undefined) return { first: { ...first, cast: with_.get(who)! }, then: { by: o.by, pitch: o.p, cast: x }, who };
  }
  return undefined;
}
