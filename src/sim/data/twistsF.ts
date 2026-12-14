// More premises, for the kinds and the years that the first ones left thin: so that the board has something else to show them.
import type { Twist } from './jobs';

export const TWISTS_F: Record<string, Twist[]> = {
  payroll: [
    { key: 'foundry', blurb: 'The foundry on {street} pays in envelopes carried over from the bank in a station wagon by a boy and a clerk, and has done since before the war.', odds: 0.03 },
    { key: 'bakery_shift', blurb: 'The big bakery on {street} pays its night shift on Friday at the loading dock, and the paymaster is a woman who knits and has never once looked up.', pay: 0.9 },
    { key: 'bonus', label: 'Take the bonus-day payroll', blurb: 'It is the day the plant on {street} pays its yearly bonus, and the cash room has twice the usual in it and the same two guards.', pay: 1.3, heat: 2 },
  ],
  armored: [
    { key: 'cinemas', blurb: 'The armoured car that does the cinemas on {street} makes its pickup after the last show, and the second guard is always asleep on the seat.', odds: 0.03 },
  ],
  jeweller: [
    { key: 'pearls', blurb: 'A jeweller on {street} has a rope of pearls on a velvet stand in the window by day, and in a tin by night, and the tin is not locked.', odds: 0.03, pay: 1.1 },
  ],
  loft: [
    { key: 'sample', blurb: 'The sample room of a furrier on {street} holds the whole spring line on racks for the buyers who come on Monday, and it has a window onto a fire escape.', pay: 1.1 },
    { key: 'inventory', blurb: 'A furrier on {street} is shut for the annual inventory, and for a week the coats hang in the loft with no watching them but a boy with a pencil.', odds: 0.04 },
    { key: 'liquidation', label: 'Clean out a loft before the sale', blurb: 'A furrier on {street} is going out of business, and the creditors would like to see what is in the loft before the owner sells it.', pay: 0.9, heat: -1 },
  ],
  truck: [
    { key: 'bread', blurb: 'A bread truck leaves {place} at four in the morning with the neighbourhood\'s breakfast on the shelves and the previous day\'s takings in a tin under the seat.', pay: 0.8 },
  ],
  cars: [
    { key: 'showroom', blurb: 'The showroom on {street} has a man who is paid to polish the cars, and who leaves the keys of the demonstrators in a drawer on Saturdays.', odds: 0.03 },
  ],
  pilfer: [
    { key: 'containers', blurb: 'The new container ships stack cargo to the sky, and the crane man at {place} can drop a box wherever he likes and call it an accident.', from: 1966, pay: 1.2 },
  ],
  cards: [
    { key: 'firemen', blurb: 'The firemen\'s benefit on {street} runs a casino night every spring, and the real game starts after the raffle in the back room.', pay: 1.1, odds: 0.02 },
  ],
  afterhours: [
    { key: 'bartenders', blurb: 'The bartenders from the big hotels come off at four with the best tips in the city and nowhere to spend them, so they spend them in a room on {street}.', pay: 1.1 },
    { key: 'newmoney', label: 'Open an after-hours spot for the new money', blurb: 'The young men who made a fortune before thirty want a room where the champagne is warm and nobody looks at the door, and there is a place on {street} with no sign.', from: 1996, pay: 1.35, heat: 2 },
  ],
  book: [
    { key: 'barber', blurb: 'The book in the back room of the barber shop on {street} takes bets on anything with a score, and the barber has been seen with a very large roll.', pay: 1.0 },
    { key: 'bar_book', blurb: 'The book at the end of the bar on {street} is a man with a notebook, a telephone and a limit he has stopped keeping.', odds: 0.03, heat: 1 },
    { key: 'parish_pool', blurb: 'The parish football pool on {street} is the largest in the district, with a priest for a treasurer and not the slightest idea of the odds.', pay: 0.9, heat: -2 },
  ],
  race: [
    { key: 'off_track', label: 'Fix a race for the off-track shops', blurb: 'The off-track betting shop on {street} takes a bet on any horse in the country, and the clerks are paid to know which of them can run.', from: 1971, pay: 1.2 },
  ],
  points: [
    { key: 'scout', blurb: 'A scout for the pro teams has been seen at three games on {street}, talking to the same boy who knows the point spread better than the coach.', pay: 1.1 },
    { key: 'booster', blurb: 'A booster club on {street} has put five thousand on the home team, and the man who runs it has just heard from the coach that the star has a bad knee.', odds: 0.03 },
    { key: 'dorm', blurb: 'The dormitory on {street} has a book run by a sophomore who has begun to lose his nerve, and a roommate who plays guard.', odds: 0.04, pay: 0.85 },
  ],
  strike: [
    { key: 'pressers', blurb: 'The pressers at a shirt factory on {street} have walked out in a body, and the owner would like them walked back in by Monday.', pay: 1.0 },
    { key: 'bakers', blurb: 'The bakers have called a strike on the eve of a feast, and the owner has ten thousand rolls to deliver and nobody to bake them.', pay: 1.2, heat: 1 },
  ],
  torch: [
    { key: 'bankrupt', blurb: 'The owner of {place} has not paid his rent in three months and has bought more insurance than he has ever sold goods.', odds: 0.02 },
    { key: 'landlord', blurb: 'A landlord who owns {place} wants the old building empty and burned by spring, and has found a builder who wants the ground.', pay: 1.2, heat: 2 },
    { key: 'inventory', blurb: 'The stock at {place} is worth less every month it sits there, and the policy on it is worth more.', odds: 0.03 },
  ],
  bustout: [
    { key: 'suppliers', blurb: 'The owner of {place} has a hundred suppliers who each think he is their best customer, and he has no intention of paying a single one of them.', pay: 1.1 },
  ],
  queer: [
    { key: 'church', blurb: 'The Sunday collection on {street} is counted by a sexton who has been told never to look at a bill more closely than a bill deserves.', pay: 0.9 },
    { key: 'tavern', blurb: 'A tavern on {street} is crowded on Saturdays, and the barman is in too much of a hurry to hold a twenty up to the light.', odds: 0.03 },
    { key: 'laundry', blurb: 'A laundry on {street} takes in every bill the neighbourhood owns and gives back change, and the girls at the counter have never once looked.', odds: 0.02, pay: 0.85 },
  ],
  plastic: [
    { key: 'catalogue', blurb: 'The man who prints the catalogue for a mail-order house on {street} has a list of every card number ever quoted on the telephone.', pay: 1.1 },
  ],
  fuel: [
    { key: 'jet', label: 'Run a jet fuel daisy chain', blurb: 'A jet fuel supplier at the airport has paid no tax on three hundred thousand gallons, and has a very good lawyer and a short memory.', pay: 1.3, heat: 2 },
  ],
  guns: [
    { key: 'pawnshop', blurb: 'A pawnbroker on {street} has forty pistols in a trunk that he is not allowed to sell, and a customer who is not allowed to buy.', odds: 0.03 },
  ],
  package: [
    { key: 'deckhand', blurb: 'A deckhand on a liner in the harbour carries a small parcel in his sock on every voyage, and has begun to carry larger ones.', pay: 0.9 },
    { key: 'courier', blurb: 'A courier on a night boat from the south carries one suitcase that he is never to let out of his sight, and he has told a friend which cabin.', odds: 0.04, pay: 1.2 },
  ],
  rail: [
    { key: 'express', blurb: 'The express company\'s car on the night train carries diamonds in the safe, and the clerk who has the key keeps a very regular schedule.', pay: 1.15 },
  ],
  track: [
    { key: 'bookmakers', blurb: 'Before the machines, the bookmakers at {place} paid out in cash from a satchel at the end of the afternoon, and a boy carried the satchel to the cash room.', from: 1920, to: 1934, odds: 0.03 },
  ],
  scrap: [
    { key: 'tin', blurb: 'The cannery on {street} has two tons of tin plate set aside for the war effort and a night man who has a cousin who needs it.', pay: 0.9 },
  ],
  draft: [
    { key: 'trumpet', blurb: 'A boy on {street} who plays the trumpet has been told that the army has plenty of those, and his father has a friend with a doctor\'s stamp.', pay: 0.9 },
  ],
  streetgames: [
    { key: 'racetrack_gate', blurb: 'The crowd going in at the gate of the track is full of men who feel lucky, and a game on the pavement need only look like the next step.', pay: 1.1 },
  ],
};
