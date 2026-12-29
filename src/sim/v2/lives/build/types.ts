// A building firm: a street that's being bought a house at a time, what goes up on it, and everything that has ever been put up.
import type { LifeV2 } from '../types';
export interface PlotV2 { id: number; no: number; worth: number; reason: string; /** What's been worked out about it: 0 nothing, 1 a hint, 2 all of it. */ knows: number; /** How much of it they've heard, 0 to 100. */ heard: number; /** Which of the others they talk to. */ talks: number[]; sore: number; sold?: { d: number; price: number; how: string }; tried: string[]; said?: string; last?: number }
export interface CornerV2 { key: string; how: 'proper' | 'usual' | 'cheap' }
export interface SiteV2 { n: number; hood: number; street: string; since: number; plots: PlotV2[]; stage: 'buying' | 'building'; kind?: string; months: number; need: number; corners: CornerV2[]; ask?: string; spent: number; foreman: number; fell?: number; round?: number[]; stopped?: number }
/** Something that's still there. What was saved on it is still in it, too. */
export interface StandsV2 { n: number; name: string; hood: number; street: string; kind: string; year: number; d: number; rent: number; corners: CornerV2[]; round: number; state: number; coming: { key: string; at: number }[]; mended: string[]; gone?: { y: number; t: string }; moved: number[]; proper: boolean }
export interface BuildV2 extends LifeV2 { firm: string; n: number; site?: SiteV2; stands: StandsV2[]; owes: number; look?: { hood: number; street: string }[]; tip?: { hood: number; at: number; up: boolean; told?: boolean }; came: Record<number, number> }
