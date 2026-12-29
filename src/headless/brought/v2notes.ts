// The news of the second edition, and its one explanation at a time, for npm run check:cards.
import type { Cast } from '../../sim/director';
import type { Person } from '../../sim/types';
import type { Ctx } from '../../sim/world';

export const BROUGHT: Record<string, (c: Ctx, p: Person, n: number) => Cast | undefined> = {
  v2_note: () => ({ title: 'Nothing came of it', text: 'It was talked about for a week, and then it was not.' }),
  v2_teach: () => ({ key: 'corner', title: 'How this works, more or less', text: 'Your friend who reads everything explains it to the others with a stick in the dirt.' }),
  v2_month: () => ({ text: 'The envelopes came in on Friday. Nobody was short.' }),
};
