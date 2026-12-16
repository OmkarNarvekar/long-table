import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import type { PersonRef } from '../sim/viewtypes';
import type { NamedRef } from '../sim/who';
import { TRAITS } from '../sim/data/traits';

// ---------------------------------------------------------------- navigation

export type Screen = 'house' | 'board' | 'dossier' | 'city' | 'family' | 'work' | 'seats' | 'law' | 'war' | 'yard' | 'threads' | 'ledger' | 'chronicle' | 'backroom';
/** The story of something the player just did, shown as a letter in the middle of the page. */
export interface StoryLetter { title: string; text: string; art?: string; stamp?: string }
export interface Nav { screen: Screen; person?: number; go: (s: Screen, person?: number) => void; toast: (msg: string) => void; refresh: () => void; tick: number; letter: (l: StoryLetter) => void; epilogue: () => void }
export const NavCtx = createContext<Nav>({ screen: 'house', go: () => {}, toast: () => {}, refresh: () => {}, tick: 0, letter: () => {}, epilogue: () => {} });
export const useNav = () => useContext(NavCtx);

// ---------------------------------------------------------------- nested tooltips

interface Layer { node: ReactNode; x: number; y: number; w: number; h: number }
interface TipApi { open: (level: number, rect: DOMRect, node: ReactNode) => void; leave: (level: number) => void; stay: (level: number) => void; level: number }
const TipCtx = createContext<TipApi | null>(null);

export function TipProvider({ children }: { children: ReactNode }) {
  const [stack, setStack] = useState<Layer[]>([]);
  const timers = useRef<Map<number, number>>(new Map());
  const clear = (level: number) => { const t = timers.current.get(level); if (t) { window.clearTimeout(t); timers.current.delete(level); } };
  const open = useCallback((level: number, rect: DOMRect, node: ReactNode) => {
    for (let l = 0; l <= level; l++) clear(l);
    setStack((s) => [...s.slice(0, level), { node, x: rect.left, y: rect.bottom, w: rect.width, h: rect.height }]);
  }, []);
  const leave = useCallback((level: number) => {
    clear(level);
    timers.current.set(level, window.setTimeout(() => setStack((s) => s.slice(0, level)), 220));
  }, []);
  const stay = useCallback((level: number) => { for (let l = 0; l <= level; l++) clear(l); }, []);
  const api = useMemo(() => ({ open, leave, stay, level: 0 }), [open, leave, stay]);
  useEffect(() => {
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setStack([]); };
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, []);
  return (
    <TipCtx.Provider value={api}>
      {children}
      {stack.map((l, i) => (
        <TipLayer key={i} level={i} layer={l} api={api} />
      ))}
    </TipCtx.Provider>
  );
}

function TipLayer({ level, layer, api }: { level: number; layer: Layer; api: TipApi }) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ left: layer.x, top: layer.y + 6 });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    let left = layer.x, top = layer.y + 6;
    if (left + r.width > window.innerWidth - 8) left = Math.max(8, window.innerWidth - r.width - 8);
    if (top + r.height > window.innerHeight - 8) top = Math.max(8, layer.y - layer.h - r.height - 6);
    setPos({ left, top });
  }, [layer]);
  const inner = useMemo(() => ({ ...api, level: level + 1 }), [api, level]);
  return (
    <div ref={ref} className="tip" role="tooltip" style={pos} onMouseEnter={() => api.stay(level)} onMouseLeave={() => api.leave(level)}>
      <TipCtx.Provider value={inner}>{layer.node}</TipCtx.Provider>
    </div>
  );
}

/** Hover (or focus) to read more. Tips can nest: hover a term inside a tip to open its own. */
export function Hover({ tip, children, className, as = 'span' }: { tip: ReactNode | (() => ReactNode); children: ReactNode; className?: string; as?: 'span' | 'div' | 'g' }) {
  const api = useContext(TipCtx);
  const ref = useRef<Element>(null);
  const show = () => { if (api && ref.current) api.open(api.level, ref.current.getBoundingClientRect(), typeof tip === 'function' ? (tip as () => ReactNode)() : tip); };
  const hide = () => api?.leave(api.level);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => () => api?.leave(api.level), []);
  if (as === 'g') return <g ref={ref as React.RefObject<SVGGElement>} onMouseEnter={show} onMouseLeave={hide}>{children}</g>;
  const Tag = as as 'span';
  return <Tag ref={ref as React.RefObject<HTMLSpanElement>} className={className} onMouseEnter={show} onMouseLeave={hide} onFocus={show} onBlur={hide} tabIndex={className?.includes('term') ? 0 : undefined}>{children}</Tag>;
}

// ---------------------------------------------------------------- folds

/** Which sections the player has folded shut. Remembered between visits, shared by every page that uses the same id. */
let folds: Record<string, 0 | 1> = (() => { try { return JSON.parse(localStorage.getItem('lt-folds') ?? '{}'); } catch { return {}; } })();
const foldListeners = new Set<() => void>();
const subscribeFolds = (f: () => void) => { foldListeners.add(f); return () => { foldListeners.delete(f); }; };
const foldsNow = () => folds;
export function setFolds(ids: string[], shut: boolean) {
  const next = { ...folds };
  for (const id of ids) next[id] = shut ? 1 : 0;
  folds = next;
  try { localStorage.setItem('lt-folds', JSON.stringify(folds)); } catch { /* private mode */ }
  foldListeners.forEach((f) => f());
}

/** A section under a ledger heading that folds shut. Leave interactive things out of `aside`: the heading is itself a button. */
export function Fold({ id, title, aside, shut: dflt = false, tone, children }: { id: string; title: ReactNode; aside?: ReactNode; shut?: boolean; tone?: 'blood' | 'law'; children: ReactNode }) {
  const all = useSyncExternalStore(subscribeFolds, foldsNow);
  const shut = id in all ? all[id] === 1 : dflt;
  return (
    <section className={`fold${shut ? ' shut' : ''}`}>
      <button type="button" className={`tab-label fold-head${tone ? ' ' + tone : ''}`} aria-expanded={!shut} onClick={() => setFolds([id], !shut)}>
        <span><i className="chev" aria-hidden="true" />{title}</span>{aside !== undefined && aside !== null && <span className="aside">{aside}</span>}
      </button>
      {!shut && <div className="fold-body">{children}</div>}
    </section>
  );
}

/** Fold every section in the list, or open them all again. */
export function FoldAll({ ids }: { ids: string[] }) {
  return (
    <div className="foldbar">
      <button type="button" className="plink" onClick={() => setFolds(ids, true)}>Fold all</button>
      <span aria-hidden="true"> · </span>
      <button type="button" className="plink" onClick={() => setFolds(ids, false)}>Open all</button>
    </div>
  );
}

// ---------------------------------------------------------------- glossary

export const GLOSSARY: Record<string, { title: string; body: ReactNode }> = {
  telling: { title: 'The Telling', body: <>At Easter, Christmas, weddings and wakes, the old people retell the family's grievances. Each telling gives the young a little more of the <T k="wound">wound</T>, so a family that tells the story of 1931 every Easter will still want blood in 1975.</> },
  wound: { title: 'Wound', body: <>An insult, a beating, a killed relative, a stolen living. Feeds hatred and the wish for revenge. Heavy wounds pass to children when the holder dies, and live on through <T k="telling">the Telling</T>.</> },
  betrayal: { title: 'Betrayal', body: <>A broken word, a skim found out, a lover taken, a <T k="favour">favour</T> refused. Ruins <T k="trust">trust</T> far faster than anything rebuilds it.</> },
  humiliation: { title: 'Humiliation', body: <>A public slap, being passed over at the table. Weighs more for every witness and for Proud people, and fades at half speed when witnessed.</> },
  bond: { title: 'Bond', body: <>Did time together, stood godfather, fought side by side. Slow to build, very slow to fade.</> },
  debt: { title: 'Debt', body: <>A favour received, a life saved. Feeds gratitude and obligation. See <T k="favour">favours</T>.</> },
  favour: { title: 'Favours', body: <>The real currency. Small, large, or a life debt. A favour owed to your father is owed to the family: debts outlive people. Calling one in is hard to refuse, and a refusal is a <T k="betrayal">betrayal</T>.</> },
  affection: { title: 'Affection', body: <>Do they like you? One of four separate feelings. A man who loves you but doesn't <T k="respect">respect</T> you will defend you at a wedding and undercut you at the table.</> },
  respect: { title: 'Respect', body: <>Do they rate you? Built from standing, cunning and what they've seen you do.</> },
  fear: { title: 'Fear', body: <>Do they think you'd hurt them? A capo who hates you but fears you stays <T k="loyalty">loyal</T> while the fear holds.</> },
  trust: { title: 'Trust', body: <>Do they believe what you say? <T k="betrayal">Betrayal</T> destroys it.</> },
  loyalty: { title: 'Loyalty', body: <>Calculated from all four feelings (<T k="affection">affection</T>, <T k="respect">respect</T>, <T k="fear">fear</T>, <T k="trust">trust</T>) plus self-interest. It decides who warns you, who joins your schemes, and who sells you.</> },
  friend: { title: 'Friends', body: <>A friend is a status, not a feeling. It takes liking, trust and a history together, an offer and an answer, and a man can keep only four. A friend will not plot against you, will tell you what he hears, and works better at your side. It can be lost.</> },
  rival: { title: 'Rivals', body: <>A rival is named, not only disliked: real hatred between two men who are after the same thing. A man keeps two at most. Rivals watch each other closely and will not work in each other's crews. Naming a rival makes no blood by itself.</> },
  grudge: { title: 'Grudge, rival, nemesis', body: <>Hostility climbs in steps. A grudge, then a rival, then, rarely, a <T k="nemesis">nemesis</T>. Each step needs heavier memories.</> },
  nemesis: { title: 'Nemesis', body: <>Each person has at most one. A nemesis has a long plan, a vendetta, that they pursue for years and hand to their children if they die first. A nemesis isn't always a gangster.</> },
  feud: { title: 'Blood feud', body: <>Blood between houses, tracked apart from personal grudges. It ends only four ways: a sit-down with reparations, a marriage, one side's extinction, or a deathbed forgiveness from the elder who carries it.</> },
  intel: { title: 'What you know', body: <>You see a person only through people close to them. Family and friends who trust you are your sources. Without one, their feelings and memories of you are hidden.</> },
  standing: { title: 'Standing', body: <>Weight inside the outfit and on the street. It rises with deeds and favours to the right people, and falls when you are seen to take an insult.</> },
  made: { title: 'Made', body: <>Took the oath. A made man cannot be touched without sanction, and is expected to keep silence.</> },
  rumour: { title: 'Rumour', body: <>News travels through people, and each telling can blur it. Your version of a killing and the street's version may differ, and the street's version is the one that shapes <T k="respect">respect</T>.</> },
};

export function T({ k, children }: { k: string; children?: ReactNode }) {
  const g = GLOSSARY[k];
  if (!g) return <>{children}</>;
  return <Hover className="term" tip={<><h5>{g.title}</h5><div>{g.body}</div></>}>{children ?? g.title}</Hover>;
}

export function TraitChip({ k }: { k: string }) {
  const t = TRAITS[k];
  if (!t) return null;
  return (
    <Hover className={`chip ${t.group}`} tip={<><h5>{t.label}</h5><div>{t.desc}</div><div className="muted small" style={{ marginTop: 4 }}>{groupName(t.group)}{t.skills ? ' · ' + Object.entries(t.skills).map(([s, v]) => `${s} ${v! > 0 ? '+' : ''}${v}`).join(', ') : ''}</div></>}>
      {t.label}
    </Hover>
  );
}
const groupName = (g: string) => ({ temperament: 'Temperament', code: 'Code', vice: 'Vice', background: 'Background', earned: 'Earned over time', inherited: 'Inherited' } as Record<string, string>)[g] ?? g;

// ---------------------------------------------------------------- portraits

function hash(n: number) { let x = (n | 0) ^ 0x9e3779b9; x = Math.imul(x ^ (x >>> 16), 0x85ebca6b); x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35); return ((x ^ (x >>> 16)) >>> 0) / 4294967296; }

/** Halftone press-photograph silhouettes, built from the person's seed. They grey with age. */
export function Portrait({ p, size = 64, x, y }: { p: Pick<PersonRef, 'portraitSeed' | 'sex' | 'age' | 'alive' | 'intel'>; size?: number; x?: number; y?: number }) {
  const s = p.portraitSeed;
  const r = (i: number) => hash(s * 31 + i);
  const unknown = p.intel <= 0;
  const old = p.age >= 58;
  const child = p.age < 14;
  const headRx = (child ? 12 : 15) + r(1) * 3;
  const headRy = headRx * (1.2 + r(2) * 0.12);
  const cx = 50 + (r(3) - 0.5) * 4;
  const headCy = child ? 56 : 50;
  const shoulderW = (child ? 26 : p.sex === 'm' ? 38 : 32) + r(4) * 8;
  const neckY = headCy + headRy - 3;
  const sy = neckY + 10;
  const hat = p.sex === 'm' && !child && r(5) < 0.42 && !unknown;
  const bun = p.sex === 'f' && r(6) < 0.5;
  const tone = unknown ? 'url(#ht-light)' : old ? 'url(#ht-mid)' : 'url(#ht-dark)';
  const body = `M ${cx - shoulderW} 122 C ${cx - shoulderW} ${sy + 8}, ${cx - shoulderW * 0.6} ${sy}, ${cx - 9} ${sy - 2} L ${cx - 7} ${neckY} L ${cx + 7} ${neckY} L ${cx + 9} ${sy - 2} C ${cx + shoulderW * 0.6} ${sy}, ${cx + shoulderW} ${sy + 8}, ${cx + shoulderW} 122 Z`;
  return (
    <svg className="portrait" x={x} y={y} width={size} height={size * 1.2} viewBox="0 0 100 120" aria-hidden="true" style={{ filter: p.alive ? undefined : 'sepia(.5) contrast(.85)' }}>
      <rect width="100" height="120" fill="var(--paper-3)" />
      <rect width="100" height="120" fill="url(#ht-ground)" />
      <path d={body} fill={tone} />
      {p.sex === 'm' && !child && !unknown && <path d={`M ${cx - 6} ${sy - 1} L ${cx} ${sy + 16} L ${cx + 6} ${sy - 1} Z`} fill="var(--paper-3)" />}
      {bun && <circle cx={cx + (r(7) - 0.5) * 6} cy={headCy - headRy + 2} r={headRx * 0.55} fill={tone} />}
      {p.sex === 'f' && !bun && <path d={`M ${cx - headRx - 3} ${headCy + headRy * 0.5} Q ${cx - headRx - 4} ${headCy - headRy - 4} ${cx} ${headCy - headRy - 3} Q ${cx + headRx + 4} ${headCy - headRy - 4} ${cx + headRx + 3} ${headCy + headRy * 0.5} Z`} fill={tone} />}
      <ellipse cx={cx} cy={headCy} rx={headRx} ry={headRy} fill={tone} />
      {hat && <>
        <ellipse cx={cx} cy={headCy - headRy * 0.55} rx={headRx + 9 + r(8) * 3} ry={3.2} fill="url(#ht-dark)" />
        <path d={`M ${cx - headRx + 1} ${headCy - headRy * 0.55} Q ${cx - headRx} ${headCy - headRy - 9} ${cx} ${headCy - headRy - 8} Q ${cx + headRx} ${headCy - headRy - 9} ${cx + headRx - 1} ${headCy - headRy * 0.55} Z`} fill="url(#ht-dark)" />
      </>}
      {unknown && <text x="50" y="62" textAnchor="middle" fontFamily="var(--cond)" fontSize="26" fill="var(--ink-3)">?</text>}
      {!p.alive && <path d="M 72 0 L 100 0 L 100 28 Z" fill="var(--ink)" opacity=".85" />}
    </svg>
  );
}

/** Shared halftone patterns, defined once. */
export function HalftoneDefs() {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
      <defs>
        <pattern id="ht-dark" width="2.6" height="2.6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="2.6" height="2.6" fill="var(--ink-2)" /><circle cx="1.3" cy="1.3" r="1.25" fill="var(--ink)" />
        </pattern>
        <pattern id="ht-mid" width="2.6" height="2.6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <circle cx="1.3" cy="1.3" r="1.05" fill="var(--ink-2)" />
        </pattern>
        <pattern id="ht-light" width="2.6" height="2.6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <circle cx="1.3" cy="1.3" r=".55" fill="var(--ink-3)" />
        </pattern>
        <pattern id="ht-ground" width="2.6" height="2.6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <circle cx="1.3" cy="1.3" r=".38" fill="var(--rule-2)" />
        </pattern>
      </defs>
    </svg>
  );
}

// ---------------------------------------------------------------- people

export function PersonLink({ p, plain }: { p: PersonRef; plain?: boolean }) {
  const nav = useNav();
  const label = p.nick ? <>{p.first} <i>“{p.nick}”</i> {p.last}</> : <>{p.first} {p.last}</>;
  const mark = p.tie && p.alive ? <span className={`tie ${p.tie}`} title={p.tie === 'friend' ? 'Your friend' : 'Your rival'}>{p.tie}</span> : null;
  if (plain) return <>{label}{mark}</>;
  return (
    <><Hover tip={() => <PersonCardTip p={p} />}>
      <button className={`plink ${p.alive ? '' : 'dead'}`} onClick={() => nav.go('dossier', p.id)}>{label}</button>
    </Hover>{mark}</>
  );
}

function PersonCardTip({ p }: { p: PersonRef }) {
  return (
    <div style={{ display: 'flex', gap: 10 }}>
      <Portrait p={p} size={46} />
      <div>
        <h5>{p.first} {p.last}</h5>
        <div className="small">{p.alive ? `${p.age}, ` : `Died ${p.died}. `}{p.role}</div>
        <div className="small muted">The {p.house} house{p.kin ? ` · your ${p.kin}` : ''}{p.tie ? ` · your ${p.tie}` : ''}</div>
        {p.intel <= 0 && <div className="small muted"><i>You know only what the street knows.</i></div>}
      </div>
    </div>
  );
}

export function Meter({ label, value, min = -100, max = 100, tip }: { label: ReactNode; value: number; min?: number; max?: number; tip?: ReactNode }) {
  const span = max - min;
  const zero = ((0 - min) / span) * 100;
  const pos = ((Math.max(min, Math.min(max, value)) - min) / span) * 100;
  const left = Math.min(zero, pos), width = Math.abs(pos - zero);
  const inner = (
    <div className="meter">
      <span className="lab">{label}</span>
      <span className="track">{min < 0 && <span className="mid" />}<span className={`fill ${value < 0 ? 'neg' : ''}`} style={{ left: `${left}%`, width: `${Math.max(1, width)}%` }} /></span>
      <span className="num">{Math.round(value)}</span>
    </div>
  );
  return tip ? <Hover as="div" tip={tip}>{inner}</Hover> : inner;
}

/** Dollars as a ledger writes them: debts in brackets. */
export const money = (n: number) => (n < 0 ? `($${Math.abs(Math.round(n)).toLocaleString()})` : `$${Math.round(n).toLocaleString()}`);

/** Straight quotes to a typesetter's quotes, for the pages that are meant to read like print. */
export function typo(s: string): string {
  return s
    .replace(/(^|[\s(\[\u2014\u2013])"/g, '$1\u201c').replace(/"/g, '\u201d')
    .replace(/(^|[\s(\[\u2014\u2013])'/g, '$1\u2018').replace(/'/g, '\u2019');
}
const escRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Writing with the names in it placed: the first time a person is named, a small stamp says who he is to you. `seen` is shared
 *  by the paragraphs of one piece, so each person is placed once. */
export function Named({ text, who, seen, fmt = (s: string) => s }: { text: string; who?: NamedRef[]; seen?: Set<number>; fmt?: (s: string) => string }) {
  const t = fmt(text);
  if (!who?.length) return <>{t}</>;
  const pairs = who.flatMap((x) => x.match.map((m) => [fmt(m), x] as const)).sort((a, b) => b[0].length - a[0].length);
  const re = new RegExp(`(?<![\\p{L}])(${pairs.map(([m]) => escRe(m)).join('|')})(?![\\p{L}])`, 'gu');
  const placed = seen ?? new Set<number>();
  const out: ReactNode[] = [];
  let last = 0, k = 0;
  for (let m = re.exec(t); m; m = re.exec(t)) {
    const hit = pairs.find(([s]) => s === m[1])?.[1];
    out.push(t.slice(last, m.index), m[1]);
    if (hit && !placed.has(hit.id)) { placed.add(hit.id); out.push(<span key={k++} className="wtag" title={`${hit.name}: ${hit.tag}`}>{hit.tag}</span>); }
    last = m.index + m[1].length;
  }
  out.push(t.slice(last));
  return <>{out}</>;
}

export function Loading({ what = 'Fetching the file' }: { what?: string }) { return <div className="loading">{what}…</div>; }
