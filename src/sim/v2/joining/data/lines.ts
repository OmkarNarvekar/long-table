// What is said when a gang sits down with a bigger outfit. {n} is whoever talks for them, {he} {him} {his} are that person, {x} is the outfit.
import type { ArgKey, Soft } from '../types';

export const OPENS = [
  '{n} had the chair with its back to the wall. {He} asked if you\'d eaten. You said that you had, and a plate came anyway.',
  'There were three men in the room when you came in, and {n} looked at two of them until they left. "So," {he} said. "All of you."',
  '{n} was doing a crossword, and gave you a word to think about while {he} finished {his} coffee. You got it. {He} wrote in something else.',
  'You\'d counted what you had on the way over, twice. {n} had it on the back of an envelope already, and it was the same number.',
];
export const LUNCH = [
  '{n} had the fish taken away, and a clean cloth put down. "All of you," {he} said. "Then let\'s hear what you think that is."',
  '{n} put {his} fork down, lined it up with the knife, and asked for more bread. "Go on," {he} said. "What would you want for it?"',
];
/** He says yes to all of it. */
export const YES = [
  '{n} put out {his} hand while you were still talking. You\'d rehearsed the rest of it, too.',
  '"Fine," said {n}. {He} sent a boy out for a bottle, and shouted after him to get the other one.',
  '{n} looked at the ceiling and moved {his} lips. "Done," {he} said, and spat on {his} palm like a man selling a horse.',
];
/** Close, and he says so. */
export const NEAR = [
  '"You\'re not far off," said {n}. {He} turned the envelope over and wrote on the clean side.',
  '{n} winced, the way that people do at a tailor\'s. "Nearly," {he} said. "Come down a bit."',
  '"I could sell most of that upstairs," said {n}. "I couldn\'t sell all of it."',
];
/** A long way off. */
export const FAR = [
  '{n} laughed, and then saw that you weren\'t. {He} wiped {his} eyes. "I\'ll tell you what I can do," {he} said.',
  '"Does your mother know that you talk like that?" said {n}. Then {he} gave you a number of {his} own.',
  '{n} asked you to say it again, for a man by the door who hadn\'t heard. The man by the door shook his head.',
];
export const ENDS = [
  '{n} stood up and buttoned {his} coat. "I\'ve got a man coming about a boiler," {he} said, and there was no man, and no boiler.',
  '{n} looked at {his} watch, and then at yours. "Finish your coffee," {he} said. {He} didn\'t wait to see if you did.',
  '"I\'ve enjoyed this," said {n}, putting on {his} hat. "Don\'t come back for a while."',
];
export const LEFT = [
  'You thanked {n} for {his} time, and {he} thanked you for yours. You were halfway down the street before you remembered your scarf.',
  '"No harm done," said {n}. {He} walked you to the door, and asked after your people by name.',
];
export const TAKEN = [
  '"That\'ll do," you said. {n} folded up the envelope and put it in {his} pocket, and that was the paperwork.',
  'You took what was on the table. {n} shook your hand, then everybody else in the room had to do it as well.',
];
export const SOFT: Record<Soft, { word: string; said: string[] }> = {
  money: { word: 'Money. What comes up from you, and what\'s in the box.', said: ['"Everybody brings me friends," said {n}. "Nobody brings me an envelope."', '{n} talked for ten minutes about what a roof costs. {He} had the bill on {him}.'] },
  places: { word: 'Doors. {He} wants people of {his} own behind them.', said: ['"Who\'s got the keys?" said {n}. {He} asked it about each of your places, one at a time.', '{n} has cousins who need something to do. {He} told you their names, and there were a lot of them.'] },
  names: { word: 'Who gets made. {He} doesn\'t want it given away.', said: ['"I waited nine years," said {n}. "I had to drive a man\'s wife to the dentist."', '"There are boys here who\'ve been holding coats since they had hair," said {n}. "What do I say to them?"'] },
  time: { word: 'Time. {He} wants a good look at you all first.', said: ['"I don\'t know you," said {n}. "You seem nice. The last one seemed nice."', '{n} likes to see a man go through a winter before {he} makes up {his} mind. {He} said so twice.'] },
};
/** Something to say for yourself. `yes` is when it goes well. */
export const ARGS: Record<ArgKey, { label: string; hint: string; tip: string; yes: string[]; no: string[] }> = {
  ask: { label: 'Ask what they\'re short of', hint: 'You\'d know what costs you most to ask for. It uses up some patience.', tip: 'There\'s one thing that they care about more than the rest. Asking for it costs half as much again, and giving it up counts for more too.', yes: [], no: [] },
  men: {
    label: 'Tell them what your men can do', hint: 'With one good story, and no names in it.', tip: 'It goes by your nerve and by how well known your men are. If they believe it, you\'re worth more to them.',
    yes: ['You told {n} about the night with the ladder. {He} asked who\'d held it, and wrote that down.', '{n} had heard the story already, and in {his} version there were more of you. You let it stand.'],
    no: ['You told {n} about the night with the ladder. {He}\'d heard it, and in the one {he}\'d heard you fell off.', '"And who was that for?" said {n}. It had been for nothing, really. You could both hear it.'],
  },
  other: {
    label: 'Say that somebody else has asked', hint: 'It\'s better if it\'s true.', tip: 'It goes by your cunning. If you pay another outfit already, or one has sent for you, it\'s easy to believe. If they don\'t believe it, you lose a lot of patience.',
    yes: ['{n} stopped chewing. "Them?" {he} said. "What did they offer you?" You said that it had been a private conversation.', 'You mentioned it on the way to something else. {n} came back to it three times.'],
    no: ['"That\'s funny," said {n}. "I had breakfast with them." {He} let you drink some water.', '{n} picked up the telephone and held it out to you. You looked at it for some time.'],
  },
  friend: { label: 'Have {f} put in a word', hint: 'You\'d owe a favour for it.', tip: 'Somebody of theirs likes you well enough to stand up and say so. It always helps, and it\'s remembered.', yes: ['{f} came in, said that {fhe}\'d known you since you were nobody, and had some of your bread. It helped.', '{f} said four words for you from the doorway. It was the right four.'], no: [] },
  quiet: { label: 'Say nothing, and eat', hint: 'It gives them time to come round.', tip: 'It buys back some patience, once.', yes: ['You ate. {n} talked about {his} knee. By the coffee you were old friends.', 'Nobody said anything for the length of a plate of beans. {n} liked that in a person.'], no: [] },
};
