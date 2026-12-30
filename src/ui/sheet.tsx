// Everything that opens over the page, short of a play, is one of these (docs/UI.md, "Things that open").
//
//   <Sheet size="m" kicker="THE FAMILY" title="A match for Sal" onClose={shut} foot={<Foot ... />}>...</Sheet>
//     size      's' 480 (a question, a price), 'm' 680 (a letter, somebody asked), 'l' 960 (a table to work at). 'm' if left out
//     kicker    what it is about, in typewriter at the left of the head. It says so in capitals by itself
//     aside     the right of the head, before Close: hours left, a date
//     title     the title, set with curly quotes. Leave out where something inside is the heading, and give `label`
//     beside    a grey line on the title's own line: where it is
//     label     what a screen reader calls it, when there is no title
//     art       an ArtKey: the drawing over the head. Letters and talks only
//     letter    it came to him: the red bar at the head, and it reads at the size of a letter
//     onClose   how it is put away: the Close button, Escape, and a press outside. Without it, it can't be
//     owed      an answer is owed: no Close, and neither Escape nor a press outside does anything
//     foot      stays while the middle scrolls: usually <Foot>
//     over      nodes above the head that keep the full width of the sheet
//     tall      keeps its full height whatever is in it, so that it doesn't jump from one step to the next
//     className on the sheet itself
//   The page behind stays where it is. Focus goes in, stays in, and goes back to what was pressed. The newest sheet has the keys.
//   Something inside with autoFocus gets the focus; otherwise the sheet itself does.
//
//   <Foot price={{ hours: 2, money: 60, odds: 'likely' }} say="You have 1 hour left." quiet={<button className="plink">Not yet</button>}>
//     <button className="btn primary">Ask them</button>
//   </Foot>                              price and a word at the left, then the quiet way out, then the one black button
//
//   <Answers label? cols={2}>            what he could say. The keys 1 to 9 press them, in the order that they stand
//     <Answer say="Lend it" hint="They'd pay it back, if they can." price={{ money: 50 }} onPick={f} />
//   </Answers>
//     say, hint   strings are set with curly quotes          price    as <Price>, always the last line
//     tip         a helper on what is said                   off      the reason it isn't open to him, in place of the hint
//                 as is that of a <Foot>: `why` is what the chance goes by, and hangs on the chance
//     hard        it hurts somebody, or can't be taken back: pressed twice, and `sure` is what the second press is called
//     state       'kept': this is what he said, with the pen line under it. 'gone': he said something else. Neither can be pressed
//     children    more under the hint, before the price
//
//   <Table picks={...}>...</Table>      what he settles on at the left, what it comes to at the right (it stays in sight), one under the other on a phone
//   <Chance p={0.62} tip="What it goes by" say="if they all come" notes={['...']} />     the chance in words, the number in its helper, and why under it
//   <Tick on set say hint end off />    something that can be thrown in: a line with a box to tick, and what it does at the right
//   <PickOne label on set list={[{ k, l, end, off }]} />     one of several ways that are too long for a <Seg>. People go in <PickPeople> (people.tsx)
//
//   chanceOf(0.62) is 'better than even': the only five words there are for a chance
//   liftPrice('$50. He won't forget it.') is { money: 50, text: 'He won't forget it.' }
import { createContext, useContext, useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Vignette } from './art';
import { cap1, Hover, typo } from './components';
import { Price } from './kit';
import './sheet.css';

const set = (x: ReactNode) => (typeof x === 'string' ? typo(x) : x);
const FOCUS = 'button:not(:disabled), [href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])';

// ---------------------------------------------------------------- the pile

/** The sheets that are open, oldest first. Only the last of them listens to the keys. */
const pile: symbol[] = [];
const Mine = createContext<{ top: () => boolean }>({ top: () => pile.length === 0 });

export interface SheetProps {
  size?: 's' | 'm' | 'l'; kicker?: ReactNode; aside?: ReactNode; title?: ReactNode; beside?: ReactNode; label?: string; art?: string; letter?: boolean;
  onClose?: () => void; owed?: boolean; foot?: ReactNode; over?: ReactNode; tall?: boolean; className?: string; children?: ReactNode;
}
export function Sheet({ size = 'm', kicker, aside, title, beside, label, art, letter, onClose, owed, foot, over, tall, className = '', children }: SheetProps) {
  const id = useId(), box = useRef<HTMLDivElement>(null), body = useRef<HTMLDivElement>(null), me = useRef(Symbol()), [depth] = useState(() => pile.length);
  const shut = owed ? undefined : onClose, latest = useRef(shut);
  latest.current = shut;
  const top = () => pile[pile.length - 1] === me.current;
  useLayoutEffect(() => {
    const mine = me.current, before = document.activeElement as HTMLElement | null, el = box.current!;
    pile.push(mine);
    if (!el.contains(document.activeElement)) el.focus({ preventScroll: true });
    const key = (e: KeyboardEvent) => {
      if (!top()) return;
      if (e.key === 'Escape') {
        // a helper that is open goes first
        if (document.querySelector('.tip') || !latest.current) return;
        e.stopPropagation(); e.preventDefault(); latest.current();
      } else if (e.key === 'Tab') {
        const xs = [...el.querySelectorAll<HTMLElement>(FOCUS)].filter((x) => x.offsetParent !== null || x === document.activeElement);
        const at = document.activeElement as HTMLElement | null, first = xs[0], last = xs[xs.length - 1];
        if (!first) { e.preventDefault(); el.focus(); return; }
        if (!at || !el.contains(at) || (e.shiftKey ? at === first || at === el : at === last)) { e.preventDefault(); (e.shiftKey ? last : first).focus(); }
      }
    };
    window.addEventListener('keydown', key, true);
    return () => {
      window.removeEventListener('keydown', key, true);
      pile.splice(pile.indexOf(mine), 1);
      if (before?.isConnected && before !== document.body) before.focus({ preventScroll: true });
    };
  }, []);
  // A letter keeps its top edge where it opened: what came of it is written under the rest, and the page under the eye doesn't jump
  useLayoutEffect(() => {
    if (!letter) return;
    const el = box.current!, gap = 16;
    let at: number | undefined;
    const place = () => {
      if (window.matchMedia('(max-width: 760px)').matches) { el.style.marginTop = ''; el.style.alignSelf = ''; return; }
      const h = el.offsetHeight, room = window.innerHeight;
      at ??= Math.max(gap, (room - h) / 2);
      el.style.alignSelf = 'start'; el.style.marginTop = `${Math.max(0, Math.min(at, room - h - gap) - gap)}px`;
    };
    const again = () => { at = undefined; place(); }, grown = new ResizeObserver(place);
    place(); grown.observe(el);
    window.addEventListener('resize', again);
    return () => { grown.disconnect(); window.removeEventListener('resize', again); };
  }, [letter]);
  // the middle says that there is more of it
  useEffect(() => {
    const el = body.current!, look = () => { el.classList.toggle('up', el.scrollTop > 2); el.classList.toggle('more', el.scrollHeight - el.clientHeight - el.scrollTop > 2); };
    look();
    el.addEventListener('scroll', look, { passive: true });
    const seen = new ResizeObserver(look);
    seen.observe(el);
    for (const c of el.children) seen.observe(c);
    return () => { el.removeEventListener('scroll', look); seen.disconnect(); };
  });
  // a press that began inside (a word being marked) and ended outside isn't a press outside
  const down = useRef(false);
  return createPortal(
    <div className="veil sh-veil" style={{ zIndex: `calc(var(--z-letter) + ${Math.min(9, depth)})` }} onPointerDown={(e) => { down.current = e.target === e.currentTarget; }} onClick={(e) => { if (down.current && e.target === e.currentTarget) shut?.(); }}>
      <Mine.Provider value={{ top }}>
        <div ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-label={title ? undefined : label} aria-labelledby={title ? id : undefined} className={`sh ${size}${letter ? ' came' : ''}${tall ? ' tall' : ''}${className ? ` ${className}` : ''}`}>
          {over}
          {art && <Vignette k={art} className="sh-art" />}
          {(kicker || aside || shut || title) && (
            <header className="sh-head">
              <div className="sh-line"><span className="kicker">{set(kicker)}</span>{aside && <span className="sh-aside">{set(aside)}</span>}{shut && <button type="button" className="plink sh-close" onClick={shut}>Close</button>}</div>
              {title && <div className="sh-title"><h2 id={id}>{set(title)}</h2>{beside && <span>{set(beside)}</span>}</div>}
            </header>
          )}
          <div ref={body} className="sh-body">{children}</div>
          {foot && <footer className="sh-foot">{foot}</footer>}
        </div>
      </Mine.Provider>
    </div>, document.getElementById('sheets') ?? document.body);
}

export interface PriceOf { hours?: number; money?: number; odds?: string; more?: string; why?: ReactNode }
const Cost = ({ why, ...p }: PriceOf) => (why && p.odds ? <Hover className="price" tip={<><h5>{p.odds.charAt(0).toUpperCase() + p.odds.slice(1)}</h5><div>{set(why)}</div></>}><Price {...p} /></Hover> : <Price {...p} />);
export const chanceOf = (p: number) => (p >= 0.88 ? 'as good as done' : p >= 0.7 ? 'likely' : p >= 0.5 ? 'better than even' : p >= 0.32 ? 'a long shot' : 'next to none');
export const Foot = ({ price, say, quiet, children }: { price?: PriceOf; say?: ReactNode; quiet?: ReactNode; children?: ReactNode }) => (
  <><span className="sh-say">{price && <Cost {...price} />}{say && <span>{set(say)}</span>}</span>{quiet}{children}</>
);

// ---------------------------------------------------------------- answers

export function Answers({ label, cols = 1, keys = true, className = '', children }: { label?: string; cols?: 1 | 2; keys?: boolean; className?: string; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null), mine = useContext(Mine);
  useEffect(() => {
    if (!keys) return;
    const key = (e: KeyboardEvent) => {
      if (!/^[1-9]$/.test(e.key) || e.ctrlKey || e.metaKey || e.altKey || e.repeat || !mine.top() || /^(INPUT|TEXTAREA|SELECT)$/.test((e.target as HTMLElement)?.tagName ?? '')) return;
      const b = box.current?.querySelectorAll<HTMLButtonElement>('.opt')[Number(e.key) - 1];
      if (b && !b.disabled && !b.classList.contains('kept') && !b.classList.contains('gone')) { e.preventDefault(); b.focus(); b.click(); }
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  });
  return <div ref={box} className={`answers${cols === 2 ? ' two' : ''}${keys ? ' keyed' : ''}${className ? ` ${className}` : ''}`} role="group" aria-label={label ?? 'What you could say'}>{children}</div>;
}

export interface AnswerProps { say: ReactNode; hint?: ReactNode; tip?: ReactNode; price?: PriceOf; off?: string | boolean; hard?: boolean; sure?: string; state?: 'kept' | 'gone'; busy?: boolean; onPick?: () => void; children?: ReactNode }
export function Answer({ say, hint, tip, price, off, hard, sure, state, busy, onPick, children }: AnswerProps) {
  const [asked, setAsked] = useState(false), box = useRef<HTMLButtonElement>(null);
  // pressing anything else is a change of mind
  useEffect(() => {
    if (!asked) return;
    const other = (e: Event) => { if (!box.current?.contains(e.target as Node)) setAsked(false); };
    window.addEventListener('pointerdown', other); window.addEventListener('focusin', other);
    return () => { window.removeEventListener('pointerdown', other); window.removeEventListener('focusin', other); };
  }, [asked]);
  const press = () => { if (busy || state) return; if (hard && !asked) { setAsked(true); return; } setAsked(false); onPick?.(); };
  const words = asked ? sure ?? 'There’s no taking it back. Say it?' : say;
  return (
    <button ref={box} type="button" className={`opt${hard ? ' hard' : ''}${asked ? ' sure' : ''}${state ? ` ${state}` : ''}`} disabled={!!off || state === 'gone'} aria-disabled={busy || state === 'kept' || undefined} onClick={press}>
      <span className="say">{tip && !asked ? <Hover tip={<div>{set(tip)}</div>}>{set(words)}</Hover> : set(words)}</span>
      {(typeof off === 'string' ? off : hint) && <span className="hint">{set(typeof off === 'string' && off ? off : hint)}</span>}
      {children}
      {!off && price && <Cost {...price} />}
    </button>
  );
}

// ---------------------------------------------------------------- a table to work at

export const Table = ({ picks, children }: { picks: ReactNode; children: ReactNode }) => <div className="at-table"><div className="picks">{picks}</div><div className="comes-to">{children}</div></div>;
export const Chance = ({ p, tip, say, word, notes = [] }: { p: number; tip?: ReactNode; say?: ReactNode; word?: string; notes?: (string | { text: string; good: boolean })[] }) => (
  <div className="chance">
    <p className="big"><Hover tip={<><h5>About {Math.round(p * 100)} in 100</h5>{tip && <div>{set(tip)}</div>}</>}>{word ?? chanceOf(p)}</Hover></p>
    {say && <p className="small ink2">{set(say)}</p>}
    {notes.length > 0 && <ul>{notes.map((n, i) => (typeof n === 'string' ? <li key={i}>{typo(cap1(n))}</li> : <li key={i} className={n.good ? '' : 'blood'}>{typo(cap1(n.text))}</li>))}</ul>}
  </div>
);
export const Tick = ({ on, set: put, say, hint, end, off }: { on: boolean; set: (on: boolean) => void; say: ReactNode; hint?: ReactNode; end?: ReactNode; off?: string | boolean }) => (
  <label className={`tick-row${off ? ' off' : ''}`}>
    <input type="checkbox" checked={on} disabled={!!off && !on} onChange={(e) => put(e.target.checked)} />
    <span>{set(say)}{(hint || typeof off === 'string') && <small>{set(typeof off === 'string' ? off : hint)}</small>}</span>{end !== undefined && <b>{end}</b>}
  </label>
);
export function PickOne<K extends string>({ label, on, set: pick, list }: { label: string; on?: K; set: (k: K) => void; list: { k: K; l: ReactNode; line?: ReactNode; end?: ReactNode; off?: string }[] }) {
  return <div className="pick-one" role="group" aria-label={label}>{list.map((x) => (
    <button key={x.k} type="button" aria-pressed={x.k === on} className={x.off ? 'off' : ''} disabled={!!x.off} onClick={() => pick(x.k)}><span>{set(x.l)}{(x.off || (x.k === on && x.line)) && <small>{set(x.off ?? x.line)}</small>}</span>{x.end && !x.off && <b>{set(x.end)}</b>}</button>
  ))}</div>;
}

/** Words that carry their own price, taken apart: a sum that a hint opens with, or that a line ends on. */
export function liftPrice(text: string): { text: string; money?: number } {
  const n = (s: string) => Number(s.replace(/,/g, ''));
  const head = text.match(/^(?:(?:It )?[Cc]osts? )?\$([\d,]+)(?: out)?\.\s*/);
  if (head) return { text: text.slice(head[0].length), money: n(head[1]) };
  const tail = text.match(/(?::\s*\$([\d,]+)|\s*\(\$([\d,]+)\))$/);
  return tail ? { text: text.slice(0, tail.index), money: n(tail[1] ?? tail[2]) } : { text };
}
