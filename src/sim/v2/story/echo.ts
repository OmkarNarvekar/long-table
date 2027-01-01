// What he did comes back. When somebody that the story is about turns up in a letter about something else, the letter says what they remember
// of him. It is always true: it's a memory that they have, in the words that it has on their own page.
import { director } from '../../director';
import type { Decision, Memory } from '../../types';
import { memoryLine } from '../../text';
import { getRel, type Ctx } from '../../world';
import type { Person } from '../kit';
import { storyOf } from './people';

const GOOD: readonly Memory['kind'][] = ['debt', 'bond', 'esteem'], BAD: readonly Memory['kind'][] = ['wound', 'betrayal', 'humiliation', 'slight', 'dread'];
const WARM = ['You and {p} go back a little.', '{p} thinks well of you, and has a reason.', '{p} hasn\'t forgotten.', 'It isn\'t the first thing between you and {p}.'];
const COLD = ['{p} hasn\'t forgotten, either.', 'There\'s something between you and {p}, and it isn\'t this.', '{p} looks at you a second too long.', 'You both know what {p} is thinking about.'];
const REST = 420;

/** The thing that they'd think of, when they see him: strong, not from this week, and not one that has been brought up before. */
export function onTheirMind(c: Ctx, p: Person): Memory | undefined {
  const { w } = c, had = storyOf(w).echo?.[p.id];
  return (getRel(w, p.id, w.player.charId)?.mems ?? []).filter((m) => m.w >= 5 && !m.inherited && w.day - m.day > 20 && w.day - m.day < 15 * 365 && !had?.m.includes(m.id) && (GOOD.includes(m.kind) || BAD.includes(m.kind)))
    .sort((a, b) => b.w - a.w)[0];
}
export const sayMemory = (c: Ctx, p: Person, m: Memory) => memoryLine(c.w, p, m, false);

/** A letter is on its way to the desk. */
export function echo(c: Ctx, d: Decision) {
  const { w } = c, s = storyOf(w), scene = director.scene(d.kind); if (!scene || scene.post || d.kind.startsWith('v2_q_') || w.player.auto) return;
  const woven = w.director?.woven, second = woven && woven.b === d.kind && w.day - woven.day < 40 ? woven.who : undefined, asked = new Set(s.open.flatMap((q) => [q.who, q.other ?? -1])), star = new Set(s.leads.map((l) => l.id));
  const who = scene.who(d.ctx).filter((id) => star.has(id) && d.text.includes(w.people[id].first)).sort((a, b) => Number(b === second) - Number(a === second) || Number(asked.has(b)) - Number(asked.has(a)))[0]; if (who === undefined) return;
  const had = s.echo?.[who]; if (had && w.day - had.d < (who === second ? 90 : REST)) return;
  const p = w.people[who], m = onTheirMind(c, p); if (!m || !(who === second || c.rng.chance(asked.has(who) ? 0.7 : 0.45))) return;
  const line = sayMemory(c, p, m); if (!line) return;
  (s.echo ??= {})[who] = { m: [...(had?.m ?? []), m.id].slice(-12), d: w.day };
  d.text += `\n\n${c.rng.pick(GOOD.includes(m.kind) ? WARM : COLD).replace('{p}', p.first)} ${line}`;
}
