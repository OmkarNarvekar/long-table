// What is on each of the shop's tabs.
import { useState, type ReactNode } from 'react';
import { Hover, Linked, money, PersonLink } from '../../components';
import { PersonCard, PersonRow } from '../../people';
import { Acts, cap, count, Gauge, KV, Log, Nothing, Section, Sub, W } from '../bits';
import { Halves, Line, Month, Tally, Years } from '../trade/Trade';
import { Ears, Heard, Prices } from './Market';
import type { S, V } from './Shop';

const low = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

// ---------------------------------------------------------------- today

export function Today({ v, s }: { v: V; s: S }) {
  const e = v.on ? v.envelope : undefined;
  return <>
    <Acts list={v.all} refs={v.refs} art="table" wide />
    {s.order && <Section title={<W k="hsorder">Left to somebody</W>}>
      {v.refs[s.order.who] && <PersonRow p={v.refs[s.order.who]} line={`${s.order.label}. ${s.order.word}.`} end={s.order.till > 0 ? <>{money(s.order.till)} <W k="hstill">put by</W></> : undefined} />}
      {s.order.done.length > 0 && <Log rows={s.order.done.map((x) => ({ d: x.d, t: `${x.t}.` }))} />}
    </Section>}
    <Section title="The counter"><Acts list={[...s.acts.mind, ...s.acts.day]} refs={v.refs} art="door" wide /></Section>
    {e && <Section title={<W k="shopenvelope">The envelope</W>} aside={e.outfit}>
      <Halves>
        <PersonCard p={e.who === undefined ? undefined : v.refs[e.who]} name={e.who === undefined ? 'Comes on Fridays' : undefined} top="Comes on Fridays" line={e.word} open deeds={<Acts list={e.acts} refs={v.refs} art="envelope" />}
          rows={[...(e.paid ? [{ k: 'You’ve given them', v: money(e.paid) }] : []), ...(e.stands === 'refusing' ? [{ k: <W k="longyear">Months unpaid</W>, v: `${Math.min(e.months, 13)} of 13` }] : []), ...(e.guard ? [{ k: 'A policeman', v: 'Walks home past your door' }] : [])]}>
          {!e.over && <Gauge label={<W k="shoppress">How much they mind</W>} n={e.press} tone={e.press > 55 ? 'blood' : undefined} word={e.press > 70 ? 'Something will happen' : e.press > 40 ? 'They talk about you' : 'Not much'} />}
        </PersonCard>
        {!e.over && e.allies.length > 0 && <div><Sub><W k="otherspay">Who else pays</W></Sub><Picked list={e.allies.map((a) => ({ id: a.id, line: a.line, note: a.with ? 'would stand with you' : undefined, acts: a.with ? [] : a.acts }))} v={v} /></div>}
      </Halves>
    </Section>}
    {s.rival && <Section title="Across the road"><Line>{`${s.rival.name}. ${s.rival.word}.`}</Line><Acts list={s.rivalActs} refs={v.refs} art="street" wide /></Section>}
  </>;
}
type Deed = S['acts']['day'];
/** People in rows, and what there is to do about whichever is picked underneath his own row. */
function Picked({ list, v }: { list: { id: number; line?: ReactNode; note?: ReactNode; end?: string; bad?: boolean; bar?: number; acts: Deed }[]; v: V }) {
  const [on, set] = useState<number>();
  return <>{list.map((x) => v.refs[x.id] && <div key={x.id}>
    <PersonRow p={v.refs[x.id]} line={x.line} note={x.note} end={x.end} tone={x.bad ? 'blood' : undefined} on={on === x.id} onPick={x.acts.length ? () => set(on === x.id ? undefined : x.id) : undefined}>{x.bar !== undefined && <span className="tr-bar"><i style={{ width: `${Math.max(4, x.bar)}%` }} /></span>}</PersonRow>
    {on === x.id && <div className="tr-do"><Acts list={x.acts} refs={v.refs} art="door" /></div>}
  </div>)}</>;
}

// ---------------------------------------------------------------- people

export function People({ v, s }: { v: V; s: S }) {
  const short = s.need - s.hands.length;
  return <>
    <Halves>
      <Section title={<W k="hsjobs">Who does what</W>} aside={short > 0 ? `${count(short, 'pair', 'pairs')} of hands short` : undefined}>
        {s.keeper && v.refs[s.keeper.id] && <PersonRow p={v.refs[s.keeper.id]} line="Runs it for you" />}
        {s.mine && <Line>You run it yourself.</Line>}
        <Picked v={v} list={s.hands.map((h) => ({ id: h.id, line: h.kin ? <><W k="hskin">{h.kin === 'family' ? 'Family' : `Your ${h.kin.replace(/'/g, '’')}`}</W>. {h.craft}. {h.glad}.</> : `${h.craft}. ${h.glad}.`, note: h.job && <Hover tip={h.job.tip}>{h.job.label.toLowerCase()}</Hover>, end: h.job?.word, bar: h.job?.n, bad: h.low, acts: h.acts }))} />
        {s.empty.length > 0 && <Line><>Nobody does {s.empty.map((d, i) => <span key={d.label}>{i ? (i === s.empty.length - 1 ? ' or ' : ', ') : ''}<Hover tip={d.tip}>{low(d.label)}</Hover></span>)}.</></Line>}
        <Acts list={s.acts.people} refs={v.refs} art="door" />
      </Section>
      <Section title={<W k="regulars">Regulars</W>}>
        {s.regulars.map((r) => v.refs[r.id] && <PersonRow key={r.id} p={v.refs[r.id]} line={`${r.likes}. ${r.glad}.`} tone={r.low ? 'blood' : undefined} end={r.low ? 'Going' : undefined} />)}
        {s.regulars.length === 0 && <Nothing>Nobody yet.</Nothing>}
      </Section>
    </Halves>
    {v.on && <Sunday v={v} />}
  </>;
}
function Sunday({ v }: { v: V }) {
  return <Section title={<W k="sundaytable">Sunday</W>} aside={v.table.sat ? 'You’ve had this month’s' : 'One chair'}>
    <div className="v2-gauges">{v.sides.map((s) => <Gauge key={s.key} label={<W k={s.key === 'city' ? 'sidecity' : s.key === 'trade' ? 'sidetrade' : 'sidestreet'}>{s.label}</W>} n={s.n} word={s.word} tone={s.n < 20 ? 'blood' : undefined} />)}</div>
    {!v.table.sat && <div className="tr-cards">{v.table.asked.map((a) => <PersonCard key={a.id} p={v.refs[a.id]} top={a.side} line={a.who} rows={[{ k: 'If they come', v: a.offers }, { k: 'And then', v: a.heard }]} />)}</div>}
    <Acts list={v.table.acts} refs={v.refs} art="table" wide />
    {v.table.past.length > 0 && <Line><>You’ve had {v.table.past.map((x, i) => v.refs[x.id] && <span key={i}>{i ? ', ' : ''}<PersonLink p={v.refs[x.id]} /></span>)}.</></Line>}
  </Section>;
}

// ---------------------------------------------------------------- money

export function Money({ v, s }: { v: V; s?: S }) {
  return <>
    {s && <Halves><Books s={s} /><Section title={<W k="whycome">Why people come</W>}><Tally rows={s.why.map((f) => ({ k: f.t, n: f.n }))} /></Section></Halves>}
    {s && <Stores v={v} s={s} />}
    {v.market.rows.length > 0 && <Prices v={v} />}
    {v.market.news.length + v.market.ears.length > 0 && <Halves><Heard v={v} /><Ears v={v} /></Halves>}
    <Section title={<W k="shopbank">The bank</W>} aside={v.bank.owed ? `You owe ${money(v.bank.owed)}` : undefined}>
      <Gauge label={<W k="credit">What they think of you</W>} n={v.bank.credit} word={v.bank.word} />
      <Line>{v.bank.owed ? `It’s ${money(v.bank.pays)} a month, at ${v.bank.rate}%.` : v.owner ? 'They’re very civil, and they don’t offer you a chair.' : `They’d lend you up to ${money(v.bank.limit)}, at ${v.bank.rate}%.`}</Line>
      <Acts list={[...v.bank.acts, ...v.open]} refs={v.refs} art="papers" wide />
    </Section>
  </>;
}
function Books({ s }: { s: S }) {
  const b = s.books;
  return <Section title={<W k="shopbooks">Last month</W>}>
    {b ? <Month left={b.net} rows={[{ k: 'Sold', n: b.sales }, { k: <W k="goodscost">What it was made of</W>, n: -b.goods }, { k: 'Wages', n: -b.wages }, { k: s.owned ? 'Rates' : 'Rent', n: -b.rent }, !!b.other && { k: <W k="hsother">Everything else</W>, n: -b.other }, !!b.tax && { k: 'Tax', n: -b.tax }]} /> : <Nothing>You haven’t finished a month yet.</Nothing>}
    {b && b.why.length > 0 && <Line>{`${b.why.map((x) => cap(x).replace(/\.$/, '')).join('. ')}.`}</Line>}
  </Section>;
}
function Stores({ v, s }: { v: V; s: S }) {
  const x = s.stores, p = x.from && v.refs[x.from.id];
  return <Section title={<W k="hsstore">The store room</W>}>
    <Halves>
      <div>{p ? <PersonRow p={p} note={x.from!.label.toLowerCase()} line={x.from!.line} /> : <Nothing>Whoever turns up.</Nothing>}</div>
      <KV rows={[{ k: `${x.good} today`, v: x.now }, { k: 'Your suppliers’', v: v.supply }, x.room > 0 && { k: 'Put by', v: x.left > 0 ? `${count(x.left, 'month', 'months')}, of ${x.room}` : `Nothing, with room for ${count(x.room, 'month', 'months')}` }, x.fixed && { k: <W k="hsfixed">Agreed</W>, v: `${x.fixed.pct}% of the usual, until ${x.fixed.until}` }]} />
    </Halves>
    <Acts list={s.acts.stores} refs={v.refs} art="papers" wide />
  </Section>;
}

// ---------------------------------------------------------------- kept

export function Kept({ v, s }: { v: V; s?: S }) {
  const k = s?.known, t = s?.trying;
  return <>
    {s && <><Halves>
      <Section title={<W k="hsgrow">What it’s grown into</W>}>
        <ol className="hs-steps">{s.steps.map((x, i) => <li key={x.label} className={x.done ? 'done' : s.steps[i - 1]?.done !== false ? 'next' : ''}><Hover tip={<><h5>{x.label}</h5><div>{x.desc}</div><div>You could then: {low(x.act)}.</div></>}>{x.label}</Hover></li>)}</ol>
      </Section>
      <Section title={<W k="hsknown">Known for</W>}>
        {k ? <><Line>{`${k.mark}. ${k.line}`}</Line><Gauge label="How far the word has got" n={k.fame} word={k.word} />
          {v.refs[k.by] && <PersonRow p={v.refs[k.by]} line={k.part ? 'It’s theirs, and so is a tenth of the shop.' : k.paper ? 'It’s theirs, and it’s written down, in the safe.' : <>It’s theirs. <W k="hspaper">It isn’t written down</W>.</>} />}</>
          : t ? <>{v.refs[t.by] && <PersonRow p={v.refs[t.by]} line={`In before four, trying to get it right: ${low(t.mark)}.`} />}<Gauge label="How nearly right it is" n={t.done} word={t.done > 75 ? 'You didn’t say anything for a while' : t.done > 40 ? 'It’s nearly something' : 'Nobody would pay for it yet'} /></>
            : <Nothing>Nothing yet. People come because it’s near.</Nothing>}
      </Section>
    </Halves>
    <Acts list={s.acts.grow} refs={v.refs} art="door" wide />
    {s.wall.length > 0 && <Section title={<W k="hswall">On the wall</W>}><ul className="hs-wall">{s.wall.map((x, i) => <li key={i} className={x.best ? 'best' : ''}><b>{x.y}</b><span>{cap(x.t)}</span></li>)}</ul></Section>}
    <Section title="The place" aside={`Since ${s.since}`}><KV rows={[{ k: 'What it is', v: <><Hover tip={s.wayLine}>{s.way}</Hover>. {s.size}{s.owned ? ', and you own the walls' : ''}.</> }, { k: 'Prices', v: s.price }, { k: 'Goods', v: s.goods }, { k: 'Wages', v: s.wage }, s.ups.length > 0 && { k: 'You’ve added', v: s.ups.map(low).join(', ') }, { k: 'It would sell for', v: money(s.worth) }]} /></Section></>}
    {!v.owner && <Section title={<W k="yourhands">Your hands</W>} aside={`Since ${v.since}`}>
      <Line>{v.clean ? 'There’s nothing here that you’d mind somebody reading out.' : 'Some of this is only known to one other person.'}</Line>
      {v.hands.length > 0 && <Years rows={v.hands.map((h) => ({ y: h.y, bad: h.crossed, t: <><Linked text={h.t} />{h.by !== undefined && v.refs[h.by] ? <> <W k="knowsit">Somebody knows</W>: <PersonLink p={v.refs[h.by]} />.</> : h.out ? ' It came out.' : null}</> }))} />}
      <Acts list={v.handsActs} refs={v.refs} art="street" wide />
    </Section>}
  </>;
}
