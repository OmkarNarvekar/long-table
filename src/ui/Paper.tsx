// The Morning Paper: the column down the right of the screen, and on a small one the sheet behind the button in the masthead. What
// goes on it, and in how many words, is decided in sim/paper/. This sets it in type and holds it still while it is being read.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { PaperItem, PaperMore, PaperPart, PaperRun, PaperView, Summary } from '../sim/viewtypes';
import { sim } from './client';
import { Fold, Hover, Named, Sheet, typo, useNav, type Screen } from './components';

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
      {x.more && x.more.length > more.length && <p className="muted">There is more of it in the Chronicle.</p>}
    </div>
  );
}
/** One line, and the story under it when it is pressed. A line that is only the first words of its story gives way to it. */
function Item({ x, open, toggle }: { x: PaperItem; open: boolean; toggle: () => void }) {
  return (
    <li className={`item a${x.age}${open ? ' open' : ''}`}>
      <button type="button" aria-expanded={open} onClick={toggle}>
        {(!open || x.headed) && <span className="line">{typo(x.line)}</span>} <span className="when">{when(x)}</span>
      </button>
      {open && <Story x={x} />}
    </li>
  );
}
/** The story at the head of the page. A long one is cut at the end of a sentence until it is pressed. */
function Lead({ x, open, toggle }: { x: PaperItem; open: boolean; toggle: () => void }) {
  const cut = Math.max(x.text.lastIndexOf('. ', 210), x.text.lastIndexOf('? ', 210)) + 1, short = x.text.length > 260 && cut > 60 ? x.text.slice(0, cut) : x.text;
  const rest = short !== x.text || !!x.more?.length;
  return (
    <article className="lead">
      <h4>{typo(x.line)}</h4>
      {open ? <Story x={x} /> : <div className="story"><p><Named link text={short} who={x.who} fmt={typo} /></p></div>}
      <div className="when"><span>{[x.when, x.tag].filter(Boolean).join(' · ')}</span>{rest && <button type="button" className="plink" aria-expanded={open} onClick={toggle}>{open ? 'Less' : x.more?.length ? `The whole story, ${x.more.length + 1} parts` : 'The whole story'}</button>}</div>
    </article>
  );
}

// ---------------------------------------------------------------- what is folded away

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

/** What a part of the page needs to know: which stories are open, and how to open one. */
interface Reading { page: PaperView; open: Set<string>; toggle: (key: string) => void }
const Items = ({ list, r }: { list: PaperItem[]; r: Reading }) => <ul>{list.map((x) => <Item key={x.id} x={x} open={r.open.has(`${x.id}`)} toggle={() => r.toggle(`${x.id}`)} />)}</ul>;

function Part({ p, r }: { p: PaperPart; r: Reading }) {
  const open = r.open.has(p.key), more = useMore(p.key, open, r.page);
  if (!p.items.length && !p.also && !p.none) return null;
  return (
    <section>
      <h5><Hover tip={<><h5>{p.title}</h5><div>{p.tip}</div></>}>{p.title}</Hover></h5>
      {p.items.length > 0 && <Items list={p.items} r={r} />}
      {p.none && <p className="none">{p.none}</p>}
      {p.also && <button type="button" className="also" aria-expanded={open} onClick={() => r.toggle(p.key)}>{open ? 'Fold it away' : typo(`${p.items.length ? 'Also ' : ''}${p.also}`)}</button>}
      {more?.items && <Items list={more.items} r={r} />}
    </section>
  );
}
function Run({ x, r }: { x: PaperRun; r: Reading }) {
  const key = `run:${x.key}`, open = r.open.has(key), more = useMore(key, open, r.page), nav = useNav();
  return (
    <div className="run">
      <p><b><Hover tip={<><h5>{x.label}</h5><div>{x.tip}</div></>}>{x.label}</Hover></b> {typo(x.line)}</p>
      <div className="when">
        {x.log && <button type="button" className="plink" aria-expanded={open} onClick={() => r.toggle(key)}>{open ? 'Fold it away' : 'Day by day'}</button>}
        {x.page && <button type="button" className="plink" onClick={() => nav.go(x.page!.key as Screen)}>{x.page.label}</button>}
      </div>
      {more?.rows && <dl className="log">{more.rows.map((l, i) => <div key={i}><dt>{l.head}</dt><dd>{typo(l.text)}</dd></div>)}</dl>}
    </div>
  );
}
function Did({ n, r }: { n: number; r: Reading }) {
  const more = useMore('did', true, r.page);
  return more?.items ? <Items list={more.items} r={r} /> : <p className="none">{n ? 'Looking it up.' : 'Nothing yet.'}</p>;
}

/** Something that runs by itself has stopped the clock. Why, and the way on. */
export function Stopped({ stop }: { stop: NonNullable<PaperView['stop']> }) {
  const nav = useNav();
  return (
    <div className="paper-stop" role="status">
      <p>{typo(stop.text)}</p>
      <div className="btn-row">
        <button type="button" className="btn primary" onClick={() => sim.command({ c: 'pause', paused: false })}>Carry on</button>
        {stop.page && <button type="button" className="btn" onClick={() => nav.go(stop.page!.key as Screen)}>{stop.page.label}</button>}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- holding it still

/** While the clock runs the page is reset this often and no oftener. */
const EVERY = 1500;
/** How long it keeps still for somebody whose pointer is on it, and for somebody with a story open. */
const LOOKING = 4000, READING = 20000;

/** The page as it is shown, which is not always the page as it stands this second. Clippings that move under the eye can't be read. */
function useStill(s: Summary | undefined, reading: boolean) {
  const [shown, show] = useState(s);
  const last = useRef(0), until = useRef(0);
  useEffect(() => {
    if (!s) return;
    const put = () => { last.current = performance.now(); show(s); };
    // whatever changes while the clock stands is the player's own doing, or it is the reason it stopped
    const wait = s.paused || s.pending.length || s.paper?.stop ? 0 : Math.max(last.current + EVERY, until.current) - performance.now();
    if (wait <= 0) { put(); return; }
    const t = window.setTimeout(put, wait);
    return () => window.clearTimeout(t);
  }, [s]);
  const stay = () => { until.current = performance.now() + (reading ? READING : LOOKING); };
  const leave = () => { if (!reading) until.current = 0; };
  return { shown, hold: { onPointerMove: stay, onPointerDown: stay, onWheel: stay, onKeyDown: stay, onPointerLeave: leave } };
}

// ---------------------------------------------------------------- the page

export function MorningPaper({ s, end }: { s?: Summary; end?: ReactNode }) {
  const nav = useNav();
  const [open, setOpen] = useState<Set<string>>(new Set());
  const { shown, hold } = useStill(s, open.size > 0);
  const page = shown?.paper;
  if (!page) return null;
  const toggle = (k: string) => setOpen((o) => { const n = new Set(o); if (!n.delete(k)) n.add(k); return n; });
  const r: Reading = { page, open, toggle };
  return (
    <div className="morning" {...hold}>
      <h3>The Morning Paper</h3>
      <div className="dateline"><span>New Harrow</span><span>{shown.dateLong.replace(/^\w+, (\w+) \d+,/, '$1')}</span></div>
      {end}
      {page.stop && <Stopped stop={page.stop} />}
      {page.lead && <Lead x={page.lead} open={open.has(`${page.lead.id}`)} toggle={() => toggle(`${page.lead!.id}`)} />}
      {page.parts.map((p) => <Part key={p.key} p={p} r={r} />)}
      {page.runs.length > 0 && <section>{page.runs.map((x) => <Run key={x.key} x={x} r={r} />)}</section>}
      {page.did > 0 && <Fold id="paper.did" shut title={<Hover tip={<><h5>What you did</h5><div>Your own doing this month. You were told how each thing went as you did it, so it is kept down here and out of the news.</div></>}>What you did</Hover>} aside={page.did}><Did n={page.did} r={r} /></Fold>}
      <button type="button" className="plink record" onClick={() => nav.go('chronicle')}>Everything is kept in the Chronicle</button>
    </div>
  );
}

/** On a small screen: the button in the masthead, with a mark on it when there is something new and close to home. */
export function PaperButton({ page, seen, open }: { page?: PaperView; seen: number; open: () => void }) {
  const fresh = !!page && page.fresh > seen;
  return <button type="button" className={`btn paper-btn${fresh ? ' fresh' : ''}`} onClick={open} title={fresh ? 'There is news of somebody close to you' : 'What has been happening'}>Paper{fresh && <span className="sr">, something new</span>}</button>;
}
/** The same page, over the one the player is on. */
export function PaperSheet({ children, shut }: { children: ReactNode; shut: () => void }) {
  const box = useRef<HTMLElement>(null);
  useEffect(() => {
    const was = document.activeElement as HTMLElement | null;
    box.current?.focus();
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') shut(); };
    window.addEventListener('keydown', esc);
    return () => { window.removeEventListener('keydown', esc); was?.focus?.(); };
  }, [shut]);
  return (
    <Sheet>
      <div className="paper-veil" onClick={(e) => { if (e.target === e.currentTarget) shut(); }}>
        <aside className="paper" ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-label="The Morning Paper">
          <button type="button" className="btn shut" onClick={shut}>Close</button>
          {children}
        </aside>
      </div>
    </Sheet>
  );
}
