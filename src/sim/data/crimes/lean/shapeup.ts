// Run the shape-up for a month. (A crime: see ../kit.ts.)
import { Lean } from '../kit';

export const shapeup = new Lean({
  key: 'shapeup', label: 'Run the shape-up for a month', noun: 'the shape-up',
  blurb: 'Every morning at seven, three hundred men stand at the head of {place} with their hats in their hands, waiting to be picked.',
  cat: 'muscle', from: 1920, to: 1960, months: 1,
  place: { docks: true },
  crew: [0, 1], roles: ['muscle'], lead: { presence: 0.8, nerve: 0.2 },
  fits: { offtheboat: 0.06, robust: 0.04, oldschool: 0.04 },
  pay: [500, 1700], heat: 2, danger: 0.04, base: 0.8, respect: 3,
  beats: ['hard_case', 'press'],
  ways: [
    { key: 'kickback', label: 'A dollar a day from every man picked', hint: 'They pay it, because the other thing is going home.', skill: 'presence',
      win: [
        'A dollar a day from every man picked. They paid it with a nod, because the alternative was not being picked, and by the end of the week the dollars were a wall of bills in a cigar box.',
        'The men stood in line at seven in the morning and every one knew the price. Not one argued. The foreman took it with a hand that never closed.',
      ] },
    { key: 'loans', label: 'Loan them money till payday, at the vig', hint: 'More money, and men who owe you.', skill: 'acumen', pay: 1.3, roles: ['books'],
      win: [
        "The men borrowed against next week's pay at the vig, and by the end of the month half the pier owed you. A man who owes you comes to work.",
        'Loans till payday, and nobody was ever more than three days from the next payday, or quite clear of the last one.',
      ] },
  ],
  mess: [
    'A longshoreman said what he thought of it in a bar, and a reporter who drinks there wrote it down.',
    'A priest preached on the shape-up on Sunday, with names and figures.',
  ],
  fail: [
    "The union's man was on the pier that morning with a notebook, and the shape-up was an honest line of men.",
    { t: 'The men did not pay. They stood in the line with their hands in their pockets looking at the ground, all three hundred of them, and nobody was picked.', ways: ['kickback'] },
    { t: 'The parish opened a loan society in the basement that week, at three per cent, with doughnuts.', ways: ['loans'] },
  ],
  turns: [
    { key: 'boss', blurb: "The hiring boss at {place} picks his gangs each morning from the crowd, and his habits have become expensive: a new coat, a girl in Brooklyn, a horse he doesn't talk about.", pay: 1.1 },
    { key: 'fruit', blurb: 'A fruit ship is in at {place}, and the gang that unloads it has to be there by dawn or the fruit turns. By noon the whole pier smells like a bad jam.', pay: 1.25, heat: 1 },
    { key: 'slack', blurb: "There's been no work at {place} for a week, and the men at the head of the pier would pay plenty to be picked. Some of them already have, twice.", months: [0, 1, 2], pay: 1.15, odds: 0.04 },
    { key: 'book', blurb: 'The union has opened a book at {place} for new men, and the man at the desk sells places in it, at a price that goes up when it rains.', pay: 0.9, odds: 0.04 },
  ],
  more: [
    { title: 'The night ship', text: 'The whistle has gone and the men you picked have walked up the gangway. There are sixty left at the head of {place} with their hats in their hands. There is a night ship, says the hiring boss. Nobody has said who picks for it.', opts: [
      { label: '"I pick for it."', hint: "Sixty more, unless it turns out to be somebody else's.", skill: 'presence', base: 0.56, ok: { pay: 1.6 }, bad: { pay: 0.9, fx: 'hurt_crew' }, okText: 'Sixty men paid you for the night, and it did not occur to one of them to ask who you were.', badText: 'The night ship did belong to somebody. He came down the gangway with nine of them.' },
      { label: '"Let them have this one free."', hint: 'It costs you nothing that you had.', ok: { fx: 'standing' }, okText: 'They went up in a line, and every one of them touched his hat to you on the way.' },
    ] },
  ],
});
