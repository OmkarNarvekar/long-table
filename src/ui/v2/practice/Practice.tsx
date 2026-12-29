// The page for somebody who practises law: who is on the stairs, what's in the drawer, what he has been told, and whose telephone it is.
import { useEffect } from 'react';
import type { practiceView } from '../../../sim/v2/practice/view';
import { Hover, Loading, money, PersonLink, Portrait, typo, useNav } from '../../components';
import { Acts, cap, Card, count, Gauge, Log, Tabs, usePage, useTab, W } from '../bits';

type V = NonNullable<ReturnType<typeof usePage<NonNullable<ReturnType<typeof practiceView>>>>>;
type Tab = 'stairs' | 'drawer' | 'told' | 'phone';
export function ToThePractice() { const nav = useNav(); useEffect(() => nav.go('practice'), []); return <Loading what="Climbing the stairs" />; }

export function V2Practice() {
  const v = usePage<NonNullable<ReturnType<typeof practiceView>>>('practice'), [tab, setTab] = useTab<Tab>('practice', 'stairs');
  if (v === undefined) return <Loading what="Climbing the stairs" />;
  if (v === null) return <p className="muted">You don't practise law.</p>;
  const tabs: { key: Tab; label: string; n?: number }[] = [{ key: 'stairs', label: 'The stairs', n: v.waiting.length }, { key: 'drawer', label: 'The drawer', n: v.deals.length }, { key: 'told', label: 'What you were told', n: v.told.length }, ...(v.family ? [{ key: 'phone' as Tab, label: 'The telephone' }] : [])], on = tabs.some((t) => t.key === tab) ? tab : 'stairs';
  return (
    <div className="v2-books">
      <header className="corner-head"><div><h1>{typo(v.rung.label)}</h1><p className="ink2">{typo(v.rung.line)}</p></div></header>
      {v.shut && <p className="notice">You can't practise until {v.shut.y}. It's about {count(v.shut.left, 'month')}.</p>}
      <Tabs label="Your practice" on={on} set={setTab} list={tabs} />
      {on === 'stairs' && <Stairs v={v} />}
      {on === 'drawer' && <Drawer v={v} />}
      {on === 'told' && <Told v={v} />}
      {on === 'phone' && v.family && <Phone v={v} f={v.family} />}
    </div>
  );
}

function Stairs({ v }: { v: V }) {
  const m = v.money;
  return <>
    <div className="v2-gauges">
      <Gauge label={<W k="prname">What people say about you</W>} n={v.name} word={v.rung.next ? `Next: ${v.rung.next.charAt(0).toLowerCase()}${v.rung.next.slice(1)}` : 'There\'s nobody above you'} />
      <Gauge label={<W k="prbar">What the Bar thinks</W>} n={v.bar} tone={v.bar > 55 ? 'blood' : undefined} word={v.bar > 75 ? 'They\'ve got a letter ready' : v.bar > 50 ? 'Somebody has asked for your file' : v.bar > 20 ? 'They\'ve heard your name' : 'They think that you\'re dull'} />
    </div>
    <div className="tab-label"><span><W k="prstairs">ON THE STAIRS</W></span><span>{v.waiting.length} of {count(v.room, 'chair')}</span></div>
    {v.waiting.length ? <div className="desk-grid v2-grid">{v.waiting.map((x) => <Card key={x.k} p={v.refs[x.who]} refs={v.refs} name={v.refs[x.who] ? <PersonLink p={v.refs[x.who]} /> : undefined} top={x.label} quirk={x.t} art={x.kind === 'case' ? 'court' : 'papers'} acts={x.acts}
      rows={[{ k: 'Would pay', v: money(x.fee) }, ...(x.other !== undefined && v.refs[x.other] ? [{ k: 'With', v: `${v.refs[x.other].first} ${v.refs[x.other].last}` }] : []), { k: 'Will wait', v: count(x.left, 'month') }]} />)}</div> : <p className="muted">There's nobody on the stairs. You can hear the ovens.</p>}
    {v.cases.length > 0 && <><div className="tab-label"><span><W k="prcases">ON THE COURT'S LIST</W></span></div><div className="desk-grid v2-grid">{v.cases.map((x) => <Card key={x.k} p={v.refs[x.who]} refs={v.refs} top={`About ${x.crime}`} rows={[{ k: 'It\'s heard in', v: count(x.days, 'day') }, ...(x.seated ? [{ k: 'Your six', v: x.seated }] : [])]} acts={x.acts} art="court" />)}</div></>}
    <Acts list={v.deskActs} refs={v.refs} art="papers" />
    <div className="columns"><div>
      <div className="small muted"><W k="prmonth">A month of it</W></div>
      <dl className="v2-need"><div><dt><W k="prsmall">Small work</W>, {m.small} of them</dt><dd>{money(m.smallPay)}</dd></div>{m.family > 0 && <div><dt>The telephone</dt><dd>{money(m.family)}</dd></div>}{m.bench > 0 && <div><dt>Tuesdays, in a robe</dt><dd>{money(m.bench)}</dd></div>}<div><dt>The room</dt><dd>{money(-m.rent)}</dd></div>{m.wages > 0 && <div><dt>Clerks</dt><dd>{money(-m.wages)}</dd></div>}<div><dt><b>Yours</b></dt><dd><b>{money(m.net)}</b></dd></div></dl>
    </div><div>
      <div className="small muted"><W k="prclerks">Who else has a desk</W></div>
      {v.clerks.length ? <div className="v2-mates">{v.clerks.map((x) => v.refs[x.id] && <div key={x.id}><Portrait p={v.refs[x.id]} size={42} /><div><PersonLink p={v.refs[x.id]} /><div className="small muted">{x.craft}</div></div></div>)}</div> : <p className="muted">Nobody. You type your own letters.</p>}
      {v.foes.length > 0 && <><div className="small muted"><W k="prfoes">Who sits opposite you</W></div><div className="v2-mates">{v.foes.map((x) => v.refs[x.id] && <div key={x.id}><Portrait p={v.refs[x.id]} size={42} /><div><PersonLink p={v.refs[x.id]} /><div className="small muted"><Hover tip={typo(x.tip)}>{x.nature}</Hover>. You {x.you}, them {x.them}</div></div></div>)}</div></>}
    </div></div>
    {v.log.length > 0 && <><div className="tab-label"><span>LATELY</span></div><Log rows={v.log} /></>}
  </>;
}
type Deal = V['deals'][number];
function DealCard({ v, d }: { v: V; d: Deal }) {
  const a = v.refs[d.who], b = v.refs[d.other];
  return <details className="v2-deal"><summary><b>{typo(d.label)}</b>, for {a ? `${a.first} ${a.last}` : 'somebody'}{b ? `, with ${b.first} ${b.last}` : ''}. {d.y}{d.until ? ` to ${d.until}` : ''}{d.past.map((x, i) => <span key={i} className={`small ${x.bad ? 'blood' : 'muted'}`}> {x.how}, {x.y}.</span>)}{d.clerk && <span className="small muted"> A clerk wrote it.</span>}</summary>
    <dl>{d.lines.map((l) => <div key={l.label}><dt>{typo(l.label)}{!l.theirs && <span className="small"> (yours)</span>}</dt><dd>{typo(l.t)}</dd></div>)}</dl></details>;
}
function Drawer({ v }: { v: V }) {
  return <>
    {v.read > 0 && <p className="ink2"><W k="prheld">Read out</W>: {count(v.read, 'time')}. It held {v.held === v.read ? 'every time' : count(v.held, 'time')}.</p>}
    <div className="tab-label"><span><W k="prdrawer">STILL RUNNING</W></span></div>
    {v.deals.length ? v.deals.map((d) => <DealCard key={d.k} v={v} d={d} />) : <p className="muted">The drawer is empty. It sticks, as well.</p>}
    {v.past.length > 0 && <><div className="tab-label"><span>FINISHED WITH</span></div>{v.past.map((d) => <DealCard key={d.k} v={v} d={d} />)}</>}
  </>;
}
function Told({ v }: { v: V }) {
  return <>
    <div className="tab-label"><span><W k="prtold">SAID WITH THE DOOR SHUT</W></span></div>
    {v.told.length ? <div className="desk-grid v2-grid">{v.told.map((x, i) => <Card key={i} p={v.refs[x.id]} refs={v.refs} top={`${x.y}`} line={x.by !== undefined && v.refs[x.by] ? <>Told by <PersonLink p={v.refs[x.by]} /></> : undefined} quirk={x.t} acts={x.acts} art="papers" />)}</div> : <p className="muted">Nobody has told you anything yet that you'd have to forget.</p>}
  </>;
}
function Phone({ v, f }: { v: V; f: NonNullable<V['family']> }) {
  return <div className="columns"><div><Card p={v.refs[f.boss.id]} refs={v.refs} top={cap(f.name ?? 'A family')} line={f.inside ? 'Inside, for now.' : undefined} rows={[{ k: <W k="prphone">For the telephone</W>, v: `${money(f.fee)} a month` }, { k: 'Since', v: `${f.since}` }]} acts={f.acts} art="papers" /></div>
    <div><div className="v2-gauges"><Gauge label={<W k="prfam">What they think of you</W>} n={f.trust} tone={f.trust < 25 ? 'blood' : undefined} word={f.trust > 70 ? 'You\'d be asked to sit down' : f.trust > 40 ? 'You\'re useful' : 'You\'re watched'} /></div></div></div>;
}
