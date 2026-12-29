// What a thing is like, in a word, and what that does. Nothing is only a percentage.
import type { Quality } from '../types';
export const QUALS: Record<Quality, { label: string; tip: string }> = {
  plain: { label: 'Nobody remembers it', tip: 'It can go where it likes. If it was there on a bad night, nobody can say what it looked like.' },
  known: { label: 'Everybody remembers it', tip: 'People talk about it, and that\'s good on a Sunday. After a night\'s work it can be described.' },
  fine: { label: 'Good', tip: 'Proud people see it and sit up. Doormen, bank managers and anybody who came to dinner will treat you as somebody.' },
  warm: { label: 'Warm', tip: 'Somebody at home will stop asking if you\'re cold.' },
  fast: { label: 'Fast', tip: 'It helps on any work that needs a driver.' },
  roomy: { label: 'Roomy', tip: 'When there are goods to bring home you can bring more of them.' },
  hidden: { label: 'Has a place to hide things', tip: 'Goods in it are harder to find, and it helps with smuggling.' },
  quiet: { label: 'Quiet', tip: 'It hardly makes a noise, and hardly anything follows you home.' },
};
