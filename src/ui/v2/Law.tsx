// The Department in v2: how much trouble he's in and what's under way because of it, who keeps the rain off, and the police.
import type { lawView } from '../../sim/v2/law';
import type { ForceView } from '../../sim/force/view';
import type { LawView } from '../../sim/view3';
import { sim } from '../client';
import { Fold, Loading, money, typo } from '../components';
import { useQuery } from '../hooks';
import { Names, PersonCard } from '../people';
import { Chain, Cooling, Files, HeadDown, Known, Ladder, Precincts, type Cause } from '../screens/Law';
import { useWaitingTab } from '../screens/Desk';
import { useOffice } from './office';
import { Annex } from './annex/Annex';
import { Bonds, Cover } from './cover/Cover';
import { Docket } from './court/Docket';
import { Acts, cap, count, Gauge, Log, Notice, PageHead, Section, Tabs, usePage, W } from './bits';

type V = NonNullable<ReturnType<typeof usePage<ReturnType<typeof lawView>>>>;
const HOW = 'What you do is heard, and what is heard is written down. Loud work brings them, and so does being an easy arrest. It fades if you leave it alone. What helps is somebody in office who’d rather that it rained on other people, and a captain with a reason to ring you first.';
const STAGE: Record<string, string> = { plan: 'It’s still a plan', night: 'It’s tonight', sale: 'It needs to be sold', silence: 'Now nobody can say a word' };

/** One big thing that nobody is ever to know about: three tests, and what each of the crew is like. */
function Quiet({ v }: { v: V }) {
  const q = v.quiet, r = v.refs; if (!q && !v.quietActs.length) return null;
  return (
    <Section title={<W k="quietjob">A quiet job</W>} id="law.quiet" aside={q && money(q.take)}>
      {q && <div className="dp-quiet"><h3>{typo(q.label)}</h3><p className="dp-say">{typo(q.line)} {STAGE[q.stage]}.</p>
        <div className="dp-tests">{q.tests.map((t) => <div key={t.key} className={t.at ? 'at' : ''}><b>{t.label}</b><span className="ink2">{typo(t.line)}</span><strong>{cap(t.word)}</strong>{t.good.length > 0 && <span>Helping: {t.good.map(String).join(', ')}</span>}{t.bad.length > 0 && <span className="blood">Worrying: {t.bad.map((b, i) => <span key={i}>{i ? ', ' : ''}<Names list={[r[b.who]]} /> ({b.trait})</span>)}</span>}</div>)}</div>
        <p className="dp-say">Coming: <Names list={q.crew.map((id) => r[id])} />.</p><Log rows={q.log.map((t) => ({ t }))} /></div>}
      <Acts wide list={v.quietActs} refs={r} art="car" />
    </Section>
  );
}
function You({ v, f, l }: { v: V; f: ForceView; l: LawView }) {
  const r = v.refs, b = v.bench, n = v.noise, heard: Cause[] = [
    ...(n ? [{ k: 'the jobs', n: n.jobs, word: n.jobsWord, tip: 'Detectives listen for things that go missing, people who were seen, and shots.' }, { k: 'the rackets', n: n.rackets, word: n.racketsWord, tip: 'The street hears this first, and the police later. It comes with holding a place and collecting on it.' }] : []),
    ...(v.easy ? [{ k: 'how easy you’d be', n: v.easy.n, word: v.easy.word, tip: 'Detectives have numbers to make. A loud outfit with no lawyer and no friends is the quickest way to make them.' }] : []),
    ...(l.outfitHeat ? [{ k: 'all of you together', n: l.outfitHeat, word: 'The outfit has a name of its own downtown', tip: 'It feeds the crackdowns.' }] : []),
  ];
  return (
    <>
      <Ladder f={f} v={l} more={heard} rows={[{ k: 'After you', v: v.climb.who }, { k: 'Doors you could knock on', v: v.climb.doors }]} />
      {l.trouble.map((t, i) => <Notice key={i}>{t}</Notice>)}
      <Files v={l} />
      {v.court && <Docket v={v.court} refs={r} acts={v.courtActs} />}
      {v.bail && <Bonds v={v.bail} refs={r} />}
      <Quiet v={v} />
      <Cooling v={l} />
      <HeadDown v={l} />
      <div className="dp-two">
        <Section title={<W k="bench">The man on the bench</W>} id="law.bench">
          {b && <PersonCard p={r[b.who]} top="He knows you by a number" line={b.given ? `${count(b.given, 'name')} given` : 'You haven’t given him a name yet'} rows={[{ k: 'With him', v: b.trust }, { k: 'With yours', v: b.signs, tone: b.risk > 55 ? 'blood' : undefined }]} />}
          <Acts list={v.benchActs} refs={r} art="alley" />
        </Section>
        {v.annex && <Annex v={v.annex} refs={r} />}
      </div>
      <Chain v={l.chain} />
      {v.file.length > 0 && <Fold id="law.file" title="Your file" aside={`since ${v.file[v.file.length - 1].y}`} shut><ol className="dp-file">{v.file.map((x, i) => <li key={i}><time>{x.y}</time><span>{typo(x.t)}</span></li>)}</ol></Fold>}
      <Known v={l} />
    </>
  );
}

const Force = ({ f }: { f: ForceView }) => <Precincts f={f} extra={useOffice()} />;
export function V2Law() {
  const calls = sim.latest?.calls?.law, [tab, setTab] = useWaitingTab<'you' | 'cover' | 'force'>('law', 'you', 'force', calls?.n);
  const v = usePage<ReturnType<typeof lawView>>('law'), l = useQuery<LawView>({ q: 'law' }), f = useQuery<ForceView>({ q: 'force' });
  if (!v || !l || !f) return <Loading what="Reading what they’ve written about you" />;
  return (
    <div className="dp">
      <PageHead art="court" tip={<>{HOW}<br /><br />{typo(v.era)}</>} line={v.climb.line}
        tabs={<Tabs label="The Department" on={tab} set={setTab} list={[{ key: 'you', label: 'You' }, { key: 'cover', label: 'Umbrella' }, { key: 'force', label: 'Precincts', n: calls?.n, soon: calls?.soon }]} />} />
      {tab === 'force' ? <Force f={f} /> : tab === 'cover' ? <Cover v={v.cover} law={v} words={l.cover} /> : <You v={v} f={f} l={l} />}
    </div>
  );
}
