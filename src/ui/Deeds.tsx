// Deeds that the base game answers itself, in the shape that <Acts> (v2/bits.tsx) gives the second edition's own: the men off the books, the war as
// the boss fights it, the state's war on the family.
import { useEffect, useState, type ReactNode } from 'react';
import { Hover, typo } from './components';
import { Nothing, Price } from './kit';

export interface Deed { key: string; label: string; hint: string; off?: string; hours?: number; money?: number; odds?: string; hard?: boolean; /** What decides it: a helper on the name. */ tip?: ReactNode }
const WORD: Record<string, string> = { even: 'better than even', unlikely: 'next to none' };
/** The base game writes the price in the name and the chance in the hint. Here each has its own line. */
export function deedOf(a: { key: string; target: number; label: string; hint: string; enabled: boolean; reason?: string; hours?: number; hard?: boolean; arg?: number }): Deed {
  const cost = a.label.match(/ \(\$([\d,]+)\)$/), odds = a.hint.match(/ ?Chances: ([^.]+)\./), spent = a.hint.match(/ ?Costs \$([\d,]+)\./) ?? a.hint.match(/ ?Costs the outfit \$([\d,]+)\./), sum = (cost ?? spent)?.[1];
  return { key: `${a.key}:${a.target}:${a.arg ?? ''}`, label: cost ? a.label.slice(0, cost.index) : a.label, hint: a.hint.replace(odds?.[0] ?? '\0', '').replace(spent?.[0] ?? '\0', '').trim(), off: a.enabled ? undefined : a.reason ?? 'Not now.', hours: a.hours, money: sum ? Number(sum.replace(/,/g, '')) : undefined, odds: odds ? WORD[odds[1]] ?? odds[1] : undefined, hard: a.hard };
}

export function Deeds({ list, run, wide }: { list: Deed[]; run: (key: string) => void | Promise<unknown>; wide?: boolean }) {
  const [sure, setSure] = useState<string>(), [busy, setBusy] = useState(false);
  useEffect(() => { if (!sure) return; const off = (e: PointerEvent) => { if (!(e.target as Element).closest?.('.act.sure')) setSure(undefined); }; window.addEventListener('pointerdown', off); return () => window.removeEventListener('pointerdown', off); }, [sure]);
  const n = new Map<string, number>(); for (const d of list) if (d.off) n.set(d.off, (n.get(d.off) ?? 0) + 1);
  const once = [...n].find(([, k]) => k >= 3)?.[0], shown = once ? list.filter((d) => d.off !== once) : list;
  if (!list.length) return null;
  const go = async (d: Deed) => { setSure(undefined); setBusy(true); try { await run(d.key); } finally { setBusy(false); } };
  return (
    <>
      {once && <Nothing>{once}</Nothing>}
      {shown.length > 0 && <div className={`choices${wide ? ' pe-deeds' : ''}`}>{shown.map((d) => { const asked = sure === d.key; return (
        <div key={d.key} className="choice"><button type="button" className={`act${d.hard ? ' hard' : ''}${asked ? ' sure' : ''}`} disabled={!!d.off || busy} onClick={() => (d.hard && !asked ? setSure(d.key) : void go(d))}>
          <span className="l">{asked ? `${typo(d.label)}? There’s no going back.` : d.tip ? <Hover tip={<><h5>{typo(d.label)}</h5><div>{typeof d.tip === 'string' ? typo(d.tip) : d.tip}</div></>}>{typo(d.label)}</Hover> : typo(d.label)}</span>
          <span className="h">{typo(d.off ?? d.hint)}</span>
          {!d.off && <Price hours={d.hours} money={d.money} odds={d.odds} />}
        </button></div>); })}</div>}
    </>
  );
}
