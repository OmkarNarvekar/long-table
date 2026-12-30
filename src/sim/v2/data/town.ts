// What a city argues about. Each question has two answers, the reasons that people give for either, what a job for one side is for,
// and how it's told when the day comes. {a} {b} outfits, {n} {m} people, {h} a neighbourhood, {s} an office, {v} a place.
// "He" is always {n}, and is turned when {n} is a woman. To add one: a row here, a maker and a `then` in ../town/questions.ts.
import type { OfficeWant, PromiseKind, QuestionKey } from '../types';

export interface Ask { label: string; ask: string; yes: string; no: string; for: string[]; against: string[]; work: [string, string]; did: [string, string]; tip: string }
export const QUESTIONS: Record<QuestionKey, Ask> = {
  street: {
    label: 'Who collects in {h}', ask: '{a} and {b} both send a man round {h} on a Friday. The shops can\'t pay twice, and they\'ve begun to say so.', yes: 'It goes to {a}', no: 'It goes to {b}',
    for: ['Their man takes his hat off in the shop.', 'They found the fellow who was breaking windows.', 'He pays them already, and he isn\'t going to start again with somebody new.', 'His wife\'s cousin drives for them.'],
    against: ['The other lot are cheaper by two dollars.', 'Somebody\'s dog was kicked, and he knows by whom.', 'He was promised that it would be the last time, and it was the last time twice.', 'He\'s known the others since they were in short trousers.'],
    work: ['It would show {h} who looks after it.', 'It would make {a} look as if they couldn\'t hold a door shut.'], did: ['{h} pays {a} now, and only {a}. The man from {b} was given a coffee, and told.', '{h} pays {b} now. The man from {a} came on the Friday as usual, and nobody had an envelope.'],
    tip: 'Whoever loses gives up a place there, and won\'t forget it.',
  },
  ward: {
    label: 'Does {n} keep the ward', ask: '{n} has had {s} for years. There\'s a streetlamp out, the drains are bad, and somebody has begun to count what he spends on hats.', yes: 'He keeps it', no: 'He goes',
    for: ['He got her boy a job with the city.', 'He came to the funeral, and stayed for the ham.', 'He\'s a thief, and he\'s their thief.', 'He always remembers the name of the dog.'],
    against: ['The drains.', 'He was promised a licence in the spring, and it\'s been spring twice.', 'There\'s a nephew who\'d like it.', 'He counted the hats himself.'],
    work: ['It would give {n} something to be thanked for.', 'It would be one more thing that {n} had let happen.'], did: ['{n} keeps his ward. There was a parade, with nine people in it.', '{n} has lost his ward. He took the lamp from the office with him.'],
    tip: 'A ward boss decides who gets a licence, a job or a quiet word. A new one will owe whoever put him there.',
  },
  captain: {
    label: 'Is {n} sent to another precinct', ask: '{n} has {s}. Downtown would like somebody cleaner there, and downtown is asking what people think.', yes: 'He\'s moved', no: 'He stays',
    for: ['His men sleep in the back of the bakery.', 'There were two windows broken, and nobody came until the glass had been swept.', 'He wants the chair for himself.', 'He\'s had his envelope from everybody, and done nothing for any of them.'],
    against: ['You know where you are with him.', 'The next one might be honest.', 'He found her purse, with the money in it.', 'He\'s cheap, for a captain.'],
    work: ['Another bad night on his streets, and {n} is finished.', 'It would be a feather in {n}\'s cap, if anybody asked who\'d arranged it.'], did: ['{n} has been sent to the harbour, to look after boats. Somebody new has his chair.', '{n} stays where he is. He walked round the whole precinct the next morning, saying hello.'],
    tip: 'The captain decides how often the police come down your street. A new one has to be bought all over again, if he can be.',
  },
  strike: {
    label: 'Does the strike hold', ask: 'The men have walked out, and {n} has told them that it\'ll be over by the end of the month. He didn\'t say how. There are carrots rotting in {h}.', yes: 'It holds', no: 'It breaks',
    for: ['He has two sons on the gate.', 'She\'s feeding eleven of them, out of one pot.', 'If this one breaks there won\'t be another.', 'He was hit by a policeman, and he\'s enjoying it.'],
    against: ['He has a ship full of bananas.', 'The rent is due whether they hold or not.', 'He\'s being paid by the day to say so.', 'His shop has sold nothing for three weeks.'],
    work: ['It\'s for the strike. They need the money, or the quiet.', 'It would put the wind up the men on the gate.'], did: ['The strike held. They went back on the Monday with nine cents more, singing, and out of tune.', 'The strike broke. They went back in twos and threes, and didn\'t look at each other.'],
    tip: 'If it holds, the union is strong and remembers who helped. If it breaks, {n} is finished.',
  },
  parish: {
    label: 'Is the card room shut', ask: '{n} has preached three Sundays running about {v}, in {h}. {a} say that it\'s only cards.', yes: 'It\'s shut', no: 'It stays open',
    for: ['Her husband was paid on Friday, and came home on Sunday.', 'There was a fight, and somebody bled on a christening.', 'He lost his watch there.', 'He thinks that the noise is worse than the sin.'],
    against: ['It keeps them off the corner.', 'They bought the church a boiler, and nobody has given it back.', 'He plays there himself, on Tuesdays.', 'He sells them the sandwiches.'],
    work: ['{n} would call it a sign.', 'It would give people something else to talk about than cards.'], did: ['{v} has been shut. {n} was very gracious about it, for nearly an hour.', '{v} stays open. {n} has moved on to the pictures.'],
    tip: 'If it\'s shut, {a} lose a season\'s money from it.',
  },
  block: {
    label: 'Do they knock down the row', ask: '{n} has bought half a street in {h}, and wants to knock it down and put up something with a doorman. There are forty families in it.', yes: 'It comes down', no: 'It stands',
    for: ['He\'s been offered a flat with a bath.', 'The roof is on his bed.', 'He has the contract for the bricks.', 'He\'d get four times what he paid.'],
    against: ['She was born in the front bedroom, and she means to die in it.', 'There\'d be nobody left to buy bread.', 'He has asked where they\'d go, and nobody has told him.', 'It\'s the only wall in {h} that\'s any good for handball.'],
    work: ['It would help some people to make up their minds to move.', 'It would cost {n} more than the street is worth.'], did: ['The row came down in a week. There\'s a sign up, with a picture of a tree.', 'The row stands. {n} has sold it to a man who doesn\'t read.'],
    tip: 'If it comes down, the neighbourhood gets richer and there are fewer people in it who know you.',
  },
  election: {
    label: '{n} or {m}', ask: 'They\'re voting for {s}. It\'s {n} against {m}, and each of them has kissed the same baby.', yes: '{n}', no: '{m}',
    for: ['He was given a ham.', 'He says what he thinks, and it\'s what she thinks.', 'He\'s had the same poster up since the last one.', 'His brother has been promised a job with a chair in it.'],
    against: ['She wouldn\'t let him in the house.', 'The other one paid for the band.', 'He looked at his watch at the graveside.', 'His brother was promised a job the last time.'],
    work: ['It would be worth a few hundred votes to {n}.', 'It would be worth a few hundred votes to {m}.'], did: ['{n} has {s}. The other one said that it had been a privilege.', '{m} has {s}. {n} has asked for the boxes to be opened, and they\'ve been lost.'],
    tip: 'Every voice here is votes on the day. A ward boss, a priest or a union can bring a whole block of them, and can promise it twice.',
  },
  narcotics: {
    label: 'Do the big families sell it', ask: 'There\'s more money in one suitcase of it than in a year of cards. Every boss in the city has been asked what he thinks, and most of them are waiting to see what the others say.', yes: 'They sell it', no: 'They keep it out',
    for: ['Somebody will sell it. It might as well be him.', 'He has seen what was in the suitcase.', 'He\'s doing it already, and he\'d like to stop lying about it.', 'His boys are earning less than waiters.'],
    against: ['The judges won\'t take money for that.', 'He buried a nephew.', 'It brings the federal men, and they can\'t be bought a drink.', 'He\'s an old man, and he said no in front of his mother.'],
    work: ['It would show them how much money there is in it.', 'It would show them how much trouble there is in it.'], did: ['Nobody said yes. By the summer, everybody was selling it.', 'They shook hands on it. It\'s to be kept out, and anybody who brings it in is on his own.'],
    tip: 'It settles what most of the big outfits will do for years. If they sell it, they get richer, and so do the federal files.',
  },
  bid: {
    label: 'Whose friend is {n}', ask: '{n} has {s}, and expensive tastes. {a} have sent a case of something. {b} have sent a car.', yes: 'He\'s {a}\'s friend', no: 'He\'s {b}\'s friend',
    for: ['He was at the wedding.', 'He owes them for his roof.', 'He\'s been told what they know about the summer house.', 'They ask nicely, and they ask once.'],
    against: ['It was a very good car.', 'The others were rude to his wife at a dance.', 'He doesn\'t like to be seen with anybody from {h}.', 'He thinks that the others will still be here in ten years.'],
    work: ['It would be a favour to {n}, and {a} would let him know who\'d asked.', 'It would be a favour to {n}, and {b} would let him know who\'d asked.'], did: ['{n} eats with {a} now, on the first of the month.', '{n} eats with {b} now. He sent back the case, and kept the bottles.'],
    tip: 'Whoever wins has him on the payroll. The other one loses whatever he had there.',
  },
  da: {
    label: 'Do they go after {a}', ask: '{n} needs a name for the front page, and he has written {a} on a piece of paper. He hasn\'t shown it to the paper yet.', yes: 'He goes after them', no: 'He finds somebody else',
    for: ['They\'ve got too loud.', 'He wants to be governor, and they photograph well.', 'He\'s been told where to dig.', 'She\'s seen what comes out of the back door of that place.'],
    against: ['There\'s nobody who\'d stand up in court and say it.', 'He was at school with one of them.', 'It would take two years, and there\'s an election in one.', 'He\'s afraid of what they\'d say about him.'],
    work: ['One more thing in the paper, and he\'ll have to.', 'It would give {n} something else to look at.'], did: ['{n} has gone after {a}. There were photographers on the steps before there were policemen.', '{n} has found somebody else to be angry with. {a} sent nothing, and he noticed.'],
    tip: 'If he does, the police and the courts are all over them for a year.',
  },
  peace: {
    label: 'Does the war stop', ask: '{a} and {b} have been at it for months, and there isn\'t a florist in the city who\'ll give credit. Somebody has said the word "enough". Nobody will say who it was.', yes: 'It stops', no: 'It goes on',
    for: ['He has buried a cousin and a driver.', 'It\'s costing him nine thousand a week.', 'He can\'t take his wife to the restaurant.', 'He has nothing against them, now that he thinks of it.'],
    against: ['He\'s winning, or he\'s been told that he is.', 'They haven\'t paid for the first one yet.', 'He sells to both of them.', 'He\'d like to see them both with less furniture.'],
    work: ['It would give them a reason to sit down.', 'It would keep them at each other\'s throats.'], did: ['It has stopped. {a} and {b} ate at the same table, and somebody tasted the soup first.', 'It goes on. They got as far as the car park.'],
    tip: 'It moves with every man who dies, and with whoever offers them a room to talk in.',
  },
  bars: {
    label: 'Are the back rooms left alone', ask: 'There\'s a new broom at the station house in {h}, and it isn\'t {n}\'s idea. He has been told to raid something by the end of the month, or to say why not.', yes: 'They\'re left alone', no: 'They\'re raided',
    for: ['He drinks in one of them.', 'It\'s only beer and a piano.', 'They pay for the football shirts.', 'His men would have to go in with their own cousins inside.'],
    against: ['There\'s a girl of fifteen carrying glasses.', 'He\'d like his picture in the paper, holding an axe.', 'It\'s next to the school.', 'They stopped sending him the envelope.'],
    work: ['It would keep the police busy at the other end of town.', 'It would bring them down on every back room in {h}.'], did: ['The back rooms of {h} are left alone. There was a raid on a tea shop.', 'They raided every back room in {h} on one night. It was raining, and they made everybody stand in it.'],
    tip: 'If they\'re raided, every place there gets more attention from the police, whoever owns it.',
  },
};
/** Which way it's going, told from the yes side. */
export const GOING: [number, string][] = [[24, 'It\'s as good as settled'], [9, 'It\'s going that way'], [2, 'By a nose'], [-2, 'It could go either way'], [-9, 'By a nose, against'], [-24, 'It\'s going the other way'], [-1e9, 'It\'s as good as lost']];
export const TALKED = ['He walked you to the corner, which he doesn\'t do. He\'ll see it your way.', 'It took two coffees. He said "all right" to the second one.', 'He said that he\'d been thinking the same thing himself. He hadn\'t.'];
export const UNTALKED = ['He heard you out, and then told you about his knee.', 'He said that he had his own opinion, and that he\'d had it before you were born.', 'He agreed with everything that you said, and shut the door.'];
export const BOUGHT = ['He put it in his hat, and put the hat on.', 'He said that he couldn\'t possibly. He\'d moved the ashtray to make room for it.', 'He counted it twice, and asked after your mother.'];
export const UNBOUGHT = ['He looked at the money, and called his wife in to look at it too.', 'He\'s honest. It was very embarrassing for both of you.'];
export const LEANED = ['He has a good memory for faces. He\'s going to vote for yours.', 'He sat down on the stairs. He said to tell you that it was all right, though you were standing in front of him.', 'He\'ll do it. He\'s sent the children to his sister\'s.'];
export const UNLEANED = ['He\'d been threatened by better than you. He gave you their names.', 'He got up, and it turned out that there was a great deal of him.'];
export const FOUND_TWO = ['He has given his word on it. He\'s given it to both sides, a day apart, in the same chair.', 'He shook hands on it with somebody on Tuesday, and with somebody else on the Wednesday. He\'s had two hams.'];
export const EXPOSED = ['You let each of them know about the other. He had to leave the christening by the window, and nobody is asking what he thinks any more.', 'There were two men on his step when he got home, and they\'d been comparing notes.'];

export interface PromiseText { label: string; hint: string; what: string; tip: string }
export const PROMISES: Record<PromiseKind, PromiseText> = {
  voice: { label: 'Your voice, on something he cares about', hint: 'You\'ll say what he wants said, and be seen saying it.', what: 'to speak up for {s}', tip: 'It\'s kept if you\'re on that side when the day comes.' },
  quiet: { label: 'Two quiet months on his street', hint: 'No jobs of yours there.', what: 'that nothing of yours would happen in {h}', tip: 'It\'s broken by any job that you do in that neighbourhood before the day.' },
  job: { label: 'A job done for him', hint: 'He has something in mind. It goes on your list.', what: 'to do a job for him', tip: 'It\'s on The Work page. It\'s kept if it comes off.' },
  money: { label: 'Money, when you\'ve got it', hint: 'Two months to find it.', what: '{sum}', tip: 'Take it to him before the day.' },
  one: { label: 'That you\'ll owe him one', hint: 'It costs nothing today.', what: 'that you\'d owe him one', tip: 'He\'ll come for it when he needs it. It\'s never when you\'d have chosen.' },
};
/** What he wants, when he comes for it. "He" is only ever {n}, so whoever else is in it goes without. `girl`: only if {n} has a daughter. */
interface Called { t: string[]; s: string[]; girl?: string; yes: [string, string]; did: string[] }
export const CALLED_IN: Record<'money' | 'man' | 'silence', Called> = {
  money: {
    t: ['He\'s come about that favour', 'You said you owed him one', 'It\'s {sum}, and it\'s by Saturday'], yes: ['"You\'ll have it by Friday."', 'It costs {sum}.'],
    girl: '{n} was sitting in your kitchen when you came in. He had his hat on his knee. "You said that you owed me one," he said. "It\'s my daughter. It\'s {sum}, and it\'s by Saturday."',
    s: [
      '{n} walked beside you for two streets before he said it. "There\'s somebody who wants {sum} from me by Saturday," he said, "and it isn\'t somebody who waits until Monday. You told me once that you owed me one. I\'ve been saving it."',
      'There was a piece of paper under your door, folded very small. "You\'ll remember what you said," it began, and it ended with {sum}, and Saturday. {n} was across the road, to see if you\'d got it. He won\'t say what it\'s for.',
      '"I never thought that I\'d ask," said {n}. You could tell that he\'d been practising it on the stairs. It\'s {sum}. It\'s for the roof, or else it\'s for whoever holds the paper on the roof. He said it both ways, and he has until Saturday.',
      '{n} asked how you were, and how everybody was, and if that was a new chair. Then he put his hands flat on your table. "{sum}," he said. "Before Saturday. You did say."',
    ],
    did: ['You sent it round in a cake box. The boy who took it had eaten some of the cake.', 'You counted it out on the table, and {n} counted it again, and said that it was only habit.', '{n} had it by the Friday, in a plain envelope. He\'d asked you not to write anything on it, so you\'d drawn a small boat.'],
  },
  man: {
    t: ['He wants somebody hidden', 'It\'s only for a month', 'Somebody with one suitcase'], yes: ['"There\'s the back room."', 'The police will want to know who it is.'],
    s: [
      '{n} had brought a cousin with one suitcase and no luggage label. "Something stupid happened in {h}," said {n}. "It\'s for a month. You said that you owed me one."',
      'It was past eleven when {n} knocked. There was somebody else on the stairs, with one suitcase and no shoes. "You said that you owed me one," he said. "This is it. It\'s a month, and nobody\'s to hear a voice. They\'re still looking in {h}."',
      '"Have you still got that back room?" asked {n}. You said that you had. He went down to the street, and came back with a suitcase and a person of about nineteen, who ate a whole loaf without sitting down. There\'s a policeman in {h} with a broken jaw. "A month," said {n}. "You did say."',
    ],
    did: ['There was no trouble. Your guest ate like a horse, and never once went near the window. The policeman who came to ask had a list, and your name is on it now.', 'A month is a long time in a back room. Your guest has painted it. Somebody came twice from the station house, and asked about the smell of paint.', 'You got used to the cough behind the wall. On the last day there was a clean plate, and a note to say thank you, and a policeman on the other side of the road.'],
  },
  silence: {
    t: ['He wants you to have seen something', 'He needs you to have been there', 'Where you were that night'], yes: ['"I won, as I remember."', 'You\'ll have to say it to a policeman.'],
    s: [
      '{n} had written it down for you, so that you\'d get it right. You were with him on the fourteenth, playing dominoes. You\'d said that you owed him one.',
      '"What did we have for supper on the ninth?" asked {n}. You\'d no idea. "Rabbit," he said, "and we played cards after it until past one, and you cheated. You said that you owed me one. Somebody\'s going to ask you about the rabbit."',
      '{n} has an evening for you to remember, with a café in it, and a game of draughts that went on until they put the chairs up. You weren\'t there. Neither was he, and that\'s what the police would like to ask him about. "You did say that you owed me one," said {n}.',
    ],
    did: ['You said it to a policeman, and then to another one, who wrote more slowly. {n} had wanted you to have lost.', 'You told it very well, with the weather in it. They asked who\'d kept the score. You said that it was {n}.', 'It was read back to you by somebody with a cold, and it sounded even less likely. You signed it.'],
  },
};
export const KEPT = ['You did what you\'d said you would. {n} has been telling people, in the voice that he uses for miracles.', '{n} shook your hand for a long time, and then went and got somebody else to shake it.', '{n} had told three people that you wouldn\'t. He has been round to all three of them.', 'It was no more than you\'d said. {n} wrote it down anyway, with the date.'];
export const BROKE = ['You\'d given {n} your word. He\'s taken it round the neighbourhood, to show people what it looks like.', '{n} didn\'t shout. He asked if you\'d forgotten, and you both knew that you hadn\'t.', '{n} crossed the street to shake your hand, and then didn\'t. A good many people were watching.', 'You\'d said that you would. {n} has been telling it as a story, and it gets a little better every time, and you\'re always in it.'];
export const PAID_BACK = ['{n} had said that he owed you one, and he was as good as his word.', '{n} did it, and he looked ten years younger afterwards. It had been on his mind.'];
export const WELSHED = ['{n} remembered the day, and the place, and what you\'d both been eating. He didn\'t remember owing you anything.', '{n} was out. He was out for a week, with the lights on.'];

export const OFFICE_WANTS: Record<OfficeWant, { label: string; line: string; help: string; hint: string }> = {
  up: { label: 'Wants a bigger chair', line: 'He has measured the curtains in somebody else\'s office. {x} is what he\'s after, and he needs his name in the paper.', help: 'Get him a headline', hint: 'A name, an arrest, a lost child found. He doesn\'t mind which.' },
  rich: { label: 'Wants money', line: 'He has a boat that he can\'t afford, and a wife who thinks that he can. Whoever pays the most is his friend, until somebody pays more.', help: 'Help him with the boat', hint: 'He won\'t say what it\'s for. He\'ll say "the boat".' },
  clean: { label: 'Wants to clean it all up', line: 'He means it. He has read a book. He\'s going to start with whoever makes the most noise, and he can\'t be given anything, not even lunch.', help: 'Give him somebody', hint: 'He\'d take an honest tip from the devil, if it were an honest tip.' },
  rest: { label: 'Wants to be left alone', line: 'He has two years until his pension, and he\'s counting them on a calendar with boats on it. He\'ll do nothing for anybody, or against anybody, if nobody makes him get up.', help: 'See that nothing happens', hint: 'Keep things off his desk. He\'ll be grateful, and he\'ll be asleep.' },
};
export const HELPED: Record<OfficeWant, string> = {
  up: 'It was on page three, with a photograph. {n} has bought eleven copies. He knows who arranged it.', rich: '{n} said that he didn\'t understand what it was for, and put it in the drawer that locks.',
  clean: 'You left it on a bench, in an envelope with no name on it. {n} has it on his wall, with string. He doesn\'t know that it was you, but he has an idea.', rest: 'You had a word with four people about {n}\'s quiet afternoon. He slept through the whole of it, and he sent you a pear.',
};

/** The same questions, put another way, and other ways that they've ended. A city argues about the same things for a hundred years. */
export const AGAIN: Record<QuestionKey, { ask: string[]; yes: string[]; no: string[] }> = {
  street: { ask: ['A butcher in {h} has been paying {a} and {b}, and he has put up a sign that says so. Both of them would like the sign to come down.', 'Two men met in the same doorway in {h}, on the same Friday, for the same envelope. One was from {a} and one was from {b}. They were very polite, and somebody has to stop coming.'], yes: ['{a} have {h} to themselves. {b} sent a man to collect his umbrella.', 'It was settled in the butcher\'s. {h} belongs to {a}, and {b} can buy their sausages somewhere else.'], no: ['{b} have {h} to themselves. {a} say that they were thinking of leaving.', 'The shops of {h} pay {b} now. They told {a} by putting the shutters down, one after another.'] },
  ward: { ask: ['{n} was late for a funeral in {h}, and it was noticed. He has {s}, and there are people who think that he has had it long enough.', 'Somebody has written to the paper about the drains in {h}, and signed it. {n} has {s}, and he has begun to be seen on foot.'], yes: ['{n} keeps his ward. The drains are going to be looked at by a committee, and he\'s the committee.', 'Nobody could find anybody who\'d do it better for the money. {n} stays.'], no: ['{n} is out. They gave him a clock, and it was a cheap clock.', '{n} went to bed with a ward, and got up without one. Nobody has picked up his telephone since.'] },
  captain: { ask: ['There\'s a letter downtown about {n}, who has {s}. It has eleven signatures on it, and nine of them can write.', '{n} has been told that there\'s a very nice precinct by the reservoir. He has {s}, and he hates birds.'], yes: ['{n} has gone to the reservoir. There are a great many birds.', '{n} had cleared his desk by four, and it took two men to carry the drawer.'], no: ['The letter about {n} has been lost, and the man who lost it has a new coat.', '{n} stays. He bought the whole station house a cake, and stood over it until they\'d eaten it.'] },
  strike: { ask: ['They walked out over a man\'s hand and the machine that took it. {n} says that nobody goes back until there\'s a guard on it. The ships are standing in a row off {h}.', 'It was going to be one day. {n} got up on a barrel in {h}, and now it\'s until they win.'], yes: ['It held. The company signed at four in the morning, with somebody else\'s pen.', 'They won. {n} was carried down the street in {h}, and dropped once.'], no: ['It\'s over. Somebody opened the gate, and somebody else went through it, and then it was everybody.', 'The strike ran out of soup on a Thursday. By the Friday they were all at work.'] },
  parish: { ask: ['A woman came to {n} with an empty pay packet, and {n} has taken it into the pulpit with him. It came from {v}, and {v} belongs to {a}.', '{n} stood outside {v} on Saturday with a lamp and a notebook, writing down who went in. {a} would like it to stop.'], yes: ['There\'s a chain on the door of {v}. {n} has the key, and doesn\'t know what to do with it.', '{v} is shut. {a} have been to Mass to be looked at.'], no: ['{v} is still open. {n} was given a new roof, and it hasn\'t come up since.', 'Nobody stopped going to {v}. They\'ve begun to go in by the yard.'] },
  block: { ask: ['There are men in {h} with a long tape measure, and they won\'t say what they\'re measuring. {n} sent them. He has the papers for a whole row.', '{n} wants a garage where the row in {h} is. The families in it have had a letter each, and it was the same letter.'], yes: ['They began at the end with the baker. {h} has a hole in it now, and a fence with a man asleep behind it.', 'The last family left the row with a piano on a cart. {n} held the horse.'], no: ['The row is still there. Somebody has painted all the doors green, to show that they can.', '{n} has gone off the idea. He was seen in {h} looking for his tape measure.'] },
  election: { ask: ['{s} is going to a vote. {n} has a band, and {m} has a truck with a loudspeaker, and they\'ve met twice at the same corner.', '{n} and {m} both want {s}. One of them has promised a park, and the other has promised the same park.'], yes: ['It was {n}, by more votes than there are people. He has {s}.', '{n} won. There was dancing, and a man fell off a tram.'], no: ['It was {m}. They\'d run out of chalk before the end of it.', '{m} has {s}. {n} shook his hand for the photograph, and wiped it.'] },
  narcotics: { ask: ['It has come up again, over the coffee. One of them has a nephew who made more in March than his uncle made in ten years.', 'A chemist has been to see four of the bosses, with samples. Two of them threw him out, and one of those asked him to come back.'], yes: ['They said that it would only be for a year, and only to people whom they didn\'t know.', 'It\'s settled. They\'ll sell it, and none of them is going to mention it to his mother.'], no: ['The answer was no, and the chemist has left town in a hurry.', 'They voted it down. Two of them had tears in their eyes, and one of those was thinking of the money.'] },
  bid: { ask: ['There were two baskets of fruit on {n}\'s desk on Monday. One was from {a} and the other was from {b}. He has {s}, and he hasn\'t touched either.', '{n} has let it be known that his daughter is getting married. He has {s}. {a} have offered the hall, and {b} have offered the hall and the band.'], yes: ['{n} has chosen {a}. {b} have asked for the fruit back.', '{a} were sat at the top table, with {n}\'s mother. {b} saw the photographs.'], no: ['{n} has chosen {b}. He told {a} by not telling them.', '{b} have {n} now. {a} found out when he crossed the street.'] },
  da: { ask: ['{n} has rented a second room, and put a lock on it. There\'s a picture on the wall in there, with {a} written under it.', 'A clerk in {n}\'s office has been asking for old papers about {a}. He asked very quietly, and he asked everybody.'], yes: ['{n} went on the steps and said {a} eleven times. It\'ll be in every paper in the city.', 'They came for {a}\'s books on Tuesday, with a cart. {n} held the door open himself.'], no: ['The picture has come down. {n} has decided that he\'s against slot machines.', '{n} says that there never was a file on {a}. He was holding it at the time.'] },
  peace: { ask: ['A priest has been carrying notes between {a} and {b}, and his bicycle has been stolen. People think that it\'s a good sign.', '{a} and {b} buried two men on the same morning, at the same church, an hour apart. The two mothers spoke. Now everybody is wondering if anybody else will.'], yes: ['They shook hands, {a} and {b}, and each of them counted his fingers afterwards.', 'It\'s over between {a} and {b}. The florists have sent each other flowers.'], no: ['They sat down, and somebody made a remark about a hat. It goes on.', 'It goes on. {a} sent an empty chair, and {b} sent a man to sit in it.'] },
  bars: { ask: ['Somebody\'s wife in {h} has written to the mayor, and the mayor has written to {n}. There are eight back rooms on the list, and he has been in all of them.', '{n} has bought six axes, and had his picture taken with one. Nobody in {h} knows yet if he means to use them.'], yes: ['{n} had a glass in every back room in {h}, and found nothing.', 'The axes are still in their paper. The back rooms of {h} are as they were.'], no: ['{n} went through {h} with six axes. They broke four pianos, and one of them was his cousin\'s.', 'They came to the back rooms of {h} at ten o\'clock, all at once, by the front doors. By midnight there were ninety people in a cell for twelve.'] },
};
