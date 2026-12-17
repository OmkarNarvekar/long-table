// What the player can do about an operation he has heard of, from the map: the box in a neighbourhood's panel, and the month's ticker.
import { useState } from 'react';
import type { FavourBox, MapMark, MapTick, MapView } from '../sim/viewtypes';
import { sim } from './client';
import { useNav } from './components';

const ODDS: Record<string, string> = { good: 'good odds', fair: 'even odds', long: 'long odds' };
const STAGE: Record<string, string> = { planned: 'being planned', underway: 'under way', rumour: 'only talk', after: 'over', news: 'in the news', watch: 'watched' };

/** One marker, in words, with the four things to do about it when the player holds the ground and knows enough. */
export function OpBox({ mk, box, picked }: { mk: MapMark; box?: FavourBox; picked?: boolean }) {
  const nav = useNav();
  const [busy, setBusy] = useState(false);
  const act = async (key: 'break' | 'spoil' | 'tip' | 'cut', label: string) => {
    if (mk.op === undefined || busy) return;
    setBusy(true);
    const r = await sim.command<{ ok: boolean; text: string }>({ c: 'interfere', op: mk.op, key });
    setBusy(false);
    if (!r || !r.text) { nav.refresh(); return; }
    if (!r.ok) nav.toast(r.text); else nav.letter({ title: label, text: r.text, stamp: 'ON THE STREET' });
    nav.refresh();
  };
  return (
    <div className={`opbox${mk.sure ? '' : ' rumour'}${picked ? ' picked' : ''}${mk.against ? ' against' : ''}`}>
      <div className="opbox-head"><span className="small cond">{mk.sure ? '' : '? '}{STAGE[mk.stage] ?? mk.stage}{mk.against ? ' · aimed at you' : ''}</span></div>
      <p className="small" style={{ margin: '2px 0 4px' }}>{mk.text}</p>
      {box && box.options.length > 0 && (
        <>
          <div className="small muted">You can still get at it until about {box.window} percent done. {box.left > 0 ? `${box.left} ${box.left === 1 ? 'favour' : 'favours'} left this month.` : 'You have done what you can this month.'}</div>
          <div className="opbox-acts">
            {box.options.map((o) => (
              <button key={o.key} type="button" className="btn" disabled={!o.ok || busy} title={o.ok ? o.blurb : o.why} onClick={() => act(o.key, o.label)}>
                {o.label}{o.ok && <span className="small muted"> · {ODDS[o.odds]}</span>}
              </button>
            ))}
          </div>
        </>
      )}
      {box && box.options.length === 0 && box.reason && mk.op !== undefined && <p className="small muted" style={{ margin: 0 }}>{box.reason}</p>}
    </div>
  );
}

/** The month on the map, newest first: a click goes to the place. */
export function Ticker({ m, onGo }: { m: MapView; onGo: (t: MapTick) => void }) {
  if (m.ticker.length === 0) return <div className="map-ticker"><span className="small muted">Nothing has reached you from the map this month.</span></div>;
  return (
    <div className="map-ticker" aria-label="This month on the map">
      <span className="tab-label tick-label"><span>THIS MONTH ON THE MAP</span></span>
      <ul>
        {m.ticker.slice(0, 8).map((t, i) => (
          <li key={`${t.day}${i}${t.op ?? ''}`} className={`${t.sure ? '' : 'rumour'}${m.day - t.day <= 12 ? ' fresh' : ''}`}>
            <button type="button" onClick={() => onGo(t)}><span className="where">{m.hoods[t.hood]?.name}</span> {t.sure ? '' : '? '}{t.text}</button>
          </li>
        ))}
      </ul>
    </div>
  );
}
