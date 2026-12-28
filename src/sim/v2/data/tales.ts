// Stories. What's said about somebody is made of these: each is a thing that was done, somebody who was there, and how far it has got.
// Five sorts of people hear them, and like different things. {o} is whoever did it, {w} is what it was about, {p} is who saw.
import type { TaleKey } from '../types';

export type Audience = 'street' | 'trade' | 'crews' | 'bosses' | 'police';
export const AUDIENCES: Record<Audience, { label: string; tip: string }> = {
  street: { label: 'Your neighbours', tip: 'Shopkeepers, mothers and priests. They like a man who keeps his word and leaves them alone. They decide a lot of small questions.' },
  trade: { label: 'People who buy and hire', tip: 'Buyers, fixers and thieves. They like work that was clean and that nobody heard about.' },
  crews: { label: 'Other crews', tip: 'They like nerve. They laugh at anything that went wrong, and they remember it.' },
  bosses: { label: 'The big men', tip: 'They like a word that was kept when it cost something. They don\'t like noise. They decide who gets a chair.' },
  police: { label: 'The police', tip: 'Every story that they hear helps them. For them, the less that\'s said about you the better.' },
};
export interface TaleKind { say: string[]; big: string[]; does: Record<Audience, number>; /** Would he rather that it got about? */ glad: boolean }
export const TALES: Record<TaleKey, TaleKind> = {
  took: { say: ['{o} did {w}, and were home before the milk', 'it was {o} who did {w}'], big: ['{o} did {w} with two men and a borrowed hat', '{o} did {w}, and waved to the guard'], does: { street: 3, trade: 5, crews: 7, bosses: 2, police: -6 }, glad: true },
  own: { say: ['{o} robbed their own neighbours. It was {w}', 'it was {o} who did {w}, on their own street'], big: ['{o} did {w}, and there was a baby asleep in the next room'], does: { street: -11, trade: -2, crews: -3, bosses: -4, police: -3 }, glad: false },
  coming: { say: ['{o} did {w}, and nobody was sorry for him', 'somebody had it coming, and {o} brought it'], big: ['{o} did {w}, and gave the money to a widow'], does: { street: 9, trade: 1, crews: 4, bosses: 3, police: -2 }, glad: true },
  crooks: { say: ['{o} robbed another crew. It was {w}', '{o} did {w}, under the noses of the people whose it was'], big: ['{o} did {w}, while the other lot were asleep upstairs'], does: { street: 2, trade: 3, crews: 9, bosses: -3, police: -3 }, glad: true },
  vanished: { say: ['somebody did {w}, and nobody knows who', '{w} was done so quietly that they thought that it was the wind'], big: ['whoever did {w} came through a wall'], does: { street: 0, trade: 9, crews: 5, bosses: 6, police: -1 }, glad: true },
  kept: { say: ['{o} kept their word about {w}', '{o} did just what they\'d said, about {w}'], big: ['{o} kept their word about {w}, with a fever'], does: { street: 6, trade: 5, crews: 2, bosses: 8, police: 0 }, glad: true },
  broke: { say: ['{o} broke {w}', '{o} went back on {w}, and smiled'], big: ['{o} broke {w}, and it was made in a church'], does: { street: -7, trade: -7, crews: -3, bosses: -11, police: 0 }, glad: false },
  peace: { say: ['{o} got two people to sit down who\'d sworn that they never would. It was {w}', '{o} settled {w}'], big: ['{o} settled {w} in one night, and washed the plates'], does: { street: 6, trade: 3, crews: 3, bosses: 11, police: 3 }, glad: true },
  spoiled: { say: ['{o} lent somebody a room, and it wasn\'t safe. It was {w}', 'it went wrong in {o}\'s hands: {w}'], big: ['{o} let {w} go wrong, and hid in the kitchen'], does: { street: -2, trade: -6, crews: -4, bosses: -13, police: -2 }, glad: false },
  mercy: { say: ['{o} let a man go who couldn\'t pay', '{o} could have done something about {w}, and didn\'t'], big: ['{o} let a man off, and gave him the tram fare'], does: { street: 7, trade: 1, crews: -3, bosses: 2, police: 1 }, glad: true },
  leaned: { say: ['{o} frightened {w}', '{o} sat in somebody\'s kitchen and ate an apple. It was {w}'], big: ['{o} hung {w} out of a window by the feet'], does: { street: -6, trade: -1, crews: 5, bosses: 0, police: -4 }, glad: false },
  lost: { say: ['{o} made a mess of {w}', '{o} tried {w}, and had to run for a tram'], big: ['{o} tried {w}, and had to be let out by the caretaker'], does: { street: 0, trade: -6, crews: -8, bosses: -5, police: -3 }, glad: false },
  hired: { say: ['{o} were sent for, about {w}, and it was done', 'if you want {w} done, you ask {o}'], big: ['{o} did {w}, and wouldn\'t take the tip'], does: { street: 1, trade: 9, crews: 4, bosses: 7, police: -2 }, glad: true },
  back: { say: ['{o} lost {w}, and came back for it', 'everybody had buried {o}, over {w}, and then the door opened'], big: ['{o} came back for {w} after twenty years at sea, with a parrot'], does: { street: 7, trade: 4, crews: 12, bosses: 6, police: -4 }, glad: true },
};
export const SPREAD = ['{p} told it in the barber\'s', '{p} told her sister', '{p} told it at a christening', '{p} told it to a man who drives a bread van', '{p} told it twice, and the second time was better'];
export const PINNED = ['You told it in three places, with a different name in it. By the Sunday it was {b} who\'d done it, and they\'d been seen.', 'You said how surprised you were at {b}. People are always glad to be told something about {b}.'];
export const UNPINNED = ['Nobody believed that it was {b}. They wanted to know why you\'d said so.'];
export const DENIED = ['You said that you\'d been at your aunt\'s. Your aunt said so too, before anybody had asked her.', 'You laughed. It was a good laugh, and people have stopped telling it.'];
export const UNDENIED = ['You said that it wasn\'t you. That\'s how the people on the next street came to hear of it.'];
export const TOLD = ['You told it well, and left out the part with the drain.', 'You told it once, in the right bar, to a man who can\'t keep anything to himself.'];
