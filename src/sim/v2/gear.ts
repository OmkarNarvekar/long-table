// What he has brought along on a night. Whoever keeps his things for him says here what they do to a load; the night never asks what they are.
import type { Job } from '../types';
import type { World } from './kit';
export interface Gear { pay: number; say: string }
type Brings = (w: World, job: Job) => Gear | undefined;
const ALL: Brings[] = [];
export const addGear = (f: Brings) => { if (!ALL.includes(f)) ALL.push(f); };
export const gearFor = (w: World, job: Job): Gear[] => ALL.map((f) => f(w, job)).filter((x): x is Gear => !!x);
