// The desks of the Upstairs. Each is one person with people of his own: something he does every day, a quiet weapon, and one
// big play that takes months. Work arrives as somebody with a problem and a date. What each effect does is in ../desks.ts;
// a new desk is a new row here, and a new effect only if it does something no desk has done.
import type { SkillKey } from '../../types';

export type DeskKey = 'fix' | 'books' | 'ear' | 'halls' | 'wards' | 'papers' | 'road' | 'widows';
export interface MatterDef { key: string; t: string; x: string; yes: string; no: string; cost?: number; ok: string; bad: string; gain?: 'book' | 'cash' | 'word' | 'quiet' }
export interface DeskDef {
  key: DeskKey; label: string; has: string; line: string; skill: SkillKey;
  daily: { label: string; hint: string };
  weapon: { key: string; label: string; hint: string; book: number; price: number };
  play: { key: string; label: string; hint: string; months: number; book: number; price: number };
  eras: [number, string][];
  /** What he thinks of by himself: a good one and a mad one. */
  ideas: [string, string];
  matters: MatterDef[];
}
export const DESKS: Record<DeskKey, DeskDef> = {
  fix: { key: 'fix', label: 'The Fix', has: 'the courts', line: 'Courts and police. Bail by lunch, and a judge who remembers your mother.', skill: 'discretion',
    daily: { label: 'Bail and softer charges', hint: 'Men who are picked up come home sooner, and the heat on the outfit fades faster.' },
    weapon: { key: 'hurry', label: 'Hurry up a rival\'s case', hint: 'A file that has been in a drawer for a year is suddenly on somebody\'s desk.', book: 2, price: 400 },
    play: { key: 'acquit', label: 'Make a murder charge go away', hint: 'Months of dinners. It ends the strongest case against the outfit.', months: 5, book: 4, price: 2500 },
    eras: [[1920, 'A bondsman with a cigar and a clerk who can lose things.'], [1950, 'Two lawyers, a retired judge and a private line.'], [1980, 'A firm with its name on brass. It bills by the hour, and the hours are long.']],
    ideas: ['There\'s a night clerk at the courthouse who plays the horses badly. I could have every warrant an hour before the police do.', 'I say we get ourselves arrested, all of us, on a Friday. No judge works on a Friday. They\'d never try it again.'],
    matters: [
      { key: 'boat', t: 'He sails on Tuesday', x: '{n} saw something in March that {n} should have kept to {self}. There is a ticket for Tuesday\'s boat, if somebody pays for it.', yes: 'Pay for the boat', no: 'Leave it', cost: 220, ok: 'The boat left at six. {n} waved, which was more than was called for.', bad: 'The boat left at six without {n}, who had been to see a sergeant instead.', gain: 'quiet' },
      { key: 'clerk', t: 'A clerk in love', x: '{n} files the bail papers downtown, and has fallen for a girl who thinks a clerk is something you wipe your feet on. A ring would help.', yes: 'Buy the ring', no: 'Tell {n} to find a plainer girl', cost: 140, ok: 'She said yes. Three files have gone missing since, all of them yours.', bad: 'She kept the ring and the clerk is off sick.', gain: 'book' },
      { key: 'robes', t: 'New robes', x: 'Judge Pell\'s cousin {n} is raising a fund for new robes. The old ones, {n} says, are a disgrace to the bench. They were new last year.', yes: 'Put something in the hat', no: 'Admire the old ones', cost: 300, ok: 'The judge was seen in the new robes. He was also seen to yawn through the case against your bar.', bad: 'The robes never came. Neither did the cousin.', gain: 'book' },
    ] },
  books: { key: 'books', label: 'The Books', has: 'the money', line: 'He cleans it, he hides it and he counts what the crews send in.', skill: 'acumen',
    daily: { label: 'Clean money and an honest count', hint: 'Dirty cash comes back clean, and the crews short you less when somebody can add up.' },
    weapon: { key: 'ledger', label: 'Read a rival\'s books', hint: 'Finds who is stealing over there, and lets their boss find out.', book: 2, price: 350 },
    play: { key: 'bank', label: 'Own a bank nobody knows is yours', hint: 'It pays clean money every month from then on.', months: 8, book: 4, price: 6000 },
    eras: [[1920, 'Four ledgers. Three of them are wrong on purpose.'], [1950, 'An adding machine, and a vending company that sells more gum than there are mouths.'], [1980, 'Accounts on an island he has never visited, and complains about.']],
    ideas: ['Two of the crews send up the same figure every week, to the dollar. Nobody\'s luck is that even. Let me go and count.', 'What if we stopped taking money altogether? Paper. Our own paper. With your face on it.'],
    matters: [
      { key: 'safe', t: 'A safe nobody can open', x: '{n} bought a laundry off a dead man, and there is a safe in the back wall. {n} would like it opened quietly, and would remember who did.', yes: 'Send a man with a stethoscope', no: 'It is a laundry. Wash things', cost: 60, ok: 'Eleven hundred dollars and a set of teeth. {n} kept the teeth.', bad: 'It was full of receipts. Your man put his back out.', gain: 'cash' },
      { key: 'partner', t: 'His partner is robbing him', x: '{n} makes hats, and the figures have been wrong since Easter. Somebody has to look at the books who is not the brother-in-law.', yes: 'Go through them', no: 'Tell {n} to count the hats', ok: 'It was the brother-in-law. {n} washes money for you now, and thanks you for it.', bad: 'It was {n}. That took an afternoon and a good deal of coffee.', gain: 'cash' },
      { key: 'tax', t: 'A letter from the Treasury', x: '{n} has had a letter with an eagle on it. Your money has been through that shop.', yes: 'Write the books again, tonight', no: 'Let {n} sweat', cost: 180, ok: 'They looked for two days and gave {n} forty dollars back.', bad: 'They took the ledgers away in a van. Nobody slept for a week.', gain: 'quiet' },
    ] },
  ear: { key: 'ear', label: 'The Ear', has: 'the talk', line: 'Barbers, waiters, switchboard girls. He knows who is having the fish.', skill: 'cunning',
    daily: { label: 'News before anybody', hint: 'You hear about moves on your places, and about who is talking, sooner.' },
    weapon: { key: 'rumour', label: 'Plant a rumour', hint: 'Something about a rival that is nearly true. It sets his own men wondering.', book: 1, price: 120 },
    play: { key: 'table', label: 'Put somebody at their table', hint: 'From then on you hear what they mean to do, and see their side of a war.', months: 6, book: 3, price: 1500 },
    eras: [[1920, 'Barbers. A man will tell his barber what he would not tell a priest.'], [1950, 'Three girls on a switchboard, all called Marie on the telephone.'], [1985, 'A young woman with a computer, who does not look up when you come in.']],
    ideas: ['Everybody over there gets shaved at the same shop, on the same morning. I\'d like to buy a barber.', 'I could hide in the wall. I measured it. I\'d need sandwiches.'],
    matters: [
      { key: 'girl', t: 'The girl on the switchboard', x: '{n} puts through calls at a hotel where two bosses take their lunch. She wants a job for her brother, somewhere indoors.', yes: 'Find the brother a stool', no: 'No stools', ok: 'The brother is hopeless. The sister is worth four men.', bad: 'The hotel changed its switchboard and the brother is still on the stool.', gain: 'book' },
      { key: 'waiter', t: 'What the waiter heard', x: '{n} waited on a table of six last night and came away with a napkin full of names. He would like fifty for it and his own name left out.', yes: 'Buy the napkin', no: 'Napkins are free', cost: 50, ok: 'It was all there, with the gravy. Two of the names were yours.', bad: 'It was a list of what they had ordered.', gain: 'book' },
      { key: 'priest', t: 'Father Donal\'s housekeeper', x: '{n} keeps house for the priest and is worried about something that she heard through a door. She wants somebody to tell her it is all right.', yes: 'Have the desk sit with her', no: 'Stay out of the rectory', ok: 'It was not all right, and now you know in time.', bad: 'She told the priest she had told you. There was a sermon.', gain: 'quiet' },
    ] },
  halls: { key: 'halls', label: 'The Halls', has: 'the unions', line: 'Jobs that need no work, for men who need one on paper.', skill: 'presence',
    daily: { label: 'No-work jobs', hint: 'Your men have a payslip. It explains the money, and keeps the law from asking.' },
    weapon: { key: 'strike', label: 'Call a strike at the worst moment', hint: 'A rival\'s trade stops for a month. The pickets sing outside.', book: 2, price: 500 },
    play: { key: 'president', label: 'Choose the next president of a local', hint: 'A union of your own. It pays every month, and it votes.', months: 7, book: 4, price: 3500 },
    eras: [[1920, 'A hall with a flag, a piano and a baseball bat.'], [1950, 'A pension fund with eleven million in it and one man who knows the combination.'], [1985, 'Lawyers on both sides, and all of them your lawyers.']],
    ideas: ['The ice men have no union. They\'d like one. I\'d like them to have one.', 'A general strike. Everybody. Even us. We just stay in bed until the mayor cries.'],
    matters: [
      { key: 'card', t: 'A card for his boy', x: '{n} has carried a hod for twenty years, and the local will not give his boy a card. There is a dance on Saturday, and the boy would like to go to it with a job.', yes: 'Get the boy his card', no: 'There is a queue', ok: 'The boy started on Monday. {n} came round with a cake as heavy as a hod.', bad: 'The boy dropped a bucket on the shop steward. There is no card now for anybody called that.', gain: 'word' },
      { key: 'steward', t: 'A steward with principles', x: '{n} is shop steward on the west pier and says that no man will be paid who does not lift something.', yes: 'Buy him a very long lunch', no: 'Have somebody lift something', cost: 90, ok: 'He had the veal. The principles went down with it.', bad: 'He wrote down what the lunch cost and read it out at the meeting.', gain: 'cash' },
      { key: 'picket', t: 'Two lines outside one shop', x: 'Two locals are picketing {n}\'s shop against each other, and {n} would like it to stop, or at least to be told which is which.', yes: 'Send the desk to settle it', no: 'Sell them coffee', ok: 'Settled by Thursday. Both sides think they won.', bad: 'There are three lines now.', gain: 'book' },
    ] },
  wards: { key: 'wards', label: 'The Wards', has: 'City Hall', line: 'Licences, inspectors, contracts. He knows which stairs creak at City Hall.', skill: 'cunning',
    daily: { label: 'Licences and inspectors', hint: 'Your places are not closed for a bad drain, and trouble in your streets cools quicker.' },
    weapon: { key: 'inspect', label: 'Fail a rival\'s club', hint: 'The inspector finds a mouse. He brought it with him. The place is shut for weeks.', book: 2, price: 250 },
    play: { key: 'man', label: 'Put your own man in office', hint: 'It opens a book of favours that fills by itself.', months: 9, book: 4, price: 4500 },
    eras: [[1920, 'The ward boss\'s back room, and a drawer full of voting cards from the cemetery.'], [1950, 'A phone call, a dinner, and a road that goes past your quarry.'], [1985, 'Zoning. It is the dullest word there is, and it is worth more than the numbers.']],
    ideas: ['They\'re going to widen the avenue. I know which side.', 'Run yourself for mayor. I had a sign made. It\'s in the car.'],
    matters: [
      { key: 'licence', t: 'A licence by Friday', x: '{n} has a cousin\'s wedding on Friday, four hundred guests and no licence to pour anything stronger than milk.', yes: 'Get it stamped', no: 'Milk is good for people', ok: 'It came through at four on Friday. You were sent home with a whole ham.', bad: 'It was stamped for the Friday after. They drank anyway and an inspector danced with the bride.', gain: 'word' },
      { key: 'road', t: 'The road goes left or right', x: 'The city is putting a road through and {n} draws the line on the map. {n} has a weak chest and would love a month at the sea.', yes: 'Send {n} to the sea', no: 'Let the road go where it goes', cost: 350, ok: 'It goes left. You bought on the left.', bad: '{n} was replaced while away, by somebody with an excellent chest.', gain: 'cash' },
      { key: 'votes', t: 'Forty votes on one stair', x: '{n} looks after a building with forty voters in it and no light on the stair. Whoever mends the light can have the forty.', yes: 'Mend the light', no: 'They know the way', cost: 30, ok: 'Forty votes, and a man in the ward club who has started to stand up when your name is said.', bad: 'The other side mended it first, and put a flower pot out.', gain: 'book' },
    ] },
  papers: { key: 'papers', label: 'The Papers', has: 'the press', line: 'Keeps a name out, or puts one in.', skill: 'presence',
    daily: { label: 'Names kept out of print', hint: 'Less of what you do is talked about, and what is said is kinder.' },
    weapon: { key: 'front', label: 'A rival on the front page', hint: 'A photograph with his mouth open. The police have to do something about a front page.', book: 1, price: 200 },
    play: { key: 'hero', label: 'Make the boss a public hero', hint: 'Turkeys, a boys\' club, a hospital wing. The street believes in him, and juries read.', months: 6, book: 3, price: 2200 },
    eras: [[1920, 'A reporter with a bad stomach and a good hat.'], [1950, 'A columnist who gets his Christmas case early.'], [1985, 'A young man with a tape recorder who thinks that you are fascinating.']],
    ideas: ['There\'s a girl who writes the recipes. More people read her than read the front page. Let me put a word in.', 'A picture of you with a lion. I know a man with a lion.'],
    matters: [
      { key: 'spell', t: 'They have spelt it right', x: '{n} sets the type at the Courier and has seen tomorrow\'s page. Your name is on it, for once spelt correctly.', yes: 'Ask for a misprint', no: 'Buy a copy', cost: 80, ok: 'It came out as somebody in the shipping news.', bad: 'It came out larger.', gain: 'quiet' },
      { key: 'widow', t: 'A good story about soup', x: '{n} writes the women\'s page and would like something cheerful about the neighbourhood. You have been paying for the soup at the parish hall.', yes: 'Let {n} taste the soup', no: 'No photographs of soup', ok: 'Half a page, and a drawing of the ladle. The priest is unbearable.', bad: 'She found a button in it, and wrote about the button.', gain: 'word' },
      { key: 'column', t: 'A columnist with a bookmaker', x: '{n} owes your bookmaker four hundred and writes six hundred words a day about anybody he likes.', yes: 'Forget the four hundred', no: 'Collect', cost: 400, ok: 'He likes you. It was on page five, between the horses and the dead.', bad: 'He now owes another bookmaker, and likes him.', gain: 'book' },
    ] },
  road: { key: 'road', label: 'The Road', has: 'the way out', line: 'Safe rooms, false papers, and a boat whose captain never looks in the hold.', skill: 'nerve',
    daily: { label: 'Safe rooms and papers', hint: 'Your men are harder to find in a war, and one who has to run gets away.' },
    weapon: { key: 'find', label: 'Find where the other side sleeps', hint: 'Turns up men who have gone to ground, and marks them on the war board.', book: 2, price: 200 },
    play: { key: 'lazarus', label: 'Bring somebody home under a new name', hint: 'One of yours who is locked up walks out as another man.', months: 5, book: 3, price: 1800 },
    eras: [[1920, 'Boats. A bunk behind the coal, eleven days, bring a book.'], [1950, 'Trucks, and a farm upstate that grows nothing.'], [1980, 'Passports. The photographs are always better than the men.']],
    ideas: ['There\'s an island ferry nobody has counted heads on since the war. That\'s a door.', 'We dig. From the club to the river. I started. Don\'t go in the cellar.'],
    matters: [
      { key: 'papers', t: 'A tailor with no name', x: '{n} came in on a dead cousin\'s papers and a man at the port has noticed that the cousin was taller.', yes: 'Get {n} better papers', no: 'Buy {n} thicker shoes', cost: 110, ok: '{n} is a citizen, on paper, and your suits are free.', bad: 'The new papers were a woman\'s.', gain: 'word' },
      { key: 'room', t: 'A room over the bakery', x: '{n} has a room with two doors and no questions. It is warm from four in the morning, on account of the ovens.', yes: 'Take it by the year', no: 'You have rooms', cost: 160, ok: 'Three men have slept there already. All of them have put on weight.', bad: 'It has two doors. The police used both.', gain: 'book' },
      { key: 'captain', t: 'A captain with a leak', x: '{n} runs a boat to the south and needs a new boiler by the end of the month. {n} is not fussy about cargo.', yes: 'Buy the boiler', no: 'Learn to swim', cost: 420, ok: 'She goes like a train now. There is a bunk in it for whoever you say.', bad: 'He bought a bigger hat and the same boiler blew up off the point.', gain: 'book' },
    ] },
  widows: { key: 'widows', label: 'The Widows', has: 'the family\'s own', line: 'Pensions, doctors, school fees and flowers. Nobody looks at this desk twice, and it hears everything.', skill: 'presence',
    daily: { label: 'Pensions and doctors', hint: 'The families are looked after, so the men are steadier and fewer of them ever talk.' },
    weapon: { key: 'forgotten', label: 'Look after a rival\'s forgotten widow', hint: 'She has been waiting for somebody to come. She has a great deal to say.', book: 1, price: 150 },
    play: { key: 'deaf', label: 'A neighbourhood that will not talk', hint: 'Two years of soup, coal and doctors. After that the police ask, and nobody saw it.', months: 8, book: 3, price: 2600 },
    eras: [[1920, 'A tin box, a list and good walking shoes.'], [1950, 'Forty envelopes on the first of the month, and a card at Easter.'], [1985, 'A clinic with a plaque. The plaque has the wrong date on it.']],
    ideas: ['Eleven widows on that street, and three of them are theirs. They got a ham and a handshake. I\'d like to send coal.', 'Marry them off. All of them. To the police.'],
    matters: [
      { key: 'coal', t: 'No coal on the third floor', x: '{n} buried a man who died for you, more or less, and has been burning the chairs.', yes: 'Send a ton of coal', no: 'There is a list', cost: 45, ok: 'She sent back a scarf. It is orange. You will have to wear it once.', bad: 'The coal was delivered to the wrong floor, to a man who writes to the papers.', gain: 'word' },
      { key: 'teeth', t: 'The boy\'s teeth', x: '{n}\'s boy needs his teeth seen to and the father is upstate for another four years on your account.', yes: 'Pay the dentist', no: 'Boys lose teeth', cost: 70, ok: 'The father heard by Sunday. The man who visits him from the District Attorney has stopped bothering.', bad: 'The dentist was a drinker. The boy bites.', gain: 'quiet' },
      { key: 'school', t: 'A bright girl', x: '{n} is top of the class, and the nuns want her to go on. Her mother wants her at the laundry by June.', yes: 'Pay the school', no: 'Laundries need bright girls', cost: 200, ok: 'She wants to be a lawyer. Everybody at the table went quiet, thinking about it.', bad: 'She ran off with a trombonist. The nuns have kept the money.', gain: 'book' },
    ] },
};
export const DESK_KEYS = Object.keys(DESKS) as DeskKey[];

/** Two desks used on the same outfit within a month do more together than apart. */
export const COMBOS: { of: [string, string]; line: string }[] = [
  { of: ['strike', 'inspect'], line: 'The pickets were outside and the inspector was in the cellar. They shut the doors themselves.' },
  { of: ['front', 'hurry'], line: 'It was in the paper in the morning, and in court by the afternoon.' },
  { of: ['rumour', 'ledger'], line: 'First they heard that somebody was stealing. Then they saw who.' },
  { of: ['find', 'forgotten'], line: 'She knew the house. She had ironed the curtains.' },
  { of: ['front', 'strike'], line: 'A photograph of the pickets, with his name on every sign.' },
];
/** Desks that get in each other's way when both are busy. */
export const CLASHES: [DeskKey, DeskKey, string][] = [['papers', 'fix', 'The Papers want the story that The Fix needs buried.'], ['widows', 'books', 'The Widows want money that The Books say is not there.'], ['halls', 'wards', 'The Halls promised a strike on the day The Wards promised quiet.']];
/** A quiet weapon, as it looks from the other end. {p} and {q} are people of the outfit it was used on, {b} its boss, {v} a place of theirs,
 *  {sum} what has gone. `boss` is for when it's the player himself at the top. A line with something in it that isn't so is left out. */
export const SORE: Record<string, { all: string[]; boss?: string[] }> = {
  hurry: { all: ['The file on your people was on the third desk from the window on Monday. On Friday it was on the first.', 'There\'s a lamp on late at the District Attorney\'s, and it\'s your people\'s file that\'s under it. It had been in a drawer for a year.', 'A clerk who drinks with one of yours says that somebody has asked for your people\'s papers, by number.', 'Two men in raincoats have begun to eat their lunch across the road from your people\'s door. They ask for receipts.'] },
  ledger: {
    all: ['{b} had a page of the accounts beside {his} plate at breakfast. It says that {p} has been taking from the box, and now nobody is allowed near the box.', 'Somebody has written to {b} about {p} and the money. {p} has begun to explain it to everybody, one at a time.', '{sum} is missing. A letter with no name on it says that it was {p}, and {b} has read it three times.', '{p} isn\'t to touch the envelopes any more. Somebody sent {b} a year of them, added up, with the difference in red.'],
    boss: ['There was a page of your own accounts beside your plate at breakfast, and nobody will say who put it there. It\'s {p}, and it\'s more than you\'d have thought.', 'You were sent a card with a kitten on it. Inside was a column of figures, with {p}\'s name at the top.', '{sum} has gone out of the box, a few dollars at a time. The letter that told you so had no name at the bottom, and {p}\'s in the middle.', 'Somebody you don\'t know has added up {p}\'s envelopes for the year, and sent you the difference, in red.'],
  },
  rumour: { all: ['By Thursday {p} had heard it from three people, and had stopped sitting next to {q}.', 'Somebody has told {p} what {q} is supposed to have said at the christening. {q} wasn\'t at the christening.', '{p} and {q} have stopped sharing a car. There\'s a story going round, and each of them thinks that the other one started it.', '{p} asked {q} for the money back, in front of everybody. There has never been any money.'] },
  strike: { all: ['Forty men and a drum outside {v}. They know two songs.', 'Everybody who works at {v} walked out at noon, over a stool. Nobody can tell you anything about the stool.', 'There\'s a line of men with placards across the door of {v}, and none of them has ever worked there.', 'Nothing is being delivered to {v}. The drivers say that it\'s a matter of principle, and that the principle will take about a month.'] },
  inspect: { all: ['The mouse was found in the kitchen of {v} at ten past nine. It had a ribbon on, but nobody asked.', 'Three men from the city have measured the back door of {v}, and it\'s four inches too narrow for a fire. It\'s shut until somebody moves the wall.', '{v} has been closed for its own good. The inspector wouldn\'t even take a sandwich.', 'The Board of Health had four letters about {v}, in four different hands, all of them written with the same pen. There\'s a notice on the door.'] },
  front: {
    all: ['Page one, above the fold, with {b}\'s mouth open. The barber has it up beside the mirror, and nobody dares to tell him to take it down.', 'It was in the evening edition, with a map, and a small black hand pointing at each of your people\'s doors.', 'A reporter has written eleven hundred words about your people. All that he got wrong was an address.', 'There\'s a cartoon of {b} in the paper, as an octopus. It has an arm round City Hall.'],
    boss: ['You\'re on page one, above the fold, with your mouth open. Your barber has it up beside the mirror.', 'It was in the evening edition, with a map, and a small black hand pointing at each of your people\'s doors.', 'A reporter has written eleven hundred words about you. All that he got wrong was your age.', 'There\'s a cartoon of you in the paper, as an octopus with a hat on. They\'ve got the hat right.'],
  },
  find: { all: ['Somebody has found out where your people sleep. There was a chalk cross on {p}\'s door this morning.', '{p} moved house on Tuesday, and told nobody. On Wednesday there were flowers on the step, with the new address on the card.', 'A boy has put a handbill through every door where one of your people sleeps, and through no other doors in the street.', 'A very nice man has asked {p}\'s landlady what time the lights go out.'] },
  forgotten: { all: ['Somebody has been to tea with a widow whom your people had stopped visiting. {p} has had to give up a flat, an overcoat and a telephone.', 'A widow whom nobody had been to see since the funeral has had her roof mended, and not by your people. She knew a good deal about {p}.', 'The police knew which of {p}\'s doors to knock at. There\'s an old woman on the avenue who did the ironing there once, and she has a new stove.', '{p}\'s old landlady had kept all the post. She has given it to the first person who asked after her health.'] },
};
export const SORE_TITLES = ['A run of bad luck', 'It never rains', 'It could be a coincidence', 'One of those weeks'];
/** One time in six it comes out whose doing it was. {o} is who paid. */
export const PAID_FOR = { titles: ['That was not bad luck', 'Somebody paid for that', 'It was done on purpose'], lines: ['Somebody downtown says that {o} paid for it.', 'It cost {o} a favour, and whoever did it for them has told his brother-in-law.', 'It was {o}. The man they\'d paid wanted it known that he was worth the money.', '{o} have been buying drinks for a clerk, and this is what the clerk does.'] };
export const CAME_TO_NOTHING = ['{p} has explained it twice.', 'It was very nearly something, {p} says, and showed you how nearly with two fingers.', '{p} has asked if you would like to hear what went wrong in order, or all at once.'];
