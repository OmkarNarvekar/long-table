// Rob the track's cash room. (A crime: see ../kit.ts.)
import { BreakIn } from '../kit';

export const track = new BreakIn({
  key: 'track', label: "Rob the track's cash room", noun: 'the track', head: 'Track cash room robbed',
  blurb: 'On a Saturday the Gardens racetrack takes in more in an afternoon than a bank does in a month. It all goes through one room behind the grandstand, where four men in sleeve garters count it with wet thumbs.',
  cat: 'heist', from: 1920, to: 1985,
  place: { venues: ['track'] },
  building: 'office',
  crew: [3, 4], roles: ['gun', 'inside', 'wheelman'], lead: { nerve: 0.5, cunning: 0.5 },
  fits: { gambler: 0.06, veteran: 0.08, raisedinside: 0.06, hardened: 0.06 },
  pay: [9000, 42000], heat: 20, danger: 0.3, base: 0.42, respect: 9,
  beats: ['guards', 'alarm', 'getaway', 'split'],
  ways: [
    { key: 'after', label: 'After the last race, with the crowd going home', hint: 'The cash room door opens for the armoured guards. You are the armoured guards.', skill: 'nerve', roles: ['gun'], heat: 3,
      win: [
        "You were the armoured guards. The cash room opened for you with a smile, and a good part of the afternoon's money left by the stable door in the guards' own bags.",
        'The last race was run, the crowd went home, and the cash room opened for two men in the right uniforms. It closed behind them, quietly, a good deal lighter.',
      ] },
    { key: 'teller', label: 'A teller who has lost his money at the windows', hint: 'He leaves the bolt back and goes home sick. He will be very sick.', skill: 'cunning', odds: 0.1, need: 'tip', heat: -5,
      win: [
        "The teller who'd lost his pay at the windows went home sick at four and left the bolt back as a favour. The cash room was a quiet place for a quarter of an hour.",
        "He had been losing for a year. He went home early with a cough, and the cash room door was the only thing in the building that wasn't locked.",
      ] },
    { key: 'road', label: 'On the service road behind the stables', hint: 'The deposit leaves in an ordinary sedan with a tired driver. Nobody has ever hit it, and he is tired of it.', skill: 'nerve', odds: 0.02, roles: ['wheelman'],
      win: [
        'The deposit left in an ordinary car down the service road behind the stables. Nobody had ever hit it before, so nobody was looking.',
        'The ordinary car with the ordinary driver came down the service road at the ordinary hour, and an ordinary car of a different kind was across it, and that was that.',
      ] },
  ],
  mess: [
    'A stable boy saw a car where no car should be, and what he told the stewards about it was not complimentary.',
    'A bag split on the cinders, and a good deal of the money went the way of the horses.',
  ],
  fail: [
    { t: 'The track changed how it carried the cash that month. The cash room held ledgers and one very surprised clerk, who offered you a cigar.', ways: ['after', 'teller'] },
    { t: 'The last race was run an hour early, the crowd went home in the rain, and every guard they had was in that room.', ways: ['after', 'teller'] },
    { t: "The deposit went out by the front gate that Saturday, in the steward's own car, with the steward's wife sitting on it.", ways: ['road'] },
    { t: 'The car on the service road had four policemen in it, going home from the last race and singing. They stopped singing.', ways: ['road'] },
    'The bags were full of losing tickets. Somebody sweeps them up and saves them for his grandson.',
  ],
  turns: [
    { key: 'derby', label: 'Rob the track on Derby day', blurb: "By the last race on Derby day the whole city has been through {place} and left its savings. The cash room holds a year's profit in canvas bags, and the guards are sunburned and thinking about their suppers.", months: [4, 5], pay: 1.4, heat: 2 },
    { key: 'rain', blurb: 'A week of rain has kept the crowds home and the tellers sour. The cash room at {place} has two guards where there should be four, and one of them is playing solitaire with a deck missing the nine of clubs.', odds: 0.04, pay: 0.8, note: 'The rain has thinned the guards.' },
    { key: 'closing', label: 'Rob the track on closing day', blurb: 'On the last day of the season {place} pays off the trainers, the jockeys and the grooms out of the same room it counts the gate in. It is as busy as a post office, and every man in it is shouting about what he is owed.', months: [8, 9, 10], pay: 1.2 },
    { key: 'sweeper', blurb: 'The old man who sweeps the cash room at {place} on Sunday mornings has a key, a bad hip and a nephew with a sudden interest in locks. He thinks nobody has noticed the nephew.', odds: 0.03 },
    { key: 'totalisator', label: "Rob the track's new machine room", blurb: 'The new totalisator at {place} adds up the bets by machine. The clerk who minds it has a mother in the hospital and a very good idea what the machine could be taught, if somebody paid for the hospital.', from: 1935, odds: -0.02, pay: 1.15 },
    { key: 'bookmakers', blurb: 'Before the machines, the bookmakers at {place} paid out in cash from a satchel at the end of the afternoon. A boy carried the satchel to the cash room and whistled the whole way.', from: 1920, to: 1934, odds: 0.03 },
  ],
});
