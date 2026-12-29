// The people who sit in the chair. A person has the same nature every time he is called, because it comes from what he is like.
import { Nature, Table, type Door } from '../kit';

class Proud extends Nature { frightens(q: Door) { return q === 'who' ? 2 : q === 'day' ? 1 : 0; } }
class Nervous extends Nature { spare(doors: number) { return Math.max(0, doors - 1); } }
class Careful extends Nature { frightens(_q: Door, pointed: boolean) { return pointed ? 2 : 1; } }
class Cheerful extends Nature { slips() { return 0; } }

export const NATURES = new Table<Nature>([
  new Proud('proud', { name: 'Proud', nerve: 4, calm: 'haughty', lying: 'hard', traits: ['proud', 'arbitrary', 'ambitious', 'handsome', 'collegeman', 'climber'],
    tip: 'Likes to be admired. Questions about the memory or the time don\'t trouble this one at all. A question about the name counts double.',
    falls: [{ mood: 'hard', t: 'Do you know who I am?' }, { mood: 'uneasy', t: 'I\'ve had my picture in the paper. Twice.' }, { mood: 'afraid', t: 'I only wanted people to listen to me.' }, { mood: 'grief', told: '{He} looked down at {his} good shoes. {He} had bought them for today.' }] }),
  new Nervous('nervous', { name: 'Nervous', nerve: 3, calm: 'uneasy', lying: 'afraid', traits: ['coward', 'paranoid', 'addict', 'shy', 'sickly'],
    tip: 'Frightened before you start, and takes fright quickly. But shutting one way out is enough.',
    falls: [{ mood: 'afraid', t: 'Is it hot in here? It\'s very hot in here.' }, { mood: 'afraid', t: 'I told them that I couldn\'t do this. I said so on the stairs.' }, { mood: 'grief', told: '{He} asked if {he} could sit down. {He} was already sitting down.' }] }),
  new Careful('careful', { name: 'Careful', nerve: 4, calm: 'calm', lying: 'wary', traits: ['patient', 'sharp', 'diligent', 'just', 'bookman', 'humble'],
    tip: 'Listens to where you\'re going. Two pointed questions in a row count double, so talk about something else in between.',
    falls: [{ mood: 'wary', t: 'I\'d like to look at my notes.' }, { mood: 'uneasy', told: '{He} turned over a page, and then another. All of them were blank.' }, { mood: 'afraid', t: 'I had it all in the right order. I practised it.' }, { mood: 'grief', t: 'I practised it all week.' }] }),
  new Cheerful('cheerful', { name: 'Cheerful', nerve: 5, calm: 'warm', lying: 'uneasy', traits: ['smooth', 'generous', 'trusting', 'drinker', 'spendthrift', 'goodhost'],
    tip: 'The jury likes this one. Hard to frighten, but if you leave a way out, the laugh is on you.',
    falls: [{ mood: 'warm', t: 'Ha! Well, now. That\'s a good one.' }, { mood: 'uneasy', t: 'Ha.' }, { mood: 'afraid', told: '{He} looked round for somebody who was laughing. There wasn\'t anybody.' }, { mood: 'grief', t: 'I\'m usually such good company.' }] }),
  new Nature('fair', { name: 'Fair', nerve: 4, calm: 'respect', lying: 'respect', traits: ['honest'],
    tip: 'Will answer whatever is asked, and has no reason to lie. It may be that nobody has asked the right thing.', falls: [{ mood: 'grief', t: 'I\'m sorry. I should have said so before.' }] }),
  new Careful('counsel', { name: 'On the other side of the rail', nerve: 4, calm: 'haughty', lying: 'hard', traits: [],
    tip: 'Has asked ten thousand questions, and knows where each of them goes. Two pointed ones in a row count double.',
    falls: [{ mood: 'angry', t: 'You kept it. All these years, and you kept it.' }, { mood: 'hate', t: 'Do you know how many of them were guilty? All of them! I only ever helped.' }, { mood: 'afraid', told: '{He} looked round at the jury, the way that you\'d seen {him} do a hundred times. This time nobody looked back.' }, { mood: 'grief', t: 'I was very good at it, you know.' }] }),
]);
/** Those that anybody can have. The last two are for somebody who isn't lying, and for the prosecutor. */
export const COMMON = NATURES.all.slice(0, 4);
