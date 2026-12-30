// The room behind the microphone: a table on a Thursday, the evenings that are put on for whoever is listening, the reel played in court, and
// the pages that somebody gives him on a bench. The wall is the same one all the way through, and so is the picture on it.
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import type { tapeView } from '../../../sim/v2/tape/view';
import type { Page } from '../../../sim/v2/named';
import { typo } from '../../components';
import { W } from '../bits';
import { room } from '../../stage/room';
import { StAnswer, StAnswers, StCame, StCard, StPaper, StPips, StSaid, StSeats, StStamp, StTold, Stage, usePlay, Waiting, type Playing } from '../../stage/Stage';
import './tape.css';

type V = Page<NonNullable<ReturnType<typeof tapeView>>>;
type On<K extends V['on']> = Extract<V, { on: K }>;
type Has<K extends V['on']> = Omit<Playing<V>, 'v' | 'fresh'> & { v: On<K> };
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** The wall of the room. Once he knows what's behind the picture, so does whoever is looking. */
const Wall = ({ wire }: { wire?: boolean }) => (
  <svg className={`tp-wall${wire ? ' known' : ''}`} viewBox="0 0 900 700" preserveAspectRatio="xMidYMin slice" aria-hidden="true">
    <path d="M0 0H900V700H0Z" className="w" />
    {Array.from({ length: 11 }, (_, i) => <path key={i} d={`M${i * 90 - 34} 0V420`} className="p" />)}
    <path d="M0 420H900V700H0Z" className="d" /><path d="M0 420H900M0 432H900" className="r" />
    {Array.from({ length: 6 }, (_, i) => <path key={i} d={`M${i * 160 - 20} 458H${i * 160 + 110}V690H${i * 160 - 20}Z`} className="n" />)}
    {[170, 730].map((x) => <g key={x}><path d={`M${x - 150} 420L${x - 26} 92H${x + 26}L${x + 150} 420Z`} className="beam" /><path d={`M${x} 0V52M${x - 44} 92L${x - 20} 52H${x + 20}L${x + 44} 92Z`} className="l" /><ellipse cx={x} cy="93" rx="24" ry="6" className="bulb" /></g>)}
    <path d="M450 22L388 66M450 22L512 66" className="cord" /><circle cx="450" cy="21" r="4" className="nail" />
    {wire && <><rect x="543" y="196" width="24" height="42" rx="3" className="mike" /><path d="M548 206H562M548 213H562M548 220H562" className="grille" /><path d="M555 238C560 300 604 292 612 340S700 392 736 366S860 372 910 344" className="y" /></>}
    <path d="M362 66H538V286H362Z" className="f" /><path d="M374 78H526V274H374Z" className="f2" /><path d="M384 88H516V264H384Z" className="g" />
    <path d="M396 264C396 218 420 208 450 208S504 218 504 264Z" className="i" /><path d="M437 190H463V214L450 224L437 214Z" className="skin" /><path d="M450 118C424 118 420 144 422 162C424 184 436 200 450 200S476 184 478 162C480 144 476 118 450 118Z" className="skin" />
    <path d="M420 146C414 108 440 104 454 106C480 108 486 128 479 148C474 132 462 128 448 129C432 129 424 134 420 146Z" className="i" /><path d="M428 176C438 168 446 172 450 175C454 172 462 168 472 176C464 184 456 180 450 179C444 180 436 184 428 176Z" className="i" />
    <path d="M430 152H443M457 152H470" className="eye" /><path d="M437 214L450 226L463 214L456 244H444Z" className="shirt" />
  </svg>);
/** Two reels, and the tape that goes from one to the other, standing on the table. */
const Machine = ({ on, full = 0.5, bare }: { on: boolean; full?: number; bare?: boolean }) => (<>
  {!bare && <svg className="tp-court" viewBox="0 0 900 700" preserveAspectRatio="xMidYMin slice" aria-hidden="true"><path className="w" d="M0 0H900V700H0Z" />{Array.from({ length: 6 }, (_, i) => <path key={i} className="n" d={`M${i * 160 - 20} 40H${i * 160 + 110}V300H${i * 160 - 20}ZM${i * 160 - 20} 336H${i * 160 + 110}V680H${i * 160 - 20}Z`} />)}<path className="n" d="M0 14H900M0 318H900" /></svg>}
  <svg className={`tp-reel${on ? ' on' : ''}`} viewBox="0 0 900 640" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
    <path d="M96 60H804Q826 60 826 82V640H74V82Q74 60 96 60Z" className="case" /><path d="M104 88H796V468H104Z" className="deck" />
    <path d="M286 446L400 446M500 446L614 446M400 446H500" className="tape" />
    {[[286, 1 - full], [614, full]].map(([x, n]) => <g key={x} transform={`translate(${x} 270)`}><circle r="168" className="rim" /><circle r={64 + n * 88} className="wound" /><g className="turn"><path d="M0 -158V-46M137 79L40 23M-137 79L-40 23" className="spoke" /><circle r="42" className="hub" /><circle r="11" className="pin" /></g></g>)}
    <path d="M404 408H496V464H404Z" className="head" />
    {[150, 230, 310, 390, 470].map((x, i) => <rect key={x} x={x} y="504" width="62" height="38" rx="3" className={`key${i === 1 && on ? ' down' : ''}`} />)}
    <rect x="600" y="492" width="170" height="66" className="dial" /><path d={on ? 'M685 554L728 504' : 'M685 554L624 512'} className="hand" /><circle cx="792" cy="526" r="8" className={on ? 'light' : 'pin'} />
  </svg></>);
/** Words that arrive the way that somebody typed them. */
function Typed({ t, onDone }: { t: string; onDone?: () => void }) {
  const [n, setN] = useState(still() ? t.length : 0), done = useRef(onDone); done.current = onDone;
  useEffect(() => { if (still()) { setN(t.length); done.current?.(); return undefined; } setN(0); let i = 0; const id = setInterval(() => { i += 1; setN(i); if (i % 3 === 0) room.play('blip'); if (i >= t.length) { clearInterval(id); done.current?.(); } }, 26); return () => clearInterval(id); }, [t]);
  return <span onClick={() => { setN(t.length); done.current?.(); }}><span className="sr">{t}</span><span aria-hidden="true">{typo(t.slice(0, n))}<span className="tp-rest">{typo(t.slice(n))}</span></span></span>;
}

export function TapeOverlay() {
  const { v, fresh: _fresh, ...s } = usePlay<V>({ page: 'tape', act: 'tape' });
  if (v === undefined) return <Waiting />;
  if (!v) return null;
  return v.on === 'meeting' ? <Meeting v={v} {...s} /> : v.on === 'thursday' ? <Thursday v={v} {...s} /> : v.on === 'court' ? <Played v={v} {...s} /> : <Pages v={v} {...s} />;
}

const QUIET = new Set(['hand', 'wait']);
function Meeting({ v, go, busy }: Has<'meeting'>) {
  const r = v.refs, it = v.item, last = v.said[v.said.length - 1], next = () => void go({ do: 'on' }, 'page');
  const auto = v.over ? undefined : { on: () => void go({ do: 'auto' }), tip: 'You’ll say it all the way that you usually do, and whatever you say, you’ve said.', label: 'Get through it' };
  return (
    <Stage title="Thursday" sub={`${v.room}, ${v.year}`} view={`${v.n}${v.over ? 'c' : v.again ? 'a' : v.heard ? 'h' : ''}`} busy={busy} className="tp"
      strip={<StPips label="Still to be said" n={v.over ? 0 : v.of - v.n + (v.heard ? 0 : 1)} of={v.of} />} end={v.over ? 'The coffee' : undefined}
      set={<><Wall /><StSeats label="Who is at the table" on={it && !v.over ? it.man : undefined} list={v.men.map((m) => ({ p: r[m.id] }))} /></>}
      table={v.over ? <StCard>Seven coffees</StCard> : it ? <StCard>{typo(it.name)}</StCard> : ''}
      foot={{ go: v.over ? { label: 'Say goodnight', on: () => void go({ do: 'home' }, 'shut') } : v.heard && !v.again ? { label: v.n >= v.of ? 'Have the coffee' : 'The next thing', on: next } : undefined, leave: auto }}>
      {v.over ? <StTold>{'That’s everything.\n\nThe coffee has come, and somebody has started on the story about the priest and the goat. Everybody at this table has heard it, and they all want to hear it again.'}</StTold>
      : v.heard ? <>
        {last && <StSaid own who={last.hand ? undefined : 'You'}>{last.hand ? <i>{typo(last.t)}</i> : `"${last.t}"`}</StSaid>}
        {v.again ? <><StTold>{v.again.t}</StTold><StAnswers>
          <StAnswer say="Say it again, plainly." hint="Then everybody will know what you meant." busy={busy} onPick={() => void go({ do: 'again', key: 'plain' })} />
          <StAnswer say="“It doesn’t matter.”" hint="Go on to the next thing." busy={busy} onPick={() => void go({ do: 'again', key: 'no' })} />
          <StAnswer say="Say nothing, and look at who asked." hint="It’s probably nothing." busy={busy} onPick={() => void go({ do: 'again', key: 'look' }, 'heart')} />
        </StAnswers></> : <StCame good={v.heard.ok} label={v.heard.ok ? 'By the end of the week' : 'What came of it'}>{v.heard.t}</StCame>}
      </> : it && <>
        <StTold>{`${it.name}\n\n${it.about}`}</StTold>
        <div className="tab-label"><span><W k="tpways">HOW YOU PUT IT</W></span><span>to {r[it.man]?.first}</span></div>
        <StAnswers label="How you put it">{it.ways.map((w) => <StAnswer key={w.key} say={QUIET.has(w.key) ? <i>{typo(w.t)}</i> : `"${w.t}"`} hint={`${w.word}. ${w.hint}`} off={'off' in w && w.off ? w.hint : undefined} busy={busy} onPick={() => void go({ do: 'say', key: w.key }, w.key === 'hand' ? 'page' : 'ask')} />)}</StAnswers>
      </>}
    </Stage>
  );
}

const BADGE = { true: 'tptrue', dead: 'tpdead', lie: 'tplie', small: 'tpsmall' } as const;
function Thursday({ v, go, busy }: Has<'thursday'>) {
  const [on, setOn] = useState<number>(), r = v.refs, line = v.stage === 'who' || v.stage === 'guess' || v.stage === 'after' ? undefined : v.hand.find((h) => h.key === on && !h.at), says = (id: number) => (id === v.you ? 'You’ll say it' : `${r[id]?.first ?? 'Somebody'} will say it`), left = v.say - v.hand.filter((h) => h.at).length;
  const heard = Math.min(v.n - (v.stage === 'after' ? 0 : 1), v.of), who = [{ id: v.you }, ...v.men.filter((m) => m.id !== v.you)].filter((m) => r[m.id]);
  const base = { sub: `${v.room}, ${v.year}`, view: `${v.stage}${v.n}`, busy, className: 'tp', strip: <StPips label="Evenings to come" n={Math.max(0, v.of - heard)} of={v.of} /> };
  if (v.stage === 'who') return (
    <Stage {...base} title="Thursday" end="Before they come" table=""
      set={<><Wall wire /><StSeats label="Who is to know" on={v.told} onPick={(id) => void go({ do: 'tell', id }, 'ask')} list={v.men.map((m) => ({ p: r[m.id], note: v.told.includes(m.id) ? 'Knows' : 'Doesn’t know' }))} /></>}
      foot={{ go: { label: v.told.length ? 'Lay the table' : 'Tell nobody', hint: v.told.length ? undefined : 'You’d say it all yourself.', on: () => void go({ do: 'start' }, 'shut') } }}>
      <StTold>{'Who are you going to tell?\n\nThey all sit here on a Thursday. Whoever knows can be given a line to say. Whoever doesn’t will go on talking about whatever they like, and it’ll sound real, because it is.'}</StTold>
      <div className="tab-label"><span><W k="tptold">WHO KNOWS</W></span><span>{v.told.length} of {v.men.length}</span></div>
      {v.told.length ? <p>{v.told.map((id) => r[id]?.first).filter(Boolean).join(', ')}, and you.</p> : <p className="nothing">Only you.</p>}
    </Stage>);
  if (v.stage === 'after') return (
    <Stage {...base} title="A fortnight later" set={<><Wall wire /><StSeats label="Who was there" list={v.men.map((m) => ({ p: r[m.id] }))} /></>} table="" foot={{ go: { label: 'Go on', on: () => void go({ do: 'next' }, 'page') } }}>
      <StTold>What came of it</StTold><p className="small muted"><W k="tpsigns">Nobody will tell you how it went. This is what you’ve seen.</W></p>
      {v.signs.map((s, i) => <div key={i} className="tp-sign" style={{ '--n': i } as CSSProperties}><StCame good={s.k === 'came' || s.k === 'true' ? true : s.k === 'none' || s.k === 'odd' || s.k === 'stiff' ? false : undefined}>{s.t}</StCame></div>)}
    </Stage>);
  if (v.stage === 'guess') { const small = v.past.filter((p) => p.kind === 'small'); return (
    <Stage {...base} title="Thursday" end="Nearly midnight" set={<Wall wire />} table="" foot={{ go: { label: 'Put the lamp out', hint: 'And say nothing to anybody.', on: () => void go({ do: 'guess', key: '' }, 'shut') } }}>
      <StTold>{'Who’s been listening?\n\nEverybody else has gone. You could say goodnight, to whoever it is.'}</StTold>
      {small.length > 0 && <><div className="tab-label"><span><W k="tpmind">WHAT THEY COULDN’T LEAVE ALONE</W></span></div>{small.map((p, i) => <StCame key={i}>{`"${p.t}"`}</StCame>)}</>}
      <StAnswers label="Who you say goodnight to">{v.guesses?.map((g) => <StAnswer key={g.key} say={g.t} busy={busy} onPick={() => void go({ do: 'guess', key: g.key }, 'heart')} />)}</StAnswers>
    </Stage>); }
  const give = (by: number) => { if (!line) return; setOn(undefined); void go({ do: 'give', id: line.key, by }); };
  return (
    <Stage {...base} title="Thursday" end={line ? <b>Who says it?</b> : <>{v.say - left} of {v.say} lines given</>} table=""
      set={<><Wall wire /><StSeats label="Who says it" onPick={line ? give : undefined} on={line ? who.map((m) => m.id).filter((id) => id === v.you || v.told.includes(id)) : undefined}
        list={who.map((m) => { const at = v.hand.filter((h) => h.by === m.id).map((h) => h.at), knows = m.id === v.you || v.told.includes(m.id); return { p: r[m.id], name: m.id === v.you ? 'You' : undefined, note: at.length ? `Line ${at.join(' and ')}` : knows ? 'Knows' : 'Doesn’t know', off: line && !knows ? 'Doesn’t know' : false }; })} /></>}
      foot={{ go: { label: 'Let them hear it', off: !v.full && `${left} more ${left === 1 ? 'line' : 'lines'} to give`, on: () => void go({ do: 'perform' }, 'shut') }, leave: { on: () => void go({ do: 'auto' }, 'shut'), tip: 'Something true, something small, and a lie if it might be believed. It’ll go about as well as it does on most evenings.' } }} onEscape={() => setOn(undefined)}>
      <StTold>{v.n === 1 ? `Give out ${v.say} lines to be heard tonight, and somebody to say each of them.` : 'What do they hear tonight?'}</StTold>
      <StAnswers label="The lines">{v.hand.map((h) => <StAnswer key={h.key} say={`"${h.t}"`} off={v.full && !h.at ? 'That’s all they’ll hear tonight.' : undefined} busy={busy} onPick={() => { if (h.at) { setOn(undefined); void go({ do: 'give', id: h.key, by: 0 }, 'page'); } else { room.play('blip'); setOn(on === h.key ? undefined : h.key); } }}>
        <span className={`tp-tag is-${h.kind}${h.at ? ' put' : ''}${line?.key === h.key ? ' open' : ''}`}><W k={BADGE[h.kind as keyof typeof BADGE]}>{h.label}</W><b>{h.at && h.by !== undefined ? `${h.at}. ${says(h.by)}` : line?.key === h.key ? 'Who says it?' : ''}</b></span></StAnswer>)}</StAnswers>
    </Stage>
  );
}

const END: Record<string, [string, string]> = { won: ['Not guilty', 'They were out for forty minutes, and one of them was laughing when they came back.'], hung: ['No verdict', 'They couldn’t agree, and nobody wants to hear it all again.'], lost: ['Guilty', 'It was your voice.'] };
function Played({ v, go, busy }: Has<'court'>) {
  const [heard, setHeard] = useState(-1), now = v.now, went = v.i > 0 ? v.lines[v.i - 1].went : undefined, said = heard >= v.i || !now?.t;
  const twelve = <StPips label={<W k="tpjury">The twelve</W>} n={v.believe} of={v.of} />;
  if (!v.ready) return (
    <Stage title="The pages" sub={`The night before, ${v.year}`} view="night" busy={busy} className="tp" strip={twelve} end={<>You need <b>{v.need}</b></>} set={<Machine on={false} full={0} />} table={<StCard>Exhibit 1</StCard>} foot={{ go: { label: 'Go in', on: () => void go({ do: 'ready' }, 'gavel') } }}>
      <StTold><p>This is what they’ll play.</p><p>Whatever you say that you were talking about, <W k="tpaccount">you’ll have to go on saying it</W> all day.</p></StTold>
      <ol className="tp-script">{v.lines.map((l, i) => <li key={i} className={l.plain ? 'straight' : ''}><b>{typo(l.t)}</b><small>{typo(l.asked)}{l.way ? ` You’d put it as if it were about ${l.way}.` : ''}</small></li>)}</ol>
    </Stage>);
  if (v.end) return (
    <Stage title="The recording" sub={`The verdict, ${v.year}`} view="end" busy={busy} className="tp" strip={twelve} set={<><Machine on={false} full={1} /><div className="tp-verdict"><StStamp good={v.end === 'won'}>{END[v.end][0]}</StStamp></div></>} table={<StCard>Exhibit 1</StCard>}
      foot={{ go: { label: v.end === 'lost' ? 'Give somebody your watch' : 'Go down the steps', on: () => void go({ do: 'rise' }, v.end === 'lost' ? 'slam' : 'shut') } }}>
      <StTold>{`${END[v.end][1]}${v.end === 'lost' ? `\n\n${v.years} years.` : ''}`}</StTold>
      {v.lines.map((l, i) => l.went && <div key={i} className="tp-sign" style={{ '--n': i } as CSSProperties}><StCame good={l.went.n > 0}>{l.went.t}</StCame></div>)}
    </Stage>);
  return (
    <Stage title="The recording" sub={`On the stand, ${v.year}`} view={v.i} busy={busy} className="tp" strip={twelve} end={<>You need <b>{v.need}</b></>} set={<Machine on={!said} full={v.i / Math.max(1, v.lines.length)} />} table={<StCard>Exhibit 1</StCard>}
      foot={{ leave: { on: () => void go({ do: 'auto' }), label: 'Leave it to your lawyer', sure: 'He’ll answer for the rest of the day. Let him?', tip: 'He gets up and does it for you, one line after another. He’s read the pages, and he goes by them.' } }}>
      {now && <StPaper title={`Line ${v.i + 1} of ${v.lines.length}`}>{now.t ? <Typed key={v.i} t={now.t} onDone={() => setHeard(v.i)} /> : <i>Nobody says anything. Somebody is drawing on a tablecloth.</i>}</StPaper>}
      {said && now && <><StSaid who="The prosecutor">{`"${now.asked}"`}</StSaid>
        <StAnswers>{now.answers.map((a) => <StAnswer key={a.key} say={a.label} hint={a.hint} busy={busy} onPick={() => void go({ do: 'answer', key: a.key }, 'ask')} />)}</StAnswers></>}
      {went && <StCame good={went.n > 0} label="The last one">{went.t}</StCame>}
      {v.accounts.length > 0 && <p className="tp-sworn"><b><W k="tpaccount">You’ve sworn</W></b> {typo(v.accounts.map((a) => a.t).join(' '))}</p>}
    </Stage>
  );
}

function Pages({ v, go, busy }: Has<'pages'>) {
  const nights = [...new Set(v.lines.map((l) => l.n))];
  return (
    <Stage title="One copy" sub={`${v.name}’s. There isn’t another`} busy={busy} className="tp" strip={<StPips label="Reels" n={nights.length} of={nights.length} />} set={<><Wall wire /><Machine bare on={false} full={1} /></>} table={<StCard>Not to be copied</StCard>} foot={{ go: { label: 'Put it somewhere safe', on: () => void go({ do: 'close' }, 'page') } }}>
      {nights.map((n) => <section key={n} className="tp-night"><div className="tab-label"><span>REEL {n + 1}</span></div>{v.lines.filter((l) => l.n === n).map((l, i) => <div key={i}><p>{l.by === v.you ? 'VOICE 1' : `VOICE ${2 + (l.by % 7)}`}: {typo(l.t)}</p><em style={{ '--t': `${((l.by + i * 5 + n) % 5) - 2}deg` } as CSSProperties}>{typo(l.note)}</em></div>)}</section>)}
    </Stage>
  );
}
