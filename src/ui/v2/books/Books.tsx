// The page for somebody who keeps other people's books: the desk and its boxes, what he knows, what he has signed, and a family's money.
import { useEffect } from 'react';
import type { booksView } from '../../../sim/v2/books/view';
import { Loading, money, PersonLink, Portrait, typo, useNav } from '../../components';
import { Acts, cap, Card, count, Gauge, Log, Tabs, usePage, useTab, W } from '../bits';

type V = NonNullable<ReturnType<typeof usePage<NonNullable<ReturnType<typeof booksView>>>>>;
type Tab = 'desk' | 'known' | 'signed' | 'family';
export function ToTheBooks() { const nav = useNav(); useEffect(() => nav.go('books'), []); return <Loading what="Climbing the stairs" />; }

export function V2Books() {
  const v = usePage<NonNullable<ReturnType<typeof booksView>>>('books'), [tab, setTab] = useTab<Tab>('books', 'desk');
  if (v === undefined) return <Loading what="Climbing the stairs" />;
  if (v === null) return <p className="muted">You don't keep anybody's books.</p>;
  const tabs: { key: Tab; label: string; n?: number }[] = [{ key: 'desk', label: 'The desk' }, { key: 'known', label: 'The other book', n: v.known.length }, { key: 'signed', label: 'Your name on it', n: v.signed.length }, ...(v.family ? [{ key: 'family' as Tab, label: 'Their money' }] : [])], on = tabs.some((t) => t.key === tab) ? tab : 'desk';
  return (
    <div className="v2-books">
      <header className="corner-head"><div><h1>{typo(v.rung.label)}</h1><p className="ink2">{typo(v.rung.line)}</p></div></header>
      <Tabs label="Your work" on={on} set={setTab} list={tabs} />
      {on === 'desk' && <Desk v={v} />}
      {on === 'known' && <Known v={v} />}
      {on === 'signed' && <Signed v={v} />}
      {on === 'family' && v.family && <Theirs v={v} f={v.family} />}
    </div>
  );
}

function Desk({ v }: { v: V }) {
  const m = v.money, odd = v.clients.filter((k) => k.odd), rest = v.clients.filter((k) => !k.odd);
  return <>
    <div className="v2-gauges">
      <Gauge label={<W k="bkname">What people say about you</W>} n={v.name} word={v.rung.next ? `Next: ${v.rung.next.charAt(0).toLowerCase()}${v.rung.next.slice(1)}` : 'There\'s nobody above you'} />
      <Gauge label={<W k="bkshelf">The shelf</W>} n={(v.clients.length / Math.max(1, v.room)) * 100} word={`${count(v.clients.length, 'client')}, and room for ${v.room}`} />
    </div>
    {v.best > 0 && <p className="small ink2"><W k="bkrun">Read right, one after another</W>: {v.run}. Your best is {v.best}.</p>}
    <div className="tab-label"><span><W k="bkodd">SOMETHING DOESN'T ADD UP</W></span><span>{odd.length ? count(odd.length, 'box', 'boxes') : ''}</span></div>
    {odd.length ? <div className="desk-grid v2-grid">{odd.map((k) => <Client key={k.k} v={v} k={k} />)}</div> : <p className="muted">Everything on the shelf adds up, as far as anybody knows.</p>}
    <div className="tab-label"><span><W k="bkclients">WHOSE BOOKS YOU KEEP</W></span></div>
    <div className="desk-grid v2-grid">{rest.map((k) => <Client key={k.k} v={v} k={k} />)}</div>
    <div className="columns"><div>
      <div className="small muted"><W k="bkmonth">A month of it</W></div>
      <dl className="v2-need"><div><dt>Your clients</dt><dd>{money(m.fees)}</dd></div><div><dt><W k="bksmall">Small books</W>, {m.small} of them</dt><dd>{money(m.smallPay)}</dd></div>{m.board > 0 && <div><dt>The bank's chair</dt><dd>{money(m.board)}</dd></div>}<div><dt>The room</dt><dd>{money(-m.rent)}</dd></div>{m.wages > 0 && <div><dt>Clerks</dt><dd>{money(-m.wages)}</dd></div>}<div><dt><b>Yours</b></dt><dd><b>{money(m.net)}</b></dd></div></dl>
    </div><div>
      <div className="small muted"><W k="bkclerks">Who else has a desk</W></div>
      {v.clerks.length ? <div className="v2-mates">{v.clerks.map((x) => v.refs[x.id] && <div key={x.id}><Portrait p={v.refs[x.id]} size={42} /><div><PersonLink p={v.refs[x.id]} /><div className="small muted">{x.craft}</div></div></div>)}</div> : <p className="muted">Nobody. It's a quiet room.</p>}
    </div></div>
    <Acts list={v.deskActs} refs={v.refs} art="papers" />
    {v.log.length > 0 && <><div className="tab-label"><span>LATELY</span></div><Log rows={v.log} /></>}
  </>;
}
function Client({ v, k }: { v: V; k: V['clients'][number] }) {
  return <Card p={v.refs[k.owner.id]} refs={v.refs} name={typo(cap(k.firm))} top={k.family ? 'The family\'s own' : cap(k.what)} line={v.refs[k.owner.id] ? <PersonLink p={v.refs[k.owner.id]} /> : undefined}
    flag={k.odd ? `${count(k.odd.left, 'month')} before they give up on you` : undefined} quirk={k.odd?.t} art="papers" acts={k.acts}
    rows={[{ k: 'Pays you', v: `${money(k.fee)} a month` }, { k: <W k="bktrust">Trusts you</W>, v: k.trust >= 80 ? 'With anything' : k.trust >= 55 ? 'With most things' : k.trust >= 30 ? 'With the books' : 'Counts it after you' }, { k: 'Since', v: `${k.since}` }]} />;
}
function Known({ v }: { v: V }) {
  return <>
    <div className="tab-label"><span><W k="bkknown">THE BOOK THAT'S ONLY YOURS</W></span></div>
    {v.known.length === 0 ? <p className="muted">There's nothing in it yet. When you catch somebody, you can write it here and say nothing.</p> : <><p className="ink2">Each of these is good for one thing, once.</p>
      <div className="desk-grid v2-grid">{v.known.map((x, i) => <Card key={i} p={v.refs[x.id]} refs={v.refs} top={`${cap(x.firm)}, ${x.y}`} quirk={x.t} line={x.dead ? 'Dead. It doesn\'t matter now.' : undefined} acts={x.acts} art="papers" />)}</div></>}
  </>;
}
function Signed({ v }: { v: V }) {
  return <>
    <div className="v2-gauges"><Gauge label={<W k="bkdoubt">How much the tax man wonders</W>} n={v.doubt} tone={v.doubt > 50 ? 'blood' : undefined} word={v.doubt > 70 ? 'He has a drawer with your name on it' : v.doubt > 40 ? 'He reads yours with his coat off' : v.doubt > 15 ? 'He has noticed you' : 'He thinks of you as tidy'} /></div>
    {v.tricks.length > 0 && <p className="ink2"><W k="bktricks">He knows to look for</W> {v.tricks.join(', ')}.</p>}
    <div className="tab-label"><span><W k="bksigned">PAGES THAT AREN'T TRUE</W></span></div>
    {v.signed.length === 0 ? <p className="muted">There isn't a page in the city with your name on it that isn't so.</p> : <ol className="v2-log">{v.signed.map((x, i) => <li key={i}>{x.y}. {typo(cap(x.firm))} had {money(x.n)} that it never made.{x.read ? <span className="small blood"> Somebody has read this one.</span> : null}</li>)}</ol>}
    <Acts list={v.signedActs} refs={v.refs} art="papers" />
  </>;
}
function Theirs({ v, f }: { v: V; f: NonNullable<V['family']> }) {
  return <>
    <div className="columns"><div><Card p={v.refs[f.boss.id]} refs={v.refs} top={f.name} rows={[{ k: <W k="bkhid">You've put away</W>, v: money(f.total) }, ...(f.kept ? [{ k: <W k="bkkept">What stuck to your fingers</W>, v: money(f.kept), tone: 'blood' as const }] : [])]} /></div>
      <div><div className="v2-gauges"><Gauge label={<W k="bkfam">What they think of you</W>} n={f.trust} tone={f.trust < 25 ? 'blood' : undefined} word={f.trust > 70 ? 'You\'d be missed' : f.trust > 40 ? 'You\'re useful' : 'You\'re watched'} /></div>
        {f.drop ? <p className="notice">There's {money(f.drop)} in a laundry bag under your desk. It has to be in somebody's name.</p> : <p className="muted">There's nothing under the desk.</p>}<Acts list={f.acts} refs={v.refs} art="money" /></div></div>
    <div className="tab-label"><span><W k="bkpots">WHOSE NAME IT'S IN</W></span><span>{f.pots.length ? count(f.pots.length, 'name') : ''}</span></div>
    {f.pots.length === 0 ? <p className="muted">Nobody yet. The first thing that you do with money like this is to find somebody who never had any.</p> : <div className="v2-mates">{f.pots.map((x, i) => v.refs[x.id] && <div key={i}><Portrait p={v.refs[x.id]} size={42} /><div><PersonLink p={v.refs[x.id]} /><div className="small muted">{typo(x.what)}, {money(x.n)}, since {x.y}</div></div></div>)}</div>}
  </>;
}
