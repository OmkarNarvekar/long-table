// What the player can do about something he has heard of, from the map: the box in a neighbourhood's panel, and what has moved this month.
import type { FavourBox, MapMark, MapTick, MapView } from '../sim/viewtypes';
import { sim } from './client';
import { Hover, typo, useNav } from './components';
import { Deeds } from './Deeds';
import { Nothing } from './kit';

const ODDS: Record<string, string> = { good: 'likely', fair: 'better than even', long: 'a long shot' };
/** What decides each of the old four, where the sim hasn't said. */
const TIPS: Record<string, string> = {
  break: 'Your men’s nerve and the strength of your outfit, against his and his crew’s. You do better where you hold dominion. Lose, and they come on faster than before.',
  spoil: 'Your man’s cunning against that of whoever leads the job. You do better where you hold dominion. If he’s seen, they’ll know whose man he was.',
  tip: 'How well you hold the streets. Your own cunning decides whether it’s traced back to you. It brings heat down on the neighbourhood either way.',
  cut: 'They nearly always pay. You get the money and they get what they came for.',
};
const STAGE: Record<string, string> = { planned: 'being planned', underway: 'under way', rumour: 'only talk', after: 'over', news: 'in the news', watch: 'watched' };

/** One sign, in words, with what to do about it when the player holds the ground and knows enough. */
export function OpBox({ mk, box, picked }: { mk: MapMark; box?: FavourBox; picked?: boolean }) {
  const nav = useNav();
  const act = async (key: string) => {
    if (mk.op === undefined) return;
    const o = box?.options.find((x) => x.key === key), r = await sim.command<{ ok: boolean; text: string }>({ c: 'interfere', op: mk.op, key });
    nav.refresh();
    if (r?.text) { if (!r.ok) nav.toast(r.text); else nav.letter({ title: o?.label ?? 'On the street', text: r.text, art: 'alley', stamp: 'ON THE STREET' }); }
  };
  return (
    <div className={`cy-op${mk.sure ? '' : ' talk'}${mk.against ? ' against' : ''}${picked ? ' picked' : ''}`}>
      <p>{typo(mk.text.replace(' (against you)', ''))} <span className={mk.against ? 'blood' : 'ink2'}>{mk.against ? 'It’s aimed at you, and ' : ''}{mk.against ? STAGE[mk.stage] ?? mk.stage : `${(STAGE[mk.stage] ?? mk.stage).replace(/^./, (x) => x.toUpperCase())}`}.</span></p>
      {box?.own && box.options.length > 0 && <p className="ink2"><Hover tip="Nobody counts favours when it’s a place of yours. You can get ready as often as you like, but you get one try a month at stopping them.">Your own door</Hover>, so it doesn’t count as a favour.</p>}
      {box && box.options.length > 0 && <Deeds list={box.options.map((o) => ({ key: o.key, label: o.label, hint: o.blurb, off: o.ok ? undefined : o.why ?? 'Not now.', tip: o.tip ?? TIPS[o.key], money: o.price || undefined, odds: o.sure ? undefined : ODDS[o.odds] }))} run={act} />}
      {box && box.options.length === 0 && box.reason && mk.op !== undefined && <p className="ink2">{typo(box.reason)}</p>}
    </div>
  );
}

/** The month on the map, newest first: each line leads to the place. */
export function ThisMonth({ m, onGo }: { m: MapView; onGo: (t: MapTick) => void }) {
  if (!m.ticker.length) return <Nothing>Nothing has reached you from the streets this month.</Nothing>;
  return <ul className="cy-month">{m.ticker.slice(0, 8).map((t, i) => <li key={`${t.day}${i}${t.op ?? ''}`} className={`${t.sure ? '' : 'talk'}${m.day - t.day <= 12 ? ' fresh' : ''}`}><button type="button" onClick={() => onGo(t)}><b>{m.hoods[t.hood]?.name}</b> {typo(t.text.replace(' (against you)', ', against you'))}</button></li>)}</ul>;
}
