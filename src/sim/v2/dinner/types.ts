// What a save keeps about a dinner: who was asked, where they were put, and how far it has got.
export type HabitKey = 'talks' | 'smokes' | 'prays' | 'sings' | 'counts' | 'sulks' | 'jokes' | 'eats';
export interface GuestV2 { id: number; habit: HabitKey }
export interface LineV2 { t: string; /** Better for the room, or worse. */ n?: number }
/** A peace dinner, with one gun more than there are guests. */
export interface PeaceV2 {
  gun: number; target: number;
  /** He counted the guns himself, so he knows from the first course. */
  knows: boolean;
  course: number;
  /** What somebody carrying a gun can't help, and everybody who was seen doing it. */
  signs: { key: string; who: number[] }[];
  cleared: Record<number, string>;
  /** Somebody who has been spoken to, and is behaving. */
  soothed: number[];
  toasts: number;
}
export interface MatterV2 { key: string; lean: Record<number, number>; said?: { who: number; yes: boolean; why: string }[]; passed?: boolean }
/** Every family at one table, and three things to be agreed. */
export interface MountainV2 { out?: number; at: number; matters: MatterV2[]; heeds: Record<number, number>; cant: Record<number, number> }
export interface DinnerV2 {
  kind: 'peace' | 'mountain'; stage: 'seats' | 'evening' | 'over';
  guests: GuestV2[];
  /** The chairs, going round from the player's right. His own isn't one of them. */
  chairs: (number | null)[];
  calm: number; log: LineV2[];
  peace?: PeaceV2; mountain?: MountainV2;
  /** How it went, and then the same again once he has read it: the evening is closed. */
  how?: string; end?: string;
}
