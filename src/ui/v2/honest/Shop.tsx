// The page for somebody who keeps a shop: the shop and its books, Sundays, the envelope, and what he has done with his hands.
import { useEffect } from 'react';
import { Linked, Loading, money, PersonLink, typo, useNav } from '../../components';
import { Acts, Card, Gauge, Tabs, usePage, useTab, W } from '../bits';
import type { Act } from '../../../sim/v2/kit';
import type { Page } from '../../../sim/v2/named';
import { Bank, Face, Shops, type HonestPage, type V } from './Counter';
import { Market } from './Market';
import './honest.css';

type Tab = 'shop' | 'market' | 'sunday' | 'envelope' | 'hands';

/** The first page of an honest life is the shop, wherever the menu thought that it was going. */
export function ToTheShop() { const nav = useNav(); useEffect(() => nav.go('shop'), []); return <Loading what="Turning the sign round" />; }

/** Somebody who hasn't got one. */
function Doorway({ v }: { v: Page<{ none: true; acts: Act[] }> }) {
  return <div className="v2-honest"><header className="corner-head"><div><h1>An honest shop</h1><p className="ink2">There's an empty one on your street, with a sheet of newspaper over the glass. Anybody can keep a shop. You don't have to give up anything to do it.</p></div></header>
    <p className="small muted">It's a real business, with <W k="shophands">people</W>, <W k="supply">prices</W> and <W k="shopbooks">books</W> of its own. Somebody runs it for you, and what it earns is <W k="cleanshop">clean</W>.</p>
    <Acts list={v.acts} refs={v.refs} art="door" /></div>;
}

export function V2Shop() {
  const v = usePage<HonestPage>('honest') as V | Page<{ none: true; acts: Act[] }> | null | undefined;
  const [tab, setTab] = useTab<Tab>('shop', 'shop');
  if (v === undefined) return <Loading what="Turning the sign round" />;
  if (v === null) return <p className="muted">You don't keep a shop.</p>;
  if ('none' in v) return <Doorway v={v} />;
  const e = v.envelope, tabs: { key: Tab; label: string }[] = [{ key: 'shop', label: v.shops.length === 1 ? 'The shop' : 'The shops' }, { key: 'market', label: 'Prices' }, ...(v.on ? [{ key: 'sunday' as Tab, label: 'Sunday' }] : []), ...(e && v.on ? [{ key: 'envelope' as Tab, label: 'The envelope' }] : []), ...(v.owner ? [] : [{ key: 'hands' as Tab, label: 'Your hands' }])], on = tabs.some((t) => t.key === tab) ? tab : 'shop';
  return (
    <div className="v2-honest">
      <header className="corner-head"><div><h1>{v.shops.length === 1 ? v.shops[0].name : 'Your shops'}</h1>
        <p className="ink2">{typo(v.weather)}.{v.table.sat || !v.on ? '' : ' Nobody has been asked for Sunday yet.'}</p></div></header>
      <Tabs label="Your business" on={on} set={setTab} list={tabs} />
      {on === 'shop' && <><Shops v={v} /><Bank v={v} /></>}
      {on === 'market' && <Market v={v} />}
      {on === 'sunday' && <Sunday v={v} />}
      {on === 'envelope' && e && <Envelope v={v} e={e} />}
      {on === 'hands' && <Hands v={v} />}
    </div>
  );
}

function Sunday({ v }: { v: V }) {
  return <>
    <div className="tab-label"><span><W k="threesides">WHO THINKS THAT YOU'RE THEIRS</W></span></div>
    <div className="v2-gauges">{v.sides.map((s) => <Gauge key={s.key} label={<W k={s.key === 'city' ? 'sidecity' : s.key === 'trade' ? 'sidetrade' : 'sidestreet'}>{s.label}</W>} n={s.n} word={`${s.word}.`} tone={s.n < 20 ? 'blood' : undefined} />)}</div>
    <div className="tab-label"><span><W k="sundaytable">ONE SUNDAY A MONTH</W></span></div>
    {v.table.sat ? <p className="ink2">You've had this month's. The plates are still by the sink.</p> : <>
      <p className="ink2">There's one chair, and these are the people who'd come. Everybody on the street will know who it was by Monday.</p>
      <div className="desk-grid v2-grid">{v.table.asked.map((a) => <Card key={a.id} p={v.refs[a.id]} refs={v.refs} top={a.side} line={a.who} rows={[{ k: 'If they come', v: typo(a.offers) }, { k: 'And then', v: typo(a.heard) }]} />)}</div>
    </>}
    <Acts list={v.table.acts} refs={v.refs} art="table" />
    {v.table.past.length > 0 && <p className="small muted">You've had: {v.table.past.map((x, i) => v.refs[x.id] && <span key={i}>{i ? ', ' : ''}<PersonLink p={v.refs[x.id]} /></span>)}.</p>}
  </>;
}

function Envelope({ v, e }: { v: V; e: NonNullable<V['envelope']> }) {
  return <>
    <div className="tab-label"><span><W k="shopenvelope">THE ENVELOPE</W></span>{e.outfit && <span>{e.outfit}</span>}</div>
    <div className="columns"><div>
      <Card p={e.who === undefined ? undefined : v.refs[e.who]} refs={v.refs} top="Comes on Fridays" line={typo(e.word)} rows={[...(e.paid ? [{ k: 'You\'ve given them', v: money(e.paid) }] : []), ...(e.stands === 'refusing' ? [{ k: <W k="longyear">Months without paying</W>, v: `${Math.min(e.months, 13)} of 13` }] : []), ...(e.guard ? [{ k: 'A policeman', v: 'Walks home past your door' }] : [])]} />
      {!e.over && <div className="v2-gauges"><Gauge label={<W k="shoppress">How much they mind</W>} n={e.press} tone={e.press > 55 ? 'blood' : undefined} word={e.press > 70 ? 'Something is going to happen' : e.press > 40 ? 'They talk about you' : 'They\'ve got other things to think about'} /></div>}
      <Acts list={e.acts} refs={v.refs} art="envelope" />
    </div><div>
      {!e.over && <><div className="small muted"><W k="otherspay">Who else hands something over</W></div>
        <div className="v2-allies">{e.allies.map((a) => <div key={a.id}><Face v={v} id={a.id} t={a.line} />{a.with ? <p className="small"><b>Would stand with you.</b></p> : <Acts list={a.acts} refs={v.refs} art="door" />}</div>)}</div></>}
    </div></div>
  </>;
}

function Hands({ v }: { v: V }) {
  return <>
    <div className="tab-label"><span><W k="yourhands">YOUR HANDS</W></span><span>since {v.since}</span></div>
    <p className="ink2">{v.clean ? 'There\'s nothing here that you\'d mind somebody reading out.' : 'Some of this is only known to one other person.'}</p>
    <ol className="v2-log">{v.hands.map((h, i) => <li key={i} className={h.crossed ? 'crossed' : ''}>{h.y}. <Linked text={h.t} />{h.by !== undefined && v.refs[h.by] ? <span className="small"> <W k="knowsit">Somebody knows</W>: <PersonLink p={v.refs[h.by]} />.</span> : h.out ? <span className="small muted"> It came out.</span> : null}</li>)}</ol>
    {v.hands.length === 0 && <p className="muted">You haven't done anything yet that anybody would remember.</p>}
    <Acts list={v.handsActs} refs={v.refs} art="street" />
  </>;
}
