// What a save keeps of the courthouse at night: ids and words, nothing else.
export interface LineB { key: string; label: string; t: string }
export type EndB = 'home' | 'held' | 'talked';
export interface HeldV2 {
  id: number; sum: number; /** How much he could tell them, 0 to 3. */ knows: number;
  nature: string; says: string; /** How long he'd last, 0 to 100. */ hold: number; word?: { key: string; right: boolean; t: string };
  sheet: LineB[]; /** The line that's wrong, if one is. It never leaves the sim. */ wrong?: string; flaw?: string; tried: string[];
  out?: { how: 'bond' | 'paper' | 'friend'; by?: number; on?: string }; end?: { k: EndB; t: string };
}
export interface NightB {
  id: number; day: number; why: 'raid' | 'charge'; hood: number; inv?: number; hot: number;
  title: string; warrant: LineB[]; men: HeldV2[]; left: number; of: number; stage: 'night' | 'dawn'; cross: number;
  judge?: number; log: string[]; spent: number; first: boolean; dirty?: boolean;
}
export interface BondV2 { id: number; who: number; by: number; sum: number; on: { key: string; id?: number; t: string }; day: number; due: number; why: 'raid' | 'charge'; inv?: number; /** Somebody else has bought the paper. */ held?: number; ran?: number; /** He is somebody else's man, and the paper is yours. */ theirs?: number }
export interface LenderV2 { id: number; kind: string; like: number; kept: number; ran: number }
export interface BailV2 {
  night?: NightB; bonds: BondV2[]; lenders: LenderV2[];
  /** How often each sort of mistake has been shown to a magistrate. They stop making it. */
  spotted: Record<string, number>; nights: number; last?: number;
  past: { d: number; home: number; held: number; talked: number; of: number }[]; log: { d: number; t: string }[]; had: Record<string, number>;
}
