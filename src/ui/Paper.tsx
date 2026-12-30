// The Morning Paper: the column down the right of the screen, and on a small one the sheet behind the button in the masthead. What
// goes on it, and in how many words, is decided in sim/paper/. This sets it in type and holds it still while it is being read.
import { useCallback, useEffect, useRef, useState, type KeyboardEvent as Key, type PointerEvent as Pointer, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Cap, numberWord } from '../sim/text';
import type { PaperItem, PaperMore, PaperPage, PaperPart, PaperRun, PaperView, Summary } from '../sim/viewtypes';
import { sim } from './client';
import { Fold, Hover, Named, typo, useNav, Worded, type Screen } from './components';

/** Under this many pixels there is no column for it, and it goes behind a button. The same number is in styles.css. */
const NARROW = '(max-width: 1180px)';
export function useNarrow(): boolean {
  const [narrow, set] = useState(() => window.matchMedia(NARROW).matches);
  useEffect(() => { const m = window.matchMedia(NARROW), on = () => set(m.matches); m.addEventListener('change', on); return () => m.removeEventListener('change', on); }, []);
  return narrow;
}

// ---------------------------------------------------------------- one item

const when = (x: PaperItem) => [x.when, x.tag, x.more?.length ? `${x.more.length} more` : ''].filter(Boolean).join(' · ');

/** A story in full, with the rest of it underneath. Each name in it is the way to that person's page. */
function Story({ x }: { x: PaperItem }) {
  const seen = new Set<number>(), more = x.more?.slice(0, 4) ?? [];
  return (
    <div className="story">
      <p><Named link text={x.text} who={x.who} seen={seen} fmt={typo} /></p>
      {more.map((m) => <p key={m.id}><span className="when">{m.when}</span> <Named link text={m.text} who={m.who} seen={seen} fmt={typo} /></p>)}
      {x.more && x.more.length > more.length && <p><ToRecord at={['record', 'whole']}>There is more of it in the Chronicle</ToRecord></p>}
    </div>
  );
}
/** One line, and the story under it when it is pressed. A line that is only the first words of its story gives way to it. */
function Item({ x, open, toggle }: { x: PaperItem; open: boolean; toggle: () => void }) {
  const gone = open && !x.headed;
  return (
    <li className={`item a${x.age}${open ? ' open' : ''}`}>
      <button type="button" aria-expanded={open} aria-label={gone ? `${x.line}, ${when(x)}` : undefined} onClick={toggle}>
        {!gone && <span className="line">{typo(x.line)}</span>} <span className="when">{when(x)}</span>
      </button>
      {open && <Story x={x} />}
    </li>
  );
}
/** The story at the head of the page, with the start of it under the headline until it is pressed. A headline that is only the first words
 *  of the story has the names in it that lead somewhere, and gives way to the whole of it. */
function Lead({ x, open, toggle }: { x: PaperItem; open: boolean; toggle: () => void }) {
  const seen = new Set<number>(), short = x.brief ?? x.text, rest = x.cut || !!x.more?.length;
  return (
    <article className={`lead${open ? ' open' : ''}`}>
      {(x.headed || !open) && <h4>{x.headed ? typo(x.line) : <Named link text={x.line} who={x.who} seen={seen} fmt={typo} />}</h4>}
      {open ? <Story x={x} /> : short && <div className="story"><p><Named link text={short} who={x.who} seen={seen} fmt={typo} /></p></div>}
      <div className="when"><span>{[x.when, x.tag].filter(Boolean).join(' · ')}</span>{rest && <button type="button" className="plink" aria-expanded={open} onClick={toggle}>{open ? 'Less' : x.more?.length ? `The whole story, ${x.more.length + 1} parts` : 'The whole story'}</button>}</div>
    </article>
  );
}

// ---------------------------------------------------------------- the ways off the page

function To({ page, cls = 'plink', children }: { page: PaperPage; cls?: string; children?: ReactNode }) {
  const nav = useNav();
  return <button type="button" className={cls} onClick={() => nav.go(page.key as Screen, undefined, page.at)}>{children ?? page.label}</button>;
}
const ToRecord = ({ at, cls, children }: { at: string[]; cls?: string; children: ReactNode }) => <To page={{ key: 'chronicle', at, label: '' }} cls={cls}>{children}</To>;

// ---------------------------------------------------------------- what is open

/** A story somebody has open: as it was when it was opened, and where on the page that was. */
interface Opened { x: PaperItem; where: string; at: number }
/** What the parts of the page need to know: what is open, and how to open and shut it. */
interface Reading {
  page: PaperView;
  opened: Opened[];
  /** The lists and logs that are unfolded. */
  unfolded: Set<string>;
  press: (x: PaperItem, where: string, at: number) => void;
  fold: (key: string, shut: boolean) => void;
}
const pieces = (x: PaperItem) => [x.id, ...(x.more ?? []).map((m) => m.id)];
/** A story can gain a piece and lose one while it is open, and it is the same story. */
const same = (a: PaperItem, b: PaperItem) => { const has = pieces(a); return pieces(b).some((id) => has.includes(id)); };
/** A list as it is shown. A story that is open stays where it was opened until it is shut, whatever has become of it since. */
function lay(where: string, list: PaperItem[], r: Pick<Reading, 'opened'>): { key: number; x: PaperItem; open: boolean }[] {
  const out = list.filter((x) => !r.opened.some((o) => same(o.x, x))).map((x) => ({ key: x.id, x, open: false }));
  for (const o of r.opened.filter((o) => o.where === where).sort((a, b) => a.at - b.at)) out.splice(Math.min(o.at, out.length), 0, { key: o.x.id, x: list.find((x) => same(o.x, x)) ?? o.x, open: true });
  return out;
}

/** Asked for when it is unfolded, and again when the page itself is reset, so it never disagrees with what is above it. */
function useMore(key: string, open: boolean, page: PaperView): PaperMore | undefined {
  const [more, set] = useState<PaperMore>();
  useEffect(() => {
    if (!open) return;
    let live = true;
    sim.query<PaperMore>({ q: 'paper', key }).then((m) => { if (live) set(m); });
    return () => { live = false; };
  }, [key, open, page]);
  return open ? more : undefined;
}

const Items = ({ where, list, r }: { where: string; list: PaperItem[]; r: Reading }) => <ul>{lay(where, list, r).map(({ key, x, open }, at) => <Item key={key} x={x} open={open} toggle={() => r.press(x, where, at)} />)}</ul>;
const Left = ({ n, at }: { n?: number; at: string[] }) => (n ? <p className="left"><ToRecord at={at}>{`${Cap(numberWord(n))} more in the Chronicle`}</ToRecord></p> : null);

// ---------------------------------------------------------------- the parts of it

function Part({ p, r }: { p: PaperPart; r: Reading }) {
  const open = r.unfolded.has(p.key), more = useMore(p.key, open, r.page);
  // (somebody may still have a story open here when there is no news left to go round it)
  const empty = !p.items.length && !r.opened.some((o) => o.where === p.key);
  if (empty && !p.also && !p.none) return null;
  return (
    <section>
      <h5><Hover tip={<><h5>{p.title}</h5><div>{p.tip}</div></>}>{p.title}</Hover></h5>
      <Items where={p.key} list={p.items} r={r} />
      {empty && p.none && <p className="none">{p.none}</p>}
      {p.also && <button type="button" className="also" aria-expanded={open} onClick={() => r.fold(p.key, open)}>{open ? 'Fold it away' : typo(p.also)}</button>}
      {more?.items && <Items where={`${p.key}+`} list={more.items} r={r} />}
      <Left n={more?.left} at={['record', 'whole']} />
    </section>
  );
}
function Run({ x, r }: { x: PaperRun; r: Reading }) {
  const key = `run:${x.key}`, open = r.unfolded.has(key), more = useMore(key, open, r.page);
  return (
    <div className="run">
      <p><b><Hover tip={<><h5>{x.label}</h5><div>{x.tip}</div></>}>{x.label}</Hover></b> <Worded text={typo(x.line)} terms={x.terms} /></p>
      <div className="when">
        {x.log && <button type="button" className="plink" aria-expanded={open} onClick={() => r.fold(key, open)}>{open ? 'Fold it away' : x.log}</button>}
        {x.page && <To page={x.page} />}
      </div>
      {more?.rows && <dl className="log">{more.rows.map((l, i) => <div key={i}><dt>{l.head}</dt><dd>{typo(l.text)}</dd></div>)}</dl>}
      {!!more?.left && <p className="left none">{`${Cap(numberWord(more.left))} more before that.`}</p>}
    </div>
  );
}
function Did({ n, r }: { n: number; r: Reading }) {
  const more = useMore('did', true, r.page), { fold } = r;
  useEffect(() => () => fold('did', true), [fold]);
  return more?.items ? <><Items where="did+" list={more.items} r={r} /><Left n={more.left} at={['record', 'did']} /></> : <p className="none">{n ? 'Looking it up.' : 'Nothing yet.'}</p>;
}

/** Something that runs by itself has stopped the clock. Why, and the way on. On a small screen it is a bar along the foot of the page. */
export function Stopped({ stop, bar }: { stop: NonNullable<PaperView['stop']>; bar?: boolean }) {
  return (
    <div className={`paper-stop${bar ? ' bar' : ''}`} role="status">
      <p>{typo(stop.text)}</p>
      <div className="btn-row">
        <button type="button" className="btn primary" onClick={() => sim.command({ c: 'pause', paused: false })}>Carry on</button>
        {stop.page && <To page={stop.page} cls="btn" />}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- holding it still

/** While the clock runs the page is reset this often and no oftener. */
const EVERY = 1500;
/** How long it keeps still after the last sign of somebody who has it under his pointer or his finger; of somebody who has a story of it
 *  open as well; and of somebody who has gone off and left one open. */
const LOOKING = 6000, READING = 120000, LEFT = 20000;

/** The page as it is shown, which is not always the page as it stands this second. Clippings that move under the eye can't be read. */
function useStill(s: Summary | undefined, reading: boolean) {
  const [shown, show] = useState(s);
  const now = useRef(s), last = useRef(0), until = useRef(0), timer = useRef(0);
  now.current = s;
  /** Set it again now, or as soon as it may be. When the time comes it is asked afresh, because somebody may have picked it up since. */
  const due = () => {
    window.clearTimeout(timer.current);
    // while the clock stands, whatever changes is the player's own doing, and he is waiting to see it
    const wait = Math.max(now.current?.paused ? 0 : last.current + EVERY, until.current) - performance.now();
    if (wait > 0) { timer.current = window.setTimeout(due, wait); return; }
    last.current = performance.now();
    show(now.current);
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { due(); return () => window.clearTimeout(timer.current); }, [s]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { const t = performance.now(); until.current = reading ? t + READING : Math.min(until.current, t + LOOKING); due(); }, [reading]);
  const stay = () => { until.current = performance.now() + (reading ? READING : LOOKING); };
  // a finger that is lifted has not gone anywhere
  const leave = (e: Pointer) => { if (e.pointerType === 'mouse') { until.current = reading ? performance.now() + LEFT : 0; due(); } };
  return { shown, still: { onPointerMove: stay, onPointerDown: stay, onTouchMove: stay, onWheel: stay, onFocus: stay, onPointerLeave: leave }, stay };
}

// ---------------------------------------------------------------- the page

/** `onRead` hears the number of the newest thing close to home, each time the page is set. */
export function MorningPaper({ s, end, onRead }: { s?: Summary; end?: ReactNode; onRead: (fresh: number) => void }) {
  const [opened, setOpened] = useState<Opened[]>([]), [unfolded, setUnfolded] = useState<Set<string>>(new Set());
  const reading = opened.length + unfolded.size > 0, { shown, still, stay } = useStill(s, reading), page = shown?.paper;
  const press = useCallback((x: PaperItem, where: string, at: number) => setOpened((l) => { const rest = l.filter((o) => !same(o.x, x)); return rest.length < l.length ? rest : [...l, { x, where, at }]; }), []);
  const fold = useCallback((key: string, shut: boolean) => {
    setUnfolded((u) => { const n = new Set(u); if (shut) n.delete(key); else n.add(key); return n; });
    // what was open in a list that is folded away is shut with it
    if (shut) setOpened((l) => (l.some((o) => o.where === `${key}+`) ? l.filter((o) => o.where !== `${key}+`) : l));
  }, []);
  useEffect(() => { if (page) onRead(page.fresh); }, [page, onRead]);
  if (!page || !s?.paper) return null;
  const r: Reading = { page, opened, unfolded, press, fold };
  const key = (e: Key) => { stay(); if (e.key === 'Escape' && opened.length) { e.stopPropagation(); setOpened([]); } };
  return (
    <div className="morning" {...still} onKeyDown={key}>
      <h3>The Morning Paper</h3>
      <div className="dateline"><span>New Harrow</span><span>{shown.dateLong.replace(/^\w+, (\w+) \d+,/, '$1')}</span></div>
      {end}
      {s.paper.stop && <Stopped stop={s.paper.stop} />}
      {lay('lead', page.lead ? [page.lead] : [], r).map(({ key, x, open }, at) => <Lead key={key} x={x} open={open} toggle={() => press(x, 'lead', at)} />)}
      {page.parts.map((p) => <Part key={p.key} p={p} r={r} />)}
      {page.runs.length > 0 && <section>{page.runs.map((x) => <Run key={x.key} x={x} r={r} />)}</section>}
      {(page.did > 0 || opened.some((o) => o.where === 'did+')) && <Fold id="paper.did" shut title={<Hover tip={<><h5>What you did</h5><div>Your own doing this month. You were told how each thing went as you did it, so it is kept down here and out of the news.</div></>}>What you did</Hover>} aside={page.did}><Did n={page.did} r={r} /></Fold>}
      <ToRecord at={['record']} cls="plink record">The full record is in the Chronicle</ToRecord>
    </div>
  );
}

/** On a small screen: the button in the masthead, with a mark on it when there is something new and close to home. */
export function PaperButton({ page, seen, open }: { page?: PaperView; seen: number; open: () => void }) {
  const fresh = !!page && page.fresh > seen;
  return <button type="button" className={`btn paper-btn${fresh ? ' fresh' : ''}`} onClick={open} title={`${fresh ? 'There is news of somebody close to you' : 'What has been happening'} (P)`}>Paper{fresh && <span className="sr">, something new</span>}</button>;
}
/** The same page, over the one the player is on, which stays where it is meanwhile. `covered` is a letter that has come in over both. */
export function PaperSheet({ children, shut, covered }: { children: ReactNode; shut: () => void; covered: boolean }) {
  const box = useRef<HTMLElement>(null), under = useRef(covered);
  under.current = covered;
  useEffect(() => {
    const was = document.activeElement as HTMLElement | null;
    box.current?.focus();
    document.body.classList.add('paper-open');
    // the first press puts away a helper that is open, and the next one the paper. (It has to look before the helper hears of it)
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape' && !under.current && !document.querySelector('.tip')) shut(); };
    window.addEventListener('keydown', esc, true);
    return () => { window.removeEventListener('keydown', esc, true); document.body.classList.remove('paper-open'); was?.focus?.({ preventScroll: true }); };
  }, [shut]);
  return createPortal(
      <div className="paper-veil" inert={covered || undefined} onClick={(e) => { if (e.target === e.currentTarget) shut(); }}>
        <aside className="paper" ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-label="The Morning Paper">
          <div className="paper-bar"><button type="button" className="btn" onClick={shut}>Close</button></div>
          {children}
        </aside>
      </div>,
    document.getElementById('sheets') ?? document.body,
  );
}
