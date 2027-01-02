// The ladders that somebody can be put on, kept as data: what each rung is called, how long a person stands on it, which of them is an office
// on Seats of Power, and what is wanted to get in at the bottom. The rules (climb.ts) never go by a ladder's name.
import type { Heritage, Ladder, SeatKind } from '../types';

export interface Rung {
  /** What he is there: reads after "is". */
  is: string;
  /** The same for a label, two or three words. */
  name: string;
  role: string;
  /** Years before his name can go on the next list. */
  years: number;
  /** An office with one chair in it, or a handful. */
  seat?: SeatKind;
}
export interface LadderDef {
  key: Ladder; label: string;
  /** What is at the top of it, and why anybody would want somebody there. */
  tip: string;
  /** Going in, as it reads in a sentence: "goes into the police". */
  into: string;
  /** Who keeps the list. */
  keeper: string;
  age: [number, number];
  /** To see him right at the door, in the money of 1945. */
  fee: number;
  /** What the fee is for. */
  feeFor: string;
  /** The way in that costs nothing. */
  exam: string;
  /** Somebody who was sworn in by an outfit can still do it. */
  sworn?: boolean;
  /** A record shuts the door. */
  prints?: boolean;
  /** How much harder it is for somebody whose people aren't there yet, by year. Left out: nobody minds. */
  door: (h: Heritage, year: number) => number;
  rungs: Rung[];
}

const late = (y: number, a: number, b: number, c: number) => (y < 1945 ? a : y < 1965 ? b : y < 1985 ? c : 0);
const unless = (...in_: Heritage[]) => (a: number, b: number, c: number) => (h: Heritage, y: number) => (in_.includes(h) ? 0 : late(y, a, b, c));

export const LADDERS: Record<Ladder, LadderDef> = {
  police: {
    key: 'police', label: 'The police', into: 'the police', keeper: 'a deputy inspector', age: [20, 34], fee: 420, feeFor: 'the man with the measuring tape', exam: 'Four hundred sit down and ninety are taken.', prints: true,
    tip: 'A patrolman hears things. A sergeant writes the list of doors. A captain has a precinct, and over him there’s the Chief of Detectives and the Commissioner.',
    door: unless('irish', 'anglo')(0.24, 0.14, 0.05),
    rungs: [
      { is: 'at the police academy', name: 'The academy', role: 'student', years: 0.6 },
      { is: 'a patrolman', name: 'Patrolman', role: 'patrolman', years: 2.5 },
      { is: 'a police sergeant', name: 'Sergeant', role: 'sergeant', years: 3 },
      { is: 'a lieutenant of detectives', name: 'Lieutenant', role: 'detective', years: 3.5 },
      { is: 'a captain of police', name: 'Captain', role: 'captain', years: 4.5, seat: 'captain' },
      { is: 'the Chief of Detectives', name: 'Chief of Detectives', role: 'detective', years: 4, seat: 'detectives' },
      { is: 'the Police Commissioner', name: 'Commissioner', role: 'official', years: 99, seat: 'commissioner' },
    ],
  },
  law: {
    key: 'law', label: 'The courts', into: 'the law', keeper: 'the presiding judge’s secretary', age: [19, 32], fee: 1100, feeFor: 'four years of fees and a good suit', exam: 'A scholarship, if anybody from your street has ever had one.', prints: true,
    tip: 'A lawyer can read a file before you’re asked about it. Somebody at the District Attorney’s can lose a page of it. After that there’s the bench, and then the District Attorney’s own chair.',
    door: unless('anglo', 'irish', 'jewish')(0.18, 0.1, 0.04),
    rungs: [
      { is: 'at law school', name: 'Law school', role: 'student', years: 3 },
      { is: 'a young lawyer', name: 'Young lawyer', role: 'lawyer', years: 2.5 },
      { is: 'an assistant district attorney', name: 'Assistant D.A.', role: 'prosecutor', years: 3.5 },
      { is: 'chief assistant to the District Attorney', name: 'Chief assistant', role: 'prosecutor', years: 4 },
      { is: 'a judge', name: 'Judge', role: 'judge', years: 5, seat: 'judge' },
      { is: 'the District Attorney', name: 'District Attorney', role: 'prosecutor', years: 99, seat: 'da' },
    ],
  },
  politics: {
    key: 'politics', label: 'City Hall', into: 'politics', keeper: 'the committee', age: [18, 46], fee: 260, feeFor: 'two tables at the ward club’s dinner', exam: 'They always need somebody to lick stamps.',
    tip: 'City Hall gives out the jobs, and that’s how everybody else gets theirs. Somebody here can open the door to any of the other ladders. At the top are the ward, the council and the mayor’s chair.',
    door: unless('irish', 'anglo')(0.14, 0.08, 0.03),
    rungs: [
      { is: 'licking stamps at the ward club', name: 'The ward club', role: 'clerk', years: 1 },
      { is: 'a block captain for the ward club', name: 'Block captain', role: 'clerk', years: 2.5 },
      { is: 'a deputy with a desk at City Hall', name: 'A desk at City Hall', role: 'official', years: 3.5 },
      { is: 'a ward boss', name: 'Ward boss', role: 'wardheeler', years: 4, seat: 'ward' },
      { is: 'President of the City Council', name: 'Council president', role: 'politician', years: 4, seat: 'council' },
      { is: 'the Mayor', name: 'Mayor', role: 'politician', years: 99, seat: 'mayor' },
    ],
  },
  union: {
    key: 'union', label: 'The unions', into: 'the union', keeper: 'the executive board', age: [18, 48], fee: 180, feeFor: 'a card, and the man who gives out cards', exam: 'Stand in the line at six in the morning until somebody knows your name.', sworn: true,
    tip: 'A steward can find work for your people. A business agent can stop a truck. The president of a local can stop all of them, and what the trades make for you goes by him. A man who has taken your oath can climb this one.',
    door: () => 0,
    rungs: [
      { is: 'on the books of the local', name: 'A card', role: 'dockworker', years: 1 },
      { is: 'a shop steward', name: 'Shop steward', role: 'unionman', years: 2.5 },
      { is: 'a business agent for the local', name: 'Business agent', role: 'unionman', years: 3 },
      { is: 'on the board of the local', name: 'On the board', role: 'unionman', years: 3 },
      { is: 'president of the local', name: 'President', role: 'unionman', years: 99, seat: 'union' },
    ],
  },
  press: {
    key: 'press', label: 'The papers', into: 'the papers', keeper: 'the managing editor', age: [17, 38], fee: 220, feeFor: 'a case of whiskey for the city room', exam: 'They take anybody who can run up four flights.',
    tip: 'A reporter can leave a name out. A man on the city desk can leave out the story. At the top are the column that everybody reads and the editor’s chair.',
    door: unless('anglo', 'irish', 'jewish')(0.14, 0.08, 0.03),
    rungs: [
      { is: 'running copy at the paper', name: 'Copy desk', role: 'clerk', years: 1 },
      { is: 'a reporter', name: 'Reporter', role: 'reporter', years: 2.5 },
      { is: 'on the city desk', name: 'City desk', role: 'reporter', years: 3.5 },
      { is: 'a columnist at the Clarion', name: 'Columnist', role: 'reporter', years: 4, seat: 'columnist' },
      { is: 'the editor of a newspaper', name: 'Editor', role: 'editor', years: 99, seat: 'editor' },
    ],
  },
  prison: {
    key: 'prison', label: 'The prisons', into: 'the prison service', keeper: 'the deputy warden', age: [21, 42], fee: 200, feeFor: 'the clerk who reads the applications', exam: 'Hardly anybody wants it, so hardly anybody is turned away.', prints: true,
    tip: 'Nobody thinks of it until somebody of theirs is inside. A guard can see that he eats. Higher up they can move him, and at the top they can let him out.',
    door: unless('irish', 'anglo')(0.12, 0.06, 0.02),
    rungs: [
      { is: 'a guard at Coldwater', name: 'Guard', role: 'guard', years: 2 },
      { is: 'a block sergeant at Coldwater', name: 'Block sergeant', role: 'guard', years: 3 },
      { is: 'lieutenant of the night watch at Coldwater', name: 'Night lieutenant', role: 'guard', years: 3.5 },
      { is: 'Captain of the Guard at Coldwater', name: 'Captain of the Guard', role: 'guard', years: 4, seat: 'guards' },
      { is: 'a prison warden', name: 'Warden', role: 'warden', years: 4, seat: 'warden' },
      { is: 'Chairman of the Parole Board', name: 'Parole chairman', role: 'official', years: 99, seat: 'parole' },
    ],
  },
};
export const LADDER_KEYS = Object.keys(LADDERS) as Ladder[];

/** How much of a ladder is the player's: by how many he has on it. */
export const HOLDS: { at: number; label: string; tip: string }[] = [
  { at: 0, label: 'Nobody', tip: 'You have nobody on this ladder.' },
  { at: 1, label: 'A way in', tip: 'One of them can speak for the next.' },
  { at: 3, label: 'A foothold', tip: 'Three or more. They look out for each other, and they’ve begun to bring their cousins. Everybody’s talk dies down a bit faster.' },
  { at: 6, label: 'A family trade', tip: 'Six or more. There are so many of them that nobody counts the hats at your table. Lists go their way more often, and talk dies down twice as fast.' },
];

/** The thing that makes somebody's name on a ladder, which the player can see to. */
export const NAMEMAKER: Record<Ladder, { label: string; hint: string }> = {
  police: { label: 'Give {him} an arrest', hint: 'Detectives are made by faces. Somebody has to be the face.' },
  law: { label: 'Send {him} a case {he} can’t lose', hint: 'A man with the goods still under his bed, and four people who saw him carry them in.' },
  politics: { label: 'Get out the vote for {him}', hint: 'The committee counts. It goes by what your streets think of your people.' },
  union: { label: 'Let {him} settle something', hint: 'A trouble on the job that you can start, and only {he} can stop.' },
  press: { label: 'Give {him} a story', hint: 'True, and about somebody else. They’ll want to know who told {him}, and {he} won’t say.' },
  prison: { label: 'See that {his} block is quiet', hint: 'A word to the men inside. Nobody gets cut on {his} shift for a whole season.' },
};
