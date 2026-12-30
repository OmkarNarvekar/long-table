// A crew that has been robbed, looking for whoever did it. {o} is that crew, {n} is the man they gave it to, {b} is whoever is blamed.
import type { Tell } from '../types';

/** What he can tell the people whose ground it is, before he goes. */
export const TELLS: Record<Tell, { label: string; hint: string; tip: string }> = {
  nothing: { label: 'Say nothing', hint: 'It\'s all yours. If they find out, it was an insult as well.', tip: 'They\'ll put a man on it, and he\'ll have a list. You may not be on it.' },
  share: { label: 'Ask, and pay them a fifth', hint: 'Nobody looks for you. They\'ll expect to be asked again.', tip: 'A fifth of whatever it comes to goes to them, and they think better of you for it. They also know what you can do.' },
  lie: { label: 'Ask, and lie about how much', hint: 'You pay on a third of it. Somebody may have counted.', tip: 'It\'s cheap, and most of the time nobody looks. If it gets out you\'ve robbed them and lied to them on the same day.' },
  small: { label: 'Ask to do something small there', hint: 'You\'ve a reason to be on the street, and you\'re the first one they\'ll think of.', tip: 'You pay a few dollars for a few hours. The nights there go better, because nobody asks who you are. If something big goes missing on the same night, they can add up.' },
};
export const GAVE = ['{o} have given it to {n}, who doesn\'t say much and has a list.', '{o} want to know who. {n} has been told to find out, and to take his time.', '{n} is asking about it for {o}. He buys people a drink first.'];
/** How high up the list. */
export const ONLIST: [number, string][] = [[55, 'at the top of it, underlined'], [38, 'near the top'], [22, 'on it'], [10, 'on it, with a question mark'], [0, 'not on it, or in very small writing']];
export const placed = (n: number) => ONLIST.find(([at]) => n >= at)![1];

export const SEEN = ['You stood godfather, across the river, to somebody\'s seventh. There are photographs. You\'re in all of them, holding the baby towards the camera.', 'You danced with the bride\'s grandmother, twice, eleven miles away. She\'ll swear to it. She\'ll swear to it whether anybody asks her or not.', 'You lost forty hands of cards to a priest. He\'s telling everybody.'];
export const ENVELOPE = ['You were there on Friday with what you always bring, on time, with your hat off. You said that it was a terrible thing, and that you didn\'t know what the city was coming to. {n} said that you were a gentleman.', '{n} counted the envelope, and you asked after the ones who had been robbed. You sent a fruit basket. It was a bit much, but they ate it.'];
export const PLANTED = ['There was a glove on the step the next time that {n} looked, with a tailor\'s mark in it. It\'s a tailor who only works for {b}.', 'A matchbook, from the place where {b} play cards. {n} has it in an envelope. He hasn\'t smiled for a week, and he smiled at that.'];
export const UNPLANTED = 'He had already looked behind that door, on Monday, and there was nothing there. Now there\'s a matchbook. {n} is wondering who would do a thing like that.';
export const HELPED = ['You went round with {n} all afternoon, being shocked. In the end it was you who said the name, and you said it as if it hurt you.', 'You told {n} that you\'d heard something, and didn\'t like to say. He gave you a cigar. After the cigar you said it.'];
export const UNHELPED = '{n} let you talk for an hour. Then he said that he hadn\'t told anybody about the skylight, and who had told you?';
export const EARED = ['It cost you a bottle and most of an evening, and then somebody\'s nephew read you the list, moving his lips.', 'One of theirs owes one of yours for a dentist. That was enough.'];
export const OWNED = ['You put it all on the table, and a bit over, and said that you hadn\'t known whose street it was. They looked at the money for a while, and at you for longer. Then somebody fetched a chair.'];

export const NEVER = ['{n} has been given something else to do. {o} had the lock changed, and that was the end of it. Nobody ever knew.', '{o} have decided that it was somebody from out of town. {n} thinks so too. He has never been out of town.', '{n} wrote a list of nine names, and lost the list. {o} haven\'t asked about it since the races started.'];
/** They have settled on somebody else. {v} is one of theirs, and {he} is {v}. */
export const BLAMED = ['{o} have made up their minds. It was {b}. Four men went to see {v} about it on the way home from Mass. {He}\'ll walk again, in time. {He} told them that {he} didn\'t know what they were talking about, and {he} didn\'t.', '{n} gave {o} a name, and the name was {b}. {v} was on {his} own stairs when they found {him}, with a bag of oranges. {He} kept asking them what it was about.', 'It has been settled, over at {o}. It was {b}. They took {v} for a drive, very slowly, and {he} walked home from it without {his} shoes.', '{n} laid it all out on a table for {o}, with matches for the cars. Every match pointed at {b}. {v} was asked about it in an alley, and has two fingers in plaster.'];
export const BLAMED_TITLES = ['They think it was {b}', 'It has been settled, and it was {b}', 'Somebody else has been blamed'];
export const AFTER = ['You\'re the only ones who know. It isn\'t the sort of thing that goes away.', 'It was you, and nobody knows that but you and yours. It\'ll keep.', 'You sent some fruit round, without a card. It was as near as you could go to saying so.'];

/** The things that a street says about a robbery, true or not. {o} is who they point at. */
export const CLUES = ['Somebody saw a van turning round, and it was a van that {o} use for flowers.', 'One of {o} has paid off his tab in three bars.', 'A boy who sweeps for {o} asked what time the shop shut. That was on the Monday.', 'It was done with a car jack, and that\'s how {o} do it.', 'A man was whistling. There\'s a fellow in {o} who whistles.', '{o} were all at the pictures that night, all of them, and they\'ve kept the tickets.', 'The dog didn\'t bark. {o} know that dog.', 'Somebody\'s sister goes about with one of {o}, and she has a new coat.'];
export const TAKEN = ['the money out of four tills', 'a delivery of cigarettes, and the man\'s handcart', 'nineteen coats, on their hangers', 'the week\'s takings, out of the ice box where everybody knew that they were', 'eleven crates of oranges, and the scales', 'every radio in the repair shop, and the notes that said what was wrong with them', 'the collection for somebody\'s funeral, with the jar'];
/** How he hears that his own street has been robbed. {t} is what they took, {h} where, {p} whoever brings it, if there's somebody to bring it. */
export const ROBBED = {
  titles: ['Somebody has robbed your street', 'It was your street this time', 'Somebody came in the night'],
  told: [
    'They took {t}. It was in {h}, while you were having your dinner. {p} came to tell you, still in {his} slippers. {He} didn\'t say that this is what {he} pays you for. {He} said that it looked like rain.',
    '{p} was on your step at six in the morning, with a list. Somebody had been in {h}, and had taken {t}. {He} has written "stolen" at the top of the list, and underlined it.',
    '"I didn\'t hear a thing," said {p}, and said it four times. What {he} didn\'t hear was somebody in {h} taking {t}.',
    'There\'s a broken window in {h}, and {p} is standing in front of it with a broom, telling everybody who passes. They took {t}. {He} looked up at you, and went on sweeping.',
    'It\'s all over {h} by now: somebody has been and taken {t}. {p} asked you, quite politely, what it is that {he} pays for.',
  ],
  alone: [
    'They took {t}. It was in {h}, while you were having your dinner. Nobody has said that this is what they pay you for.',
    'Somebody has been in {h}, and has taken {t}. You heard about it from the man who sells you your paper, and he had heard it from two others.',
    'There was a broken window in {h} this morning, and {t} had gone. The whole street had seen the window. Nobody had seen anything else.',
  ],
  last: ['Everybody is waiting to see what you do. You can ask about it, on The Work page.', 'It wants asking about, and that\'s on The Work page.', 'They\'ll give you a few weeks to find out who it was. You can start on The Work page.'],
};
