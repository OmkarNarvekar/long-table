// What people are like at a table. Everybody who's asked has one of these, one other that he can't bear, and one that he gets on with.
import type { HabitKey } from '../types';

export const HABITS: Record<HabitKey, { does: string; card: string; of?: readonly string[] }> = {
  talks: { does: 'never stops talking', card: 'Talks from the soup to the coffee.', of: ['gossip', 'charming', 'trusting'] },
  smokes: { does: 'smokes a cigar all through the fish', card: 'Smokes a cigar all through the fish.', of: ['proud', 'greedy'] },
  prays: { does: 'prays over every plate', card: 'Prays over every plate, and looks round to see who isn\'t.', of: ['devout', 'oldschool'] },
  sings: { does: 'sings after the second glass', card: 'Sings, after the second glass.', of: ['drinker', 'generous'] },
  counts: { does: 'counts what everybody eats', card: 'Counts what everybody eats, and says the price.', of: ['paranoid', 'cautious'] },
  sulks: { does: 'says nothing until somebody asks what\'s wrong', card: 'Says nothing, until somebody asks what\'s wrong.', of: ['vindictive', 'arbitrary'] },
  jokes: { does: 'does impressions', card: 'Does impressions. Some of them are of the people there.', of: ['joker', 'hotblooded', 'cruel'] },
  eats: { does: 'eats off other people\'s plates', card: 'Eats off other people\'s plates.', of: ['merciful', 'humble'] },
};
export const CANT: Record<HabitKey, HabitKey> = { talks: 'sulks', smokes: 'prays', prays: 'jokes', sings: 'counts', counts: 'eats', sulks: 'sings', jokes: 'smokes', eats: 'talks' };
export const LIKES: Record<HabitKey, HabitKey> = { talks: 'jokes', smokes: 'sings', prays: 'sulks', sings: 'talks', counts: 'smokes', sulks: 'eats', jokes: 'eats', eats: 'prays' };
/** What's said between two people who should never have been put together, by the habit that did it. */
export const TROUBLE: Record<HabitKey, string> = {
  talks: '{a} has told {b} about the operation, with a fork.', smokes: '{a} has blown smoke across {b}\'s fish. {b} moved the candle nearer, and then the knife.', prays: '{a} prayed for {b} by name, out loud, and for quite a list of things.', sings: '{a} has begun to sing, and has put an arm round {b}. {b} has taken it off again.',
  counts: '{a} told {b} what the lobster cost. Then {he} told {b} how much of it {b} had left.', sulks: 'Nobody has asked {a} what\'s wrong, so {he} has told {b} that it\'s nothing.', jokes: '{a} has done {b}\'s walk. It was a very good likeness. Half of the table laughed, and then noticed which half they were.', eats: '{a} took a potato off {b}\'s plate, and then the other one.',
};
export const OLD = ['{a} has asked {b} how the family is. Everybody knows how the family is.', '{a} passed the salt to {b} by putting it down just out of reach.', '{b} said something about the old days, and {a} put {his} glass down.'];
export const GOOD = ['{a} and {b} have found out that they had the same schoolteacher, and that they both hated her.', '{a} has written down a recipe for {b}.', '{a} is laughing at something that {b} said, with {his} eyes shut.'];
