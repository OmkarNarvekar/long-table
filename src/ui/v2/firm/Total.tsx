// What it came to: the part of the last chapter that is the second edition's own. How much of it was honest, what is still there, who isn't,
// and who remembers it.
import { useState } from 'react';
import type { firmView } from '../../../sim/v2/firm/firm';
import type { Page } from '../../../sim/v2/named';
import { money, PersonLink, typo, useNav } from '../../components';
import { Nothing, Section, Sub } from '../../kit';
import { PersonRow } from '../../people';
import { PARTS } from '../../screens/Epilogue';
import { usePage, W } from '../bits';
import './total.css';

type V = Page<ReturnType<typeof firmView>>;
type Dead = V['total']['dead'][number];
const years = <T extends { year: number }>(l: T[]) => { const by = new Map<number, T[]>(); for (const x of l) by.set(x.year, [...(by.get(x.year) ?? []), x]); return [...by]; };

function Total() {
  const v = usePage<ReturnType<typeof firmView>>('firm') as V | undefined; if (!v) return null;
  const t = v.total, r = v.refs, folk = (l: { id: number; t: string }[]) => l.map((x) => r[x.id] && <PersonRow key={x.id} p={r[x.id]} line={x.t} />);
  return <>
    <Section title="Both sides">
      <p className="tl-line">{typo(t.line)}</p>
      {t.share !== undefined && <><div className="tl-bar" role="img" aria-label={`${t.share} in every hundred was honest`}><i style={{ width: `${t.share}%` }} /></div><div className="tl-sides"><span><W k="frshare">Honest</W> <b>{money(t.open)}</b></span><span>The rest <b>{money(t.other)}</b></span></div></>}
      <div className="tl-book">
        <div><Sub>What’s still there</Sub>{t.stands.length ? <ul>{t.stands.map((x) => <li key={x}>{typo(x)}</li>)}</ul> : <Nothing>Nothing yet.</Nothing>}</div>
        <div><Sub aside={t.deadAll || undefined}>Who isn’t</Sub>{t.dead.length ? years(t.dead).map(([y, l]) => <Year key={y} y={y} l={l} r={r} />) : <Nothing>Nobody has died of it.</Nothing>}{t.before.length > 0 && <Before l={t.before} />}</div>
      </div>
    </Section>
    {t.glad.length > 0 && <Section title={<W k="frglad">Glad</W>}>{folk(t.glad)}</Section>}
    {t.sore.length > 0 && <Section title={<W k="frsore">And these</W>}>{folk(t.sore)}</Section>}
    {t.ends.length > 0 && <Section title="Before you">{t.ends.map((e) => <div key={e.id} className="epi-row"><span className="yr">{e.year}</span><span>{typo(e.line)}</span></div>)}</Section>}
  </>;
}
function Year({ y, l, r }: { y: number; l: Dead[]; r: V['refs'] }) {
  const own = (d: Dead) => (d.own ? 'You did it yourself' : d.by !== undefined && r[d.by] ? `${r[d.by].first} did it` : undefined);
  return <div className="tl-year"><span className="yr">{y}</span><ul>{l.map((d) => r[d.id] && <li key={d.id}><span className="tl-one"><PersonLink p={r[d.id]} />, {d.age}</span>{own(d) && <small>{own(d)}</small>}</li>)}</ul></div>;
}
/** The ones before those: names only, until somebody asks. */
function Before({ l }: { l: V['total']['before'] }) {
  const [open, set] = useState(false), nav = useNav();
  if (!open) return <button type="button" className="plink" onClick={() => set(true)}>And {l.length} before them</button>;
  return <>{years(l).map(([y, x]) => <div key={y} className="tl-year"><span className="yr">{y}</span><ul>{x.map((d) => <li key={d.id}><button type="button" className="plink" onClick={() => nav.go('dossier', d.id)}>{typo(d.name)}</button></li>)}</ul></div>)}</>;
}
Object.assign(PARTS, { Total });
