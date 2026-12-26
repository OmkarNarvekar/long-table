// A short way to write a new kind of work. Everything about it is in one place: what it is, the ways in and how each one ends,
// how it goes loud or goes wrong, and the things it can turn up as (see reskins.ts). `kinds*.ts` are lists of these.
import type { JobApproach, JobCat, JobDef, Role } from '../../../data/jobs';
import type { VenueKind } from '../../../types';
import type { Reskin } from './reskins';

export interface Way extends JobApproach { win: string[] }
export interface Kind {
  key: string; label: string; cat: JobCat; years?: [number, number];
  roles: Role[]; crew: [number, number]; lead: JobDef['lead'];
  pay: [number, number]; heat: number; danger: number; base: number; respect?: number;
  at?: VenueKind[]; place?: JobDef['place']; victim?: JobDef['victim']; pace?: JobDef['pace']; goods?: boolean; federal?: number;
  noun: string; head?: string; blurb: string;
  ways: Way[]; beats: string[]; mess: string[]; fail: string[];
  skin: Reskin;
}

/** Who is good at a trade besides the men who have it: the same few traits help with any work that wants it. */
const APT: Partial<Record<Role, Record<string, number>>> = {
  wheelman: { fearless: 0.05, sharp: 0.03, drinker: -0.04 }, gun: { veteran: 0.06, hardened: 0.05, coward: -0.08 }, eyes: { patient: 0.05, paranoid: 0.03, hotblooded: -0.03 },
  mechanic: { patient: 0.04, diligent: 0.04, lazy: -0.04 }, inside: { smooth: 0.03, sharp: 0.04, slow: -0.04 }, talker: { smooth: 0.06, handsome: 0.04, shy: -0.06 },
  books: { bookman: 0.06, collegeman: 0.05, slow: -0.05 }, muscle: { robust: 0.05, hotblooded: 0.03, sickly: -0.05 }, fixer: { connected: 0.07, smooth: 0.04, crooked: 0.03 },
};

export function defOf(k: Kind): JobDef {
  const fits: Record<string, number> = {};
  for (const r of new Set(k.roles)) for (const [t, n] of Object.entries(APT[r] ?? {})) fits[t] = Math.round(((fits[t] ?? 0) + n) * 100) / 100;
  return {
    key: k.key, label: k.label, cat: k.cat, from: k.years?.[0] ?? 1920, to: k.years?.[1] ?? 2019, crew: k.crew, roles: k.roles, lead: k.lead, fits,
    pay: k.pay, heat: k.heat, danger: k.danger, base: k.base, respect: k.respect ?? 2, place: { ...k.place, ...(k.at ? { venues: k.at } : {}) },
    ...(k.victim ? { victim: k.victim } : {}), ...(k.pace ? { pace: k.pace } : {}), ...(k.goods ? { goods: true } : {}), ...(k.federal ? { federal: k.federal } : {}), ...(k.head ? { head: k.head } : {}),
    noun: k.noun, blurb: k.blurb, beats: k.beats, approaches: k.ways.map(({ win: _win, ...a }) => a),
  };
}
export const taleOf = (k: Kind) => ({ win: Object.fromEntries(k.ways.map((x) => [x.key, x.win])), mess: k.mess, fail: k.fail });
