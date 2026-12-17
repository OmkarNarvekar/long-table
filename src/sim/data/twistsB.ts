// The premises of the old hustles, fixes and muscle: the card game, the fight, the collection and the strike, each of them told as more than one story.
import type { Twist } from './jobs';

export const TWISTS_B: Record<string, Twist[]> = {
  // ---------------------------------------------------------------- hustles
  cards: [
    { key: 'doctors', blurb: 'Twelve doctors, three dentists and a judge play poker every second Wednesday above {place}. The stakes would embarrass a bookie, and the judge cheats.', pay: 1.3, odds: -0.02 },
    { key: 'railmen', blurb: 'The railwaymen are paid on the fifteenth. By the sixteenth half of them are in the room over {place} with a deck of cards and a wife at home who thinks it is the lodge.', from: 1920, to: 1970, pay: 0.85, odds: 0.04 },
    { key: 'sailors', blurb: 'A ship is in with a full crew and a month\'s pay burning in their pockets, and the room over {place} has been told. Sailors are the best customers. They can\'t add.', docks: true, pay: 1.2 },
    { key: 'lodge', blurb: 'The lodge brothers meet Thursdays above {place}, in aprons, and every one of them is sure he is the best player at the table. Four of them are wrong, and it is not a small table.', odds: 0.03 },
    { key: 'furlough', blurb: 'Soldiers on leave with two months\' pay and one night to spend it have found the room over {place}, the only one in the district still open. They arrive singing.', from: 1941, to: 1946, pay: 1.25 },
    { key: 'society', blurb: 'A society woman on {street} has let it be known that a private game runs above {place}. Men come from the other side of the park to lose in good company, and she gets a cut of the sandwiches.', wealthMin: 3, from: 1930, pay: 1.4, odds: -0.03 },
  ],
  dice: [
    { key: 'procession', blurb: 'At six the saint goes down {street} on eight men\'s shoulders, with dollar bills pinned to his robe. The whole district is on the pavement with its pockets full, and the confraternity will bet on anything that moves, including the saint.', pay: 1.15 },
    { key: 'fireworks', blurb: 'On the last night of the feast the fireworks go up over {street} at ten. For forty minutes nobody is looking at anything below the rooftops, and the women are all saying ooh.', pay: 1.2, odds: 0.03 },
    { key: 'sausage', blurb: 'The sausage stand on {street} has run a floating crap game behind its grill for six years, which would be fine, except now it floats into the wrong hands. The owner smells of onions and asks for help very politely.', odds: 0.04, pay: 0.9 },
    { key: 'veterans', blurb: 'The veterans of the district play on feast nights with the last of their pay envelopes. One of them has been winning more than anybody ought, and he rolls with his left hand.', odds: 0.02, heat: 1 },
  ],
  afterhours: [
    { key: 'band', blurb: 'The band from the Rialto finishes at two and has nowhere to go but the back room on {street}. The room fills with people who want to hear the trumpet, and the trumpet wants a drink.', pay: 1.15 },
    { key: 'waiters', blurb: 'The waiters from the big hotels come off at three and drink until six. They have the best tips in the city and the worst manners, and they hate everybody they served.', from: 1934, to: 1975, pay: 1.05 },
    { key: 'fights', blurb: 'The fights let out at eleven. Every man in the crowd wants somewhere to explain what he saw, and why the referee is a bum.', from: 1934, to: 1975, odds: 0.03 },
    { key: 'newsroom', blurb: 'The night staff of the morning papers finish at four. There is a room on {street} where they go to forget what they wrote, and they drink rye out of coffee cups.', pay: 0.9, heat: -1 },
    { key: 'disco', label: 'Run an after-hours disco', blurb: 'The clubs close at four. The people spilling out onto {street} aren\'t ready to be sensible, haven\'t run out of money, and one of them has lost a shoe.', from: 1974, to: 1995, pay: 1.3, heat: 2 },
  ],
  book: [
    { key: 'series', blurb: 'The whole neighbourhood has money on the World Series, and the regular bookie on {street} has taken more than he can pay if the wrong team wins. He prays to the right one, loudly.', months: [9], pay: 1.3 },
    { key: 'derby', blurb: 'The big race is Saturday and every kitchen on {street} has a dime on it. The man who runs the book has gone to see his sister. He has no sister.', months: [4], pay: 1.25 },
    { key: 'radio', blurb: 'The heavyweight bout is on the radio Friday night, and every window on {street} has a set turned up. Everybody has an opinion and a dollar, and the opinions are worse.', from: 1925, to: 1960, pay: 1.1 },
    { key: 'playoffs', blurb: 'The playoffs have started and the office pools on {street} are the biggest in years. Somebody has to hold the money, and the man who does it will need an honest face.', from: 1955, pay: 1.1, odds: 0.02 },
    { key: 'parlay', blurb: 'The parlay cards that go round the shops on {street} every Thursday are printed in a basement that smells of ink and cat, and every one of them has a vig built in.', from: 1950, odds: 0.04, pay: 0.9 },
  ],

  // ---------------------------------------------------------------- fixes
  fight: [
    { key: 'local_hero', blurb: 'The neighbourhood\'s own boy fights at the Garden on Friday, and a whole street is going to bet its rent on him. That makes it worth a good deal to somebody that he lies down. His mother is bringing a cake.', pay: 1.3, heat: 3 },
    { key: 'comeback', blurb: 'An old champion is making a comeback Friday against a kid, and the old man knows how it ends. He told a man in a bar, who told a man, who told you.', odds: 0.04, pay: 1.1 },
    { key: 'manager', blurb: 'A manager on {street} owns a fighter and a debt, and the fighter does what the debt says. He has the debt framed.', odds: 0.06 },
    { key: 'smoker', label: 'Fix a club smoker', blurb: 'The lodge holds a smoker Saturday with six bouts, and the third has a fighter who could use a night off. And a steak.', pay: 0.6, heat: -2, odds: 0.05 },
  ],
  race: [
    { key: 'claiming', blurb: 'A claiming race on a muddy Tuesday has six horses nobody wants and a seventh that somebody does. The stewards have gone to lunch. Corned beef, the usual.', odds: 0.04, pay: 0.8 },
    { key: 'steeple', blurb: 'The steeplechase on Saturday has a rider who hasn\'t been paid in a month, and a horse better than it looks. The rider looks worse than both.', pay: 1.1 },
    { key: 'derby', blurb: 'The big race is the biggest day of the year at the Gardens. The stewards are never so sharp as on a day when everybody is watching, and they wear their good hats.', months: [4, 5], pay: 1.4, odds: -0.05, heat: 2 },
    { key: 'trotters', blurb: 'The trotters at the Gardens on Thursday nights have a driver who drinks and a favourite that needs a long evening. The driver\'s flask has a horse on it.', from: 1920, to: 1965, odds: 0.03 },
  ],
  points: [
    { key: 'bowl', blurb: 'The big bowl game is a week off. A team that has never been out of the top ten has a centre whose mother is sick, he says, and who wants a doctor for her, and a coat.', months: [11, 0], pay: 1.35, heat: 2 },
    { key: 'tournament', blurb: 'The tournament on {street} is on every wire, and the point spread has moved three since Monday. Somebody is already working it. Somebody always is.', pay: 1.15, odds: -0.03 },
    { key: 'referee', blurb: 'A referee in the pro league owes a man a good deal of money, and the man knows somebody. The referee has started wearing a different tie.', from: 1955, odds: 0.05 },
  ],

  // ---------------------------------------------------------------- muscle
  collect: [
    { key: 'grocer', blurb: '{victim}\'s grocery on {street} has had a good year. He bought a new awning. The loan on the cooler has not been touched in six months, and the cooler hums like a happy man.', pay: 1.1 },
    { key: 'widow', blurb: 'A widow on {street} borrowed to bury her husband, and has paid the interest for two years on a principal she\'s never dented. She brings it in coins, in a handkerchief, and apologises.', pay: 0.6, heat: -1 },
    { key: 'racing', blurb: '{victim} lost two hundred at the Gardens on Saturday, and says it will keep. He says it like a man discussing a ham.', odds: 0.03 },
    { key: 'january', blurb: 'Half the street borrowed for Christmas. In January half the street has stopped answering the door, and the other half is pretending to be the first half.', months: [0, 1], pay: 1.25 },
    { key: 'cousin', blurb: 'A man owes the family a thousand. His cousin sits at the social club every night, drinking anisette and saying nothing, which is more than a cousin should be able to do.', pay: 1.2, odds: -0.04 },
  ],
  lesson: [
    { key: 'loudmouth', blurb: '{victim} has been telling the whole of {street} what he thinks of the family, at the top of his voice, in a bar, standing on a stool.', odds: 0.03 },
    { key: 'card_game', blurb: '{victim} runs a card game in the back of a shop on {street} and hasn\'t kicked up a share. He thinks the family can\'t count.', pay: 1.2 },
    { key: 'informer', blurb: '{victim} has been seen talking to a man from the precinct more than once. Both times he was holding a cup of coffee, and neither time was he drinking it.', heat: 2, odds: -0.03, pay: 1.15 },
    { key: 'bully', blurb: 'A bully on {street} takes money off children on their way to school. He took a boy\'s lunch Tuesday. The whole street would be grateful, and the mothers would bring pie.', pay: 0.5, heat: -2, odds: 0.05 },
  ],
  strike: [
    { key: 'dock', blurb: 'The longshoremen at {place} have walked out over a nickel an hour, and the ship in the berth has a perishable cargo. The smell is already coming up the pier.', docks: true, pay: 1.2 },
    { key: 'transit', blurb: 'The mechanics at {place} are out, and the buses pile up on the street outside with their hoods open and nobody to mend them. The boss stands and looks at them like sick cows.', venues: ['garage'], odds: 0.03 },
    { key: 'sitdown', blurb: 'The men at {place} have sat down at their machines and won\'t go home. They\'re eating sandwiches on the floor. The owner would like them to see reason, quickly and quietly, before the papers get a picture.', from: 1936, to: 1946, pay: 1.25, heat: 2 },
    { key: 'wildcat', blurb: 'A wildcat has started at {place} without the union\'s say. The union would like it finished before the owner starts wondering what a union is for.', odds: 0.05, heat: -2 },
  ],
  union_vote: [
    { key: 'old_guard', blurb: 'The president of the local has been in twenty-two years, and he\'ll be in twenty-three, if the right men count the right ballots. He has a watch from the members, and it stopped.', odds: 0.03 },
    { key: 'hall', blurb: 'The nomination meeting at the hall will be packed, and the men with the loudest voices are on the wrong side. One of them has brought a horn.', pay: 0.9, heat: 2 },
    { key: 'pensioners', blurb: 'The pensioners of the local still have a vote. Three hundred of them will do whatever the man who brings the bus tells them, and they\'ll do it sweetly, for a sandwich.', odds: 0.05, heat: -2 },
    { key: 'slate', blurb: 'A slate of young men with college and good intentions is running against the officers, and one of them is very good at speeches. He says "comrades". Nobody likes it.', pay: 1.15, odds: -0.03 },
  ],
  evict: [
    { key: 'rooming', blurb: 'The rooming house on {street} has forty tenants and two bathrooms, and an owner who would like it to have none of the first and plenty of the second, at a higher rent.', pay: 1.1 },
    { key: 'old_man', blurb: '{victim}, who is eighty-one and has lived on {street} since before the war, won\'t take money to leave. His sister is in the building. So is her parrot, which swears.', pay: 0.8, odds: -0.04 },
    { key: 'shop_below', blurb: 'The man who owns the shop under the building on {street} wants the flats above it empty for a year so the shop can be sold to a chain. The chain sells hosiery, and the owner calls it progress.', pay: 1.2 },
    { key: 'unsafe', blurb: 'The city has declared the building on {street} unsafe. A man in a good camel coat is very sorry about it, and very interested in who owns the lot.', odds: 0.04, heat: 1 },
  ],
  shapeup: [
    { key: 'boss', blurb: 'The hiring boss at {place} picks his gangs each morning from the crowd, and his habits have become expensive: a new coat, a girl in Brooklyn, a horse he doesn\'t talk about.', pay: 1.1 },
    { key: 'fruit', blurb: 'A fruit ship is in at {place}, and the gang that unloads it has to be there by dawn or the fruit turns. By noon the whole pier smells like a bad jam.', pay: 1.25, heat: 1 },
    { key: 'slack', blurb: 'There\'s been no work at {place} for a week, and the men at the head of the pier would pay plenty to be picked. Some of them already have, twice.', months: [0, 1, 2], pay: 1.15, odds: 0.04 },
    { key: 'book', blurb: 'The union has opened a book at {place} for new men, and the man at the desk sells places in it, at a price that goes up when it rains.', pay: 0.9, odds: 0.04 },
  ],
  shotgun: [
    { key: 'liquor', blurb: 'A load of rye is crossing two boroughs tonight. The people who own it want a man on the seat with a gun and a short temper for potholes.', from: 1920, to: 1933, pay: 1.15 },
    { key: 'cash', blurb: 'A truck is moving a night\'s cash from the clubs on {street} to a vault. The men who pay for it think the police are an extra, and an expensive one.', from: 1934, pay: 1.15 },
    { key: 'furs', blurb: 'Furs from a loft on {street} are going to a buyer in the north, and the driver, who has heard stories, has asked if a man might come along. He\'ll pay for the sandwiches.', odds: 0.03 },
    { key: 'bookmaker', blurb: 'A bookmaker with a very large day wants it at his banker before dark. There is a man in the district who would like him not to, and he is not the banker.', pay: 1.25, heat: 2 },
  ],
};
