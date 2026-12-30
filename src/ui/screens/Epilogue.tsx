// The last chapter: what the century made of the house, set as the final pages of a book. It fills the screen when a house or the century
// ends, and at any other time it is the last tab of The Chronicle, as it would read today.
import { useEffect, useRef, type ComponentType } from 'react';
import type { EpilogueView } from '../../sim/epilogue';
import { Loading, typo } from '../components';
import { useQuery } from '../hooks';
import { Section } from '../kit';
import { tolls } from '../sound';
import './chronicle.css';

/** What an edition adds to the chapter: what is still there, who isn't, and who remembers it. */
export const PARTS: { Total?: ComponentType } = {};

export type EpilogueAct = 'run' | 'chronicle' | 'title' | 'close';

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function EpilogueBook({ onAct }: { onAct: (a: EpilogueAct) => void }) {
  const v = useQuery<EpilogueView>({ q: 'epilogue' });
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    document.body.classList.add('epi-open');
    ref.current?.focus();
    return () => document.body.classList.remove('epi-open');
  }, []);
  // the bell: one stroke for a house that ends, three for a century
  const mode = v?.mode;
  useEffect(() => { if (mode === 'century') tolls(3); else if (mode === 'house') tolls(1); }, [mode]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && v?.mode !== 'house') onAct(v?.mode === 'century' ? 'chronicle' : 'close'); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [v?.mode, onAct]);

  if (!v) return <div className="epi" role="dialog" aria-modal="true" aria-label="The last chapter"><Loading what="Writing the last chapter" /></div>;
  return (
    <div className="epi" role="dialog" aria-modal="true" aria-labelledby="epi-title" tabIndex={-1} ref={ref}>
      <div className="epi-bar">
        <button className="btn" onClick={() => window.print()}>Print</button>
        {v.mode === 'century' && <button className="btn primary" onClick={() => onAct('run')}>Let the years run on</button>}
        {v.mode !== 'sofar' && <button className="btn" onClick={() => onAct('chronicle')}>Read The Chronicle</button>}
        {v.mode !== 'sofar' && <button className="btn" onClick={() => onAct('title')}>Title page</button>}
        {v.mode === 'sofar' && <button className="btn primary" onClick={() => onAct('close')}>Close</button>}
      </div>
      <article className="epi-page">
        <header className="epi-head">
          <div className="epi-kicker">{v.mode === 'sofar' ? 'THE LAST CHAPTER' : 'EPILOGUE'}</div>
          <h1 id="epi-title">The {v.house} House</h1>
          <div className="epi-when">{v.mode === 'sofar' ? `As it would read on ${v.when}` : `${cap(v.when)} · ${v.span}`}</div>
          <div className="epi-orn" aria-hidden>◆ ◆ ◆</div>
        </header>
        <LastChapter v={v} chair />
        <footer className="epi-foot">
          <div className="epi-orn" aria-hidden>◆</div>
          <p className="small muted">{v.mode === 'century' ? 'The hundred years are up. The people go on, and the book can too, but the eras have no more chapters written. After this you are on your own, as everyone always is.' : v.mode === 'house' ? 'The book is closed.' : 'The book is still open.'}</p>
        </footer>
      </article>
    </div>
  );
}

/** The last tab of The Chronicle. */
export function SoFar() {
  const v = useQuery<EpilogueView>({ q: 'epilogue' });
  return v ? <div className="book-now"><LastChapter v={v} /></div> : <Loading what="Writing the last chapter" />;
}

/** Who had the chair, in order. */
export function Chair({ line, link }: { line: EpilogueView['line']; link?: (id: number) => void }) {
  return (
    <ol className="epi-line">
      {line.map((l, i) => (
        <li key={`${l.id}-${i}`} className={l.alive ? '' : 'gone'}>
          <span className="n">{i + 1}</span>
          <span>
            {link ? <button className="plink" onClick={() => link(l.id)}><b>{typo(l.name)}</b></button> : <b>{typo(l.name)}</b>} <span className="sub">{l.years}</span>
            <span className="sub block">At the head, {l.chair} · {l.role} · {typo(l.fate)}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}

function LastChapter({ v, chair }: { v: EpilogueView; chair?: boolean }) {
  return (
    <>
      <div className="epi-verdict"><b>{typo(v.verdict.label)}</b><span>{typo(v.verdict.line)}</span></div>
      <div className="epi-prose">{v.prose.map((p, i) => <p key={i} className={p.startsWith('“') ? 'motto' : undefined}>{typo(p)}</p>)}</div>
      {chair && <Section title="The chair"><Chair line={v.line} /></Section>}
      {PARTS.Total && <PARTS.Total />}
      <Section title="The reckoning">
        <dl className="epi-sums">{v.figures.map((f) => <div key={f.label}><dt>{f.label}{f.note && <small>{typo(f.note)}</small>}</dt><dd>{f.value}</dd></div>)}</dl>
      </Section>
      {v.feuds.length > 0 && <Section title="The feuds">{v.feuds.map((f, i) => (
        <div key={i} className="epi-row"><span className="yr">{f.years}</span><span><b>The {f.other}s.</b> {f.dead ? `${f.dead} dead; it ` : 'Nobody dead; it '}{typo(f.how)}.</span></div>
      ))}</Section>}
      <Section title="The city" aside={v.city.year}>
        <p className="epi-note">{v.city.total} outfits have held a corner of New Harrow since the book opened, and {v.city.fallen} have gone.</p>
        {v.city.standing.map((c) => (
          <div key={c.name} className={`epi-row${c.mine ? ' mine' : ''}`}>
            <span className="yr">{c.since}</span>
            <span><b>{c.name}</b> <span className="muted">{c.heritage}{c.mine ? ', and yours' : c.once ? ', and yours once' : ''}</span></span>
            <span className="muted">{c.places} {c.places === 1 ? 'place' : 'places'} · {c.hoods} {c.hoods === 1 ? 'neighbourhood' : 'neighbourhoods'}</span>
          </div>
        ))}
      </Section>
      <aside className="epi-clip" aria-label="The last clipping">
        <div className="meta"><span>{v.clipping.paper}</span><span>{v.clipping.date}</span></div>
        <div className="head">{typo(v.clipping.head)}</div>
        <p>{typo(v.clipping.text)}</p>
      </aside>
    </>
  );
}
