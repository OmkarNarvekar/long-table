// The boards of the five kinds of night: the plan of a building, the road, a man across a table, the doors to be held, and what
// somebody has been told. Whatever can be done by pointing at the board isn't in the list of choices under it.
import { useState } from 'react';
import type { outingView } from '../../sim/v2/outing';
import { Hover, Portrait, typo } from '../components';
import { cap, count, usePage, W } from './bits';

type V = NonNullable<ReturnType<typeof usePage<NonNullable<ReturnType<typeof outingView>>>>>;
type Board = NonNullable<V['play']>['board'];
type Of<K extends Board['kind']> = Extract<Board, { kind: K }>;
type Opt = NonNullable<V['doing']>['opts'][number];
interface P { v: V; busy: boolean; go: (k: string) => void }

/** What is left for the list, once the board has taken what it can show. */
export const listed = (b: Board, o: Opt) => !(b.kind === 'in' && o.key.startsWith('go:')) && !(b.kind === 'hold' && o.key.startsWith('put:'));

export function PlayBoard(p: P) {
  const b = p.v.play!.board;
  switch (b.kind) {
    case 'in': return <Plan b={b} {...p} />;
    case 'stop': return <Lookout b={b} />;
    case 'run': return <Road b={b} />;
    case 'lean': return <Across b={b} v={p.v} />;
    case 'hold': return <Doors b={b} {...p} />;
    case 'talk': return <Told b={b} v={p.v} />;
  }
}
function Bar({ label, n, tone, word, band }: { label: React.ReactNode; n: number; tone?: string; word?: React.ReactNode; band?: { from: number; to: number } }) {
  return <div className={`v2-gauge ${tone ?? ''}`}><span className="k">{label}</span><span className="op-bar v2-band">{band && <em style={{ left: `${band.from}%`, width: `${band.to - band.from}%` }} />}<i style={{ width: `${Math.max(2, Math.min(100, n))}%` }} /></span>{word && <span className="small muted">{word}</span>}</div>;
}

// ------------------------------------------------------------------ getting in
function Plan({ b, v, busy, go }: { b: Of<'in'> } & P) {
  const opt = (i: number) => v.doing!.opts.find((o) => o.key === `go:${i}`), door = (i: number, dx: number, dy: number) => b.doors.some(([x, y]) => { const j = x === i ? y : y === i ? x : -1, r = b.rooms[i], q = b.rooms[j]; return j >= 0 && q.x === r.x + dx && q.y === r.y + dy; });
  return <>
    <div className="v2-plan" role="group" aria-label="A plan of the place">{b.rooms.map((r, i) => {
      const o = opt(i), here = i === b.at, him = b.guard?.at === i, man = b.guard?.who !== undefined ? v.refs[b.guard.who] : undefined, name = r.name || 'Not seen';
      return <button key={i} className={`v2-room${here ? ' here' : ''}${r.dark ? ' dark' : ''}${r.been ? ' been' : ''}${i === b.goal ? ' goal' : ''}${o ? ' near' : ''}${door(i, 1, 0) ? ' dr' : ''}${door(i, 0, 1) ? ' dd' : ''}`} style={{ gridColumn: r.x + 1, gridRow: r.y + 1 }} disabled={busy || !o} onClick={() => go(`go:${i}`)}
        aria-label={`${name}${here ? ', you are here' : ''}${him ? ', the watchman is here' : ''}${o ? `. Go in. ${o.hint ?? ''} ${o.odds ?? ''}` : ''}`}>
        <span className="n">{r.name ? typo(r.name) : '?'}</span>
        {r.snag && <span className={`s${r.snag.off ? ' off' : ''}`} title={r.snag.tip}>{r.snag.mark}</span>}
        {i === b.goal && !b.got && <span className="s want">what you came for</span>}{r.extra && <span className="s want">drawers</span>}{r.out && !here && <span className="s out">a way out</span>}
        {o?.odds && !r.been && <span className="p">{cap(o.odds)}</span>}
        {(here || him) && <span className="who">{here && <b>You{b.men > 1 ? `, and ${count(b.men - 1, 'other')}` : ''}</b>}{him && <span className="him">{man && <Portrait p={man} size={24} />}{man ? man.first : 'Watchman'}</span>}</span>}
      </button>;
    })}</div>
    <p className="small ink2 v2-key"><Hover tip="Point at a room next to yours to go into it. A room with a question mark hasn't been seen by anybody, so there could be anything in it. Going to look at a job beforehand fills in the plan.">Choose a room next to yours</Hover>. <Hover tip="Each room is a quarter of an hour, and so is each go at a lock. When it gets light, everything you do can be seen.">{b.left >= 4 ? `About ${count(Math.round(b.left / 4), 'hour')} until it's light` : b.left ? 'It\'ll be light soon' : 'It\'s light'}</Hover>.{b.soft ? ' You\'re creeping.' : ''}{b.bag > 0 ? ` You've picked up something on the way, worth about ${b.bag}% of the job.` : ''}{b.rumour && <> <Hover tip="You'll hear him when he's in the next room. Somebody with good eyes hears him from further off.">Somebody is walking about in here.</Hover></>}</p>
    {b.work > 0 && !b.got && <Bar label="How far it's open" n={(100 * b.work) / b.need} />}
  </>;
}

// ------------------------------------------------------------------ on the road
function Lookout({ b }: { b: Of<'stop'> }) {
  return <div className="v2-look2">
    <div><div className="k"><Hover tip="What you know about the one you want. The more you've been to look at it, the more of this you have.">What you're waiting for</Hover></div><ul>{b.told.map((t) => <li key={t}>{t}</li>)}</ul></div>
    {b.truck && <div><div className="k">{b.spot}. Number {b.i + 1}</div><dl>{b.truck.map((m) => <div key={m.key} className={m.told ? 'told' : ''}><dt>{m.label}</dt><dd>{m.v ?? <Hover tip="You can't see it from where you are.">can't see</Hover>}</dd></div>)}</dl></div>}
    <ol className="v2-line" aria-label="What has gone by">{Array.from({ length: b.n }, (_, i) => <li key={i} className={i < b.i ? 'gone' : i === b.i && b.truck ? 'on' : ''}>{i + 1}</li>)}</ol>
  </div>;
}
const TROUBLE: Record<string, string> = { police: 'police on it', rough: 'a bad surface', none: 'quiet', thieves: 'people who take a toll' };
function Road({ b }: { b: Of<'run'> }) {
  return <div className="v2-road">
    <div className={`v2-way${b.wet ? ' wet' : ''}`} aria-label={`${b.leg} of ${b.legs} stretches done`}>{Array.from({ length: b.legs + 1 }, (_, i) => <span key={i} className={i < b.leg ? 'gone' : i === b.leg ? 'on' : ''}>{i === 0 ? 'Start' : i === b.legs ? 'Home' : ''}</span>)}</div>
    <div className="v2-gauges"><Bar label={<Hover tip="Somebody is following you. Lose him, or wait for him to get bored. If he's still there when you get home, he'll know where home is.">Behind you</Hover>} n={b.tail} tone="blood" word={b.tail >= 60 ? 'On your bumper' : b.tail >= 25 ? 'Two lamps, a long way back' : 'Nobody'} />
      <Bar label={<Hover tip="What's left of what you set out with. You're paid for what arrives.">The load</Hover>} n={b.load} word={b.load >= 99 ? 'All of it' : `${b.load}% of it`} />
      <Bar label={<Hover tip="The man at the other end won't wait for ever. After seven hours he goes home, and you get less.">The hour</Hover>} n={(100 * b.hours) / b.late} word={b.hours > b.late ? 'He won\'t have waited' : 'He\'s still waiting for you'} /></div>
    {b.roads.some((r) => r.what) && <p className="small ink2">What you know: {b.roads.filter((r) => r.what).map((r) => `${r.name}, ${TROUBLE[r.what!] ?? r.what}`).join('. ')}.</p>}
  </div>;
}

// ------------------------------------------------------------------ one man
const Face = ({ v, who }: { v: V; who?: number }) => (who !== undefined && v.refs[who] ? <div className="v2-sitter"><Portrait p={v.refs[who]} size={92} /><b>{v.refs[who].first} {v.refs[who].last}</b></div> : null);
function Across({ b, v }: { b: Of<'lean'>; v: V }) {
  return <div className="v2-one"><Face v={v} who={b.who} /><div>
    <Bar label={<W k="leaning">How frightened</W>} n={b.heat} tone="blood" band={b.band} word={b.word} />
    {b.band && <p className="small ink2">The marked part is where you'll get it. Past that, it all goes to pieces.</p>}
    <p className="small">{b.tell ? <><b>What you've noticed:</b> {typo(b.tell)}</> : 'You don\'t know yet what the real fear is. Sit there for a while, and you may see it.'}</p>
    <p className="small muted">{b.left ? <Hover tip="Each thing you try is half an hour. After that, somebody comes.">{count(b.left, 'more thing')} to try before somebody comes</Hover> : 'Somebody\'s on the stairs'}</p>
  </div></div>;
}
function Told({ b, v }: { b: Of<'talk'>; v: V }) {
  return <div className="v2-one"><Face v={v} who={b.who} /><div>
    <Bar label={<W k="faith">How far you're believed</W>} n={b.faith} word={b.word} />
    <p className="small">{b.lies ? <Hover tip="You may be asked about any of them again. Your answer has to be the same one.">You've told {count(b.lies, 'lie')}</Hover> : 'You haven\'t told any lies yet'}{b.due > 0 ? `, and you may be asked again about ${b.due === 1 ? 'one' : b.due === b.lies ? 'any of them' : `${b.due} of them`}` : ''}.</p>
    {b.book ? b.book.length > 0 && <div className="small v2-cuff"><b>On your cuff</b><ul>{b.book.map((x) => <li key={x.k}>{x.k}: {x.x}</li>)}</ul></div> : b.lies > 0 && <p className="small muted">Nobody's writing it down. You'll have to remember.</p>}
  </div></div>;
}

// ------------------------------------------------------------------ holding a line
function Doors({ b, v, busy, go }: { b: Of<'hold'> } & P) {
  const [man, setMan] = useState<number>(), can = (i: number) => man !== undefined && v.doing!.opts.some((o) => o.key === `put:${man}:${i}`);
  return <>
    <ol className="v2-line hours" aria-label={`Hour ${b.hour + 1} of ${b.hours}`}>{Array.from({ length: b.hours }, (_, i) => <li key={i} className={i < b.hour ? 'gone' : i === b.hour ? 'on' : ''}>{i + 1}</li>)}</ol>
    <div className="v2-posts">{b.posts.map((q, i) => <section key={q.name} className={`v2-post${q.lost ? ' lost' : ''}${b.heard === i ? ' coming' : ''}`}>
      <h4>{q.name}</h4>
      <div className="small">{q.lost ? 'They\'re through here.' : b.heard === i ? <Hover tip={b.sure ? 'You know the sound, and you\'re sure of it.' : 'It sounds like this one. You can be wrong about that in the dark.'}>{b.sure ? 'They\'re coming here' : 'It sounds like here'}</Hover> : 'Nobody yet.'}</div>
      <div className="v2-stood">{q.men.map((m) => v.refs[m.id] && <button key={m.id} className={`v2-stander${man === m.id ? ' in' : ''}`} aria-pressed={man === m.id} disabled={busy} onClick={() => setMan(man === m.id ? undefined : m.id)}><Portrait p={v.refs[m.id]} size={46} /><b>{v.refs[m.id].first}</b><span className="op-bar"><i style={{ width: `${Math.max(3, m.n)}%` }} /></span><small>{typo(m.word)}</small></button>)}{q.men.length === 0 && !q.lost && <span className="small muted">Nobody's standing here.</span>}</div>
      {can(i) && <button className="btn" disabled={busy} onClick={() => { go(`put:${man}:${i}`); setMan(undefined); }}>Send {v.refs[man!]?.first} here</button>}
    </section>)}</div>
    <p className="small ink2 v2-key">{b.posts.length > 1 ? 'Choose somebody, and then where he ought to be. ' : ''}<W k="standing">Their nerve</W> runs down all night. You can lose one of these, and not two.</p>
  </>;
}
