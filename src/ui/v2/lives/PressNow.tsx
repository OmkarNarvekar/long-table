// The night desk. There's a telephone, with five people on the other end of it, and there's a page with nothing on it. He goes back and forth
// between the two until it's one o'clock.
import { useEffect, useState } from 'react';
import type { PRESS } from '../../../sim/v2/lives/press/press';
import { money, typo } from '../../components';
import { W } from '../bits';
import { room } from '../court/sound';
import { Face, Opt, Paras, Top, type Play } from './Now';
import { Front } from './Press';

type V = NonNullable<ReturnType<typeof PRESS.now>>;
export function Night({ v, go, home, busy, pace, snd }: Play<V>) {
  const [tab, setTab] = useState<'ring' | 'page'>('ring'), [on, setOn] = useState(v.cast[0]?.k), [lead, setLead] = useState<string>(), [rest, setRest] = useState<string[]>([]), [hide, setHide] = useState<string[]>([]), [word, setWord] = useState<[string, string]>(), [sell, setSell] = useState(false);
  const c = v.cast.find((x) => x.k === on) ?? v.cast[0], p = v.refs[c.id], mine = v.last && v.last.who === c.k, side = v.side, vp = side && v.refs[side.id];
  const cut = (a: string, b: string, ms = 1900) => { setWord([a, b]); setTimeout(() => setWord(undefined), ms); };
  useEffect(() => { if (v.end) { room.play(v.end.page.wrong ? 'lose' : 'win'); if (v.end.page.good) room.play('crowd'); } }, [!!v.end]);
  const ring = async (arg: Record<string, unknown>) => { const r = await go<{ t?: string; caught?: boolean }>(arg, 'ask'); if (r?.caught) { room.play('gavel'); pace.current.quake(); cut('Somebody told both of them', v.label); } };
  const print = async () => { if (!lead) return; cut('Print it', v.paper, 1500); await go({ do: 'print', lead, rest: rest.filter((f) => f !== lead), hide }, 'gavel'); };
  if (word) return <div className="ct-full dark bk-cut"><div><div className="ct-words bk-words" role="status"><small>{typo(word[1])}</small><span>{typo(word[0])}</span></div></div></div>;
  if (v.end) return <><Top title="In the morning" sub={`${v.paper}, ${v.year}`} snd={snd} /><div className="bk-scroll bk-after"><Front f={v.end.page} paper={v.paper} /><Paras t={v.end.t} /><ul className="bk-gains pr-marks">{v.end.marks.map((m) => <li key={m.t} className={m.good ? '' : 'bad'}>{typo(m.t)}.</li>)}</ul><button className="ct-go" disabled={busy} onClick={() => void home()}>Go home to bed</button></div></>;
  const put = (f: string) => { room.play('page'); if (lead === f) { setLead(rest.find((x) => x !== f)); setRest(rest.filter((x) => x !== f)); return; } if (!lead) { setLead(f); setRest([...rest, f]); return; } setRest(rest.includes(f) ? rest.filter((x) => x !== f) : [...rest, f]); };
  return <>
    <Top title={v.clock} sub={v.label} snd={snd} />
    <div className="lv-purse"><span>{v.left ? <>Calls before it goes to print</> : <>There&apos;s no more time to ring anybody</>}</span><span className="pips" aria-label={`${v.left} calls left`}>{Array.from({ length: Math.max(v.all, v.left) }, (_, i) => <i key={i} className={i < v.left ? 'on' : ''} />)}</span></div>
    <div className="pr-tabs" role="tablist"><button role="tab" aria-selected={tab === 'ring'} onClick={() => setTab('ring')}>The telephone</button><button role="tab" aria-selected={tab === 'page'} onClick={() => setTab('page')}>The front page{v.facts.length ? ` (${v.facts.length})` : ''}</button></div>
    {tab === 'ring' ? <>
      <div className="pr-line" role="tablist">{v.cast.map((x) => <button key={x.k} role="tab" aria-selected={x.k === c.k} aria-label={`${v.refs[x.id]?.first} ${v.refs[x.id]?.last}, ${x.label}`} onClick={() => { room.play('ask'); setOn(x.k); }}><Face p={v.refs[x.id]} mood={x.done ? 'calm' : x.heard.length ? 'warm' : 'wary'} size={56} /><span className="dots">{x.heard.map((h) => <i key={h.f} />)}</span></button>)}</div>
      <div className="bk-scroll" key={c.k}>
        <p className="lv-who"><b>{p?.first} {p?.last}</b> {typo(c.label)}.</p>
        {!c.heard.length && !mine && <p className="lv-says">{typo(`"${v.wire}"`)}</p>}
        {c.heard.map((h) => { const f = v.facts.find((q) => q.f === h.f); return <div key={h.f} className={`lv-heard${mine && v.last!.t === h.t ? ' new' : ''}`}><small>{typo(f?.ask ?? '')}</small>{typo(h.t)}{h.how ? <em className="how">{typo(h.how)}</em> : <button className="pr-how" disabled={busy || !v.left} onClick={() => void ring({ do: 'how', who: c.k, f: h.f })}>&ldquo;How do you know?&rdquo;</button>}</div>; })}
        {mine && !c.heard.some((h) => h.t === v.last!.t || h.how === v.last!.t) && <p className="lv-heard new" role="status">{typo(v.last!.t)}</p>}
        {!c.done && <Opt l={c.heard.length ? 'What else have you got?' : 'Ring them'} h={v.left ? 'It takes about half an hour.' : 'It\'s too late.'} off={busy || !v.left} act={() => void ring({ do: 'ring', who: c.k })} />}
        {v.facts.some((f) => !c.heard.some((h) => h.f === f.f) && !c.dry.includes(f.f) && f.f !== 'prize') && <div className="lv-asks"><span>Ask about</span>{v.facts.filter((f) => f.f !== 'prize' && !c.heard.some((h) => h.f === f.f) && !c.dry.includes(f.f)).map((f) => <button key={f.f} disabled={busy || !v.left} onClick={() => void ring({ do: 'ring', who: c.k, f: f.f })}>{typo(f.ask)}</button>)}</div>}
        <p className="small muted pr-note"><W k="prhow">Why ask how they know?</W></p>
      </div></> : <>
      <div className="bk-scroll">
        {v.last && (v.last.who === 'friend' || v.last.who === 'v' || v.last.who === 'desk') && <p className="lv-heard new" role="status">{typo(v.last.t)}</p>}
        {side?.state === 'offered' && <div className="lv-offer"><h2>{typo(`${vp?.first} would pay you ${money(side.money ?? 0)}`)}</h2><p>There’d be something about a flower show there instead.</p><Opt l={sell ? 'Yes. Put the telephone down, and go home.' : 'Take it'} h="Nobody would know, except for the two of you." off={busy} act={() => { if (sell) void go({ do: 'sell' }, 'page').then(() => home()); else setSell(true); }} /></div>}
        {!v.facts.length && <p className="bd-say">There’s nothing to put on it yet. Ring somebody.</p>}
        {v.facts.map((f) => { const top = lead === f.f, inn = top || rest.includes(f.f); return <article key={f.f} className={`pr-fact${inn ? ' in' : ''}${top ? ' top' : ''}`}>
          <button className="put" aria-pressed={inn} onClick={() => put(f.f)}><b>{typo(f.head)}</b><small>{typo(f.line)}</small></button>
          <div className="foot"><span>{f.f === 'prize' ? 'You worked it out' : <><W k="prtwo">{f.by.length === 1 ? 'One person' : `${f.by.length} people`}</W>{`: ${f.by.map((k) => v.refs[v.cast.find((x) => x.k === k)!.id]?.first).join(', ')}`}</>}</span>
            <span className="does">{inn && !top && <button onClick={() => { room.play('page'); setLead(f.f); }}>Put it at the top</button>}{inn && f.names && <button aria-pressed={hide.includes(f.f)} onClick={() => setHide(hide.includes(f.f) ? hide.filter((x) => x !== f.f) : [...hide, f.f])}>{hide.includes(f.f) ? 'The name is out' : 'Leave the name out'}</button>}{v.friend && f.f !== 'prize' && <button disabled={busy} onClick={() => void ring({ do: 'friend', f: f.f })}>Ask {v.refs[v.friend.id]?.first}</button>}</span></div>
        </article>; })}
        <p className="small muted pr-note"><W k="prlead">What goes at the top?</W> {v.facts.some((f) => f.names) && <W k="prhide">What if I leave the name out?</W>} {v.friend && <W k="prfriends">Who is {v.refs[v.friend.id]?.first}?</W>}</p>
        {side && !side.state && v.facts.length > 0 && <Opt l={<><W k="prside">Ring {vp?.first} {vp?.last}</W>, and ask for his side of it</>} h={typo(`Who ${side.label}. It takes one call.`)} off={busy || !v.left} act={() => void ring({ do: 'side' })} />}
        {!v.held && v.facts.length > 0 && <Opt l={<W k="prhold">Hold it until tomorrow</W>} h={typo(`Five more calls. ${v.rival} might have it by then.`)} off={busy} act={() => void ring({ do: 'hold' })} />}
      </div>
      <div className="bk-foot"><button className="ct-go" disabled={busy || !lead} onClick={() => void print()}>{lead ? 'Send it to be printed' : 'Choose what goes on it'}</button></div></>}
  </>;
}
