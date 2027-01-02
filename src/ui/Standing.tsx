// The standing warning under the masthead: somebody means to have a place of his, and it stays up on every page until it's settled. What it may
// say is decided in sim/viewthreats.ts.
import type { ThreatView } from '../sim/viewtypes';
import { Hover, typo } from './components';

export const MOVES_TIP = <><h5>A move on you</h5><div>Somebody is after a place of your outfit’s, and word of it has reached you. This stays up until it’s over, one way or the other.</div></>;

export function Standing({ list, onGo }: { list: ThreatView[]; onGo: (t: ThreatView) => void }) {
  const t = list[0], more = list.slice(1);
  return (
    <div className={`masthead-warn${t.sure ? '' : ' talk'}`} role="region" aria-label="A move on you">
      <Hover className="term what" tip={<>{MOVES_TIP}<div>Deal with it on The City’s map, under What’s happening in {typo(t.place)}’s neighbourhood.{list.some((x) => x.corner) && ' If it’s a place you run yourself, there is more to be done on The Corner.'}</div>{!t.sure && <div className="muted">So far it’s only talk.</div>}</>}>A move on you</Hover>
      <p role="status"><button type="button" className="plink" onClick={() => onGo(t)}>{typo(t.text)}</button></p>
      {more.length > 0 && <Hover className="term" tip={<><h5>The others</h5>{more.map((x) => <div key={x.op}>{typo(x.text)}</div>)}</>}>and {more.length} more</Hover>}
    </div>
  );
}
