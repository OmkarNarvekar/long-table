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
  rises: { label: 'Worth more every year', tip: 'The longer you keep it, the more it would fetch: about 6% a year on top of the usual, for as long as it\'s real.' },
  races: { label: 'It races', tip: 'It wins about once in eight months. Everybody can see where that money came from, so it explains some of what you can\'t.' },
  company: { label: 'Company', tip: 'Everybody at home is fonder of whoever brought it, as long as it lives.' },
  talks: { label: 'It talks', tip: 'It repeats what it hears. It hears what you say.' },
  away: { label: 'Out of the way', tip: 'A day there takes some of the heat off you. Nobody can ask you anything.' },
  public: { label: 'Everybody goes there', tip: 'A day there is good for your standing. People see who\'s with you.' },
  masks: { label: 'Hides who you are', tip: 'On a night that goes badly, it\'s much less likely that anybody could describe your car or your coat.' },
  opens: { label: 'Opens things', tip: 'You get further in, so you bring out about 8% more on a theft or a big score. A second one doesn\'t add to it.' },
  listens: { label: 'Hears them coming', tip: 'On a night that goes badly, you\'re gone sooner, and less of the heat comes home with you.' },
  child: { label: 'For a child', tip: 'It means far more to somebody under fourteen than to anybody else.' },
  love: { label: 'For whoever you married', tip: 'It means far more to your husband or your wife than to anybody else.' },
};
