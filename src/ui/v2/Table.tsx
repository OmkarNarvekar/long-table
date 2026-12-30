// A table with people round it, for anything that they have to be brought to agree on: a question in The Talk, or a table that has been called.
// Whoever is for it sits on the left, whoever is against it on the right, and whoever hasn't made up his mind at the foot. The two ends are
// the answers, and are how the player says which is his.
import { type ReactNode } from 'react';
import type { Act } from '../../sim/v2/kit';
import type { PersonRef } from '../../sim/viewtypes';
import { Hover, typo } from '../components';
import { Face } from '../people';
import './table.css';

export interface AtTable { id: number; p?: PersonRef; name?: ReactNode; /** -100 to 100: against, and for */ n: number; /** what his voice is worth, in squares */ worth: number; mark?: ReactNode; off?: string; still?: boolean; you?: boolean }
export interface End { say: string; mine: boolean; act?: Act }
/** Under this he could go either way. */
const SURE = 60, MOVED = 12;

/** Squares for what a voice is worth: full when he's sure of it, hollow when he could be moved. */
export const Worth = ({ n, sure }: { n: number; sure: boolean }) => <span className={`tt-worth${sure ? '' : ' soft'}`} role="img" aria-label={`Counts for ${n}`}>{Array.from({ length: Math.max(1, Math.min(8, n)) }, (_, i) => <i key={i} />)}</span>;

export function TableTop({ label, ends, people, on, pick, take, busy, children }: { label: string; ends: [End, End]; people: AtTable[]; on?: number; pick?: (id: number) => void; take?: (a: Act) => void; busy?: boolean; children: ReactNode }) {
  const yes = people.filter((x) => x.n >= MOVED), no = people.filter((x) => x.n <= -MOVED), wait = people.filter((x) => Math.abs(x.n) < MOVED);
  const seat = (x: AtTable) => <Face key={x.id} p={x.p} name={x.you ? 'You' : x.name ?? 'last'} still={x.still || x.you} mark={x.mark} on={on === x.id} off={x.off} onPick={pick && !x.you ? () => pick(x.id) : undefined} note={<Worth n={x.worth} sure={Math.abs(x.n) >= SURE} />} />;
  const bench = (l: AtTable[], side: string) => <div className={`tt-bench ${side}`}>{l.length ? l.map(seat) : <Face name="Nobody yet" />}</div>;
  const end = (e: End, side: string) => {
    const say = typo(e.say), shut = e.act?.block !== undefined;
    if (!e.act || !take) return <span className={`tt-end ${side}${e.mine ? ' mine' : ''}`}>{say}</span>;
    return <button type="button" className={`tt-end ${side}${e.mine ? ' mine' : ''}`} aria-pressed={e.mine} disabled={busy || (shut && !e.mine)} onClick={() => { if (!e.mine) take(e.act!); }}>{e.act.tip && !e.mine ? <Hover className="plain-tip" tip={<div>{typo(e.act.tip)}</div>}>{say}</Hover> : say}{shut && !e.mine && <small>{typo(e.act.block!)}</small>}</button>;
  };
  return (
    <div className="tt-room night" role="group" aria-label={label}>
      {end(ends[0], 'yes')}{end(ends[1], 'no')}
      {bench(yes, 'yes')}
      <div className="tt-top"><svg viewBox="0 0 200 120" preserveAspectRatio="none" aria-hidden="true"><ellipse cx="100" cy="66" rx="99" ry="53" className="shade" /><ellipse cx="100" cy="60" rx="99" ry="58" className="edge" /><ellipse cx="100" cy="57" rx="97" ry="55" className="wood" /><path d="M22 27H178M6 47H194M4 67H196M22 87H178" className="grain" /></svg><div>{children}</div></div>
      {bench(no, 'no')}
      {wait.length > 0 && <div className="tt-foot"><span className="tag">Undecided</span><div className="tt-bench">{wait.map(seat)}</div></div>}
    </div>
  );
}
