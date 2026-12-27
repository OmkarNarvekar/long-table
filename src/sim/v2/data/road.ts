// What goes by on a road at night, where to stand and wait for it, and the ways home with a load.
/** The marks of a truck: each has its answers, and how the tip says it. `at` is where it can be seen from. */
export interface Mark { key: string; label: string; from?: number; a: string[]; say: string[] }
export const MARKS: Mark[] = [
  { key: 'paint', label: 'Paint', a: ['green', 'black', 'grey', 'red'], say: ['It\'s green', 'It\'s black', 'It\'s grey', 'It\'s red'] },
  { key: 'lamp', label: 'Lamps', a: ['both lamps', 'one lamp out', 'yellow lamps'], say: ['It has both its lamps', 'One of its lamps is out', 'It has yellow lamps'] },
  { key: 'cab', label: 'In the cab', a: ['one man', 'two men', 'a man and a dog'], say: ['There\'s one man in the cab', 'There are two men in the cab', 'He drives with his dog'] },
  { key: 'top', label: 'On the back', a: ['canvas, tied', 'canvas, loose', 'boards'], say: ['The canvas is tied down', 'The canvas is loose', 'It has board sides'] },
  { key: 'sound', label: 'Sound', a: ['low and heavy', 'rattling', 'smooth'], say: ['It\'s heavy, and it sounds it', 'It rattles', 'It runs smoothly'] },
  { key: 'door', label: 'On the door', a: ['a name', 'nothing', 'a painted fish'], say: ['There\'s a name on the door', 'There\'s nothing on the door', 'There\'s a fish painted on the door'] },
];
export const SPOTS = {
  bend: { label: 'The bend by the wall', hint: 'They all slow down for it. It\'s dark, and you can\'t see much of them.', sees: 3, odds: 0.06, noise: 0 },
  cafe: { label: 'Outside the all-night café', hint: 'There\'s a lamp, so you\'ll see all of it. So will the café.', sees: 6, odds: -0.04, noise: 11 },
  bridge: { label: 'The near end of the bridge', hint: 'Nothing can turn round. You\'ll have a fair look at it, and nowhere to run.', sees: 4, odds: 0.14, noise: 5 },
} as const;
export type SpotKey = keyof typeof SPOTS;
export const HOWS = {
  block: { label: 'Put the car across the road', hint: 'It stops. Everybody within a mile hears it stop.', noise: 15 },
  badge: { label: 'Be a policeman', hint: 'A torch, a cap and a slow walk. It\'s quiet, if he believes it.', noise: 3 },
  board: { label: 'Get up on the step while it\'s slow', hint: 'One man with a steady hand, and a word through the window.', noise: 7 },
} as const;
export type HowKey = keyof typeof HOWS;
export const WRONG = ['It was fish. It was forty boxes of fish, and a man who was very frightened. You gave him a cigarette and told him to count to a thousand.', 'It was pianos. You all stood and looked at them.', 'It was full of nuns\' laundry. Nobody has spoken of it since.', 'It was empty. He was on his way to fetch something.'];
export const RIGHT = ['He got down with his hands up, and told you that there was a flask of coffee under the seat. It was very good coffee.', 'That was the one. He handed you the keys, like a man giving up his seat to a lady.', 'He asked if he could keep his hat. You let him keep his hat.'];
export const NOT_STOPPED = ['He didn\'t stop. He put his foot down, and you all found out how quickly you can get into a ditch.', 'He had a brother behind the canvas, and the brother had a shotgun.'];
export const EMPTY_ROAD = 'The road\'s empty, and it\'s been empty for an hour. It was the {nth} one. It must have been. It\'s ten miles off by now.';

export type Trouble = 'police' | 'rough' | 'thieves' | 'none';
export interface Way { name: string; hours: number; what: Trouble; p: number; line: string }
export const WAYS: Way[] = [
  { name: 'The avenue', hours: 0.5, what: 'police', p: 0.42, line: 'Straight through, under all the lamps.' },
  { name: 'The river road', hours: 1, what: 'police', p: 0.24, line: 'One car sits there most nights, behind the billboard.' },
  { name: 'The cemetery lane', hours: 1, what: 'rough', p: 0.45, line: 'Nobody goes that way. There are reasons, and most of them are holes.' },
  { name: 'Behind the gasworks', hours: 1, what: 'thieves', p: 0.3, line: 'Other people know about it too.' },
  { name: 'The long way, by the farms', hours: 2, what: 'none', p: 0.05, line: 'Cows, and more cows.' },
  { name: 'Under the railway', hours: 0.5, what: 'rough', p: 0.36, line: 'It\'s low. You\'ll fit if everybody breathes in.' },
  { name: 'The market streets', hours: 0.5, what: 'thieves', p: 0.34, line: 'Barrows, boys and people who notice what\'s on the back of a truck.' },
  { name: 'Past the precinct', hours: 0.5, what: 'police', p: 0.5, line: 'Nobody would. That\'s what there is to say for it.' },
  { name: 'The quarry track', hours: 1.5, what: 'rough', p: 0.3, line: 'It\'s slow, and it\'s dark, and it goes where it says.' },
];
export const WATERS: Way[] = [
  { name: 'The main channel', hours: 0.5, what: 'police', p: 0.44, line: 'Quick and deep, and the cutter likes it as well.' },
  { name: 'Close in under the far bank', hours: 1, what: 'rough', p: 0.38, line: 'There are rocks. Somebody\'s uncle knew where.' },
  { name: 'Between the islands', hours: 1, what: 'thieves', p: 0.32, line: 'People live out there, and they don\'t farm.' },
  { name: 'Behind the coal barges', hours: 1.5, what: 'none', p: 0.08, line: 'At the speed of a coal barge.' },
  { name: 'Straight across', hours: 0.5, what: 'rough', p: 0.45, line: 'There\'s a wind getting up.' },
  { name: 'Along the piers', hours: 1, what: 'police', p: 0.26, line: 'There\'s a man in a hut. He might be asleep.' },
];
export const KNOWN_TROUBLE: Record<Trouble, string> = { police: 'The police use it.', rough: 'It\'s bad for whatever you\'re carrying.', thieves: 'You won\'t be the only ones out there.', none: 'Nothing ever happens there.' };
export const HAPPENED: Record<Exclude<Trouble, 'none'>, string[]> = {
  police: ['There\'s a car behind you, and it hasn\'t got its lights on. Then it has.', 'A lamp swings out in front of you. You smile at it, and keep going, and it doesn\'t like that.'],
  rough: ['You hit something, and something in the back came loose and hit something else.', 'There was a noise like a piano falling downstairs. Some of what you were bringing isn\'t worth bringing now.'],
  thieves: ['Three men stepped out, with a very old gun and a very new one.', 'Somebody has put a tree in the way. It hasn\'t grown there.'],
};
export const CLEAR = ['Nothing. Just the engine, and somebody humming.', 'Nobody. A cat watched you go by.', 'It was so quiet that everybody began to talk about food.'];
export const FOUGHT = ['There was some shouting, and a tooth, and then you were moving again.', 'They looked at how many of you there were, and wished you good night.'];
export const GAVE = ['They took what they could carry. They were quite polite about it.', 'It cost you some of the load, and one side mirror.'];
export const LOST_THEM = ['Left, left, and left again, and then a yard with a gate. You heard them go by twice.', 'You turned everything off and sat behind a hearse. They went past, and the driver of the hearse winked at you.'];
export const STILL = ['He\'s good. He\'s still there, two lamps back.', 'You went round the block, and he went round it with you.'];
