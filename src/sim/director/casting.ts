// The casting office. Everybody who stages a scene comes here for the people, places, papers and objects in it. All of them are real: a part
// says what would fit, and the office finds one that is free. A part can look at the parts before it, so that a paper can be the one
// that proves this witness wrong.
import type { Ctx } from '../world';
import type { Cast, Scene } from './scene';

/** An id, or a word. */
export type Ref = number | string;

export abstract class Part {
  /** What sort of thing it is ("person", "place"), so that person 12 isn't taken for place 12. */
  abstract readonly of: string;
  /** The scene can be played without it. */
  readonly optional: boolean = false;
  /** Everything that would do, and how well. It only looks: no dice are thrown and nothing is changed, so anybody can ask what there is. */
  abstract fits(c: Ctx, so: Cast): [who: Ref, weight: number][];
  /** Does somebody who has the part still suit it? */
  holds(c: Ctx, who: Ref, so: Cast): boolean { return this.fits(c, so).some(([x]) => x === who); }
  /** It has been given to this one. */
  given(_c: Ctx, _who: Ref): void {}
}

export class CastingOffice {
  /** `inUse`: whatever is in a scene that is waiting or open. */
  constructor(private readonly inUse: (c: Ctx) => Set<string>) {}
  /** Everybody who could have the part and is free. */
  free(c: Ctx, part: Part, so: Cast = {}, busy = this.inUse(c)): [Ref, number][] { return part.fits(c, so).filter(([x, n]) => n > 0 && !busy.has(`${part.of}:${x}`)); }
  /** Fills a scene. Nothing, if there is a part that nobody suits. */
  fill(c: Ctx, scene: Scene, given: Cast = {}): Cast | undefined {
    const busy = this.inUse(c), cast: Cast = { ...given }, put: [Part, Ref][] = [];
    if (!scene.needs.every((f) => f.holds(c.w))) return undefined;
    for (const [k, part] of Object.entries(scene.parts)) {
      if (cast[k] !== undefined) { if (!part.holds(c, cast[k], cast)) return undefined; }
      else {
        const one = c.rng.weighted(this.free(c, part, cast, busy), ([, n]) => n);
        if (!one) { if (part.optional) continue; return undefined; }
        cast[k] = one[0]; put.push([part, one[0]]);
      }
      busy.add(`${part.of}:${cast[k]}`);
    }
    for (const [part, x] of put) part.given(c, x);
    return cast;
  }
  /** One more, for a scene that is already being played. The caller keeps it in the scene's cast. */
  late(c: Ctx, part: Part, so: Cast): Ref | undefined {
    const one = c.rng.weighted(this.free(c, part, so), ([, n]) => n); if (one) part.given(c, one[0]);
    return one?.[0];
  }
}
