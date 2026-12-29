// The jobs in an honest shop. Each goes by something different in a person, and says what a good one is worth. A new one is one more row.
import type { Lift } from '../../../data/shops/kit';
import type { SkillKey } from '../../../types';

export interface PostDef {
  key: string; label: string; at: string; by: SkillKey | 'craft'; tip: string;
  /** What it adds, for somebody from 0 (hopeless) to 1 (as good as there is). */
  lift: (n: number) => Lift;
  /** What a month of it does besides. */
  month?: 'credit' | 'regulars';
}
/** In the order that they're filled when nobody has said. */
export const POSTS: PostDef[] = [
  { key: 'make', label: 'The work itself', at: 'makes it', by: 'craft', tip: 'Whoever makes what you sell, or mends it, or cuts it. It goes by how good they\'ve got at the trade, and that only comes with years. It decides how good your work is, and it\'s who could come up with something of their own.', lift: (n) => ({ good: n * 0.1 }) },
  { key: 'counter', label: 'The counter', at: 'is on the counter', by: 'presence', tip: 'Whoever people talk to. It goes by presence. It brings people in, and the ones that you know by name stay happier.', lift: (n) => ({ draw: n * 0.07 }), month: 'regulars' },
  { key: 'round', label: 'The round', at: 'goes round', by: 'nerve', tip: 'Up the stairs, in the rain, with a parcel. It goes by nerve. It reaches people who\'d never have come in.', lift: (n) => ({ draw: n * 0.04, reach: n * 0.06 }) },
  { key: 'buy', label: 'The buying', at: 'does the buying', by: 'cunning', tip: 'Whoever goes to the market at four and comes back having paid less. It goes by cunning.', lift: (n) => ({ save: n * 0.07 }) },
  { key: 'books', label: 'The books', at: 'keeps the books', by: 'acumen', tip: 'Whoever writes it down. It goes by acumen. Less goes missing, and the bank thinks more of you every month.', lift: (n) => ({ save: n * 0.03, spend: n * 0.02 }), month: 'credit' },
];
export const POST = Object.fromEntries(POSTS.map((p) => [p.key, p])) as Record<string, PostDef>;
