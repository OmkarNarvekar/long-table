// The Back Room's drawer for the story that makes itself: every question, asked now about whoever suits it, and why things were joined.
import type { CheatDef } from '../cheats';
import { free, me, type Z } from '../kit';
import { begin, canBegin, scenesNow } from '../scenes/kit';
import { ctxOf } from '../../world';
import { speak } from '../../cards/say';
import { ask } from './ask';
import { QUESTIONS } from './asked';
import type { Asks, Why } from './kit';
import { cast, circle, knots, storyOf } from './people';
import { director } from '../../director';

const here = (z: Z) => (!free(z.w, me(z.w)) ? 'Not from where you are.' : undefined);
/** About whoever it suits best, and if it suits nobody, then about anybody who could be in it. */
export function askNow(z: Z, q: Asks): string {
  const { c, w } = z, near = circle(w).filter((p) => free(w, p)), ties = knots(w), s = storyOf(w);
  const all: Why[] = [...ties.map((k): Why => ({ who: w.people[k.who], natures: ['soft', 'hard', 'false'], knot: k, lead: true })), ...near.map((p): Why => ({ who: p, natures: ['soft', 'hard', 'false'], lead: s.leads.some((l) => l.id === p.id) }))];
  for (const x of all.filter((y) => free(w, y.who)).map((y) => ({ y, n: q.suits(c, y) })).filter((o) => o.n > 0).sort((a, b) => b.n - a.n).slice(0, 12)) if (ask(c, q, x.y, 'You asked for it, in the Back Room.', undefined, 1)) return said(z);
  q.story.def.arranges?.(c);
  if (!begin(c, q.story, {}, 1)) return 'There\'s nobody in the city that it could be about.';
  const r = scenesNow(w).open.filter((o) => o.story === q.story.id).pop()!, other = Number(r.cast.other ?? r.cast.hand ?? r.cast.kin ?? -1);
  s.open.push({ run: r.id, story: q.story.id, who: Number(r.cast.who), ...(other >= 0 ? { other } : {}), since: w.day, why: 'You asked for it, in the Back Room.', ask: speak(q.story.stage(c, r), q.ask), log: [] });
  return said(z);
}
const said = (z: Z) => `"${storyOf(z.w).open.slice(-1)[0]?.ask}" It starts tomorrow.`;
/** How the story sees things, in plain words. */
export function whyJoined(z: Z): string {
  const s = storyOf(z.w), v = director.view(z.w).woven, name = (id: number) => z.w.people[id]?.first ?? 'somebody', plain = (x: string) => x.replace(/^(st|v2)_/, '').replace(/_/g, ' ');
  return [
    s.leads.length ? `It's about ${s.leads.map((l) => name(l.id)).join(', ')}.` : 'It isn\'t about anybody yet.',
    v ? `The last two that were worked together were "${plain(v.a)}" and "${plain(v.b)}", because ${name(v.who)} could be in both.` : 'Nothing has been worked together yet.',
    ...s.open.map((q) => `Open: "${q.ask}" ${q.why}${q.from ? ` (${q.from.map(plain).join(', then ')})` : ''}`),
  ].join(' ');
}
export const storyLevers = { key: 'questions', label: 'THE STORY THAT MAKES ITSELF', tip: 'Nobody wrote it. It\'s made out of what people want, what you did and who remembers. Each of these asks one question, about somebody you know, and it stays open until it has been answered.', cheats: {
  why: { label: 'Why were those joined?', hint: 'Who the story is about, and what it has worked together.', run: whyJoined },
  five: { label: 'Find the five', hint: 'Fill the places now, and don\'t wait for the months.', run: (z: Z) => { for (let i = 0; i < 12; i++) cast(ctxOf(z.w)); return whyJoined(z); } },
  ...Object.fromEntries(QUESTIONS.map((q): [string, CheatDef] => [q.key, { label: q.story.def.name ?? q.key, hint: q.story.def.about ?? '', can: (z) => here(z) ?? (canBegin({ ...z.c }, q.story) ? undefined : 'Not again so soon.'), run: (z) => askNow(z, q) }])),
} as Record<string, CheatDef> };
