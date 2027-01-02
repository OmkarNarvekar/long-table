// The kinds of man the street says he is. Nobody picks one. What he does adds up along a few lines (kit.ts `deed`), and the type
// is whichever fits best once it fits well enough. Each brings other people to his table, answers trouble its own way, and has
// its own way of ending. Rivals are read by the same list, from their natures.
import type { Person, World } from '../types';
import { has, skill } from '../world';
import type { Axis, Corner, TypeKey } from './types';

export interface TypeDef {
  name: string; line: string; end: string; tip: string; likes: Partial<Record<Axis, number>>;
  nicks: string[]; becomes: string[]; opens: string; shuts: string;
  /** How he answers somebody coming for a place of his, besides the ways open to anybody. */
  answer: { axis: Axis; label: string; hint: string; how: 'respect' | 'wiser' | 'more'; won: (who: string, place: string) => string; lost: (who: string, place: string) => string };
  /** What brings that kind of man down, when it comes. */
  fall: { title: string; text: string; opts: { k: string; label: string; hint: string; out: string; deed: Partial<Record<Axis, number>>; cost?: number; standing?: number; heat?: number; sus?: number }[] };
  /** Said over him. */
  epitaph: string; heir: string;
}

export const TYPES: Record<TypeKey, TypeDef> = {
  king: {
    name: 'King of the corner', line: 'People bring you their troubles before they bring them to the priest.', end: 'Somebody bigger wants the street.', tip: 'Loved, and close to home. More people come to your table, and the street warns you early.',
    likes: { love: 1.3, reach: -0.35, friends: 0.3, fear: -0.2 }, nicks: ['the Mayor', 'Sundays', 'the Neighbour', 'Good Morning'], opens: 'People come to you who would never go to a gangster.', shuts: 'Men who want to be feared will think you are soft.',
    becomes: ['The woman at the fruit stall wouldn\'t take your money, and when you put it down she ran after you with it. Two old men stood up when you went by, and one of them needed help to do it.', 'A boy broke a window on your street and came to tell you about it, before he told his father.'],
    answer: { axis: 'love', label: 'Let the street know', hint: 'They come out on their steps, all of them.', how: 'respect', won: (who, p) => `There were ninety people sitting outside ${p} on the Friday, on kitchen chairs, shelling peas. ${who} drove by twice. Somebody's grandmother waved.`, lost: (who) => `They came out, and it rained, and they went in. ${who} noticed the second part.` },
    fall: { title: 'The street is worth something', text: 'A man in a camel coat has been buying buildings on your side of the road. He has bought four. He sent word, very politely, that a street where everybody\'s happy is a street where rents are low, and he\'d like to talk to you about leaving.', opts: [
      { k: 'stand', label: '"I was born over that bakery. Tell him that."', hint: 'The street stands with you, and he is patient.', out: 'He sent a basket of fruit. The street ate it in front of his car, a piece at a time, looking at him.', deed: { love: 8, fear: 2, money: -4 }, cost: 300 },
      { k: 'deal', label: '"Everything has a price. What\'s mine?"', hint: 'Money now. People will see the vans.', out: 'He paid you well. Three families went in the one week, and none of them came to say goodbye.', deed: { money: 12, love: -20, reach: 4 }, cost: -900 },
      { k: 'fear', label: '"Find out where he keeps his coat."', hint: 'He would learn what kind of a street it is.', out: 'It was hung on the lamp post in the morning, with the arms out. He\'s sold all four, at a loss.', deed: { fear: 12, love: -4 }, heat: 8 }] },
    epitaph: 'They shut every shop on the street, and nobody had asked them to.', heir: 'People take your hand in both of theirs. They want to tell you about your father. It takes an hour to buy bread.',
  },
  earner: {
    name: 'The earner', line: 'Whatever you touch comes up with a dollar stuck to it.', end: 'You are worth more robbed than alive.', tip: 'Money sticks to you. Angles pay more, clean money is offered more often and is less often rotten, and what you put away pays a quarter more. More men think about taking it.',
    likes: { money: 1.4, reach: 0.2 }, nicks: ['Nickels', 'the Register', 'Two Books', 'Payday'], opens: 'Men with ideas bring them to you first.', shuts: 'Everybody who meets you is adding you up.',
    becomes: ['A man you hardly know asked you what you thought about olive oil. You told him, and he wrote it down.', 'The other crews have started counting what you bring in. They talk about it the way that men talk about a horse.'],
    answer: { axis: 'money', label: 'Cut him in on something better', hint: 'A tenth of something real, a long way from your door.', how: 'respect', won: (who, p) => `${who} has a tenth of a parking lot now. He rings you up to talk about it. He's forgotten there was ever such a place as ${p}.`, lost: (who) => `${who} asked to see the books. Then he asked why he'd want a tenth.` },
    fall: { title: 'What you carry', text: 'You came out with Friday\'s money in a doctor\'s bag, and there was a car with its engine running and nobody you knew in it. They let you go by. This time they were only counting. Somebody has worked out what you\'re worth on a Friday, and where you walk.', opts: [
      { k: 'guard', label: '"Four men on Fridays. And a different street."', hint: 'It costs, and it shows that you are frightened.', out: 'Four men and a decoy bag full of the telephone directory. They took the bag. You hope they\'re reading it.', deed: { money: -2, fear: 2 }, cost: 350 },
      { k: 'share', label: '"Spread it round. Nobody robs his own envelope."', hint: 'Less for you, and more men who want you alive.', out: 'You gave a piece to eleven men who\'d wondered what you did with it all. They walk you home on Fridays now, without being asked.', deed: { friends: 10, love: 4, money: -8 }, cost: 600 },
      { k: 'dare', label: '"Let them try it."', hint: 'It\'s cheap. They might.', out: 'They tried it. You\'ve still got the bag, and eleven stitches, and the handle.', deed: { fear: 8, show: 3 }, heat: 4 }] },
    epitaph: 'Four men carried the coffin, and the rest were in the kitchen looking behind the stove.', heir: 'Everybody wants to know if he told you where it is.',
  },
  lion: {
    name: 'The young lion', line: 'You have friends that the old men don\'t know about, and ideas that they wouldn\'t like.', end: 'The old men find out first.', tip: 'Your friends in other outfits matter more to you than your elders. Partners trust you sooner, and the old man watches you.',
    likes: { friends: 1.2, reach: 0.5, self: 0.4, family: -0.6 }, nicks: ['Tomorrow', 'the Kid', 'New Shoes', 'the Calendar'], opens: 'Hungry men in other crews want to meet you.', shuts: 'The old men have started to lower their voices.',
    becomes: ['You were at a table with an Irishman, a Jew and a man from uptown, and somebody\'s uncle walked past the window, and walked past it again.', 'You told a joke about the old man\'s hat. Everybody laughed, and then they all looked at the door.'],
    answer: { axis: 'friends', label: 'Have his own friends tell him', hint: 'You know somebody who grew up with him.', how: 'respect', won: (who) => `${who} went to three men to ask for help with it, and all three of them had had supper with you.`, lost: (who) => `${who} said that he'd heard about your friends. He said the old men would like to hear about them too.` },
    fall: { title: 'The old men are having lunch', text: 'There were five of them at the long table by the kitchen, with no wives and the waiter sent out for a walk. Your name came up with the cheese. A cousin of the cook\'s heard it, and he thinks that you should know that nobody defended you, and that one of them asked your age.', opts: [
      { k: 'bow', label: '"I\'ll go and kiss some hands."', hint: 'They like it. Your friends will hear.', out: 'You kissed five hands, and one of them smelled of cheese. You\'re a good boy, they said. You\'ve got a great future, if you wait for it.', deed: { family: 12, friends: -8, self: -3 }, standing: 3, sus: -15 },
      { k: 'wait', label: '"Let them eat. They\'re old."', hint: 'Do nothing, and be careful who drives you.', out: 'You\'ve been taking the stairs. One of the five has died since, of the cheese as likely as not.', deed: { self: 3, reach: 2 }, sus: 10 },
      { k: 'push', label: '"Then we\'d better have a lunch of our own."', hint: 'Your friends will be pleased. The old men will not.', out: 'There were nine of you, and the eldest was thirty-four. Nobody made a speech. Everybody paid for himself.', deed: { friends: 10, reach: 6, family: -10 }, sus: 18 }] },
    epitaph: 'There were a lot of young men at the back who didn\'t give their names.', heir: 'The old men are being very kind to you, and they\'d like to know who your friends are.',
  },
  soldier: {
    name: 'The soldier', line: 'You do what you said you\'d do, and you don\'t bring it up afterwards.', end: 'Used up, or left to do the time.', tip: 'Loyal, and no trouble. The old man trusts your envelope and lends you men.',
    likes: { family: 1.4, self: -0.5, show: -0.2 }, nicks: ['the Clock', 'Yes Sir', 'the Post', 'Early'], opens: 'You are told things, because nobody thinks that you\'d use them.', shuts: 'Nobody remembers to thank you.',
    becomes: ['You were sent for at two in the morning and were there by twenty past, with your tie done up. He\'d forgotten what he wanted.', 'He introduced you to somebody as “one I don\'t have to think about”. He meant it kindly.'],
    answer: { axis: 'family', label: 'Tell the old man, and let him say it', hint: 'He would only need to say it once.', how: 'respect', won: (who, p) => `The old man made one telephone call and asked after somebody's children. ${who} has never heard of ${p}.`, lost: () => 'The old man said that he\'d see to it. You reminded him, and he said that he\'d see to it.' },
    fall: { title: 'Somebody has to say it was him', text: 'They need a name for the thing at the coal yard, and it can\'t be the name of the one who did it, because of who his father is. Nobody has asked you. They\'ve only all stopped talking when you come in, and somebody has pulled out a chair for you.', opts: [
      { k: 'take', label: '"I was at the coal yard. Write it down."', hint: 'You would be loved for it. It will be hot for you.', out: 'You said it, and spelled it for them. It didn\'t stick, in the end, but everybody saw you hold out your hands.', deed: { family: 14, self: -6 }, standing: 6, heat: 22 },
      { k: 'pay', label: '"Find somebody who needs the money. I\'ll pay his wife."', hint: 'It costs, and nobody has to be a hero.', out: 'A man with a cough said that he\'d do it for the sake of his girls. You send the envelope on the first. You\'ve met the girls.', deed: { family: 4, secrets: 3 }, cost: 500 },
      { k: 'no', label: '"I\'ve carried enough for this family."', hint: 'It is true, and it will be remembered.', out: 'Nobody argued with you. Somebody put the chair back.', deed: { self: 10, family: -14 }, standing: -5 }] },
    epitaph: 'The old man sent flowers, and had the name spelled wrong on the card.', heir: 'They say that they\'ll always look after you. They said it to him.',
  },
  terror: {
    name: 'The terror', line: 'The street gets quiet, and it isn\'t respect.', end: 'Nobody warns you.', tip: 'Fear does the work. People pay on time and never tell you anything.',
    likes: { fear: 1.4, love: -0.6 }, nicks: ['the Weather', 'Closing Time', 'Both Hands', 'the Dentist'], opens: 'You only have to visit once.', shuts: 'Nobody will tell you when somebody is coming for you.',
    becomes: ['You went in for cigarettes and three people remembered that they\'d left something on the stove.', 'A dog that barks at everybody looked at you, and went and lay down behind the ash cans.'],
    answer: { axis: 'fear', label: 'Pay him one visit', hint: 'On your own, at supper time, with your hat on.', how: 'respect', won: (who) => `You sat down at ${who}'s table and helped yourself to potatoes. You didn't say anything about it. His wife packed you some to take home.`, lost: (who) => `${who} passed you the salt. He's got a cousin like you.` },
    fall: { title: 'Nobody said a word', text: 'There was a man on the roof opposite for three days with a rifle in a cello case. The whole street had seen him. The baker had taken him up a roll. He got bored or he got cold, and he left the case behind, and you found it, and nobody would look at you.', opts: [
      { k: 'soft', label: '"Send the baker something for his kids."', hint: 'It would confuse them. It might even work.', out: 'He sent it back, with a note to say thank you and that there must have been a mistake.', deed: { love: 8, fear: -10 }, cost: 250 },
      { k: 'ask', label: '"Somebody saw him. I want to know who."', hint: 'Somebody will talk. The rest will hate you a little more.', out: 'You asked eleven people, one at a time. You\'ve got a name, and a street with all its blinds down.', deed: { fear: 10, love: -10, secrets: 3 }, heat: 5 },
      { k: 'move', label: '"Change the curtains, and sleep at the back."', hint: 'Nobody needs to know that you know.', out: 'You sleep at the back now. You can hear the baker start at four, and stop when he sees your light.', deed: { secrets: 3 } }] },
    epitaph: 'The church was full. People had come to be sure.', heir: 'A shopkeeper gave you your change with his hand shaking, and you\'d only bought gum.',
  },
  brain: {
    name: 'The brain', line: 'You have never held a gun, and nobody can remember an argument that you lost.', end: 'You need somebody else\'s muscle.', tip: 'Numbers and quiet partners. Angles turn up more often, and there is nobody at the door.',
    likes: { money: 0.7, secrets: 0.7, friends: 0.4, fear: -0.6 }, nicks: ['Pencil', 'the Accountant', 'Decimals', 'the Professor'], opens: 'You see things coming with the numbers on them.', shuts: 'Rough men are polite to you, and wonder.',
    becomes: ['Two men were shouting about a debt, and you told them what each of them owed, to the dollar, and they both sat down.', 'Somebody\'s crew has been calling you in to look at things. They point at it, and you say a number.'],
    answer: { axis: 'secrets', label: 'Show him the sum', hint: 'What it would cost him to take, and to keep.', how: 'wiser', won: (who, p) => `You'd worked it out on the back of a menu: the men, the lawyers, the month that it's shut. ${who} asked if he could keep the menu. ${cap(p)} isn't worth it, and you've shown him three that are.`, lost: (who) => `${who} said it was a very good sum, and that he'd never been any good at sums.` },
    fall: { title: 'The gentleman with the gun', text: 'The man who does your heavy lifting has been thinking. He isn\'t used to it, and it\'s taken him all winter. He\'s come to tell you what he thinks, which is that without him you\'re a fellow with a pencil. He wants half.', opts: [
      { k: 'half', label: '"A third. And you never have to add up again."', hint: 'It keeps him, and it costs you every month in pride.', out: 'He took the third. He asked how much of it that was, and you told him.', deed: { friends: 6, money: -6 }, cost: 500 },
      { k: 'other', label: '"There are other fellows with guns."', hint: 'He might go quietly. He might not.', out: 'You hired his cousin. They haven\'t spoken since, and each of them watches the other one for you.', deed: { secrets: 8, friends: -8 }, cost: 200 },
      { k: 'learn', label: '"Give me the gun. Show me how it works."', hint: 'You are better at sums.', out: 'You\'ve fired it once, in a cellar, and you can\'t hear on the left. But you\'ve fired it, and he saw your face, and he\'s dropped it.', deed: { fear: 12, self: 4 }, heat: 4 }] },
    epitaph: 'Somebody found a notebook, and everybody at the funeral was in it.', heir: 'They\'ve asked you to look at some figures. They want to see if it runs in the blood.',
  },
  fixer: {
    name: 'The fixer', line: 'You know a man. It doesn\'t matter what it\'s about.', end: 'You know too much.', tip: 'Judges, police and favours. What you know works for you, and makes people nervous.',
    likes: { secrets: 1.2, friends: 0.2, love: 0.2, clean: 0.2 }, nicks: ['the Telephone', 'Regards', 'the Notary', 'Say Hello'], opens: 'People from downtown come to your table by the back door.', shuts: 'Everybody wonders what you\'ve got on him.',
    becomes: ['A judge crossed the road to shake your hand, and then he looked up and down it.', 'You were asked to find a man a kidney. You said that you\'d ring somebody, and you did.'],
    answer: { axis: 'secrets', label: 'Have his licences looked at', hint: 'Every one of them, on the one morning.', how: 'wiser', won: (who) => `The fire inspector, the man from the liquor board and a lady about the drains, all by ten o'clock. ${who} has a great many other things to think about.`, lost: (who) => `They were all in order. ${who} knows a man as well.` },
    fall: { title: 'A list of names', text: 'Someone has been saying that if you were ever to be arrested, the city would need a new city hall. He meant it as a compliment. It\'s been repeated in four offices, and in two of them the door was closed first. There\'s an alderman who has stopped returning your calls, and has bought a bigger dog.', opts: [
      { k: 'burn', label: '"I\'ll burn the lot, and I\'ll let them see me do it."', hint: 'You\'d be safer, and you\'d be nobody\'s friend.', out: 'It burned for forty minutes in an oil drum behind the garage. Two of them had come to watch. You\'ve kept the good one.', deed: { secrets: -22, love: 4 } },
      { k: 'copy', label: '"Tell them there\'s a second copy, with a lawyer."', hint: 'Nobody would dare. Nobody would forget it, either.', out: 'There isn\'t a lawyer. There\'s a biscuit tin at your aunt\'s. The alderman has rung, to ask after your health.', deed: { secrets: 8, fear: 6 } },
      { k: 'spread', label: '"Do them each a favour. Remind them why they like me."', hint: 'It costs money, and it takes the edge off.', out: 'A scholarship, a berth on a ship, a very quiet divorce. They like you again. The dog\'s been sold.', deed: { love: 5, secrets: 3 }, cost: 550 }] },
    epitaph: 'Eleven officials came to be seen, and four came to look in the desk.', heir: 'A man in a very good suit has asked if you\'ve gone through the papers yet.',
  },
  showman: {
    name: 'The showman', line: 'They know your table, your tailor and your song.', end: 'The law reads newspapers too.', tip: 'Seen everywhere. The big nights pay more, and so does the attention.',
    likes: { show: 1.5, love: 0.2, secrets: -0.3 }, nicks: ['Broadway', 'Carnation', 'the Overcoat', 'Front Row'], opens: 'Singers, athletes and columnists would like to be seen with you.', shuts: 'Nobody will tell you a secret in a restaurant.',
    becomes: ['The band stopped what it was playing when you came in, and played something else.', 'There was a drawing of you in the paper. They\'d got the hat right.'],
    answer: { axis: 'show', label: 'Fill it with the newspapers', hint: 'Nobody robs a place with flashbulbs going off in it.', how: 'wiser', won: (who, p) => `You had a boxer, two actresses and a columnist in ${p} every night for a week. ${who} got as far as the door, and somebody took his picture.`, lost: (who) => `The columnist came. He asked ${who} for a quote, and got one.` },
    fall: { title: 'A very good likeness', text: 'You\'re on page three with a glass in your hand, next to a woman who isn\'t your wife. A young man at the federal building has cut it out. He has cut them all out. He\'s got them on a wall with string, and he\'s been heard to say that somebody who earns what you say you earn couldn\'t afford the shoes.', opts: [
      { k: 'quiet', label: '"I\'ll stay in for a while. Tell them that I\'ve got a cold."', hint: 'The heat goes down. So does the noise.', out: 'You had a cold until the spring. It nearly killed you.', deed: { show: -18, secrets: 4 }, heat: -12 },
      { k: 'charm', label: '"Send him two tickets and a photograph. Signed."', hint: 'The papers would love it. He would not.', out: 'He\'s put the photograph up with the others. The papers rang to ask if it was true, and you said that it was, and what shows.', deed: { show: 10, love: 3 }, heat: 14 },
      { k: 'books', label: '"Get me a man who can explain the shoes."', hint: 'It costs a good deal, and it holds up.', out: 'You\'re in olive oil. You\'ve been in olive oil since you were eighteen. It says so in nine places.', deed: { clean: 10, money: -4 }, cost: 700 }] },
    epitaph: 'There were eleven cars of flowers and a man selling programmes.', heir: 'They\'ve kept the table for you. They\'d like to know if you sing.',
  },
  ghost: {
    name: 'The ghost', line: 'Men have worked for you for years, and couldn\'t say what you look like.', end: 'Nobody is loyal to a stranger.', tip: 'Fronts and pit bosses. The law can\'t find you, and nor can your friends.',
    likes: { secrets: 0.8, show: -1, love: -0.3, reach: 0.4, fear: -0.2 }, nicks: ['Nobody', 'the Tenant', 'Mr Smith', 'Next Door'], opens: 'Notes come under the door from people who can\'t be seen asking.', shuts: 'Nobody will take a bullet for a rumour.',
    becomes: ['A man at one of your own places asked you to leave, because the owner was particular.', 'Somebody described you to you. He said that you were tall.'],
    answer: { axis: 'secrets', label: 'Move it before he gets there', hint: 'The tables, the till and the customers, to the other side of the road.', how: 'wiser', won: (who, p) => `${who} broke down the door of ${p} and found a sewing circle. By the time that he'd apologised it had all moved back.`, lost: (who) => `He followed the piano.`.replace('He', who) },
    fall: { title: 'Which one of them is you', text: 'The man who fronts for you in the avenue has been asked so often if it\'s his place that he\'s started saying yes. He\'s had cards printed. The staff think he\'s joking, and then they do what he tells them. You could go down there and explain who you are. You\'d have to bring some proof.', opts: [
      { k: 'show', label: '"I\'ll go down there on Friday, and I\'ll sit in his chair."', hint: 'They would all know your face.', out: 'You sat in his chair. It took them a while. He came in, saw you, and began to take his coat off and put it on again.', deed: { show: 10, fear: 6, secrets: -6 } },
      { k: 'quiet', label: '"Change the locks, the licence and the front man."', hint: 'It costs, and nobody will know why.', out: 'On the Monday his key didn\'t fit. There was another man there with the same name on his card.', deed: { secrets: 8 }, cost: 450 },
      { k: 'sell', label: '"Sell it to him. He\'s earned it."', hint: 'Money, and one door less.', out: 'He paid you for it, out of the till. You thought that was rather good.', deed: { money: 8, reach: -4 }, cost: -600 }] },
    epitaph: 'Nine people came, and none of them knew the others.', heir: 'You\'ve found four keys, and you don\'t know what any of them opens.',
  },
  snake: {
    name: 'The snake', line: 'You\'ve told everybody the truth, one piece each.', end: 'You run out of sides.', tip: 'Both sides at once. What you hear is worth more, and nobody stands near you.',
    likes: { self: 1.4, secrets: 0.4, family: -0.7, friends: -0.5, love: -0.2 }, nicks: ['Two Coats', 'Weathervane', 'Both Doors', 'the Handshake'], opens: 'Everybody thinks that you\'re theirs.', shuts: 'Everybody counts his fingers.',
    becomes: ['Two men who hate one another bought you a drink on the same night, and each of them asked you what the other had said.', 'Somebody trusted you with a thing on Monday, and on Thursday you heard yourself telling it.'],
    answer: { axis: 'self', label: 'Tell his enemies where he will be', hint: 'He has some. You know both of them.', how: 'more', won: (who) => `You mentioned it to one man, in a washroom. ${who} has had his windows put in, and thinks that it was somebody else entirely.`, lost: (who) => `The man you told was having supper with ${who}.` },
    fall: { title: 'They have compared notes', text: 'Two men sat next to each other at a christening and got to talking about you. Each of them had thought that he was the only one. They went through it together, dates and all, over the almonds. They\'ve been laughing about it, and one of them has asked for your address.', opts: [
      { k: 'pick', label: '"Then I\'ll pick one. And I\'ll mean it."', hint: 'You\'d be somebody\'s man. The other will want you dead.', out: 'You picked the old man. You told him all of it, on your knees or near enough, and he let you get to the end before he spoke.', deed: { family: 16, self: -16 }, standing: -3, sus: -20 },
      { k: 'third', label: '"There\'s always a third side."', hint: 'It buys time. There can\'t be many left.', out: 'The third side was the police, or a policeman. He was very interested, and he writes with a chewed pencil.', deed: { self: 8, secrets: 4 }, heat: -8 },
      { k: 'split', label: '"Tell each of them what the other one really said."', hint: 'It works, or it doesn\'t.', out: 'They aren\'t laughing now. One of them has moved his mother.', deed: { secrets: 8, self: 6, fear: 2 } }] },
    epitaph: 'Everybody sent somebody to look.', heir: 'People are being careful what they say to you. One has asked, as a joke, whose side you\'re on.',
  },
  out: {
    name: 'The one who wants out', line: 'You own a dry cleaner\'s, and it really does clean things.', end: 'The past comes to dinner.', tip: 'Going clean, for the children. The law loses interest, and so do your friends.',
    likes: { clean: 1.6, love: 0.3, fear: -0.6, reach: -0.3 }, nicks: ['the Deacon', 'Receipts', 'Mister', 'the Landlord'], opens: 'Your children bring their friends home.', shuts: 'You can\'t ask for a favour that you won\'t give back.',
    becomes: ['You paid a parking ticket. You stood in the line and paid it, and the clerk asked if you were feeling well.', 'Your name was on a list of donors, and it was next to the bishop\'s, and no one had asked for it to be taken off.'],
    answer: { axis: 'clean', label: 'Go to a lawyer', hint: 'The lease is real. So is the judge.', how: 'wiser', won: (who, p) => `It turns out that ${p} belongs to a company, and the company has a lawyer, and he has forty pages. ${who} read two of them.`, lost: (who) => `${who} can't read, he says, and he put the forty pages in the stove.` },
    fall: { title: 'An old friend at the door', text: 'You were carving. Your girl went to see who it was, and came back and said that it\'s a man with no luggage who says you\'ll know him. He\'s been away nineteen years, and he did it for you. He\'s looking at the good plates. He says that you\'ve done very well.', opts: [
      { k: 'in', label: '"Set another place."', hint: 'He would stay. You owe him that.', out: 'He had two helpings, and told your children a story about you, with the end left off. He\'s got the back bedroom.', deed: { family: 8, friends: 6, clean: -12 }, cost: 200 },
      { k: 'money', label: '"How much would it take, Eddie?"', hint: 'It costs a lot, and then it is over.', out: 'He named a figure, and you wrote it, and he looked at the cheque for a while. It was the first one that he\'d ever been given.', deed: { clean: 6, friends: -4 }, cost: 900 },
      { k: 'shut', label: '"She\'s made a mistake. I don\'t know you."', hint: 'Your family saw you say it.', out: 'He said that he must have the wrong house. Your girl watched him to the corner. She hasn\'t asked, and she\'s looked at you a few times.', deed: { clean: 8, love: -8, self: 6 } }] },
    epitaph: 'The paper called him a businessman, and only used quotation marks once.', heir: 'You\'ve got a clean name and a dry cleaner\'s, and a telephone that rings at night.',
  },
};
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
export const TYPE_KEYS = Object.keys(TYPES) as TypeKey[];

/** How well each type fits what he has done. */
export const fitsOf = (a: Corner['axis']): { k: TypeKey; n: number }[] => TYPE_KEYS.map((k) => ({ k, n: Object.entries(TYPES[k].likes).reduce((n, [x, m]) => n + (a[x as Axis] ?? (x === 'show' ? 5 : 0)) * m, 0) })).sort((x, y) => y.n - x.n);

/** A rival, read by what he is like. */
export function typeOf(p: Person): TypeKey {
  const s: [TypeKey, number][] = [
    ['terror', skill(p, 'nerve') / 3 + (has(p, 'cruel') ? 5 : 0) + (has(p, 'hotblooded') ? 3 : 0) + p.kills], ['earner', skill(p, 'acumen') / 3 + (has(p, 'greedy') ? 5 : 0) + (p.wealth > 4000 ? 1 : 0)],
    ['lion', (has(p, 'ambitious') ? 5 : 0) + (has(p, 'modern') ? 3 : 0) + skill(p, 'nerve') / 5], ['soldier', 2 + (has(p, 'standup') ? 5 : 0) + (has(p, 'oldschool') ? 3 : 0) + (has(p, 'content') ? 2 : 0) + skill(p, 'nerve') / 6],
    ['king', skill(p, 'presence') / 4 + (has(p, 'generous') ? 4 : 0) + (has(p, 'familyman') ? 3 : 0)], ['brain', skill(p, 'acumen') / 4 + skill(p, 'cunning') / 4 + (has(p, 'patient') ? 3 : 0) - p.kills], ['snake', skill(p, 'cunning') / 4 + (has(p, 'twofaced') ? 6 : 0) + (has(p, 'envious') ? 2 : 0)],
    ['showman', skill(p, 'presence') / 4 + (has(p, 'proud') ? 3 : 0) + (has(p, 'spendthrift') ? 4 : 0)], ['ghost', skill(p, 'discretion') / 3 + (has(p, 'lonewolf') ? 4 : 0) + (has(p, 'paranoid') ? 2 : 0)],
  ];
  return s.reduce((a, b) => (b[1] > a[1] ? b : a))[0];
}
export const nickFor = (_w: World, k: TypeKey, n: number) => TYPES[k].nicks[n % TYPES[k].nicks.length];
