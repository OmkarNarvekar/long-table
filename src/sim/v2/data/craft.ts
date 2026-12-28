// The five kinds of night, which work is which, and what a man can learn from a hard one. Each lesson does one thing in the play it
// belongs to (plays/), and some of them go out of date. craft.ts keeps who knows what.
import type { JobCat } from '../../data/jobs';
import type { NightKind } from '../types';

export interface KindDef { label: string; line: string; tip: string; /** How it is said of a crew: 'good at ...' */ at: string }
export const NIGHT: Record<NightKind, KindDef> = {
  in: { label: 'Getting in', line: 'A dark building, room by room.', at: 'getting in and out of places', tip: 'You move through a plan of the place. Every room costs a quarter of an hour, some of them have something in them, and somebody may be walking about. Get what you came for, and get out.' },
  road: { label: 'On the road', line: 'Something on wheels, or on the water.', at: 'work on the road', tip: 'Either you stop something that moves, and you have to pick the right one out of the traffic, or you bring a load home yourself, by one road or another.' },
  lean: { label: 'Leaning on a man', line: 'You, and somebody who\'d sooner not.', at: 'talking to people who don\'t want to be talked to', tip: 'Everybody is afraid of something, and it isn\'t always you. Find out what it is. Too soft and he laughs at you. Too hard and he goes to pieces, and then to the police.' },
  hold: { label: 'Holding a line', line: 'A door, a corner or a gate, until it gets light.', at: 'holding a door', tip: 'You choose who stands where, and people come. Your men\'s nerve runs down as the night goes on, and you have to be standing there at dawn.' },
  talk: { label: 'Talking your way', line: 'One room, one man, and what you tell him.', at: 'talking its way into places', tip: 'He asks, and you answer. Every lie makes him like you better, and he\'ll ask about it again later. You\'ll need to remember what you said.' },
};
/** Which work is which kind of night. Anything that isn't here goes by its category, and what has neither is over in one go. */
export const WORK_KIND: Record<string, NightKind | 'quick'> = {
  bonds: 'quick', gems: 'quick', rail: 'quick', cars: 'quick', pilfer: 'quick', chop: 'quick', crowd: 'quick', boosters: 'quick', x_till: 'quick', x_coinbox: 'quick', x_game: 'quick', collision: 'quick', foreclosure: 'quick',
  armored: 'road', truck: 'road', x_getaway: 'road', tally: 'talk', torch: 'in', x_wire: 'in',
  strike: 'hold', union_vote: 'hold', show: 'hold', x_guard: 'hold', x_door: 'hold', dice: 'hold', rally: 'hold', x_lookout: 'hold', shotgun: 'road', x_carry: 'road',
  fight: 'lean', race: 'lean', points: 'lean', jury: 'lean', inspector: 'lean', licence: 'lean', x_moved: 'lean', x_judge: 'lean', x_coroner: 'lean', nightclub: 'lean', jukebox: 'lean', ballots: 'in', x_tickets: 'in', labels: 'road', taxstamp: 'road', fuel: 'road', knockoffs: 'road',
  book: 'talk', shylock: 'talk', x_sitin: 'talk', x_customs: 'talk', cd_witness: 'lean', body: 'road', escort: 'road',
  h_peace: 'hold', h_men: 'hold', h_guns: 'road', h_find: 'talk',
};
export const CAT_KIND: Record<JobCat, NightKind | 'quick'> = { heist: 'in', theft: 'in', smuggling: 'road', muscle: 'lean', fix: 'talk', paper: 'talk', politics: 'talk', hustle: 'quick', family: 'quick' };
/** Road work where the load is yours already, and the trick is to get it home. The rest is somebody else's truck. */
export const STOPS = new Set(['armored', 'truck']);
export const WET = new Set(['rumrun', 'ferry', 'x_barge']);
/** What the building is, so that the rooms are the right rooms. */
export const PLACE_OF: Record<string, 'office' | 'house' | 'yard' | 'shop'> = {
  payroll: 'office', bank: 'office', bonds: 'office', x_safe: 'office', x_boxes: 'office', x_wire: 'office', ballots: 'office', x_tickets: 'office', track: 'office', stamps: 'office', jeweller: 'shop', pawn: 'shop', loft: 'shop', torch: 'shop', gallery: 'house', x_house: 'house', x_hotel: 'house', x_wine: 'house', x_strip: 'house',
};

export interface Lesson { kind: NightKind; label: string; /** What it does, for the page. */ does: string; /** How it is told, the morning after. */ how: string; from?: number; to?: number }
export const LESSONS = {
  dogs: { kind: 'in', label: 'Dogs like liver', does: 'A dog is only a delay, and never a noise.', how: 'It was {n} who worked out about the liver. Everybody carries some now, in waxed paper, and nobody will sit next to them on the tram.' },
  rounds: { kind: 'in', label: 'A watchman walks the same way every night', does: 'You can see where he is on the plan, from the start.', how: 'He goes round the same way every time, and tries the same door twice. Once you\'ve noticed, you can\'t stop noticing.' },
  boards: { kind: 'in', label: 'Walk at the edges', does: 'Bad floors and light sleepers wake half as often.', how: 'Boards creak in the middle. {n} walks along the skirting now, with both arms out, at home as well.' },
  wires: { kind: 'in', label: 'Follow the wire', does: 'A bell in a doorway makes no noise.', how: 'There\'s a wire, and it goes to a bell, and there\'s a place in between where it goes behind a picture.', to: 1954 },
  panel: { kind: 'in', label: 'The box by the back door', does: 'A modern alarm makes no noise.', how: 'They all buy the same alarm, from the same man, and he always puts the box by the back door. {n} got a look at the number on it.', from: 1950 },
  dial: { kind: 'in', label: 'Safes, by ear', does: 'Anything that\'s locked is open one step sooner.', how: '{n} heard it. Nobody else did. It\'s a very small sound, like somebody putting down a teaspoon in another house.', to: 1962 },
  drill: { kind: 'in', label: 'Where to drill', does: 'Anything that\'s locked is open one step sooner, even a modern one.', how: 'There\'s a place on the left, a hand down from the dial. It took three nights and a brochure from the makers to be sure of it.', from: 1955 },
  marks: { kind: 'road', label: 'How a heavy truck sounds', does: 'You know one more thing about the one that you want.', how: 'A full truck changes down before the hill, and an empty one after. {n} can tell with his eyes shut, and insists on it.' },
  badge: { kind: 'road', label: 'Stand like a policeman', does: 'Being a policeman at the roadside works better.', how: 'It isn\'t the hat. It\'s the feet, and not being in a hurry. {n} has been practising in the kitchen.', to: 1988 },
  springs: { kind: 'road', label: 'How to pack a load', does: 'A bad road breaks nothing.', how: 'Straw, then sacking, then the heavy ones, then more straw. You learned it from what was broken.' },
  lamps: { kind: 'road', label: 'Drive without lights', does: 'It\'s easier to lose somebody who is following you.', how: '{n} drove two miles in the dark with his head out of the window, and it worked, and nobody spoke for some time.' },
  radio: { kind: 'road', label: 'Listen to theirs', does: 'You know which roads the police are on.', how: 'They tell each other where they are, all night long, and anybody with forty dollars can listen.', from: 1955 },
  faces: { kind: 'lean', label: 'Watch his hands', does: 'You can see how far is far enough.', how: 'His face will tell you anything. His hands tell you when to stop.' },
  silence: { kind: 'lean', label: 'Say nothing', does: 'Sitting there quietly does twice as much.', how: 'You stopped talking, by accident, and he filled it. They always fill it.' },
  door: { kind: 'lean', label: 'Leave him his hat', does: 'He keeps it to himself afterwards.', how: 'You handed him his hat on the way out and asked after his mother. It made all the difference to what he said next day, which was nothing.' },
  coffee: { kind: 'hold', label: 'Coffee at two', does: 'Something hot does your men twice as much good.', how: 'It isn\'t the coffee. It\'s that somebody went and got it.' },
  doorway: { kind: 'hold', label: 'Two men in a doorway', does: 'Every place that you hold is harder to take.', how: 'Two men in a doorway are worth five in a street. It took you all night to find the doorway.' },
  boots: { kind: 'hold', label: 'Listen for boots', does: 'You\'re never wrong about where they\'re coming from.', how: 'You can hear which street it is, if everybody shuts up. {n} made everybody shut up.' },
  book: { kind: 'talk', label: 'Write it on your cuff', does: 'You can look at what you\'ve told him.', how: 'You wrote it all on your cuff, and read it when you drank. He thought that you were thirsty.' },
  pause: { kind: 'talk', label: 'Let him answer it himself', does: 'Not answering costs you nothing.', how: 'You were so slow to answer that he did it for you. It was better than anything that you had.' },
  shoes: { kind: 'talk', label: 'Good shoes', does: 'He starts by believing you.', how: 'He looked at your shoes before he looked at you. So did the one before him.' },
  paper: { kind: 'talk', label: 'Headed notepaper', does: 'A big lie goes down better.', how: 'It cost four dollars, for a hundred sheets, with a crest. People stopped asking who you were and started asking how your journey had been.', to: 1992 },
} satisfies Record<string, Lesson>;
export type LessonKey = keyof typeof LESSONS;
export const LESSON = LESSONS as Record<LessonKey, Lesson>;
export const lessonsOf = (k: NightKind) => (Object.keys(LESSON) as LessonKey[]).filter((l) => LESSON[l].kind === k);

export const GRADES: [number, string][] = [[78, 'nobody better'], [58, 'the ones you ask for'], [38, 'good'], [18, 'sound'], [0, 'new to it']];
/** The years when the world moved on, for whom, and how he heard about it. */
export const SHIFTS: { year: number; kinds: NightKind[]; title: string; text: string }[] = [
  { year: 1935, kinds: ['road'], title: 'They have radios in the cars', text: 'It used to be that when you\'d got round the corner you were round the corner. Now the car you\'ve lost can talk to the one that you haven\'t met yet. Everybody who drives at night is having to learn it again.' },
  { year: 1956, kinds: ['in', 'lean'], title: 'The new locks', text: 'The man who sells safes came to show off the new one. {n} put an ear to it, and stood there for some time, and there was nothing to hear. Half of what everybody knows about getting into places was about the old ones.' },
  { year: 1974, kinds: ['in', 'road', 'talk'], title: 'There\'s a camera over the door', text: 'It\'s the size of a shoebox and it looks at everybody the same way. Nobody at the desk needs to remember your face now. There\'s a good deal to learn again, and the ones who\'ll do it quickest are nineteen.' },
  { year: 1994, kinds: ['in', 'talk'], title: 'It\'s all in the machine', text: 'You told a man a very good story, the kind that has bought dinner for thirty years. He listened to all of it, and turned round, and typed your name in.' },
];
