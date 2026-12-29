// Nine doors in one evening, and then nine people standing up.
import { useEffect, useState } from 'react';
import type { voteView } from '../../../sim/v2/firm/vote';
import { money, typo } from '../../components';
import { W } from '../bits';
import { room } from '../court/sound';
import { Face, Opt, Paras, Top, type Play } from '../lives/Now';
import './firm.css';

type V = NonNullable<ReturnType<typeof voteView>>;
export function Vote({ v, go, home, busy, pace, snd }: Play<V>) {
  const [on, setOn] = useState<number>(), [arg, setArg] = useState(false), x = v.nine.find((n) => n.id === on), p = x && v.refs[x.id], yes = v.votes.filter((q) => q.aye).length, no = v.votes.length - yes, mine = v.side === 'aye' ? yes : no;
  useEffect(() => { if (v.phase === 'roll') room.music('press'); if (v.end) { room.music(''); room.play(v.end.won ? 'win' : 'lose'); } }, [v.phase]);
  const act = async (a: Record<string, unknown>, noise = 'ask') => { setArg(false); const r = await go<{ ok?: boolean }>(a, noise); if (r?.ok === false && a.do !== 'next') { room.play('fall'); pace.current.quake(); } return r; };
  const next = async () => { const r = await act({ do: 'next' }, 'gavel'); if (r) { room.play(r.ok ? 'ask' : 'fall'); if (!r.ok) pace.current.quake(); } };
  if (v.end) return <><Top title={v.end.won ? 'It went your way' : 'It didn\u2019t'} sub={`${v.label}, ${v.year}`} snd={snd} /><div className="bk-scroll bk-after"><div className="vt-tally"><b>{yes}</b><span>yes</span><b>{no}</b><span>no</span></div><ol className="vt-row">{v.votes.map((q) => <li key={q.id} className={q.aye ? 'aye' : 'no'}><Face p={v.refs[q.id]} size={34} /></li>)}</ol><Paras t={v.end.t} /><ul className="bk-gains pr-marks">{v.end.marks.map((m) => <li key={m.t} className={m.good ? '' : 'bad'}>{typo(m.t)}.</li>)}</ul><button className="ct-go" disabled={busy} onClick={() => void home()}>Put your hat on</button></div></>;
  if (v.phase === 'roll') { const n = v.refs[v.now!], last = v.votes[v.votes.length - 1]; return <>
    <Top title="Thursday" sub={v.down ? `Taking down: ${v.label.toLowerCase()}` : v.label} snd={snd} />
    <div className="vt-hall">
      <div className="vt-tally big"><b>{yes}</b><span>yes</span><b>{no}</b><span>no</span></div>
      <ol className="vt-row">{v.order.map((id, i) => { const q = v.votes[i]; return <li key={id} className={q ? (q.aye ? 'aye' : 'no') : i === v.votes.length ? 'now' : ''}><Face p={v.refs[id]} size={34} /></li>; })}</ol>
      {last && <p key={v.votes.length} className={`vt-said ${last.aye ? 'aye' : 'no'}`} role="status">{typo(`"${last.aye ? 'Yes' : 'No'},"`)} said {v.refs[last.id]?.last}.</p>}
      {n && <div className="vt-stand" key={n.id}><Face p={n} mood={v.eye === n.id ? 'afraid' : 'wary'} size={132} /><p>{v.last ? typo(v.last.t) : <><b>{n.first} {n.last}</b> is getting up.</>}</p></div>}
    </div>
    <div className="bk-foot"><button className="ct-go" disabled={busy} onClick={() => void next()}>{mine === 4 ? 'You need this one' : `Listen to ${n?.last}`}</button><button className="bd-auto" disabled={busy || v.eye !== undefined} onClick={() => void act({ do: 'eye' }, 'page')}>{v.eye !== undefined ? 'You\u2019ve done that' : <>Catch {n?.sex === 'f' ? 'her' : 'his'} eye. You can do it once.</>}</button></div>
  </>; }
  return <>
    <Top title={`${['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine'][v.left]} ${v.left === 1 ? 'hour' : 'hours'} left`} sub={`${v.side === 'no' ? 'Stopping' : v.down ? 'Taking down' : ''} ${v.side === 'no' || v.down ? v.label.toLowerCase() : v.label}`.trim()} snd={snd} />
    <div className="lv-purse"><span><W k="vtfive">You need five of them</W></span><span className="pips" aria-label={`${v.left} hours left`}>{Array.from({ length: Math.max(8, v.left) }, (_, i) => <i key={i} className={i < v.left ? 'on' : ''} />)}</span></div>
    <div className="vt-nine">{v.nine.map((n) => <button key={n.id} aria-pressed={on === n.id} aria-label={`${v.refs[n.id]?.first} ${v.refs[n.id]?.last}. ${n.word ?? 'You don\u2019t know'}`} className={`${n.word ? (n.word.startsWith('With') ? 'aye' : n.word.startsWith('Could') ? 'maybe' : 'no') : ''}${v.news?.id === n.id ? ' news' : ''}`} onClick={() => { room.play('ask'); setArg(false); setOn(on === n.id ? undefined : n.id); }}><Face p={v.refs[n.id]} size={46} /><b>{v.refs[n.id]?.last}</b></button>)}</div>
    <div className="bk-scroll" key={on ?? 0}>
      {v.news && <p className="vt-news" role="status">{typo(v.news.t)}</p>}
      {!x || !p ? <><p className="lv-says">{typo(v.line)}</p><p className="bd-say">{typo(v.does)}</p>{v.last && v.last.id === undefined && <p className="lv-heard new">{typo(v.last.t)}</p>}<p className="bd-say">Press one of them.</p>{v.side === 'aye' && !v.soft && <Opt l="Take out half of it" h="It would do about half as much. Anybody who’s against it would mind less." off={busy || !v.left} act={() => void act({ do: 'soft' }, 'page')} />}</> : <>
        <p className="lv-who"><b>{p.first} {p.last}</b> {typo(x.clue)}, and {typo(x.clue2)}.{x.word && <em className="vt-word"> {x.word}.</em>}</p>
        {x.cares && <p className="bd-say">Cares about {x.cares.map((c) => c.charAt(0).toLowerCase() + c.slice(1)).join(', and ')}.</p>}
        {v.last?.id === x.id && <div className="lv-heard new" role="status"><Paras t={v.last.t} /></div>}
        {arg ? <div className="vt-args">{v.cares.map((c) => <button key={c.key} disabled={busy} onClick={() => void act({ do: 'argue', id: x.id, key: c.key })}>{typo(`"${c.label}."`)}</button>)}<button className="back" onClick={() => setArg(false)}>Think about it</button></div> : <>
          {!x.did.includes('sit') && <Opt l="Sit down with them, and listen" h="You’d find out what they care about, and how they’d vote." off={busy || !v.left} act={() => void act({ do: 'sit', id: x.id })} />}
          {!x.did.some((d) => d.startsWith('argue')) && <Opt l={<W k="vtargue">Say what’s good about it</W>} h="You can make one point." off={busy || !v.left} act={() => setArg(true)} />}
          {!x.did.includes('promise') && <Opt l={x.known ? `Promise it: ${x.want.charAt(0).toLowerCase()}${x.want.slice(1)}` : 'Promise whatever it is that they want'} h={x.off ? 'You\u2019ve done that before.' : 'It works on nearly everybody. You\u2019d have to do it, afterwards.'} off={busy || !v.left} act={() => void act({ do: 'promise', id: x.id })} />}
          {!x.did.includes('pay') && <Opt l={`Leave an envelope: ${money(v.bribe)}`} h="About half of them would take it. The others would tell everybody." off={busy || !v.left || !v.rich} act={() => void act({ do: 'pay', id: x.id }, 'page')} />}
          {v.can && !x.did.includes('lean') && <Opt l="Ask them if they still live in the same house" h="Most people would understand you." off={busy || !v.left} act={() => void act({ do: 'lean', id: x.id })} />}</>}
      </>}
    </div>
    <div className="bk-foot"><button className="ct-go" disabled={busy} onClick={() => void act({ do: 'roll' }, 'gavel')}>{v.left ? 'Go home. It\u2019s Thursday tomorrow' : 'It\u2019s Thursday'}</button></div>
  </>;
}
