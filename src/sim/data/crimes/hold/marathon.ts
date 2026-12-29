// Back a dance marathon. (A crime: see ../kit.ts.)
import { Hold } from '../kit';

export const marathon = new Hold({
  key: 'marathon', label: 'Back a dance marathon', noun: 'the marathon',
  blurb: 'A promoter in a loud checked jacket has rented the ballroom on {street} for couples who will shuffle three weeks for a prize. He wants men to mind the doors, the crowd and the prize fund.',
  cat: 'hustle', from: 1928, to: 1935, oneGo: true, months: 1,
  place: { night: true },
  crew: [1, 2], roles: ['talker', 'eyes', 'books'], lead: { presence: 0.6, acumen: 0.4 },
  fits: { handsome: 0.06, gambler: 0.05, greedy: 0.04, merciful: -0.03 },
  pay: [1200, 5500], heat: 3, danger: 0.03, base: 0.68, respect: 2,
  beats: ['collapse', 'press', 'brawl', 'owner_back'],
  ways: [
    { key: 'gate', label: 'Run the gate and the programmes', hint: 'Half the take is nickels at the door. The other half is the programmes, the sandwiches and the ten-cent coffee.', skill: 'acumen',
      win: [
        'Half the take was nickels at the door and the other half was in the soup kitchen next to it. The gate stood open to the whole district and the cashbox filled in the dark.',
      ] },
    { key: 'favourite', label: 'Fix the winner, and bet on him', hint: 'The couple who go the distance have been chosen. They would like to eat.', skill: 'cunning', odds: 0.04, pay: 1.3, heat: 3,
      win: [
        'The couple who went the distance had been picked the week before. They swayed it out with their eyes shut, and the bets laid on them were paid in the corridor.',
      ] },
    { key: 'sponsors', label: 'Sell the sponsorships twice', hint: 'A shoe polish and a funeral parlour who each think they are the only name on the banner.', skill: 'presence', odds: 0.03, pay: 1.15,
      win: [
        'A shoe polish and a funeral parlour each swore they were the only name on the banner. The banner was a long one, and both paid in full.',
      ] },
  ],
  mess: [
    'A girl fainted in the third week, and a doctor said something to the reporter that did the management no favours.',
    'The prize fund was a thousand dollars in a cashbox, and one man too many had seen the cashbox.',
  ],
  fail: [
    'The fire marshal shut the ballroom on the second night and the couples went home in the rain, on foot, still dancing.',
    'The promoter vanished on the eleventh day with the cashbox, and left forty couples and a band with nothing to be paid.',
  ],
  turns: [
    { key: 'prize', blurb: 'The prize fund is a thousand dollars in a cashbox more people have seen than should have. The promoter has many rivals, a mother-in-law in the front row, and not one lock.', odds: -0.02, pay: 1.2 },
    { key: 'two_promoters', blurb: 'Two promoters have rented the same ballroom for the same week, and each has told the contestants they will be paid. The contestants have started to look at each other, and then at the door.', odds: -0.03, heat: 2 },
    { key: 'rival_hall', blurb: "A roller derby in the next hall takes the marathon's crowd on Saturdays. The promoter would like it to have a very bad week, and has been seen buying a ball of string.", pay: 0.9 },
    { key: 'newsreel', label: 'Back a marathon for the newsreels', blurb: 'A newsreel company is sending a camera to the marathon for the last night. The promoter wants it to film the biggest crowd the city has ever seen, and has hired boys to stand in the doorway and wave.', from: 1929, pay: 1.25 },
    { key: 'crooner', label: 'Back a marathon with a crooner', blurb: 'A famous crooner has promised to dance one turn on the last night. The ballroom on {street} has sold three times as many tickets as it holds, and the fire marshal has been given a very good seat.', from: 1930, pay: 1.3, heat: 2 },
  ],
  more: [
    { title: 'The last two couples', text: "It is the third week and there are two couples left, one of them asleep on each other's shoulders and still moving. The promoter says there's a side bet. A man from the newspapers has put up a purse on which pair goes down first.", opts: [
      { label: '"The redhead and the bus conductor. To stand."', hint: "The newspaper's money. The conductor has been grey since Tuesday.", skill: 'cunning', base: 0.5, ok: { pay: 1.7 }, bad: { pay: 0.6 }, okText: 'They stood for another nineteen hours. Afterwards they were married by the man who sold the programmes, who turned out to be allowed to.', badText: 'The bus conductor went down at noon like a coat off a hook.' },
      { label: '"Give them both the prize, and open a window."', hint: 'It costs you a second purse.', ok: { pay: 0.8, fx: 'mercy' }, okText: "All four of them slept fourteen hours on the floor of the hall, with your men's coats over them." },
    ] },
  ],
});
