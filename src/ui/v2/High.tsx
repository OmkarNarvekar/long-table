// The top of the ladder and the bottom of it: who can name him (on The Work), his own chair (on The Chairs), and what is left when he has lost it (on The Day).
import type { chairsView } from '../../sim/v2/chairs/page';
import type { dayView } from '../../sim/v2/day/page';
import type { workView } from '../../sim/v2/workpage';
import { Hover, money, PersonLink, Portrait, typo } from '../components';
import { Acts, cap, Card, count, Gauge, Log, type usePage, W } from './bits';

type Of<F extends (...a: never[]) => unknown> = NonNullable<ReturnType<typeof usePage<ReturnType<F>>>>;
type Work = Of<typeof workView>;
type Chairs = Of<typeof chairsView>;
type Day = Of<typeof dayView>;

const Names = ({ ids, r }: { ids: number[]; r: Work['refs'] }) => <>{ids.filter((id) => r[id]).map((id, i, a) => <span key={id}>{i === 0 ? '' : i === a.length - 1 ? ' and ' : ', '}<PersonLink p={r[id]} /></span>)}</>;

/** The steps between a man in a room at the precinct and the player, with how far the police have climbed. */
export function Ladders({ v }: { v: Work }) {
  if (!v.ladders.length) return null; const r = v.refs;
  return <>
    <div className="tab-label blood"><span><W k="ladder">WHO CAN NAME YOU</W></span><span>{count(v.ladders.length, 'job')}</span></div>
    <div className="desk-grid v2-grid">{v.ladders.map((l) => <article key={l.id} className="desk v2-card v2-ladder">
      <div className="t">{typo(l.label)}, {l.hood}</div>
      <ol className="v2-rungs">{l.rungs.map((id, i) => r[id] && <li key={id} className={i < l.at ? 'past' : i === l.at ? 'now' : ''}><Portrait p={r[id]} size={40} /><span><PersonLink p={r[id]} /><small>{i < l.at ? 'has said a name' : i === l.at ? 'is being asked' : 'could be next'}</small></span></li>)}<li className="you"><span>You</span></li></ol>
      <Gauge label={<W k="willhesay">Will he say it</W>} n={l.n * 2} tone="law" word={l.word} />
      <p className="small muted">They'll ask again in {count(l.days, 'day')}.{l.held > 0 && ` ${r[l.rungs[l.at]]?.sex === 'f' ? 'She' : 'He'} has kept quiet ${l.held === 1 ? 'once' : 'twice'}.`}</p>
      {l.log.map((x) => <p key={x.d + x.t} className="small">{typo(x.t)}</p>)}
      <Acts list={l.acts} refs={r} art="alley" />
    </article>)}</div>
  </>;
}

export function OwnChair({ v }: { v: Chairs }) {
  const o = v.own; if (!o) return null; const l = o.line, k = o.cap, r = v.refs;
  return <section className="v2-own">
    <div className="tab-label"><span><W k="ownchair">YOUR OWN CHAIR</W></span></div>
    {l && <>
      <div className="columns">
        <div>
          <h3><W k="myline">What the family is for</W></h3>
          {l.now ? <p><b>{l.now.label}</b>, for {l.now.months < 1 ? 'less than a month' : count(l.now.months, 'month')}. {typo(l.now.tip)}</p> : <p className="muted">You haven't said. They're all doing whatever they like.</p>}
        </div>
        <div>
          {l.now?.size !== undefined && <Gauge label={<W k="shrunk">{`What's left of ${l.now.name}`}</W>} n={l.now.size} tone="blood" word={`${l.now.size} in 100${l.now.hits ? `. ${count(l.now.hits, 'job')}, ${money(l.now.took)}` : ''}`} />}
          <Acts list={l.acts} refs={r} art="envelope" />
        </div>
      </div>
      <h3><W k="behind">Are they behind you</W></h3>
      {l.caps.length === 0 ? <p className="muted">You haven't got any captains.</p> : <div className="desk-grid v2-grid">{l.caps.map((c) => <Card key={c.id} p={r[c.id]} refs={r} line={`${count(c.men, 'man', 'men')}. ${c.wants ? c.wants : `You don't know what ${r[c.id]?.sex === 'f' ? 'she wants for herself' : 'he wants for himself'}.`}`} acts={c.acts} art="envelope" tabs="Bring round"><Gauge label="Behind you" n={c.n} word={c.word} /></Card>)}</div>}
    </>}
    {k && <div className="columns">
      <div>
        <h3><W k="above">The man above you</W></h3>
        {k.boss !== undefined && r[k.boss] && <div className="v2-from"><Portrait p={r[k.boss]} size={46} /><div className="small"><PersonLink p={r[k.boss]} /><br /><span className="muted">You've done what you were asked {k.kept === 1 ? 'once' : `${k.kept} times`}, and not done it {k.broke === 1 ? 'once' : `${k.broke} times`}.</span></div></div>}
        {k.ask ? <><p><Hover tip={<><h5>{k.ask.label}</h5><div>{typo(k.ask.tip)}</div></>}><b>{typo(cap(k.ask.what))}</b></Hover>. {k.ask.days ? `${count(k.ask.days, 'day')} left` : 'Today'}.{k.ask.slow && ' You said yes, and left it at that.'}{k.ask.job && ` “${typo(k.ask.job)}” is on The Work.`}</p><Acts list={k.acts} refs={r} art="envelope" /></> : <p className="muted">Nothing is wanted of you at the moment.</p>}
      </div>
      <div>
        <h3><W k="quietcrew">A quiet crew</W></h3>
        {k.own.length > 0 ? <p><Names ids={k.own} r={r} />{k.ownKnown && <span className="small muted"> Your boss knows about them.</span>}</p> : <p className="muted">Everybody who works for you is on the books.</p>}
        <Acts list={k.ownActs} refs={r} art="alley" />
      </div>
    </div>}
    {o.log.length > 0 && <Log rows={o.log} />}
    {o.go.length > 0 && <div className="v2-go"><Acts list={o.go} art="street" /></div>}
  </section>;
}

export function Fallen({ v }: { v: Day }) {
  const f = v.fall; if (!f) return null; const r = v.refs, host = f.host !== undefined ? r[f.host] : undefined, serve = f.for !== undefined ? r[f.for] : undefined, boss = f.boss !== undefined ? r[f.boss] : undefined;
  return <section className="v2-fallen">
    <div className="tab-label blood"><span><W k="fallen">WHAT'S LEFT</W></span><span>{f.since} since {f.name}</span></div>
    <div className="columns">
      <div>
        <p>You sleep in {f.hood}{host ? <>, at <PersonLink p={host} />'s</> : ''}.{serve && <> You work for <PersonLink p={serve} />, who used to work for you.</>}{boss && f.rank === 'boss' && <> <PersonLink p={boss} /> has your chair.</>}</p>
        <Gauge label={<W k="looking">Looking for you</W>} n={f.hot} tone="blood" word={`${f.word}${f.by ? `. It's ${f.by}` : ''}`} />
        <Gauge label={<W k="talkedof">Talk of you</W>} n={f.back} word={f.would ? `${count(f.would, 'person', 'people')} would come if you asked` : 'Nobody would come yet'} />
        {f.helped.length > 0 && <p className="small"><span className="muted">Opened the door: </span><Names ids={f.helped} r={r} /></p>}
      </div>
      <div><Acts list={f.acts} refs={r} art="street" /></div>
    </div>
  </section>;
}
