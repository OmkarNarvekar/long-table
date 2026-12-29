// The courtroom. The sim sends what can be seen (`courtView`) and, after everything that you do, a script of what happened (`Beat[]`).
// This page draws the one and has `Stage` play the other. It never knows which line is the lie, or what a paper is good for.
import { useEffect, useMemo, useReducer, useRef, useState, type ReactNode } from 'react';
import type { courtView } from '../../../sim/v2/court/view';
import type { Beat } from '../../../sim/v2/court/kit';
import type { Mood } from '../../../sim/face';
import type { Page } from '../../../sim/v2/named';
import type { PersonRef } from '../../../sim/viewtypes';
import { sim } from '../../client';
import { Hover, Portrait, typo, useNav } from '../../components';
import { cap, W } from '../bits';
import { room } from './sound';
import { Stage, type Look } from './stage';
import './court.css';

type V = Page<NonNullable<ReturnType<typeof courtView>>>;
type Paper = V['papers'][number];
const get = () => sim.query<V | null>({ q: 'ext', page: 'court' });
const Face = ({ p, mood, size, live }: { p?: PersonRef; mood?: Mood; size: number; live?: boolean }) => (p ? <Portrait p={mood && p.face ? { ...p, face: { ...p.face, mood } } : p} size={size} live={live} bare={live} /> : null);
const voice = (p?: PersonRef) => (p?.sex === 'f' ? 430 : 230);

export function CourtOverlay() {
  const nav = useNav(), [v, setV] = useState<V | null>(), [, draw] = useReducer((n: number) => n + 1, 0), stage = useRef<Stage>(undefined);
  const [at, setAt] = useState(0), [hand, setHand] = useState<number>(), [sheet, setSheet] = useState(false), [note, setNote] = useState<string>(), [title, setTitle] = useState(true), [sound, setSound] = useState(room.on);
  const root = useRef<HTMLElement>(null);
  useEffect(() => { let live = true; void get().then((x) => { if (!live) return; if (x) stage.current = new Stage(x.jury, draw); setV(x); if (x?.stage === 'court') room.music(x.round === 2 ? 'press' : 'court'); else if (x?.stage === 'why') room.music('hush'); }); return () => { live = false; stage.current?.leave(); }; }, []);
  useEffect(() => { root.current?.focus({ preventScroll: true }); }, [!!v]);
  const s = stage.current, busy = !!s?.busy, look = s?.look, i = v ? Math.min(at, Math.max(0, v.lines.length - 1)) : 0;

  /** Does one thing, plays what came of it, and only then shows how things stand. */
  const act = async (arg: string | { k: string; a?: number; b?: number }) => {
    if (!s || s.busy) return; s.busy = true; setNote(undefined); setSheet(false); draw();
    try {
      const { beats } = await sim.command<{ beats: Beat[] }>({ c: 'ext', act: 'court', arg }), after = await get(); if (!v || !after) return;
      await s.run(beats); s.show({ line: undefined, cut: undefined, verdict: undefined, banner: undefined, jury: after.jury });
      if (after.round !== v.round || after.stage !== v.stage) { setAt(Math.max(0, after.lines.findIndex((l) => l.fresh))); setHand(undefined); } else if (hand !== undefined && after.papers[hand]?.gone) setHand(undefined);
      s.show({ who: undefined, mood: undefined, sunk: after.stage === 'why' }); setV(after);
    } finally { s.busy = false; draw(); }
  };
  const home = async () => { if (busy) return; room.music(''); room.play('page'); await sim.command({ c: 'ext', act: 'court', arg: 'home' }); nav.refresh(); };
  const clerk = async () => { const r = await sim.command<{ line?: number }>({ c: 'ext', act: 'court', arg: 'hint' }), after = await get(); if (after) setV(after); setSheet(false); if (r.line === undefined) return; if (r.line >= 0) setAt(r.line); setNote(r.line < 0 ? 'Your clerk has read it all twice, and can’t find anything wrong with it.' : 'Your clerk coughed, and looked very hard at this one.'); };
  const step = (d: number) => { if (v?.lines.length) { setNote(undefined); setAt((i + d + v.lines.length) % v.lines.length); } };
  const flip = () => setSound(room.toggle());

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return; e.stopImmediatePropagation(); const on = (e.target as HTMLElement | null)?.closest?.('button'), go = e.key === 'Enter' || e.key === ' ';
      if (e.key === 'Escape') setSheet(false);
      else if (go && s?.busy) { e.preventDefault(); s.touch(); }
      else if (go && !on) { e.preventDefault(); root.current?.querySelector<HTMLElement>('[data-first]')?.click(); }
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { if (!s?.busy && !sheet) step(e.key === 'ArrowLeft' ? -1 : 1); }
    };
    window.addEventListener('keydown', key, true); return () => window.removeEventListener('keydown', key, true);
  });
  if (v === undefined) return <div className="veil ct-veil" />;
  if (!v || !s || !look) return null;

  const idle = v.stage === 'court' && !busy, line = v.lines[i], who = v.refs[look.who ?? v.witness.id], mood = look.mood ?? (v.stage === 'why' ? 'grief' : idle && line ? line.mood : v.witness.mood);
  const touch = (e: React.MouseEvent) => { if ((e.target as HTMLElement).closest('.term')) return; if (busy) s.touch(); };
  return (
    <div className="veil ct-veil"><section ref={root} tabIndex={-1} className="ct" role="dialog" aria-modal="true" aria-label={v.title} onClickCapture={touch}>
      <div className="ct-floor" ref={(e) => { s.floor = e; }}>
        <header className="ct-top"><Jury n={look.jury} hop={look.hop} need={v.need} /><button className="ct-snd" aria-pressed={sound} onClick={flip}>{sound ? 'Sound on' : 'Sound off'}</button></header>
        <Bench p={who} mood={mood} sunk={look.sunk} ref={(e) => { s.person = e; }} name={who ? `${who.first} ${who.last}` : ''} nature={idle ? { label: v.witness.nature, tip: v.witness.tip } : undefined} onIn={() => s.move('in')} />
        {idle && line ? <Speech key={`${v.id}.${v.round}.${i}`} s={s} t={`“${line.t}”`} as="say" pitch={voice(who)} more="Next" onTap={() => step(1)} note={note} fresh={line.fresh} />
          : <Speech key={look.line?.t ?? 'quiet'} s={s} t={look.line?.t ?? ''} as={look.line?.as ?? 'nar'} pitch={look.line?.as === 'say' ? voice(who) : look.line?.as === 'you' ? 300 : 0} more={look.line?.more} />}
        {idle && <Controls v={v} at={i} setAt={(n) => { setNote(undefined); setAt(n); }} step={step} hand={hand} open={() => { room.play('page'); setSheet(true); }} act={act} />}
      </div>
      {look.banner && <div className="ct-ban" role="status">{look.banner}</div>}
      {sheet && <Papers v={v} line={idle ? line?.t : undefined} hand={hand} pick={(n) => { room.play('page'); setHand(n === hand ? undefined : n); setSheet(false); }} close={() => { room.play('page'); setSheet(false); }} clerk={clerk} rest={() => void act('rest')} />}
      {!busy && v.stage === 'before' && (title ? <Title v={v} go={() => { room.play('slam'); setTitle(false); }} /> : <Before v={v} sound={sound} go={(on) => { if (on && !room.on) flip(); void act('in'); }} leave={() => void act('leave')} />)}
      {!busy && !sheet && v.stage === 'why' && v.why && <Why v={v} act={act} papers={() => setSheet(true)} />}
      {!busy && v.stage === 'over' && <News v={v} home={home} />}
      {look.verdict && <Verdict x={look.verdict} judge={v.refs[look.verdict.judge ?? v.da.id]} />}
      {look.cut && <CutTo look={look} p={v.refs[look.cut.beat.who]} />}
      <div className="ct-light" ref={(e) => { s.light = e; }} aria-hidden="true" />
    </section></div>
  );
}

// ---------------------------------------------------------------- the room

const Jury = ({ n, hop, need }: { n: number; hop?: number; need: number }) => (
  <div className="ct-jury"><span role="img" aria-label={`${n} of the twelve jurors are with you. You need ${need}.`}>{Array.from({ length: 12 }, (_, i) => <svg key={i} className={`${i < n ? 'on' : ''}${hop === i ? ' hop' : ''}`} viewBox="0 0 18 28" aria-hidden="true"><path d="M9 2a5 5.6 0 0 1 0 11.2A5 5.6 0 0 1 9 2M1.4 27c0-7 2.6-11 7.6-11s7.6 4 7.6 11Z" /></svg>)}</span><W k="ctjury">{n} of 12</W></div>
);
function Bench({ p, mood, sunk, name, nature, ref, onIn }: { p?: PersonRef; mood: Mood; sunk?: boolean; name: string; nature?: { label: string; tip: string }; ref: (e: HTMLElement | null) => void; onIn: () => void }) {
  useEffect(onIn, [p?.id]);
  return <div className="ct-bench"><Wall /><div className={`ct-who${sunk ? ' sunk' : ''}`}><div ref={ref}><Face p={p} mood={mood} size={300} live /></div></div><Rail />{name && <div className="ct-name">{name}</div>}{nature && <div className="ct-nature"><Hover tip={<><h5>{nature.label}</h5><div>{typo(nature.tip)}</div></>}>{nature.label}</Hover></div>}</div>;
}
const Wall = () => (
  <svg className="ct-wall" viewBox="0 0 400 340" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <defs><pattern id="ct-h" width="4" height="3.2" patternUnits="userSpaceOnUse"><path d="M0 1.6H4" stroke="var(--pt-ink)" strokeWidth=".45" opacity=".5" /></pattern><pattern id="ct-v" width="3" height="4" patternUnits="userSpaceOnUse"><path d="M1.5 0V4" stroke="var(--pt-ink)" strokeWidth=".8" opacity=".6" /></pattern></defs>
    <rect x="-300" width="1000" height="340" fill="url(#ct-h)" />
    <g fill="var(--pt-paper)" stroke="var(--pt-ink)" strokeWidth="1.6"><path d="M20 -5V210H92V-5M308 -5V210H380V-5" /><path d="M31 -5V96H81V-5M319 -5V96H369V-5M31 110H81V198H31ZM319 110H369V198H319Z" fill="url(#ct-v)" /><path d="M-300 210H700V222H-300ZM-300 222H700V340H-300Z" /></g>
    <g fill="url(#ct-v)" stroke="var(--pt-ink)" strokeWidth="1.2"><path d="M-60 236H10V340H-60ZM24 236H94V340H24ZM306 236H376V340H306ZM390 236H460V340H390Z" /></g>
  </svg>
);
const Rail = () => <svg className="ct-rail" viewBox="0 0 400 50" preserveAspectRatio="none" aria-hidden="true"><g fill="var(--pt-paper)" stroke="var(--pt-ink)" strokeWidth="1.6"><path d="M-2 14H402V52H-2Z" /><path d="M-2 14H402V52H-2Z" fill="url(#ct-v)" /><path d="M-2 4H402V14H-2Z" /></g></svg>;

/** A line of speech, typed out. A tap finishes it, and the next tap goes on. */
function Speech({ s, t, as, pitch, more, onTap, note, fresh }: { s: Stage; t: string; as: 'say' | 'you' | 'nar'; pitch: number; more?: string; onTap?: () => void; note?: string; fresh?: boolean }) {
  const text = typo(t), still = useMemo(() => matchMedia('(prefers-reduced-motion: reduce)').matches, []), [n, setN] = useState(still ? text.length : 0), done = n >= text.length;
  useEffect(() => { if (done) { s.typing(); return; } s.typing(() => setN(text.length)); const ch = text[n], id = setTimeout(() => { if (pitch && n % 3 === 1 && /\w/.test(ch)) room.play('blip', pitch * (1 + (n % 5) * 0.02)); setN(n + 1); }, /[.?!]/.test(text[n - 1] ?? '') ? 210 : text[n - 1] === ',' ? 100 : 21); return () => clearTimeout(id); }, [n, done]);
  useEffect(() => () => s.typing(), []);
  return <div className={`ct-box ${as}${fresh ? ' fresh' : ''}`} onClick={onTap && (() => (done ? onTap() : setN(text.length)))}><p aria-hidden="true">{text.slice(0, n)}<span className="u">{text.slice(n)}</span></p><p className="sr" aria-live="polite">{text}</p>{note && <p className="ct-note">{note}</p>}{done && more && text && <span className="ct-more" aria-hidden="true">{more}</span>}</div>;
}

// ---------------------------------------------------------------- what you can do

const Arrow = ({ d }: { d: number }) => <svg viewBox="0 0 20 20" aria-hidden="true"><path d={d < 0 ? 'M13 3L5 10l8 7' : 'M7 3l8 7-8 7'} fill="none" stroke="currentColor" strokeWidth="2.6" /></svg>;
function Controls({ v, at, setAt, step, hand, open, act }: { v: V; at: number; setAt: (n: number) => void; step: (d: number) => void; hand?: number; open: () => void; act: (a: string | { k: string; a?: number; b?: number }) => Promise<void> }) {
  const p: Paper | undefined = hand === undefined ? undefined : v.papers[hand], left = p?.ways.filter((w) => !w.shut) ?? [];
  return (
    <div className="ct-ctl">
      <div className="ct-nav"><button className="ar" onClick={() => step(-1)} aria-label="The line before"><Arrow d={-1} /></button><div className="dots">{v.lines.map((l, i) => <button key={i} className={`${i === at ? 'on' : ''}${l.fresh ? ' fresh' : ''}`} aria-label={`Line ${i + 1}`} aria-current={i === at} onClick={() => setAt(i)}>{i + 1}</button>)}</div><button className="ar" onClick={() => step(1)} aria-label="The next line"><Arrow d={1} /></button></div>
      <div className="ct-met"><span><Hover tip={<><h5>Questions left</h5><div>How many the judge will put up with. Each kind of question does something different.</div>{v.asks.map((q) => <div key={q.key} style={{ marginTop: 4 }}><b>{q.name}.</b> {typo(q.tip)}</div>)}</>}>Questions left</Hover> <b>{v.left}</b></span><span className={v.fright >= v.nerve - 1 ? 'hot' : ''}><W k="ctfright">Fright</W><span className="pips" role="img" aria-label={`${v.fright} of ${v.nerve}`}>{Array.from({ length: v.nerve }, (_, i) => <i key={i} className={i < v.fright ? 'on' : ''} />)}</span></span></div>
      <div className="ct-qs">{v.asks.map((q) => <button key={q.key} className={q.shut ? 'shut' : left.some((w) => w.key === q.key) ? 'need' : ''} disabled={q.off || q.shut} onClick={() => void act(`ask:${q.key}`)}>{q.name}</button>)}</div>
      <p className="ct-way">{p ? p.ways.length ? <><W k="ctways">Ways out</W>: {p.ways.map((w, i) => <span key={w.key}>{i ? '; ' : ''}{w.shut ? <s>{typo(w.t)}</s> : typo(w.t)}</span>)}.</> : 'This one is about why, and not about what.' : 'Ask about something, or choose a paper to use.'}</p>
      <div className="ct-act"><button onClick={open} data-first={p ? undefined : ''}>{p ? 'Another paper' : 'Your papers'}</button><button className="lay" disabled={!p} data-first={p ? '' : undefined} onClick={() => void act({ k: 'lay', a: at, b: hand })}>{p ? <>Lay it down<small>{typo(p.name)}, against line {at + 1}</small></> : 'No paper in hand'}</button></div>
    </div>
  );
}
function Papers({ v, line, hand, pick, close, clerk, rest }: { v: V; line?: string; hand?: number; pick: (n: number) => void; close: () => void; clerk: () => void; rest: () => void }) {
  const why = v.stage === 'why';
  return (
    <div className="ct-sheet" role="group" aria-label="Your papers"><div className="q">{why ? `What do they say about why?` : `“${typo(line ?? '')}”`}</div>
      <div className="ls">{v.papers.map((p, i) => <button key={i} className={`ct-paper${p.gone ? ' gone' : ''}${p.hand ? ' hand' : ''}`} aria-pressed={hand === i} disabled={p.gone || why} onClick={() => pick(i)}><b>{typo(p.name)}</b><span>{typo(p.text)}</span></button>)}</div>
      <div className="ft"><button onClick={close}>Back</button>{!why && v.hints > 0 && <button onClick={clerk}>Ask your clerk<small>{v.hints} left</small></button>}{!why && <button onClick={rest}>No more questions<small>Leave it to the jury</small></button>}</div></div>
  );
}

// ---------------------------------------------------------------- before and after

const Full = ({ dark, children, tap }: { dark?: boolean; children: ReactNode; tap?: boolean }) => <div className={`ct-full${dark ? ' dark' : ''}${tap ? ' tap' : ''}`}><div>{children}</div></div>;
const Title = ({ v, go }: { v: V; go: () => void }) => <Full dark><p className="ct-yr up1">{v.year}</p><h1 className="ct-big up2">{typo(v.title)}</h1><button className="ct-go up3" data-first="" onClick={go}>Go on</button></Full>;
function Before({ v, sound, go, leave }: { v: V; sound: boolean; go: (on: boolean) => void; leave: () => void }) {
  return <Full><h2>{v.his ? 'They’ve come for you' : 'Before you go in'}</h2><div className="ct-brief"><Face p={v.refs[v.accused.id]} mood={v.own ? undefined : 'uneasy'} size={110} /><p>{typo(v.brief ?? '')}</p></div>
    <p className="nt">{v.law.self ? 'You’re the lawyer, so you do the talking.' : `${typo(cap(v.law.name))} does the talking. You sit behind, and pass the questions along.`} You need <W k="ctjury">seven of the jury</W>.</p>{v.notes.map((t) => <p key={t} className="nt">{typo(t)}</p>)}
    {v.first && <p className="nt"><b>How it’s done.</b> The witness is lying about something, and one of your papers proves it. But anybody who is shown a paper looks for a <W k="ctways">way out</W>. Shut the ways out first, with questions that sound like nothing. Then lay the paper down.</p>}
    <button className="ct-go" data-first="" onClick={() => go(false)}>Go in</button>{!sound && <button className="ct-go alt" onClick={() => go(true)}>Go in, with the sound on</button>}<button className="ct-go alt" onClick={leave}>{v.law.self ? 'Don’t make a day of it' : `Leave it to ${typo(v.law.name)}`}<small>The jury decides without you. It goes on how strong the case is, and how good the lawyer.</small></button></Full>;
}
function Why({ v, act, papers }: { v: V; act: (a: string) => Promise<void>; papers: () => void }) {
  const y = v.why!;
  return <Full><h2>Why did {y.of} say it?</h2><p>{typo(y.line)}{y.can ? ' Whatever you say next will be said out loud, about somebody.' : ''}</p>
    {y.opts.map((o) => <button key={o.key} className="ct-opt" onClick={() => void act(`why:${o.key}`)}>{v.refs[o.who] ? <Face p={v.refs[o.who]} mood={o.mood} size={62} /> : <i className="ct-nobody" aria-hidden="true">?</i>}<span>{typo(o.label)}</span></button>)}
    {y.can && <button className="ct-opt no" onClick={() => void act('why:none')}><span>“No more questions.”<small>{y.of === 'she' ? 'She' : 'He'} will know what you didn’t ask.</small></span></button>}
    <button className="ct-go alt" onClick={papers}>Look at your papers</button></Full>;
}
function Verdict({ x, judge }: { x: NonNullable<Look['verdict']>; judge?: PersonRef }) {
  return <Full dark tap>{x.ask ? <><div className="ct-judge"><Face p={judge} mood="calm" size={220} live /></div><p className="ct-ask">“Has the jury made up its mind?”</p><p className="ct-ask up3">It has.</p>{x.more && <p className="ct-on">Go on</p>}</> : <div className={`ct-words${x.won ? '' : ' bad'}`} role="status">{x.words.map((w) => <span key={w}>{w}</span>)}</div>}</Full>;
}
function News({ v, home }: { v: V; home: () => void }) {
  const n = v.news; useEffect(() => room.play('page'), []); if (!n) return null;
  return <Full><article className="ct-news"><div className="mh">The Evening Clarion</div><div className="dl"><span>{n.date}</span><span>{n.price}</span></div><h1>{typo(n.head)}</h1><div className="sb">{typo(n.sub)}</div><div className="bd"><Face p={v.refs[n.who]} mood={n.mood} size={170} /><div>{n.body.map((t) => <p key={t}>{typo(t)}</p>)}</div></div><div className="sm">{typo(n.small)}</div></article>
    <p className="ct-count"><W k="ctjury">The jury</W>: {v.jury} of 12, and you needed {v.need}. {v.won ? 'It’s over.' : ''}</p><button className="ct-go" data-first="" onClick={home}>Fold it up, and go home</button></Full>;
}

// ---------------------------------------------------------------- the moment

const RAYS = Array.from({ length: 44 }, (_, i) => { const a = (i * Math.PI) / 22, w = 0.012 + ((i * 7) % 5) * 0.008, r = 34 + ((i * 13) % 17), at = (d: number, x: number) => `${(d * Math.cos(x)).toFixed(1)} ${(d * Math.sin(x)).toFixed(1)}`; return `M${at(r, a)}L${at(150, a - w)} ${at(150, a + w)}Z`; }).join('');
function CutTo({ look, p }: { look: Look; p?: PersonRef }) {
  const { step, beat, wide } = look.cut!;
  return <div className={`ct-cut ${step}`}>{step === 'word' ? <><svg className="rays" viewBox="-100 -100 200 200" aria-hidden="true"><path d={RAYS} fill="var(--ct-cream)" /></svg><div className="word" role="status">{beat.word}</div></>
    : step === 'paper' ? <><div className={`doc${beat.paper.hand ? ' hand' : ''}`}><b>{typo(beat.paper.name)}</b><span>{typo(beat.paper.text)}</span></div><p className="ct-on">Go on</p></>
      : <div className={`eyes${wide ? ' wide' : ''}`} key={wide ? 'w' : 'n'}><Face p={p} mood={beat.mood} size={900} live /></div>}</div>;
}
