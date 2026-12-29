// What is said in the room by everybody else, and the questions themselves.
import type { Ask, Door } from '../kit';
import type { Mood } from '../../../face';

export const ASKS: Record<Ask, { name: string; tip: string; out?: string; asks: readonly string[]; answers: readonly string[]; escapes: readonly string[] }> = {
  day: { name: 'The day', tip: 'Afterwards nobody can say that it was another day.', out: 'it was another day',
    asks: ['You\'re quite sure that it was the {wd}?', 'And this was {D}? Not the day before, or the day after?', 'What makes you so sure of the day?'],
    answers: ['It was the {wd}. I\'d swear to it. I just have.', '{D}. I put the bins out that morning.', 'It was my sister\'s birthday, and I\'d forgotten it. You don\'t mix up a day like that.'],
    escapes: ['Oh, that. That was the next day. I\'m talking about the day before.', 'Then I\'ve mixed up the days. I still saw what I saw.'] },
  time: { name: 'The time', tip: 'Afterwards nobody can say that the time was a guess.', out: 'the time was a guess',
    asks: ['You\'re sure of the time?', 'You\'d swear to the hour?', 'Could it have been earlier than that? Or later?'],
    answers: ['To the minute.', 'I\'m never wrong about the time. Ask anybody.', 'I told you when it was. It hasn\'t changed.'],
    escapes: ['I said about that time. It could have been two hours either way.', 'Well, I wasn\'t standing there counting. It might have been a lot later.'] },
  who: { name: 'The name', tip: 'Afterwards nobody can say that it was somebody else\'s name.', out: 'it was somebody else\'s name',
    asks: ['There\'s only one {w} in this city, I take it?', 'You sign for yourself? Nobody does it for you?', 'Nobody else goes by your name?'],
    answers: ['There\'s only one of me. My mother said that one was enough.', 'I do everything for myself. I always have.', 'Who else would want it?'],
    escapes: ['That\'ll be my cousin. We\'ve got the same name. It\'s always happening.', 'Somebody else must have put my name to it. They do that.'] },
  mind: { name: 'The memory', tip: 'Afterwards nobody can say that it slipped the memory.', out: 'it slipped the memory',
    asks: ['You\'ve got a good memory, I think?', 'You\'re not somebody who forgets things?', 'And it\'s all quite clear to you, even now?'],
    answers: ['I remember what I had for breakfast on my first day at school.', 'I never forget a thing. My family will tell you.', 'It\'s very good. It\'s a curse, really.'],
    escapes: ['Do you know, I\'d clean forgotten that. Silly, isn\'t it?', 'It was a long time ago. You can\'t expect me to remember everything.'] },
  chat: { name: 'Small talk', tip: 'Says nothing and shuts nothing. It calms people down.',
    asks: ['Did you come far this morning?', 'Would you like some water?', 'It\'s close in here for the time of year.', 'Is that chair all right?'],
    answers: ['Across the river, and I had to stand. I always have to stand.', 'I would, thank you. It\'s warm.', 'It is. I said so to the man at the door.', 'It\'s a chair.'], escapes: [] },
};
export const BOLD: Record<Door, string> = { day: 'the day', time: 'the time', who: 'the name', mind: 'the memory' };

/** The prosecutor, when he calls his witness. The first is for somebody he hasn't met. */
export const CALLS: readonly { mood: Mood; t: string; met?: boolean }[] = [
  { mood: 'sly', t: 'The state calls {w}. This won\'t take long.' },
  { mood: 'haughty', t: 'I\'ve only got one witness today, Your Honour. I only ever need one.' },
  { mood: 'sly', t: '{w} has lost a day\'s pay to come here and tell the truth.' },
  { mood: 'hard', t: '{w}, Your Honour. Honest, hard-working, and very sure.' },
  { mood: 'contempt', t: 'I see that it\'s you again. Good. I like to know how a day will end.', met: true },
  { mood: 'hard', t: 'You\'ve been lucky in this room before. The room has been painted since.', met: true },
];
export const SLAMS = ['ONE MOMENT', 'READ THIS', 'SAY THAT AGAIN'], LAST_SLAM = 'LOOK AT IT';
export const CAUGHT = ['I. Well. The thing is.', 'No, now, wait a minute.', 'That isn\'t. I didn\'t mean it like that.'];
export const MUDDLE = ['A small muddle, Your Honour. It happens to honest people.', 'Perhaps the witness would like to begin again. Slowly.', 'You\'re bullying the witness!'];
export const AGAIN = 'Perhaps the witness would tell us again, for anybody who wasn\'t listening.';
export const SHY = ['I\'d like to be careful how I put that. Can I start again?', 'You\'re going too fast for me. Let me say it all from the beginning.'], BULLY = 'You\'re frightening the witness.';
export const SHRUGS = ['Yes. That\'s right.', 'I don\'t see what that has to do with it.', 'That\'s what I said, isn\'t it?'];
export const JEERS = ['Is there a question in that, or is it a hobby?', 'I could listen to this all day.'], JUDGE_MISS = 'I hope that this is going somewhere.';
export const JUDGE_OUT = 'That\'s enough questions. Show us something, or sit down.', JUDGE_DONE = 'I\'ve heard enough, and so has the jury.', DONE_HERE = 'I think that we\'ve finished here, Your Honour.';
export const LATER = 'It\'s worth knowing, but it doesn\'t touch what was just said. It might tell you why, when the time comes. You put it back.';

/** Where people work, by what they do. Anybody else has a few hours somewhere. */
export const WORKPLACE: Record<string, string> = { baker: 'the bakery', shopkeeper: 'the shop', dockworker: 'the old pier', clerk: 'the ferry office', seamstress: 'the dress factory', teacher: 'the school', reporter: 'the newspaper', editor: 'the newspaper', unionman: 'the union hall', landlord: 'the rent office', politician: 'the ward office', wardheeler: 'the ward office' };
export const FEW_HOURS = ['the laundry', 'the hotel kitchen', 'the picture house', 'the flower market', 'the ice works'];

/** The small advertisements at the foot of the page. */
export const SMALL = ['LOST. One piano, on or near the number 9 line. Sentimental value.', 'WANTED. Quiet lodger for noisy house.', 'FOR SALE. Trombone, or will swap for earplugs.', 'FOUND. Set of teeth, Pier Nine. Owner please describe.', 'PERSONAL. Harold, come home. We\'ve sold the parrot.', 'WEATHER. Some.', 'FOR SALE. Wedding dress, worn once, by mistake.', 'MISSING. Grey cat, answers to Judge. Does not answer to anything else.', 'WANTED. Second-hand parachute. Must be in working order.', 'CORRECTION. The late Mr Hobbs has asked us to say that he isn\'t.', 'TO LET. Room with view of other room.', 'FOR SALE. Ladder, some rungs. Buyer to collect, carefully.', 'LOST. Left glove. Will the owner of the right one please get in touch.', 'THANK YOU to whoever returned the goose.'];
