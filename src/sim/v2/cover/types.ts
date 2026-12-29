// What a save keeps of the umbrella: who is in it, what each has done, and how much he's carrying.
export interface FriendV2 {
  id: number; post: string; hood?: number; seat?: number;
  /** How he likes you, and how much he is carrying, 0 to 100 each. */ warm: number; load: number; since: number;
  /** Whoever put him where he is, or whom he put there: if that one falls, he has a bad month. */ over?: number;
  /** What he has done for you. It's what he could say. */ did: { d: number; t: string }[];
  lunch?: number; /** Out of the city until then. */ south?: number; /** Storms that he's stood through. */ stood: number; asked?: number;
}
export type Turn = 'lawyer' | 'south' | 'see' | 'man' | 'up' | 'trust';
export interface StormV2 { by: number; since: number; why: string; week: number; of: number; told: number; doubt: number; next?: number; seen: number[]; lines: { d: number; t: string; tone?: 'blood' | 'law' }[]; ready?: Turn; man?: number }
export interface CoverV2 {
  /** Whose it is. It goes to his heir with everything else, and they have to get to know each other. */ of?: number;
  friends: FriendV2[]; storm?: StormV2; clouds?: { since: number; at: number; by: number; why: string };
  past: { d: number; stood: number; fell: number; broke: boolean }[]; had: Record<string, number>; log: { d: number; t: string }[];
  /** Other outfits' people, that you've found out about: whose, and how much you've put on them. */
  theirs: Record<number, { of: number; seat: number; load: number; since: number }>;
}
