// The small pieces that every v2 page is made of: fetching a page, a person's card, a list of things to press, a gauge.
import { useEffect, useState, type ReactNode } from 'react';
import type { Act } from '../../sim/v2/kit';
import type { Page } from '../../sim/v2/named';
import type { PersonRef } from '../../sim/viewtypes';
import { sim } from '../client';
import { Hover, Linked, PersonLink, Portrait, T, typo, useNav } from '../components';
import { useQuery } from '../hooks';
import { Nothing, Price } from '../kit';
import type { WordKey } from './words';

export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
export const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
export const W = ({ k, children }: { k: WordKey; children?: ReactNode }) => <T k={k}>{children}</T>;
export const usePage = <V,>(page: string, arg?: unknown): Page<V> | null | undefined => useQuery<Page<V> | null>({ q: 'ext', page, arg });
export type Refs = Record<number, PersonRef>;

/** What came of pressing a deed: said on the card if it was small, in a letter if it was not, and on the button if it was refused. */
export interface Answer { key: string; text: string; no?: boolean }
/** Something small: an hour or less, no money, nobody hurt, and nothing long to say about it. */
const small = (a: Act, said: string) => a.hours <= 1 && !a.price && !a.hard && said.length <= 260;
export function useDo() {
  const nav = useNav();
  const [busy, setBusy] = useState(false);
  const [answer, setAnswer] = useState<Answer>();
  const run = async (key: string, arg?: string, title = '', art = 'envelope', a?: Act) => {
    if (busy) return; setBusy(true); setAnswer(undefined);
    try {
      const before = sim.latest?.player, r = await sim.command<string>({ c: 'ext', act: 'do', arg: { key, arg } }), after = sim.latest?.player;
      nav.refresh();
      if (!r) return;
      // it costs hours or money and neither has gone: he was told no
      const no = !!a && !!before && !!after && ((a.hours > 0 && after.ap === before.ap) || (!a.hours && !!a.price && after.wealth === before.wealth)) || /^Not possible\.?$/.test(r);
      if (a && (no || small(a, r))) setAnswer({ key, text: r, no });
      else nav.letter({ title: title || 'Done', text: r, art });
    } finally { setBusy(false); }
  };
  return { busy, run, answer };
}
export async function order(nav: ReturnType<typeof useNav>, act: string, arg: unknown) { const r = await sim.command<string>({ c: 'ext', act, arg }); nav.refresh(); if (r) nav.toast(r); }

/** The reason most of a list can't be done, when it is one reason: it is said once, over the list. */
function shared(list: Act[]): string | undefined {
  const n = new Map<string, number>();
  for (const a of list) if (a.block) n.set(a.block, (n.get(a.block) ?? 0) + 1);
  return [...n].find(([, k]) => k >= 3)?.[0];
}
/** Things to press. One with a choice in it opens first, and shows who or where; one that can't be taken back is pressed twice. */
export function Acts({ list, art, refs, wide }: { list?: Act[]; art?: string; refs?: Refs; wide?: boolean }) {
  const { busy, run, answer } = useDo();
  const [open, setOpen] = useState<string>(), [sure, setSure] = useState<string>();
  // pressing anything else is a change of mind
  useEffect(() => { if (!sure) return; const off = (e: PointerEvent) => { if (!(e.target as Element).closest?.('.act.sure, .pick')) setSure(undefined); }; window.addEventListener('pointerdown', off); return () => window.removeEventListener('pointerdown', off); }, [sure]);
  if (!list?.length) return null;
  const once = shared(list), shown = once ? list.filter((a) => a.block !== once) : list;
  const go = (a: Act, arg?: string) => { setOpen(undefined); setSure(undefined); void run(a.key, arg, a.label, art, a); };
  return (
    <>
      {once && <Nothing>{once}</Nothing>}
      {shown.length > 0 && <div className={`choices${wide ? ' v2-wide' : ''}`}>
        {shown.map((a) => {
          const on = open === a.key, off = a.block !== undefined, asked = sure === a.key, said = answer?.key === a.key ? answer : undefined;
          return (
            <div key={a.key} className={`choice${on ? ' on' : ''}`}>
              <button type="button" className={`act${a.hard ? ' hard' : ''}${asked ? ' sure' : ''}`} disabled={off || busy} aria-expanded={a.subs ? on : undefined} onClick={() => (a.subs ? setOpen(on ? undefined : a.key) : a.hard && !asked ? setSure(a.key) : go(a))}>
                <span className="l">{asked ? `${typo(a.label)}? There’s no going back.` : a.tip ? <Hover tip={<><h5>{typo(a.label)}</h5><div>{typo(a.tip)}</div></>}>{typo(a.label)}</Hover> : typo(a.label)}{a.subs && !off && !asked ? '…' : ''}</span>
                <span className={`h${said ? ' said' : ''}`} role={said ? 'status' : undefined}>{typo(said?.text ?? a.block ?? a.hint)}</span>
                {!off && <Price hours={a.hours} money={a.price} odds={a.odds} />}
              </button>
              {on && a.subs && <div className="pick">{a.subs.map((s) => { const p = refs?.[Number(s.key)], mark = `${a.key}/${s.key}`, twice = sure === mark; return <button type="button" key={s.key} className={`btn${p ? ' v2-face' : ''}${a.hard ? ' blood' : ''}`} disabled={busy} onClick={() => (a.hard && !twice ? setSure(mark) : go(a, s.key))}>{p && s.label.includes(p.last) && <Portrait p={p} size={34} />}<span>{twice ? `${typo(a.label)}: ${typo(s.label)}. Sure?` : typo(s.label)}{s.hint && <i>{typo(s.hint)}</i>}</span></button>; })}</div>}
            </div>
          );
        })}
      </div>}
    </>
  );
}

export { Badge, Gauge, KV, Nothing, Notice, PageHead, Price, Pull, Section, Seg, Strip, Sub, Tabs, useTab } from '../kit';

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
