// The ways in, for v2: the three that begin with nothing, the ones with a trade, and the ones with a family behind them.
import { PATHS, type PathDef, type PathKey } from '../../sim/data/paths';
import { StartScreen, type PathGroup } from '../screens/Start';

const TOLD: Partial<Record<PathKey, Partial<PathDef>>> = {
  street: { label: 'Four on a step', line: 'There are four of you, there is a step to sit on, and nobody in the city knows your names.', strength: 'Three friends, a name that you choose yourselves, and nights that are your own.', weakness: 'No money, no protection, a policeman who walks past twice a day, and the kids across the street.' },
  boat: { line: 'You came over last month with a cardboard suitcase. You have a room, the rent is due, and half of what people say to you is a noise.', strength: 'Hunger, people from your own village, and nobody has heard of you.', weakness: 'No language, no papers, and a man in a good coat who collects from everybody on the street.' },
  inside: { label: 'Out of the gate', line: 'Coldwater let you out this morning, in shoes that don\'t fit. You have a trade and a reputation, and an officer to see once a month.', strength: 'Any family would give you work today, or you can work for yourself. A cellmate will vouch for you.', weakness: 'One bad month and the parole man sends you back.' },
  professional: { label: 'On the take', line: 'You have a respectable job, and you take envelopes. You know where the bodies are filed.' },
};
/** The way in for somebody who belongs to nobody, and need never belong to anybody. */
const SHOP = { key: 'shop' as PathKey, label: 'A shop of your own', line: 'You have the keys to a small shop, a loan, and no family but your own. You can live a hundred years like that.', strength: 'A trade, a bank that will lend to you, and nothing that a policeman could find.', weakness: 'Somebody polite collects on Fridays, and no one will hit him for you.' } satisfies PathDef;
/** And for somebody who only ever writes down what other people did. */
const BOOKS = { key: 'books' as PathKey, label: 'The accountant', line: 'You have one room, one lamp, and other people\'s books in boxes. Every wrong figure has somebody behind it, and you\'re the one who finds out who.', strength: 'You\'ll come to know what everybody has done.', weakness: 'You can\'t fight, and one day somebody will ask you to write down something that isn\'t so.' } satisfies PathDef;
/** And for somebody who writes down what people promise each other, and is there when they've forgotten. */
const LAW = { key: 'law' as PathKey, label: 'The lawyer', line: 'You have a certificate, two chairs and a room over a bakery. People come up the stairs with something to be written down.', strength: 'What you write is what happens, and people tell you things with the door shut.', weakness: 'Every line that you got wrong is still in somebody\'s drawer, and a family will want a lawyer sooner or later.' } satisfies PathDef;
/** The one whose money it isn't. */
const BANK = { key: 'bank' as PathKey, label: 'The banker', line: 'An old man has left you a very small bank. Most of the money isn\'t in it. It\'s in ovens and roofs and boats.', strength: 'In ten years, half the street will owe you its living.', weakness: 'You never have enough for everybody, and one morning they\'ll all come for it at once.' } satisfies PathDef;
/** The one who leaves something standing. */
const BUILD = { key: 'build' as PathKey, label: 'The builder', line: 'You have a hut, a map and somebody else\'s street. There are six houses in it, and you need all of them.', strength: 'What you put up will be there when you aren\'t.', weakness: 'Somebody lives in every one of those houses. And whatever you leave out of a wall stays left out.' } satisfies PathDef;
/** The one who asks the others to come out. */
const HALL = { key: 'hall' as PathKey, label: 'The organiser', line: 'You have forty chairs over a barber\'s shop, and a tin. People from behind locked doors have asked what you\'re going to do.', strength: 'People will stand in the snow for you.', weakness: 'There\'s never enough in the tin. And somebody in a very good hat would like to help.' } satisfies PathDef;
/** The one who asks how they know. */
const PRESS = { key: 'press' as PathKey, label: 'The reporter', line: 'You have the night desk at a newspaper, a telephone, and four hours. Everybody who picks up tells you something.', strength: 'In the morning, everybody has read it.', weakness: 'So has whoever it\'s about. He knows where you work. It\'s printed at the top.' } satisfies PathDef;
const of = (...keys: PathKey[]) => keys.map((k) => ({ ...PATHS.find((p) => p.key === k)!, ...TOLD[k] }));
const GROUPS: PathGroup[] = [
  { title: 'On your own', paths: of('street', 'boat', 'inside') },
  { title: 'With a trade', paths: [SHOP, ...[BOOKS, LAW, BANK, BUILD, HALL, PRESS].map((p) => ({ ...p, either: true }))] },
  { title: 'In a family', paths: of('soldier', 'born', 'married', 'godson', 'recognised', 'professional', 'defector') },
];

export const V2Start = ({ onStarted }: { onStarted: () => void }) => <StartScreen onStarted={onStarted} groups={GROUPS} sub="From a step on a corner to the head of the table" />;
