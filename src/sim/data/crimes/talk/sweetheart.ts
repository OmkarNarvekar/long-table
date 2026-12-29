// Sign a sweetheart contract. (A crime: see ../kit.ts.)
import { Talk } from '../kit';

export const sweetheart = new Talk({
  key: 'sweetheart', label: 'Sign a sweetheart contract', noun: 'the contract',
  blurb: 'The local is negotiating its contract with the printing houses, and the owners would pay a great deal for a settlement that is signed before the membership reads it.',
  cat: 'paper', from: 1930, to: 1990, rank: 'soldier',
  place: { seat: 'union' },
  crew: [0, 1], roles: ['fixer', 'books'], lead: { presence: 0.6, acumen: 0.4 },
  fits: { connected: 0.06, oldschool: 0.05, collegeman: 0.04 },
  pay: [4000, 22000], heat: 4, danger: 0.03, base: 0.58, respect: 5,
  beats: ['union_agent', 'brawl', 'press', 'honest_man'],
  ways: [
    { key: 'quiet', label: 'A quiet signing, and a bonus for the officers', hint: 'The membership gets what the officers have been given, which is not what they were told.', skill: 'presence',
      win: [
        'A quiet signing and a bonus for the officers. The membership got what the officers had been given, which was not what they were told.',
      ] },
    { key: 'strike', label: 'A strike called, and called off when the owners come to the table', hint: "Everyone has to believe it. The men lose a week's pay for your settlement.", skill: 'nerve', odds: 0.03, pay: 1.2, heat: 3,
      win: [
        "The strike was called, and called off when the owners came to the table. The men lost a week's pay for the settlement, and believed every word of it.",
      ] },
    { key: 'steward', label: 'The shop steward is ours', hint: 'A man on every floor who reports. The contract reads the way he says it will.', skill: 'cunning', odds: 0.03, heat: -2, months: 1,
      win: [
        'The shop steward was ours. He sat on every floor and reported, and the contract read the way he said it would.',
      ] },
  ],
  mess: [
    { t: 'A pressman read the contract in the washroom and said something, and the washroom was full of pressmen.', not: ['hotel', 'drivers', 'docks'] },
    'A reporter at the signing asked about the bonus. Nobody answered.',
    "The president of the local had a new car at the next meeting. He'd parked it round the corner, but it was a small corner.",
  ],
  fail: [
    'The membership read the contract before the signing, every word, and voted it down loud enough to hear in the street.',
    'The owners changed their minds at the last moment, and the officers sat in a room with a pen and nothing to sign.',
  ],
  turns: [
    { key: 'garment', blurb: 'The garment local on {street} is bargaining with the owners of forty small shops. The owners would pay well to have it settled before the pressers read the terms.', pay: 1.1 },
    { key: 'hotel', blurb: "The hotel workers' local on {street} is about to sign for three years. The hotels would like it to be five, and they have sent flowers to the president's wife.", pay: 1.15 },
    { key: 'drivers', label: 'Sign a sweetheart contract for the drivers', blurb: "The truckers' local meets Tuesday to vote on a contract nobody has read. The men who wrote it will not be the men bound by it, and they are buying the beer.", from: 1935, odds: 0.03 },
    { key: 'docks', blurb: "The longshoremen's contract is up for renewal. The shipping lines want it signed before winter, and the men on the pier want to know who got the lunch.", pay: 1.2, heat: 2, odds: -0.03 },
  ],
});
