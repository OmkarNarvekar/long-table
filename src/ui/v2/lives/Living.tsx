// The page for whichever honest trade he lives by. The frame is the same for all of them, and the rest belongs to the trade.
import { useEffect, type ReactNode } from 'react';
import { Hover, Loading, money, useNav } from '../../components';
import type { Figure } from '../../kit';
import { Nothing, PageHead, usePage, W } from '../bits';
import { said, type TradeProps } from '../trade/Trade';
import { BankPage } from './Bank';
import { BuildPage } from './Build';
import { HallPage } from './Hall';
import { PressPage } from './Press';
import './lives.css';

export interface Head { life: string; year: number; label: string; line: string; next?: string; name: number; log: { d: number; t: string }[] }
/** A page of a life, as the sim sends it. */
export type PageOf<F extends (...a: never[]) => unknown> = NonNullable<ReturnType<F>> & Head & { refs: Record<number, import('../../../sim/viewtypes').PersonRef> };
const PAGES: Record<string, (p: { v: never }) => ReactNode> = { bank: BankPage as never, build: BuildPage as never, hall: HallPage as never, press: PressPage as never };
export function ToTheWork() { const nav = useNav(); useEffect(() => nav.go('living'), []); return <Loading what="Finding your hat" />; }

/** What every one of them says about itself: the rung he is on, a month of it, and what people say. The third figure is the trade's own worry. */
export const frame = (v: Head, month: number, word: string, worry: Figure): Pick<TradeProps, 'page' | 'kicker' | 'line' | 'log' | 'figures'> => ({
  page: 'living', kicker: v.label, line: v.line, log: v.log,
  figures: [{ k: <Hover tip={<><h5>A month</h5><div>What the work leaves you, as things are tonight.</div></>}>A month</Hover>, v: money(month), word, tone: month < 0 ? 'blood' : undefined }, { k: <W k="lvname">What people say</W>, v: said(v.name), word: v.next ? `Next: ${v.next.charAt(0).toLowerCase()}${v.next.slice(1)}` : 'There’s nothing after this' }, worry],
});

export function V2Living() {
  const v = usePage<Head>('living');
  if (v === undefined) return <Loading what="Finding your hat" />;
  if (v === null) return <><PageHead /><Nothing>You don’t do that any more.</Nothing></>;
  const Page = PAGES[v.life];
  return Page ? <Page v={v as never} /> : null;
}
