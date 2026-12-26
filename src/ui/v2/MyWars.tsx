// My Wars: you against one other captain, and the gangs who are fighting because of somebody else.
import type { mywarsView } from '../../sim/v2/mywars';
import { Loading, PersonLink, Portrait } from '../components';
import { Acts, cap, Card, count, Gauge, Log, usePage, W } from './bits';

type V = ReturnType<typeof mywarsView>;
export function MyWars() {
  const v = usePage<V>('mywars');
  if (!v) return <Loading what="Asking who is not speaking to whom" />;
  const r = v.refs, quiet = !v.feuds.length && !v.proxies.length;
  return (
    <div className="v2-wars">
      <h1>My Wars</h1>
      <p className="ink2"><W k="mywar">You against one other captain</W>, with your own men and money. Hit his gangs, his earners and his good name. Leave his <W k="killing">made men</W> alone, unless you've been told that you can.</p>
      {v.killings.map((k, i) => <div key={i} className="notice"><b><W k="killing">A made man is dead.</W></b> {r[k.by] && <PersonLink p={r[k.by]} />} did it, and {r[k.dead] && <PersonLink p={r[k.dead]} />} is the one in the ground. {k.ours ? 'He is one of yours. They want an answer' : 'You are owed an answer'} in {count(k.days, 'day')}.</div>)}
      {quiet && <div className="notice calm">{v.has ? 'You aren\'t at war with anybody. Somebody is probably thinking about it.' : 'You\'d need a crew of your own to have a war of your own.'}</div>}
      {v.feuds.map((f) => (
        <section key={f.id} className="v2-feud">
          <header>{r[f.who] && <Portrait p={r[f.who]} size={84} />}<div><div className="t">{f.outfit}{f.own ? ', the same as you' : ''}</div><h2>{r[f.who] && <PersonLink p={r[f.who]} />}</h2><div className="ink2">Over {f.over}. {f.months < 1 ? 'It\'s only just started.' : `${count(f.months, 'month')} of it.`}</div></div></header>
          <div className="v2-gauges"><Gauge label={f.word} n={50 + f.score / 2} tone={f.score < 0 ? 'blood' : undefined} /><Gauge label={<W k="patience">The bosses' patience</W>} n={f.patience} tone="law" word={f.patienceWord} /></div>
          <div className="v2-vs"><div><b>You</b>{count(f.ours.men, 'man', 'men')}, {count(f.ours.gangs, 'gang')}</div><div><b>{r[f.who]?.first}</b>{count(f.theirs.men, 'man', 'men')}, {count(f.theirs.gangs, 'gang')}</div></div>
          <Acts wide list={f.acts} refs={r} art="car" />
          <Log rows={f.log} />
        </section>
      ))}
      <Acts list={v.start} refs={r} art="car" />
      {v.proxies.length > 0 && <><div className="tab-label"><span><W k="proxy">OTHER PEOPLE'S WARS, AND YOURS</W></span></div>
        <div className="desk-grid v2-grid">{v.proxies.map((f) => <Card key={f.id} p={f.behind !== undefined ? r[f.behind] : undefined} name={`${cap(f.ours)} and ${f.theirs}`} top={<W k="proxy">Your gang and theirs</W>} line={f.behind !== undefined && r[f.behind] ? <>Behind them: <PersonLink p={r[f.behind]} /></> : 'There is nobody behind them'} acts={f.acts} refs={r} art="cards" tabs="Lend a hand"><Gauge label={f.score > 10 ? 'Yours are ahead' : f.score < -10 ? 'Yours are losing' : 'Nobody is ahead'} n={50 + f.score / 2} /><Gauge label="How easy it is to see your hand" n={f.trace} tone="blood" word={f.traceWord} /><Log rows={f.log} /></Card>)}</div></>}
      <div className="columns">
        {v.others.length > 0 && <div><div className="tab-label"><span>THE OTHERS AT YOUR TABLE</span></div>{v.others.map((o, i) => <div key={i} className="mem"><span>{r[o.a!] && <PersonLink p={r[o.a!]} />} and {r[o.b!] && <PersonLink p={r[o.b!]} />}<div className="small muted">over {o.over}</div></span></div>)}</div>}
        {v.past.length > 0 && <div><div className="tab-label"><span>OLD ONES</span></div>{v.past.map((o, i) => <div key={i} className="mem"><span>{r[o.who] && <PersonLink p={r[o.who]} />}, over {o.over}<div className="small muted">{o.how}</div></span></div>)}</div>}
      </div>
    </div>
  );
}
