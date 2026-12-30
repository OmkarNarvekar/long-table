// What is on the court's list, on The Department: what is coming up, how the last few went, and what the prosecutor makes of you.
import type { docketView } from '../../../sim/v2/court/view';
import { typo } from '../../components';
import { Section, Sub } from '../../kit';
import { Name, PersonCard, PersonRow } from '../../people';
import { Acts, cap, count, Nothing, W, type Refs } from '../bits';

export function Docket({ v, refs, acts }: { v: NonNullable<ReturnType<typeof docketView>>; refs: Refs; acts?: Parameters<typeof Acts>[0]['list'] }) {
  if (!v.due.length && !v.past.length && !v.da && !acts?.length) return null;
  return (
    <Section title={<W k="docket">In court</W>} id="law.court">
      <div className="dp-two"><div>
        {v.due.map((d, i) => { const line = `${typo(cap(d.what))}, about ${typo(d.crime)}. ${d.by === 'You' ? 'You do' : `${typo(cap(d.by))} does`} the talking.`; return refs[d.who] ? <PersonRow key={i} p={refs[d.who]} line={line} end={d.on} /> : <p key={i} className="dp-say">{line} {d.on}.</p>; })}
        {!v.due.length && <Nothing>Nothing is waiting to be heard.</Nothing>}
        {v.past.length > 0 && <><Sub aside={`${v.won} won of ${v.of}`}>What’s been heard</Sub>{v.past.map((p, i) => refs[p.who] && <PersonRow key={i} p={refs[p.who]} face={false} line={refs[p.by] && <>The witness was <Name p={refs[p.by]} />.</>} end={`${p.won ? 'walked' : 'went down'}, ${p.year}`} tone={p.won ? undefined : 'blood'} />)}</>}
      </div><div>{v.da && <PersonCard p={refs[v.da.who]} top="The prosecutor" line={`You’ve met in court ${v.da.faced === 1 ? 'once' : count(v.da.faced, 'time')}`} rows={[{ k: <W k="daknows">Noticed</W>, v: v.da.line }]} />}<Acts list={acts} refs={refs} art="court" /></div></div>
    </Section>
  );
}
