// The builder's page: the street as it stands, whoever lives in it, what he owes, and everything that he has ever put up.
import { useState } from 'react';
import type { FIRM } from '../../../sim/v2/lives/build/build';
import { Linked, money, typo } from '../../components';
import { PersonCard, PersonRow } from '../../people';
import { Acts, count, Gauge, Nothing, Notice, Section, W } from '../bits';
import { Line, Month, Trade, type TradeTab } from '../trade/Trade';
import { YardFront } from '../trade/windows';
import { frame, type PageOf } from './Living';

type V = PageOf<typeof FIRM.page>;
type Site = NonNullable<V['site']>;
const HEARD = ['They haven’t heard anything', 'They’ve heard that somebody’s about', 'They know that it’s you', 'They know what you want, and why'];
export function BuildPage({ v }: { v: V }) {
  const [on, setOn] = useState<number>(), s = v.site, up = s?.stage === 'building', r = v.refs, name = (id: number) => (r[id] ? `${r[id].first} ${r[id].last}` : 'Somebody'), stands = v.stands.filter((x) => !x.gone).length;
  const pick = (go: (t: TradeTab) => void) => (i: number) => { setOn(on === i ? undefined : i); go('today'); };
  return (
    <Trade {...frame(v, v.net, stands ? `${count(stands, 'building')} standing` : 'Nothing standing yet', { k: <W k="bdowes">You owe</W>, v: money(v.owes), word: v.owes ? `${money(v.interest)} a month for it` : `They’d go up to ${money(v.can)}`, tone: v.owes > v.can ? 'blood' : undefined })}
      tip="You buy six houses, one kitchen at a time. Then you knock them down, and somebody asks you what you’d like to leave out."
      window={(go) => <YardFront on={on} pick={pick(go)} y={{ year: v.year, street: s?.street, kind: s?.kind, building: s && up ? { done: s.months / Math.max(1, s.need), storeys: s.storeys, stopped: s.stopped, line: `Month ${Math.min(s.months + 1, s.need)} of ${s.need}.${s.stopped ? ' Nobody’s working.' : ''}` } : undefined, plots: (s?.plots ?? []).map((p) => ({ i: p.i, no: p.no, who: name(p.id), sold: !!p.sold, heard: p.heard, sore: p.sore, round: p.round, tip: p.sold ? `Sold to you for ${money(p.sold.price)}.` : `${HEARD[p.heard]}.` })) }} />}
      tabs={{
        today: s ? <Street v={v} s={s} on={on} setOn={setOn} /> : <Section title="The street"><Nothing>{`There isn’t a map on the wall.${v.tip ? ` There’s a drawing in the drawer. The new line is meant to go through ${v.tip.hood}, in ${v.tip.y}.` : ''}`}</Nothing><Acts list={v.siteActs} refs={r} art="street" wide /></Section>,
        people: s && !up && <Section title={s.street} aside={`${s.plots.filter((x) => x.sold).length} of 6 are yours`}>{s.plots.map((p) => r[p.id] && <PersonRow key={p.i} p={r[p.id]} note={`number ${p.no}`} line={p.sold ? undefined : `${HEARD[p.heard]}.`} tone={p.sold ? undefined : p.sore ? 'blood' : undefined} end={p.sold ? 'Sold to you' : p.sore ? 'You’ve annoyed them' : money(p.worth)} />)}</Section>,
        money: <><Section title="A month of it"><Month label="What’s left" left={v.net} rows={[{ k: 'Rents', n: v.rents }, { k: 'The bank', n: -v.interest }, v.net - v.rents + v.interest > 1 && { k: 'Small jobs', n: v.net - v.rents + v.interest }]} /></Section>
          <Section title="The bank" aside={v.owes ? `You owe ${money(v.owes)}` : undefined}><Line>{`They’d go up to ${money(v.can)}.`}</Line><Acts list={v.bankActs} refs={r} art="table" wide /></Section></>,
        kept: v.stands.length > 0 && <Section title="What you’ve put up">{v.stands.map((x) => <article key={x.k} className={`lv-stand${x.gone ? ' gone' : ''}`}><Block n={x.storeys} dark={!!x.gone} low={x.state < 60} /><div>
          <h3>{typo(x.name)}</h3><p className="ln">{typo(`${x.kind}. ${x.street}, ${x.hood}, ${x.year}`)}</p>
          {x.gone ? <p className="lv-bad">{typo(`${x.gone.t}, ${x.gone.y}.`)}</p> : <><p>{money(x.rent)} a month{x.round > 0 && <>, and <W k="bdround">it goes round somebody</W></>}.</p><Gauge label={<W k="bdstate">What state it’s in</W>} n={x.state} tone={x.state < 45 ? 'blood' : undefined} />{x.saved.length > 0 && <p><W k="bdsaved">What you left out</W>: {x.saved.map((q) => q.toLowerCase()).join(', ')}.</p>}<Acts list={x.acts} refs={r} art="street" wide /></>}
        </div></article>)}</Section>,
      }} />
  );
}

/** What it looks like from across the road. */
function Block({ n, dark, low }: { n: number; dark?: boolean; low?: boolean }) {
  const h = 12 + n * 9; return <svg className="lv-block" viewBox="0 0 74 190" aria-hidden><g transform={`translate(4 ${186 - h})${low ? ' rotate(1.6 33 90)' : ''}`}><rect width="66" height={h} /><rect className="top" x="-2" y="-3" width="70" height="5" />{Array.from({ length: n }, (_, i) => Array.from({ length: 5 }, (_x, k) => <rect key={`${i}.${k}`} className={!dark && (i * 7 + k * 3) % 5 < 3 ? 'lit' : 'win'} x={6 + k * 12} y={8 + i * 9} width="7" height="5.5" />))}<rect className="door" x="27" y={h - 9} width="12" height="9" /></g><path d="M0 186h74" /></svg>;
}
function Street({ v, s, on, setOn }: { v: V; s: Site; on?: number; setOn: (i?: number) => void }) {
  const r = v.refs, up = s.stage === 'building', p = !up && on !== undefined ? s.plots[on] : undefined, have = s.plots.filter((x) => x.sold).length;
  return <>
    {s.stopped && <Notice>Nobody’s working. They’re waiting for the nets.</Notice>}
    <Section title={`${s.street}, ${s.hood}`} aside={up ? `Month ${Math.min(s.months + 1, s.need)} of ${s.need}` : `${have} of 6`}>
      {!up && <div className="lv-doors">{s.plots.map((x, i) => <button key={i} type="button" className={x.sold ? 'sold' : ''} aria-pressed={on === i} onClick={() => setOn(on === i ? undefined : i)}>{x.no}</button>)}</div>}
      {s.ask && <PersonCard p={r[s.foreman.id]} top="The foreman" line={<W k="bdcorner">{s.ask.label}</W>} quirk={s.ask.says} open deeds={<Acts list={s.ask.acts} refs={r} art="street" wide />} />}
      {p && <PersonCard key={p.i} p={r[p.id]} top={`Number ${p.no}`} line={p.sold ? `Sold to you for ${money(p.sold.price)}` : <><W k="bdworth">Worth about</W> {money(p.worth)}</>} open deeds={p.acts.length ? <Acts list={p.acts} refs={r} art="table" wide /> : undefined}
        rows={p.sold ? [] : [{ k: <W k="bdheard">They’ve heard</W>, v: HEARD[p.heard] }, ...(p.talks.length ? [{ k: <W k="bdtalks">Talks to</W>, v: `number ${p.talks.join(', and number ')}` }] : []), ...(p.sore ? [{ k: 'Annoyed', v: 'It’ll cost more now', tone: 'blood' as const }] : [])]}>
        {!p.sold && <p className="quirk">{p.why ? <Linked text={p.why} /> : `You don’t know why ${r[p.id]?.first ?? 'they'} won’t sell.`}</p>}
      </PersonCard>}
      {up && s.corners.length > 0 && <ul className="lv-corners">{s.corners.map((x) => <li key={x.label} className={x.how}><b>{typo(x.label)}</b> {typo(x.t)}.</li>)}</ul>}
      <Acts list={v.siteActs} refs={r} art="street" wide />
    </Section>
  </>;
}
