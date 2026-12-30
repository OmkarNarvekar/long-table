// A big day at a shop, played out by the hour. Four jobs, in order, each on a bench of its own, and the people who work there standing at
// them. Choose a face, and then the bench. Then an hour goes by, and the bars fill, and somebody drops something.
import { useEffect, useState, type ReactNode } from 'react';
import type { bigDayView } from '../../../sim/v2/bigday/view';
import type { Page } from '../../../sim/v2/named';
import { cap1, Hover, money, Portrait, typo } from '../../components';
import { Seg } from '../../kit';
import { W } from '../bits';
import { room } from '../../stage/room';
import { Stage, StAnswer, StAnswers, StCame, StHours, StLog, StMet, StSeats, StTold, usePlay, Waiting, type Playing } from '../stage/Stage';
import { Stamped, Workroom } from '../lives/scene';
import './bigday.css';

type V = Page<NonNullable<ReturnType<typeof bigDayView>>>;
type Mate = V['team'][number];
const CLOCK = ['four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven'];
const END: Record<string, [string, string, boolean | undefined]> = { perfect: ['Perfect', 'Every one of them was right.', true], good: ['Done', 'It all went out of the door.', true], rough: ['Done', 'It went, and it wasn’t pretty.', undefined], short: ['Short', 'Most of it went.', false], bad: ['Late', 'They’re still waiting for it.', false] };
const BY: Record<string, string> = { craft: 'It goes by how well they know the trade.', nerve: 'It goes by nerve.', cunning: 'It goes by cunning.', presence: 'It goes by presence.', acumen: 'It goes by acumen.' };

export function BigDay() {
  const { v, ...s } = usePlay<V>({ page: 'bigday', act: 'bigday', home: { do: 'close' } });
  if (v === undefined) return <Waiting />;
  return v && <Shift v={v} {...s} />;
}
function Shift({ v, go: send, home, busy, wait, touch }: Playing<V>) {
  const [on, setOn] = useState<number>(), [said, setSaid] = useState<string>(), [slow, setSlow] = useState(false), held = busy || slow;
  useEffect(() => { if (v.end) room.play(v.end.k === 'perfect' || v.end.k === 'good' ? 'gavel' : 'slam'); }, [!!v.end]);
  useEffect(() => { if (v.snag) room.play('slam'); }, [!!v.snag]);
  const r = v.refs, name = (m: Mate) => (m.you ? 'You' : m.first), picked = v.team.find((m) => m.id === on && m.here);
  const go = async (arg: Record<string, unknown>, noise = 'ask', then = 0) => { if (held) return; setSlow(true); try { const t = await send<string>(arg, noise); if (arg.do !== 'place') setSaid(t || undefined); if (then) await wait(then); } finally { setSlow(false); } };
  const move = (at: string) => { const m = picked; setOn(undefined); if (m && m.at !== at) void go({ do: 'place', id: m.id, at }, 'page'); };
  const at = (k: string) => <div className="bd-who">{v.team.filter((m) => m.at === k && m.here).map((m) => (
    <button key={m.id} type="button" className={`bd-face${on === m.id ? ' on' : ''}`} disabled={!!v.end || !!v.snag || !!v.more} aria-pressed={on === m.id} aria-label={`${name(m)}. ${m.word}`} title={m.word} onClick={() => { if (held) return; room.play('ask'); setOn(on === m.id ? undefined : m.id); }}>
      {r[m.id] && <Portrait p={r[m.id]} size={150} live />}<b>{name(m)}</b><span className={`tr${m.tired >= 5 ? ' low' : ''}`}><i style={{ width: `${Math.min(100, m.tired * 12.5)}%` }} /></span>{m.run >= 2 && m.at !== v.places.rest && <em title="Has the rhythm of it">♪</em>}</button>))}</div>;
  /** The front of a bench. While somebody is chosen it's where they would be sent. */
  const front = (k: string, open: boolean, inside: ReactNode, say: string) => (open && picked && picked.at !== k ? <button type="button" className="bd-front open" disabled={held} aria-label={say} onClick={() => move(k)}>{inside}</button> : <div className="bd-front">{inside}</div>);
  const to = (what: string) => `Send ${picked?.you ? 'yourself' : picked?.first} to ${what}`;
  const benches = <div className="bd-room">
    {v.stations.map((x) => { const pct = (n: number) => `${Math.min(100, (n / x.need) * 100)}%`, full = x.done >= x.need - 0.01, dry = !full && x.top - x.done < 6, sent = !!picked && !full && picked.at !== x.key, spoil = sent && x.fine && picked.spoils > 0.3; return (
      <section key={x.key} className={`bd-bench${full ? ' full' : ''}`} aria-label={x.label}>{at(x.key)}
        {front(x.key, !full, <><span className="t"><b>{sent ? typo(x.label) : <Hover tip={<><div>{typo(x.line)}</div><div>{BY[x.by]}{x.fine ? ' A tired hand spoils it.' : ''}</div></>}>{typo(x.label)}</Hover>}</b><small>{full ? 'All of it' : `${Math.ceil(x.need - x.done)} to go`}</small></span>
          <span className="tr" title={`${Math.floor(x.done)} of ${x.need}`}><u style={{ width: pct(x.top) }} /><s style={{ width: pct(x.next) }} /><i style={{ width: pct(x.done) }} /></span>
          <small className={spoil ? 'low' : sent ? 'can' : ''}>{sent ? `About ${Math.round(picked.can[x.key])} an hour${spoil ? ', and might spoil some' : ''}` : dry ? <W k="bdwait">Waiting for the job before it</W> : x.fine ? <W k="bdfine">Fine work</W> : ' '}</small></>, `${to(x.label.toLowerCase())}, about ${Math.round(picked?.can[x.key] ?? 0)} an hour`)}</section>); })}
    <section className="bd-bench low">{at(v.places.door)}{front(v.places.door, true, <><span className="t"><b><W k="bddoor">The front of the shop</W></b></span><span className={`tr${v.mood < 25 ? ' low' : ''}`}><i style={{ width: `${v.mood}%` }} /></span><small className={v.mood < 25 ? 'low' : ''}>{v.moodWord}</small></>, to('the front of the shop'))}</section>
    <section className="bd-bench low">{at(v.places.check)}{front(v.places.check, true, <><span className="t"><b><W k="bdcheck">Looking them over</W></b></span><small className={v.flaws ? 'low' : ''}>{v.flaws ? `${v.flaws} not right` : 'All right so far'}</small></>, to('look them over'))}</section>
    <section className="bd-bench low">{at(v.places.rest)}{front(v.places.rest, true, <><span className="t"><b><W k="bdrest">Sitting down</W></b></span><small>On a sack</small></>, to('sit down'))}</section>
  </div>;
  const base = { title: cap1(v.what), sub: `${v.shop}, ${v.year}`, busy: held, className: 'bd', tall: true, onTouch: touch, end: <><b>{money(v.end ? v.end.pay : v.pay)}</b></>, strip: <StHours list={CLOCK.slice(0, v.hours + 1)} at={v.end ? v.hours : v.hour} tips={{ [v.hours]: 'They come for it then.' }} /> };
  if (v.end) { const e = END[v.end.k]; return <Stage {...base} view="end" set={<><Workroom /><StSeats label="Who was there" list={v.team.map((m) => ({ p: r[m.id], name: name(m), mood: e[2] === false ? 'grief' : m.tired >= 5 ? 'calm' : 'warm' }))} /><Stamped good={e[2]}>{e[0]}</Stamped></>} foot={{ go: { label: 'Sweep up', on: () => void home() } }}>
    <StTold>{e[1]}</StTold>{v.end.marks.map((m) => <StCame key={m}>{`${m}.`}</StCame>)}</Stage>; }
  if (v.snag) return <Stage {...base} view="snag" className="bd bd-held" set={<><Workroom />{benches}{v.snag.who !== undefined && r[v.snag.who] && <div className="bd-met"><StMet p={r[v.snag.who]} /></div>}</>}>
    <h3>{typo(v.snag.title)}</h3><StTold>{v.snag.text}</StTold><StAnswers label="What to do">{v.snag.opts.map((x) => <StAnswer key={x.key} say={x.label} hint={x.hint} off={x.block} busy={held} onPick={() => void go({ do: 'answer', key: x.key }, 'page')} />)}</StAnswers></Stage>;
  if (v.more) return <Stage {...base} view="more" className="bd bd-held" set={<><Workroom />{benches}</>}>
    <h3>They’d like some more</h3><StTold>{`Somebody has put a head round the door. There are people coming who weren’t asked. There’s another ${money(v.more.pay)} in it.`}</StTold>
    <StAnswers label="What to say"><StAnswer say={'"We can do it."'} hint="About a sixth more of everything that isn’t finished." busy={held} onPick={() => void go({ do: 'more' }, 'page')} /><StAnswer say={'"You’ll have what we promised."'} hint="Nobody ever lost a customer by finishing." busy={held} onPick={() => void go({ do: 'enough' }, 'page')} /></StAnswers></Stage>;
  const gone = v.team.filter((m) => !m.here), now = said ?? (v.hour === 0 ? `${v.line}${v.came.length ? `\n\n${v.came.join(' and ')} ${v.came.length === 1 ? 'has' : 'have'} come in to help.` : ''}` : v.log[v.log.length - 1] ?? 'It’s quiet back here. That’s a good sign.');
  return (
    <Stage {...base} view={v.hour} set={<><Workroom />{benches}</>} onEscape={() => setOn(undefined)}
      foot={{ go: { label: v.left === 1 ? 'The last hour' : 'Work for an hour', on: () => { setOn(undefined); void go({ do: 'hour' }, 'shut', 700); } }, quiet: { label: 'Let them sort it out', on: () => { setOn(undefined); void go({ do: 'plan' }, 'page'); } },
        leave: { on: () => void go({ do: 'auto' }, 'shut'), sure: 'You’d hear how it went. Sure?', tip: 'They do the rest of it by themselves. It’ll go about as well as it does on most days.' },
        more: <Seg label="How fast" on={v.hurry ? 'fast' : 'slow'} set={(k) => { if ((k === 'fast') !== v.hurry) void go({ do: 'hurry' }); }} list={[{ k: 'slow', l: 'Take it steadily' }, { k: 'fast', l: 'Hurry them' }]} /> }}>
      <StTold>{now}</StTold>
      {v.hour === 0 && !picked && <p>Choose somebody, and then where they ought to stand.</p>}
      {picked && <header className="bd-pick"><h3>{name(picked)}</h3><p>{typo(picked.word)}.{picked.run >= 1 ? <> <W k="bdrhythm">Getting the rhythm of it</W>.</> : ''}</p></header>}
      {gone.map((m) => <StCame key={m.id} label={name(m)}>{`${m.back}.`}</StCame>)}
      <StLog list={v.log.filter((l) => l !== now)} />
    </Stage>
  );
}
