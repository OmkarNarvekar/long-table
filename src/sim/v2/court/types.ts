// What a save keeps of the courts: ids and words, nothing else.
import type { Ask, Door, Facts } from './kit';

export interface PaperV2 { key: string; name: string; text: string; doors: Door[]; /** `first` breaks the story, `second` breaks the next one, `why` is about the reason. */ use: 'first' | 'second' | 'why' | 'fake' | 'none'; hand?: boolean; gone?: boolean }
export interface LineV2 { key: string; t: string }
/** What a case is about: how it came to court, and whatever is needed to settle it. */
export type MatterV2 =
  | { key: 'pinch'; who: number; job?: number; years: number; crime: string; hood: number; alibi?: number }
  | { key: 'charge'; who: number; inv: number; crime: string; hood: number }
  | { key: 'client'; who: number; job?: number; years: number; crime: string; hood: number; fee: number; did?: number }
  | { key: 'friend'; who: number; job?: number; years: number; crime: string; hood: number }
  | { key: 'bought'; who: number; years: number; crime: string; hood: number };
export interface CaseV2 {
  id: number; matter: MatterV2; /** Which scene it is. */ scene: string; f: Facts; day: number;
  /** Who asks the questions, how good he is, and whether that is the player. */
  law: { name: string; grade: number; self: boolean };
  nature: string; wrinkle?: string; notes: string[];
  lines: LineV2[]; papers: PaperV2[];
  lie?: string; paper?: string; turn?: string; motive?: string; reasons: { key: string; o?: number; b?: number }[];
  second?: string;
  stage: 'before' | 'court' | 'why' | 'over'; round: 1 | 2;
  shut: Door[]; pointed: boolean; fright: number; nerve: number; left: number; per: number; hints: number; hinted?: number;
  jury: number; broke: number; tries: number; wary: Door[]; gone?: string;
  asked?: string; truth?: boolean; spared?: boolean; won?: boolean; swift?: boolean; news?: NewsV2;
}
export interface NewsV2 { day: number; head: string; sub: string; who: number; mood: string; body: string[]; small: string }
/** What one prosecutor has learnt about the player, and what there has been between them. */
export interface KnowsV2 { of: number; faced: number; won: number; asked: Partial<Record<Door, number>>; used: Record<string, number>; first?: number; habit?: string; note?: number; slip?: number }
export interface DocketV2 { id: number; day: number; matter: MatterV2; grade: number; self?: boolean; scene: string; /** Named in another case. */ from?: number; /** Who spoke to the bench beforehand, or -1 if it did no good. */ help?: number; /** He chose who would sit: how many more of them, or fewer, start on his side. */ seated?: number }
export interface CourtV2 {
  open?: CaseV2; docket: DocketV2[]; knows: Record<number, KnowsV2>;
  /** Lately, so that nothing comes round too soon. */
  seen: { papers: string[]; turns: string[]; motives: string[]; wrinkles: string[] };
  past: { day: number; who: number; w: number; won: boolean; how: string; da: number }[];
  /** The last time that somebody else's case came up. */
  rest?: number; told?: number;
}
export type { Ask };
