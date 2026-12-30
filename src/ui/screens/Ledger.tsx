// The Ledger: his own money, a page for each month; who owes whom; and, in an edition that has it, going straight. What an edition adds
// is in `PARTS`, and this page never asks which edition it is.
import { useState, type ComponentType } from 'react';
import type { CornerView } from '../../sim/corner/view';
import type { LedgerView, MoneyLine, MoneyMonth, VenueView } from '../../sim/viewtypes';
import { Fold, Hover, Loading, money, PlaceLink, T, typo, useNav } from '../components';
import { useQuery } from '../hooks';
import { sim } from '../client';
import { Gauge, KV, Nothing, PageHead, Section, Seg, Strip, Sub, Tabs, useTab } from '../kit';
import { Name } from '../people';
import { DebtRow, TroubleRow } from './Debts';
import { Spark } from './Family';
import { TightWord } from './OrgChart';
import { Orders, RacketSheet } from './PlaceBooks';
import { SpendSection } from './Spend';
import './ledger.css';

export interface LedgerParts {
  /** The page that faces the true one: what he could show to somebody official. */
  Openly?: ComponentType;
  /** Money lent, borrowed and minded. */
  Owed?: ComponentType;
  /** The name of the third tab, when there is one. */
  useStraight?: () => string | undefined; Straight?: ComponentType;
}
export const PARTS: LedgerParts = {};
const noStraight = () => undefined;
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
type Tab = 'month' | 'owed' | 'straight';

export function LedgerScreen() {
  const l = useQuery<LedgerView>({ q: 'ledger' }), straight = (PARTS.useStraight ?? noStraight)(), [tab, setTab] = useTab<Tab>('ledger', 'month');
  if (!l) return <Loading what="Opening the books" />;
  const m = l.months[0];
  const line = !m ? 'It’s a new book, and the spine hasn’t been cracked.' : `${money(m.got)} came in ${m.now ? 'this month' : `in ${m.label}`}, and ${money(m.spent)} went out.`;
  return (
    <div className="ledger">
      <PageHead art="envelope" line={line} tabs={<Tabs<Tab> label="The Ledger" on={tab} set={setTab} list={[{ key: 'month', label: 'This month' }, { key: 'owed', label: 'Who owes whom' }, ...(straight ? [{ key: 'straight' as const, label: straight }] : [])]} />} />
      {tab === 'month' && <Month l={l} />}
      {tab === 'owed' && <Debts l={l} />}
      {tab === 'straight' && PARTS.Straight && <PARTS.Straight />}
    </div>
  );
}

// ---------------------------------------------------------------- this month

function Month({ l }: { l: LedgerView }) {
  return (
    <>
      <Books months={l.months} />
      <Tribute l={l} />
      <House l={l} />
      <Places l={l} />
      <SpendSection />
    </>
  );
}
/** Two books, open side by side. The left one is for the tax man. */
function Books({ months }: { months: MoneyMonth[] }) {
  const [at, setAt] = useState(0), n = Math.min(at, Math.max(0, months.length - 1)), m = months[n], left = m ? m.got - m.spent : 0;
  return (
    <div className={`lg-book${PARTS.Openly ? ' two' : ''}`}>
      {PARTS.Openly && <PARTS.Openly />}
      <section className="lb-page true" aria-label="The true book">
        <header><h2>{PARTS.Openly ? 'The other one' : 'Your money'}</h2><span className="lb-turn">
          <button type="button" className="btn" aria-label="The month before" disabled={n >= months.length - 1} onClick={() => setAt(n + 1)}>‹</button>
          <b aria-live="polite">{m?.label ?? 'So far'}</b>
          <button type="button" className="btn" aria-label="The month after" disabled={n === 0} onClick={() => setAt(n - 1)}>›</button>
        </span></header>
        {m ? <>
          <Side head="In" rows={m.in} sum={m.got} none="Nothing came in." />
          <Side head="Out" rows={m.out} sum={m.spent} none="Nothing went out." />
          <p className={`lb-left${left < 0 ? ' short' : ''}`}><span>{left < 0 ? 'Short' : 'Left over'}</span><b>{money(left)}</b></p>
        </> : <p className="lb-none">{typo('Nobody has paid you for anything yet, and you haven\'t bought anything. It can\'t last.')}</p>}
      </section>
    </div>
  );
}
function Side({ head, rows, sum, none }: { head: string; rows: MoneyLine[]; sum: number; none: string }) {
  return (
    <>
      <h3>{head}</h3>
      {rows.length ? <ul>{rows.map((x) => <li key={x.line}><Hover className="plain-tip" tip={x.when.join('; ')}>{typo(x.line)}</Hover><i /><span>{money(x.amount)}</span></li>)}</ul> : <p className="lb-none">{none}</p>}
      {rows.length > 1 && <p className="lb-sum"><span>{money(sum)}</span></p>}
    </>
  );
}

/** What goes up to the one above him, and what he keeps back. */
function Tribute({ l }: { l: LedgerView }) {
  const v = useQuery<CornerView>({ q: 'corner' }), nav = useNav(), [busy, setBusy] = useState(false);
  if (!v || (!v.money.old && !v.money.stash)) return null;
  const m = v.money, her = m.old?.sex === 'f', g = m.gives.find((x) => x.k === m.give)!;
  const act = async (key: string, title?: string) => { if (busy) return; setBusy(true); try { const r = await sim.command<string>({ c: 'corner', key }); nav.refresh(); if (r && title) nav.letter({ title, text: r, art: 'envelope', stamp: 'THE LEDGER' }); } finally { setBusy(false); } };
  return (
    <>
      {m.old && <Section id="ledger.env" title="The envelope" aside={m.was && m.was.due ? `${money(m.was.gave)} of ${money(m.was.due)} last month` : undefined} tip="You owe a share, and nobody above you can see what you made. What you keep back goes in a tin that nobody knows about. The longer it’s light, the more somebody wonders.">
        <div className="columns">
          <div>
            <p className="lg-line">It goes up to <Name p={m.old} /> every month{l.outfit ? <>, <T k="kickup">{l.outfit.kickup}%</T> of what your places take</> : ''}.</p>
            <Seg label="The envelope" on={m.give} set={(k) => void act(`give.${k}`)} busy={busy} list={m.gives.map((x) => ({ k: x.k, l: x.label, tip: x.hint }))} />
            <p className="lg-hint">{typo(g.hint)}</p>
          </div>
          <div className="lg-two">
            <Gauge label={`What ${her ? 'she' : 'he'} suspects`} n={m.sus.n} mark={45} tone={m.sus.n >= 45 ? 'blood' : undefined} word={m.sus.word} tip="It grows when the envelope is light, when you have money that nobody has been told of, and when you’re seen with the wrong people. It fades when it’s full. Past the mark, something may be said." />
            <Gauge label={`What ${her ? 'she' : 'he'} thinks of you`} n={m.credit.n} word={m.credit.word} tip="It grows with every full envelope, and faster with a fat one. You’re lent people more easily, and forgiven more." />
            {m.expect > 0 && <p className="lg-hint"><Hover tip="You gave more than you were asked for. That gets to be a habit, and less than this looks light now.">{her ? 'She' : 'He'} expects about {money(m.expect)}</Hover>.</p>}
          </div>
        </div>
      </Section>}
      {m.stash > 0 && <Section id="ledger.tin" title="The tin" aside={money(m.stash)} tip="Money that nobody has been told about. It’s spent first on anything that you’d rather wasn’t noticed.">
        <div className="lg-tin"><Tin /><p className="lg-line">Bring it out and you can spend it on anything. People will see that you have it.</p><button type="button" className="btn" disabled={busy || !!v.locked} onClick={() => void act('stash', 'Out of the tin')}>Put it in your pocket</button></div>
      </Section>}
    </>
  );
}
const Tin = () => <svg viewBox="0 0 60 44" width="75" height="55" aria-hidden="true"><path d="M4 14h52v26q0 2-2 2H6q-2 0-2-2z" fill="var(--paper-3)" stroke="var(--ink-2)" strokeWidth="1.5" /><path d="M10 14 14 3h12l3 11zM30 14 33 5l13 2 2 7z" fill="var(--card)" stroke="var(--ink-2)" strokeWidth="1.5" /><path d="M14 27h32M14 33h20" stroke="var(--ink-3)" strokeWidth="1.5" /></svg>;

function House({ l }: { l: LedgerView }) {
  const o = l.outfit; if (!o || o.cash === undefined) return null;
  return (
    <Section title="The family’s money" aside={o.name}>
      <div className="lg-house">
        <Strip items={[
          { k: 'Dirty', v: money(o.cash), tip: 'Cash with no paper behind it. It pays the men and the envelopes. A reserve is kept back for that, and half of the rest can go through the fronts each month. Whatever they can’t wash goes down the ranks at Christmas.' },
          { k: 'Clean', v: money(o.clean ?? 0), tip: 'Money that has been through the books of an honest business. About 88 cents on the dollar gets through. It buys businesses, pays the lawyers and stands up to an audit, and above a floor the rest is paid out once a year.' },
          { k: 'Washed', v: `${money(o.washes ?? 0)} a month`, tip: 'What your fronts can put through their books. Each one manages more as it grows, and shopkeepers who owe you let you run a little through their tills. A padlocked front washes nothing.', word: o.fronts === 1 ? 'through one front' : `through ${o.fronts} fronts` },
          { k: <T k="kickup">Sent up by the crews</T>, v: `${o.kickup}%` },
        ]} />
        {o.income && o.income.length > 1 && <Spark values={o.income} />}
      </div>
    </Section>
  );
}

// ---------------------------------------------------------------- where it comes from

function Places({ l }: { l: LedgerView }) {
  const [open, setOpen] = useState<number>(), hs = l.houses, row = new Map(hs?.rows.map((r) => [r.id, r]));
  if (!l.mine.length && !l.crew.length && !l.family.length) return null;
  const sum = (xs: VenueView[]) => xs.reduce((n, v) => n + (v.earned ?? 0), 0);
  const Rows = ({ xs }: { xs: VenueView[] }) => <ul className="lg-places">{[...xs].sort((a, b) => (b.earned ?? 0) - (a.earned ?? 0)).map((v) => {
    const h = row.get(v.id), by = v.pit ?? v.manager, books = !!v.run?.racket;
    return (
      <li key={v.id}>
        <span className="n">{books ? <button type="button" className="plink" onClick={() => setOpen(v.id)}>{typo(cap(v.name))}</button> : <PlaceLink hood={v.hood} venue={{ id: v.id, name: v.name, hood: v.hood, hoodName: v.hoodName, kind: v.kind, street: v.street }}>{cap(v.name)}</PlaceLink>}{h?.on && <span className="tag"><T k="inhand">In hand</T></span>}{v.closed && <span className="tag blood">Shut</span>}</span>
        <span className="w">{v.racketLabel ? <Hover tip={v.racketTold}>{cap(v.racketLabel)}</Hover> : cap(v.kindLabel)}, {v.hoodName}{by ? <>. <Name p={by} quiet /></> : ''}</span>
        {!!h?.want.length && <span className="need">{typo(cap(h.want.join(', ')))}.</span>}
        <b>{money(v.earned ?? 0)}</b>
      </li>
    );
  })}</ul>;
  return (
    <Fold id="ledger.places" title="Where it comes from" aside={`${money(sum([...l.mine, ...l.crew, ...l.family]))} last month`} shut={l.mine.length + l.crew.length + l.family.length > 12}>
      {l.mine.length > 0 && <><Sub aside={hs && <><T k="inhand">In hand</T>: {hs.hands.used} of {hs.hands.max}</>}>Yours</Sub><Rows xs={l.mine} /></>}
      {l.crew.length > 0 && <><Sub aside={l.crewTight && <>They’re <TightWord t={l.crewTight} /></>}>Your crew’s</Sub><Rows xs={l.crew} /></>}
      {l.family.length > 0 && <><Sub aside={`${l.family.length}`}>The family’s</Sub><Rows xs={l.family} /></>}
      {hs && hs.theirs > 0 && <Orders h={hs} />}
      {open !== undefined && <RacketSheet id={open} onClose={() => setOpen(undefined)} />}
    </Fold>
  );
}

// ---------------------------------------------------------------- who owes whom

function Debts({ l }: { l: LedgerView }) {
  const toMe = l.owedTo.filter((d) => d.mine), toKin = l.owedTo.filter((d) => !d.mine), iOwe = l.owes.filter((d) => d.mine), kinOwe = l.owes.filter((d) => !d.mine);
  return (
    <>
      {PARTS.Owed && <PARTS.Owed />}
      <div className="columns">
        <Section title="Favours owed to you" aside={toMe.length ? `${toMe.length}` : undefined} tip={<T k="favour">What a favour is worth</T>}>
          {toMe.length ? toMe.map((d) => <DebtRow key={d.id} d={d} />) : <Nothing>None. It always starts with somebody else’s bad week.</Nothing>}
          {toKin.length > 0 && <Fold id="ledger.kin" title="Owed to your family" aside={`${toKin.length}`} shut>{toKin.map((d) => <DebtRow key={d.id} d={d} />)}</Fold>}
        </Section>
        <Section title="Favours you owe" aside={iOwe.length ? `${iOwe.length}` : undefined}>
          {iOwe.length ? iOwe.map((d) => <DebtRow key={d.id} d={d} />) : <Nothing>None.</Nothing>}
          {kinOwe.length > 0 && <Fold id="ledger.kinowe" title="Owed by your family" aside={`${kinOwe.length}`} shut>{kinOwe.map((d) => <DebtRow key={d.id} d={d} />)}</Fold>}
        </Section>
      </div>
      <Section id="ledger.word" title="Word of trouble" tip="What has gone wrong for people you hear about. Put it right for one of them and they owe you. Leave it, and somebody else might.">
        {l.word.length ? <div className="lg-word">{l.word.map((t) => <TroubleRow key={t.id} t={t} />)}</div> : <Nothing>Nobody you know of is in trouble this week.</Nothing>}
      </Section>
    </>
  );
}
