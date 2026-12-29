// What a save keeps of the consigliere's book: who owes, for what, and since when.
export interface SlipV2 { id: number; who: number; kind: string; since: number }
export interface SlipsV2 { of: number; list: SlipV2[]; used: { d: number; t: string }[]; had: Record<string, number> }
