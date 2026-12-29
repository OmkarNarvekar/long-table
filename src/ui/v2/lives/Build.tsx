// The builder's page: the street as it stands, drawn, with whoever lives in it at the window, and everything that has ever been put up.
import { useState } from 'react';
import type { FIRM } from '../../../sim/v2/lives/build/build';
import { Linked, money, PersonLink, Portrait, typo } from '../../components';
import { Acts, count, Gauge, Tabs, useTab, W } from '../bits';
import type { PageOf } from './Living';

type V = PageOf<typeof FIRM.page>;
type Site = NonNullable<V['site']>;
type Tab = 'street' | 'city' | 'bank';
const HEARD = ['They haven\'t heard anything', 'They\'ve heard that somebody\'s about', 'They know that it\'s you', 'They know what you want, and why'];
export function BuildPage({ v }: { v: V }) {
  const [tab, set] = useTab<Tab>('living', 'street');
  return <>
    <Tabs label="The firm" on={tab} set={set} list={[{ key: 'street', label: 'The street' }, { key: 'city', label: 'What you\'ve put up', n: v.stands.filter((s) => !s.gone).length }, { key: 'bank', label: 'What you owe' }]} />
    {tab === 'street' && (v.site ? <Street v={v} s={v.site} /> : <><p className="ink2">There isn't a map on the wall.{v.tip ? ` There's a drawing in the drawer. The new line is meant to go through ${v.tip.hood}, in ${v.tip.y}.` : ''}</p><Acts list={v.siteActs} refs={v.refs} art="street" /></>)}
    {tab === 'city' && (v.stands.length ? <div className="lv-city">{v.stands.map((s) => <article key={s.k} className={s.gone ? 'gone' : ''}><Block n={s.storeys} dark={!!s.gone} low={s.state < 60} /><div><h3>{typo(s.name)}</h3><p className="small muted">{typo(s.kind)}. {typo(s.street)}, {typo(s.hood)}, {s.year}</p>{s.gone ? <p className="lv-bad">{s.gone.t}, {s.gone.y}.</p> : <><p>{money(s.rent)} a month{s.round > 0 ? <>, and <W k="bdround">it goes round somebody</W></> : ''}</p><Gauge label={<W k="bdstate">What state it's in</W>} n={s.state} tone={s.state < 45 ? 'blood' : undefined} />{s.saved.length > 0 && <p className="small"><W k="bdsaved">What you left out</W>: {s.saved.map((x) => x.toLowerCase()).join(', ')}.</p>}<Acts list={s.acts} refs={v.refs} art="street" /></>}</div></article>)}</div> : <p className="muted">Nothing yet. There's a hut.</p>)}
    {tab === 'bank' && <><dl className="v2-need"><div><dt><W k="bdowes">You owe the bank</W></dt><dd>{money(v.owes)}</dd></div><div><dt>They'd go up to</dt><dd>{money(v.can)}</dd></div><div><dt>That costs you</dt><dd>{money(v.interest)} a month</dd></div><div><dt>Rents</dt><dd>{money(v.rents)} a month</dd></div><div className="total"><dt>What's left of a month</dt><dd>{v.net < 0 ? '-' : ''}{money(Math.abs(v.net))}</dd></div></dl><Acts list={v.bankActs} refs={v.refs} art="table" /></>}
  </>;
}

/** What it looks like from across the road. */
function Block({ n, dark, low }: { n: number; dark?: boolean; low?: boolean }) {
  const h = 12 + n * 9; return <svg className="lv-block" viewBox="0 0 74 190" aria-hidden><g transform={`translate(4 ${186 - h})${low ? ' rotate(1.6 33 90)' : ''}`}><rect width="66" height={h} /><rect className="top" x="-2" y="-3" width="70" height="5" />{Array.from({ length: n }, (_, i) => Array.from({ length: 5 }, (_x, k) => <rect key={`${i}.${k}`} className={!dark && (i * 7 + k * 3) % 5 < 3 ? 'lit' : 'win'} x={6 + k * 12} y={8 + i * 9} width="7" height="5.5" />))}<rect className="door" x="27" y={h - 9} width="12" height="9" /></g><path d="M0 186h74" /></svg>;
}
const HOUSE = [0, 9, -6, 5, -3, 7];
function Street({ v, s }: { v: V; s: Site }) {
  const [on, setOn] = useState<number>(), p = on !== undefined ? s.plots[on] : undefined, r = v.refs, up = s.stage === 'building', done = up ? s.months / Math.max(1, s.need) : 0, have = s.plots.filter((x) => x.sold).length;
  return <>
    <div className="tab-label"><span>{typo(s.street.toUpperCase())}, {typo(s.hood.toUpperCase())}</span><span>{up ? `Month ${Math.min(s.months + 1, s.need)} of ${s.need}` : `${have} of 6`}</span></div>
    <div className="lv-street"><svg viewBox="0 0 372 152" role="group" aria-label={up ? `${s.kind} going up in ${s.street}` : `Six houses in ${s.street}`}>
      {up && <g className="rise">{(() => { const top = Math.max(1, Math.round(Math.min(s.storeys, 13) * done)), unit = 118 / Math.min(s.storeys, 13); return <>{Array.from({ length: top }, (_, i) => <g key={i}><rect className="floor" x="8" y={138 - (i + 1) * unit} width="356" height={unit} />{i < top - 1 && Array.from({ length: 16 }, (_x, k) => <rect key={k} className="win" x={16 + k * 22} y={138 - (i + 1) * unit + unit * 0.25} width="12" height={unit * 0.5} />)}</g>)}{Array.from({ length: 13 }, (_, k) => <path key={k} className="pole" d={`M${8 + k * 29.6} 138V${Math.max(4, 138 - (top + 1) * unit)}`} />)}<path className="pole" d={`M4 ${138 - top * unit}h364`} /></>; })()}</g>}
      {s.plots.map((x, i) => { const left = 6 + i * 60.5, h = 78 + HOUSE[(x.no + i) % 6], gone = !!x.sold; if (up && !x.round) return null; return (
        <g key={i} className={`house${gone ? ' sold' : ''}${on === i ? ' on' : ''}${x.sore ? ' sore' : ''}`} transform={`translate(${left} ${138 - h})`} onClick={() => !up && setOn(on === i ? undefined : i)}>
          <path className="roof" d={`M-2 14L28.5 ${i % 2 ? -6 : -2}L59 14Z`} /><rect className="wall" y="14" width="57" height={h - 14} /><rect className={gone ? 'win' : 'lit'} x="7" y="24" width="13" height="16" /><rect className={gone ? 'win' : x.heard > 1 ? 'lit' : 'win'} x="37" y="24" width="13" height="16" /><rect className="door" x="34" y={h - 27} width="15" height="27" /><rect className={gone ? 'win' : 'lit'} x="7" y={h - 30} width="17" height="17" />
          <text x="41.5" y={h - 31}>{x.no}</text>{gone && <path className="cross" d={`M2 ${h - 3}L55 17M2 17L55 ${h - 3}`} />}{!gone && x.heard > 0 && <g className="talk">{Array.from({ length: x.heard }, (_, k) => <circle key={k} cx={22 + k * 7} cy="7" r="2.4" />)}</g>}
        </g>); })}
      <path className="ground" d="M0 138.500h372" /></svg></div>
    {!up && <div className="lv-doors">{s.plots.map((x, i) => <button key={i} className={`${on === i ? 'on' : ''}${x.sold ? ' sold' : ''}`} aria-pressed={on === i} onClick={() => setOn(on === i ? undefined : i)}>{r[x.id] && <Portrait p={r[x.id]} size={40} />}<span>{x.no}</span></button>)}</div>}
    {up && <ul className="lv-corners">{s.corners.map((x) => <li key={x.label} className={x.how}><b>{typo(x.label)}</b> {typo(x.t)}.</li>)}</ul>}
    {s.stopped && <p className="notice">Nobody's working. They're waiting for the nets.</p>}
    {s.ask && <article className="desk v2-card calling"><header>{r[s.foreman.id] && <Portrait p={r[s.foreman.id]} size={52} />}<div><div className="t">The foreman</div><div className="n">{r[s.foreman.id] && <PersonLink p={r[s.foreman.id]} />}</div><div className="small muted"><W k="bdcorner">{s.ask.label}</W></div></div></header><p className="quirk">{typo(s.ask.says)}</p><Acts list={s.ask.acts} refs={r} art="street" /></article>}
    {p ? <article className="desk v2-card lv-plot"><header>{r[p.id] && <Portrait p={r[p.id]} size={62} />}<div><div className="t">Number {p.no}</div><div className="n">{r[p.id] && <PersonLink p={r[p.id]} />}</div><div className="small muted">{p.sold ? `Sold to you for ${money(p.sold.price)}` : <><W k="bdworth">Worth about</W> {money(p.worth)}</>}</div></div></header>
      {!p.sold && <>{p.why ? <p className="quirk"><Linked text={p.why} /></p> : <p className="muted">You don't know why {r[p.id]?.first ?? 'they'} won't sell.</p>}<dl><div><dt><W k="bdheard">What they've heard</W></dt><dd>{HEARD[p.heard]}</dd></div>{p.talks.length > 0 && <div><dt><W k="bdtalks">Talks to</W></dt><dd>number {p.talks.join(', and number ')}</dd></div>}{p.sore && <div className="blood"><dt>You've annoyed them</dt><dd>It'll cost more now</dd></div>}</dl><Acts list={p.acts} refs={r} art="table" /></>}</article>
      : !up && <p className="muted">Press a house. {have < 4 ? `You need ${count(4 - have, 'more of them', 'more of them')} before you can begin.` : 'You could begin now.'}</p>}
    <Acts list={v.siteActs} refs={r} art="street" />
  </>;
}
