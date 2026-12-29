// What a save keeps about money between people: what he's owed, what he owes, and what he's looking after for somebody else.
export interface LentV2 { id: number; sum: number; left: number; why: string; since: number; due: number; late: number; /** It wasn't what they said that it was for. */ bent?: boolean; knows?: boolean }
export interface BorrowedV2 { id: number; k: string; sum: number; left: number; since: number; pays: number; late: number; /** Whoever had it before this one. */ was?: number }
export interface TinV2 { id: number; sum: number; since: number; until: number; why: string; /** Who's to have it, if it comes to that. */ to: number; told: string; dipped: number }
export interface PurseV2 { lent: LentV2[]; owes: BorrowedV2[]; tins: TinV2[]; had: Record<string, number>; log: { d: number; t: string }[] }
