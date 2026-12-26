// The ways in, for v2: the three that begin with nothing come first, and are told as v2 plays them.
import { PATHS, type PathDef, type PathKey } from '../../sim/data/paths';
import { StartScreen } from '../screens/Start';

const TOLD: Partial<Record<PathKey, Partial<PathDef>>> = {
  street: { label: 'Four on a step', line: 'There are four of you, there is a step to sit on, and nobody in the city knows your names. You belong to nobody.', strength: 'Three friends, a name that you choose yourselves, and nights that are your own.', weakness: 'No money, no protection, a policeman who walks past twice a day, and the kids across the street.' },
  boat: { line: 'You came over last month with a cardboard suitcase. You have a room, the rent is due, and half of what people say to you is a noise.', strength: 'Hunger, people from your own village, and nobody has heard of you.', weakness: 'No language, no papers, and a man in a good coat who collects from everybody on the street.' },
  inside: { label: 'Out of the gate', line: 'Coldwater let you out this morning, in shoes that don\'t fit. You have a trade and a reputation, and an officer to see once a month.', strength: 'Any family would give you work today, or you can work for yourself. A cellmate will vouch for you.', weakness: 'One bad month and the parole man sends you back.' },
};
const FIRST: PathKey[] = ['street', 'boat', 'inside'];
const paths = [...FIRST.map((k) => PATHS.find((p) => p.key === k)!), ...PATHS.filter((p) => !FIRST.includes(p.key))].map((p) => ({ ...p, ...TOLD[p.key] }));

export const V2Start = ({ onStarted }: { onStarted: () => void }) => <StartScreen onStarted={onStarted} paths={paths} sub="From a step on a corner to the head of the table" />;
