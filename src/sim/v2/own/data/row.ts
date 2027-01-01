// What one thing is, as a row in a table. The tables are things.ts (worn, driven and carried) and keep.ts (everything else).
import type { Quality, Sort } from '../types';

export interface ThingDef {
  key: string; sort: Sort; n: string; price: number; show: number; from?: number; to?: number; sex?: 'm' | 'f'; quals?: Quality[]; kit?: string;
  /** By the month, in dollars of 1920. A car's and a gun's are on the base game's bill already. */
  upkeep?: number; line: string;
  /** An animal: about how many years. */
  lives?: number;
  /** A place to go: what a day there was like. */
  go?: string[];
}
export const row = (sort: Sort) => (key: string, n: string, price: number, show: number, line: string, x: Partial<ThingDef> = {}): ThingDef => ({ key, sort, n, price, show, line, ...x });
