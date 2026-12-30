// The page about what he has: the two figures at the top, his things, the house cut open, the shops, and what people say.
import { useState, type ReactNode } from 'react';
import type { Page } from '../../../sim/v2/named';
import { QUALS } from '../../../sim/v2/own/data/quals';
import type { OwnView } from '../../../sim/v2/own/view';
import { Hover, Loading, money, PersonLink, Portrait, typo } from '../../components';
import { Acts, cap, Tabs, usePage, useTab, W } from '../bits';
import { Glyph } from './Glyph';
import { Owed } from '../owed/Owed';
import './own.css';

type V = Page<OwnView>;
type Thing = V['sorts'][number]['things'][number];
type Tab = 'things' | 'house' | 'shops' | 'owed' | 'talk';
const Qual = ({ q }: { q: keyof typeof QUALS }) => <Hover tip={<><h5>{QUALS[q].label}</h5><div>{QUALS[q].tip}</div></>}>{QUALS[q].label}</Hover>;
const Quals = ({ list }: { list: (keyof typeof QUALS)[] }) => (list.length ? <span className="own-quals">{list.map((q) => <span key={q}><Qual q={q} /></span>)}</span> : null);
const Shows = ({ n }: { n: number }) => (n > 0 ? <span className="own-n" aria-label={`Adds ${n} to what you show`}>+{n}</span> : null);
/** One of the two figures. The mark is what people would expect, or where they'd start to ask. */
const Bar = ({ label, n, mark, low, word }: { label: ReactNode; n: number; mark: number; low?: boolean; word: ReactNode }) => <><div className="own-k">{label}</div><div className={`own-line${low ? ' low' : ''}`} role="img" aria-label={`${Math.round(n)} of 100. The mark is at ${Math.round(mark)}.`}><i style={{ width: `${Math.max(1, Math.min(100, n))}%` }} /><b style={{ left: `${Math.min(99, mark)}%` }} /></div><p className="small muted">{word}</p></>;
const Label = ({ children }: { children: ReactNode }) => <div className="small muted">{children}</div>;

function Tag({ x, sort, v }: { x: Thing; sort: Thing['sort']; v: V }) {
  const [open, setOpen] = useState(false);
  return (
    <article className={`own-tag${x.on ? ' on' : ''}${open ? ' open' : ''}`}>
      <button aria-expanded={open} onClick={() => setOpen(!open)}><Glyph sort={sort} k={x.k} /><span><b>{typo(x.n)}</b><small>{x.pawn ? 'At the pawnbroker\'s' : x.on ? (sort === 'room' ? 'Out where people see it' : sort === 'car' ? 'Outside the door' : 'You\'ve got it on') : 'Put away'}</small></span><Shows n={x.show} /></button>
      {(x.hot || x.seen) && <p className="small blood own-flag">{x.hot && <><W k="ownhot">It was somebody else's</W>. </>}{x.seen && <><W k="ownseen">{x.seen}</W>.</>}</p>}
      {open && <div className="own-in">
        <p className="ink2">{typo(x.line)}</p><Quals list={x.quals} />
        {x.pawn && <p className="small"><W k="ownpawn">On the ticket</W>: {money(x.pawn.owed)}, by {x.pawn.due}.</p>}
        {x.owners.length > 1 && <p className="small"><W k="ownhad">Who has had it</W>: {x.owners.map((o) => o.n).join(', then ')}.</p>}
        {x.past.length > 0 && <><Label><W k="ownpast">What has happened to it</W></Label><ol className="own-past">{x.past.map((p, i) => <li key={i}><b>{p.y}</b><span>{typo(cap(p.t))}</span></li>)}</ol></>}
        <p className="small"><W k="ownworth">It would fetch</W> about {money(x.worth)}.</p>
        <Acts list={x.acts} refs={v.refs} art="door" />
      </div>}
    </article>
  );
}

function Things({ v, shop }: { v: V; shop: () => void }) {
  const have = v.sorts.filter((s) => s.things.length), none = v.sorts.filter((s) => !s.things.length);
  return <>
    {have.map((s) => <section key={s.key}><div className="tab-label"><span><Hover tip={s.tip}>{s.label.toUpperCase()}</Hover></span></div><div className="own-tags">{s.things.map((x) => <Tag key={x.id} x={x} sort={s.key} v={v} />)}</div></section>)}
    {!have.length && <p className="muted">You've got what you stand up in.</p>}
    {none.length > 0 && <p className="small ink2 own-none">Nothing yet under {none.map((s, i) => <span key={s.key}>{i ? (i === none.length - 1 ? ' or ' : ', ') : ''}<Hover tip={s.tip}>{s.label.toLowerCase()}</Hover></span>)}. <button className="link" onClick={shop}>Go round the shops</button></p>}
    {v.lost.length > 0 && <><div className="tab-label"><span>WHAT YOU USED TO HAVE</span></div><ol className="own-past">{v.lost.map((x, i) => <li key={i}><b>{x.y}</b><span>{typo(cap(x.t))}</span></li>)}</ol></>}
  </>;
}

const FLOORS: string[][] = [['up'], ['front', 'back', 'small'], ['gate', 'yard'], ['cellar']];
function House({ v }: { v: V }) {
  const h = v.home, [at, setAt] = useTab<string>('own-room', 'front'), s = h.spots.find((x) => x.key === at) ?? h.spots[0];
  const seat = (id: number) => v.refs[id] && <Portrait key={id} p={v.refs[id]} size={34} />;
  return <>
    <figure className={`own-house at${h.at}`} aria-label={`${h.label}, cut open`}>
      <div className="roof" aria-hidden="true" />
      {FLOORS.map((f, i) => { const row = f.flatMap((k) => h.spots.filter((x) => x.key === k)); return row.length ? <div key={i} className={`floor f${i}`}>{row.map((x) => (
        <button key={x.key} aria-pressed={x === s} className={`room${x.use ? '' : ' empty'}`} onClick={() => setAt(x.key)}><small>{x.label}</small><b>{x.use ? typo(x.use.label) : 'Nothing in it'}</b>
          {x.key === 'back' && <span className="who">{[v.me, ...v.kin.map((k) => k.id)].map(seat)}</span>}{x.who !== undefined && <span className="who">{seat(x.who)}</span>}</button>))}</div> : null; })}
    </figure>
    <p className="ink2">{h.label}. {typo(h.line)}</p>
    <div className="own-spot"><p><Hover tip={s.tip}>{s.label}</Hover>{s.use ? <>: {typo(s.use.label.charAt(0).toLowerCase() + s.use.label.slice(1))}. <span className="ink2">{typo(s.use.line)}</span></> : ' is empty.'}</p>{s.use && <p className="small">{typo(s.use.does)}</p>}<Acts key={s.key} list={s.acts} refs={v.refs} art="door" /></div>
    <Label><W k="ownrooms">What the rooms are for</W></Label>
    {h.extras.map((e) => <p key={e.label} className="small">{e.label}. <span className="ink2">{typo(e.does)}</span></p>)}
    <Acts list={h.acts} refs={v.refs} art="door" />
    <div className="tab-label"><span>THE TABLE</span></div>
    <p><W k="ownboard">What the family lives on</W>: {h.board.label.charAt(0).toLowerCase() + h.board.label.slice(1)}{h.board.cost ? `, at ${money(h.board.cost)} a month` : ''}. <span className="ink2">{typo(h.board.line)}</span></p>
    <p className="small"><W k="owntable">Dinner</W> once a month. {h.coming.length ? 'These would come if you asked.' : 'Nobody would come at the moment.'}</p>
    {h.coming.length > 0 && <div className="own-coming">{h.coming.slice(0, 12).map((id) => v.refs[id] && <Hover key={id} tip={v.refs[id].name}><Portrait p={v.refs[id]} size={38} /></Hover>)}</div>}
    <Acts list={h.table} refs={v.refs} art="table" />
  </>;
}

function Dealers({ v }: { v: V }) {
  const [at, setAt] = useTab<string>('own-shop', v.shops[0]?.key ?? ''), d = v.shops.find((x) => x.key === at) ?? v.shops[0];
  if (!d) return <p className="muted">The shops have their shutters down. Come back next month.</p>;
  const p = v.refs[d.who];
  return <>
    <div className="shop-pick" role="tablist" aria-label="Which shop">{v.shops.map((x) => <button key={x.key} role="tab" aria-selected={x === d} onClick={() => setAt(x.key)}><b>{x.label}</b><span className={x.owes ? 'blood' : ''}>{x.owes ? `You owe ${money(x.owes.n)}` : x.stock.length ? `${x.stock.length} to look at` : 'Sold out'}</span></button>)}</div>
    <div className="own-dealer">{p && <Portrait p={p} size={64} />}<div><div>{p && <PersonLink p={p} />}, {typo(d.place)}</div><p className="ink2">{typo(d.line)}</p><p className="small"><Hover tip={d.tip}>{d.label}</Hover> <W k="owndealer">{d.word}</W>.</p></div></div>
    {d.owes && <p className="notice"><W k="owntick">On account</W>: {money(d.owes.n)} for the {typo(d.owes.what)}, by {d.owes.due}.</p>}
    <Acts list={d.settle} refs={v.refs} art="envelope" />
    <div className="own-stock">{d.stock.map((x) => (
      <article key={x.id} className={x.best ? 'best' : ''}><header><Glyph sort={x.sort} k={x.k} size={56} /><div><b>{typo(x.n)}</b><Shows n={x.show} /><div className="own-price">{money(x.price)}</div></div></header>
        {x.best && <p className="small own-kept">Kept back for you</p>}
        <p className="ink2">{typo(x.line)}</p>{x.log && <p className="small">{typo(x.log)}</p>}<Quals list={x.quals} />
        <Acts list={x.acts} refs={v.refs} art="envelope" /></article>))}</div>
    {!d.stock.length && <p className="muted">There's nothing left this month.</p>}
  </>;
}

const Talk = ({ v }: { v: V }) => <>
  <Label><W k="owntalk">What they say</W></Label>
  {!v.talk.length && <p className="muted">Nobody has said anything yet.</p>}
  {v.talk.map((t, i) => v.refs[t.id] && <div key={i} className={`own-say${t.good ? '' : ' bad'}`}><Portrait p={v.refs[t.id]} size={46} /><div><p>{typo(t.t)}</p><div className="small muted"><PersonLink p={v.refs[t.id]} />, {t.d}</div></div></div>)}
</>;

export function V2Own() {
  const v = usePage<OwnView>('own') as V | null | undefined, [tab, setTab] = useTab<Tab>('own', 'things');
  if (!v) return <Loading what="Looking for the key" />;
  const s = v.show, y = v.say, up = s.over && v.refs[s.over.who];
  return (
    <div className="v2-own">
      <header className="corner-head"><div><h1>What you own</h1><p className="ink2">{typo(v.corner.t)}</p></div></header>
      <div className="v2-gauges own-two">
        <div className="own-bar"><Bar label={<W k="ownshow">What you show</W>} n={s.n} mark={s.due} word={`${s.word}.`} />
          {up && <p className="small ink2">{s.over!.more ? <>More than <PersonLink p={up} /> does.</> : <>Less than <PersonLink p={up} /> does.</>}</p>}
          <details><summary className="small">What people see</summary><dl className="v2-need">{s.seen.map((x, i) => <div key={i}><dt>{typo(x.t)}</dt><dd>+{x.n}</dd></div>)}</dl></details></div>
        <div className="own-bar"><Bar label={<W k="ownsay">What you can't explain</W>} n={y.n} low={y.n > 35} mark={35} word={y.loud ? `${money(y.loud)}. ${y.word}.` : `${y.word}.`} />
          <p className="small ink2">{y.loud ? null : <><W k="owncan">Could be spent openly</W>: {money(y.can)}.</>}{y.name && v.refs[y.name.who] && <> {money(y.name.n)} is in <PersonLink p={v.refs[y.name.who]} />'s name.</>}</p>
          <details><summary className="small">What pays you openly</summary><dl className="v2-need">{y.pays.map((x, i) => <div key={i}><dt>{typo(x.t)}</dt><dd>{money(x.n)}</dd></div>)}</dl><p className="small ink2"><W k="ownpays">Every month</W>, most of it goes towards explaining the rest.</p></details></div>
      </div>
      {y.loud > 0 && y.acts.length > 0 && <details className={`own-tell${y.n > 35 ? ' loud' : ''}`}><summary>Say something about the money</summary><Acts list={y.acts} refs={v.refs} art="papers" /></details>}
      <Tabs label="What you have" on={tab} set={setTab} list={[{ key: 'things', label: 'Your things' }, { key: 'house', label: 'The house' }, { key: 'shops', label: 'The shops' }, { key: 'owed', label: 'Who owes what' }, { key: 'talk', label: 'What they say' }]} />
      {tab === 'things' && <Things v={v} shop={() => setTab('shops')} />}
      {tab === 'house' && <House v={v} />}
      {tab === 'shops' && <Dealers v={v} />}
      {tab === 'owed' && <Owed />}
      {tab === 'talk' && <Talk v={v} />}
      <p className="small muted own-cash">You have {money(v.wealth)}.</p>
    </div>
  );
}
