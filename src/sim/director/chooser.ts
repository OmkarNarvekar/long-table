// How the Director makes up its mind when it has asked round for a scene.
import type { Ctx } from '../world';
import type { Cast, Pitch, SubDirector } from './scene';

export interface Choice { by: SubDirector; pitch: Pitch; cast: Cast }
export interface Chooser { choose(c: Ctx, subs: readonly SubDirector[], cast: (by: SubDirector, p: Pitch) => Cast | undefined): Choice | undefined }

/** Everybody is asked in turn, and the first who has something that can be cast gets the month. Which of its scenes it is goes by weight alone. */
export class InTurn implements Chooser {
  choose(c: Ctx, subs: readonly SubDirector[], cast: (by: SubDirector, p: Pitch) => Cast | undefined): Choice | undefined {
    for (const by of subs) {
      if (!by.ready(c)) continue;
      const left = new Map(by.pitches(c).map((p) => [p, p.weight]));
      for (let i = 0; i < by.tries; i++) {
        const pitch = c.rng.weighted([...left.keys()], (p) => left.get(p)!);
        if (!pitch) break;
        left.delete(pitch);
        const x = cast(by, pitch);
        if (x) return { by, pitch, cast: x };
      }
    }
    return undefined;
  }
}
