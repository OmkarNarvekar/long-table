// The Talk: what the city is arguing about, what has been promised over it, the people in office, the trades that a crew can live by, the
// tables, and what's said about you.
import { useState } from 'react';
import type { townView } from '../../sim/v2/town/page';
import type { tablesView } from '../../sim/v2/tables';
import { Hover, Linked, Loading, money, PersonLink, Portrait, typo } from '../components';
import { Acts, cap, Card, count, Log, Tabs, usePage, useTab, W } from './bits';

type V = NonNullable<ReturnType<typeof usePage<ReturnType<typeof townView>>>>;
type Tab = 'questions' | 'promises' | 'offices' | 'trades' | 'tables' | 'tales';
const COMES = { self: 'He\'d come himself.', under: 'He\'d send his underboss.', nephew: 'He\'d send a nephew.', empty: 'There\'d be an empty chair.' };

export function V2Town() {
  const [tab, setTab] = useTab<Tab>('town', 'questions'), v = usePage<ReturnType<typeof townView>>('town'), t = usePage<ReturnType<typeof tablesView>>('tables');
  if (!v || !t) return <Loading what="Listening at the barber's" />;
  return (
    <div className="v2-town">
      <header className="corner-head"><div><h1>The talk</h1><p className="ink2">What the city is arguing about, what's been promised, and what they say about you.</p></div></header>
      <Tabs label="The talk" on={tab} set={setTab} list={[{ key: 'questions', label: 'Questions', n: v.questions.length }, { key: 'promises', label: 'Promises', n: v.promises.given.length + v.promises.owed.length }, { key: 'offices', label: 'People in office' }, { key: 'trades', label: 'Trades', n: v.trades.needs.length }, { key: 'tables', label: 'Tables', n: t.calls.length }, { key: 'tales', label: 'What they say' }]} />
      {tab === 'questions' && <Questions v={v} />}{tab === 'promises' && <Promises v={v} />}{tab === 'offices' && <Offices v={v} />}{tab === 'trades' && <Trades v={v} />}{tab === 'tables' && <><Door v={v} /><Tables v={t} /></>}{tab === 'tales' && <Tales v={v} />}
    </div>
  );
}
const Label = ({ k, children, right }: { k: Parameters<typeof W>[0]['k']; children: string; right?: string }) => <div className="tab-label"><span><W k={k}>{children}</W></span>{right && <span>{right}</span>}</div>;

function Questions({ v }: { v: V }) {
  return <>
    <Label k="question">OPEN QUESTIONS</Label>
    {v.questions.length ? v.questions.map((q) => <Ask key={q.id} q={q} v={v} />) : <div className="notice calm">Nobody is arguing about anything that you've heard of. Give it a month.</div>}
    {v.elsewhere > 0 && <p className="small muted">{v.elsewhere === 1 ? 'There\'s another one' : `There are ${v.elsewhere} others`} open in neighbourhoods that you don't know well enough to have heard about.</p>}
    {v.done.length > 0 && <><div className="tab-label"><span>WHAT HAS BEEN SETTLED</span></div><Log rows={v.done} refs={v.refs} /></>}
  </>;
}
function Ask({ q, v }: { q: V['questions'][number]; v: V }) {
  const [open, setOpen] = useState(q.home || !!q.said), yes = q.sides.filter((s) => s.n >= 0), no = q.sides.filter((s) => s.n < 0);
  return (
    <article className={`desk v2-ask${q.said ? ' said' : ''}`}>
      <header><div><div className="t">{q.hood ?? 'The whole city'}, {q.days ? `${count(q.days, 'day')} left` : 'today'}</div><div className="n"><Hover tip={<><h5>{q.title}</h5><div>{typo(q.tip)}</div></>}>{q.title}</Hover></div></div></header>
      <p className="v2-text"><Linked text={typo(q.ask)} /></p>
      <div className="v2-scale" aria-label={q.word}><span className={q.said === 1 ? 'you' : ''}>{typo(q.yes)}</span><span className="bar"><i style={{ width: `${q.n}%` }} /><b /></span><span className={q.said === -1 ? 'you' : ''}>{typo(q.no)}</span></div>
      <p className="small muted center"><W k="going">{q.word}</W>.{q.said ? <> You're for “{typo(q.said === 1 ? q.yes : q.no)}”.</> : ''}{q.jobs.length > 0 && <> There's work on The Work page that would move it: {q.jobs.map((j) => `“${j}”`).join(', ')}.</>}</p>
      <button className="btn" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? 'Never mind who' : 'Who has a say'}</button>
      {open && <>
        <div className="talk-sides"><Bench list={yes} v={v} title={q.yes} /><Bench list={no} v={v} title={q.no} /></div>
        {q.unseen > 0 && <p className="small muted"><W k="unseen">{q.unseen === 1 ? 'There\'s somebody' : `There are ${q.unseen} people`} with a say in it that you haven't found.</W></p>}
        {q.log.length > 0 && <Log rows={q.log} refs={v.refs} />}
        <Acts list={q.acts} refs={v.refs} art="street" wide />
      </>}
    </article>
  );
}
function Bench({ list, v, title }: { list: V['questions'][number]['sides']; v: V; title: string }) {
  return <section><h4>{typo(title)}</h4>{list.length ? <ul>{list.map((s) => { const p = v.refs[s.who]; return p && <li key={s.who}><Portrait p={p} size={36} /><div><PersonLink p={p} /> <span className="small muted">{s.as}</span><div className="small">{typo(s.why)}</div><div className="small muted"><span className="dots" aria-label={`Counts for ${s.w}`}>{Array.from({ length: Math.max(1, Math.round(s.w / 5)) }, (_, i) => <i key={i} />)}</span> <W k="counts">{Math.abs(s.n) > 75 ? 'Sure of it' : Math.abs(s.n) > 35 ? 'Leaning' : 'Could be moved'}</W>{s.got && <>. <W k="hisword">{p.sex === 'f' ? 'Has given her word' : 'Has given his word'}</W></>}{s.two && <>. <b className="blood"><W k="twice">To both sides</W></b></>}{s.owes && '. Owes you one'}{s.promised && `. You've promised ${p.sex === 'f' ? 'her' : 'him'} something`}</div></div></li>; })}</ul> : <p className="small muted">Nobody yet.</p>}</section>;
}

function Promises({ v }: { v: V }) {
  const x = v.promises, Row = ({ p, mine }: { p: (typeof x.given)[number]; mine: boolean }) => { const q = v.refs[p.who]; return <article className="desk v2-card"><header>{q && <Portrait p={q} size={52} />}<div><div className="t">{mine ? p.days === undefined ? `Whenever ${q?.sex === 'f' ? 'she' : 'he'} asks` : p.days ? `${count(p.days, 'day')} left` : 'Today' : 'Whenever you like'}</div><div className="n">{q && <PersonLink p={q} />}</div></div></header><p>{mine ? <>You promised {p.k === 'money' ? q?.sex === 'f' ? 'her ' : 'him ' : ''}{typo(p.what)}. <Hover tip={typo(p.tip)}>How it's kept</Hover>.</> : <>Owes you one, {typo(p.what)}.</>}</p><Acts list={p.acts} refs={v.refs} art="envelope" /></article>; };
  return <>
    <Label k="promise" right={x.kept + x.broken ? `${x.kept} kept, ${x.broken} broken` : ''}>WHAT YOU'VE PROMISED</Label>{x.given.length ? <div className="desk-grid v2-grid">{x.given.map((p) => <Row key={p.id} p={p} mine />)}</div> : <p className="muted">Nothing. You can sleep.</p>}
    <Label k="owed">WHO OWES YOU ONE</Label>{x.owed.length ? <div className="desk-grid v2-grid">{x.owed.map((p) => <Row key={p.id} p={p} mine={false} />)}</div> : <p className="muted">Nobody, so far. Get somebody what he wants on one of the questions, and he'll remember.</p>}
    {x.past.length > 0 && <><div className="tab-label"><span>BEFORE NOW</span></div><ul className="v2-pacts">{x.past.map((p) => { const q = v.refs[p.who]; return <li key={p.id}>{q && <PersonLink p={q} />}: {typo(p.what)}. <span className={p.over === 'broken' ? 'blood' : 'muted'}>{p.over === 'broken' ? 'Broken' : 'Kept'}</span>.</li>; })}</ul></>}
  </>;
}

function Offices({ v }: { v: V }) {
  return <><Label k="inoffice">PEOPLE IN OFFICE</Label><p className="small ink2">Each of them wants something, and it decides whom he goes after and whose friend he is.</p>
    <div className="desk-grid v2-grid">{v.offices.map((o) => { const p = v.refs[o.who]; return <Card key={o.id} p={p} top={o.title} line={o.did ? `${o.did}.` : o.local ? 'On your streets' : undefined} quirk={o.want?.line} acts={o.acts} refs={v.refs} art="street" tabs="What you could do" rows={[
      { k: <W k="officewant">{p?.sex === 'f' ? 'She wants' : 'He wants'}</W>, v: o.want ? o.want.label.replace(/^Wants /, '') : 'You don\'t know' }, ...(o.friend ? [{ k: 'Friendly with', v: cap(o.friend) }] : []), ...(o.foe ? [{ k: 'Going after', v: cap(o.foe) }] : []), ...(o.paid.length ? [{ k: 'Paid by', v: o.paid.map(cap).join(', ') }] : []), ...(o.dirt ? [{ k: 'In your drawer', v: `You know something about ${p?.sex === 'f' ? 'her' : 'him'}` }] : []),
      ...(o.falls.length ? [{ k: <W k="dominoes">{p?.sex === 'f' ? 'If she falls' : 'If he falls'}</W>, v: <>{o.falls.map((f, i) => { const q = v.refs[f.who]; return <span key={f.who}>{i > 0 && ', '}{q ? <PersonLink p={q} /> : f.title}</span>; })} may go {p?.sex === 'f' ? 'with her' : 'with him'}</> }] : [])]} />; })}</div></>;
}

function Trades({ v }: { v: V }) {
  const t = v.trades;
  return <>
    <Label k="trade">WHAT YOU'RE KNOWN FOR</Label>
    <ul className="v2-trades">{t.mine.map((k) => <li key={k.k} className={k.n ? '' : 'none'}><Hover tip={<><h5>{k.label}</h5><div>{typo(k.tip)}</div></>}>{k.label}</Hover><span className="op-bar"><i style={{ width: `${k.n}%` }} /></span><span className="small muted">{k.rank}</span></li>)}</ul>
    <Acts list={t.acts} refs={v.refs} art="street" />
    <Label k="needs">WHO NEEDS SOMETHING DONE</Label>
    {t.needs.length ? <div className="desk-grid v2-grid">{t.needs.map((n) => <Card key={n.id} p={v.refs[n.who]} top={`${n.label}, ${count(n.days, 'day')} left`} line={n.to === 'you' ? 'It\'s yours' : n.to ? `${cap(n.to)} have it` : 'Nobody has it yet'} rows={[{ k: 'It pays about', v: money(n.pay) }]} acts={n.acts} refs={v.refs} art="envelope" tabs="What to do"><p>{typo(n.text)}.</p></Card>)}</div> : <p className="muted">Nothing that you've heard about. You hear of more when you're known for something.</p>}
    {t.crews.length > 0 && <><Label k="rivalcrews">WHO ELSE DOES IT</Label><div className="desk-grid v2-grid">{t.crews.map((o) => <Card key={o.id} p={v.refs[o.boss]} top={o.label} name={cap(o.name)} line={`${o.hood}. ${cap(o.rank)}.`} acts={o.acts} refs={v.refs} art="street" tabs="What to do" />)}</div></>}
    {t.gone.length > 0 && <><div className="tab-label"><span>WHAT CAME OF THE OTHERS</span></div><Log rows={t.gone} refs={v.refs} /></>}
  </>;
}

function Door({ v }: { v: V }) {
  const r = v.rooms, f = r.friend !== undefined ? v.refs[r.friend] : undefined;
  return <><Label k="door">HOW FAR YOU'VE GOT</Label><ol className="v2-door">{r.rungs.map((x) => <li key={x.label} className={x.on ? 'on' : x.done ? 'done' : ''}><Hover tip={<><h5>{x.label}</h5><div>{typo(x.line)}</div>{x.on && <div className="small">{typo(x.next)}</div>}</>}>{x.label}</Hover></li>)}</ol>
    <p>{typo(r.rungs[r.door].line)} {r.door < 4 && <span className="muted">{typo(r.rungs[r.door].next)}</span>}</p>{f && r.door < 4 && <p className="small"><PersonLink p={f} /> would speak for you.</p>}
    {r.local.some((l) => l.crews.length > 0) && <><Label k="localtable">THE NEIGHBOURHOOD'S OWN TABLE</Label><ul className="v2-pacts">{r.local.filter((l) => l.crews.length).map((l) => <li key={l.hood}><b>{l.hood}</b>: {l.crews.map((c) => cap(c.name)).join(', ')}.</li>)}</ul><p className="small muted">Anybody with a place there has a chair at it. You can call it from one of the questions about that neighbourhood.</p></>}
  </>;
}

function Fold({ label, children }: { label: string; children: React.ReactNode }) { const [open, setOpen] = useState(false); return <><button className="btn small" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? 'Leave it' : label}</button>{open && children}</>; }
function Tales({ v }: { v: V }) {
  const t = v.tales, Row = ({ x }: { x: (typeof t.mine)[number] }) => <li className={x.glad ? '' : 'bad'}><p><Linked text={typo(`${x.t}.`)} />{x.grew && <> <W k="grown">It has grown</W>.</>}{x.false && <> <span className="muted">It isn't true.</span></>}</p><div className="small muted">{x.at.length ? <><Hover tip={x.at.join(', ')}>{x.at.length === 1 ? `Told in ${x.at[0]}` : `Told in ${x.at.length} neighbourhoods`}</Hover>{x.how ? `. ${typo(x.how)}` : ''}</> : 'Nobody knows'}. {x.does.map((d) => <span key={d.a} className={`mark ${d.n > 0 ? 'up' : 'down'}`}>{d.a} {d.n > 0 ? '+' : '−'}</span>)}</div>{x.acts.length > 0 && <Fold label="What to do about it"><Acts list={x.acts} refs={v.refs} art="street" /></Fold>}</li>;
  return <>
    <Label k="says">WHAT EACH OF THEM MAKES OF YOU</Label>
    <ul className="v2-says">{t.says.map((s) => <li key={s.key}><Hover tip={typo(s.tip)}>{s.label}</Hover><span className="mid"><i className={s.n < 0 ? 'neg' : ''} style={s.n < 0 ? { right: '50%', width: `${-s.n / 2}%` } : { left: '50%', width: `${s.n / 2}%` }} /></span><span className="small muted">{s.n > 45 ? 'think the world of you' : s.n > 15 ? 'have heard good things' : s.n > 3 ? 'have heard something good' : s.n < -45 ? 'cross the road' : s.n < -15 ? 'have heard bad things' : s.n < -3 ? 'have heard something bad' : 'haven\'t heard much'}</span></li>)}</ul>
    <Label k="tale">THE STORIES</Label>{t.mine.length ? <ul className="v2-tales">{t.mine.map((x) => <Row key={x.id} x={x} />)}</ul> : <p className="muted">There aren't any yet. Do something.</p>}
    {t.untold.length > 0 && <><Label k="untold">NOBODY KNOWS THAT IT WAS YOU</Label><ul className="v2-tales">{t.untold.map((x) => <Row key={x.id} x={x} />)}</ul></>}
    {t.others.length > 0 && <><div className="tab-label"><span>ABOUT OTHER PEOPLE</span></div><ul className="v2-tales">{t.others.map((x) => <Row key={x.id} x={x} />)}</ul></>}
  </>;
}
function Tables({ v }: { v: NonNullable<ReturnType<typeof usePage<ReturnType<typeof tablesView>>>> }) {
  const r = v.refs, m = v.mine, top = Math.max(1, ...(m?.seats.map((s) => s.weight) ?? [1]));
  return (
    <>
      {v.calls.map((c) => { const max = Math.max(1, ...c.rows.map((x) => x.weight)); return <Card key={c.id} name={c.label} top={`${c.who}, ${c.where}`} line={`${c.by ? `Called by ${c.by}. ` : ''}It sits in ${count(c.days, 'day')}`} flag={c.said ? undefined : 'They want to know what you say'} acts={c.acts} refs={r} art="table" tabs="Have your say"><p className="v2-text">{typo(c.ask)}</p><div className="v2-voices">{c.rows.map((x) => <div key={x.id} className={x.n > 0 ? 'yes' : x.n < 0 ? 'no' : ''}><span>{cap(x.name)}</span><span className="op-bar"><i style={{ width: `${(x.weight / max) * 100}%` }} /></span><Hover tip={<>{typo(String(x.why ?? 'They haven\'t said.'))}. {COMES[x.comes]}</>}>{x.comes === 'empty' ? 'won\'t come' : x.n > 8 ? 'for it' : x.n < -8 ? 'against it' : 'waiting to see'}</Hover></div>)}</div>{c.turnout < 0.42 && <p className="small blood"><W k="turnout">Too few of them would come</W>, as things are. A table with nobody at it decides nothing.</p>}</Card>; })}
      {!v.calls.length && <div className="notice calm">Nobody has called a table. {v.others.length ? `${v.others[0].who} ${v.others.length > 1 ? 'and others are' : 'is'} busy with one of their own.` : ''}</div>}
      <Acts list={v.acts} refs={r} art="table" />
      <div className="columns"><div>{m && <><div className="tab-label"><span><W k="table">{m.label.toUpperCase()}</W></span></div><p className="small ink2">{cap(m.where)}. The longer the bar, the more it counts when they speak.</p>{m.out ? <p className="blood">You've been put outside the door.</p> : m.why && <p className="notice calm"><b>You have no chair.</b> {typo(m.why)}</p>}<div className="v2-voices two">{m.seats.map((s) => <div key={s.id} className={s.mine ? 'yes' : ''}><span>{s.mine ? <b>You</b> : cap(s.name)}</span><span className="op-bar"><i style={{ width: `${(s.weight / top) * 100}%` }} /></span></div>)}</div></>}</div>
        <div><div className="tab-label"><span>WHAT HAS BEEN SETTLED</span></div>{v.rulings.length ? <Log rows={v.rulings} /> : <p className="muted small">Nothing yet.</p>}</div></div>
    </>
  );
}
