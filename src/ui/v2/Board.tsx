// The War Room in v2: a board with your side on the left, theirs on the right and the street between. A face you have not found out
// about is a card face down. On a phone the three columns are three pages.
import { useState } from 'react';
import type { boardView } from '../../sim/v2/warboard';
import type { PersonRef } from '../../sim/viewtypes';
import { Hover, Loading, PersonLink, Portrait, typo } from '../components';
import { WarRoomScreen } from '../screens/WarRoom';
import { PastWars } from '../screens/PastWars';
import { Acts, cap, count, Log, Pull, Tabs, usePage, useTab, W } from './bits';

type V = ReturnType<typeof boardView>;
type On = Extract<V, { theirs: unknown }>;
type Face = On['theirs'][number]['rows'][number];

const hiddenIn = (g: object) => ('hidden' in g ? Number(g.hidden) || 0 : 0);

export function V2War() {
  const [tab, setTab] = useTab<'board' | 'room' | 'past'>('war', 'board');
  const v = usePage<V>('board');
  return (
    <div className="war-room">
      <Tabs label="The war room" on={tab} set={setTab} list={[{ key: 'board', label: 'The board' }, { key: 'room', label: 'Crackdowns and other wars' }, { key: 'past', label: 'Past wars' }]} />
      {tab === 'past' ? <PastWars /> : tab === 'room' ? <WarRoomScreen /> : !v ? <Loading what="Turning over the cards" /> : 'theirs' in v && v.war ? <Board v={v as On & { refs: Record<number, PersonRef> }} /> : <Quiet v={v} />}
    </div>
  );
}
function Others({ v }: { v: V }) {
  if (!v.others.length) return null;
  return <><div className="tab-label"><span>OTHER PEOPLE'S WARS</span></div><div className="desk-grid v2-grid">{v.others.map((o) => <article key={o.id} className="desk"><div className="n">{cap(o.a)} and {o.b}</div><div className="small muted">{o.months < 1 ? 'It\'s only just started' : count(o.months, 'month')}, {o.dead ? `${o.dead} dead` : 'and nobody dead yet'}</div><Acts list={o.acts} art="cards" /></article>)}</div></>;
}
const Quiet = ({ v }: { v: V }) => (
  <><h1>The War Room</h1>
    {v.brew ? <><div className="notice"><b>{cap(v.brew.name)}.</b> Their men have stopped drinking where yours do. Somebody's wife has gone to stay with her sister, and taken the good china. It hasn't started yet.</div><Acts wide list={v.brew.acts} art="car" /></> : <div className="notice calm">Nobody is shooting at you. The board is on the wall with its face turned in, and somebody has hung a calendar on it.</div>}
    <Others v={v} /></>
);

function FaceCard({ f, r }: { f: Face & { tag?: string }; r: Record<number, PersonRef> }) {
  const [open, setOpen] = useState(false), p = r[f.id], known = f.seen > 0;
  return (
    <div className={`v2-face-card${known ? '' : ' down'}${f.open ? ' open-now' : ''}${open ? ' on' : ''}`}>
      <button className="top" aria-expanded={open} onClick={() => setOpen(!open)}>
        {known && p ? <Portrait p={p} size={46} /> : <span className="back" aria-hidden="true" />}
        <span><b>{f.name}</b><i>{f.tag}</i>{f.inside ? <em>locked up</em> : f.hiding ? <em>gone to ground</em> : f.open ? <em className="blood">in the open, {count(f.open.days, 'day')}</em> : null}</span>
      </button>
      {open && <div className="in">{f.open && <p className="small"><W k="exposed">In the open</W>: {typo(f.open.why)}</p>}<p className="small ink2">{typo(f.line)}</p>{known && p && <p className="small"><PersonLink p={p} as="His file" /></p>}<Acts list={f.acts} refs={r} art="alley" /></div>}
    </div>
  );
}
function Board({ v }: { v: On & { refs: Record<number, PersonRef> } }) {
  const [col, setCol] = useState<'ours' | 'street' | 'theirs'>('street'), r = v.refs, w = v.war!, o = v.ours;
  const open = v.theirs.reduce((n, g) => n + g.rows.filter((x) => x.open).length, 0);
  return (
    <div className="v2-board">
      <header className="v2-board-top"><h1>{cap(w.us)} and {w.them}</h1><p className="ink2">Over {w.cause}. {w.months < 1 ? 'It has only just begun.' : `${cap(count(w.months, 'month'))} of it.`} {w.dead.ours + w.dead.theirs ? `Dead: ${w.dead.ours} of yours, ${w.dead.theirs} of theirs.` : 'Nobody is dead yet.'}</p>
        <Pull n={50 + w.standing / 2} left="Theirs" right="Yours" /><b className="v2-word">{w.word}</b>
        <dl className="v2-facts"><div><dt><Hover tip="Both sides move at the same time, about once a week.">Round {w.round}</Hover></dt><dd>{w.days ? `again in ${count(w.days, 'day')}` : 'tonight'}</dd></div><div><dt><W k="aim">It's for</W></dt><dd>{w.aim ?? 'nobody has said'}</dd></div>{w.weeks && <><div><dt><W k="weeks">You can last</W></dt><dd>{w.weeks.ours}</dd></div><div><dt><W k="weeks">They can last</W></dt><dd>{w.weeks.theirs}</dd></div></>}<div><dt><Hover tip={`${w.style.style} ${w.style.weak}`}>How they fight</Hover></dt><dd>{w.style.style}</dd></div></dl></header>
      <nav className="v2-cols-nav filters" aria-label="Which side">{([['ours', 'Yours'], ['street', 'The street'], ['theirs', `Theirs${open ? ` (${open})` : ''}`]] as const).map(([k, l]) => <button key={k} className={col === k ? 'on' : ''} aria-pressed={col === k} onClick={() => setCol(k)}>{l}</button>)}</nav>
      <div className={`v2-cols at-${col}`}>
        <section className="ours" aria-label="Your side">
          <h3>Your side</h3>
          {o.crews.map((k) => r[k.id] && <div key={k.id} className="v2-unit"><Portrait p={r[k.id]} size={46} /><div><PersonLink p={r[k.id]} /><div className="small muted">{k.men ? count(k.men, 'man', 'men') : 'On his own'}</div><div className={k.task ? 'v2-task' : 'v2-task none'}>{k.taskLabel}{k.target ? `: ${k.target}` : ''}</div>{k.stake && <div className="small"><W k="stake">{k.stake.want === 'war' ? 'Wants it to go on' : 'Wants it over'}</W>. {typo(cap(k.stake.why))}</div>}<Acts list={k.acts} refs={r} art="car" /></div></div>)}
          <h4>The top table</h4>
          {o.top.map((p) => { const g = o.guards.filter((x) => x.of === p.id); return r[p.id] && <div key={p.id} className="v2-unit slim"><Portrait p={r[p.id]} size={38} /><div><PersonLink p={r[p.id]} /><div className="small"><W k="guards">At the door</W>: {g.length ? g.map((x, i) => <span key={i}>{i ? ', ' : ''}{r[x.from] ? `${r[x.from].last}'s men` : 'somebody'}</span>) : 'nobody'}</div>{p.stake && <div className="small"><W k="stake">{p.stake.want === 'war' ? 'Wants it to go on' : 'Wants it over'}</W></div>}</div></div>; })}
          <p className="small"><W k="carrier">The envelopes</W>: {o.carrier !== undefined && r[o.carrier] ? <PersonLink p={r[o.carrier]} /> : 'whoever is free'}</p>
          {o.shaky.length > 0 && <p className="small blood">Not sleeping: {o.shaky.map((id, i) => <span key={id}>{i ? ', ' : ''}{r[id] && <PersonLink p={r[id]} />}</span>)}</p>}
          {o.gangs.length > 0 && <><h4>Gangs who answer to you</h4>{o.gangs.map((g) => <div key={g.id} className="mem"><span>{cap(g.name)}<div className="small muted">{g.men}, in {g.hood}</div></span></div>)}</>}
        </section>
        <section className="street" aria-label="The street">
          <h3>The street</h3>
          {v.fronts.map((f) => <div key={f.hood} className={`v2-front${f.won ? ` ${f.won}` : ''}`}><b>{f.name}</b><Pull n={50 + f.p / 2} left="" right="" /><div className="small muted">{f.won === 'ours' ? 'Yours' : f.won === 'theirs' ? 'Theirs' : f.won === 'quiet' ? 'It\'s gone quiet' : f.p > 15 ? 'Going your way' : f.p < -15 ? 'Going theirs' : 'Nobody has it'}{f.crews.length ? `. Held by ${f.crews.map((id) => r[id]?.last ?? 'somebody').join(', ')}` : ''}</div></div>)}
          {v.log.length > 0 && <><h4>The week</h4><Log rows={v.log.slice(0, 5)} /></>}
          <h4>What you can order</h4><Acts list={v.top} refs={r} art="table" />
          {v.log.length > 5 && <><h4>Before that</h4><Log rows={v.log.slice(5)} /></>}
        </section>
        <section className="theirs" aria-label="Their side">
          <h3>Their side</h3>
          {v.theirs.map((g) => (g.rows.length > 0 || hiddenIn(g) > 0) && <div key={g.key} className="v2-cat"><h4><Hover tip={g.hint}>{g.label}</Hover></h4><div className="v2-faces">{g.rows.map((f) => <FaceCard key={f.id} f={f} r={r} />)}</div>{hiddenIn(g) ? <p className="small muted">And {hiddenIn(g)} more that you know nothing about.</p> : null}</div>)}
          {v.places.length > 0 && <div className="v2-cat"><h4>Their places</h4>{v.places.map((p) => <Place key={p.id} name={cap(p.name)} line={`${p.where}${p.shut ? '. Shut' : ''}`} acts={p.acts} />)}</div>}
          {v.gangs.length > 0 && <div className="v2-cat"><h4>Gangs who answer to them</h4>{v.gangs.map((p) => <Place key={p.id} name={cap(p.name)} line={`${p.men} of them, in ${p.hood}${p.behind !== undefined && r[p.behind] ? `. ${r[p.behind].last}'s` : ''}`} acts={p.acts} />)}</div>}
        </section>
      </div>
      <Others v={v} />
    </div>
  );
}
function Place({ name, line, acts }: { name: string; line: string; acts: Parameters<typeof Acts>[0]['list'] }) {
  const [open, setOpen] = useState(false);
  return <div className={`v2-face-card place${open ? ' on' : ''}`}><button className="top" aria-expanded={open} onClick={() => setOpen(!open)}><span><b>{name}</b><i>{line}</i></span></button>{open && <div className="in"><Acts list={acts} art="alley" /></div>}</div>;
}

