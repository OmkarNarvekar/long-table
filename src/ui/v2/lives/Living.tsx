// The page for whichever honest trade he lives by. The head of it is the same for all of them, and the rest belongs to the trade.
import { useEffect, type ReactNode } from 'react';
import { Loading, typo, useNav } from '../../components';
import { Gauge, Log, usePage, W } from '../bits';
import { BankPage } from './Bank';
import { BuildPage } from './Build';
import { HallPage } from './Hall';
import { PressPage } from './Press';
import '../court/court.css';
import '../books/books.css';
import './lives.css';

export interface Head { life: string; label: string; line: string; next?: string; name: number; log: { d: number; t: string }[] }
/** A page of a life, as the sim sends it. */
export type PageOf<F extends (...a: never[]) => unknown> = NonNullable<ReturnType<F>> & Head & { refs: Record<number, import('../../../sim/viewtypes').PersonRef> };
const PAGES: Record<string, (p: { v: never }) => ReactNode> = { bank: BankPage as never, build: BuildPage as never, hall: HallPage as never, press: PressPage as never };
export function ToTheWork() { const nav = useNav(); useEffect(() => nav.go('living'), []); return <Loading what="Finding your hat" />; }

export function V2Living() {
  const v = usePage<Head>('living');
  if (v === undefined) return <Loading what="Finding your hat" />;
  if (v === null) return <p className="muted">You don't do that any more.</p>;
  const Page = PAGES[v.life];
  return (
    <div className="v2-books lv">
      <header className="corner-head"><div><h1>{typo(v.label)}</h1><p className="ink2">{typo(v.line)}</p></div></header>
      <div className="v2-gauges"><Gauge label={<W k="lvname">What people say about you</W>} n={v.name} word={v.next ? `Next: ${v.next.charAt(0).toLowerCase()}${v.next.slice(1)}` : 'There\'s nothing after this'} /></div>
      {Page && <Page v={v as never} />}
      {v.log.length > 0 && <><div className="tab-label"><span>LATELY</span></div><Log rows={v.log} /></>}
    </div>
  );
}
