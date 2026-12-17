// The last chapter: what the century made of the house, set as the final pages of a book.
import { useEffect, useRef } from 'react';
import type { EpilogueView } from '../../sim/epilogue';
import { Loading, typo } from '../components';
import { useQuery } from '../hooks';
import { tolls } from '../sound';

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
  const kicker = v.mode === 'sofar' ? 'THE LAST CHAPTER, AS IT STANDS' : 'EPILOGUE';
  const when = v.mode === 'sofar' ? `As it would read on ${v.when}` : `${cap(v.when)}`;
  return (
    <div className="epi" role="dialog" aria-modal="true" aria-labelledby="epi-title" tabIndex={-1} ref={ref}>
      <div className="epi-bar">
        <button className="btn" onClick={() => window.print()}>Print this page</button>
        {v.mode === 'century' && <button className="btn primary" onClick={() => onAct('run')}>Let the years run on</button>}
        {v.mode !== 'sofar' && <button className="btn" onClick={() => onAct('chronicle')}>Read the Chronicle</button>}
        {v.mode !== 'sofar' && <button className="btn" onClick={() => onAct('title')}>Title page</button>}
        {v.mode === 'sofar' && <button className="btn primary" onClick={() => onAct('close')}>Close</button>}
      </div>
      <article className="epi-page">
        <header className="epi-head">
          <div className="epi-kicker">{kicker}</div>
          <h1 id="epi-title">The {v.house} House</h1>
          <div className="epi-when">{when}{v.mode !== 'sofar' ? ` · ${v.span}` : ''}</div>
          <div className="epi-orn" aria-hidden>◆ ◆ ◆</div>
          <div className="epi-verdict"><b>{typo(v.verdict.label)}</b><span>{typo(v.verdict.line)}</span></div>
          {v.mode === 'sofar' && <p className="small muted">The book is still open. This is how the last chapter would read today.</p>}
        </header>

        <section className="epi-prose">
          {v.prose.map((p, i) => <p key={i} className={p.startsWith('“') ? 'motto' : undefined}>{typo(p)}</p>)}
        </section>

        <section aria-labelledby="epi-chair">
          <h2 id="epi-chair">The chair</h2>
          <ol className="epi-line">
            {v.line.map((l, i) => (
              <li key={`${l.id}-${i}`} className={l.alive ? '' : 'gone'}>
                <span className="n">{i + 1}</span>
                <span>
                  <b>{typo(l.name)}</b> <span className="sub">{l.years}</span>
                  <span className="sub block">At the head, {l.chair} · {l.role} · {typo(l.fate)}</span>
                </span>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="epi-reckoning">
          <h2 id="epi-reckoning">The reckoning</h2>
          <div className="epi-figures">
            {v.figures.map((f) => (
              <div key={f.label}><div className="v">{f.value}</div><div className="k">{f.label}</div>{f.note && <div className="note">{f.note}</div>}</div>
            ))}
          </div>
        </section>

        {v.feuds.length > 0 && (
          <section aria-labelledby="epi-feuds">
            <h2 id="epi-feuds">The feuds</h2>
            {v.feuds.map((f, i) => (
              <div key={i} className="epi-row">
                <span className="yr">{f.years}</span>
                <span><b className="cond">The {f.other}s.</b> {f.dead ? `${f.dead} dead; it ` : 'Nobody dead; it '}{f.how}.</span>
              </div>
            ))}
          </section>
        )}

        <section aria-labelledby="epi-city">
          <h2 id="epi-city">The city, {v.city.year}</h2>
          <p className="small ink2" style={{ marginTop: 6 }}>{v.city.total} outfits have held a corner of New Harrow since the book opened; {v.city.fallen} have gone.</p>
          {v.city.standing.map((c) => (
            <div key={c.name} className={`epi-row${c.mine ? ' mine' : ''}`}>
              <span className="yr">{c.since}</span>
              <span><b className="cond">{c.name}</b>{c.mine ? ' (yours)' : ''} <span className="muted">{c.heritage}</span></span>
              <span className="muted small">{c.places} {c.places === 1 ? 'place' : 'places'} · {c.hoods} {c.hoods === 1 ? 'neighbourhood' : 'neighbourhoods'}</span>
            </div>
          ))}
        </section>

        <aside className="epi-clip" aria-label="The last clipping">
          <div className="meta"><span>{v.clipping.paper.toUpperCase()}</span><span>{v.clipping.date}</span></div>
          <div className="head">{typo(v.clipping.head)}</div>
          <p>{typo(v.clipping.text)}</p>
        </aside>

        <footer className="epi-foot">
          <div className="epi-orn" aria-hidden>◆</div>
          <p className="small muted">{v.mode === 'century' ? 'The hundred years are up. The people go on, and the book can too, but the eras have no more chapters written. After this you are on your own, as everyone always is.' : v.mode === 'house' ? 'The book is closed.' : 'The book is still open.'}</p>
        </footer>
      </article>
    </div>
  );
}
