// The work: the shape of a job a crew can pull, and the things that go wrong in the middle of them. The kinds of work themselves are
// objects, one file each, in crimes/ (a job on the board is one of those, at a time and a place).
// A job is shaped by where it happens, who the crew are, and who is leading it. A man raised on the docks and a man
// with a law degree get different offers, different odds and different stories.
import type { RacketKind, Sex, SkillKey, VenueKind } from '../types';
import { BEATS_MORE } from './beatsMore';
import { CRIMES } from './crimes';
import type { Crime, Ending, Night, Odd } from './crimes/kit';
export { payScale } from './crimes/kit';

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
  /** What it does to the person it is done to, when there is one: a threat, a beating, or a beating in front of his family. */
  harm?: 'threat' | 'beating' | 'kin';
  /** The place is ashes afterwards. */
  burns?: boolean;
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
  win?: Ending[]; mess?: Ending[]; fail?: Ending[];
  mark?: Sex;
  /** Somebody told him about it in a letter, and this is what they said (cards/work). */
  heard?: true;
}

/** How a kind of job ends, in its own words. `win` is by the way in that was taken ('*' for any); {where} {crew} {leader} {owner} {street} are filled. */
export interface Tale { win: Record<string, Ending[]>; mess: Ending[]; fail: Ending[] }

/** A loose end a finished job can leave: another job, on the board, with a line that says where it came from. */
export interface Lead { def: string; chance: number; on?: 'clean' | 'any'; note: string }

export interface JobDef extends Odd {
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
  /** The words are about a man, or about a woman, so that is who it is done to. A premise can say otherwise. */
  mark?: Sex;
  /** Work that only exists while the outfit is at war, or under a crackdown. */
  war?: 'war' | 'crackdown';
  goods?: boolean;
  narcotics?: boolean;
  blurb: string;
  approaches: JobApproach[];
  beats: string[];
  /** How the night goes: the crime's formula (crimes/kit.ts). */
  night: Night;
  /** Over in one go, where the others can be played through (v2). */
  oneGo?: boolean;
  /** What each formula wants to know: the kind of building, whether the load is somebody else's until you take it, whether it goes by
   *  water, and what is being held. */
  building?: 'office' | 'house' | 'yard' | 'shop'; theirs?: boolean; boat?: boolean; scene?: 'strike' | 'door' | 'guard' | 'street' | 'room';
  /** It is done in the dark, in one night. And: it is a building with things worth having in it, shut up for the night, with nobody there or
   *  only somebody to mind it. Whoever has a story to tell about a job asks for these (cards/work). */
  dark?: boolean; shut?: boolean;
  /** Whichever way it is done, the place is ashes afterwards. */
  burns?: boolean;
  /** `false` for work that nobody thinks up for himself: it is brought to him. */
  idea?: boolean;
  /** The premises it turns up as. */
  twists?: Twist[];
  /** How it ends, in its own words. */
  tale: Tale;
  /** The moment when there is more to be had by whoever stays for it, and a second for other years. */
  more: BeatDef[];
  /** The loose ends it can leave. */
  leads?: Lead[];
  /** What it is called once it has happened ('the payroll'), and the clipping if it made the papers ('Payroll taken in {hood}'). */
  noun: string; head?: string;
  /** How long it takes, when it is not a month's work: an errand ('quick') or a week's. */
  pace?: 'quick' | 'week';
  /** What is being moved, when it is one thing. */
  cargo?: string;
}

export const JOBS: Crime[] = [...CRIMES];
export const JOB = Object.fromEntries(JOBS.map((j) => [j.key, j])) as Record<string, Crime>;

/** More kinds of work, put in once at the start by an edition. */
export function addWork(more: Crime[]) {
  for (const def of more) { if (JOB[def.key]) continue; JOBS.push(def); JOB[def.key] = def; for (const b of def.more) BEATS[b.key] = b; }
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
  ...BEATS_MORE, ...CRIMES.flatMap((k) => k.more),
].map((b) => [b.key, b]));

/** Complications that can come up on any job, whatever it is. */
export const ANY_BEATS = ['nerves', 'kid_bike', 'downpour', 'priest_passing', 'wrong_door', 'dog', 'roadblock', 'old_face', 'drunk', 'flat'];

/** What a load turns out to be. */
export const GOODS = ['furs', 'Swiss watches', 'Scotch in bond', 'cigarettes', 'nylons', 'radios', 'men\'s suits', 'penicillin', 'television sets', 'perfume', 'coffee', 'silver flatware'];
export const WRONG_GOODS = ['ladies\' girdles', 'tinned peaches', 'church candles', 'left shoes', 'typewriter ribbon', 'fertiliser', 'bowling balls', 'sheet music'];
export const PAPERS = ['the Ledger', 'the Evening Clarion', 'the Daily Bulletin'];
