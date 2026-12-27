// The five plays by name, and the table that each of them is played at.
import { lim, isAlive, free, me, type Ctx } from '../kit';
import type { Job } from '../../types';
import type { NightKind, Outing } from '../types';
import { loreOf, fresh, kindOf } from '../craft';
import { JOB } from '../../data/jobs';
import { hold } from './hold';
import { inside } from './inside';
import type { End, Play, Table } from './kit';
import { lean } from './lean';
import { road } from './road';
import { talk } from './talk';

const PLAYS = { in: inside, road, lean, hold, talk } as unknown as Record<NightKind, Play<unknown>>;
/** Nobody stands in a warehouse for ever. Past this many things done, somebody comes. */
const LONG = 70;
export function tableOf(c: Ctx, o: Outing, job: Job, base: number): Table {
  const { w } = c, men = [me(w), ...job.crew.map((id) => w.people[id]).filter((p) => isAlive(p) && free(w, p))], know = new Set(men.flatMap((p) => loreOf(w, p)).filter((l) => fresh(w, l)));
  return { c, w, o, job, men, base, knows: (l) => know.has(l), met: (l) => { const p = o.play; if (p && !p.met.includes(l)) p.met.push(l); }, say: (s) => { o.log.push(s); }, louder: (n) => { o.noise = lim(o.noise + n); }, later: (h) => { o.hour += h; }, mark: (s) => { o.marks.push(s); } };
}
export function begin(t: Table): boolean {
  const k = kindOf(JOB[t.job.def]); if (k === 'quick') return false;
  t.o.play = { k, s: undefined, n: 0, met: [] }; t.o.play.s = PLAYS[k].begin(t); return true;
}
export const show = (t: Table) => PLAYS[t.o.play!.k].view(t, t.o.play!.s);
export const wisest = (t: Table) => PLAYS[t.o.play!.k].best(t, t.o.play!.s);
/** One thing done. What isn't on the list is passed over. */
export function press(t: Table, k: string): End | void {
  const p = t.o.play!, before = show(t).opts.find((x) => x.key === k); if (!before || before.block) return;
  p.n++; const e = PLAYS[p.k].act(t, p.s, k); if (e) return e; if (p.n >= LONG) return { end: 'turn' };
}
/** What the page can be asked to draw. */
export type Board = ReturnType<(typeof inside | typeof road | typeof lean | typeof hold | typeof talk)['view']>['board'];
