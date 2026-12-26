// The Department in v2: how much noise you make, who keeps the rain off, the quiet job, and the man on the bench.
import type { lawView } from '../../sim/v2/law';
import { Hover, Loading, money, PersonLink, typo } from '../components';
import { LawScreen } from '../screens/Law';
import { Acts, cap, Card, count, Gauge, Log, Tabs, usePage, useTab, W } from './bits';

export function V2Law() {
  const [tab, setTab] = useTab<'you' | 'force'>('law', 'you'), v = usePage<ReturnType<typeof lawView>>('law');
  if (!v) return <Loading what="Reading what they've written about you" />;
  const r = v.refs, q = v.quiet, STAGE: Record<string, string> = { plan: 'Still a plan', night: 'Tonight', sale: 'It needs to be sold', silence: 'Now nobody can say a word' };
  return (
    <div className="v2-law">
      <Tabs label="The law" on={tab} set={setTab} list={[{ key: 'you', label: 'You and the law' }, { key: 'force', label: 'The Department' }]} />
      {tab === 'force' ? <LawScreen /> : <>
        <h1>You and the law</h1><p className="ink2">{typo(v.climb.line)} {typo(v.era)}</p>
        {v.noise && <div className="v2-gauges"><Gauge label={<W k="noisej">Noise from jobs</W>} n={v.noise.jobs} tone="law" word={cap(v.noise.jobsWord)} /><Gauge label={<W k="noiser">Noise from rackets</W>} n={v.noise.rackets} tone="blood" word={cap(v.noise.racketsWord)} />{v.easy && <Gauge label={<Hover tip="Detectives have numbers to make. A loud outfit with no lawyer and no friends is the quickest way to make them.">How easy you are</Hover>} n={v.easy.n} tone="law" word={v.easy.word} />}</div>}
        <dl className="v2-facts"><div><dt>Who's after you</dt><dd>{typo(v.climb.who)}</dd></div><div><dt>Whose door you can knock on</dt><dd>{typo(v.climb.doors)}</dd></div></dl>
        <div className="columns"><div>
          <div className="tab-label"><span><W k="umbrella">THE UMBRELLA</W></span></div>
          {v.umbrella ? <p><b>{cap(v.umbrella.from)}</b> holds one over you for {money(v.umbrella.price)} a month. {v.umbrella.good}.</p> : v.holds.length ? null : <p className="ink2">There's nothing over your head.</p>}
          {v.holds.map((h) => <div key={h.id} className="mem"><span>You hold one over {h.name}<div className="small muted">{money(h.price)} a month</div></span></div>)}
          <Acts list={v.acts} refs={r} art="envelope" />
        </div><div>
          <div className="tab-label"><span><W k="bench">THE MAN ON THE BENCH</W></span></div>
          {v.bench && <Card p={r[v.bench.who]} refs={r} top="He knows you by a number" line={v.bench.given ? `${count(v.bench.given, 'name')} given` : 'You haven\'t given him a name yet'} rows={[{ k: 'With him', v: v.bench.trust }, { k: 'With yours', v: v.bench.signs, tone: v.bench.risk > 55 ? 'blood' : undefined }]} />}
          <Acts list={v.benchActs} refs={r} art="alley" />
        </div></div>
        <div className="tab-label"><span><W k="quietjob">A QUIET JOB</W></span></div>
        {q && <section className="v2-quiet"><h2>{q.label}</h2><p className="ink2">{typo(q.line)} About {money(q.take)}. {STAGE[q.stage] ?? ''}.</p>
          <div className="v2-tests">{q.tests.map((t) => <div key={t.key} className={t.at ? 'at' : ''}><b>{t.label}</b><small>{typo(t.line)}</small><strong>{cap(t.word)}</strong>{t.good.length > 0 && <div className="small">Helping: {t.good.map(String).join(', ')}</div>}{t.bad.length > 0 && <div className="small blood">Worrying: {t.bad.map((b, i) => <span key={i}>{i ? ', ' : ''}{r[b.who] && <PersonLink p={r[b.who]} />} ({b.trait})</span>)}</div>}</div>)}</div>
          <p className="small">Coming: {q.crew.map((id, i) => <span key={id}>{i ? ', ' : ''}{r[id] && <PersonLink p={r[id]} />}</span>)}</p><Log rows={q.log.map((t) => ({ t }))} /></section>}
        <Acts wide list={v.quietActs} refs={r} art="car" />
        {v.done.length > 0 && <div>{v.done.map((d, i) => <div key={i} className="mem"><span>{d.label}<div className="small muted">{money(d.take)}. {d.claimed ? 'Everybody knows that it was you.' : d.blamed ? `They blame ${d.blamed} for it.` : 'Nobody has ever found out.'}</div></span></div>)}</div>}
        {v.file.length > 0 && <><div className="tab-label"><span><Hover tip="What the police have written down. It never gets shorter.">YOUR FILE</Hover></span></div><div className="v2-file"><Log rows={v.file} /></div></>}
      </>}
    </div>
  );
}
