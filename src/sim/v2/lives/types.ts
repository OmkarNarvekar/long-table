// What a save keeps about somebody who lives by an honest trade that isn't a shop, a set of books or a lawyer's stairs. Each life has its own.
import type { BankV2 } from './bank/types';
import type { BuildV2 } from './build/types';
import type { HallV2 } from './hall/types';
import type { PressV2 } from './press/types';
/** What every one of them has. It follows the person, and not the family. */
export interface LifeV2 { since: number; who: number; /** What people say about his work, 0 to 100. */ name: number; had: Record<string, number>; log: { d: number; t: string }[] }
export interface LivesV2 { bank?: BankV2; build?: BuildV2; hall?: HallV2; press?: PressV2 }
export type LifeKey = keyof LivesV2;
