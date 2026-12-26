// Everybody else: the Long Table seen from the door, the ones along the wall, and the ones outside on the pavement.
import { useState } from 'react';
import type { outfitsView, outfitView, OutfitCard } from '../../sim/v2/views';
import type { tablesView } from '../../sim/v2/tables';
import { Hover, Loading, PersonLink, Portrait, typo } from '../components';
import { Acts, cap, Card, count, Gauge, Log, Tabs, usePage, useTab, W } from './bits';
import { Next } from './Street';

interface Cycle { label: string; line: string; phase: string; dead: number; months: number; hot: { id: number; name: string; n: number }[] }
const COLOUR = (hue = 0) => `var(--oc${Math.abs(hue) % 12})`;

export function V2Outfits() {
  const [tab, setTab] = useTab<'all' | 'tables'>('outfits', 'all'), v = usePage<ReturnType<typeof outfitsView>>('outfits'), cy = usePage<Cycle>('cycle'), t = usePage<ReturnType<typeof tablesView>>('tables');
  const [on, setOn] = useState<number>();
  if (!v || !t) return <Loading what="Counting the chairs" />;
  const of = (n: number) => v.rows.filter((o) => o.tier === n), pick = (id: number) => setOn(on === id ? undefined : id), calls = t.calls.length;
  return (
    <div className="v2-outfits">
      <h1>Who's who</h1>
      {cy && <div className={`v2-temper ${cy.phase}`}><b><W k="temperature">{cy.label}</W></b><span>{typo(cy.line)}{cy.dead > 3 ? ` ${cy.dead} dead in ${count(Math.max(1, cy.months), 'month')}.` : ''}</span>{cy.hot.length > 0 && <span className="small">Worst in {cy.hot.slice(0, 4).map((h) => h.name).join(', ')}.</span>}</div>}
      <Tabs label="Outfits" on={tab} set={setTab} list={[{ key: 'all', label: 'Every outfit' }, { key: 'tables', label: 'Tables', n: calls }]} />
      {tab === 'tables' ? <Tables v={t} /> : <>
        <div className="v2-room">
          <div className="v2-table"><span className="tag"><W k="tier">At the long table</W></span>{of(1).map((o) => <Chair key={o.id} o={o} on={on === o.id} pick={pick} />)}<div className="wood" aria-hidden="true" /></div>
          {on !== undefined && v.rows.find((o) => o.id === on)?.tier === 1 && <Detail id={on} />}
          <div className="v2-wall"><span className="tag"><W k="tier">Standing along the wall</W></span>{of(2).map((o) => <Chair key={o.id} o={o} small on={on === o.id} pick={pick} />)}{!of(2).length && <p>Nobody, this year.</p>}</div>
          {on !== undefined && v.rows.find((o) => o.id === on)?.tier === 2 && <Detail id={on} />}
        </div>
        {[3, 4].map((n) => <section key={n} className="v2-pave"><div className="tab-label"><span><W k="tier">{n === 3 ? 'OUT ON THE PAVEMENT' : 'ON THE CORNERS'}</W></span><span>{of(n).length}</span></div>
          <div className="v2-chips">{of(n).map((o) => <button key={o.id} className={`${o.mine ? 'mine ' : ''}${on === o.id ? 'on' : ''}`} aria-pressed={on === o.id} onClick={() => pick(o.id)}><i style={{ background: COLOUR(o.hue) }} /><b>{cap(o.name)}</b><small>{o.hood}{o.men !== undefined ? `, ${o.men}` : ''}</small></button>)}</div>
          {on !== undefined && v.rows.find((o) => o.id === on)?.tier === n && <Detail id={on} />}</section>)}
        {v.next && <Next n={v.next} />}
      </>}
    </div>
  );
}
function Chair({ o, on, pick, small }: { o: OutfitCard; on: boolean; pick: (id: number) => void; small?: boolean }) {
  return <button className={`v2-chair${on ? ' on' : ''}${o.mine ? ' mine' : ''}`} aria-pressed={on} onClick={() => pick(o.id)}>{o.boss ? <Portrait p={o.boss} size={small ? 48 : 68} /> : <span className="chair" aria-hidden="true" />}<b>{cap(o.name)}</b><small>{o.men !== undefined ? count(o.men!, 'person', 'people') : 'nobody knows how many'}</small><i style={{ background: COLOUR(o.hue) }} /></button>;
}
type Det = NonNullable<ReturnType<typeof outfitView>>;
function Detail({ id }: { id: number }) {
  const o = usePage<Det>('outfit', id);
  if (!o) return <div className="v2-detail"><Loading what="Asking about them" /></div>;
  return (
    <article className="desk v2-detail">
      <header>{o.boss && <Portrait p={o.boss} size={64} />}<div><div className="t"><W k="tier">{cap(o.size)}</W>, <Hover tip={typo(o.kindLine)}>{o.kind.toLowerCase()}</Hover></div><div className="n">{cap(o.name)}{o.alias ? ` ("${o.alias}")` : ''}</div><div className="small muted">{o.boss ? <>Run by <PersonLink p={o.boss} />. </> : 'You don\'t know who runs it. '}{o.men !== undefined ? `${count(o.men ?? 0, 'person', 'people')} and ` : ''}{count(o.places, 'place')}, {o.hood}.</div></div></header>
      <div className="v2-gauges"><Gauge label={<W k="cred">Who knows the name</W>} n={o.presence} word={cap(o.presenceWord)} />{o.seen && <Gauge label={<W k="cred">Do they keep their word</W>} n={o.word} word={cap(o.wordWord)} />}</div>
      <dl>{o.patron && <div><dt><W k="patron">Answers to</W></dt><dd>{o.patron.name}{o.patron.who ? `, through ${o.patron.who}` : ''}</dd></div>}{o.gangs.length > 0 && <div><dt>Behind them</dt><dd>{o.gangs.map((g) => g.name).join(', ')}</dd></div>}<div><dt><Hover tip="Every kind of outfit fights in its own way.">In a war</Hover></dt><dd>{typo(o.war.style)} {typo(o.war.weak)}</dd></div><div><dt>When a boss dies</dt><dd>{o.passes.how}. {typo(o.passes.line)}</dd></div></dl>
    </article>
  );
}
function Tables({ v }: { v: NonNullable<ReturnType<typeof usePage<ReturnType<typeof tablesView>>>> }) {
  const r = v.refs, m = v.mine, top = Math.max(1, ...(m?.seats.map((s) => s.weight) ?? [1]));
  return (
    <>
      {v.calls.map((c) => { const max = Math.max(1, ...c.rows.map((x) => x.weight)); return <Card key={c.id} name={c.label} top={`${c.who}, ${c.where}`} line={`${c.by ? `Called by ${c.by}. ` : ''}It sits in ${count(c.days, 'day')}`} flag={c.said ? undefined : 'They want to know what you say'} acts={c.acts} refs={r} art="table" tabs="Have your say"><p className="v2-text">{typo(c.ask)}</p><div className="v2-voices">{c.rows.map((x) => <div key={x.id} className={x.n > 0 ? 'yes' : x.n < 0 ? 'no' : ''}><span>{cap(x.name)}</span><span className="op-bar"><i style={{ width: `${(x.weight / max) * 100}%` }} /></span><Hover tip={typo(String(x.why ?? 'They haven\'t said.'))}>{x.n > 8 ? 'for it' : x.n < -8 ? 'against it' : 'waiting to see'}</Hover></div>)}</div></Card>; })}
      {!v.calls.length && <div className="notice calm">Nobody has called a table. {v.others.length ? `${v.others[0].who} ${v.others.length > 1 ? 'and others are' : 'is'} busy with one of their own.` : ''}</div>}
      <Acts list={v.acts} refs={r} art="table" />
      <div className="columns"><div>{m && <><div className="tab-label"><span><W k="table">{m.label.toUpperCase()}</W></span></div><p className="small ink2">{cap(m.where)}. The longer the bar, the more it counts when they speak.</p>{m.out && <p className="blood">You've been put outside the door.</p>}<div className="v2-voices two">{m.seats.map((s) => <div key={s.id} className={s.mine ? 'yes' : ''}><span>{s.mine ? <b>You</b> : cap(s.name)}</span><span className="op-bar"><i style={{ width: `${(s.weight / top) * 100}%` }} /></span></div>)}</div></>}</div>
        <div><div className="tab-label"><span>WHAT HAS BEEN SETTLED</span></div>{v.rulings.length ? <Log rows={v.rulings} /> : <p className="muted small">Nothing yet.</p>}</div></div>
    </>
  );
}
