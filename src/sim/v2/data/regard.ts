// How the few people who can read a job talk about one. The street never hears any of this.
import type { NightKind } from '../types';
export const READ: Record<NightKind, string[]> = {
  in: ['heard that a place was emptied and the watchman never woke, and said, "Somebody good did that."', 'went to look at the door afterwards, and couldn\'t find where it had been touched.'],
  road: ['knows the road, and still can\'t see how a truck that size went missing on it.', 'had a man on that bridge all night, and he saw nothing.'],
  lean: ['noticed that he paid, and that he hadn\'t a mark on him.', 'asked the man himself about it, and he said that he\'d never met anybody so reasonable.'],
  hold: ['drove past at four in the morning and you were all still standing there.', 'had money on it that you\'d be gone by midnight, and lost it, and was pleased.'],
  talk: ['has been trying to get in to see that man for a year.', 'read the paper that you got signed, twice, and laughed out loud.'],
};
export const PASSED = ['heard it from {x}, who doesn\'t praise people.', 'asked {x} who was any good, and {x} said it after looking round to see who was there.'];
export const ASKED_WELL = 'asked for it, and it was done as asked, on the night.';
export const REFUSED = 'was told no, and found out a month later that you\'d been right.';
/** What they call people who have no name. Nobody chose it. */
export const CALLED: Record<NightKind, string[]> = { in: ['the Cat\'s People', 'the Housekeepers', 'Mrs Nobody\'s Boys'], road: ['the Milk Round', 'the Ten Past Two', 'the Carriers'], lean: ['the Good Listeners', 'the Family Doctor', 'the Gentlemen Callers'], hold: ['the Gateposts', 'the Night Shift', 'the Furniture'], talk: ['the Diplomats', 'the Nephews', 'the Man From the Insurance'] };
/** Things that are wrong with a job, if you listen to how it's told. */
export const ROTTEN = ['He told you twice that it was easy, and didn\'t say how he knew.', 'You asked who else had been offered it. He looked at the ceiling.', 'He wants it done on Thursday, and he can\'t tell you why it has to be Thursday.', 'He gave you the address, and it was a different address from the first time.'];
export const SOUND = ['He\'s drawn you a map, and it\'s a good one.', 'He told you what was wrong with it before you\'d asked.', 'He\'ll be in church that night, with his mother, where people can see him.'];
