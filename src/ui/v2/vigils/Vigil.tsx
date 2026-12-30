// Whatever is being played by the hour (sim/v2/vigils), on the shared stage. It knows none of them by name. Each can have a drawing of its own
// in `sets/`, which is given what the vigil says that he can see. Without one there's the street at night, and whoever is there.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { Mood } from '../../../sim/face';
import type { Page } from '../../../sim/v2/named';
import { oddsWord } from '../../../sim/v2/oddsword';
import type { VigilView } from '../../../sim/v2/vigils/kit';
import type { PersonRef } from '../../../sim/viewtypes';
import { Hover, Portrait, typo } from '../../components';
import { room } from '../court/sound';
import { Stage, StAnswer, StAnswers, StBar, StCame, StCard, StHours, StLog, StMet, StSaid, StSeats, StStreet, StTold, StWord, usePlay, Waiting, type Seat } from '../stage/Stage';
import { SETS } from './sets';
import './vigil.css';

export type V = Page<VigilView>;
/** What a drawing is given. `d` is what its vigil says that he can see (`drawn`). `met` is whoever is in front of him, very large, to be put
 *  between what is behind them and what is in front. `spot` is what makes a group in the picture something to press, if there's an answer that
 *  has that place now: <g {...spot('door')}>. Everything that can be pressed there is on the page as well. */
export interface SetProps { v: V; d: Record<string, unknown>; met: ReactNode; people: Seat[]; spot: (name: string) => object | undefined; busy: boolean }
export type Drawing = (x: SetProps) => ReactNode;
/** Somebody inside a drawing, cut out of their paper: x and y are the top left corner, in the numbers of the drawing, and `size` is how tall. */
export const Cut = ({ p, x, y, size, mood, gone, hat }: { p?: PersonRef; x: number; y: number; size: number; mood?: Mood; gone?: boolean; hat?: boolean }) => (p ? <g className={`vg-cut${gone ? ' gone' : ''}`} transform={`translate(${x} ${y})`}><Portrait p={mood && p.face ? { ...p, face: { ...p.face, mood } } : p} size={size} live bare={!hat} /></g> : null);

const seats = (v: V): Seat[] => v.people.flatMap((q) => (v.refs[q.id] ? [{ p: v.refs[q.id], mood: q.mood, note: q.note, gone: q.gone, stamp: q.stamp, tone: q.good === undefined ? undefined : q.good ? 'good' as const : 'bad' as const }] : []));
/** The street, and whoever is on it with him. */
const Plain: Drawing = ({ v, people, met }) => <><StStreet hour={v.clock.at} of={Math.max(1, v.clock.list.length - 1)} seed={v.year + v.key.length} men={people.length ? 0 : 1} />{met || (people.length > 0 && <StSeats list={people} />)}</>;

export function VigilOverlay() {
  const s = usePlay<V>({ page: 'vigil', act: 'vigil', home: { do: 'home' } }), { v } = s, [word, setWord] = useState(false), was = useRef('');
  const beat = v?.beat && `${v.beat.key}:${v.beat.n}`, end = v?.end?.key;
  useEffect(() => { if (v?.tune) room.music(v.tune); }, [v?.tune]);
  // it can take a quarter of an hour, and all of it is one day: the book is put away as it begins, and when it's over
  const at = v && `${v.key} ${v.end?.key ?? ''}`;
  useEffect(() => { if (!at) return; const t = setTimeout(() => window.dispatchEvent(new Event('lt-keep')), 1500); return () => clearTimeout(t); }, [at]);
  useEffect(() => { if (v?.beat?.noise) room.play(v.beat.noise); if (v?.beat?.noise === 'slam') s.quake(); }, [beat]);
  // the end of it: a word on the dark, and then what came of it
  useEffect(() => {
    if (!end || was.current === end) return;
    was.current = end; setWord(true); room.music(''); room.play(v?.end?.good === undefined ? 'shut' : v.end.good ? 'win' : 'lose');
    void s.wait(2100).then(() => setWord(false));
  }, [end]);
  if (v === undefined) return <Waiting />;
  if (!v) return null;
  const go = (key: string, noise?: string) => { void s.go({ do: 'go', key }, noise ?? 'page'); }, people = seats(v), Set = SETS[v.key] ?? Plain, met = v.beat?.who && v.refs[v.beat.who.id] ? <StMet p={v.refs[v.beat.who.id]} mood={v.beat.who.mood} /> : null;
  const spot = (name: string) => { const a = v.answers.find((q) => q.spot === name && !q.off), on = () => { if (a && !s.busy) go(a.key, a.noise); }; return a && { className: 'vg-spot', role: 'button', tabIndex: -1, 'aria-label': a.say, onClick: on }; };
  return (
    <Stage className={`vg vg-${v.key}`} title={v.title} sub={v.where} busy={s.busy} view={beat ?? 'end'} onTouch={() => s.touch()}
      strip={<><StHours list={v.clock.list} at={v.clock.at} tips={v.clock.tip ? { [v.clock.at]: v.clock.tip } : {}} />{v.gauges.length > 0 && <div className="vg-gauges">{v.gauges.map((g) => <StBar key={g.key} label={<Hover tip={<><h5>{g.label}</h5><div>{typo(g.tip)}</div></>}>{g.label}</Hover>} word={g.word} n={g.n} low={g.red} />)}</div>}</>}
      set={<Set v={v} d={v.drawn} spot={spot} met={met} people={people} busy={s.busy} />}
      table={v.have.length ? v.have.map((h) => <StCard key={h.key}><Hover tip={<><h5>{h.label}</h5><div>{typo(h.tip)}</div></>}>{h.label}</Hover></StCard>) : undefined}
      over={word && v.end ? <StWord good={v.end.good}>{v.end.word}</StWord> : undefined}
      foot={v.end ? { go: { label: v.end.home, on: () => void s.home() } } : {
        leave: v.leave ? { on: () => void s.go({ do: 'auto' }, 'shut'), tip: v.leave } : undefined,
        walk: v.walk ? { on: () => void s.go({ do: 'walk' }, 'shut'), tip: v.walk.tip, sure: v.walk.sure } : undefined }}>
      {v.came && <StCame good={v.came.good}>{v.came.t}</StCame>}
      {v.end ? <>
        <h3>{typo(v.end.word)}</h3><StTold>{v.end.words}</StTold>
        {v.end.marks.length > 0 && <section className="vg-marks"><h4>What came of it</h4><ul>{v.end.marks.map((m, i) => <li key={i}>{typo(m)}</li>)}</ul></section>}
      </> : v.beat && <>
        {v.beat.title && <h3>{typo(v.beat.title)}</h3>}
        <StTold>{v.beat.words}</StTold>
        {v.beat.says && <StSaid who={v.refs[v.beat.says.who.id]?.first}>{`"${v.beat.says.t}"`}</StSaid>}
        <StAnswers label="What you could do">{v.answers.map((a) => <StAnswer key={`${beat}:${a.key}`} say={a.say} hint={a.hint} off={a.off} hard={a.hard} sure={a.sure} busy={s.busy} price={a.off ? undefined : { money: a.money, odds: a.odds === undefined ? undefined : oddsWord(a.odds), why: a.why }} onPick={() => go(a.key, a.noise)} />)}</StAnswers>
      </>}
      {v.notes.length > 0 && <section className="vg-notes"><h4><Hover tip="Things that you've seen or been told tonight. Some of the answers are only there because of them.">What you've noticed</Hover></h4><ul>{v.notes.map((n, i) => <li key={i}>{n.who !== undefined && v.refs[n.who] && <Portrait p={v.refs[n.who]} size={40} />}<span>{typo(n.t)}</span></li>)}</ul></section>}
      <StLog list={v.log} max={v.end ? 6 : 3} />
    </Stage>
  );
}
