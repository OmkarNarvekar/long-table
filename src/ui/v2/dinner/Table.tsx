// A round table, seen from above, with faces on it. First he puts the cards out, and whoever hasn't got a chair stands along the wall. Then
// the evening is a course at a time, or a question at a time, and everybody stays where he put them.
import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import type { dinnerView } from '../../../sim/v2/dinner/view';
import { COURSES } from '../../../sim/v2/dinner/data/peace';
import type { Page } from '../../../sim/v2/named';
import { cap1, Portrait, typo } from '../../components';
import { Seg } from '../../kit';
import { W } from '../bits';
import { room } from '../../stage/room';
import { StAnswer, StAnswers, StBar, StCame, StFace, StHours, StPips, StTold, Stage, usePlay, Waiting, type Playing } from '../../stage/Stage';
import './dinner.css';

type V = Page<NonNullable<ReturnType<typeof dinnerView>>>;
type Has = Playing<V>;
const COURSE = COURSES.map((c) => cap1(c.replace(/^The /, '').replace('ham and the olives', 'ham')));

export function DinnerOverlay() {
  const { v, ...s } = usePlay<V>({ page: 'dinner', act: 'dinner' });
  if (v === undefined) return <Waiting />;
  if (!v) return null;
  return v.stage === 'seats' ? <Cards v={v} {...s} /> : v.kind === 'peace' ? <Courses v={v} {...s} /> : <Questions v={v} {...s} />;
}

/** The room, and everybody where they're sitting. The player has the chair at the bottom. */
interface Sees { v: V; on?: number; pick?: (chair: number, id?: number) => void; stand?: (id: number) => void; mark?: (id: number) => string | undefined; note?: (id: number) => ReactNode; busy: boolean; open?: boolean }
function Round({ v, on, pick, stand, mark, note, busy, open }: Sees) {
  const n = v.chairs.length + 1, up = v.guests.filter((g) => g.chair < 0), at = (i: number) => { const a = Math.PI / 2 + (i / n) * Math.PI * 2; return { left: `${50 + Math.cos(a) * 39}%`, top: `${59 + Math.sin(a) * 27}%` } as CSSProperties; };
  const face = (id: number) => <Portrait p={v.refs[id]} size={150} live />;
  return (
    <div className={`dn-room${up.length ? ' waits' : ''}`}>
      <svg className="dn-floor" viewBox="0 0 900 790" preserveAspectRatio="none" aria-hidden="true"><path className="w" d="M0 0H900V196H0Z" />{Array.from({ length: 9 }, (_, i) => <path key={i} className="n" d={`M${i * 104 - 16} 26H${i * 104 + 68}V166H${i * 104 - 16}Z`} />)}<path className="r" d="M0 196H900M0 206H900" /><path className="pane" d="M346 14H554V150H346Z" /><path className="bar" d="M450 14V150M346 78H554M346 14H554V150H346Z" /><path className="drape" d="M322 6H398Q392 96 344 172H322ZM578 6H502Q508 96 556 172H578Z" />{[196, 704].map((x) => <g key={x}><path className="bar" d={`M${x} 118V92`} /><path className="flame" d={`M${x - 20} 92L${x - 11} 58H${x + 11}L${x + 20} 92Z`} /></g>)}<path className="f" d="M0 206H900V790H0Z" />{Array.from({ length: 12 }, (_, i) => <path key={i} className="b" d={`M${450 + (i - 5.5) * 62} 206L${450 + (i - 5.5) * 190} 790`} />)}
        <ellipse cx="450" cy="484" rx="330" ry="196" className="shade" /><ellipse cx="450" cy="466" rx="322" ry="188" className="cloth" /><ellipse cx="450" cy="466" rx="300" ry="170" className="hem" />
        {Array.from({ length: n }, (_, i) => { const a = Math.PI / 2 + (i / n) * Math.PI * 2, x = 450 + Math.cos(a) * 222, y = 466 + Math.sin(a) * 116; return <g key={i}><ellipse cx={x} cy={y} rx="31" ry="20" className="plate" /><ellipse cx={x} cy={y} rx="20" ry="12" className="well" /></g>; })}
        <ellipse cx="450" cy="466" rx="46" ry="26" className="dish" /><path d="M396 478V438M388 438H404M504 478V438M496 438H512" className="stick" /><ellipse cx="396" cy="430" rx="5" ry="10" className="flame" /><ellipse cx="504" cy="430" rx="5" ry="10" className="flame" /></svg>
      {up.length > 0 && <div className="dn-wall" role="group" aria-label="Not sitting yet">{up.map((g) => v.refs[g.id] && <button key={g.id} type="button" className={`dn-up${on === g.id ? ' on' : ''}`} aria-pressed={on === g.id} disabled={!stand} onClick={() => stand?.(g.id)}>{face(g.id)}<b>{v.refs[g.id].first}</b></button>)}</div>}
      <span className={`dn-seat you${on === v.self.id ? ' on' : ''}`} style={at(0)}>{face(v.self.id)}<b>You</b></span>
      {v.chairs.map((c, i) => { const p = c && v.refs[c.id], m = c ? mark?.(c.id) : undefined, says = c && note?.(c.id); return (
        <button key={i} type="button" className={`dn-seat${p ? '' : ' empty'}${c && on === c.id ? ' on' : ''}${m ? ` is-${m}` : ''}${open && !p ? ' open' : ''}`} style={at(i + 1)} aria-pressed={!!c && on === c.id} disabled={busy || !pick || (!p && !open)} onClick={() => pick?.(i, c?.id)} aria-label={p ? undefined : `Chair ${i + 1}, empty`}>{p ? <>{face(p.id)}<b>{p.first}</b>{says && <small>{says}</small>}</> : <svg className="chair" viewBox="0 0 60 60" aria-hidden="true"><path d="M12 54V8Q30 0 48 8V54M12 34H48V44H12Z" /></svg>}</button>); })}
    </div>
  );
}

function Cards({ v, go, busy }: Has) {
  const [on, setOn] = useState<number>(), g = v.guests.find((x) => x.id === on), ref = g && v.refs[g.id], standing = v.guests.filter((x) => x.chair < 0), hill = v.kind === 'mountain', empty = v.chairs.filter((c) => !c).length, m = v.mountain;
  const pick = (chair: number, id?: number) => { if (on !== undefined && on !== id) { const next = standing.find((x) => x.id !== on); void go({ do: 'sit', id: on, chair }).then(() => setOn(id ?? next?.id)); } else if (id !== undefined) { room.play('ask'); setOn(on === id ? undefined : id); } };
  return (
    <Stage title={hill ? 'The hotel dining room' : 'The seating plan'} sub={`${hill ? 'The hotel on the hill' : 'Before they come'}, ${v.year}`} view={on} busy={busy} className="dn" tall
      strip={<StPips label="Empty chairs" n={empty} of={v.chairs.length} />}
      set={<Round v={v} on={on} pick={pick} stand={(id) => { room.play('ask'); setOn(on === id ? undefined : id); }} open={on !== undefined} busy={busy} />}
      foot={{ go: { label: hill ? 'Shut the dining room door' : 'Ask them to sit', off: !v.full && `${empty} ${empty === 1 ? 'chair' : 'chairs'} to fill`, on: () => void go({ do: 'doors' }, 'shut') },
        quiet: g && g.chair >= 0 ? { label: `Stand ${ref?.first} up again`, on: () => void go({ do: 'stand', id: g.id }) } : undefined,
        leave: { on: () => void go({ do: 'auto' }, 'shut'), sure: 'You’d hear how it went. Sure?', tip: hill ? 'Somebody else sits them down and asks the questions, in the order that suits you best. You hear how it went afterwards.' : 'The cook does the cards, and the evening too. He’s got sense, and you’d hear how it went afterwards.' },
        more: hill ? undefined : <button type="button" className="btn" disabled={busy} onClick={() => void go({ do: 'sense' })}>Let the cook put the cards out</button> }} onEscape={() => setOn(undefined)}>
      {g && ref ? <><header className="dn-name"><h3>{ref.first} {ref.last}</h3><span>{typo(g.outfit)}</span></header>
        {hill ? <><div className="tab-label"><span>WHAT {ref.sex === 'f' ? 'SHE' : 'HE'} THINKS</span></div><ul className="dn-mind">{g.mind?.map((q) => <li key={q.key} className={q.n > 0 ? 'yes' : 'no'}><span>{m?.matters.find((x) => x.key === q.key)?.name}</span><b>{q.t}</b></li>)}</ul>
          {g.heeds && <p><W k="dnheeds">Listens to</W> <b>{v.refs[g.heeds.id]?.first}</b>. <W k="dnnever">Never agrees with</W> <b>{g.never && v.refs[g.never.id]?.first}</b>.</p>}</>
        : <><p><W k="dnhabit">At a table</W>: {typo(g.habit)}</p><p><b>{typo(g.cant)}</b></p>
          {g.with.length > 0 && <div className="tab-label"><span>NEXT TO</span></div>}
          {g.with.map((q) => <StCame key={q.id} good={q.n < 0} label={v.refs[q.id]?.first}>{typo(q.why ?? '')}</StCame>)}</>}
      </> : <><StTold>{hill ? `${v.guests.length} families, and ${v.chairs.length} chairs.\n\nThey’ll speak in the order that they sit. Each of them listens to somebody, and can’t stand somebody else. Whoever is left over has to be told.` : v.full ? 'Everybody has a chair.\n\nAny two of them can change places.' : 'Who sits by whom?\n\nEverybody has somebody that they can’t sit beside. You’re at the bottom, and you’re no trouble to anybody.'}</StTold></>}
    </Stage>
  );
}

const Log = ({ v }: { v: V }) => <>{v.log.map((l, i) => <div key={i} className="dn-log" style={{ '--n': i } as CSSProperties}><StCame good={l.n ? l.n > 0 : undefined}>{l.t}</StCame></div>)}</>;
function Courses({ v, go, busy }: Has) {
  const [on, setOn] = useState<number>(), p = v.peace!, g = v.guests.find((x) => x.id === on), ref = g && v.refs[g.id], who = (id: number) => p.signs.filter((s) => s.who.some((x) => x.id === id)).length;
  const act = (what: string, noise?: string) => { setOn(undefined); void go({ do: what, id: on }, noise); }, strip = <><StHours list={COURSE} at={v.stage === 'over' ? COURSE.length : p.n - 1} /><StBar label="The room" n={v.calm} low={v.calm < 32} word={v.room} /></>;
  if (v.stage === 'over') return <Stage title="The peace dinner" sub={`The end of the evening, ${v.year}`} view="over" busy={busy} className="dn" tall strip={strip} set={<Round v={v} busy={busy} />} foot={{ go: { label: 'Go on', on: () => void go({ do: 'close' }, 'shut') } }}><StTold>How it ended</StTold><Log v={v} /></Stage>;
  const cleared = (id: number) => v.guests.find((x) => x.id === id)?.cleared;
  return (
    <Stage title="The peace dinner" sub={`${v.guests.length} guests, ${v.year}`} view={`${p.n}${on ?? ''}`} busy={busy} className="dn" tall strip={strip} onEscape={() => setOn(undefined)}
      set={<Round v={v} on={on} pick={(_c, id) => { room.play('ask'); setOn(on === id ? undefined : id); }} mark={(id) => (cleared(id) ? 'clear' : p.signs.length > 1 && who(id) === p.signs.length ? 'all' : undefined)} note={(id) => (cleared(id) ? 'Has a reason' : p.signs.length > 1 && who(id) === p.signs.length ? 'On every list' : undefined)} busy={busy} />}
      foot={{ go: { label: p.n >= p.of ? 'Pour the coffee' : 'The next course', on: () => act('wait') }, quiet: on !== undefined ? { label: 'Back to the table', on: () => setOn(undefined) } : undefined, leave: { on: () => void go({ do: 'auto' }, 'shut'), sure: 'You’d hear how it ended. Sure?', tip: 'The rest of the dinner goes by without you doing anything clever. You hear how it ended.' } }}>
      {g && ref ? <><header className="dn-name"><h3>{ref.first} {ref.last}</h3><span>{typo(g.outfit)}</span></header>
        {g.cleared && <StCame>{typo(g.cleared)}</StCame>}{g.spoken && <p className="small muted">You’ve had a word.</p>}
        <StAnswers label="What to do">
          <StAnswer say={<W k="dnwatch">{`Watch ${ref.first} for this course`}</W>} hint="There may be a perfectly good reason." busy={busy} onPick={() => act('watch')} />
          <StAnswer say={<W k="dnword">{`Have a word in ${ref.first}’s ear`}</W>} hint="Whoever is in the next chair will thank you." busy={busy} onPick={() => act('word')} />
          {p.knows && <StAnswer say={<W k="dnspill">Have the waiter trip</W>} hint="The coat would have to come off, in the kitchen. You’d better be right." hard sure={`Soup, all over ${ref.first}?`} busy={busy} onPick={() => act('spill', 'slam')} />}
        </StAnswers></>
      : <><Log v={v} />
        <StAnswers label="What to do"><StAnswer say="Stand up with a glass" tip="Everybody drinks to something and the room gets easier. It works best the first time." hint="It takes a course." busy={busy} onPick={() => act('toast', 'ask')} /></StAnswers>
        {p.signs.length > 0 && <><div className="tab-label"><span><W k="dnsigns">THERE’S A GUN IN THE ROOM</W></span></div>{[...p.signs].reverse().map((s) => <section key={s.key} className="dn-sign"><h4>{s.word}</h4><p>{typo(s.seen)}</p><div>{s.who.map((x) => v.refs[x.id] && <span key={x.id} className={cleared(x.id) ? 'out' : ''}><StFace p={v.refs[x.id]} size="s" /><b>{v.refs[x.id].first}</b></span>)}</div></section>)}</>}</>}
    </Stage>
  );
}

function Questions({ v, go, busy }: Has) {
  const m = v.mountain!, x = m.matters[Math.min(m.at, m.matters.length - 1)], [first, setFirst] = useState<number>(v.self.id), [left, setLeft] = useState(true), [n, setN] = useState(0), said = x.said, name = (id: number) => (id === v.self.id ? 'You' : v.refs[id]?.first ?? '');
  useEffect(() => { if (!said) { setN(0); return undefined; } if (matchMedia('(prefers-reduced-motion: reduce)').matches) { setN(said.length); return undefined; } setN(1); const id = setInterval(() => setN((k) => { if (k >= said.length) { clearInterval(id); return k; } room.play('blip'); return k + 1; }), 850); return () => clearInterval(id); }, [m.at, !!said]);
  const base = { title: 'The hotel dining room', busy, tall: true, className: 'dn' }, over = v.stage === 'over', strip = <StHours list={m.matters.map((q) => q.name)} at={over ? m.matters.length : m.at} />, agreed = <><b>{m.passed}</b> agreed</>;
  if (over) return <Stage {...base} sub={`After the brandy, ${v.year}`} view="over" strip={strip} end={agreed} set={<Round v={v} busy={busy} />} foot={{ go: { label: 'Open the door', on: () => void go({ do: 'close' }, 'shut') } }}><StTold>What was settled</StTold>{m.matters.map((q) => <StCame key={q.key} good={!!q.passed} label={q.passed ? 'Agreed' : 'No'}>{q.ask}</StCame>)}</Stage>;
  const all = !!said && n >= said.length, heard = said?.slice(0, n), last = heard?.[heard.length - 1];
  return (
    <Stage {...base} sub={`The door is shut, ${v.year}`} view={`${m.at}${said ? 's' : ''}`} strip={strip} end={said ? <><b>{heard!.filter((s) => s.yes).length}</b> yes, <b>{heard!.filter((s) => !s.yes).length}</b> no</> : 'More than half carries it'} onTouch={() => { if (said && !all) setN(said.length); }}
      set={<Round v={v} on={said ? last?.who.id : first} pick={said ? undefined : (_c, id) => { if (id !== undefined) { room.play('ask'); setFirst(first === id ? v.self.id : id); } }} mark={(id) => { const s = heard?.find((q) => q.who.id === id); return s ? (s.yes ? 'yes' : 'no') : undefined; }} note={(id) => { const s = heard?.find((q) => q.who.id === id); return s ? (s.yes ? 'Yes' : 'No') : !said && first === id ? 'Speaks first' : undefined; }} busy={busy} />}
      foot={said ? { go: { label: all ? 'Go on' : 'Hear them all', on: () => { if (!all) setN(said.length); else { setFirst(v.self.id); void go({ do: 'on' }); } } } } : { go: { label: 'Ask them', hint: `${name(first)} ${first === v.self.id ? 'speak' : 'speaks'} first`, on: () => void go({ do: 'put', first, left }, 'gavel') }, more: <Seg label="Which way round" on={left ? 'l' : 'r'} set={(k) => setLeft(k === 'l')} list={[{ k: 'l', l: 'Round to the left' }, { k: 'r', l: 'Round to the right' }]} />,
        leave: { on: () => void go({ do: 'auto' }, 'shut'), sure: 'You’d hear what was settled. Sure?', tip: 'Every question that’s left is asked in the order that suits you best, and the door is opened again.' } }}>
      <StTold>{x.ask}</StTold>
      {all && <StCame good={!!x.passed} label={x.passed ? 'Agreed' : 'It didn’t carry'}>{x.after ?? ''}</StCame>}
      {said ? <ol className="dn-said">{heard!.map((s) => <li key={s.who.id}><StCame good={s.yes} label={`${name(s.who.id)}: ${s.yes ? 'yes' : 'no'}`}>{s.why}</StCame></li>)}</ol>
      : <><div className="tab-label"><span><W k="dnfirst">HOW THEY LEAN</W></span></div><ul className="dn-mind">{v.guests.filter((g) => g.chair >= 0).sort((a, b) => a.chair - b.chair).map((g) => { const q = g.mind?.find((k) => k.key === x.key); return <li key={g.id} className={(q?.n ?? 0) > 0 ? 'yes' : 'no'}><span><b>{name(g.id)}</b><small><W k="dnheeds">Listens to</W> {g.heeds && name(g.heeds.id)}, <W k="dnnever">never to</W> {g.never && name(g.never.id)}</small></span><b>{q?.t}</b></li>; })}</ul></>}
    </Stage>
  );
}
