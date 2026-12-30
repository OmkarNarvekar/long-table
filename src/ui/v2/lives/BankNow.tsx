// The bank by the hour. On a Tuesday there are three people and five questions. And one day there's a line, and a window, and a clock.
import { useEffect, useState } from 'react';
import type { BANK } from '../../../sim/v2/lives/bank/bank';
import type { Mood } from '../../../sim/face';
import { Hover, money, typo } from '../../components';
import { W } from '../bits';
import { Stage, StAnswer, StAnswers, StCame, StCard, StPips, StSaid, StSeats } from '../stage/Stage';
import { room } from '../court/sound';
import { Face, Opt, Paras, Top, type Play } from './Now';

type Any = NonNullable<ReturnType<typeof BANK.now>>;
type M = Extract<Any, { kind: 'morning' }>;
type R = Extract<Any, { kind: 'run' }>;

export function Morning({ v, go, home, busy }: Play<M>) {
  const [on, setOn] = useState(v.asks[0]?.n), a = v.asks.find((x) => x.n === on) ?? v.asks[0], p = v.refs[a.id], next = v.asks.find((x) => !x.done && x.n !== a.n), dear = a.sum > v.room;
  const label = (k: string) => v.topics.find((t) => t.key === k)!.label, left = v.topics.filter((t) => !a.asked.includes(t.key));
  const see = (n: number) => { room.play('ask'); setOn(n); };
  return (
    <Stage title="Tuesday morning" sub={`${v.bank}, ${v.year}`} view={a.n} busy={busy}
      strip={<StPips label={<W k="bktopic">Questions</W>} n={v.left} of={5} />} end={<><W k="bkroom">You could lend</W> <b>{money(v.room)}</b></>}
      set={<><Office /><StSeats label="Who has come in" on={a.id} onPick={(id) => see(v.asks.find((x) => x.id === id)!.n)} list={v.asks.map((x) => ({ p: v.refs[x.id], mood: x.done ? (x.done.how === 'no' ? 'grief' : 'warm') : 'calm', note: money(x.sum), stamp: x.done && (x.done.how === 'no' ? 'No' : 'Lent'), tone: x.done?.how === 'no' ? 'bad' : 'good' }))} /></>}
      table={<StCard>For {typo(a.label)}</StCard>}
      foot={v.over ? { go: { label: 'Lock the drawer', on: () => void home() } } : a.done && next ? { go: { label: `See ${v.refs[next.id]?.first}`, on: () => see(next.n) } } : undefined}>
      <StSaid who={`${p?.first} ${p?.last}, ${a.years}${a.saver ? '. Has a book with you' : ''}${a.before ? '. Borrowed before, and paid it back' : ''}`}>{a.says}</StSaid>
      {a.heard.map((h) => <StCame key={h.topic} label={label(h.topic)}>{h.t}</StCame>)}
      {a.done ? <StCame good={a.done.how !== 'no'}>{a.done.t}</StCame> : <>
        {left.length > 0 && v.left > 0 && <StAnswers label="Ask" cols={2} keys={false}>{left.map((t) => <StAnswer key={t.key} say={t.label} tip={t.tip} busy={busy} onPick={() => void go({ do: 'ask', n: a.n, topic: t.key }, 'ask')} />)}</StAnswers>}
        <StAnswers>
          <StAnswer say={`Lend it: ${money(a.sum)}`} hint="You’d find out what they are over the next two or three years." off={dear && 'There isn’t enough left this morning.'} busy={busy} onPick={() => void go({ do: 'lend', n: a.n }, 'win')} />
          <StAnswer say={<W k="bksecond">“If somebody else will sign as well.”</W>} hint="Somebody of theirs, who’d have to pay if they didn’t." off={dear && 'There isn’t enough left this morning.'} busy={busy} onPick={() => void go({ do: 'sign', n: a.n }, 'page')} />
          <StAnswer say="Say no" hint="They’d go somewhere else, or nowhere." busy={busy} onPick={() => void go({ do: 'no', n: a.n }, 'fall')} />
        </StAnswers></>}
    </Stage>
  );
}
/** The back office, where people sit down to ask: panelling, the clock, and the name on the glass the wrong way round. */
const Office = () => (
  <svg className="stg-wall" viewBox="0 0 900 640" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect className="a" width="900" height="640" /><path className="b" d="M0 400H900V640H0Z" /><path className="l" d="M0 400H900M0 412H900M90 412V640M270 412V640M450 412V640M630 412V640M810 412V640" />
    <rect className="glass" x="250" y="60" width="400" height="230" /><path className="l" d="M250 60H650V290H250ZM450 60V290" /><g transform="translate(900 0) scale(-1 1)"><text x="450" y="190" textAnchor="middle">SAVINGS</text></g>
    <circle className="face" cx="770" cy="130" r="44" /><path className="hand" d="M770 130V98M770 130L748 118" />
  </svg>
);

const MOOD = (n: number): Mood => (n > 62 ? 'warm' : n > 45 ? 'calm' : n > 28 ? 'wary' : 'afraid');
const CALM = (n: number) => (n > 66 ? 'Some of them are going home' : n > 50 ? 'They\'re talking about other things' : n > 34 ? 'They\'re watching your hands' : n > 18 ? 'Somebody has started to push' : 'They\'re leaning on the glass');
export function Run({ v, go, home, busy, pace, snd }: Play<R>) {
  const [tab, setTab] = useState<'window' | 'once'>('window'), [word, setWord] = useState<string>(), h = v.at, p = h && v.refs[h.id], pct = (v.left / v.long) * 100;
  useEffect(() => { if (v.end) { room.music(''); const good = v.end.k === 'open'; room.play(good ? 'win' : 'lose'); if (good) room.play('crowd'); setWord(good ? 'Three o\'clock' : 'Closed'); const t = setTimeout(() => setWord(undefined), 1700); return () => clearTimeout(t); } }, [!!v.end]);
  const serve = async (k: string) => { const r = await go<{ how?: string }>({ do: k }, k === 'small' ? 'shut' : 'page'); if (r?.how === 'yes') room.play('win'); if (r?.how === 'no') { room.play('fall'); pace.current.quake(); } };
  if (word) return <div className={`ct-full dark bk-cut`}><div><div className={`ct-words bk-words${v.end?.k === 'open' ? '' : ' bad'}`} role="status"><span>{word}</span></div></div></div>;
  if (v.end) return <><Top title={v.end.k === 'open' ? 'You were still open' : 'The card is turned round'} sub={`${v.bank}, ${v.year}`} snd={snd} /><div className="bk-scroll bk-after"><Paras t={v.end.t} /><ul className="bk-gains">{v.end.marks.map((m) => <li key={m}>{typo(m)}.</li>)}</ul><button className="ct-go" disabled={busy} onClick={() => void home()}>{v.end.k === 'open' ? 'Sweep up the cigarette ends' : 'Take your coat'}</button></div></>;
  return <>
    <Top title={`It's ${v.clock}`} sub={`${v.bank}. You shut at three`} snd={snd} />
    <div className="lv-day" aria-label={`${Math.round(v.left / 60 * 10) / 10} hours until three`}><i style={{ width: `${100 - pct}%` }} /></div>
    <div className="lv-run"><div><small>In the drawer</small><b className={v.cash < v.owed * 0.08 ? 'low' : ''}>{money(v.cash)}</b></div><div><small>They could ask for</small><b>{money(v.owed)}</b></div><div className="wide"><small><W k="bkcalm">The line</W>: {CALM(v.calm)}</small><span className={`bd-bar${v.calm < 34 ? ' low' : ''}`}><i style={{ width: `${v.calm}%` }} /></span></div></div>
    <ol className="lv-line" aria-label={`${v.line.length + v.behind} people in the line`}>{v.line.map((x, i) => <li key={x.id} className={i === 0 ? 'on' : ''}><Face p={v.refs[x.id]} mood={MOOD(v.calm - i * 2)} size={i === 0 ? 62 : 46} /><small>{money(x.sum)}</small>{x.loud > 4 && <em title="People listen to them">!</em>}</li>)}{v.behind > 0 && <li className="more">and {v.behind} more</li>}</ol>
    <div className="bk-scroll">
      <p className="lv-says" role="status">{typo(v.said ?? v.cause)}</p>
      <div className="lv-tabs"><button aria-pressed={tab === 'window'} onClick={() => setTab('window')}>At the window</button><button aria-pressed={tab === 'once'} onClick={() => setTab('once')}><W k="bkonce">What else you could do</W></button></div>
      {tab === 'window' ? h && p && <>
        <p className="lv-who"><b>{p.first} {p.last}</b> wants {money(h.sum)}. {typo(h.why)}{h.loud > 4 && <> <W k="bkloud">People listen to {p.sex === 'f' ? 'her' : 'him'}.</W></>}</p>
        <Opt l={`Pay ${money(h.sum)}, at once`} h="Eight minutes. Everybody sees how easy it was." off={busy || h.short} act={() => void serve('pay')} />
        <Opt l="Pay it in small change" h="Twenty minutes, and everybody knows why." off={busy || h.short} act={() => void serve('small')} />
        <Opt l="Tell them that it's safe" h={`Ten minutes, and it costs nothing. ${p.first} ${h.talk}.`} off={busy} act={() => void serve('talk')} />
        <Opt l="Ask them to take half" h={`Ten minutes. ${p.first} ${h.half}.`} off={busy} act={() => void serve('half')} /></>
      : <>{v.tricks.map((t) => <Opt key={t.key} l={<Hover tip={t.tip}>{typo(t.label)}</Hover>} h={typo(t.block ?? t.hint)} off={busy || !!t.block} act={() => { setTab('window'); void go({ do: 'trick', key: t.key }, 'ask'); }} />)}<Opt l="Turn the card round, and shut" h="They'd get about half of it, one day. You'd keep a little of your name." off={busy} act={() => void go({ do: 'shut' }, 'slam')} /></>}
      {v.vans.length > 0 && <p className="small">{v.vans.map((x) => `${money(x.sum)} is coming at about ${x.at}`).join('. ')}.</p>}
    </div>
  </>;
}
