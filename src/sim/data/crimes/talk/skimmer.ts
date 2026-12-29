// Skim the cash machines. (A crime: see ../kit.ts.)
import { Talk } from '../kit';

export const skimmer = new Talk({
  key: 'skimmer', label: 'Skim the cash machines', noun: 'the cards',
  blurb: 'A cash machine outside a bank on {street} reads a card for exactly as long as a device the size of a matchbox needs, and the device goes on the machine without anybody noticing.',
  cat: 'paper', from: 1996, to: 2019, federal: 1995,
  place: { wealthMin: 2 },
  crew: [1, 2], roles: ['mechanic', 'inside', 'eyes'], lead: { cunning: 0.7, acumen: 0.3 },
  fits: { modern: 0.06, sharp: 0.05, patient: 0.04, collegeman: 0.04 },
  pay: [3000, 18000], heat: 5, danger: 0.02, base: 0.62, respect: 3,
  beats: ['watchman', 'loose_tongue', 'agents', 'cop_cousin'],
  ways: [
    { key: 'machine', label: 'A reader on the cash machine, and a camera in a card rack', hint: 'Two days and a thousand cards. The bank sees it in a week.', skill: 'cunning', roles: ['mechanic'],
      win: [
        'A reader on the machine and a camera in a card rack. Two days and a thousand cards, and the bank noticed in a week, by which time you were a long way off.',
      ] },
    { key: 'waiter', label: 'A waiter with a pocket reader', hint: 'He swipes every card twice. He wants a fifth and a move to the day shift.', skill: 'cunning', odds: 0.05, need: 'tip',
      win: [
        'The waiter swiped every card twice, once for the check and once for you. He wanted a fifth and a move to the day shift, and a month later he had both.',
      ] },
    { key: 'shop', label: 'A phone shop that copies every card it is handed', hint: 'A regular business with a very irregular drawer. Next to no risk, and next to no profit.', skill: 'acumen', odds: 0.01, heat: -3, pay: 0.8,
      win: [
        'A phone shop that copied every card it was handed. A regular business with an irregular drawer, hardly any risk, hardly any profit, and a great many numbers.',
      ] },
  ],
  mess: [
    { t: 'A woman at the machine noticed the slot was too wide and told the bank.', ways: ['machine'] },
    'A card was used in three cities on the same day, and a bank in the suburbs called the police.',
    { t: 'A customer asked the waiter why he needed to take the card for a walk.', ways: ['waiter'] },
    { t: "The shop copied its own landlord's.", ways: ['shop'] },
  ],
  fail: [
    { t: 'The bank had a technician at the machine that morning, a patient man with a screwdriver.', ways: ['machine'] },
    { t: 'The waiter was moved to the day shift before he could be paid, and nobody told you.', ways: ['waiter'] },
    { t: 'Somebody had got to that machine first. There was a reader on it already, and it was better than yours.', ways: ['machine'] },
    { t: 'Nobody came to the phone shop. There was another one opposite, with a balloon.', ways: ['shop'] },
    'The bank changed every card in the city that week, with a letter to say how sorry it was.',
  ],
  turns: [
    { key: 'station', blurb: 'A petrol station on {street} has a pump that takes cards from the whole turnpike. Nobody has ever looked inside the card reader, including the owner.', pay: 1.1 },
    { key: 'bar', blurb: 'A bar on {street} has a waiter who is bored and good with his hands. He has been taking the cards out to the back for a look.', odds: 0.03 },
    { key: 'students', blurb: 'The cash machines near the university on {street} serve ten thousand students who have never read a statement. They keep their PINs on their wrists.', pay: 0.9 },
    { key: 'holiday', label: 'Skim the cash machines at the holidays', blurb: "In the week between Christmas and New Year the machines on {street} are used by everybody and checked by nobody, and the bank's repairman is in Florida.", months: [11, 0], pay: 1.3 },
  ],
  more: [
    { title: "The jewellers' machine", text: 'The reader has come off the machine warm, with four hundred cards in it. Round the corner is the machine the jewellers use on a Friday. It is the same make, and the matchbox still has half a battery.', ways: [0], opts: [
      { label: '"Put it on. Twenty minutes."', hint: 'Better cards. Better cameras.', role: 'mechanic', skill: 'discretion', base: 0.5, ok: { pay: 1.8, heat: 3 }, bad: { heat: 11, fx: 'seen' }, okText: 'It took longer to read those twenty minutes than the rest of the week.', badText: 'There was a camera on the awning across the street. It had been put up for the pigeons.' },
      { label: '"Leave it. Fridays have guards."', hint: "Four hundred is a week's work.", ok: {}, okText: 'They do. You passed two of them on the way to the car, sharing a sandwich.' },
    ] },
  ],
});
