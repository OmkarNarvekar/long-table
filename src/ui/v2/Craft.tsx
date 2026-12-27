// What the crew is good at, what it knows by name, and the few people whose opinion of it counts.
import type { workView } from '../../sim/v2/workpage';
import { Hover, PersonLink, Portrait, typo } from '../components';
import { Acts, cap, count, Gauge, usePage, W } from './bits';

type V = NonNullable<ReturnType<typeof usePage<ReturnType<typeof workView>>>>;
export function Craft({ v }: { v: V }) {
  const c = v.craft, r = v.refs;
  return <><div className="tab-label"><span><W k="craft">WHAT YOU'RE GOOD AT</W></span></div>
    <div className="v2-craft">{c.lines.map((l) => <div key={l.key}>
      <Gauge label={<Hover tip={l.tip}>{l.label}</Hover>} n={l.n} word={cap(l.word)} />
      {l.who !== undefined && r[l.who] && <div className="small muted">Best at it: <PersonLink p={r[l.who]} /></div>}
      {l.lessons.length > 0 && <div className="v2-chips">{l.lessons.map((x) => <span key={x.key} className={`v2-chip${x.old ? ' old' : ''}`}><Hover tip={<><h5>{x.label}</h5><div>{x.does}</div>{x.old ? <div>The world has moved on, and it's no use any more.</div> : x.by !== undefined ? <div>{r[x.by] ? `Only ${r[x.by].first} knows it.` : 'Only one of you knows it.'}</div> : null}</>}>{x.label}</Hover>{x.by !== undefined && r[x.by] && !x.old && <i>only {r[x.by].first}</i>}</span>)}</div>}
      {l.open > 0 && l.n > 0 && <div className="small muted">{count(l.open, 'thing')} still to learn</div>}
    </div>)}</div>
    {!c.any && <p className="small ink2">Nobody has done anything hard yet. The hard ones are what teach you.</p>}
    <Acts list={c.acts} refs={r} art="street" /></>;
}
export function Regard({ v }: { v: V }) {
  const g = v.regard, r = v.refs;
  return <><div className="tab-label"><span><W k="regard">WHO RATES YOUR WORK</W></span></div>
    <Gauge label={<W k="regard">Regard</W>} n={g.regard} word={g.called ? `They call you “${typo(g.called)}”` : g.regard ? 'Nobody says it out loud' : 'Nobody who matters has noticed'} />
    {g.rates.map((x) => r[x.who] && <div key={x.who} className="v2-from"><Portrait p={r[x.who]} size={38} /><div className="small"><PersonLink p={r[x.who]} />, {typo(x.what)}. <span className="ink2">{typo(x.why)}</span><Gauge label={<span className="small muted">for {x.line}</span>} n={x.n} /></div></div>)}
    {g.rates.length === 0 && <p className="muted small">Do something hard, and do it quietly. Somebody will wonder who it was.</p>}
    <Acts list={g.acts} refs={r} art="car" /></>;
}
