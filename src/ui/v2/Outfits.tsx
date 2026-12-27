// Everybody else: the Long Table seen from the door, the ones along the wall, and the ones outside on the pavement.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { PersonRef } from '../../sim/viewtypes';
import type { blurbView, outfitsView, outfitView, OutfitCard } from '../../sim/v2/views';
import type { tablesView } from '../../sim/v2/tables';
import { Hover, Linked, Loading, PersonLink, Portrait, Sheet, typo } from '../components';
import { Acts, cap, Card, count, Gauge, Log, Pull, Tabs, usePage, useTab, W } from './bits';
import { Next } from './Street';

interface Cycle { label: string; line: string; phase: string; dead: number; months: number; hot: { id: number; name: string; n: number }[] }
const COLOUR = (hue: number) => `var(--oc${hue})`;
const behind = (o: OutfitCard) => (o.patron ? `Behind ${o.patron.name}` : o.tier === 1 ? '' : 'Behind nobody');

export function V2Outfits() {
  const [tab, setTab] = useTab<'all' | 'tables'>('outfits', 'all'), v = usePage<ReturnType<typeof outfitsView>>('outfits'), cy = usePage<Cycle>('cycle'), t = usePage<ReturnType<typeof tablesView>>('tables');
  const [on, setOn] = useState<number>();
  if (!v || !t) return <Loading what="Counting the chairs" />;
  const of = (n: number) => v.rows.filter((o) => o.tier === n), pick = setOn, calls = t.calls.length;
  return (
    <div className="v2-outfits">
      <h1>Who's who</h1>
      {cy && <div className={`v2-temper ${cy.phase}`}><b><W k="temperature">{cy.label}</W></b><span>{typo(cy.line)}{cy.dead > 3 ? ` ${cy.dead} dead in ${count(Math.max(1, cy.months), 'month')}.` : ''}</span>{cy.hot.length > 0 && <span className="small">Worst in {cy.hot.slice(0, 4).map((h) => h.name).join(', ')}.</span>}</div>}
      <Tabs label="Outfits" on={tab} set={setTab} list={[{ key: 'all', label: 'Every outfit' }, { key: 'tables', label: 'Tables', n: calls }]} />
      {tab === 'tables' ? <Tables v={t} /> : <>
        <p className="small ink2"><W k="colours">The colours</W> show who is with whom. Each big outfit has its own, and everybody who answers to it wears the same. Dark red is yours. Grey means nobody big stands behind them. The map uses the same ones.</p>
        <div className="v2-room">
          <div className="v2-table"><span className="tag"><W k="tier">At the long table</W></span>{of(1).map((o) => <Chair key={o.id} o={o} on={on === o.id} pick={pick} />)}<div className="wood" aria-hidden="true" /></div>
          <div className="v2-wall"><span className="tag"><W k="tier">Standing along the wall</W></span>{of(2).map((o) => <Chair key={o.id} o={o} small on={on === o.id} pick={pick} />)}{!of(2).length && <p>Nobody, this year.</p>}</div>
        </div>
        {[3, 4].map((n) => <section key={n} className="v2-pave"><div className="tab-label"><span><W k="tier">{n === 3 ? 'OUT ON THE PAVEMENT' : 'ON THE CORNERS'}</W></span><span>{of(n).length}</span></div>
          <div className="v2-chips">{of(n).map((o) => <button key={o.id} className={`${o.mine ? 'mine ' : ''}${on === o.id ? 'on' : ''}`} aria-haspopup="dialog" onClick={() => pick(o.id)}><i style={{ background: COLOUR(o.hue) }} /><b>{cap(o.name)}</b><small>{o.hood}{o.men !== undefined ? `, ${o.men}` : ''}</small><small>{behind(o)}</small></button>)}</div></section>)}
        {v.next && <Next n={v.next} />}
        {on !== undefined && <OutfitSheet id={on} go={setOn} onClose={() => setOn(undefined)} />}
      </>}
    </div>
  );
}
function Chair({ o, on, pick, small }: { o: OutfitCard; on: boolean; pick: (id: number) => void; small?: boolean }) {
  return <button className={`v2-chair${on ? ' on' : ''}${o.mine ? ' mine' : ''}`} aria-haspopup="dialog" onClick={() => pick(o.id)}>{o.boss ? <Portrait p={o.boss} size={small ? 48 : 68} /> : <span className="chair" aria-hidden="true" />}<b>{cap(o.name)}</b><small>{o.men !== undefined ? count(o.men!, 'person', 'people') : 'nobody knows how many'}</small>{small && <small>{behind(o)}</small>}<i style={{ background: COLOUR(o.hue) }} /></button>;
}
type Det = NonNullable<ReturnType<typeof outfitView>>;
/** An outfit's name anywhere on the map: point at it for the short version, press it for the whole of it. */
export function OutfitName({ id, hood, children }: { id: number; hood?: number; children: ReactNode }) {
  const [on, setOn] = useState<number>();
  return <><Hover className="term" tip={<Blurb id={id} hood={hood} />}><span role="button" tabIndex={0} onClick={() => setOn(id)} onKeyDown={(e) => { if (e.key === 'Enter') setOn(id); }}>{children}</span></Hover>{on !== undefined && <OutfitSheet id={on} go={setOn} onClose={() => setOn(undefined)} />}</>;
}
function Blurb({ id, hood }: { id: number; hood?: number }) {
  const o = usePage<NonNullable<ReturnType<typeof blurbView>>>('blurb', { id, hood }), h = o?.here;
  if (!o) return <div className="small muted">{o === null ? 'There is no such outfit any more.' : 'Asking about them.'}</div>;
  return (
    <div className="v2-blurb"><h5><i style={{ background: COLOUR(o.hue) }} />{cap(o.name)}</h5>
      <div>{cap(o.size)}, {o.kind.toLowerCase()}. {o.boss ? <>Run by <b>{o.boss.name}</b>.</> : 'You don\'t know who runs it.'}</div>
      <div>{o.men !== undefined ? `${count(o.men, 'person', 'people')}. ` : ''}{o.tier === 1 ? '' : `${behind(o)}. `}{cap(o.presenceWord)}.</div>
      {h && <div className="v2-blurb-here"><b>In {h.name}.</b> {h.home ? 'This is home. ' : ''}{h.n ? `${h.n} of the ${h.of} places that anybody holds here, ${h.places.join(', ')}${h.n > h.places.length ? ' among them' : ''}. ` : 'No place of its own here. '}{h.men !== undefined ? (h.men ? `${h.men === 1 ? 'One of them lives' : `${h.men} of them live`} here${h.lead ? `, and ${h.lead} looks after it` : ''}.` : 'None of them lives here.') : ''}</div>}
    </div>
  );
}
/** One outfit, over the page. A name in it opens that outfit in the same place. */
export function OutfitSheet({ id, go, onClose }: { id: number; go: (id: number) => void; onClose: () => void }) {
  const o = usePage<Det>('outfit', id), box = useRef<HTMLDivElement>(null);
  useEffect(() => { box.current?.scrollTo(0, 0); box.current?.focus({ preventScroll: true }); }, [id]);
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); onClose(); } }; window.addEventListener('keydown', k, true); return () => window.removeEventListener('keydown', k, true); }, [onClose]);
  return (
    <Sheet><div className="veil" role="dialog" aria-modal="true" aria-labelledby="outfit-title" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="letter v2-sheet" ref={box} tabIndex={-1}>
        <button className="btn v2-close" onClick={onClose}>Close</button>
        {o ? <Detail key={o.id} o={o} go={go} /> : o === null ? <><h2 id="outfit-title">Gone</h2><p>There is no such outfit any more.</p></> : <Loading what="Asking about them" />}
      </div>
    </div></Sheet>
  );
}
function Detail({ o, go }: { o: Det; go: (id: number) => void }) {
  const jump = (id: number, name: string) => <button className="linkish" onClick={() => go(id)}>{cap(name)}</button>;
  return (
    <>
      <header className="v2-sheet-top" style={{ borderColor: COLOUR(o.hue) }}>{o.boss && <Portrait p={o.boss} size={84} />}<div>
        <div className="t"><W k="tier">{cap(o.size)}</W>, <Hover tip={typo(o.kindLine)}>{o.kind.toLowerCase()}</Hover>, since {o.since}</div>
        <h2 id="outfit-title">{cap(o.name)}{o.alias ? ` ("${o.alias}")` : ''}</h2>
        <p>{o.boss ? <>Run by <PersonLink p={o.boss} />. </> : 'You don\'t know who runs it. '}{o.men !== undefined ? `${count(o.men, 'person', 'people')} and ${count(o.places, 'place')}, out of ${o.hood}.` : `They are out of ${o.hood}. You don't know how many.`}</p>
        <p className="muted">{typo(o.line)}</p>
      </div></header>
      <div className="v2-gauges"><Gauge label={<W k="cred">Who knows the name</W>} n={o.presence} word={cap(o.presenceWord)} />{o.seen && <Gauge label={<W k="cred">Do they keep their word</W>} n={o.word} word={cap(o.wordWord)} />}{o.seen && o.tier < 4 && <div className="v2-gauge"><span className="k"><W k="lean">Who has the say</W></span><Pull n={o.lean} left="Street" right="Office" /><span className="small muted">{o.leanWord}</span></div>}</div>
      <div className="v2-sheet-cols">
        <div>
          {(o.between || o.known.length > 0) && <section><h3>Between you</h3>{o.between && <p>{typo(o.between)}</p>}{o.known.map((k) => <Who key={k.p.id} p={k.p} line={k.line} />)}</section>}
          <section><h3><W k="patron">Who they are with</W></h3>
            {o.patron ? <p>They answer to {jump(o.patron.id, o.patron.name)}{o.patron.who ? `, through ${o.patron.who}` : ''}.{o.deal && <> <Hover className="term" tip={typo(o.deal.hint)}>{o.deal.label}</Hover>.</>}</p> : <p>They answer to nobody.</p>}
            {o.gangs.length > 0 && <><p>Behind them:</p><ul className="v2-plain">{o.gangs.map((g) => <li key={g.id}>{jump(g.id, g.name)}{g.who ? <span className="muted">, through {g.who}</span> : null}</li>)}</ul></>}</section>
          {o.wars.length > 0 && <section><h3>Wars</h3><ul className="v2-plain">{o.wars.map((x) => <li key={x.id} className={x.on ? 'blood' : ''}>{cap(x.vs)}, {x.on ? `since ${x.year}` : x.year}. <span className="muted">They lost {x.lost} and killed {x.took}.</span></li>)}</ul></section>}
          <section><h3>How they are</h3><dl className="v2-ways">
            <div><dt><Hover className="term" tip="Every kind of outfit fights in its own way, and each has something it is bad at.">In a war</Hover></dt><dd>{typo(o.war.style)} <span className="muted">Weak side: {o.war.weak.charAt(0).toLowerCase() + typo(o.war.weak).slice(1)}</span></dd></div>
            <div><dt>Families</dt><dd>{typo(o.codeLine)}</dd></div>
            {o.tier <= 2 && <div><dt><W k="policy">Gangs that pay two</W></dt><dd><Hover className="term" tip={typo(o.policyRule.hint)}>{o.policyRule.label}</Hover></dd></div>}
            <div><dt>When a boss dies</dt><dd>{o.passes.how}. {typo(o.passes.line)}</dd></div>
            {o.streak && <div><dt>Lately</dt><dd>{o.streak}.</dd></div>}
          </dl></section>
          {o.news.length > 0 && <section><h3>What people say</h3><ul className="v2-plain">{o.news.map((n) => <li key={n.id}><span className="muted">{n.date}.</span> <Linked text={n.t} /></li>)}</ul></section>}
        </div>
        <div>
          {o.chairs.length > 0 && <section><h3>The people</h3>{o.chairs.map((k) => <Who key={k.p.id} p={k.p} line={`${k.label}${k.note ? `, ${k.note}` : ''}`} />)}</section>}
          {o.holds.length > 0 && <section><h3>What they hold</h3><ul className="v2-plain">{o.holds.map((h) => <li key={h.id}>{cap(h.name)} <span className="muted">{h.what.toLowerCase()}, {h.hood}</span></li>)}</ul>{o.places > o.holds.length && <p className="small muted">And {o.places - o.holds.length} more.</p>}</section>}
          {!o.seen && <section><h3>The people</h3><p className="muted">Nobody you know can say. You'll hear more when the name travels further, or if you live where they do.</p></section>}
        </div>
      </div>
      {o.acts.length > 0 && <section><h3>What to do</h3><Acts list={o.acts} art="table" /></section>}
    </>
  );
}
const Who = ({ p, line }: { p: PersonRef; line: string }) => <div className="v2-who"><Portrait p={p} size={36} /><div><PersonLink p={p} /><span className="small muted">{line}</span></div></div>;
function Tables({ v }: { v: NonNullable<ReturnType<typeof usePage<ReturnType<typeof tablesView>>>> }) {
  const r = v.refs, m = v.mine, top = Math.max(1, ...(m?.seats.map((s) => s.weight) ?? [1]));
  return (
    <>
      {v.calls.map((c) => { const max = Math.max(1, ...c.rows.map((x) => x.weight)); return <Card key={c.id} name={c.label} top={`${c.who}, ${c.where}`} line={`${c.by ? `Called by ${c.by}. ` : ''}It sits in ${count(c.days, 'day')}`} flag={c.said ? undefined : 'They want to know what you say'} acts={c.acts} refs={r} art="table" tabs="Have your say"><p className="v2-text">{typo(c.ask)}</p><div className="v2-voices">{c.rows.map((x) => <div key={x.id} className={x.n > 0 ? 'yes' : x.n < 0 ? 'no' : ''}><span>{cap(x.name)}</span><span className="op-bar"><i style={{ width: `${(x.weight / max) * 100}%` }} /></span><Hover tip={typo(String(x.why ?? 'They haven\'t said.'))}>{x.n > 8 ? 'for it' : x.n < -8 ? 'against it' : 'waiting to see'}</Hover></div>)}</div></Card>; })}
      {!v.calls.length && <div className="notice calm">Nobody has called a table. {v.others.length ? `${v.others[0].who} ${v.others.length > 1 ? 'and others are' : 'is'} busy with one of their own.` : ''}</div>}
      <Acts list={v.acts} refs={r} art="table" />
      <div className="columns"><div>{m && <><div className="tab-label"><span><W k="table">{m.label.toUpperCase()}</W></span></div><p className="small ink2">{cap(m.where)}. The longer the bar, the more it counts when they speak.</p>{m.out ? <p className="blood">You've been put outside the door.</p> : m.why && <p className="notice calm"><b>You have no chair.</b> {typo(m.why)}</p>}<div className="v2-voices two">{m.seats.map((s) => <div key={s.id} className={s.mine ? 'yes' : ''}><span>{s.mine ? <b>You</b> : cap(s.name)}</span><span className="op-bar"><i style={{ width: `${(s.weight / top) * 100}%` }} /></span></div>)}</div></>}</div>
        <div><div className="tab-label"><span>WHAT HAS BEEN SETTLED</span></div>{v.rulings.length ? <Log rows={v.rulings} /> : <p className="muted small">Nothing yet.</p>}</div></div>
    </>
  );
}
