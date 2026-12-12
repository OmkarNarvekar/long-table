// Hooks for the systems layered on top of the people engine.
import type { Ctx } from './world';

export function layerTwoMonthly(_c: Ctx, _month: number) { /* layer 2: rackets, operations, wars */ }
export function layerTwoQuarterly(_c: Ctx) { /* layer 2: the Sunday table, factions, the Commission */ }
export function layerTwoYearly(_c: Ctx) { /* layer 2: elections and eras arrive in later layers */ }
