// The Talk: what the city is arguing about, the tables that have been called, what has been promised over it, the trades that a crew can
// live by, what is said about you, and what nine councillors have made into law.
import { useState, type ReactNode } from 'react';
import type { firmView } from '../../sim/v2/firm/firm';
import type { Act } from '../../sim/v2/kit';
import type { townView, Way } from '../../sim/v2/town/page';
import type { tablesView } from '../../sim/v2/tables';
import { Fold, Hover, Linked, Loading, money, typo } from '../components';
import { fullName, Name, Names, PersonCard, PersonRow } from '../people';
import { Acts, cap, count, Gauge, Log, Nothing, Notice, PageHead, Price, Pull, Section, Tabs, useDo, usePage, useTab, W, type Refs } from './bits';
import { TableTop, Worth, type AtTable } from './Table';
import './town.css';

type V = NonNullable<ReturnType<typeof usePage<ReturnType<typeof townView>>>>;
type T = NonNullable<ReturnType<typeof usePage<ReturnType<typeof tablesView>>>>;
type Q = V['questions'][number];
type Tab = 'questions' | 'tables' | 'promises' | 'trades' | 'remarks' | 'council';
const COMES = { self: 'He\'d come himself.', under: 'He\'d send his underboss.', nephew: 'He\'d send a nephew.', empty: 'There\'d be an empty chair.' };
const hers = (p: { sex?: string } | undefined, m: string, f: string) => (p?.sex === 'f' ? f : m);
const left = (n: number) => (n ? `${count(n, 'day')} left` : 'Today');
/** "The Forte family" is "Forte" under a face. */
const short = (s: string) => cap(s.replace(/^the /i, '').replace(/ family$/, ''));
const named = (l: Act[], ...keys: string[]) => l.filter((a) => keys.includes(a.key.split(':')[0]));

export function V2Town() {
  const [tab, setTab] = useTab<Tab>('town', 'questions'), v = usePage<ReturnType<typeof townView>>('town'), t = usePage<ReturnType<typeof tablesView>>('tables');
  if (!v || !t) return <Loading what="Listening at the barber's" />;
  const due = v.questions.filter((q) => q.said && q.days < 14), asked = t.calls.filter((c) => !c.said && c.acts.length), owed = v.promises.given.filter((p) => p.k !== 'voice' && p.days !== undefined && p.days < 14), soon = (l: { days?: number }[]) => l.some((x) => (x.days ?? 99) < 5);
  return (
    <div className="v2-town">
      <PageHead art="street" line={v.questions.length ? `The city can't make up its mind about ${v.questions.length === 1 ? 'something' : `${v.questions.length} things`}.` : 'Nobody is arguing about anything. It won\'t last.'} tip={<>Every question has a day on it, and something changes hands when it comes. Everybody at a table has a voice, and you can go and see him about it.</>} tabs={
        <Tabs label="The Talk" on={tab} set={setTab} list={[{ key: 'questions', label: 'Questions', n: due.length, soon: soon(due) }, { key: 'tables', label: 'Tables', n: asked.length, soon: soon(asked) }, { key: 'promises', label: 'Promises', n: owed.length, soon: soon(owed) }, { key: 'trades', label: 'Trades' }, { key: 'remarks', label: 'Remarks' }, { key: 'council', label: 'The council' }]} />} />
      {tab === 'questions' && <Questions v={v} />}{tab === 'tables' && <Tables v={t} t={v} />}{tab === 'promises' && <Promises v={v} />}{tab === 'trades' && <Trades v={v} />}{tab === 'remarks' && <Remarks v={v} />}{tab === 'council' && <Council v={v} />}
    </div>
  );
}

// ---------------------------------------------------------------- the questions

function Questions({ v }: { v: V }) {
  const [open, setOpen] = useState<number | undefined>(v.questions[0]?.id);
  return <>
    <Section title={<W k="question">Open questions</W>} aside={v.elsewhere > 0 ? <Hover tip={<div>In neighbourhoods that you don’t know well enough to have heard about.</div>}>{v.elsewhere} more elsewhere</Hover> : undefined}>
      {v.questions.length ? v.questions.map((q) => <Ask key={q.id} q={q} v={v} open={open === q.id} set={() => setOpen(open === q.id ? undefined : q.id)} />) : <Nothing>Nothing that you've heard of. Give it a month.</Nothing>}
    </Section>
    {v.done.length > 0 && <Section title="Settled"><Log rows={v.done} refs={v.refs} /></Section>}
  </>;
}
const worth = (w: number) => Math.max(1, Math.round(w / 4));
const sure = (n: number) => (Math.abs(n) > 75 ? 'Sure of it' : Math.abs(n) > 35 ? 'Leaning' : 'Could be moved');
function Ask({ q, v, open, set }: { q: Q; v: V; open: boolean; set: () => void }) {
  const { busy, run, answer } = useDo(), [on, setOn] = useState<number>();
  const first = q.sides.find((x) => x.ways.some((a) => !a.block && a.key.startsWith('qu.see'))) ?? q.sides.find((x) => x.ways.length) ?? q.sides[0], s = q.sides.find((x) => x.who === on) ?? first, p = s && v.refs[s.who];
  const people: AtTable[] = [...q.sides.map((x) => ({ id: x.who, p: v.refs[x.who], n: x.two ? 0 : x.n, worth: worth(x.w), mark: x.two ? '2' : undefined })), ...(q.said ? [{ id: v.you.id, p: v.refs[v.you.id], n: q.said * 100, worth: worth(q.weight), you: true }] : [])];
  const act = (k: string) => named(q.acts, k)[0], word = `${q.lead.word}${q.lead.way ? `: ${q.lead.way > 0 ? q.yes : q.no}` : ''}`, rest = named(q.acts, 'qu.ask', 'rm.local', 'rm.sit').filter((a) => !(a.key.startsWith('qu.ask') && a.block?.startsWith('You know as much')));
  return (
    <article className="tw-q">
      <button type="button" className="tw-head" aria-expanded={open} onClick={set}>
        <h3>{typo(q.title)}</h3><span className={`r${q.days < 5 ? ' soon' : ''}`}>{left(q.days)}</span>
        <span>{q.hood ?? 'The whole city'}</span><span className={`r${q.said ? ' you' : ''}`}>{q.said ? <>You’re for “{typo(q.said === 1 ? q.yes : q.no)}”</> : typo(word)}</span>
      </button>
      {open && <div className="tw-in">
        <p><Linked text={typo(q.ask)} /> <Hover tip={<div>{typo(q.tip)}</div>}>What hangs on it</Hover>.</p>
        <TableTop label={q.title} ends={[{ say: q.yes, mine: q.said === 1, act: act('qu.yes') }, { say: q.no, mine: q.said === -1, act: act('qu.no') }]} people={people} on={s?.who} pick={setOn} busy={busy} take={(a) => void run(a.key, undefined, a.label, 'street', a)}>
          <b><W k="going">{typo(q.lead.word)}</W></b><span>{q.lead.way ? typo(q.lead.way > 0 ? q.yes : q.no) : left(q.days)}</span>
          {q.unseen > 0 && <span><W k="unseen">{q.unseen === 1 ? 'Somebody you haven\'t found' : `${q.unseen} you haven’t found`}</W></span>}
        </TableTop>
        {answer && <p className="tw-note" role="status"><Linked text={typo(answer.text)} /></p>}
        {s && p && <PersonCard className="tw-one" p={p} top={cap(s.as)} quirk={s.why} open end={<Hover tip={<W k="counts">{sure(s.n)}</W>}><Worth n={worth(s.w)} sure={Math.abs(s.n) >= 60} /></Hover>}
          line={<span className="tw-facts"><span><W k="counts">{sure(s.n)}</W></span>{s.got && <span><W k="hisword">{hers(p, 'Has given his word', 'Has given her word')}</W></span>}{s.two && <b className="blood"><W k="twice">To both sides</W></b>}{s.owes && <span>Owes you one</span>}{s.promised && <span>You’ve promised {hers(p, 'him', 'her')} something</span>}</span>}
          deeds={s.ways.length ? <Ways key={s.who} list={s.ways} art="street" /> : !q.said ? <Nothing>{`${hers(p, 'He', 'She')} would want to know where you stand first.`}</Nothing> : undefined} />}
        {q.jobs.length > 0 && <p className="tw-note"><Linked text={typo(`There's a job on The Work that would move it: ${q.jobs.map((j) => `“${j}”`).join(', ')}.`)} /></p>}
        <Acts list={rest} refs={v.refs} art="street" wide />
        {q.log.length > 0 && <Fold id={`town.q${q.id}`} title="So far" shut><Log rows={q.log} refs={v.refs} /></Fold>}
      </div>}
    </article>
  );
}

/** What can be done about one person, each with the chance and the price for him. One with a choice in it opens. */
function Ways({ list, art }: { list: Way[]; art: string }) {
  const { busy, run, answer } = useDo(), [open, setOpen] = useState<string>(), [asked, setAsked] = useState<string>();
  const n = new Map<string, number>(); for (const a of list) if (a.block) n.set(a.block, (n.get(a.block) ?? 0) + 1);
  const once = [...n].find(([, k]) => k >= 3)?.[0], shown = once ? list.filter((a) => a.block !== once) : list;
  const go = (a: Way, arg?: string) => { setOpen(undefined); setAsked(undefined); void run(a.key, arg ?? a.arg, a.label, art, a); };
  return <>
    {once && <Nothing>{once}</Nothing>}
    {shown.length > 0 && <div className="choices pe-deeds" onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setAsked(undefined); }}>{shown.map((a) => { const on = open === a.key, twice = asked === a.key, said = answer?.key === a.key ? answer.text : undefined; return (
      <div key={a.key} className={`choice${on ? ' on' : ''}`}>
        <button type="button" className={`act${a.hard ? ' hard' : ''}${twice ? ' sure' : ''}`} disabled={busy || a.block !== undefined} aria-expanded={a.subs ? on : undefined} onClick={() => (a.subs ? setOpen(on ? undefined : a.key) : a.hard && !twice ? setAsked(a.key) : go(a))}>
          <span className="l">{twice ? `${typo(a.label)}? There’s no going back.` : a.tip ? <Hover tip={<><h5>{typo(a.label)}</h5><div>{typo(a.tip)}</div></>}>{typo(a.label)}</Hover> : typo(a.label)}</span>
          <span className={`h${said ? ' said' : ''}`} role={said ? 'status' : undefined}>{typo(said ?? a.block ?? a.hint)}</span>
          {!a.block && <Price hours={a.hours} money={a.price} odds={a.odds} />}
        </button>
        {on && a.subs && <div className="pick">{a.subs.map((x) => <button type="button" key={x.key} className="btn" disabled={busy} onClick={() => go(a, x.key)}><span>{typo(x.label)}{x.hint && <i>{typo(x.hint)}</i>}</span></button>)}</div>}
      </div>); })}</div>}
  </>;
}

// ---------------------------------------------------------------- the tables that have been called

function Tables({ v, t }: { v: T; t: V }) {
  const r = v.refs, m = v.mine, top = Math.max(1, ...(m?.seats.map((s) => s.weight) ?? [1])), own = m?.seats.find((s) => s.mine), local = t.rooms.local.filter((l) => l.crews.length);
  const boss = own && r[own.boss], leads = own?.boss === t.you.id;
  return <>
    <Section title={<W k="table">Called</W>}>
      {v.calls.map((c) => <Called key={c.id} c={c} v={v} you={t.you.id} />)}
      {!v.calls.length && <Nothing>{v.others.length ? `Nothing of yours. ${cap(v.others[0].who)} ${v.others.length > 1 ? 'and others are' : 'is'} busy with one of their own.` : 'Nobody has called a table.'}</Nothing>}
      <Acts list={v.acts} refs={r} art="table" />
    </Section>
    <div className="tw-two">
      {m && <Section title={cap(m.label)} aside={count(m.seats.length, 'chair')} tip={`${cap(m.where)}. The more squares, the more it counts when they speak.`}>
        {m.out ? <Notice>You've been put outside the door.</Notice> : m.why && <Notice tone="calm">{m.why}</Notice>}
        {m.seats.map((s) => r[s.boss] ? <PersonRow key={s.id} p={r[s.boss]} quiet note={s.mine ? leads ? 'you' : 'speaks for you' : undefined} line={cap(s.name)} end={<Worth n={Math.round((s.weight / top) * 8)} sure />} tone={s.mine ? 'brass' : undefined} /> : null)}
        {boss && !leads && !m.why && <Nothing>{`${boss.first} does the talking there. You'd hear about it afterwards.`}</Nothing>}
      </Section>}
      <div>
        {v.rulings.length > 0 && <Section title="Settled"><Log rows={v.rulings} /></Section>}
        {local.length > 0 && <Section title={<W k="localtable">Neighbourhoods</W>} tip="Anybody with a place there has a chair. You call it from one of the questions about that neighbourhood.">{local.map((l) => <p key={l.hood} className="tw-line"><b><Linked text={l.hood} /></b>: {l.crews.map((c) => c.name).join(', ')}.</p>)}</Section>}
      </div>
    </div>
  </>;
}
function Called({ c, v, you }: { c: T['calls'][number]; v: T; you: number }) {
  const { busy, run, answer } = useDo(), [on, setOn] = useState<number>(), r = v.refs, seats = v.mine?.seats ?? [], bossOf = (id: number) => { const s = seats.find((x) => x.id === id); return s && r[s.boss]; };
  const max = Math.max(1, ...c.rows.map((x) => x.weight), v.mine?.weight ?? 0), size = (w: number) => Math.max(1, Math.round((w / max) * 8)), act = (k: string) => named(c.acts, k)[0], yes = act('tb.yes'), no = act('tb.no'), visit = act('tb.visit');
  const said = c.said === 'yes' ? 1 : c.said === 'no' ? -1 : 0, x = c.rows.find((q) => q.id === on) ?? c.rows[0], p = x && bossOf(x.id), can = !!said && !!visit && !!x && (visit.subs?.some((s) => s.key === String(x.id)) ?? false), own = seats.find((s) => s.mine);
  const people: AtTable[] = [...c.rows.map((q) => ({ id: q.id, p: bossOf(q.id), name: short(q.name), n: q.n > 8 ? Math.max(12, q.n) : q.n < -8 ? Math.min(-12, q.n) : 0, worth: size(q.weight), mark: q.comes === 'empty' ? '×' : undefined })), ...(said && own ? [{ id: -1, p: r[own.boss], n: said * 100, worth: size(v.mine!.weight), you: own.boss === you, still: true }] : [])];
  return (
    <article className="tw-q"><div className="tw-in">
      <div className="tw-head"><h3>{typo(c.label)}</h3><span className={`r${c.days < 5 ? ' soon' : ''}`}>{c.days ? `It sits in ${count(c.days, 'day')}` : 'It sits today'}</span><span>{typo(`${cap(c.who)}, ${c.where}`)}</span>{c.by && <span className="r">Called by {c.by}</span>}</div>
      <p><Linked text={typo(c.ask)} /></p>
      <TableTop label={c.label} ends={[{ say: yes?.label ?? 'For it', mine: said === 1, act: yes }, { say: no?.label ?? 'Against it', mine: said === -1, act: no }]} people={people} on={x?.id} pick={setOn} busy={busy} take={(a) => void run(a.key, undefined, a.label, 'table', a)}>
        <b>{said || !c.acts.length ? cap(c.who) : 'They want to know what you say'}</b>
        {c.turnout < 0.42 && <span><W k="turnout">Too few of them would come</W></span>}
      </TableTop>
      {answer && <p className="tw-note" role="status">{typo(answer.text)}</p>}
      {x && <PersonCard className="tw-one" p={p} top={p ? cap(x.name) : undefined} name={p ? undefined : cap(x.name)} line={COMES[x.comes]} quirk={`${cap(String(x.why ?? 'They haven\'t said'))}.`} open
        deeds={can ? <Ways key={x.id} art="table" list={[{ ...visit!, label: `Go and see ${p ? hers(p, 'him', 'her') : 'them'} about it`, subs: undefined, arg: String(x.id) }]} /> : !said && c.acts.length ? <Nothing>{`${hers(p, 'He', 'She')} would want to know what you say first.`}</Nothing> : undefined} />}
    </div></article>
  );
}

// ---------------------------------------------------------------- promises

function Promises({ v }: { v: V }) {
  const x = v.promises;
  return <>
    <Section title={<W k="promise">Your word</W>} aside={x.kept + x.broken ? `${x.kept} kept, ${x.broken} broken` : undefined}>
      {x.given.length ? <div className="v2-grid desk-grid">{x.given.map((p) => { const q = v.refs[p.who]; return <PersonCard key={p.id} p={q} open top={p.days === undefined ? `Whenever ${hers(q, 'he', 'she')} asks` : p.days > 14 ? left(p.days) : undefined} flag={p.days !== undefined && p.days <= 14 ? left(p.days) : undefined} soon={(p.days ?? 99) < 5} deeds={p.acts.length ? <Acts list={p.acts} refs={v.refs} art="envelope" /> : undefined} quirk={<>You promised {p.k === 'money' ? `${hers(q, 'him', 'her')} ` : ''}<Hover tip={<div>{typo(p.tip)}</div>}>{typo(p.what)}</Hover>.</>} />; })}</div> : <Nothing>You haven't promised anybody anything. You can sleep.</Nothing>}
    </Section>
    {x.owed.length > 0 && <Section title={<W k="owed">Owed to you</W>}><div className="v2-grid desk-grid">{x.owed.map((p) => <PersonCard key={p.id} p={v.refs[p.who]} open quirk={`Owes you one, ${p.what}.`} deeds={p.acts.length ? <Acts list={p.acts} refs={v.refs} art="envelope" /> : undefined} />)}</div></Section>}
    {x.past.length > 0 && <Section title="Before now">{x.past.map((p) => v.refs[p.who] && <PersonRow key={p.id} p={v.refs[p.who]} face={false} quiet line={`${cap(p.what)}.`} end={p.over === 'broken' ? 'Broken' : 'Kept'} tone={p.over === 'broken' ? 'blood' : undefined} />)}</Section>}
  </>;
}

// ---------------------------------------------------------------- trades

function Trades({ v }: { v: V }) {
  const t = v.trades, has = t.mine.filter((k) => k.n > 0), none = t.mine.filter((k) => !k.n);
  return <>
    <Section title={<W k="trade">Known for</W>}>
      {has.length > 0 && <div className="tw-trades tw-two">{has.map((k) => <Gauge key={k.k} label={k.label} tip={k.tip} n={k.n} word={cap(k.rank)} />)}</div>}
      <p className="tw-line">{has.length ? 'Nobody would come to you for ' : 'Nobody comes to you for anything. It could be '}{none.map((k, i) => <span key={k.k}>{i ? i === none.length - 1 ? ' or ' : ', ' : ''}<Hover tip={<><h5>{k.label}</h5><div>{typo(k.tip)}</div></>}>{k.label.charAt(0).toLowerCase() + k.label.slice(1)}</Hover></span>)}.</p>
      <Acts list={t.acts} refs={v.refs} art="street" wide />
    </Section>
    <Section title={<W k="needs">Wanted</W>}>
      {t.needs.length ? <div className="v2-grid desk-grid">{t.needs.map((n) => <PersonCard key={n.id} p={v.refs[n.who]} top={n.label} line={n.to === 'you' ? 'It’s yours' : n.to ? `${cap(n.to)} have it` : 'Nobody has it yet'} quirk={`${n.text}.`} rows={[{ k: 'Pays about', v: money(n.pay) }, { k: 'Before', v: left(n.days), tone: n.days < 5 ? 'blood' : undefined }]} open deeds={n.acts.length ? <Acts list={n.acts} refs={v.refs} art="envelope" /> : undefined} />)}</div> : <Nothing>Nothing that you've heard about. You hear more once you're known for something.</Nothing>}
    </Section>
    {t.crews.length > 0 && <Section title={<W k="rivalcrews">Who else does it</W>}><div className="v2-grid desk-grid">{t.crews.map((o) => <PersonCard key={o.id} p={v.refs[o.boss]} top={cap(o.name)} line={`${o.label}, ${o.hood}. ${cap(o.rank)}.`} deeds={o.acts.length ? <Acts list={o.acts} refs={v.refs} art="street" /> : undefined} />)}</div></Section>}
    {t.gone.length > 0 && <Section title="Before now"><Log rows={t.gone} refs={v.refs} /></Section>}
  </>;
}

// ---------------------------------------------------------------- what they say

const SAID: [number, string][] = [[45, 'Think the world of you'], [15, 'Have heard good things'], [3, 'Have heard something good'], [-3, 'Haven\'t heard much'], [-15, 'Have heard something bad'], [-45, 'Have heard bad things'], [-999, 'Cross the road']];
type Tale = V['tales']['mine'][number];
function Remarks({ v }: { v: V }) {
  const t = v.tales, list = (title: ReactNode, l: Tale[]) => l.length > 0 && <Section title={title}>{l.map((x) => <Remark key={x.id} x={x} v={v} />)}</Section>;
  return <>
    <Section title={<W k="says">Who thinks what</W>}><div className="tw-says">{t.says.map((s) => <Pull key={s.key} n={50 + s.n / 2} left={<Hover tip={<div>{typo(s.tip)}</div>}>{s.label}</Hover>} right={SAID.find(([k]) => s.n > k)![1]} />)}</div></Section>
    {list(<W k="tale">Stories</W>, t.mine) || <Section title={<W k="tale">Stories</W>}><Nothing>There aren't any yet. Do something.</Nothing></Section>}
    {list(<W k="untold">Untold</W>, t.untold)}{list('Other people', t.others)}
  </>;
}
function Remark({ x, v }: { x: Tale; v: V }) {
  const [open, setOpen] = useState(false), up = x.does.filter((d) => d.n > 0), down = x.does.filter((d) => d.n < 0), names = (l: typeof up) => l.map((d) => d.a.toLowerCase()).join(', ');
  return (
    <article className="tw-tale">
      <p><Linked text={typo(`${x.t}.`)} />{x.grew && <> <W k="grown">It has grown</W>.</>}{x.false && <span className="muted"> It isn’t true.</span>}</p>
      <span>{x.at.length ? <Hover tip={<div>{x.at.join(', ')}.{x.how ? ` ${typo(x.how)}.` : ''}</div>}>{x.at.length === 1 ? `Told in ${x.at[0]}` : `Told in ${x.at.length} neighbourhoods`}</Hover> : 'Nobody knows'}{up.length > 0 && <>. Goes down well with {names(up)}</>}{down.length > 0 && <>. <span className="blood">Badly with {names(down)}</span></>}.</span>
      {x.acts.length > 0 && <button type="button" className="plink" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? 'Leave it' : 'What to do about it'}</button>}
      {open && <Acts list={x.acts} refs={v.refs} art="street" />}
    </article>
  );
}

// ---------------------------------------------------------------- the council, and the people in office

function Council({ v }: { v: V }) {
  const f = usePage<ReturnType<typeof firmView>>('firm');
  if (!f) return <Loading what="Finding the right corridor" />;
  return <>
    <Section title={<W k="frlaws">The law</W>} aside={f.laws.length ? `${f.laws.length} changed` : undefined}>
      {f.laws.length ? f.laws.map((l) => <article key={l.key} className="tw-law"><h4>{typo(l.label)}{l.soft ? ', or half of it' : ''}</h4><span>Since {l.year}</span><p>{typo(l.does)}{l.by && f.refs[l.by.id] && <> It was the idea of <Name p={f.refs[l.by.id]} quiet />.</>}</p></article>) : <Nothing>Nobody has changed anything yet.</Nothing>}
      <Acts list={f.acts} refs={f.refs} art="table" wide />
    </Section>
    {f.promises.length > 0 && <Section title={<W k="frpromise">Promised for a vote</W>}>{f.promises.map((p, i) => f.refs[p.id] && <PersonRow key={i} p={f.refs[p.id]} quiet line={p.label} />)}</Section>}
    <InOffice v={v} refs={v.refs} />
    {f.log.length > 0 && <Section title="Lately"><Log rows={f.log} refs={f.refs} /></Section>}
  </>;
}
function InOffice({ v, refs }: { v: V; refs: Refs }) {
  if (!v.offices.length) return null;
  return (
    <Fold id="town.office" title={<W k="inoffice">In office</W>} aside={`${v.offices.length}`} shut>
      <div className="v2-grid desk-grid">{v.offices.map((o) => { const p = refs[o.who], fall = o.falls.map((x) => refs[x.who]).filter(Boolean); return (
        <PersonCard key={o.id} p={p} top={o.title} line={o.did ? `${o.did}.` : o.local ? 'On your streets' : undefined} quirk={o.want?.line} deeds={o.acts.length ? <Acts list={o.acts} refs={refs} art="street" /> : undefined} rows={[
          o.want && { k: <W k="officewant">{hers(p, 'He wants', 'She wants')}</W>, v: cap(o.want.label.replace(/^Wants /, '')) }, o.friend ? { k: 'Friendly with', v: cap(o.friend) } : null, o.foe ? { k: 'Going after', v: cap(o.foe) } : null, o.paid.length > 0 && { k: 'Paid by', v: o.paid.map(cap).join(', ') },
          o.dirt && { k: 'In your drawer', v: `Something about ${p ? fullName(p) : 'him'}` }, fall.length > 0 && { k: <W k="dominoes">{hers(p, 'If he falls', 'If she falls')}</W>, v: <><Names list={fall} /> may go too</> }]} />); })}</div>
    </Fold>
  );
}
