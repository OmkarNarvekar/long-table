// The small pieces that every v2 page is made of: fetching a page, a person's card, a list of things to press, a gauge.
import { useState, type ReactNode } from 'react';
import type { Act } from '../../sim/v2/kit';
import type { Page } from '../../sim/v2/named';
import type { PersonRef } from '../../sim/viewtypes';
import { sim } from '../client';
import { Hover, Linked, money, PersonLink, Portrait, T, typo, useNav } from '../components';
import { useQuery } from '../hooks';
import type { WordKey } from './words';

export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
export const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
export const W = ({ k, children }: { k: WordKey; children?: ReactNode }) => <T k={k}>{children}</T>;
export const usePage = <V,>(page: string, arg?: unknown): Page<V> | null | undefined => useQuery<Page<V> | null>({ q: 'ext', page, arg });
export type Refs = Record<number, PersonRef>;

/** Do something on a v2 page. What came of it is a letter, or for something small a line at the foot of the page. */
export function useDo() {
  const nav = useNav();
  const [busy, setBusy] = useState(false);
  const run = async (key: string, arg?: string, title = '', art = 'envelope') => {
    if (busy) return; setBusy(true);
    try { const r = await sim.command<string>({ c: 'ext', act: 'do', arg: { key, arg } }); nav.refresh(); if (r) nav.letter({ title: title || 'Done', text: r, art }); } finally { setBusy(false); }
  };
  return { busy, run };
}
export async function order(nav: ReturnType<typeof useNav>, act: string, arg: unknown) { const r = await sim.command<string>({ c: 'ext', act, arg }); nav.refresh(); if (r) nav.toast(r); }

/** Things to press. One with a choice in it opens first, and shows who or where. */
export function Acts({ list, art, refs, wide }: { list?: Act[]; art?: string; refs?: Refs; wide?: boolean }) {
  const { busy, run } = useDo();
  const [open, setOpen] = useState<string>();
  if (!list?.length) return null;
  return (
    <div className={`choices${wide ? ' v2-wide' : ''}`}>
      {list.map((a) => {
        const on = open === a.key;
        return (
          <div key={a.key} className={`choice${on ? ' on' : ''}${a.hard ? ' hard' : ''}`}>
            <button className="act" disabled={a.block !== undefined || busy} aria-expanded={a.subs ? on : undefined} onClick={() => (a.subs ? setOpen(on ? undefined : a.key) : void run(a.key, undefined, a.label, art))}>
              <span className="l">{a.tip ? <Hover tip={<><h5>{a.label}</h5><div>{a.tip}</div></>}>{a.label}</Hover> : typo(a.label)}</span>
              <span className="h">{typo(a.block ?? a.hint)}</span>
              {a.block === undefined && (a.hours > 0 || a.price || a.odds) ? <span className="m">{[a.hours ? count(a.hours, 'hour') : '', a.price ? money(a.price) : '', a.odds ?? ''].filter(Boolean).join(' · ')}</span> : null}
            </button>
            {on && a.subs && <div className="pick">{a.subs.map((s) => { const p = refs?.[Number(s.key)]; return <button key={s.key} className={`btn${p ? ' v2-face' : ''}`} disabled={busy} onClick={() => { setOpen(undefined); void run(a.key, s.key, a.label, art); }}>{p && s.label.includes(p.last) && <Portrait p={p} size={34} />}<span>{typo(s.label)}{s.hint && <i>{typo(s.hint)}</i>}</span></button>; })}</div>}
          </div>
        );
      })}
    </div>
  );
}

export function Gauge({ label, n, tip, tone, word }: { label: ReactNode; n: number; tip?: ReactNode; tone?: 'blood' | 'law'; word?: ReactNode }) {
  return <div className={`v2-gauge${tone ? ` ${tone}` : ''}`}><span className="k">{tip ? <Hover tip={tip}>{label}</Hover> : label}</span><span className="op-bar"><i style={{ width: `${Math.max(2, Math.min(100, n))}%` }} /></span>{word && <span className="small muted">{word}</span>}</div>;
}
/** Two sides pulling: the middle is nobody's. */
export const Pull = ({ n, left, right }: { n: number; left: ReactNode; right: ReactNode }) => <div className="v2-pull"><span>{left}</span><span className="bar" aria-label={`${Math.round(n)} of 100`}><i style={{ left: `${Math.max(2, Math.min(98, n))}%` }} /></span><span>{right}</span></div>;

export interface Row { k: ReactNode; v: ReactNode; tone?: 'blood' | 'law' }
/** A person's card, the same shape as the ones on the Department, the Seats and the Yard. */
export function Card({ p, top, name, line, flag, rows, quirk, acts, refs, tone = '', art, tabs, children }: { p?: PersonRef; top?: ReactNode; name?: ReactNode; line?: ReactNode; flag?: ReactNode; rows?: Row[]; quirk?: string; acts?: Act[]; refs?: Refs; tone?: string; art?: string; tabs?: string; children?: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <article className={`desk v2-card ${tone}${flag ? ' calling' : ''}`}>
      <header>{p && <Portrait p={p} size={52} />}<div>{top && <div className="t">{top}</div>}<div className="n">{name ?? (p ? <PersonLink p={p} /> : 'Nobody')}</div>{line && <div className="small muted">{line}</div>}</div></header>
      {flag && <div className="desk-flag soon">{flag}</div>}
      {quirk && <p className="quirk">{typo(quirk)}</p>}
      {rows && rows.length > 0 && <dl>{rows.map((r, i) => <div key={i} className={r.tone}><dt>{r.k}</dt><dd>{r.v}</dd></div>)}</dl>}
      {children}
      {acts && acts.length > 0 && <><div className="desk-tabs"><button className={`btn${open ? ' primary' : ''}`} aria-expanded={open} onClick={() => setOpen(!open)}>{tabs ?? 'What to do'}</button></div>{open && <Acts list={acts} refs={refs} art={art} />}</>}
    </article>
  );
}
export const Log = ({ rows, refs: _refs }: { rows: { d?: number; t: string }[]; refs?: Refs }) => (rows.length ? <ol className="v2-log">{rows.map((r, i) => <li key={i}><Linked text={r.t} /></li>)}</ol> : null);
export function Tabs<K extends string>({ list, on, set, label }: { list: { key: K; label: ReactNode; n?: number }[]; on: K; set: (k: K) => void; label: string }) {
  return <div className="filters" role="tablist" aria-label={label}>{list.map((t) => <button key={t.key} role="tab" aria-selected={on === t.key} className={on === t.key ? 'on' : ''} onClick={() => set(t.key)}>{t.label}{t.n ? ` (${t.n})` : ''}</button>)}</div>;
}
/** Which tab of a page was open, kept while the player is elsewhere. */
const kept: Record<string, string> = {};
export function useTab<K extends string>(page: string, first: K): [K, (k: K) => void] { const [t, setT] = useState<K>((kept[page] as K) ?? first); return [t, (k) => { kept[page] = k; setT(k); }]; }
