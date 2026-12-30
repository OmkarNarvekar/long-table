// The night desk. There's a telephone, with five people on the other end of it, and there's a page with nothing on it. He goes back and forth
// between the two until it's one o'clock.
import { useEffect, useState } from 'react';
import type { PRESS } from '../../../sim/v2/lives/press/press';
import { cap1, money, typo } from '../../components';
import { Tabs } from '../../kit';
import { W } from '../bits';
import { Stage, StAnswer, StAnswers, StCame, StCard, StPips, StSaid, StSeats, StTold, StWord } from '../stage/Stage';
import { room } from '../../stage/room';
import type { Play } from './Now';
import { Front } from './Press';
import { Newsroom } from './scene';
import './lives.css';

type V = NonNullable<ReturnType<typeof PRESS.now>>;
const MANY = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
export function Night({ v, go, home, busy, quake }: Play<V>) {
  const [tab, setTab] = useState<'ring' | 'page'>('ring'), [on, setOn] = useState(v.cast[0]?.k), [lead, setLead] = useState<string>(), [rest, setRest] = useState<string[]>([]), [hide, setHide] = useState<string[]>([]), [word, setWord] = useState<string>();
  const c = v.cast.find((x) => x.k === on) ?? v.cast[0], p = v.refs[c.id], mine = v.last?.who === c.k ? v.last.t : undefined, side = v.side, vp = side && v.refs[side.id], late = v.left ? undefined : 'It’s too late to ring anybody.';
  const cut = (t: string, ms = 1900) => { setWord(t); setTimeout(() => setWord(undefined), ms); };
  useEffect(() => { if (v.end) { room.play(v.end.page.wrong ? 'lose' : 'win'); if (v.end.page.good) room.play('crowd'); } }, [!!v.end]);
  const ring = async (arg: Record<string, unknown>) => { const r = await go<{ t?: string; caught?: boolean }>(arg, 'ask'); if (r?.caught) { room.play('gavel'); quake(); cut('Somebody told both of them'); } };
  const print = async () => { if (!lead) return; cut('Print it', 1500); await go({ do: 'print', lead, rest: rest.filter((f) => f !== lead), hide }, 'gavel'); };
  const put = (f: string) => { room.play('page'); if (lead === f) { const next = rest.find((x) => x !== f); setLead(next); setRest(rest.filter((x) => x !== f)); return; } if (!lead) { setLead(f); setRest([...rest, f]); return; } setRest(rest.includes(f) ? rest.filter((x) => x !== f) : [...rest, f]); };
  const base = { title: v.label, sub: `${v.paper}, ${v.year}`, busy, className: 'nd', strip: <StPips label="Calls before it goes to print" n={v.end ? 0 : v.left} of={Math.max(v.all, v.left)} />, end: v.end ? 'In the morning' : <>It’s <b>{v.clock}</b>, and it goes to print at one</>, over: word && <StWord>{word}</StWord> };
  if (v.end) return <Stage {...base} view="end" set={<><Newsroom clock="7.00" /><div className="nd-proof"><Front f={v.end.page} paper={v.paper} /></div></>} table="" foot={{ go: { label: 'Go home to bed', on: () => void home() } }}><StTold>{v.end.t}</StTold>{v.end.marks.map((m) => <StCame key={m.t} good={m.good}>{`${m.t}.`}</StCame>)}</Stage>;
  const facts = v.facts, top = facts.find((f) => f.f === lead), under = facts.filter((f) => f.f !== lead && rest.includes(f.f)), first = (k: string) => v.refs[v.cast.find((x) => x.k === k)!.id]?.first, ask = facts.filter((f) => f.f !== 'prize' && !c.heard.some((h) => h.f === f.f) && !c.dry.includes(f.f));
  const proof = { n: 0, d: v.day, good: false, sold: 0, wrong: undefined, head: top?.head ?? '', year: v.year, under: under.map((f) => f.head), lines: [top, ...under].flatMap((f) => (f ? [f.line] : [])) };
  return (
    <Stage {...base} view={`${tab}${tab === 'ring' ? c.k : ''}`}
      set={<><Newsroom clock={v.clock} />{tab === 'ring' ? <StSeats label="Who might pick up" on={c.id} onPick={(id) => { room.play('ask'); setOn(v.cast.find((x) => x.id === id)!.k); }} list={v.cast.map((x) => ({ p: v.refs[x.id], mood: x.done ? 'calm' : x.heard.length ? 'warm' : 'wary', note: x.done ? `That’s all ${v.refs[x.id]?.sex === 'f' ? 'she' : 'he'} knows` : x.heard.length ? `Told you ${x.heard.length === 1 ? 'one thing' : `${MANY[x.heard.length] ?? 'many'} things`}` : 'You haven’t rung' }))} />
        : <div className={`nd-proof${top ? '' : ' bare'}`}><Front f={proof} paper={v.paper} /></div>}</>}
      table={tab === 'ring' ? <><Telephone />{facts.length > 0 && <StCard>{facts.length === 1 ? 'One thing' : `${cap1(MANY[facts.length] ?? 'many')} things`} written down</StCard>}</> : ''}
      foot={tab === 'page' ? { go: { label: 'Send it to be printed', off: !lead && 'Nothing at the top of it yet', on: () => void print() } } : undefined}>
      <Tabs label="The desk" on={tab} set={(k) => { room.play('blip', 260); setTab(k); }} list={[{ key: 'ring', label: 'The telephone' }, { key: 'page', label: 'The front page' }]} />
      {tab === 'ring' ? <>
        <header><h3>{p?.first} {p?.last}</h3><p className="nd-who">{typo(c.label)}</p></header>
        {!c.heard.length && !mine && <StSaid who="How it came in">{`"${v.wire}"`}</StSaid>}
        {c.heard.map((h, i) => <div key={h.f} className="nd-heard"><StCame label={cap1(facts.find((q) => q.f === h.f)?.ask ?? '')}>{typo(h.t)}{h.how && <p><i>{typo(h.how)}</i></p>}</StCame>{!h.how && <button type="button" className="btn" disabled={busy || !v.left} onClick={() => void ring({ do: 'how', who: c.k, f: h.f })}>{i ? '“How do you know?”' : <W k="prhow">“How do you know?”</W>}</button>}</div>)}
        {mine && !c.heard.some((h) => h.t === mine || h.how === mine) && <StCame>{mine}</StCame>}
        {!c.done && <StAnswers keys={false}><StAnswer say={c.heard.length ? '“What else have you got?”' : `Ring ${p?.first}`} hint="It takes about half an hour." off={late} busy={busy} onPick={() => void ring({ do: 'ring', who: c.k })} /></StAnswers>}
        {ask.length > 0 && <><div className="tab-label"><span>ASK {p?.sex === 'f' ? 'HER' : 'HIM'} ABOUT</span></div><StAnswers label="Ask about" cols={2} keys={false}>{ask.map((f) => <StAnswer key={f.f} say={f.ask} off={late} busy={busy} onPick={() => void ring({ do: 'ring', who: c.k, f: f.f })} />)}</StAnswers></>}
      </> : <>
        {v.last && ['friend', 'v', 'desk'].includes(v.last.who) && <StCame>{v.last.t}</StCame>}
        {side?.state === 'offered' && <><StCame label="He’s made you an offer">{`${vp?.first} would pay you ${money(side.money ?? 0)}. There’d be something about a flower show there instead.`}</StCame><StAnswers keys={false}><StAnswer say="Take it" hint="Nobody would know, except for the two of you." hard sure="Put the telephone down, and go home?" busy={busy} onPick={() => void go({ do: 'sell' }, 'page').then(() => home())} /></StAnswers></>}
        {!facts.length && <p>There’s nothing to put on it yet. Ring somebody.</p>}
        {facts.length > 0 && <div className="tab-label"><span><W k="prlead">WHAT GOES ON IT</W></span></div>}
        {facts.map((f) => { const inn = lead === f.f || rest.includes(f.f); return <article key={f.f} className={`nd-fact${inn ? ' in' : ''}`}>
          <button type="button" className="put" aria-pressed={inn} onClick={() => put(f.f)}><b>{typo(f.head)}</b><span>{typo(f.line)}</span></button>
          <footer><span>{f.f === 'prize' ? 'You worked it out' : <><W k="prtwo">{f.by.length === 1 ? 'One person' : `${f.by.length} people`}</W>{`: ${f.by.map(first).join(', ')}`}</>}</span>
            {inn && lead !== f.f && <button type="button" className="plink" onClick={() => { room.play('page'); setLead(f.f); }}>Put it at the top</button>}{inn && f.names && <button type="button" className="plink" aria-pressed={hide.includes(f.f)} onClick={() => setHide(hide.includes(f.f) ? hide.filter((x) => x !== f.f) : [...hide, f.f])}><W k="prhide">{hide.includes(f.f) ? 'Put the name back' : 'Leave the name out'}</W></button>}{v.friend && f.f !== 'prize' && <button type="button" className="plink" disabled={busy} onClick={() => void ring({ do: 'friend', f: f.f })}><W k="prfriends">Ask {v.refs[v.friend.id]?.first}</W></button>}</footer>
        </article>; })}
        {facts.length > 0 && <StAnswers keys={false}>
          {side && !side.state && <StAnswer say={<W k="prside">{`Ring ${vp?.first} ${vp?.last}, and ask for ${vp?.sex === 'f' ? 'her' : 'his'} side of it`}</W>} hint={`Who ${side.label}. It takes one call.`} off={late} busy={busy} onPick={() => void ring({ do: 'side' })} />}
          {!v.held && <StAnswer say={<W k="prhold">Hold it until tomorrow</W>} hint={`Five more calls. ${v.rival} might have it by then.`} busy={busy} onPick={() => void ring({ do: 'hold' })} />}</StAnswers>}
      </>}
    </Stage>
  );
}
const Telephone = () => <svg className="nd-phone" viewBox="0 0 120 70" aria-hidden="true"><path d="M22 66Q22 34 44 30H76Q98 34 98 66Z" fill="var(--pic-black)" stroke="var(--pic-stone)" strokeWidth="2" /><path d="M10 24Q10 8 30 8H90Q110 8 110 24V32H88V22H32V32H10Z" fill="var(--pic-black)" stroke="var(--pic-stone)" strokeWidth="2" /><circle cx="60" cy="48" r="13" fill="var(--pic-cloth)" stroke="var(--pic-stone)" strokeWidth="2" /><circle cx="60" cy="48" r="5" fill="var(--pic-black)" /></svg>;
