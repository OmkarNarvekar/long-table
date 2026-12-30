// The Family in v2: the house with everybody in it, the office, the gangs who pay it, who sees to what, and whoever is above you. For corner
// boys it is one page. Press a face in the house and his card opens under it.
import { useEffect, useRef, useState } from 'react';
import type { aboveView, manView } from '../../sim/v2/clubhouse';
import type { gangsView } from '../../sim/v2/affiliates';
import type { heirsView } from '../../sim/v2/inherit';
import type { officeView } from '../../sim/v2/office';
import type { runsView } from '../../sim/v2/runs';
import type { slipsView } from '../../sim/v2/slips/slips';
import type { Dossier, FamilyView, GripesView, PersonRef } from '../../sim/viewtypes';
import { sim } from '../client';
import { deedOf, Deeds } from '../Deeds';
import { Fold, Hover, Linked, Loading, money, T, typo, useNav } from '../components';
import { useQuery } from '../hooks';
import { fullName, Name, Names, PersonCard, PersonRow } from '../people';
import { Between } from '../screens/Between';
import { Acts, cap, count, Gauge, KV, Log, Nothing, Notice, order, PageHead, Pull, Section, Seg, Strip, Sub, Tabs, usePage, useTab, W } from './bits';
import { ClubHouse, type Club } from './Club';
import { OwnChair } from './High';
import { OutfitName } from './Outfits';
import { NameBox } from './Street';
import './family.css';

type Tab = 'house' | 'up' | 'gangs' | 'runs' | 'above';
type Above = NonNullable<ReturnType<typeof aboveView>>;
type OfficeV = NonNullable<ReturnType<typeof officeView>>;
type GangsV = Exclude<ReturnType<typeof gangsView>, { mine: never[]; court: never[]; patron: null }>;
type ManV = NonNullable<ReturnType<typeof manView>>;

const LAMPS = <>Everybody who is with you is somewhere in the house. A man’s lamp says how he is: full, he’s content; low, he isn’t; out, he isn’t here, and he has left his hat. One who has turned his chair round is up to something. A note on a man means that he wants a word. Yours is the way up that’s lit.</>;

export function V2Family() {
  const [tab, setTab] = useTab<Tab>('family', 'house'), v = usePage<Club>('club'), o = usePage<OfficeV>('office'), a = usePage<Above>('above');
  if (v === undefined || a === undefined) return <Loading what="Climbing the stairs" />;
  if (v === null || a === null) return <Alone />;
  const small = v.tier === 4, owe = o ? o.desks.matters.length + (o.vote && o.vote.back === undefined && o.vote.names.some((n) => n.acts.length) ? 1 : 0) : 0, n = v.callers.length;
  const list = small ? [] : [{ key: 'house' as const, label: 'The house' }, { key: 'up' as const, label: 'The office', n: owe, soon: o?.desks.matters.some((m) => m.days < 5) }, ...(v.tier <= 2 ? [{ key: 'gangs' as const, label: 'The gangs' }] : []), { key: 'runs' as const, label: 'Who runs what' }, { key: 'above' as const, label: 'Above you', n: a.asked ? 1 : 0 }];
  const at = list.some((t) => t.key === tab) ? tab : 'house', line = `${small ? `${v.men === 1 ? 'Only you' : `${cap(NUMBER[v.men] ?? String(v.men))} of you`} on the step in ${v.hood}` : `${v.men} of you, in ${v.hood}`}${n ? `, and ${n === 1 ? 'one wants' : `${NUMBER[n] ?? n} want`} a word` : ''}.`;
  return (
    <div className="fam">
      <PageHead kicker={v.name} line={line} tip={LAMPS} tabs={list.length ? <Tabs label="The Family" on={at} set={setTab} list={list} /> : undefined}>{v.leads && <NameBox name={v.name} alias={v.alias} />}</PageHead>
      {at === 'house' && <House v={v} a={a} />}
      {at === 'up' && <Office v={o} />}
      {at === 'gangs' && <Gangs />}
      {at === 'runs' && <Runs />}
      {at === 'above' && <Over a={a} />}
    </div>
  );
}
const NUMBER = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];

/** Nobody's man: who might take him on. */
function Alone() {
  const f = useQuery<FamilyView>({ q: 'family' });
  return <div className="fam"><PageHead art="table" line="You don’t belong to anybody. That’s cheaper, and colder." />{f && f.business.length > 0 && <Section title="Ask for work"><Money list={f.business} /></Section>}<After /></div>;
}
/** The deeds that the base game answers for a whole outfit. */
function Money({ list }: { list: Parameters<typeof deedOf>[0][] }) {
  const nav = useNav();
  return <Deeds wide list={list.map(deedOf)} run={async (key) => { const [k, target] = key.split(':'), a = list.find((x) => x.key === k && String(x.target) === target), r = await sim.command<string>({ c: 'biz', key: k, target: Number(target) }); nav.refresh(); if (r) nav.letter({ title: a?.label ?? 'Done', text: r, art: 'envelope' }); }} />;
}
/** War and peace, for whoever may say so. */
function Others({ f }: { f?: FamilyView }) {
  const [open, setOpen] = useState<number>(), list = (f?.others ?? []).filter((o) => o.actions.length && o.boss).sort((a, b) => Number(b.atWarWithYou) - Number(a.atWarWithYou) || b.strength - a.strength);
  if (!list.length) return null;
  return <Fold id="fam.others" title="War and peace" aside={`${list.length}`} shut>{list.map((o) => <div key={o.id} className="fam-court">
    <PersonRow p={o.boss!} quiet note={<OutfitName id={o.id}>{cap(o.name)}</OutfitName>} line={`${count(o.members, 'person', 'people')} and ${count(o.venues, 'place')}.${o.atWarWithYou ? ' At war with you.' : ''}`} end={<button type="button" className="btn" aria-expanded={open === o.id} onClick={() => setOpen(open === o.id ? undefined : o.id)}>{o.atWarWithYou ? 'Sit down' : 'Go to war'}</button>} />
    {open === o.id && <Money list={o.actions.map((a) => ({ ...a, hard: a.key === 'declare_war' }))} />}</div>)}</Fold>;
}
function After() {
  const v = usePage<ReturnType<typeof heirsView>>('heirs'), nav = useNav(); if (!v) return null;
  const h = v.who !== undefined ? v.refs[v.who] : undefined;
  return <p className="fam-after">After you, {h ? <Name p={h} quiet /> : 'nobody'}{h && !v.named ? ', or so they’d guess' : ''}. That’s settled at <button type="button" className="plink" onClick={() => nav.go('house', undefined, ['heir'])}>The House</button>.</p>;
}

// ---------------------------------------------------------------- the house

function House({ v, a }: { v: NonNullable<ReturnType<typeof usePage<Club>>>; a: NonNullable<ReturnType<typeof usePage<Above>>> }) {
  const [on, setOn] = useState<number>(), f = useQuery<FamilyView>({ q: 'family' }), o = f?.outfit, small = v.tier === 4, callers = v.callers.filter((c) => c.id !== on);
  return (
    <>
      {!small && <div className="fam-lean"><Pull n={v.lean} left={<W k="lean">The Street</W>} right={<W k="lean">The Office</W>} /></div>}
      <ClubHouse v={v} r={v.refs} on={on} pick={(id) => setOn(on === id ? undefined : id)} />
      {on !== undefined && <Opened key={on} id={on} pick={setOn} shut={() => setOn(undefined)} />}
      {callers.length > 0 && <Section title="Who wants a word" aside={`${callers.length}`}>{callers.map((c) => v.refs[c.id] && <PersonRow key={c.id} p={v.refs[c.id]} line={c.text} end={<button type="button" className="btn" onClick={() => setOn(c.id)}>See to it</button>} />)}</Section>}
      {o && <Section title="The money">
        <Strip items={[{ k: <T k="kickup">Kick-up</T>, v: `${o.kickup}%`, word: 'of every racket and job' }, o.cash !== undefined && { k: 'The stash', v: money(o.cash), word: `and ${money(o.clean ?? 0)} clean` }, { k: 'Places', v: o.venues }, o.kind === 'family' && { k: <T k="made">The books</T>, v: o.booksOpen ? 'Open' : 'Closed', word: o.booksOpen ? 'men can be made' : 'nobody is being made' }, !small && { k: 'Narcotics', v: o.narcotics ? 'Allowed' : 'Forbidden' }]} />
        {o.goal && <p className="fam-line">This season: {typo(o.goal)}.</p>}
        {f.business.length > 0 && <Money list={f.business} />}
        {o.oath && <p className="fam-line">{o.oath.ready ? 'Everything that the oath asks of you is there.' : `The oath still asks ${count(o.oath.checks.filter((k) => !k.ok).length, 'thing')} of you.`}{o.oath.voucher && <> <Name p={o.oath.voucher} quiet /> {o.oath.checks.find((k) => k.key === 'sponsor')?.ok ? 'speaks' : 'would have to speak'} for you.</>} {<Linked text="The Threads has the list." />}</p>}
      </Section>}
      {o && <Sides list={o.factions} past={o.past} />}
      {o && o.ops.length > 0 && <Section title="Under way" aside={`${o.ops.length}`}><div className="fam-ops">{o.ops.map((x) => <Gauge key={x.id} label={`${x.text}${x.mine ? ' (yours)' : ''}`} n={x.progress} />)}</div></Section>}
      {small && <><Section title={<W k="patron">Above you</W>}><Patron a={a} /></Section><Others f={f} /><Fold id="fam.runs" title="Who runs what" shut><Runs bare /></Fold></>}
      <After />
    </>
  );
}

/** Whoever was pressed: what he is, what he wants, what can be done about it, and his men. His name leads to his file. */
function Opened({ id, pick, shut }: { id: number; pick: (id: number) => void; shut: () => void }) {
  const m = usePage<ManV>('clubman', { who: id }), d = useQuery<Dossier>({ q: 'dossier', id }), box = useRef<HTMLDivElement>(null), ready = !!m;
  useEffect(() => { if (ready) box.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, [ready]);
  if (m === undefined) return <div ref={box} className="fam-card" />; if (!m) return null;
  const r = m.refs, p = r[m.who]; if (!p) return null;
  const list = (xs: { id: number; line?: string; deep?: number }[]) => <div className="fam-men">{xs.map((x) => r[x.id] && <div key={x.id} className={x.deep ? 'deep' : ''}><PersonRow p={r[x.id]} line={x.line} onPick={() => pick(x.id)} /></div>)}</div>;
  return (
    <div ref={box} className="fam-card desk" role="region" aria-label={fullName(p)}>
      <button type="button" className="plink fam-shut" onClick={shut}>Put it away</button>
      <PersonCard lead p={p} top={m.role} line={m.you ? undefined : m.mood?.why} flag={d?.between?.want || m.gripes.some((g) => g.line === m.wants) ? undefined : m.wants} soon={m.soon} rows={m.rows}
        deeds={m.acts.length > 0 ? <Acts list={m.acts} refs={r} art="table" /> : undefined} open>
        {m.behind && <Gauge label={<W k="behind">Behind you</W>} n={m.behind.n} word={m.behind.word} />}{m.behind?.wants && <p className="quirk">{typo(m.behind.wants)}</p>}
        {m.pal && <Friend pal={m.pal} p={p} />}
      </PersonCard>
      {m.gripes.length > 0 && <Gripes list={m.gripes} who={m.who} house={!!m.house} />}
      {!m.crew && m.left.length > 0 && <><Sub aside={count(m.left.length, 'man', 'men')}>Who sat round it</Sub>{list(m.left)}</>}
      {m.crew && <><Sub aside={`${count(m.crew.men, 'man', 'men')}, ${count(m.crew.venues, 'place')}`}>{m.crew.name ? cap(m.crew.name) : m.you ? 'Your crew' : `${p.sex === 'f' ? 'Her' : 'His'} crew`}</Sub>
        <KV rows={[m.crew.tight && { k: <Hover tip={<><h5>How tight they are</h5><div>{typo(m.crew.tight.note)}</div><div>Work done together, fair splits and a lawyer for a man inside bring a crew closer. Losses, small ends and insults nobody answers pull it apart. It is worth four points either way on a job they do together.</div></>}>Together they’re</Hover>, v: m.crew.tight.word === 'a crew' ? 'steady' : m.crew.tight.word }, !!m.crew.known && { k: 'Known for', v: m.crew.known }, m.crew.aim && { k: 'This season', v: `${m.crew.aim.line}. ${cap(m.crew.aim.so)}, until ${m.crew.aim.until}.` }, m.crew.open && { k: 'Room for', v: `${count(m.crew.open.n, 'more', 'more')}. ${m.crew.open.names.length || m.crew.open.you ? `Names up: ${[...(m.crew.open.you ? ['you'] : []), ...m.crew.open.names].join(', ')}.` : 'Nobody has asked yet.'}` }]} />
        {m.crew.rename && <CrewName name={m.crew.name} />}
        {list(m.crew.list.map((x) => ({ id: x.id, deep: x.deep, line: [x.note, x.called && cap(x.called)].filter(Boolean).join(', ') || undefined })))}</>}
      {m.withHim && m.withHim.length > 0 && <><Sub>{m.few?.name ? cap(m.few.name) : m.you ? 'With you' : 'With him'}</Sub>{list(m.withHim.map((x) => ({ id: x })))}</>}
      {m.few?.rename && <CrewName name={m.few.name} />}
      {m.gangs.length > 0 && <p className="fam-line">{m.you ? 'You look' : `${p.first} looks`} after {m.gangs.map((g, i) => <span key={g.gang}>{i ? ', ' : ''}<OutfitName id={g.gang}>{g.name}</OutfitName></span>)}.</p>}
      {m.you ? <Own m={m} r={r} /> : p.alive && d?.between && <div className="fam-between"><Between d={d} /></div>}
    </div>
  );
}
const GOOD = { nerve: 'keeping his head', cunning: 'seeing round corners', presence: 'talking', acumen: 'numbers', discretion: 'saying nothing' } as const;
const Friend = ({ pal, p }: { pal: NonNullable<ManV['pal']>; p: PersonRef }) => <>
  <KV rows={[{ k: 'Good at', v: GOOD[pal.good].replace('his', p.sex === 'f' ? 'her' : 'his') }, { k: 'Wants', v: pal.want ? `${cap(pal.want)}${pal.eased ? '. You’ve seen to it' : ''}` : 'You don’t know yet' }, !!pal.fear && { k: 'Afraid of', v: cap(pal.fear) }, !!pal.secret && { k: 'Secret', v: pal.secret }]} />
  <Gauge label={<W k="heeds">Listens to you</W>} n={pal.heeds} />{pal.slip && <Notice>{pal.slip}</Notice>}</>;
/** What the player has of his own: his men, the ones who run with him, and the ones who would. */
function Own({ m, r }: { m: ManV; r: Record<number, PersonRef> }) {
  const who = (xs: number[] = []) => <Names list={xs.map((x) => r[x])} />, yes = m.hire?.filter((h) => h.yes) ?? [], maybe = m.hire?.filter((h) => !h.yes) ?? [];
  if (!m.own && !m.guys?.length && !m.hire?.length) return null;
  return <><Sub aside={m.own ? `${m.own.men.length} of ${m.own.max}` : undefined} tip="They come first when you call, and go with you if you are given a crew. Leave one alone too long and somebody else will have him.">Your own men</Sub>
    <KV rows={[m.own && { k: 'Before anybody’s', v: m.own.men.length ? who(m.own.men) : 'Nobody yet' }, !!m.guys?.length && { k: <Hover tip="They come when you call, and the capo needn’t say so.">Run with you</Hover>, v: who(m.guys) }, yes.length > 0 && { k: <Hover tip="Ask from the top of his file. Whoever has him now will have to be squared.">Would come today</Hover>, v: who(yes.map((h) => h.id)) }, maybe.length > 0 && { k: 'After a good evening', v: who(maybe.map((h) => h.id)) }]} /></>;
}
function CrewName({ name }: { name?: string }) {
  const nav = useNav(), [open, setOpen] = useState(false), [val, setVal] = useState(''), [said, setSaid] = useState('');
  const save = async (n: string) => { setSaid(await sim.command<string>({ c: 'crew_name', name: n })); setOpen(false); nav.refresh(); };
  if (!open) return <p className="fam-line"><button type="button" className="plink" onClick={() => { setVal(name ? cap(name) : ''); setSaid(''); setOpen(true); }}>{name ? 'Change what they’re called' : 'Give them a name'}</button>{said && <span role="status"> {typo(said)}</span>}</p>;
  return <form className="fam-name" onSubmit={(e) => { e.preventDefault(); if (val.trim()) void save(val); }}><input value={val} maxLength={28} autoFocus aria-label="What your men are called" onChange={(e) => setVal(e.target.value)} /><button type="submit" className="btn primary" disabled={!val.trim()}>That’s it</button>{name && <button type="button" className="btn" onClick={() => void save('')}>No name</button>}<button type="button" className="plink" onClick={() => setOpen(false)}>Leave it</button></form>;
}

/** What each complaint is made of, for the underlined words. */
const WHAT: Record<GripesView['rows'][number]['key'], string> = {
  cut: 'It grows when he brings in more than the others and the house takes a big share of it. Above about 30% it starts to tell, sooner in a greedy man, and more if somebody else pays less.',
  outgrown: 'It grows past about six men or three places, more in a proud man or a big family. Fewer men, a bigger job or a bigger say all bring it down.',
  war: 'It grows with every man and place that his crew loses in a war. If he hates the other side himself he minds much less. It fades two years after the peace.',
  drugs: 'From 1950. A greedy capo resents a ban while other outfits get rich, and an old one resents the trade. Nobody can please both, but one crew can be left alone to deal.',
  inside: 'It grows when he has men in prison and there is no money for their wives and lawyers.',
};
function Gripes({ list, who, house }: { list: ManV['gripes']; who: number; house: boolean }) {
  const nav = useNav(), [said, setSaid] = useState<string>();
  return <><Sub tip="Each of these can be put right. Left alone, they add to his reasons for walking out. A man who is loyal feels all of it less.">{house ? 'What you have against the house' : 'What he wants put right'}</Sub>{said && <Notice tone="calm">{said}</Notice>}
    {list.map((g) => <div key={g.key} className="fam-gripe"><Gauge label={g.title} tip={WHAT[g.key]} n={g.n} word={g.word} tone={g.word === 'bitter' ? 'blood' : undefined} /><p className="fam-line">{typo(g.line)}</p>
      <Deeds wide list={g.fixes.map((f) => ({ key: f.key, label: f.label, hint: f.hint, off: f.bar, hours: 1 }))} run={async (fix) => { setSaid(await sim.command<string>({ c: 'gripe', who, key: g.key, fix })); nav.refresh(); }} /></div>)}</>;
}

const HEARD: Record<number, string> = { 0: 'You heard this the way the street hears things.', 1: 'A made man is told how many they are, and knows the ones in his own crew.', 2: 'You sit high enough to be told who is with them, and what the leader is really after.' };
/** The people who have started talking to each other. */
function Sides({ list, past }: { list: NonNullable<FamilyView['outfit']>['factions']; past: NonNullable<FamilyView['outfit']>['past'] }) {
  if (!list.length && !past.length) return null;
  return <>
    {list.length > 0 && <Section title="Sides" tip="Men who want the same thing, and have noticed it. They talk, then they ask the boss, then they stop asking." aside={`${list.length}`}><div className="v2-grid">{list.map((x) => <PersonCard key={x.id} p={x.leader} name={x.leader ? undefined : cap(x.label)} top={x.leader ? cap(x.label) : `Since ${x.since}`} line={x.why} flag={x.demand ? `They asked the boss to ${x.demand}.` : undefined} soon={x.ultimatum}
      rows={[{ k: <Hover tip={HEARD[x.detail]}>How many</Hover>, v: x.members !== undefined ? count(x.members, 'man', 'men') : x.size }, x.known.length > 0 && { k: 'With him', v: <Names list={x.known} max={4} /> }, !!x.behind && { k: 'Behind it', v: x.behind }, { k: 'So far', v: x.stage }, x.yours && { k: 'You', v: 'You’re one of them', tone: 'brass' }]}>{x.news[0] && <p className="quirk">{x.news[0].date}. {typo(x.news[0].text)}</p>}</PersonCard>)}</div></Section>}
    {past.length > 0 && <Fold id="fam.past" title="Sides that are over" aside={`${past.length}`} shut>{past.map((p, i) => <div key={i} className="ledger-row"><span className="yr">{p.ended}</span><span>{typo(p.label)}, since {p.since}. {typo(p.outcome)}</span></div>)}</Fold>}
  </>;
}

// ---------------------------------------------------------------- the office

function Slips() {
  const v = usePage<NonNullable<ReturnType<typeof slipsView>>>('slips'); if (!v || (!v.list.length && !v.used.length)) return null;
  return <Section title={<W k="slips">Who owes the book</W>} aside={count(v.n, 'favour')}>
    {v.list.map((x) => v.refs[x.who] && <PersonRow key={x.id} p={v.refs[x.who]} note={`since ${x.y}`} line={`${x.label}. ${x.why}. Good for ${x.can.join(', ').toLowerCase()}.`} />)}
    <Log rows={v.used.map((u) => ({ t: `${u.y}. ${u.t}` }))} /></Section>;
}
function Office({ v }: { v: ReturnType<typeof usePage<OfficeV>> }) {
  if (v === undefined) return <Loading what="Finding the right door" />;
  if (!v) return <Nothing>There’s no Office yet. There is a man with a good memory.</Nothing>;
  const r = v.refs, d = v.desks, sat = (id: number) => d.list.filter((x) => x.who === id);
  const card = (id: number, top?: string) => { const ds = sat(id), up = v.up.find((x) => x.id === id), pencil = v.pencil?.id === id, acts = [...(pencil ? v.acts : []), ...ds.flatMap((x) => x.acts), ...(up?.acts ?? [])];
    return <PersonCard key={id} p={r[id]} top={<>{top ?? (pencil ? <W k="pencil">The Pencil</W> : null)}{(top || pencil) && ds.length > 0 && ', and '}{ds.map((x) => <Hover key={x.key} tip={<><h5>{x.label}</h5><div>{typo(x.has)}</div><div>{typo(x.line)}</div>{x.era && <div className="muted">{typo(x.era)}</div>}</>}>{x.label}</Hover>)}{!top && !pencil && !ds.length && 'No desk yet'}</>}
      line={pencil ? v.pencil!.how === 'vote' ? 'The men chose him' : 'He was put there, and the men know it' : undefined}
      rows={[...ds.flatMap((x) => [{ k: 'Every day', v: <><Hover tip={typo(x.daily.hint)}>{x.daily.label}</Hover>{x.how && <span className="muted">, {x.how.toLowerCase()}</span>}</> }, x.run !== undefined && { k: 'Big play', v: `Under way. ${count(x.run, 'month')} to go`, tone: 'law' as const }, x.run === undefined && x.done && { k: 'Big play', v: 'Done' }]), up?.against && { k: 'Used to be', v: `With ${up.from}, who still minds` }]}
      deeds={acts.length ? <Acts list={acts} refs={r} art="envelope" /> : undefined} press={pencil ? 'About the office' : ds.length ? 'Use the desk' : 'Where he sits'} />; };
  const people = [...new Set([v.pencil?.id, ...d.list.map((x) => x.who), ...v.up.map((x) => x.id)])].filter((id): id is number => id !== undefined && id !== v.cons && !!r[id]), empty = d.list.filter((x) => x.who === undefined);
  return (
    <>
      {d.idea && r[d.idea.who] && <Section title="An idea"><PersonCard p={r[d.idea.who]} quirk={d.idea.text} deeds={<Acts list={d.idea.acts} refs={r} art="table" />} open /></Section>}
      {d.matters.length > 0 && <Section title={<W k="desk">On the desks</W>} id="matters"><div className="v2-grid">{d.matters.map((m) => <PersonCard key={m.id} p={m.who !== undefined ? r[m.who] : undefined} name={m.title} top={m.desk} flag={`${count(m.days, 'day')} left`} soon={m.days < 6} deeds={<Acts list={m.acts} refs={r} art="envelope" />} open><p className="fam-line">{typo(m.text)}</p></PersonCard>)}</div></Section>}
      {v.vote && <Section title={<W k="pencil">Choosing a Pencil</W>} id="vote" aside={`${count(v.vote.days, 'day')} left`}><Acts list={v.vote.acts} art="table" />
        <div className="v2-grid">{v.vote.names.map((n) => <PersonCard key={n.id} p={r[n.id]} top={`${count(n.votes, 'vote')}${v.vote!.back === n.id ? ', and yours' : ''}`} line={n.bag ? <W k="bagman">One of the consigliere’s own</W> : n.up ? 'From upstairs' : 'From a crew'} deeds={n.acts.length ? <Acts list={n.acts} refs={r} art="table" /> : undefined} press="Lean on it" rows={n.men.map((m) => ({ k: r[m.id] ? <Name p={r[m.id]} quiet /> : m.name, v: `${m.n > 12 ? 'For him' : m.n < -12 ? 'Against him' : 'Could go either way'}: ${m.why}`, tone: m.n < -12 ? 'blood' as const : undefined }))} />)}</div></Section>}
      <Section title={<W k="upstairs">Who’s up there</W>} aside={v.room ? `${v.up.length} of ${v.room}` : undefined}>
        <div className="fam-grade">{v.grade !== undefined ? <Gauge label={<Hover tip="The consigliere’s head, the Pencil’s, and the people at the desks.">How good it is</Hover>} n={v.grade} word={v.gain > 0 ? `Adds ${v.gain}% to every place` : v.gain < 0 ? `Costs ${-v.gain}% of every place` : undefined} /> : <p className="fam-line">{typo(v.gradeWord)}</p>}<KV rows={[{ k: <W k="bookf">The book of favours</W>, v: count(v.book, 'favour') }]} /></div>
        <div className="v2-grid">{v.cons !== undefined ? card(v.cons, 'The consigliere') : <PersonCard top="The consigliere" dim />}{!v.pencil && <PersonCard top={<W k="pencil">The Pencil</W>} dim deeds={v.acts.length ? <Acts list={v.acts} refs={r} art="table" /> : undefined} press="About the office" />}{people.map((id) => card(id))}
          {empty.map((x) => <PersonCard key={x.key} dim top={<Hover tip={<><h5>{x.label}</h5><div>{typo(x.has)}</div></>}>{x.label}</Hover>} name="Nobody at it" />)}</div>
        {d.clash.length > 0 && <Notice tone="calm">{d.clash.join(' ')}</Notice>}
      </Section>
      {(v.bag.length > 0 || v.button.length > 0) && <Section title="Their own few"><KV rows={[v.bag.length > 0 && { k: <W k="bagman">Bag Men</W>, v: <Names list={v.bag.map((id) => r[id])} /> }, v.button.length > 0 && { k: <W k="button">Button Men</W>, v: <Names list={v.button.map((id) => r[id])} /> }]} /></Section>}
      <Slips />
      {(v.schemes.length > 0 || v.arrange.length > 0) && <Section title="Arrangements" tip="The consigliere spends favours to change how a whole neighbourhood does business, for a season.">{v.schemes.length > 0 && <KV rows={v.schemes.map((s) => ({ k: s.hood, v: `${s.label}. ${s.gain > 0 ? '+' : ''}${s.gain}%, for ${count(Math.max(1, Math.round(s.days / 30)), 'more month', 'more months')}` }))} />}<Acts wide list={v.arrange} refs={r} art="envelope" /></Section>}
    </>
  );
}

// ---------------------------------------------------------------- the gangs

const Close = ({ n, word }: { n: number; word: string }) => <Gauge label={<W k="leash">How close</W>} n={n} word={cap(word)} tone={n < 28 ? 'blood' : undefined} />;
function Gangs() {
  const v = usePage<GangsV>('gangs'), [open, setOpen] = useState<number>();
  if (!v) return <Loading what="Asking who pays whom" />;
  const r = v.refs, mine = v.mine.filter((g) => g.yours), other = v.mine.filter((g) => !g.yours);
  return (
    <>
      <Section title="With you" aside={mine.length ? `${mine.length}` : undefined}>
        {v.policy && <p className="fam-line"><W k="policy">The rule on paying two families</W>: <Hover tip={typo(v.policy.hint)}>{v.policy.label.toLowerCase()}</Hover>.</p>}<Acts list={v.set} art="table" />
        {mine.length ? <div className="v2-grid">{mine.map((g) => <PersonCard key={g.id} p={r[g.boss ?? -1]} top={cap(g.tier)} name={<OutfitName id={g.gang}>{cap(g.name)}</OutfitName>} line={`${count(g.men, 'person', 'people')} and ${count(g.places, 'place')}, ${g.hood}`} rows={[{ k: 'Pays', v: `${g.cut}% of what it makes` }, { k: 'Terms', v: <><Hover tip={typo(g.depth.hint)}>{g.depth.label}</Hover>, for {g.since < 1 ? 'less than a year' : count(g.since, 'year')}</> }, g.who !== undefined && r[g.who] && { k: 'Goes to', v: <Name p={r[g.who]} quiet /> }]} deeds={g.acts.length ? <Acts list={g.acts} refs={r} art="table" /> : undefined} press="Deal with them"><Close n={g.leash} word={g.word} /></PersonCard>)}</div> : <Nothing>No gang comes to you.</Nothing>}
      </Section>
      {other.length > 0 && <Section title="With the family" aside={`${other.length}`}>{other.map((g) => r[g.boss ?? -1] && <PersonRow key={g.id} p={r[g.boss!]} quiet note={<OutfitName id={g.gang}>{cap(g.name)}</OutfitName>} line={`${count(g.men, 'person', 'people')}, ${g.hood}. ${cap(g.word)}.`} end={g.who !== undefined && r[g.who] ? <>Goes to <Name p={r[g.who]} quiet /></> : undefined} />)}</Section>}
      {v.court && v.court.length > 0 && <Section title={<W k="patron">Could be yours</W>} aside={`${v.court.length}`}>{v.court.map((g) => r[g.boss ?? -1] && <div key={g.gang} className="fam-court"><PersonRow p={r[g.boss!]} quiet note={<OutfitName id={g.gang}>{cap(g.name)}</OutfitName>} line={`${count(g.men, 'person', 'people')}, ${g.hood}. ${g.with ? `They pay ${g.with}` : 'They pay nobody'}.`} end={<button type="button" className="btn" aria-expanded={open === g.gang} onClick={() => setOpen(open === g.gang ? undefined : g.gang)}>Win them over</button>} />{open === g.gang && <Acts wide list={g.acts} refs={r} art="table" />}</div>)}</Section>}
    </>
  );
}

// ---------------------------------------------------------------- who runs what

const MODES = [{ k: 'ask', l: 'Ask me' }, { k: 'after', l: 'Tell me after' }, { k: 'handle', l: 'Handle it' }] as const;
type Mode = (typeof MODES)[number]['k'];
function Runs({ bare }: { bare?: boolean }) {
  const nav = useNav(), v = usePage<ReturnType<typeof runsView>>('runs');
  if (!v) return <Loading what="Asking who does what" />;
  const open = v.rows.filter((d) => !d.off), shut = v.rows.filter((d) => d.off), same = open.every((d) => d.mode === open[0].mode) ? open[0]?.mode as Mode : undefined;
  const all = (mode: Mode) => { void (async () => { for (const d of open) await order(nav, 'run', { key: d.key, mode }); })(); };
  const body = <div className="fam-runs">
    <div className="every"><b><W k="runsit">Everything</W></b><span /><Seg<Mode> label="Everything" on={same} set={all} list={[...MODES]} /></div>
    {open.map((d) => <div key={d.key}><b><Hover tip={typo(d.line)}>{d.label}</Hover></b><span>{d.who !== undefined && v.refs[d.who] ? <Name p={v.refs[d.who]} quiet /> : bare ? 'Nobody else yet' : cap(d.else)}</span><Seg<Mode> label={d.label} on={d.mode as Mode} set={(mode) => void order(nav, 'run', { key: d.key, mode })} list={[...MODES]} /></div>)}
    {shut.length > 0 && <Nothing>{`${shut.map((d, i) => (i ? d.label.replace(/^The /, 'the ') : d.label)).join(shut.length === 2 ? ' and ' : ', ')} ${shut.length === 1 ? 'is' : 'are'} for ${v.leads ? 'a bigger table' : 'the boss to say'}.`}</Nothing>}
  </div>;
  return bare ? body : <>{body}{v.log.length > 0 && <Section title="Done in your name"><Log rows={v.log} /></Section>}</>;
}

// ---------------------------------------------------------------- above you

function Patron({ a }: { a: NonNullable<ReturnType<typeof usePage<Above>>> }) {
  const q = a.patron, p = q ? a.refs[q.who ?? -1] : undefined;
  if (!q) return <Nothing>You pay nobody, and nobody pays you. If it rains, you get wet.</Nothing>;
  return <PersonCard p={p} top={<>You pay <OutfitName id={q.id}>{q.to}</OutfitName></>} rows={[{ k: 'Terms', v: <><Hover tip={typo(q.depth.hint)}>{q.depth.label}</Hover>, for {q.cut}% of what you make</> }]} flag={q.two ? 'You’re paying two families.' : undefined} soon deeds={<Acts list={q.acts} refs={a.refs} art="table" />} press="Between you"><Close n={q.leash} word={q.word} /></PersonCard>;
}
function Over({ a }: { a: NonNullable<ReturnType<typeof usePage<Above>>> }) {
  const f = useQuery<FamilyView>({ q: 'family' }), c = f?.commission, r = a.refs, k = a.own?.cap, listed = a.steps.some((s) => s.id === k?.boss), own = a.own && k && listed ? { ...a.own, cap: { ...k, boss: undefined } } : a.own;
  const times = (n: number) => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`), done = !k || !(k.kept || k.broke) ? undefined : [k.kept ? `You’ve done what he asked ${times(k.kept)}` : '', k.broke ? `${k.kept ? 'and' : 'You’ve'} let him down ${times(k.broke)}` : ''].filter(Boolean).join(', ') + '.';
  return (
    <>
      {a.steps.length > 0 && <Section title={<W k="above">Who you answer to</W>} aside={a.steps.length > 1 ? `${a.steps.length} steps` : undefined}><div className="fam-steps">{a.steps.map((s) => r[s.id] && <PersonRow key={s.id} p={r[s.id]} note={<Hover tip={typo(s.note)}>{s.as}</Hover>} line={s.id === k?.boss ? done : undefined}><Gauge label={s.stand} n={s.n} tone={s.n < 35 ? 'blood' : undefined} /></PersonRow>)}</div>
        {a.aim && <KV rows={[{ k: 'Asked of your crew', v: `${a.aim.line}. ${cap(a.aim.so)}, until ${a.aim.until}.` }]} />}</Section>}
      {own && <OwnChair v={{ own, refs: r }} id="own" />}
      {(a.patron || a.rank === 'boss' && !c) && <Section title={<W k="patron">Who you pay</W>}><Patron a={a} /></Section>}
      {c && <Section title={<T k="commission">The Commission</T>} aside={`since ${c.formed}`}>
        <KV rows={[{ k: 'Seats', v: c.seats.map((s, i) => <span key={s.id}>{i ? ', ' : ''}<OutfitName id={s.id}>{s.name}</OutfitName>{s.chair ? ' (the chair)' : ''}</span>) }, { k: 'Its books', v: c.booksOpen ? 'Open: a family may make men, if it likes' : 'Closed: no family may make men' }, { k: 'Narcotics', v: c.narcotics === 'banned' ? 'Forbidden to the families' : 'Tolerated' }]} />
        {c.votes.length > 0 && <Fold id="fam.votes" title="How they voted" aside={`${c.votes.length}`} shut>{c.votes.map((x, i) => <div key={i} className="ledger-row"><span className="yr">{x.year}</span><span>{typo(cap(x.motion))}: {x.ayes} for, {x.nays} against.</span><span className="sz">{x.passed ? 'carried' : 'failed'}</span></div>)}</Fold>}
      </Section>}
      <Others f={f} />
    </>
  );
}
