// The Family in v2: the house cut open, and behind it the Upstairs, the gangs, who runs what, and who comes after. The base game's
// own page (the chart, the money, the factions) is a tab of it.
import type { clubView } from '../../sim/v2/views';
import type { slipsView } from '../../sim/v2/slips/slips';
import './cover/cover.css';
import type { officeView } from '../../sim/v2/office';
import type { gangsView } from '../../sim/v2/affiliates';
import type { heirsView } from '../../sim/v2/inherit';
import type { runsView } from '../../sim/v2/runs';
import { Hover, Loading, PersonLink, typo, useNav, useSpot } from '../components';
import { FamilyScreen } from '../screens/Family';
import { Acts, cap, Card, count, Gauge, Log, order, Pull, Tabs, usePage, useTab, W, type Row } from './bits';
import { ClubHouse } from './Club';
import { NameBox } from './Street';

type Club = NonNullable<ReturnType<typeof clubView>>;
type Tab = 'house' | 'up' | 'gangs' | 'runs' | 'heirs' | 'chart';
export function V2Family() {
  const [tab, setTab] = useTab<Tab>('family', 'house'), v = usePage<Club>('club');
  useSpot<Tab>(v ? v.tier <= 2 ? ['runs'] : ['chart'] : [], setTab);
  if (v === undefined) return <Loading what="Climbing the stairs" />;
  if (v === null) return <><h1>The Family</h1><p className="ink2">You don't belong to anybody. That's cheaper, and colder.</p><Heirs /></>;
  const list: { key: Tab; label: string; on: boolean }[] = [{ key: 'house', label: v.tier === 4 ? 'The step' : 'The house', on: true }, { key: 'up', label: 'Upstairs', on: v.tier <= 3 }, { key: 'gangs', label: v.tier <= 2 ? 'The gangs' : 'Who you answer to', on: true }, { key: 'runs', label: 'Who runs what', on: v.tier <= 2 }, { key: 'heirs', label: 'Who comes after', on: true }, { key: 'chart', label: 'The chart and the books', on: true }];
  const at = list.find((t) => t.key === tab)?.on ? tab : 'house';
  return (
    <div className="v2-family">
      <Tabs label="The family" on={at} set={setTab} list={list.filter((t) => t.on)} />
      {at === 'house' && <><header className="v2-title"><h1>{cap(v.name)}</h1><p className="ink2">{v.tier < 4 && <><Hover tip={typo(v.line)}>{v.kind}</Hover>, and </>}<W k="tier">{v.tier < 4 ? v.size.toLowerCase() : cap(v.size)}</W>. {count(v.men, 'of you', 'of you')}, in {v.hood}.</p>{v.leads && <NameBox name={v.name} alias={v.alias} />}</header>
        {v.tier <= 3 && <div className="v2-lean"><Pull n={v.lean} left={<W k="lean">The Street</W>} right={<W k="lean">The Office</W>} /></div>}
        <ClubHouse v={v} r={v.refs} /><p className="small muted">A lit lamp means that somebody has the seat. Press a face to open the file.</p></>}
      {at === 'up' && <Office />}
      {at === 'gangs' && <Gangs />}
      {at === 'runs' && <Runs />}
      {at === 'heirs' && <Heirs />}
      {at === 'chart' && <FamilyScreen />}
    </div>
  );
}

/** Who's in the consigliere's book, and why. */
function Slips() {
  const v = usePage<NonNullable<ReturnType<typeof slipsView>>>('slips'); if (!v || (!v.list.length && !v.used.length)) return null;
  return <><div className="tab-label"><span><W k="slips">WHO OWES YOU</W></span><span>{count(v.n, 'favour')}</span></div>
    <div className="cv-slips">{v.list.map((x) => <div key={x.id} className="cv-slip">{v.refs[x.who] ? <PersonLink p={v.refs[x.who]} /> : 'Somebody'}, {x.y}<small>{typo(x.label)}. {typo(x.why)}.</small><small>Good for: {x.can.join(', ').toLowerCase()}</small></div>)}</div>
    {v.used.length > 0 && <Log rows={v.used.map((u) => ({ t: `${u.y}. ${u.t}` }))} />}</>;
}
type OfficeV = NonNullable<ReturnType<typeof officeView>>;
function Office() {
  const v = usePage<OfficeV>('office');
  if (v === undefined) return <Loading what="Finding the right door" />;
  if (!v) return <p className="ink2">There's no Office yet. There is a man with a good memory.</p>;
  const r = v.refs, d = v.desks;
  return (
    <>
      <h1>Upstairs</h1><p className="ink2">{typo(v.gradeWord)}</p>
      <div className="v2-gauges">{v.grade !== undefined && <Gauge label={<Hover tip="How well the Office is run: the consigliere's head, the Pencil's, and the people at the desks.">How good it is</Hover>} n={v.grade} word={v.gain > 0 ? `It adds ${v.gain}% to what every place earns.` : v.gain < 0 ? `It costs you ${-v.gain}% of what every place earns.` : undefined} />}<div className="v2-gauge"><span className="k"><W k="bookf">The book of favours</W></span><b>{v.book}</b></div></div>
      <Slips />
      {d.idea && <Card p={r[d.idea.who]} refs={r} top="Has an idea" quirk={d.idea.text} acts={d.idea.acts} art="table" tabs="Answer him" flag="Waiting on you" />}
      {d.matters.length > 0 && <><div className="tab-label"><span><W k="desk">ON THE DESKS THIS WEEK</W></span></div><div className="desk-grid v2-grid">{d.matters.map((m) => <Card key={m.id} p={r[m.who!]} refs={r} name={m.title} top={m.desk} line={`${count(m.days, 'day')} left`} flag={m.days < 6 ? 'Soon' : undefined} acts={m.acts} tabs="Decide" art="envelope"><p className="v2-text">{typo(m.text)}</p></Card>)}</div></>}
      {v.vote && <><div className="tab-label"><span><W k="pencil">THE MEN ARE CHOOSING A PENCIL</W></span><span>{count(v.vote.days, 'day')} left</span></div><Acts list={v.vote.acts} art="table" />
        <div className="desk-grid v2-grid">{v.vote.names.map((n) => <Card key={n.id} p={r[n.id]} refs={r} top={`${count(n.votes, 'vote')}${v.vote!.back === n.id ? ', and you' : ''}`} line={n.bag ? <W k="bagman">One of the consigliere's own</W> : n.up ? 'From upstairs' : 'From a crew'} acts={n.acts} art="table" tabs="Lean on it" rows={n.men.map((m) => ({ k: r[m.id] ? <PersonLink p={r[m.id]} /> : m.name, v: `${m.n > 12 ? 'For him' : m.n < -12 ? 'Against him' : 'Could go either way'}: ${m.why}`, tone: m.n < -12 ? 'blood' as const : undefined }))} />)}</div></>}
      <div className="tab-label"><span>WHO RUNS IT</span></div>
      <div className="desk-grid v2-grid">
        <Card p={r[v.cons!]} refs={r} top="The consigliere" name={v.cons === undefined ? 'Nobody' : undefined} />
        {v.tier <= 3 && <Card p={r[v.pencil?.id ?? -1]} refs={r} top={<W k="pencil">The Pencil</W>} name={v.pencil ? undefined : 'Nobody has it'} line={v.pencil ? v.pencil.how === 'vote' ? 'The men chose him' : 'He was put there, and the men know it' : undefined} acts={v.acts} tabs="About the office" art="table" />}
      </div>
      {d.list.length > 0 && <><div className="tab-label"><span><W k="desk">THE DESKS</W></span><span>room for {v.deskRoom}</span></div><div className="desk-grid v2-grid">{d.list.map((x) => { const rows: Row[] = [{ k: 'Every day', v: <Hover tip={typo(x.daily.hint)}>{x.daily.label}</Hover> }, ...(x.era ? [{ k: 'These days', v: typo(x.era) }] : []), ...(x.run !== undefined ? [{ k: 'Big play', v: `Under way. ${count(x.run, 'month')} to go`, tone: 'law' as const }] : x.done ? [{ k: 'Big play', v: 'Done' }] : [])]; return <Card key={x.key} p={x.who !== undefined ? r[x.who] : undefined} refs={r} top={<Hover tip={typo(x.has)}>{x.label}</Hover>} name={x.who === undefined ? 'Nobody at it' : undefined} line={x.how} quirk={x.line} rows={rows} acts={x.acts} tone={x.who === undefined ? 'dim' : ''} tabs="Use it" art="envelope" />; })}</div></>}
      {d.clash.length > 0 && <p className="notice calm">{d.clash.map((c) => typo(c)).join(' ')}</p>}
      <div className="tab-label"><span><W k="upstairs">EVERYBODY UPSTAIRS</W></span><span>{v.up.length} of {v.room}</span></div>
      <div className="desk-grid v2-grid">{v.up.map((x) => <Card key={x.id} p={r[x.id]} refs={r} top={x.pencil ? 'The Pencil' : x.desk ?? 'No desk'} line={x.from ? `Used to be with ${x.from}${x.against ? ', who still minds' : ''}` : undefined} acts={x.acts} tabs="Where he sits" art="table" />)}</div>
      <div className="columns"><div><div className="tab-label"><span><W k="bagman">BAG MEN</W></span></div>{v.bag.map((id) => r[id] && <div key={id} className="mem"><PersonLink p={r[id]} /></div>)}{!v.bag.length && <p className="muted small">None.</p>}</div><div><div className="tab-label"><span><W k="button">BUTTON MEN</W></span></div>{v.button.map((id) => r[id] && <div key={id} className="mem"><PersonLink p={r[id]} /></div>)}{!v.button.length && <p className="muted small">None.</p>}</div></div>
      {(v.schemes.length > 0 || v.arrange.length > 0) && <><div className="tab-label"><span><Hover tip="The consigliere spends favours to change how a whole neighbourhood does business, for a season.">ARRANGED WITH PEOPLE IN OFFICE</Hover></span></div>{v.schemes.map((s, i) => <div key={i} className="mem"><span>{s.label}<div className="small muted">{s.hood}. {s.gain > 0 ? '+' : ''}{s.gain}%, for {count(Math.max(1, Math.round(s.days / 30)), 'more month', 'more months')}</div></span></div>)}<Acts list={v.arrange} refs={r} art="envelope" /></>}
    </>
  );
}

type GangsV = Exclude<ReturnType<typeof gangsView>, { mine: never[]; court: never[]; patron: null }>;
function Gangs() {
  const v = usePage<GangsV>('gangs');
  if (!v) return <Loading what="Asking who pays whom" />;
  const r = v.refs, close = (n: number, word: string) => <Gauge label={<W k="leash">How close</W>} n={n} word={cap(word)} tone={n < 28 ? 'blood' : undefined} />;
  return (
    <>
      {v.patron && <><h1><W k="patron">You answer to {v.patron.to}</W></h1><div className="desk-grid v2-grid"><Card p={r[v.patron.who ?? -1]} refs={r} top="You go and see" line={`${v.patron.depth.label}. ${v.patron.cut}% of what you make`} acts={v.patron.acts} tabs="Between you" art="table" flag={v.patron.two ? 'You are paying two families' : undefined}>{close(v.patron.leash, v.patron.word)}</Card></div></>}
      {!v.patron && !v.mine.length && !v.court?.length && <><h1>Nobody's</h1><p className="ink2">You pay nobody, and nobody pays you. If it rains, you get wet.</p></>}
      {(v.mine.length > 0 || v.set?.length) ? <><h1>Gangs who answer to you</h1>{v.policy && <p className="ink2"><W k="policy">Your rule</W>: <b>{v.policy.label.toLowerCase()}</b>. {typo(v.policy.hint)}</p>}<Acts list={v.set} art="table" />
        <div className="desk-grid v2-grid">{v.mine.map((g) => <Card key={g.id} p={r[g.boss ?? -1]} refs={r} name={cap(g.name)} top={cap(g.tier)} line={<>{count(g.men, 'person', 'people')} and {count(g.places, 'place')}, {g.hood}{g.who !== undefined && r[g.who] && <>. Goes to <PersonLink p={r[g.who]} /></>}</>} rows={[{ k: 'Pays', v: `${g.cut}% of what it makes` }, { k: 'On what terms', v: <Hover tip={typo(g.depth.hint)}>{g.depth.label}</Hover> }, { k: 'For', v: g.since < 1 ? 'Less than a year' : count(g.since, 'year') }]} acts={g.acts} tabs="Deal with them" art="table">{close(g.leash, g.word)}</Card>)}</div></> : null}
      {v.court && v.court.length > 0 && <><div className="tab-label"><span><W k="patron">GANGS THAT COULD BE YOURS</W></span></div><div className="desk-grid v2-grid">{v.court.map((g) => <Card key={g.gang} p={r[g.boss ?? -1]} refs={r} name={cap(g.name)} top={cap(g.tier)} line={`${count(g.men, 'person', 'people')}, ${g.hood}. ${g.with ? `They pay ${g.with}` : 'They pay nobody'}`} acts={g.acts} tabs="Win them over" art="table" />)}</div></>}
    </>
  );
}

const MODES = [['ask', 'Ask me'], ['after', 'Tell me after'], ['handle', 'Handle it']] as const;
function Runs() {
  const nav = useNav(), v = usePage<ReturnType<typeof runsView>>('runs');
  if (!v) return <Loading what="Asking who does what" />;
  const all = (mode: string) => { void (async () => { for (const d of v.rows) if (!d.off) await order(nav, 'run', { key: d.key, mode }); })(); };
  return (
    <><h1>Who runs what</h1><p className="ink2">Each of these has somebody whose job it is. <W k="runsit">Decide how much you want to hear about it.</W></p>
      <div className="filters">{MODES.map(([k, l]) => <button key={k} onClick={() => all(k)}>{l === 'Ask me' ? 'Ask me about everything' : `${l}, all of it`}</button>)}</div>
      <div className="v2-runs">{v.rows.map((d) => <div key={d.key} className={d.off ? 'off' : ''}><div><b>{d.label}</b><div className="small muted">{typo(d.line)}</div></div><div className="small">{d.who !== undefined && v.refs[d.who] ? <PersonLink p={v.refs[d.who]} /> : typo(d.else)}</div><div className="filters" role="group" aria-label={d.label}>{MODES.map(([k, l]) => <button key={k} disabled={d.off} className={d.mode === k ? 'on' : ''} aria-pressed={d.mode === k} onClick={() => void order(nav, 'run', { key: d.key, mode: k })}>{l}</button>)}</div></div>)}</div>
      {v.log.length > 0 && <><div className="tab-label"><span>DONE IN YOUR NAME LATELY</span></div><Log rows={v.log} /></>}</>
  );
}

function Heirs() {
  const nav = useNav(), v = usePage<ReturnType<typeof heirsView>>('heirs');
  if (!v) return <Loading what="Counting the children" />;
  const r = v.refs, h = v.who !== undefined ? r[v.who] : undefined;
  return (
    <><h1>Who comes after</h1><p className="ink2">You can leave somebody your money. <W k="piles">Your respect is another matter.</W></p>
      {v.days && <div className="notice"><b>Day {v.days.day} of a hundred.</b> {r[v.days.dad] && <PersonLink p={r[v.days.dad]} />} is gone, and they are all watching what you do. {v.days.signs === 0 ? 'Nobody has made up his mind.' : v.days.signs === 1 ? 'One or two people have stopped saying "your father".' : 'Most of them use your own name now.'}</div>}
      <div className="desk-grid v2-grid"><Card p={h} refs={r} top={v.named ? 'You\'ve named' : 'It would probably be'} name={h ? undefined : 'Nobody'} line={h ? `${h.age}` : 'There is nobody. The story would go to a friend.'} acts={v.acts} tabs="Get ready" art="cards" rows={!h ? undefined : [{ k: 'Knows', v: `${count(v.prep.told, 'thing')} you've told them` }, { k: 'Has met', v: count(v.prep.met, 'of your people', 'of your people') }]}>{h && <Gauge label="How ready" n={v.ready} />}</Card></div>
      <div className="v2-piles">{v.piles.map((p) => <div key={p.label}><b><W k="piles">{p.label}</W></b><span>{typo(p.line)}</span><i>{typo(p.how)}</i><strong>{p.n}</strong></div>)}</div>
      {v.kind && <p className="small ink2"><b>{v.kind.how}.</b> {typo(v.kind.line)}</p>}
      <p><button className="btn" onClick={() => nav.go('house')}>Name an heir, or change your mind</button></p></>
  );
}
