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
  /** Only one scene at a time can have it. A person can't be in two places, but two people can want the same sum. */
  readonly sole: boolean = true;
  /** It may be somebody who is in the scene already: the man over you may be the boss himself. */
  readonly shares: boolean = false;
  /** Is there still anybody or anything behind it? */
  there(_c: Ctx, who: Ref | undefined): boolean { return who !== undefined && who !== ''; }
  /** What a page would call it, if it is somebody. Two of one name in a scene can't be told apart, so the office tries not to have them. */
  called(_c: Ctx, _who: Ref): string { return ''; }
  /** How it is said in a sentence. `form` is what the sentence asks for ("his", "full"), and `so` is the rest of the cast. */
  say(_c: Ctx, who: Ref, _form = '', _so: Cast = {}): string { return String(who); }
}

export class CastingOffice {
  /** `inUse`: whatever is in a scene that is waiting or open. */
  constructor(private readonly inUse: (c: Ctx) => Set<string>) {}
  /** Everybody who could have the part and is free. */
  free(c: Ctx, part: Part, so: Cast = {}, busy = this.inUse(c)): [Ref, number][] { return part.fits(c, so).filter(([x, n]) => n > 0 && !(part.sole && busy.has(`${part.of}:${x}`))); }
  /** Fills a scene. Nothing, if there is a part that nobody suits. `trying`: it may come to nothing, so nobody is told that he has a part (`keep` does that).
   *  `wish`: whoever the story would like to see in it, the first choice first. They have to suit a part as well as anybody else, and be free. */
  fill(c: Ctx, scene: Scene, given: Cast = {}, trying = false, wish: readonly Ref[] = []): Cast | undefined {
    const others = this.inUse(c), busy = new Set(others), cast: Cast = { ...given }, names = this.names(c);
    if (!scene.needs.every((f) => f.holds(c.w))) return undefined;
    for (const [k, part] of Object.entries(scene.parts)) {
      if (cast[k] !== undefined) { if (!part.holds(c, cast[k], cast)) return undefined; }
      else {
        const all = this.apart(c, part, this.free(c, part, cast, part.shares ? others : busy), names), star = part.of === 'person' ? wish.find((id) => all.some(([x]) => x === id)) : undefined;
        const one = star !== undefined ? [star] as const : this.one(c, all);
        if (!one) { if (part.optional) continue; return undefined; }
        cast[k] = one[0];
      }
      busy.add(`${part.of}:${cast[k]}`); this.name(c, names, part, cast[k]);
    }
    if (!trying) this.keep(c, scene, cast, given);
    return cast;
  }
  /** The scene is going to be played: whoever was found for it is told so. */
  keep(c: Ctx, scene: Scene, cast: Cast, given: Cast = {}) { for (const [k, part] of Object.entries(scene.parts)) if (given[k] === undefined && cast[k] !== undefined) part.given(c, cast[k]); }
  /** Where there is only one there is nothing to throw dice for. */
  private one(c: Ctx, all: [Ref, number][]) { return all.length > 1 ? c.rng.weighted(all, ([, n]) => n) : all[0]; }
  /** One more, for a scene that is already being played. The caller keeps it in the scene's cast. */
  late(c: Ctx, part: Part, so: Cast, parts: Record<string, Part> = {}, all = this.free(c, part, so)): Ref | undefined {
    const one = this.one(c, this.apart(c, part, all, this.names(c, so, parts))); if (one) part.given(c, one[0]);
    return one?.[0];
  }
  /** Who is called what already: the player, and whoever has a part. */
  private names(c: Ctx, so: Cast = {}, parts: Record<string, Part> = {}): Map<string, Ref> {
    const you = c.w.player.charId, names = new Map<string, Ref>([[c.w.people[you]?.first ?? '', you]]);
    for (const [k, part] of Object.entries(parts)) this.name(c, names, part, so[k]);
    return names;
  }
  private name(c: Ctx, names: Map<string, Ref>, part: Part, who: Ref | undefined) { const n = who === undefined ? '' : part.called(c, who); if (n && !names.has(n)) names.set(n, who!); }
  /** Without the ones who'd be taken for somebody else on the page, if there is anybody left who would do nearly as well. */
  private apart(c: Ctx, part: Part, all: [Ref, number][], names: Map<string, Ref>): [Ref, number][] {
    const best = Math.max(0, ...all.map(([, n]) => n)), others = all.filter(([x]) => { const n = part.called(c, x); return !n || (names.get(n) ?? x) === x; });
    return others.some(([, n]) => n * 8 >= best) ? others : all;
  }
}
