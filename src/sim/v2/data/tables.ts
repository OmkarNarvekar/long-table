// Who sits down with whom. Outfits of the same people have a table of their own for things that are bigger than one outfit.
// Any outfit that holds a corner has a voice there, weighted by its size and its street cred. A new custom is a new row.
import type { Heritage } from '../../types';
import type { KindKey } from './kinds';

export type CommunityKey = 'italian' | 'irish' | 'assoc' | 'bank' | 'sets' | 'cells';
export interface Community { key: CommunityKey; label: string; of: Heritage[]; where: string; custom: string; bark: string; /** What it does about a made man killed without leave. */ blood: 'table' | 'price' | 'tonight' | 'cells' }
export const COMMUNITIES: Record<CommunityKey, Community> = {
  italian: { key: 'italian', label: 'the Italian table', of: ['italian'], where: 'the back of a restaurant with the shutters down', custom: 'One man speaks at a time, by age. The food comes before the subject.', bark: 'We have rules so that we can eat with our backs to the door.', blood: 'table' },
  irish: { key: 'irish', label: 'the Irish table', of: ['irish', 'anglo'], where: 'an upstairs room over a bar, after the wake', custom: 'Everybody shouts, then somebody\'s uncle says what is going to happen.', bark: 'There\'s too many policemen at the funerals, and half of them are related to us.', blood: 'price' },
  assoc: { key: 'assoc', label: 'the elders', of: ['chinese'], where: 'a long room over a shop, with tea going cold', custom: 'Nobody disagrees. Somebody asks a question about the weather, and that is a no.', bark: 'A man should not hold more than he has hands to hold.', blood: 'price' },
  bank: { key: 'bank', label: 'the bankers', of: ['jewish', 'black'], where: 'a dining room with good chairs and a ledger on the sideboard', custom: 'They start with the figures. Most quarrels do not survive the figures.', bark: 'One bad week for one of us is a bad week for all of us.', blood: 'price' },
  sets: { key: 'sets', label: 'the park bench', of: ['puertorican', 'dominican'], where: 'a handball court at noon, with somebody\'s mothers watching', custom: 'Every truce has a last day on it, and everybody knows the day.', bark: 'My cousin lives on your block. Yours lives on mine. Think.', blood: 'tonight' },
  cells: { key: 'cells', label: 'the brothers', of: ['russian', 'albanian', 'colombian'], where: 'a sauna, or a car with the radio on', custom: 'Whoever comes speaks for whoever sent him, and may say so.', bark: 'What two of us do to each other is two men\'s business, until it costs a third.', blood: 'cells' },
};
export const COMMUNITY_KEYS = Object.keys(COMMUNITIES) as CommunityKey[];
export const communityOf = (h: Heritage): CommunityKey => COMMUNITY_KEYS.find((k) => COMMUNITIES[k].of.includes(h)) ?? 'irish';

export type IssueKey = 'narcotics' | 'heat' | 'greed' | 'fixers' | 'border' | 'killing' | 'chair';
export interface Issue { key: IssueKey; label: string; ask: string; who?: CommunityKey[]; kinds?: KindKey[]; against: boolean; yes: string; no: string; passed: string; failed: string }
export const ISSUES: Record<IssueKey, Issue> = {
  narcotics: { key: 'narcotics', label: 'Narcotics', ask: 'Nobody at this table sells it, and nobody who answers to this table sells it.', against: false, yes: 'Keep it out', no: 'Let each man decide', passed: 'It was agreed that nobody would touch it. Four of the men who agreed had it in the car.', failed: 'Each man will decide for himself. Nobody had to be asked how he would decide.' },
  heat: { key: 'heat', label: 'A quarrel that is too loud', ask: '{a} has been making too much noise, and everybody is paying for it. It stops for a season.', who: ['irish', 'italian', 'sets'], against: true, yes: 'Tell them to stop', no: 'Let them have it out', passed: '{a} was told to go home and be quiet until the police had found somebody else to look at.', failed: 'Nobody would say it to {a}\'s face, so nobody has said it.' },
  greed: { key: 'greed', label: 'Holding more than its hands', ask: '{a} holds more places than it has men to look after. It gives one up.', who: ['assoc', 'italian', 'cells'], against: true, yes: 'Make them share', no: 'What a man holds he holds', passed: '{a} gives up a place. The man who proposed it happened to know which.', failed: '{a} keeps what it has. The tea was sent back.' },
  fixers: { key: 'fixers', label: 'Keeping the good fixers', ask: '{a} has a judge and two captains, and has not lent them to anybody. It shares.', who: ['bank', 'irish', 'italian'], against: true, yes: 'Friends are to be shared', no: 'A friend is a friend', passed: '{a} will lend its friends downtown to whoever is at the table, at cost. There was an argument about cost.', failed: '{a}\'s judge stays {a}\'s judge.' },
  border: { key: 'border', label: 'A line on the pavement', ask: '{a} stays on its own side until the end of the season, and so does everybody else.', who: ['sets', 'cells', 'irish'], against: true, yes: 'Draw the line', no: 'It\'s a street, not a map', passed: 'There is a line down the middle of the street, and children are using it for a game.', failed: 'No line. Everybody walked home on whichever side he liked, in groups.' },
  killing: { key: 'killing', label: 'A man killed without leave', ask: '{a} answers for it: a man, or money and ground.', against: true, yes: 'They answer for it', no: 'It is between the two of them', passed: '{a} has to answer for it.', failed: 'It is left to the two of them, which everybody knows how to read.' },
  chair: { key: 'chair', label: 'A chair for somebody new', ask: '{a} has grown up. It is to be spoken to as an equal.', against: false, yes: 'Give them the chair', no: 'Not yet', passed: '{a} has a chair. It is by the kitchen door, and it is a chair.', failed: '{a} can stand for another year.' },
};
