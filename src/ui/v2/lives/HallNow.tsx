// A strike, a week at a time. The line stands along the gate, and it gets shorter, or it doesn't. He's at the window, and all that there is to
// go on is what he's been seen doing.
import { useEffect, useState } from 'react';
import type { HALL } from '../../../sim/v2/lives/hall/hall';
import type { Mood } from '../../../sim/face';
import { Hover, money, typo } from '../../components';
import { W } from '../bits';
import { room } from '../court/sound';
import { Face, Opt, Paras, Top, type Play } from './Now';

type V = NonNullable<ReturnType<typeof HALL.now>>;
const FACE = (n: number): Mood => (n > 66 ? 'warm' : n > 45 ? 'calm' : n > 28 ? 'wary' : 'afraid');
const WORD: Record<string, string> = { won: 'He gave in', met: 'Back on Monday', broke: 'They went in', ruined: 'It has shut' };
const HAVE = ['', 'Hungry', 'Very hungry'];
export function Strike({ v, go, home, busy, pace, snd }: Play<V>) {
  const [said, setSaid] = useState<string>(), [on, setOn] = useState<number>(), [word, setWord] = useState<string>(), [sure, setSure] = useState(false), out = v.leads.filter((l) => l.out), p = on !== undefined ? v.leads.find((l) => l.id === on) : undefined;
  useEffect(() => { if (v.end) { room.music(''); const good = v.end.k === 'won' || v.end.k === 'met'; room.play(good ? 'win' : 'lose'); if (v.end.k === 'won') room.play('crowd'); setWord(WORD[v.end.k]); const t = setTimeout(() => setWord(undefined), 1700); return () => clearTimeout(t); } }, [!!v.end]);
  const act = async (arg: Record<string, unknown>, noise = 'ask') => { setSure(false); const r = await go<{ t?: string; ok?: boolean }>(arg, noise); if (r?.t) setSaid(r.t); else if (arg.do === 'friday') setSaid(undefined); if (r?.ok === false) { room.play('fall'); pace.current.quake(); } };
  if (word) return <div className="ct-full dark bk-cut"><div><div className={`ct-words bk-words${v.end?.k === 'won' || v.end?.k === 'met' ? '' : ' bad'}`} role="status"><span>{word}</span></div></div></div>;
  if (v.end) return <><Top title={WORD[v.end.k]} sub={`${v.name}, ${v.year}`} snd={snd} /><div className="bk-scroll bk-after"><Paras t={v.end.t} /><ul className="bk-gains">{v.end.marks.map((m) => <li key={m}>{typo(m)}.</li>)}</ul><button className="ct-go" disabled={busy} onClick={() => void home()}>Put the chairs away</button></div></>;
  const low = v.weeks < 1.2;
  return <>
    <Top title={`Week ${v.week}`} sub={`${v.name}. You asked for: ${v.ask.charAt(0).toLowerCase()}${v.ask.slice(1)}`} snd={snd} />
    <div className="lv-gate">
      <div className="boss"><Face p={v.refs[v.owner.id]} mood={v.offer ? 'wary' : 'hard'} size={70} /><div><b>{v.refs[v.owner.id]?.last}</b> <Hover tip={v.natureTip}>{v.nature ?? 'You don\'t know what he\'s like'}</Hover><p>{typo(v.clue)}{v.clue2 ? ` ${typo(v.clue2)}` : ''}</p></div></div>
      <ol className="line" aria-label={`${v.share} in every hundred are still out`}>{v.leads.map((l) => <li key={l.id} className={l.out ? (on === l.id ? 'on' : '') : 'in'}><button disabled={!l.out} aria-pressed={on === l.id} aria-label={`${v.refs[l.id]?.first}. ${l.out ? l.word : 'Went in'}`} onClick={() => { room.play('ask'); setOn(on === l.id ? undefined : l.id); }}><Face p={v.refs[l.id]} mood={l.out ? FACE(l.nerve) : 'grief'} size={52} /><span className={`bd-bar${l.nerve < 30 ? ' low' : ''}`}><i style={{ width: `${l.out ? l.nerve : 0}%` }} /></span><small>{l.out ? l.n : 'gone in'}</small></button></li>)}</ol>
      <div className="tin"><span><W k="hatin">The tin</W> <b className={low ? 'low' : ''}>{money(v.tin)}</b> <small>{v.weeks < 0.95 ? 'not a week' : `${v.weeks > 9 ? 'plenty of weeks' : `about ${Math.round(v.weeks)} ${Math.round(v.weeks) === 1 ? 'week' : 'weeks'}`}`}</small></span><span><W k="haout">Still out</W> <b className={v.share < 60 ? 'low' : ''}>{v.share}%</b></span></div>
    </div>
    <div className="bk-scroll">
      {said && <p className="lv-heard new" role="status">{typo(said)}</p>}
      {v.blow ? <div className="bd-snag">{v.blow.who !== undefined && v.refs[v.blow.who] && <Face p={v.refs[v.blow.who]} size={84} />}<h2>On Monday</h2><p>{typo(v.blow.t)}</p>{v.blow.opts.map((o) => <Opt key={o.key} l={typo(o.label)} h={typo(o.off ? 'There isn\'t enough.' : o.hint)} off={busy || o.off} act={() => void act({ do: 'blow', key: o.key }, 'page')} />)}</div> : <>
        {v.offer && <div className="lv-offer"><h2>He’s offered you something</h2><p>{typo(v.offer.t)}</p><p>It's about <b>{v.offer.pay} in every hundred</b> of what you asked for.</p><Opt l="Take it" h="They'd be back in on Monday." off={busy} act={() => void act({ do: 'take' }, 'gavel')} /></div>}
        <div className="lv-part"><b><W k="haevenings">Your evenings</W></b><span className="pips">{[0, 1, 2].map((i) => <i key={i} className={i < v.evenings ? 'on' : ''} />)}</span></div>
        {p && p.out ? <Opt l={`Sit in ${v.refs[p.id]?.first}'s kitchen`} h={`${p.word}. ${p.hungry ? `${HAVE[p.hungry]}. ` : ''}${p.seen ? 'You\'ve been there this week.' : `${p.n} people do what ${v.refs[p.id]?.sex === 'f' ? 'she' : 'he'} does.`}`} off={busy || !v.evenings || p.seen} act={() => void act({ do: 'visit', id: p.id })} /> : <p className="bd-say">{v.evenings ? 'Press somebody in the line, to go and see them at home.' : 'You\'ve been out every night this week.'}</p>}
        <Opt l="Stand in the dark, and watch his gate" h="You'd find out how he's really doing." off={busy || !v.evenings} act={() => void act({ do: 'gate' })} />
        <div className="lv-part"><b><W k="hathursday">On Thursday, in the hall</W></b></div>
        {v.voices.length ? v.voices.map((x) => <Opt key={x.key} l={typo(x.label)} h={typo(x.hint)} off={busy} act={() => void act({ do: 'meet', key: x.key }, 'crowd')} />) : <p className="bd-say">You’ve said it.</p>}
        <div className="lv-part"><b><W k="hasoupnow">Soup</W></b></div>
        <div className="lv-soup">{(['full', 'half', 'none'] as const).map((k) => <button key={k} aria-pressed={v.soup === k} disabled={busy} onClick={() => void act({ do: 'soup', key: k }, 'page')}><b>{{ full: 'Everybody eats', half: 'The children eat', none: 'Nobody does' }[k]}</b><small>{v.soupCost[k] ? money(v.soupCost[k]) : 'Nothing'}</small></button>)}</div>
      </>}
    </div>
    {!v.blow && <div className="bk-foot"><button className="ct-go" disabled={busy} onClick={() => void act({ do: 'friday' }, 'shut')}>Hold on for another week</button><button className="bd-auto" disabled={busy} onClick={() => (sure ? void act({ do: 'off' }, 'fall') : setSure(true))}>{sure ? 'Send them all back in, for nothing?' : 'Call it off'}</button></div>}
  </>;
}
