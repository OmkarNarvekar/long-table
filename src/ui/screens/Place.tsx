// How one of the player's places is run: pace, who minds it, what it runs, and letting it go.
import { useState } from 'react';
import type { PlaceSetting, PlaceView } from '../../sim/ground';
import type { VenueView } from '../../sim/viewtypes';
import { useNav } from '../components';
import { sim } from '../client';
import { HouseSheet } from './PlaceBooks';

/** How one of the player's places is run: how hard, what it runs, who minds it, and letting it go. Folded until it is asked for. */
export function PlaceRun({ v, run }: { v: VenueView; run: PlaceView }) {
  const nav = useNav();
  const [open, setOpen] = useState(false);
  const [said, setSaid] = useState<string>();
  const [sure, setSure] = useState(false);
  const [books, setBooks] = useState(false);
  const set = async (what: PlaceSetting, value?: string | number) => {
    const r = await sim.command<string>({ c: 'place', id: v.id, set: what, value });
    setSaid(r || undefined); setSure(false);
    nav.refresh();
  };
  const pace = run.paces.find((x) => x.key === run.pace)!;
  return (
    <div className="place-run">
      <button type="button" className="plink small" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? 'Fold it away' : `How it's run: ${pace.label.toLowerCase()}`}</button>
      {run.racket && <> <button type="button" className="plink small" onClick={() => setBooks(true)}>Open its books</button></>}
      {books && <HouseSheet id={v.id} onClose={() => setBooks(false)} />}
      {open && (run.locked ? <p className="small muted">{run.locked}</p> : (
        <div className="place-set">
          <div className="seg" role="group" aria-label="How hard it is run">
            {run.paces.map((x) => <button key={x.key} type="button" className="btn" aria-pressed={x.key === run.pace} onClick={() => set('pace', x.key)}>{x.label}</button>)}
          </div>
          <div className="small muted">{pace.hint}</div>
          <label className="small">Who minds it
            <select className="wide" value="" onChange={(e) => { if (e.target.value) void set('mind', Number(e.target.value)); }}>
              <option value="">{v.manager ? `${v.manager.first} ${v.manager.last}` : 'Nobody'}</option>
              {run.minders.map((x) => <option key={x.ref.id} value={x.ref.id}>{x.you ? 'You' : `${x.ref.first} ${x.ref.last}`} · head for money {x.acumen} · discretion {x.discretion} · nerve {x.nerve}</option>)}
            </select>
          </label>
          <div className="small muted">A head for money brings more in (a master about half as much again as a middling man) and decides how many places he can mind: one to four, and one more for each step up the table. Discretion keeps the heat off, and nerve helps hold the place. Changing the man takes an hour.</div>
          <label className="small">What it runs
            <select className="wide" value={run.racket ?? ''} onChange={(e) => { if (e.target.value) void set('racket', e.target.value); }}>
              {!run.racket && <option value="">Nothing</option>}
              {run.rackets.every((r) => r.key !== run.racket) && run.racket && <option value={run.racket}>{v.racketLabel}</option>}
              {run.rackets.map((r) => <option key={r.key} value={r.key}>{r.label} · {r.pays}</option>)}
            </select>
          </label>
          <div className="small muted">A new trade earns nothing for its first month.</div>
          {sure ? <div className="small">Let it go for good? <button type="button" className="btn" onClick={() => set('drop')}>Let it go</button> <button type="button" className="btn" onClick={() => setSure(false)}>Keep it</button></div>
            : <button type="button" className="plink small" onClick={() => setSure(true)}>Let it go</button>}
        </div>
      ))}
      {said && <div className="notice">{said}</div>}
    </div>
  );
}
