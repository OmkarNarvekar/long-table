// The long run: the laws that somebody got passed, a family that's trying to be something else, and what it all came to.
export type CareKey = 'purse' | 'church' | 'street' | 'paper' | 'work' | 'quiet';
export interface CouncillorV2 { id: number; cares: [CareKey, CareKey]; bent: boolean; want: string; /** He knows what they care about. */ known?: boolean; /** Won't talk to him again. */ off?: boolean }
export interface PromiseV2 { id: number; want: string; d: number; asked?: boolean }
export interface LawV2 { key: string; since: number; by: number; soft?: boolean; told?: boolean }
export interface VoteV2 {
  law: string; /** Taking one down, and not putting one up. */ down?: boolean; side: 'aye' | 'no'; by?: number; left: number; /** How each of them would vote if it were now: over nothing is with him. Never leaves the sim. */ lean: Record<number, number>;
  heard: { id: number; t: string }[]; did: Record<number, string[]>; soft?: boolean; moves: number; news?: { id: number; t: string }; last?: { id?: number; t: string; ok?: boolean }; phase: 'before' | 'roll' | 'end'; order: number[]; votes: { id: number; aye: boolean }[]; eye?: number; end?: { won: boolean; t: string; marks: { good: boolean; t: string }[] };
}
export interface PlacedV2 { id: number; job: string; d: number; fit: number; own?: boolean; asked?: boolean }
export interface StraightV2 { who: number; outfit: number; since: number; places: number; placed: PlacedV2[]; back: number; gone: number; done?: number; name?: string; next: number; /** The ones who went along with the others. */ rest?: number }
export interface TotalV2 { since: number; heads: number[]; outfits: number[]; open: number; other: number; ends: { id: number; d: number; line: string }[] }
export interface FirmV2 { nine: CouncillorV2[]; laws: LawV2[]; promises: PromiseV2[]; vote?: VoteV2; had: Record<string, number>; log: { d: number; t: string }[]; straight?: StraightV2; total: TotalV2 }
