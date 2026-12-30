// Nine doors in one evening, and then nine people standing up. They sit at their desks all the way through.
import { useEffect, useState } from 'react';
import type { voteView } from '../../../sim/v2/firm/vote';
import { money, typo } from '../../components';
import { W } from '../bits';
import { room } from '../../stage/room';
import { StAnswer, StAnswers, StCame, StPips, StSaid, StSeats, StStamp, StTold, Stage, type StageProps } from '../../stage/Stage';
import type { Play } from '../lives/Now';
import './firm.css';

type V = NonNullable<ReturnType<typeof voteView>>;
const low = (t: string) => t.charAt(0).toLowerCase() + t.slice(1);
const quake = () => { if (!matchMedia('(prefers-reduced-motion: reduce)').matches) document.querySelector('.stg-body')?.animate(['0,0', '-6px,4px', '6px,-4px', '0,0'].map((t) => ({ transform: `translate(${t})` })), { duration: 260 }); };
/** The chamber: columns, and the city's arms over the chair. */
const Chamber = () => (
  <svg className="vt-hall" viewBox="0 0 900 700" preserveAspectRatio="xMidYMin slice" aria-hidden="true">
    <path className="w" d="M0 0H900V700H0Z" /><path className="arch" d="M300 700V150Q300 26 450 26T600 150V700Z" />
    {[60, 210, 690, 840].map((x) => <g key={x}><path className="col" d={`M${x - 30} 34H${x + 30}V700H${x - 30}Z`} /><path className="flute" d={`M${x - 14} 62V700M${x} 62V700M${x + 14} 62V700`} /><path className="cap" d={`M${x - 44} 12H${x + 44}V34H${x - 44}ZM${x - 36} 34H${x + 36}V52H${x - 36}Z`} /></g>)}
    <path className="arms" d="M412 66H488V112Q488 142 450 158Q412 142 412 112Z" /><path className="wave" d="M420 100Q430 92 440 100T460 100T480 100M420 116Q430 108 440 116T460 116T480 116" /><path className="wave" d="M450 72V90M442 78H458" />
  </svg>);
export function Vote({ v, go, home, busy }: Play<V>) {
  const [on, setOn] = useState<number>(), [arg, setArg] = useState(false), x = v.nine.find((n) => n.id === on), p = x && v.refs[x.id], yes = v.votes.filter((q) => q.aye).length, no = v.votes.length - yes, mine = v.side === 'aye' ? yes : no;
  useEffect(() => { if (v.phase === 'roll') room.music('press'); if (v.end) { room.music(''); room.play(v.end.won ? 'win' : 'lose'); } }, [v.phase]);
  const act = async (a: Record<string, unknown>, noise = 'ask') => { setArg(false); const r = await go<{ ok?: boolean }>(a, noise); if (r?.ok === false && a.do !== 'next') { room.play('fall'); quake(); } return r; };
  const next = async () => { const r = await act({ do: 'next' }, 'gavel'); if (r) { room.play(r.ok ? 'ask' : 'fall'); if (!r.ok) quake(); } };
  const what = v.side === 'no' ? `Stopping ${low(v.label)}` : v.down ? `Taking down ${low(v.label)}` : v.label, base: Pick<StageProps, 'title' | 'sub' | 'busy' | 'className'> = { title: 'The vote', sub: `${what}, ${v.year}`, busy, className: 'vt' }, tally = <><b>{yes}</b> yes, <b>{no}</b> no</>;
  const five = <StPips label={<W k="vtfive">{v.side === 'aye' ? 'Yeses that you have' : 'Noes that you have'}</W>} n={mine} of={5} />;
  if (v.end) return (
    <Stage {...base} view="end" strip={five} end={tally} set={<><Chamber /><StSeats label="How they voted" list={v.votes.map((q) => ({ p: v.refs[q.id], name: v.refs[q.id]?.last, stamp: q.aye ? 'Yes' : 'No', tone: q.aye === (v.side === 'aye') ? 'good' : 'bad' }))} /></>} foot={{ go: { label: 'Put your hat on', on: () => void home() } }}>
      <div><StStamp good={v.end.won}>{yes >= 5 ? 'Passed' : 'Thrown out'}</StStamp></div><StTold>{`${v.end.won ? 'It went your way.' : 'It didn’t.'}\n\n${v.end.t}`}</StTold>{v.end.marks.map((m) => <StCame key={m.t} good={m.good}>{`${m.t}.`}</StCame>)}
    </Stage>);
  if (v.phase === 'roll') { const n = v.refs[v.now!], last = v.votes[v.votes.length - 1], her = n?.sex === 'f' ? 'her' : 'his'; return (
    <Stage {...base} view={v.votes.length} strip={five} end={tally}
      set={<><Chamber /><StSeats label="Who is voting" on={v.now} list={v.order.map((id, i) => { const q = v.votes[i]; return { p: v.refs[id], name: v.refs[id]?.last, mood: v.eye === id ? 'afraid' : i === v.votes.length ? 'wary' : undefined, stamp: q && (q.aye ? 'Yes' : 'No'), tone: q && q.aye !== (v.side === 'aye') ? 'bad' : 'good' }; })} /></>}
      foot={{ go: { label: `Listen to ${n?.last}`, hint: mine === 4 ? 'You need this one.' : undefined, on: () => void next() } }}>
      {last && <StSaid who={`${v.refs[last.id]?.first} ${v.refs[last.id]?.last}`}>{last.aye ? '"Yes."' : '"No."'}</StSaid>}
      {n && <StTold>{`${n.first} ${n.last} is getting up.`}</StTold>}
      {v.last && <StCame>{v.last.t}</StCame>}
      {v.eye === undefined && <StAnswers><StAnswer say={<W k="vteye">{`Catch ${her} eye`}</W>} hint="You can do it once." busy={busy} onPick={() => void act({ do: 'eye' }, 'page')} /></StAnswers>}
    </Stage>); }
  const late = v.left ? undefined : 'Everybody has gone to bed.', did = (k: string) => !!x?.did.some((d) => d.startsWith(k));
  return (
    <Stage {...base} view={`${on ?? ''}${arg ? 'a' : ''}`} onEscape={() => { if (arg) setArg(false); else setOn(undefined); }} strip={<StPips round label={<W k="vthours">Hours until the vote</W>} n={v.left} of={Math.max(8, v.left)} />} end={<W k="vtfive">You need five of them</W>}
      set={<><Chamber /><StSeats label="The nine" on={on} onPick={(id) => { room.play('ask'); setArg(false); setOn(on === id ? undefined : id); }} list={v.nine.map((n) => ({ p: v.refs[n.id], name: v.refs[n.id]?.last, note: n.word && <span className={n.word.startsWith('With') ? 'aye' : n.word.startsWith('Could') ? '' : 'no'}>{n.word}</span>, mark: v.news?.id === n.id ? <span className="vt-news">Turned</span> : undefined }))} /></>}
      foot={{ go: { label: v.left ? 'Go home to bed' : 'It’s Thursday', hint: v.left ? 'They vote in the morning.' : undefined, sure: v.left ? `With ${v.left} ${v.left === 1 ? 'hour' : 'hours'} left?` : undefined, on: () => void act({ do: 'roll' }, 'gavel') }, quiet: x ? { label: arg ? 'Say something else' : 'Somebody else', on: () => { if (arg) setArg(false); else setOn(undefined); } } : undefined }}>
      {v.news && <StCame good={false}>{v.news.t}</StCame>}
      {!x || !p ? <><StTold>{`${v.line}\n\n${v.does}`}</StTold>{v.last && v.last.id === undefined && <StCame>{v.last.t}</StCame>}
        {v.side === 'aye' && !v.soft && <StAnswers><StAnswer say="Take out half of it" hint="It would do about half as much. Anybody who’s against it would mind less." price={{ hours: 1 }} off={late} busy={busy} onPick={() => void act({ do: 'soft' }, 'page')} /></StAnswers>}</>
      : <><header><h3>{p.first} {p.last}</h3><p>{typo(`${x.clue.charAt(0).toUpperCase()}${x.clue.slice(1)}, and ${x.clue2}.`)}{x.word && <b className="vt-word"> {x.word}.</b>}</p>{x.cares && <p className="small ink2">Cares about {x.cares.map(low).join(', and ')}.</p>}</header>
        {v.last?.id === x.id && <StCame good={v.last.ok}>{v.last.t}</StCame>}
        {arg ? <StAnswers label="What’s good about it">{v.cares.map((c) => <StAnswer key={c.key} say={`"${c.label}."`} busy={busy} onPick={() => void act({ do: 'argue', id: x.id, key: c.key })} />)}</StAnswers> : <StAnswers label="What to do">
          {!did('sit') && <StAnswer say="Sit down with them, and listen" hint="You’d find out what they care about, and how they’d vote." price={{ hours: 1 }} off={late} busy={busy} onPick={() => void act({ do: 'sit', id: x.id })} />}
          {!did('argue') && <StAnswer say={<W k="vtargue">Say what’s good about it</W>} hint="You can make one point." price={{ hours: 1 }} off={late} busy={busy} onPick={() => setArg(true)} />}
          {!did('promise') && <StAnswer say={x.known ? `Promise it: ${low(x.want)}` : 'Promise whatever it is that they want'} hint={x.off ? 'You’ve done that before.' : 'It works on nearly everybody. You’d have to do it, afterwards.'} price={{ hours: 1 }} off={late} busy={busy} onPick={() => void act({ do: 'promise', id: x.id })} />}
          {!did('pay') && <StAnswer say="Leave an envelope" hint="About half of them would take it. The others would tell everybody." price={{ hours: 1, money: v.bribe }} off={late ?? (!v.rich && 'You haven’t got it.')} busy={busy} onPick={() => void act({ do: 'pay', id: x.id }, 'page')} />}
          {v.can && !did('lean') && <StAnswer say="Ask them if they still live in the same house" hint="Most people would understand you." hard sure="They’ll know what you mean. Ask it?" price={{ hours: 1 }} off={late} busy={busy} onPick={() => void act({ do: 'lean', id: x.id })} />}</StAnswers>}
      </>}
    </Stage>
  );
}
