import { useState } from 'react';
import type { GripeKey } from '../../sim/types';
import type { GripesView } from '../../sim/viewtypes';
import { Fold, Hover, PersonLink, useNav } from '../components';
import { sim } from '../client';
import { useQuery } from '../hooks';

/** What each complaint is made of, for the underlined words. */
const WHAT: Record<GripeKey, string> = {
  cut: 'Grows when a capo brings in more than the others and the house takes a big share of it. It starts to tell above about 30%, and greedy men feel it sooner. It is worse when another capo has been given a lighter rate.',
  outgrown: 'Grows when a capo has more than about six men or three places, more so if he is ambitious or proud, and more in a big family. Fewer men, a bigger job or a bigger say all bring it down.',
  war: 'Grows with every man and place a crew loses in a war. A capo with his own reasons to hate the other side minds much less. It fades two years after the peace.',
  drugs: 'From 1950. A greedy or ambitious capo resents a ban, most of all while other outfits get rich. An old-school, devout or older one resents the trade. Nobody can please both, but one crew can be left alone to deal.',
  inside: 'Grows when a capo has men in prison and the family has no money to look after their wives and lawyers.',
};
const WORD: Record<string, string> = {
  grumbling: 'He says it to his own men. It adds a little to his reasons for leaving.',
  sore: 'He will bring it to the boss soon, if he hasn\'t.',
  bitter: 'With one more thing against the boss, a chair he was passed over for or an old insult, he may start counting men.',
};

/** What the capos have against how the house is run, and what the boss can do about it. For a capo, his own. */
export function Gripes() {
  const v = useQuery<GripesView>({ q: 'gripes' });
  const nav = useNav();
  const [said, setSaid] = useState<string>();
  if (!v || (!v.rows.length && !said)) return null;
  const act = async (who: number, key: GripeKey, fix: string) => { setSaid(await sim.command<string>({ c: 'gripe', who, key, fix })); nav.refresh(); };
  return (
    <Fold id="f.gripes" title={v.boss ? 'WHAT THE CAPOS WANT' : 'WHAT YOU HAVE AGAINST THE HOUSE'} aside={v.rows.length ? `${v.rows.length} ${v.rows.length === 1 ? 'complaint' : 'complaints'}` : 'settled'}>
      <p className="small muted">
        {v.boss ? <>Each of these can be put right, for an hour of your time. Left alone, they add to a capo's reasons to <Hover className="term" tip={<><h5>Walking out</h5><div>A capo leaves when enough has gone wrong at once: bad blood, a chair he was passed over for, and complaints like these. A capo who is loyal to you feels all of it less, and none of these is usually enough alone.</div></>}>walk out</Hover>.</>
          : 'Your boss can put these right, if he wants to. The longer they last the more your men talk about leaving.'}
      </p>
      {said && <div className="notice">{said}</div>}
      {v.rows.map((r) => (
        <div key={`${r.who.id}-${r.key}`} className="gripe">
          <div className="gripe-head">
            <span>{v.boss && <><PersonLink p={r.who} /> · </>}<Hover className="term" tip={<><h5>{r.title}</h5><div>{WHAT[r.key]}</div></>}>{r.title}</Hover></span>
            <Hover className={`term small${r.word === 'bitter' ? ' blood' : ''}`} tip={<><h5>{r.word}</h5><div>{WORD[r.word]}</div></>}>{r.word}</Hover>
          </div>
          <p className="small">{r.line}</p>
          <div className="actions">
            {r.fixes.map((f) => <button key={f.key} type="button" className="act" disabled={!!f.bar} onClick={() => act(r.who.id, r.key, f.key)}><span className="l">{f.label}</span><span className="h">{f.bar ?? f.hint}</span></button>)}
          </div>
        </div>
      ))}
    </Fold>
  );
}
