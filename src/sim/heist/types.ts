// The shapes of a score: the place as it is drawn, what is known about it, the men and what each of them is doing, and the
// night itself. All of it is plain JSON and hangs on the job (Job.score), so a save in the middle of a night is a save like
// any other. Distances are in plan units (a plan is a hundred wide), and times are in seconds.
import type { Role } from '../data/jobs';
import type { SkillKey } from '../types';
import type { RngState } from '../rng';

// ---------------------------------------------------------------- the place

export type Floor = 'tile' | 'board' | 'stone' | 'grass' | 'cobble' | 'none';
export interface Room {
  id: string;
  /** As it is written on the plan: 'Stock room'. */
  n: string;
  /** As it is said: 'the stock room'. */
  say: string;
  x: number; y: number; w: number; h: number;
  /** Outside the walls: a street, a yard, a roof. */
  out?: 1;
  /** By day, anybody may stand here. */
  pub?: 1;
  /** What there is to get behind: 0 nothing, 3 plenty. */
  hide: number;
  /** A light burns here at night. */
  lit?: 1;
  floor?: Floor;
}
export type DoorKind = 'door' | 'double' | 'arch' | 'grille' | 'window' | 'gate' | 'shutter' | 'stair' | 'lift' | 'hatch' | 'hole' | 'vault' | 'step';
/** What it takes to get through a thing that is shut. */
export type LockKind = 'lock' | 'glass' | 'safe' | 'wall';
export interface Door {
  id: string; a: string; b: string; x: number; y: number;
  /** In an upright wall. */
  v?: 1;
  k: DoorKind;
  /** 0 opens to the hand, 3 is the best there is. */
  lock: 0 | 1 | 2 | 3;
  lk?: LockKind;
  /** On the alarm. */
  wired?: 1;
  /** Not on anybody's plan until the building department's copy has been read. */
  hid?: 1;
  /** From this room it opens to the hand, whatever the lock on the other side. */
  free?: string;
  /** Where it comes out, when the two rooms do not share a wall: a stair, a skylight, a lift. */
  x2?: number; y2?: number;
  /** As it is said: 'the loading door'. */
  say: string;
}
export type FixKind = 'safe' | 'rack' | 'case' | 'till' | 'table' | 'sack' | 'crate' | 'shelf' | 'boxes' | 'paint' | 'truck' | 'cabinet' | 'alarm' | 'button' | 'phone' | 'clock' | 'look';
export interface Goods { u: number; each: number; secs: number; bulk: number; what: string }
export interface Fix {
  id: string; r: string; x: number; y: number; k: FixKind;
  /** As it is said: 'the big safe'. */
  say: string;
  lock?: 0 | 1 | 2 | 3;
  wired?: 1;
  /** What is in it to be carried away. */
  goods?: Goods;
  /** Not on the way: found, or told about, or nothing. */
  extra?: 1;
  /** A lookout here can see these rooms. */
  sees?: string[];
}
export interface Deco { k: string; x: number; y: number; w?: number; h?: number; r?: number }
export interface Place {
  t: string;
  h: number;
  /** Drawn the other way round. */
  flip?: 1;
  /** Where the police come to first, and where they come to second. */
  front: string; rear: string;
  rooms: Room[]; doors: Door[]; fixes: Fix[];
  /** Buildings nobody goes into, drawn solid. */
  solid?: { x: number; y: number; w: number; h: number; n?: string }[];
  deco?: Deco[];
}

// ---------------------------------------------------------------- what is known, and what has been got ready

export type Know = 'who' | 'rounds' | 'alarm' | 'box' | 'doors' | 'beat' | 'goods' | 'back';
export type Post = 'lead' | 'locks' | 'bags' | 'watch' | 'wheel' | 'mind';
export type Mode = 'quiet' | 'guise' | 'open';
export type AlarmKind = 'none' | 'bell' | 'wire';

export interface FolkSpec {
  k: FolkKind; r: string; x?: number; y?: number; n?: string; sex?: 'm' | 'f';
  /** His round: rooms, and how many seconds he stops in each. */
  round?: [string, number][];
  /** He walks this way and no other: a man with a satchel, a car on a road. */
  go?: [string, number, number][];
  /** Units a tick, when it is not a walk. */
  pace?: number;
  /** What he is carrying, by the id of the fix. */
  has?: string;
  armed?: 1; asleep?: 1; bought?: 1; tough?: number; brave?: number;
  /** He is not there yet: seconds until he comes. */
  from?: number;
  /** He is there one time in so many. */
  p?: number;
}
/** How one way into one kind of score is set up. */
export interface Way {
  t: string;                       // the place (plans.ts)
  mode: Mode;
  /** The crew waits about until somebody gives the word. */
  signal?: 1;
  at: [number, number];            // the hour
  mins: number;                    // how long before the day starts, or the crowd does
  enter: string;                   // the room the crew comes in from
  car: string;                     // the room the car stands in
  folk: FolkSpec[];
  alarm: AlarmKind | 'era';
  /** Doors and boxes set by the way in: shut at night and open by day, or left on the latch. */
  set?: Record<string, 0 | 1 | 2 | 3>;
  /** Known before anybody looks: a man on the inside has said so. */
  known?: Know[];
  /** What the crew goes for, in order. All of it, when it is not said. */
  want?: string[];
  /** What is only here for this way in: the bag he carries, the truck. */
  fixes?: Fix[];
  /** The posts to fill, the one that matters most first. */
  posts: Post[];
  /** They are dressed for it. */
  dress?: 1;
  /** What the story covers: nobody looks twice at a man doing this. */
  cover?: Act[];
  /** The patrolman's walk, room by room. */
  beat?: string[];
  /** Trouble that belongs to this way in (see trouble.ts), and how long there is for it to come in, in seconds. */
  trouble?: string[]; span?: number;
}

// ---------------------------------------------------------------- the people

export type FolkKind = 'watch' | 'guard' | 'cop' | 'clerk' | 'boss' | 'cust' | 'maid' | 'guest' | 'mark' | 'driver' | 'hand' | 'car' | 'dog';
export type FolkState = 'calm' | 'look' | 'asleep' | 'busy' | 'bought' | 'held' | 'tied' | 'down' | 'dead' | 'fled' | 'off' | 'alarmed';
export interface Step { x: number; y: number; r?: string; /** a stair or a rope: he is there and then he is somewhere else */ j?: 1; w?: number }
export interface Folk {
  id: string; k: FolkKind;
  /** What the crew calls him: 'the watchman'. */
  n: string;
  /** And what his friends call him, once somebody has found it out. */
  name?: string;
  sex: 'm' | 'f';
  /** The real man in the city he is, if he is one. */
  pid?: number;
  x: number; y: number; r: string;
  st: FolkState;
  path?: Step[]; to?: string;
  round?: [string, number][]; ri?: number; wait?: number;
  go?: [string, number, number][]; pace?: number; has?: string; from?: number;
  armed?: 1; tough: number; brave: number;
  /** Busy until, tied since, woken at. */
  until?: number;
  /** Where he was last seen, for the men who saw him. */
  lx?: number; ly?: number; seen?: 1;
  /** The room he has already been announced for. */
  told?: string;
  /** He has looked at somebody long enough to know him again. */
  face?: 1;
  /** Hurt by the crew, and by which of them. */
  hit?: 1; by?: number;
}

export type Act = 'door' | 'wire' | 'box' | 'bag' | 'load' | 'take' | 'tie' | 'talk' | 'hold' | 'watch' | 'wheel' | 'make' | 'line' | 'help' | 'lie' | 'stand' | 'grab';
export interface Doing { k: Act; on?: string; how?: string; left: number; of: number }
export interface Man {
  id: number; n: string; you?: 1; sex: 'm' | 'f';
  post: Post;
  lv: Partial<Record<Role, number>>;
  sk: Record<SkillKey, number>;
  tr: string[];
  /** Blood on the job with him. */
  kin?: number[];
  x: number; y: number; r: string;
  st: 'in' | 'car' | 'gone' | 'held' | 'dead' | 'left';
  path?: Step[]; then?: Doing; doing?: Doing;
  /** Told by the player: he sees it through before he goes back to the plan. */
  told?: 1;
  /** Seconds he is no use for. */
  stuck?: number;
  load: number; v: number;
  /** 0 whole, 1 hit and walking, 2 cannot walk. */
  hurt: 0 | 1 | 2;
  calm: number;
  /** What he put in his own coat. */
  pocket?: number;
  /** What he did tonight, for the count and for what men say about him. */
  did: Record<string, number>;
  end?: 'home' | 'foot' | 'caught' | 'dead';
}

// ---------------------------------------------------------------- the night

export interface Law {
  how?: 'bell' | 'wire' | 'phone';
  called?: number; due?: number;
  /** The crew knows they have been sent for. */
  known?: 1;
  /** Minutes from the call to the first car, how many men are in it, and how ready they are to shoot. */
  mins: number; men: number; shoot: number;
  here?: number;
  /** The ways out they are standing in. */
  cover?: string[];
}
export interface Stop { k: string; m?: number; f?: string; r?: string; on?: string; early?: 1; x?: Record<string, string | number> }
export interface NightLine { t: number; s: string; k?: 'bad' | 'good' | 'law' | 'said' }
export interface FixNow { open?: 1; lock?: number; u?: number; /** seconds left on it, by the way it is being opened */ left?: number; how?: string; tried?: number; blown?: 1; /** no use any more, or not to be bothered with */ off?: 1 }
export interface Night {
  rng: RngState;
  at: number; t: number;
  mode: Mode;
  signal?: 1; hush?: 1; out?: 1;
  /** How awake the place is, 0 to 100, and the worst it has been. */
  stir: number; top: number;
  shouts: number;
  alarm: AlarmKind;
  law: Law;
  men: Man[]; folk: Folk[];
  doors: Record<string, FixNow>; fix: Record<string, FixNow>;
  car: { r: string; x: number; y: number; load: number; v: number; cap: number; /** driving round the block until */ away?: number; gone?: 1; fast: number };
  /** The hour the place wakes for the day. */
  end: number;
  /** Things that are going to happen, and when. */
  due: { k: string; at: number; x?: Record<string, string | number> }[];
  had: Record<string, number>;
  /** Which of several ways of saying a thing have been used. */
  said?: Record<string, number[]>;
  /** Where the last noise came from. */
  ear?: string;
  /** Money promised or handed over tonight. */
  spent?: number;
  stop?: Stop;
  log: NightLine[];
  /** Shots, people hurt and killed, faces seen, doors broken: what the papers and the police will have. */
  tally: { shots: number; hurt: number; dead: number; cop: number; faces: number; broke: number; kind: number };
  idle?: number;
  /** How the last thing the player decided turned out. */
  word?: { s: string; ok?: boolean; at: number };
  over?: 1;
  /** Somebody is behind the car as it pulls out. */
  tail?: number;
  /** The man whose beat this is, when he is somebody. */
  walks?: { id: number; n: string; sex: 'm' | 'f' };
}

// ---------------------------------------------------------------- the getaway

export interface Corner { id: number; x: number; y: number }
export interface Lane { a: number; b: number; k: 'street' | 'alley' | 'bridge'; n?: string; shut?: 1 }
export interface RoadCar { id: number; at: number; last?: number; lost?: number; out?: 1 }
export interface Road {
  rng: RngState;
  corners: Corner[]; lanes: Lane[];
  at: number; was?: number;
  cops: RoadCar[];
  exits: { at: number; k: 'garage' | 'bridge' | 'home'; n: string }[];
  turn: number; hid: number; radio?: 1;
  steps: number;
  hits: number;
  log: NightLine[];
  stop?: Stop;
  had: Record<string, number>;
  thrown: number;
  over?: 'away' | 'caught' | 'wreck';
}

// ---------------------------------------------------------------- the score, from the first look to the last dollar

/** Something being found out or got ready, by one man, over some days. */
export interface Leg { k: string; by: number; due: number }
export interface Note { day: number; s: string; k?: 'bad' | 'good' }
/** What has been settled at the table: the way in, who comes, where each of them stands and what goes in the bag. */
export interface Plan { approach: string; crew: number[]; posts: Record<number, Post>; bag: string[]; cut: 'even' | 'big' | 'small' }
/** An envelope: nothing in it, half, as agreed, or half as much again. */
export type Env4 = -2 | -1 | 0 | 1;
/** The money on the table. Every man has an envelope, the ones who did not come home too, and the capo hears the true figure or another. */
export interface Count { take: number; env: Record<number, Env4>; up: 'true' | 'short' }
/** Something that will come of it, and when. */
export interface After { k: string; day: number; who?: number; n?: number }
export interface Score {
  v: 1;
  /** The job's own dice: the building, what is in it and who works there come out of this and nothing else. */
  seed: number;
  title: string; street: string;
  /** Who made the safe. */
  maker: string;
  known: Partial<Record<Know, 1>>;
  have: Record<string, number>;
  /** How much the place has noticed of men in brown hats, 0 to 100. */
  wary: number;
  legs: Leg[];
  notes: Note[];
  plan?: Plan;
  /** The night the money is in, before any months of digging or painting are added to it; and how many times it has been put off. */
  base?: number;
  put?: number;
  /** What the men have brought back since the last letter about it. */
  fresh?: string[];
  real: { watch?: number; boss?: number };
  /** Drawn when the night begins, and thrown away when it is over. */
  place?: Place;
  /** What everything in the place is worth, tonight, by this way in. */
  worth: number;
  night?: Night;
  road?: Road;
  count?: Count;
  /** What happened, once it has. */
  end?: ScoreEnd;
  /** What is still to come of it. */
  after?: After[];
  /** The men who had to be asked twice, and what they said. */
  asked?: Record<number, 1 | -1>;
}
export interface ScoreEnd {
  day: number; take: number; worth: number; approach: string; mode: Mode; mins: number; quiet?: 1; shots: number; dead: number;
  men: { id: number; n: string; end: NonNullable<Man['end']>; hurt: number; line: string; got: number }[];
}
