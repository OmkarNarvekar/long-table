// The rackets, on the Corner: every place the player answers for, one at a time. Who needs something, who runs it, who works there, and its books.
import type { ReactNode } from 'react';
import type { RacketsView } from '../../sim/rackets';
import { Fold, Hover, Loading, money, PersonLink, setFolds, T, useNav } from '../components';
import { useQuery } from '../hooks';
import { sim } from '../client';
import { VenueRow } from './City';
import { Desk } from './Law';
import { Books } from './PlaceBooks';

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** The part of the Corner that is about the places (Corner.tsx): in one neighbourhood, or in all of them. `extra` is what else goes on there. */
export function RacketsBody({ hood, id, onPick: pick, extra }: { hood?: number; id?: number; onPick: (n: number) => void; extra?: ReactNode }) {
  const nav = useNav();
  const v = useQuery<RacketsView>({ q: 'rackets', id, hood });
  if (!v) return <Loading what="Going round the places" />;
  const go = (venue: number, who: number) => { pick(venue); setFolds(['rackets.staff'], false); window.setTimeout(() => document.getElementById(`desk-${who}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 250); };
  const command = async (key: string, title: string, arg?: string) => { const r = await sim.command<string>({ c: 'racket', key: `${key}:${v.id}`, arg }); nav.refresh(); if (r) nav.letter({ title, text: r, art: 'bar', stamp: 'THE CORNER' }); };
  const pit = v.pit;
  return (
    <div className="rackets">
      {v.none && <p className="muted">{v.none}</p>}
      {v.locked && <p className="notice">{v.locked}</p>}
      {v.wants.length > 0 && (
        <Fold id="rackets.wants" title="WHO NEEDS SOMETHING" tone={v.wants.some((x) => x.soon) ? 'blood' : undefined} aside={`${v.wants.length}`}>
          <p className="small muted"><T k="wantsracket">Waiting on you</T>. The same number stands beside the page's name.</p>
          {v.wants.map((x) => <div key={x.venue} className="mem"><span><button className="plink" onClick={() => go(x.venue, x.who)}>{x.name}</button>, {x.place}: <span className="small">{x.text}</span></span><span className={`wt${x.soon ? ' blood' : ''}`}>by {x.due}</span></div>)}
        </Fold>
      )}
      {v.id !== undefined && v.venue && pit && (
        <>
          <label className="racket-pick"><span className="small-caps">Which racket</span>
            <select value={v.id} onChange={(e) => pick(Number(e.target.value))}>
              {v.rows.map((r) => <option key={r.id} value={r.id}>{r.calls ? '(!) ' : ''}{cap(r.name)}, {r.hood} · {r.racket} · {money(r.take)} · {r.state}</option>)}
            </select>
          </label>
          <VenueRow v={v.venue} showHood />
          <Fold id="rackets.pit" title="WHO RUNS IT DAY TO DAY" aside={pit.who ? 'a pit boss' : pit.mine ? 'you' : 'your crew'}>
            <div className="racket-pit">
              <div><p className="small">{pit.who && <><PersonLink p={pit.who} />, <T k="pitboss">pit boss</T>. </>}{pit.line}</p>
                {!pit.who && pit.mine && <p className="small muted">Give it to a <T k="pitboss">pit boss</T> and it runs without you, for <Hover tip="8% of the take, before anybody divides it. Your own share comes out of what is left."><span>about {money(pit.wage)} a month</span></Hover>.</p>}
                {!pit.who && !pit.mine && <p className="small muted">A <T k="pitboss">pit boss</T> can only run a place that you mind yourself.</p>}</div>
              {pit.mine && !pit.bar && (
                <select aria-label="Pit boss" value={pit.who?.id ?? ''} onChange={(e) => void command('pitboss', 'Who runs it', e.target.value || undefined)}>
                  <option value="">{pit.can.length || pit.who ? 'You run it yourself' : 'Nobody round there will do it'}</option>
                  {pit.who && <option value={pit.who.id}>{pit.who.first} {pit.who.last}</option>}
                  {pit.can.map((x) => <option key={x.ref.id} value={x.ref.id}>{x.ref.first} {x.ref.last}, {x.as} · head for money {x.n}</option>)}
                </select>
              )}
              {!pit.mine && !v.locked && <button type="button" className="btn" onClick={() => void command('mine', 'Yours to mind')}>Mind it yourself</button>}
            </div>
          </Fold>
          <Fold id="rackets.staff" title="WHO WORKS THERE" aside={`${v.staff.length}`}>
            {v.staff.length > 0 ? <div className="desks">{v.staff.map((d) => <Desk key={d.id} d={v.locked ? { ...d, groups: [] } : d} cmd="racket" />)}</div>
              : <p className="small muted">Nobody but you. Take the place in hand below and you can put people at its posts, or find it a <T k="pitboss">pit boss</T>.</p>}
          </Fold>
          {v.id === id && extra}
          <Fold id="rackets.books" title="ITS BOOKS" aside="money, posts, improvements">
            <Books key={v.id} id={v.id} onPick={pick} />
          </Fold>
        </>
      )}
    </div>
  );
}
