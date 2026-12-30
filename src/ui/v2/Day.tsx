// The Day: a job among people, a street with something going on in it, a corner that remembers how it's treated, and something to want.
import type { dayView } from '../../sim/v2/day/page';
import { WAYS, type Way } from '../../sim/v2/data/block';
import { Hover, Linked, Loading, money, PersonLink, Portrait, typo, useNav } from '../components';
import { Fallen } from './High';
import { Acts, cap, Card, count, Gauge, Log, order, Pull, usePage, W } from './bits';

type V = NonNullable<ReturnType<typeof usePage<ReturnType<typeof dayView>>>>;

export function V2Day() {
  const v = usePage<ReturnType<typeof dayView>>('day');
  if (v === undefined) return <Loading what="Putting your boots on" />;
  if (v === null) return null;
  const work = v.goings.filter((g) => g.at === 'post'), street = v.goings.filter((g) => g.at === 'street');
  return (
    <div className="v2-day">
      <header className="corner-head"><div><h1>The day</h1><p className="ink2">{v.street}. {v.post ? `${v.post.stage >= 3 ? 'You own' : 'You work at'} ${v.post.name.replace(/^The /, 'the ')}.` : v.shop ? `You keep ${v.shop}.` : v.law ? 'You\'re a lawyer, over a bakery.' : v.desk ? 'You keep other people\'s books.' : 'You haven\'t got a job that you could tell your mother about.'}</p></div></header>

      <Fallen v={v} />
      <div className="tab-label"><span><W k="goings">GOING ON</W></span><span>{v.goings.length ? count(v.goings.length, 'thing') : ''}</span></div>
      {v.goings.length > 0 ? <div className="desk-grid v2-grid">{[...street, ...work].map((g) => <Going key={g.id} g={g} v={v} />)}</div> : <p className="muted">It's quiet. Somebody is beating a carpet.</p>}

      <div className="columns">
        <div><Post v={v} />
          {v.acts.length > 0 && <><div className="tab-label"><span><W k="spare">WHEN YOU HAVE AN HOUR</W></span></div><Acts list={v.acts} refs={v.refs} art="street" /></>}
        </div>
        <div><Want v={v} /><Corner v={v} />
          {v.standing.length > 0 && <Standing v={v} />}
          {v.log.length > 0 && <><div className="tab-label"><span>LATELY</span></div><Log rows={v.log} refs={v.refs} /></>}
        </div>
      </div>
    </div>
  );
}

function Going({ g, v }: { g: V['goings'][number]; v: V }) {
  const p = v.refs[g.who];
  return (
    <article className={`desk v2-card v2-going ${g.at}`}>
      <header>{p && <Portrait p={p} size={52} />}<div><div className="t">{g.at === 'post' ? 'At work' : 'On your street'}</div><div className="n">{typo(g.title)}</div><div className="small muted">{p && <PersonLink p={p} />}{p ? '. ' : ''}<W k="settles">{`Settles itself in ${count(g.days, 'day')}`}</W></div></div></header>
      <p><Linked text={g.text} /></p>
      <Acts list={g.acts} refs={v.refs} art={g.at === 'post' ? 'car' : 'street'} />
    </article>
  );
}

function Post({ v }: { v: V }) {
  const x = v.post, r = v.refs;
  if (!x && v.law) return <><div className="tab-label"><span><W k="post">YOUR JOB</W></span></div><p className="ink2">You've got a certificate, some chairs and a smell of bread. It's all on the page called The Practice.</p></>;
  if (!x && v.life) return <><div className="tab-label"><span><W k="post">YOUR JOB</W></span></div><p className="ink2">{typo(v.life)}</p></>;
  if (!x && v.desk) return <><div className="tab-label"><span><W k="post">YOUR JOB</W></span></div><p className="ink2">You've got a desk, a lamp and other people's boxes. It's all on the page called The Books.</p></>;
  if (!x && v.shop) return <><div className="tab-label"><span><W k="post">YOUR JOB</W></span></div><p className="ink2">You keep {v.shop}, and it keeps you. Everything about it is on the page called The Shop.</p></>;
  if (!x) return <><div className="tab-label"><span><W k="post">YOUR JOB</W></span></div><p className="ink2">A man with no job has no reason to have money, and nobody to say where he was. He doesn't hear anything, either.</p><Acts list={v.take} refs={r} art="street" /></>;
  return <>
    <div className="tab-label"><span><W k="post">YOUR JOB</W></span><span>{money(x.pay)} a month</span></div>
    <h2 className="day-post">{x.name}</h2>
    <p className="ink2">{x.hood}{x.home ? ', round the corner' : ''}. <Hover tip={<><h5>{x.stageLabel}</h5><div>{typo(x.stageLine)}</div><div className="small muted">{x.stages.join(', then ')}</div></>}>{x.stageLabel}</Hover>. {typo(`You ${x.does}.`)} {x.months ? `${cap(count(x.months, 'month'))}, and ${money(x.made)} so far.` : ''}</p>
    <div className="v2-gauges"><Gauge label={<W k="trust">They trust you</W>} n={x.trust} word={typo(x.trustWord)} /><Gauge label={<W k="inside">You know the place</W>} n={x.inside} word={typo(x.insideWord)} /></div>
    <div className="v2-mates">{x.boss !== undefined && r[x.boss] && <div><Portrait p={r[x.boss]} size={42} /><div><PersonLink p={r[x.boss]} /><div className="small muted">{cap(x.bossIs)}</div></div></div>}{x.mates.map((id) => r[id] && <div key={id}><Portrait p={r[id]} size={42} /><div><PersonLink p={r[id]} /><div className="small muted">{cap(x.mateIs)}</div></div></div>)}</div>
    {x.learned.length > 0 && <ul className="v2-learned">{x.learned.map((l) => <li key={l}>{typo(l)}</li>)}</ul>}
    {x.lent && <div className="notice calm"><W k="lent">Under your bed</W>: {typo(x.lent.label)}, for your next night of {x.lent.night}.</div>}
    {x.room > 0 && <p className="small ink2"><W k="books">On the books</W>: {x.books.length ? x.books.map((id, i) => r[id] && <span key={id}>{i ? ', ' : ''}<PersonLink p={r[id]} /></span>) : 'nobody'}. Room for {x.room}.</p>}
    <Acts list={[...x.acts, ...v.take]} refs={r} art="car" />
  </>;
}

function Want({ v }: { v: V }) {
  const w = v.want, a = w.aim;
  return <><div className="tab-label"><span><W k="ambition">WHAT YOU WANT</W></span>{a && <span>since {a.since}</span>}</div>
    {a ? <><h2 className="day-post"><Hover tip={<><h5>{typo(a.label)}</h5><div>{typo(a.tip)}</div></>}>{typo(a.label)}</Hover></h2><p className="ink2">{typo(a.line)}</p>
      <ul className="v2-checks">{a.steps.map((s) => <li key={s.text} className={s.done ? 'done' : ''}>{typo(s.text)}</li>)}</ul>
      {a.days !== undefined && <p className="small">The boat is due in about {count(a.days, 'day')}.</p>}
      {a.by !== undefined && v.refs[a.by] && <p className="small"><W k="aimknown">Somebody knows</W>: <PersonLink p={v.refs[a.by]} />.</p>}</> : <p className="ink2">Everybody else in this city wants something, and you can see it on them.</p>}
    {w.dones.length > 0 && <p className="small muted">You've had: {w.dones.join('; ').toLowerCase()}.</p>}
    <Acts list={w.acts} refs={v.refs} art="envelope" /></>;
}

function Corner({ v }: { v: V }) {
  const nav = useNav();
  return <><div className="tab-label"><span><W k="goodwill">WHAT THE STREET THINKS OF YOU</W></span></div>
    {v.homes.map((h) => <div key={h.hood} className="v2-home"><div className="small"><b>{h.name}</b>. {typo(h.mood)}.</div><Pull n={(h.n + 100) / 2} left={<span className="small muted">hated</span>} right={<span className="small muted">loved</span>} />
      {v.lead && <><div className="seg" role="group" aria-label={`How you run ${h.name}`}>{(Object.keys(WAYS) as Way[]).map((k) => <button key={k} className={`btn${h.way === k ? ' primary' : ''}`} aria-pressed={h.way === k} onClick={() => void order(nav, 'way', { hood: h.hood, way: k })}><Hover tip={<><h5>{WAYS[k].label}</h5><div>{WAYS[k].line}</div><div>{WAYS[k].tip}</div></>}>{WAYS[k].label}</Hover></button>)}</div>{h.does && <div className="small muted">{h.does}.</div>}</>}
    </div>)}</>;
}
function Standing({ v }: { v: V }) {
  const nav = useNav();
  return <><div className="tab-label"><span><W k="standing2">EVERY MONTH, WITHOUT BEING ASKED</W></span></div><div className="autopilot">{v.standing.map((o) => <label key={o.key} className="toggle"><input type="checkbox" checked={o.on} onChange={() => void order(nav, 'standing', o.key)} /><span><b>{o.label}</b><br /><span className="small muted">{typo(o.hint)}</span></span></label>)}</div></>;
}
