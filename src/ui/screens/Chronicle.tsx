// The Chronicle: the book of the house, the record of the city, and what it all came to.
import { useState, type ReactNode } from 'react';
import type { BookChapter, BookView } from '../../sim/epilogue';
import type { ChronicleView, HouseView } from '../../sim/viewtypes';
import { Loading, Named, typo, useNav, useSpot } from '../components';
import { useQuery } from '../hooks';
import { Nothing, PageHead, Section, Seg, Tabs, useTab, type SegItem } from '../kit';
import { Tick } from '../sheet';
import { Chair, SoFar } from './Epilogue';
import { FamilyTree } from './House';
import './chronicle.css';

export function Clip({ e }: { e: ChronicleView }) {
  return (
    <div className={`clip ${e.mine ? 'mine' : ''} w${e.weight} ${e.cheat ? 'cheat' : ''}`}>
      <div className="when"><span>{e.date}</span></div>
      {e.head && e.weight >= 3 && <div className="head">{typo(e.head)}</div>}
      <div><Named text={e.text} who={e.who} fmt={typo} link /></div>
    </div>
  );
}

// the ordinary jobs, the errands and the people you sat down with are the bulk of the clutter, so they start hidden
const JOBS_KEY = 'longtable.chronicle.jobnotes';
/** Whether they are shown, a way to say so for good, and a way to show them for this one visit. */
function useJobNotes(): [boolean, (v: boolean) => void, () => void] {
  const [on, setOn] = useState(() => { try { return localStorage.getItem(JOBS_KEY) === '1'; } catch { return false; } });
  return [on, (v) => { setOn(v); try { localStorage.setItem(JOBS_KEY, v ? '1' : '0'); } catch { /* private mode */ } }, () => setOn(true)];
}
/** How much of the news to set: the same row of choices over the book and over the record. */
function News<K extends string>({ on, set, list, jobs, setJobs, children }: { on: K; set: (k: K) => void; list: SegItem<K>[]; jobs: boolean; setJobs: (v: boolean) => void; children?: ReactNode }) {
  return (
    <div className="chr-news no-print">
      <Seg label="How much of the news" on={on} set={set} list={list} />
      <Tick on={jobs} set={setJobs} say="Everyday business" hint="The ordinary jobs, the errands, and who you sat down with." />
      {children}
    </div>
  );
}

type View = 'book' | 'record' | 'total';
export function ChronicleScreen() {
  const [tab, setTab] = useTab<View>('chronicle', 'book'), b = useQuery<BookView>({ q: 'book', level: 'front', noJobs: true });
  // the ways here from the Morning Paper lead to a part of the record
  useSpot(['did', 'whole'], (k) => { setTab('record'); setAsked((a) => ({ k, n: a.n + 1 })); });
  const [asked, setAsked] = useState<{ k?: 'did' | 'whole'; n: number }>({ n: 0 });
  return (
    <div className="chr">
      <PageHead art="font" kicker={b && `The ${b.house} house`} line={b && (b.motto ? `“${b.motto}”` : `${b.from === b.to ? b.from : `${b.from} to ${b.to}`}, and it’s still being written.`)}
        tabs={<Tabs<View> label="The Chronicle" on={tab} set={setTab} list={[{ key: 'book', label: 'The book' }, { key: 'record', label: 'The record' }, { key: 'total', label: 'What it came to' }]} />} />
      {tab === 'book' ? <Book /> : tab === 'record' ? <Record key={asked.n} from={asked.k} /> : <SoFar />}
      {tab !== 'record' && <p className="chr-print no-print"><button type="button" className="btn" onClick={() => window.print()}>Print</button></p>}
    </div>
  );
}

/** The clippings, set by the year. */
function Years({ entries }: { entries: ChronicleView[] }) {
  const by = new Map<number, ChronicleView[]>();
  for (const e of entries) { const y = Number(e.date.split(' ').pop()); by.set(y, [...(by.get(y) ?? []), e]); }
  return <>{[...by].map(([y, list]) => <div key={y} className="ch-year-block"><div className="chron-year">{y}</div><div className="chron">{list.map((e) => <Clip key={e.id} e={e} />)}</div></div>)}</>;
}

// ---------------------------------------------------------------- the record

type Filter = 'mine' | 'front' | 'all';
const FILTERS: SegItem<Filter>[] = [{ k: 'mine', l: 'Your family' }, { k: 'front', l: 'Front pages' }, { k: 'all', l: 'Everything' }];
function Record({ from }: { from?: 'did' | 'whole' }) {
  const [filter, setFilter] = useState<Filter>(from === 'did' ? 'mine' : 'all'), [limit, setLimit] = useState(150), [kept, setJobs] = useJobNotes(), [visit, setVisit] = useState(!!from), jobs = kept || visit;
  const entries = useQuery<ChronicleView[]>({ q: 'chronicle', limit, mineOnly: filter === 'mine', minWeight: filter === 'front' ? 3 : undefined, noJobs: !jobs }, [filter, limit, jobs]);
  return (
    <>
      <News on={filter} set={setFilter} list={FILTERS} jobs={jobs} setJobs={(v) => { setVisit(false); setJobs(v); }} />
      {!entries ? <Loading what="Pulling the clippings" /> : entries.length ? <Years entries={entries} /> : <Nothing>Nothing yet. The year is young.</Nothing>}
      {entries && entries.length >= limit && <p className="chr-print"><button type="button" className="btn" onClick={() => setLimit(limit + 200)}>Older clippings</button></p>}
    </>
  );
}

// ---------------------------------------------------------------- the book

const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
type Level = 'front' | 'news' | 'all';
const LEVELS: SegItem<Level>[] = [
  { k: 'front', l: 'Front pages', tip: 'Everything of your house, and the stories that made the front page.' },
  { k: 'news', l: 'More news', tip: 'The raids, the trials, the scores and the smaller headlines as well.' },
  { k: 'all', l: 'Everything', tip: 'Every clipping that the house has seen.' },
];

function Book() {
  const [level, setLevel] = useState<Level>('front'), [jobs, setJobs] = useJobNotes(), nav = useNav();
  const b = useQuery<BookView>({ q: 'book', level, noJobs: !jobs }, [level, jobs]), h = useQuery<HouseView>({ q: 'house' });
  if (!b) return <Loading what="Binding the book" />;
  const go = (id: string) => document.getElementById(id)?.scrollIntoView({ block: 'start', behavior: 'instant' }), link = (id: number) => nav.go('dossier', id);
  return (
    <div className="book">
      <header className="book-title chr-bound">
        <div className="k">THE CHRONICLE OF</div>
        <h1>The {b.house} House</h1>
        <div className="sub">New Harrow, {b.from === b.to ? b.from : `${b.from} to ${b.to}`}</div>
        <div className="orn" aria-hidden>◆ ◆ ◆</div>
        {b.motto && <div className="motto">“{b.motto}”</div>}
      </header>
      <nav className="book-toc" aria-label="Contents">
        <ol>
          <li><button onClick={() => go('book-chair')}>The chair</button></li>
          <li><button onClick={() => go('book-family')}>The family</button></li>
          {b.chapters.map((c) => <li key={c.key}><button onClick={() => go(`ch-${c.key}`)}><span className="n">{ROMAN[c.n]}</span> {c.name}<span className="yrs">{c.years}</span></button></li>)}
          <li><button onClick={() => go('book-memoriam')}>In memoriam</button></li>
        </ol>
      </nav>
      <News on={level} set={setLevel} list={LEVELS} jobs={jobs} setJobs={setJobs}><span className="nothing">{b.counts.shown} clippings, of {b.counts.all}</span></News>
      <div id="book-chair"><Section title="The chair"><Chair line={b.line} link={link} /></Section></div>
      <div id="book-family"><Section title="The family">{h ? <FamilyTree h={h} /> : <Loading what="Drawing the family" />}</Section></div>
      {b.chapters.map((c) => <Chapter key={c.key} c={c} />)}
      <div id="book-memoriam" className="memoriam">
        <Section title="In memoriam">
          {b.memoriam.length === 0 && <Nothing>Nobody yet.</Nothing>}
          {b.memoriam.map((m) => (
            <div key={m.id} className="epi-row">
              <span className="yr">{m.years.split(' to ')[1]}</span>
              <span><button className="plink" onClick={() => link(m.id)}><b>{typo(m.name)}</b></button> <span className="muted">{m.years}, aged {m.age}</span><br /><span className="ink2">{typo(m.what)}; {typo(m.how)}.</span></span>
              <span className="muted">{m.mine ? '' : 'by marriage'}</span>
            </div>
          ))}
        </Section>
      </div>
      <footer className="book-colophon">
        <div className="orn" aria-hidden>◆</div>
        <p>Set in EB Garamond and Barlow Condensed. Compiled from the record of the house.</p>
      </footer>
    </div>
  );
}

function Chapter({ c }: { c: BookChapter }) {
  return (
    <section id={`ch-${c.key}`} className="chapter">
      <div className="ch-n">CHAPTER {ROMAN[c.n]}</div>
      <h2>{c.name}</h2>
      <div className="ch-years">{c.years}</div>
      <p className="ch-head">{typo(c.head)}</p>
      <p className="ch-open">{typo(c.opening)}</p>
      {c.stance && <p className="ch-stance">{typo(c.stance)}</p>}
      {c.entries.length === 0 && <p className="nothing ch-none">Nothing of the house was set down in these years.</p>}
      <Years entries={c.entries} />
      {c.left > 0 && <p className="nothing ch-none">{c.left} smaller clippings are not set here.</p>}
    </section>
  );
}
