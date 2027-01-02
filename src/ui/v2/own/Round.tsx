// Other people's things: what has been bought lately, who of the people he knows has what, and the same again on anybody's file. A thing of
// somebody else's is a ticket that opens to what can be done about it.
import { useState } from 'react';
import type { TheirsView, townView } from '../../../sim/v2/own/round';
import { Hover, money, typo } from '../../components';
import { PersonCard, PersonRow } from '../../people';
import { Acts, cap, Nothing, Section, usePage, W, type Refs } from '../bits';
import { Thing } from './Glyph';
import { useLooks } from '../../portraitstyle';
import './own.css';

type Row = TheirsView['things'][number];
/** A row of pictures. Pressing one opens it underneath. */
function Shelf({ things, refs, size = 64 }: { things: Row[]; refs: Refs; size?: number }) {
  const [at, setAt] = useState<number>(), x = things.find((y) => y.id === at);
  return <>
    <div className="own-shelf">{things.map((y) => (
      <Hover key={y.id} as="div" tip={<><h5>{y.n}</h5><div>{typo(y.how)}.</div></>}>
        <button type="button" aria-label={y.n} aria-expanded={y === x} onClick={() => setAt(y === x ? undefined : y.id)}><Thing sort={y.sort} k={y.k} size={size} /></button>
      </Hover>))}</div>
    {x && <div className="own-theirs"><h3 className="own-name">{typo(x.n)}</h3><p className="line">{typo(x.line)} <span className="muted">{typo(x.how)}.</span></p><Acts key={x.id} list={x.acts} refs={refs} art="door" /></div>}
  </>;
}
export function Round({ v, refs }: { v: ReturnType<typeof townView>; refs: Refs }) {
  return <>
    <Section title={<W k="owntown">Bought lately</W>}>
      {v.news.length ? v.news.map((x) => refs[x.who] && (
        <div key={x.id} className="own-news"><Thing sort={x.sort} k={x.k} size={52} /><PersonRow p={refs[x.who]} line={`${cap(x.n)}, from ${x.shop}${x.to ? `, for ${x.to}` : ''}.${x.like ? ' It’s the same as yours.' : x.gone ? ' You could have had it.' : ''}`} end={<>{money(x.price)}<small>{x.d}</small></>} /></div>
      )) : <Nothing>Nobody you know has been to the shops lately.</Nothing>}
    </Section>
    <Section title={<W k="owndressed">Who has what</W>}>
      {v.folk.length ? <div className="v2-grid desk-grid">{v.folk.map((x) => refs[x.id] && <PersonCard key={x.id} p={refs[x.id]} top={refs[x.id].kin ? `Your ${refs[x.id].kin}` : cap(refs[x.id].post)} line={`Shows ${x.shows} out of 100`}><Shelf things={x.things} refs={refs} /></PersonCard>)}</div> : <Nothing>Nobody you know has anything worth looking at.</Nothing>}
    </Section>
  </>;
}
/** On somebody's file. */
export function OnFile({ id }: { id: number }) {
  const hidden = useLooks().town === 'hide', v = usePage<TheirsView>('theirs', id); if (hidden || !v || !v.id) return null;
  return <Section title={<W k="owntheirs">What they’ve got</W>}>{v.things.length ? <Shelf things={v.things} refs={v.refs} size={72} /> : <Nothing>Nothing that anybody would notice.</Nothing>}{v.shut && <p className="own-none"><W k="ownshut">You’ve never been in the house</W>.</p>}</Section>;
}
