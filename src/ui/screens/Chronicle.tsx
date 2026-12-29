import { useState } from 'react';
import type { BookChapter, BookView } from '../../sim/epilogue';
import type { ChronicleView, HouseView } from '../../sim/viewtypes';
import { Loading, Named, typo, useNav, useSpot } from '../components';
import { useQuery } from '../hooks';
import { FamilyTree } from './House';

export function Clip({ e }: { e: ChronicleView }) {
  return (
    <div className={`clip ${e.mine ? 'mine' : ''} w${e.weight} ${e.cheat ? 'cheat' : ''}`}>
      <div className="when"><span>{e.date}</span></div>
      {e.head && e.weight >= 3 && <div className="head">{typo(e.head)}</div>}
      <div><Named text={e.text} who={e.who} fmt={typo} /></div>
    </div>
  );
}

type View = 'book' | 'record';

// the ordinary jobs, the errands and the people you sat down with are the bulk of the clutter, so they start hidden
const JOBS_KEY = 'longtable.chronicle.jobnotes';
/** Whether they are shown, a way to say so for good, and a way to show them for this one visit. */
function useJobNotes(): [boolean, (v: boolean) => void, () => void] {
  const [on, setOn] = useState(() => { try { return localStorage.getItem(JOBS_KEY) === '1'; } catch { return false; } });
  return [on, (v) => { setOn(v); try { localStorage.setItem(JOBS_KEY, v ? '1' : '0'); } catch { /* private mode */ } }, () => setOn(true)];
}
function JobToggle({ on, set }: { on: boolean; set: (v: boolean) => void }) {
  return <button className={on ? 'on' : ''} aria-pressed={on} title="What you did from day to day: the ordinary jobs, the errands, and who you sat down with. Big scores still make the paper." onClick={() => set(!on)}>{on ? 'Everyday business: shown' : 'Everyday business: hidden'}</button>;
}

export function ChronicleScreen() {
  const [view, setView] = useState<View>('book');
  const nav = useNav();
  useSpot<View>(['book', 'record'], setView);
  return (
    <div className={view === 'book' ? 'chron-screen book-mode' : 'chron-screen'}>
      <div className="chron-bar no-print">
        <div className="filters" role="tablist" aria-label="How to read the Chronicle">
          <button role="tab" aria-selected={view === 'book'} className={view === 'book' ? 'on' : ''} onClick={() => setView('book')}>The book</button>
          <button role="tab" aria-selected={view === 'record'} className={view === 'record' ? 'on' : ''} onClick={() => setView('record')}>The record</button>
        </div>
        <div className="filters">
          <button onClick={nav.epilogue} title="How the house stands, as the last chapter would read today">The last chapter</button>
          {view === 'book' && <button onClick={() => window.print()} title="Print the book, or save it as a PDF">Print</button>}
        </div>
      </div>
      {view === 'book' ? <Book /> : <Record />}
    </div>
  );
}

// ---------------------------------------------------------------- the record

type Filter = 'all' | 'mine' | 'front';

function Record() {
  const [filter, setFilter] = useState<Filter>('all');
  const [limit, setLimit] = useState(150);
  const [jobs, setJobs, showJobs] = useJobNotes();
  // the ways here from the Morning Paper: his own doings, or all of it, and either way with the everyday ones that it counted
  useSpot(['did', 'whole'], (k) => { if (k === 'did') setFilter('mine'); showJobs(); });
  const entries = useQuery<ChronicleView[]>({ q: 'chronicle', limit, mineOnly: filter === 'mine', minWeight: filter === 'front' ? 3 : undefined, noJobs: !jobs }, [filter, limit, jobs]);
  if (!entries) return <Loading what="Pulling the clippings" />;
  const byYear = new Map<number, ChronicleView[]>();
  for (const e of entries) {
    const y = Number(e.date.split(' ').pop());
    if (!byYear.has(y)) byYear.set(y, []);
    byYear.get(y)!.push(e);
  }
  return (
    <div>
      <h1>The Record</h1>
      <p className="ink2">The city's record, newest first, as far as it reaches you: clippings, obituaries, wedding notices, and the things your own family knows and would rather the neighbours didn't.</p>
      <div className="filters">
        {([['all', 'Everything you know'], ['mine', 'Your family'], ['front', 'Front page']] as [Filter, string][]).map(([k, l]) => (
          <button key={k} className={filter === k ? 'on' : ''} onClick={() => setFilter(k)}>{l}</button>
        ))}
        <JobToggle on={jobs} set={setJobs} />
      </div>
      {entries.length === 0 && <div className="empty">Nothing yet. The year is young.</div>}
      {[...byYear.entries()].map(([y, list]) => (
        <section key={y}>
          <div className="chron-year">{y}</div>
          <div className="chron">{list.map((e) => <Clip key={e.id} e={e} />)}</div>
        </section>
      ))}
      {entries.length >= limit && <p style={{ marginTop: 20 }}><button className="btn" onClick={() => setLimit(limit + 200)}>Older clippings</button></p>}
    </div>
  );
}

// ---------------------------------------------------------------- the book

const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
type Level = 'front' | 'news' | 'all';
const LEVELS: { key: Level; label: string; hint: string }[] = [
  { key: 'front', label: 'The front pages', hint: 'Everything of your house, and the stories that made the front page' },
  { key: 'news', label: 'More of the news', hint: 'Adds the raids, the trials, the scores and the smaller headlines' },
  { key: 'all', label: 'Everything you know', hint: 'Every clipping the house has seen' },
];

function Book() {
  const [level, setLevel] = useState<Level>('front');
  const [jobs, setJobs] = useJobNotes();
  const b = useQuery<BookView>({ q: 'book', level, noJobs: !jobs }, [level, jobs]);
  const h = useQuery<HouseView>({ q: 'house' });
  const nav = useNav();
  if (!b) return <Loading what="Binding the book" />;
  const go = (id: string) => document.getElementById(id)?.scrollIntoView({ block: 'start', behavior: 'instant' });
  return (
    <div className="book">
      <header className="book-title">
        <div className="k">THE CHRONICLE OF</div>
        <h1>The {b.house} House</h1>
        <div className="sub">New Harrow, {b.from === b.to ? b.from : `${b.from} to ${b.to}`}</div>
        <div className="orn" aria-hidden>◆ ◆ ◆</div>
        {b.motto && <div className="motto">“{b.motto}”</div>}
      </header>

      <nav className="book-toc" aria-label="Contents">
        <div className="toc-h">CONTENTS</div>
        <ol>
          <li><button onClick={() => go('book-chair')}>The chair</button></li>
          <li><button onClick={() => go('book-family')}>The family</button></li>
          {b.chapters.map((c) => <li key={c.key}><button onClick={() => go(`ch-${c.key}`)}><span className="n">{ROMAN[c.n]}</span> {c.name}<span className="yrs">{c.years}</span></button></li>)}
          <li><button onClick={() => go('book-memoriam')}>In memoriam</button></li>
        </ol>
        <div className="book-level no-print" role="group" aria-label="How much of the news to set">
          {LEVELS.map((l) => <button key={l.key} className={level === l.key ? 'on' : ''} title={l.hint} onClick={() => setLevel(l.key)}>{l.label}</button>)}
          <JobToggle on={jobs} set={setJobs} />
          <span className="small muted">{b.counts.shown} clippings set, of {b.counts.all} the house has seen</span>
        </div>
      </nav>

      <section id="book-chair" className="book-part">
        <h2>The chair</h2>
        <p className="part-note">Everyone who has sat at the head of the house, in order.</p>
        <ol className="epi-line">
          {b.line.map((l, i) => (
            <li key={`${l.id}-${i}`} className={l.alive ? '' : 'gone'}>
              <span className="n">{i + 1}</span>
              <span>
                <button className="plink" onClick={() => nav.go('dossier', l.id)}><b>{typo(l.name)}</b></button> <span className="sub">{l.years}</span>
                <span className="sub block">At the head, {l.chair} · {l.role} · {typo(l.fate)}</span>
              </span>
            </li>
          ))}
        </ol>
      </section>

      <section id="book-family" className="book-part">
        <h2>The family</h2>
        <p className="part-note">Every generation, as the family book has it.</p>
        {h ? <FamilyTree h={h} /> : <Loading what="Drawing the family" />}
      </section>

      {b.chapters.map((c) => <Chapter key={c.key} c={c} />)}

      <section id="book-memoriam" className="book-part memoriam">
        <h2>In memoriam</h2>
        <p className="part-note">The house's dead, in the order they went.</p>
        {b.memoriam.length === 0 && <p className="muted">Nobody yet.</p>}
        {b.memoriam.map((m) => (
          <div key={m.id} className="epi-row">
            <span className="yr">{m.years.split(' to ')[1]}</span>
            <span><button className="plink" onClick={() => nav.go('dossier', m.id)}><b className="cond">{typo(m.name)}</b></button> <span className="muted">{m.years}, aged {m.age}</span><br /><span className="small ink2">{typo(m.what)}; {typo(m.how)}.</span></span>
            <span className="small muted">{m.mine ? '' : 'by marriage'}</span>
          </div>
        ))}
      </section>

      <footer className="book-colophon">
        <div className="orn" aria-hidden>◆</div>
        <p>Set in EB Garamond and Barlow Condensed. Compiled from the record of the house.</p>
      </footer>
    </div>
  );
}

function Chapter({ c }: { c: BookChapter }) {
  const byYear = new Map<number, ChronicleView[]>();
  for (const e of c.entries) {
    const y = Number(e.date.split(' ').pop());
    if (!byYear.has(y)) byYear.set(y, []);
    byYear.get(y)!.push(e);
  }
  return (
    <section id={`ch-${c.key}`} className="chapter">
      <div className="ch-n">CHAPTER {ROMAN[c.n]}</div>
      <h2>{c.name}</h2>
      <div className="ch-years">{c.years}</div>
      <p className="ch-head">{typo(c.head)}</p>
      <p className="ch-open">{typo(c.opening)}</p>
      {c.stance && <p className="ch-stance">{typo(c.stance)}</p>}
      {c.entries.length === 0 && <p className="muted ch-none">Nothing of the house was set down in these years.</p>}
      {[...byYear.entries()].map(([y, list]) => (
        <div key={y} className="ch-year-block">
          <div className="chron-year">{y}</div>
          <div className="chron">{list.map((e) => <Clip key={e.id} e={e} />)}</div>
        </div>
      ))}
      {c.left > 0 && <p className="small muted ch-none">{c.left} smaller clippings are not set here.</p>}
    </section>
  );
}
