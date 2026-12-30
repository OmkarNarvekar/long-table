// What an honest shop buys, and what can go wrong with it a long way off. A row in SHOCKS is something that happens to one market: a frost,
// a strike, a war. The price moves, and somebody usually hears about it first. Whether he's worth listening to is up to him.
import type { Goods } from '../../../data/shops/kit';

export const MARKET: Record<Goods, { label: string; one: string; from: string; /** By itself, for what it costs and when it goes back to that. */ is: string }> = {
  flour: { label: 'Flour and sugar', one: 'flour', from: 'the mill', is: 'Flour' }, meat: { label: 'Meat and greens', one: 'meat', from: 'the market', is: 'Meat' }, coffee: { label: 'Coffee', one: 'coffee', from: 'the coffee pier', is: 'Coffee' }, drink: { label: 'Beer and whisky', one: 'whisky', from: 'the bonded store', is: 'Whisky' },
  cloth: { label: 'Cloth', one: 'cloth', from: 'the lofts', is: 'Cloth' }, fuel: { label: 'Coal, oil and light', one: 'coal and oil', from: 'the coal yard', is: 'Fuel' }, parts: { label: 'Steel and parts', one: 'parts', from: 'the works', is: 'Steel' }, timber: { label: 'Timber', one: 'timber', from: 'the sawmill', is: 'Timber' },
  medicine: { label: 'Soap and medicine', one: 'medicine', from: 'the chemical works', is: 'Medicine' }, electric: { label: 'Sets, wire and discs', one: 'stock', from: 'the factory', is: 'Stock' },
};
export const GOODS_KEYS = Object.keys(MARKET) as Goods[];

export interface Shock {
  key: string; on: Goods[]; years?: [number, number];
  /** It was in the history books: the month that it begins, whatever anybody says. */
  fixed?: [number, number];
  /** What the price goes to, and for how many months. */
  to: number; months: [number, number];
  /** The ways that it can happen: what somebody tells him beforehand, with how they know, then what's said when it comes, and when it
      doesn't. {He}, {he}, {his} and {him} are whoever tells him. */
  says: readonly (readonly [told: string, comes: string, never?: string])[];
}
export const SHOCKS: Shock[] = [
  { key: 'mill', on: ['flour'], to: 1.8, months: [3, 5], says: [
    [`The men at the mill have voted. It isn't in the paper, because the paper belongs to a man who owns part of the mill.`, `The mill has walked out. There's a man at the gate with a drum.`, `The mill settled at four in the morning. They got a clock and an extra towel.`],
    [`They've been taking their own mugs home from the mill, one at a time, so that nobody would notice. {He} noticed.`, `The mill is shut. What flour there is goes to whoever has been the nicest about it.`, `The mugs went back to the mill. There's a new shelf for them.`],
    [`Two of the big rollers at the mill have cracked. They'll last a few weeks, and the only man who can make a new one lives in Hungary.`, `The mill is standing still, with a sheet over it. They're waiting for a crate.`, `There was a second man who could make a roller. He lived in the next street to the mill.`]] },
  { key: 'rain', on: ['flour'], to: 1.45, months: [4, 7], says: [
    [`It rained on the wheat for the whole of August, and somebody's cousin has been standing in it.`, `The wheat was wet, and flour has gone up with every train.`, `The wheat was fine. The cousin had been standing in somebody else's.`],
    [`There's a beetle in the wheat. {He} drew it for you, on a bag. It's got a very small head.`, `The beetle had the best of the wheat, and you're paying for what it left.`, `They found the beetle. It had been living in one barn, on its own.`],
    [`The river has come up over the fields, and the farmers are rowing about, looking at the tops of it.`, `The flood took the wheat. What does come in is grey, and it's dearer than the white was.`, `The river went down again on a Sunday. The wheat had only had a wash.`]] },
  { key: 'harvest', on: ['flour', 'meat'], to: 0.7, months: [4, 6], says: [
    [`There's so much of it out west that they're burning it to keep warm.`, `There's more than anybody knows what to do with, and it costs next to nothing.`, `There was a great deal of it, and then there was a great deal of rain.`],
    [`They've filled the barns, {he} says, and then they filled the church, and now they've asked for the school.`, `They couldn't keep it any longer. It's coming in by the trainload, and they'll take what you offer.`, `The school wanted its room back, and they sold the lot of it abroad.`],
    [`{He} knows a man who has bought another man's farm, with everything on it, for the price of a cart. The other man couldn't bear to count any more.`, `They've stopped weighing it. You say about how much you want, and somebody opens a door.`, `It was only the one farm. Everybody else had a thin year.`]] },
  { key: 'yards', on: ['meat'], to: 1.7, months: [2, 4], says: [
    [`There's a sickness in the cattle yards. They've put lime down, and nobody's to say so.`, `They've shut the cattle yards. There's nothing on the hooks.`, `It was one cow. She's better.`],
    [`The men who bring the cattle in want another dollar a day, and the yards would like to see what happens if they say no.`, `Nobody is bringing the cattle in. You can hear them from the bridge, and you can't buy one.`, `The yards paid the dollar. It was cheaper than the hay.`],
    [`Somebody with a chain of hotels has been buying it while it's still walking about, and paying cash.`, `The hotels have got the best of it, and the rest has gone up to keep them company.`, `The hotels have gone over to fish.`]] },
  { key: 'frost', on: ['coffee'], to: 1.9, months: [5, 9], says: [
    [`There was snow on the coffee, {he} says. In Brazil. {He} had it from a ship's cook who was crying.`, `The frost got the coffee. It goes up every time somebody opens a newspaper.`, `The snow was on some other hill. There isn't any coffee on that one.`],
    [`There's going to be a revolution where the coffee comes from. They've fixed the day.`, `They had the revolution. They've piled the beans across the road, and there are soldiers behind them.`, `They had the revolution, and it was over by lunch. The coffee left on time.`],
    [`The coffee ships are going in light and coming out with sand in them. Somebody has sold the same beans nine times, {he} says.`, `The beans weren't there. Nine people are bidding for what is.`, `The beans were there all the time, behind the sand.`]] },
  { key: 'brazil', on: ['coffee'], fixed: [1975, 8], to: 2.6, months: [16, 20], says: [[`It went below freezing in Paraná for one night, and that was all of it. {He} has seen a photograph. It was black.`, `The frost took the whole of the Brazilian crop. There's a sign on every counter in the city, saying sorry.`]] },
  { key: 'pier', on: ['coffee', 'cloth', 'timber', 'electric', 'drink'], to: 1.6, months: [2, 4], says: [
    [`They're going to shut the piers. {He} drinks with a man who has carried a hook for twenty years, and nobody has told him to bring it on Monday.`, `Nothing is coming off the piers. You can see the ships from the end of the street, sitting there.`, `They all went back to work on the Monday, and nobody would say why they'd stopped talking about it.`],
    [`Every pilot in the harbour is going to be ill on the same morning. {He} has seen the list.`, `The pilots are all in bed, and the ships are going round and round outside.`, `The pilots got better the night before. Somebody had sent round a case of something, for their chests.`],
    [`The big ships have begun to scrape. They'll have to shut the harbour, {he} says, and dig.`, `They've shut the channel to dig it out. The ships are standing outside in a line, like people at a bank.`, `They sent a man down to look. It was somebody's old anchor.`]] },
  { key: 'glut', on: ['coffee', 'cloth', 'electric', 'parts', 'timber', 'medicine'], to: 0.68, months: [3, 5], says: [
    [`Somebody very large is about to go under, and they'll be selling what's in the warehouse by weight.`, `They went under, and the warehouse is being sold off by the yard.`, `His brother-in-law bailed him out. He looked terrible, and paid everybody.`],
    [`Two brothers who both sell it have stopped speaking, and each of them is going to show the other one.`, `The brothers are showing each other. It's cheaper every morning, and one of them has begun to give away a calendar.`, `The brothers made it up, at a funeral. It's a great pity.`],
    [`Somebody ordered it by the dozen, and a clerk wrote down gross, and there are four ships of it on the way.`, `The four ships came. They're selling it on the pier, out of the crates, to anybody with a cart.`, `Somebody else checked the sum. One ship came.`]] },
  { key: 'tariff', on: ['cloth', 'coffee', 'drink', 'electric'], fixed: [1930, 6], to: 1.45, months: [8, 12], says: [[`There's a bill in Washington that puts a tax on everything with a foreign name on it.`, `The new tariff is on. It costs more to bring it in than it does to make it.`]] },
  { key: 'lofts', on: ['cloth'], years: [1920, 1975], to: 1.6, months: [2, 4], says: [
    [`The cutters are walking out after the holiday. {He} knows, because the woman upstairs is painting the signs.`, `The lofts are dark. Nine thousand people are on the pavement, very well dressed.`, `They made it up. There are forty signs on the stairs, and she'd like to know if you need any.`],
    [`The owners are going to lock up the lofts before the cutters can walk out of them. {He} has seen the padlocks.`, `The lofts are locked, with the cloth inside and the people outside, and they're both being very patient.`, `The padlocks were for the bicycle shed.`],
    [`It's going to be long skirts next year, {he} says. Right down to the shoe. You've got to think how much cloth there is in that.`, `They've let the skirts down, and there isn't a yard of cloth to be had.`, `They decided on short skirts, after all.`]] },
  { key: 'pit', on: ['fuel'], years: [1920, 1960], to: 1.8, months: [2, 5], says: [
    [`The miners are coming out. {He} had a letter from somebody up there, and it had coal dust on it, and a list of what to buy.`, `The pits are out, and people are burning fences.`, `The miners stayed down. Whoever wrote the letter has been seen in Atlantic City.`],
    [`The railway is going to put the coal trains behind the passenger trains. It sounds like nothing, {he} says. You're to work it out.`, `The coal is sitting in the sidings, watching the passengers go by. There are queues at the yard, with prams.`, `Somebody at the railway worked it out as well, and put the coal in front.`],
    [`One man is buying up the coal yards, and using a different name for each of them. {He} has seen the papers. It's the same handwriting.`, `He's got all of the coal yards now, and he has put the price up in his own name.`, `He ran out of names, and then he ran out of money.`]] },
  { key: 'embargo', on: ['fuel'], fixed: [1973, 11], to: 2.3, months: [6, 9], says: [[`There's a war a long way off, and somebody on a tanker has been told to turn round.`, `There's no oil. People are sitting in queues for petrol with their engines off, pushing.`]] },
  { key: 'shah', on: ['fuel'], fixed: [1979, 5], to: 1.9, months: [8, 12], says: [[`The oil is going to stop again. {He} says that you can tell from which people have bought a boat.`, `The queues are back at the pumps. It goes by whether your number plate is odd.`]] },
  { key: 'warfood', on: ['meat', 'coffee', 'flour'], fixed: [1942, 6], to: 1.4, months: [30, 38], says: [[`They're printing books of little stamps. {He} has seen the paper go in.`, `It's rationed. There are stamps for it, and points, and a woman with a rubber thumb who counts them.`]] },
  { key: 'warmetal', on: ['parts', 'electric', 'fuel'], fixed: [1942, 2], to: 1.6, months: [34, 40], says: [[`Everything with metal in it is going to the shipyards. They've been round to look at the railings.`, `It has all gone to the war. You get what's left, and there's a form.`]] },
  { key: 'steel', on: ['parts'], to: 1.6, months: [3, 5], says: [
    [`The steel men have been told to bring their tools home.`, `The furnaces are out, and there isn't a bolt to be had.`, `They were told to bring their tools home, and then they were told to bring them back.`],
    [`There's a bridge going up. {He} won't say where. It's going to want every bolt from here to Chicago.`, `They've started on the bridge. You can't get a bolt unless you've got a river.`, `Somebody added up the bridge. They're going to go on using the ferry.`],
    [`The man who tests the steel hasn't been in for a month, {he} says, and it has all been going out anyway. They'll have to have it back.`, `They've had it all back, to test it. There isn't a piece of it left that anybody will sign for.`, `He'd been testing it in bed. It was perfectly good steel.`]] },
  { key: 'fire', on: ['timber', 'electric', 'cloth', 'medicine'], to: 1.5, months: [2, 4], says: [
    [`{He} sleeps next door to the works, and {he} can smell something at night. Nobody will listen to {him}.`, `There's been a fire at the works. You could see it from the bridge.`, `It was {his} own chimney.`],
    [`The insurance on the works runs out in a month or two, and the owner has been seen carrying out the good clock.`, `There was a fire at the works. Everything went but the clock.`, `He was having the clock mended.`],
    [`The boiler at the works has been patched with something off a bed. {He} has seen the bed.`, `The boiler went. It was a Sunday, and nobody was near it, and you can see the sky through the works.`, `They bought a new boiler, and somebody has got his bed back.`]] },
  { key: 'sickness', on: ['medicine'], to: 1.7, months: [2, 4], says: [
    [`There's something going round on the boats, and the doctors are buying before they're saying.`, `Half the city is in bed, and the other half is in your queue. There's hardly any left to sell them.`, `It was seasickness.`],
    [`They've ordered more beds at the hospital, {he} says, and they've told the men to bring them in by the back.`, `The hospital is full, and so are its corridors. There are people at your door before it's light.`, `They were tired of the old beds.`],
    [`Three teachers at the same school have got the same cough. One of them teaches singing.`, `The whole city is coughing. You couldn't hear yourself sell anything, if there was anything left to sell.`, `It was the chalk.`]] },
  { key: 'licence', on: ['drink'], years: [1934, 2019], to: 1.4, months: [6, 9], says: [
    [`They're putting another tax on it. A man downtown has been buying it by the lorry.`, `There's a new tax on every bottle, and a new stamp to say that it's been paid.`, `They taxed cards instead.`],
    [`There's a lady going to City Hall who's against it, and she's taking eleven thousand signatures, in a pram.`, `They couldn't say no to all of those signatures, so they've put it up. It's dearer by the bottle and dearer by the glass.`, `Somebody read the signatures. One of them was the mayor's dog.`],
    [`The distilleries have been selling each other the same barrels for years, {he} says, and somebody is finally going to look in one.`, `The barrels were empty. The ones that weren't cost what anybody likes to ask.`, `They looked in the wrong barrel. It was full.`]] },
];

// ---------------------------------------------------------------- who he buys from

export interface SupplierDef { key: string; label: string; line: string; price: number; good?: number; /** How often he lets you down, in a month. */ fails?: number; /** How much of a rise he keeps off you. */ keeps?: number }
/** Whoever sends it is somebody, and they aren't all the same. */
export const SUPPLIER: Record<string, SupplierDef> = {
  plain: { key: 'plain', label: 'Never late', line: 'The ordinary price, on a Tuesday, whatever the weather.', price: 1 },
  cheap: { key: 'cheap', label: 'Cheap, and usually there', line: 'Eight per cent less than anybody. About one month in seven, nothing comes.', price: 0.92, fails: 0.14 },
  grand: { key: 'grand', label: 'Sends to the Regent', line: 'Seven per cent dearer, and people can tell.', price: 1.07, good: 0.06 },
  friend: { key: 'friend', label: 'Remembers who paid', line: 'Three per cent dearer. When there isn\'t enough to go round, you only pay half of the rise.', price: 1.03, keeps: 0.5 },
};
// ---------------------------------------------------------------- how he hears of it

/** Whoever has heard something, and how they bring it: anybody, or somebody who works there, who buys there, or who sends him what he sells. */
export const HEARD: { of?: 'hand' | 'regular' | 'from'; t: string }[] = [
  { t: '{who} waited until there was nobody else in, and then {he} told you. {told}' },
  { t: '"I shouldn\'t say this," said {who}, and shut your door for you, and said it. {told}' },
  { t: '{told} {who} told you that with {his} eyes on the shelf behind you, as if it was written there.' },
  { of: 'hand', t: '{who} swept the same bit of floor three times, and then {he} leaned on the broom. {told}' },
  { of: 'hand', t: '{who} was in before you this morning, and had put the kettle on, which ought to have told you something. {told}' },
  { of: 'regular', t: '{who} let two people go in front of {him}, and then another one, until there was nobody behind. {told}' },
  { of: 'regular', t: '{who} paid, and counted {his} change, and put it away, and didn\'t go. {told}' },
  { of: 'from', t: '{who} carried it in {self} this week, and stayed to watch you sign for it. {told}' },
  { of: 'from', t: 'You buy from {who}, who had every reason to keep quiet about it. {told}' },
];
/** When it would be, what {his} word has been worth, and what it costs today. */
export const WHEN = [
  'It would be {when}, or about then. {record}. {it} is {price} today.',
  '{record}. If there\'s anything in it, you\'ve got until {when}. {it} is {price} today.',
  'You asked {him} when. "{when}," {he} said. "Or thereabouts." {it} is {price} today. {record}.',
  '{it} is {price} today. {first} says to look at it again in {when}. {record}.',
  'You asked for a month, and {he} gave you {when}. {it} is {price} today. {record}.',
];
/** The first time that they've brought him anything. */
export const NEVER_YET = ['{He} has never told you anything like this before', 'You don\'t know yet what {his} word is worth', '{He} has never been wrong, because {he} has never said anything', 'It\'s the first thing of this sort that you\'ve had from {him}'];
export const HEARD_TITLES = ['{first} has heard something about {one}', 'Something about {one}', '{first} has something to tell you', 'What {first} heard', 'It isn\'t in the paper yet', 'You didn\'t hear it from {first}'];
/** He says that he'll bear it in mind. */
export const MINDED = ['"Well," {he} said. "I\'ve told you."', '{He} nodded, and looked along your shelves for a while, and said that they were nice shelves.', '"You\'ll think of me," {he} said. "Either way."', '{He} looked better for having told somebody. You\'ve got it now.', 'You thanked {him}. You\'ve thought about it every time that something heavy has gone past.'];
export const BOUGHT = ['It took {long} to get it all in. You can\'t open the back door any more. {first} carried some of it.', 'It came after dark, so that nobody on the street would ask. Most of the street came out and helped to carry it.', 'The man who brought it asked if you were expecting something. You said no. He looked at {n} months of it, and said that he\'d tell his wife to buy some.', 'It was all in by midnight. You counted it, and then you counted what it had cost, and after that you were awake in any case.'];
/** {to} is whoever sends it. */
export const FIXED = ['You shook hands on it, in a yard, and {to.he} wrote it on the wall. That\'s how {to.he} does it. There are prices on that wall from before the war.', '{to} asked what you\'d heard. You said nothing much. {to.He} gave you the price, and you could see {to.him} going over it again afterwards, looking for the hole in it.', '{to} wrote it on the back of an old bill, and you each signed it, and {to.he} tore it down the middle. Yours is in the till.'];
/** Somebody who'd know: he couldn't find one, or it's true (and dear, or cheap), or it isn't. */
export const ASKED_ABOUT = {
  lost: ['You asked three people. One had heard it, one hadn\'t, and the third had heard it from the first.', 'The first one that you asked said yes, and the second one said no, and they\'ve been partners for thirty years.', 'There\'s an old man who sits outside {from}, and knows everything. He\'d gone to his daughter\'s for the week.', 'You wrote to somebody who\'d know. He wrote back to say that he was very well.'],
  dear: ['You rang somebody who\'d know, and he said nothing for so long that you thought the line had gone. "Who told you?" he said. You can still buy: it\'s under the store room.', 'You went down to {from}, to see for yourself. There was a queue at the gate, of people who don\'t queue, and they\'d all come about something else. You can still buy: it\'s under the store room.', '"I\'d been hoping that nobody would ask," said the man at {from}. It\'s so. You can still buy: it\'s under the store room.'],
  cheap: ['You rang somebody who\'d know, and he said nothing for so long that you thought the line had gone. "Who told you?" he said. It\'s so, and it\'ll be cheaper. There\'s nothing to do but wait.', 'You went down to {from}. They offered you a price, and then a better one, and then somebody ran after you. It\'s so. You\'ve only got to wait.'],
  not: ['You rang somebody who\'d know. He laughed until he had to put the telephone down. There\'s nothing in it.', 'They\'d heard it at {from} as well. They hear it every year, and they\'ve got quite fond of it. There\'s nothing in it.', '"Is that still going round?" said the man at {from}. He thought that he\'d started it himself, in a bar, to see how far it would get. There\'s nothing in it.'],
};
/** The day that there isn't any, and he has a room full of it. */
export const SHORT = {
  titles: ['There isn\'t any {one}, and you\'ve got a cellar full', 'Nobody else has got any {one}', 'They know that you\'ve got some'],
  words: [
    '{comes} You\'re standing in {shop} with your back against {n} months of it.\n\nBy ten o\'clock there were four other shopkeepers in the road outside, not looking at each other. They know. One of them has brought his hat to hold.',
    '{comes} There\'s a card in the window next door, and another one across the road, and they say the same thing. There isn\'t a card at {shop}. You\'ve got {n} months of it in the back, behind the coats.\n\nThey came in one at a time, all morning, and each of them bought something small, and looked at the door behind you.',
    '{comes} You\'d told everybody that you were nearly out as well. Then somebody\'s boy got up on a box in the yard at {shop}, and looked in, and counted. There are {n} months of it in there.\n\nHis father has come to see you about it, and he has brought the others.',
  ],
  dear: ['They bid for it in the road, in their good coats. One of them paid with his wife\'s ring, and you gave him change.', 'You let them say the numbers themselves, so that it wouldn\'t be you. It went up on its own. Afterwards you swept the step where they\'d been standing, and then you swept it again.'],
  fair: ['You weighed it out on the step. Nobody said much. A man who hasn\'t spoken to you since you opened carried the sacks for the others, and then his own, and shook your hand with the wrong one, because the right one was white.', 'You sold it for what it had cost, and wrote each of them a bill, so that they could see. One of them asked you what was wrong with it. By Sunday you\'d been brought three pies and a chicken.'],
  keep: ['You had a queue to the corner by Thursday, and most of them were other people\'s customers. Some of them will stay.', 'They went away again, and were very polite about it. By Friday their customers were in your queue, and by the Friday after that you\'d seen two of their wives.', 'You turned the key, and stood there with your hand on it. Somebody outside said your name, not loudly. It was a very good month.'],
};
export const FAILED = ['{n} didn\'t come. {He} sent a boy with a note, and the note was about {his} back.', '{n} came on Friday, with half of it.', 'You waited for {n} until noon, and then you put a card in the window.'];
