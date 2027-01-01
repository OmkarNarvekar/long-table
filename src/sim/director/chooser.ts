// How the Director makes up its mind when it has asked round for a scene. Everybody's offers are laid side by side, and each is worth what
// its sub-director says it is worth, times how well it suits the story just now. The dice still have a say, so no two lives are told the
// same way: what suits the story is likelier, and never certain.
//
//   fresh     nothing like it has been told lately
//   contrast  a change of mood from the last few
//   shape     as loud as the story is ready for (arc.ts)
//   turn      it takes up something that was left unfinished, or somebody from an earlier scene
//   known     the player knows the people in it, or they know each other
//
// It judges by what a scene says about itself in words that are the same for all of them, and so it never needs to know what one is.
import type { Ctx } from '../world';
import type { House } from './house';
import { notes, type Dir, type Pace } from './pace';
import type { Ref } from './casting';
import type { Cast, Pitch, SubDirector } from './scene';

export interface Choice { by: SubDirector; pitch: Pitch; cast: Cast; /** What told in its favour, the most first. */ why?: string[] }
export type CastIt = (by: SubDirector, p: Pitch, wish?: readonly Ref[]) => Cast | undefined;
/** `subs`: the ones who have something this month. */
export interface Chooser { choose(c: Ctx, subs: readonly SubDirector[], cast: CastIt): Choice | undefined }

/** Everybody is asked in turn, and the first who has something that can be cast gets the month. Which of its scenes it is goes by weight alone. */
export class InTurn implements Chooser {
  choose(c: Ctx, subs: readonly SubDirector[], cast: CastIt): Choice | undefined {
    for (const by of subs) {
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

/** One yardstick: 1 is neither here nor there. `why` is how it is put when it told in a scene's favour. */
export interface Yardstick { readonly why: string; of(c: Ctx, d: Dir, p: Pitch, by: Judge): number }
/** What it judges by: the shape that the story should have, and what people are to each other. */
export interface Judge { pace: Pace; between: House['between'] }
/** The same for a scene that has been cast. */
export interface CastYardstick { readonly why: string; of(c: Ctx, d: Dir, p: Pitch, who: number[], by: Judge): number }

const YEAR = 365, sizeOf = (p: Pitch) => p.size ?? p.scene.size;
const FRESH: Yardstick = {
  why: 'nothing like it has been told lately',
  of: ({ w }, d, p) => {
    let n = 1.15;
    for (const t of d.told ?? []) {
      const gone = Math.exp(-(w.day - t.day) / 240), alike = p.scene.like.filter((x) => t.like?.includes(x)).length;
      if (alike) n *= 1 - Math.min(0.75, 0.4 * alike) * gone;
    }
    return n;
  },
};
const CONTRAST: Yardstick = {
  why: 'it is a change of mood',
  of: (_c, d, p) => {
    const last = (d.told ?? []).slice(-3); if (!last.length) return 1;
    const mood = last.reduce((s, t, i) => s + t.tone * (i + 1), 0) / last.reduce((s, _t, i) => s + i + 1, 0);
    return 0.5 + 1.3 * Math.abs(p.scene.tone - mood);
  },
};
const SHAPE: Yardstick = {
  why: 'it is as big as the story is ready for',
  of: ({ w }, d, p, { pace }) => { const off = (sizeOf(p) - pace.arc(w, d).wants) / 0.35; return 0.2 + 1.1 * Math.exp(-off * off); },
};
const TURN: Yardstick = {
  why: 'it takes up something that was left unfinished',
  of: ({ w }, d, p) => (p.picksUp !== undefined && (d.over ?? []).some((o) => o.unfinished === p.picksUp && w.day - o.day < 5 * YEAR) ? 2.5 : 1) * (0.7 + 0.6 * (p.matters ?? 0.5)),
};
const KNOWN: CastYardstick = { why: 'you know the people in it', of: (c, _d, p, who, { between }) => 0.7 + 0.9 * (p.known ?? Math.max(0, ...who.map((x) => between(c, c.w.player.charId, x)))) };
const AGAIN: CastYardstick = {
  why: 'somebody in it has been in the story before',
  of: ({ w }, d, _p, who) => ([...(d.told ?? []).map((t) => ({ day: t.day, who: t.who })), ...(d.over ?? []).map((o) => ({ day: o.day, who: o.changed }))].some((t) => w.day - t.day < 3 * YEAR && t.who?.some((x) => who.includes(x))) ? 1.4 : 1),
};
const TOGETHER: CastYardstick = { why: 'there is something between the people in it', of: (c, _d, _p, who, { between }) => 1 + 0.5 * Math.max(0, ...who.flatMap((a) => who.filter((b) => b !== a).map((b) => between(c, a, b)))) };

/** Takes the offer that suits the story best. Reading an offer is cheap and casting one isn't, so only the last few are cast, and the people settle it. */
export class BestOffer implements Chooser {
  constructor(private readonly by: Judge, private readonly finalists = 2, private readonly sticks: readonly Yardstick[] = [FRESH, CONTRAST, SHAPE, TURN], private readonly people: readonly CastYardstick[] = [KNOWN, AGAIN, TOGETHER]) {}
  choose(c: Ctx, subs: readonly SubDirector[], cast: CastIt): Choice | undefined {
    const d = notes(c.w), left = new Map<{ by: SubDirector; p: Pitch; why: [string, number][] }, number>();
    let tries = 0;
    for (const by of subs) {
      const all = by.pitches(c).filter((p) => p.weight > 0), sum = all.reduce((s, p) => s + p.weight, 0);
      if (all.length) tries = Math.max(tries, by.tries);
      // one with a hundred scenes doesn't shout down one with three
      for (const p of all) { const why = this.sticks.map((y): [string, number] => [y.why, y.of(c, d, p, this.by)]); left.set({ by, p, why }, (by.claim * p.weight / sum) * why.reduce((n, [, x]) => n * x, 1)); }
    }
    const last: { x: Choice; n: number }[] = [];
    for (let i = 0; i < tries && last.length < this.finalists; i++) {
      const o = c.rng.weighted([...left.keys()], (k) => left.get(k)!);
      if (!o) break;
      left.delete(o);
      const x = cast(o.by, o.p); if (!x) continue;
      const who = o.p.scene.who(x).filter((y) => y !== c.w.player.charId), why = [...o.why, ...this.people.map((y): [string, number] => [y.why, y.of(c, d, o.p, who, this.by)])];
      last.push({ x: { by: o.by, pitch: o.p, cast: x, why: why.filter(([, n]) => n > 1.1).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([s]) => s) }, n: why.slice(o.why.length).reduce((n, [, y]) => n * y, 1) });
    }
    return last.reduce<{ x: Choice; n: number } | undefined>((m, y) => (!m || y.n > m.n ? y : m), undefined)?.x;
  }
}
