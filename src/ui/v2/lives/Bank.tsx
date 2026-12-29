// The bank's page: what's in the safe, whose it is, and who's got the rest of it.
import type { BANK } from '../../../sim/v2/lives/bank/bank';
import { Linked, money, PersonLink, Portrait, typo } from '../../components';
import { Acts, count, Gauge, Tabs, useTab, W } from '../bits';
import type { PageOf } from './Living';

type V = PageOf<typeof BANK.page>;
type Tab = 'safe' | 'out' | 'who';
export function BankPage({ v }: { v: V }) {
  const [tab, set] = useTab<Tab>('living', 'safe'), r = v.refs, full = Math.min(100, (v.vault / Math.max(1, v.owed)) * 100);
  return <>
    <Tabs label="The bank" on={tab} set={set} list={[{ key: 'safe', label: 'The safe' }, { key: 'out', label: 'Where it is', n: v.loans.length }, { key: 'who', label: 'Whose it is', n: v.savers.length }]} />
    {tab === 'safe' && <>
      <div className="lv-safe" role="img" aria-label={`${money(v.vault)} in the safe, out of ${money(v.owed)} that people have put in`}><div className="door"><i style={{ height: `${full}%` }} /><span>{money(v.vault)}</span></div>
        <dl><div><dt><W k="bkowed">People have put in</W></dt><dd>{money(v.owed)}</dd></div><div><dt><W k="bksafe">In the safe</W></dt><dd>{money(v.vault)}, {v.safe} in the hundred</dd></div><div><dt><W k="bkout">Out in the city</W></dt><dd>{money(v.lent)}</dd></div><div><dt><W k="bkroom">You could lend</W></dt><dd>{money(v.room)}</dd></div><div><dt>It pays you</dt><dd>{money(v.wage)} a month</dd></div></dl></div>
      <div className="v2-gauges"><Gauge label={<W k="bknerves">How nervous they are</W>} n={v.nerves} tone={v.nerves > 55 ? 'blood' : undefined} word={v.nerves > 72 ? 'They\'re standing about outside' : v.nerves > 50 ? 'They\'re asking the clerk things' : v.nerves > 25 ? 'Somebody asked to see the safe' : 'They don\'t think about it'} /></div>
      {v.family && <p className="notice">There's a shelf in the safe that you don't look at. It's {money(v.family.sum)}, and it's {r[v.family.boss] && <PersonLink p={r[v.family.boss]} />}'s.</p>}
      <Acts list={v.acts} refs={r} art="table" />
      {v.waiting.length > 0 && <><div className="tab-label"><span><W k="bkbench">ON THE BENCH</W></span><span>{count(v.waiting.length, 'person', 'people')}</span></div><div className="v2-mates">{v.waiting.map((x) => r[x.id] && <div key={x.id}><Portrait p={r[x.id]} size={42} /><div><PersonLink p={r[x.id]} /><div className="small muted">{typo(x.label)}, {money(x.sum)}</div></div></div>)}</div></>}
    </>}
    {tab === 'out' && <>
      <div className="tab-label"><span><W k="bkloans">WHO HAS GOT IT</W></span></div>
      {v.loans.length ? <ul className="lv-loans">{v.loans.map((l) => r[l.id] && <li key={l.k} className={l.late > 2 ? 'late' : ''}><Portrait p={r[l.id]} size={38} /><div><b><PersonLink p={r[l.id]} /></b><span>{typo(l.label)}</span><span className="op-bar"><i style={{ width: `${Math.max(3, 100 - (l.left / (l.sum * 1.18)) * 100)}%` }} /></span></div><div className="n"><b>{money(l.left)}</b><small>{l.late > 0 ? <W k="bklate">{`${count(l.late, 'month')} behind`}</W> : l.late < 0 ? 'Begins again in the spring' : `${money(l.pays)} a month`}</small></div></li>)}</ul> : <p className="muted">Nobody. It's all in the safe, doing nothing.</p>}
      {v.past.length > 0 && <><div className="tab-label"><span>WHAT CAME OF IT</span></div>{v.past.map((x) => <p key={x.k} className={x.bad ? 'lv-bad' : ''}>{r[x.id] && <PersonLink p={r[x.id]} />}. <Linked text={x.t} /></p>)}</>}
    </>}
    {tab === 'who' && <>
      <div className="tab-label"><span><W k="bksavers">THEIR NAMES ARE IN THE BOOK</W></span></div>
      <div className="v2-mates">{v.savers.map((x) => r[x.id] && <div key={x.id}><Portrait p={r[x.id]} size={42} /><div><PersonLink p={r[x.id]} /><div className="small muted">{money(x.sum)}</div></div></div>)}</div><p className="small muted">And a great many others, with less.</p>
      {v.turned.length > 0 && <><div className="tab-label"><span><W k="bkturned">YOU SAID NO TO</W></span></div><div className="v2-mates">{v.turned.map((x, i) => r[x.id] && <div key={i}><Portrait p={r[x.id]} size={42} /><div><PersonLink p={r[x.id]} /><div className="small muted">{typo(x.label)}, {x.y}</div></div></div>)}</div></>}
    </>}
  </>;
}
