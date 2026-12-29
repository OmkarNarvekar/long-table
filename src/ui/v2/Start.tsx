// The ways in, for v2: the three that begin with nothing come first, and are told as v2 plays them.
import { PATHS, type PathDef, type PathKey } from '../../sim/data/paths';
import { StartScreen } from '../screens/Start';

const TOLD: Partial<Record<PathKey, Partial<PathDef>>> = {
  street: { label: 'Four on a step', line: 'There are four of you, there is a step to sit on, and nobody in the city knows your names. You belong to nobody.', strength: 'Three friends, a name that you choose yourselves, and nights that are your own.', weakness: 'No money, no protection, a policeman who walks past twice a day, and the kids across the street.' },
  boat: { line: 'You came over last month with a cardboard suitcase. You have a room, the rent is due, and half of what people say to you is a noise.', strength: 'Hunger, people from your own village, and nobody has heard of you.', weakness: 'No language, no papers, and a man in a good coat who collects from everybody on the street.' },
  inside: { label: 'Out of the gate', line: 'Coldwater let you out this morning, in shoes that don\'t fit. You have a trade and a reputation, and an officer to see once a month.', strength: 'Any family would give you work today, or you can work for yourself. A cellmate will vouch for you.', weakness: 'One bad month and the parole man sends you back.' },
};
/** The way in for somebody who belongs to nobody, and need never belong to anybody. */
const SHOP = { key: 'shop' as PathKey, label: 'A shop of your own', line: 'You have the keys to a small shop, a loan, and no family but your own. Nobody owns you. You can live a hundred years like that, if you\'re good at it.', strength: 'A trade, a bank that will lend to you, and nothing that a policeman could find.', weakness: 'Somebody polite collects on Fridays, and no one will hit him for you.' } satisfies PathDef;
/** And for somebody who only ever writes down what other people did. */
const BOOKS = { key: 'books' as PathKey, label: 'The accountant', line: 'You have one room, one lamp, and other people\'s books in boxes. Every wrong figure has somebody behind it, and you\'re the one who finds out who.', strength: 'You belong to nobody, and you\'ll come to know what everybody has done. Type a woman\'s name, and you\'ll be a woman.', weakness: 'You can\'t fight, and one day somebody will ask you to write down something that isn\'t so.' } satisfies PathDef;
/** And for somebody who writes down what people promise each other, and is there when they've forgotten. */
const LAW = { key: 'law' as PathKey, label: 'The lawyer', line: 'You have a certificate, two chairs and a room over a bakery. People come up the stairs with something to be written down, and years later they come back with it in their hand.', strength: 'You belong to nobody. What you write is what happens, and people tell you things with the door shut. Type a woman\'s name, and you\'ll be a woman.', weakness: 'Every line that you got wrong is still in somebody\'s drawer, and a family will want a lawyer sooner or later.' } satisfies PathDef;
/** The one whose money it isn't. */
const BANK = { key: 'bank' as PathKey, label: 'The banker', line: 'An old man has left you a very small bank, with two windows and a safe out of a ship. Most of the money isn\'t in it. It\'s in ovens and roofs and boats, because that\'s what a bank is.', strength: 'You belong to nobody, and in ten years half the street will owe you its living. Type a woman\'s name, and you\'ll be a woman.', weakness: 'You never have enough for everybody, and one morning they\'ll all come for it at once.' } satisfies PathDef;
/** The one who leaves something standing. */
const BUILD = { key: 'build' as PathKey, label: 'The builder', line: 'You have a hut, a map and somebody else\'s street. There are six houses in it, and you need all of them, and nobody must know until you\'ve got the last one.', strength: 'You belong to nobody, and what you put up will be there when you aren\'t. Type a woman\'s name, and you\'ll be a woman.', weakness: 'Somebody lives in every one of those houses. And whatever you leave out of a wall stays left out.' } satisfies PathDef;
const FIRST: PathKey[] = ['street', 'boat', 'inside'];
const paths = [...FIRST.map((k) => PATHS.find((p) => p.key === k)!), SHOP, BOOKS, LAW, BANK, BUILD, ...PATHS.filter((p) => !FIRST.includes(p.key))].map((p) => ({ ...p, ...TOLD[p.key] }));

export const V2Start = ({ onStarted }: { onStarted: () => void }) => <StartScreen onStarted={onStarted} paths={paths} sub="From a step on a corner to the head of the table" />;
