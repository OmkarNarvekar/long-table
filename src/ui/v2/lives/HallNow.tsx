// A strike, a week at a time. The owner is at his window, and the street where the men live is under it. The lamps go out one house at a
// time, or they don't, and all that there is to go on is what people have been seen doing.
import { useEffect, useState } from 'react';
import type { HALL } from '../../../sim/v2/lives/hall/hall';
import type { Mood } from '../../../sim/face';
import { Hover, money, typo } from '../../components';
import { Seg } from '../../kit';
import { W } from '../bits';
import { Stage, StAnswer, StAnswers, StBar, StCame, StPips, StTold, StWord } from '../stage/Stage';
import { room } from '../../stage/room';
import { Portrait } from '../../portrait';
import type { PersonRef } from '../../../sim/viewtypes';
import type { Play } from './Now';
import { Stamped } from './scene';
import './lives.css';

type V = NonNullable<ReturnType<typeof HALL.now>>;
const FACE = (n: number): Mood => (n > 66 ? 'warm' : n > 45 ? 'calm' : n > 28 ? 'wary' : 'afraid');
const WORD: Record<string, string> = { won: 'He gave in', met: 'Back on Monday', broke: 'They went in', ruined: 'It has shut' };
const HAVE = ['', 'Hungry', 'Very hungry'];
const At = ({ p, mood, size }: { p?: PersonRef; mood: Mood; size: number }) => (p ? <Portrait p={p.face ? { ...p, face: { ...p.face, mood } } : p} size={size} live /> : null);
/** The works, with its chimneys, and his one lit window over the gate. */
const Works = ({ cold }: { cold: boolean }) => (
  <svg className="hl-works" viewBox="0 0 900 400" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <rect width="900" height="400" fill="var(--pic-dusk)" /><circle cx="806" cy="62" r="20" fill="var(--pic-cloth)" />
    {[92, 176, 712].map((x, i) => <g key={x}><path d={`M${x} ${60 + i * 22}H${x + 34}L${x + 42} 400H${x - 8}Z`} fill="var(--pic-line)" /><path d={`M${x - 5} ${54 + i * 22}H${x + 39}V${66 + i * 22}H${x - 5}Z`} fill="var(--pic-stone)" />{!cold && <path d={`M${x + 16} ${50 + i * 22}q-22-18 4-34q22-14 4-30`} fill="none" stroke="var(--pic-stone)" strokeWidth="9" opacity=".5" />}</g>)}
    <path d="M0 400V190L70 150V190L140 150V190L210 150V190H270V120H630V190L700 150V190L770 150V190L840 150V190H900V400Z" fill="var(--pic-coal)" /><path d="M262 112H638V124H262Z" fill="var(--pic-line)" />
    {[24, 94, 164, 654, 724, 794, 850].map((x) => <path key={x} d={`M${x} 226H${x + 40}V296H${x}ZM${x + 20} 226V296M${x} 261H${x + 40}`} fill="var(--pic-soot)" stroke="var(--pic-line)" strokeWidth="3" />)}
    <path d="M0 330H900" stroke="var(--pic-line)" strokeWidth="4" /><path d={Array.from({ length: 45 }, (_, i) => `M${i * 20 + 8} 322V400`).join('')} stroke="var(--pic-line)" strokeWidth="3" />
  </svg>
);
export function Strike({ v, go, home, busy, quake }: Play<V>) {
  const [said, setSaid] = useState<string>(), [on, setOn] = useState<number>(), [word, setWord] = useState<string>(), p = on !== undefined ? v.leads.find((l) => l.id === on && l.out) : undefined, who = p && v.refs[p.id], boss = v.refs[v.owner.id], good = v.end?.k === 'won' || v.end?.k === 'met';
  useEffect(() => { if (!v.end) return undefined; room.music(''); room.play(good ? 'win' : 'lose'); if (v.end.k === 'won') room.play('crowd'); setWord(WORD[v.end.k]); const t = setTimeout(() => setWord(undefined), 1700); return () => clearTimeout(t); }, [!!v.end]);
  const act = async (arg: Record<string, unknown>, noise = 'ask') => { const r = await go<{ t?: string; ok?: boolean }>(arg, noise); if (r?.t) setSaid(r.t); else if (arg.do !== 'soup') setSaid(undefined); if (r?.ok === false) { room.play('fall'); quake(); } };
  const weeks = v.weeks < 0.95 ? 'not a week' : v.weeks > 9 ? 'plenty of weeks' : `about ${Math.round(v.weeks)} ${Math.round(v.weeks) === 1 ? 'week' : 'weeks'}`, late = v.evenings ? undefined : 'You’ve been out every night this week.';
  const street = <div className="hl-street"><Works cold={!v.end} />
    <div className="hl-boss"><At p={boss} mood={v.end ? (good ? 'grief' : 'haughty') : v.offer ? 'wary' : 'hard'} size={300} /><span><b>{boss?.first} {boss?.last}</b><Hover tip={<div>{typo(v.natureTip)}</div>}>{typo(v.nature ?? 'You don’t know what he’s like')}</Hover></span></div>
    <div className="hl-row" role="group" aria-label={`The ones that the others listen to. ${v.share}% are still out`}>{v.leads.map((x) => (v.end?.k === 'broke' ? { ...x, out: false } : x)).map((l) => <button key={l.id} type="button" className={`hl-house${l.out ? '' : ' in'}${(on === l.id && l.out) || v.blow?.who === l.id ? ' on' : ''}`} disabled={!l.out || !!v.end || !!v.blow} aria-pressed={on === l.id && l.out} aria-label={`${v.refs[l.id]?.first}. ${l.out ? l.word : 'Went in'}`} onClick={() => { room.play('ask'); setSaid(undefined); setOn(on === l.id ? undefined : l.id); }}>
      <i className="roof" /><i className="up" /><span className="pane">{l.out && <At p={v.refs[l.id]} mood={FACE(l.nerve)} size={150} />}</span><span className={`tr${l.nerve < 30 ? ' low' : ''}`} title={l.out ? l.word : undefined}><i style={{ width: `${l.out ? l.nerve : 0}%` }} /></span><b>{v.refs[l.id]?.first}</b><small>{l.out ? `and ${l.n} more` : 'Gone in'}</small></button>)}</div></div>;
  const base = { title: 'The strike', sub: `${v.name}, week ${v.week}. You asked for ${v.ask.charAt(0).toLowerCase()}${v.ask.slice(1)}`, busy, className: 'hl', tall: true, end: !v.end && <><b>{v.share}%</b> <W k="haout">still out</W></>, strip: <><StPips round label={<W k="haevenings">Your evenings</W>} n={v.evenings} of={3} /><StBar label={<W k="hatin">The tin</W>} n={v.weeks * 11} low={v.weeks < 1.2} word={`${money(v.tin)}, ${weeks}`} /></> };
  if (v.end) return <Stage {...base} view="end" set={<>{street}<Stamped good={good}>{WORD[v.end.k]}</Stamped></>} over={word && <StWord good={good}>{word}</StWord>} foot={{ go: { label: 'Put the chairs away', on: () => void home() } }}><StTold>{v.end.t}</StTold>{v.end.marks.map((m) => <StCame key={m}>{`${m}.`}</StCame>)}</Stage>;
  const b = v.blow;
  return (
    <Stage {...base} view={`${v.week}${b ? 'b' : ''}${on ?? ''}`} set={street} onEscape={() => setOn(undefined)}
      foot={b ? undefined : { go: { label: 'Hold on for another week', on: () => { setOn(undefined); void act({ do: 'friday' }, 'shut'); } }, quiet: p ? { label: 'Back to the street', on: () => setOn(undefined) } : undefined, walk: { label: 'Call it off', sure: 'Send them all back in, for nothing?', tip: 'They’d all be back at work on Monday, and nothing would have changed.', on: () => void act({ do: 'off' }, 'fall') } }}>
      {said && <StCame>{said}</StCame>}
      {b ? <><StTold>{b.t}</StTold><StAnswers label="What to do">{b.opts.map((o) => <StAnswer key={o.key} say={o.label} hint={o.hint} off={o.off && 'There isn’t enough.'} busy={busy} onPick={() => void act({ do: 'blow', key: o.key }, 'page')} />)}</StAnswers></>
      : p && who ? <><header><h3>{who.first} {who.last}</h3></header><StTold>{`${p.word}.${p.hungry ? ` ${HAVE[p.hungry]}.` : ''}`}</StTold><p>{p.n} people do what {who.sex === 'f' ? 'she' : 'he'} does.</p>
        <StAnswers><StAnswer say={`Sit in ${who.first}’s kitchen`} hint="It would keep them out there for about two weeks more." off={p.seen ? 'You’ve been there this week.' : late} busy={busy} onPick={() => void act({ do: 'visit', id: p.id })} /></StAnswers></>
      : <>{!said && <StTold>{`${v.clue}${v.clue2 ? `\n\n${v.clue2}` : ''}`}</StTold>}
        {v.offer && <><StCame label="He’s offered you something">{typo(v.offer.t)} It’s about <b className="hl-pay">{v.offer.pay}%</b> of what you asked for.</StCame><StAnswers keys={false}><StAnswer say="Take it" hint="They’d be back in on Monday." busy={busy} onPick={() => void act({ do: 'take' }, 'gavel')} /></StAnswers></>}
        <div className="tab-label"><span>IN THE EVENING</span></div>
        {v.week === 1 && !!v.evenings && <p>Choose a house, to go and see them at home.</p>}
        <StAnswers keys={false} label="In the evening"><StAnswer say="Stand in the dark, and watch his gate" hint="You’d find out how he’s really doing." off={late} busy={busy} onPick={() => void act({ do: 'gate' })} /></StAnswers>
        <div className="tab-label"><span><W k="hathursday">ON THURSDAY, IN THE HALL</W></span></div>
        {v.voices.length ? <StAnswers label="What to say to them">{v.voices.map((x) => <StAnswer key={x.key} say={x.label} hint={x.hint} busy={busy} onPick={() => void act({ do: 'meet', key: x.key }, 'crowd')} />)}</StAnswers> : <p>You’ve said it.</p>}
        <div className="tab-label"><span><W k="hasoupnow">SOUP ON FRIDAY</W></span><span>{v.soupCost[v.soup] ? `${money(v.soupCost[v.soup])} a week` : 'Nothing'}</span></div><Seg label="Soup" on={v.soup} set={(k) => void act({ do: 'soup', key: k }, 'page')} list={[{ k: 'full', l: 'Everybody eats' }, { k: 'half', l: 'The children eat' }, { k: 'none', l: 'Nobody does' }]} /></>}
    </Stage>
  );
}
