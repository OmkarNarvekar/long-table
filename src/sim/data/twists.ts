// The premises a kind of work turns up as, and the loose ends it leaves. (See Twist and Lead in jobs.ts.)
import type { Lead, Twist } from './jobs';
import { TWISTS_A } from './twistsA';
import { TWISTS_B } from './twistsB';
import { TWISTS_C } from './twistsC';
import { TWISTS_D } from './twistsD';
import { TWISTS_E } from './twistsE';
import { TWISTS_F } from './twistsF';

/** Every premise there is, kind by kind: the files are written by what they cover, and a kind may have premises in several. */
export const TWISTS: Record<string, Twist[]> = {};
for (const part of [TWISTS_A, TWISTS_B, TWISTS_C, TWISTS_D, TWISTS_E, TWISTS_F]) for (const [kind, list] of Object.entries(part)) (TWISTS[kind] ??= []).push(...list);

/** What a finished job can leave behind: a chance of another job on the board, with a line that says where it came from.
 *  (A lead is for the player's own work. `on: 'any'` leaves it however the job went; otherwise only a job that came off.) */
export const LEADS: Record<string, Lead[]> = {
  payroll: [{ def: 'warehouse', chance: 0.4, note: 'A man who works the loading dock at the plant noticed the cars on payday, and he has a friend with a warehouse that nobody watches.' }],
  bank: [{ def: 'bonds', chance: 0.3, note: 'A clerk at the bank mentioned, over a drink he should not have had, that a messenger walks bearer bonds between two brokers at noon and has never once been troubled.' }],
  armored: [{ def: 'payroll', chance: 0.3, note: 'A guard who has been talking since the armoured car went missing says a plant on {street} sends its own cash round in a station wagon, with a boy at the wheel.' }],
  jeweller: [
    { def: 'gems', chance: 0.3, note: 'The dealer who took the stones off your hands mentioned, as if it were nothing, that the cutters\' courier walks the same eleven blocks every Thursday.' },
    { def: 'pawn', chance: 0.25, on: 'any', note: 'The fence who priced the stones says there is a pawnbroker on {street} whose safe holds a good deal more than his sign admits.' },
  ],
  loft: [{ def: 'truck', chance: 0.35, note: 'A man who drives for the fur trade heard about the loft, and mentions that his own load goes out on Tuesday with a boy for a guard.' }],
  warehouse: [{ def: 'truck', chance: 0.35, note: 'The foreman at the warehouse says the load goes out at five on Tuesdays, and the driver carries no gun and a great deal of faith in the Lord.' }],
  cars: [{ def: 'chop', chance: 0.35, note: 'The man who runs the garage under the el says he will pay twice the going rate for one particular car, and has a very good idea where it is parked at night.' }],
  pilfer: [{ def: 'tally', chance: 0.35, note: 'The checker who counted short says there is a larger boat in on Friday, and that the tally clerk is a man who can be taught to count.' }],
  crowd: [{ def: 'boosters', chance: 0.3, on: 'any', note: 'The girl who lifts purses in the crowd says her sister works in a big store on {street}, and the floorwalker there is a very trusting man.' }],
  collect: [{ def: 'shylock', chance: 0.3, note: 'The man you called on has a neighbour in the same trouble, and he has told him that the family is a better friend than the bank.' }],
  lesson: [{ def: 'collect', chance: 0.4, note: 'A neighbour watched the whole thing from his window, and he has a debt of his own to collect. He asks, very politely, whether you would call.' }],
  shylock: [{ def: 'collect', chance: 0.35, on: 'any', note: 'A man you lent money to has stopped answering the door, and he lives on {street} with a wife who has been telling everybody he is out.' }],
  cards: [{ def: 'shylock', chance: 0.5, on: 'any', note: 'The men who lost at the card game want to borrow to play again, and have said so in front of witnesses.' }],
  book: [{ def: 'shylock', chance: 0.4, on: 'any', note: 'After the big fight the men who lost want money to cover it, and they are looking for somebody who has it and does not ask what for.' }],
  race: [{ def: 'book', chance: 0.35, note: 'The whole bar heard about the fifth race, and everybody wants to lay a dollar on the next, and the regular book is nowhere to be found.' }],
  afterhours: [{ def: 'show', chance: 0.3, note: 'The singer at the after-hours place has had a note under her door, and her manager wants somebody at the end of the bar when she goes on.' }],
  strike: [{ def: 'sweetheart', chance: 0.35, note: 'The owner who got his men back wants the union tamed for good, and a man from the local has come to the back of the club with a pen in his hand.' }],
  union_vote: [{ def: 'sweetheart', chance: 0.35, note: 'The reformers are out and the new officers are friends, and the owners would like a contract signed before the members have had time to read it.' }],
  evict: [{ def: 'torch', chance: 0.3, note: 'The landlord whose building you emptied would very much like it to burn before the insurance lapses, and has begun to say so to people.' }],
  torch: [{ def: 'permit', chance: 0.35, note: 'The owner of the place that burned wants to rebuild bigger, and the city has not been quick about the permit.' }],
  bustout: [{ def: 'torch', chance: 0.4, note: 'The place that was bust out is an empty shell with a full insurance policy, and the owner has asked whether something might happen to it.' }],
  rumrun: [{ def: 'hearse', chance: 0.4, note: 'The skipper says the cases are piling up in a shed by the pier, and the undertaker on {street} has a hearse, a good name and no questions.' }],
  still: [{ def: 'labels', chance: 0.4, note: 'The whisky is made. A printer on {street} says that a proper label would double what it fetches, and he has a sample in his pocket.' }],
  permit: [{ def: 'bid', chance: 0.3, note: 'The builder whose permit came through has a contract to bid on, and has heard that the bidding is not quite honest.' }],
  bid: [{ def: 'pension', chance: 0.3, note: 'The contractors who won the school would like a loan for the next one, and they know a pension fund that is looking for friends.' }],
  inspector: [{ def: 'permit', chance: 0.4, note: 'The inspector you squared mentions a builder who has waited eleven weeks for a permit and has stopped being polite about it.' }],
  ballots: [{ def: 'rally', chance: 0.4, note: 'The ward boss won his district, and the candidate he backed has a hall to fill on Thursday and not enough people to fill it.' }],
  rally: [{ def: 'ballots', chance: 0.4, note: 'The hall was full and loud, and the ward boss wonders whether the polling places could be filled the same way on the day.' }],
  cigs: [{ def: 'taxstamp', chance: 0.45, note: 'The cigarettes cost half as much down south, but the stamps on the packs say the wrong state, and a printer on {street} can mend that.' }],
  package: [{ def: 'ferry', chance: 0.3, note: 'The seaman says there is more where that came from, and a man on the other bank who will pay to have it carried across the river.' }],
};
