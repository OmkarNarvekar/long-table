// The sub-director for the work: who comes to the player about a job. It has the tips with a story in them, the jobs that pick up an old
// grudge, and what a job of his has left behind (cards/work). Everything else about the work goes on without the Director: the board, the odds,
// the pay, the crews and other men's jobs are the bookkeeping of jobs.ts. A man who works a lot is talked about, so how often there is one
// depends on how much he has done lately, and not on whether the month is quiet.
import { WORK_CARDS } from '../cards/work';
import { over } from '../cards/work/kit';
import { boardOf } from '../jobs';
import { inLife } from '../scenekit';
import type { Person } from '../types';
import { isJailed, type Ctx } from '../world';
import { Subject } from './subject';

/** The chance in a month that somebody comes to him about the work. */
export const workRate = ({ w }: Ctx, p: Person): number => {
  // never two on each other's heels
  if (WORK_CARDS.some((x) => w.day - (w.player.marks?.[x.rests] ?? -999) < 60)) return 0;
  const late = (w.jobs ?? []).filter((j) => j.done && j.leader === p.id && j.result !== 'lapsed' && w.day - over(j) < 200).length;
  if (!late && !(inLife(p) && !boardOf(w).length)) return inLife(p) ? 0.1 : 0;
  return Math.min(0.45, 0.15 + late * 0.05);
};
class Work extends Subject {
  readonly tries = 6;
  readonly claim = 2;
}
export const WORK_DIRECTOR = new Work('the work', WORK_CARDS, (c, p) => !isJailed(c.w, p) && c.rng.chance(workRate(c, p)));
