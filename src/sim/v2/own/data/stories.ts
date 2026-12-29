// What can be said about money that nobody saw arrive. Each covers so much, costs something, and wears out if it's used too often.
import { He, he, his, nm } from '../../../text';
import { age, houseMembers } from '../../../world';
import { era, free, me, type Person, type World, type Z } from '../../kit';
import { ownOf } from '../state';

export interface StoryDef {
  key: string; label: string; hint: string; tip: string;
  /** How much of it this would explain, and what it takes. */
  covers(w: World): number; costs(w: World, n: number): number;
  /** Months before anybody would believe it again. 0: whenever he likes. */
  rest: number; can?(w: World): string | undefined;
  does?(z: Z, n: number, who?: Person): void; who?(w: World): Person[];
  says(z: Z, who?: Person): string;
}
const loud = (w: World) => ownOf(w).loud;
export const STORIES: StoryDef[] = [
  { key: 'horse', label: 'It was a horse', hint: 'Buy a winning ticket from the man who won.', tip: 'He gets his winnings and a bit over, and you get the ticket. A man can be lucky once in a while. Nobody is lucky every month.', covers: (w) => Math.min(loud(w), era(w, 700)), costs: (_w, n) => n * 0.12, rest: 14,
    says: () => 'He\'d won it on something called Sister Agnes, at nine to one. He asked you to look after the ticket. He\'d had it in his hatband all week. You learned the colours on the way home, in case.' },
  { key: 'uncle', label: 'An uncle died', hint: 'A lawyer finds you an uncle, with a will.', tip: 'It\'s the best there is, and it can be done once in a life. You\'ll need to know what he died of.', covers: (w) => Math.min(loud(w), era(w, 6000)), costs: (w, n) => era(w, 90) + n * 0.05, rest: 9999,
    says: () => 'He was in timber. He never married, and he spoke of you often. The lawyer has a photograph of him, with a moustache, next to some timber. You\'ve got it on the piano, or where a piano would go.' },
  { key: 'tax', label: 'Pay the tax on it', hint: 'As if it was wages. All of it.', tip: 'Once it\'s been taxed it\'s yours, and nobody can ask. They don\'t mind where it came from. They mind if they weren\'t told.', covers: (w) => loud(w), costs: (_w, n) => n * 0.3, rest: 0,
    says: () => 'You put "various" where it asked. The clerk read it, and looked at you, and stamped it. It\'s the most expensive word that you\'ve ever written down.' },
  { key: 'name', label: 'Put it in somebody else\'s name', hint: 'One of the family. It costs nothing, today.', tip: 'If anybody asks, it belongs to somebody who\'s never done anything. The trouble is that it does.', covers: (w) => loud(w), costs: () => 0, rest: 0, can: (w) => (ownOf(w).name ? 'There\'s one lot in somebody\'s name already.' : undefined),
    who: (w) => houseMembers(w, me(w).houseId).filter((p) => p.id !== me(w).id && age(w, p) >= 21 && p.outfitId === null && free(w, p)).slice(0, 6),
    does: (z, n, who) => { if (who) ownOf(z.w).name = { who: who.id, n, day: z.w.day }; }, says: (_z, p) => (p ? `${nm(p)} signed where the lawyer pointed. ${He(p)} asked what it was that ${he(p)} owned, and you told ${p.sex === 'f' ? 'her' : 'him'}, and ${he(p)} laughed. Then ${he(p)} asked if ${he(p)} could have a copy for ${his(p)} drawer.` : '') },
];
