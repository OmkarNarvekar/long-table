// A mechanic that sometimes has something to say to the player: a war, a crackdown, a captain of police, the shop. It doesn't write to him by
// itself. It says what it has this month and how often it speaks up, and the Director decides whether this is the month for it, and which. What
// wasn't chosen has cost nothing, and can be offered again. (What has just happened to him, an arrest or a death, isn't offered: it is
// brought, with `raise`, and is told at once.)
import { director, SubDirector, type Cast, type Pitch } from '../director';
import type { Ctx } from '../world';

export interface Offer {
  /** The scene, by name, and whoever is in it already. */
  kind: string; with?: Cast;
  /** Against the others that the same mechanic has this month. 1 unless it says. */
  weight?: number;
  /** For the Director, as in `Pitch`. */
  matters?: number; size?: number; picksUp?: string;
  /** It was chosen: whatever has to happen first, and how long before the next. */
  taken?: (c: Ctx) => void;
}
export interface CallerDef {
  /** What there is this month. Empty: nothing. It may throw dice, and must change nothing. */
  offers: (c: Ctx) => Offer[];
  /** The chance in a month that it speaks up at all. Always, unless it says. */
  often?: number | ((c: Ctx) => number);
  /** With nobody playing: the chance that something of it comes up all the same, and settles itself. Never, unless it says. */
  alone?: number;
  /** How loudly it asks. It has thrown its own dice, so it is louder than the ones who always have something. */
  claim?: number;
}
export class Caller extends SubDirector {
  readonly claim: number;
  private now: Offer[] = [];
  private readonly of = new WeakMap<Pitch, Offer>();
  constructor(readonly name: string, private readonly def: CallerDef) { super(); this.claim = def.claim ?? 3; }
  ready(c: Ctx) {
    const { often = 1 } = this.def, n = typeof often === 'function' ? often(c) : often;
    this.now = n > 0 && (n >= 1 || c.rng.chance(n)) ? this.def.offers(c) : [];
    return this.now.length > 0;
  }
  pitches(): Pitch[] {
    return this.now.flatMap((o) => {
      const scene = director.scene(o.kind); if (!scene) return [];
      const p: Pitch = { scene, weight: o.weight ?? 1, given: o.with, matters: o.matters, size: o.size, picksUp: o.picksUp };
      this.of.set(p, o); return [p];
    });
  }
  /** Whoever it named is in it, and the scene finds the rest itself. */
  cast(c: Ctx, p: Pitch): Cast | undefined { const x = p.scene.ready(c, p.given ?? {}); return p.scene.still(c, x) ? x : undefined; }
  chosen(c: Ctx, p: Pitch) { this.of.get(p)?.taken?.(c); }
  alone(c: Ctx) {
    const { alone = 0 } = this.def; if (!alone || !c.rng.chance(alone)) return;
    const o = c.rng.weighted(this.def.offers(c), (x) => x.weight ?? 1); if (!o) return;
    o.taken?.(c); director.bring(c, o.kind, o.with ?? {});
  }
}
