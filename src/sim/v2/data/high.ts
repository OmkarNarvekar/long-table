// The words for the top of the ladder and the bottom of it: sending a man, who can name you, what the man above wants, what your captains
// think of your line, and what is left of somebody when he has lost everything. {n} is a person, {x} an outfit, {h} a neighbourhood,
// {v} a sum of money, {j} a job.
import type { AskKind, FallWhy, LineKey } from '../types';

// ------------------------------------------------------------------ where he stands

export const CAME = ['{n} ran it, and {v} came up to you. You were having your hair cut.', '{n} came by with {v} in a cake box, and a cake on top of it.', 'You read about it at breakfast. {n} sent {v}, and said that nobody had asked for you.', '{n} did it, and {v} came up. {he} has told the story twice already, and in both of them {he} is taller.'];
export const MESSED = ['{n} made a mess of it, and everybody knows whose work it was.', '{n} came back with nothing, and with one shoe.', 'It went wrong in {n}\'s hands. {he} says that somebody had moved the wall.'];
export const PIECE = '{n} kept {v} of it, for carrying the words.';
export const TAKEN = ['They\'ve got {n}, and they\'ve put {him} in the room with the good chair. {he} knows who sent {him}.', '{n} was taken. They gave {him} coffee, and asked {him} whose idea it was.', '{n} is in a room at the precinct with two men and one lamp, and they aren\'t in a hurry.'];
export const QUIET = ['{n} has been asked again, and talked about pigeons for an hour.', '{n} asked for a priest, and told him nothing either.', 'They\'ve offered {n} a cigarette and a shorter sentence. {he} took the cigarette.', '{n} says that {he} thought of it all by {himself}. The detective wrote it down and drew a cow next to it.'];
export const TALKED = ['{n} has said a name. It was {m}\'s.', '{n} held out until they let {him} telephone home. Then {he} told them about {m}.', '{n} has written it all out in pencil, with {m} in it, and has spelt it right.'];
export const GONE_AWAY = ['{n} gave them a name in the end. They went round, and {m} had gone, and the neighbour had the cat.', '{n} said {m}, and six of them went round. The bed was made, and there was a note under the mat for the landlord.', '{n} told them about {m}. They\'ve been to three addresses, and at all three {m} had paid up and left.'];
export const YOU = ['{n} has told them that it was you. They\'ve written your name on a clean page, and underlined it.', '{n} asked for a glass of water, and then said your name. They gave {him} the water.', 'It took {n} nine minutes, once {he} had begun. You\'re at the top of the page, with a photograph pinned to it.'];
export const STOOD_UP = ['{n} never said your name. They\'ve stopped asking. {he} has asked for nothing, and everybody has noticed that as well.', 'They asked {n} for the last time on Monday, and thanked {him} for coming in. {he} went home by way of your street, and didn\'t look up.', 'The detective has a new case and a cold. {n} had given him nothing to help with either.'];
export const FAMILY = ['{n}\'s wife gets an envelope on Fridays now, and the boy has shoes. She\'ll tell {him} on Sunday.', 'Somebody has paid {n}\'s rent until the spring. The landlord was told not to say who, and has told everybody.'];
export const LAWYER = 'A man in a very good coat has gone to sit next to {n}. Every time {he} opens {his} mouth, the man in the coat coughs.';
export const SENT_OFF = '{n} has gone to see an uncle who keeps bees. If they get as far as {his} name, there\'ll be nobody behind it.';
export const HOMESICK = '{n} doesn\'t see why {he} should go anywhere. {he} has a lemon tree. {he} said it loudly, on the pavement.';
export const SURE = ['{m} went for a drive with {n}, and came home by tram. Nobody can ask {n} anything now. {m} can be asked, but it won\'t be today.', '{n} was found by the canal, with {his} hat on straight. {m} saw to the hat. Your men have all heard, and they\'re very polite.'];

// ------------------------------------------------------------------ what the man above wants

export interface AskWords { label: string; tip: string; ask: string[]; due: string; kept: string[]; broke: string[] }
export const ASKS: Record<AskKind, AskWords> = {
  hit: { label: 'Something done to somebody', tip: 'He has a family in mind, and he\'d like them to feel it. Any job that takes something from them will do. The one that he had in mind is on The Work. Go yourself, or send a man.', due: 'A job against {x}',
    ask: ['{n} was peeling an orange in one piece. "{x}," {he} said. "I\'d like them to have a bad month. You choose how."', '"{x} have a new car," {n} said. "I don\'t like looking at it." {he} waited to see if you\'d understood.'], kept: ['{n} has heard about {x}\'s bad night. {he} had the good bottle out.', '{n} laughed so much about {x} that {he} had to sit down.'], broke: ['{n} asked how it was going with {x}. {he} already knew.'] },
  money: { label: 'Money, by a day', tip: 'More than what goes up every month. It goes into the family\'s box, and he\'ll remember who was quick about it.', due: '{v} for the box',
    ask: ['"I need {v} from you by the end of the month," {n} said. "Don\'t ask me what it\'s for. It\'s for a judge."', '{n} had a piece of paper with all the captains\' names on it, and a number next to each. Yours was {v}.'], kept: ['{n} counted it in front of you, and then said that {he} needn\'t have.'], broke: ['The day came, and your envelope didn\'t. {n} read out the list anyway, and stopped when {he} got to you.'] },
  men: { label: 'The loan of some men', tip: 'He wants two of yours for a while. You\'re without them until they come back, and they\'ll be asked about you when they\'re there.', due: 'Two of your men, for two months',
    ask: ['"You\'ve got more men than you need," {n} said, "and I\'ve got a wall that wants watching. Lend me two."', '{n} wants two of your men until the season turns. {he} asked nicely, and then {he} told you which door they should come to.'], kept: ['Your two stood in the rain for {n}, and didn\'t complain where anybody could hear.'], broke: ['Nobody came to stand at {n}\'s wall. {he} stood somebody else\'s men there, and {he} has told everybody whose they were.'] },
  still: { label: 'Quiet, for a while', tip: 'The police are at his door, or he wants them to think that nobody is behind it. A job of yours that makes a noise before the day will spoil it.', due: 'No noise at all',
    ask: ['"For two months," {n} said, "I want your people to be in bed by ten."', '{n} has a man coming down from the capital, and wants the city to look like a picture of a cow. Nothing loud until {he} says.'], kept: ['It was so quiet that {n} heard the clock. {he} has thanked you for it.'], broke: ['{n} was at dinner with somebody who mattered when they told {him} about your noise. {he} finished the soup first.'] },
  hear: { label: 'Something found out', tip: 'He\'d like to know what another boss is thinking. Ask about that man on this page until you\'ve learned something new, and then go and tell him.', due: 'What {m} is thinking',
    ask: ['"What does {m} want?" {n} said. "Everybody tells me what he had for lunch."', '{n} has stopped sleeping on account of {m}. {he} wants to know what the man is thinking, and {he} thinks that you could find out.'], kept: ['You told {n} what you\'d heard about {m}. {he} was quiet, and then moved a salt cellar two inches to the left.'], broke: ['{n} found out about {m} from the barber, in the end, and wondered aloud what {he} had you for.'] },
};
export const YES = ['"Of course," you said. You were given a peach to take home.', 'You said that it would be done, and {n} went back to {his} soup.', 'You said yes, and {n} told you to eat something. You were on the stairs before you\'d worked out what it would take.', '{n} had already begun to talk to somebody else. You took it that you\'d said yes.'];
export const SLOW = ['You said yes. You said it the way that you\'d say it to an aunt. Whether {n} noticed is another matter.', '"Leave it with me," you said, and {n} did, and so have you.', 'You wrote it down in front of {n}, very neatly, and put the paper in a coat that you don\'t wear.'];
export const NO = ['You said no, and gave a reason, and it was a good one. {n} looked at you as if you\'d sat in the wrong chair.', '"No," you said. {n} has asked the man next to you to say it again, in case {he} had misheard.'];
export const CAUGHT_SLOW = ['You\'d said yes, and hadn\'t lifted a finger, and somebody has told {n} so.', 'You\'d said yes to {n}, and done nothing at all, and it was remarked on how rested you looked.'];
export const UNNOTICED = ['The day came and went. {n} was thinking about something else, and hasn\'t asked.', '{n} thanked you for seeing to it. You hadn\'t, and you said that it was nothing, which was true.'];

export const QC = {
  in: ['You told {n} that there was some work that needn\'t be mentioned. {he} looked over {his} shoulder, and was delighted.', '{n} is one of the few now. {he} has stopped saying hello to you in the street, which is a good beginning.'],
  out: '{n} is back with the rest of them. {he} knows what {he} knows.',
  took: 'Nobody upstairs has been told about this one, so nothing goes up.',
  found: ['{n} had your chair pulled out before you\'d taken off your coat. "I hear that you\'ve got a second crew," {he} said. "I thought that I knew all my children."', '"How many men have you got?" {n} asked. You told {him}. "No," {he} said, "how many have you got?"'],
};

// ------------------------------------------------------------------ the line that he holds

export const MYLINES: Partial<Record<LineKey, { label: string; hint: string; tip: string; said: string }>> = {
  hold: { label: 'Hold {x} back', hint: 'Make sure that they get no bigger.', tip: 'Your captains bring you work against them. Every boss who\'s afraid of them will think better of you for it.', said: 'You told the table that {x} had got big enough. Nobody asked who they were bigger than.' },
  repay: { label: 'Pay {x} back', hint: 'They know what for.', tip: 'Your captains bring you work against them, and nobody in the city will wonder why.', said: 'You read out a list of what {x} had done, and it took two cups of coffee.' },
  swallow: { label: 'Take {x} apart', hint: 'A piece at a time, until there\'s nobody left to complain.', tip: 'Your captains bring you work against them. The ones who want streets like it best. Everybody else will start counting your men.', said: '"I like the look of {x}," you said, and everybody at the table looked at {x} too.' },
  court: { label: 'Make a friend of {x}', hint: 'Lunches, christenings, and a kind word where it\'ll be repeated.', tip: 'They hold less against you every month, and they\'re readier to agree to things. Captains who wanted their streets won\'t enjoy it.', said: 'You sent {x} a ham, and told your own people to raise their hats.' },
  quiet: { label: 'Let the city forget you', hint: 'Nobody does anything that he couldn\'t do with a pram.', tip: 'The police hear less of you every month. Captains who are saving for something will get restless.', said: '"Nothing," you said. "I want to hear nothing, and I want everybody else to hear it too."' },
  grow: { label: 'Get on with business', hint: 'No quarrel with anybody in particular.', tip: 'Your captains bring you whatever they\'ve heard of, wherever it is.', said: 'You told them to go out and earn, and to wipe their feet.' },
};
export const VIEW: [number, string][] = [[24, 'Can\'t wait'], [8, 'Is for it'], [-8, 'Will do as he\'s told'], [-22, 'Will be slow about it'], [-999, 'Won\'t lift a finger']];
export const BROUGHT = ['{n} came to you about {x}. {he} knows a door.', '{n} has found something of {x}\'s that isn\'t nailed down.', '{n} has been sitting outside one of {x}\'s places for a week with a newspaper, and has an idea.'];
export const BROUGHT_ANY = ['{n} has heard about something, and thinks that you\'d like it.', '{n} has an idea, and has brought a drawing.'];
export const LINE_DONE = ['{x} aren\'t what they were when you started. They\'ve stopped sending back the soup.', 'There was a time when people stood up for {x}. You went past yesterday, and there were empty chairs.', 'Somebody asked after {x} at a dinner, and nobody could think who\'d seen them last.'];
export const TALKED_ROUND = ['You walked round the garden with {n} twice. By the second time it was {his} idea.', '{n} listened, and ate all the olives, and said that {he} hadn\'t looked at it in that way.'];
export const NOT_ROUND = ['{n} heard you out. Then {he} told you what {his} father used to say about it, and {his} father was against it.', '{n} said that you were the boss. {he} said it four times.'];
export const BOUGHT = '{n} put it in {his} inside pocket and found that {he} had been for it from the beginning.';
export const PROMISED = 'You told {n} that there would be something in it for {him}. {he} asked what, and when, and wrote down both.';
export const CORNER = '{n} has been given the worst street that you\'ve got, and a chair to put on it. The others have all been round to tell you that they agree with you.';

// ------------------------------------------------------------------ the fall

export const FELL: Record<FallWhy, { title: string; text: string[] }> = {
  lost: { title: 'It\'s gone', text: ['{x} is finished. There was a door with your name behind it, and there\'s a dentist there now. The men who used to stand up when you came in are looking at their shoes, or at somebody else.\n\nYou\'ve got a coat, and what was in the coat.'] },
  broken: { title: 'Somebody else\'s chair', text: ['They did it at the table, between the fish and the coffee. You aren\'t anything in {x} now. Somebody you taught to tie a tie told you where you could sit.\n\nYou got up and went out for some air, and you\'re still out.'] },
  walked: { title: 'You left the light on', text: ['You went out by the kitchen with one bag. By now they\'ll have opened the door, and seen the lamp and the hat, and stood there.\n\n{x} will go on, with somebody else saying what\'s for dinner. You\'re walking, and it has begun to rain.'] },
  door: { title: 'The kitchen door', text: ['You were over the back wall while they were still ringing the bell. You heard them come up the stairs, and one of them said sorry to your landlady.\n\nYou\'re alive. {x} thinks that\'s a mistake, and somebody is going to be asked to put it right.'] },
  inside: { title: 'Nobody at the gate', text: ['They gave you back your watch, and it had stopped. You\'d thought that somebody would be there with a car. There was a boy selling papers, and he didn\'t know your face.\n\n{x} has managed without you. You can see that it has, from the shoes.'] },
};
export const WHERE = 'Where do you sleep tonight?';
export const HOSTS = { man: 'He was one of yours. He opened the door himself.', kin: 'Blood. There\'s a bed, and there\'ll be opinions.', friend: 'You did something for them once. They haven\'t forgotten.' };
export const TOOK_IN = ['{n} moved a sewing machine, and there was a bed under it. Nobody asked you for how long.', '{n} let you in without putting on the light. There was half a chicken. {he} watched you eat it.', '{n} has told the neighbours that you\'re a cousin with a bad chest. You\'re to cough on the stairs.'];
export const ROOM = 'You took a room by the week over a man who mends accordions. You gave a name off a jar of pickles.';
export const FAR = 'You went as far as the trams go, and then you walked. Nobody there has heard of you. You sat on the bed and listened to nobody hearing of you.';
export const LOOKING: [number, string][] = [[75, 'They\'ve been in the next street'], [50, 'They ask about you every day'], [28, 'Somebody has been told to keep an eye open'], [10, 'They\'d be pleased to see you, and they aren\'t looking'], [0, 'Nobody is looking for you']];
export const LAY_LOW = ['You stayed in. You\'ve counted the roses on the wallpaper, and there\'s one upside down.', 'You didn\'t go out. You learned to make soup, and then you learned to make a different soup.', 'You kept away from the window. A man downstairs is learning a waltz, and he has got as far as the turn.'];
export const BOX = ['It was where you\'d left it, behind the boiler, in a biscuit tin. {v}. A cat watched you count it.', 'The new people were at Mass. You had the board up and down again before the first hymn. {v}.'];
export const BOX_BAD = ['There was a man in the kitchen eating an apple. You went out through a window that wasn\'t open. You\'ve got {v}, and a good deal of glass.', 'They\'d thought of the boiler too. You got {v} out of the wall, and left your hat.'];
export const SAT = ['{n} looked up and down the street, and then hugged you. {he} has kept a photograph of the old days, and you\'re both thin in it.', 'You found {n} at work. {he} went white, and then bought you a dinner, and told you who has your chair and how he sits in it.', '{n} said that it isn\'t the same. {he} said that people laugh now, and that nobody ever knows at what.'];
export const SAT_BAD = ['{n} was very nice about it, and looked at {his} watch.', '{n} said that {he} would have to go in. {he} was standing outside {his} own house at the time.'];
export const SOLD = 'You told {n} where the doors were, and who sleeps badly, and which of the captains drinks. It took an hour and a half, and it was worth {v}. You\'d known all of it for years, and it had never cost you anything until you said it.';
export const SERVE = ['{n} used to bring you your coat. You stood in front of {his} desk, and {he} didn\'t know what to do with {his} hands. "You could start on Monday," {he} said.', '{n} said yes before you\'d asked. Then {he} explained about the hours, and couldn\'t look at you.'];
export const SERVE_NO = '{n} wouldn\'t have it. "How would I tell you to go and get cigarettes?" {he} said.';

export interface Pick { key: string; label: string; hint: string; say: string; /** What he thinks of you, what it does for your pride, how loudly people talk, and money. */ him?: number; nerve?: number; hot?: number; cash?: number; back?: number }
/** Working for a man who used to work for you. */
export const SCENES: { title: string; text: string; picks: Pick[] }[] = [
  { title: 'The coat', text: '{n} came in out of the rain and held out {his} coat without looking. Then {he} saw whose hand was there. The room was very interested in the ceiling.', picks: [
    { key: 'take', label: 'Take it, and hang it up', hint: 'He\'ll never forget that you did.', say: 'You hung it up, and brushed the shoulder. {n} thanked you. It took {him} two tries.', him: 14, nerve: -6, back: 1 },
    { key: 'joke', label: '"I had a boy who did this. He was no good at it."', hint: 'Everybody will laugh. He might.', say: 'There was a silence, and then {n} laughed until {he} had to hold the table. {he} hung up the coat {himself}.', him: 6, nerve: 6, back: 1 },
    { key: 'leave', label: 'Let it fall', hint: 'You\'ll feel better until about supper time.', say: 'It lay on the floor between you. Somebody\'s nephew picked it up. {n} was quiet all afternoon.', him: -14, nerve: 8, hot: 5 } ] },
  { title: 'What would you do', text: '{n} shut the door and sat on the edge of the desk. {he} has two captains who won\'t eat in the same room. "What would you do?" {he} said, and then, "I\'m only asking."', picks: [
    { key: 'true', label: 'Tell him what you\'d do', hint: 'It\'s good advice. It\'ll be his.', say: 'You told {him}. {he} did it on the Tuesday, word for word, and it worked. {he} didn\'t say where {he} had got it, and three people knew anyway.', him: 16, back: 2 },
    { key: 'bad', label: 'Tell him something that sounds good', hint: 'It\'ll go wrong slowly.', say: 'You told {him} to put them both in charge of the same thing. {he} thought that was very clever. So did they, for a week.', him: -4, nerve: 4, back: 1 },
    { key: 'no', label: '"I only do the cigarettes."', hint: 'He\'ll know what you mean.', say: '{n} looked at you for a good while. "All right," {he} said, and went back round to the other side of the desk.', him: -6, nerve: 3 } ] },
  { title: 'One of your old corners', text: 'You were sent to collect from a man who used to pay you. He\'d got the envelope ready. When he saw you he took his hat off, and there was an old woman there who began to cry.', picks: [
    { key: 'take', label: 'Collect it, and count it in front of him', hint: 'It\'s what you were sent for.', say: 'It was all there. He asked if you were well. You said that you were.', him: 10, nerve: -4 },
    { key: 'half', label: 'Leave him half', hint: 'It\'ll come out of your own pocket.', say: 'You put half of it back under the scales. By the evening the whole street had it that you were coming back.', him: 2, cash: -25, hot: 6, back: 2 },
    { key: 'sit', label: 'Sit down and have coffee with him', hint: 'You\'ll be late, and you\'ll hear everything.', say: 'You were there for two hours. You know who has moved, who has died and who isn\'t paid up. You were late back, and told {n} that it was the trams.', him: -3, nerve: 6, back: 1 } ] },
  { title: 'He introduces you', text: 'There were visitors. {n} went round the table, saying who everybody was and what they did, and got to you, and stopped.', picks: [
    { key: 'help', label: '"I drive."', hint: 'It lets him off.', say: '"I drive," you said, and the visitors nodded. One of them was old enough to know, and he looked at his plate. {n} sent you a bottle afterwards.', him: 13, back: 1 },
    { key: 'wait', label: 'Wait, and see what he says', hint: 'It\'ll be a long wait.', say: '"This is somebody who taught me a great deal," {n} said at last. It was the best thing that anybody had said about you in a year.', him: 5, nerve: 7, back: 1 },
    { key: 'name', label: 'Say your name', hint: 'All of it.', say: 'You said it. Two of the visitors stood up before they\'d thought about it. {n} saw them do it.', him: -11, nerve: 9, hot: 12, back: 2 } ] },
  { title: 'A boy who doesn\'t know', text: 'There\'s a new one, nineteen, with a moustache that he\'s waiting for. He told you to fetch him a sandwich. Everybody else in the room stopped chewing.', picks: [
    { key: 'fetch', label: 'Fetch him a sandwich', hint: 'And let somebody tell him later.', say: 'You brought it, with a pickle. Somebody told him that night. He has been to your door twice since, and he can\'t get his words out.', him: 6, nerve: -3, back: 2 },
    { key: 'tell', label: 'Tell him a story about the last one', hint: 'Quietly.', say: 'You told it to him in an ordinary voice. He didn\'t want the sandwich after that. He calls you sir, and looks both ways first.', nerve: 6, back: 1 },
    { key: 'hit', label: 'Hit him with the plate', hint: 'It isn\'t your plate.', say: 'It was a heavy plate. {n} had to come out and say something to you in front of everybody, and neither of you enjoyed it.', him: -9, nerve: 8, hot: 6 } ] },
  { title: 'He has it wrong', text: '{n} is about to sign something. You can see from where you\'re standing that the man across the desk has moved a comma, and that it\'s a very expensive comma.', picks: [
    { key: 'cough', label: 'Cough', hint: 'He used to know what that meant.', say: '{n}\'s pen stopped. {he} read it again, all of it, and then asked the man to leave his hat and his coat and go home.', him: 18, back: 1, cash: 40 },
    { key: 'let', label: 'Say nothing', hint: 'It isn\'t your money.', say: '{he} signed it. It has cost {him} a building. {he} has never found out that you saw.', nerve: 2 },
    { key: 'sell', label: 'Wait for the other man outside', hint: 'He\'d pay not to have been seen.', say: 'He paid, and thanked you, and asked who you were. "Nobody," you said, and it was worth more that way.', cash: 90, hot: 3 } ] },
];

export const FOUND = ['There was a man on the stairs when you came in, reading the names on the letterboxes. It was {n}. {he} had got as far as yours.', 'You turned round from the counter with your bread, and {n} was behind you in the queue. {he} hadn\'t come for bread.', '{n} was sitting on your bed. {he} had folded your other shirt.'];
export const FOUND_OLD = '{he} used to work for you. {he} got up when you came in, from habit, and then looked annoyed about it.';
export const FOUND_SAY = {
  let: '{n} looked at you, and at the door. "I came on the wrong day," {he} said. "You were out." {he} left you {his} cigarettes.', notlet: '{n} said that {he} was sorry, and {he} was. It took two of them, and they were careful of your face. They said that it was finished now.',
  ran: 'You went out through a laundry and over two walls, and you\'re sleeping in your shoes on the other side of the city.', caught: 'You got as far as the second wall. They took what you had, and broke what they could reach. Then somebody said "That\'ll do", and it was over. Nobody is looking for you any more.',
  paid: 'You counted out {v} on the bed. {n} counted it as well. {he} is going to say that you\'ve gone to sea.', fought: '{n} went down the stairs faster than {he} had come up. They\'ll send somebody else, and they\'ll send more of them. But the whole street heard it, and some of them clapped.',
};
export const BACK = {
  corner: 'There was a step, and the same rain. {k} of them had come. One had brought a chair for you, and you didn\'t take it, and you all stood there. You\'re {a} now. It took {y}.',
  chair: 'You walked in during dinner and went round the table to your own end of it. {n} was in the chair. Nobody spoke. Then, one after another, people got up and stood behind you. {n} folded {his} napkin and went to sit somewhere else. It had been {y}.',
  chairbad: 'You walked in during dinner. {k} people got up, and it wasn\'t enough, and they sat down again. You were taken out through the kitchen. The cook, who was always fond of you, held the door.',
  out: 'You\'ve told everybody who\'d want to know. You\'re {a}, and you\'ve got a room, and a chair by the window. A man came to ask what you thought about something, and you said that it looked like rain.',
  risen: 'Somebody called you by your old name today, in front of people, and nobody corrected him. It took {y}.',
};
export const YOUR_LIKE = ['There was a knock, late. It was {n}. {x} was {his}, and you\'ve seen {him} walk into a room and make it go quiet. {he} was wearing somebody else\'s shoes. "I heard that you were fair," {he} said.', '{n} was sitting on your step in the rain. {he} used to have {x}, and a car with a clock in it. {he} asked if there was anything that wanted doing.',
  'You didn\'t know {him} without the coat. {n} had {x} until the other day, and forty people who stood up when {he} came in. {he} was standing outside your door with a bag, reading your name. "I thought that I\'d ask you before I asked anybody worse," {he} said.',
  '{n} rang the bell like somebody selling brushes. {x} was {his} once, and then it wasn\'t. {he} said that you wouldn\'t remember {him}, and waited for you to say that you did.'];
export const YOUR_LIKE_SAY = { in: ['{n} hung up {his} own coat. {he} knows where everybody in this city sleeps, and has told you some of it already.', '{n} asked where {he} should sit. It was a while since {he} had asked anybody that. {he} has been the first one in every morning since.', '{n} ate two dinners, and then told you which of your doors {he} would have come in by.'], money: ['You gave {him} enough for a boat. {he} said that {he} would pay you back, and you both let {him} say it.', 'You gave {him} the fare. {he} folded it into a shoe, which is something that you learn. There was a postcard later, with a lemon tree on it, and no name.'], tell: ['You told {x} where to look. They sent you a case of something. Nobody has mentioned it to you, and that\'s how you know that they\'ve all heard.'], no: ['{he} thanked you for opening the door. Most people hadn\'t.', '{n} nodded before you\'d finished. {he} asked which way the station was, and went the other way.', '{n} said that {he} would have said the same, and {he} picked up the bag. You heard {him} stop on the corner for a bit.'] };
