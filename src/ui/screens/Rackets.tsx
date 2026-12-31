// The rackets, on the Corner: who wants something, every place that the player answers for, and the ones that he thought of himself. A place
// opens in its own sheet (PlaceBooks.tsx).
import type { RacketsView } from '../../sim/rackets';
import { Fold, Hover, Loading, money, T, typo } from '../components';
import { useQuery } from '../hooks';
import { Badge, Nothing, Notice, Section } from '../kit';
import { cap, Whos, type Card } from './corner/cards';
import { Lines } from './corner/Lines';
import './corner.css';

/** In one neighbourhood, or in all of them. */
export function RacketsBody({ hood, onPick: pick, angles, off }: { hood?: number; onPick: (n: number) => void; angles: Card[]; off: boolean }) {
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
    </>
  );
}
