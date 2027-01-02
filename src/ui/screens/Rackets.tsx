// The rackets, on the Corner: who wants something, every place that the player answers for, and the ones that he thought of himself. A place
// opens in its own sheet (PlaceBooks.tsx).
import type { RacketsView } from '../../sim/rackets';
import type { CornerView } from '../../sim/corner/view';
import { Fold, Hover, Loading, money, T, typo } from '../components';
import { useQuery } from '../hooks';
import { Badge, Nothing, Notice, Section, Strip, Sub } from '../kit';
import { cap, Whos, type Card } from './corner/cards';
import { Lines } from './corner/Lines';
import './corner.css';

/** In one neighbourhood, or in all of them. */
export function RacketsBody({ hood, onPick: pick, angles, quiet, off }: { hood?: number; onPick: (n: number) => void; angles: Card[]; quiet: CornerView['quiet']; off: boolean }) {
  const v = useQuery<RacketsView>({ q: 'rackets', hood });
  if (!v) return <Loading what="Going round the places" />;
  return (
    <>
      {v.locked && <Notice>{v.locked}</Notice>}
      {v.wants.length > 0 && (
        <Fold id="rackets.wants" title={<T k="wantsracket">Waiting on you</T>} tone={v.wants.some((x) => x.soon) ? 'blood' : undefined} aside={`${v.wants.length}`}>
          <ul className="rk-list">{v.wants.map((x) => <li key={x.venue}><button type="button" onClick={() => pick(x.venue)}><span className="n">{x.name}</span><span className="w">{typo(cap(x.text))}, at {typo(x.place)}.</span><b className={x.soon ? 'blood' : ''}>By {x.due}</b></button></li>)}</ul>
        </Fold>
      )}
      {hood === undefined && <Lines onPick={pick} />}
      <Section title="Your rackets" aside={v.rows.length ? `${v.rows.length}` : undefined}>
        {v.rows.length ? <ul className="rk-list">{v.rows.map((r) => (
          <li key={r.id}><button type="button" onClick={() => pick(r.id)}><span className="n">{typo(cap(r.name))}{r.calls > 0 && <Badge n={r.calls} />}</span><span className="w">{cap(r.racket)}{hood === undefined ? `, ${r.hood}` : ''}. {cap(r.state)}.</span><b>{money(r.take)} a month</b></button></li>
        ))}</ul> : <Nothing>{v.none ?? 'Nothing here.'}</Nothing>}
      </Section>
      <Section title={<Hover tip="A person, a place, and something that people want, and nobody has put them together. They come from who really lives round there and what year it is. Get in first and it’s yours until somebody copies it, in a year or two. Setting one up is your one big thing for the month.">Angles</Hover>} aside={angles.length ? `${angles.length}` : undefined}>
        {angles.length ? <Whos list={angles} off={off} /> : <Nothing>You haven’t seen one lately. Keep your ears open.</Nothing>}
      </Section>
      <Section title={<Hover tip="Money of your own, put where it earns without you. It is clean: nobody above you takes a share, it does not go through the envelope, and it is what a man can show when somebody asks how he lives. People who know that you have some will bring you things to put it in. Some are sound, some are thin and some are rotten, and asking round first is the only way to tell.">Clean money</Hover>} aside={quiet.holds.length + quiet.offers.length ? `${quiet.holds.length} in, ${quiet.offers.length} offered` : undefined}>
        {quiet.holds.length > 0 && (
          <Strip items={[
            { k: 'Worth', v: money(quiet.worth), tip: 'What everything that you have put away would fetch today, before the cost of getting out.' },
            { k: 'Pays', v: `${money(quiet.pays)} a month`, tip: 'About what it is paying now. It changes with what things are worth, with the banks, and with what goes wrong.' },
            { k: 'So far', v: money(quiet.made), tip: 'All that it has paid you, in your own pocket, since you began.' },
            { k: 'The market', v: quiet.tape.word, word: `${quiet.tape.pct >= 0 ? 'up' : 'down'} ${Math.abs(quiet.tape.pct)} in 100 on the year`, tip: quiet.tape.tip },
          ]} />
        )}
        {quiet.holds.length > 0 && <><Sub tip="What you have put in, and what has become of it. Selling is always possible, and is never free.">What you have put in</Sub><Whos list={quiet.holds} off={off} /></>}
        {quiet.offers.length > 0 && <><Sub tip="Things that somebody has put in front of you, and that will go to somebody else if you wait.">Offered to you</Sub><Whos list={quiet.offers} off={off} /></>}
        {!quiet.holds.length && !quiet.offers.length && <Nothing>Nobody has brought you anything to put money in. They do, once it is known that you have some.</Nothing>}
      </Section>
    </>
  );
}
