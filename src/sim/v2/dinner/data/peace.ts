// The peace dinner: its courses, what a person with a gun can't help doing, and why a person without one might do the same.
export const COURSES = ['The ham and the olives', 'The soup', 'The fish', 'The lamb', 'The cheese', 'The coffee'] as const;
export interface Sign { key: string; /** What the waiter says that they all did. */ seen: string; word: string; /** Why somebody might who hasn't a gun. */ why: readonly string[] }
export const SIGNS: readonly Sign[] = [
  { key: 'coat', word: 'Kept a coat on', seen: 'The boy at the door offered to take everybody\'s coat, and these wouldn\'t give theirs up.', why: ['There\'s a hole in the lining, and {he} didn\'t want the boy to see it.', '{He} has a cold. There\'s a mustard plaster under there. You can smell it from here.'] },
  { key: 'dry', word: 'Isn\'t drinking', seen: 'The waiter has been round twice with the good red, and these haven\'t touched it.', why: ['It\'s {his} liver. {He} told you all about it, and drew it on the cloth.', '{He} made a promise to {his} mother in Lent, and forgot to say until when.'] },
  { key: 'hand', word: 'One hand under the table', seen: 'These have been eating with one hand, and the other hasn\'t been seen since the bread.', why: ['It\'s gout. {He} has taken a shoe off, and is holding the foot.', '{He} has got the dog under there. {He}\'s been feeding it all night.'] },
  { key: 'door', word: 'Turned to see the room', seen: 'They\'ve all moved their chairs a bit since they sat down. These moved so as to have the wall behind them.', why: ['There\'s a draught, and {he}\'s sixty if {he}\'s a day.', '{He} only wants to see when the lamb\'s coming.'] },
  { key: 'laugh', word: 'Didn\'t laugh', seen: 'Somebody told the one about the goat. The whole table was crying with laughing, except these.', why: ['{He} asked you afterwards what a goat had to do with it. {He} really hadn\'t understood it.', 'It\'s {his} own joke. {He} has been telling it for years, and somebody else got there first.'] },
  { key: 'full', word: 'Hardly eating', seen: 'These plates went back to the kitchen as they came. The cook has taken it personally.', why: ['{He} ate before {he} came. {He} never trusts anybody\'s fish.', 'It\'s {his} teeth. They\'re new, and they\'re in {his} pocket.'] },
];
/** Nothing explained it. */
export const PLAIN = ['You watched {a} for a whole course. {He} never once looked at {his} plate. You can\'t think of an innocent reason, and you\'ve tried four.', 'You watched {a}. When the waiter dropped a spoon, everybody jumped, and {a} went very still.'];
