// What a save keeps of a big day at a shop: who's where, how much is done, and what has gone wrong so far. Ids, numbers and words.
export interface MateV2 { id: number; /** One of the jobs, or one of the other places to stand. */ at: string; /** Hours in the same place, how tired, and until which hour he's away. */ run: number; tired: number; away?: number; /** He isn't on the books: he came to help. */ helper?: boolean }
export interface EndV2 { k: 'perfect' | 'good' | 'rough' | 'short' | 'bad'; pay: number; marks: string[] }
export interface DayV2 {
  shop: number; what: string; line: string; who: number; pay: number; hour: number; hours: number;
  need: number[]; done: number[]; team: MateV2[]; flaws: number; /** How the ordinary customers feel, 0 to 100. */ mood: number;
  hurry?: boolean; snag?: { k: string; x: Record<string, number> }; had: string[]; more?: 'asked' | 'taken' | 'no'; press?: boolean; /** Somebody from the paper is watching. */ shot?: boolean; log: string[]; end?: EndV2;
}
export interface BigDayV2 { now?: DayV2; last: number; n: number; best: number }
