// The frame of every page that somebody lives by: the shop, the books, the practice and the four honest lives. They are one page with a
// different window: head, the premises drawn, three figures, and Today, People, Money and Kept, in that order.
import { useState, type ReactNode } from 'react';
import { Hover, money, typo } from '../../components';
import { Log, PageHead, Section, Strip, Tabs, useTab } from '../bits';
import type { Figure } from '../../kit';
import './trade.css';

export type TradeTab = 'today' | 'people' | 'money' | 'kept' | 'back';
const NAMES: Record<TradeTab, string> = { today: 'Today', people: 'People', money: 'Money', kept: 'Kept', back: 'The back' };
export interface TradeProps {
  /** where the page keeps which tab is open */ page: string;
  kicker: string; line: string; tip: ReactNode;
  /** says who is waiting for an answer today */ waiting?: number;
  above?: ReactNode; notice?: ReactNode;
  window: (go: (t: TradeTab) => void) => ReactNode;
  figures: [Figure, Figure, Figure];
  /** what is on each tab. One that has nothing on it isn't there */
  tabs: Partial<Record<TradeTab, ReactNode>>;
  log: { d?: number; t: string }[];
}
export function Trade({ page, kicker, line, tip, waiting, above, notice, window: draw, figures, tabs, log }: TradeProps) {
  const [tab, setTab] = useTab<TradeTab>(page, 'today'), list = (['today', 'people', 'money', 'kept', 'back'] as const).filter((k) => k === 'today' || tabs[k]), on = list.includes(tab) ? tab : 'today';
  return (
    <div className="tr-page">
      <PageHead kicker={kicker} line={first(line)} tip={tip} />
      {above}
      {draw((t) => setTab(list.includes(t) ? t : 'today'))}
      <Strip items={figures} />
      <Tabs<TradeTab> label="The trade" on={on} set={setTab} list={list.map((key) => ({ key, label: NAMES[key], n: key === 'today' ? waiting : undefined }))} />
      {notice}
      {tabs[on]}
      {on === 'today' && log.length > 0 && <Section title="Lately"><Log rows={log} /></Section>}
    </div>
  );
}
/** The first sentence of whatever is said about the place, which is all there is room for over a picture. */
const first = (s: string) => /^.*?[.!?](?=\s|$)/.exec(s)?.[0] ?? s;

/** What people say about somebody, in a word. */
export const said = (n: number) => (n < 15 ? 'Not much yet' : n < 35 ? 'That you’re all right' : n < 60 ? 'That you’re good' : n < 85 ? 'That you’re the one to ask' : 'That there’s nobody like you');
export const wordsOf = (n: number, xs: [number, string][]) => (xs.find(([to]) => n < to) ?? xs[xs.length - 1])[1];

/** A month of it, as it is written in a book: what came in, what went out, and what is left under a double rule. */
export function Month({ rows, left, label = 'Yours' }: { rows: ({ k: ReactNode; n: number } | false | undefined)[]; left: number; label?: ReactNode }) {
  return <ul className="tr-month">{rows.map((r, i) => r && <li key={i}><span>{r.k}</span><i /><span>{money(r.n)}</span></li>)}<li className={`left${left < 0 ? ' short' : ''}`}><span>{label}</span><i /><b>{money(left)}</b></li></ul>;
}
/** Reasons, and how much each of them comes to. */
export const Tally = ({ rows }: { rows: { k: ReactNode; n: number }[] }) => <ul className="tr-month">{rows.map((r, i) => <li key={i}><span>{typeof r.k === 'string' ? typo(r.k) : r.k}</span><i /><span className={r.n < 0 ? 'blood' : ''}>{r.n > 0 ? `+${r.n}` : r.n}</span></li>)}</ul>;
/** Two halves of a tab, side by side where there is room. */
export const Halves = ({ children }: { children: ReactNode }) => <div className="tr-halves">{children}</div>;
export const Line = ({ children }: { children: ReactNode }) => <p className="tr-line">{typeof children === 'string' ? typo(children) : children}</p>;
/** One of a list of things that open: a row until somebody wants it. */
export function Drawer({ title, aside, open, children }: { title: ReactNode; aside?: ReactNode; open?: boolean; children: ReactNode }) {
  const [on, set] = useState(!!open);
  return <div className={`tr-drawer${on ? ' on' : ''}`}><button type="button" aria-expanded={on} onClick={() => set(!on)}><span>{typeof title === 'string' ? typo(title) : title}</span>{aside && <small>{aside}</small>}</button>{on && <div className="in">{children}</div>}</div>;
}
/** A list of short things that somebody remembers, with the year first. */
export const Years = ({ rows }: { rows: { y: ReactNode; t: ReactNode; bad?: boolean }[] }) => <ol className="tr-years">{rows.map((r, i) => <li key={i} className={r.bad ? 'bad' : ''}><span>{r.y}</span><div>{r.t}</div></li>)}</ol>;
export const Term = ({ tip, children }: { tip: string; children: string }) => <Hover tip={<><h5>{typo(children)}</h5><div>{typo(tip)}</div></>}>{typo(children)}</Hover>;
