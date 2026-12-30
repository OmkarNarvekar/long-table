// A night at the courthouse: the cage, what the police wrote down, the three who'll put up money, and so many calls until morning. The sim
// keeps to itself which line is the mistake. This page shows the papers, and in the morning lets them out one at a time.
import { useState } from 'react';
import type { nightView } from '../../../sim/v2/bail/view';
import type { Page } from '../../../sim/v2/named';
import { Hover, money, typo } from '../../components';
import { Tabs } from '../../kit';
import { cap, count, W } from '../bits';
import { room } from '../../stage/room';
import { StAnswer, StAnswers, StCame, StFace, StPips, StSaid, StSeats, StTold, Stage, usePlay, Waiting, type Playing } from '../../stage/Stage';
import './bail.css';

type V = Page<NonNullable<ReturnType<typeof nightView>>>;
type Man = V['men'][number];
type Said = { t: string; good?: boolean; stamp?: string; who?: number };
type Tab = 'sheet' | 'word' | 'bond' | 'friend';
const KNOWS = ['Knows nothing that matters', 'Knows a street and a day', 'Knows your name, and what you do', 'Knows all of it'];
const END = { home: ['Home', 'good'], held: ['Held', undefined], talked: ['Talked', 'bad'] } as const;

/** The wall at the back, the clock on it, and the bench that they've been sitting on since nine. */
const Cage = ({ at }: { at: number }) => { const a = (at * 30 - 90) * (Math.PI / 180); return (
  <svg className="bn-back" viewBox="0 0 900 700" preserveAspectRatio="xMidYMin slice" aria-hidden="true">
    <path className="w" d="M0 0H900V700H0Z" />{Array.from({ length: 12 }, (_, r) => <path key={r} className="t" d={`M0 ${r * 56 + 20}H900${Array.from({ length: 11 }, (_x, i) => `M${i * 90 + (r % 2) * 45} ${r * 56 + 20}V${r * 56 + 76}`).join('')}`} />)}
    <circle className="dial" cx="450" cy="120" r="62" />{Array.from({ length: 12 }, (_, i) => { const b = i * 30 * (Math.PI / 180); return <path key={i} className="tick" d={`M${450 + Math.cos(b) * 50} ${120 + Math.sin(b) * 50}L${450 + Math.cos(b) * 56} ${120 + Math.sin(b) * 56}`} />; })}<path className="hand" d={`M450 120V76M450 120L${450 + Math.cos(a) * 30} ${120 + Math.sin(a) * 30}`} />
    <path className="lamp" d="M130 0V60M94 98L112 60H148L166 98ZM770 0V60M734 98L752 60H788L806 98Z" /><path className="bench" d="M0 470H900V494H0Z" />
  </svg>); };
const Bars = () => <i className="bn-bars" />;

export function NightCourt() {
  const { v, ...s } = usePlay<V>({ page: 'bailnight', act: 'bail', home: { k: 'home' } });
  if (v === undefined) return <Waiting />;
  return v && <Tonight v={v} {...s} />;
}
function Tonight({ v, go, home, busy, wait, touch, quake, send, fresh }: Playing<V>) {
  const [on, setOn] = useState<number>(), [tab, setTab] = useState<Tab>('sheet'), [line, setLine] = useState<string>(), [lend, setLend] = useState<number>(), [said, setSaid] = useState<Said>(), [out, setOut] = useState(99), [slow, setSlow] = useState(false);
  const r = v.refs, man = v.men.find((m) => m.id === on) ?? v.men.find((m) => !m.out) ?? v.men[0], p = r[man.id], still = v.men.filter((m) => !m.out).length;
  const clear = () => { setLine(undefined); setLend(undefined); };
  const act = async (arg: unknown, loud = false) => {
    if (slow || busy) return; setSlow(true);
    try { if (loud) { room.play('heart'); await wait(650); } const x = await go<Said | undefined>(arg, 'ask'); if (!x) return; room.play(x.good ? (loud ? 'gavel' : 'page') : 'slam'); if (!x.good) quake(); setSaid(x); clear(); setOn(man.id); } finally { setSlow(false); }
  };
  const dawn = async (k: 'dawn' | 'lawyer') => {
    if (slow || busy) return; setSlow(true); setOut(0); setSaid(undefined); room.music('');
    try { room.play('shut'); await send({ k }); const x = await fresh(); await wait(900); for (let i = 0; i < (x?.men.length ?? 0); i++) { const m = x!.men[i]; if (m.end?.k === 'talked') { room.play('heart'); await wait(700); room.play('slam'); quake(); } else room.play(m.end?.k === 'home' ? 'page' : 'shut'); setOut(i + 1); await wait(m.end?.k === 'talked' ? 1900 : 1300); } room.play(x?.men.some((m) => m.end?.k === 'talked') ? 'lose' : 'win'); } finally { setOut(99); setSlow(false); }
  };
  const pick = (id: number) => { room.play('ask'); setOn(id); clear(); setSaid(undefined); };
  const strip = <StPips label={<W k="bncalls">Calls until morning</W>} n={v.stage === 'dawn' ? 0 : v.left} of={v.of} />;
  if (v.stage === 'dawn') { const all = out >= v.men.length; return (
    <Stage title={v.title} sub={`${v.hood}, ${v.year}`} strip={strip} end="Morning" view="dawn" onTouch={touch} className="bn"
      set={<><Cage at={7} /><StSeats label="Who was in there" list={v.men.map((m, i) => ({ p: r[m.id], mood: m.mood, gone: i < out && m.end?.k === 'home', stamp: i < out && m.end ? END[m.end.k][0] : undefined, tone: m.end ? END[m.end.k][1] : undefined, mark: i < out && m.end?.k === 'held' ? <Bars /> : undefined }))} /></>}
      foot={all ? { go: { label: 'Go home yourself', on: () => void home() } } : undefined}>
      <StTold>{all ? tally(v) : 'They let them out one at a time.'}</StTold>
      {v.men.slice(0, Math.min(out, v.men.length)).map((m) => <StCame key={m.id} good={m.end?.k === 'held' ? undefined : m.end?.k === 'home'} label={`${r[m.id]?.first} ${r[m.id]?.last}`}>{m.end?.t ?? ''}</StCame>)}
    </Stage>); }
  const none = v.left < 1, away = !!man.out, him = p?.sex === 'f' ? 'her' : 'him', TABS = [{ key: 'sheet' as Tab, label: 'The sheet' }, { key: 'word' as Tab, label: `Talk to ${him}` }, { key: 'bond' as Tab, label: 'Bail' }, ...(v.help.length ? [{ key: 'friend' as Tab, label: 'A friend' }] : [])], at = tab === 'friend' && !v.help.length ? 'sheet' : tab, lender = man.ways.find((x) => x.id === lend), held = busy || slow;
  const night = none ? 'Nobody left to ring.' : undefined;
  return (
    <Stage title={v.title} sub={`${v.hood}, ${v.year}`} strip={strip} end={still ? <><b>{still}</b> still in there</> : 'They’re all out'} view={`${man.id}${at}${lend ?? ''}`} busy={held} onTouch={touch} onEscape={clear} className="bn"
      set={<><Cage at={9 + (1 - v.left / Math.max(1, v.of)) * 9} /><StSeats label="Who’s in there" on={man.id} onPick={pick} list={v.men.map((m) => ({ p: r[m.id], mood: m.mood, note: money(m.sum), stamp: m.out ? 'Out' : undefined, tone: 'good', mark: <i className={`bn-bars${m.out ? ' up' : ''}`} /> }))} /></>}
      foot={at === 'sheet' && line && !away ? { go: { label: '“This isn’t right.”', hint: 'If there’s nothing wrong with it, everybody’s bail goes up.', on: () => void act({ k: 'show', who: man.id, line }, true) }, quiet: { label: 'Put it back', on: () => setLine(undefined) } }
        : { go: { label: 'Wait for the morning', hint: still ? 'Whoever’s still in there will be asked about you.' : 'They’re all out.', sure: still && !none ? `Leave ${count(still, 'person', 'people')} in there?` : undefined, on: () => void dawn('dawn') }, leave: still && !none ? { on: () => void dawn('lawyer'), label: 'Leave it to your lawyer', sure: 'He’ll use your money, and one call fewer. Let him?', tip: 'He does what he can with the calls that are left, and pays with your money. Then it’s morning.' } : undefined }}>
      <header className="bn-man"><div><h3>{p?.first} {p?.last}, {p?.age}</h3><p><W k="bnknows">{KNOWS[man.knows]}</W>{man.nature && <> · <Hover tip={<div>Whoever runs the Ear told you this on the way in. Say the thing that suits it.</div>}>{typo(man.nature)}</Hover></>}</p></div></header>
      {said ? <StCame good={!!said.good} label={said.stamp}>{said.t}</StCame> : <StSaid>{man.word?.t ?? man.says}</StSaid>}
      {away ? <StCame good>{man.out!.how === 'paper' ? 'Dismissed. There was a mistake in the paper, and you found it.' : man.out!.how === 'friend' ? 'The sheet has been mislaid.' : `Out on a bond, against ${man.out!.on ?? 'something'}.`}</StCame> : <>
        <Tabs list={TABS} on={at} set={(k) => { room.play('blip', 260); setTab(k); clear(); setSaid(undefined); }} label="What to try" />
        {at === 'sheet' && <><div className="bn-papers">
          <div className="bn-paper war"><b><W k="bnwarrant">THE WARRANT</W></b><dl>{v.warrant.map((l) => <div key={l.key}><dt>{l.label}</dt><dd>{typo(l.t)}</dd></div>)}</dl></div>
          <div className="bn-paper"><b><W k="bnsheet">WHAT THEY WROTE ABOUT {him.toUpperCase()}</W></b>{man.sheet.map((l) => { const was = man.tried.includes(l.key); return <button key={l.key} type="button" className={`${line === l.key ? 'on' : ''}${was ? ' was' : ''}`} disabled={held || was || none} aria-pressed={line === l.key} onClick={() => { room.play('blip', 340); setLine(line === l.key ? undefined : l.key); setSaid(undefined); }}><span>{l.label}</span><span>{typo(l.t)}</span></button>; })}</div></div>
          {v.first && !line && !said && <p className="small muted">If the two of them don’t agree about a line, show that line to the magistrate.</p>}</>}
        {at === 'word' && (man.word ? <p className="nothing">You’ve said what you had to say to {him}.</p> : <StAnswers>{v.words.map((x) => <StAnswer key={x.key} say={x.label} hint={x.hint} off={night} busy={held} onPick={() => void act({ k: 'word', who: man.id, word: x.key })} />)}</StAnswers>)}
        {at === 'bond' && <div className="tab-label"><span><W k="bnsum">WHAT THE COURT WANTS</W></span><span>{money(man.sum)}</span></div>}
        {at === 'bond' && (lender ? <><div className="bn-lender"><StFace p={r[lender.id]} size="m" /><div><b>{r[lender.id]?.first} {r[lender.id]?.last}</b><span>{cap(lender.kind)}, {money(lender.fee)}</span><button type="button" className="plink" onClick={() => setLend(undefined)}>Ask somebody else</button></div></div>
            <div className="tab-label"><span><W k="bnagainst">WHAT YOU PUT UP</W></span></div>
            <StAnswers label="What you put up">{lender.on.map((x) => <StAnswer key={x.key} say={x.key !== 'name' && x.key !== 'ring' ? `${x.label}: ${x.t}` : x.label} hint={x.hint} off={x.block ?? night} busy={held} onPick={() => void act({ k: 'bond', who: man.id, by: lender.id, on: x.key })} />)}</StAnswers></>
          : <div className="bn-ways"><StAnswers label="Who puts up the money">{man.ways.map((x) => <StAnswer key={x.id} say={<><StFace p={r[x.id]} size="s" /><span>{r[x.id]?.first} {r[x.id]?.last}</span></>} hint={`${cap(x.kind)}. ${x.tip}`} price={{ money: x.fee }} off={x.wont ?? night} busy={held} onPick={() => { room.play('ask'); setLend(x.id); setSaid(undefined); }} />)}</StAnswers></div>)}
        {at === 'friend' && <div className="bn-ways"><StAnswers label="Which friend">{v.help.map((x) => <StAnswer key={x.key} say={<><StFace p={r[x.who]} size="s" /><span>{r[x.who]?.first} {r[x.who]?.last}</span></>} hint={x.how} off={night} busy={held} onPick={() => void act({ k: 'friend', who: man.id, key: x.key })} />)}</StAnswers></div>}
      </>}
      {none && <p>It’s nearly light. There’s nobody left to ring.</p>}
      {v.dirty && <StCame good={false}>The court has asked where the bail money came from, and somebody wrote down what you said.</StCame>}
    </Stage>
  );
}
function tally(v: V) { const n = (k: 'home' | 'held' | 'talked') => v.men.filter((m: Man) => m.end?.k === k).length, h = n('home'), t = n('talked'); return t ? `${t === 1 ? 'Somebody' : count(t, 'person', 'people')} talked. You’ll hear about it.` : h === v.men.length ? 'Everybody’s home, and nobody said a word.' : `${h} home, ${n('held')} held, and nobody said a word.`; }
