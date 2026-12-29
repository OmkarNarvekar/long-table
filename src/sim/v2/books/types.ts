// What a save keeps about somebody who keeps other people's books: the firms, the evenings, what he has learned, and what he has signed.
export interface StaffV2 { id: number; job: number }
/** One firm whose books he keeps. `owner` is a person of the city, and the place is one of its places if it can be. */
export interface ClientV2 {
  id: number; chain: string; name: string; owner: number; hood: number; venue?: number; since: number; fee: number;
  /** Whoever works there, and which paper each of them keeps (a row of the chain). Whoever sends the goods is `sender`. */
  staff: StaffV2[]; sender: number;
  /** What the owner thinks of him, 0 to 100. */
  trust: number;
  /** Something doesn't add up. What the owner says about it, and since when. */
  odd?: { t: string; since: number; scheme: string };
  /** Where somebody has been caught before: the next one is more careful, and does it somewhere else. */
  caught: string[]; last?: number; shut?: number;
}
export interface LookV2 { a: number; b: number; w: number; how: 'same' | 'near' | 'far'; over: boolean }
/** One evening with a month's papers. Which of them is wrong, and why, never leaves the sim. */
export interface EveningV2 {
  id: number; client: number; stage: 'desk' | 'name' | 'use' | 'over';
  /** By row and then by week: the figure, and who wrote it. */
  figs: number[][]; by: number[][]; weeks: string[]; notes: { w: number; t: string }[];
  looks: LookV2[]; left: number; first: boolean; price: number; rate: number;
  scheme: string; at: number; bad: number[]; culprit?: number; outside?: number; took: number; motive?: { key: string; o?: number };
  named?: number; right?: boolean; says?: string[]; ends?: string; gains?: string[];
}
export interface PlanV2 { units: number; big: number; buy: number; ghosts: number; covers: string[] }
/** One set of books that isn't true, on the desk. */
export interface ForgeV2 {
  id: number; client: number; stage: 'desk' | 'read' | 'over'; want: number; plan: PlanV2;
  base: { units: number; goods: number; hours: number; cap: number; pace: number; big: number; price: number; bigPrice: number; cost: number; rate: number };
  eye: number; hint?: string; asked: string[]; found?: { key: string; ok: boolean; t: string }[]; ends?: string; fee: number;
}
/** A page with his name at the bottom. */
export interface SignedV2 { d: number; client: string; owner: number; n: number; false?: boolean; how?: string[]; read?: number }
/** Something that he found in somebody's books, and has kept. */
export interface KnownV2 { id: number; who: number; t: string; client: string; d: number; used?: number }
export interface PotV2 { id: number; who: number; what: string; n: number; d: number; asked?: boolean }
export interface FamilyV2 { outfit: number; client: number; since: number; boss: number; pots: PotV2[]; trust: number; kept: number; drop?: number }
export interface BooksV2 {
  since: number; who: number; clients: ClientV2[]; name: number;
  /** Books that nobody has to think about: how many there are, and who does them. */
  small: number; clerks: { id: number; craft: number }[];
  open?: EveningV2; forge?: ForgeV2; signed: SignedV2[]; known: KnownV2[];
  /** The tax man: what he has got used to seeing, and how much he wonders. */
  eye: { seen: Record<string, number>; doubt: number; reads: number };
  family?: FamilyV2; run: number; best: number; nights: number; had: Record<string, number>; met: string[]; log: { d: number; t: string }[];
}
