// What a street that likes you is worth, and what one that doesn't costs. Everything that reads goodwill reads it from here.
export const GOOD_FROM = {
  /** How much of a change goes on to what the neighbourhood thinks of the whole outfit. */
  respect: 0.35,
  /** Goodwill at which a street will hide a man, and at which it starts to talk. */
  hides: 25, talks: -25,
  /** What each job does to it at home, by whose money it was: quietly, and loudly. */
  own: [-5, -16], small: [0, 0], coming: [9, 7], firm: [0, 1], crooks: [1, 0], nobody: [0, -1],
} as const;
