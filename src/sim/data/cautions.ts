// What a man can do while he plans, to bring the heat down. None of it is free: each one costs money, days, hours, a slice of the
// odds or a slice of the take. Three at most, and they do not add up to nothing: the heat never falls below two fifths.
import type { SkillKey } from '../types';
import type { JobCat } from './jobs';

export interface Caution {
  key: string; label: string; hint: string;
  cats?: JobCat[];                       // only for these kinds of work; any kind when absent
  heat: number;                          // multiplier on the job's heat (0.8 is a fifth less)
  odds?: number;                         // added to the chance it goes right
  pay?: number;                          // multiplier on the take
  bust?: number;                         // taken off the chance a failure ends in arrests
  hurt?: number;                         // multiplier on the chance that somebody is hurt
  cost?: number;                         // dollars, in 1945 money
  days?: number;                         // added to the wait
  hours?: number;                        // of the planner's own time today, on top of the planning
  skill?: { key: SkillKey; min: number };// the man who plans it must have this much of it
  ownsPrecinct?: boolean;                // costs nothing when the precinct is already ours
}

const NOT_FAMILY: JobCat[] = ['heist', 'theft', 'hustle', 'fix', 'muscle', 'paper', 'smuggling', 'politics'];

export const CAUTIONS: Caution[] = [
  { key: 'case', label: 'Case the place first', hint: 'Three days of looking: who locks up, who walks the beat, which door sticks, which dog likes sausage. Fewer surprises, fewer witnesses.',
    cats: ['heist', 'theft', 'muscle', 'smuggling', 'fix'], heat: 0.88, odds: 0.03, days: 3, hours: 1 },
  { key: 'gloves', label: 'No names, nothing bare-handed', hint: 'Nobody uses a name, nobody touches a doorknob, nobody talks in the car. Slower work, and the men grumble about the gloves.',
    cats: NOT_FAMILY.filter((k) => k !== 'hustle'), heat: 0.88, odds: -0.02 },
  { key: 'car', label: 'A car nobody can trace', hint: 'Plates from another county and a title from a dead man. By morning it is in a river or in Ohio.',
    cats: ['heist', 'theft', 'muscle', 'smuggling'], heat: 0.82, bust: 0.06, cost: 40 },
  { key: 'night', label: 'Wait for a quiet night', hint: 'A wet Tuesday, a fight night, the week the precinct has its banquet. Let the street find something else to stare at.',
    cats: ['heist', 'theft', 'hustle', 'fix', 'muscle', 'smuggling'], heat: 0.82, odds: 0.02, days: 4 },
  { key: 'beat', label: 'Have the beat man look elsewhere', hint: 'An envelope for the patrolman, and he will count it in the doorway. Nothing at all if the captain is already yours.',
    cats: ['heist', 'theft', 'hustle', 'fix', 'muscle', 'smuggling'], heat: 0.75, bust: 0.08, cost: 60, ownsPrecinct: true },
  { key: 'alibi', label: 'Alibis, paid for and rehearsed', hint: 'A card game with six witnesses and a priest who lost forty dollars. If it goes wrong, fewer of you go inside.',
    cats: NOT_FAMILY, heat: 0.92, bust: 0.14, cost: 50, hours: 1 },
  { key: 'unarmed', label: 'Nobody carries', hint: 'Shooting is what the papers remember. Fewer people get hurt this way, and nobody can make anybody do anything either.',
    cats: ['heist', 'muscle', 'smuggling'], heat: 0.78, odds: -0.05, hurt: 0.4 },
  { key: 'fence', label: 'Move the goods out of the city', hint: 'A trucker who owes somebody in another state. Nothing turns up on a local fence, and the goods fetch less far from home.',
    cats: ['heist', 'theft', 'smuggling'], heat: 0.75, pay: 0.85, days: 3 },
  { key: 'faces', label: 'Hire faces nobody knows', hint: 'Two men from out of town who will be gone by morning. They don\'t know the street, and the street doesn\'t know them.',
    cats: ['heist', 'theft', 'muscle'], heat: 0.88, bust: 0.05, odds: -0.02, cost: 80 },
  { key: 'decoy', label: 'Leave the police a better story', hint: 'A name to look for, a cellar to search, a rival to question. It takes a head for it, and a rival you don\'t like.',
    cats: NOT_FAMILY, heat: 0.75, odds: -0.03, cost: 40, hours: 1, skill: { key: 'cunning', min: 11 } },
  { key: 'small', label: 'Take it small and slow', hint: 'A little at a time, nobody sweeping the till. It takes patience, and it pays less, and the boys sulk.',
    cats: ['hustle', 'paper', 'theft', 'politics'], heat: 0.7, pay: 0.8, days: 2 },
];

export const CAUTION: Record<string, Caution> = Object.fromEntries(CAUTIONS.map((c) => [c.key, c]));
export const MAX_CAUTIONS = 3;
/** However careful, a job is never less than two fifths as loud as it would have been. */
export const HEAT_FLOOR = 0.4;

export interface Stacked { heat: number; odds: number; pay: number; bust: number; hurt: number; days: number; hours: number }
/** What a handful of precautions come to together. */
export function stack(list: Caution[]): Stacked {
  let heat = 1, pay = 1, hurt = 1, odds = 0, bust = 0, days = 0, hours = 0;
  for (const c of list) { heat *= c.heat; pay *= c.pay ?? 1; hurt *= c.hurt ?? 1; odds += c.odds ?? 0; bust += c.bust ?? 0; days += c.days ?? 0; hours += c.hours ?? 0; }
  return { heat: Math.max(HEAT_FLOOR, heat), odds, pay, bust, hurt, days, hours };
}
