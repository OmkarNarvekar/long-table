// Whatever is being played out by the hour, in one of the honest trades and in the vote. This gets the view and the way to do something, and
// each play brings a stage of its own.
import type { ReactNode } from 'react';
import type { PersonRef } from '../../../sim/viewtypes';
import { usePlay, Waiting, type Playing } from '../stage/Stage';
import { Vote } from '../firm/Vote';
import { Morning, Run } from './BankNow';
import { Strike } from './HallNow';
import { Night } from './PressNow';

export interface Now { kind: string; refs: Record<number, PersonRef> }
/** What every one of them is given. */
export type Play<V> = Playing<V & { refs: Record<number, PersonRef> }>;
const PLAYS: Record<string, (p: Play<never>) => ReactNode> = { morning: Morning as never, run: Run as never, strike: Strike as never, night: Night as never, vote: Vote as never };
/** `page` is where to look, and `act` is who to tell. */
export function LivingOverlay({ page = 'livingnow', act = 'living' }: { page?: string; act?: string }) {
  const { v, ...s } = usePlay<Now>({ page, act, home: { do: 'home' } });
  if (v === undefined) return <Waiting />;
  const It = v && PLAYS[v.kind];
  return It ? <It {...({ v, ...s } as unknown as Play<never>)} /> : null;
}
