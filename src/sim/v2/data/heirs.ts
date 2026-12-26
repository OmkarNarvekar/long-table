// Handing it on. How each kind of outfit chooses, and the letters of the first hundred days. {dad} is the one who went, {him}
// and {his} are that person's, {o} is the outfit. A stage is a row: what happens, what can be done about it, and what that does.
import type { Skills } from '../../types';
import type { KindKey } from './kinds';

/** What a choice does: how the street and the men take it, money in tenths of what the outfit is good for, and who ends up in the chair. */
export interface Does { presence?: number; word?: number; signs?: number; money?: number; chair?: 'you' | 'other' | 'second' | 'leave' | 'cell'; say: string }
export interface Pick { key: string; label: string; hint: string; skill?: keyof Skills; base?: number; ok: Does; bad?: Does }
export interface Scene { key: string; title: string; text: string; picks: Pick[] }

const buyout: Scene = {
  key: 'buyout', title: 'The partners would like a word', text: 'There are four of them, in good overcoats, and they all say how sorry they are. Then one of them opens a folder. They\'ve worked out what your share is worth. It\'s a fair price, which is the worst thing about it. "It\'s a dull business," he says. "Your {dad} always said that you had better things to do."',
  picks: [
    { key: 'sell', label: 'Take the money', hint: 'A great deal of it, and a clean pair of hands.', ok: { money: 9, chair: 'leave', word: 4, say: 'You signed in four places. They had brought a pen for you to keep. When you got outside you were rich, and it was raining, and nobody was holding an umbrella over you.' } },
    { key: 'half', label: 'Sell half, and keep your chair', hint: 'You need to know what it is worth.', skill: 'acumen', base: 0.35, ok: { money: 4, chair: 'you', word: 6, signs: 1, say: 'You turned the folder round and went through it with a pencil. You found eleven thousand dollars that they had forgotten. They laughed. They\'ve stopped calling you "my dear".' }, bad: { money: 3, chair: 'second', say: 'You sold half. It turned out to be the half that the chair was in.' } },
    { key: 'no', label: '"It isn\'t for sale."', hint: 'They\'ll want to see you pay the winners on Monday.', skill: 'presence', base: 0.3, ok: { chair: 'you', presence: 5, signs: 1, say: 'On Monday there was a queue down the stairs. You paid every one of them yourself, and asked after their mothers. By noon the partners had put the folder away.' }, bad: { chair: 'other', word: -5, say: 'On Monday there was a queue down the stairs, and by eleven there was no more money. One of the partners paid the rest of them. He did it very kindly, and it\'s his chair now.' } },
  ],
};
export const PASS: Record<KindKey, Scene | undefined> = {
  family: undefined, young: undefined, combination: buyout, bank: buyout,
  set: {
    key: 'hearing', title: 'They will hear you once', text: 'Nobody here inherits anything. There are sixty people on the lot behind the laundry, and somebody has found you a crate to stand on. They loved your {dad}. They\'ll listen to you once because of it, and they have asked two other people to come along afterwards.',
    picks: [
      { key: 'speak', label: 'Get up on the crate', hint: 'Say what you would do with it.', skill: 'presence', base: 0.32, ok: { chair: 'you', presence: 8, word: 6, signs: 1, say: 'You talked for four minutes. You said what the rent was, and who was putting it up, and what you\'d say to him. The other two went home without using the crate.' }, bad: { chair: 'other', word: 3, say: 'You were all right. The one after you made them laugh, and then he made them quiet. You held the crate for him.' } },
      { key: 'back', label: 'Say that it should be somebody else', hint: 'And say who. He will remember.', ok: { chair: 'second', word: 9, say: 'You got up and said that it ought to be somebody that they knew, and you pointed. He put his arm round you in front of everybody. You\'ll sit next to him.' } },
      { key: 'fight', label: 'Tell them it is yours', hint: 'It isn\'t, and they know that.', skill: 'nerve', base: 0.12, ok: { chair: 'you', presence: 10, word: -10, say: 'There was a silence, and then somebody at the back clapped, once. It could have gone either way. You are still not certain which way it went.' }, bad: { chair: 'other', word: -9, say: 'Somebody\'s grandmother said "Sit down, child," and you sat down.' } },
    ],
  },
  strong: {
    key: 'reach', title: 'Everybody reaches for it at once', text: 'It was all one man, and he\'s in the ground. There are four of them in the back room, and none of them has sat down, because of who would have to sit where. They all stopped talking when you came in. One of them has {his} watch on.',
    picks: [
      { key: 'quick', label: 'Sit down in it', hint: 'Now, before anybody else does.', skill: 'nerve', base: 0.25, ok: { chair: 'you', presence: 11, signs: 1, say: 'You sat down, and held out your hand for the watch. Nobody breathed. He took it off, and he had to try twice, because of the clasp.' }, bad: { chair: 'leave', presence: -4, say: 'You sat down. Two of them picked up the chair, with you in it, and put it out in the yard. They weren\'t rough. They\'ve told you not to come back in.' } },
      { key: 'choose', label: 'Give the watch to one of them', hint: 'Choose the winner, and be the one who chose him.', skill: 'cunning', base: 0.5, ok: { chair: 'second', word: 6, say: 'You walked past three of them, and shook hands with the fourth. The other three did the sum. He has not forgotten who did it for him.' }, bad: { chair: 'leave', say: 'You picked the wrong one. He lasted until Thursday.' } },
      { key: 'gone', label: 'Go out by the kitchen', hint: 'With whatever is in the tin.', ok: { chair: 'leave', money: 3, say: 'There was more in the tin than you had thought. You were on a tram before the shouting started.' } },
    ],
  },
  association: {
    key: 'elders', title: 'The old men have finished their tea', text: 'You waited on a hard chair in the corridor for three hours. Then they called you in. The oldest one has written a name on a piece of red paper, and has turned it face down. He says that you\'re young, that this is not an insult, and that your {dad} waited as well.',
    picks: [
      { key: 'wait', label: 'Bow, and wait behind a caretaker', hint: 'It\'ll be yours when they say that it is.', ok: { chair: 'second', word: 10, signs: 1, say: 'You bowed, and poured the tea. The caretaker is seventy-four. He has asked you to sit where you can hear everything.' } },
      { key: 'ask', label: 'Ask to see the paper', hint: 'It may be your name.', skill: 'cunning', base: 0.3, ok: { chair: 'you', word: 4, signs: 1, say: 'He looked at you for a long time, and turned it over. It was blank. "Good," he said. "Your {dad} never asked."' }, bad: { chair: 'other', word: -6, say: 'He turned it over. It wasn\'t your name. Now everybody has to remember that you asked.' } },
      { key: 'young', label: 'Go downstairs and talk to the young men', hint: 'They\'re tired of waiting too.', skill: 'presence', base: 0.25, ok: { chair: 'you', presence: 9, word: -9, say: 'You came back up with thirty of them behind you, and nobody raised his voice. The old men looked at the thirty, and asked for more tea.' }, bad: { chair: 'leave', presence: -5, say: 'You talked, and they listened, and one of them went upstairs and told it all to his uncle.' } },
    ],
  },
  cells: {
    key: 'cell', title: 'You have inherited one telephone', text: 'It rings on Tuesdays. There are other telephones, and other people have those, and nobody is going to give you a list. Your {dad} had one of the cells and its deals, and a lot of people who thought well of {him}. That\'s what there is.',
    picks: [
      { key: 'answer', label: 'Answer it', hint: 'Your {dad}\'s deals are yours, if they like your voice.', skill: 'cunning', base: 0.5, ok: { chair: 'second', word: 6, signs: 1, say: 'You said four words, and there was a silence, and then somebody said that the price was the same.' }, bad: { chair: 'second', word: -4, say: 'You said four words. They hung up. They rang back an hour later, and the price had gone up.' } },
      { key: 'own', label: 'Take the cell and go', hint: 'Start again with the few people who only ever knew your {dad}.', ok: { chair: 'cell', presence: -5, word: 4, say: 'There were six people in the kitchen. You told them, and four of them had already packed.' } },
      { key: 'all', label: 'Find out who has the other telephones', hint: 'It was built so that nobody could.', skill: 'cunning', base: 0.08, ok: { chair: 'you', presence: 12, signs: 1, say: 'It took nine days and a waiter. You rang all of them on the same evening, and said good evening, by name.' }, bad: { chair: 'leave', word: -8, say: 'You had found two of them when your own telephone stopped ringing.' } },
    ],
  },
};

/** The run of visits, the test, the offer, the surprise. One of each, chosen when its day comes. */
export const STAGES: { key: string; day: number; scenes: Scene[] }[] = [
  { key: 'visits', day: 5, scenes: [
    { key: 'chair', title: 'Everybody comes to have a look', text: 'They\'ve been coming since nine. They bring cakes. They sit on the edge of the sofa and say that you have {his} eyes, and then they look at your hands. There are eleven cakes. {absent} has not come.', picks: [
      { key: 'thank', label: 'Remember every name', hint: 'It takes all day, and they\'ll talk about it.', skill: 'presence', base: 0.4, ok: { word: 5, signs: 1, say: 'You asked an old man about his knee. He\'d mentioned it to your {dad} once, six years ago. He told everybody on the stairs.' }, bad: { word: -2, say: 'You called two of them by the same name. It was the name of a dog.' } },
      { key: 'quiet', label: 'Say very little', hint: 'Let them wonder.', ok: { presence: 3, say: 'You said "Thank you for coming" ninety times. By the evening they had decided that you were deep.' } },
      { key: 'absent', label: 'Ask where {absent} is', hint: 'Out loud, so that it gets back.', skill: 'nerve', base: 0.45, ok: { presence: 6, signs: 1, say: 'It went quiet. {absent} was there by four, with a cake, out of breath.' }, bad: { presence: -4, say: '{absent} sent a note. It said "Busy."' } } ] },
    { key: 'kitchen', title: 'The kitchen is full of widows', text: 'They came to see your mother, they say, and every one of them has something to tell you about your {dad}. He paid for a hip. He broke a man\'s arm. One of them has not said anything. She gave you an envelope with four dollars in it, and says that it\'s what she still owed {him}.', picks: [
      { key: 'back', label: 'Give the four dollars back', hint: 'And say that it was paid.', ok: { word: 7, signs: 1, say: 'She counted it, and put it away. By night there wasn\'t a kitchen in the neighbourhood that hadn\'t heard about it.' } },
      { key: 'keep', label: 'Take it, and thank her', hint: 'She wanted to have paid.', ok: { word: 3, presence: 2, say: 'She nodded. She stood up straighter than when she had come in.' } } ] },
  ] },
  { key: 'funeral', day: 14, scenes: [
    { key: 'flowers', title: 'Who came, and who sent flowers', text: 'There were nine cars, and four hundred people, and a wreath in the shape of a horse that nobody will admit to. {came} stood at the back, in the rain, without a hat. {absent} sent flowers. They\'re very big. Your uncle has counted who wasn\'t there, and has written it on the back of the hymn sheet.', picks: [
      { key: 'came', label: 'Go and stand next to {came}', hint: 'In front of all of them.', ok: { word: 6, signs: 1, say: 'You didn\'t say anything, and neither did {came}. Four hundred people saw it, and three hundred went home and rang the others.' } },
      { key: 'send', label: 'Send {absent}\'s flowers back', hint: 'In the same van.', skill: 'nerve', base: 0.5, ok: { presence: 7, say: 'The van was back outside {absent}\'s door before the priest had finished. People have been very punctual since.' }, bad: { presence: -2, word: -3, say: 'The van driver got lost, and left them at a school.' } },
      { key: 'keep', label: 'Keep the hymn sheet', hint: 'You don\'t have to do anything about it yet.', ok: { presence: 2, word: 2, say: 'You folded it up very small. You have seen people looking at your pocket.' } } ] },
  ] },
  { key: 'test', day: 32, scenes: [
    { key: 'short', title: 'Somebody has paid short', text: 'It\'s only thirty dollars. {test} put the envelope on the table himself, and told you that it had been a slow month. Your {dad} would have known what to do about it. They all know what your {dad} would have done. That\'s why it is thirty dollars.', picks: [
      { key: 'count', label: 'Count it in front of him, twice', hint: 'And then wait.', skill: 'presence', base: 0.42, ok: { presence: 7, word: 3, signs: 1, say: 'You counted it, and looked at him, and counted it again. He found thirty dollars in his other coat. He wasn\'t wearing another coat.' }, bad: { presence: -5, say: 'You counted it, and looked at him. He looked back at you, and asked if you\'d like some help with it.' } },
      { key: 'visit', label: 'Go round to see him, with two men', hint: 'Tonight.', skill: 'nerve', base: 0.6, ok: { presence: 10, word: -3, signs: 1, say: 'You didn\'t take your hat off. He brought it to you on a plate. There was some extra on the plate.' }, bad: { presence: -4, say: 'He had four men.' } },
      { key: 'let', label: 'Say that everybody has a slow month', hint: 'Once.', skill: 'cunning', base: 0.35, ok: { word: 6, say: 'You said that everybody has one slow month. You said it pleasantly. He went away and thought about the word "one".' }, bad: { presence: -6, say: 'There were three slow months the next week.' } } ] },
    { key: 'seat', title: 'He is in your {dad}\'s chair', text: 'You came in, and {test} was sitting in it. He was only reading the paper. He looked up, and turned over a page. Six people became very interested in the ceiling.', picks: [
      { key: 'stand', label: 'Stand there until he moves', hint: 'However long it takes.', skill: 'nerve', base: 0.5, ok: { presence: 8, signs: 1, say: 'He got as far as the racing results. Then he folded up the paper, and held the chair for you.' }, bad: { presence: -6, say: 'He read all of it. He did the crossword.' } },
      { key: 'joke', label: 'Ask him if it is comfortable', hint: 'And if he\'d like to pay for it.', skill: 'cunning', base: 0.5, ok: { word: 5, presence: 4, signs: 1, say: 'Everybody laughed, and he did too, and he got up while he was laughing, so that it didn\'t count.' }, bad: { word: -3, say: '"Very," he said.' } },
      { key: 'other', label: 'Have the chair burnt', hint: 'And buy your own.', ok: { presence: 5, word: 1, say: 'It took a long time to burn. You have a new one now. It squeaks, and nobody has mentioned that to you.' } } ] },
  ] },
  { key: 'offer', day: 56, scenes: [
    { key: 'peace', title: 'It needn\'t carry on', text: 'He\'s an old enemy of your {dad}\'s. He has come by himself, which took some nerve. He says that he and {dad} had a disagreement about a lorry in a year that you can\'t remember, and that he\'d like to be buried by people who\'ll be sorry. "You needn\'t carry it on," he says. "I won\'t, if you don\'t."', picks: [
      { key: 'yes', label: 'Shake his hand', hint: 'Some of your {dad}\'s men will not like it.', ok: { word: 6, presence: -1, signs: 1, say: 'He held on to your hand for a bit too long. He was crying, or he had a cold. One of your men got up and left the room.' } },
      { key: 'price', label: 'Ask what it is worth to him', hint: 'He came to you.', skill: 'acumen', base: 0.5, ok: { money: 2, presence: 4, signs: 1, say: 'He laughed. "There he is," he said. "I was wondering when he\'d come in." He wrote you a number, and it was a good one.' }, bad: { word: -4, say: 'He put his hat on. "Your {dad} would have shaken hands," he said. It isn\'t true, and it worked.' } },
      { key: 'no', label: 'Show him the door', hint: 'It was your {dad}\'s quarrel, and now it is yours.', ok: { presence: 5, word: -4, say: 'He nodded, as if that was what he would have done. He left his card. It just has his name on it.' } } ] },
  ] },
  { key: 'secret', day: 78, scenes: [
    { key: 'family2', title: 'There is a woman at the side door', text: 'She has a boy with her, and he\'s about nine. He has got your {dad}\'s ears. You looked at them, and then at the boy looking at yours. She doesn\'t want anything, she says. There has always been an envelope on the first of the month, and it\'s now the ninth.', picks: [
      { key: 'pay', label: 'Go on paying it', hint: 'And tell nobody.', ok: { money: -0.6, word: 4, signs: 1, say: 'You asked him what he liked. He said trains. You have been thinking about trains all day.' } },
      { key: 'bring', label: 'Bring them in through the front', hint: 'Your mother will have to be told.', skill: 'presence', base: 0.35, ok: { word: 9, signs: 1, say: 'Your mother looked at the boy for a long time. Then she asked him if he had eaten.' }, bad: { word: -4, say: 'Your mother has gone to her sister\'s. She took the good plates.' } },
      { key: 'no', label: 'Tell her that you don\'t know her', hint: 'It would end there, or it wouldn\'t.', ok: { word: -8, presence: 2, say: 'She said, "He said that you\'d be the kind one." She took the boy\'s hand, and they went down the side steps.' } } ] },
    { key: 'debt', title: 'A debt that nobody told you about', text: 'He\'s a polite man with a briefcase. He\'s brought a piece of paper, and it has got your {dad}\'s signature on it, which you\'d know anywhere. It is for a lot of money. It is dated the week you were born.', picks: [
      { key: 'pay', label: 'Pay it', hint: 'All of it, today.', ok: { money: -2.5, word: 9, signs: 1, say: 'He counted it, and gave you the paper. On the back it said "Hospital". You\'ve put it somewhere safe.' } },
      { key: 'check', label: 'Ask somebody who was there', hint: 'It may not be true.', skill: 'cunning', base: 0.45, ok: { presence: 4, word: 2, signs: 1, say: 'It was paid in the spring of the same year, with a ham. The polite man had hoped that you wouldn\'t have heard about the ham.' }, bad: { money: -2.5, say: 'Everybody who was there is dead. You\'ve paid it.' } },
      { key: 'tear', label: 'Tear it up', hint: 'In front of him.', ok: { presence: 4, word: -6, say: 'He watched you do it. "That was the copy," he said, very politely.' } } ] },
    { key: 'file', title: 'What was in the bank box', text: 'There are two keys, and it took you eleven weeks to find the second one. There\'s a gun in it, some baby shoes, and a notebook. In the notebook, in your {dad}\'s handwriting, there are the names of five people who are still coming to the house on Sundays. There\'s a number beside each. You\'ve worked out what the numbers are.', picks: [
      { key: 'use', label: 'Learn it by heart', hint: 'And let one of them see that you have.', skill: 'cunning', base: 0.6, ok: { presence: 8, signs: 1, say: 'You asked one of them, on Sunday, how things had been in \'eleven. He dropped the gravy. They\'ve all been very good to you since.' }, bad: { word: -6, say: 'You asked the wrong one, and he laughed, and said that your {dad} had made half of it up to pass the time.' } },
      { key: 'burn', label: 'Burn the notebook', hint: 'And tell them that you have.', ok: { word: 10, signs: 1, say: 'You burnt it in the grate after lunch, one page at a time. Nobody said a word. One of them kissed you on the top of the head.' } } ] },
  ] },
];
export const NAMED = ['You were in the barber\'s, with a towel over your face, and two men by the door were talking about you. They said what you\'d done about the thirty dollars, and what you were likely to do next. They used your name. Nobody said whose child you were. You kept the towel on for a bit.', 'A boy ran into the bakery to say that you were coming. He just said your name. Everybody seemed to know who he meant, and somebody wiped down a chair.', 'A letter came for {dad}, and the postman crossed it out and wrote your name over it. He had spelt it right.'];
export const NOT_YET = 'It has been a hundred days, and they still say "{dad}\'s kid". They say it kindly. A bus conductor said it this morning, and gave you a free ride. It\'ll take longer than you had thought.';
export const OLD_MAN = ['{dad} has moved into the corner by the radiator. He\'s only there for the warm, he says. This week four people have come in to see you, and they all stopped to see him first.', '{dad} told one of your men to go and see somebody. It was a good idea. It was only that you had told him not to.', 'You had to decide something, and the whole room looked at the radiator. {dad} was asleep. They waited for him to wake up.'];
