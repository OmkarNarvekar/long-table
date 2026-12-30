// The parts every page is made of (docs/UI.md). The look of each family is in styles.css; kit.css holds only the page head and the facts.
//
//   <PageHead line="One true sentence." />                 title, art and way back are found for you; everything else is optional
//     title     only where the place has a proper name; otherwise the menu's name for the page is used, letter for letter
//     kicker    small typewriter line over the title: "THE HOUSE OF"
//     line      one sentence, true of tonight. A string is set with curly quotes; pass nodes when it has a helper or a link in it
//     tip       how the page works, as a helper on the title. Nodes, or a string
//     art       the engraving at the right: an ArtKey. Leave out where the page has a drawing of its own
//     tabs      <Tabs ... />
//
//   const [tab, setTab] = useTab('work', 'heard')          remembers the tab while the player is elsewhere, and for the way back
//   <Tabs label="The work" on={tab} set={setTab} list={[{ key, label, n?, soon? }]} />
//     n         how many people are waiting for an answer on it. Never a total. `soon` turns it red
//               A link opens a tab by its key: nav.go('work', undefined, ['heard']). Tabs sees to that by itself
//
//   <Section title="Who's waiting" aside="3" tip? tone? id?>...</Section>     `id` makes it a place a link can lead to
//   <Fold id title aside shut tone>...</Fold>              the same head, and it folds (components.tsx)
//   <Sub aside?>Inside a section</Sub>
//   <Strip items={[{ k: 'In your pocket', v: money(n), tip?, word? }]} />     one on a page at most
//   <Gauge label n word? tip? tone? mark? />               n and mark are 0 to 100. The word stands at the right end of the label
//   <Pull n left right tip? />                             0 to 100, and 50 is nobody's
//   <Seg label on set list={[{ k, l, tip?, off? }]} busy? />   one of a few. `off` is the reason it can't be chosen
//   <Badge n soon? tip? />                                 somebody is waiting for an answer
//   <Price hours money odds more? />                       "2 hours · $60 · likely". Nothing at all when it is free
//   <Nothing>Nobody yet.</Nothing>                         one grey line, no box
//   <Notice tone="calm | law | brass">...</Notice>         no tone is red: it is against you
//   <KV rows={[{ k, v, tone? }]} />                        facts, a name and what it is
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Vignette, type ArtKey } from './art';
import { Hover, Landing, money as dollars, typo, useNav, useSpot } from './components';
import './kit.css';

export type Tone = 'blood' | 'law' | 'brass';
const set = (x: ReactNode) => (typeof x === 'string' ? typo(x) : x);
const helped = (x: ReactNode, tip?: ReactNode, head?: ReactNode) => (tip ? <Hover tip={head ? <><h5>{set(head)}</h5><div>{set(tip)}</div></> : <div>{set(tip)}</div>}>{set(x)}</Hover> : set(x));

export function PageHead({ title, kicker, line, tip, art, tabs, children }: { title?: ReactNode; kicker?: ReactNode; line?: ReactNode; tip?: ReactNode; art?: ArtKey; tabs?: ReactNode; children?: ReactNode }) {
  const { title: name, back } = useNav(), named = title ?? name ?? '';
  return (
    <header className={`page-head${art ? ' has-art' : ''}`}>
      <div className="over">{back && <button type="button" className="plink page-back" onClick={back.go}>Back to {back.label}</button>}{kicker && <span className="kicker">{set(kicker)}</span>}</div>
      <h1>{helped(named, tip, named)}</h1>
      {line && <p className="page-line">{set(line)}</p>}
      {art && <Vignette k={art} className="head-art" />}
      {children}
      {tabs}
    </header>
  );
}

// ---------------------------------------------------------------- tabs

/** Which tab of each page was open. The way back (App.tsx) keeps a copy with the page. */
let kept: Record<string, string> = {};
export const tabsNow = () => ({ ...kept });
export const setTabsNow = (t: Record<string, string>) => { kept = { ...t }; };
export function useTab<K extends string>(page: string, first: K): [K, (k: K) => void] {
  const [t, setT] = useState<K>((kept[page] as K) ?? first);
  return [t, (k) => { kept[page] = k; setT(k); }];
}
export interface TabItem<K extends string = string> { key: K; label: ReactNode; n?: number; soon?: boolean }
export function Tabs<K extends string>({ list, on, set: pick, label }: { list: TabItem<K>[]; on: K; set: (k: K) => void; label: string }) {
  useSpot<K>(list.map((t) => t.key), pick);
  // a tab that has gone since it was last open
  const lost = list.length > 0 && !list.some((t) => t.key === on);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (lost) pick(list[0].key); }, [lost]);
  // on a phone the row scrolls, and the open one is never off the end of it
  const row = useRef<HTMLDivElement>(null);
  useEffect(() => { const r = row.current, b = r?.querySelector<HTMLElement>('[aria-selected="true"]'); if (r && b && r.scrollWidth > r.clientWidth) r.scrollLeft = b.offsetLeft - r.offsetLeft - (r.clientWidth - b.offsetWidth) / 2; }, [on, list.length]);
  return (
    <div ref={row} className="tabs" role="tablist" aria-label={label}>
      {list.map((t) => <button key={t.key} type="button" role="tab" aria-selected={on === t.key} onClick={() => pick(t.key)}>{set(t.label)}{t.n ? <Badge n={t.n} soon={t.soon} /> : null}</button>)}
    </div>
  );
}

// ---------------------------------------------------------------- heads

export function Section({ title, aside, tip, tone, id, children }: { title: ReactNode; aside?: ReactNode; tip?: ReactNode; tone?: 'blood' | 'law'; id?: string; children?: ReactNode }) {
  const head = <><span>{helped(title, tip, title)}</span>{aside !== undefined && aside !== null && aside !== '' && <span>{set(aside)}</span>}</>;
  return <section className="section">{id ? <Landing id={id}>{head}</Landing> : <div className={`tab-label${tone ? ` ${tone}` : ''}`}>{head}</div>}{children}</section>;
}
export const Sub = ({ children, aside, tip }: { children: ReactNode; aside?: ReactNode; tip?: ReactNode }) => <h4 className="sub"><span>{helped(children, tip, children)}</span>{aside !== undefined && <span className="aside">{set(aside)}</span>}</h4>;

// ---------------------------------------------------------------- figures

export interface Figure { k: ReactNode; v: ReactNode; tip?: ReactNode; word?: ReactNode; tone?: Tone }
export const Strip = ({ items }: { items: (Figure | false | null | undefined)[] }) => (
  <div className="strip">{items.map((x, i) => x && <div key={i}><span className="k">{helped(x.k, x.tip, x.k)}</span><span className={`v${x.tone ? ` ${x.tone}` : ''}`}>{set(x.v)}</span>{x.word && <span className="word">{set(x.word)}</span>}</div>)}</div>
);
const within = (n: number) => Math.max(0, Math.min(100, n));
export function Gauge({ label, n, tip, tone, word, mark }: { label: ReactNode; n: number; tip?: ReactNode; tone?: 'blood' | 'law'; word?: ReactNode; mark?: number }) {
  return (
    <div className={`gauge${tone ? ` ${tone}` : ''}`}>
      <span className="k"><span>{helped(label, tip && <>{set(tip)} <span className="muted">{Math.round(n)} of 100.</span></>, label)}</span>{word && <span>{set(word)}</span>}</span>
      <span className="bar"><i style={{ width: `${Math.max(1, within(n))}%` }} />{mark !== undefined && <em style={{ left: `${within(mark)}%` }} />}</span>
    </div>
  );
}
export function Pull({ n, left, right, tip }: { n: number; left: ReactNode; right: ReactNode; tip?: ReactNode }) {
  const bar = <span className="bar" role="img" aria-label={`${Math.round(n)} of 100`}><i style={{ left: `${Math.max(1, Math.min(99, n))}%` }} /></span>;
  return <div className="pull"><span>{set(left)}</span>{tip ? <Hover className="bar-tip" tip={<div>{set(tip)}</div>}>{bar}</Hover> : bar}<span>{set(right)}</span></div>;
}

// ---------------------------------------------------------------- things to press

export interface SegItem<K extends string = string> { k: K; l: ReactNode; tip?: ReactNode; off?: string }
export const Seg = <K extends string>({ label, on, set: pick, list, busy }: { label: string; on?: K; set: (k: K) => void; list: SegItem<K>[]; busy?: boolean }) => (
  <div className="seg" role="group" aria-label={label}>{list.map((x) => <button key={x.k} type="button" aria-pressed={on === x.k} disabled={busy || x.off !== undefined} onClick={() => { if (x.k !== on) pick(x.k); }}>{x.tip || x.off ? <Hover className="plain-tip" tip={<><h5>{x.l}</h5><div>{set(x.off ?? x.tip)}</div></>}>{set(x.l)}</Hover> : set(x.l)}</button>)}</div>
);
export const Badge = ({ n, soon, tip }: { n: number; soon?: boolean; tip?: ReactNode }) => {
  const cls = `badge${soon ? ' soon' : ''}`, in_ = <>{n}<span className="sr"> waiting on you</span></>;
  return tip ? <Hover className={cls} tip={tip}>{in_}</Hover> : <span className={cls}>{in_}</span>;
};
export const hoursWord = (n: number) => `${n} ${n === 1 ? 'hour' : 'hours'}`;
export function Price({ hours, money, odds, more }: { hours?: number; money?: number; odds?: string; more?: string }) {
  const said = [hours ? hoursWord(hours) : '', money ? dollars(money) : '', odds ?? '', more ?? ''].filter(Boolean).join(' · ');
  return said ? <span className="price">{said}</span> : null;
}

// ---------------------------------------------------------------- lines

export const Nothing = ({ children }: { children: ReactNode }) => <p className="nothing">{set(children)}</p>;
export const Notice = ({ tone, children }: { tone?: 'calm' | 'law' | 'brass'; children: ReactNode }) => <div className={`notice${tone ? ` ${tone}` : ''}`}>{set(children)}</div>;
export interface Fact { k: ReactNode; v: ReactNode; tone?: Tone }
export const KV = ({ rows }: { rows: (Fact | false | null | undefined)[] }) => <dl className="kv-rows">{rows.map((r, i) => r && <div key={i} className={r.tone}><dt>{set(r.k)}</dt><dd>{set(r.v)}</dd></div>)}</dl>;
