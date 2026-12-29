// The bank by the hour. On a Tuesday there are three people and five questions. And one day there's a line, and a window, and a clock.
import { useEffect, useState } from 'react';
import type { BANK } from '../../../sim/v2/lives/bank/bank';
import type { Mood } from '../../../sim/face';
import { Hover, money, typo } from '../../components';
import { W } from '../bits';
import { room } from '../court/sound';
import { Face, Opt, Paras, Top, type Play } from './Now';

type Any = NonNullable<ReturnType<typeof BANK.now>>;
type M = Extract<Any, { kind: 'morning' }>;
type R = Extract<Any, { kind: 'run' }>;

export function Morning({ v, go, home, busy, snd }: Play<M>) {
  const [on, setOn] = useState(v.asks[0]?.n), a = v.asks.find((x) => x.n === on) ?? v.asks[0], p = v.refs[a.id], next = v.asks.find((x) => !x.done && x.n !== a.n), dear = a.sum > v.room;
  const last = a.heard[a.heard.length - 1];
  return <>
    <Top title="Tuesday morning" sub={`${v.bank}, ${v.year}`} snd={snd} />
    <div className="lv-purse"><span><W k="bkroom">You could lend</W> <b>{money(v.room)}</b></span><span className="pips" aria-label={`${v.left} questions left`}>{Array.from({ length: Math.max(5, v.left) }, (_, i) => <i key={i} className={i < v.left ? 'on' : ''} />)}</span></div>
    <div className="lv-three" role="tablist">{v.asks.map((x) => <button key={x.n} role="tab" aria-selected={x.n === a.n} className={`${x.n === a.n ? 'on' : ''}${x.done ? ` is-${x.done.how}` : ''}`} onClick={() => { room.play('ask'); setOn(x.n); }}><Face p={v.refs[x.id]} mood={x.done ? (x.done.how === 'no' ? 'grief' : 'warm') : 'calm'} size={74} /><b>{v.refs[x.id]?.first}</b><small>{money(x.sum)}</small>{x.done && <em>{x.done.how === 'no' ? 'NO' : 'LENT'}</em>}</button>)}</div>
    <div className="bk-scroll" key={a.n}>
      <p className="lv-who"><b>{p?.first} {p?.last}</b>, {a.years}. {money(a.sum)}, for {typo(a.label)}.{a.saver ? ' Has got a book with you.' : ''}{a.before ? ' Borrowed from you before, and paid it back.' : ''}</p>
      <p className="lv-says">{typo(a.says)}</p>
      {a.heard.slice(0, -1).map((h) => <p key={h.topic} className="lv-heard"><small>{typo(v.topics.find((t) => t.key === h.topic)!.label)}</small>{typo(h.t)}</p>)}
      {last && <p key={last.topic} className="lv-heard new" role="status"><small>{typo(v.topics.find((t) => t.key === last.topic)!.label)}</small>{typo(last.t)}</p>}
      {a.done ? <p className="lv-done">{typo(a.done.t)}</p> : <>
        <div className="lv-asks"><span><W k="bktopic">Ask</W></span>{v.topics.filter((t) => !a.asked.includes(t.key)).map((t) => <button key={t.key} disabled={busy || v.left < 1} onClick={() => void go({ do: 'ask', n: a.n, topic: t.key }, 'ask')}><Hover tip={t.tip}>{typo(t.label)}</Hover></button>)}</div>
        <div className="lv-verdict"><Opt l={`Lend it: ${money(a.sum)}`} h={dear ? 'There isn\'t enough left this morning.' : 'You\'d find out what they are over the next two or three years.'} off={busy || dear} act={() => void go({ do: 'lend', n: a.n }, 'win')} />
          <Opt l={<W k="bksecond">"If somebody else will sign as well."</W>} h="Somebody of theirs, who'd have to pay if they didn't." off={busy || dear} act={() => void go({ do: 'sign', n: a.n }, 'page')} />
          <Opt l="Say no" h="They'd go somewhere else, or nowhere." off={busy} act={() => void go({ do: 'no', n: a.n }, 'fall')} /></div></>}
    </div>
    <div className="bk-foot">{v.over ? <button className="ct-go" disabled={busy} onClick={() => void home()}>Lock the drawer</button> : a.done && next ? <button className="ct-go" onClick={() => { room.play('page'); setOn(next.n); }}>See {v.refs[next.id]?.first}</button> : <p className="bd-say">{v.left ? `${v.left === 1 ? 'One question' : `${v.left} questions`} left, between ${v.asks.filter((x) => !x.done).length === 1 ? 'one person' : `the ${v.asks.filter((x) => !x.done).length} of them`}.` : 'You\'ve run out of questions. You\'ll have to say something.'}</p>}</div>
  </>;
}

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
