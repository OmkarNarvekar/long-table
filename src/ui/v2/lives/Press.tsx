// The reporter's page: whatever is on the spike, and the front pages that he's kept.
import { useState } from 'react';
import type { PRESS } from '../../../sim/v2/lives/press/press';
import { money, PersonLink, Portrait, typo } from '../../components';
import { Acts, W } from '../bits';
import type { PageOf } from './Living';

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
export function PressPage({ v }: { v: V }) {
  const r = v.refs, [open, setOpen] = useState<number>(), at = v.pages.find((p) => p.n === open);
  return <>
    <dl className="v2-need"><div><dt><W k="prsold">{v.paper} sells</W></dt><dd>{v.sold.toLocaleString('en-US')}</dd></div>{r[v.editor.id] && <div><dt>{v.chair ? 'On your old desk' : 'The editor'}</dt><dd><PersonLink p={r[v.editor.id]} /></dd></div>}<div><dt>It pays you</dt><dd>{money(v.wage)} a month</dd></div>{v.right + v.wrong > 0 && <div><dt>Front pages</dt><dd>{v.right} right{v.wrong ? `, ${v.wrong} wrong` : ''}</dd></div>}</dl>
    <h2 className="lv-h"><W k="prtip">On the spike</W></h2>
    {v.tips.map((t) => <article key={t.n} className="desk v2-card pr-tip"><div className="t">{typo(t.label)}</div><p className="quirk">{typo(`"${t.wire}"`)}</p><div className="small muted">{t.hood}{t.days > 60 ? '. It\u2019s going cold' : ''}</div><Acts list={t.acts} refs={r} art="table" /></article>)}
    {!v.tips.length && <p className="small muted">There’s nothing on it.</p>}
    <Acts list={v.acts} refs={r} art="table" />
    {v.pages.length > 0 && <><h2 className="lv-h">In the drawer</h2>{at && <Front f={at} paper={v.paper} />}<div className="pr-drawer">{v.pages.map((p) => <button key={p.n} aria-pressed={p.n === open} aria-label={`${p.year}. ${p.head}`} onClick={() => setOpen(p.n === open ? undefined : p.n)}><Front f={p} paper={v.paper} small /></button>)}</div></>}
    {v.friends.length > 0 && <><h2 className="lv-h"><W k="prfriends">People who pick up when you ring</W></h2><div className="v2-mates">{v.friends.map((f) => r[f.id] && <div key={f.id}><Portrait p={r[f.id]} size={40} /><div><PersonLink p={r[f.id]} /></div></div>)}</div></>}
    {v.foes.length > 0 && <><h2 className="lv-h"><W k="prfoesn">People who&apos;ve been in it</W></h2><div className="v2-mates">{v.foes.map((f) => r[f.id] && <div key={f.id}><Portrait p={r[f.id]} size={40} /><div><PersonLink p={r[f.id]} /><div className="small muted">{typo(f.head)}, {f.year}</div></div></div>)}</div></>}
  </>;
}
