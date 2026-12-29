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
const FIRST: PathKey[] = ['street', 'boat', 'inside'];
const paths = [...FIRST.map((k) => PATHS.find((p) => p.key === k)!), SHOP, ...PATHS.filter((p) => !FIRST.includes(p.key))].map((p) => ({ ...p, ...TOLD[p.key] }));

export const V2Start = ({ onStarted }: { onStarted: () => void }) => <StartScreen onStarted={onStarted} paths={paths} sub="From a step on a corner to the head of the table" />;
