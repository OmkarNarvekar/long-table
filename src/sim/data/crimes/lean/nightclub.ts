// Cut in on a club. (A crime: see ../kit.ts.)
import { Lean } from '../kit';

export const nightclub = new Lean({
  key: 'nightclub', label: 'Cut in on a club', noun: 'the club',
  blurb: 'The room at {place} packs two hundred on a Friday, and the man who owns it has been in the business long enough to notice a stranger at the end of the bar with a drink he is not drinking.',
  cat: 'hustle', from: 1934, to: 2019, victim: 'shop',
  place: { night: true, venues: ['nightclub'] },
  crew: [1, 2], roles: ['talker', 'muscle', 'books'], lead: { presence: 0.6, nerve: 0.4 },
  fits: { handsome: 0.06, philanderer: 0.04, spendthrift: 0.03, drinker: 0.03 },
  pay: [800, 5000], heat: 4, danger: 0.08, base: 0.66, respect: 3,
  beats: ['owner_back', 'brawl', 'old_face', 'loose_tongue'],
  ways: [
    { key: 'security', label: 'Offer the owner protection, and a man on the door', hint: 'The room is safer. He pays the invoice with the look of a man at his own funeral.', skill: 'presence', roles: ['muscle'],
      win: [
        'The room was safer from the first night. The owner paid the invoice with the face of a man at his own funeral, and the Friday crowd noticed who stood on the door.',
      ] },
    { key: 'concessions', label: 'Buy the coat-check and the cigarette girls', hint: 'Quiet, legal, and worth more than anyone expects. A contract and a smile.', skill: 'acumen', odds: 0.04, heat: -2,
      win: [
        'The coat-check and the cigarette girls went for a song and a smile. The contract was legal, quiet and worth more than anyone guessed, and the owner thanked you for it.',
      ] },
    { key: 'headliner', label: 'Send the headliner a friend', hint: 'The singer everybody has come to hear has a manager with a weakness for the horses. Offer him a better horse.', skill: 'cunning', odds: 0.02, pay: 1.3, trait: 'handsome',
      win: [
        'The manager had a weakness and you offered him something better. The singer everybody came to hear sang on Friday in your room, and the owner learned of it from the advertisements.',
      ] },
  ],
  mess: [
    'The owner counted the Friday crowd twice, out loud. He was no good at keeping quiet about arithmetic.',
    'A stranger sat at the end of the bar with a drink he never drank, and left a little before the end.',
  ],
  fail: [
    'The owner had friends bigger than you, and one of them sat at the best table on the Friday with a patient smile.',
    'The room was shut for the week. A fire inspector had counted the exits, and every one was in the wrong place.',
  ],
  turns: [
    { key: 'headliner', blurb: 'The owner of {place} has booked a headliner for the weekend. The house will be full Friday and Saturday with a crowd that does not look at who is on the door, and the headliner wants his dressing room painted green.', pay: 1.25 },
    { key: 'debt', blurb: 'The man who owns {place} owes the bank for the roof and the band for the spring. He has stopped sleeping, and now rearranges the tables at four in the morning.', odds: 0.04, note: 'The owner is in debt, and knows it.' },
    { key: 'ballplayer', blurb: 'A famous ballplayer has sat at the corner table at {place} three Saturdays running with a great many friends. The owner would be very sorry to lose him, and has been giving the friends free soup.', pay: 1.1, odds: -0.02 },
    { key: 'supper', label: 'Cut in on a supper club', blurb: 'The supper club at {place} has a band, a floor show and a hat-check girl who sees exactly who comes in with whom. She does not forget. Several husbands have tried to tip her to.', from: 1934, to: 1965, pay: 1.15 },
    { key: 'disco', label: 'Cut in on a disco', blurb: 'They rebuilt the floor at {place} with lights underneath. The crowd comes in at midnight, does not leave until the sun is up, and wears shirts open to the belt in January.', from: 1975, pay: 1.3, heat: 2 },
  ],
  more: [
    { title: 'The other half', text: 'The owner has signed what you put in front of him, and it has put ten years on him, and he has poured himself a brandy. He says that if you want the rest of the place you could have that too. He says it to the brandy.', ways: [0], opts: [
      { label: '"How much for the rest?"', hint: 'He is selling cheap tonight. He may feel different in the morning.', skill: 'presence', base: 0.52, ok: { pay: 1.6 }, bad: { pay: 0.8, heat: 4 }, okText: 'He moved to the coast for his chest. His name is still over the door, because people like the name.', badText: 'By the morning he had slept, and he had a brother who was a lawyer.' },
      { label: '"Half is good manners. Drink up."', hint: 'What he signed, and a man who can look at you.', ok: { fx: 'honour' }, okText: 'He shook hands twice. There is a table by the band that nobody else is ever given.' },
    ] },
  ],
});
