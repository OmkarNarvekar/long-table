// What is on the court's list, on the page about the law: what is coming up, how the last few went, and what the prosecutor makes of you.
import type { docketView } from '../../../sim/v2/court/view';
import type { PersonRef } from '../../../sim/viewtypes';
import { PersonLink, typo } from '../../components';
import { cap, Card, count, W } from '../bits';

export function Docket({ v, refs }: { v: NonNullable<ReturnType<typeof docketView>>; refs: Record<number, PersonRef> }) {
  const link = (id: number) => (refs[id] ? <PersonLink p={refs[id]} /> : 'Somebody');
  return <><div className="tab-label"><span><W k="docket">IN COURT</W></span></div>
    <div className="columns"><div>
      {v.due.map((d, i) => <div key={i} className="mem"><span><b>{typo(d.what)}</b>, on {d.on}<div className="small muted">{link(d.who)}, about {typo(d.crime)}. {d.by === 'You' ? 'You do the talking' : `${typo(cap(d.by))} does the talking`}.</div></span></div>)}
      {!v.due.length && <p className="ink2">Nothing is waiting to be heard.</p>}
      {v.past.length > 0 && <><p className="small">You've won {v.won} of {count(v.of, 'case')}.</p>{v.past.map((p, i) => <div key={i} className="mem"><span>{p.year}. {link(p.who)} {p.won ? 'walked' : 'went down'}<div className="small muted">The witness was {link(p.by)}.</div></span></div>)}</>}
    </div><div>{v.da && <Card p={refs[v.da.who]} refs={refs} top="The prosecutor" line={`You've met in court ${v.da.faced === 1 ? 'once' : count(v.da.faced, 'time')}`} rows={[{ k: <W k="daknows">What they've noticed</W>, v: v.da.line }]} />}</div></div></>;
}
