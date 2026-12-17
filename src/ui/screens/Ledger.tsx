import type { LedgerView } from '../../sim/viewtypes';
import { Loading, money, PersonLink, T } from '../components';
import { useQuery } from '../hooks';
import { VenueRow } from './City';
import { Spark } from './Family';
import { SpendSection } from './Spend';

export function LedgerScreen() {
  const l = useQuery<LedgerView>({ q: 'ledger' });
  if (!l) return <Loading what="Opening the books" />;
  return (
    <div>
      <h1>The Ledger</h1>
      <p className="ink2">Your money, line by line; the places you answer for; and the favour book, which is worth more than the first two and gets balanced less often.</p>
      <div className="ledger-top">
        <div className="big-number"><span className="k">In your pocket</span><span className="v">{money(l.wealth)}</span></div>
        <div className="big-number"><span className="k">Came in last month</span><span className="v">{money(l.lastMonth)}</span></div>
        {l.outfit && <div className="big-number"><span className="k">Kick-up to {l.outfit.name}</span><span className="v">{l.outfit.kickup}%</span></div>}
      </div>

      {l.outfit && l.outfit.cash !== undefined && (
        <>
          <div className="tab-label"><span>THE FAMILY'S BOOKS</span></div>
          <div className="family-top">
            <dl className="facts">
              <dt>Dirty cash</dt><dd>{money(l.outfit.cash)}</dd>
              <dt>Clean money</dt><dd>{money(l.outfit.clean ?? 0)}</dd>
              <dt>Fronts</dt><dd>{l.outfit.fronts} businesses that can wash about {money(l.outfit.washes ?? 0)} a month through their books</dd>
            </dl>
            {l.outfit.income && l.outfit.income.length > 1 && <Spark values={l.outfit.income} />}
          </div>
          <p className="small muted">Dirty money pays the men and the envelopes. Clean money buys businesses, pays the lawyers, and survives an audit. Whatever the fronts cannot wash goes down the ranks at Christmas.</p>
        </>
      )}

      <SpendSection />

      <div className="tab-label"><span>YOUR LINES</span></div>
      {l.lines.length === 0 && <p className="muted">Nothing has come in yet. Ask your capo for something to run, and bring a hat to say thank you with.</p>}
      {l.lines.map((x, i) => <div key={i} className="ledger-row dated"><span className="yr">{x.date}</span><span>{x.line}</span><span className={`amt${x.amount < 0 ? ' neg' : ''}`}>{money(x.amount)}</span></div>)}

      {l.mine.length > 0 && <><div className="tab-label"><span>WHAT YOU RUN</span></div><div className="venues">{l.mine.map((v) => <VenueRow key={v.id} v={v} showHood />)}</div></>}
      {l.crew.length > 0 && <><div className="tab-label"><span>YOUR CREW'S PLACES</span></div><div className="venues">{l.crew.map((v) => <VenueRow key={v.id} v={v} showHood />)}</div></>}
      {l.family.length > 0 && <><div className="tab-label"><span>THE FAMILY'S PLACES</span><span>{l.family.length}</span></div><div className="venues">{l.family.map((v) => <VenueRow key={v.id} v={v} showHood />)}</div></>}

      <div className="columns">
        <div>
          <div className="tab-label"><span><T k="favour">OWED TO YOUR HOUSE</T></span></div>
          {l.owedTo.length === 0 && <p className="muted">Nobody owes your house anything.</p>}
          {l.owedTo.map((f) => <div key={f.id} className="ledger-row"><span className="yr">{f.year}</span><span>{f.who ? <PersonLink p={f.who} /> : 'Someone'}: {f.what}</span><span className={`sz ${f.size}`}>{f.size}</span></div>)}
        </div>
        <div>
          <div className="tab-label"><span>YOUR HOUSE OWES</span></div>
          {l.owes.length === 0 && <p className="muted">Your house owes nobody.</p>}
          {l.owes.map((f) => <div key={f.id} className="ledger-row"><span className="yr">{f.year}</span><span>{f.who ? <PersonLink p={f.who} /> : 'Someone'}: {f.what}</span><span className={`sz ${f.size}`}>{f.size}</span></div>)}
        </div>
      </div>
    </div>
  );
}
