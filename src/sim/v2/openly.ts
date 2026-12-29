// Money that comes in at the front door. Whatever pays him openly says so here, by the month, and nobody who reads it asks who that was.
import type { World } from './kit';
export interface Openly { t: string; n: number }
type Pay = (w: World) => Openly[];
const PAYS: Pay[] = [];
export const addPay = (f: Pay) => { if (!PAYS.includes(f)) PAYS.push(f); };
export const payOf = (w: World): Openly[] => PAYS.flatMap((f) => f(w)).filter((x) => x.n > 0);
