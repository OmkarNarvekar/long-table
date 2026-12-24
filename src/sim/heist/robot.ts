// Plays a night without anybody holding the phone: for the headless checks, for a player who says "let it run", and for the
// letter that is answered by the autopilot. It is a careful man with no imagination.
import type { Env } from './env';
import { inside } from './env';
import { everybodyOut, tick } from './night';
import { cardOf, choose, type TOpt } from './trouble';
import './trouble2';
import './trouble3';
import { moment, now } from './kerb';

export type Style = 'careful' | 'random' | 'bold';
/** Things it would rather not do, whatever the odds. */
const LAST: Record<string, number> = { shoot: -0.35, shield: -0.3, up: -0.25, hit: -0.1, gun: -0.08, fire: -0.2, leave: -0.12, let: -0.05, risk: -0.3, roof: -0.12, walk: -0.2 };

/** Nothing in anybody's hands yet, and time to put something there. */
const bare = (e: Env) => !e.n.car.v && !e.n.men.some((m) => m.load) && (e.n.law.due === undefined || e.n.law.due - e.n.t > 170);

export function answer(e: Env, style: Style = 'careful'): string | undefined {
  const opts = (cardOf(e)?.opts ?? []).filter((o) => !o.off);
  if (!opts.length) return undefined;
  if (style === 'random') return e.rng.pick(opts).key;
  // in the street there is one chance, and going home without it is not an answer while there is still a decent one
  const quit = (k: string) => (e.way.signal && (k === 'let' || k === 'go' || k === 'walk' || k === 'glass') ? -0.2 : 0);
  const worth = (o: TOpt) => (o.p ?? 0.62) + quit(o.key) + (LAST[o.key] ?? 0) + (o.key === 'go' ? (bare(e) ? -0.3 : e.n.law.known ? 0.3 : -0.25) : 0) + (style === 'bold' && (o.key === 'work' || o.key === 'last') ? 0.3 : 0) - (o.cost ?? 0) / 2000 - (o.secs ?? 0) / (e.n.mode === 'open' ? 260 : 4000);
  return opts.reduce((a, b) => (worth(b) > worth(a) ? b : a)).key;
}
/** One thing: a turn of the clock, or an answer. */
export function play(e: Env, style: Style = 'careful') {
  const { n } = e;
  if (n.over) return;
  if (n.stop) { const k = answer(e, style); if (!k || !choose(e, k)) n.stop = undefined; return; }
  if (n.signal) { const m = moment(e); if (m && (m.p >= 0.7 || (n.folk.find((f) => f.has)?.x ?? 0) > 62)) { now(e); return; } }
  if (!n.out && n.law.known && inside(e).length && n.law.due !== undefined && n.law.due - n.t < (style === 'bold' ? 45 : 110)) { everybodyOut(e); return; }
  tick(e);
}
/** All of it, to the end. */
export function finishNight(e: Env, style: Style = 'careful', limit = 6000): number {
  let i = 0;
  while (!e.n.over && i++ < limit) play(e, style);
  if (!e.n.over) { for (const m of e.n.men) m.end ??= 'home'; e.n.over = 1; }
  return i;
}
