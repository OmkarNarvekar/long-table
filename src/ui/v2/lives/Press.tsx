// The reporter's page: whatever is on the spike, and the front pages that he's kept.
import { useState } from 'react';
import type { PRESS } from '../../../sim/v2/lives/press/press';
import { money, typo } from '../../components';
import { PersonRow } from '../../people';
import { Acts, KV, Nothing, Section, W } from '../bits';
import { Halves, Trade } from '../trade/Trade';
import { PaperFront } from '../trade/windows';
import { frame, type PageOf } from './Living';

type V = PageOf<typeof PRESS.page>;
export type FrontPage = V['pages'][number];
/** A front page, set the way they set them that year. */
export function Front({ f, paper, small }: { f: FrontPage; paper: string; small?: boolean }) {
  return <article className={`pr-front${small ? ' small' : ''}${f.year >= 1960 ? ' later' : ''}`} aria-label={`${paper}, ${f.year}. ${f.head}`}>
    <div className="mast"><span>{f.year < 1950 ? 'TWO CENTS' : f.year < 1980 ? 'TEN CENTS' : 'FIFTY CENTS'}</span><b>{paper}</b><span>{f.year}</span></div>
    <h3 style={{ fontSize: `${(small ? 0.5 : 1) * Math.min(58, 560 / Math.max(9, f.head.length) + 17)}px` }}>{typo(f.head)}</h3>
    {f.under.length > 0 && <div className="under">{f.under.map((u) => <span key={u}>{typo(u)}</span>)}</div>}
    {!small && <div className="cols">{f.lines.map((l, i) => <p key={i}>{typo(l)}</p>)}</div>}
    {small && <div className="grey" aria-hidden="true" />}
    {f.wrong && <div className="wrong">Not true</div>}
  </article>;
}
const cold = (d: number) => (d > 180 ? 'Cold' : d > 90 ? 'Going cold' : d > 30 ? 'A month old' : 'Fresh');
export function PressPage({ v }: { v: V }) {
  const r = v.refs, [open, setOpen] = useState<number>(), at = v.pages.find((p) => p.n === open), ed = r[v.editor.id];
  return (
    <Trade {...frame(v, v.wage, 'What it pays you', { k: <W k="prsold">Sold</W>, v: v.sold.toLocaleString('en-US'), word: `The other one is ${v.rival}` })}
      tip={<>Somebody rings up, and it goes on <W k="prtip">the spike</W>. You go and ask, and then you choose what the front page says.</>}
      window={(go) => <PaperFront go={go} p={{ name: v.paper, year: v.year, sold: v.sold, tips: v.tips.map((t) => ({ label: t.label, line: t.wire })), pages: v.pages.map((p) => ({ head: p.head, year: p.year, wrong: !!p.wrong })), editor: ed && `${ed.first} ${ed.last}` }} />}
      tabs={{
        today: <>
          <Section title={<W k="prtip">On the spike</W>}>{v.tips.length ? <div className="tr-cards">{v.tips.map((t) => <article key={t.n} className="desk pr-tip"><header><div><div className="t">{t.hood}</div><div className="n">{typo(t.label)}</div></div><b className="end">{cold(t.days)}</b></header><p className="quirk">{typo(`"${t.wire}"`)}</p><Acts list={t.acts} refs={r} art="table" /></article>)}</div> : <Nothing>There’s nothing on it.</Nothing>}</Section>
          <Section title="The desk"><Acts list={v.acts} refs={r} art="table" wide /></Section>
        </>,
        people: <>
          {ed && <Section title={v.chair ? 'Your old desk' : 'The editor'}><PersonRow p={ed} /></Section>}
          <Halves>
            <Section title={<W k="prfriends">Who picks up</W>}>{v.friends.map((f) => r[f.id] && <PersonRow key={f.id} p={r[f.id]} />)}{!v.friends.length && <Nothing>Nobody yet. Buy somebody lunch.</Nothing>}</Section>
            <Section title={<W k="prfoesn">Who’s been in it</W>}>{v.foes.map((f) => r[f.id] && <PersonRow key={f.id} p={r[f.id]} line={f.head} end={f.year} />)}{!v.foes.length && <Nothing>Nobody yet.</Nothing>}</Section>
          </Halves>
        </>,
        money: <Section title={v.paper}><KV rows={[{ k: <W k="prsold">It sells</W>, v: v.sold.toLocaleString('en-US') }, { k: 'It pays you', v: `${money(v.wage)} a month` }]} /></Section>,
        kept: v.pages.length > 0 && <Section title="Front pages" aside={`${v.right} right${v.wrong ? `, ${v.wrong} wrong` : ''}`}>{at && <Front f={at} paper={v.paper} />}<div className="pr-drawer">{v.pages.map((p) => <button key={p.n} type="button" aria-pressed={p.n === open} aria-label={`${p.year}. ${p.head}`} onClick={() => setOpen(p.n === open ? undefined : p.n)}><Front f={p} paper={v.paper} small /></button>)}</div></Section>,
      }} />
  );
}
