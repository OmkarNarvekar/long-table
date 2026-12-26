// The work: every kind of job a crew can pull, and the things that go wrong in the middle of them.
// A job is shaped by where it happens, who the crew are, and who is leading it. A man raised on the docks and a man
// with a law degree get different offers, different odds and different stories.
import type { RacketKind, SkillKey, VenueKind } from '../types';
import { TWISTS, LEADS } from './twists';
import { MORE_JOBS, MORE_BEATS } from './jobs2';

export type JobCat = 'heist' | 'theft' | 'hustle' | 'fix' | 'muscle' | 'paper' | 'smuggling' | 'politics' | 'family';
/** What a man brings to a crew: the nine trades (data/trades.ts, trades.ts). */
export type Role = 'wheelman' | 'muscle' | 'gun' | 'talker' | 'mechanic' | 'books' | 'inside' | 'fixer' | 'eyes';

export const ROLE_LABEL: Record<Role, string> = {
  wheelman: 'driver', muscle: 'muscle', gun: 'gunman', talker: 'talker', mechanic: 'locks man', books: 'bookkeeper',
  inside: 'insider', fixer: 'fixer', eyes: 'lookout',
};
export const ROLE_DESC: Record<Role, string> = {
  wheelman: 'Drives like the car owes him money.', muscle: 'Big, and nobody has ever had to ask him twice.', gun: 'Steady with a pistol, and has used it. Do not ask where.',
  talker: 'Can talk a man into or out of anything, his wallet included.', mechanic: 'Locks, alarms, safes, a deck of cards. Nobody asks where he learned.', books: 'Numbers, paper, and where the money went afterwards.',
  inside: 'Knows a clerk, a checker, a cousin at the plant. Everybody has a cousin at the plant.', fixer: 'Knows who takes envelopes, and what each one costs.', eyes: 'Notices everything. Nobody ever remembers his face.',
};

export const CAT_LABEL: Record<JobCat, string> = {
  heist: 'a big score', theft: 'theft', hustle: 'a hustle', fix: 'a fix', muscle: 'muscle', paper: 'paper', smuggling: 'smuggling', politics: 'politics', family: 'family work',
};

export interface JobApproach {
  key: string; label: string; hint: string; skill: SkillKey;
  odds?: number; pay?: number; heat?: number; cost?: number; roles?: Role[];
  need?: 'tip' | 'debt' | 'cover'; from?: number; menace?: number; honour?: number; trait?: string; months?: number;
  /** A way in that only one premise of the kind has (the key of a Twist). Put there from the twist, never written by hand. */
  twist?: string;
}

export interface PlaceRule {
  venues?: VenueKind[]; docks?: boolean; night?: boolean; wealthMin?: number; wealthMax?: number; hoods?: string[];
  heritage?: string[]; racket?: RacketKind; seat?: 'union'; months?: number[]; electionYear?: boolean;
}

/** One premise a kind of job turns up as: the payroll of an ice yard in a hard winter, the payroll of a shipyard on the pier.
 *  The same kind of work with a different story, a different place, and sometimes a different way in. */
export interface Twist {
  key: string;
  /** What the job is, in a sentence or two. Fills {street} {place} {hood} {owner} {giver} {victim}. */
  blurb: string;
  /** A title for this premise, when the plain one does not fit it. */
  label?: string;
  from?: number; to?: number;
  /** The months of the year it can come up in, 0 (January) to 11. */
  months?: number[];
  wealthMin?: number; wealthMax?: number; docks?: boolean; night?: boolean;
  /** The places it is set in. The job is put in one of them, and the neighbourhood must have one. */
  venues?: VenueKind[];
  /** How often it comes up beside the others of its kind. 1 when it is not said. */
  wt?: number;
  /** What it does to the odds (added), the pay (multiplied) and the heat (added); and a line for the plan screen. */
  odds?: number; pay?: number; heat?: number; note?: string;
  /** A way in that only this premise has. */
  approach?: JobApproach;
  /** Complications that only this premise raises, besides the kind's own. */
  beats?: string[];
  /** Ways in that go with no one kind of work, open on this job (their `twist` keys). */
  ways?: string[];
  /** What came of it afterwards, told last when it went well. */
  after?: string;
  /** More lines for how it ends, mixed in with the kind's own. */
  win?: string[]; mess?: string[]; fail?: string[];
}

/** How a kind of job ends, in its own words. `win` is by the way in that was taken ('*' for any); {where} {crew} {leader} {owner} {street} are filled. */
export interface Tale { win: Record<string, string[]>; mess: string[]; fail: string[] }

/** A loose end a finished job can leave: another job, on the board, with a line that says where it came from. */
export interface Lead { def: string; chance: number; on?: 'clean' | 'any'; note: string }

export interface JobDef {
  key: string; label: string; cat: JobCat;
  from: number; to: number;
  crew: [number, number];
  roles: Role[];
  lead: Partial<Record<SkillKey, number>>;
  fits: Record<string, number>;
  pay: [number, number];
  heat: number; danger: number; base: number; respect: number;
  place: PlaceRule;
  federal?: number;
  rank?: 'soldier' | 'capo';
  months?: number;
  victim?: 'civilian' | 'shop' | 'rival' | 'boxer' | 'enemy' | 'enemy_venue' | 'witness';
  /** Work that only exists while the outfit is at war, or under a crackdown. */
  war?: 'war' | 'crackdown';
  goods?: boolean;
  narcotics?: boolean;
  blurb: string;
  approaches: JobApproach[];
  beats: string[];
  /** The premises it turns up as (put here from data/twists.ts). */
  twists?: Twist[];
  /** The loose ends it can leave. */
  leads?: Lead[];
  /** What it is called once it has happened ('the payroll'), and the clipping if it made the papers ('Payroll taken in {hood}'). */
  noun?: string; head?: string;
  /** How long it takes, when it is not a month's work: an errand ('quick') or a week's. */
  pace?: 'quick' | 'week';
  /** What is being moved, when it is one thing. */
  cargo?: string;
}

const J = (d: JobDef) => d;

export const JOBS: JobDef[] = [
  // ---------------------------------------------------------------- the big scores
  J({ key: 'payroll', label: 'Take the payroll', cat: 'heist', from: 1920, to: 1975, crew: [2, 4], roles: ['wheelman', 'gun', 'eyes'], lead: { nerve: 0.6, cunning: 0.4 },
    fits: { veteran: 0.12, raisedinside: 0.1, hardened: 0.1, hotblooded: 0.05, orphan: 0.05, collegeman: -0.06 }, pay: [4000, 18000], heat: 16, danger: 0.3, base: 0.5, respect: 6,
    place: { venues: ['warehouse', 'yard', 'garage'], wealthMax: 3 },
    blurb: 'A plant on {street} pays in cash every other Friday, and the cash walks four blocks from the bank in a canvas bag with one old guard and his bad knee.',
    approaches: [
      { key: 'sidewalk', label: 'On the sidewalk, between the bank and the gate', hint: 'Fast and loud. Guns out, bags in the car, nobody stops to count.', skill: 'nerve', roles: ['gun'] },
      { key: 'office', label: 'In the paymaster\'s office, while they count it', hint: 'Somebody has to know which door. Quiet, if the paymaster keeps his head.', skill: 'cunning', odds: 0.06, heat: -4, need: 'tip' },
      { key: 'box', label: 'Box the car in on the way', hint: 'Two cars and a driver with ice water in him. The guards never get out.', skill: 'nerve', odds: 0.04, heat: 4, roles: ['wheelman'] },
    ], beats: ['guards', 'hero', 'getaway', 'split'] }),
  J({ key: 'bank', label: 'Rob a bank', cat: 'heist', from: 1920, to: 2019, crew: [2, 4], roles: ['gun', 'wheelman', 'mechanic'], lead: { nerve: 0.5, cunning: 0.5 },
    fits: { veteran: 0.1, raisedinside: 0.08, patient: 0.06, sharp: 0.06, didtime: 0.05 }, pay: [6000, 35000], heat: 24, danger: 0.35, base: 0.42, respect: 8,
    place: { wealthMin: 3 }, federal: 1934,
    blurb: 'The savings bank on {street} looks like a funeral parlour and holds twice what you\'d guess in the vault on Mondays.',
    approaches: [
      { key: 'noon', label: 'At noon, with masks', hint: 'Ninety seconds inside. Everything depends on some clerk deciding he is not a hero.', skill: 'nerve', roles: ['gun'] },
      { key: 'wall', label: 'Through the wall over a long weekend', hint: 'A rented shop next door, three days of digging, a safe to open. Nobody to point at you.', skill: 'cunning', odds: 0.06, heat: -8, roles: ['mechanic'], months: 2 },
      { key: 'manager', label: 'The manager opens it, because you have his wife', hint: 'It works nearly every time. And the street will have a word for the man who does it.', skill: 'nerve', odds: 0.14, menace: 8, honour: -12, trait: 'cruel' },
    ], beats: ['alarm', 'guards', 'hero', 'getaway', 'split'] }),
  J({ key: 'armored', label: 'Take an armoured car', cat: 'heist', from: 1930, to: 2019, crew: [3, 5], roles: ['gun', 'wheelman', 'inside'], lead: { nerve: 0.5, cunning: 0.5 },
    fits: { veteran: 0.12, hardened: 0.08, patient: 0.06, sharp: 0.06 }, pay: [20000, 110000], heat: 32, danger: 0.45, base: 0.34, respect: 12, rank: 'soldier',
    place: { venues: ['warehouse', 'garage', 'yard'] }, federal: 1934,
    blurb: 'The armoured car that collects from the track and the department stores ends its week at a depot on {street}, and the whole week is in the back.',
    approaches: [
      { key: 'depot', label: 'At the depot, with a guard on our side', hint: 'A guard with a bookie leaves a door on the latch.', skill: 'cunning', odds: 0.15, need: 'tip' },
      { key: 'road', label: 'On the road, a truck across it', hint: 'Shotguns and a stolen dump truck. Loud, quick, and the neighbours will say they heard thunder.', skill: 'nerve', roles: ['wheelman'], heat: 6 },
    ], beats: ['guards', 'split', 'getaway', 'heat_after'] }),
  J({ key: 'jeweller', label: 'Knock over a jeweller', cat: 'heist', from: 1920, to: 2019, crew: [1, 2], roles: ['talker', 'eyes'], lead: { nerve: 0.4, presence: 0.6 },
    fits: { handsome: 0.08, sharp: 0.05, hotblooded: 0.03 }, pay: [2500, 12000], heat: 12, danger: 0.2, base: 0.55, respect: 5, goods: true,
    place: { wealthMin: 3 },
    blurb: 'A jeweller on {street} keeps the good stones in a tray under the counter, and closes up alone on Thursdays, humming.',
    approaches: [
      { key: 'smash', label: 'Smash the window and run', hint: 'Whatever is in the window. Crude, and the whole block hears it.', skill: 'nerve', heat: 5, pay: 0.6 },
      { key: 'closing', label: 'Through the door at closing time', hint: 'A gun on the counter, the blinds down, and a man in an apron asking you to please not shout.', skill: 'presence' },
      { key: 'appraisal', label: 'As buyers, for the good stones', hint: 'A good suit and a story about a wedding. The tray comes out all by itself.', skill: 'presence', roles: ['talker'], odds: 0.05, pay: 1.25, trait: 'handsome' },
    ], beats: ['hero', 'alarm', 'seen', 'fence_low'] }),
  J({ key: 'loft', label: 'Clean out a fur loft', cat: 'heist', from: 1920, to: 1995, crew: [2, 3], roles: ['mechanic', 'wheelman'], lead: { cunning: 0.7, discretion: 0.3 },
    fits: { patient: 0.08, sharp: 0.06, didtime: 0.06, plain: 0.04 }, pay: [2000, 9000], heat: 6, danger: 0.08, base: 0.58, respect: 4, goods: true,
    place: { venues: ['warehouse'], wealthMin: 2, wealthMax: 4 },
    blurb: 'The furrier on the fourth floor of a loft on {street} has the winter stock in, minks and Persian lamb, and half the wives in the borough are waiting on it.',
    approaches: [
      { key: 'roof', label: 'Over the roof and in through the skylight', hint: 'Rope, gloves, and a roof that is colder than you were told.', skill: 'nerve' },
      { key: 'watchman', label: 'The night watchman takes an envelope and a nap', hint: '$200, and he sleeps through it like a baby.', skill: 'cunning', odds: 0.1, cost: 200 },
      { key: 'alarm', label: 'Cut the alarm wire first', hint: 'Only if you have a man who knows the box.', skill: 'cunning', roles: ['mechanic'], odds: 0.05, heat: -2, from: 1935 },
    ], beats: ['alarm', 'watchman', 'fence_low', 'seen'] }),
  J({ key: 'airfield', label: 'The night freight at Harrow Field', cat: 'heist', from: 1948, to: 2019, crew: [2, 4], roles: ['inside', 'wheelman', 'books'], lead: { cunning: 0.7, presence: 0.3 },
    fits: { sharp: 0.08, patient: 0.06, connected: 0.08, excop: 0.04 }, pay: [8000, 90000], heat: 18, danger: 0.15, base: 0.46, respect: 10, goods: true,
    place: { hoods: ['Airfield', 'Steinway Corners', 'Long Reach City', 'Corona Flats'] }, federal: 1948,
    blurb: 'The cargo vault at the airfield holds whatever the night flights bring: furs, watches, sometimes cash in a crate, all waiting on the morning trucks.',
    approaches: [
      { key: 'clerk', label: 'A cargo clerk who owes a shylock', hint: 'He tells you which night and leaves the vault key where you can copy it. He cries a little first.', skill: 'cunning', odds: 0.12, need: 'tip' },
      { key: 'uniforms', label: 'In coveralls, with a forklift and a clipboard', hint: 'Nobody in the world stops a man with a clipboard.', skill: 'presence', roles: ['talker'] },
    ], beats: ['alarm', 'split', 'fence_low', 'heat_after'] }),
  J({ key: 'bonds', label: 'A brokerage messenger\'s satchel', cat: 'heist', from: 1950, to: 1995, crew: [1, 2], roles: ['eyes', 'books'], lead: { cunning: 0.5, acumen: 0.5 },
    fits: { collegeman: 0.14, sharp: 0.06, modern: 0.04 }, pay: [5000, 45000], heat: 10, danger: 0.1, base: 0.58, respect: 6, goods: true,
    place: { wealthMin: 4 }, federal: 1950,
    blurb: 'A messenger walks bearer bonds between two brokerage houses at noon, carrying them in a satchel he swings like a lunch pail.',
    approaches: [
      { key: 'snatch', label: 'Snatch it on the street', hint: 'A shove, a car at the curb, and he sits down in the gutter.', skill: 'nerve', roles: ['eyes'] },
      { key: 'clerk', label: 'A back-office clerk who plays the horses', hint: 'He tells you which bag and which day, as long as it\'s the third race first.', skill: 'cunning', odds: 0.1, pay: 1.2, need: 'tip' },
      { key: 'pledge', label: 'Pledge the paper as collateral, out of state', hint: 'A bank in another city lends against it at full value. Clever, and the feds take it personally.', skill: 'acumen', pay: 1.5, heat: 4, roles: ['books'] },
    ], beats: ['fence_low', 'seen', 'heat_after'] }),
  // ---------------------------------------------------------------- theft
  J({ key: 'truck', label: 'Take a truck', cat: 'theft', from: 1920, to: 2019, crew: [1, 3], roles: ['wheelman', 'muscle'], lead: { nerve: 0.6, cunning: 0.4 },
    fits: { orphan: 0.06, robust: 0.04, hotblooded: 0.04, excop: 0.04, collegeman: -0.04 }, pay: [900, 4500], heat: 6, danger: 0.15, base: 0.62, respect: 3, goods: true,
    place: { venues: ['pier', 'garage', 'warehouse'] },
    blurb: 'Every Tuesday at five a truck leaves {place} with a load somebody will pay good money for, and the driver stops for pie.',
    approaches: [
      { key: 'light', label: 'At a red light, a gun in the window', hint: 'The old way.', skill: 'nerve' },
      { key: 'driver', label: 'The driver is in on it, for a fifth', hint: 'He leaves the keys in it and reports it stolen an hour later, after his pie.', skill: 'cunning', odds: 0.14, pay: 0.8 },
      { key: 'badge', label: 'A fake police stop', hint: 'A borrowed uniform, a red light on the dashboard, and a straight face.', skill: 'cunning', odds: 0.06, heat: -2, trait: 'excop' },
    ], beats: ['wrong_cargo', 'beat_cop', 'driver_fight', 'fence_low'] }),
  J({ key: 'cars', label: 'Cars for the chop shop', cat: 'theft', from: 1925, to: 2019, crew: [0, 2], roles: ['wheelman', 'mechanic'], lead: { cunning: 0.5, nerve: 0.5 },
    fits: { orphan: 0.06, slow: -0.04, robust: 0.02 }, pay: [400, 1800], heat: 3, danger: 0.04, base: 0.76, respect: 1,
    place: {},
    blurb: 'The chop shop under the el pays by the car, no questions, and this month the owner is crazy for Cadillacs.',
    approaches: [
      { key: 'street', label: 'Off the street, one at a time', hint: 'A slim jim and a steady hand.', skill: 'nerve' },
      { key: 'lot', label: 'Off a dealer\'s lot, six at once', hint: 'A man who knows the lot, a car carrier, and more luck than you deserve.', skill: 'cunning', pay: 1.6, heat: 2, roles: ['mechanic'] },
    ], beats: ['beat_cop', 'owner_back'] }),
  J({ key: 'warehouse', label: 'Burgle a warehouse', cat: 'theft', from: 1920, to: 2019, crew: [1, 3], roles: ['mechanic', 'wheelman'], lead: { cunning: 0.8, nerve: 0.2 },
    fits: { patient: 0.05, didtime: 0.05, plain: 0.03 }, pay: [800, 5000], heat: 4, danger: 0.06, base: 0.66, respect: 2, goods: true,
    place: { venues: ['warehouse'] },
    blurb: '{place} has a back door with a padlock a child could open, and a shipment in from the railhead that nobody is sleeping on.',
    approaches: [
      { key: 'night', label: 'At night with a truck and a crowbar', hint: 'In, load, out, before the beat cop finishes his coffee.', skill: 'nerve' },
      { key: 'key', label: 'With a copy of the foreman\'s key', hint: 'Somebody who owes you knows the foreman.', skill: 'cunning', odds: 0.12, need: 'tip' },
    ], beats: ['watchman', 'wrong_cargo', 'fence_low'] }),
  J({ key: 'stamps', label: 'Steal ration stamps', cat: 'theft', from: 1942, to: 1946, crew: [1, 2], roles: ['mechanic', 'books'], lead: { cunning: 0.6, acumen: 0.4 },
    fits: { sharp: 0.05, greedy: 0.04 }, pay: [2000, 9000], heat: 6, danger: 0.05, base: 0.62, respect: 3, federal: 1942,
    place: { wealthMin: 2 },
    blurb: 'The ration board on {street} keeps sheets of gasoline and sugar stamps in a cabinet with a two-dollar lock, and the clerk wears the key on a shoelace.',
    approaches: [
      { key: 'board', label: 'From the ration board at night', hint: 'In through the coal chute.', skill: 'cunning' },
      { key: 'printer', label: 'From the printer, before they are numbered', hint: 'Unnumbered sheets are worth twice as much.', skill: 'acumen', pay: 1.3, roles: ['books'] },
    ], beats: ['watchman', 'fence_low'] }),
  J({ key: 'pilfer', label: 'Short a cargo on the piers', cat: 'theft', from: 1920, to: 1975, crew: [1, 3], roles: ['inside', 'muscle'], lead: { cunning: 0.6, presence: 0.4 },
    fits: { offtheboat: 0.08, robust: 0.04, oldschool: 0.03 }, pay: [700, 3500], heat: 3, danger: 0.05, base: 0.72, respect: 2,
    place: { docks: true },
    blurb: 'A freighter is unloading at {place}: whisky, radios, Swiss watches. Every ship arrives lighter than it left, and nobody has ever once found out why.',
    approaches: [
      { key: 'checker', label: 'Pay the checker to miscount', hint: '$150 and the tally sheet says whatever you like.', skill: 'acumen', odds: 0.06, cost: 150 },
      { key: 'sling', label: 'Drop a sling load and call it breakage', hint: 'The insurance pays for the broken crates. The crates were fine, and the sling operator has a cousin.', skill: 'nerve' },
    ], beats: ['wrong_cargo', 'watchman'] }),
  // ---------------------------------------------------------------- hustles
  J({ key: 'cards', label: 'Run a card game', cat: 'hustle', from: 1920, to: 2019, crew: [1, 2], roles: ['talker', 'muscle'], lead: { acumen: 0.5, presence: 0.5 },
    fits: { gambler: 0.08, handsome: 0.04, collegeman: 0.04, spendthrift: 0.03 }, pay: [500, 2600], heat: 2, danger: 0.1, base: 0.74, respect: 2, months: 1,
    place: { venues: ['social_club', 'bar', 'restaurant', 'nightclub'] },
    blurb: 'The room over {place} sits empty on Thursday nights, and half the men in this neighbourhood are dying to lose their wives\' money in it.',
    approaches: [
      { key: 'high', label: 'A high game for the garment men', hint: 'Big pots, big bellies, and a rake that pays for the month.', skill: 'presence', pay: 1.4, roles: ['talker'] },
      { key: 'regular', label: 'A Thursday game that never closes', hint: 'Steady, friendly, and every week, with sandwiches.', skill: 'acumen', odds: 0.06 },
      { key: 'mechanic', label: 'A mechanic dealing seconds', hint: 'A man with soft hands takes the big pots. If anyone notices, somebody goes home in a taxi, and it isn\'t you.', skill: 'cunning', pay: 1.7, odds: -0.06, roles: ['mechanic'] },
    ], beats: ['stickup', 'cheat_caught'] }),
  J({ key: 'dice', label: 'A crap game at the feast', cat: 'hustle', from: 1920, to: 2019, crew: [1, 2], roles: ['muscle', 'eyes'], lead: { presence: 0.5, acumen: 0.5 },
    fits: { gambler: 0.06, oldschool: 0.04 }, pay: [400, 2200], heat: 2, danger: 0.08, base: 0.76, respect: 2,
    place: { heritage: ['italian'], months: [7, 8] },
    blurb: 'For ten nights the feast fills {street} with sausage smoke and brass. Behind the bandstand there is room for a blanket and a pair of dice.',
    approaches: [
      { key: 'bandstand', label: 'Behind the bandstand, under the lights', hint: 'The priest pretends he\'s looking at the saint. Everybody else plays.', skill: 'presence' },
      { key: 'floating', label: 'A floating game, a new cellar every night', hint: 'Harder on the cops, harder on the stick-up men, harder on your knees.', skill: 'cunning', heat: -1 },
    ], beats: ['stickup', 'beat_cop'] }),
  J({ key: 'afterhours', label: 'Open an after-hours spot', cat: 'hustle', from: 1934, to: 2019, crew: [1, 2], roles: ['talker', 'muscle'], lead: { acumen: 0.5, presence: 0.5 },
    fits: { drinker: 0.06, handsome: 0.06, spendthrift: 0.04, philanderer: 0.04 }, pay: [900, 3800], heat: 4, danger: 0.1, base: 0.7, respect: 2, months: 1,
    place: { night: true },
    blurb: 'The bars on {street} close at four. Nobody in them wants to go home, and nobody is looking forward to who is waiting there.',
    approaches: [
      { key: 'cellar', label: 'A cellar with a peephole', hint: 'Bottles at a dollar a shot and a big man on the door who knows every face.', skill: 'acumen' },
      { key: 'loft', label: 'A loft with a band and a coat check', hint: 'The theatre crowd, the swells, and money that does not count its change.', skill: 'presence', pay: 1.4, heat: 2 },
    ], beats: ['beat_cop', 'brawl'] }),
  J({ key: 'book', label: 'Book the big fight', cat: 'hustle', from: 1920, to: 2019, crew: [0, 1], roles: ['books', 'muscle'], lead: { acumen: 0.8, nerve: 0.2 },
    fits: { gambler: 0.06, sharp: 0.05, collegeman: 0.04 }, pay: [600, 4200], heat: 2, danger: 0.05, base: 0.7, respect: 2,
    place: {},
    blurb: 'The whole neighbourhood wants a piece of the middleweight fight on Saturday, and the regular book is in the hospital with a gallbladder and a loud wife.',
    approaches: [
      { key: 'lay', label: 'Lay off the big money', hint: 'Spread the risk with the other books. Smaller, safer, and nobody writes you a poem.', skill: 'acumen', odds: 0.08, pay: 0.8 },
      { key: 'hold', label: 'Hold every bet ourselves', hint: 'If the favourite wins, it is a fine week. If he loses, it is a very long one.', skill: 'nerve', pay: 1.7, odds: -0.1 },
    ], beats: ['welcher', 'beat_cop'] }),
  // ---------------------------------------------------------------- fixes
  J({ key: 'fight', label: 'Fix a fight', cat: 'fix', from: 1920, to: 1975, crew: [0, 1], roles: ['talker', 'fixer'], lead: { cunning: 0.6, presence: 0.4 },
    fits: { gambler: 0.1, sharp: 0.06, veteran: 0.03 }, pay: [2000, 15000], heat: 5, danger: 0.05, base: 0.55, respect: 4, victim: 'boxer',
    place: { night: true },
    blurb: 'On Friday a heavyweight who has never touched the canvas fights a nobody with a cauliflower ear. The odds are eight to one, and the nobody is not complaining.',
    approaches: [
      { key: 'pay', label: 'Buy the fighter\'s end', hint: '$1,000, and he lies down in the fourth.', skill: 'acumen', cost: 1000, odds: 0.06 },
      { key: 'scare', label: 'Tell him about his mother\'s stairs', hint: 'Fear works on big men. Bigger the man, the more he has to lose.', skill: 'nerve', menace: 4 },
      { key: 'water', label: 'Something in the other man\'s water', hint: 'A cornerman who owes somebody, with a bottle in his bucket.', skill: 'cunning', roles: ['inside'] },
    ], beats: ['fighter_balks', 'press', 'split'] }),
  J({ key: 'race', label: 'Fix a race', cat: 'fix', from: 1920, to: 2019, crew: [0, 2], roles: ['fixer', 'inside'], lead: { cunning: 0.7, acumen: 0.3 },
    fits: { gambler: 0.12, sharp: 0.04 }, pay: [1500, 12000], heat: 4, danger: 0.03, base: 0.55, respect: 3,
    place: { hoods: ['Ozone Gardens', 'Corona Flats', 'Linden Crossing', 'Forest Rise', 'Rushmeadow'] },
    blurb: 'The fifth at the Gardens on Saturday has seven horses and four jockeys who need money for their mothers, or so they say.',
    approaches: [
      { key: 'jockeys', label: 'Buy the jockeys', hint: '$800 between them. They hold their horses back and look sorry about it.', skill: 'acumen', cost: 800, odds: 0.04 },
      { key: 'sponge', label: 'A sponge up the favourite\'s nose', hint: 'A stable boy who drinks and will do anything for a pint.', skill: 'cunning', roles: ['inside'] },
      { key: 'ringer', label: 'Run a ringer under another horse\'s name', hint: 'A fast horse with a slow horse\'s papers. Huge, if nobody looks in its mouth.', skill: 'cunning', pay: 1.5, odds: -0.08 },
    ], beats: ['fighter_balks', 'press'] }),
  J({ key: 'points', label: 'Shave points in a college game', cat: 'fix', from: 1945, to: 1985, crew: [0, 1], roles: ['talker', 'books'], lead: { presence: 0.5, cunning: 0.5 },
    fits: { collegeman: 0.14, gambler: 0.06, handsome: 0.03 }, pay: [3000, 20000], heat: 6, danger: 0.02, base: 0.52, respect: 3,
    place: { wealthMin: 3 },
    blurb: 'The college across the river has a star forward. His father lost his job in the spring, and it is the only thing the boy talks about.',
    approaches: [
      { key: 'star', label: 'Get to the star forward', hint: 'He doesn\'t have to lose. He only has to win by less, which every boy thinks is honest.', skill: 'presence', roles: ['talker'] },
      { key: 'ref', label: 'Get to the referee', hint: 'Two whistles at the right time, and a ref who needs a new roof.', skill: 'cunning' },
    ], beats: ['fighter_balks', 'press'] }),
  // ---------------------------------------------------------------- muscle
  J({ key: 'collect', label: 'Collect a bad debt', cat: 'muscle', from: 1920, to: 2019, crew: [0, 1], roles: ['muscle'], lead: { nerve: 0.5, presence: 0.5 },
    fits: { hotblooded: 0.04, robust: 0.04, handsome: 0.02, merciful: -0.04 }, pay: [300, 1400], heat: 2, danger: 0.08, base: 0.74, respect: 2, victim: 'civilian',
    place: {},
    blurb: '{victim} borrowed at six for five in the spring, and now the lights go out when anybody knocks.',
    approaches: [
      { key: 'talk', label: 'Sit down with him and talk', hint: 'Explain it to him like a friend. A friend with a long memory and a short temper.', skill: 'presence' },
      { key: 'lean', label: 'Lean on him', hint: 'A hand on the back of his neck, in front of his own building, with his neighbours watching.', skill: 'nerve', menace: 3 },
      { key: 'car', label: 'Take his car and his watch', hint: 'He can buy them back.', skill: 'cunning', pay: 0.8 },
    ], beats: ['hard_case', 'sob_story'] }),
  J({ key: 'lesson', label: 'Teach a welcher a lesson', cat: 'muscle', from: 1920, to: 2019, crew: [0, 1], roles: ['muscle'], lead: { nerve: 1 },
    fits: { cruel: 0.06, hotblooded: 0.06, robust: 0.04, merciful: -0.08 }, pay: [200, 800], heat: 3, danger: 0.06, base: 0.82, respect: 2, victim: 'civilian',
    place: {},
    blurb: '{victim} has been telling people on {street} that the shylock can whistle for it. He does the whistle.',
    approaches: [
      { key: 'fists', label: 'Fists, in the alley', hint: 'He will walk again.', skill: 'nerve' },
      { key: 'bat', label: 'A bat, in front of his building', hint: 'For the neighbours to see.', skill: 'nerve', heat: 3, menace: 4 },
      { key: 'wife', label: 'In front of his wife', hint: 'Nobody forgets it, least of all her.', skill: 'nerve', menace: 5, honour: -4, trait: 'cruel' },
    ], beats: ['hard_case', 'sob_story'] }),
  J({ key: 'strike', label: 'Break a strike', cat: 'muscle', from: 1920, to: 1960, crew: [2, 4], roles: ['muscle', 'muscle'], lead: { nerve: 0.8, presence: 0.2 },
    fits: { hotblooded: 0.05, veteran: 0.04, robust: 0.05, devout: -0.03 }, pay: [1500, 5000], heat: 8, danger: 0.25, base: 0.6, respect: 3,
    place: { venues: ['warehouse', 'yard', 'pier', 'garage'] },
    blurb: 'The men at {place} have walked out, and the owner will pay anything to see them walk back in, preferably with a limp.',
    approaches: [
      { key: 'clubs', label: 'Ax handles on the picket line', hint: 'It ends the strike. The union will remember who did it.', skill: 'nerve', menace: 4 },
      { key: 'leaders', label: 'Pay the strike leaders to sell it', hint: '$500 for three men who will say the deal is good.', skill: 'presence', cost: 500, odds: 0.05, roles: ['fixer'] },
    ], beats: ['brawl', 'press'] }),
  J({ key: 'union_vote', label: 'Win a union election', cat: 'muscle', from: 1920, to: 2019, crew: [1, 3], roles: ['muscle', 'talker'], lead: { presence: 0.7, nerve: 0.3 },
    fits: { oldschool: 0.05, offtheboat: 0.04, connected: 0.06 }, pay: [600, 2400], heat: 4, danger: 0.1, base: 0.6, respect: 4,
    place: { seat: 'union' },
    blurb: 'The local votes for its officers next month, and a reformer with a mimeograph machine and a clean collar thinks he can win.',
    approaches: [
      { key: 'count', label: 'Count the ballots ourselves', hint: 'Who cares how they vote? Who counts is all there is.', skill: 'cunning', roles: ['books'] },
      { key: 'floor', label: 'Stand in the aisles of the hall', hint: 'Men vote different with you standing there.', skill: 'nerve', roles: ['muscle'], menace: 2 },
    ], beats: ['press', 'brawl'] }),
  J({ key: 'evict', label: 'Empty a building for a developer', cat: 'muscle', from: 1950, to: 2019, crew: [1, 2], roles: ['muscle'], lead: { nerve: 0.6, acumen: 0.4 },
    fits: { greedy: 0.05, collegeman: 0.03, merciful: -0.06 }, pay: [1000, 4500], heat: 4, danger: 0.05, base: 0.66, respect: 2, victim: 'civilian',
    place: { wealthMax: 3 },
    blurb: 'A man from a real estate company wants the rent-controlled tenants out of a building on {street}, and he\'d rather not hear how, he gets sick.',
    approaches: [
      { key: 'buyout', label: 'Pay them to go', hint: '$400 spread around, and most of them take it and cry.', skill: 'acumen', cost: 400, odds: 0.08 },
      { key: 'freeze', label: 'No heat, no water, and rats in the hall', hint: 'It works. The whole block will know whose rats they are.', skill: 'nerve', menace: 3 },
    ], beats: ['press', 'hard_case'] }),
  J({ key: 'shapeup', label: 'Run the shape-up for a month', cat: 'muscle', from: 1920, to: 1960, crew: [0, 1], roles: ['muscle'], lead: { presence: 0.8, nerve: 0.2 },
    fits: { offtheboat: 0.06, robust: 0.04, oldschool: 0.04 }, pay: [500, 1700], heat: 2, danger: 0.04, base: 0.8, respect: 3, months: 1,
    place: { docks: true },
    blurb: 'Every morning at seven, three hundred men stand at the head of {place} with their hats in their hands, waiting to be picked.',
    approaches: [
      { key: 'kickback', label: 'A dollar a day from every man picked', hint: 'They pay it, because the other thing is going home.', skill: 'presence' },
      { key: 'loans', label: 'Loan them money till payday, at the vig', hint: 'More money, and men who owe you.', skill: 'acumen', pay: 1.3, roles: ['books'] },
    ], beats: ['hard_case', 'press'] }),
  J({ key: 'shotgun', label: 'Ride shotgun on a load', cat: 'muscle', from: 1920, to: 2019, crew: [0, 1], roles: ['gun'], lead: { nerve: 1 },
    fits: { veteran: 0.08, robust: 0.03, hardened: 0.04 }, pay: [300, 1500], heat: 2, danger: 0.18, base: 0.78, respect: 2,
    place: {},
    blurb: 'A load goes across two boroughs tonight, and the people who own it want a man with a gun on the seat, and don\'t want to hear about his back.',
    approaches: [
      { key: 'cab', label: 'In the cab, the gun on your knee', hint: 'You see everything coming. You also get to smell the driver.', skill: 'nerve' },
      { key: 'behind', label: 'In a car behind it', hint: 'Nobody knows you\'re there until it matters.', skill: 'cunning', roles: ['wheelman'] },
    ], beats: ['hijackers', 'beat_cop'] }),
  // ---------------------------------------------------------------- paper
  J({ key: 'torch', label: 'Torch a business for the insurance', cat: 'paper', from: 1920, to: 2019, crew: [0, 1], roles: ['mechanic'], lead: { cunning: 0.8, nerve: 0.2 },
    fits: { patient: 0.04, sharp: 0.04 }, pay: [1000, 6000], heat: 6, danger: 0.12, base: 0.66, respect: 2, victim: 'shop',
    place: { venues: ['restaurant', 'storefront', 'bakery', 'candy_store', 'garage'] },
    blurb: 'The owner of {place} is drowning, and his policy is worth more than his business. He asked whether something could happen, and he asked it looking at his shoes.',
    approaches: [
      { key: 'wiring', label: 'Bad wiring behind the fuse box', hint: 'The fire marshal writes it up as an accident and has a drink on it.', skill: 'cunning', roles: ['mechanic'], odds: 0.04 },
      { key: 'gasoline', label: 'Gasoline and a match', hint: 'Fast, sure, and the fire marshal can smell it from his car.', skill: 'nerve', heat: 4 },
    ], beats: ['fire', 'press'] }),
  J({ key: 'bustout', label: 'Bust out a restaurant', cat: 'paper', from: 1930, to: 2019, crew: [1, 2], roles: ['books', 'talker'], lead: { acumen: 0.7, presence: 0.3 },
    fits: { collegeman: 0.1, greedy: 0.06, sharp: 0.05, merciful: -0.04 }, pay: [5000, 28000], heat: 6, danger: 0.02, base: 0.6, respect: 4, victim: 'shop', months: 2,
    place: { venues: ['restaurant', 'nightclub'] },
    blurb: 'The owner of {place} owes the family more than the place is worth. He signs it over, and the place keeps its good name with the suppliers for six more weeks.',
    approaches: [
      { key: 'credit', label: 'Order on credit from every supplier, sell it out the back', hint: 'Veal, liquor, linen, all on account. Then the doors close, and the tablecloths go to a cousin in Queens.', skill: 'acumen', roles: ['books'] },
      { key: 'burn', label: 'Strip it, then burn it', hint: 'The insurance pays for stock that was never there.', skill: 'cunning', pay: 1.2, heat: 5 },
    ], beats: ['press', 'sob_story'] }),
  J({ key: 'queer', label: 'Pass counterfeit twenties', cat: 'paper', from: 1920, to: 2019, crew: [1, 3], roles: ['talker', 'eyes'], lead: { cunning: 0.7, presence: 0.3 },
    fits: { sharp: 0.05, handsome: 0.04, plain: 0.04 }, pay: [800, 5000], heat: 6, danger: 0.03, base: 0.64, respect: 2, federal: 1920,
    place: {},
    blurb: 'A printer in a basement has run off twenty thousand in twenties. They look fine under a shopkeeper\'s lamp, and the printer is very proud of the portrait.',
    approaches: [
      { key: 'shops', label: 'One bill at a time, in shops', hint: 'Buy a pack of gum, take the change. A thousand packs of gum.', skill: 'cunning' },
      { key: 'track', label: 'At the betting windows at the track', hint: 'Bad bills go in, good bills come out, and a man at the window never looks up.', skill: 'presence', pay: 1.3, roles: ['talker'] },
    ], beats: ['buyer_cop', 'seen'] }),
  J({ key: 'plastic', label: 'Run stolen credit cards', cat: 'paper', from: 1970, to: 2019, crew: [1, 2], roles: ['inside', 'books'], lead: { cunning: 0.6, acumen: 0.4 },
    fits: { modern: 0.08, collegeman: 0.06, sharp: 0.04, oldschool: -0.05 }, pay: [1500, 9000], heat: 5, danger: 0.02, base: 0.64, respect: 2, federal: 1970,
    place: {},
    blurb: 'Waiters at the good restaurants copy down card numbers for a dollar each, and a man in a back room turns them into television sets.',
    approaches: [
      { key: 'waiters', label: 'Through waiters at the good restaurants', hint: 'Slow, steady, and tips are down.', skill: 'cunning', roles: ['inside'] },
      { key: 'mailroom', label: 'Out of the post office mail room', hint: 'New cards still in their envelopes, gone before anybody knows to miss them.', skill: 'cunning', odds: 0.08, pay: 1.3, need: 'tip' },
    ], beats: ['buyer_cop', 'seen'] }),
  J({ key: 'stock', label: 'Pump a penny stock', cat: 'paper', from: 1980, to: 2019, crew: [1, 3], roles: ['talker', 'books'], lead: { acumen: 0.6, presence: 0.4 },
    fits: { collegeman: 0.18, modern: 0.08, sharp: 0.06, oldschool: -0.06, slow: -0.08 }, pay: [10000, 90000], heat: 8, danger: 0.01, base: 0.55, respect: 5, rank: 'soldier', federal: 1980,
    place: { wealthMin: 3 },
    blurb: 'A company with a mine in Nevada and no ore in it has a million shares at three cents, and a brokerage on {street} would sell the mine\'s shadow.',
    approaches: [
      { key: 'boiler', label: 'A boiler room with twenty phones', hint: 'Boys in white shirts calling dentists in Ohio, who love a tip.', skill: 'presence', roles: ['talker'] },
      { key: 'broker', label: 'A broker who owes us', hint: 'He puts it in his widows\' accounts himself.', skill: 'acumen', odds: 0.1, need: 'debt' },
    ], beats: ['press', 'heat_after', 'split'] }),
  J({ key: 'fuel', label: 'A fuel tax daisy chain', cat: 'paper', from: 1980, to: 2005, crew: [1, 2], roles: ['books', 'fixer'], lead: { acumen: 1 },
    fits: { collegeman: 0.16, modern: 0.06, sharp: 0.05 }, pay: [15000, 100000], heat: 7, danger: 0.01, base: 0.56, respect: 6, rank: 'soldier', federal: 1980,
    place: { venues: ['garage', 'yard', 'storefront'] },
    blurb: 'Gasoline passes through six companies on paper in one afternoon, and the one that owes the tax exists for a week, long enough to get a phone number.',
    approaches: [
      { key: 'chain', label: 'A chain of companies that last a week each', hint: 'Lawyers, notaries, and a dead man as president. He signs better than he did alive.', skill: 'acumen', roles: ['books'] },
      { key: 'stations', label: 'Through the stations on the turnpike', hint: 'Station owners who like a discount and don\'t ask where it came from.', skill: 'presence' },
    ], beats: ['heat_after', 'split'] }),
  J({ key: 'bid', label: 'Rig a construction bid', cat: 'paper', from: 1946, to: 2019, crew: [0, 1], roles: ['fixer', 'books'], lead: { acumen: 0.5, presence: 0.5 },
    fits: { collegeman: 0.12, oldschool: 0.04, connected: 0.06 }, pay: [5000, 30000], heat: 3, danger: 0.01, base: 0.6, respect: 5,
    place: { racket: 'construction' },
    blurb: 'The city is putting a new school out to bid, and six concrete companies want it. Only one is going to bid low, and everybody knows who it\'ll be.',
    approaches: [
      { key: 'club', label: 'The club decides who bids low this time', hint: 'Everybody gets a turn. Everybody pays, and the club buys the lunch.', skill: 'presence', roles: ['fixer'] },
      { key: 'inspector', label: 'The inspector finds problems with the other bids', hint: '$1,000 to a man with a clipboard and a sore tooth.', skill: 'acumen', cost: 1000, odds: 0.08 },
    ], beats: ['press', 'inspector'] }),
  J({ key: 'pension', label: 'Borrow from a union pension fund', cat: 'paper', from: 1950, to: 2019, crew: [0, 1], roles: ['books', 'fixer'], lead: { acumen: 0.6, presence: 0.4 },
    fits: { collegeman: 0.14, connected: 0.06, greedy: 0.04 }, pay: [10000, 60000], heat: 6, danger: 0.01, base: 0.55, respect: 6, rank: 'soldier', federal: 1958,
    place: { seat: 'union' },
    blurb: 'The pension fund of a local the family is friendly with sits on money that belongs to old men who won\'t need it for twenty years, if they live.',
    approaches: [
      { key: 'loan', label: 'A loan for a hotel in the desert town', hint: 'The hotel is real. Some of the money even goes into it.', skill: 'acumen', roles: ['books'] },
      { key: 'trustees', label: 'The trustees vote the way they are told', hint: 'They were picked for it. They know they were.', skill: 'presence', roles: ['fixer'] },
    ], beats: ['heat_after', 'press'] }),
  J({ key: 'gas', label: 'Sell black-market gasoline coupons', cat: 'paper', from: 1942, to: 1946, crew: [1, 2], roles: ['books', 'talker'], lead: { acumen: 0.8, presence: 0.2 },
    fits: { greedy: 0.06, sharp: 0.04 }, pay: [2000, 9000], heat: 4, danger: 0.02, base: 0.68, respect: 2,
    place: { venues: ['garage'] },
    blurb: 'Every man with a car wants more than his A sticker allows, and {place} will sell anything for cash and a good story.',
    approaches: [
      { key: 'stations', label: 'Through the filling stations', hint: 'Station owners sell them at the pump.', skill: 'acumen' },
      { key: 'print', label: 'Print our own', hint: 'Twice the money, and Washington takes it personally.', skill: 'cunning', pay: 1.4, heat: 5 },
    ], beats: ['buyer_cop', 'fence_low'] }),
  // ---------------------------------------------------------------- smuggling
  J({ key: 'rumrun', label: 'Run whisky in from Rum Row', cat: 'smuggling', from: 1920, to: 1933, crew: [2, 4], roles: ['wheelman', 'gun'], lead: { nerve: 0.6, cunning: 0.4 },
    fits: { veteran: 0.06, offtheboat: 0.04, hotblooded: 0.04 }, pay: [1500, 8000], heat: 6, danger: 0.2, base: 0.62, respect: 3,
    place: { docks: true },
    blurb: 'A schooner from the islands rides at anchor past the three-mile limit with a thousand cases of Scotch, and the cook is selling the extra lemons.',
    approaches: [
      { key: 'boat', label: 'Out past the limit in a fast boat', hint: 'Twin engines, no lights, and the Coast Guard somewhere out there with a searchlight and a grudge.', skill: 'nerve', roles: ['wheelman'] },
      { key: 'customs', label: 'Off a freighter at the pier, the customs man paid', hint: '$300 and the cases are machine parts. The inspector never saw a machine in his life.', skill: 'cunning', cost: 300, odds: 0.08 },
    ], beats: ['coastguard', 'hijackers', 'wrong_cargo'] }),
  J({ key: 'still', label: 'Set up a still in a tenement', cat: 'smuggling', from: 1920, to: 1933, crew: [1, 2], roles: ['mechanic'], lead: { acumen: 0.7, cunning: 0.3 },
    fits: { offtheboat: 0.06, patient: 0.04 }, pay: [600, 2600], heat: 4, danger: 0.1, base: 0.7, respect: 1, months: 1,
    place: { wealthMax: 2 },
    blurb: 'A widow on {street} will rent her back room to a copper still for ten dollars a week, and she\'ll light a candle for you on Sunday.',
    approaches: [
      { key: 'cellar', label: 'In a cellar on the block', hint: 'Everybody smells it. Everybody\'s uncle has a glass.', skill: 'acumen' },
      { key: 'farm', label: 'On a farm upstate', hint: 'Bigger, quieter, and a long drive.', skill: 'cunning', heat: -2, months: 2 },
    ], beats: ['fire', 'beat_cop'] }),
  J({ key: 'cigs', label: 'A load of cigarettes from the south', cat: 'smuggling', from: 1950, to: 2019, crew: [1, 2], roles: ['wheelman', 'books'], lead: { cunning: 0.6, nerve: 0.4 },
    fits: { orphan: 0.03, greedy: 0.04 }, pay: [1200, 6000], heat: 4, danger: 0.06, base: 0.68, respect: 2,
    place: {},
    blurb: 'Cigarettes cost half as much four states south, because nobody down there taxes them. The difference fits in a truck, with room for a ham.',
    approaches: [
      { key: 'truck', label: 'A rented truck, straight up the highway', hint: 'Twelve hours of driving and a state trooper at every other exit.', skill: 'nerve', roles: ['wheelman'] },
      { key: 'boxcar', label: 'In a boxcar, the brakeman paid', hint: '$200, and the railroad does the driving while the brakeman looks at the clouds.', skill: 'cunning', cost: 200, odds: 0.06 },
    ], beats: ['tail', 'hijackers'] }),
  J({ key: 'guns', label: 'Move a trunk of guns', cat: 'smuggling', from: 1920, to: 2019, crew: [0, 1], roles: ['eyes', 'wheelman'], lead: { discretion: 0.7, nerve: 0.3 },
    fits: { veteran: 0.08, excop: 0.04, plain: 0.04 }, pay: [1500, 8000], heat: 7, danger: 0.08, base: 0.66, respect: 3, federal: 1934,
    place: {},
    blurb: 'A trunk of army surplus sits in a garage, and some men in another country want it badly enough to pay in American.',
    approaches: [
      { key: 'floor', label: 'In a car with a false floor', hint: 'A long drive with a heavy car.', skill: 'discretion' },
      { key: 'boat', label: 'Out by boat to the islands', hint: 'More money, more ocean.', skill: 'cunning', pay: 1.4, from: 1950 },
    ], beats: ['tail', 'buyer_cop'] }),
  J({ key: 'package', label: 'Move a package', cat: 'smuggling', from: 1950, to: 2019, crew: [0, 2], roles: ['eyes', 'gun'], lead: { discretion: 0.6, nerve: 0.4 },
    fits: { modern: 0.08, greedy: 0.06, addict: -0.1, oldschool: -0.06 }, pay: [5000, 40000], heat: 14, danger: 0.22, base: 0.58, respect: 3, federal: 1950, narcotics: true,
    place: { docks: true },
    blurb: 'A seaman off a ship from Marseille is carrying something in his coat that is worth more than the ship. He keeps patting the pocket.',
    approaches: [
      { key: 'ship', label: 'Off a ship, from a seaman with a heavy coat', hint: 'A bar near the piers, a handshake, a coat on a hook.', skill: 'discretion' },
      { key: 'carriage', label: 'A woman with a baby carriage', hint: 'Nobody in the world searches a baby.', skill: 'cunning', odds: 0.05 },
      { key: 'panels', label: 'In the door panels of a new car', hint: 'Shipped in, driven off the pier, taken apart in a garage under a bad bulb.', skill: 'cunning', pay: 1.2, roles: ['mechanic'] },
    ], beats: ['buyer_cop', 'tail', 'split'] }),
  // ---------------------------------------------------------------- politics
  J({ key: 'ballots', label: 'Stuff the ballot boxes', cat: 'politics', from: 1920, to: 2019, crew: [1, 3], roles: ['muscle', 'eyes'], lead: { cunning: 0.6, nerve: 0.4 },
    fits: { oldschool: 0.04, connected: 0.06, honest: -0.2 }, pay: [400, 1600], heat: 4, danger: 0.05, base: 0.66, respect: 3,
    place: { months: [9, 10], electionYear: true },
    blurb: 'The ward boss needs his man to win in a district where the dead have always voted early, and often.',
    approaches: [
      { key: 'graveyard', label: 'Vote the graveyard and the empty lots', hint: 'Names off the headstones, addresses off the rubble, and one very enthusiastic Mr. Dunne.', skill: 'cunning' },
      { key: 'watchers', label: 'Lean on the poll watchers', hint: 'The watchers remember a sick aunt and go home early.', skill: 'nerve', menace: 2 },
    ], beats: ['press', 'beat_cop'] }),
  J({ key: 'inspector', label: 'Square a building inspector', cat: 'politics', from: 1920, to: 2019, crew: [0, 0], roles: ['fixer'], lead: { acumen: 0.6, presence: 0.4 },
    fits: { connected: 0.08, collegeman: 0.04 }, pay: [0, 0], heat: 0, danger: 0, base: 0.75, respect: 2,
    place: {},
    blurb: 'An inspector keeps finding violations at the family\'s places on {street}, and each one is another week of closed doors and a wasted order of eggplant.',
    approaches: [
      { key: 'envelope', label: 'An envelope folded in a newspaper', hint: '$300, every month, until one of you dies.', skill: 'acumen', cost: 300, odds: 0.08 },
      { key: 'dirt', label: 'Something about where he goes on Saturdays', hint: 'Every man has a Saturday.', skill: 'cunning' },
    ], beats: ['honest_man'] }),
  // ---------------------------------------------------------------- family work
  J({ key: 'windows', label: 'Send a message to a rival\'s place', cat: 'family', from: 1920, to: 2019, crew: [1, 2], roles: ['muscle'], lead: { nerve: 1 },
    fits: { hotblooded: 0.06, cruel: 0.04, patient: -0.04 }, pay: [0, 0], heat: 6, danger: 0.12, base: 0.78, respect: 3, victim: 'rival',
    place: {},
    blurb: '{rival} has been selling on our side of {street} like it\'s a fair. The family wants it to stop, and the family would like nobody to die over a cannoli.',
    approaches: [
      { key: 'bricks', label: 'Bricks through the windows at three in the morning', hint: 'Plain enough. They\'ll know whose it was by breakfast.', skill: 'nerve' },
      { key: 'visit', label: 'Two men in good coats at the lunch hour, and a quiet word with the owner', hint: 'Nothing broken. Nobody in that room forgets who stood at the counter, and who ordered nothing.', skill: 'presence', heat: -2 },
      { key: 'supplier', label: 'Turn the supplier\'s truck back at the corner', hint: 'No bread, no beer, no ice. A place can\'t argue with an empty cooler.', skill: 'cunning', heat: -2 },
      { key: 'car', label: 'Burn the owner\'s car outside his house', hint: 'His wife will watch it from the window in her slip. That does not get forgiven.', skill: 'nerve', heat: 3 },
    ], beats: ['beat_cop', 'rival_men'] }),
  J({ key: 'body', label: 'Get rid of a body', cat: 'family', from: 1920, to: 2019, crew: [0, 1], roles: ['eyes', 'wheelman'], lead: { discretion: 0.7, nerve: 0.3 },
    fits: { plain: 0.06, patient: 0.04, cruel: 0.03, devout: -0.04 }, pay: [0, 300], heat: 0, danger: 0.02, base: 0.78, respect: 4,
    place: {},
    blurb: 'There is a carpet in the trunk of a car parked behind {place}. Nobody asks what\'s in it. It\'s a very good carpet.',
    approaches: [
      { key: 'river', label: 'The river, wrapped in chain', hint: 'The river gives things back sometimes. Ask any fisherman.', skill: 'nerve' },
      { key: 'lime', label: 'Lime, in a farm field upstate', hint: 'Slow, sure, and a long night with a shovel and a bad back.', skill: 'discretion', odds: 0.06 },
      { key: 'crusher', label: 'The crusher at the salvage yard', hint: 'A car goes in. A cube comes out.', skill: 'cunning', odds: 0.1, from: 1950 },
    ], beats: ['seen', 'tail'] }),
  J({ key: 'driver', label: 'Drive the boss for a month', cat: 'family', from: 1920, to: 2019, crew: [0, 0], roles: [], lead: { discretion: 0.6, presence: 0.4 },
    fits: { plain: 0.04, oldschool: 0.06, trusting: 0.02 }, pay: [0, 250], heat: 0, danger: 0.04, base: 0.9, respect: 6, months: 1,
    place: {},
    blurb: 'The boss\'s driver is in the hospital with his appendix. Somebody has to sit outside the restaurants and keep his eyes open, and not eat the boss\'s bread.',
    approaches: [
      { key: 'quiet', label: 'Keep your mouth shut and your eyes open', hint: 'You hear things in that car. By Friday you\'ve forgotten all of them.', skill: 'discretion' },
      { key: 'useful', label: 'Make yourself useful', hint: 'Errands, a word in the right ear, the right restaurant. He notices.', skill: 'presence' },
    ], beats: ['ambush'] }),
  // ---------------------------------------------------------------- the war
  J({ key: 'war_hit', label: 'Hit one of theirs', cat: 'muscle', war: 'war', from: 1920, to: 2019, crew: [0, 2], roles: ['gun', 'wheelman'], lead: { nerve: 0.8, discretion: 0.2 },
    fits: { hotblooded: 0.06, veteran: 0.1, hardened: 0.08, cruel: 0.05, scarred: 0.04, devout: -0.04 }, pay: [400, 1500], heat: 18, danger: 0.35, base: 0.5, respect: 9, victim: 'enemy',
    place: {},
    blurb: '{victim} of {rival} drinks at the same bar on {street} every night until eleven and walks home alone. He wears the same hat.',
    approaches: [
      { key: 'door', label: 'At the door of the bar, as he comes out', hint: 'Quick, close, with whoever is on the sidewalk to see it.', skill: 'nerve', roles: ['gun'], heat: 4 },
      { key: 'car', label: 'From a car at the corner', hint: 'A driver who doesn\'t panic, and a window rolled down.', skill: 'nerve', roles: ['wheelman'], odds: 0.03 },
      { key: 'friend', label: 'A friend of his brings him somewhere quiet', hint: 'Somebody he trusts tells him there\'s money in it. It works. And the street will say what kind of man arranges that.', skill: 'cunning', odds: 0.12, honour: -8, heat: -6, need: 'tip' },
    ], beats: ['bodyguard', 'beat_cop', 'seen', 'getaway'] }),
  J({ key: 'war_burn', label: 'Burn their place', cat: 'muscle', war: 'war', from: 1920, to: 2019, crew: [1, 2], roles: ['wheelman', 'eyes'], lead: { nerve: 0.6, cunning: 0.4 },
    fits: { hotblooded: 0.05, cruel: 0.04, patient: 0.02 }, pay: [200, 700], heat: 14, danger: 0.12, base: 0.62, respect: 5, victim: 'enemy_venue',
    place: {},
    blurb: '{place} on {street} belongs to {rival}. It is old wood and old grease, and it closes at two.',
    approaches: [
      { key: 'gas', label: 'Gasoline through the mail slot at four', hint: 'It burns to the waterline. If anybody is asleep upstairs, it is murder.', skill: 'nerve', heat: 4 },
      { key: 'bomb', label: 'A bomb under the bar', hint: 'The whole street hears it. Nobody reads that message wrong.', skill: 'cunning', heat: 10, menace: 6, roles: ['mechanic'] },
      { key: 'windows', label: 'Only the windows and the stock', hint: 'Bricks, bats and a warning. It reopens on Monday, and they understand.', skill: 'nerve', odds: 0.1, heat: -6, pay: 0.5 },
    ], beats: ['fire', 'watchman', 'beat_cop', 'rival_men'] }),
  J({ key: 'war_hold', label: 'Hold the corners', cat: 'muscle', war: 'war', from: 1920, to: 2019, crew: [1, 3], roles: ['muscle', 'muscle'], lead: { nerve: 0.6, presence: 0.4 },
    fits: { hotblooded: 0.04, veteran: 0.06, hardened: 0.06, humble: 0.02 }, pay: [0, 400], heat: 8, danger: 0.18, base: 0.6, respect: 6,
    place: {},
    blurb: '{rival} have been strolling their men down {street} in {hood} like they own the sidewalk. The capo wants men on the corners every night until they quit.',
    approaches: [
      { key: 'show', label: 'Stand there in numbers, coats open', hint: 'Let them count you. Let them lose count.', skill: 'presence' },
      { key: 'clubs', label: 'Meet them with ax handles', hint: 'The first night decides everything after.', skill: 'nerve', menace: 3, heat: 4 },
      { key: 'stores', label: 'Go door to door with the shopkeepers', hint: 'Coffee in every store, a word about who is staying, and a pastry you do not refuse.', skill: 'presence', roles: ['talker'], odds: 0.04, heat: -4 },
    ], beats: ['brawl', 'beat_cop', 'press'] }),
  J({ key: 'war_drive', label: 'Drive for the shooters', cat: 'muscle', war: 'war', from: 1920, to: 2019, crew: [0, 1], roles: ['wheelman'], lead: { nerve: 0.5, discretion: 0.5 },
    fits: { veteran: 0.05, plain: 0.05, patient: 0.04 }, pay: [200, 600], heat: 10, danger: 0.2, base: 0.62, respect: 7,
    place: {},
    blurb: 'Two of the family\'s shooters need a driver tonight who won\'t panic at a red light in {hood}. The capo says it\'s you. He doesn\'t say why.',
    approaches: [
      { key: 'wheel', label: 'Keep the engine running and your hands steady', hint: 'Nothing clever. Just don\'t stall it.', skill: 'nerve', roles: ['wheelman'] },
      { key: 'quiet', label: 'A stolen car, swapped plates, a route driven twice', hint: 'Slower to set up, and nobody follows you home.', skill: 'cunning', odds: 0.06, heat: -4 },
    ], beats: ['getaway', 'tail', 'beat_cop'] }),
  J({ key: 'war_snatch', label: 'Take their bagman\'s satchel', cat: 'muscle', war: 'war', from: 1920, to: 2019, crew: [1, 2], roles: ['muscle', 'wheelman'], lead: { nerve: 0.6, cunning: 0.4 },
    fits: { hotblooded: 0.04, veteran: 0.06, sharp: 0.04 }, pay: [1500, 8000], heat: 10, danger: 0.2, base: 0.55, respect: 6, victim: 'enemy',
    place: {},
    blurb: 'Every Friday {victim} walks {rival}\'s collections from their places in {hood} to a bank on {street}, in a satchel with a brass lock.',
    approaches: [
      { key: 'street', label: 'On the street, a gun in his ribs', hint: 'Fast. He\'ll know who sent you before you finish.', skill: 'nerve' },
      { key: 'box', label: 'Box his car in at a light', hint: 'Two cars and a good driver.', skill: 'nerve', roles: ['wheelman'], odds: 0.04 },
      { key: 'teller', label: 'A teller tells you which Friday is the big one', hint: 'Somebody at the bank who owes you, and hates the job.', skill: 'cunning', odds: 0.1, pay: 1.3, need: 'tip' },
    ], beats: ['guards', 'getaway', 'hero', 'seen'] }),
  J({ key: 'war_find', label: 'Find where he sleeps', cat: 'family', war: 'war', from: 1920, to: 2019, crew: [0, 1], roles: ['eyes'], lead: { cunning: 0.7, discretion: 0.3 },
    fits: { patient: 0.06, sharp: 0.05, plain: 0.05 }, pay: [0, 200], heat: 2, danger: 0.08, base: 0.55, respect: 6, victim: 'enemy',
    place: {},
    blurb: '{victim} of {rival} hasn\'t slept at home in weeks. Somebody in {hood} keeps carrying groceries up to a room, a lot of groceries.',
    approaches: [
      { key: 'follow', label: 'Follow the groceries', hint: 'A week on a stoop behind a newspaper, and the same crossword.', skill: 'discretion', roles: ['eyes'] },
      { key: 'pay', label: 'Pay the delivery boy', hint: '$200 and a boy who dreams of being in the life.', skill: 'acumen', cost: 200, odds: 0.08 },
      { key: 'debt', label: 'Ask a family that owes yours', hint: 'Somebody on that block owes you one.', skill: 'cunning', odds: 0.12, need: 'debt' },
    ], beats: ['tail', 'seen'] }),
  // ---------------------------------------------------------------- the crackdown
  J({ key: 'cd_books', label: 'Move the books before the raid', cat: 'paper', war: 'crackdown', from: 1920, to: 2019, crew: [0, 1], roles: ['books', 'wheelman'], lead: { cunning: 0.5, discretion: 0.5 },
    fits: { patient: 0.05, sharp: 0.05, plain: 0.04 }, pay: [0, 200], heat: 0, danger: 0.02, base: 0.7, respect: 5,
    place: {},
    blurb: 'The task force is going through the family\'s places in {hood} one at a time, with a photographer. The ledgers at {place} can\'t be there when they arrive.',
    approaches: [
      { key: 'trunk', label: 'Into the trunk of a car, tonight', hint: 'Simple, if nobody is watching the street. Somebody is always watching the street.', skill: 'discretion' },
      { key: 'church', label: 'Into a church basement', hint: 'A priest whose roof the family paid for. Nobody searches a church.', skill: 'cunning', odds: 0.1, need: 'debt' },
      { key: 'burn', label: 'Burn them in the furnace', hint: 'Nothing to find. Nothing to collect on, either.', skill: 'nerve', odds: 0.15, pay: 0 },
    ], beats: ['tail', 'agents', 'seen'] }),
  J({ key: 'cd_witness', label: 'Talk to a witness', cat: 'fix', war: 'crackdown', from: 1920, to: 2019, crew: [0, 1], roles: ['talker', 'muscle'], lead: { presence: 0.6, nerve: 0.4 },
    fits: { handsome: 0.03, cruel: 0.04, hardened: 0.04, merciful: -0.03 }, pay: [0, 300], heat: 6, danger: 0.06, base: 0.55, respect: 7, victim: 'witness',
    place: {},
    blurb: '{victim} was seen going into the courthouse by the side door, in a hat. The family would like {victim} to develop a poor memory.',
    approaches: [
      { key: 'money', label: 'An envelope and a ticket to Florida', hint: '$1,000. Everybody likes Florida.', skill: 'acumen', cost: 1000, odds: 0.1 },
      { key: 'scare', label: 'Two men outside the building, every night', hint: 'Nobody says a word. Two men in overcoats, smoking, every night.', skill: 'nerve', menace: 4, heat: 3 },
      { key: 'gone', label: 'The witness does not testify', hint: 'Permanently. A dead witness is on the front page, and the feds come to dinner.', skill: 'nerve', honour: -10, menace: 8, heat: 20 },
    ], beats: ['agents', 'seen'] }),
  J({ key: 'cd_tail', label: 'Learn the prosecutor\'s habits', cat: 'family', war: 'crackdown', from: 1920, to: 2019, crew: [0, 1], roles: ['eyes'], lead: { discretion: 0.7, cunning: 0.3 },
    fits: { patient: 0.06, plain: 0.06, sharp: 0.04 }, pay: [0, 0], heat: 3, danger: 0.06, base: 0.6, respect: 8,
    place: {},
    blurb: '{lead} has made the family a life\'s work. The boss wants to know where {lead} eats, where {lead} walks, and when {lead} is alone.',
    approaches: [
      { key: 'walk', label: 'Walk behind for a month', hint: 'A different hat every day, and a cough.', skill: 'discretion' },
      { key: 'doorman', label: 'Pay the doorman', hint: '$200, and by Friday he wants more.', skill: 'acumen', cost: 200, odds: 0.08 },
      { key: 'car', label: 'A different parked car every night', hint: 'If you have a man who can get cars.', skill: 'cunning', roles: ['wheelman'] },
    ], beats: ['agents', 'tail'] }),
  J({ key: 'cd_story', label: 'Give a columnist a story', cat: 'politics', war: 'crackdown', from: 1920, to: 2019, crew: [0, 0], roles: ['talker'], lead: { presence: 0.6, cunning: 0.4 },
    fits: { collegeman: 0.08, handsome: 0.04, sharp: 0.05 }, pay: [0, 0], heat: 2, danger: 0, base: 0.5, respect: 5,
    place: {},
    blurb: 'A columnist at the Evening Ledger would print something unkind about {lead}, if it were true, or true enough to survive lunch.',
    approaches: [
      { key: 'dirt', label: 'Something true about a brother-in-law', hint: 'Everybody has a brother-in-law, and nobody likes him.', skill: 'cunning', odds: 0.05 },
      { key: 'money', label: 'An envelope for the columnist', hint: '$500. Nobody pays a columnist what he thinks he\'s worth.', skill: 'acumen', cost: 500 },
      { key: 'lie', label: 'Something that is not true at all', hint: 'It works until somebody checks, and somebody always checks.', skill: 'presence', odds: -0.05, honour: -4 },
    ], beats: ['press'] }),
  J({ key: 'cd_plant', label: 'Give the task force a present', cat: 'paper', war: 'crackdown', from: 1920, to: 2019, crew: [0, 1], roles: ['eyes', 'books'], lead: { cunning: 0.8, discretion: 0.2 },
    fits: { sharp: 0.06, patient: 0.04, cruel: 0.02 }, pay: [0, 0], heat: 0, danger: 0.05, base: 0.55, respect: 6, victim: 'enemy_venue',
    place: {},
    blurb: '{rival} keep their money and their merchandise at {place} on {street}. The task force doesn\'t know that yet. Wouldn\'t it be a shame?',
    approaches: [
      { key: 'letter', label: 'An unsigned letter to the task force', hint: 'Typed on a public library machine, with a stamp licked by a stranger.', skill: 'cunning' },
      { key: 'cop', label: 'A word in the ear of a detective who owes the family', hint: 'He gets the credit. You get the result.', skill: 'presence', odds: 0.08 },
      { key: 'stash', label: 'Leave something extra there for them to find', hint: 'A gun with a history. It makes a better headline.', skill: 'nerve', odds: -0.05, heat: 4, menace: 2 },
    ], beats: ['agents', 'seen'] }),
  J({ key: 'cd_bail', label: 'Raise bail for the boys', cat: 'hustle', war: 'crackdown', from: 1920, to: 2019, crew: [0, 1], roles: ['talker', 'books'], lead: { acumen: 0.6, presence: 0.4 },
    fits: { generous: 0.05, connected: 0.06, sharp: 0.03 }, pay: [0, 0], heat: 0, danger: 0, base: 0.65, respect: 6,
    place: {},
    blurb: 'Half the crew is in the Halloran lockup waiting on a bail hearing, and the bondsmen want cash, in small bills, today.',
    approaches: [
      { key: 'card', label: 'A card game where the house never loses', hint: 'Steady money from people who can afford to lose it.', skill: 'acumen' },
      { key: 'collect', label: 'Call in every debt on the street at once', hint: 'Fast. The street remembers being squeezed, and who did the squeezing.', skill: 'nerve', menace: 3, heat: 3 },
      { key: 'parish', label: 'A collection at the parish, for the families', hint: 'The priest passes the plate. The widows give, and watch each other do it.', skill: 'presence', honour: 3 },
    ], beats: ['brawl', 'cheat_caught'] }),
  ...MORE_JOBS,
];

export const JOB = Object.fromEntries(JOBS.map((j) => [j.key, j])) as Record<string, JobDef>;

// The premises and the loose ends are written apart from the kinds, and put on them here. A premise's own way in joins the kind's
// approaches, marked as the premise's, so that a job of another premise never shows it. (A kind that is not there is for the
// jobs check to find; the game goes on without it.)
for (const [key, list] of Object.entries(TWISTS)) {
  const def = JOB[key];
  if (!def) continue;
  def.twists = list;
  for (const tw of list) if (tw.approach) def.approaches.push({ ...tw.approach, twist: tw.key });
}
for (const [key, list] of Object.entries(LEADS)) if (JOB[key]) JOB[key].leads = list;

/** The money was too easy. Against what the data above says a job is worth, small work pays about half, the middling a third
 *  or less, and the big scores a fifth down to a tenth. Smooth along the log of the job's own middle, so no job sits on a cliff. */
const PAY_CURVE: [number, number][] = [[2.9, 0.5], [3.5, 0.3], [4.0, 0.19], [4.7, 0.1]];
export function payScale(def: JobDef): number {
  const mid = (def.pay[0] + def.pay[1]) / 2;
  if (mid <= 0) return 1;
  const x = Math.log10(mid);
  if (x <= PAY_CURVE[0][0]) return PAY_CURVE[0][1];
  for (let i = 1; i < PAY_CURVE.length; i++) {
    const [x1, y1] = PAY_CURVE[i];
    if (x <= x1) { const [x0, y0] = PAY_CURVE[i - 1]; return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0); }
  }
  return PAY_CURVE[PAY_CURVE.length - 1][1];
}

// What a man has to put up front for an approach shrinks with what the job pays, or the dearer ways in would never be worth it.
function scaleCosts(def: JobDef) {
  const k = payScale(def);
  if (k >= 1) return;
  for (const a of def.approaches) {
    if (!a.cost || a.cost <= 1) continue;
    const old = a.cost;
    a.cost = Math.max(10, Math.round((old * k) / 10) * 10);
    a.hint = a.hint.split('$' + old.toLocaleString('en-US')).join('$' + a.cost.toLocaleString('en-US'));
  }
}
for (const def of JOBS) scaleCosts(def);

/** More kinds of work, put in once at the start by an edition. */
export function addWork(defs: JobDef[]) {
  for (const def of defs) { if (JOB[def.key]) continue; JOBS.push(def); JOB[def.key] = def; scaleCosts(def); }
}

// ---------------------------------------------------------------- complications

/** What happens on an option: a change to the odds, the take and the heat, and a named consequence. */
export interface BeatFx { mod?: number; pay?: number; heat?: number; fx?: string; end?: 'off' | 'fail' }
export interface BeatOpt {
  key: string; label: string; hint: string;
  skill?: SkillKey; role?: Role; base?: number; cost?: number; need?: 'cover' | 'deniable';
  ok: BeatFx; bad?: BeatFx; okText: string; badText?: string;
}
export interface BeatDef { key: string; title: string; text: string; opts: BeatOpt[]; from?: number; to?: number; ways?: number[]; /** It is about one of the crew, so it needs one. */ crew?: boolean }

const B = (d: BeatDef) => d;

export const BEATS: Record<string, BeatDef> = Object.fromEntries([
  B({ key: 'wrong_cargo', title: 'The wrong load', text: 'The tip said {goods}. The doors swing open on {wrong}, a whole truckload, and nobody in the history of New Harrow has ever wanted to buy it.', opts: [
    { key: 'sell', label: 'Find a buyer anyway', hint: 'Everything has a buyer, somewhere.', skill: 'acumen', base: 0.4, ok: { pay: 0.9 }, bad: { pay: 0.35 }, okText: 'A man in the garment district took the lot, counted it twice with a wet thumb, and asked if there was more.', badText: 'It took a month and a dinner you paid for, and the buyer still complained about the price.' },
    { key: 'dump', label: 'Dump it and walk away', hint: 'No money, no risk.', ok: { pay: 0, heat: -3 }, okText: 'You left it on a side street with the engine running and the keys in it. Some poor bastard\'s problem now.' },
    { key: 'hold', label: 'Sit on it until somebody wants it', hint: 'A garage, a tarpaulin, and patience.', skill: 'cunning', base: 0.5, ok: { pay: 0.8 }, bad: { pay: 0.3, heat: 4 }, okText: 'In the spring a man turned up asking for exactly that, and acted like he was doing you a favour.', badText: 'The landlord of the garage asked what was under the tarpaulin. A week later a detective asked it too, with his hat on.' },
  ] }),
  B({ key: 'beat_cop', title: 'A patrolman on the corner', text: 'A patrolman has planted himself on the corner of {street} to light a cigarette, and from there he can see all of it.', opts: [
    { key: 'wait', label: 'Wait for him to walk on', hint: 'Patience.', skill: 'discretion', base: 0.55, ok: { mod: 0 }, bad: { mod: -0.1, heat: 2 }, okText: 'He finished the cigarette, checked his watch, and walked on. Nobody breathed until he turned the corner.', badText: 'He lit a second one. You went ahead anyway, with a minute you didn\'t have.' },
    { key: 'envelope', label: 'Give him an envelope', hint: '$100. Works on most of them, in the right precinct.', cost: 100, need: 'cover', base: 0.6, ok: { mod: 0.05 }, bad: { heat: 8, mod: -0.05 }, okText: 'He took it, touched his cap, and found something to look at on the other side of the street.', badText: 'He was one of the honest ones, God help you. He wrote down the plate number.' },
    { key: 'drop', label: 'Drop him', hint: 'Nobody shoots a cop in this city and sleeps easy.', skill: 'nerve', base: 0.7, ok: { mod: 0.08, heat: 30, fx: 'cop_shot' }, bad: { mod: -0.2, heat: 35, fx: 'cop_shot' }, okText: 'He went down in the doorway. Every policeman in the city will know the street by morning.', badText: 'It was messy, and he was not alone, and every policeman in the city will know the street by morning.' },
    { key: 'off', label: 'Call it off tonight', hint: 'There will be another night. Maybe.', ok: { end: 'off' }, okText: 'You went home. The crew went home. Somebody said something about the patrolman\'s mother on the stairs.' },
  ] }),
  B({ key: 'driver_fight', title: 'The driver will not let go', text: 'The driver has both hands on the wheel and won\'t take them off. He has five kids, he says, and the company docks a man who loses a load.', opts: [
    { key: 'hit', label: 'Hit him with the gun', hint: 'It ends the argument.', skill: 'nerve', base: 0.75, ok: { mod: 0.05, heat: 3, fx: 'beat_civ' }, bad: { mod: -0.1, heat: 5, fx: 'beat_civ' }, okText: 'One blow. He let go of the wheel.', badText: 'It took three, and he shouted the rosary the whole way through.' },
    { key: 'talk', label: 'Talk him down', hint: 'Tell him it is insured. Tell him about his family.', skill: 'presence', base: 0.45, ok: { mod: 0.05 }, bad: { mod: -0.08 }, okText: 'He got out and sat on the curb with his head in his hands. It was insured, after all.', badText: 'He would not listen. In the end somebody had to pull him out.' },
    { key: 'shoot', label: 'Shoot him', hint: 'A dead civilian is a front-page story.', skill: 'nerve', base: 0.9, ok: { mod: 0.08, heat: 28, fx: 'kill_civ' }, okText: 'It was over before anybody on the street knew it had started. The papers had it the next morning.' },
    { key: 'run', label: 'Leave him and the truck', hint: 'Walk away.', ok: { end: 'fail' }, okText: 'You left him sitting there with his hands on the wheel.' },
  ] }),
  B({ key: 'fence_low', title: 'The fence wants it for a third', text: 'The fence on {street} turns the goods over for a long time, sucking a tooth, and offers a third of what they are worth. It\'s hot, he says. Everything\'s hot. His own mother is hot.', opts: [
    { key: 'take', label: 'Take it', hint: 'Money now.', ok: { pay: 0.5 }, okText: 'He counted it out on a card table, licking his thumb. A third, as promised, and not a nickel over.' },
    { key: 'shop', label: 'Shop it around', hint: 'Somebody pays more. Every week you wait, it gets hotter.', skill: 'acumen', base: 0.5, ok: { pay: 0.95, heat: 2 }, bad: { pay: 0.45, heat: 4 }, okText: 'A buyer in another borough paid nearly full price, and wanted more.', badText: 'Nobody would touch it, and you went back to the first man hat in hand. He took it for less and told you so twice.' },
    { key: 'lean', label: 'Lean on the fence', hint: 'He will pay more. He will remember why.', skill: 'nerve', base: 0.6, ok: { pay: 0.8, fx: 'menace' }, bad: { pay: 0.5, fx: 'menace' }, okText: 'He found more money in the back, in a coffee tin. A fence remembers who leaned on him. He will remember this one.', badText: 'He had friends of his own, two of them in the next room, and the price did not move.' },
    { key: 'family', label: 'Kick it upstairs for the family to move', hint: 'The family has better fences. Less for you; the boss notices.', ok: { pay: 0.6, fx: 'boss_esteem' }, okText: 'The family moved it through its own people. The boss heard who brought it in.' },
  ] }),
  B({ key: 'alarm', title: 'The alarm', text: 'A bell on the wall starts ringing like the end of the world, and it does not stop.', opts: [
    { key: 'grab', label: 'Grab what you can and go', hint: 'Half a score is better than a cell.', ok: { pay: 0.5, mod: 0.1 }, okText: 'Out in four minutes with what was in reach. The first squad car arrived in six.' },
    { key: 'cut', label: 'Find the box and kill it', hint: 'If you have a man who knows alarms.', skill: 'cunning', role: 'mechanic', base: 0.35, ok: { mod: 0.05 }, bad: { mod: -0.25, heat: 5 }, okText: 'He found the box behind a filing cabinet and it stopped mid-ring. You finished the job.', badText: 'He could not find it. You left with nothing and sirens two blocks away.' },
    { key: 'wait', label: 'Get out, wait an hour, come back', hint: 'Cops answer a false alarm once.', skill: 'nerve', base: 0.4, ok: { mod: 0 }, bad: { fx: 'bust' }, okText: 'The cops came, rattled the door, wrote nothing down, and went. You went back in.', badText: 'They came back too. With a flashlight, this time.' },
  ] }),
  B({ key: 'watchman', title: 'A watchman who was not supposed to be there', text: 'An old man in a watchman\'s cap is sitting by the freight door with a thermos and a crossword, and he is wide awake.', opts: [
    { key: 'tie', label: 'Tie him up', hint: 'Nobody gets hurt.', skill: 'nerve', base: 0.7, ok: { mod: 0, fx: 'dread_civ' }, bad: { mod: -0.1, heat: 4, fx: 'seen' }, okText: 'He was polite about it, and asked you to loosen the knot and mind the thermos.', badText: 'He got a look at faces before the hood went on.' },
    { key: 'pay', label: 'Give him a week\'s pay to look away', hint: '$100.', cost: 100, base: 0.75, ok: { mod: 0.03 }, bad: { heat: 6, fx: 'seen' }, okText: 'He took the thermos and went for a long walk around the block.', badText: 'He took the money and then he took your description to the precinct.' },
    { key: 'hit', label: 'Put him down', hint: 'An old man with a cracked skull is a story.', skill: 'nerve', base: 0.9, ok: { mod: 0.05, heat: 8, fx: 'beat_civ' }, okText: 'He went down without a sound. He was still not moving when you left.' },
    { key: 'out', label: 'Get out', hint: 'Another night.', ok: { end: 'off' }, okText: 'You backed out the way you came.' },
  ] }),
  B({ key: 'seen', title: 'Somebody saw a face', text: 'A woman at a window on {street} was looking straight at you, curlers and all, and you had nothing over your face.', opts: [
    { key: 'visit', label: 'Pay her a visit', hint: 'Explain the importance of a bad memory.', skill: 'nerve', base: 0.7, ok: { fx: 'dread_civ' }, bad: { heat: 10, fx: 'dread_civ' }, okText: 'She did not remember anything after that. She told the detective she had been asleep.', badText: 'She went to the precinct the next morning anyway. Some people have no sense.' },
    { key: 'pay', label: 'Send her an envelope', hint: '$300, and a nice word.', cost: 300, base: 0.65, ok: {}, bad: { heat: 6 }, okText: 'She bought a new coat with a fox collar and did not remember a thing.', badText: 'She took the envelope to the precinct.' },
    { key: 'leave', label: 'Let it go', hint: 'Maybe she did not see much.', base: 0.5, ok: {}, bad: { heat: 10, fx: 'witness' }, okText: 'Nobody came asking. Maybe her eyes were bad.', badText: 'A detective came round with a description that was not bad at all. He had the hat right.' },
  ] }),
  B({ key: 'hero', title: 'Somebody wants to be a hero', text: 'A customer in a camel-hair coat has decided this is the moment he has been waiting for his whole life.', opts: [
    { key: 'floor', label: 'Put him on the floor', hint: 'Hard and fast.', skill: 'nerve', base: 0.75, ok: { mod: 0.03, fx: 'beat_civ' }, bad: { mod: -0.15, heat: 6 }, okText: 'He went down, and the rest of the room found the floor without being asked.', badText: 'He fought. It took too long. Somebody got out the back door.' },
    { key: 'talk', label: 'Talk him down', hint: 'Nobody needs to get hurt for the bank\'s money.', skill: 'presence', base: 0.5, ok: { mod: 0.05 }, bad: { mod: -0.12 }, okText: 'He sat down. You thanked him. Afterwards, he told the papers you were polite.', badText: 'He would not sit. He wanted to make a speech. The seconds went by.' },
    { key: 'shoot', label: 'Shoot him', hint: 'The papers will call it murder, because it is.', skill: 'nerve', base: 0.9, ok: { mod: 0.08, heat: 30, fx: 'kill_civ' }, okText: 'One shot. Nobody else in the room moved again.' },
  ] }),
  B({ key: 'guards', title: 'More guards than the tip said', text: 'The tip said two guards. There are four, and one of them is holding a shotgun like a baby.', opts: [
    { key: 'go', label: 'Go anyway', hint: 'Somebody may not come back.', skill: 'nerve', role: 'gun', base: 0.45, ok: { mod: 0, heat: 6, fx: 'shootout' }, bad: { mod: -0.15, heat: 10, fx: 'shootout' }, okText: 'It was loud and it was over in a minute.', badText: 'It went wrong in the way these things go wrong, all at once.' },
    { key: 'wait', label: 'Wait for the next one', hint: 'Two weeks, and the tip gets older.', skill: 'cunning', base: 0.6, ok: { mod: 0, fx: 'delay' }, bad: { mod: -0.1, fx: 'delay' }, okText: 'Two weeks later there were two guards, as promised.', badText: 'Two weeks later they had changed the schedule.' },
    { key: 'off', label: 'Call it off', hint: 'Walk away.', ok: { end: 'off' }, okText: 'Nobody argued. Somebody said the tipster was a dead man, and nobody argued that either.' },
  ] }),
  B({ key: 'getaway', title: 'The car', text: 'The getaway car is boxed in by a bread truck, and there are sirens somewhere behind you.', opts: [
    { key: 'wheel', label: 'Let the wheelman find a way', hint: 'Over the curb and the wrong way up a one-way street.', skill: 'nerve', role: 'wheelman', base: 0.4, ok: { mod: 0.05 }, bad: { mod: -0.15, fx: 'arrest_one' }, okText: 'He went over the curb, through a gas station and the wrong way up {street}. Nobody followed.', badText: 'He tried. One of you did not make it into the car.' },
    { key: 'foot', label: 'Split up on foot', hint: 'Into the subway, into the crowd.', skill: 'discretion', base: 0.55, ok: { pay: 0.8 }, bad: { pay: 0.7, fx: 'arrest_one' }, okText: 'Four men walked into four different subway entrances with four bags.', badText: 'One of you walked straight into a patrolman.' },
    { key: 'take', label: 'Take a car at gunpoint', hint: 'A taxi, a family sedan, whatever stops.', skill: 'nerve', base: 0.7, ok: { heat: 8, fx: 'dread_civ' }, bad: { heat: 12, fx: 'arrest_one' }, okText: 'A cab driver gave up his cab and went home to tell his wife about it.', badText: 'The cab driver had a tyre iron.' },
  ] }),
  B({ key: 'split', title: 'A bigger end', text: '{crew1} counted the take twice, lips moving, and has decided his end is too small. He says so in front of the others.', opts: [
    { key: 'give', label: 'Give it to him', hint: 'Out of your end. He will remember it, both ways.', ok: { pay: 0.85, fx: 'crew1_bond' }, okText: 'You gave it to him. The others watched you give it.' },
    { key: 'refuse', label: 'Refuse', hint: 'A deal is a deal.', skill: 'presence', base: 0.6, ok: { fx: 'crew1_slight' }, bad: { fx: 'crew1_grudge' }, okText: 'He let it go. You saw him decide to.', badText: 'He let it go out loud. He has not let it go anywhere else.' },
    { key: 'hide', label: 'Take it out of his hide', hint: 'Teach the whole crew a lesson.', skill: 'nerve', base: 0.75, ok: { fx: 'crew1_beaten' }, bad: { fx: 'crew1_beaten' }, okText: 'He did not ask again. Nobody else will either.', badText: 'He did not ask again. Nobody else will either.' },
  ] }),
  B({ key: 'heat_after', title: 'The crime of the year', text: 'The morning papers are calling it the crime of the year. There are detectives on every corner of {hood}, and the take is still in a closet behind the winter coats.', opts: [
    { key: 'lie', label: 'Lie low, spend nothing', hint: 'Nobody buys a car. Nobody buys a fur. For a year.', skill: 'discretion', base: 0.7, ok: { heat: -8 }, bad: { heat: -2, fx: 'arrest_one' }, okText: 'Nobody spent a dollar. A year later, everybody was rich.', badText: 'Somebody bought his wife a Cadillac. Somebody always does.' },
    { key: 'spend', label: 'Spend it', hint: 'You earned it. The detectives will notice.', ok: { heat: 8, fx: 'standing' }, okText: 'New suits, a car, a round for the whole bar. The street noticed. So did the bureau.' },
    { key: 'upstairs', label: 'Kick a share upstairs', hint: 'The family owns cops. Less for you.', ok: { pay: 0.8, heat: -6, fx: 'boss_esteem' }, okText: 'The family took its share and the detectives found somewhere else to stand.' },
  ] }),
  B({ key: 'owner_back', title: 'The owner came back', text: 'The owner of the car has come out of the restaurant early, still chewing, and is standing on the sidewalk looking at you.', opts: [
    { key: 'drive', label: 'Drive', hint: 'Now.', skill: 'nerve', role: 'wheelman', base: 0.7, ok: {}, bad: { heat: 4, fx: 'seen' }, okText: 'Gone before he got his mouth open.', badText: 'He got the plate number.' },
    { key: 'talk', label: 'Tell him it is a repossession', hint: 'Look bored, show a piece of paper.', skill: 'presence', base: 0.5, ok: { mod: 0.05 }, bad: { heat: 4, fx: 'seen' }, okText: 'He apologised for being behind on the payments.', badText: 'He had paid cash for it, he said, and he started shouting.' },
    { key: 'hit', label: 'Hit him', hint: 'He will not stop you.', skill: 'nerve', base: 0.85, ok: { heat: 4, fx: 'beat_civ' }, okText: 'He sat down on the sidewalk and held his jaw.' },
  ] }),
  B({ key: 'hard_case', title: 'He will not pay', text: '{victim} looks at you across his kitchen table and says he doesn\'t have it, he won\'t have it, and you can do what you like. His coffee goes cold.', opts: [
    { key: 'hurt', label: 'Put him in the hospital', hint: 'The street will hear.', skill: 'nerve', base: 0.85, ok: { pay: 0.6, heat: 4, fx: 'beat_victim' }, okText: 'His wife paid what she could find while he was still in the hospital.' },
    { key: 'family', label: 'Talk about his family', hint: 'Fear for the children works when fear for himself does not.', skill: 'presence', base: 0.7, ok: { pay: 1, fx: 'dread_victim' }, bad: { pay: 0.4, fx: 'dread_victim' }, okText: 'He found it. He found all of it. He will never look at you the same way.', badText: 'He found some of it, and a lawyer.' },
    { key: 'forgive', label: 'Give him another month', hint: 'Mercy. People see it.', ok: { pay: 0.3, fx: 'mercy' }, okText: 'He cried. In a month he paid every cent, and told everyone on the block what kind of man you are.' },
  ] }),
  B({ key: 'sob_story', title: 'His wife answers the door', text: 'His wife answers the door with a baby on her hip. Behind her you can see an empty table and a cold stove.', opts: [
    { key: 'hard', label: 'Take it anyway', hint: 'A debt is a debt.', ok: { pay: 1, fx: 'hard' }, okText: 'You took the rent money from the coffee can. She watched you take it.' },
    { key: 'soft', label: 'Leave them the rent', hint: 'Take half. The family owes you a kindness now.', ok: { pay: 0.5, fx: 'mercy' }, okText: 'You left the rent on the table. They will not forget it, and neither will the street.' },
    { key: 'later', label: 'Come back next month', hint: 'And mean it.', ok: { pay: 0.25, fx: 'mercy' }, okText: 'You came back next month. He had most of it.' },
  ] }),
  B({ key: 'brawl', title: 'It turns into a brawl', text: 'Somebody threw a chair over a remark about somebody\'s sister, and now everybody is throwing chairs.', opts: [
    { key: 'fight', label: 'Wade in', hint: 'The street will talk about it either way.', skill: 'nerve', role: 'muscle', base: 0.6, ok: { mod: 0.05, fx: 'menace' }, bad: { mod: -0.1, fx: 'hurt_crew' }, okText: 'When it was over, your people were the ones standing.', badText: 'When it was over, one of your people was not standing.' },
    { key: 'pull', label: 'Pull your people out', hint: 'Let it burn out.', ok: { mod: -0.08 }, okText: 'You went out the side door and came back an hour later. Some of the money was gone.' },
    { key: 'gun', label: 'Show a gun', hint: 'It stops brawls. It starts other things.', skill: 'nerve', base: 0.8, ok: { mod: 0.05, heat: 6, fx: 'menace' }, bad: { heat: 10, fx: 'arrest_one' }, okText: 'The room went very quiet.', badText: 'The room went quiet, and then somebody called the precinct.' },
  ] }),
  B({ key: 'press', title: 'A reporter', text: 'A reporter from {paper} has been asking questions on {street}, press card in his hatband, and writing the answers down.', opts: [
    { key: 'pay', label: 'Buy him a very good lunch', hint: '$300. Some of them take it.', cost: 300, base: 0.55, ok: {}, bad: { heat: 6 }, okText: 'He wrote about a fire in another borough instead.', badText: 'He put the lunch in the story.' },
    { key: 'scare', label: 'Scare him off', hint: 'A reporter who is frightened sometimes writes louder.', skill: 'nerve', base: 0.5, ok: { fx: 'menace' }, bad: { heat: 12, fx: 'outrage' }, okText: 'He decided the story was not worth it.', badText: 'His editor ran it on the front page with a photograph of his broken glasses.' },
    { key: 'ignore', label: 'Ignore him', hint: 'Papers forget.', ok: { heat: 4 }, okText: 'He wrote it. It ran on page eleven. Some people read page eleven.' },
  ] }),
  B({ key: 'hijackers', title: 'Somebody else wants the load', text: 'A car has pulled across the road ahead, and three men are getting out of it. They want what you are carrying.', opts: [
    { key: 'fight', label: 'Shoot it out', hint: 'Somebody is going to die on this road.', skill: 'nerve', role: 'gun', base: 0.5, ok: { mod: 0.05, heat: 10, fx: 'shootout' }, bad: { mod: -0.3, heat: 10, fx: 'shootout' }, okText: 'It was over in a minute. You kept the load.', badText: 'It was over in a minute. You did not keep the load.' },
    { key: 'give', label: 'Give it to them', hint: 'Nobody dies for somebody else\'s whisky.', ok: { end: 'fail' }, okText: 'They took it. You will find out who they were.' },
    { key: 'name', label: 'Tell them whose load it is', hint: 'A name can stop a gun. Sometimes.', skill: 'presence', base: 0.55, ok: { mod: 0.05 }, bad: { end: 'fail' }, okText: 'They heard the name, looked at each other, and got back in their car.', badText: 'They had heard the name. They did not care.' },
  ] }),
  B({ key: 'stickup', title: 'Stockings over their faces', text: 'Two men with stockings over their faces walk into the game with sawn-off shotguns and ask, very politely, for the pot.', opts: [
    { key: 'pay', label: 'Let them take the pot', hint: 'Money is replaceable. The players are not.', ok: { pay: 0.4, fx: 'standing-' }, okText: 'They took it and backed out. The players went home and told the story, and by Sunday there were six gunmen and the shotguns were bigger.' },
    { key: 'fight', label: 'Go for the gun under the table', hint: 'Your game, your rules.', skill: 'nerve', role: 'muscle', base: 0.45, ok: { mod: 0.05, fx: 'menace' }, bad: { pay: 0.4, fx: 'hurt_crew' }, okText: 'One of them ran. The other one did not get the chance.', badText: 'They had expected it. Somebody took a load of buckshot in the leg.' },
    { key: 'later', label: 'Let them go, and find them later', hint: 'Everyone in this city has a mother.', skill: 'cunning', base: 0.55, ok: { pay: 0.7, fx: 'menace' }, bad: { pay: 0.4 }, okText: 'A week later you knew their names. A week after that, you had the money back, with interest.', badText: 'They were from out of town, and they stayed there.' },
  ] }),
  B({ key: 'cheat_caught', title: 'A player says the game is crooked', text: 'A dentist who has lost four hundred dollars stands up and says, to the whole room and the ceiling, that the dealer is cheating.', opts: [
    { key: 'out', label: 'Throw him out', hint: 'He loses his money and his hat.', skill: 'nerve', base: 0.7, ok: { fx: 'menace' }, bad: { mod: -0.1, heat: 4 }, okText: 'He went down the stairs faster than he came up.', badText: 'He went straight to the precinct.' },
    { key: 'refund', label: 'Give him his money back', hint: 'Keep the room calm.', ok: { pay: 0.75 }, okText: 'You gave it back with an apology. The game went on.' },
    { key: 'example', label: 'Make an example of him', hint: 'Nobody accuses the house again.', skill: 'nerve', base: 0.85, ok: { heat: 4, fx: 'beat_civ' }, okText: 'Nobody accused the house of anything again.' },
  ] }),
  B({ key: 'fighter_balks', title: 'He wants out', text: '{victim} sends word that he cannot do it. His conscience, he says. His mother.', opts: [
    { key: 'more', label: 'Pay him more', hint: '$500 for his conscience.', cost: 500, base: 0.7, ok: {}, bad: { pay: 0.3 }, okText: 'His conscience cost five hundred dollars.', badText: 'He took the money and did it anyway, but badly. The bookmakers noticed.' },
    { key: 'remind', label: 'Remind him', hint: 'Of his mother, since he mentioned her.', skill: 'nerve', base: 0.75, ok: { fx: 'dread_victim' }, bad: { heat: 6, fx: 'witness' }, okText: 'He remembered his mother.', badText: 'He remembered his mother, and the district attorney.' },
    { key: 'hedge', label: 'Bet both ways', hint: 'Safer, smaller.', skill: 'cunning', base: 0.7, ok: { pay: 0.5 }, bad: { pay: 0.2 }, okText: 'Less money. No risk.', badText: 'You hedged into a loss.' },
    { key: 'off', label: 'Call off the bets', hint: 'Walk away.', ok: { end: 'off' }, okText: 'You called the bets off. Somebody lost a deposit.' },
  ] }),
  B({ key: 'tail', title: 'A car behind you', text: 'A grey sedan has been three cars behind you for twenty blocks. It has two men in it, and they are not talking to each other.', opts: [
    { key: 'lose', label: 'Lose it', hint: 'Back streets, a garage with two doors.', skill: 'cunning', role: 'wheelman', base: 0.5, ok: {}, bad: { fx: 'bust' }, okText: 'In through the front of a parking garage, out through the back. Gone.', badText: 'They were better at this than you were.' },
    { key: 'stop', label: 'Pull over and see', hint: 'If they are cops, you are carrying.', skill: 'nerve', base: 0.5, ok: { mod: 0.05 }, bad: { fx: 'bust' }, okText: 'They drove past. Two salesmen, lost.', badText: 'They were cops.' },
    { key: 'dump', label: 'Dump the load', hint: 'A storm drain, a vacant lot.', ok: { pay: 0, heat: -4 }, okText: 'You dumped it. When they pulled you over at the bridge, the car was empty.' },
  ] }),
  B({ key: 'welcher', title: 'A big bettor will not pay', text: 'A man who bet four thousand dollars he did not have on the wrong fighter has gone to his brother-in-law\'s in Jersey.', opts: [
    { key: 'lean', label: 'Go to Jersey', hint: 'Find him.', skill: 'nerve', base: 0.65, ok: { pay: 1.1, heat: 3, fx: 'menace' }, bad: { pay: 0.6 }, okText: 'You found him in his brother-in-law\'s basement. He found the money.', badText: 'The brother-in-law had friends.' },
    { key: 'carry', label: 'Carry him, at the vig', hint: 'He pays every week for the rest of his life.', skill: 'acumen', base: 0.8, ok: { pay: 0.8, fx: 'debtor' }, okText: 'He pays every Friday now. He will be paying for a long time.' },
    { key: 'write', label: 'Write it off', hint: 'Bad debt, bad week.', ok: { pay: 0.6 }, okText: 'You wrote it off. Everybody on the block knows he got away with it.' },
  ] }),
  B({ key: 'coastguard', title: 'A cutter in the fog', text: 'A Coast Guard cutter comes out of the fog with its searchlight on, five hundred yards off the bow.', opts: [
    { key: 'run', label: 'Run for it', hint: 'Faster boat, darker night.', skill: 'nerve', role: 'wheelman', base: 0.55, ok: {}, bad: { fx: 'bust' }, okText: 'You opened the throttles and the fog closed behind you.', badText: 'They had a faster boat than anyone said.' },
    { key: 'dump', label: 'Dump the cases over the side', hint: 'No load, no charge.', ok: { pay: 0, heat: -3 }, okText: 'A thousand cases went over the side. You were fishing, you told them.' },
    { key: 'pay', label: 'Pay the boarding officer', hint: '$400 in a cigar box.', cost: 400, base: 0.6, ok: {}, bad: { fx: 'bust' }, okText: 'He took the cigar box and found nothing on board.', badText: 'He was new, and earnest.' },
  ] }),
  B({ key: 'fire', title: 'There are people upstairs', text: 'There is a light on in the apartment over {place}. Somebody is home.', opts: [
    { key: 'warn', label: 'Get them out first', hint: 'Bang on the door, shout fire. It costs time.', ok: { pay: 0.8, heat: 2, fx: 'honour' }, okText: 'You banged on the door until a family came down the stairs in their coats. Then the fire started.' },
    { key: 'go', label: 'Go ahead', hint: 'It is their lookout.', base: 0.5, ok: { mod: 0.05 }, bad: { heat: 30, fx: 'civ_die' }, okText: 'They got out by the fire escape. It was close.', badText: 'They did not all get out.' },
    { key: 'off', label: 'Call it off', hint: 'Another night.', ok: { end: 'off' }, okText: 'You went home and slept with the light on.' },
  ] }),
  B({ key: 'buyer_cop', title: 'The buyer', text: 'The buyer is too friendly, his shoes are too clean, and he keeps asking who your boss is.', opts: [
    { key: 'walk', label: 'Walk away', hint: 'No deal. No risk.', ok: { end: 'fail', heat: -2 }, okText: 'You said you had to make a call, and never came back.' },
    { key: 'test', label: 'Test him', hint: 'Make him do something a cop cannot do.', skill: 'cunning', base: 0.55, ok: { mod: 0.05 }, bad: { fx: 'bust' }, okText: 'He passed. He was just nervous. The deal went through.', badText: 'He passed the test. He was still a cop.' },
    { key: 'sell', label: 'Sell anyway', hint: 'Probably fine.', base: 0.55, ok: {}, bad: { fx: 'bust' }, okText: 'Probably fine, it turned out. You checked the mirror all the way home.', badText: 'It was not fine.' },
  ] }),
  B({ key: 'inspector', title: 'An honest inspector', text: 'One of the city inspectors has noticed that the same six companies take turns bidding low, and he has started a file.', opts: [
    { key: 'dirt', label: 'Find something on him', hint: 'Every man has something.', skill: 'cunning', base: 0.55, ok: {}, bad: { heat: 6 }, okText: 'He had a sister in a hospital that cost money. The file went away.', badText: 'There was nothing. He was honest all the way down.' },
    { key: 'over', label: 'Go over his head', hint: 'His boss takes envelopes.', need: 'cover', base: 0.65, ok: {}, bad: { heat: 6 }, okText: 'He was transferred to the Bureau of Weights and Measures.', badText: 'His boss did not take envelopes from you.' },
    { key: 'ignore', label: 'Ignore him', hint: 'One man with a file.', ok: { heat: 5 }, okText: 'He kept his file. Files have a way of ending up on a prosecutor\'s desk.' },
  ] }),
  B({ key: 'honest_man', title: 'He sends it back', text: 'The envelope comes back in the mail, unopened, with a note in a careful hand: "I think you sent this by mistake."', opts: [
    { key: 'dirt', label: 'Find out where he goes on Saturdays', hint: 'Every man has a Saturday.', skill: 'cunning', base: 0.5, ok: {}, bad: { heat: 4 }, okText: 'He went to a hotel in the afternoons, and not alone. The violations stopped.', badText: 'He went to his daughter\'s recitals.' },
    { key: 'scare', label: 'Scare him', hint: 'Honest men frighten too.', skill: 'nerve', base: 0.5, ok: { fx: 'menace' }, bad: { heat: 10, fx: 'outrage' }, okText: 'He asked for a transfer.', badText: 'He went to the newspapers.' },
    { key: 'leave', label: 'Leave him be', hint: 'Live with the violations.', ok: { end: 'fail' }, okText: 'You let him be. He fines you every month, honestly.' },
  ] }),
  B({ key: 'rival_men', title: 'They were waiting', text: 'There are men inside {place}, with the lights off. They were expecting somebody.', opts: [
    { key: 'fight', label: 'Go in anyway', hint: 'It turns a message into a war.', skill: 'nerve', role: 'muscle', base: 0.5, ok: { mod: 0.05, heat: 6, fx: 'shootout' }, bad: { mod: -0.2, heat: 8, fx: 'shootout' }, okText: 'It was short. You delivered the message, and then some.', badText: 'It was short, and it went their way.' },
    { key: 'run', label: 'Get out', hint: 'Live to throw another brick.', ok: { end: 'fail' }, okText: 'You were around the corner before anybody came out.' },
    { key: 'later', label: 'Come back in a week', hint: 'They cannot wait every night.', skill: 'discretion', base: 0.6, ok: { fx: 'delay' }, bad: { mod: -0.1, fx: 'delay' }, okText: 'They could not wait every night.', badText: 'They waited every night.' },
  ] }),
  B({ key: 'ambush', title: 'A car pulls alongside', text: 'At a light on {street}, a car pulls up alongside the boss\'s car, too close, and the back window is coming down.', opts: [
    { key: 'floor', label: 'Floor it', hint: 'Through the red light.', skill: 'nerve', base: 0.6, ok: { fx: 'boss_saved' }, bad: { fx: 'boss_hurt' }, okText: 'You went through the red light with the horn down. The shots hit the car behind you. The boss has not stopped looking at you since.', badText: 'You went through the light, but not fast enough. The boss is in the hospital, alive.' },
    { key: 'cover', label: 'Throw yourself across him', hint: 'Your body, his life.', skill: 'nerve', base: 0.75, ok: { fx: 'boss_life' }, bad: { fx: 'boss_life_hurt' }, okText: 'You took the boss down behind the seat. The glass went everywhere and none of it hit him. He owes you his life now, and he knows it.', badText: 'You took the boss down behind the seat, and a bullet with you. He owes you his life, and you have a scar to show for it.' },
    { key: 'shoot', label: 'Shoot first', hint: 'The gun under the seat.', skill: 'nerve', role: 'gun', base: 0.5, ok: { fx: 'boss_saved', heat: 10 }, bad: { fx: 'boss_hurt', heat: 10 }, okText: 'You fired first. The other car went up on the curb. The boss told the story at the table for years.', badText: 'You both fired. Everybody missed except them.' },
  ] }),
  B({ key: 'bodyguard', title: 'He is not alone', text: '{victim} is not alone tonight. A man the size of a door is standing beside him with his coat open.', opts: [
    { key: 'both', label: 'Take them both', hint: 'Two men, two bullets each. Somebody may shoot back.', skill: 'nerve', role: 'gun', base: 0.5, ok: { mod: 0.02, heat: 8, fx: 'shootout' }, bad: { mod: -0.2, heat: 10, fx: 'shootout' }, okText: 'It was over before the bodyguard got his hand inside his coat.', badText: 'The bodyguard got his hand inside his coat.' },
    { key: 'wait', label: 'Wait for the bodyguard to go for the car', hint: 'Every bodyguard goes for the car eventually.', skill: 'discretion', base: 0.55, ok: { mod: 0.06 }, bad: { mod: -0.1, fx: 'seen' }, okText: 'He went for the car. You had forty seconds, and needed ten.', badText: 'He went for the car, and looked back.' },
    { key: 'off', label: 'Another night', hint: 'He will not have a bodyguard every night.', ok: { end: 'off' }, okText: 'You went home. The capo was not pleased, and did not say so.' },
  ] }),
  B({ key: 'agents', title: 'The grey Ford', text: 'There is a grey Ford parked across from {place}, with two men in it who are not reading their newspapers.', opts: [
    { key: 'lose', label: 'Lose them first', hint: 'Back streets, a subway with two exits.', skill: 'cunning', role: 'wheelman', base: 0.5, ok: { mod: 0.03 }, bad: { mod: -0.08, heat: 6, fx: 'seen' }, okText: 'Down into the subway at one end and up at the other. The Ford sat there until midnight.', badText: 'They were better at it than you.' },
    { key: 'go', label: 'Do it under their noses', hint: 'They are watching the door, not the alley.', skill: 'nerve', base: 0.45, ok: { mod: 0.02 }, bad: { fx: 'arrest_one', heat: 8 }, okText: 'They were watching the door. You used the alley.', badText: 'They were watching the alley too.' },
    { key: 'off', label: 'Not with them there', hint: 'Another week.', ok: { fx: 'delay' }, okText: 'You came back the next week. The Ford was gone.' },
  ] }),
  // ---- things that can go wrong on any job at all
  B({ key: 'nerves', title: 'Cold feet', text: '{crew1} has gone grey in the face and keeps looking at his watch. His hands are shaking so badly he has put them in his pockets, and the others have noticed.', opts: [
    { key: 'calm', label: 'Talk him through it', hint: 'A hand on the shoulder, a quiet word.', skill: 'presence', base: 0.6, ok: { mod: 0.03, fx: 'crew1_bond' }, bad: { mod: -0.1 }, okText: 'You talked to him low and slow about nothing, about the fights, about his mother, until his hands came out of his pockets steady.', badText: 'He nodded at everything you said and was still shaking when it started. It showed.' },
    { key: 'send', label: 'Send him home', hint: 'One man short. He will know why.', ok: { mod: -0.05, fx: 'crew1_slight' }, okText: 'He went home without a word. The rest of you did it one man short.' },
    { key: 'go', label: 'Go anyway', hint: 'Fear is just fear.', skill: 'nerve', role: 'muscle', base: 0.5, ok: { mod: 0 }, bad: { mod: -0.15, fx: 'hurt_crew' }, okText: 'He was fine once it started. They usually are.', badText: 'He froze at exactly the wrong moment.' },
  ] }),
  B({ key: 'kid_bike', title: 'A boy on a bicycle', text: 'A boy of about ten on a bicycle has stopped on the corner of {street} and is watching everything you do with enormous interest.', opts: [
    { key: 'coin', label: 'Give him a dollar to ride on', hint: 'A dollar, and a wink.', cost: 1, ok: { mod: 0 }, okText: 'He took the dollar and rode off whistling. He will never forget your face, and he will never tell a soul.' },
    { key: 'scare', label: 'Scare him off', hint: 'One look.', skill: 'nerve', base: 0.7, ok: { mod: 0 }, bad: { fx: 'seen' }, okText: 'He went white and pedalled away so fast his cap fell off.', badText: 'He pedalled away, straight to his mother, who straight away told a policeman.' },
    { key: 'ignore', label: 'Ignore him', hint: 'He is ten.', base: 0.6, ok: {}, bad: { fx: 'seen' }, okText: 'He got bored and went home for his supper.', badText: 'He is ten, and he described you to the detective better than a grown man would have.' },
  ] }),
  B({ key: 'downpour', title: 'The rain', text: 'The sky opened at the worst possible moment. It is coming down so hard you cannot see the end of {street}, and the gutters are running like rivers.', opts: [
    { key: 'use', label: 'Use it', hint: 'Nobody looks out of a window in rain like this.', skill: 'cunning', base: 0.6, ok: { mod: 0.08 }, bad: { mod: -0.05 }, okText: 'Nobody looked out of a window. Nobody heard a thing. It was the best cover you ever had, and it was free.', badText: 'Somebody slipped on the wet steps, loudly.' },
    { key: 'wait', label: 'Wait for it to pass', hint: 'Another night.', ok: { fx: 'delay' }, okText: 'You sat in the car and watched the rain, and then went home.' },
    { key: 'go', label: 'Go as planned', hint: 'Wet is just wet.', ok: { mod: 0 }, okText: 'You went as planned and were soaked to the skin, and it went as planned.' },
  ] }),
  B({ key: 'priest_passing', title: 'A face from the parish', text: 'A priest is coming up {street} under an umbrella: the one who married you. He has seen you. He is lifting a hand to wave.', opts: [
    { key: 'walk', label: 'Walk him to the corner', hint: 'Two minutes of small talk. The work waits.', skill: 'presence', base: 0.65, ok: { mod: 0 }, bad: { mod: -0.06 }, okText: 'He talked about the roof all the way to the corner, and blessed you, and went on. Nobody else saw.', badText: 'He talked about the roof for twenty minutes. By the time you got back, the moment was gone, and so was some of the nerve.' },
    { key: 'turn', label: 'Turn your back', hint: 'He may think he was mistaken.', base: 0.55, ok: {}, bad: { fx: 'seen' }, okText: 'He lowered his hand, uncertain, and went on.', badText: 'He was not mistaken. He mentioned it, innocently, to a parishioner who mentioned it, less innocently, to a detective.' },
    { key: 'off', label: 'Not tonight, not with him here', hint: 'Superstition, maybe.', ok: { fx: 'delay' }, okText: 'You went to the next Mass, and did it the week after.' },
  ] }),
  B({ key: 'wrong_door', title: 'The wrong door', text: 'The address was wrong. Behind this door a family is eating dinner: a man, a woman, three children and a grandmother, all with forks halfway to their mouths.', opts: [
    { key: 'sorry', label: 'Apologise and back out', hint: 'Hat off. Very polite.', skill: 'presence', base: 0.6, ok: { mod: -0.02 }, bad: { fx: 'seen' }, okText: 'You took your hat off and apologised in the old language and backed out. The grandmother said something very rude. The right door was next door.', badText: 'You apologised and backed out. The grandmother had a very good memory for faces.' },
    { key: 'scare', label: 'Make sure they forget', hint: 'A word to the father, at the door.', skill: 'nerve', base: 0.75, ok: { fx: 'dread_civ', heat: 2 }, bad: { fx: 'witness' }, okText: 'You told the father, very quietly, what a good memory he did not have. He agreed.', badText: 'The father was a fireman, and not frightened of anybody.' },
    { key: 'off', label: 'Call it off', hint: 'Too many people have seen you.', ok: { end: 'off' }, okText: 'You went home. Somebody will hear about the wrong door.' },
  ] }),
  B({ key: 'dog', title: 'The dog', text: 'A dog the size of a calf has come out from under the loading dock behind {place}, and it does not like you at all.', opts: [
    { key: 'meat', label: 'Feed it', hint: 'Somebody brought sandwiches.', skill: 'cunning', base: 0.6, ok: { mod: 0.03 }, bad: { mod: -0.08, fx: 'hurt_crew' }, okText: 'It ate two salami sandwiches and followed you around for the rest of the night like an old friend.', badText: 'It ate the sandwich and then it ate some of somebody\'s leg.' },
    { key: 'shoot', label: 'Shoot it', hint: 'One shot. The whole block awake.', skill: 'nerve', base: 0.85, ok: { mod: 0, heat: 4 }, okText: 'One shot, and every light on the block came on, and you had four minutes instead of twenty.' },
    { key: 'back', label: 'Back away slowly', hint: 'Another night, another way in.', ok: { fx: 'delay' }, okText: 'You backed away very slowly, and came back the next week with a steak.' },
  ] }),
  B({ key: 'roadblock', title: 'The radio', text: 'The car radio says the police have roadblocks on every bridge out of {hood} tonight, looking for somebody else entirely.', opts: [
    { key: 'wait', label: 'Wait until they find him', hint: 'Another night.', ok: { fx: 'delay' }, okText: 'They caught him in the morning, whoever he was. You did it the week after.' },
    { key: 'back', label: 'Take the back way', hint: 'Through the rail yards. A good driver knows it.', skill: 'nerve', role: 'wheelman', base: 0.55, ok: { mod: 0.03 }, bad: { mod: -0.1, fx: 'arrest_one' }, okText: 'Through the rail yards with the lights off, bumping over the ties, and out on the far side laughing.', badText: 'The rail yards had a roadblock too.' },
    { key: 'go', label: 'Go through the roadblock', hint: 'They are looking for somebody else.', skill: 'presence', base: 0.55, ok: { mod: 0 }, bad: { heat: 8, fx: 'seen' }, okText: 'The patrolman shone his torch in your face, saw a man going home to his family, and waved you on.', badText: 'The patrolman shone his torch in your face, took your name, and wrote it down, just in case.' },
  ] }),
  B({ key: 'old_face', title: 'Somebody from the block', text: 'There is a woman here who used to live on your mother\'s landing. She is looking straight at you with her mouth open.', opts: [
    { key: 'nod', label: 'Nod, and put a finger to your lips', hint: 'She has known you since you were a baby.', skill: 'presence', base: 0.7, ok: {}, bad: { fx: 'witness' }, okText: 'She nodded back, once, and crossed herself, and walked on. She will take it to her grave.', badText: 'She told her daughter, who told her husband, who was a court officer.' },
    { key: 'pay', label: 'An envelope for her trouble', hint: '$200.', cost: 200, base: 0.85, ok: {}, bad: { heat: 4 }, okText: 'An envelope went under her door that night, with a holy card in it. She understood both.', badText: 'She sent it back, with the holy card.' },
    { key: 'visit', label: 'Visit her afterwards', hint: 'A cake, and a reminder about her grandchildren.', skill: 'nerve', base: 0.85, ok: { fx: 'dread_civ' }, okText: 'You sat in her kitchen and ate her cake and asked about her grandchildren, all of them, by name.' },
  ] }),
  B({ key: 'drunk', title: 'One of the crew is drunk', text: '{crew1} turned up drunk. Not falling-down drunk: singing drunk, which is worse.', opts: [
    { key: 'coffee', label: 'Coffee, and another night', hint: 'The work waits for him to sober up.', ok: { fx: 'delay' }, okText: 'Three pots of coffee, a cold shower, and a lecture. You did it the week after.' },
    { key: 'without', label: 'Do it without him', hint: 'One man short. He will be humiliated.', ok: { mod: -0.06, fx: 'crew1_slight' }, okText: 'You locked him in the car and did it without him. He woke up ashamed, and resentful, which is the usual order.' },
    { key: 'take', label: 'Bring him anyway', hint: 'Some men work better with a drink in them. Not many.', skill: 'nerve', base: 0.45, ok: { mod: 0 }, bad: { mod: -0.12, fx: 'seen' }, okText: 'He sobered up in about a second when it started, the way they do.', badText: 'He started singing again in the middle of it.' },
  ] }),
  B({ key: 'flat', title: 'A flat tyre', text: 'The car has a flat half a block from {place}, and nobody thought to bring a spare.', opts: [
    { key: 'steal', label: 'Take another car', hint: 'There is a Buick on {street} with the window open.', skill: 'nerve', role: 'wheelman', base: 0.7, ok: { mod: 0, heat: 2 }, bad: { heat: 5, fx: 'seen' }, okText: 'The Buick started on the second try. Its owner will find it in a week, in another borough, with a full tank, which is more than it had.', badText: 'The Buick belonged to a detective, who was at the window.' },
    { key: 'walk', label: 'Do it on foot', hint: 'Slower out. Riskier.', base: 0.6, ok: { mod: -0.03 }, bad: { mod: -0.1 }, okText: 'You walked out with it in a laundry bag, past two policemen who wished you good evening.', badText: 'It is a long way on foot when everybody is looking for you.' },
    { key: 'wait', label: 'Fix it and come back', hint: 'Another night.', ok: { fx: 'delay' }, okText: 'You came back a week later with two spares.' },
  ] }),
  ...MORE_BEATS,
].map((b) => [b.key, b]));

/** Complications that can come up on any job, whatever it is. */
export const ANY_BEATS = ['nerves', 'kid_bike', 'downpour', 'priest_passing', 'wrong_door', 'dog', 'roadblock', 'old_face', 'drunk', 'flat'];

/** What a load turns out to be. */
export const GOODS = ['furs', 'Swiss watches', 'Scotch in bond', 'cigarettes', 'nylons', 'radios', 'men\'s suits', 'penicillin', 'television sets', 'perfume', 'coffee', 'silver flatware'];
export const WRONG_GOODS = ['ladies\' girdles', 'tinned peaches', 'church candles', 'left shoes', 'typewriter ribbon', 'fertiliser', 'bowling balls', 'sheet music'];
export const PAPERS = ['the Ledger', 'the Evening Clarion', 'the Daily Bulletin'];
