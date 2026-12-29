// The long run: the law, going straight, and what it all came to.
import { useState } from 'react';
import type { firmView } from '../../../sim/v2/firm/firm';
import type { Page } from '../../../sim/v2/named';
import { Loading, money, PersonLink, Portrait, typo } from '../../components';
import { Acts, count, Log, usePage, W } from '../bits';
import '../lives/lives.css';
import './firm.css';

type V = Page<ReturnType<typeof firmView>>;
type P<T> = { v: V; s: T };
export function V2Firm() {
  const v = usePage<ReturnType<typeof firmView>>('firm') as V | undefined, [tab, setTab] = useState<'total' | 'straight' | 'law'>(); if (!v) return <Loading what="Looking behind the wardrobe" />;
  const s = v.straight, has = s.state !== 'none', at = tab ?? (s.state === 'going' ? 'straight' : 'total');
  return <div className="v2-firm lv">
    <header className="corner-head"><div><h1>The Long Run</h1><p className="ink2">What the law says, what you’d rather be, and what it all came to.</p></div></header>
    <div className="fr-tabs" role="tablist">{([['total', 'What it came to'], ...(has ? [['straight', s.state === 'done' ? 'The firm' : 'Going straight']] : []), ['law', 'The law']] as [typeof at, string][]).map(([k, l]) => <button key={k} role="tab" aria-selected={at === k} onClick={() => setTab(k)}>{l}</button>)}</div>
    {at === 'law' ? <Laws v={v} s={null} /> : at === 'straight' && has ? <Straight v={v} s={null} /> : <Total v={v} s={null} />}
    {v.log.length > 0 && <><div className="tab-label"><span>LATELY</span></div><Log rows={v.log} /></>}
  </div>;
}
function Laws({ v }: P<null>) {
  return <>
    <p className="quirk"><W k="frlaws">Nine people decide it.</W> You’d need five.</p>
    <Acts list={v.acts} refs={v.refs} art="table" />
    {v.laws.length ? v.laws.map((l) => <article key={l.key} className="desk v2-card"><div className="t">{typo(l.label)}{l.soft ? ', or half of it' : ''}</div><p>{typo(l.does)}</p><div className="small muted">Since {l.year}{l.by && v.refs[l.by.id] ? <>. It was <PersonLink p={v.refs[l.by.id]} />’s idea</> : ''}</div></article>) : <p className="muted">Nobody has changed anything yet.</p>}
    {v.promises.length > 0 && <><h2 className="lv-h"><W k="frpromise">What you’ve promised</W></h2>{v.promises.map((p, i) => v.refs[p.id] && <p key={i} className="fr-line">{typo(p.label)}, for <PersonLink p={v.refs[p.id]} />.</p>)}</>}
  </>;
}
function Straight({ v }: P<null>) {
  const s = v.straight, r = v.refs;
  if (s.state === 'not') return <><p className="quirk"><W k="frstraight">You could stop.</W> There {s.places === 1 ? 'is one place' : `are ${s.places} places`} that you’d have to let go, and {count(s.folk, 'person', 'people')} who’d need something to do in the mornings.</p><Acts list={s.acts} refs={r} art="table" /></>;
  if (s.state === 'done') return <><div className="fr-glass"><b>{typo(s.name)}</b><span>Since {s.year}</span></div><dl className="v2-need"><div><dt>It makes</dt><dd>{money(s.makes)} a month</dd></div></dl>{s.people.map((p) => r[p.id] && <article key={p.id} className="fr-man"><Portrait p={r[p.id]} size={48} /><div><PersonLink p={r[p.id]} /><p>{typo(p.t)}</p></div></article>)}</>;
  if (s.state !== 'going') return null; const left = s.people.filter((p) => !p.job).length;
  return <>
    <div className="fr-way" aria-label={`${s.all - s.places.length} of ${s.all} places gone`}>{Array.from({ length: s.all }, (_, i) => <i key={i} className={i < s.places.length ? 'on' : ''} />)}</div>
    <p className="quirk">{s.places.length ? <><W k="frplaces">{count(s.places.length, 'place')} still to go</W></> : 'There aren’t any places left'}{left ? `, and ${count(left, 'person', 'people')} with nothing to do.` : ', and everybody has got something to do.'} {s.makes ? `The firm ${s.makes > 0 ? 'makes' : 'costs you'} ${money(Math.abs(s.makes))} a month.` : ''}</p>
    {s.people.length > 0 && <h2 className="lv-h">Who needs something to do</h2>}
    {s.people.map((p) => r[p.id] && <article key={p.id} className={`desk v2-card fr-one${p.job ? ' has' : ''}`}><header><Portrait p={r[p.id]} size={52} /><div><PersonLink p={r[p.id]} />, {p.years}<p>{typo(p.good)}</p>{p.job && <div className={p.low ? 'lv-bad' : 'small'}>{typo(p.job)}. {typo(p.how ?? '')}.</div>}</div></header><Acts list={p.acts} refs={r} art="table" /></article>)}
    {s.rest > 0 && <p className="fr-line muted">There {s.rest === 1 ? 'is one more' : `are ${s.rest} more`}. They’ll go wherever these go.</p>}
    {s.places.length > 0 && <h2 className="lv-h"><W k="frplaces">What still has to go</W></h2>}
    {s.places.map((p) => <article key={p.id} className="desk v2-card"><div className="t">{typo(p.name)}</div><div className="small muted">{p.hood}. {money(p.earned)} last month{p.by !== undefined && r[p.by] ? <>. <PersonLink p={r[p.by]} /> runs it</> : ''}</div><Acts list={p.acts} refs={r} art="street" /></article>)}
    <Acts list={s.acts} refs={r} art="table" />
  </>;
}
function Total({ v }: P<null>) {
  const t = v.total, r = v.refs, List = ({ l }: { l: { id: number; t: string }[] }) => <>{l.map((x) => r[x.id] && <article key={x.id} className="fr-man"><Portrait p={r[x.id]} size={42} /><div><PersonLink p={r[x.id]} /><p>{typo(x.t)}</p></div></article>)}</>;
  return <>
    <p className="fr-verdict">{typo(t.line)}</p>
    {t.share !== undefined && <><div className="fr-bar" role="img" aria-label={`${t.share} in every hundred was honest`}><i style={{ width: `${t.share}%` }} /></div><div className="fr-sides"><span><W k="frshare">Honest</W><b>{money(t.open)}</b></span><span>The rest<b>{money(t.other)}</b></span></div></>}
    <div className="fr-book"><section><h2>{typo('What\'s still there')}</h2>{t.stands.length ? <ul>{t.stands.map((x) => <li key={x}>{typo(x)}</li>)}</ul> : <p className="muted">Nothing yet.</p>}</section>
      <section><h2>Who isn’t</h2>{t.dead.length ? <ul>{t.dead.map((d) => r[d.id] && <li key={d.id}><PersonLink p={r[d.id]} />, {d.age}<small>{d.year}{d.own ? '. You did it yourself' : ''}</small></li>)}</ul> : <p className="muted">Nobody has died of it.</p>}{t.deadAll > t.dead.length && <p className="muted">And {t.deadAll - t.dead.length} before them.</p>}{t.lost.length > 0 && <><h3>And of your own</h3><ul>{t.lost.map((d) => r[d.id] && <li key={d.id}><PersonLink p={r[d.id]} /><small>{d.year}</small></li>)}</ul></>}</section></div>
    {t.glad.length > 0 && <><h2 className="lv-h"><W k="frglad">Glad</W></h2><List l={t.glad} /></>}
    {t.sore.length > 0 && <><h2 className="lv-h"><W k="frsore">And these</W></h2><List l={t.sore} /></>}
    {t.ends.length > 0 && <><h2 className="lv-h">Whoever had the book before you</h2>{t.ends.map((e) => <p key={e.id} className="fr-line">{typo(e.line)} <small>{e.year}</small></p>)}</>}
  </>;
}
