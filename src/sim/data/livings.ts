// What people in the city do for a living, and how common each trade is. Everybody who isn't in an outfit, and holds no
// office, gets his work from here (../livings.ts). A weight is how many there are to a hundred or so in an ordinary year;
// `when` is how it rises and falls over the century, and `docks` is what living by the water does to it.

export interface Living {
  /** How common it is among men and among women who work. */
  m?: number; f?: number;
  /** [year, how much of the weight]: read off a straight line between the points, and flat outside them. */
  when?: [number, number][];
  /** In a neighbourhood with piers, and in one without. */
  docks?: [number, number];
  /** How rich the street has to be for it to be common: +1 leans to the good addresses, -1 to the poor ones. */
  leans?: number;
  /** Nobody is taken on younger than this. */
  min?: number;
  /** Heavy work, or work for a wage, that a man puts down in his sixties. */
  wage?: true;
}

export const LIVINGS: Record<string, Living> = {
  // the piers go quiet when the containers come
  dockworker: { m: 11, when: [[1920, 1], [1955, 1], [1980, 0.25], [2019, 0.12]], docks: [2.6, 0.3], leans: -1, wage: true },
  laborer: { m: 11, f: 0.6, when: [[1920, 1.1], [1960, 0.9], [2019, 0.6]], leans: -1, wage: true },
  factory: { m: 14, f: 9, when: [[1920, 1], [1950, 1], [1980, 0.4], [2019, 0.1]], leans: -1, wage: true },
  teamster: { m: 8, when: [[1920, 1], [1970, 1], [2019, 0.7]], min: 18, wage: true },
  driver: { m: 4, f: 0.2, when: [[1920, 0.7], [1950, 1], [2019, 2]], min: 18, wage: true },
  mechanic: { m: 4, when: [[1920, 0.6], [1950, 1.3], [2019, 1.2]], wage: true },
  carpenter: { m: 4, wage: true },
  bricklayer: { m: 3, when: [[1920, 1.2], [1970, 0.8], [2019, 0.6]], leans: -1, wage: true },
  baker: { m: 5, f: 1.2, when: [[1920, 1], [1970, 0.8], [2019, 0.6]] },
  butcher: { m: 3, when: [[1920, 1], [1960, 0.8], [2019, 0.3]] },
  grocer: { m: 3.5, f: 1.5, when: [[1920, 1.1], [1970, 0.7], [2019, 0.8]], min: 20 },
  shopkeeper: { m: 7, f: 5, min: 20 },
  tailor: { m: 4, when: [[1920, 1.2], [1950, 0.7], [1980, 0.25], [2019, 0.12]], min: 18 },
  barber: { m: 3, when: [[1920, 1], [2019, 0.7]], min: 18 },
  hairdresser: { f: 5, when: [[1920, 0.3], [1950, 1], [2019, 1.2]], min: 17 },
  waiter: { m: 4, when: [[1920, 0.9], [1970, 1.2], [2019, 2]], wage: true },
  waitress: { f: 8, when: [[1920, 0.6], [1950, 1.1], [2019, 1.2]], wage: true },
  cook: { m: 3, f: 3, when: [[1920, 0.8], [1970, 1.2], [2019, 2.6]], wage: true },
  doorman: { m: 1.5, when: [[1920, 0.7], [1950, 1], [2019, 1]], leans: 1, min: 20, wage: true },
  watchman: { m: 2, when: [[1920, 0.8], [1980, 1.5], [2019, 2.2]], min: 21, wage: true },
  undertaker: { m: 0.6, min: 22 },
  clerk: { m: 10, f: 17, when: [[1920, 0.9], [1960, 1.3], [2019, 1.8]], leans: 1, wage: true },
  teacher: { m: 1.5, f: 8, when: [[1920, 0.8], [1960, 1.2], [2019, 1.7]], leans: 1, min: 21 },
  nurse: { m: 0.2, f: 6, when: [[1920, 0.7], [1960, 1.2], [2019, 2.2]], min: 19, wage: true },
  seamstress: { f: 17, when: [[1920, 1.1], [1950, 0.9], [1980, 0.45], [2019, 0.12]], leans: -1 },
  maid: { f: 8, when: [[1920, 1.2], [1950, 0.7], [2019, 0.6]], leans: -1, wage: true },
  operator: { f: 5, when: [[1920, 0.9], [1950, 1.2], [1975, 0.4], [1995, 0]], wage: true },
  homemaker: { f: 24, when: [[1920, 1.2], [1955, 1.1], [1985, 0.5], [2019, 0.3]] },
  patrolman: { m: 4.5, f: 0.5, when: [[1920, 1], [2019, 0.8]], min: 21 },
  reporter: { m: 0.5, f: 0.4, min: 21 },
  idle: { m: 3, f: 0.6, when: [[1920, 0.8], [1928, 0.6], [1932, 4], [1938, 2.6], [1943, 0.3], [1965, 0.8], [1976, 2], [2000, 1], [2019, 1]], leans: -1 },
};

/** What a man does for an outfit before he is anybody in it. `like` is the skills that take him that way. */
export interface CrewWork { w: number; like: ('nerve' | 'cunning' | 'acumen' | 'presence' | 'discretion')[]; when?: [number, number][]; min?: number }
export const CREW_WORK: Record<string, CrewWork> = {
  runner: { w: 15, like: ['discretion'], when: [[1920, 1], [1970, 0.9], [1985, 0.4], [2019, 0.3]] },
  enforcer: { w: 18, like: ['nerve'], min: 18 },
  collector: { w: 15, like: ['presence'], min: 18 },
  burglar: { w: 13, like: ['cunning'], when: [[1920, 1], [1990, 0.9], [2019, 0.6]] },
  hijacker: { w: 12, like: ['nerve', 'cunning'], when: [[1920, 1.2], [1980, 1], [2019, 0.6]] },
  earner: { w: 14, like: ['acumen'], min: 18 },
  bookmaker: { w: 7, like: ['acumen'], min: 21 },
  fixer: { w: 3, like: ['presence', 'acumen'], min: 28 },
};
