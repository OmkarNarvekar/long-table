// The page for somebody who keeps a shop: the shop and its books, Sundays, the envelope, and what he has done with his hands.
import { useEffect } from 'react';
import type { honestView } from '../../../sim/v2/honest/honest';
import { Hover, Linked, Loading, money, PersonLink, Portrait, typo, useNav } from '../../components';
import { Acts, cap, Card, count, Gauge, Log, Tabs, usePage, useTab, W, type Row } from '../bits';
import { Back } from './Back';

type V = NonNullable<ReturnType<typeof usePage<NonNullable<ReturnType<typeof honestView>>>>>;
type Tab = 'shop' | 'sunday' | 'envelope' | 'hands';

/** The first page of an honest life is the shop, wherever the menu thought that it was going. */
export function ToTheShop() { const nav = useNav(); useEffect(() => nav.go('shop'), []); return <Loading what="Turning the sign round" />; }

export function V2Shop() {
  const v = usePage<NonNullable<ReturnType<typeof honestView>>>('honest');
  const [tab, setTab] = useTab<Tab>('shop', 'shop');
  if (v === undefined) return <Loading what="Turning the sign round" />;
  if (v === null) return <p className="muted">You don't keep a shop.</p>;
  const e = v.envelope, tabs: { key: Tab; label: string }[] = [{ key: 'shop', label: 'The shop' }, ...(v.on ? [{ key: 'sunday' as Tab, label: 'Sunday' }] : []), ...(e && v.on ? [{ key: 'envelope' as Tab, label: 'The envelope' }] : []), { key: 'hands', label: 'Your hands' }], on = tabs.some((t) => t.key === tab) ? tab : 'shop';
  return (
    <div className="v2-honest">
      <header className="corner-head"><div><h1>{v.shops.length === 1 ? v.shops[0].name : 'Your shops'}</h1>
        <p className="ink2">{typo(v.weather)}. <W k="supply">What you buy in</W>: {v.supply.toLowerCase()}.{v.table.sat || !v.on ? '' : ' Nobody has been asked for Sunday yet.'}</p></div></header>
      <Tabs label="Your business" on={on} set={setTab} list={tabs} />
      {on === 'shop' && <Shops v={v} />}
      {on === 'sunday' && <Sunday v={v} />}
      {on === 'envelope' && e && <Envelope v={v} e={e} />}
      {on === 'hands' && <Hands v={v} />}
    </div>
  );
}

const line = (k: Row['k'], n: number, out = false): Row => ({ k, v: money(out ? -n : n) });
function Shops({ v }: { v: V }) {
  return <>
    {v.shops.length === 0 && <p className="notice">You haven't got a shop at the moment. When you've saved a little, somebody will find you a stall.</p>}
    {v.shops.map((s) => {
      const b = s.books;
      return (
        <section key={s.id} className="v2-shop">
          <div className="tab-label"><span>{s.trade.replace(/^An? /, '').toUpperCase()}, {s.hood.toUpperCase()}</span><span>since {s.since}</span></div>
          {v.shops.length > 1 && <h2 className="v2-post">{s.name}</h2>}
          <p className="ink2"><Hover tip={<><h5>{typo(s.way)}</h5><div>{typo(s.wayLine)}</div></>}>{typo(s.way)}</Hover>. {s.size}{s.owned ? ', and you own the walls' : ''}. {s.shut > 0 && <b>Shut for {count(s.shut, 'more week', 'more weeks')}.</b>}</p>
          <div className="v2-gauges">
            <Gauge label={<W k="households">Who buys here</W>} n={(s.custom / Math.max(1, s.seats)) * 100} word={`${s.custom} households, of ${s.seats} who could. ${s.heading}.`} />
            <Gauge label={<W k="shopname">What they say about it</W>} n={s.fame} word={s.fameWord} />
          </div>
          <div className="columns"><div>
            <div className="small muted"><W k="shopbooks">Last month's books</W></div>
            {b ? <dl className="v2-need">{[line('Sold', b.sales), line(<W k="goodscost">What it was made of</W>, b.goods, true), line('Wages', b.wages, true), line(s.owned ? 'Rates' : 'Rent', b.rent, true), ...(b.other ? [line('Everything else', b.other, true)] : []), ...(b.tax ? [line('Tax', b.tax, true)] : [])].map((r, i) => <div key={i}><dt>{r.k}</dt><dd>{r.v}</dd></div>)}<div><dt><b>Yours</b></dt><dd><b>{money(b.net)}</b></dd></div></dl> : <p className="muted">You haven't finished a month yet.</p>}
            {b && b.why.length > 0 && <p className="small ink2">{b.why.map((x) => cap(typo(x) as string).replace(/\.$/, '')).join('. ')}.</p>}
            <p className="small"><W k="settled">If nothing changes</W>, it'll come to about {money(s.next)} a month.</p>
          </div><div>
            <div className="small muted"><W k="whycome">Why people come, and why they don't</W></div>
            <dl className="v2-need">{s.why.map((f) => <div key={f.t}><dt>{typo(f.t)}</dt><dd>{f.n > 0 ? `+${f.n}` : f.n}</dd></div>)}</dl>
            {s.rival && <><p className="small"><b>{s.rival.name}</b> is across the road. {s.rival.word}.</p><Acts list={s.rivalActs} refs={v.refs} art="street" /></>}
          </div></div>
          <div className="columns"><div>
            <div className="small muted"><W k="shophands">Who works here</W>{s.hands.length < s.need ? `, and you're ${count(s.need - s.hands.length, 'pair', 'pairs')} of hands short` : ''}</div>
            <div className="v2-mates">
              {s.keeper && v.refs[s.keeper.id] && <Face v={v} id={s.keeper.id} t="Runs it for you" />}
              {s.hands.map((h) => <Face key={h.id} v={v} id={h.id} t={`${h.craft}. ${h.glad}`} low={h.low} />)}
            </div>
          </div><div>
            <div className="small muted"><W k="regulars">Who you know by name</W></div>
            <div className="v2-mates">{s.regulars.map((r) => <Face key={r.id} v={v} id={r.id} t={`${r.likes}. ${r.glad}`} low={r.low} />)}</div>
          </div></div>
          <p className="small ink2">Prices: {s.price.toLowerCase()}. Goods: {s.goods.toLowerCase()}. Wages: {s.wage.toLowerCase()}.{s.ups.length ? ` You've added ${s.ups.map((u) => u.charAt(0).toLowerCase() + u.slice(1)).join(', ')}.` : ''} It would sell for about {money(s.worth)}.</p>
          <Acts list={s.acts} refs={v.refs} art="door" />
          {s.back && <Back b={s.back} refs={v.refs} />}
        </section>
      );
    })}
    <div className="columns"><div>
      <div className="tab-label"><span><W k="shopbank">THE BANK</W></span><span>{v.bank.owed ? `you owe ${money(v.bank.owed)}` : ''}</span></div>
      <div className="v2-gauges"><Gauge label={<W k="credit">What they think of you</W>} n={v.bank.credit} word={v.bank.word} /></div>
      <p className="small ink2">{v.bank.owed ? `It's ${money(v.bank.pays)} a month, at ${v.bank.rate}%.` : `They'd lend you up to ${money(v.bank.limit)}, at ${v.bank.rate}%.`}</p>
      <Acts list={v.bank.acts} refs={v.refs} art="papers" />
    </div><div>
      {v.log.length > 0 && <><div className="tab-label"><span>LATELY</span></div><Log rows={v.log} /></>}
    </div></div>
  </>;
}
const Face = ({ v, id, t, low }: { v: V; id: number; t: string; low?: boolean }) => (v.refs[id] ? <div><Portrait p={v.refs[id]} size={42} /><div><PersonLink p={v.refs[id]} /><div className={`small ${low ? 'blood' : 'muted'}`}>{typo(t)}</div></div></div> : null);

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
