// The storylets, gathered: registered as letters at startup, and given their chance once a month.
import { ALSO, anew } from '../again';
import { evMonth, raise, registerSpecs, type EventSpec } from '../events';
import { director, SubDirector, type Pitch } from '../director';
import { allowWait, personKeys } from '../directors/old';
import type { Person } from '../types';
import { age, isJailed, type Ctx } from '../world';
import { allStories, castStory, me, storyKind, type Story, type X } from './kit';
import './street';
import './table';
import './law';
import './inside';
import './times';
import './feared';
import { ORDERS, ordersRate } from './orders';

/** The keys a storylet uses for the people in it; a held scene whose people have died is not delivered. */
personKeys('kid', 'son', 'daughter', 'wife', 'husband', 'brother', 'sister', 'cousin', 'friend', 'cop', 'reporter', 'old', 'man', 'woman', 'boy', 'girl', 'mate', 'priest', 'rival', 'widow', 'stranger', 'pal', 'kin');

let wired = false;
export function wireStories() {
  if (wired) return;
  wired = true;
  const specs: Record<string, EventSpec> = {};
  for (const s of allStories()) {
    const kind = storyKind(s.key);
    specs[kind] = {
      men: s.men, women: s.women, needs: s.needs, gate: true,
      title: (c, x) => (ALSO[s.key] ? anew(c, `t:${s.key}`, [s.title(c, x), ...ALSO[s.key]]) : s.title(c, x)),
      text: (c, x) => `${evMonth(c)}. ${s.text(c, x)}`,
      options: (c, x) => s.options(c, x),
      auto: (c, x) => (s.auto ? s.auto(c, x) : [...s.options(c, x)].reverse().find((o) => !o.off)?.key ?? 'ok'),
      resolve: (c, x, k) => {
        // a scene written for the head of the house before this one belongs to him, not to his heir
        if (Number(x.me) !== c.w.player.charId) return 'It was a matter for the one who had the house before you, and it went with them.';
        return s.resolve(c, x, k) ?? undefined;
      },
    };
    if ((s.wait ?? 30) > 0) allowWait(kind, s.wait ?? 30);
  }
  registerSpecs(specs);
}

/** What the two below have in common: a story is pitched when it has rested long enough, and is cast by its own rules (castStory). */
abstract class Stories extends SubDirector {
  protected abstract rolls(c: Ctx, p: Person): boolean;
  protected abstract has(c: Ctx, p: Person): readonly Story[];
  ready(c: Ctx) { const p = me(c); return age(c.w, p) >= 15 && this.rolls(c, p); }
  pitches(c: Ctx): Pitch[] {
    const p = me(c), marks = c.w.player.marks ?? {};
    return this.has(c, p).flatMap((s) => {
      const last = marks[`st:${s.key}`], scene = director.scene(storyKind(s.key));
      if (!scene || (last !== undefined && c.w.day - last < (s.every ?? 60) * 30.44)) return [];
      return [{ scene, story: s, weight: typeof s.weight === 'function' ? s.weight(c, p) : s.weight ?? 1 }];
    });
  }
  cast(c: Ctx, p: Pitch) { const { story: s } = p as Pitch & { story: Story }, x = castStory(c, s, me(c)); return x && dressed(c, s, x); }
  chosen(c: Ctx, p: Pitch) { (c.w.player.marks ??= {})[`st:${(p as Pitch & { story: Story }).story.key}`] = c.w.day; }
}
/** Orders from above. A man in the life is asked for things whether or not it is a quiet month, so they are asked for first. */
class Orders extends Stories {
  readonly name = 'orders';
  readonly tries = 6;
  protected rolls(c: Ctx, p: Person) { return !isJailed(c.w, p) && c.rng.chance(ordersRate(c, p)); }
  protected has() { return ORDERS; }
}
/** The rest of the small scenes, which share a turn with the family's (wire.ts). */
class SmallScenes extends Stories {
  readonly name = 'the street and the times';
  protected rolls() { return true; }
  protected has(c: Ctx, p: Person) { const inside = isJailed(c.w, p); return allStories().filter((s) => !s.lane && (s.where === 'inside') === inside); }
}
export const ORDERS_DIRECTOR: SubDirector = new Orders(), STORY_DIRECTOR: SubDirector = new SmallScenes();
/** Is there room for a small scene this month? The longer that nothing has happened, the likelier it is. */
export const roomForOne = (c: Ctx) => { const q = director.quietFor(c.w); return c.rng.chance(q >= 90 ? 0.95 : q >= 45 ? 0.6 : 0.34); };

const dressed = (c: Ctx, s: Story, x: X): X => ({ ...x, me: c.w.player.charId, art: s.art, stamp: s.stamp });
/** Put a scene on the desk now (the Back Room and the checks use this). */
export function tell(c: Ctx, s: Story, x: X, force = false) {
  raise(c, storyKind(s.key), dressed(c, s, x), force);
}

export { allStories, castStory };
