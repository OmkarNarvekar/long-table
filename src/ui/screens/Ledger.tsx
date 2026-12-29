import type { LedgerView } from '../../sim/viewtypes';
import { Hover, Landing, Loading, money, T } from '../components';
import { useQuery } from '../hooks';
import { VenueRow } from './City';
import { DebtRow, TroubleRow } from './Debts';
import { Spark } from './Family';
import { HousesSection } from './PlaceBooks';
import { SpendSection } from './Spend';
import { TightWord } from './OrgChart';

export function LedgerScreen() {
  const l = useQuery<LedgerView>({ q: 'ledger' });
  if (!l) return <Loading what="Opening the books" />;
  const toMe = l.owedTo.filter((d) => d.mine), toKin = l.owedTo.filter((d) => !d.mine), iOwe = l.owes.filter((d) => d.mine), kinOwe = l.owes.filter((d) => !d.mine);
  return (
    <div>
      <h1>The Ledger</h1>
      <p className="ink2">The favour book first, because it is worth more than the rest and gets balanced less often. Then your money, line by line, and the places you answer for.</p>
      <div className="ledger-top">
        <div className="big-number"><span className="k">In your pocket</span><span className="v">{money(l.wealth)}</span></div>
        <div className="big-number"><span className="k">Came in last month</span><span className="v">{money(l.lastMonth)}</span></div>
        {l.outfit && <div className="big-number"><span className="k"><T k="kickup">Kick-up</T> to {l.outfit.name}</span><span className="v">{l.outfit.kickup}%</span></div>}
      </div>

      <div className="columns">
        <div>
          <div className="tab-label"><span><T k="favour">OWED TO YOU</T></span></div>
          {toMe.length === 0 && <p className="muted">Nobody owes you anything. It always starts with somebody else's bad week.</p>}
          {toMe.map((d) => <DebtRow key={d.id} d={d} />)}
          {toKin.length > 0 && <><p className="small muted debt-sub">Owed to others in your house. They collect their own.</p>{toKin.map((d) => <DebtRow key={d.id} d={d} />)}</>}
        </div>
        <div>
          <div className="tab-label"><span>YOU OWE</span></div>
          {iOwe.length === 0 && <p className="muted">You owe nobody.</p>}
          {iOwe.map((d) => <DebtRow key={d.id} d={d} />)}
          {kinOwe.length > 0 && <><p className="small muted debt-sub">Owed by others in your house. It is theirs to pay.</p>{kinOwe.map((d) => <DebtRow key={d.id} d={d} />)}</>}
        </div>
      </div>

      <Landing id="ledger.word"><span>WORD OF TROUBLE</span></Landing>
      <p className="small muted">What has gone wrong for people you hear about. Put it right for one of them and he owes you. Leave it and somebody else might.</p>
      {l.word.length === 0 && <p className="muted">Nobody you know of is in trouble this week. It won't last.</p>}
      {l.word.map((t) => <TroubleRow key={t.id} t={t} />)}

      {l.outfit && l.outfit.cash !== undefined && (
        <>
          <div className="tab-label"><span>THE FAMILY'S BOOKS</span></div>
          <div className="family-top">
            <dl className="facts">
              <dt><Hover tip="Cash with no paper behind it. Pays the men and the envelopes. A reserve is kept back for that; half of the rest can go through the fronts each month.">Dirty cash</Hover></dt><dd>{money(l.outfit.cash)}</dd>
              <dt><Hover tip="Money that has been through the books of a legitimate business. About 88 cents on the dollar survives the washing. It buys businesses, pays lawyers, and above a floor the surplus is paid out as dividends once a year.">Clean money</Hover></dt><dd>{money(l.outfit.clean ?? 0)}</dd>
              <dt><Hover tip="Legitimate businesses of yours. Each can wash an amount a month that grows with its size, and shopkeepers who owe you let you run a little more through their tills. A padlocked front washes nothing.">Fronts</Hover></dt><dd>{l.outfit.fronts} businesses that can wash about {money(l.outfit.washes ?? 0)} a month through their books</dd>
            </dl>
            {l.outfit.income && l.outfit.income.length > 1 && <Spark values={l.outfit.income} />}
          </div>
          <p className="small muted">Dirty money pays the men and the envelopes. Clean money buys businesses, pays the lawyers, and survives an audit. Whatever the fronts cannot wash goes down the ranks at Christmas.</p>
        </>
      )}

      {l.houses && <HousesSection h={l.houses} />}

      <SpendSection />

      <div className="tab-label"><span>YOUR LINES</span></div>
      {l.lines.length === 0 && <p className="muted">Nothing has come in yet. Ask the man above you for something to run, and bring a hat to say thank you with.</p>}
      {l.lines.map((x, i) => <div key={i} className="ledger-row dated"><span className="yr">{x.date}</span><span>{x.line}</span><span className={`amt${x.amount < 0 ? ' neg' : ''}`}>{money(x.amount)}</span></div>)}

      {l.mine.length > 0 && <><div className="tab-label"><span>WHAT YOU RUN</span></div><div className="venues">{l.mine.map((v) => <VenueRow key={v.id} v={v} showHood />)}</div></>}
      {l.crew.length > 0 && <><div className="tab-label"><span>YOUR CREW'S PLACES</span>{l.crewTight && <span><TightWord t={l.crewTight} /></span>}</div><div className="venues">{l.crew.map((v) => <VenueRow key={v.id} v={v} showHood />)}</div></>}
      {l.family.length > 0 && <><div className="tab-label"><span>THE FAMILY'S PLACES</span><span>{l.family.length}</span></div><div className="venues">{l.family.map((v) => <VenueRow key={v.id} v={v} showHood />)}</div></>}
    </div>
  );
}
