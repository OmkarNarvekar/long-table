// How a question comes to be asked. Two scenes have been worked together, or somebody near him is caught between two others, or he has become
// known for something, or somebody was left with the furniture. Each question says how well it suits, and one that does is begun.
import { speak } from '../../cards/say';
import { free, me, P, type Ctx, type Person } from '../kit';
import { begin, canBegin, scenesNow } from '../scenes/kit';
import { QUESTIONS } from './asked';
import type { Asks, Why } from './kit';
import { leftTo } from './left';
import { enter, knots, natures, storyOf } from './people';
import { themeOf } from './themes';

/** No more than this many at once: with five, he couldn't tell you what any of them was. */
export const OPEN = 2;
const SETTLE = 120, REST = 90;
export const mayAsk = (c: Ctx) => { const s = storyOf(c.w); return s.open.length < OPEN && c.w.day - s.since >= SETTLE && c.w.day - (s.last ?? -1e6) >= REST; };

/** Opens this one about that person. False if it can't be begun after all. */
export function ask(c: Ctx, q: Asks, x: Why, why: string, from?: [string, string], wait = c.rng.int(14, 32)): boolean {
  const { w } = c, s = storyOf(w); if (s.open.some((o) => o.who === x.who.id || o.other === x.who.id) || s.done.some((d) => d.who === x.who.id && d.story === q.story.id && !d.left)) return false;
  const given = q.given ? q.given(c, x) : {}; if (!given) return false;
  const near = x.from?.find((t) => t) ?? 'none';
  if (!begin(c, q.story, { who: x.who.id, from: near, ...given }, wait)) return false;
  const r = scenesNow(w).open.filter((o) => o.story === q.story.id).pop(); if (!r) return false;
  const other = Number(r.cast.other ?? r.cast.hand ?? r.cast.kin ?? -1);
  s.open.push({ run: r.id, story: q.story.id, who: x.who.id, ...(other >= 0 ? { other } : {}), since: w.day, ...(from ? { from } : {}), why, ask: speak(q.story.stage(c, r), q.ask), log: [] });
  s.last = w.day; enter(c, x.who); return true;
}
/** The questions that could be asked for this reason, the best of them first, with some luck in it. */
const suited = (c: Ctx, x: Why) => QUESTIONS.filter((q) => canBegin(c, q.story)).map((q) => ({ q, n: q.suits(c, x) * (0.6 + c.rng.next() * 0.8) })).filter((o) => o.n > 0).sort((a, b) => b.n - a.n);

/** Why it is being asked, when what there is to go by is only the two of them. */
const WHY: Record<string, (who: string) => string> = {
  talk: (p) => `${p} knows things about you that somebody would pay for.`, price: (p) => `${p} has been doing you good turns, and nobody asked for them.`, rise: (p) => `${p} is good at it, and has begun to notice.`,
  blood: () => 'You know what happened, and they don\'t.', two: () => 'You need them both, and there\'s something between them.', vows: (p) => `One of your own has been seen with ${p}.`,
  mercy: () => 'You\'re known for letting people off.', word: () => 'You\'re known for what your word is worth.', fear: () => 'People are afraid of you.',
};
const whyOf = (q: Asks, who: Person) => WHY[q.key]?.(who.first) ?? `You and ${who.first} have been in a good deal together.`;

/** Two scenes have been joined, with this person in both. */
export function askAfter(c: Ctx, who: Person, a: string, b: string): boolean {
  if (!mayAsk(c) || !free(c.w, who)) return false;
  const k = knots(c.w).find((x) => x.who === who.id), x: Why = { who, from: [themeOf(a), themeOf(b)], natures: natures(c.w), lead: storyOf(c.w).leads.some((l) => l.id === who.id), ...(k ? { knot: k } : {}) };
  return suited(c, x).slice(0, 4).some((o) => ask(c, o.q, x, `You had two things on your hands at once, and ${who.first} was in both. ${whyOf(o.q, who)}`, [a, b]));
}
/** Monthly: nothing has been joined lately, so it looks at who is near him, and what is between them. */
export function askAnew(c: Ctx): boolean {
  const { w } = c; if (!mayAsk(c) || !free(w, me(w))) return false;
  const s = storyOf(w), been = natures(w), all: { q: Asks; x: Why; why: string; n: number }[] = [], star = new Set(s.leads.map((l) => l.id));
  const add = (x: Why, why?: string, more = 1, only?: string) => { for (const o of suited(c, x).filter((y) => !only || y.q.key === only).slice(0, 3)) all.push({ q: o.q, x, why: why ?? whyOf(o.q, x.who), n: o.n * more }); };
  for (const d of leftTo(w)) add({ who: w.people[d.who], natures: [], lead: false }, `${w.people[d.you]?.first ?? 'Somebody'} left it behind.`, 1, 'heir');
  for (const k of knots(w).slice(0, 6)) { const who = P(w, k.who); if (who && free(w, who)) add({ who, natures: been, knot: k, lead: star.has(who.id) }); }
  for (const l of s.leads) { const who = w.people[l.id]; if (free(w, who)) add({ who, natures: been, lead: true }, undefined, 0.8); }
  return all.sort((a, b) => b.n - a.n).slice(0, 10).some((o) => ask(c, o.q, o.x, o.why));
}
