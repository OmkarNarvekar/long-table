// One shop at a time: its books, its people, what it buys in, what it has grown into, and whatever is behind it.
import { useState, type ReactNode } from 'react';
import type { honestView } from '../../../sim/v2/honest/view';
import type { Page } from '../../../sim/v2/named';
import { Hover, money, PersonLink, Portrait, typo } from '../../components';
import { Acts, cap, count, Gauge, Log, Tabs, useTab, W, type Row } from '../bits';
import { Back } from './Back';
import { Other } from '../fiddle/Other';

export type HonestPage = Exclude<NonNullable<ReturnType<typeof honestView>>, { none: true }>;
export type V = Page<HonestPage>;
type S = V['shops'][number];
type Part = 'books' | 'people' | 'stores' | 'grow' | 'back' | 'other';

export const Face = ({ v, id, t, low, children }: { v: V; id: number; t: ReactNode; low?: boolean; children?: ReactNode }) => (v.refs[id] ? <div><Portrait p={v.refs[id]} size={42} /><div><PersonLink p={v.refs[id]} /><div className={`small ${low ? 'blood' : 'muted'}`}>{t}</div>{children}</div></div> : null);
const line = (k: Row['k'], n: number, out = false): Row => ({ k, v: money(out ? -n : n) });
const Label = ({ children }: { children: ReactNode }) => <div className="small muted">{children}</div>;

export function Shops({ v }: { v: V }) {
  const [at, setAt] = useTab<string>('shop-which', ''), [part, setPart] = useTab<Part>('shop-part', 'books'), s = v.shops.find((x) => String(x.id) === at) ?? v.shops[0];
  if (!s) return <p className="notice">You haven't got a shop at the moment. When you've saved a little, somebody will find you a stall.</p>;
  const parts: { key: Part; label: ReactNode; n?: number }[] = [{ key: 'books', label: 'Books' }, { key: 'people', label: 'People', n: s.need > s.hands.length ? s.need - s.hands.length : undefined }, { key: 'stores', label: 'Stores' }, { key: 'grow', label: 'Its name' }, ...(s.back ? [{ key: 'back' as Part, label: 'Back' }] : []), ...(s.other ? [{ key: 'other' as Part, label: 'The other way' }] : [])], on = parts.some((p) => p.key === part) ? part : 'books';
  return (
    <section className="v2-shop">
      {v.shops.length > 1 && <div className="shop-pick" role="tablist" aria-label="Which shop">{v.shops.map((x) => <button key={x.id} role="tab" aria-selected={x === s} onClick={() => setAt(String(x.id))}><b>{x.name}</b><span className={x.next < 0 ? 'blood' : ''}>{x.shut ? 'Shut' : `${money(x.next)} a month`}</span></button>)}</div>}
      <Acts list={v.all} refs={v.refs} art="table" />
      <div className="tab-label"><span>{s.trade.replace(/^An? /, '').toUpperCase()}, {s.hood.toUpperCase()}</span><span>since {s.since}</span></div>
      <p className="ink2"><Hover tip={<><h5>{typo(s.way)}</h5><div>{typo(s.wayLine)}</div></>}>{typo(s.way)}</Hover>. {s.size}{s.owned ? ', and you own the walls' : ''}. {s.shut > 0 && <b>Shut for {count(s.shut, 'more week', 'more weeks')}.</b>}</p>
      {s.ending && <p className="notice"><W k="hsending">{typo(s.ending)}</W>.</p>}
      <div className="v2-gauges">
        <Gauge label={<W k="households">Who buys here</W>} n={(s.custom / Math.max(1, s.seats)) * 100} word={`${s.custom} households, of ${s.seats} who could. ${s.heading}.`} />
        <Gauge label={<W k="shopname">What they say about it</W>} n={s.fame} word={s.fameWord} />
      </div>
      {s.order && <div className="hs-order"><p>{v.refs[s.order.who] && <PersonLink p={v.refs[s.order.who]} />} runs it for you. <W k="hsorder">{s.order.label}</W>. <span className="small muted">{s.order.word}.{s.order.till > 0 ? <> {money(s.order.till)} <W k="hstill">put by</W>.</> : null}</span></p>
        {s.order.done.length > 0 && <Log rows={s.order.done.map((x) => ({ d: x.d, t: `${x.t}.` }))} />}</div>}
      <Acts list={s.acts.mind} refs={v.refs} art="door" />
      <Tabs label={s.name} on={on} set={setPart} list={parts} />
      {on === 'books' && <Books v={v} s={s} />}
      {on === 'people' && <People v={v} s={s} />}
      {on === 'stores' && <Stores v={v} s={s} />}
      {on === 'grow' && <Grow v={v} s={s} />}
      {on === 'back' && s.back && <Back b={s.back} refs={v.refs} />}
      {on === 'other' && s.other && <Other v={s.other} refs={v.refs} />}
    </section>
  );
}

function Books({ v, s }: { v: V; s: S }) {
  const b = s.books;
  return <>
    <div className="columns"><div>
      <Label><W k="shopbooks">Last month's books</W></Label>
      {b ? <dl className="v2-need">{[line('Sold', b.sales), line(<W k="goodscost">What it was made of</W>, b.goods, true), line('Wages', b.wages, true), line(s.owned ? 'Rates' : 'Rent', b.rent, true), ...(b.other ? [line(<W k="hsother">Everything else</W>, b.other, true)] : []), ...(b.tax ? [line('Tax', b.tax, true)] : [])].map((r, i) => <div key={i}><dt>{r.k}</dt><dd>{r.v}</dd></div>)}<div><dt><b>Yours</b></dt><dd><b>{money(b.net)}</b></dd></div></dl> : <p className="muted">You haven't finished a month yet.</p>}
      {b && b.why.length > 0 && <p className="small ink2">{b.why.map((x) => cap(typo(x) as string).replace(/\.$/, '')).join('. ')}.</p>}
      <p className="small"><W k="settled">If nothing changes</W>, it'll come to about {money(s.next)} a month.</p>
    </div><div>
      <Label><W k="whycome">Why people come, and why they don't</W></Label>
      <dl className="v2-need">{s.why.map((f) => <div key={f.t}><dt>{typo(f.t)}</dt><dd>{f.n > 0 ? `+${f.n}` : f.n}</dd></div>)}</dl>
      {s.rival && <><p className="small"><b>{s.rival.name}</b> is across the road. {s.rival.word}.</p><Acts list={s.rivalActs} refs={v.refs} art="street" /></>}
    </div></div>
    <p className="small ink2">Prices: {s.price.toLowerCase()}. Goods: {s.goods.toLowerCase()}.{s.ups.length ? ` You've added ${s.ups.map((u) => u.charAt(0).toLowerCase() + u.slice(1)).join(', ')}.` : ''} It would sell for about {money(s.worth)}.</p>
    <Acts list={s.acts.day} refs={v.refs} art="door" />
  </>;
}

function People({ v, s }: { v: V; s: S }) {
  const [on, setOn] = useState<number>();
  return <>
    <Label><W k="hsjobs">Who does which job</W>{s.hands.length < s.need ? `. You're ${count(s.need - s.hands.length, 'pair', 'pairs')} of hands short` : ''}</Label>
    <div className="v2-mates hs-jobs">
      {s.keeper && v.refs[s.keeper.id] && <Face v={v} id={s.keeper.id} t="Runs it for you" />}
      {s.mine && <p className="small ink2">You run this one yourself.</p>}
      {s.hands.map((h) => <Face key={h.id} v={v} id={h.id} low={h.low} t={<>{h.craft}. {h.glad}</>}>
        {h.job && <button className="hs-job" aria-expanded={on === h.id} onClick={() => setOn(on === h.id ? undefined : h.id)}><b>{h.job.label}</b><span className="op-bar" aria-hidden><i style={{ width: `${Math.max(4, h.job.n)}%` }} /></span><span>{h.job.word}</span></button>}
      </Face>)}
    </div>
    {s.hands.filter((h) => h.id === on).map((h) => <div key={h.id} className="hand-job"><p className="small ink2">{h.job && <Hover tip={h.job.tip}>{h.job.label}</Hover>} is what {v.refs[h.id]?.first} does now.</p><Acts list={h.acts} refs={v.refs} art="door" /></div>)}
    {s.empty.length > 0 && <p className="small">Nobody does {s.empty.map((d, i) => <span key={d.label}>{i ? (i === s.empty.length - 1 ? ' or ' : ', ') : ''}<Hover tip={d.tip}>{d.label.charAt(0).toLowerCase() + d.label.slice(1)}</Hover></span>)}.</p>}
    <p className="small ink2">Wages: {s.wage.toLowerCase()}.</p>
    <Acts list={s.acts.people} refs={v.refs} art="door" />
    <Label><W k="regulars">Who you know by name</W></Label>
    <div className="v2-mates">{s.regulars.map((r) => <Face key={r.id} v={v} id={r.id} t={`${r.likes}. ${r.glad}`} low={r.low} />)}</div>
    {s.regulars.length === 0 && <p className="muted">Nobody yet.</p>}
  </>;
}

function Stores({ v, s }: { v: V; s: S }) {
  const x = s.stores, p = x.from && v.refs[x.from.id];
  return <>
    <div className="columns"><div>
      <Label><W k="hsfrom">Who sends it</W></Label>
      {p ? <div className="v2-mates"><Face v={v} id={x.from!.id} t={typo(x.from!.label)}><div className="small ink2">{typo(x.from!.line)}</div></Face></div> : <p className="muted">Whoever turns up.</p>}
    </div><div>
      <Label><W k="hsstore">The store room</W></Label>
      <dl className="v2-need">
        <div><dt>{x.good} today</dt><dd>{x.now}</dd></div>
        {x.room > 0 && <div><dt>Put by</dt><dd>{x.left > 0 ? `${count(x.left, 'month', 'months')}, of ${x.room}` : `Nothing. There's room for ${count(x.room, 'month', 'months')}`}</dd></div>}
        {x.fixed && <div><dt><W k="hsfixed">A price that you agreed</W></dt><dd>{x.fixed.pct}% of the usual, until {x.fixed.until}</dd></div>}
      </dl>
    </div></div>
    <Acts list={s.acts.stores} refs={v.refs} art="papers" />
  </>;
}

function Grow({ v, s }: { v: V; s: S }) {
  const k = s.known, t = s.trying;
  return <>
    <div className="columns"><div>
      <Label><W k="hsgrow">What it's grown into</W></Label>
      <ol className="hs-steps">{s.steps.map((x, i) => <li key={x.label} className={x.done ? 'done' : s.steps[i - 1]?.done !== false ? 'next' : ''}><b><Hover tip={<><div>{typo(x.desc)}</div><div>You could then: {x.act.charAt(0).toLowerCase() + x.act.slice(1)}.</div></>}>{typo(x.label)}</Hover></b></li>)}</ol>
    </div><div>
      <Label><W k="hsknown">What it's known for</W></Label>
      {k ? <><p><b>{typo(k.mark)}</b>. <span className="ink2">{typo(k.line)}</span></p>
        <Gauge label="How far the word has got" n={k.fame} word={`${k.word}.`} />
        {v.refs[k.by] && <p className="small ink2">It's <PersonLink p={v.refs[k.by]} />'s. {k.part ? 'A tenth of the shop is too.' : k.paper ? 'It\'s written down, in the safe.' : <W k="hspaper">It isn't written down</W>}{k.part || k.paper ? '' : '.'}</p>}</>
        : t ? <><p>{v.refs[t.by] && <PersonLink p={v.refs[t.by]} />} is in before four, trying to get it right: {t.mark.charAt(0).toLowerCase() + t.mark.slice(1)}.</p><Gauge label="How nearly right it is" n={t.done} word={t.done > 75 ? 'You looked at it, and didn\'t say anything for a while.' : t.done > 40 ? 'It\'s nearly something.' : 'Nobody would pay for it yet.'} /></>
        : <p className="ink2">Nothing yet. People come because it's near.</p>}
    </div></div>
    <Acts list={s.acts.grow} refs={v.refs} art="door" />
    {s.wall.length > 0 && <><Label><W k="hswall">On the wall</W></Label><ul className="hs-wall">{s.wall.map((x, i) => <li key={i} className={x.best ? 'best' : ''}><b>{x.y}</b><span>{cap(x.t)}</span></li>)}</ul></>}
  </>;
}

export function Bank({ v }: { v: V }) {
  return <div className="columns"><div>
    <div className="tab-label"><span><W k="shopbank">THE BANK</W></span><span>{v.bank.owed ? `you owe ${money(v.bank.owed)}` : ''}</span></div>
    <div className="v2-gauges"><Gauge label={<W k="credit">What they think of you</W>} n={v.bank.credit} word={v.bank.word} /></div>
    <p className="small ink2">{v.bank.owed ? `It's ${money(v.bank.pays)} a month, at ${v.bank.rate}%.` : v.owner ? 'They\'re very civil, and they don\'t offer you a chair.' : `They'd lend you up to ${money(v.bank.limit)}, at ${v.bank.rate}%.`}</p>
    <Acts list={[...v.bank.acts, ...v.open]} refs={v.refs} art="papers" />
  </div><div>
    {v.log.length > 0 && <><div className="tab-label"><span>LATELY</span></div><Log rows={v.log} /></>}
  </div></div>;
}
