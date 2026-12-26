// What a war is made of, in v2: the kinds of thing you can go for, the one job each crew is given, what can be learnt about a
// man, what he does when he is caught carrying an envelope, and the terms of a peace. The board reads these tables.
import type { TaskKey } from '../types';

export type CatKey = 'leaders' | 'crews' | 'men' | 'places' | 'upstairs' | 'gangs';
export const CATS: Record<CatKey, { label: string; hint: string }> = {
  leaders: { label: 'The men at the top', hint: 'Taking one shakes the whole outfit. They are the best guarded, and the most missed.' },
  crews: { label: 'Crews, and where they drink', hint: 'Hit a crew at its own place and it scatters until it finds another.' },
  men: { label: 'Single men', hint: 'A driver, an earner, a killer. One man at a time.' },
  places: { label: 'Places', hint: 'Whatever pays for the war. Rob it, burn it, or take it.' },
  upstairs: { label: 'The Upstairs', hint: 'Bail, lawyers and money stop when these men stop.' },
  gangs: { label: 'Gangs that answer to them', hint: 'Each has its own reasons. Some can be bought, some frightened, and some are only waiting to be asked.' },
};
export const TASKS: Record<TaskKey, { label: string; hint: string; done: string }> = {
  hit: { label: 'Hit', hint: 'Out at night after their men. It hurts them, and your crew is out in the open.', done: 'went out looking for them' },
  hold: { label: 'Hold a street', hint: 'On the corners of one neighbourhood. It moves the line there your way.', done: 'stood on the corners' },
  guard: { label: 'Guard', hint: 'Round one man, or on one door. Whatever they guard is much harder to reach.', done: 'sat outside with the engine running' },
  hunt: { label: 'Watch them', hint: 'Finds out who sleeps where and who drinks with whom. Turns their cards over.', done: 'asked a lot of questions' },
  earn: { label: 'Keep earning', hint: 'Wars are paid for weekly. These men stay at work.', done: 'kept the money coming' },
};
export const TASK_KEYS = Object.keys(TASKS) as TaskKey[];
/** The third card turned over: something he does that can be waited for. */
export const HABITS = ['sees his mother on Sundays, and brings her a fish', 'gets his shoes done on Thursdays, facing the wall', 'has a girl over a flower shop, and takes the back stairs', 'plays bocce for money on Saturday mornings, and argues', 'goes to six o\'clock mass and sits behind the pillar', 'can\'t pass the bakery on the corner without going in', 'walks the dog himself, late, because he likes the quiet', 'has a tooth being fixed, every other Tuesday', 'plays cards in the same chair every Friday'];
export const WHY_OPEN = ['His driver has been arrested over a dog licence', 'His child has a birthday, and he will not miss it', 'He has quarrelled with the men who guard him', 'He is burying an aunt', 'He has been seen going home at night, twice', 'He is moving his things to another house'];
export const RUN_END = {
  fled: ['{n} saw them early, and ran. The satchel got home, with {n} some way behind it.', '{n} went through a laundry, a kitchen and somebody\'s bedroom. The envelope was late, and creased.'],
  fought: ['{n} hit the first one with the satchel. It had eleven rolls of quarters in it.', '{n} would not let go of the handle. They had to stop because people were looking.'],
  gave: ['{n} held the satchel out before anybody asked for it.', '{n} said "Take it," and sat down on the kerb and had a good cry.'],
  taken: ['They took {n} as well as the satchel. By morning they knew every name on the list.', '{n} was gone for two nights. He came home without a mark on him, and that worried everybody.'],
};
export const NERVES = ['has gone home to see his daughter, and nobody can stop him', 'hasn\'t slept since Sunday, and laughs at the wrong things', 'has been crying in the pantry, and says that it was onions', 'walked out for cigarettes on Monday. It is Wednesday'];
export const STAKE_WHY: [string, string][] = [['wants their streets', 'has a payroll'], ['lost a friend to them', 'is losing money every night'], ['has never looked so important', 'says it will all end in court'], ['has not been bored since it began', 'has a daughter getting married']];
export interface Term { key: string; label: string; hint: string; harsh: number }
export const TERMS: Term[] = [
  { key: 'streets', label: 'Two of their places', hint: 'The usual price.', harsh: 2 }, { key: 'money', label: 'Money', hint: 'A quarter of what they have.', harsh: 1 },
  { key: 'man', label: 'One of their men, handed over', hint: 'Whoever killed the most of yours.', harsh: 4 }, { key: 'sorry', label: 'An apology, out loud', hint: 'Their boss says it in front of people.', harsh: 2 },
  { key: 'gang', label: 'One of the gangs that pay them', hint: 'It pays you now.', harsh: 2 }, { key: 'nothing', label: 'Nothing. Everybody goes home', hint: 'They will wonder about it for years.', harsh: -2 },
];
export const AIMS = { street: 'A neighbourhood', man: 'One man', debt: 'Money that is owed', end: 'The end of them' } as const;
