// More premises, for the kinds and the years that the first ones left thin: so that the board has something else to show them.
import type { Twist } from './jobs';

export const TWISTS_F: Record<string, Twist[]> = {
  payroll: [
    { key: 'foundry', blurb: 'The foundry on {street} pays in envelopes. A boy and a clerk bring them from the bank in a station wagon, and have done since before the war, always the same road, always the same bakery stop.', odds: 0.03 },
    { key: 'bakery_shift', blurb: 'The big bakery on {street} pays its night shift on Friday at the loading dock. The paymaster is a woman who knits and has never once looked up.', pay: 0.9 },
    { key: 'bonus', label: 'Take the bonus-day payroll', blurb: 'It is the day the plant on {street} pays its yearly bonus. The cash room holds twice the usual, the same two guards are on the door, and one of them has a cold.', pay: 1.3, heat: 2 },
  ],
  armored: [
    { key: 'cinemas', blurb: 'The armoured car that does the cinemas on {street} makes its pickup after the last show. The second guard is always asleep on the seat, with the picture still going in his head.', odds: 0.03 },
  ],
  jeweller: [
    { key: 'pearls', blurb: 'A jeweller on {street} keeps a rope of pearls on a velvet stand in the window by day and in a tin by night. The tin has a lid and no lock, and he is proud of the lid.', odds: 0.03, pay: 1.1 },
  ],
  loft: [
    { key: 'sample', blurb: 'The sample room of a furrier on {street} holds the whole spring line on racks for the buyers coming Monday. It has a window onto a fire escape, and the fire escape has a loose bolt.', pay: 1.1 },
    { key: 'inventory', blurb: 'A furrier on {street} is shut for the annual inventory. For a week the coats hang in the loft with nobody watching them but a boy with a pencil and a bad cold.', odds: 0.04 },
    { key: 'liquidation', label: 'Clean out a loft before the sale', blurb: 'A furrier on {street} is going out of business. The creditors want to see what is in the loft before the owner sells it, and the owner wants to see it first.', pay: 0.9, heat: -1 },
  ],
  truck: [
    { key: 'bread', blurb: 'A bread truck leaves {place} at four in the morning with the neighbourhood\'s rolls on the shelves and yesterday\'s takings in a tin under the seat. The driver hums.', pay: 0.8 },
  ],
  cars: [
    { key: 'showroom', blurb: 'The showroom on {street} pays a man to polish the cars. On Saturdays he leaves the keys of the demonstrators in a drawer, under a sandwich.', odds: 0.03 },
  ],
  pilfer: [
    { key: 'containers', blurb: 'The new container ships stack cargo to the sky. The crane man at {place} can drop a box wherever he likes and call it an accident, and he has a boat to pay for.', from: 1966, pay: 1.2 },
  ],
  cards: [
    { key: 'firemen', blurb: 'The firemen\'s benefit on {street} runs a casino night every spring. The real game starts after the raffle, in the back room, with the chief dealing.', pay: 1.1, odds: 0.02 },
  ],
  afterhours: [
    { key: 'bartenders', blurb: 'The bartenders from the big hotels come off at four with the best tips in the city and nowhere to spend them. So they spend them in a room on {street}, on each other\'s drinks.', pay: 1.1 },
    { key: 'newmoney', label: 'Open an after-hours spot for the new money', blurb: 'The young men who made a fortune before thirty want a room where the champagne is warm and nobody looks at the door. There is a place on {street} with no sign and a very polite man.', from: 1996, pay: 1.35, heat: 2 },
  ],
  book: [
    { key: 'barber', blurb: 'The book in the back of the barber shop on {street} takes bets on anything with a score. The barber has been seen with a very large roll and a very small haircut.', pay: 1.0 },
    { key: 'bar_book', blurb: 'The book at the end of the bar on {street} is a man with a notebook, a telephone and a limit he stopped keeping in March. He takes bets in pencil.', odds: 0.03, heat: 1 },
    { key: 'parish_pool', blurb: 'The parish football pool on {street} is the biggest in the district. The treasurer is a priest who has no idea of the odds and prays for the underdog.', pay: 0.9, heat: -2 },
  ],
  race: [
    { key: 'off_track', label: 'Fix a race for the off-track shops', blurb: 'The off-track betting shop on {street} takes a bet on any horse in the country. The clerks are paid to know which of them can run, and which of them had oats.', from: 1971, pay: 1.2 },
  ],
  points: [
    { key: 'scout', blurb: 'A scout for the pro teams has been seen at three games on {street}, talking to the same boy. The boy knows the point spread better than the coach does, and is wearing a new coat.', pay: 1.1 },
    { key: 'booster', blurb: 'A booster club on {street} put five thousand on the home team. The man who runs it has just heard from the coach that the star has a bad knee, and he has gone the colour of the cheese.', odds: 0.03 },
    { key: 'dorm', blurb: 'The dormitory on {street} has a book run by a sophomore who is losing his nerve. He has a roommate who plays guard, and the roommate has a girl who talks.', odds: 0.04, pay: 0.85 },
  ],
  strike: [
    { key: 'pressers', blurb: 'The pressers at a shirt factory on {street} walked out in a body. The owner wants them walked back in by Monday, and has said so loudly, over lunch.', pay: 1.0 },
    { key: 'bakers', blurb: 'The bakers called a strike on the eve of a feast. The owner has ten thousand rolls to deliver and nobody to bake them, and his mother is calling from Brooklyn.', pay: 1.2, heat: 1 },
  ],
  torch: [
    { key: 'bankrupt', blurb: 'The owner of {place} has not paid his rent in three months. He has bought more insurance than he ever sold goods, and he sleeps at his brother-in-law\'s.', odds: 0.02 },
    { key: 'landlord', blurb: 'A landlord who owns {place} wants the old building empty and burned by spring. He has found a builder who wants the ground, and the two of them are very friendly at the bar.', pay: 1.2, heat: 2 },
    { key: 'inventory', blurb: 'The stock at {place} is worth less every month it sits on the shelf. The policy on it is worth more, and the owner has started dusting the policy.', odds: 0.03 },
  ],
  bustout: [
    { key: 'suppliers', blurb: 'The owner of {place} has a hundred suppliers who each think he is their best customer. He has no intention of paying a single one, and is ordering more.', pay: 1.1 },
  ],
  queer: [
    { key: 'church', blurb: 'The Sunday collection on {street} is counted by a sexton who was told long ago never to look at a bill harder than a bill deserves.', pay: 0.9 },
    { key: 'tavern', blurb: 'A tavern on {street} is crowded on Saturdays. The barman is in too much of a hurry to hold a twenty up to the light, and the light is bad anyway.', odds: 0.03 },
    { key: 'laundry', blurb: 'A laundry on {street} takes in every bill the neighbourhood owns and gives back change. The girls at the counter have never once looked, and one of them is chewing.', odds: 0.02, pay: 0.85 },
  ],
  plastic: [
    { key: 'catalogue', blurb: 'The man who prints the catalogue for a mail-order house on {street} keeps a list of every card number ever read out over the telephone. He keeps it in a Bible.', pay: 1.1 },
  ],
  fuel: [
    { key: 'jet', label: 'Run a jet fuel daisy chain', blurb: 'A jet fuel supplier at the airport paid no tax on three hundred thousand gallons. He has a very good lawyer and a short memory, and he drives a brand new Lincoln.', pay: 1.3, heat: 2 },
  ],
  guns: [
    { key: 'pawnshop', blurb: 'A pawnbroker on {street} has forty pistols in a trunk he is not allowed to sell. He also has a customer who is not allowed to buy, and a very long afternoon.', odds: 0.03 },
  ],
  package: [
    { key: 'deckhand', blurb: 'A deckhand on a liner in the harbour carries a small parcel in his sock on every voyage. Lately he has taken to larger ones, and walks like a man with a piano.', pay: 0.9 },
    { key: 'courier', blurb: 'A courier on a night boat from the south has one suitcase he must never let out of his sight. He told a friend which cabin, and the friend told a barber.', odds: 0.04, pay: 1.2 },
  ],
  rail: [
    { key: 'express', blurb: 'The express company\'s car on the night train carries diamonds in the safe. The clerk with the key keeps a very regular schedule, down to the minute he eats his pie.', pay: 1.15 },
  ],
  track: [
    { key: 'bookmakers', blurb: 'Before the machines, the bookmakers at {place} paid out in cash from a satchel at the end of the afternoon. A boy carried the satchel to the cash room and whistled the whole way.', from: 1920, to: 1934, odds: 0.03 },
  ],
  scrap: [
    { key: 'tin', blurb: 'The cannery on {street} has two tons of tin plate set aside for the war effort. The night man has a cousin who needs it more, and a truck.', pay: 0.9 },
  ],
  draft: [
    { key: 'trumpet', blurb: 'A boy on {street} plays the trumpet, and has been told the army has plenty of those. His father has a friend with a doctor\'s stamp and a taste for veal.', pay: 0.9 },
  ],
  streetgames: [
    { key: 'racetrack_gate', blurb: 'The crowd going in at the gate of the track is full of men who feel lucky. A game on the pavement need only look like the next step, and a man with a folding table looks like a friend.', pay: 1.1 },
  ],
};
