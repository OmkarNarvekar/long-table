// What a banker can ask, and how each kind of person answers. Nobody says which kind they are. Somebody who's sound is plain everywhere.
// Somebody who's brave hasn't thought about the one thing. Somebody who's stretched is ashamed of two of them. And somebody who isn't
// coming back has a very good answer for everything except for whatever can be seen from where you sit.
import type { Truth } from '../types';
export interface Topic { label: string; tip: string; plain: string[]; blind?: string[]; sore?: string[]; smooth?: string[] }
export const TOPICS: Record<string, Topic> = {
  owe: {
    label: 'Who else do you owe?', tip: 'Everybody owes somebody. It\'s how long they take to say it.',
    plain: ['"The grocer. Eleven dollars. And my sister, but she doesn\'t count it."', '"Nobody now. I had a bad year, and I\'ve paid that off. It took me three."', '"The coal man, until Friday."', '"There\'s a man I owe for a coat. He\'s wearing it. We\'re sharing it until I\'ve finished."'],
    sore: ['"Not very much," {he} said. {He} looked at the door. "Is it you that writes to them?"', '"Well. There\'s the rent. And there\'s last month\'s rent." {He} stopped, because there was another one coming.', '"Do you mean people, or shops?" {he} said.', '{He} counted on {his} fingers, under the desk, where {he} thought that you couldn\'t see. {He} used both hands.'],
    smooth: ['"Nobody," {he} said. "Not a soul. I\'ve never owed anybody anything in my life."', '"I\'m glad that you asked me that," {he} said, and then {he} didn\'t tell you.', '"Not a cent. You can ask anybody." {He} didn\'t say who.'],
  },
  wrong: {
    label: 'What if it goes wrong?', tip: 'Somebody who has thought about it has usually been kept awake by it.',
    plain: ['"Then I\'ll go back to the docks, and you\'ll have it at so much a week. I\'ve worked it out." {He} had. It was on the back of an envelope.', '"My brother-in-law says he\'d take it off me for half. I\'ve asked him. I didn\'t like asking him."', '"I\'ve thought about that every night since August," {he} said.', '"I\'d sell it again. They always want them. I\'d lose about a third."'],
    blind: ['"It won\'t," {he} said. {He} wasn\'t being rude. It hadn\'t come up.', '"Wrong how?" {he} said.', '"My {wife} asked me that," {he} said, and you waited, and that was all of it.', '"People will always want one," {he} said, and {his} eyes were shining.'],
    sore: ['"It can\'t go wrong," {he} said, very quietly. "It really can\'t."', '"I don\'t think about that," {he} said. {He} had been thinking about it when {he} came in.'],
    smooth: ['"In that case, naturally, you\'d be the first to be paid," {he} said. {He} said it the way that people say grace.', '"I\'ve got a guarantee in writing," {he} said. It was in {his} other coat.', '"A person in your position has to ask that," {he} said kindly.'],
  },
  home: {
    label: 'Who\'s at home?', tip: 'How many people eat out of it, and how many of them put something in.',
    plain: ['"My {wife}, and my {wife}\'s mother, and four. The two big ones are working. The mother isn\'t, but she looks as if she is."', '"Just me and the dog. He\'s in favour of it."', '"There are five of us, and three bring something home."', '"My father. He\'s deaf. He thinks that I\'m at the dentist."'],
    sore: ['"There\'s six," {he} said, "and there\'s going to be seven." {He} tried to look pleased.', '"My brother\'s family has come to stay for a bit. That was last winter."', '"There\'s only me working, just now." {He} said "just now" as if it was a very small thing.'],
    smooth: ['"A {wife} and two lovely children," {he} said. {He} had to think which kind they were.', '"Oh, the usual," {he} said, and laughed, and looked at your clock.', '"My {wife} sends you regards," {he} said. You\'ve never met {his} {wife}.'],
  },
  hands: {
    label: 'Say nothing, and look at them', tip: 'What can be seen from your side of the desk. It costs a question, because it takes as long.',
    plain: ['There\'s flour, or something like it, in the lines of {his} hands. It\'s been there for years. {His} shoes have been mended twice, by the same person.', '{He} ironed that collar this morning, and only did the front of it.', '{He} doesn\'t mind being looked at. {He} is reading your notice about spitting.', '{He} has got a burn on one hand, and an old hat, and {he} has put the hat under the chair, so that you won\'t have to look at it.'],
    sore: ['{He} has got a mark on one finger, where there used to be a ring.', '{He} put {his} hands under the desk. They\'d been shaking.', 'The coat is a good one, and it isn\'t {his}. It was made for somebody who ate.'],
    smooth: ['The hands are very clean. They\'re the cleanest hands that have ever come in here to ask for {thing}.', '{He} has got new shoes, and there\'s a train ticket in {his} hatband. It only goes one way.', '{He} looked at you looking, and smiled, and turned over {his} hand. There was nothing on it. There was nothing on it at all.'],
  },
  last: {
    label: 'What did you do before?', tip: 'Where they were, and for how long, and who\'d say so.',
    plain: ['"Nineteen years at the same place," {he} said. "They gave me a clock. It doesn\'t go."', '"I drove for a dairy. You can ask them. They\'ll say that I was late once."', '"This," {he} said. "For somebody else."', '"I was on the boats, and then I was in the war, and then I wasn\'t any use for a year. I\'m all right now."'],
    blind: ['"All kinds of things," {he} said. "I get ideas."', '"I was in feathers for a while. Then I was in soap. They were both very nearly right."', '"This and that. But this is the one," {he} said.'],
    smooth: ['"I was in business in Cleveland," {he} said. You asked what kind. "Oh, Cleveland," {he} said.', '"The same as this," {he} said, "only larger." {He} couldn\'t think of the name of it.', '"I\'ve got a letter from my last bank," {he} said. It\'s a very good letter. There\'s a word in it that you\'d never use, and that {he} has used twice.'],
  },
};
/** Which face each kind of person shows for each thing. */
export const SHOWS: Record<Truth, Partial<Record<string, 'blind' | 'sore' | 'smooth'>>> = {
  sound: {}, brave: { wrong: 'blind', last: 'blind' }, thin: { owe: 'sore', home: 'sore', hands: 'sore', wrong: 'sore' }, bent: { owe: 'smooth', wrong: 'smooth', hands: 'smooth', last: 'smooth', home: 'smooth' },
};
