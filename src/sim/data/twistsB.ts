// The premises of the old hustles, fixes and muscle: the card game, the fight, the collection and the strike, each of them told as more than one story.
import type { Twist } from './jobs';

export const TWISTS_B: Record<string, Twist[]> = {
  // ---------------------------------------------------------------- hustles
  cards: [
    { key: 'doctors', blurb: 'A dozen doctors, three dentists and a judge play poker every second Wednesday above {place}, for stakes that would shame the neighbourhood.', pay: 1.3, odds: -0.02 },
    { key: 'railmen', blurb: 'The railwaymen are paid on the fifteenth, and by the sixteenth half of them are in the room over {place} with a deck of cards and a wife at home.', from: 1920, to: 1970, pay: 0.85, odds: 0.04 },
    { key: 'sailors', blurb: 'A ship is in with a full crew and a month\'s pay on its back, and the room over {place} has been told.', docks: true, pay: 1.2 },
    { key: 'lodge', blurb: 'The lodge brothers meet on Thursdays above {place}, and every one of them is sure he is the best player at the table.', odds: 0.03 },
    { key: 'furlough', blurb: 'Soldiers on leave with two months\' pay and one night to spend it have found the room over {place}, which is the only one in the district that is open.', from: 1941, to: 1946, pay: 1.25 },
    { key: 'society', blurb: 'A society woman on {street} has put it about that a private game is played above {place}, and men come from the other side of the park to lose in good company.', wealthMin: 3, from: 1930, pay: 1.4, odds: -0.03 },
  ],
  dice: [
    { key: 'procession', blurb: 'The saint is carried down {street} at six, the whole district is on the pavement with its pockets full, and the men of the confraternity will bet on anything that moves.', pay: 1.15 },
    { key: 'fireworks', blurb: 'On the last night of the feast the fireworks go up over {street} at ten, and for forty minutes nobody is looking at anything on the ground.', pay: 1.2, odds: 0.03 },
    { key: 'sausage', blurb: 'The sausage stand on {street} has run a floating crap game behind its grill for six years, and the man who owns it has asked, very politely, for help.', odds: 0.04, pay: 0.9 },
    { key: 'veterans', blurb: 'The veterans of the district play on the feast nights with the last of their pay envelopes, and one of them has been winning rather more than anyone ought.', odds: 0.02, heat: 1 },
  ],
  afterhours: [
    { key: 'band', blurb: 'The band from the Rialto finishes at two and has nowhere to go but the back room on {street}, and the room fills with people who want to hear it.', pay: 1.15 },
    { key: 'waiters', blurb: 'The waiters from the big hotels come off at three and drink until six, and they have the best tips and the worst manners in the city.', from: 1934, to: 1975, pay: 1.05 },
    { key: 'fights', blurb: 'The fights let out at eleven, and every man in the crowd wants somewhere to say what he saw.', from: 1934, to: 1975, odds: 0.03 },
    { key: 'newsroom', blurb: 'The night staff of the morning papers finish at four, and there is a room on {street} where they go to forget what they have written.', pay: 0.9, heat: -1 },
    { key: 'disco', label: 'Run an after-hours disco', blurb: 'The clubs close at four, and the people coming out of them on {street} are not ready to be sensible and have not yet run out of money.', from: 1974, to: 1995, pay: 1.3, heat: 2 },
  ],
  book: [
    { key: 'series', blurb: 'The whole neighbourhood has money on the World Series, and the regular book on {street} has taken more than he can pay if the wrong team wins.', months: [9], pay: 1.3 },
    { key: 'derby', blurb: 'The big race is on Saturday and every kitchen on {street} has a dime on it, and the man who runs the book has gone to see his sister.', months: [4], pay: 1.25 },
    { key: 'radio', blurb: 'The heavyweight bout is on the radio on Friday night, and the whole of {street} has an opinion and a dollar.', from: 1925, to: 1960, pay: 1.1 },
    { key: 'playoffs', blurb: 'The playoffs have started and the office pools on {street} are the biggest in years. Somebody has to hold the money.', from: 1955, pay: 1.1, odds: 0.02 },
    { key: 'parlay', blurb: 'The parlay cards that go round the shops on {street} every Thursday are printed in a basement, and every one of them has a vig.', from: 1950, odds: 0.04, pay: 0.9 },
  ],

  // ---------------------------------------------------------------- fixes
  fight: [
    { key: 'local_hero', blurb: 'The neighbourhood\'s own boy has a fight at the Garden on Friday, and a whole street is going to bet its rent on him, which makes it worth a good deal to somebody that he loses.', pay: 1.3, heat: 3 },
    { key: 'comeback', blurb: 'An old champion is making a comeback on Friday against a kid, and the old man knows it, and has said so to a man who has passed it on.', odds: 0.04, pay: 1.1 },
    { key: 'manager', blurb: 'A manager on {street} owns a fighter and a debt, and the fighter will do what the debt says.', odds: 0.06 },
    { key: 'smoker', label: 'Fix a club smoker', blurb: 'The lodge holds a smoker on Saturday with six bouts, and the third has a fighter who needs a night off.', pay: 0.6, heat: -2, odds: 0.05 },
  ],
  race: [
    { key: 'claiming', blurb: 'A claiming race on a muddy Tuesday has six horses nobody wants and a seventh that somebody does, and the stewards have gone to lunch.', odds: 0.04, pay: 0.8 },
    { key: 'steeple', blurb: 'The steeplechase on Saturday has a rider who has not been paid in a month, and a horse that is better than it looks.', pay: 1.1 },
    { key: 'derby', blurb: 'The big race is the biggest day of the year at the Gardens, and the stewards are never so alert as on a day when everybody is watching.', months: [4, 5], pay: 1.4, odds: -0.05, heat: 2 },
    { key: 'trotters', blurb: 'The trotters at the Gardens on Thursday nights have a driver who drinks and a favourite that needs a long evening.', from: 1920, to: 1965, odds: 0.03 },
  ],
  points: [
    { key: 'bowl', blurb: 'The big bowl game is a week off, and a team that has never been out of the top ten has a centre whose mother is sick.', months: [11, 0], pay: 1.35, heat: 2 },
    { key: 'tournament', blurb: 'The tournament on {street} is on every wire, and the point spread has moved three since Monday, which is how you know that somebody is already working.', pay: 1.15, odds: -0.03 },
    { key: 'referee', blurb: 'A referee in the pro league owes a man a good deal of money, and the man knows somebody.', from: 1955, odds: 0.05 },
  ],

  // ---------------------------------------------------------------- muscle
  collect: [
    { key: 'grocer', blurb: '{victim}\'s grocery on {street} has had a good year, and the loan on the cooler has not been touched in six months.', pay: 1.1 },
    { key: 'widow', blurb: 'A widow on {street} borrowed to bury her husband, and has paid the interest for two years on a principal she has never reduced.', pay: 0.6, heat: -1 },
    { key: 'racing', blurb: '{victim} lost two hundred at the Gardens on Saturday, and says it will keep.', odds: 0.03 },
    { key: 'january', blurb: 'Half the street borrowed for Christmas, and in January half the street has stopped answering the door.', months: [0, 1], pay: 1.25 },
    { key: 'cousin', blurb: 'A man owes the family a thousand, and his cousin sits at the social club every night, and the cousin has been very quiet about it.', pay: 1.2, odds: -0.04 },
  ],
  lesson: [
    { key: 'loudmouth', blurb: '{victim} has been telling the whole of {street} what he thinks of the family, at the top of his voice, in a bar.', odds: 0.03 },
    { key: 'card_game', blurb: '{victim} runs a card game in the back of a shop on {street} and has not been paying a share.', pay: 1.2 },
    { key: 'informer', blurb: '{victim} has been seen talking to a man from the precinct more than once, and was holding a cup of coffee at the time.', heat: 2, odds: -0.03, pay: 1.15 },
    { key: 'bully', blurb: 'A bully on {street} has been taking money from children on their way to school, and the whole street would be grateful.', pay: 0.5, heat: -2, odds: 0.05 },
  ],
  strike: [
    { key: 'dock', blurb: 'The longshoremen at {place} have walked out for a nickel an hour, and the ship in the berth has a perishable cargo.', docks: true, pay: 1.2 },
    { key: 'transit', blurb: 'The mechanics at {place} are out, and the buses are piling up on the street outside with nobody to mend them.', venues: ['garage'], odds: 0.03 },
    { key: 'sitdown', blurb: 'The men at {place} have sat down at their machines and will not go home, and the owner would like them to see reason, quickly and quietly.', from: 1936, to: 1946, pay: 1.25, heat: 2 },
    { key: 'wildcat', blurb: 'A wildcat has started at {place} without the union\'s say, and the union would like it over before the owner starts to wonder what a union is for.', odds: 0.05, heat: -2 },
  ],
  union_vote: [
    { key: 'old_guard', blurb: 'The president of the local has been in for twenty-two years, and he is going to be in for twenty-three, if the right men count the right ballots.', odds: 0.03 },
    { key: 'hall', blurb: 'The nomination meeting at the hall is going to be crowded, and the men with the loudest voices are on the wrong side.', pay: 0.9, heat: 2 },
    { key: 'pensioners', blurb: 'The pensioners of the local still have a vote, and three hundred of them will do whatever the man who brings the bus tells them.', odds: 0.05, heat: -2 },
    { key: 'slate', blurb: 'A slate of young men with college and good intentions is running against the officers, and one of them is very good at speeches.', pay: 1.15, odds: -0.03 },
  ],
  evict: [
    { key: 'rooming', blurb: 'The rooming house on {street} has forty tenants and two bathrooms, and an owner who would like it to have none of the first.', pay: 1.1 },
    { key: 'old_man', blurb: '{victim}, who is eighty-one and has lived on {street} since before the war, will not take any money to leave, and has a sister in the building.', pay: 0.8, odds: -0.04 },
    { key: 'shop_below', blurb: 'The man who owns the shop under the building on {street} wants the flats above it empty for a year, so that the shop can be sold to a chain.', pay: 1.2 },
    { key: 'unsafe', blurb: 'The city has said the building on {street} is unsafe, and a man in a good coat is very sorry about it, and very interested.', odds: 0.04, heat: 1 },
  ],
  shapeup: [
    { key: 'boss', blurb: 'The hiring boss at {place} picks his gangs each morning from the crowd, and his habits have become expensive.', pay: 1.1 },
    { key: 'fruit', blurb: 'A fruit ship is in at {place}, and the gang that unloads it has to be there by dawn or the fruit is lost.', pay: 1.25, heat: 1 },
    { key: 'slack', blurb: 'There has been no work for a week at {place}, and the men at the head of the pier would pay a great deal to be picked.', months: [0, 1, 2], pay: 1.15, odds: 0.04 },
    { key: 'book', blurb: 'The union has opened a book at {place} for new men, and the man at the desk sells places in it.', pay: 0.9, odds: 0.04 },
  ],
  shotgun: [
    { key: 'liquor', blurb: 'A load of rye is crossing two boroughs tonight, and the people who own it want a man on the seat with a gun who is not too fond of the road.', from: 1920, to: 1933, pay: 1.15 },
    { key: 'cash', blurb: 'A truck is moving a night\'s cash from the clubs on {street} to a vault, and the men who pay for it think the police are an extra.', from: 1934, pay: 1.15 },
    { key: 'furs', blurb: 'Furs from a loft on {street} are going to a buyer in the north, and the driver has asked if a man might come along.', odds: 0.03 },
    { key: 'bookmaker', blurb: 'A bookmaker with a very large day wants it at his banker before dark, and there is a man in the district who would like him not to.', pay: 1.25, heat: 2 },
  ],
};
