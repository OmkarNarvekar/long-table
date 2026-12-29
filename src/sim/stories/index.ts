// The storylets, gathered: registered as letters at startup, and given their chance once a month.
import { ALSO, anew } from '../again';
import { evMonth, raise, registerSpecs, type EventSpec } from '../events';
import { allowWait, personKeys, quietFor } from '../director';
import { age, isAlive, isJailed, type Ctx } from '../world';
import { allStories, castStory, storyKind, type Story, type X } from './kit';
import './family';
import './kin';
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
      men: s.men, women: s.women, needs: s.needs,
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

/** Monthly: one scene from the player's life, if the moment is right. */
export function storiesMonthly(c: Ctx) {
  const { w, rng } = c;
  if (w.player.auto) return;
  const p = w.people[w.player.charId];
  if (!p || !isAlive(p) || (p.away && p.away.until > w.day) || age(w, p) < 15) return;
  if (w.pending.length >= 3) return;
  const marks = (w.player.marks ??= {});
  const rested = (s: Story) => { const last = marks[`st:${s.key}`]; return last === undefined || w.day - last >= (s.every ?? 60) * 30.44; };
  // orders from above have a lane of their own: a man in the life is asked for things whether or not it is a quiet month
  if (!isJailed(w, p) && rng.chance(ordersRate(c, p))) {
    const pool = ORDERS.filter(rested);
    for (let tries = 0; tries < 6 && pool.length; tries++) {
      const s = rng.weighted(pool, (x) => (typeof x.weight === 'function' ? x.weight(c, p) : x.weight ?? 1));
      if (!s) break;
      pool.splice(pool.indexOf(s), 1);
      const x = castStory(c, s, p);
      if (!x) continue;
      marks[`st:${s.key}`] = w.day;
      tell(c, s, x);
      return;
    }
  }
  const q = quietFor(w);
  if (!rng.chance(q >= 90 ? 0.95 : q >= 45 ? 0.6 : 0.34)) return;
  const inside = isJailed(w, p);
  const open = allStories().filter((s) => {
    if (s.lane) return false;
    if ((s.where === 'inside') !== inside) return false;
    const last = marks[`st:${s.key}`];
    return last === undefined || w.day - last >= (s.every ?? 60) * 30.44;
  });
  const weightOf = new Map<Story, number>();
  for (const s of open) weightOf.set(s, typeof s.weight === 'function' ? s.weight(c, p) : s.weight ?? 1);
  for (let tries = 0; tries < 10; tries++) {
    const s = rng.weighted(open, (x) => weightOf.get(x) ?? 0);
    if (!s) return;
    weightOf.set(s, 0);
    const x = castStory(c, s, p);
    if (!x) continue;
    marks[`st:${s.key}`] = w.day;
    tell(c, s, x);
    return;
  }
}

/** Put a scene on the desk now (the Back Room and the checks use this). */
export function tell(c: Ctx, s: Story, x: X, force = false) {
  raise(c, storyKind(s.key), { ...x, me: c.w.player.charId, art: s.art, stamp: s.stamp }, force);
}

export { allStories, castStory };
