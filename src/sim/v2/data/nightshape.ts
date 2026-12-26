// What a night out is made of: a place, a prize, who is in the way, and what goes wrong. The parts are in nightparts.ts and nightparts2.ts.
import type { SkillKey } from '../../types';

export interface Place { key: string; name: string; line: string; tags: string[]; holds: string[]; risk: number; from?: number; to?: number; tier?: 3 | 2 }
export interface Prize { key: string; name: string; line: string; pay: number; kind: string; from?: number; to?: number; tier?: 3 | 2 }
export interface Way { key: string; name: string; line: string; stat: SkillKey; tags?: string[] }
export interface Choice { key: string; label: string; stat: SkillKey; base: number; take?: number; noise?: number; ok: string; bad: string; out?: boolean }
export interface Snag { key: string; tag?: string; fear?: string; want?: string; push?: boolean; from?: number; to?: number; x: string; opts: Choice[] }

/** One thing he can do when it goes wrong. */
export const ch = (key: string, label: string, stat: SkillKey, base: number, ok: string, bad: string, x: Partial<Choice> = {}): Choice => ({ key, label, stat, base, ok, bad, ...x });
