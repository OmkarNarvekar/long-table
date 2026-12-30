// What the second edition adds to The Ledger (screens/Ledger.tsx): the book that faces the true one, the lending, and going straight.
import type { firmView } from '../../../sim/v2/firm/firm';
import type { Page } from '../../../sim/v2/named';
import type { OwnView } from '../../../sim/v2/own/view';
import { cap1, Hover, Loading, money, typo, useNav } from '../../components';
import { Name, PersonCard, PersonRow } from '../../people';
import { PARTS } from '../../screens/Ledger';
import { Acts, count, Log, Nothing, Section, usePage, W } from '../bits';
import { Owed } from '../owed/Owed';

type V = Page<ReturnType<typeof firmView>>;

/** Everything on this page is true. It only isn't everything. */
function Openly() {
  const nav = useNav(), v = usePage<OwnView>('own') as Page<OwnView> | null | undefined, y = v?.say;
  if (!y) return null;
  const sum = y.pays.reduce((a, x) => a + x.n, 0);
  return (
    <section className="lb-page open" aria-label="What you could show the tax man">
      <header><h2><Hover tip={<><h5>For the tax man</h5><div>What pays you openly, by the month, as things are tonight. If you spend more than this where people can see it, they start to wonder.</div></>}>For the tax man</Hover></h2><span className="lb-turn"><b>A month</b></span></header>
      <h3>In</h3>
      {y.pays.length ? <ul>{y.pays.map((x, i) => <li key={i}><span>{typo(x.t)}</span><i /><span>{money(x.n)}</span></li>)}</ul> : <p className="lb-none">Occupation: none.</p>}
      {y.pays.length > 1 && <p className="lb-sum"><span>{money(sum)}</span></p>}
      <div className="lb-blank" aria-hidden="true" />
      <p className={`lb-note${y.loud > 0 ? ' short' : ''}`}>{y.loud > 0 ? <><W k="ownsay">Spent in sight, with nothing to say for it</W>: {money(y.loud)}. You’d explain it in <button type="button" className="plink" onClick={() => nav.go('own')}>What You Own</button>.</> : <><W k="owncan">Could be spent openly</W>: {money(y.can)}.</>}</p>
    </section>
  );
}

// ---------------------------------------------------------------- going straight

const useFirm = () => usePage<ReturnType<typeof firmView>>('firm') as V | null | undefined;
function useStraight(): string | undefined {
  const s = useFirm()?.straight;
  return !s || s.state === 'none' ? undefined : s.state === 'done' ? 'The firm' : 'Going straight';
}
function Straight() {
  const v = useFirm();
  if (!v) return <Loading what="Looking behind the wardrobe" />;
  const s = v.straight, r = v.refs, log = v.log.length > 0 && <Section title="Lately"><Log rows={v.log} /></Section>;
  if (s.state === 'none') return null;
  if (s.state === 'not') return (
    <div className="gs">
      <p className="gs-line"><W k="frstraight">You could stop</W>. {s.places > 0 && <>There {s.places === 1 ? 'is one place' : `are ${s.places} places`} that you’d have to let go. </>}{s.folk > 0 ? `${cap1(count(s.folk, 'person', 'people'))} would need something to do in the mornings.` : 'Nobody would have to be told.'}</p>
      <Acts list={s.acts} refs={r} art="table" />{log}
    </div>
  );
  if (s.state === 'done') return (
    <div className="gs">
      <div className="gs-glass"><b>{typo(s.name)}</b><span>Since {s.year}</span></div>
      <Section title="Who works there" aside={`It makes ${money(s.makes)} a month`}>{s.people.map((p) => r[p.id] && <PersonRow key={p.id} p={r[p.id]} line={p.t} />)}</Section>{log}
    </div>
  );
  const idle = s.people.filter((p) => !p.job), set = s.people.filter((p) => p.job);
  return (
    <div className="gs">
      <div className="gs-doors" role="img" aria-label={`${s.all - s.places.length} of ${s.all} places gone`}>{Array.from({ length: s.all }, (_, i) => <i key={i} className={i < s.places.length ? 'on' : ''} />)}</div>
      <p className="gs-line">{s.places.length ? <><W k="frplaces">{count(s.places.length, 'place')} still to go</W></> : 'There aren’t any places left'}{idle.length ? `, and ${count(idle.length, 'person', 'people')} with nothing to do.` : ', and everybody has got something to do.'}{s.makes ? ` The firm ${s.makes > 0 ? 'makes' : 'costs you'} ${money(Math.abs(s.makes))} a month.` : ''}</p>
      <div className="columns">
        <div>
          {idle.length > 0 && <Section title="Nothing to do yet" aside={`${idle.length}`}><div className="gs-cards">{idle.map((p) => r[p.id] && <PersonCard key={p.id} p={r[p.id]} line={`${p.years}. ${p.good}`} open deeds={<Acts list={p.acts} refs={r} art="table" />} />)}</div></Section>}
          {set.length > 0 && <Section title="Settled" aside={`${set.length}`}>{set.map((p) => r[p.id] && <PersonRow key={p.id} p={r[p.id]} line={`${p.job}. ${p.how ?? ''}.`} tone={p.low ? 'blood' : undefined} end={p.low ? 'Not going well' : undefined}><Acts list={p.acts} refs={r} art="table" /></PersonRow>)}</Section>}
          {s.rest > 0 && <Nothing>There {s.rest === 1 ? 'is one more' : `are ${s.rest} more`}. They’ll go wherever these go.</Nothing>}
        </div>
        <div>
          {s.places.length > 0 && <Section title={<W k="frplaces">What still has to go</W>} aside={`${s.places.length}`}>{s.places.map((p) => <div key={p.id} className="gs-place"><b>{typo(p.name)}</b><span>{p.hood}. {money(p.earned)} last month{p.by !== undefined && r[p.by] ? <>. <Name p={r[p.by]} /> runs it</> : ''}.</span><Acts list={p.acts} refs={r} art="street" /></div>)}</Section>}
        </div>
      </div>
      <Acts list={s.acts} refs={r} art="table" />{log}
    </div>
  );
}

Object.assign(PARTS, { Openly, Owed, useStraight, Straight });
