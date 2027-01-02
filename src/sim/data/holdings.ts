// Clean money, put somewhere and left to get on with it. Each is a kind of holding that somebody in the street can put in front of the player:
// what it pays, how it moves, what goes wrong, and what the man who brought it says. The rules are in ../corner/holdings.ts and never go by
// a name. Words: {n} the one who brought it, {f} his first name, {he} {him} {his} {He} {His}, {p} the place, {h} the neighbourhood.

/** What it is like. The page and the rules ask this, and nothing asks for a holding by name. */
export type Way =
  | 'paper'   // somebody promises it back, with interest: the bank, the government
  | 'shares'  // a little of something that is listed, and moves with the market
  | 'bricks'  // a building or a piece of ground that is let
  | 'stake'   // a piece of a going business, with a man who runs it
  | 'rights'  // a share of something that earns for as long as people want it
  | 'land'    // ground and what grows on it
  | 'wild';   // it is worth nothing, or a great deal

/** Something that can happen to it in any month. */
export interface Hap {
  /** The chance in one month. */
  p: number;
  /** Told with {n}, {p} and {h}. */
  say: string;
  /** What it is worth afterwards, as a multiple of what it was. */
  worth?: number;
  /** Months in which it pays nothing. */
  dry?: number;
  /** Money that has to be found, in the dollars of 1920. Whatever can't be found comes off what it is worth. */
  bill?: number;
  /** Only in these years. */
  yrs?: [number, number];
  /** Worth a letter. */
  big?: true;
}

export interface HoldDef {
  k: string;
  name: string;
  way: Way;
  /** Who brings it: these livings, or anybody at all. */
  roles?: string[];
  from?: number; to?: number;
  /** What he says. */
  tell: string;
  /** The button, and what he's told when it is done. */
  do: string; took: string;
  /** The usual sum, in the dollars of 1920. He can put in less or a great deal more. */
  cost: number;
  /** Pays this much of what it is worth in a year, or this much of what the banks are paying. */
  yld?: number; rate?: number;
  /** What it gains in a year beyond prices and the market, and how much the market moves it (1 is as much). */
  grow?: number; beta?: number;
  /** How much it jumps about in a month. */
  vol: number;
  /** It keeps up with prices. */
  real?: true;
  /** What it costs to get out, as a share of what it is worth. */
  out: number;
  /** Paper is paid back whole after so many months. */
  term?: number;
  /** The chance that it is rotten, and that it is thin, in a given year. */
  rot: (y: number) => number; thin: number;
  /** What is said when a rotten one goes. */
  bust: string;
  haps: Hap[];
}

const flat = (n: number) => () => n;
const WAGE = ['clerk', 'teacher', 'shopkeeper', 'grocer', 'baker', 'butcher', 'barber', 'tailor', 'nurse', 'doctor', 'accountant', 'banker'];

export const HOLDS: HoldDef[] = [
  {
    k: 'passbook', name: 'A passbook at the savings bank', way: 'paper', roles: ['clerk', 'teacher', 'banker', 'accountant', 'shopkeeper'],
    tell: '{n} says that money in a drawer is only paper that thinks it is money. There is a bank by {p}, with a brass grille and a girl in glasses, and they will give you a little book and write in it whatever you give them. It pays you for the favour.',
    do: 'Open a book there', took: 'The girl in glasses wrote it in ink. She blotted it, and she did not ask where it had been.', cost: 180, rate: 0.9, vol: 0, out: 0, rot: flat(0), thin: 0,
    bust: 'The bank had a very good reason.',
    haps: [{ p: 0.02, yrs: [1930, 1933], say: 'The bank by {p} shut on Tuesday with a notice on the door, in a hand that did not want to be read. You will see some of it again. Not for a while.', worth: 0.7, dry: 8, big: true }],
  },
  {
    k: 'bonds', name: 'Government bonds', way: 'paper', roles: WAGE,
    tell: '{n} buys government paper, a little every year, and keeps it in a tin with {his} wife\'s rings. It pays less than anything else. It is also the only paper in {h} that the Treasury has promised in writing.',
    do: 'Buy some of it', took: 'You were given a certificate with an eagle on it, and a date. If you are alive on the date you will be paid, and if you are not somebody will.', cost: 320, rate: 1.15, vol: 0, out: 0.02, term: 60, rot: flat(0), thin: 0,
    bust: 'It was paid, on the day.', haps: [],
  },
  {
    k: 'shares', name: 'Shares, through a broker', way: 'shares', roles: ['banker', 'accountant', 'clerk', 'lawyer', 'doctor', 'engineer'],
    tell: '{n} does it by telephone, from {p}, in a good hat. {He} buys a little of ten big companies and forgets them. {He} says that the men who run them are thieves, but that they are thieves with a great many trucks.',
    do: 'Buy a little of ten', took: 'The broker read it back to you three times. It was a list of names that you had seen on the sides of trucks.', cost: 650, yld: 0.035, beta: 1, vol: 0.012, grow: 0.01, out: 0.015, rot: (y) => (y < 1934 ? 0.16 : 0.03), thin: 0.2,
    bust: 'The broker has gone to Canada. The company was a drawing of one.',
    haps: [
      { p: 0.012, say: 'One of the ten cut what it pays. The chairman wrote to say that it was a difficult year, in a typeface that cost more than the dividend.', worth: 0.93, dry: 3 },
      { p: 0.006, say: 'A bigger company has bought one of yours. They say it is a marriage. Your shares are worth a good deal more on Friday than they were on Monday.', worth: 1.16 },
      { p: 0.004, say: 'The chairman of one of yours has been taken away by two men in raincoats. The shares went through the floor, and the floor was not a thick one.', worth: 0.8, dry: 6 },
    ],
  },
  {
    k: 'fund', name: 'A fund, and a man to run it', way: 'shares', roles: ['banker', 'accountant', 'clerk', 'teacher', 'engineer'], from: 1975,
    tell: '{n} has put {his} whole pension in a fund. A young man in a suit picks what is in it, and you are not to ask. {He} says that it goes up and down like everything else, but it goes up more, and nobody has to shout on the telephone.',
    do: 'Put money in the fund', took: 'You signed four pages and initialled six. There is no stock in a drawer. It is all on a screen somewhere, and a young man is watching it.', cost: 900, yld: 0.02, beta: 0.9, vol: 0.004, grow: 0.015, out: 0.005, rot: flat(0.03), thin: 0.25,
    bust: 'The young man in the suit has gone. So has the office, and so has the carpet.',
    haps: [{ p: 0.006, say: 'The fund has sent you a letter about fees. They went up, it says, for your benefit.', worth: 0.985 }],
  },
  {
    k: 'tenement', name: 'A tenement, let by the room', way: 'bricks', roles: ['landlord', 'shopkeeper', 'clerk', 'undertaker', 'retired'], to: 1978,
    tell: '{n} is selling, and will not say why. Five floors by {p}, with twenty families in it, a boiler that knocks, and a roof that everybody has told everybody about. It has never been empty in forty years.',
    do: 'Buy into the building', took: 'You own a share of a staircase, and of the smell on the second floor. Somebody is sent round on the first of the month, with a book and a strong stomach.', cost: 2600, yld: 0.09, vol: 0.004, real: true, out: 0.08, rot: flat(0.07), thin: 0.22,
    bust: 'There was a paper on the door on Monday. The city has condemned it. The city, it turns out, has been thinking about it for years.',
    haps: [
      { p: 0.03, say: 'The boiler at {p} has died, and the tenants have taken it as a personal insult. It cost money, and a man came from the city to say that it was a very old boiler.', bill: 140 },
      { p: 0.015, say: 'The tenants at {p} have decided not to pay until the roof is mended. They have a committee, and a woman in charge of it with a voice like a saw.', dry: 3 },
      { p: 0.012, yrs: [1943, 1975], say: 'The rents have been frozen by the city, for the length of the emergency. Nobody is sure when that will be.', worth: 0.93 },
      { p: 0.004, say: 'There was a fire at {p}, on the fourth floor. Nobody was hurt. The insurance man came, and then came again, and then sat in his car for an hour.', worth: 0.78, dry: 4, big: true },
    ],
  },
  {
    k: 'house', name: 'A house to let', way: 'bricks', roles: ['landlord', 'clerk', 'shopkeeper', 'retired', 'accountant', 'teacher'],
    tell: '{n} has a house near {p} that was a mother\'s, and then an aunt\'s, and is now nobody\'s. It has a tenant who has been in it longer than {n} has been alive. {He} wants somebody to take a half of it and leave the tenant alone.',
    do: 'Take a half of it', took: 'There is a deed, and it says your name, in the small print at the bottom. The tenant sent you a cake, which is either a good sign or a very bad one.', cost: 1300, yld: 0.075, vol: 0.003, real: true, out: 0.07, rot: flat(0.05), thin: 0.2,
    bust: 'The tenant, it turns out, has a lease for ninety-nine years. It was signed in 1871. It is in very good order.',
    haps: [
      { p: 0.02, say: 'The tenant at {p} says that the ceiling is coming down, and has brought a piece of it in a handkerchief.', bill: 60 },
      { p: 0.012, say: 'The house at {p} is empty. The tenant went to her sister in the country, and took the curtains. It will be some weeks before anybody wants it.', dry: 3 },
      { p: 0.006, say: 'They are building a new road past {p}. Three men from the city came to look at the house, and went away looking pleased with themselves.', worth: 1.18 },
    ],
  },
  {
    k: 'storage', name: 'A building of lockers to rent', way: 'bricks', roles: ['landlord', 'clerk', 'accountant', 'engineer', 'shopkeeper'], from: 1988,
    tell: '{n} has a warehouse near {p} that is cut into boxes, and every box has a padlock, and people pay by the month to put their mothers\' furniture in them. Half of them never come back. {He} says that it is the best business in the city, and that nobody is happy about it.',
    do: 'Buy a share of the boxes', took: 'You own a piece of four hundred padlocks. It is very quiet. Nobody comes, and every month they pay.', cost: 2200, yld: 0.105, vol: 0.004, real: true, out: 0.06, rot: flat(0.05), thin: 0.2,
    bust: 'Half of the boxes turn out to be the same box, let to several people. One of them has a lawyer.',
    haps: [
      { p: 0.01, say: 'The city has opened the locker at {p} with a van and men in gloves, and found a man in a steamer trunk. They are very polite about it. Your tenants are leaving, all the same.', dry: 3, worth: 0.95 },
      { p: 0.01, say: 'There has been a flood at {p}. It is all in the insurance, and it is all in the insurance man\'s own time.', dry: 2, bill: 40 },
    ],
  },
  {
    k: 'diner', name: 'A third of a lunch counter', way: 'stake', roles: ['cook', 'waiter', 'grocer', 'baker', 'shopkeeper'], from: 1922,
    tell: '{n} has a lunch counter at {p} with twelve stools and a coffee urn the size of a child. {He} is not short of customers. {He} is short of somebody who does not want to be paid back on the same day. A third is for sale, and {he} would like a quiet third.',
    do: 'Buy the third', took: 'You own four of the twelve stools, or three and a half, {n} said, and pointed. The one by the door is yours. It is the one that wobbles.', cost: 800, yld: 0.18, vol: 0.012, out: 0.1, rot: flat(0.1), thin: 0.3,
    bust: '{n} took the receipts to Florida. The counter is shut. The coffee urn is in the window, with a sign that says it is sorry.',
    haps: [
      { p: 0.02, say: 'The cook at {p} walked out in the middle of the lunch, and took the good knife. They have been serving cold things since Tuesday.', dry: 2 },
      { p: 0.015, say: 'A man from the health department came to {p} and looked in the ice box for a long time. It cost money to make him stop.', bill: 35 },
      { p: 0.01, say: 'A film was made down the street from {p}, and the counter fed the whole crew for a week, and they tipped in a way that you do not see in real life.', worth: 1.1 },
    ],
  },
  {
    k: 'laundry', name: 'A steam laundry', way: 'stake', roles: ['shopkeeper', 'seamstress', 'tailor', 'clerk', 'grocer'], from: 1920, to: 1975,
    tell: '{n} has a steam laundry at {p}, forty girls and a boiler you can hear from the next street. It takes in the shirts of half of {h}, and it does not lose many. {He} wants a partner with some patience, and with no opinion about the soap.',
    do: 'Take a share of the steam', took: 'The girls stopped to look at you, and started again. There is a smell of hot starch in your coat, and it stays there for days.', cost: 1100, yld: 0.15, vol: 0.008, out: 0.1, rot: flat(0.07), thin: 0.3,
    bust: 'The books do not say what the boiler costs. The boiler, when somebody looks, has been sold twice.',
    haps: [
      { p: 0.018, say: 'The boiler at {p} gave a long, low note and stopped. There will be shirts waiting a week, and the girls will be sent home with half a week\'s money.', bill: 160, dry: 1 },
      { p: 0.012, say: 'The girls at {p} have asked for a nickel more an hour, and a woman with a clipboard has come to say so. It will be granted, eventually.', worth: 0.95 },
      { p: 0.008, say: 'A hotel has given {p} all its sheets. It will take a year to get them clean, and they will be paid for every one.', worth: 1.12 },
    ],
  },
  {
    k: 'launderette', name: 'A shop of coin-washing machines', way: 'stake', roles: ['shopkeeper', 'clerk', 'grocer', 'mechanic'], from: 1958, to: 2005,
    tell: '{n} has forty machines in a shop at {p}, and a girl on a stool who makes change. Nobody has to be there. They come, they put in the dimes, they go home, and the money is in a box. {He} wants a partner to pay for the next ten.',
    do: 'Pay for the next ten', took: 'You were shown the box. It is the size of a loaf. On the first of the month it was heavy, and you had the grace not to lift it yourself.', cost: 1400, yld: 0.13, vol: 0.006, out: 0.09, rot: flat(0.06), thin: 0.3,
    bust: 'The machines are on hire, and the hire has not been paid. A van came on Thursday and took thirty of them.',
    haps: [
      { p: 0.02, say: 'Somebody has broken into the boxes at {p}. It was tidy, and they did not take the machines, which is an insult.', bill: 70, dry: 1 },
      { p: 0.012, say: 'A machine at {p} has flooded, and the floor of the shop below it. Two women are arguing in the street about whose fault it is.', bill: 50 },
    ],
  },
  {
    k: 'pictures', name: 'A picture house', way: 'stake', roles: ['shopkeeper', 'clerk', 'undertaker', 'reporter', 'accountant'], from: 1924, to: 1988,
    tell: '{n} has a picture house near {p}, four hundred seats and an organ that is played by a man who has given up on the songs. Every Saturday it is full. {He} wants to put in a new screen, and wants somebody to put in the money who does not want to come to the pictures on the house.',
    do: 'Put in for the new screen', took: 'Your name is not on the front, thank God. They have put up the new screen. You went to see it, and a man beside you cried at a dog.', cost: 1600, yld: 0.2, grow: -0.025, vol: 0.01, out: 0.12, rot: flat(0.08), thin: 0.3,
    bust: '{n}\'s cousin has been running two sets of tickets. The house was full every night, and the money was somewhere else.',
    haps: [
      { p: 0.02, say: 'The picture at {p} was a dud, and nobody came, and the next was worse. It is in all the papers, in the small type.', dry: 2 },
      { p: 0.012, say: 'The picture at {p} is a hit. There was a line to the corner, and a man was selling places in it.', worth: 1.08 },
      { p: 0.01, yrs: [1952, 1988], say: 'The television has come into every front room in {h}. They are staying at home, and the house at {p} is a third empty on a Saturday.', worth: 0.93 },
    ],
  },
  {
    k: 'garage', name: 'A garage and a pump', way: 'stake', roles: ['mechanic', 'driver', 'shopkeeper', 'carpenter', 'engineer'], from: 1924,
    tell: '{n} has a garage at {p}, and a pump out front, and a boy who is very good with an engine and not with a ledger. {He} says that everybody in {h} will have a car before the end of the decade and nobody will know what to do with it.',
    do: 'Buy into the garage', took: 'You have a pair of overalls with your name sewn in them, which you did not ask for. You will not wear them.', cost: 1000, yld: 0.16, vol: 0.01, out: 0.09, rot: flat(0.08), thin: 0.28,
    bust: 'The pump has not been paid for, and the man who sold it has a very large brother. The boy is gone and the ledger is in the stove.',
    haps: [
      { p: 0.02, say: 'A customer at {p} says that your mechanic put the wrong tyre on his wife\'s car, and she has been to the paper. It has been settled.', bill: 45 },
      { p: 0.012, yrs: [1942, 1946], say: 'There is no petrol to be had, and no tyres, and the pump at {p} is a very handsome ornament.', dry: 3, worth: 0.95 },
      { p: 0.01, say: 'The city has widened the road, and every car in {h} now passes {p} twice a day.', worth: 1.1 },
    ],
  },
  {
    k: 'coins', name: 'A route of jukeboxes and pinball', way: 'stake', roles: ['shopkeeper', 'driver', 'mechanic', 'cook', 'waiter'], from: 1935, to: 1992,
    tell: '{n} has a hundred and ten machines in bars across {h}, and a van, and a key to every one. It takes nickels. It is the best business a man can have, {he} says, because nobody ever counts what is in the box, and then after a while {he} says it again, more slowly.',
    do: 'Buy a piece of the route', took: 'You were driven round at night to see them. There was a machine in every bar and a man in every bar looking at it. Nobody looked at you.', cost: 1500, yld: 0.26, vol: 0.012, out: 0.1, rot: flat(0.11), thin: 0.3,
    bust: '{n} has been emptying the boxes before they were counted, for three years. The van is his brother-in-law\'s. The route is half what was said.',
    haps: [
      { p: 0.02, say: 'Two men from a bigger route came round the bars on {h}\'s side, and talked about machines for a long time. Three of yours are gone. It cost money to see that the rest were not.', bill: 90, dry: 1 },
      { p: 0.012, say: 'There is a new record, and every bar wants it on the machines. It is a bad record, and it pays very well.', worth: 1.09 },
      { p: 0.008, say: 'A judge has decided that the machines at {p} are a form of gambling, as it turns out, and there are ninety days of lawyers.', dry: 3 },
    ],
  },
  {
    k: 'videos', name: 'A shop of films to hire', way: 'stake', roles: ['shopkeeper', 'clerk', 'cook', 'waiter', 'mechanic'], from: 1982, to: 2006,
    tell: '{n} has a shop at {p} with four thousand films on shelves, and a man behind a counter who has seen every one. They hire them for the night. {He} says that everyone in {h} will want to stay in from now on, and {he} would like to be the man they stay in with.',
    do: 'Put in for more shelves', took: 'You went through the back, past the films that have a curtain on them. The counter man nodded. He knew everybody\'s name and not one of their titles.', cost: 1200, yld: 0.2, grow: -0.05, vol: 0.01, out: 0.1, rot: flat(0.08), thin: 0.3,
    bust: 'The films in the back are copies. So, for that matter, are the ones at the front. A man in a raincoat has been.',
    haps: [
      { p: 0.02, say: 'A man has not returned four hundred films, and has moved away. It is hard to be angry with a man who has that much taste.', bill: 40 },
      { p: 0.01, yrs: [1996, 2006], say: 'Somebody is posting films in red envelopes, and nobody at {p} has been in for a week.', worth: 0.8, dry: 3, big: true },
    ],
  },
  {
    k: 'cafe', name: 'A share of a coffee bar', way: 'stake', roles: ['cook', 'waiter', 'clerk', 'teacher', 'accountant'], from: 1992,
    tell: '{n} has a coffee bar at {p}, with a machine from Italy that has a name of its own. Young people who do not drink coffee at home pay a lot to drink it here. {He} wants a partner who will not be clever about the menu.',
    do: 'Put in for the second machine', took: 'You were given a cup with your name on it, spelled wrong. You were told that the spelling is a tradition.', cost: 1500, yld: 0.17, vol: 0.01, out: 0.1, rot: flat(0.09), thin: 0.3,
    bust: 'The machine is on hire. The hire is three months in arrears. So are the girls.',
    haps: [
      { p: 0.02, say: 'A bigger coffee bar has opened across from {p}, with a carpet, and a sofa, and a girl at the door handing out little cups.', worth: 0.93, dry: 1 },
      { p: 0.012, say: 'A magazine has said that {p} has the best cup in {h}. It was not true, and it does not matter.', worth: 1.1 },
    ],
  },
  {
    k: 'song', name: 'A piece of a song', way: 'rights', roles: ['clerk', 'waiter', 'cook', 'teacher', 'barber', 'mechanic'], from: 1926,
    tell: '{n} has a cousin who wrote a tune, and a man with an office has put it on a record. It is about a girl, or a horse. Every time it is played somewhere, somebody is owed something. {He} is selling a piece of what the cousin is owed, to pay for the cousin\'s teeth.',
    do: 'Buy a piece of it', took: 'There is a paper. It says that you are owed a fraction of a fraction. It is the first piece of music that you have owned, and you have not heard it.', cost: 450, yld: 0.3, grow: -0.14, vol: 0.05, out: 0.06, rot: flat(0.22), thin: 0.3,
    bust: 'The cousin did not write it. The man with the office has a piece of paper with the real man\'s name on it.',
    haps: [
      { p: 0.02, say: 'It has been played on the wireless, twice, by a man who said that he liked it. It has been sung in three bars in {h}.', worth: 1.3 },
      { p: 0.015, say: 'Somebody else has made a better record of it, and now people hum that one.', worth: 0.8 },
    ],
  },
  {
    k: 'patent', name: 'A patent for something small', way: 'rights', roles: ['mechanic', 'engineer', 'carpenter', 'clerk', 'teacher', 'baker'], 
    tell: '{n} has made a thing that fixes another thing, and has a paper from Washington that says that nobody else may. It is a clip, or a hinge, or a handle. It sells. {He} is short of the money to make more of them, and would give a part of what they earn to a man with it.',
    do: 'Pay for the tools', took: 'You were shown it. It is about the size of your thumb. It is the smallest thing that you have ever paid for, and it was put into your hand like a saint\'s medal.', cost: 600, yld: 0.26, grow: -0.08, vol: 0.04, out: 0.08, rot: flat(0.2), thin: 0.3,
    bust: 'The patent is real. So is the one that it copies. A lawyer has written to both of you, on very thick paper.',
    haps: [
      { p: 0.015, say: 'A big firm has ordered ten thousand of {n}\'s thing, and has asked whether there is a cheaper way. There is not, {he} said.', worth: 1.35 },
      { p: 0.015, say: 'A big firm has made its own, and it is a little better, and it is a little cheaper.', worth: 0.75 },
    ],
  },
  {
    k: 'farm', name: 'A farm upstate, shared with a brother-in-law', way: 'land', roles: ['shopkeeper', 'butcher', 'grocer', 'baker', 'clerk', 'retired'],
    tell: '{n} has a brother-in-law with sixty acres three hours out of town, and a barn that leans a little to the left. Eggs, apples, and a man who comes every week and pays in cash. {n} would like a partner who does not need to see it, and who will be told about the weather once a month.',
    do: 'Take a share of the acres', took: 'You were sent a jar of apple butter, and a photograph of a cow in front of the barn. The cow is said to be yours.', cost: 1800, yld: 0.035, grow: 0.01, vol: 0.004, real: true, out: 0.07, rot: (y) => (y >= 1924 && y <= 1927 ? 0.5 : 0.05), thin: 0.2,
    bust: 'The sixty acres are twenty, and they are under water for half of the year. The photograph of the cow was of somebody else\'s.',
    haps: [
      { p: 0.02, say: 'There has been no rain upstate for five weeks, says the brother-in-law. The apples are the size of walnuts.', dry: 4 },
      { p: 0.01, say: 'The brother-in-law has sold a strip along the road to a man who wants to build a motel. It was worth a very great deal more than the apples were.', worth: 1.2 },
      { p: 0.008, say: 'The barn has finally gone over to the right. Nobody was in it.', bill: 70 },
    ],
  },
  {
    k: 'tip', name: 'A tip on a company that nobody has heard of', way: 'wild', roles: ['clerk', 'shopkeeper', 'barber', 'waiter', 'driver', 'accountant', 'banker'],
    tell: '{n} had it from a man who cuts the hair of a man who works in the office of the company, and the company is going to find something, or else it is not. {He} will not say what the something is. {He} says that a man who has to be told is not a man who should be in.',
    do: 'Put a little in, and say nothing', took: 'You told nobody, and the barber asked how you were, and you understood that everybody knew.', cost: 300, vol: 0.09, beta: 0.7, out: 0.04, rot: flat(0.4), thin: 0.2,
    bust: 'There was nothing. The company has a name on a door and nobody behind the door. The man who cuts hair has gone on holiday.',
    haps: [
      { p: 0.014, say: 'It has found something, or somebody has said that it has. The price has gone up in the night like a man climbing a drainpipe.', worth: 2.6, big: true },
      { p: 0.018, say: 'It has found nothing. It has told the newspapers, in an embarrassed voice.', worth: 0.35, big: true },
    ],
  },
  {
    k: 'well', name: 'A share in a well, in a field in another state', way: 'wild', roles: ['shopkeeper', 'clerk', 'grocer', 'banker', 'doctor', 'butcher'], from: 1920, to: 1986,
    tell: '{n} has a man who has a friend who has drilled in a field, and a piece of paper with a map on it, and a little black drawing of a derrick. {He} has put in, and so has {his} brother, and so has the friend\'s dentist. It will either be oil or it will be water.',
    do: 'Put in a little for the drilling', took: 'A piece of paper came in the post, with a gold edge. It has a derrick on it. It is the handsomest paper in the house.', cost: 400, vol: 0.07, beta: 0.3, out: 0.05, rot: flat(0.42), thin: 0.2,
    bust: 'The field has been sold four times, to four sets of dentists. The derrick is a very good painting.',
    haps: [
      { p: 0.012, say: 'They have struck something, at six hundred feet. It is black, and it smells. Everybody in {h} who had a piece has been to the bank in a taxi.', worth: 4.5, big: true },
      { p: 0.02, say: 'They have drilled to nine hundred feet. It is water. It is good water, {n} says, and there is a lot of it.', worth: 0.4, big: true },
    ],
  },
  {
    k: 'startup', name: 'A young firm with a machine and no product', way: 'wild', roles: ['clerk', 'engineer', 'accountant', 'banker', 'teacher', 'mechanic'], from: 1996,
    tell: '{n} has a nephew with a garage and a computer, and the nephew has a way of doing something that is going to change everything, and {n} can\'t say exactly what. {He} says that there is no other way to say it. There is a meeting at {p} on Tuesday, and the food is excellent.',
    do: 'Put in, in the nephew\'s name', took: 'You have a piece of paper that says that you own a tenth of a tenth, and a shirt with the name on it. The nephew cried.', cost: 700, vol: 0.1, beta: 0.8, out: 0.04, rot: flat(0.4), thin: 0.2,
    bust: 'The nephew has been at the bar for a week, and the garage is a garage. The computer belongs to his mother.',
    haps: [
      { p: 0.012, say: 'A large company has bought the nephew, and the garage, and the computer, and the shirts. He has bought a boat.', worth: 5, big: true },
      { p: 0.02, say: 'The nephew has run out of money, and is sleeping in the garage, and has stopped answering the telephone.', worth: 0.3, big: true },
    ],
  },
  {
    k: 'coin', name: 'Coins that only exist in a machine', way: 'wild', roles: ['clerk', 'engineer', 'waiter', 'driver', 'mechanic', 'cook'], from: 2013,
    tell: '{n} bought some for the price of a sandwich, and now has a thing in {his} pocket that is worth a car. Or it did on Monday. There is no coin in it, and nothing else either. It is an agreement between some machines, and {he} says it is the future, and then checks {his} telephone.',
    do: 'Buy some, and hold on to it', took: 'There is a string of forty letters and numbers, and you wrote it on a card, and put the card in a sock. If you lose the sock, the money is gone for good.', cost: 500, vol: 0.18, beta: 0.2, out: 0.02, rot: flat(0.25), thin: 0.2,
    bust: 'The exchange has closed, and the man who ran it is in a country that does not return his calls. The letters and numbers are all that you have.',
    haps: [
      { p: 0.03, say: 'It has doubled, in a week. {n} has been to see a man about a boat.', worth: 2, big: true },
      { p: 0.035, say: 'It has halved, in a night, and so has {n}.', worth: 0.5, big: true },
    ],
  },
];

/** What the banks pay, by year. */
export const RATES: [number, number][] = [[1920, 0.045], [1930, 0.03], [1935, 0.015], [1945, 0.012], [1955, 0.025], [1965, 0.04], [1970, 0.055], [1975, 0.065], [1980, 0.12], [1985, 0.095], [1990, 0.075], [1995, 0.055], [2000, 0.05], [2003, 0.02], [2008, 0.03], [2009, 0.01], [2016, 0.012], [2019, 0.02]];

/**
 * How the market drifts in a year, and how far it jumps about in a month, from the year on: [year, drift, jump]. The drift is a gain in
 * a year, spread over its months. `SHOCKS` are single months in which it falls.
 */
export const TIDES: [number, number, number][] = [
  [1920, 0, 0.035], [1922, 0.22, 0.03], [1929, 0.05, 0.05], [1930, -0.38, 0.07], [1933, 0.3, 0.05], [1937, -0.15, 0.05], [1938, 0.15, 0.04], [1940, -0.04, 0.04], [1943, 0.12, 0.03],
  [1946, -0.02, 0.035], [1949, 0.18, 0.03], [1957, 0.02, 0.03], [1958, 0.2, 0.025], [1966, 0, 0.03], [1970, 0.05, 0.035], [1973, -0.22, 0.05], [1975, 0.2, 0.04], [1977, 0, 0.035],
  [1982, 0.18, 0.035], [1987, 0.08, 0.05], [1988, 0.14, 0.03], [1994, 0.14, 0.03], [2000, -0.15, 0.05], [2003, 0.18, 0.03], [2008, -0.35, 0.06], [2009, 0.22, 0.04], [2011, 0.12, 0.03],
];
/** [year, month (0 is January), the fall]. */
export const SHOCKS: [number, number, number][] = [[1929, 9, -0.2], [1929, 10, -0.1], [1987, 9, -0.2], [2008, 9, -0.12]];
