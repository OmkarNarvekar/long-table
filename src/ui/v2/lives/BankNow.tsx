// The bank by the hour. On a Tuesday there are three people and five questions. And one day there's a line, and a window, and a clock.
import { useEffect, useState, type CSSProperties } from 'react';
import type { BANK } from '../../../sim/v2/lives/bank/bank';
import type { Mood } from '../../../sim/face';
import { money, Portrait, typo } from '../../components';
import { Tabs } from '../../kit';
import { W } from '../bits';
import { Stage, StAnswer, StAnswers, StBar, StCame, StCard, StHours, StPips, StSaid, StSeats, StTold, StWord } from '../stage/Stage';
import { room } from '../../stage/room';
import type { Play } from './Now';
import { Banking, Office, Stamped } from './scene';
import './lives.css';

type Any = NonNullable<ReturnType<typeof BANK.now>>;
type M = Extract<Any, { kind: 'morning' }>;
type R = Extract<Any, { kind: 'run' }>;

export function Morning({ v, go, home, busy }: Play<M>) {
  const [on, setOn] = useState(v.asks[0]?.n), a = v.asks.find((x) => x.n === on) ?? v.asks[0], p = v.refs[a.id], next = v.asks.find((x) => !x.done && x.n !== a.n), dear = a.sum > v.room && 'There isn’t enough left this morning.';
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
          <StAnswer say={`Lend it: ${money(a.sum)}`} hint="You’d find out what they are over the next two or three years." off={dear} busy={busy} onPick={() => void go({ do: 'lend', n: a.n }, 'win')} />
          <StAnswer say={<W k="bksecond">“If somebody else will sign as well.”</W>} hint="Somebody of theirs, who’d have to pay if they didn’t." off={dear} busy={busy} onPick={() => void go({ do: 'sign', n: a.n }, 'page')} />
          <StAnswer say="Say no" hint="They’d go somewhere else, or nowhere." busy={busy} onPick={() => void go({ do: 'no', n: a.n }, 'fall')} />
        </StAnswers></>}
    </Stage>
  );
}

const HOURS = ['nine', 'ten', 'eleven', 'noon', 'one', 'two', 'three'];
const MOOD = (n: number): Mood => (n > 62 ? 'warm' : n > 45 ? 'calm' : n > 28 ? 'wary' : 'afraid');
const CALM = (n: number) => (n > 66 ? 'Some of them are going home' : n > 50 ? 'They’re talking about other things' : n > 34 ? 'They’re watching your hands' : n > 18 ? 'Somebody has started to push' : 'They’re leaning on the glass');
/** How wide each of them is, in hundredths of the set: whoever is at the window first, and then back to the door. */
const WIDE = [33, 17, 13, 10, 8, 6, 5];
export function Run({ v, go, home, busy, quake }: Play<R>) {
  const [tab, setTab] = useState<'window' | 'once'>('window'), [word, setWord] = useState<string>(), h = v.at, p = h && v.refs[h.id], good = v.end?.k === 'open';
  useEffect(() => { room.music(v.end ? '' : 'press'); if (!v.end) return undefined; room.play(good ? 'win' : 'lose'); if (good) room.play('crowd'); setWord(good ? 'Three o’clock' : 'Closed'); const t = setTimeout(() => setWord(undefined), 1700); return () => clearTimeout(t); }, [!!v.end]);
  const serve = async (k: string) => { const r = await go<{ how?: string }>({ do: k }, k === 'small' ? 'shut' : 'page'); if (r?.how === 'yes') room.play('win'); if (r?.how === 'no') { room.play('fall'); quake(); } };
  const hours = HOURS.slice(-1 - Math.round(v.long / 60)), out = v.line.slice(WIDE.length).length + v.behind, dry = h?.short && 'There isn’t that much in the drawer.';
  const base = { title: 'A run on the bank', sub: `${v.bank}, ${v.year}`, busy, className: 'bw', strip: <><StHours list={hours} at={v.end ? hours.length - 1 : Math.floor((v.long - v.left) / 60)} tips={{ [hours.length - 1]: 'You can shut the door at three, like on any other day.' }} /><StBar label="In the drawer" n={(v.cash / Math.max(1, v.owed)) * 100} low={v.cash < v.owed * 0.08} word={money(v.cash)} /></>, end: <>They could ask for <b>{money(v.owed)}</b></> };
  if (v.end) return <Stage {...base} view="end" over={word && <StWord good={good}>{word}</StWord>} set={<><Banking shut={!good} /><Stamped good={good}>{good ? 'Still open' : 'Closed'}</Stamped></>} table="" foot={{ go: { label: good ? 'Sweep up the cigarette ends' : 'Take your coat', on: () => void home() } }}>
    <StTold>{v.end.t}</StTold>{v.end.marks.map((m) => <StCame key={m} good={good || undefined}>{`${m}.`}</StCame>)}
  </Stage>;
  return (
    <Stage {...base} view={`${h?.id}${tab}`} table={v.vans.length ? v.vans.map((x) => <StCard key={x.at}>{money(x.sum)} is coming at about {x.at}</StCard>) : ''}
      set={<><Banking /><div className="bw-calm"><StBar label={<W k="bkcalm">The line</W>} n={v.calm} low={v.calm < 34} word={CALM(v.calm)} /></div>
        <ol className="bw-line" aria-label={`${v.line.length + v.behind} people in the line`}>{v.line.slice(0, WIDE.length).map((x, i) => { const q = v.refs[x.id]; return <li key={x.id} className={i ? '' : 'on'} style={{ '--w': WIDE[i] } as CSSProperties}>{q && <Portrait p={q.face ? { ...q, face: { ...q.face, mood: MOOD(v.calm - i * 2) } } : q} size={i ? 150 : 300} live />}{x.loud > 4 && <em title="People listen to them" aria-label="People listen to them" />}<span>{!i && <b>{q?.first} {q?.last}</b>}<small>{money(x.sum)}</small></span></li>; })}</ol>
        {out > 0 && <p className="bw-more">{out} more in the street</p>}</>}
      foot={{ walk: { label: 'Turn the card round, and shut', sure: 'Shut, with all of them outside?', tip: 'They’d get about half of it, one day. You’d keep a little of your name.', on: () => void go({ do: 'shut' }, 'slam') } }}>
      <StTold>{v.said ?? v.cause}</StTold>
      <Tabs label="What to do" on={tab} set={setTab} list={[{ key: 'window', label: 'At the window' }, { key: 'once', label: 'What else you could do' }]} />
      {tab === 'window' ? h && p && <>
        <p><b>{p.first} {p.last}</b> wants {money(h.sum)}. {typo(h.why)}{h.loud > 4 && <> <W k="bkloud">People listen to {p.sex === 'f' ? 'her' : 'him'}.</W></>}</p>
        <StAnswers>
          <StAnswer say={`Pay ${money(h.sum)}, at once`} hint="Eight minutes. Everybody sees how easy it was." off={dry} busy={busy} onPick={() => void serve('pay')} />
          <StAnswer say="Pay it in small change" hint="Twenty minutes, and everybody knows why." off={dry} busy={busy} onPick={() => void serve('small')} />
          <StAnswer say="Tell them that it’s safe" hint={`Ten minutes, and it costs nothing. ${p.first} ${h.talk}.`} busy={busy} onPick={() => void serve('talk')} />
          <StAnswer say="Ask them to take half" hint={`Ten minutes. ${p.first} ${h.half}.`} busy={busy} onPick={() => void serve('half')} />
        </StAnswers></>
      : <><p><W k="bkonce">You can do each of these once.</W></p><StAnswers>{v.tricks.map((t) => <StAnswer key={t.key} say={t.label} tip={t.tip} hint={t.hint} off={t.block} busy={busy} onPick={() => { setTab('window'); void go({ do: 'trick', key: t.key }, 'ask'); }} />)}</StAnswers></>}
    </Stage>
  );
}
