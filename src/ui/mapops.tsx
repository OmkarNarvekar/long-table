// What the player can do about something he has heard of, from the map: the box in a neighbourhood's panel, and what has moved this month.
import type { FavourBox, MapMark, MapTick, MapView } from '../sim/viewtypes';
import { sim } from './client';
import { typo, useNav } from './components';
import { Deeds } from './Deeds';
import { Nothing } from './kit';

const ODDS: Record<string, string> = { good: 'likely', fair: 'better than even', long: 'a long shot' };
const STAGE: Record<string, string> = { planned: 'being planned', underway: 'under way', rumour: 'only talk', after: 'over', news: 'in the news', watch: 'watched' };

/** One sign, in words, with what to do about it when the player holds the ground and knows enough. */
export function OpBox({ mk, box, picked }: { mk: MapMark; box?: FavourBox; picked?: boolean }) {
  const nav = useNav();
  const act = async (key: string) => {
    if (mk.op === undefined) return;
    const o = box?.options.find((x) => x.key === key), r = await sim.command<{ ok: boolean; text: string }>({ c: 'interfere', op: mk.op, key: key as 'break' | 'spoil' | 'tip' | 'cut' });
    nav.refresh();
    if (r?.text) { if (!r.ok) nav.toast(r.text); else nav.letter({ title: o?.label ?? 'On the street', text: r.text, art: 'alley', stamp: 'ON THE STREET' }); }
  };
  return (
    <div className={`cy-op${mk.sure ? '' : ' talk'}${mk.against ? ' against' : ''}${picked ? ' picked' : ''}`}>
      <p>{typo(mk.text.replace(' (against you)', ''))} <span className={mk.against ? 'blood' : 'ink2'}>{mk.against ? 'It’s aimed at you, and ' : ''}{mk.against ? STAGE[mk.stage] ?? mk.stage : `${(STAGE[mk.stage] ?? mk.stage).replace(/^./, (x) => x.toUpperCase())}`}.</span></p>
      {box && box.options.length > 0 && <Deeds list={box.options.map((o) => ({ key: o.key, label: o.label, hint: o.blurb, off: o.ok ? undefined : o.why ?? 'Not now.', odds: ODDS[o.odds] }))} run={act} />}
      {box && box.options.length === 0 && box.reason && mk.op !== undefined && <p className="ink2">{typo(box.reason)}</p>}
    </div>
  );
}

/** The month on the map, newest first: each line leads to the place. */
export function ThisMonth({ m, onGo }: { m: MapView; onGo: (t: MapTick) => void }) {
  if (!m.ticker.length) return <Nothing>Nothing has reached you from the streets this month.</Nothing>;
  return <ul className="cy-month">{m.ticker.slice(0, 8).map((t, i) => <li key={`${t.day}${i}${t.op ?? ''}`} className={`${t.sure ? '' : 'talk'}${m.day - t.day <= 12 ? ' fresh' : ''}`}><button type="button" onClick={() => onGo(t)}><b>{m.hoods[t.hood]?.name}</b> {typo(t.text.replace(' (against you)', ', against you'))}</button></li>)}</ul>;
}
