// The ways that somebody goes behind the backs of people he has agreed a price with, and who would notice each of them.
export interface Cut { key: string; /** What people are saying, that could be this. */ talk: string; /** What whoever was sent sees. */ seen: string; /** A word for it. */ name: string }
export const CUTS: Cut[] = [
  { key: 'late', name: 'Cheaper after six', talk: 'Two women were laughing about it at the tram stop. One said that you only had to know when to go.', seen: 'At ten past six a card went up in the window, with a new price on it. At seven it came down.' },
  { key: 'bag', name: 'One more in the bag', talk: 'Somebody\'s children have been seen eating in the street, and their mother says that she only bought six.', seen: 'It was the right price. There were seven in the bag, and it had been folded over twice.' },
  { key: 'slate', name: 'On the slate, and never asked for', talk: 'A man told his whole queue that there are still people in this street who trust a customer.', seen: '"Pay me when you can," was what was said. Then the book was shut without anything being written in it.' },
  { key: 'seconds', name: 'Sold as spoiled, and nothing wrong with it', talk: 'You heard that somebody has terrible luck with breakages. It\'s every day.', seen: 'There was a basket marked SPOILED, at half price. There was nothing the matter with any of it.' },
  { key: 'back', name: 'Out of the back, by the crate', talk: 'The van that brings yours was seen in the lane last night, going the wrong way, and full.', seen: 'There were four crates in the lane, with the name of a hotel chalked on them. The hotel used to buy from you.' },
];
export interface Eyes { key: string; label: string; hint: string; sees: string[]; no: string }
/** Whoever he could send, and what each of them would notice. */
export const EYES: Eyes[] = [
  { key: 'self', label: 'Go in yourself', hint: 'They know your face, so nobody will offer you anything. But you\'d know a spoiled one from a good one.', sees: ['seconds'], no: 'You were given a chair and a cup of coffee, and charged the full price for both sorts. You had a good look at the shelves while you were there.' },
  { key: 'hand', label: 'Send somebody who works for you, on the way home', hint: 'They finish at six, and go home by the lane.', sees: ['late', 'back'], no: 'The card in the window said what it should at half past six, and there was nothing in the lane but a cat.' },
  { key: 'regular', label: 'Ask one of your customers to do their shopping there', hint: 'Somebody with a family to feed, who counts what they get.', sees: ['bag', 'slate'], no: 'It was the right price, and it was paid for, and there were six.' },
];
