// The law, by the size of who it is looking at; what a policeman wants from a man who talks to him; and the big quiet jobs, with
// the traits that carry one through each of its three tests.
import type { Tier } from '../types';
import type { KindKey } from './kinds';

export const CLIMB: Record<Tier, { who: string; doors: string; line: string }> = {
  4: { who: 'The beat cop', doors: 'The priest, and the ward boss\'s runner', line: 'He has your nickname in a notebook, spelt wrong.' },
  3: { who: 'The sergeant', doors: 'The ward boss, and a clerk at the court', line: 'There is a photograph now. You are the one looking the wrong way.' },
  2: { who: 'The captain, and his squads', doors: 'A judge, through a middleman, and a union', line: 'Somebody has drawn lines between the names.' },
  1: { who: 'Prosecutors, and men from out of town', doors: 'The mayor, the bench, and the governor\'s brother-in-law', line: 'You have a room of your own downtown, with a lock on it.' },
};
export const ERAS: [number, string][] = [[1920, 'A policeman can be bought, and mostly wishes that you would hurry up.'], [1935, 'A clever young prosecutor wants to be governor, and needs a face on the front page.'], [1951, 'Hearings, on television. Your mother has seen your hands.'], [1970, 'One case against the whole of you at once, and years, not months, for the first man who won\'t talk. The Upstairs isn\'t safe any more.'], [1986, 'They have listened to eleven hundred hours of you ordering lunch.'], [2001, 'A telephone knows where you were. It has never lied to anybody.']];
export const NEMESIS: Record<KindKey, string[]> = {
  family: ['A lawyer from the city has bought a very large piece of cardboard, and is pinning all of you to it.', 'They have stopped asking about the one murder. They are asking who gives orders to whom.'],
  combination: ['Two men from the Treasury have taken a desk over the shoe shop, and they bring their own sandwiches.', 'Somebody has asked your bookkeeper what he paid for his boat.'],
  bank: ['Two men from the Treasury have been buying numbers, a dollar at a time, and keeping the slips.', 'They\'ve worked out what you take in a week. They are out by four dollars.'],
  strong: ['A woman who saw something nine years ago isn\'t frightened of you any more.', 'Two people who had forgotten have remembered on the same day.'],
  association: ['Customs opened a crate of teapots, and then opened the teapots.', 'Somebody\'s nephew has been offered a visa.'],
  set: ['They came down the whole block at six in the morning, and took anybody with a hat.', 'Forty police, one street, and a man from the paper to count them.'],
  cells: ['A telephone that should have been thrown in the river was thrown in a bin.', 'They followed one man from a car wash, and then the next one, and then the next.'],
  young: ['The nearest detective has numbers to make by Friday.', 'He\'s heard that you are easy. He has told his wife that it\'ll be a good month.'],
};
/** How they come, told to somebody who has been loud, and to somebody who thought that he hadn't. */
export const SWEEP: { t: string; loud: string; calm: string }[] = [
  { t: 'They came at five, through both doors at once.', loud: 'You have been loud, and they have numbers to make. You have about as long as it takes to climb two flights of stairs.', calm: 'You had thought that they were looking at somebody else. You have about as long as it takes to climb two flights of stairs.' },
  { t: 'It was a Friday, after the banks had shut, so that nobody could get at any money. They had thought of that.', loud: 'They\'d thought of you as well, because you\'ve been hard to miss. You can hear the street door coming off.', calm: 'You\'d have said that they had no reason to think of you at all. You can hear the street door coming off.' },
  { t: 'There were nine of them and one dog. The dog was very good.', loud: 'It hadn\'t been needed, with the noise that you\'ve been making. They\'re on the first landing.', calm: 'It was the dog that was sure of the address. They\'re on the first landing.' },
  { t: 'They had a list. It had been typed.', loud: 'You\'re at the top of it, on account of the noise. They\'re ticking off the doors, and the next one is yours.', calm: 'You\'re on the second page, where you\'d hoped that nobody would get to. The next door is yours.' },
  { t: 'The boy on the corner whistled twice, which means a policeman, and then he went on whistling.', loud: 'That many don\'t come by accident, and the street has been complaining about you for weeks. There\'s one flight of stairs left between you and them.', calm: 'You all looked at each other, to see whose fault it was. There\'s one flight of stairs left between you and them.' },
  { t: 'Somebody knocked, and said that it was about the gas.', loud: 'After the noise that you\'ve been making it takes eleven men to read a meter. You can see their shoes under the door.', calm: 'You haven\'t got gas. You can see the shoes under the door, and there are a great many shoes.' },
  { t: 'A sergeant shouted up the stairs to ask if this was a bad moment. You could hear ten more of them behind him.', loud: 'He said that he could have found the place with his eyes shut, by the noise.', calm: 'It was nothing that you\'d done, he said. He was five short for the month, and you were on his way home.' },
];

export interface BigJob { key: string; label: string; line: string; take: number; from?: number; to?: number; need: 'nerve' | 'cunning' | 'discretion'; sale: string }
export const BIG_JOBS: BigJob[] = [
  { key: 'silk', label: 'The silk train', line: 'Eleven bales, on a siding, for four hours. One guard, and he reads.', take: 2600, to: 1945, need: 'cunning', sale: 'silk' },
  { key: 'payroll', label: 'The cannery payroll', line: 'Two old men carry it across a yard every other Thursday. They stop halfway, for a rest.', take: 3200, to: 1965, need: 'nerve', sale: 'banknotes that somebody has the numbers of' },
  { key: 'stones', label: 'The stone man\'s case', line: 'He takes the four o\'clock train with a sample case, and he has never once looked round.', take: 4200, need: 'discretion', sale: 'loose stones' },
  { key: 'whisky', label: 'The doctor\'s cellar', line: 'A whole cellar, bought before the law changed, and a family away in the mountains.', take: 2400, to: 1933, need: 'cunning', sale: 'nine hundred bottles' },
  { key: 'church', label: 'The bishop\'s silver', line: 'It\'s at the cleaner\'s for one week in Lent. The cleaner is deaf.', take: 3000, need: 'discretion', sale: 'silver with somebody\'s saint on it' },
  { key: 'furs', label: 'The cold room at Brandt\'s', line: 'In July every fur coat in the city is in one room with one door.', take: 3400, to: 1990, need: 'cunning', sale: 'four hundred coats, in August' },
  { key: 'vault', label: 'The jewellers\' exchange, from below', line: 'There is a laundry next door with a cellar. You would have to want to dig.', take: 5200, from: 1950, need: 'nerve', sale: 'everything that forty jewellers own' },
  { key: 'cargo', label: 'The cage at the airfield', line: 'Anything that is worth too much to leave out goes in the cage. The key hangs in the canteen.', take: 5600, from: 1948, need: 'cunning', sale: 'foreign money, in sacks' },
  { key: 'chips', label: 'A lorry of computer parts', line: 'It looks like nothing at all. It\'s worth more than the building it is parked in.', take: 5200, from: 1982, need: 'cunning', sale: 'eleven thousand small green squares' },
  { key: 'paintings', label: 'Three paintings on loan', line: 'They\'re on a wall for six weeks, and the alarm goes off whenever a bus passes, so they have turned it off.', take: 4800, from: 1955, need: 'discretion', sale: 'three very famous paintings' },
  { key: 'ice', label: 'The diamond club', line: 'A room with no windows, on a Friday, when they all go home early to light the candles.', take: 4600, from: 1946, need: 'cunning', sale: 'cut stones, in twists of paper' },
  { key: 'mint', label: 'The coin dealer\'s convention', line: 'Three hundred men with little cases, in a hotel with one lift.', take: 3400, need: 'discretion', sale: 'coins that every dealer knows by sight' },
  { key: 'trackmoney', label: 'The track, on the big day', line: 'The counting room is up a flight of stairs, and there is only one flight.', take: 3800, need: 'nerve', sale: 'eleven sacks of small bills' },
  { key: 'violin', label: 'The violinist\'s violin', line: 'He never lets go of it, except to eat soup.', take: 3600, need: 'discretion', sale: 'a violin with a name of its own' },
  { key: 'liner', label: 'The strongroom on the liner', line: 'She is in port for nineteen hours, and half of the crew will be drunk for fifteen of them.', take: 4400, to: 1968, need: 'cunning', sale: 'a countess\'s necklace, and some other people\'s' },
  { key: 'airmail', label: 'The mail from the bank abroad', line: 'It sits in a cage at the airport from Friday to Monday, behind a man called Gus.', take: 5200, from: 1960, need: 'cunning', sale: 'foreign banknotes, in bricks' },
  { key: 'club', label: 'The members\' safe', line: 'Bookmakers keep their money there, so nobody will ever say how much.', take: 3900, need: 'nerve', sale: 'other bookmakers\' money' },
  { key: 'medicine', label: 'The medicine warehouse', line: 'One pallet is worth a street of houses. It is on wheels.', take: 4300, from: 1985, need: 'discretion', sale: 'a pallet of pills with numbers on the boxes' },
];
/** Which natures carry a man through each test, and which strain it. None of them fails one by itself. */
export const TESTS = {
  night: { label: 'The night', line: 'Few people, no shots, nobody seen.', good: ['patient', 'sharp', 'plain', 'humble'], bad: ['hotblooded', 'slow', 'drinker', 'coward'] },
  sale: { label: 'The sale', line: 'Fast is cheap, and gets noticed. Slow means months of sitting on it.', good: ['patient', 'smooth', 'sharp'], bad: ['greedy', 'trusting', 'gambler'] },
  silence: { label: 'The silence', line: 'Nobody buys a new coat. This is the hard one.', good: ['content', 'humble', 'shy', 'oldschool'], bad: ['spendthrift', 'drinker', 'proud', 'addict'] },
} as const;
export type TestKey = keyof typeof TESTS;
/** What goes wrong in each test, the first time, the second and the third. */
export const STEPS: Record<TestKey, [string[], string[], string[]]> = {
  night: [
    ['{n} is breathing too loudly.', '{n} has the hiccups.', '{n} came in the wrong shoes, and they squeak.'],
    ['{n} has dropped something, and it is still rolling.', '{n} has trodden on a cat, and the cat is telling everybody.', 'The key that {n} had made goes in, and turns, and goes on turning.'],
    ['A light has gone on across the yard, and there is a face in it.', 'Somebody is coming up the stairs, humming.', 'A telephone has rung in the next room, and somebody has picked it up.'],
  ],
  sale: [
    ['{n} wants to know why it is taking so long.', '{n} has been going to look at it at night, with a lamp.', '{n} has been doing the division on a wall, and it comes out too high every time.'],
    ['{n} has told the buyer a price before you did.', '{n} took a little of it to a pawnbroker, to see what would be said. A good deal was said.', '{n} has let two buyers find out about each other.'],
    ['The buyer has a friend, and the friend has a lot of questions.', 'The buyer has guessed where it came from, and has told his wife, for a joke.', 'There was a list in the paper of everything that was taken, and the buyer can read.'],
  ],
  silence: [
    ['{n} has been standing in front of shop windows.', '{n} has asked a tailor what the good cloth costs.', '{n} left a waiter enough to be remembered by.'],
    ['{n} bought a drink for a stranger, and then for the stranger\'s friends.', '{n} has paid the grocer, the landlord and the doctor, all on one Saturday.', '{n} has been telling a whole barber\'s shop that work is for people with no ideas.'],
    ['{n} has bought a car. It\'s yellow.', '{n} has bought a half share in a racehorse, and has named it after the job.', '{n} has bought a round for the whole of a police band.'],
  ],
};
export const GRADES = ['somebody new', 'somebody with a name', 'somebody who would be missed', 'somebody whose picture has been in the paper'];
export const BENCH = ['on a bench by the reservoir', 'in the back pew, during somebody else\'s funeral', 'on the upper deck of the ferry, in the rain', 'at the zoo, by the bears', 'in a cinema in the afternoon, two seats apart', 'in the waiting room of a dentist who\'d gone home', 'among the stuffed birds at the museum', 'under the stand at a football ground, with nobody playing', 'at the far end of the fish market, after the hoses'];
