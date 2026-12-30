// The courtroom. The sim sends what can be seen (`courtView`) and, after everything that you do, a script of what happened (`Beat[]`).
// This page draws the one and has the script (stage.ts) play the other. It never knows which line is the lie, or what a paper is good for.
import { useEffect, useMemo, useReducer, useRef, useState } from 'react';
import type { courtView } from '../../../sim/v2/court/view';
import type { Beat } from '../../../sim/v2/court/kit';
import type { Mood } from '../../../sim/face';
import type { Page } from '../../../sim/v2/named';
import type { PersonRef } from '../../../sim/viewtypes';
import { sim } from '../../client';
import { Hover, typo, useNav } from '../../components';
import { Sitter as Face } from '../../people';
import { cap, W } from '../bits';
import { room } from './sound';
import { Stage, StAnswer, StAnswers, StPaper, StPips, StStamp, StTold, StWord, Waiting } from '../stage/Stage';
import { Stage as Script, type Look } from './stage';
import './room.css';

type V = Page<NonNullable<ReturnType<typeof courtView>>>;
type Paper = V['papers'][number];
const get = () => sim.query<V | null>({ q: 'ext', page: 'court' });
const voice = (p?: PersonRef) => (p?.sex === 'f' ? 430 : 230);

export function CourtOverlay() {
  const nav = useNav(), [v, setV] = useState<V | null>(), [, draw] = useReducer((n: number) => n + 1, 0), script = useRef<Script>(undefined), most = useRef(0);
  const [at, setAt] = useState(0), [hand, setHand] = useState<number>(), [note, setNote] = useState<string>();
  useEffect(() => { let live = true; void get().then((x) => { if (!live) return; if (x) script.current = new Script(x.jury, draw); setV(x); if (x?.stage === 'court') room.music(x.round === 2 ? 'press' : 'court'); else if (x?.stage === 'why') room.music('hush'); }); return () => { live = false; script.current?.leave(); }; }, []);
  const s = script.current, busy = !!s?.busy, look = s?.look, i = v ? Math.min(at, Math.max(0, v.lines.length - 1)) : 0;
  useEffect(() => { if (s) s.floor = document.querySelector<HTMLElement>('.stg-body'); });

  /** Does one thing, plays what came of it, and only then shows how things stand. */
  const act = async (arg: string | { k: string; a?: number; b?: number }) => {
    if (!s || s.busy) return; s.busy = true; setNote(undefined); draw();
    try {
      const { beats } = await sim.command<{ beats: Beat[] }>({ c: 'ext', act: 'court', arg }), after = await get(); if (!v || !after) return;
      await s.run(beats); s.show({ line: undefined, cut: undefined, verdict: undefined, banner: undefined, jury: after.jury });
      if (after.round !== v.round || after.stage !== v.stage) { setAt(Math.max(0, after.lines.findIndex((l) => l.fresh))); setHand(undefined); } else if (hand !== undefined && after.papers[hand]?.gone) setHand(undefined);
      s.show({ who: undefined, mood: undefined, sunk: after.stage === 'why' }); setV(after);
    } finally { s.busy = false; draw(); }
  };
  const home = async () => { if (busy) return; room.music(''); room.play('page'); await sim.command({ c: 'ext', act: 'court', arg: 'home' }); nav.refresh(); };
  const clerk = async () => { const r = await sim.command<{ line?: number }>({ c: 'ext', act: 'court', arg: 'hint' }), after = await get(); if (after) setV(after); if (r.line === undefined) return; if (r.line >= 0) setAt(r.line); setNote(r.line < 0 ? 'Your clerk has read it all twice, and can’t find anything wrong with it.' : 'Your clerk coughed, and looked very hard at this one.'); };
  const step = (d: number) => { if (v?.lines.length) { setNote(undefined); setAt((i + d + v.lines.length) % v.lines.length); } };
  if (v === undefined) return <Waiting />;
  if (!v || !s || !look) return null;

  most.current = Math.max(most.current, v.left);
  const idle = v.stage === 'court' && !busy, over = v.stage === 'over' && !busy, before = v.stage === 'before' && !busy, line = v.lines[i];
  const who = v.refs[look.who ?? (before ? v.accused.id : over ? v.accused.id : v.witness.id)], mood = look.mood ?? (over ? (v.news?.who === v.accused.id ? v.news.mood : v.won ? 'warm' : 'grief') : before ? (v.own ? undefined : 'uneasy') : v.stage === 'why' ? 'grief' : idle && line ? line.mood : v.witness.mood);
  const paper: Paper | undefined = hand === undefined ? undefined : v.papers[hand];
  const key = (e: KeyboardEvent) => {
    const go = e.key === 'Enter' || e.key === ' ';
    if (go && busy) { s.touch(); return true; }
    if (idle && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { step(e.key === 'ArrowLeft' ? -1 : 1); return true; }
    return false;
  };
  const foot = busy ? { go: { label: look.line?.more ?? 'Go on', on: () => undefined } }
    : before ? { go: { label: 'Go in', on: () => void act('in') }, leave: { label: v.law.self ? 'Don’t make a day of it' : `Leave it to ${v.law.name}`, on: () => void act('leave'), tip: 'The jury decides without you. It goes on how strong the case is, and how good the lawyer.' } }
    : over ? { go: { label: 'Fold it up, and go home', on: () => void home() } }
    : v.stage === 'why' ? undefined
    : { go: { label: 'Lay it down', hint: paper && `${paper.name}, against line ${i + 1}`, off: !paper && 'Choose a paper to lay against it', on: () => void act({ k: 'lay', a: i, b: hand }) }, ...(v.hints > 0 ? { quiet: { label: `Ask your clerk (${v.hints} left)`, on: () => void clerk() } } : {}),
      leave: { label: 'No more questions', on: () => void act('rest'), sure: 'The jury goes out now, as it stands', tip: 'You sit down. The jury decides on what it has heard.' } };
  return (
    <Stage title={v.title} sub={String(v.year)} view={`${v.stage}${v.round}${busy}`} foot={foot} onKey={key} onTouch={() => { if (busy) s.touch(); }} className="crt"
      strip={<><Jury n={look.jury} hop={look.hop} need={v.need} />{v.stage === 'court' && <><StPips label={<Hover tip="How many the judge will put up with.">Questions</Hover>} n={v.left} of={most.current} /><Fright n={v.fright} of={v.nerve} /></>}</>}
      set={<>
        <Wall />
        <div className={`crt-who${look.sunk ? ' sunk' : ''}`}><Coming id={who?.id} on={() => s.move('in')}><div ref={(e) => { s.person = e; }}><Face p={who} mood={mood} size={300} live /></div></Coming></div>
        <Rail />
        <div className="crt-name"><b>{who ? `${who.first} ${who.last}` : ''}</b>{idle && <Hover tip={<><h5>{v.witness.nature}</h5><div>{typo(v.witness.tip)}</div></>}>{v.witness.nature}</Hover>}</div>
        {over && <div className="crt-end"><StStamp good={v.won}>{v.won ? 'Not guilty' : 'Guilty'}</StStamp></div>}
        <div className="crt-light" ref={(e) => { s.light = e; }} aria-hidden="true" />
      </>}
      over={look.cut ? <CutTo look={look} p={v.refs[look.cut.beat.who]} /> : look.verdict ? <Verdict x={look.verdict} judge={v.refs[look.verdict.judge ?? v.da.id]} /> : look.banner ? <StWord>{look.banner}</StWord> : undefined}>
      {busy && look.line && <Speech key={look.line.t} s={s} t={look.line.t} as={look.line.as} pitch={look.line.as === 'say' ? voice(who) : look.line.as === 'you' ? 300 : 0} />}
      {idle && line && <>
        <Speech key={`${v.id}.${v.round}.${i}`} s={s} t={`“${line.t}”`} as="say" pitch={voice(who)} fresh={line.fresh} />
        <div className="crt-lines" role="group" aria-label="What was said">{v.lines.map((l, n) => <button key={n} type="button" className={l.fresh ? 'fresh' : ''} aria-label={`Line ${n + 1}`} aria-pressed={n === i} onClick={() => { setNote(undefined); setAt(n); }}>{n + 1}</button>)}</div>
        {note && <p className="ink2" role="status">{note}</p>}
        <Questions v={v} p={paper} act={act} />
        <Papers v={v} hand={hand} pick={(n) => { room.play('page'); setHand(n === hand ? undefined : n); }} />
      </>}
      {before && <Before v={v} />}
      {!busy && v.stage === 'why' && v.why && <Why v={v} act={act} />}
      {over && <News v={v} />}
    </Stage>
  );
}

// ---------------------------------------------------------------- the room

export const Jury = ({ n, hop, need, k = 'ctjury' }: { n: number; hop?: number; need: number; k?: 'ctjury' | 'tpjury' }) => (
  <div className="crt-jury"><span role="img" aria-label={`${n} of the twelve jurors are with you. You need ${need}.`}>{Array.from({ length: 12 }, (_, i) => <svg key={i} className={`${i < n ? 'on' : ''}${hop === i ? ' hop' : ''}${i === need - 1 ? ' need' : ''}`} viewBox="0 0 18 28" aria-hidden="true"><path d="M9 2a5 5.6 0 0 1 0 11.2A5 5.6 0 0 1 9 2M1.4 27c0-7 2.6-11 7.6-11s7.6 4 7.6 11Z" /></svg>)}</span><W k={k}>{n} of 12</W></div>
);
const Fright = ({ n, of }: { n: number; of: number }) => <span className={`crt-fright${n >= of - 1 ? ' hot' : ''}`}><W k="ctfright">Fright</W><span role="img" aria-label={`${n} of ${of}`}>{Array.from({ length: of }, (_, i) => <i key={i} className={i < n ? 'on' : ''} />)}</span></span>;
/** Somebody else is standing there now. */
function Coming({ id, on, children }: { id?: number; on: () => void; children: React.ReactNode }) { useEffect(on, [id]); return children; }
const Wall = () => (
  <svg className="crt-wall" viewBox="0 0 400 340" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <rect className="a" x="-300" width="1000" height="340" />
    <path className="b" d="M20 -40V210H92V-40M308 -40V210H380V-40M-120 -40V210H-48V-40M448 -40V210H520V-40" /><path className="glass" d="M31 -40V96H81V-40M319 -40V96H369V-40M-109 -40V96H-59V-40M459 -40V96H509V-40" /><path className="l" d="M31 110H81V198H31ZM319 110H369V198H319ZM56 -40V96M344 -40V96M-109 110H-59V198H-109ZM459 110H509V198H459Z" />
    <path className="c" d="M-300 210H700V340H-300Z" /><path className="t" d="M-300 210H700V222H-300Z" /><path className="l" d="M-60 236H10V340H-60ZM24 236H94V340H24ZM306 236H376V340H306ZM390 236H460V340H390Z" />
  </svg>
);
const Rail = () => <svg className="crt-rail" viewBox="0 0 400 50" preserveAspectRatio="none" aria-hidden="true"><path className="c" d="M-2 14H402V52H-2Z" /><path className="t" d="M-2 4H402V14H-2Z" /></svg>;

/** A line of speech, typed out. A press finishes it, and the next one goes on. */
function Speech({ s, t, as, pitch, fresh }: { s: Script; t: string; as: 'say' | 'you' | 'nar'; pitch: number; fresh?: boolean }) {
  const text = typo(t), still = useMemo(() => matchMedia('(prefers-reduced-motion: reduce)').matches, []), [n, setN] = useState(still ? text.length : 0), done = n >= text.length;
  useEffect(() => { if (done) { s.typing(); return undefined; } s.typing(() => setN(text.length)); const ch = text[n], id = setTimeout(() => { if (pitch && n % 3 === 1 && /\w/.test(ch)) room.play('blip', pitch * (1 + (n % 5) * 0.02)); setN(n + 1); }, /[.?!]/.test(text[n - 1] ?? '') ? 210 : text[n - 1] === ',' ? 100 : 21); return () => clearTimeout(id); }, [n, done]);
  useEffect(() => () => s.typing(), []);
  return <blockquote className={`stg-said crt-said${as === 'you' ? ' own' : ''} ${as}${fresh ? ' fresh' : ''}`} onClick={() => setN(text.length)}><p aria-hidden="true">{text.slice(0, n)}<span className="u">{text.slice(n)}</span></p><p className="sr" aria-live="polite">{text}</p></blockquote>;
}

// ---------------------------------------------------------------- what you can do

/** The questions. With a paper in his hand, the way out that each of them shuts is written under it. */
function Questions({ v, p, act }: { v: V; p?: Paper; act: (a: string) => Promise<void> }) {
  return <>
    <StAnswers label="What to ask" cols={2} className="crt-ask">{v.asks.map((q) => { const w = p?.ways.find((x) => x.key === q.key); return <StAnswer key={q.key} say={q.name} tip={q.tip} hint={w && (w.shut ? <s>{typo(cap(w.t))}</s> : <span className="way">{typo(cap(w.t))}</span>)} off={q.off && 'The judge has heard enough'} state={q.shut ? 'kept' : undefined} onPick={() => void act(`ask:${q.key}`)} />; })}</StAnswers>
    {p && <p className="small ink2">{p.ways.some((w) => !w.shut) ? <>Those are the <W k="ctways">ways out</W> of it that are still open.</> : p.ways.length ? <>There’s no <W k="ctways">way out</W> of it now.</> : 'This one is about why, and not about what.'}</p>}
  </>;
}
const Papers = ({ v, hand, pick }: { v: V; hand?: number; pick?: (n: number) => void }) => <div className="crt-papers" role="group" aria-label="Your papers">{v.papers.map((p, i) => <StPaper key={i} title={p.name} hand={p.hand} gone={p.gone} on={hand === i} onPick={pick && (() => pick(i))}>{p.text}</StPaper>)}</div>;

// ---------------------------------------------------------------- before and after

function Before({ v }: { v: V }) {
  return <><StTold>{`${v.his ? 'They’ve come for you.' : 'It’s today.'}\n\n${v.brief ?? ''}`}</StTold>
    <p>{v.law.self ? 'You’re the lawyer, so you do the talking.' : `${typo(cap(v.law.name))} does the talking. You sit behind, and pass the questions along.`} You need <W k="ctjury">seven of the jury</W>.</p>{v.notes.map((t) => <p key={t}>{typo(t)}</p>)}
    {v.first && <p className="ink2">The witness is lying about something, and one of your papers proves it. But anybody who is shown a paper looks for a <W k="ctways">way out</W>. Shut the ways out first, with questions that sound like nothing. Then lay the paper down.</p>}</>;
}
function Why({ v, act }: { v: V; act: (a: string) => Promise<void> }) {
  const y = v.why!;
  return <><StTold>{`Why did ${y.of} say it?\n\n${y.line}${y.can ? ' Whatever you say next will be said out loud, about somebody.' : ''}`}</StTold>
    <StAnswers label={`Why ${y.of} said it`}>{y.opts.map((o) => <StAnswer key={o.key} say={<span className="crt-why">{v.refs[o.who] && <Face p={v.refs[o.who]} mood={o.mood} size={56} />}<span>{typo(o.label)}</span></span>} onPick={() => void act(`why:${o.key}`)} />)}
      {y.can && <StAnswer say="“No more questions.”" hint={`${y.of === 'she' ? 'She' : 'He'} will know what you didn’t ask.`} onPick={() => void act('why:none')} />}</StAnswers>
    <Papers v={v} /></>;
}
function Verdict({ x, judge }: { x: NonNullable<Look['verdict']>; judge?: PersonRef }) {
  if (!x.ask) return <StWord good={x.won}>{x.words.map((w) => <span key={w} className="crt-w">{w}</span>)}</StWord>;
  return <div className="crt-judge"><Face p={judge} mood="calm" size={320} live /><p>“Has the jury made up its mind?”</p><p className="yes">{x.more ? 'It has.' : ' '}</p></div>;
}
function News({ v }: { v: V }) {
  const n = v.news; useEffect(() => room.play('page'), []); if (!n) return null;
  return <article className="crt-news"><div className="mh">The Evening Clarion</div><div className="dl"><span>{n.date}</span><span>{n.price}</span></div><h1>{typo(n.head)}</h1><p className="sb">{typo(n.sub)}</p>{n.body.map((t) => <p key={t}>{typo(t)}</p>)}<p className="sm">{typo(n.small)}</p></article>;
}

// ---------------------------------------------------------------- the moment

const RAYS = Array.from({ length: 44 }, (_, i) => { const a = (i * Math.PI) / 22, w = 0.012 + ((i * 7) % 5) * 0.008, r = 34 + ((i * 13) % 17), at = (d: number, x: number) => `${(d * Math.cos(x)).toFixed(1)} ${(d * Math.sin(x)).toFixed(1)}`; return `M${at(r, a)}L${at(150, a - w)} ${at(150, a + w)}Z`; }).join('');
function CutTo({ look, p }: { look: Look; p?: PersonRef }) {
  const { step, beat, wide } = look.cut!;
  return <div className={`crt-cut ${step}`}>{step === 'word' ? <><svg className="rays" viewBox="-100 -100 200 200" aria-hidden="true"><path d={RAYS} fill="var(--pic-cloth)" /></svg><div className="word" role="status">{beat.word}</div></>
    : step === 'paper' ? <><div className={`doc${beat.paper.hand ? ' hand' : ''}`}><b>{typo(beat.paper.name)}</b><span>{typo(beat.paper.text)}</span></div></>
      : <div className={`eyes${wide ? ' wide' : ''}`} key={wide ? 'w' : 'n'}><Face p={p} mood={beat.mood} size={900} live /></div>}</div>;
}
