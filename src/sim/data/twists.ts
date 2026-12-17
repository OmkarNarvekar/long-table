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
  payroll: [{ def: 'warehouse', chance: 0.4, note: 'A man off the loading dock at the plant saw the cars on payday. He has a friend with a warehouse, and nobody watches it, not even the friend.' }],
  bank: [{ def: 'bonds', chance: 0.3, note: 'A clerk at the bank had one drink too many and mentioned that a messenger walks bearer bonds between two brokers every day at noon. Never once been bothered, he says. He says it like it\'s a record.' }],
  armored: [{ def: 'payroll', chance: 0.3, note: 'The guard hasn\'t shut up since the armoured car went missing. Among other things he says a plant on {street} sends its cash round in a station wagon, with a kid at the wheel eating a sandwich.' }],
  jeweller: [
    { def: 'gems', chance: 0.3, note: 'The dealer who took the stones off your hands says, like it\'s nothing, that the cutters\' courier walks the same eleven blocks every Thursday. Same blocks. Same hat.' },
    { def: 'pawn', chance: 0.25, on: 'any', note: 'The fence who priced the stones says a pawnbroker on {street} has a safe with a good deal more in it than his sign lets on. Three balls over the door, he says, and a lot more than that inside.' },
  ],
  loft: [{ def: 'truck', chance: 0.35, note: 'A driver for the fur trade heard about the loft and mentions, friendly, that his own load goes out Tuesday with a kid for a guard. The kid is the owner\'s nephew and cannot stay awake past nine.' }],
  warehouse: [{ def: 'truck', chance: 0.35, note: 'The foreman says the load goes out at five on Tuesdays. The driver carries no gun, only a rosary on the mirror and a great deal of faith.' }],
  cars: [{ def: 'chop', chance: 0.35, note: 'The man who runs the garage under the el will pay double for one particular car. He knows where it sleeps at night, too. He asked about it twice and never once asked about the weather.' }],
  pilfer: [{ def: 'tally', chance: 0.35, note: 'The checker who counted short says a bigger boat is in Friday. The tally clerk, he adds, is a man who can be taught to count differently.' }],
  crowd: [{ def: 'boosters', chance: 0.3, on: 'any', note: 'The girl who lifts purses in the crowd has a sister in a big store on {street}. The floorwalker there trusts everybody, she says, including the wrong people. He wears a carnation.' }],
  collect: [{ def: 'shylock', chance: 0.3, note: 'The man you called on has a neighbour in the same hole. He told him, over the fence, that the family is a better friend than the bank and charges about the same.' }],
  lesson: [{ def: 'collect', chance: 0.4, note: 'A neighbour watched the whole thing from his window with a glass of milk. He has a debt of his own that wants collecting, and he asks, hat in hand, if you\'d call.' }],
  shylock: [{ def: 'collect', chance: 0.35, on: 'any', note: 'A man you lent money to has stopped answering his door. He lives on {street}, and his wife tells everybody he\'s out, though his shoes are on the step.' }],
  cards: [{ def: 'shylock', chance: 0.5, on: 'any', note: 'The men who lost at cards want to borrow to play again. They said so loud, in front of the bartender, like men who\'ve never heard of interest.' }],
  book: [{ def: 'shylock', chance: 0.4, on: 'any', note: 'After the big fight the men who lost need money to cover it by Monday, and they are asking around for somebody who has it and won\'t ask what for.' }],
  race: [{ def: 'book', chance: 0.35, note: 'The whole bar heard about the fifth race, and now everybody wants a dollar down on the next one. The regular bookie has gone to his sister\'s. Funny, that.' }],
  afterhours: [{ def: 'show', chance: 0.3, note: 'The singer at the after-hours place found a note under her door. Her manager wants a big man at the end of the bar when she goes on, preferably one who looks like he reads.' }],
  strike: [{ def: 'sweetheart', chance: 0.35, note: 'The owner who got his men back wants the union tamed for good. A man from the local has turned up at the back of the club with his hat in one hand and a pen in the other.' }],
  union_vote: [{ def: 'sweetheart', chance: 0.35, note: 'The reformers are out, the new officers are friendly, and the owners want a contract signed before the members can read it. Reading, the owners feel, only causes trouble.' }],
  evict: [{ def: 'torch', chance: 0.3, note: 'The landlord whose building you emptied would like it to burn before the insurance lapses. He\'s started saying so to people, which is stupid, and also a job.' }],
  torch: [{ def: 'permit', chance: 0.35, note: 'The owner of the place that burned wants to rebuild bigger. The city has sat on his permit for ten weeks and it isn\'t hatching.' }],
  bustout: [{ def: 'torch', chance: 0.4, note: 'The place that was busted out is an empty shell with a full insurance policy. The owner keeps asking, in the voice of a man asking about the weather, whether something might happen to it.' }],
  rumrun: [{ def: 'hearse', chance: 0.4, note: 'The skipper says the cases are piling up in a shed by the pier. The undertaker on {street} has a hearse, a good name and no questions. Nobody stops a hearse.' }],
  still: [{ def: 'labels', chance: 0.4, note: 'The whisky is made, and it tastes like a shoe. A printer on {street} says a proper label would double what it fetches, and he has a sample in his pocket with a Scotch castle on it.' }],
  permit: [{ def: 'bid', chance: 0.3, note: 'The builder whose permit came through has a contract to bid on. He\'s heard the bidding is crooked, and he wants to be on the right side of the crook.' }],
  bid: [{ def: 'pension', chance: 0.3, note: 'The contractors who won the school want a loan for the next one. They know a pension fund that is short of friends and long on cash.' }],
  inspector: [{ def: 'permit', chance: 0.4, note: 'The inspector you squared mentions a builder who has waited eleven weeks for a permit. He has stopped being polite, and started being loud in restaurants.' }],
  ballots: [{ def: 'rally', chance: 0.4, note: 'The ward boss carried his district. The candidate he backed has a hall to fill on Thursday and about forty people to fill it with, half of them relatives.' }],
  rally: [{ def: 'ballots', chance: 0.4, note: 'The hall was full and loud and smelled of wet coats. The ward boss wonders if the polling places could be filled the same way on the day.' }],
  cigs: [{ def: 'taxstamp', chance: 0.45, note: 'The cigarettes cost half as much down south, but the stamps say the wrong state. A printer on {street} can mend that. He mends a lot of things.' }],
  package: [{ def: 'ferry', chance: 0.3, note: 'The seaman says there is more where that came from, and a man on the other bank who\'ll pay to have it carried over the river. Carried, he said, not shipped. Like a baby.' }],
};
