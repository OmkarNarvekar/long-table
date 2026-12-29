// What the orders have in common: who asks, how likely it is to be asked of a man in his place, and the words that turn on who the boss is.
import type { Nonsense } from '../../directors/close';
import { NotePart } from '../../directors/parts';
import { above, inLife } from '../../stories/kit';
import { closeKin } from '../../world';
import { Over } from '../people';
import { addWords } from '../say';
import { scenes } from '../scene';
import type { Stage, When } from '../stage';

export const order = scenes({ stamp: 'FROM ABOVE', art: 'envelope' });

/** Orders come to a man who has somebody above him. The lower he is, the more of them there are. */
export const demand = (base: number) => ({ c, you }: Stage) => {
  if (!inLife(you) || !above(c.w, you)) return 0;
  return base * (you.rank === 'associate' ? 1.6 : you.rank === 'soldier' ? 1.3 : you.rank === 'capo' ? 0.8 : 0.4);
};

/** The one who asks (his capo, or failing that the boss: the part is `capo`), the boss, and whether the one who asks is only the messenger.
 *  `seen`: the boss is in it in person, so he has to be about. Otherwise he may be anywhere. */
export const asker = (seen = false) => ({
  capo: new Over('above'),
  boss: new Over('boss', seen ? {} : { anywhere: true }),
  routed: new NotePart((_c, x) => (x.capo === x.boss ? 0 : 1)),
});

/** For somebody close to whoever asks: not one of the player's own, who would not be news to him at the club. */
export const notMine: Nonsense = (p, { w }) => closeKin(w, w.people[w.player.charId]).includes(p);

export const routed: When = (s) => s.x.capo !== s.x.boss;
export const direct: When = (s) => s.x.capo === s.x.boss;

const woman = (s: Stage) => s.p('boss')?.sex === 'f';
addWords({
  ordboss: (s) => (woman(s) ? 'the old lady' : 'the old man'),
  ordsir: (s) => (woman(s) ? "ma'am" : 'sir'),
});
