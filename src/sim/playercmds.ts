// The player's hand on the work, the seats and the deniables: what the screens send, checked and paid for in hours.
import { ext } from './ext';
import { isScore } from './heist/build';
import type { Job } from './types';
import { chron, isAlive, spendHours, type Ctx } from './world';
import { JOB } from './data/jobs';
import { planJob, sendOn, startOwnIdea } from './jobs';
import { bringIn, calm, cutLoose, sendAway, silence, standBehind } from './deniables';
import { deniableActions } from './view3';
import { approachSeat, digInto, seatsOf, touchHolds, type ApproachMethod } from './seats';
import { seatsView } from './view3';
import { forceAct } from './force/cmds';
import { remember } from './world';
import { first } from './text';

export function cmdPlanJob(c: Ctx, job: number, approach: string, crew: number[], cut: Job['cut'], cautions: string[] = []): string {
  return planJob(c, job, approach, crew, cut, cautions);
}

export function cmdSendJob(c: Ctx, job: number): string {
  return sendOn(c, job);
}

export function cmdOwnJob(c: Ctx, key: string, hood: number): string | { job: number; score?: boolean } {
  const { w } = c;
  if ((w.player.ap ?? 0) < 1) return 'Not enough hours left today.';
  const j = startOwnIdea(c, key, hood);
  if (!j) return 'That will not work here, now.';
  spendHours(w, 1);
  return { job: j.id, score: isScore(j) };
}

/** Turn down an offer. The man who brought it notices. */
export function cmdDropJob(c: Ctx, id: number): string {
  const { w } = c;
  const j = (w.jobs ?? []).find((x) => x.id === id);
  const pl = w.people[w.player.charId];
  if (!j || j.started !== undefined || j.done || j.leader !== pl?.id) return '';
  j.done = true; j.result = 'lapsed'; ext.jobLapsed(c, j);
  const g = j.giver !== undefined ? w.people[j.giver] : undefined;
  if (g && isAlive(g) && (j.source === 'capo' || j.source === 'crew')) remember(w, g.id, pl.id, { kind: 'slight', act: 'turned_down_job', w: j.source === 'capo' ? 6 : 3 });
  return g && j.source === 'capo' ? `You told ${first(g)} you would pass on ${JOB[j.def].label.charAt(0).toLowerCase() + JOB[j.def].label.slice(1)}. ${first(g)} said that was fine, in the way that means it is not.` : 'You let it go.';
}

export function cmdCutout(c: Ctx, key: string, target: number): string {
  const { w } = c;
  const pl = w.people[w.player.charId];
  const x = w.people[target];
  if (!pl || !x) return '';
  const a = deniableActions(w, pl, x).find((y) => y.key === key);
  if (!a || !a.enabled) return a?.reason ?? 'Not possible.';
  spendHours(w, 1);
  switch (key) {
    case 'calm': return calm(c, pl, x);
    case 'away': return sendAway(c, pl, x);
    case 'bring': return bringIn(c, pl, x);
    case 'loose': return cutLoose(c, pl, x);
    case 'silence': return silence(c, pl, x);
    case 'stand': return standBehind(c, pl, x, 1);
  }
  return '';
}

export function cmdSeat(c: Ctx, key: string, target: number): string {
  const { w } = c;
  const pl = w.people[w.player.charId];
  if (!pl || pl.outfitId === null) return 'You need an outfit behind you.';
  const s = seatsOf(w).find((x) => x.id === target);
  if (!s) return '';
  const row = seatsView(w).insts.flatMap((i) => i.seats).find((r) => r.id === s.id);
  const a = row?.actions.find((x) => x.key === key);
  if (!a || !a.enabled) return a?.reason ?? 'Not possible.';
  // a precinct captain is not a payroll entry: he says what he takes and what he won't have (force/)
  if (key === 'envelope' && s.kind === 'captain') return forceAct(c, { key: 'terms:sit', seat: s.id });
  spendHours(w, 2);
  const o = w.outfits[pl.outfitId];
  let text: string;
  if (key === 'dig') text = digInto(c, pl, s);
  else if (key === 'drop') {
    delete s.payroll[o.id];
    touchHolds();
    const h = w.people[s.holder ?? -1];
    if (h && isAlive(h)) remember(w, h.id, pl.id, { kind: 'slight', act: 'stopped_paying', w: 10 });
    text = `The envelope to ${h ? first(h) : 'the office'} stopped coming. ${h ? `${first(h)} will notice by the end of the month.` : ''}`;
  } else text = approachSeat(c, o, pl, s, key as ApproachMethod).text;
  chron(w, { kind: 'action', text, people: [pl.id, ...(s.holder !== undefined ? [s.holder] : [])], houses: [pl.houseId], weight: 1, public: false });
  return text;
}
