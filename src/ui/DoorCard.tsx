// What a door on the street picture (StreetScene.tsx) says when somebody asks. Pointing at it opens a small helper; pressing it, or a tap on
// a phone, opens the card under the picture, with whatever can be done about the place.
import type { Door } from '../sim/corner/doors';
import type { VenueView } from '../sim/viewtypes';
import { Hover, money, T } from './components';
import { useQuery } from './hooks';
import { VenueRow } from './screens/City';

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1), low = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

/** The money, the shop in front and the envelopes. */
function Lines({ d }: { d: Door }) {
  return (
    <>
      {d.took !== undefined && <p className="small"><Hover tip="What it took last month, before anybody had a share of it, and what it takes in an ordinary month, run the way it is run now. The notes piled by the door are the same money, against the best of your places on this street.">Last month</Hover>: <b>{money(d.took)}</b>. An ordinary one is about {money(d.usual ?? 0)}.</p>}
      {d.front && <p className="small"><Hover tip="A real shop in front of the racket. The better it does, the less anybody asks about the back.">Out front</Hover>: {low(d.front)}.</p>}
      {d.list && <p className="small"><Hover tip="The people who pay at this place, by name. The ones with a shop on this street have an envelope in the window.">Who pays here</Hover>: {d.list.n} by name{d.list.late > 0 ? <span className="blood">, {d.list.late} behind</span> : ''}.</p>}
      {d.pays.map((e) => <p key={`${e.to}-${e.who}`} className="small"><Hover tip="What they hand over in a month when they pay. You can ask for more or less on the page of the place that they pay at.">The envelope</Hover>: {e.who} pays {e.toName} about {money(e.sum)} a month.{e.off ? ' You\'ve let them off for now.' : e.late > 0 ? <span className="blood"> {e.late === 1 ? 'Last month there was nothing in it.' : `There has been nothing in it for ${e.late} months.`}</span> : ''}</p>)}
    </>
  );
}

export function DoorTip({ name, yours, raid, shut, door: d }: { name: string; yours: boolean; raid: boolean; shut: boolean; door: Door }) {
  return (
    <>
      <h5>{cap(name)}</h5>
      <div>{cap(d.kind)}. {yours ? 'Yours' : d.owner ? cap(d.owner) : 'It pays nobody that you know of'}{d.racket && d.owner ? `: ${d.racket}` : ''}.</div>
      <Lines d={d} />
      {shut && <p className="small">It's padlocked.</p>}
      {d.asks && <p className="small blood">Somebody in the doorway wants an answer from you.</p>}
      {raid && <p className="small blood">Somebody has been looking at it from across the road.</p>}
      {d.hot && <p className="small blood">The police have been taking an interest.</p>}
    </>
  );
}

export function DoorCard({ id, door: d, onRun, onShut }: { id: number; door: Door; onRun?: () => void; onShut: () => void }) {
  const v = useQuery<VenueView>({ q: 'venue', id });
  if (!v || v.id !== id) return null;
  return (
    <div className="door-card">
      {/* his own place has a whole page of its own under Rackets, so the card only says how it stands */}
      <VenueRow v={{ ...v, ...(onRun ? { actions: [], run: undefined } : {}), ...(d.took !== undefined ? { earned: undefined } : {}) }} />
      <Lines d={d} />
      <div className="door-do">{onRun && <button type="button" className="btn primary" onClick={onRun}>{d.asks ? 'See what they want' : 'Go inside'}</button>}<button type="button" className="plink" onClick={onShut}>Walk on</button></div>
    </div>
  );
}

/** How to read the picture, for the name of the street under it. */
export const READS = <><h5>Your street</h5><div>Every place that does business is on it. The ones with a gold sign are yours, and you can see into the back room. The notes by the door are what it took last month. A man standing at a door means that another outfit, or somebody else in yours, has the <T k="rackets">racket</T> there.</div><div>An envelope in a shop window is on its way to you, and a red one is empty. Somebody in a lit doorway wants a word. A policeman at a door has a reason. Point at any door, or tap it, for the rest.</div></>;
