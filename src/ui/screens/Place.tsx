// One of the player's places, for the map and the racket's own sheet: who minds it, what it runs, and letting it go.
import { useState } from 'react';
import type { PlaceSetting, PlaceView } from '../../sim/ground';
import type { VenueView } from '../../sim/viewtypes';
import { Hover, typo, useNav } from '../components';
import { sim } from '../client';
import { Notice, Section, Seg } from '../kit';
import { PersonRow, PickPeople } from '../people';
import { PickOne, Sheet } from '../sheet';
import { cap } from './corner/cards';
import { Deeds } from './house/Deeds';
import { RacketSheet } from './PlaceBooks';
import './corner.css';

/** The settings that every place has, in hand or not. `pace` leaves out how hard it's run, where that is asked elsewhere. */
export function Settings({ v, run, pace: withPace = true }: { v: VenueView; run: PlaceView; pace?: boolean }) {
  const nav = useNav(), [open, setOpen] = useState<'mind' | 'racket'>();
  const set = async (what: PlaceSetting, value?: string | number) => { const r = await sim.command<string>({ c: 'place', id: v.id, set: what, value }); setOpen(undefined); if (r) nav.toast(r); nav.refresh(); };
  const pace = run.paces.find((x) => x.key === run.pace)!, turn = (k: 'mind' | 'racket') => setOpen(open === k ? undefined : k);
  if (run.locked) return <Notice>{run.locked}</Notice>;
  return (
    <>
      {withPace && <Section title="How hard it’s run"><Seg label="How hard it’s run" on={run.pace} set={(k) => void set('pace', k)} list={run.paces.map((x) => ({ k: x.key as PlaceView['pace'], l: x.label, tip: x.hint }))} /><p className="rk-hint">{typo(pace.hint)}</p></Section>}
      <Section title="Who minds it" tip="A head for money brings more in (a master about half as much again as a middling one) and decides how many places somebody can mind: one to four, and one more for each step up the table. Discretion keeps the heat off, and nerve helps hold the place. Changing over takes an hour." aside={run.minders.length > 0 && <button type="button" className="plink" aria-expanded={open === 'mind'} onClick={() => turn('mind')}>{open === 'mind' ? 'Leave it' : 'Change'}</button>}>
        {v.manager ? <PersonRow p={v.manager} line={v.manager.id === sim.latest?.player?.id ? 'You mind it yourself.' : cap(v.manager.role)} /> : <p className="nothing">Nobody.</p>}
        {open === 'mind' && <PickPeople label="Who minds it" list={run.minders.map((x) => ({ p: x.ref, note: x.you ? 'you' : undefined, line: `Head for money ${x.acumen}, discretion ${x.discretion}, nerve ${x.nerve}` }))} onPick={(id) => void set('mind', id)} />}
      </Section>
      {(run.rackets.length > 0 || run.racket) && <Section title="What it runs" aside={run.rackets.some((x) => x.key !== run.racket) && <button type="button" className="plink" aria-expanded={open === 'racket'} onClick={() => turn('racket')}>{open === 'racket' ? 'Leave it' : 'Change'}</button>}>
        <p className="rk-line">{run.racket ? <Hover tip={v.racketTold}>{cap(v.racketLabel ?? '')}</Hover> : 'Nothing'}. A new trade earns nothing for its first month.</p>
        {open === 'racket' && <PickOne label="What it runs" on={run.racket} set={(k) => void set('racket', k)} list={run.rackets.map((x) => ({ k: x.key, l: x.label, end: x.pays }))} />}
      </Section>}
      <div className="rk-drop"><Deeds list={[{ key: 'drop', label: 'Let it go', hint: 'Somebody else will have it before long.', hard: true, go: () => set('drop') }]} /></div>
    </>
  );
}

/** The way in, on a place's row on the map. */
export function PlaceRun({ v, run }: { v: VenueView; run: PlaceView }) {
  const [open, setOpen] = useState(false), shut = () => setOpen(false), pace = run.paces.find((x) => x.key === run.pace)!;
  return (
    <div className="place-run">
      <button type="button" className="plink" onClick={() => setOpen(true)}>How it’s run: {pace.label.toLowerCase()}</button>
      {open && (run.racket ? <RacketSheet id={v.id} at="run" onClose={shut} /> : <Sheet size="m" kicker="One of your places" title={cap(v.name)} beside={v.hoodName} onClose={shut}><Settings v={v} run={run} /></Sheet>)}
    </div>
  );
}
