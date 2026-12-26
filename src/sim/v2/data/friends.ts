// What a friend wants, what he is afraid of and what he has not told anybody. Each is a tag with its words, and the nights,
// the split and the silence after a big job all read them. A tag that `strains` makes it harder for him to keep money quiet.
export type FriendTag = string;
export interface Tag { key: FriendTag; line: string; /** what quiets it, for the player's help */ ease?: string; strains?: boolean }

export const WANTS: Tag[] = [
  { key: 'coat', line: 'a camel coat like the one in the window at Brandt\'s', strains: true, ease: 'Let him buy it in the spring, out of honest money.' },
  { key: 'mother', line: 'a doctor for his mother\'s chest', ease: 'Pay the doctor. He will never forget it.' },
  { key: 'girl', line: 'to walk out with a girl whose father owns a shop', strains: true, ease: 'Get him a trade her father can say out loud.' },
  { key: 'car', line: 'a car, any car, so long as it has a horn', strains: true, ease: 'Give him the driving.' },
  { key: 'boss', line: 'to be the one who says what happens', ease: 'Ask him what he thinks, in front of the others.' },
  { key: 'out', line: 'enough to get on a train and not come back', ease: 'Put his share by where he can count it.' },
  { key: 'home', line: 'a door that locks, and a room that nobody else sleeps in', ease: 'Find him a room.' },
  { key: 'respect', line: 'the butcher to call him mister', ease: 'Say his name when you talk to people.' },
  { key: 'brother', line: 'his little brother to stay in school', ease: 'Buy the boy his books.' },
  { key: 'horses', line: 'one afternoon at the track when it all comes in', strains: true, ease: 'Hold his money for him.' },
];
export const FEARS: Tag[] = [
  { key: 'father', line: 'his father\'s belt' }, { key: 'jail', line: 'being locked in: he sleeps with the window open' }, { key: 'water', line: 'the river' }, { key: 'dark', line: 'cellars' },
  { key: 'dogs', line: 'dogs' }, { key: 'laugh', line: 'being laughed at' }, { key: 'blood', line: 'the sight of blood, his own most of all' }, { key: 'alone', line: 'being the one who gets left behind' }, { key: 'priest', line: 'what the priest would say' }, { key: 'heights', line: 'roofs' },
];
export const SECRETS: Tag[] = [
  { key: 'reads', line: 'He cannot read. He holds the paper and waits for somebody to say something.' }, { key: 'sister', line: 'His sister gives her wages to a man on Gaslight Row.' }, { key: 'cop', line: 'His uncle is a policeman across the river.' },
  { key: 'took', line: 'He took two dollars out of the box in the first week, and has been trying to put it back.' }, { key: 'ill', line: 'He coughs into a handkerchief and burns the handkerchief.' }, { key: 'job', line: 'He has been offered honest work, and has not said so.' },
  { key: 'other', line: 'The boys across the street asked him over. He said that he would think about it.' }, { key: 'church', line: 'He tells it all to the priest, with the names changed, and not very much.' }, { key: 'name', line: 'It isn\'t his real name.' }, { key: 'love', line: 'He is in love with your sister, or would be if she looked at him.' },
];
const all = [...WANTS, ...FEARS, ...SECRETS];
export const TAG: Record<FriendTag, Tag> = Object.fromEntries(all.map((t) => [t.key, t]));

/** Standing orders a leader can give his friends. His word holds as far as they respect or fear him. */
export const ORDERS: Record<string, { label: string; hint: string }> = {
  nospend: { label: 'Nobody buys anything', hint: 'No coats, no cars, no rounds of drinks. It keeps a big night quiet, and they grumble.' },
  dayjob: { label: 'Everybody keeps his day job', hint: 'It explains where the money comes from. They are tired at night.' },
  hometell: { label: 'Nobody tells them at home', hint: 'Fewer people know. A man with a wife finds this one hard.' },
  hold: { label: 'I hold the money', hint: 'You pay it out a little at a time. They have to trust you with it.' },
};
