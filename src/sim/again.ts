// Letters that come round again. A man isn't told the same thing in the same words until he has been told it in nearly all the
// others: `anew` remembers, by a key, which lines of a list have been used, and picks from the ones that he has waited longest for.
import type { Ctx } from './world';

export function anew<T>(c: Ctx, key: string, list: readonly T[]): T {
  const said = (c.w.player.said ??= {}), had = (said[key] ??= []);
  const open = list.map((_, i) => i).filter((i) => !had.includes(i)), i = open.length ? c.rng.pick(open) : had.find((j) => j < list.length) ?? 0;
  said[key] = [...had.filter((j) => j !== i), i].slice(-Math.max(1, Math.ceil(list.length * 0.75)));
  return list[i];
}

/** Other names for the stories that come round most (stories/), so that a letter isn't known by its first line. */
export const ALSO: Record<string, string[]> = {
  kick_up: ['The far end of the bar', 'Everybody is giving', 'The figure he had in mind', 'He took you by the elbow', 'It has been a dear year'],
  sit_down: ['Somebody to stand there', 'You needn\'t say anything', 'Two chairs and a wall', 'Wear the dark one'],
  envelope_run: ['It weighs about a pound', 'Don\'t stop for coffee', 'A man who is expecting you', 'It isn\'t sealed'],
  legal_fund: ['A bill from downtown', 'Three hundred words, at a dollar a word', 'The man with the briefcase', 'Somebody has to pay him'],
  feast_table: ['Next to the bandstand', 'A table and a tin', 'The saint and the sausages'],
  alibi: ['Where you were on Thursday', 'You had supper with him', 'It is a small lie'],
};
