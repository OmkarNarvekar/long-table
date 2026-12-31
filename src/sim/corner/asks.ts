// Small things that people want, and what they leave out. A need and a catch are drawn apart from each other and told together, so
// the same want is a different story each time. The catch is only seen if the player asks for it, or after he has said yes.
// {n} {f} {he} {him} {his} {He} {His}: whoever is asking. {$}: the price. {kin} {k}: a relative, who is cast in ties.ts. Nobody else's
// son or sister is mentioned unless he is.
// After them, what the letters about the table are made of (letters.ts): the room as he comes in, whoever is in it, and how it ended.
import type { Who } from './cases';

/** key, who asks, how it is told, the price in dollars of 1920 (0: a word is enough), what yes is called, how it went. One that goes by
 *  his word can fail, and says how after the ||. */
export type Need = [k: string, who: Who, tell: string, cost: number, yes: string, out: string, from?: number, to?: number];
export const NEEDS: Need[] = [
  ['pushcart', 'any', 'It\'s a permit for a cart. {f} sells chestnuts, and in summer it\'s ices, and the man at the city office says that there\'s a waiting list. {He} has met the list. It\'s his brother-in-law.', 0, 'Ring the city office', '{f} has the corner by the bank, and a bell.||You rang. The brother-in-law has a brother-in-law. {f} is selling the chestnuts out of {his} coat.', undefined, 1965],
  ['plot', 'old', '{f} would like to be buried by {his} people. There\'s one place left, under the tree, and the cemetery wants {$} for the tree.', 90, 'Buy the plot', 'It\'s {his}. {He} goes and sits there on Sundays with a newspaper, to get used to it.'],
  ['bed', 'parent', 'There are eleven people ahead of {f}\'s {kin} at the hospital. {He} doesn\'t want anybody moved back. {He} only wants to know if it\'s the kind of list that has a side door.', 0, 'Find the side door', '{k} was in by the evening, in a bed by the window. They took it out in one piece, and he\'s keeping it in a jar.||There is a side door, and eleven people were waiting at that as well. {k} is fourth.'],
  ['card', 'worker', 'You can\'t work without a card, and you can\'t get a card without work. {f} has walked between the two offices four times. He\'s started to think that they\'re the one office.', 0, 'Get him his card', 'The card came in the post. It\'s in another man\'s name, but the photograph\'s very good.||The two offices have merged. {f} has only the one walk now, and he still hasn\'t got a card.'],
  ['accordion', 'any', 'It\'s only an accordion. It\'s in the window of the pawn shop on the corner, with a ticket on it for {$}, and {f} has to walk by it to get to work.', 40, 'Get it out of the window', '{f} played it all the way home. There were dogs.'],
  ['nephew', 'any', '{f}\'s {kin} hit a man. It was one time, and there was a bottle in his hand. The lawyer that they gave him keeps calling him by the wrong name. A proper one is {$}.', 120, 'Get him a proper lawyer', '{k} was home by the Friday. The proper one had a grey suit and a cough, and the man with the bottle marks couldn\'t be sure any more that it was a bottle.'],
  ['truck', 'worker', 'There\'s a truck. It has three good tyres. With a truck, says {f}, he\'d be a man with a truck. It\'s {$}, and he has the forty.', 130, 'Lend him the rest', 'He\'s painted his name on it and spelled it large. He\'s had it round the block nine times, empty, with the arm out of the window.'],
  ['stove', 'woman', 'The stove went out on Sunday, and little {k} is blue in the mornings. The landlord says that it\'s a good stove. {f} has asked him to come and sit by it.', 45, 'Send round a stove', 'It took four men. You can hear it from the street, and there\'s washing on it and a cat under it.', undefined, 1970],
  ['school', 'parent', 'The nuns have no room for {f}\'s {kin}. {f} has been told that three times, by three different nuns. {He} saw them take the undertaker\'s twins on Thursday.', 0, 'Speak to the nuns', 'You sent coal, and the nuns found a chair. {k}\'s in the front row and she corrects them.||The nuns thanked you for the coal. They\'ve put {k} down for the year after next.'],
  ['teeth', 'old', '{f} hasn\'t had a hard crust since the winter before last. {He} talks behind {his} hand. The dentist wants {$}, and wants it first.', 60, 'Buy the teeth', '{f} came in on the Friday, ordered nuts, and looked round to see who was watching.'],
  ['coat', 'widow', 'She has buried him in his good coat, and now her {kin} has nothing for the winter. She laughed when she said it. She\'s been laughing at the wrong places all evening.', 35, 'Send {k} to your tailor', 'It\'s dark blue, with room in it. {k} walks about with the collar up and his hands in the pockets, looking for somebody to notice.'],
  ['letter', 'any', '{f} needs somebody to say that {he} is of good character. It has to be a person of standing. {He} thought of the doctor, the priest and you, in that order, and the first two were out.', 0, 'Sign it', 'You\'ve known {him} for years, it says, and never heard a word against {him}. You used your best pen.||You signed it. They looked at the name for some time, and asked {f} to sit down again.'],
  ['license', 'young', 'They want to marry on Saturday, {f} and {kn}. There\'s a wait of three weeks for the paper, and they can\'t really wait three weeks. {f} went red, and looked at {his} shoes.', 0, 'Have the paper found', 'It was dated the month before. {k} wore something loose, and everybody said how well she looked.||The clerk can\'t find a week that has gone already. It was three Saturdays later, and {k} carried a very big bouquet.'],
  ['well_dog', 'any', 'It\'s the pound. They\'ve got {his} dog. It isn\'t much of a dog, {f} says, and {he} got out a photograph of it.', 20, 'Have the dog let out', 'It bit the man who opened the cage. It\'s been lying on your step since Tuesday, and won\'t be moved.'],
  ['witness', 'shop', '{f} saw something from the window of the shop, and made the mistake of saying so, and now there\'s a paper that says that {he} has to come to court and say it. {He} would like not to have seen it.', 0, 'See that {he} isn\'t called', 'The paper was sent to the wrong address. {f} has had the window whitewashed, to be sure.||The paper came again, by hand. {f} stood up in court and couldn\'t remember {his} own name, and they wrote that down as well.'],
  ['shop_sign', 'shop', 'The new sign fell down on a Wednesday. It was a big one, and there was a councilman. {f} would like somebody to talk to the councilman, when he can hear again.', 0, 'Send him fruit, and talk to him', 'The councilman has dropped it. The man would like the sign, for his den.||He ate the fruit. He\'s suing {f}, and the man who made the sign, and the man who made the ladder.'],
  ['passage', 'old', 'The old country, says {f}. Just once, before {he} goes. {He} would like to see if it\'s as small as {he} remembers. It\'s {$}, there and back, and {he} might not need the back.', 150, 'Buy the ticket, there and back', 'There\'s been a postcard. It\'s smaller. {He} is having a wonderful time, and hates all of them.'],
  ['radio', 'widow', 'The company has come for the radio. There were two payments left. She doesn\'t listen to it, she says, but it was always on.', 30, 'Pay off the radio', 'The man carried it back up himself. It\'s on now. You can hear it from the landing, talking to her.', 1926, 1960],
  ['boiler', 'any', 'There are nine families in the building and one boiler. The owner lives in Florida. {f} has been asked to come and ask, because {he} was the one who was out of the room.', 110, 'Send your own man to mend it', 'He was down there for two days. There was a nest in it, and a bicycle. They\'ve had a party, with all of the windows open.'],
  ['choir', 'any', 'The choir has got through to the finals, in a city that\'s four hours off, and the bus company has read the name of the parish and wants the money in advance. It\'s {$}. {f} is at the back, and the loudest.', 65, 'Hire the bus', 'They came second. They sang all the way home, to show the ones who had come first.'],
  ['fine', 'shop', 'There\'s a new inspector. He has fined {f} for the ceiling, the floor, and for having a cat, and then for not having a cat.', 0, 'Have the inspector inspected', 'He\'s taken an interest in another street. The cat has been put on the payroll.||You had him looked into, and he\'s spotless. He has been back since, about {f}\'s light bulbs.'],
  ['bully', 'parent', 'There\'s a boy who waits outside the school. {f}\'s {kin} has come home without his shoes twice. {He} doesn\'t want the other boy hurt. {He} said that three times, a bit more slowly each time.', 0, 'Meet the boys at the gate', 'You bought them both a soda. You asked the big one what size shoe he took. He\'s been carrying the little one\'s books.||{k} wouldn\'t tell you which of them it was. He came home the next day without his hat.'],
  ['night_nurse', 'any', 'It\'s the nights, says {f}. {His} {kin} calls out, and she calls for people who\'ve been dead since the ferry sank. A nurse is {$} for the month. {f} has been up since Thursday.', 70, 'Pay for the nurse', 'The nurse is a big woman with a moustache. She answers to all the names. {f} slept for two days.'],
  ['test', 'young', 'He can\'t read. Nobody knows, {f} said, and looked round in case somebody did now. There\'s a paper to fill in for the job, and it\'s on Monday.', 0, 'Have somebody teach him, quietly', 'He goes to a retired schoolteacher, round the back, by night. The whole street thinks it\'s a love affair, and he lets them.||He went twice. Then he said that he\'d left his glasses at home, and he doesn\'t wear glasses. Somebody else has the job.'],
  ['taxi', 'worker', '{f} drives nights. He\'s been held up twice, and the company takes it out of his pay. He isn\'t asking for the money back. He\'d like them to know whose cab it is.', 0, 'Put your card in his window', 'It\'s only a card, and it has only a telephone number on it. He leaves the doors unlocked now.||They took the card as well. They\'ve rung the number, to ask if it was real.', 1925],
  ['tv_man', 'widow', 'A young man came about the roof. He was very polite, and he said that her roof was dangerous, and he took {$} and went to get the tiles. That was in June. {f} still gets out the good cups when the bell goes.', 0, 'Find the young man', 'He came back with tiles. He did the whole roof himself with four of yours watching him, and she gave him tea in the good cups.||He\'d taken for eleven roofs on that street, and he caught a train. {f} has put the good cups away.', 1935],
  ['visa', 'any', 'There\'s a cousin passing through, with a stamp that runs out on Friday. He washes pots, says {f}. There\'s a kitchen in Chicago that would have him tomorrow, with the right stamp. It would be a lawyer, and it would be {$}.', 140, 'Pay for the lawyer', 'He\'s got a paper with an eagle on it. He showed it to everybody on the train to Chicago.', 1965],
  ['rink', 'parent', 'There\'s nowhere for them to go, says {f}. There was the lot and now there\'s a fence round the lot. {He} counted eleven of them on the one stoop last night, with nothing in their hands yet.', 80, 'Open the lot, and buy them a ball', 'It was a good ball. It\'s been through four windows, and there\'s a league.', 1935],
];
/** key, what comes out if he asks, what comes of it if he said yes, and what it does: the same short marks as in cases.ts. */
export type Catch = [k: string, asked: string, turn: string, fx: string];
export const CATCHES: Catch[] = [
  ['none', '{f} thought about it, and turned out {his} pockets, and said no, that was all of it.', '', ''],
  ['none2', 'There\'s nothing else. {f} seemed sorry that there wasn\'t.', '{He} has told everybody {he} knows, and it turns out to be a lot of people.', 'l3'],
  ['crossed', '{f} said it to the table: it was {his} {kin} who called you what he called you, at the wake.', 'It was {his} {kin} who called you what he called you, at the wake. He\'s been to see you, with his hat off, and called you something else.', 'l3 p4'],
  ['twice', '{f} has asked somebody else as well. An Irishman. {He} thought that it would be quicker.', 'An Irishman came to see to it on the Thursday, and found it done. {f} had asked you both. The Irishman would like a word some time.', 'f1 k-1'],
  ['wife', '{His} family doesn\'t know that {he}\'s here, and they\'d die of it.', 'The family found out. Somebody\'s sister has sent you back the money in an envelope, all of it in coins, with a very polite note.', 'l-1 +20'],
  ['more', 'It isn\'t quite the whole price, says {f}, and then {he} tells you the whole price. It\'s half as much again.', 'It came to half as much again. {f} had meant to say.', '$30 p2'],
  ['cop', 'There\'s a policeman who rents {his} back room. {f} would never have brought it up, only that you asked.', 'There\'s a policeman who rents {his} back room. He stopped your car last week, looked in, shut the door again very gently and said good evening.', 's4 h-3'],
  ['paid', 'It\'s been tried already, and somebody took the money and did nothing. {f} won\'t say who. {He} is looking at one of your men.', 'It turns out that one of yours had taken money for it already, and done nothing. You\'ve given it back, out of his.', 'l4 f2'],
  ['sick', '{f} hasn\'t got long. {He} would rather that you didn\'t let it make any difference.', '{f} never told you that {he} was ill. {He} got the good of it for a season, and says it was a fine season.', 'l3 p5'],
  ['enemy', 'The one who\'s standing in the way of it plays cards with your own capo.', 'It trod on the toes of somebody who plays cards with your people. You\'ve been told so, twice, by men with cards in their hands.', 'a-4 l2'],
  ['enemy2', 'The one who\'s standing in the way of it plays cards with somebody that you have to be polite to.', 'It trod on the toes of somebody who plays cards with people that you have to be polite to. You\'ve been told so, twice, by men with cards in their hands.', 'a-4 l2'],
  ['writes', '{f} has a lodger who writes for a newspaper. She\'s only on the recipes.', '{f}\'s lodger writes for a newspaper. You were in it on Sunday, between the rabbit and the dumplings, as “a generous local businessman”.', 'w4 l2 h2'],
  ['lied', '{f} started to answer, and stopped, and said, “It isn\'t for me.” {He} said it was for a friend. {He} has gone the colour of the cloth.', 'It wasn\'t for {him} at all. It was for a boy {he} had fallen out with, years ago, and {he} has made you promise not to tell him.', 'l4 p3'],
  ['gives', '{f} wouldn\'t ask for nothing. {He} has a key. It\'s to the yard behind the customs house, and {he} has had it since the war, and nobody ever wanted it back.', '{f} came round after dark and gave you a key. It opens the yard behind the customs house. Nobody has ever asked for it back.', 's5 m3'],
  ['habit', 'It\'s the third time that {f} has needed it. The others who helped {him} are at the bar, listening to see if it\'s the same story.', 'It was the third time. You\'ve been bought a drink by the first two.', 'l-1 k3'],
  ['priest', 'The priest said no. {f} would sooner you didn\'t mention it to him.', 'The priest had said no to it, and has preached about pride. He looked at you a good deal. The collection was up.', 'l1 w2'],
  ['old_debt', 'Your own father once promised {his}. {f} wasn\'t going to say. There\'s a bit of paper.', 'There was a bit of paper in it. It was your father\'s hand, from before you were born, and it said that he\'d see to it.', 'a5 l3 p4'],
  ['watching', 'There was a man on the corner when {he} came in, says {f}, and he wrote something down. {He} thought that he was from the gas.', 'You were watched while you did it. It\'s in a file now, under “known associates”, with {f}\'s name misspelt.', 'h4 l1'],
  ['proud', 'It nearly killed {him} to come. It was the neighbours who dressed {him} and walked {him} to the door.', '{He} has paid you back in turnips. There\'s no stopping {him}. There\'s a turnip in your coat.', 'p6 l2'],
  ['sweet', '{f}\'s {kin} has seen you go by. She\'s in the doorway. She\'s been in the doorway all evening.', '{f}\'s {kin} has sent a cake every week since, and somebody at home has started to weigh them.', 'w2 l1'],
  ['job_in', 'The one who could stop it is on your own payroll, says {f}. {He} thought you must have wanted it stopped.', 'It was a man of yours who was stopping it, and doing nicely from it, and he\'d told them that it was by your order. He\'s been moved to the docks.', 'f3 l3 m-1'],
];
/** What it is that they come about, to go after "about": for the boy at the door, and for the evening as it is told afterwards. */
export const NEEDS_ABOUT: Record<string, string> = {
  pushcart: 'a permit for a cart', plot: 'a place under a tree', bed: 'a hospital bed', card: 'a work card', accordion: 'an accordion', nephew: 'a proper lawyer', truck: 'a truck', stove: 'the stove', school: 'the nuns',
  teeth: 'teeth', coat: 'a winter coat', letter: '{his} good character', license: 'a wedding on Saturday', well_dog: 'the dog', witness: 'something that {he} saw', shop_sign: 'the sign that fell on a councilman', passage: 'the old country',
  radio: 'the radio', boiler: 'the boiler', choir: 'a bus for the choir', fine: 'the new inspector', bully: 'a boy at the school gate', night_nurse: 'the nights', test: 'a job on Monday', taxi: 'the cab', tv_man: '{his} roof', visa: 'a stamp', rink: 'the empty lot',
};
/** The months in which it could be so, for the few that need the cold or the warm (0 is January). */
export const NEEDS_IN: Record<string, number[]> = { stove: [10, 11, 0, 1, 2], coat: [9, 10, 11, 0, 1], boiler: [10, 11, 0, 1, 2], rink: [3, 4, 5, 6, 7, 8, 9] };

/** What he can ask for in return. */
export const RETURNS = [
  'You said that one day you might want something, and that it would be small. {f} said anything. They always do.',
  '{f} is to keep {his} ears open for you. {He} has never been asked to do anything so easy, and {he} looks frightened to death.',
  'You told {f} that {he} owed you one. {He} wrote it down, and showed you, and had you sign it.',
  'There\'d be a time, you said. {f} has asked twice since if it was now.',
  'You shook on it. {f} held on for a good while.',
  'It wouldn\'t be this year, you said. {f} wants to know if it could be before the winter, on account of {his} chest.',
  '{f} took off {his} watch there and then. You told {him} to keep it, and to keep it wound.',
  '{f} has told everybody in the room that {he} pays what {he} owes, one at a time, by name.',
  'So {f} owes you one. {He} has put it in {his} will, in case.',
  '{f} wanted to start at once, and got down and mended the short leg of your table.',
  'You wrote nothing down. {f} watched you not write it down.',
  'You\'ve been told where {f} can be found at every hour of the week, so that you needn\'t look.',
  'A favour, you said. {f} went as far as the door, and came back to ask what sort.',
];
export const REFUSED = [
  '{f} thanked you for hearing {him} out. {He} pushed the chair in when {he} went, and it squeaked.', 'You said that it wasn\'t the time. {f} asked what time would be good, and you both let it lie there.',
  '{f} said that {he} quite understood. {He} had the look of somebody working out how to tell it at home.', '“You\'re right,” said {f}. “I don\'t know what I was thinking.” {He} left {his} hat, and was too ashamed to come back for it.',
  '{f} got up at once, as if {he} had been waiting for it.', '{f} nodded at each of the reasons, and there were four of them.', 'You said no as kindly as it can be said. {f} said that that was the kindest one {he}\'d had this week.',
  'You said it quietly. “What?” said {f}, and you had to say it again, for the whole room.',
  'The boy gave {f} something in a paper bag on the way out, and hasn\'t mentioned it to you.',
  '{f} had a box of pastries under the chair. {He} took it home again.',
  'You were asked if you knew anybody else. You gave {f} a name, and {he} had been there on Tuesday.',
  '{f} was very good about it, and walked into the door.',
  'Out came a small book, and {f} wrote you down in it.',
  '{f} stayed where {he} was for a while, reading the calendar on the wall.',
  '{f} laughed. {He} said that {he}\'d told them you\'d say that.',
  'You had them bring {f} a coffee with it. {He} drank it standing up.',
  'The priest had sent {f} to you. You sent {him} back to the priest.',
  '“It\'s only what I expected,” said {f}, and said it again to the next one, going by.',
];
export const LEFT = [
  '{n} sat for two evenings and went home. Somebody across the river has seen to it, and now {he} is his.', '{n} gave up {his} chair to a pregnant woman, and didn\'t come back.', '{n} got tired of waiting. {He} did it {his} own way, and there\'s a policeman asking about it.',
  '{n} told people that you were busy. {He} said it nicely, and to everybody.', '{n} borrowed for it instead, at six for five, from a man in a green hat.', 'It was too late by then for {n}. {He} walks on the other side of the road, and not from anger. {He} doesn\'t want you to feel bad.',
  'The priest prayed for it, for {n}, and it was done by the Thursday. He\'s as surprised as anybody.',
  '{n} sold {his} watch and saw to it alone. {He}\'s late for everything now.',
  'Word came from {n} that it didn\'t matter any more. Two people have told you since that it did.',
  '{n} had a little money on a horse, and it won, and {he} doesn\'t need you after all.',
  '{n} says that {he}\'s over it. {He} says so to your barber, and he says so to you.',
  'Somebody else said yes to {n}, the same day. He says yes to everybody, and it\'ll all come out in the spring.',
  'The boy kept the chair for {n} until ten, and then he sat in it himself.',
];
/** The two of them settled it for themselves. {q}: what it was over. */
export const LEFT_IT = [
  '{n} and {x} settled it between them, over {q}. {f} has a black eye, and {x} has two.',
  'They took it to the priest, {n} and {x}, over {q}. He found for the church.',
  '{n} and {x} got tired of waiting for you, and tired of {q}. They\'ve fallen out about something else.',
  'It\'s still going on, about {q}. {n} has got a lawyer, and {x} has got a brick.',
  '{n} and {x} have made it up, over {q}. They tell people that it was you who kept it going.',
];
/** He looked for something that would suit them both, and there wasn't anything. */
export const NEITHER = [
  'You had a very good idea, and they both hated it. They went home together, agreeing about you.',
  '{f} said yes at once, and {x} said yes at once. By the morning they\'d each found out what they\'d said yes to.',
  'An hour, it took, and they\'ve stopped fighting about it. They\'re fighting about who started it.',
  '{f} would if {x} would, and {x} would if {f} would. They were still there when the chairs went up.',
  'They shook hands on it. Then each of them asked to have it in writing, and neither of them would sign.',
  'You drew it for them on the tablecloth. {x} wants to know who gets the half with the gravy on it.',
  'It lasted as far as the corner. You could hear {f} from where you sat.',
  '{x} cried, {f} cried, and you were the only one in the room who still thought that it was fair.',
  'They\'ve both told you that it was a wise thing to say. They\'ve gone to ask somebody else.',
];
/** What comes of it when somebody has come back after years, by what he was told. */
export const AGAIN: Record<'mend' | 'hear' | 'door' | 'drink' | 'owe' | 'wave', string[]> = {
  mend: [
    'You said it in front of everybody. {f} had come with a whole speech, and there was nowhere left to put it.', 'You said it, and paid it. {f} looked at the money for some time, and then at you, and sat down for the first time.',
    '{f} had you say it again, more slowly, into {his} good ear.', 'The money was the easy part. When you\'d said the rest of it {f} bought everybody a drink, out of the money.',
  ],
  hear: [
    '{f} said it all. Then {he} said some of it again. You filled {his} glass when it was empty, and by the end {he} was telling you about {his} knees.', 'It took {f} forty minutes. Somebody clapped.',
    '{f} had it by heart. {He} lost {his} place near the end, and you helped {him} out.', 'You kept your hands on the table and your mouth shut. At about ten o\'clock {f} ran out, and asked if there was any cake.',
  ],
  door: [
    'It was very quiet. {f} went out slowly and left the door open, and it was some time before anybody got up to shut it.', '{f} said that {he} knew the way. {He}\'d been shown it once.',
    'You pointed. {f} looked at your finger, and at the door, and said good night to everybody in the room but one.',
  ],
  drink: [
    'You sat till they put the chairs up. {f} did all the voices.', 'It was a good bottle, and it was the second one that did it. {f} sang. You\'ve been told that you did as well.', 'You talked about who was dead, and then about who ought to be. You haven\'t laughed so much since the christening.',
    'Neither of you brought it up. {f} beat you at cards all night, and let you win the last one.', 'The bottle was older than the boy who opened it. By the bottom of it {f} had told you what {he} really thought of you, and it wasn\'t bad.',
  ],
  owe: [
    '{f} had been hoping that you\'d ask. {He} said, “Whenever,” and wrote out {his} new address twice.', '“I thought that you\'d never ask,” said {f}, and moved {his} chair round to your side of the table.',
    '{f} said yes before you\'d finished. Then {he} asked what it was, and said yes to that.', 'It has gone into {f}\'s own ledger as owing, with the date. {He} says that it\'s how {he} got where {he} is.',
  ],
  wave: [
    'You waved your hand. {f} told it to everybody on the way out, and by the corner you\'d given {him} a house.', '{f} wouldn\'t have it. There\'s a crate of something on your step, and there\'s to be another every Monday.',
    'You said that it was nothing. {f} told you what it was, to the dollar.', '{f} kissed you on both cheeks, and is telling people that you\'ve gone soft.',
  ],
};

// ---------------------------------------------------------------- the room as he comes in

/** The evening: the month (0 is January), the day of it and the year, how many are waiting, what kind of place it is ("stool" is the end of
 *  somebody else's bar), and whether the neighbourhood goes to mass. */
export interface Room { m: number; d: number; y: number; n: number; at: string; mass: boolean }
/** Whoever is waiting. `still`: he was here last month as well. `last`: he won't be here next month. `again`: he has been before, about something
 *  else. `light`: it's nothing that a person couldn't smile at. */
export interface Seat { r: Room; age: number; role: string; is: (...traits: string[]) => boolean; still: boolean; last: boolean; again: boolean; k: 'case' | 'need' | 'quarrel' | 'back' | 'door'; light: boolean }
/** A line, and when it is so. */
export type Line<T> = readonly [so: ((t: T) => boolean) | undefined, line: string];

const from = (n: number) => (r: Room) => r.n >= n, two = from(2), three = from(3);
/** Somewhere with a kitchen, and people who are only there to eat. */
const house = (r: Room) => ['stool', 'bar', 'restaurant', 'nightclub', 'social_club'].includes(r.at);
const at = (...kinds: string[]) => (r: Room) => kinds.includes(r.at), own = (r: Room) => r.at !== 'stool';
const months = (...m: number[]) => (r: Room) => m.includes(r.m), years = (a: number, b = 9999) => (r: Room) => r.y >= a && r.y <= b;
const all = <T>(...so: ((t: T) => boolean)[]) => (t: T) => so.every((q) => q(t));
const cold = months(10, 11, 0, 1, 2), warm = months(4, 5, 6, 7, 8);
/** The Sunday that the clocks go back was moved twice. */
const clocks = (r: Room) => (r.y < 1955 ? (r.m === 8 && r.d >= 26) || (r.m === 9 && r.d <= 8) : r.y < 2007 ? (r.m === 9 && r.d >= 26) || (r.m === 10 && r.d <= 8) : r.m === 10 && r.d <= 14);

/** How a letter about the table begins: the weather, the hour, the place, the things in it and whoever else is there. */
export const ROOM: Line<Room>[] = [
  // the time of year
  [months(11, 0, 1), 'It has snowed since noon. There\'s one path trodden through it, and it comes to your door.'],
  [months(0, 1), 'The pipes have frozen, and the coffee has been made with soda water.'],
  [all(two, months(11, 0, 1)), 'All of the coats are on the one radiator, and the place smells of wet dog.'],
  [all(two, months(0, 1)), 'Ice has got into the doorframe, and they\'re taking it in turns to lean on the door.'],
  [months(0, 1), 'It\'s so cold that people are drinking with their gloves on.'],
  [(r) => r.mass && (r.m === 2 || (r.m === 1 && r.d >= 18)), 'Somebody has left a ham sandwich on your table with one bite out of it. It\'s Lent.'],
  [months(2), 'It\'s blowing hard enough to turn the sign on the door round. It says that you\'re shut, and they\'ve come in anyway.'],
  [months(3, 4), 'With the storm windows down you can hear the street, and the street can hear you.'],
  [(r) => r.mass && r.m === 3 && r.d <= 18 && r.y <= 1955, 'A lamb is tied to the coat stand. It\'s for Easter, and it\'s eating a scarf.'],
  [all(two, months(4, 5, 6, 7)), 'It\'s light till eight, and they\'d sooner not be seen, so they\'ve all come in by the back.'],
  [all(months(6, 7), at('restaurant', 'social_club', 'storefront', 'candy_store', 'bakery', 'laundromat', 'bar')), 'It\'s too hot for indoors. Your table has been carried out on to the pavement, and the chairs after it.'],
  [all(two, months(5, 6, 7)), 'The fan has stopped. A man\'s up on a chair hitting it with a shoe, and they\'re all watching him.'],
  [(r) => r.m === 6 && r.d <= 8, 'Boys are letting off fireworks in the street. After every bang somebody in here laughs too loudly.'],
  [all(from(4), months(7)), 'Half the street\'s at the shore. The other half\'s in here.'],
  [months(5, 6, 7), 'Lemon ice has gone all down the front step, and a child\'s being spoken to about it.'],
  [all(months(8, 9), years(1920, 1965)), 'The people next door are crushing grapes, and the wasps have come in to see you as well.'],
  [(r) => r.n >= 2 && clocks(r), 'The clocks have gone back, and they were all here an hour before you.'],
  [(r) => r.m === 9 && r.d >= 26 && r.y >= 1930, 'A very small pirate is asleep on the coats. It\'s that week.'],
  [(r) => r.n >= 2 && r.mass && r.m === 10 && r.d <= 9, 'It\'s All Souls\', and they\'ve come on from the cemetery with the mud still on their shoes.'],
  [(r) => r.m === 10 && r.d >= 14 && r.d <= 27, 'The chair next to yours has a live turkey in it. Nobody has said who it\'s from.'],
  [(r) => r.n >= 2 && r.m === 0 && r.d <= 16, 'The sugar still has confetti in it from New Year\'s, and they\'re picking it out of their coffee.'],
  [(r) => r.m === 11 && r.d >= 5 && r.d <= 23, 'It was the school play this afternoon, and somebody has left a pair of wings on your chair.'],
  [(r) => r.m === 11 && r.d >= 8 && r.d <= 26 && r.y <= 1965, 'Somebody has hung tinsel on the coat stand, and on the hats.'],
  [(r) => (r.m === 11 && r.d >= 26) || (r.m === 0 && r.d <= 3), 'This is the dead week of the year. Nobody has been paid, and everybody has been given a scarf.'],
  [all(two, months(3, 4, 5, 8), years(1920, 1985)), 'There was a wedding in the street this afternoon, and there\'s rice in everybody\'s hat.'],
  [(r) => r.n >= 2 && r.m === 8 && r.d <= 18, 'It\'s the first week of school. Somebody has chalked up a sum on the wall, and nobody in here can do it.'],
  [months(2, 3, 4, 5, 6, 7, 8, 9, 10), 'It came down all at once at six, and there are more people in here than have come to see you.'],
  [all(two, months(9, 10, 11, 0, 1)), 'Fog. They\'ve come in one at a time, feeling for the door.'],
  [all(two, warm), 'The storm has put the lights out twice, and each time somebody has ended up in a better chair.'],
  [all(two, months(9, 10), years(1920, 1960)), 'It\'s the first cold night, and they\'ve all sat down by the stove.'],
  [all(two, months(2, 3, 4, 5, 6, 7, 8, 9, 10)), 'It\'s raining, and they\'re waiting inside, and the windows have steamed up.'],
  // the hour
  [two, 'You\'re late. They\'ve got as far as telling each other about their operations.'],
  [house, 'You\'re early, and you\'ve caught one of them practising on the waiter.'],
  [all(two, house), 'It\'s gone ten, and the chairs have been put up on the tables all round them.'],
  [two, 'Somebody has stopped the clock. They don\'t want you looking at it.'],
  [all(three, house), 'They\'ve been coming in since it got dark. None of them has ordered anything.'],
  // who else is in
  [all(two, house), 'A christening has taken the back room, and everybody who\'s waiting for you has been given cake.'],
  [all(two, house), 'Two policemen are having soup by the window. Everybody else is sitting up very straight.'],
  [all(two, years(1920, 1965)), 'Nobody would say your name till the stranger in the doorway had gone. He sells brushes.'],
  [(r) => r.n >= 2 && r.mass && house(r), 'The priest\'s at the next table with a plate of tripe. Nobody has sat down facing him.'],
  [all(two, house), 'The card game in the corner has stopped twice to listen.'],
  [all(from(5), house), 'The cook has come out to look at them. He only does that when there are a lot.'],
  [all(two, house), 'One of the ushers from the wedding next door has been waiting to see you for twenty minutes, by mistake.'],
  [all(three, house, years(1920, 1995)), 'A man came in for cigarettes, saw them all sitting there, and sat down. It was some time before anybody asked him.'],
  [two, 'Somebody\'s singing on the step. He isn\'t with any of them.'],
  [all(two, house), 'The undertaker\'s in, eating by himself. It has made everybody polite.'],
  [all(three, house, years(1988)), 'Two young people came in for a coffee with milk in it. They looked at everybody, and took it away with them.'],
  [two, 'A dog has come as well. It seems to be with somebody.'],
  [three, 'Somebody has brought a baby, and somebody has brought a ham.'],
  // the table, and what is on it
  [all(two, own), 'Your chair has been mended. They all watched you sit down in it.'],
  [(r) => r.n >= 2 && r.n <= 5, 'The boy put his head round the door and held up {count} fingers.'],
  [from(4), 'The boy has given out numbers. He got it from the butcher.'],
  [from(5), 'You\'ve got more people than cups. Somebody\'s drinking out of the sugar bowl.'],
  [two, 'One biscuit is left on the plate, and they\'ve all been looking at it.'],
  [all(two, own), 'Your place is laid. You\'ve got a clean napkin, and a good view of everybody\'s hands.'],
  [two, 'Somebody has filled your glass, and somebody else has come along and filled it again.'],
  [all(two, own), 'There\'s a new cloth on the table. They\'ve each been told about it.'],
  [own, 'Your table doesn\'t rock any more. There\'s a petition under the short leg.'],
  [house, 'The waiter has put out the good sugar.'],
  [own, 'Somebody has saved your chair by putting a cake on it.'],
  [all(three, house), 'There\'s a list on the back of a menu, in the order that they came, and two of them are arguing about it.'],
  [undefined, 'There\'s a bicycle in the doorway, and an umbrella that nobody will own to.'],
  [all(from(4), years(1920, 1962)), 'There\'s a hat on every hook.'],
  [all(two, house), 'The waiter has given them all water, and has told them that you won\'t be long.'],
  [three, 'You could hear them from the street. They stopped when you came in.'],
  [three, 'They all stood up. You wish they wouldn\'t.'],
  [three, 'Nobody\'s talking to anybody. They\'ve all worked out who was here first.'],
  [three, 'Two of them came together, and are pretending that they didn\'t.'],
  [two, 'The barber has sent them over to you. He says that he only does hair.'],
  [from(6), 'The queue has got as far as the washroom.'],
  [from(5), 'The boy has been next door to borrow chairs.'],
  [(r) => r.n <= 2, 'It\'s a slow night. The boy has had time to wash the window.'],
  [(r) => r.n === 2, 'Two of them tonight, and they\'ve left an empty chair in between.'],
  [(r) => r.n === 1, 'Only the one tonight, and a great many chairs.'],
  // the years
  [all(house, years(1926, 1955)), 'The fight\'s on the radio, and you\'ll have to wait for the end of the round.'],
  [all(two, house, years(1952, 2010)), 'The television\'s on with no sound. They\'re all watching it, so as not to look at you.'],
  [all(at('stool', 'bar', 'restaurant', 'candy_store'), years(1936, 1978)), 'Somebody has pulled the plug on the jukebox for you, and a man\'s standing by it who had a nickel in.'],
  [years(1920, 1995), 'The telephone has rung for you twice, and twice somebody has said that he never heard of you.'],
  [all(two, house, years(1998)), 'The bread basket\'s full of telephones, all turned off. Nobody asked them to.'],
  [all(two, house, years(2008)), 'It says on the internet that the coffee\'s good and the wait\'s long. They\'ve come anyway.'],
  [(r) => r.n >= 2 && r.y >= 1942 && r.y <= 1944, 'The windows are blacked out, and they found the door by the voices.'],
  [years(1942, 1946), 'No sugar\'s to be had. Somebody has brought you an envelope of it, and put it by your cup.'],
  [all(two, years(1931, 1937)), 'Everybody has come in good shoes, and you can see the newspaper in them.'],
  [all(two, house, years(1920, 1933)), 'It comes in teacups, and every one of them says that it\'s tea.'],
  [all(two, years(1966, 1972)), 'A march is going by outside, and one of them has had to leave a placard in the umbrella stand.'],
  [all(two, years(1920, 1932)), 'Somebody\'s new car is outside, and they\'ve all had to be fetched in from looking at it.'],
  [all(two, house, years(2003)), 'Nobody may smoke in here now, so they\'ve been going out on the step in turns to talk about you.'],
  [all(two, years(1920, 1990)), 'You can\'t see the back wall for smoke. Somebody has opened a window, and somebody else has shut it.'],
  [all(three, years(1920, 1921)), 'You can smell camphor. Some of them still wear it, from the influenza.'],
  // the place
  [all(two, at('stool')), 'You haven\'t got a table yet. It\'s the end of somebody else\'s bar, and they\'ve lined up along it.'],
  [at('stool'), 'The barman has started to charge you for the stool. He says that it\'s the wear.'],
  [at('stool'), 'The barman has put a cloth over the end of the bar for you. It\'s the one that he does the glasses with.'],
  [all(two, at('bakery')), 'The ovens have just been lit, and they\'ve all taken their jackets off.'],
  [all(two, at('bakery')), 'There\'s flour on all of them. They\'ve been leaning on things.'],
  [all(two, at('warehouse')), 'They\'re sitting on crates. Yours has got a cushion.'],
  [all(two, cold, at('warehouse', 'pier', 'yard', 'garage')), 'It\'s cold enough in here to see which of them has been talking.'],
  [all(two, at('pier')), 'A ship has come in, and they\'ll have to shout.'],
  [all(two, at('pier', 'warehouse')), 'They opened a crate marked ORANGES while they were waiting for you. It was oranges.'],
  [all(two, at('garage')), 'You\'ll find them between a hearse and a bread van, and neither of those has got any wheels on.'],
  [all(three, at('garage')), 'Two of them are waiting in the back of a car that\'s up on blocks.'],
  [all(two, at('laundromat')), 'Nobody wanted to be noticed, so they\'ve all brought washing.'],
  [all(two, at('laundromat')), 'Somebody sat down on the end machine to wait, and it has got to the spin.'],
  [all(two, at('candy_store')), 'Each of them is up on a stool at the counter, and has bought a stick of liquorice out of politeness.'],
  [at('candy_store'), 'A child at the counter wants to know if you\'re the dentist.'],
  [all(two, at('nightclub')), 'The band\'s rehearsing, and they\'ve been telling the boy what they want in the gaps.'],
  [all(two, at('nightclub')), 'With the lights up you can see the state of the carpet. They\'ve all kept their feet off it.'],
  [all(two, at('restaurant')), 'They were put by the kitchen door, and they\'ve all been hit by it.'],
  [all(two, at('restaurant')), 'There\'s a party of nine in, eating veal. They\'re being watched a forkful at a time.'],
  [at('social_club'), 'The club has four good chairs, and you\'ve got one of them.'],
  [(r) => r.n >= 2 && r.mass && r.at === 'social_club', 'The saint over the door has had a new bulb, and they\'ve all gone green.'],
  [all(three, at('union_hall')), 'It\'s a union hall, so they\'ve sat down in rows.'],
  [all(two, at('union_hall')), 'A motion was left up on the blackboard, and somebody has asked if they\'re to vote on you.'],
  [all(two, cold, at('yard')), 'A fire\'s going in an oil drum, and they\'re standing round it with their hands out.'],
  [all(two, at('yard')), 'The dog at the gate let them all in. It barked at you.'],
  [all(two, at('storefront')), 'A woman came in to ask what the shop sells. They all looked at you.'],
  [all(two, at('storefront')), 'The window has a calendar in it and a dead fly, and somebody has asked if they\'re for sale.'],
  [all(two, at('track')), 'The last race has gone, and you can tell at a glance which of them had anything on it.'],
];

const is = (...t: string[]) => (s: Seat) => s.is(...t), works = (...role: string[]) => (s: Seat) => role.includes(s.role), room = (...so: ((r: Room) => boolean)[]) => (s: Seat) => so.every((q) => q(s.r));
const still = (s: Seat) => s.still, now = (s: Seat) => !s.still;
/** Or it begins with one of the people who are there. {n} is whoever it is, {a} what brought him, {then} the month of the last time. */
export const SEATED: Line<Seat>[] = [
  [undefined, '{n} has been here since four, and has eaten nothing, and has said so.'],
  [all(now, room(own)), 'Your chair has {n} in it. {He} has gone red.'],
  [now, '{n} came in by the front, went out again, and has come in by the back.'],
  [undefined, 'A jar has come for you, from {n}. You held it up to the light, and something in it moved.'],
  [room(two), '{n} has told the whole room what it\'s about, and will have to tell it all again.'],
  [room(three), '{n} keeps letting people go in front of {him}. It isn\'t politeness.'],
  [now, '{n} stood up when you came in, and hasn\'t worked out how to sit down again.'],
  [undefined, 'The boy says that {n} gave him a quarter to find out what sort of mood you\'re in.'],
  // what he's like
  [is('shy'), '{n} has been standing behind the coats for an hour. The boy thought that {he} was one.'],
  [is('proud'), '{n} asked for a separate table to wait at, and has been given one.'],
  [is('drinker'), '{n} has had three for courage, and is telling the wall what {he}\'s going to say to you.'],
  [is('hotblooded'), 'The boy and {n} aren\'t speaking. It was about a spoon.'],
  [(s) => s.r.mass && s.is('devout'), '{n} has got through a whole rosary while {he} waited, and has started it again.'],
  [is('humble'), 'Nobody asked {n} to sweep the floor, and nobody could stop {him}.'],
  [all(is('smooth'), room(three)), '{n} had the whole room laughing. {He} stopped when you came in, and straightened {his} face.'],
  [is('paranoid'), '{n} has changed chairs four times. {He} wants to see both of the doors.'],
  [all(is('familyman'), room(three)), '{n} has passed the photographs round. They\'ve come back, and {he} has passed them round again.'],
  [all(is('lazy'), room(two)), 'Nobody likes to wake {n}, or to take {his} turn.'],
  [all(is('greedy'), room(house)), '{n} has eaten the bread off three tables.'],
  [is('offtheboat'), '{n} has brought all of {his} papers, in a flour sack, in case you should want to see one.'],
  [is('veteran'), '{n} has got the chair with its back to the wall. It\'s the one that you\'d have taken.'],
  [is('handsome'), 'Two women have come in to ask the boy who {n} is.'],
  [all(is('gambler'), room(three)), '{n} is taking bets on who\'ll be seen first, and hasn\'t put a cent on {him}self.'],
  [all(is('generous'), room(three)), 'The coffee is on {n}, for the whole room, and {he} can\'t afford it.'],
  [is('spendthrift'), '{n} tipped the boy a dollar, and has borrowed it back.'],
  [all(is('vindictive'), room(three)), '{n} won\'t sit next to anybody here, and can give you the year in each case.'],
  [all(is('envious'), room(two)), '{n} would like it known that the one before {him} got a biscuit.'],
  [all(is('twofaced'), room(three)), '{n} has told the others that {he}\'s a friend of yours. They\'ve been asking what you\'re like.'],
  [is('coward'), '{n} jumped when the door shut behind you, and has apologised to it.'],
  [all(is('fearless'), room(own)), '{n} had {his} feet up on your chair. {He} took them down when {he} was ready.'],
  [is('patient'), '{n} has brought sandwiches and a candle. {He} has waited for the city before now.'],
  [is('trusting'), '{n} gave {his} coat to a man at the door, to hang up. The boy has gone to see how far he\'s got.'],
  [all(is('forgiving'), room(three)), '{n} has forgiven everybody in the room by now. Two of them don\'t know what for.'],
  [all(is('just'), room(three)), '{n} has settled what order they all came in, and has put {him}self last, because {he} was.'],
  [all(is('diligent'), room(own)), '{n} brought some work to be getting on with, and it\'s all over your chair.'],
  [all(is('merciful'), room(own)), '{n} has been feeding a cat under your table. It lives here now.'],
  [all(is('cruel'), room(three)), '{n} has been telling the others what became of somebody who had the same trouble.'],
  [all(is('ambitious', 'climber'), room(own)), '{n} has asked the boy how a person gets a table like this.'],
  [all(is('content'), room(years(1920, 2005))), '{n} says that there\'s no hurry, and has asked for the funny pages.'],
  [all(is('lonewolf'), room(two)), '{n} is waiting out on the step. {He} says that it\'s crowded in here.'],
  [all(is('modern'), room(years(1920, 1985))), '{n} wants to know why you don\'t do this by telephone.'],
  [all(is('modern'), room(years(1997))), '{n} sent it to you by e-mail. The boy has printed it out, and it\'s on your plate.'],
  [(s) => s.r.mass && s.is('godless'), '{n} and the priest are arguing in the doorway, and they\'re both enjoying it.'],
  [is('oldschool'), '{n} kissed your hand before you could do anything about it.'],
  [all(is('philanderer'), room(house)), '{n} has asked for the chair that faces the mirror.'],
  [all(is('sickly'), room(three)), '{n} has a cough, and has had a whole row of chairs to {him}self.'],
  [is('robust'), 'One of the chairs is broken. That was {n}, who has mended it, and broken another.'],
  [all(is('slow'), room(three)), '{n} is standing in line for the washroom, and thinks that it\'s for you.'],
  [all(is('sharp'), room(three)), '{n} has worked out who\'ll be called, and when, and has gone for a walk until then.'],
  [all(is('plain'), room(three)), 'It took the boy three tries to remember who the one in the corner was. It\'s {n}.'],
  [is('widower'), '{n} has a button missing, and saw you see it.'],
  [(s) => house(s.r) && (s.is('collegeman') || s.role === 'student'), '{n} has corrected the spelling on the menu.'],
  // what he does
  [works('baker'), 'Everything has a white handprint on it. {n} came straight from the ovens.'],
  [works('dockworker'), '{n} came straight off the pier, and has been made to hang up {his} hook with the coats.'],
  [works('shopkeeper'), '{n} shut the shop at five to be here, and has told the boy what it takes after five.'],
  [all(works('landlord'), room(three)), 'They\'ve left a ring of empty chairs round {n}, who\'s a landlord.'],
  [all(works('clerk'), room(years(1920, 1995))), '{n} has brought it typed, with a copy for your files. You\'ve never had any files.'],
  [works('teacher'), 'You can hear a red pencil. {n} is marking exercise books until you\'re ready.'],
  [all(works('seamstress'), room(own)), '{n} has found the tear in your tablecloth, and sewn it up.'],
  [works('homemaker'), 'Something\'s hot under a cloth on your table. {n} says that you look thin.'],
  [works('reporter'), '{n} writes for a newspaper, and has left the notebook with the boy, open, so that you can see there\'s nothing in it.'],
  [all(works('unionman'), room(three)), '{n} has asked for a show of hands about the draught.'],
  [(s) => s.age >= 70, '{n} is {age}. {He} was given the good chair, and has tried twice to give it back.'],
  [(s) => s.age <= 20 && house(s.r), '{n} is {age}, and asked for a whiskey. The boy brought a glass of milk.'],
  // what has brought him
  [(s) => s.k === 'quarrel', '{n} has brought a witness, about {a}. The witness is six.'],
  [(s) => s.light && s.r.n >= 3, 'The whole room has an opinion about {a}, and {n} has had to listen to all of it.'],
  [(s) => s.again && now(s) && s.k !== 'back', '{n} has been here before, about something else, and knew which was the good chair.'],
  [(s) => s.k === 'back', '{n} sat in that chair in {then}, and has come to tell you how it went.'],
  [still, '{n} was here for the whole of last month\'s evening, and has brought a cushion this time.'],
  [still, 'The boy doesn\'t ask {n} what {he}\'s having any more. It just comes.'],
  [all(still, room(three)), '{n} has got to know the others since last month. They\'ve asked {him} to a wedding.'],
];

// Who is there. {N} is the names, and [is|are] goes by how many there are. {He}, {he}, {him} and {his} are they and them for more than one.
/** They have been here already, and can't come again. {month} is the next one. */
export const ROLL_LAST = [
  '{N} won\'t be here next month.', 'It\'s now or not at all for {N}.', '{N} can\'t come another time.', 'By {month} {N} will have taken it to somebody else.', '{N} sat here last month as well, and can\'t go on doing it.',
  'This is the last evening for {N}.', '{N} asked the boy to tell you that there won\'t be a next time.', 'If you don\'t see {N} this month, somebody across the river will.', '{N} [has|have] waited as long as {he} can.', 'The boy\'s to cross {N} off the list after this month.',
];
/** Every one of them is in that case. */
export const ROLL_ALL_LAST = ['None of them can come again: {N}.', 'It\'s the last evening for all of them: {N}.', 'Everybody here was here last month, and nobody will be here the next: {N}.', 'After this month you\'ll have lost {N}.'];
/** They were here last month, and can come again. */
export const ROLL_STILL = [
  '{N} [was|were] here last month too.', '{N} [has|have] come back from last month.', 'You know {N} from last month.', '{N} didn\'t get to you last time.', '{N} [is|are] back, with the same thing.', '{N} went home last month without a word from you.', '{N} [has|have] kept the same [chair|chairs] since last month.',
];
/** The new ones, after the others. {count} is how many that makes. */
export const ROLL_NEW = ['{N} [is|are] new.', 'New tonight: {N}.', 'You\'ve got {N} as well now.', 'Then there\'s {N}.', '{N} [makes|make] it {count}.', 'The boy has added {N}.', 'On top of that there\'s {N}.'];
/** Everybody is new. */
export const ROLL_ALL_NEW = ['{N}.', '{N} [is|are] in to see you.', 'You\'ve got {N}.', 'The boy has written down {N}.', 'It\'s {N}.', '{N} [would like|would like] a word.'];
/** Nobody has to be seen yet. {month} is when the first of them would give up. */
export const NO_HURRY = ['[It|They] can wait till {month}.', 'Nobody will give up before {month}, and you\'d be told first.', 'It\'ll keep till {month}.', 'You\'ve got till {month}.'];
/** There are more of them than he has time for. */
export const TOO_MANY: Line<Room>[] = [
  [undefined, 'There\'s time for three.'], [undefined, 'You can see three.'], [undefined, 'Three of them will get the chair.'], [undefined, 'Three, and then they lock up.'],
  [(r) => r.n === 4, 'One of them will go home.'], [(r) => r.n === 5, 'That\'s two too many.'], [(r) => r.n >= 6, 'It would take you two evenings.'],
];
/** What one of them has come about. The second list is for what a person could smile at, and the third for what he wouldn't tell the boy. */
export const ABOUT = ['{n} has come about {a}.', 'With {n} it\'s {a}.', 'The boy has written “{a}” next to {n}.', '{n} told the boy that it was only about {a}.', 'What {n} wants to talk about is {a}.', 'For {n} it\'s about {a}.'];
export const ABOUT_LIGHT = ['You\'ve heard about {a} already, from the barber. That\'s {n}.', '{n} says that it\'s {a}, and that you\'ll laugh.', '{n} has been telling people about {a}.', 'The boy laughed when {n} said that it was about {a}.'];
export const ABOUT_NOTHING = ['{n} wouldn\'t say what it was.', '{n} told the boy that it was nothing, and asked if there was a back way.', 'The boy couldn\'t get it out of {n}.'];

/** What the letter is headed. {n} is somebody who is there, {others} how many more there are, {month} this one. */
export const HEADED: Line<Room>[] = [
  [undefined, 'A fresh pot'], [undefined, 'The usual evening'], [undefined, 'Who\'s in tonight'], [cold, 'They came in out of the wind'], [house, 'The back of the menu'], [undefined, '{Count} at your table'], [undefined, '{Count} to see you'], [undefined, 'Your table'],
  [undefined, 'They\'ve kept you a chair'], [years(1920, 1962), 'Hats on the hooks'], [undefined, '{Count}, and a pot of coffee'], [undefined, 'Your table in {month}'], [undefined, 'The chair across from yours'], [undefined, 'The boy has a list'], [undefined, 'After dark'],
  [two, 'One at a time'], [undefined, 'They know where you sit'], [two, '{n}, and {others} more'], [two, '{n} was here first'], [undefined, '{n} would like a word'], [undefined, 'Another evening of it'], [from(5), 'Standing room'], [(r) => r.n <= 2, 'A thin night'],
  [undefined, 'The lamp over your table'], [two, 'Everybody has a reason'], [cold, 'Before you\'ve got your coat off'],
];
/** They had gone by the time that he read it. */
export const EMPTY = [
  'By the time that you\'d put your hat down there was nobody left to see. The waiter is wiping the chairs.', 'They\'d gone before you got there. Somebody has left a glove.',
  'The chairs are still warm, and there\'s nobody in them. The boy thinks that it was something they heard.', 'You sat there till nine by yourself, and had the soup.',
];

// ---------------------------------------------------------------- how it ended

/** He let them finish their coffee. It's told about one of them: whoever can't come again, if there is anybody. */
export const LATER: Line<Seat>[] = [
  [(s) => s.last, '{n} shook the boy\'s hand, and took {his} own cup to the sink.'],
  [(s) => s.last, '{n} counted {his} fare home, and then counted it again.'],
  [(s) => s.last, '{n} had got as far as the chair. {He} patted the back of it, and went to find {his} coat.'],
  [(s) => s.last, '{n} said that it was quite all right. {He} said it three times, to three different people.'],
  [(s) => s.last, 'You\'ve been left a note by {n}. It says, “Never mind.”'],
  [(s) => s.last, '{n} was very slow about {his} buttons, in case you changed your mind.'],
  [(s) => s.last, '{n} looked at the clock, and at you, and at the clock.'],
  [(s) => s.last, '{n} folded {his} napkin in four, and in eight, and went.'],
  [still, '{n} asked the boy if you knew that {he}\'d been here last month as well. The boy said that you did.'],
  [room(two), 'The boy told them. {n} had brought a book.'],
  [undefined, '{n} took {his} coat off again, and asked for another cup.'],
  [undefined, '{n} asked the boy what you\'d said, and then how you\'d said it.'],
  [undefined, '{n} had been getting up. {He} sat down again, and moved {his} cup an inch to the left.'],
  [room(months(2, 3, 4, 5, 6, 7, 8, 9)), '{n} said that {he}\'d only come in out of the rain.'],
  [room(months(10, 11, 0, 1)), '{n} said that {he}\'d only come in to get warm.'],
  [room(house), 'You sent for the soup. {n} counted the spoonfuls.'],
  [room(two), '{n} told the others that it was a good sign.'],
  [undefined, '{n} has asked the boy where you get your hair cut.'],
  [undefined, '{n} has been up and down outside four times since, the boy says, practising.'],
  [undefined, '{n} went home and told them that {he}\'d seen you. {He} had, through the window.'],
  [undefined, '{n} nodded to you from the door, and you nodded back. {He} thinks that it\'s settled.'],
  [is('shy'), 'The boy says that he never saw anybody so relieved as {n}.'],
  [is('proud'), '{n} told the room that {he} was busy anyway.'],
  [is('hotblooded'), '{n} said something on the step that the boy won\'t repeat.'],
  [all(is('drinker'), room(house)), '{n} took it very well, and took it to the bar.'],
  [is('devout'), '{n} said that {he}\'d pray for you, and asked the boy how you spell it.'],
  [is('greedy'), '{n} went home with the rest of the biscuits.'],
  [is('lazy'), '{n} slept through it. Nobody has told {him} yet.'],
  [is('paranoid'), '{n} wants to know who told you to say that.'],
  [is('smooth'), '{n} said how busy you must be, and that you looked well on it.'],
  [is('patient'), '{n} got out a second sandwich.'],
  [is('gambler'), 'The boy had bet {n} a dollar that you\'d say that, and {he} has paid up.'],
  [is('envious'), '{n} asked who it was that you were seeing instead. You weren\'t seeing anybody.'],
  [is('familyman'), '{n} has left you a photograph of everybody who\'s asking.'],
  [works('homemaker'), '{n} has left a dish for you with a cloth over it, and wants the dish back.'],
  [works('shopkeeper'), '{n} said that if {he}\'d known {he}\'d have kept the shop open.'],
  [works('dockworker', 'baker'), '{n} starts at four in the morning. {He} asked the boy if you knew that there was a four in the morning.'],
  [works('teacher', 'clerk'), '{n} looked at {his} watch, and wrote the time down.'],
  [(s) => s.age >= 66, '{n} is {age}. {He} said that {he} hadn\'t planned to be anywhere.'],
  [(s) => s.age <= 20, '{n} saluted. {He}\'s {age}.'],
  [(s) => s.light, '{n} said that {a} would keep, and that it wouldn\'t get any better.'],
];

/** Nobody new has come, and somebody is about to give up. {since} is the month that he came. */
export const URGENT: readonly (readonly [one: boolean, line: string])[] = [
  [false, '{N} won\'t come another time. This is the last month that there\'ll be anybody in the chair.'],
  [false, '{N} asked the boy to ask you if you\'d forgotten. It has to be this month, the boy says. He said it to your shoes.'],
  [false, 'There\'s nobody new, and the boy has been sweeping round {N}. By {month} he\'ll be sweeping round nobody.'],
  [false, 'Somebody across the river has heard that you haven\'t seen {N}. He\'d see {him} tomorrow, and by {month} he will have.'],
  [true, 'You\'ve had {n} waiting since {since}. People have begun to keep a chair for {him}, and to say why. {He} won\'t be in it next month.'],
  [false, '{N} [comes in and looks|come in and look] at your chair, and [goes|go] home again. That won\'t be so in {month}.'],
  [false, 'Word has come from {N} that it\'s this month or not at all. It was put very politely.'],
  [false, 'The coffee has gone cold in front of {N}. {He} can\'t come again, and the boy has stopped offering to warm it up.'],
  [false, 'It was a quiet month for everybody but {N}. After this one {he}\'ll have given you up.'],
];
/** What that letter is headed. */
export const URGENT_HEADED = ['Somebody won\'t wait much longer', 'They\'ve been looking at the clock', 'The last of the coffee', 'A coat has gone from the hooks', 'Before they go home', 'Still in the chair', 'Nobody new tonight', 'Going, if you don\'t come'];
/** He let them go. */
export const LET_GO: Line<Seat>[] = [
  [undefined, 'You put your coat on. {n} watched you do up the buttons.'],
  [undefined, '{n} said good night to the boy and to the cat.'],
  [undefined, '{n} finished the coffee first. It was cold, and it was paid for.'],
  [undefined, 'The boy went to tell {n}. You asked him what the answer was, and he said “Nothing”, and went red.'],
  [undefined, '{n} left the chair where it was, out in the middle of the floor, and everybody has been walking round it.'],
  [undefined, '{n} turned round at the door. It was for {his} umbrella.'],
  [undefined, '{n} stood there for a while with one arm in {his} coat, to see if it was a joke.'],
  [undefined, '{n} took it down the road. There\'s always somebody down the road.'],
  [(s) => s.k === 'quarrel', '{n} will have to settle it alone now, about {a}, and has gone to look for a stick.'],
  [(s) => s.light, '{n} asked the boy where a person would go, about {a}. The boy didn\'t know anybody but you.'],
];
/** What is written over an evening that was left to go its usual way, and what is said when there was no evening. */
export const PLAYED_HEADED = ['How the evening went', 'They were seen', 'While you finished your soup', 'The usual, at your usual table', 'What was said at your table', 'You saw three of them'];
export const SPENT = ['You\'d had your evening already this month, and seen three. The boy sent the rest of them home to eat.', 'It\'s three in a month, and you\'d seen three. They were told, and they took it out on the boy.', 'You looked in. You\'d seen your three, and the cups were being stacked.'];
export const NOBODY = ['Nobody was left to see. You had the soup.', 'They\'d heard that you weren\'t coming, and they\'d gone.', 'The chairs were out, and there was nobody in them.'];
