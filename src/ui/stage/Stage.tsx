// Every play by the hour is put on here (docs/UI.md, "Things that open"). It fills the window: a head bar, one strip for time or pressure,
// the set at the left (the picture and the people, dark), the page at the right (what was said, the answers, what came of it), and a foot.
// On a phone the same, stacked. The dark is where you look and the paper is what you're told: nothing is said in both.
//
//   const s = usePlay<V>({ page: 'livingnow', act: 'living', tune: 'hush', home: { do: 'home' } })
//     s.v       undefined while it is fetched, null when there is nothing. Return <Waiting /> for the first and null for the second
//     s.go(arg, noise?)      does one thing and fetches again. Resolves to what the sim said. Presses while it is busy are dropped
//     s.home()  tells the sim that it is over (`home`) and goes back to the page behind
//     s.busy    s.fresh()    s.send(arg) without the fetching    s.wait(ms) which a press cuts short    s.quake()  shakes the stage
//
//   <Stage title sub strip set table page={key} foot over sound>the page</Stage>
//     title, sub   the name of the thing, and where and when. The title never counts anything: the strip does
//     strip        one of <StHours> <StPips> <StBar>, or two of them. `end` on the stage is the one figure at the right end of it
//     set          the picture and the people. It never scrolls and is never empty: <StSeats>, <StStreet>, or a drawing of your own.
//                  Your own takes position absolute; inset 0. Whatever is chosen by pointing is in here and not on the page
//     table        what lies on the long table at the foot of the set: <StCard> and small drawings, or '' for bare wood. Leave out: no table
//     view         a new value takes the page back to the top (the beat, who is in front of you)
//     foot         { go: { label, on, off?, hint?, sure? }, quiet: { label, on }, leave: { on, tip, sure? }, walk: { on, tip, sure }, more? }
//                    go      the one main button. `off` is what is still missing, in its place ("Two chairs to fill"): never a dead button
//                    quiet   a harmless way back inside the play: "Back to the papers", "Somewhere else"
//                    leave   "Leave it to them": played for you. `tip` says what that means here. Leave it out if the sim can't do it
//                    walk    "Walk away": it's lost. Always pressed twice, and `sure` is the consequence, in its place
//                    label   on either of the two, when a name says it better: "Leave it to Mr Voss"
//                    more    a line of small switches over the button, usually a <Seg>
//     tall         the set is worked in (a plan, doors to hold): on a phone it gets more of the height
//     over         something that fills the body: <StWord>, a newspaper. The head stays
//     onKey        the keys that are the play's own. Say true for one that it has used
//     onEscape     closes what is open inside (a sheet of papers). Without it Escape does nothing: a play is left by its foot
//   Keys: 1 to 9 press the answers, Enter the main button. The page behind hears nothing. Focus goes in and stays in.
//
//   <StHours list={HOURS} at={2} tips={{ 6: 'After midnight...' }} />   the hours along the strip. Gone, now, to come
//   <StPips label={<W k="x">Questions</W>} n={3} of={5} round? />       what can be counted. Round is only for hours. The number is on hover
//   <StBar label word n low? mark? />                                   how much. Red when `low`
//   <StSeats on={id or ids} onPick hats? list={[{ p, mood?, name?, note?, stamp?, tone?, off?, gone? }]} />   people across the table, big, in two rows when there are more than six (four on a phone)
//   <StMet p mood? />              one person, very large, in front of the set: whoever is in the way
//   <StFace ... />                 a <Face> that never opens a file. Without onPick it isn't pressed
//   <StStreet hour men seed day? /> the street at night, and whoever is out walking along it
//   <StSaid who? own?>             somebody says it, in quotation marks if you put them there. `own`: you did
//   <StTold>                       what is happening, read large. The first line of a page
//   <StAnswers label? cols? keys?><StAnswer say hint price off hard sure onPick /></StAnswers>    those of sheet.tsx.
//                                  What you say is in quotation marks. One keyed list on a page; `keys={false}` for any other
//   <StCame good? label?>          what came of it. good undefined is neither
//   <StLog list max? />            what has happened so far, newest first
//   <StPaper title on? gone? hand? onPick?>   a document. `hand` is handwriting
//   <StStamp good?>                HELD, LENT, PASSED      <StWord good?>  one or two words on the dark, slammed
import { Fragment, useEffect, useLayoutEffect, useRef, useState, type ComponentProps, type CSSProperties, type ReactNode } from 'react';
import type { Mood } from '../../sim/face';
import type { PersonRef } from '../../sim/viewtypes';
import { sim } from '../client';
import { Hover, typo, useNav } from '../components';
import { Face } from '../people';
import { Portrait } from '../portrait';
import { room } from './room';
import './stage.css';

export { Answer as StAnswer, Answers as StAnswers } from '../sheet';
const set = (x: ReactNode) => (typeof x === 'string' ? typo(x) : x);
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const FOCUS = 'button:not(:disabled), [href], input:not(:disabled), [tabindex]:not([tabindex="-1"])';

// ---------------------------------------------------------------- the play

export interface PlayOf { page: string; act: string; tune?: string; home?: unknown }
/** Shakes the stage. */
export const quake = () => { if (!still()) document.querySelector('.stg-body')?.animate(['0,0', '-6px,4px', '6px,-4px', '-4px,2px', '0,0'].map((t) => ({ transform: `translate(${t})` })), { duration: 280 }); };
export function usePlay<V>({ page, act, tune = 'hush', home: bye = 'home' }: PlayOf) {
  const nav = useNav(), [v, setV] = useState<V | null>(), [busy, setBusy] = useState(false), live = useRef(true), at = useRef(false), skip = useRef<() => void>(undefined);
  const fresh = async () => { const x = await sim.query<V | null>({ q: 'ext', page }); if (live.current) setV(x ?? null); return x ?? null; };
  useEffect(() => { live.current = true; void fresh().then((x) => { if (x && live.current) room.music(tune); }); return () => { live.current = false; skip.current?.(); room.music(''); }; }, []);
  const send = <R,>(arg: unknown) => sim.command<R>({ c: 'ext', act, arg });
  const go = async <R = unknown,>(arg: unknown, noise = 'page'): Promise<R | undefined> => {
    if (at.current) return undefined;
    at.current = true; setBusy(true);
    try { room.play(noise); const r = await send<R>(arg); await fresh(); return r; } finally { at.current = false; if (live.current) setBusy(false); }
  };
  const home = async () => { if (at.current) return; at.current = true; setBusy(true); try { room.music(''); room.play('page'); await send(bye); nav.refresh(); await fresh(); } finally { at.current = false; if (live.current) setBusy(false); } };
  const wait = (ms: number) => new Promise<void>((done) => { if (!live.current || still()) { done(); return; } const end = () => { clearTimeout(t); skip.current = undefined; done(); }, t = setTimeout(end, ms); skip.current = end; });
  return { v, go, send, fresh, home, busy, wait, touch: () => skip.current?.(), quake };
}
export type Playing<V> = Omit<ReturnType<typeof usePlay<V>>, 'v'> & { v: V };
export const Waiting = () => <div className="stg-root night" aria-busy="true" />;

// ---------------------------------------------------------------- the stage

interface Exit { on: () => void; tip: ReactNode; sure?: string; label?: string }
export interface StageFoot { go?: { label: ReactNode; on: () => void; off?: string | false; hint?: ReactNode; sure?: string }; quiet?: { label: ReactNode; on: () => void }; leave?: Exit; walk?: Exit & { sure: string }; more?: ReactNode }
export interface StageProps { title: ReactNode; sub?: ReactNode; strip?: ReactNode; end?: ReactNode; set: ReactNode; table?: ReactNode; view?: string | number; foot?: StageFoot; over?: ReactNode; tall?: boolean; busy?: boolean; onEscape?: () => void; onKey?: (e: KeyboardEvent) => boolean | void; onTouch?: () => void; className?: string; children?: ReactNode }

export function Stage({ title, sub, strip, end, set: scene, table, view, foot, over, tall, busy, onEscape, onKey, onTouch, className = '', children }: StageProps) {
  const root = useRef<HTMLElement>(null), page = useRef<HTMLDivElement>(null), esc = useRef(onEscape), own = useRef(onKey), [sound, setSound] = useState(room.on);
  esc.current = onEscape; own.current = onKey;
  useLayoutEffect(() => {
    const el = root.current!, before = document.activeElement as HTMLElement | null;
    el.focus({ preventScroll: true });
    const key = (e: KeyboardEvent) => {
      // a sheet that is open over the play has the keys
      if (e.metaKey || e.ctrlKey || e.altKey || document.querySelector('.sh-veil')) return;
      const on = document.activeElement as HTMLElement | null, typing = /^(INPUT|TEXTAREA)$/.test(on?.tagName ?? '');
      if (!typing && own.current?.(e)) e.preventDefault();
      else if (e.key === 'Tab') {
        const xs = [...el.querySelectorAll<HTMLElement>(FOCUS)].filter((x) => x.offsetParent !== null), first = xs[0], last = xs[xs.length - 1];
        if (!first) e.preventDefault();
        else if (!on || !el.contains(on) || (e.shiftKey ? on === first || on === el : on === last)) { e.preventDefault(); (e.shiftKey ? last : first).focus(); }
      } else if (e.key === 'Escape') esc.current?.();
      else if (/^[1-9]$/.test(e.key) && !typing && !e.repeat) { const b = el.querySelectorAll<HTMLButtonElement>('.answers.keyed .opt')[Number(e.key) - 1]; if (b && !b.disabled) { e.preventDefault(); b.focus(); b.click(); } }
      else if (e.key === 'Enter' && !on?.closest('button, a, input') && !e.repeat) { e.preventDefault(); el.querySelector<HTMLButtonElement>('.stg-go:not(:disabled)')?.click(); }
      e.stopImmediatePropagation();
    };
    window.addEventListener('keydown', key, true);
    return () => { window.removeEventListener('keydown', key, true); if (before?.isConnected && before !== document.body) before.focus({ preventScroll: true }); };
  }, []);
  // an answer that has gone takes the focus with it
  useEffect(() => { const el = root.current!; if (!document.querySelector('.sh-veil') && !el.contains(document.activeElement)) el.focus({ preventScroll: true }); });
  useLayoutEffect(() => { page.current?.scrollTo({ top: 0 }); }, [view]);
  useEffect(() => {
    const el = page.current; if (!el) return undefined;
    const look = () => { el.classList.toggle('more', el.scrollHeight - el.clientHeight - el.scrollTop > 2); };
    look(); el.addEventListener('scroll', look, { passive: true });
    const seen = new ResizeObserver(look); seen.observe(el); for (const c of el.children) seen.observe(c);
    return () => { el.removeEventListener('scroll', look); seen.disconnect(); };
  });
  return (
    <section ref={root} tabIndex={-1} className={`stg-root night${busy ? ' busy' : ''}${className ? ` ${className}` : ''}`} role="dialog" aria-modal="true" aria-label={typeof title === 'string' ? title : undefined} onClickCapture={onTouch}>
      <header className="stg-head">
        <div><h2>{set(title)}</h2>{sub && <span>{set(sub)}</span>}</div>
        <button type="button" className="stg-sound" aria-pressed={sound} aria-label={sound ? 'Sound on' : 'Sound off'} title={sound ? 'Sound on' : 'Sound off'} onClick={() => setSound(room.toggle())}><svg viewBox="0 0 26 20" aria-hidden="true"><path d="M2 7H6L12 2V18L6 13H2Z" />{sound ? <path className="w" d="M16 6Q19 10 16 14M19.500 3.500Q24.500 10 19.500 16.500" /> : <path className="w" d="M16 7L22 13M22 7L16 13" />}</svg></button>
      </header>
      {(strip || end) && <div className="stg-strip">{strip}{end && <span className="stg-end">{set(end)}</span>}</div>}
      <div className={`stg-body${over ? ' covered' : ''}${tall ? ' tall' : ''}`}>
        <div className={`stg-set${table === undefined ? '' : ' wood'}`}><div className="stg-scene">{scene}</div>{table !== undefined && <LongTable>{table}</LongTable>}</div>
        <div className={`stg-side${document.documentElement.dataset.theme === 'dark' ? '' : ' lit'}`}>
          <div ref={page} className="stg-page">{children}</div>
          {foot && <Foot {...foot} busy={busy} />}
        </div>
        {over && <div className="stg-over">{over}</div>}
      </div>
    </section>
  );
}

/** A press that has to be meant: the first time it says what it would cost. */
function Twice({ sure, on, busy, children, className }: { sure?: string; on: () => void; busy?: boolean; className: string; children: (asked: boolean) => ReactNode }) {
  const [asked, setAsked] = useState(false), box = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!asked) return undefined;
    const other = (e: Event) => { if (!box.current?.contains(e.target as Node)) setAsked(false); };
    window.addEventListener('pointerdown', other);
    return () => window.removeEventListener('pointerdown', other);
  }, [asked]);
  return <button ref={box} type="button" className={`${className}${asked ? ' sure' : ''}`} aria-disabled={busy || undefined} onClick={() => { if (busy) return; if (sure && !asked) { setAsked(true); return; } setAsked(false); on(); }}>{children(asked)}</button>;
}
function Foot({ go, quiet, leave, walk, more, busy }: StageFoot & { busy?: boolean }) {
  return (
    <footer className="stg-foot">
      {more && <div className="stg-more">{more}</div>}
      {go && (go.off ? <p className="stg-wait" role="status">{set(go.off)}</p> : <Twice className="btn primary stg-go" sure={go.sure} on={go.on} busy={busy}>{(asked) => <><b>{set(asked ? go.sure : go.label)}</b>{go.hint && !asked && <small>{set(go.hint)}</small>}</>}</Twice>)}
      {(quiet || leave || walk) && <div className="stg-exits">
        {quiet && <button type="button" className="plink" aria-disabled={busy || undefined} onClick={() => { if (!busy) quiet.on(); }}>{set(quiet.label)}</button>}
        {leave && <Twice className="plink" sure={leave.sure} on={leave.on} busy={busy}>{(asked) => (asked ? set(leave.sure) : <Hover tip={<div>{set(leave.tip)}</div>}>{set(leave.label ?? 'Leave it to them')}</Hover>)}</Twice>}
        {walk && <Twice className="plink walk" sure={walk.sure} on={walk.on} busy={busy}>{(asked) => (asked ? set(walk.sure) : <Hover tip={<div>{set(walk.tip)}</div>}>{set(walk.label ?? 'Walk away')}</Hover>)}</Twice>}
      </div>}
    </footer>
  );
}

// ---------------------------------------------------------------- the strip

export const StHours = ({ list, at, tips = {} }: { list: string[]; at: number; tips?: Record<number, ReactNode> }) => (
  <ol className="stg-hours" aria-label={`It is ${list[at] ?? 'over'}`}>{list.map((h, i) => <li key={i} className={`${i < at ? 'gone' : i === at ? 'on' : ''}${(i - at) % 2 ? ' odd' : ''}`} aria-current={i === at ? 'time' : undefined}>{tips[i] ? <Hover tip={<div>{set(tips[i])}</div>}>{h}</Hover> : h}</li>)}</ol>
);
export const StPips = ({ label, n, of, round }: { label: ReactNode; n: number; of: number; round?: boolean }) => (
  <span className={`stg-pips${round ? ' round' : ''}`}><span>{set(label)}</span><span role="img" aria-label={`${n} of ${of} left`} title={`${n} of ${of} left`}>{Array.from({ length: Math.max(of, n) }, (_, i) => <i key={i} className={i < n ? 'on' : ''} />)}</span></span>
);
export const StBar = ({ label, word, n, low, mark }: { label: ReactNode; word?: ReactNode; n: number; low?: boolean; mark?: { from: number; to: number } }) => (
  <span className={`stg-bar${low ? ' low' : ''}`}><span>{set(label)}</span><span className="tr">{mark && <em style={{ left: `${mark.from}%`, width: `${mark.to - mark.from}%` }} />}<i style={{ width: `${Math.max(1, Math.min(100, n))}%` }} /></span>{word && <span className="wd">{set(word)}</span>}</span>
);

// ---------------------------------------------------------------- the set

/** The table. It is the same one in every play: only what is on it changes. */
const LongTable = ({ children }: { children?: ReactNode }) => (
  <div className="stg-table">
    <svg viewBox="0 0 900 120" preserveAspectRatio="none" aria-hidden="true"><path className="top" d="M40 0H860L900 120H0Z" /><path className="grain" d="M34 18H866M27 38H873M19 62H881M10 90H890" /><path className="lip" d="M40 0H860" /></svg>
    <svg className="ring" viewBox="0 0 60 26" aria-hidden="true"><ellipse cx="30" cy="13" rx="26" ry="10" /></svg>
    <div className="on">{children}</div>
  </div>
);
export const StCard = ({ children, on }: { children: ReactNode; on?: boolean }) => <span className={`stg-card lit${on ? ' on' : ''}`}>{children}</span>;

export interface Seat { p?: PersonRef; mood?: Mood; name?: ReactNode; note?: ReactNode; stamp?: ReactNode; tone?: 'good' | 'bad'; off?: string | boolean; gone?: boolean; mark?: ReactNode }
/** People across the table from him, drawn as large as there is room for. */
export function StSeats({ list, on, onPick, label = 'Who is here', hats }: { list: Seat[]; on?: number | number[]; onPick?: (id: number) => void; label?: string; hats?: boolean }) {
  const some = Array.isArray(on);
  return (
    <div className={`stg-seats${on === undefined ? '' : ' chosen'}`} role="group" aria-label={label} style={{ '--n': list.length > 6 ? Math.ceil(list.length / 2) : list.length, '--m': list.length > 4 ? Math.ceil(list.length / 2) : list.length } as CSSProperties}>
      {list.map((x, i) => {
        const id = x.p?.id, sel = id !== undefined && (some ? on.includes(id) : id === on), cls = `stg-seat${sel ? ' on' : ''}${x.gone ? ' gone' : ''}`;
        const inside = <>
          <span className="pic">{x.p && <Portrait p={x.mood && x.p.face ? { ...x.p, face: { ...x.p.face, mood: x.mood } } : x.p} size={300} live bare={!hats} />}{x.stamp && <StStamp good={x.tone === undefined ? undefined : x.tone === 'good'}>{x.stamp}</StStamp>}{x.mark && <em>{x.mark}</em>}</span>
          <span className="nm"><b>{set(x.name ?? x.p?.first ?? 'Nobody')}</b>{x.note && <small>{set(x.note)}</small>}</span></>;
        return onPick && id !== undefined ? <button key={id} type="button" className={cls} aria-pressed={sel} disabled={!!x.off} title={typeof x.off === 'string' ? x.off : undefined} onClick={() => onPick(id)}>{inside}</button> : <span key={id ?? `e${i}`} className={cls}>{inside}</span>;
      })}
    </div>
  );
}
/** Somebody met on the way, standing in front of whatever the set is. */
export const StMet = ({ p, mood }: { p?: PersonRef; mood?: Mood }) => (p ? <div className="stg-met" key={p.id}><Portrait p={mood && p.face ? { ...p, face: { ...p.face, mood } } : p} size={420} live /></div> : null);
export const StFace = ({ onPick, ...x }: ComponentProps<typeof Face>) => <Face {...x} onPick={onPick} still={!onPick} />;

/** The street in the dark, and the windows going out one at a time. */
export function StStreet({ hour, of = 8, men = 0, seed, day }: { hour: number; of?: number; men?: number; seed: number; day?: boolean }) {
  let r = ((seed * 7919 + 13) % 2147483647) || 1; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  const late = Math.min(1, hour / of), dark = 0.62 - late * 0.55, x0 = 210 + late * 300;
  const row = (n: number, foot: number, low: number, tall: number, far: boolean) => Array.from({ length: n }, (_, i) => {
    const w = 900 / n, h = low + rnd() * tall, x = i * w, t = foot - h, cols = far ? 3 : 4, gap = w / cols, rows = Math.floor((h - 46) / (far ? 26 : 34));
    return <g key={i} className={far ? 'far' : 'near'}><rect className={`w${i % 3}`} x={x} y={t} width={w - 1} height={h} /><rect className="cap" x={x - 2} y={t - (far ? 4 : 7)} width={w + 3} height={far ? 5 : 8} />
      {Array.from({ length: Math.max(0, rows) * cols }, (_, k) => { const lit = rnd() < dark; return <rect key={k} className={lit && !day ? 'lit-w' : 'pane'} x={x + gap * (k % cols) + gap * 0.28} y={t + 14 + Math.floor(k / cols) * (far ? 26 : 34)} width={gap * 0.44} height={far ? 13 : 18} />; })}
      {!far && <rect className="door" x={x + w * 0.4} y={foot - 32} width={w * 0.2} height="32" />}</g>;
  });
  return (
    <svg className={`stg-street${day ? ' day' : ''}`} viewBox="0 0 900 640" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <rect className="sky" width="900" height="640" /><circle className="moon" cx={190 + late * 520} cy={96 - Math.sin(late * Math.PI) * 44} r="20" />
      {row(13, 470, 150, 120, true)}{row(7, 540, 170, 110, false)}
      <rect className="walk" y="540" width="900" height="18" /><rect className="road" y="558" width="900" height="82" /><path className="kerb" d="M0 558H900" />
      <g className="lamp"><path d="M676 600V392Q676 378 662 378" /><circle cx="660" cy="384" r="7" className={day ? 'out' : ''} /></g>
      <g className="men">{Array.from({ length: men }, (_, i) => <g key={i} transform={`translate(${x0 + i * 34} ${588 + (i % 2) * 7}) scale(1.9)`}><path d="M-5 0-4-18Q-6-29 0-30 6-29 4-18L5 0H1L0-13-1 0Z" /><path d="M-7-35H7L5-37H3L2-41H-3L-4-37H-6Z" /><circle cy="-33" r="3.6" /></g>)}</g>
    </svg>
  );
}

// ---------------------------------------------------------------- the page

export const StTold = ({ children }: { children: ReactNode }) => <div className="stg-told">{typeof children === 'string' ? children.split('\n\n').map((t, i) => <p key={i}>{typo(t)}</p>) : children}</div>;
export const StSaid = ({ who, own, children }: { who?: ReactNode; own?: boolean; children: ReactNode }) => <blockquote className={`stg-said${own ? ' own' : ''}`}>{who && <cite>{set(who)}</cite>}{set(children)}</blockquote>;
export const StCame = ({ good, label, children }: { good?: boolean; label?: ReactNode; children: ReactNode }) => <div className={`stg-came${good === undefined ? '' : good ? ' good' : ' bad'}`} role="status">{label && <b>{set(label)}</b>}{typeof children === 'string' ? children.split('\n\n').map((t, i) => <p key={i}>{typo(t)}</p>) : children}</div>;
export const StLog = ({ list, max = 3 }: { list: ReactNode[]; max?: number }) => (list.length ? <ol className="stg-log">{list.slice(-max).reverse().map((l, i) => <Fragment key={list.length - i}><li>{set(l)}</li></Fragment>)}</ol> : null);
export function StPaper({ title, on, gone, hand, onPick, children }: { title?: ReactNode; on?: boolean; gone?: boolean; hand?: boolean; onPick?: () => void; children: ReactNode }) {
  const cls = `stg-paper${on ? ' on' : ''}${gone ? ' gone' : ''}${hand ? ' hand' : ''}`, inside = <>{title && <b>{set(title)}</b>}<span className="tx">{set(children)}</span></>;
  return onPick ? <button type="button" className={cls} aria-pressed={!!on} disabled={gone} onClick={onPick}>{inside}</button> : <div className={cls}>{inside}</div>;
}
export const StStamp = ({ good, children }: { good?: boolean; children: ReactNode }) => <span className={`stg-stamp${good === undefined ? '' : good ? ' good' : ' bad'}`}>{set(children)}</span>;
export const StWord = ({ good, children }: { good?: boolean; children: ReactNode }) => <div className={`stg-word night${good === false ? ' bad' : ''}`} role="status"><span>{set(children)}</span></div>;
