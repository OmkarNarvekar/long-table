// The Work: what somebody has told you about, what is under way, what the last jobs left behind, how good you all are at it, and what you're known for.
import { useEffect, useState } from 'react';
import type { WorkView } from '../../sim/view3';
import type { workView } from '../../sim/v2/workpage';
import { sim } from '../client';
import { Hover, Loading, money, typo, useNav } from '../components';
import { useQuery } from '../hooks';
import { Name, Names, PersonCard, PersonRow } from '../people';
import { PlanJob } from '../screens/Work';
import { Acts, cap, count, Gauge, Log, Nothing, Notice, PageHead, Section, Tabs, usePage, useTab, W } from './bits';
import { Craft, Regard, TheTrades } from './Craft';
import { deedOf, Deeds } from '../Deeds';
import { Ladders } from './High';
import { Known } from './Known';
import { FindLead, Idea, JobLead, type V } from './Lead';
import { Cases, LooseCard, Robbed } from './Trail';
import './work.css';

type Tab = 'heard' | 'on' | 'trail' | 'crew' | 'trades' | 'remarks';
/** Parts of the third tab that a link can name by themselves. */
const LEFT = ['after', 'robbed'];
const NUMBER = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'];

export function V2Work() {
  const nav = useNav(), [tab, setTab] = useTab<Tab>('work', 'heard'), b = useQuery<WorkView>({ q: 'work' }), v = usePage<ReturnType<typeof workView>>('work');
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (nav.spot?.some((x) => LEFT.includes(x))) setTab('trail'); }, [nav.spot]);
  if (!b || !v) return <Loading what="Asking around" />;
  const n = b.board.length + v.finds.length, tonight = b.hand.find((x) => x.days <= 1), owed = sim.latest?.calls?.work;
  const line = !b.you.canLead && b.you.why ? b.you.why : tonight ? `${tonight.label} is ${tonight.days <= 0 ? 'tonight' : 'tomorrow night'}.` : n === 1 ? 'One thing that belongs to somebody else.' : n ? `${NUMBER[n] ?? n} things that belong to somebody else.` : 'Nobody has told you anything lately, and they won’t say why.';
  return (
    <div className="wk">
      <PageHead art="truck" line={line} tip="Everything here came from somebody, and takes something from somebody. Go yourself, send a man, or leave it alone. It can be anywhere in the city, whoever holds it."
        tabs={<Tabs label="The work" on={tab} set={setTab} list={[{ key: 'heard', label: 'Leads' }, { key: 'on', label: 'Under way' }, { key: 'trail', label: 'Loose ends', n: owed?.n, soon: owed?.soon }, { key: 'crew', label: 'The crew' }, { key: 'trades', label: 'Trades' }, { key: 'remarks', label: 'Remarks' }]} />} />
      {tab === 'heard' ? <Leads b={b} v={v} /> : tab === 'on' ? <UnderWay b={b} v={v} /> : tab === 'trail' ? <Left v={v} /> : tab === 'crew' ? <Crew b={b} v={v} /> : <Known part={tab} />}
    </div>
  );
}

// ---------------------------------------------------------------- what somebody told you

function Leads({ b, v }: { b: WorkView; v: V }) {
  const nav = useNav(), r = v.refs, [plan, setPlan] = useState<number>(), [fresh, setFresh] = useState<number>();
  const n = b.board.length + v.finds.length, jobs = [...b.board].sort((p, q) => Number(!!q.score) - Number(!!p.score)), planning = b.board.find((j) => j.id === plan && !j.score);
  const idea = async (key: string, hood: number) => {
    const x = await sim.command<string | { job: number; score?: boolean }>({ c: 'job_own', key, hood });
    nav.refresh();
    if (typeof x === 'string') nav.letter({ title: 'Not this one', text: x, art: 'alley' }); else if (x.score) nav.score(x.job); else setFresh(x.job);
  };
  const barred = !b.you.canLead ? b.you.why ?? 'Not now.' : b.you.hours < 1 ? 'Not enough hours left today.' : undefined;
  return <>
    <Section title="What you’ve heard" aside={n ? count(n, 'lead') : undefined}>
      {n === 0 && <Nothing>Nothing yet. Somebody has to go and ask.</Nothing>}
      <div className="wk-leads">
        {jobs.map((j) => <JobLead key={j.id} j={j} f={v.faces[j.id]} r={r} you={b.you} fresh={fresh === j.id} onPlan={() => setPlan(j.id)} />)}
        {v.finds.map((f) => <FindLead key={f.id} f={f} r={r} />)}
      </div>
    </Section>
    <div className="columns">
      <Section title={<W k="lookwork">Look for more</W>}>
        {v.looking.map((l) => <p key={l.hood} className="wk-line">You’re asking about in {l.hood}. You should hear something in {count(l.days, 'day')} or so.</p>)}
        <div className="wk-look"><Acts list={v.look} art="street" /></div>
      </Section>
      {v.known.length > 0 && <Section title={<W k="knowing">Where you know your way</W>}><div className="wk-ways">{v.known.map((h) => <Gauge key={h.name} label={h.name} n={h.n} />)}</div></Section>}
    </div>
    {b.ideas.length > 0 && <Section title="Your own ideas" aside={barred ? undefined : 'an hour to put together'}>
      {barred && <Notice tone="calm">{barred}</Notice>}
      <div className="wk-ideas">{b.ideas.map((x) => <Idea key={`${x.key}@${x.hoodId}`} x={x} off={barred} run={() => void idea(x.key, x.hoodId)} />)}</div>
    </Section>}
    {planning && <PlanJob j={planning} onClose={() => setPlan(undefined)} />}
  </>;
}

// ---------------------------------------------------------------- what is going on

const RESULT: Record<string, string> = { clean: 'Clean', messy: 'Messy', failed: 'Came to nothing', busted: 'Caught' };
function UnderWay({ b, v }: { b: WorkView; v: V }) {
  const nav = useNav(), r = v.refs, idle = !b.hand.length && !b.running.length;
  return <>
    <Section title="Jobs">
      {idle && <Nothing>Nobody is out on anything.</Nothing>}
      {b.hand.map((x) => <div key={x.id} className="wk-row yours"><div><b>{typo(x.label)}</b><span>{x.hood}. {x.days <= 0 ? <span className="blood">It’s tonight.</span> : x.days === 1 ? <span className="blood">Tomorrow night.</span> : `${x.night}, in ${x.days} days.`}{x.crew.length > 0 && <> With <Names list={x.crew} max={4} />.</>}</span></div><button type="button" className="btn" onClick={() => nav.score(x.id)}>Open the file</button></div>)}
      {b.running.map((x) => <div key={x.id} className={`wk-row${x.mine ? ' yours' : ''}`}><div><b>{typo(x.label)}</b><span>{x.hood}, {typo(x.approach.toLowerCase())}. {x.mine ? 'You lead it' : <><Name p={x.leader} quiet /> leads it</>}{x.crew.length > 0 && <>, with <Names list={x.crew} max={4} /></>}.</span></div>{x.due && <i>{cap(x.due)}</i>}</div>)}
    </Section>
    {(v.hauls.length > 0 || v.buyers.length > 0) && <div className="columns">
      {v.hauls.length > 0 && <Section title={<W k="cellar">In the cellar</W>}>{v.hauls.map((h) => (
        <article key={h.id} className="desk wk-haul">
          <header><div><h3 className="n">{typo(cap(h.label))}</h3><div className="wk-where">Worth {money(h.worth)}. {h.since < 1 ? 'Here since this month.' : `Here for ${count(h.since, 'month')}.`}</div></div></header>
          <Gauge label="Wanted" n={h.hot} tone="law" word={h.word} tip="The better buyers won’t touch a thing until this has come down. It comes down by itself, in weeks." />
          <Acts list={h.acts} refs={r} art="car" />
        </article>))}</Section>}
      {v.buyers.length > 0 && <Section title={<W k="buyer">Who buys</W>}>{v.buyers.map((x) => r[x.who] && <PersonRow key={x.who} p={r[x.who]} line={`${x.label}. ${x.line}`} end={<Hover tip="What you get for each dollar’s worth.">{x.rate}¢</Hover>} />)}</Section>}
    </div>}
    <div className="columns">
      <Section title="Done">
        {b.done.length === 0 && <Nothing>Nothing yet.</Nothing>}
        {b.done.map((d) => <div key={d.id} className={`wk-done ${d.result}`}><span className="yr">{d.date}</span><Hover tip={typo(d.text)}>{d.score ? <button type="button" className="plink" onClick={() => nav.score(d.id)}>{typo(d.label)}</button> : typo(d.label)}</Hover><span className={d.result === 'busted' ? 'end blood' : 'end'}>{d.result === 'clean' && d.take ? money(d.take) : RESULT[d.result] ?? cap(d.result)}</span></div>)}
      </Section>
      {v.gone.length > 0 && <Section title={<Hover tip="Leads that you left alone. Somebody else may have wanted them more.">What you left</Hover>}><Log rows={v.gone} /></Section>}
    </div>
  </>;
}

// ---------------------------------------------------------------- what it left behind

function Left({ v }: { v: V }) {
  const r = v.refs, other = v.loose.filter((l) => !v.cases.some((k) => k.job === l.job)), known = v.cases.length > 0 || v.low !== undefined, quiet = v.secrets.length > 0 || v.told.length > 0;
  return <>
    {!v.robbed && !v.ladders.length && !known && !other.length && <Section title={<W k="trails">What they have</W>}><Nothing>Nothing. Nobody has so much as a hat.</Nothing></Section>}
    {v.robbed && <Robbed v={v.robbed} />}
    <Ladders v={v} />
    {known && <Cases v={v} id={other.length ? undefined : 'after'} />}
    {other.length > 0 && <Section id="after" tone="blood" title={<W k="loose">Not over yet</W>}><div className="v2-grid">{other.map((l) => <LooseCard key={l.id} l={l} r={r} about />)}</div></Section>}
    {quiet && <Section title={<W k="secrets">What nobody knows</W>}>
      {v.secrets.map((s, i) => <div key={i} className="wk-done"><span>{typo(cap(s.label))} <span className="ink2">safe in {count(s.months, 'month')}</span></span><span className="end">{money(s.take)}</span></div>)}
      {v.told.map((d, i) => <div key={i} className="wk-done"><span>{typo(cap(d.label))} <span className="ink2">{d.claimed ? 'Everybody knows that it was you.' : d.blamed ? `They blame ${d.blamed} for it.` : 'Nobody ever found out.'}</span></span><span className="end">{money(d.take)}</span></div>)}
      <Acts list={v.claim} art="car" wide />
    </Section>}
  </>;
}

// ---------------------------------------------------------------- who does it

function Crew({ b, v }: { b: WorkView; v: V }) {
  const nav = useNav();
  const run = async (d: WorkView['deniables'][number], k: string) => {
    const a = d.actions.find((x) => k.startsWith(`${x.key}:`)); if (!a) return;
    const t = await sim.command<string>({ c: 'cutout', key: a.key, target: a.target }); nav.refresh();
    if (t) nav.letter({ title: `${a.label.replace(/ \(.*\)$/, '')}: ${d.ref.first}`, text: t, art: a.key === 'silence' ? 'car' : a.key === 'away' ? 'piers' : a.key === 'stand' ? 'court' : 'alley' });
  };
  return <>
    <div className="columns">
      <div><Craft v={v} you={b.you} /><Regard v={v} /></div>
      <div><TheTrades v={b} />{b.set.length > 0 && <Section title="Worked with you">{b.set.map((x) => <PersonRow key={x.ref.id} p={x.ref} line={cap(x.roles.join(', '))} end={count(x.jobs, 'job')} />)}</Section>}</div>
    </div>
    <Section title={<Hover tip="When a family owes yours enough, you can call the debt in by putting one of theirs to work: a baker’s boy, a cousin, a man with a debt. They carry, watch, drive, burn, and take the fall. Nobody can connect them to you, until somebody does. You ask from their file.">Off the books</Hover>}>
      {b.deniables.length === 0 && <Nothing>Nobody. It takes a family that owes you.</Nothing>}
      <div className="v2-grid">{b.deniables.map((d) => <PersonCard key={d.ref.id} p={d.ref} line={`${count(d.jobs, 'job')}${d.busy ? ', on one now' : ''}`} flag={d.caught ? 'Held for trial.' : undefined} soon quirk={d.line} deeds={<Deeds list={d.actions.map((a) => deedOf({ ...a, hard: a.key === 'silence' }))} run={(k) => run(d, k)} />}><Gauge label="Nerves" tip="How close they are to cracking." n={d.nerves} tone={d.nerves >= 70 ? 'blood' : undefined} /></PersonCard>)}</div>
    </Section>
  </>;
}
