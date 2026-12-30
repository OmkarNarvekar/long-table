// What a war is made of, in v2: the kinds of thing you can go for, the one job each crew is given, what can be learnt about a
// man, what he does when he is caught carrying an envelope, and the terms of a peace. The board reads these tables.
import type { TaskKey } from '../types';

export type CatKey = 'leaders' | 'crews' | 'men' | 'places' | 'upstairs' | 'gangs';
export const CATS: Record<CatKey, { label: string; hint: string }> = {
  leaders: { label: 'The men at the top', hint: 'Taking one shakes the whole outfit. They are the best guarded, and the most missed.' },
  crews: { label: 'Crews, and where they drink', hint: 'Hit a crew at its own place and it scatters until it finds another.' },
  men: { label: 'Single men', hint: 'A driver, an earner, a killer. One man at a time.' },
  places: { label: 'Places', hint: 'Whatever pays for the war. Rob it, burn it, or take it.' },
  upstairs: { label: 'The Upstairs', hint: 'Bail, lawyers and money stop when these men stop.' },
  gangs: { label: 'Gangs that answer to them', hint: 'Each has its own reasons. Some can be bought, some frightened, and some are only waiting to be asked.' },
};
export const TASKS: Record<TaskKey, { label: string; hint: string; done: string }> = {
  hit: { label: 'Hit', hint: 'Out at night after their men. It hurts them, and your crew is out in the open.', done: 'went out looking for them' },
  hold: { label: 'Hold a street', hint: 'On the corners of one neighbourhood. It moves the line there your way.', done: 'stood on the corners' },
  guard: { label: 'Guard', hint: 'Round one man, or on one door. Whatever they guard is much harder to reach.', done: 'sat outside with the engine running' },
  hunt: { label: 'Watch them', hint: 'Finds out who sleeps where and who drinks with whom. Turns their cards over.', done: 'asked a lot of questions' },
  earn: { label: 'Keep earning', hint: 'Wars are paid for weekly. These men stay at work.', done: 'kept the money coming' },
};
export const TASK_KEYS = Object.keys(TASKS) as TaskKey[];
/** The third card turned over: something he does that can be waited for. */
export const HABITS = ['sees his mother on Sundays, and brings her a fish', 'gets his shoes done on Thursdays, facing the wall', 'has a girl over a flower shop, and takes the back stairs', 'plays bocce for money on Saturday mornings, and argues', 'goes to six o\'clock mass and sits behind the pillar', 'can\'t pass the bakery on the corner without going in', 'walks the dog himself, late, because he likes the quiet', 'has a tooth being fixed, every other Tuesday', 'plays cards in the same chair every Friday'];
export const WHY_OPEN = ['His driver has been arrested over a dog licence', 'His child has a birthday, and he will not miss it', 'He has quarrelled with the men who guard him', 'He is burying an aunt', 'He has been seen going home at night, twice', 'He is moving his things to another house'];
/** How it went for whoever carries the envelopes. {n} is that man or woman, {T} and {t} whoever was waiting: "They", or "Your people". */
export const RUN_END = {
  fled: ['{n} saw them early, and ran. The satchel got home, with {n} some way behind it.', '{n} went through a laundry, a kitchen and somebody\'s bedroom. The envelope was late, and creased.', 'It went by bus, and then by another bus, the wrong way. {n} delivered it at midnight.', '{T} were waiting at the front of the building. {n} had left by the roof.', '{n} walked into a church, put the satchel under a pew, and came out with a candle. It was still there on Monday.'],
  fought: ['{n} hit the first one with the satchel. It had eleven rolls of quarters in it.', '{n} would not let go of the handle. {T} had to stop, because people were looking.', 'There were three of them, and {n} had an umbrella. It needs a new handle.', '{n} bit one of them. Nobody had planned for that, and {t} left.', 'The satchel went down a flight of stairs with {n} still holding it. The strap wants mending, and so does {n}.'],
  gave: ['{n} held the satchel out before anybody asked for it.', '{n} said "Take it," and sat down on the kerb and had a good cry.', '{T} said good morning. {n} said good morning, and gave them the satchel.', '{n} handed it over, and then ran after them with a button that had come off it.', '{n} wants it understood that {he} has a bad back. {T} have the satchel.'],
  taken: ['{T} took {n} as well as the satchel. By morning they knew every name on the list.', '{n} was gone for two nights. {He} came home without a mark on {him}, and that worried everybody.', '{n} stopped to let a pram go by, and there was no baby in it. The book went with the satchel.', 'Somebody had been put into a policeman\'s coat. {n} stood still, and gave him the satchel to look at, and the book was in it.', '{n} sat in the back of a car for an hour, reading the names out, and somebody with nice handwriting took them down.', 'A girl asked {n} the way. By the time {he} had finished telling her, the satchel had gone, and the book, and the girl.', 'It was raining, and {n} was offered a lift by two men who knew {his} name. {T} have the book. {n} has a cold.'],
};
/** What it means when they've got the book: the first time in a while, and when it's the second book in one war. */
export const LIST = ['Everybody that your people pay is on that list, with the days. Some of them have had a visit already. Two have asked not to be sent anything for a while.', 'It has names in it, and amounts, and what each of them likes at Christmas. A clerk at City Hall has gone to stay with his sister, and hasn\'t said which one.', 'They\'re going down it in order. Everybody as far as the letter F has had a visit.', 'There were thirty names in the book. This morning nine of them weren\'t answering the door.', 'Everybody in that book is going to be offered a little more, by somebody else.'];
export const LIST_AGAIN = ['It\'s the second book that they\'ve had in this war. Nobody had thought of changing the names.', 'They had one of our books already, and somebody was heard to say that the new one was neater.', 'So that\'s two. Upstairs they\'re talking about writing it backwards.'];
export const LIST_TITLES = ['They have the list', 'The satchel didn\'t come home', 'They know who gets paid', 'Every name, and every day'];
/** The gangs that were sent for, on the first day of a war. {g} is their names, {e} the other side. */
export const CALLED = {
  came: ['{g} came, with bats.', '{g} turned out. They\'d brought sandwiches, and a flag that somebody\'s sister had made.', '{g} were there before dark, and wanted to know where to put the car.', '{g} came, and asked if there was a photograph of the other side.', '{g} are standing where they were told to stand. They\'ve been told to look large.'],
  nobody: ['Nobody came.', 'There was room for sixty in the yard, and the cat had it to itself.', 'The coffee was made for forty. It has been poured away.', 'Not one of them turned out.'],
  stalled: ['{g} have a wedding, a cold and a cousin just off a boat.', '{g} sent word that they were on their way. They sent the same word the next day.', '{g} would like to know first who else is coming.', '{g} said yes on the stairs, and nobody has seen them since.', '{g} would come at once, if the man with the keys weren\'t at his mother\'s.'],
  gone: ['{g} are with {e} now. They sent a boy to say so, which was decent of them.', '{g} have gone over to {e}, and they\'ve kept the ladder that they borrowed.', '{g} turned out, for {e}. They waved.', 'It turns out that {g} had lunch with {e} on Tuesday, and that\'s whose they are now.'],
};
export const CALLED_TITLES = { you: ['Who came when you called', 'You sent for your friends', 'They were asked to turn out'], them: ['Who came when they were called', 'The word went round the gangs', 'They were asked to turn out'] };
/** A night of it on the board. {n} is whoever it went badly for, or was shot at, and {m} the other one. */
export const NIGHT = {
  dead: ['{n} is dead. It was {m}, and there was a woman at a window.', '{n} stopped for a paper on the way home. {m} had stopped there first.', 'They found {n} in a doorway two streets from home, with the key out. It was {m}.', '{m} was waiting across the road from supper until dark. {n} is dead.'],
  hurt: ['{m} and {n} met outside a cinema. {n} came off worse, and so did the box office.', '{m} put {n} through the door of a hardware shop. The shop had just had it mended.', '{n} was having a shoe mended when {m} walked in, and went home in the other one.', '{m} caught up with {n} on the steps of the library. It was over before anybody could tell them to be quiet.', '{n} has two black eyes, and a story about a door. The door was {m}.', '{m} and {n} had it out in the fish market, and {n} will smell of it until Sunday.'],
  missed: ['{m} fired twice at {n} and hit a barber\'s pole.', '{m} shot at {n} from a moving car, and killed a letter box.', '{m} had {n} in the doorway of a bakery, and hit a wedding cake.', '{m} shot across the avenue at {n}, and a bus went by at the wrong time. It has two windows out.'],
  turned: ['{n} went looking for {m}, and {m} was behind {him}.', '{n} waited four hours for {m}, outside the wrong house.', '{n} followed {m} onto a bus, and {m} got off it by the other door.', '{n} went up to see {m} and was stuck in the lift until morning.'],
};
/** Weeks before a war: what somebody has noticed. {e} is who it is. */
export const COMING = ['Two of the wives have gone to stay with sisters, in the same week.', 'The barber on the corner has moved his chairs away from the window.', 'Nobody from {e} has been in the usual bar for nine days. The barman has noticed, and has taken down the good mirror.', 'The insurance man came without being sent for, and asked who had the policy on the front windows.', 'A boy was paid a dollar to count the cars outside your people\'s door. For another dollar he said who had paid him.', 'Six men from {e} were in the gunsmith\'s on Saturday. They told the gunsmith that it was about fishing rods.', 'Somebody rang the garage and asked, very politely, what time everybody goes home.', 'A man who owes money to two sides paid your people first, and in full, and wouldn\'t stay for a drink.'];
/** What can be done about it, by those who can do something, and what the rest are told. */
export const COMING_TOP = ['It\'s {e}. Nobody has said so. There are still a few weeks, and the War Room has a page about them now: you could talk, you could get ready, or you could go first and be blamed for it.', 'That means {e}. You\'ve got some weeks, and what can be done with them is in the War Room. Talking is the cheapest of it, and nobody wants to be the one who brings it up.', 'It\'s going to be {e}. They\'ll need a few weeks to be sure of it themselves. You can send somebody to see them, or lay things in, or start it: it\'s all in the War Room.', '{e} have made up their minds, or they\'re about to. There\'s a page about them in the War Room, with the things on it that can still be done.'];
export const COMING_REST = ['It\'s {e}. Nobody has said so. It\'ll be a few weeks yet, and nobody has asked what you think.', 'They say that it\'s {e}. It hasn\'t started, and all the older men have bought shoes.', 'That means {e}. Everybody has been told to sleep somewhere else two nights a week, and not to say where.', 'It\'ll be {e}, when it comes. There\'s a page about them in the War Room, if you\'d like to know how many of them there are.'];
export const COMING_TITLES = ['Something is coming', 'They\'ve gone quiet', 'You can feel it in the street', 'A few weeks, at the most'];
/** Said of one of our own who can't stand it any more: his name goes in front. */
export const NERVES = ['has gone home for a hot dinner, and nobody can stop {him}', 'hasn\'t slept since Sunday, and laughs at the wrong things', 'has been crying in the pantry, and says that it was onions', 'walked out for cigarettes on Monday. It is Wednesday', 'fired at a coat stand on Tuesday night, and hit it', 'gets up at three to count everybody', 'won\'t sit in any chair but the one behind the stove'];
export const STAKE_WHY: [string, string][] = [['wants their streets', 'has a payroll'], ['lost a friend to them', 'is losing money every night'], ['has never looked so important', 'says it will all end in court'], ['has not been bored since it began', 'has a daughter getting married']];
export interface Term { key: string; label: string; hint: string; harsh: number }
export const TERMS: Term[] = [
  { key: 'streets', label: 'Two of their places', hint: 'The usual price.', harsh: 2 }, { key: 'money', label: 'Money', hint: 'A quarter of what they have.', harsh: 1 },
  { key: 'man', label: 'One of their men, handed over', hint: 'Whoever killed the most of yours.', harsh: 4 }, { key: 'sorry', label: 'An apology, out loud', hint: 'Their boss says it in front of people.', harsh: 2 },
  { key: 'gang', label: 'One of the gangs that pay them', hint: 'It pays you now.', harsh: 2 }, { key: 'nothing', label: 'Nothing. Everybody goes home', hint: 'They will wonder about it for years.', harsh: -2 },
];
export const AIMS = { street: 'A neighbourhood', man: 'One man', debt: 'Money that is owed', end: 'The end of them' } as const;
/** The table at the end of a war: how they came, who is ahead, and what each thing that can be asked for looks like when it's given. */
export const TABLE = {
  look: ['{e} have sent two men and a cake.', 'There are two men from {e} at your kitchen table, with their hands where you can see them.', '{e} have come in their shirtsleeves, so that everybody can see that they\'ve brought nothing.', 'The man from {e} left his pistol on the hall table, and a box of pastries beside it.'],
  ahead: ['They have lost more than you have, and they know that you know.', 'They\'re tired, and two of them have black ties on.'],
  level: ['Neither of you is winning. Everybody is very polite.', 'It\'s about even, and each side has brought somebody who can count.'],
  behind: ['They\'re ahead, and they let you see it. You won\'t get much.', 'They\'ve had the better of it, and they ate before they came. You won\'t get much.'],
  last: ['What you ask for tonight is what they will be thinking about in ten years.', 'They\'ll say yes to something. It had better be something that they can still say yes to in the spring.', 'You get to ask for one thing. They\'re watching your mouth.'],
  yield: ['They wanted two doors, and they had brought the names on a card. You signed nothing. You gave them the keys.', 'They knew which two they wanted. One of them had been round to look at the curtains.'],
  streets: ['They had the keys with them. They\'d known what you would ask for.', 'They wrote down two addresses, and asked if the old man behind one of the counters could stay on.'],
  man: ['They were a long time answering. {n} drove the car that they had come in.', 'They asked if it could be anybody else. It was {n} that you wanted, and they stopped asking.'],
  sorry: ['{n} said it, in a full restaurant, to a point on the wall above your head.', '{n} had to say it twice, because of a noise in the kitchen.'],
  gang: ['{g} are yours. Nobody had asked them, and they said so.', '{g} come to you from the first of the month. They\'ve sent round to ask what you drink.'],
  nothing: ['"Nothing," you said. They asked if they could step outside and talk about it.', 'You told them that it was over, and that they could go home. They went down the stairs backwards.'],
};
