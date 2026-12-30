// The boards of the five kinds of night, as they stand in the set: the rooms of a building, the road, a man across a table, the doors to
// be held, and what somebody has been told. Whatever can be done by pointing at the board isn't in the list of answers on the page.
import { useState, type ReactNode } from 'react';
import type { outingView } from '../../sim/v2/outing';
import { Hover, typo } from '../components';
import { KV } from '../kit';
import { Portrait } from '../portrait';
import { cap, count, usePage, W } from './bits';
import { StBar, StCard, StCame, StMet, StPaper, StPips, StStreet } from './stage/Stage';
import './stage/boards.css';

type V = NonNullable<ReturnType<typeof usePage<NonNullable<ReturnType<typeof outingView>>>>>;
type Board = NonNullable<V['play']>['board'];
type Of<K extends Board['kind']> = Extract<Board, { kind: K }>;
type Opt = NonNullable<V['doing']>['opts'][number];
interface P { v: V; busy: boolean; go: (k: string) => void }

/** What is left for the page, once the board has taken what it can show. */
export const listed = (b: Board, o: Opt) => !(b.kind === 'in' && o.key.startsWith('go:')) && !(b.kind === 'hold' && o.key.startsWith('put:'));
/** The boards that are pointed at, and want the room for it. */
export const pointed = (b?: Board) => b?.kind === 'in' || b?.kind === 'hold';

export function BoardSet(p: P) {
  const b = p.v.play!.board;
  switch (b.kind) {
    case 'in': return <Rooms b={b} {...p} />;
    case 'stop': return <Lorry b={b} v={p.v} />;
    case 'run': return <Road b={b} />;
    case 'lean': return <Sitting v={p.v} who={b.who}><StBar label={<W k="leaning">How frightened</W>} n={b.heat} mark={b.band} word={b.band ? <Hover tip="The marked part is where you’ll get it. Past that, it all goes to pieces.">{b.word}</Hover> : b.word} /></Sitting>;
    case 'hold': return <Doors b={b} {...p} />;
    case 'talk': return <Sitting v={p.v} who={b.who}><StBar label={<W k="faith">You’re believed</W>} n={b.faith} low={b.faith < 30} word={b.word} /></Sitting>;
  }
}
/** What there is so much of and no more, for the strip. */
export function boardStrip(b: Board): ReactNode {
  switch (b.kind) {
    case 'in': return <Hover className="plain-tip" tip="Each room is a quarter of an hour, and so is each go at a lock. When it gets light, everything you do can be seen.">{b.left >= 4 ? `${count(Math.round(b.left / 4), 'hour')} until it’s light` : b.left ? 'It’ll be light soon' : 'It’s light'}</Hover>;
    case 'lean': return b.left ? <StPips label={<Hover tip="Each thing you try is half an hour. After that, somebody comes.">Before somebody comes</Hover>} n={b.left} of={6} /> : 'Somebody’s on the stairs';
    case 'hold': return <StPips round label="Hours to hold" n={b.hours - b.hour} of={b.hours} />;
    case 'stop': return b.spot ? <StPips label="Still to come by" n={b.n - b.i} of={b.n} /> : undefined;
    default: return undefined;
  }
}
/** What is known, and only the page can say. */
export function BoardPage({ v }: { v: V }) {
  const b = v.play!.board;
  if (b.kind === 'in') return <>
    {b.work > 0 && !b.got && <StBar label="How far it’s open" n={(100 * b.work) / b.need} />}
    {(b.rumour || b.bag > 0 || b.soft) && <p className="small ink2">{[b.rumour && <Hover key="r" tip="You’ll hear him when he’s in the next room. Somebody with good eyes hears him from further off.">Somebody is walking about in here.</Hover>, b.soft && 'You’re creeping.', b.bag > 0 && `You’ve picked up something on the way, worth about ${b.bag}% of the job.`].filter(Boolean).map((x, i) => <span key={i}>{x} </span>)}</p>}
  </>;
  if (b.kind === 'stop' && b.truck) return <KV rows={b.truck.map((m) => ({ k: m.told ? <b>{m.label}</b> : m.label, v: m.v ?? <Hover tip="You can’t see it from where you are.">can’t see</Hover>, tone: undefined }))} />;
  if (b.kind === 'lean') return b.tell ? <StCame label="What you’ve noticed">{b.tell}</StCame> : <p className="small ink2">You don’t know yet what the real fear is. Sit there for a while, and you may see it.</p>;
  if (b.kind === 'talk') return <>
    <p className="small ink2">{b.lies ? <Hover tip="You may be asked about any of them again. Your answer has to be the same one.">You’ve told {count(b.lies, 'lie')}</Hover> : 'You haven’t told any lies yet'}{b.due > 0 ? `, and you may be asked again about ${b.due === 1 ? 'one' : b.due === b.lies ? 'any of them' : `${b.due} of them`}` : ''}.{!b.book && b.lies > 0 ? ' Nobody’s writing it down. You’ll have to remember.' : ''}</p>
    {b.book && b.book.length > 0 && <StPaper hand title="On your cuff">{b.book.map((x) => <span key={x.k}>{typo(`${x.k}: ${x.x}`)}<br /></span>)}</StPaper>}
  </>;
  return null;
}
/** What lies on the table: the marks of the one that is wanted. */
export const boardTable = (b?: Board) => (b?.kind === 'stop' ? b.told.map((t) => <StCard key={t}>{typo(t)}</StCard>) : undefined);

const Sitting = ({ v, who, children }: { v: V; who?: number; children: ReactNode }) => (
  <div className="stb-set"><div className="stb-view"><StStreet hour={v.hour} of={12} seed={v.day} day={!v.dark} /><StMet p={who === undefined ? undefined : v.refs[who]} /></div><div className="stb-dials">{children}</div></div>
);

// ------------------------------------------------------------------ getting in
const Hat = ({ you }: { you?: boolean }) => <svg className={`hat${you ? ' you' : ''}`} viewBox="-8 -42 16 42" aria-hidden="true"><path d="M-5 0-4-18Q-6-29 0-30 6-29 4-18L5 0H1L0-13-1 0Z" /><path d="M-7-35H7L5-37H3L2-41H-3L-4-37H-6Z" /><circle cy="-33" r="3.6" /></svg>;
function Rooms({ b, v, busy, go }: { b: Of<'in'> } & P) {
  const opt = (i: number) => v.doing!.opts.find((o) => o.key === `go:${i}`), door = (i: number, dx: number, dy: number) => b.doors.some(([x, y]) => { const j = x === i ? y : y === i ? x : -1, r = b.rooms[i], q = b.rooms[j]; return j >= 0 && q.x === r.x + dx && q.y === r.y + dy; });
  const span = (n: number[]) => [Math.min(...n), Math.max(...n)], across = span(b.rooms.map((r) => r.x)), down = span(b.rooms.map((r) => r.y));
  return (
    <div className="stb-rooms" role="group" aria-label="A plan of the place" style={{ '--cols': across[1] - across[0] + 1, '--rows': down[1] - down[0] + 1 } as React.CSSProperties}>{b.rooms.map((r, i) => {
      const o = opt(i), here = i === b.at, him = b.guard?.at === i, man = b.guard?.who !== undefined ? v.refs[b.guard.who] : undefined, name = r.name || 'Not seen';
      return <button key={i} type="button" className={`stb-room${here ? ' here' : ''}${r.dark ? ' dark' : ''}${o ? ' near' : ''}`} style={{ gridColumn: r.x - across[0] + 1, gridRow: r.y - down[0] + 1 }} disabled={busy || !o} onClick={() => go(`go:${i}`)}
        aria-label={`${name}${here ? ', you are here' : ''}${him ? ', the watchman is here' : ''}${o ? `. Go in. ${o.hint ?? ''} ${o.odds ?? ''}` : ''}`}>
        <Hover className="n" tip={<><h5>{typo(name)}</h5><div>{r.dark ? 'Nobody has seen it, so there could be anything in it. Going to look at a job beforehand fills in the plan.' : r.snag ? typo(r.snag.tip) : r.been ? 'You’ve been in there.' : 'Nothing that you know of.'}</div></>}>{r.name ? typo(r.name) : '?'}</Hover>
        {r.snag && <span className={`snag${r.snag.off ? ' off' : ''}`}>{r.snag.mark}</span>}
        {i === b.goal && !b.got && <span className="want">what you came for</span>}{r.extra && <span className="want">drawers</span>}{r.out && !here && <span>a way out</span>}
        {o?.odds && !r.been && <span className="p">{o.odds}</span>}
        {(here || him) && <span className="in">{here && Array.from({ length: Math.min(6, b.men) }, (_, k) => <Hat key={k} you={!k} />)}{him && <span className="him"><Hat />{man ? man.first : 'Watchman'}</span>}</span>}
        {door(i, 1, 0) && <i className="stb-door r" />}{door(i, 0, 1) && <i className="stb-door d" />}
      </button>;
    })}</div>
  );
}

// ------------------------------------------------------------------ on the road
const HEAD = 'M-15 14Q-16 -8 0 -9 16 -8 15 14Z';
/** The one that is coming, with whatever can be seen of it from where he stands. What can't is in dashes. */
function Lorry({ b, v }: { b: Of<'stop'>; v: V }) {
  const see = (k: string) => b.truck?.find((m) => m.key === k)?.v, paint = see('paint'), lamp = see('lamp'), top = see('top'), cab = see('cab'), door = see('door');
  return <>
    <StStreet hour={v.hour} of={12} seed={v.day} day={!v.dark} men={b.truck ? 0 : 1 + v.crew.length} />
    {b.truck && <svg className="stb-art" viewBox="0 0 900 640" preserveAspectRatio="xMidYMax slice" role="img" aria-label="A lorry, coming along the road">
      <path className="beam" d="M250 500L-20 440V640L250 545Z" /><path className="tar" d="M210 606H760V612H210Z" />
      <path className={top === undefined ? 'unseen' : top === 'boards' ? 'boards' : 'canvas'} d={top === 'canvas, loose' ? 'M432 370Q500 330 560 366 640 336 742 372L752 528 728 512 700 536 660 514 610 536 560 512 500 534 432 518Z' : top === 'boards' ? 'M432 392H746V524H432Z' : 'M432 372Q590 336 746 372V524H432Z'} />
      {top === 'boards' && <path className="ink" d="M432 436H746M432 480H746M510 392V524M590 392V524M670 392V524" />}{top === 'canvas, tied' && <path className="ink" d="M510 358V524M590 354V524M670 360V524M432 470H746" />}
      <path className={paint ?? 'unseen'} d="M424 540V376H330Q318 376 312 392L294 446H238Q226 446 224 460V540Z" /><path className={paint ?? 'unseen'} d="M424 526H752V544H424Z" />
      <path className={cab === undefined ? 'unseen' : 'glass'} d="M400 396H342L320 446H400Z" />
      {cab !== undefined && <><path className="head" transform="translate(376 434)" d={HEAD} />{cab === 'two men' && <path className="head" transform="translate(346 434)" d={HEAD} />}{cab.endsWith('dog') && <path className="head" d="M330 446Q328 426 338 424L340 416 347 423Q358 424 356 432L348 436V446Z" />}</>}
      {door !== undefined && <><path className="ink" d="M326 456H412V532H326Z" />{door === 'a name' && <path className="ink" d="M340 484H400M348 498H392" />}{door === 'a painted fish' && <path className="head" d="M340 492Q360 474 382 492L398 480V506L382 494Q360 510 340 492Z" />}</>}
      <circle className={lamp === undefined ? 'unseen' : lamp === 'yellow lamps' ? 'amber' : 'lit'} cx="232" cy="488" r="13" /><circle className={lamp === undefined ? 'unseen' : lamp === 'yellow lamps' ? 'amber' : lamp === 'one lamp out' ? 'out' : 'lit'} cx="262" cy="488" r="11" />
      {[300, 590, 690].map((x) => <circle key={x} className="tyre" cx={x} cy="566" r="38" />)}
    </svg>}
  </>;
}
/** The way home: how far along it, what is still on the back, and how close somebody is behind. */
function Road({ b }: { b: Of<'run'> }) {
  const x = (i: number) => 180 + (i * 540) / b.legs, at = 260 + b.leg * 60, near = at - 470 + b.tail * 2.6;
  return (
    <div className="stb-set">
      <div className="stb-view"><svg className="stb-art" viewBox="0 0 900 560" preserveAspectRatio="xMidYMax slice" role="img" aria-label={`${b.leg} of ${b.legs} stretches done`}>
        <rect className="night" width="900" height="560" /><circle className="moon" cx="300" cy="80" r="20" />
        {b.wet ? <><rect className="sea" y="380" width="900" height="180" /><path className="wave" d="M0 410Q30 400 60 410T120 410 180 410M300 430Q330 420 360 430T420 430M600 408Q630 398 660 408T720 408 780 408M80 500Q110 490 140 500T200 500M480 516Q510 506 540 516T600 516M760 480Q790 470 820 480T880 480" /></> : <><path className="hill" d="M0 330Q130 250 280 310T560 280 900 320V420H0Z" /><rect className="tar" y="410" width="900" height="150" /><path className="dash" d="M0 500H900" /></>}
        <path className="line" d={`M${x(0)} 190H${x(b.legs)}`} strokeDasharray={b.wet ? '10 8' : undefined} />
        {Array.from({ length: b.legs + 1 }, (_, i) => <circle key={i} className={`stop${i < b.leg ? ' gone' : i === b.leg ? ' on' : ''}`} cx={x(i)} cy="190" r="11" />)}
        <path className="canvas" d={`M${x(b.legs) - 15} 166V150L${x(b.legs)} 136 ${x(b.legs) + 15} 150V166Z`} />
        {b.tail > 0 && <g className="go" style={{ transform: `translate(${near}px, 0)` }}><path className="beam" d="M96 436L330 400V500L96 456Z" /><path className="black" d="M0 462V436L20 430 32 408H74L88 430 100 438V462Z" /><circle className="tyre" cx="22" cy="464" r="13" /><circle className="tyre" cx="78" cy="464" r="13" /><circle className="amber" cx="98" cy="444" r="6" /></g>}
        <g className="go" style={{ transform: `translate(${at}px, 0)` }}>
          <path className="beam" d="M206 436L620 390V520L206 456Z" />
          {b.wet ? <><path className="body" d="M-6 430H214L186 478H18Z" /><path className="glass" d="M130 430V392H172V430Z" /></> : <><path className="body" d="M0 444H200V456H0ZM136 444V390H172L186 418H204V456H136Z" /><path className="glass" d="M146 398H168L178 418H146Z" /><circle className="tyre" cx="34" cy="462" r="16" /><circle className="tyre" cx="170" cy="462" r="16" /></>}
          {Array.from({ length: Math.ceil((b.load / 100) * 6) }, (_, i) => <g key={i} transform={`translate(${6 + (i % 3) * 42} ${i < 3 ? 408 : 372})`}><rect className="boards" width="38" height="34" /><path className="ink" d="M0 0L38 34M38 0L0 34" /></g>)}
          <circle className="lit" cx="204" cy="444" r="6" />
        </g>
      </svg></div>
      <div className="stb-dials">
        <StBar label={<Hover tip="Somebody is following you. Lose him, or wait for him to get bored. If he’s still there when you get home, he’ll know where home is.">Behind you</Hover>} n={b.tail} low={b.tail >= 60} word={b.tail >= 60 ? 'On your bumper' : b.tail >= 25 ? 'Two lamps, a long way back' : 'Nobody'} />
        <StBar label={<Hover tip="What’s left of what you set out with. You’re paid for what arrives.">The load</Hover>} n={b.load} word={b.load >= 99 ? 'All of it' : `${b.load}% of it`} />
        <StBar label={<Hover tip="The man at the other end won’t wait for ever. After seven hours he goes home, and you get less.">The hour</Hover>} n={(100 * b.hours) / b.late} low={b.hours > b.late} word={b.hours > b.late ? 'He won’t have waited' : 'He’s still waiting for you'} />
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ holding a line
function Doors({ b, v, busy, go }: { b: Of<'hold'> } & P) {
  const [man, setMan] = useState<number>(), can = (i: number) => man !== undefined && v.doing!.opts.some((o) => o.key === `put:${man}:${i}`);
  return (
    <div className="stb-posts" style={{ '--n': b.posts.length } as React.CSSProperties}>{b.posts.map((q, i) => (
      <section key={q.name} className={`stb-post${q.lost ? ' lost' : ''}${b.heard === i ? ' coming' : ''}`}>
        <h4>{typo(q.name)}</h4>
        <div className="st">{q.lost ? 'They’re through here' : b.heard === i ? <Hover tip={b.sure ? 'You know the sound, and you’re sure of it.' : 'It sounds like this one. You can be wrong about that in the dark.'}>{b.sure ? 'They’re coming here' : 'It sounds like here'}</Hover> : ''}</div>
        <svg className="leaf" viewBox="0 0 200 260" preserveAspectRatio="xMidYMax meet" aria-hidden="true"><path className="frame" d="M14 0H186V260H14Z" />{q.lost ? <><path className="dark" d="M30 16H170V260H30Z" /><path className="wood" d="M30 16L70 40V256L30 260Z" /></> : <><path className="gap" d="M26 12H174V260H26Z" /><path className="wood" d="M32 18H168V254H32Z" /><path className="in" d="M48 36H92V120H48ZM108 36H152V120H108ZM48 140H92V236H48ZM108 140H152V236H108Z" /></>}</svg>
        <div className="stb-men">{q.men.map((m) => v.refs[m.id] && <button key={m.id} type="button" className={`stb-man${man === m.id ? ' on' : ''}`} aria-pressed={man === m.id} disabled={busy} onClick={() => setMan(man === m.id ? undefined : m.id)}><Portrait p={v.refs[m.id]} size={92} live bare /><b>{v.refs[m.id].first}</b><span className={`tr${m.n < 35 ? ' low' : ''}`}><i style={{ width: `${Math.max(3, m.n)}%` }} /></span><Hover className="plain-tip" tip={<><h5>Nerve</h5><div>It runs down all night. You can lose one of these doors, and not two.</div></>}><small>{typo(m.word)}</small></Hover></button>)}{q.men.length === 0 && !q.lost && <span className="ink2">Nobody</span>}</div>
        {can(i) && <button type="button" className="btn primary stb-send" disabled={busy} onClick={() => { go(`put:${man}:${i}`); setMan(undefined); }}>{v.refs[man!]?.first}, over here</button>}
      </section>
    ))}</div>
  );
}
