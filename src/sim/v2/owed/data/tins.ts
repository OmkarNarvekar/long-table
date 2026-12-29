// Why somebody would leave their money with him, and what they say about it. `to`: who it's for, if they don't come back for it.
export interface Tin { key: string; why: string; says: string; to: 'wife' | 'other' | 'child' | 'mother'; told: string; months: [number, number] }
export const TINS: Tin[] = [
  { key: 'wife', why: 'My wife finds things', says: 'It isn\'t that I don\'t trust her. She finds things. She found my father\'s medal, and it was inside a clock.', to: 'other', told: 'If anything happens, it\'s for {to}. Not for my wife. You\'d have to think of something to tell my wife.', months: [8, 40] },
  { key: 'away', why: 'I might have to go away', says: 'It may be nothing. My lawyer says that it\'s nothing, and he said it very slowly.', to: 'wife', told: 'If they keep me, give {to} some of it every month. Don\'t give it all at once, because of her brother.', months: [10, 50] },
  { key: 'boy', why: 'It\'s for the boy', says: 'He isn\'t to know. He\'d only stop working. When I was his age I\'d have stopped working.', to: 'child', told: 'It\'s for {to}. Not until there\'s something that you\'d be proud to give it for. You\'ll know.', months: [20, 70] },
  { key: 'bank', why: 'I don\'t like banks', says: 'I knew a man who put his money in a bank. He went to look at it, and they said that it wasn\'t there. They said that it was in a street of houses in Ohio.', to: 'mother', told: 'If I\'m not here, my mother gets it. That\'s {to}. She\'ll say that she doesn\'t want it.', months: [8, 60] },
  { key: 'out', why: 'I\'m going to get out', says: 'I\'m not telling anybody else. Another year of this, and then there\'s a place by the sea, with a boat that goes with it. You hold on to it. If I hold on to it, I\'ll spend it on being unhappy.', to: 'other', told: 'If I don\'t get as far as the sea, it\'s for {to}. She thinks that I sell insurance.', months: [12, 40] },
];
export const TIN = Object.fromEntries(TINS.map((t) => [t.key, t])) as Record<string, Tin>;
