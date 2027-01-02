import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import type { CastRow, TradeView, PersonRef, DeadRow } from '../sim/viewtypes';
import type { NamedRef } from '../sim/who';
import { TRAITS } from '../sim/data/traits';
import { HOODS } from '../sim/data/places';

// ---------------------------------------------------------------- navigation

export type Screen = 'house' | 'board' | 'dossier' | 'city' | 'rackets' | 'family' | 'work' | 'seats' | 'law' | 'war' | 'yard' | 'threads' | 'ledger' | 'chronicle' | 'backroom' | 'mywars' | 'shop' | 'books' | 'practice' | 'living' | 'firm' | 'day' | 'chairs' | 'outfits' | 'town' | 'own';
/** The story of something the player just did, shown as a letter in the middle of the page. */
export interface StoryLetter { title: string; text: string; art?: string; stamp?: string }
export interface Nav { screen: Screen; person?: number; /** `at` says where on the page the link leads, by the names of a tab, a fold, or both: see `useSpot` */ go: (s: Screen, person?: number, at?: string[]) => void; spot?: string[]; toast: (msg: string) => void; refresh: () => void; tick: number; letter: (l: StoryLetter) => void; epilogue: () => void; /** opens the file on a big score */ score: (job: number) => void;
  /** opens the street map on a neighbourhood, on one of its places if `venue` is given, and on one of its signs if `mark` is */
  map: (hood: number, venue?: number, mark?: string) => void; mapTo?: { hood: number; venue?: number; mark?: string; n: number };
  /** The menu's name for the page that is open, and the way back to the one whose link led here. */
  title?: string; back?: { label: string; go: () => void };
  /** The pages by the names that writing calls them. */
  pages?: PageName[] }
export interface PageName { name: string; key: Screen; at?: string[] }
export const NavCtx = createContext<Nav>({ screen: 'house', go: () => {}, toast: () => {}, refresh: () => {}, tick: 0, letter: () => {}, epilogue: () => {}, score: () => {}, map: () => {} });
export const useNav = () => useContext(NavCtx);
/** A page with tabs hands over the names of them here, and opens on the one that a link leads to, once. A `Fold` sees to itself. */
export function useSpot<K extends string>(tabs: readonly K[], set: (tab: K) => void) {
  const { spot } = useNav();
  useEffect(() => {
    const k = tabs.find((t) => spot?.includes(t));
    if (!k) return;
    spot!.splice(spot!.indexOf(k), 1);
    set(k);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spot, tabs.join()]);
}

// ---------------------------------------------------------------- nested tooltips

interface Layer { node: ReactNode; from: Element; x: number; y: number; w: number; h: number }
interface TipApi { open: (level: number, from: Element, node: ReactNode) => void; gone: (level: number, from: Element) => void; leave: (level: number) => void; stay: (level: number) => void; level: number }
const TipCtx = createContext<TipApi | null>(null);

export function TipProvider({ children }: { children: ReactNode }) {
  const [stack, setStack] = useState<Layer[]>([]);
  const timers = useRef<Map<number, number>>(new Map());
  const clear = (level: number) => { const t = timers.current.get(level); if (t) { window.clearTimeout(t); timers.current.delete(level); } };
  const open = useCallback((level: number, from: Element, node: ReactNode) => {
    for (let l = 0; l <= level; l++) clear(l);
    const rect = from.getBoundingClientRect();
    setStack((s) => [...s.slice(0, level), { node, from, x: rect.left, y: rect.bottom, w: rect.width, h: rect.height }]);
  }, []);
  // whatever it was explaining has left the page, and it goes too
  const gone = useCallback((level: number, from: Element) => setStack((s) => (s[level]?.from === from ? s.slice(0, level) : s)), []);
  const leave = useCallback((level: number) => {
    if (noHover()) return; // a phone sends no honest leave: a tap elsewhere closes it (below)
    clear(level);
    timers.current.set(level, window.setTimeout(() => setStack((s) => s.slice(0, level)), 220));
  }, []);
  const stay = useCallback((level: number) => { for (let l = 0; l <= level; l++) clear(l); }, []);
  const api = useMemo(() => ({ open, gone, leave, stay, level: 0 }), [open, gone, leave, stay]);
  useEffect(() => {
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setStack([]); };
    // On a phone there is no hover: a tap opens a helper (see Hover), and a tap anywhere else closes it.
    const away = (e: PointerEvent) => { if (!(e.target as Element | null)?.closest?.('.tip, .term, .chip')) setStack([]); };
    window.addEventListener('keydown', esc);
    // It stands where the word was, so it goes when the page moves from under it.
    const moved = (e: Event) => { if (noHover() && !(e.target as Element | null)?.closest?.('.tip')) setStack([]); };
    window.addEventListener('pointerdown', away);
    window.addEventListener('scroll', moved, { capture: true, passive: true });
    return () => { window.removeEventListener('keydown', esc); window.removeEventListener('pointerdown', away); window.removeEventListener('scroll', moved, true); };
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

/** True on a phone or tablet, where there is no hover and a tap has to do the job. */
export const noHover = () => typeof window !== 'undefined' && !!window.matchMedia?.('(hover: none)').matches;

/** A helper: hover (or focus, or tap on a phone) to read more. A bare `Hover` is drawn with the dotted underline (class `term`) so the
 *  player can see it is there; pass your own `className` (a `chip`, say) to draw it another way, or `as="g"` for SVG. Tips can nest:
 *  hover a term inside a tip to open its own. For a glossary word use `<T k="...">`; for a one-off explanation use `<Hover tip="...">`. */
export function Hover({ tip, children, className, as = 'span' }: { tip: ReactNode | (() => ReactNode); children: ReactNode; className?: string; as?: 'span' | 'div' | 'g' }) {
  const api = useContext(TipCtx);
  const ref = useRef<Element>(null);
  const show = () => { if (api && ref.current) api.open(api.level, ref.current, typeof tip === 'function' ? (tip as () => ReactNode)() : tip); };
  const hide = () => api?.leave(api.level);
  // a tap puts the focus on whatever was tapped. That is not somebody asking what it means: `tap` is, and so is the Tab key
  const focus = (e: React.FocusEvent) => { if (!noHover() || (e.target as Element).matches(':focus-visible')) show(); };
  // A tap opens it, unless it is the name on a button: then the button is pressed, and holding a finger on it opens the helper.
  const pressed = (e: React.MouseEvent) => !!(e.currentTarget as Element).parentElement?.closest('button, a, summary, label');
  const tap = (e: React.MouseEvent) => { if (noHover() && !pressed(e)) { e.stopPropagation(); e.preventDefault(); show(); } };
  const hold = (e: React.MouseEvent) => { if (noHover()) { e.preventDefault(); show(); } };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { const el = ref.current; return () => { if (el) api?.gone(api.level, el); }; }, []);
  if (as === 'g') return <g ref={ref as React.RefObject<SVGGElement>} onMouseEnter={show} onMouseLeave={hide}>{children}</g>;
  const Tag = as as 'span';
  const cls = className ?? (as === 'span' ? 'term' : undefined);
  return <Tag ref={ref as React.RefObject<HTMLSpanElement>} className={cls} onMouseEnter={show} onMouseLeave={hide} onFocus={focus} onBlur={hide} onClick={as === 'span' && cls && (cls.includes('term') || cls.includes('chip')) ? tap : undefined} onContextMenu={hold} tabIndex={cls && (cls.includes('term') || cls.includes('chip')) ? 0 : undefined}>{children}</Tag>;
}

// ---------------------------------------------------------------- sheets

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

const MOVES = ['wheel', 'touchmove', 'keydown', 'pointerdown'] as const;
/** Brings something to the top of the page, and keeps it there for the second that the rest of the page takes to come in, unless the player moves first. */
function landOn(el: HTMLElement) {
  const here = () => el.scrollIntoView({ block: 'start' }), grown = new ResizeObserver(here);
  const off = () => { grown.disconnect(); window.clearTimeout(late); for (const m of MOVES) window.removeEventListener(m, off); };
  const late = window.setTimeout(off, 1200);
  for (const m of MOVES) window.addEventListener(m, off, { passive: true });
  grown.observe(el);
  if (el.parentElement) grown.observe(el.parentElement);
  here();
}
/** Brings a part of the page into view, once, when a link leads to it by name. `open` is whatever has to be done first. */
function useLanding<E extends HTMLElement>(id: string, open?: () => void) {
  const { spot } = useNav(), box = useRef<E>(null);
  useEffect(() => {
    const i = spot?.indexOf(id) ?? -1;
    if (i < 0) return;
    spot!.splice(i, 1);
    open?.();
    if (box.current) landOn(box.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spot, id]);
  return box;
}
/** A heading that a link can lead to. A `Fold` is one too. */
export const Landing = ({ id, children }: { id: string; children: ReactNode }) => <div ref={useLanding<HTMLDivElement>(id)} className="tab-label landing">{children}</div>;

/** A section under a ledger heading that folds shut. Leave interactive things out of `aside`: the heading is itself a button. A link that
 *  leads to it opens it, and brings it into view once. */
export function Fold({ id, title, aside, shut: dflt = false, tone, children }: { id: string; title: ReactNode; aside?: ReactNode; shut?: boolean; tone?: 'blood' | 'law'; children: ReactNode }) {
  const all = useSyncExternalStore(subscribeFolds, foldsNow);
  const shut = id in all ? all[id] === 1 : dflt, box = useLanding<HTMLElement>(id, () => setFolds([id], false));
  return (
    <section ref={box} className={`fold${shut ? ' shut' : ''}`}>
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
  connected: { title: 'Connected guy', body: <>Somebody from the neighbourhood who works in one of your places for a wage. He is not in the outfit, so he is not on the chart and doesn't count towards your crew. He is with you, though, and the street knows it: if somebody hits him you're expected to do something, and what he owes becomes your business. If he's arrested he can only tell what he saw from his post, unless he used to be your <b>deniable</b>. Then he remembers that work too, and he can't go back to it.</> },
  thelist: { title: 'On a list', body: <>Nobody is made anything on the day that it's asked for. A name goes on a list, and in a couple of months the list is read out. Until then you can leave it to the record, have somebody speak up, or pay whoever keeps it. Somebody who is passed over can try again in about a year.</> },
  trades: { title: 'Trades', body: <>What a man can do. Jobs ask for nine trades by name: a driver, a locks man, a bookkeeper. A man holds up to five, and is able, good or a master at each. Nobody is born with one. He gets it by doing the work, minding a place that runs on it, being taught, or paying for lessons.</> },
  righthand: { title: 'Right hand', body: <>A soldier like any other, except that a man's serious orders go through him. The one who does the work heard it from the right hand and can only name the right hand. He gets a little <T k="standing">standing</T> for each one he carries. He can also <T k="cannameyou">name</T> the man he carries for, and nobody else can. A capo names one, changes him or does without in a day, on his own say.</> },
  cannameyou: { title: 'Who can name you', body: <>A man can tell the law about work he was on with you, and about anything you gave him the word for. He can only name the one who spoke to him. If you told Sal, and Sal told Joe, Joe names Sal, and only Sal names you. It is worth less every year, and nothing after seven.</> },
  chain: { title: 'Up the chain', body: <>When a man who did a thing starts talking, the case goes from him to whoever gave him the word, and then to whoever told that one. It climbs one man at a time, and each has to be turned. Take a man out of the middle and it stops there. After the Enterprise Act of 1970, and for certain by the 1980s, the law can charge the family as a whole, and stopping it halfway no longer saves a boss.</> },
  muddle: { title: 'Passed on wrong', body: <>The chance the order reaches the man who does it as something else: the wrong night, the wrong door. The work may still get done, but loudly. A cunning man passes on what he was told. A slow one, or a drinker, improves it.</> },
  carrying: { title: 'Doing your years', body: <>He swore it was his own idea and went to prison for it. You keep his family while he is in. Miss three months running and he remembers whose idea it was.</> },
  telling: { title: 'The Telling', body: <>At Easter, Christmas, weddings and wakes, the old people retell the family's grievances. Each telling gives the young a little more of the <T k="wound">wound</T>, so a family that tells the story of 1931 every Easter will still want blood in 1975.</> },
  keptout: { title: 'Out of the life', body: <>Nobody at the club will ask them in. You still can, once you are a soldier or higher: open their page and ask them to come and work for you. A student gives up school for it. Your own blood will even leave a law practice, but it takes more: a good evening first, or something done to the family. If a parent had them let go, that parent will hold it against you.</> },
  wound: { title: 'Wound', body: <>An insult, a beating, a killed relative, a stolen living. Feeds hatred and the wish for revenge. Heavy wounds pass to children when the holder dies, and live on through <T k="telling">the Telling</T>.</> },
  betrayal: { title: 'Betrayal', body: <>A broken word, a skim found out, a lover taken, a <T k="favour">favour</T> refused. Ruins <T k="trust">trust</T> far faster than anything rebuilds it.</> },
  humiliation: { title: 'Humiliation', body: <>A public slap, being passed over at the table. Weighs more for every witness and for Proud people, and fades at half speed when witnessed.</> },
  bond: { title: 'Bond', body: <>Did time together, stood godfather, fought side by side. Slow to build, very slow to fade.</> },
  debt: { title: 'Debt', body: <>A favour received, a life saved. Feeds gratitude and obligation. See <T k="favour">favours</T>.</> },
  favour: { title: 'Favours', body: <>Somebody is in trouble, somebody else puts it right, and now one owes the other. That is the only way a debt begins, and nobody owes for a thing he did not agree to. One stands between two people at a time: small, large, or a life. It buys one thing, and what it can buy depends on who he is. A man calls in his own debts, and when he is dead his house does. A small one is stale after five years. Refusing one is a <T k="betrayal">betrayal</T>.</> },
  affection: { title: 'Affection', body: <>Do they like you? One of four separate feelings. A man who loves you but doesn't <T k="respect">respect</T> you will defend you at a wedding and undercut you at the table.</> },
  respect: { title: 'Respect', body: <>Do they rate you? Built from standing, cunning and what they've seen you do.</> },
  fear: { title: 'Fear', body: <>Do they think you'd hurt them? A capo who hates you but fears you stays <T k="loyalty">loyal</T> while the fear holds.</> },
  trust: { title: 'Trust', body: <>Do they believe what you say? <T k="betrayal">Betrayal</T> destroys it.</> },
  loyalty: { title: 'Loyalty', body: <>Calculated from all four feelings (<T k="affection">affection</T>, <T k="respect">respect</T>, <T k="fear">fear</T>, <T k="trust">trust</T>) plus self-interest. It decides who warns you, who joins your schemes, and who sells you.</> },
  friend: { title: 'Friends', body: <>A friend is a status, not a feeling. It takes liking, trust and a history together, an offer and an answer, and a man can keep only four. A friend will not plot against you, will tell you what he hears, and works better at your side. It can be lost.</> },
  rival: { title: 'Rivals', body: <>A rival is named, not only disliked: real hatred between two men who are after the same thing. A man keeps two at most. Rivals watch each other closely and will not work in each other's crews. Naming a rival makes no blood by itself.</> },
  grudge: { title: 'Grudge, rival, nemesis', body: <>Hostility climbs in steps. A grudge, then a rival, then, rarely, a <T k="nemesis">nemesis</T>. Each step needs heavier memories.</> },
  nemesis: { title: 'Nemesis', body: <>Each person has at most one. A nemesis has a long plan, a vendetta, that they pursue for years and hand to their children if they die first. A nemesis isn't always a gangster.</> },
  liking: { title: 'Respect', body: <>How well a neighbourhood likes and trusts your outfit. This is the one book the game keeps for liking and respect. Coal, feasts and honest dealing raise it; violence and shakedowns lower it.</> },
  dread: { title: 'Fear', body: <>How much a neighbourhood dreads your outfit. It builds from violence and from the word going round. It keeps the street paying, and costs you its good opinion.</> },
  feud: { title: 'Blood feud', body: <>Blood between houses, tracked apart from personal grudges. It ends only four ways: a sit-down with reparations, a marriage, one side's extinction, or a deathbed forgiveness from the elder who carries it.</> },
  intel: { title: 'What you know', body: <>You see a person only through people close to them. Family and friends who trust you are your sources. Without one, their feelings and memories of you are hidden.</> },
  pitboss: { title: 'Pit boss', body: <>A <T k="connected">connected guy</T> who runs one of your places from day to day. His <T k="acumen">head for money</T> is used and not yours, he's there when you are out on a job or locked up, and if the law comes it finds him. The place stays yours and so does your share of it. He is paid 8% of the take. He can also be given orders and left to make every choice himself.</> },
  wantscorner: { title: 'Wants', body: <>Somebody who has come to see you, or something that won't wait for ever. The date is the last day of it, and you get a second letter before then.</> },
  wantsracket: { title: 'What was asked for', body: <>Somebody who works in one of your rackets needs something from you: the police moved on, another pair of hands, a doctor's bill. See to it and they think better of you, and the place is the better for it. Let the day go by and they're sore, and whatever it was gets worse.</> },
  realfront: { title: 'A front and a back', body: <>A real shop at the front, and the racket behind it. A busy shop with a good name hides a good part of the heat. If the back is raided, the shop loses people and some of its name, and the raid is marked on its licence. Three marks in six years, and you lose the shop.</> },
  inhand: { title: 'In hand', body: <>Most places tick over: a man minds them and the money comes. A place in hand is run by you, down to who it is for, who stands on the door, how the trade is worked and what is built into it, and there is no limit to that. Run well, it can take two or three times what it did, though it draws more <T k="heat">heat</T> as well. You can keep three in hand, and up to six with a good <T k="acumen">head for money</T> and years of it behind you. Two places on one <T k="supplyline">supply line</T> count as one.</> },
  supplyline: { title: 'A supply line', body: <>Your places in a row, where each one sends the next something that it can use: whisky to a card room, a man who lost to a man who lends. What every joint is worth is added to every place on the line, in dollars, shared evenly, so the envelope from the shops can earn like the card game beside it. Two places on a line take up one place's worth of what you can keep <T k="inhand">in hand</T>. A joint is worth more with somebody good to take things across, the right room at either end, a busy place to send from, and two years without a break. Protection looks after the rest: what you build into it adds twice as much to every other place on the line. If the police come through one door, they follow it to the next. Some trades, in the right order, make a line that people have a name for. That is worth more again, more for a longer one, and each has something that only it can do.</> },
  steward: { title: 'Running a house', body: <>Learned by doing it. A man goes from green to able, good and master over about five years, sooner with a good <T k="acumen">head for money</T> and sooner beside a master. Each step adds 3% to a place in hand, wears it out more slowly and brings people back faster. He also settles into a way of his own: a careful bookkeeper, a natural host, or a man who lets things slide.</> },
  hisway: { title: 'His way', body: <>The man who minds the place makes every choice about it himself, and pays for it out of the takings. He gets between 35% and 65% of what you could get out of it, going by how good he is at <T k="steward">running a house</T>. It costs you no attention, so any number of places can be run this way.</> },
  acumen: { title: 'Head for money', body: <>The skill that runs a racket. It sets how many places a man can mind (one if he is hopeless, two for most, three for a good head, four for a master, and one more for each step up: senior associate, soldier, capo, underboss or consigliere, then boss) and how much of each place's take he actually brings in. A master brings in about half as much again from the same counter as a middling man, and a hopeless one loses a third of it. Men picked by the underboss or the consigliere hold one place, or two in an outfit of 40, whatever their head for money, and bring in a fifth more from it. Bookkeeping, a good education and a greedy streak all raise it.</> },
  rackets: { title: 'Rackets', body: <>Each place hosts one racket: numbers, a book, protection, loans and the rest. What it pays depends on the racket, how big the place is (small, middling, big), how well off the neighbourhood is, the heat on it, and above all who minds it: his head for money lifts the take, his discretion keeps the heat off, and his nerve helps hold the place if someone moves on it.</> },
  heat: { title: 'Heat', body: <>How much the law is looking at a place. Heat cuts what it earns, and it builds faster under a man who talks. Quiet men draw less.</> },
  juice: { title: 'Juice', body: <>Your standing inside. You earn it by doing things that could go wrong, and the same thing twice in a season earns less. It fades if you don't keep it up, it can be lost, and there are things in there that you can only get by spending it.</> },
  standing: { title: 'Standing', body: <>Weight inside the outfit and on the street. It rises with deeds and favours to the right people, and falls when you are seen to take an insult.</> },
  made: { title: 'Made', body: <>Took the oath. A made man cannot be touched without sanction, and is expected to keep silence. To be made you need five things: a name on the street (standing), something they can point to (a kill, three clean jobs, time inside without talking, or a fearsome reputation), a made man to put your name up, your years served (two or three; nobody is made under 21), and the books open.</> },
  career: { title: 'A career', body: <>Every step up or down a man's life has taken, with the reason the game really used when it was decided: who was in line, who spoke for him, which seat fell empty. Steps from before the game began writing them down show no reason. Rises that owe something to quiet work stay out of it until you know the man through and through, or it comes out.</> },
  careerGap: { title: 'Not written down', body: <>This save began before careers were recorded, so the page works out what it can from the man's record. The date or the reason of this step was never kept, and the page will not guess at it.</> },
  sly: { title: 'Getting on quietly', body: <>Some men want the next chair and never raise a hand for it. They flatter the boss, take the credit for another man's job, put a story in the boss's ear, or make a telephone call. Each trick that stays hidden helps when a seat is given out, for about four years. One that comes out costs him <T k="standing">standing</T> and <T k="trust">trust</T>.</> },
  mask: { title: 'What he hides', body: <>Two-faced men and cowards do not wear a sign. You find out when one is caught at it, when somebody who knows him tells you, or when you know everything there is to know about him.</> },
  nature: { title: 'His nature', body: <>One to three things a man is born with, and what life has added. Two men alike in nature warm to each other and opposites grate, except that two proud, ambitious, envious or two-faced men can't stand each other.</> },
  boss: { title: 'Boss', body: <>The head of an outfit. When he dies or steps down, the chair goes to a man from the top table, the <T k="underboss">underboss</T>, the <T k="consigliere">consigliere</T> or a <T k="capo">capo</T>, by the votes of the <T k="made">made</T> men.</> },
  underboss: { title: 'Underboss', body: <>Second at the table. He has the strongest claim to the chair when the boss goes, though the made men decide. The seat is filled from the capos, then the <T k="consigliere">consigliere</T>, then the picked men (the Button Men and the Bag Men) of good standing. A plain soldier is never made underboss, except one of very high standing when nobody else qualifies. If there is nobody, the seat stays empty.</> },
  consigliere: { title: 'Consigliere', body: <>The counsellor at the table, a seat for a made man, taken from the <T k="capo">capos</T> or the <T k="soldier">soldiers</T>. He can stand for the chair, with less pull than the <T k="underboss">underboss</T>.</> },
  capo: { title: 'Capo', body: <>A captain. He runs a crew of <T k="soldier">soldiers</T> and <T k="associate">associates</T>. A new capo is picked from the soldiers, and a man who has put his name up is preferred.</> },
  soldier: { title: 'Soldier', body: <>A <T k="made">made</T> man of a family, and one of the men in a <T k="capo">capo</T>'s crew. The capos are picked from them.</> },
  associate: { title: 'Associate', body: <>Works with the outfit without having taken the oath. A soldier vouches for him and takes a cut. He is the next man to be <T k="made">made</T>.</> },
  outfit: { title: 'Outfit', body: <>A gang or a family: the men under one boss, the places they hold and the money that moves between them.</> },
  kickup: { title: 'Kick-up', body: <>The share of what a racket or a job earns, once the man who minds it has taken his cut, that goes up to the family's stash. The capo's cut comes out of what is left. The boss can raise or lower it, and the capos notice.</> },
  commission: { title: 'The Commission', body: <>The city's major families at one table, from 1931. It votes on the books, on narcotics, on seats, on wars between its members, and on the death of a boss who broke its one rule.</> },
  calls: { title: 'Who wants something', body: <>The people who are waiting on you: the ones you pay, the ones you owe, and anybody near enough to ask. The number beside the page's name is how many. It turns red when one of them can't wait much longer.</> },
  wantsarrest: { title: 'Short of an arrest', body: <>Downtown counts arrests, and his count is short. Bring him one and he trusts you more, and if he was desperate he owes you. Leave him short and he goes looking for a door to kick in. It may be one of yours.</> },
  wantsoffice: { title: 'Something to see to', body: <>See to it before the day and he thinks better of you. If you owed him, that squares it. If you didn't pay him already, he owes you one. Let the day go by and he remembers, and more so if you pay him or owe him.</> },
  wantsman: { title: 'What he asked for', body: <>A man inside is asking you for one thing. See to it and he remembers who did. Let the day go by and he remembers that, and a man with a grievance is the one the District Attorney goes to see. If you owed him, this squares it.</> },
  yourmen: { title: 'Your men', body: <>The ones who will look to you: your family, your friends, your crew, the men you brought in, and anybody doing time on your account. If you run the outfit, it is everybody in it. The rest of your outfit's men are listed, but they ask somebody else.</> },
  keyholders: { title: 'Who holds the keys', body: <>The warden, the captain of the guard and the parole board. One who takes your envelope keeps your men safer every month, can be asked for things, and turns some of what your men want into a word instead of a price.</> },
  parole: { title: 'Parole', body: <>The board hears you once a third of the sentence is behind you. From then on you can work on it in the visiting room or the library, with a letter, a lawyer and a word from outside. If it says no, it's six months before it hears you again.</> },
  screws: { title: 'The guards', body: <>The men who walk the doors. One on your side counts for your outfit where he walks: your people carry more weight there and are watched less. Some can't be bought, and some are bought already.</> },
  guard: { title: 'Guard', body: <>How much he holds back. While it stands high he raises nothing of his own and a request is less likely to go well. It comes down as the talk goes well.</> },
  temper: { title: 'Temper', body: <>How sore he is. The higher it stands, the worse a request goes.</> },
  whosin: { title: 'Who\'s in this', body: <>Everybody who is named here is real and lives in the city. Click a name for his page: what he does, who he runs with, and what he thinks of you. Do somebody a good turn and he remembers it, and so does the relative that it was for, which makes him easier to bring in. If a relative isn't named, he's only passing through and there's nobody to look up.</> },
  rumour: { title: 'Rumour', body: <>News travels through people, and each telling can blur it. Your version of a killing and the street's version may differ, and the street's version is the one that shapes <T k="respect">respect</T>.</> },
};

export function T({ k, children }: { k: string; children?: ReactNode }) {
  const g = GLOSSARY[k];
  if (!g) return <>{children}</>;
  return <Hover className="term" tip={<><h5>{g.title}</h5><div>{g.body}</div></>}>{children ?? g.title}</Hover>;
}

/** A line in which some words have a helper: `terms` is the word, and its name in the glossary. Each is marked once. */
export function Worded({ text, terms = {} }: { text: string; terms?: Record<string, string> }) {
  const words = Object.keys(terms).filter((x) => GLOSSARY[terms[x]]), left = new Set(words);
  if (!words.length) return <>{text}</>;
  return <>{text.split(new RegExp(`(?<![\\p{L}])(${words.map(escRe).join('|')})(?![\\p{L}])`, 'u')).map((x, i) => (left.delete(x) ? <T key={i} k={terms[x]}>{x}</T> : x))}</>;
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
const LEVEL_WORD = ['Learning', 'Able', 'Good', 'Master'];
const cap1 = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** Three pips: how good a man is at a trade. */
export function Pips({ level }: { level: number }) {
  return <span className="pips" role="img" aria-label={LEVEL_WORD[level]}>{[1, 2, 3].map((n) => <i key={n} className={n <= level ? 'on' : ''} />)}</span>;
}
export function TradeRow({ k }: { k: TradeView }) {
  return (
    <div className="trade-row">
      <Hover className="chip" tip={<><h5>{k.name}</h5><div>{k.use}</div><div className="muted small" style={{ marginTop: 4 }}>{k.next ? `Practice: ${k.practice} of the ${k.next} it takes to be ${LEVEL_WORD[k.level + 1].toLowerCase()}. ` : ''}Each step up adds a point of {k.skill}.</div></>}>{k.name}</Hover>
      <span className="small"><Pips level={k.level} /> {LEVEL_WORD[k.level]} <span className="muted">· {typo(k.from)}</span></span>
    </div>
  );
}
export { cap1 };
const groupName = (g: string) => ({ temperament: 'Temperament', code: 'Code', vice: 'Vice', background: 'Background', earned: 'Earned over time', inherited: 'Inherited' } as Record<string, string>)[g] ?? g;

// ---------------------------------------------------------------- portraits

import { Name, PersonRow } from './people';
import { Portrait } from './portrait';
import type { Frame, Mood } from '../sim/face';
export { Portrait, EngravingDefs };

const LOOKS: Record<Mood, { at: string; rest: string }> = {
  calm: { at: 'gives nothing away', rest: 'gives nothing away' },
  easy: { at: 'is easy with you', rest: 'has an easy face' },
  warm: { at: 'is glad to see you', rest: 'has a warm face' },
  respect: { at: 'gives you full attention', rest: 'listens closely' },
  wary: { at: 'is wary of you', rest: 'looks wary' },
  uneasy: { at: 'is uneasy with you', rest: 'looks uneasy' },
  afraid: { at: 'is afraid of you', rest: 'looks afraid' },
  contempt: { at: 'looks down on you', rest: 'looks down on people' },
  hard: { at: 'is hard with you', rest: 'has a hard face' },
  sly: { at: 'is amused by you', rest: 'has a sly face' },
  haughty: { at: 'looks past you', rest: 'has a proud face' },
  angry: { at: 'is angry with you', rest: 'looks angry' },
  hate: { at: 'hates the sight of you', rest: 'looks full of hate' },
  grief: { at: 'is in mourning', rest: 'is in mourning' },
};
const FRAMES: Record<Frame, { what: string; why: string }> = {
  mugshot: { what: 'A police photograph', why: 'You know this one mostly by the record, so the picture you have is the one the police took. Get to know them better and you will see them as their friends do.' },
  wedding: { what: 'A wedding picture', why: 'Married within the last year. This is the picture on the piano.' },
  press: { what: 'Cut from the newspaper', why: 'A public name, and you do not know them well. This is the picture the city sees. Get to know them better and you will have a truer one.' },
  funeral: { what: 'The card from the funeral', why: 'Dead. The family had these printed, with a black edge.' },
};

/** The words under a portrait: how the person looks at the player. */
export function LookLine({ p }: { p: PersonRef }) {
  const m = p.face?.mood;
  if (!m || !p.alive) return null;
  const to = !!p.face?.toYou;
  return (
    <div className="small ink2 look-line">
      {p.sex === 'f' ? 'She' : 'He'}{' '}
      <Hover tip={<><h5>The look on a face</h5><div>{to
        ? 'This is meant for you. The face follows what is felt about you: affection, respect, fear, trust and old injuries. Do a favour or give offence, and it changes.'
        : 'This is only how the face sits at rest. It shows a feeling about you when there is one strong enough to show, and when you know the person well enough to read it.'}</div></>}>{to ? LOOKS[m].at : LOOKS[m].rest}</Hover>.
    </div>
  );
}

/** Where the picture came from, when nobody sat for it. */
export function FrameLine({ p }: { p: PersonRef }) {
  const f = p.face?.frame && FRAMES[p.face.frame];
  return f ? <div className="small muted"><Hover tip={<><h5>{f.what}</h5><div>{f.why}</div></>}>{f.what}</Hover></div> : null;
}
import { EngravingDefs } from './portrait';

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

/** A ledger of the dead: who, when, and where and how he went. */
export function DeadList({ rows, empty }: { rows: DeadRow[]; empty?: string }) {
  if (!rows.length) return empty ? <div className="muted small">{empty}</div> : null;
  return <>{rows.map((r, i) => <PersonRow key={`${r.ref.id}-${i}`} p={r.ref} face={false} note={r.ref.role} line={`${cap1(r.how)}.`} end={r.date} />)}</>;
}

export const PersonLink = ({ p, plain, as }: { p: PersonRef; plain?: boolean; as?: string }) => <Name p={p} as={as} flat={plain} />;

/** A sentence that names somebody, with the first mention of him made into the way to his page. */
export function Linked({ text, p }: { text: string; p?: PersonRef }) {
  if (!p) return <PlacedText text={text} />;
  const at = text.search(new RegExp(`(?<![\\p{L}])${escRe(p.first)}(?![\\p{L}])`, 'u'));
  if (at < 0) return <><PlacedText text={text} /> <PersonLink p={p} /></>;
  const full = text.startsWith(`${p.first} ${p.last}`, at) ? `${p.first} ${p.last}` : p.first;
  return <><PlacedText text={text.slice(0, at)} /><PersonLink p={p} as={full} /><PlacedText text={text.slice(at + full.length)} /></>;
}

// ---------------------------------------------------------------- places

/** A place that stands somewhere in the city: a shop, a club, a pier. */
export interface PlaceRow { id: number; name: string; hood: number; hoodName: string; kind: string; street: string }
const HOOD_ID = new Map(HOODS.map((h, i) => [h.name.toLowerCase(), i]));
const hoodNamed = (s: string) => HOOD_ID.get(s.toLowerCase()) ?? HOOD_ID.get(s.toLowerCase().replace(/^the /, ''));

interface PlaceList { rows: PlaceRow[] }
export const PlacesCtx = createContext<PlaceList>({ rows: [] });

/** A name of a neighbourhood or a place, made into the way to it on the street map. */
export function PlaceLink({ hood, venue, children }: { hood: number; venue?: PlaceRow; children: ReactNode }) {
  const nav = useNav();
  const h = HOODS[hood];
  if (!h) return <>{children}</>;
  const tip = venue
    ? <><h5>{venue.name.charAt(0).toUpperCase() + venue.name.slice(1)}</h5><div className="small">On {venue.street}, in {h.name} ({h.borough}).</div></>
    : <><h5>{h.name}</h5><div className="small">{h.borough}{h.docks ? ', the docks' : ''}{h.night ? ', nightlife' : ''}.</div></>;
  return <Hover className="placelink" tip={tip}><button type="button" className="plink place-link" onClick={() => nav.map(hood, venue?.id)}>{children}</button></Hover>;
}

/** A neighbourhood, named by its name only (a dossier says where a man lives). */
export function HoodLink({ name }: { name: string }) {
  const id = hoodNamed(name);
  return id === undefined ? <>{name}</> : <PlaceLink hood={id}>{name}</PlaceLink>;
}

/** Plain writing with every page, every neighbourhood and every place the player can know of made into the way to it. */
export function PlacedText({ text }: { text: string }) {
  if (!BLANK.test(text)) return <Pages text={text} />;
  return <>{text.split(/(_{4,})/).map((s, i) => (i % 2 ? <T key={i} k="blank">{s}</T> : <Pages key={i} text={s} />))}</>;
}
/** A page is meant only where the writing says so ("on The Work", "The Work page, under Trades"): the Department is also a lot of policemen. */
function Pages({ text }: { text: string }) {
  const { pages, go } = useNav();
  const re = useMemo(() => (pages?.length ? new RegExp(`(?<=\\b(?:on|under|see|of|called|at) )(${pages.map((p) => escRe(p.name)).join('|')})(?![\\p{L}])(?! (?:of|has|had|is|was)\\b)|(${pages.map((p) => escRe(p.name)).join('|')})(?= page\\b)`, 'gu') : undefined), [pages]);
  if (!re) return <Places text={text} />;
  const out: ReactNode[] = [];
  let last = 0;
  for (const m of text.matchAll(re)) {
    const name = m[1] ?? m[2], page = pages!.find((p) => p.name === name)!, under = /^(?: page)?, under (\w+)/.exec(text.slice(m.index + name.length));
    out.push(<Places key={last} text={text.slice(last, m.index)} />, <button key={`p${m.index}`} type="button" className="plink" onClick={() => go(page.key, undefined, under ? [under[1].toLowerCase()] : page.at)}>{name}</button>);
    last = m.index + name.length;
  }
  return out.length ? <>{out}<Places text={text.slice(last)} /></> : <Places text={text} />;
}
/** A word the reader does not know. Only an edition that explains it under `blank` writes them. */
export const BLANK = /_{4,}/;
function Places({ text: raw }: { text: string }) {
  const text = typo(raw);
  const { rows } = useContext(PlacesCtx);
  const find = useMemo(() => {
    const byName = new Map<string, PlaceRow>();
    for (const r of rows) if (!byName.has(r.name.toLowerCase())) byName.set(r.name.toLowerCase(), r);
    const names = new Set<string>(byName.keys());
    for (const h of HOODS) { names.add(h.name.toLowerCase()); if (h.name.startsWith('The ')) names.add(h.name.slice(4).toLowerCase()); }
    const alts = [...names].sort((a, b) => b.length - a.length).map((x) => escRe(typo(x)));
    return { byName, re: new RegExp(`(?<![\\p{L}])(${alts.join('|')})(?![\\p{L}])`, 'giu') };
  }, [rows]);
  const out: ReactNode[] = [];
  let last = 0, k = 0;
  find.re.lastIndex = 0;
  for (let m = find.re.exec(text); m; m = find.re.exec(text)) {
    const low = m[1].toLowerCase().replace(/’/g, '\'');
    const v = find.byName.get(low);
    const hid = v ? undefined : hoodNamed(low);
    if (!v && hid === undefined) continue;
    out.push(text.slice(last, m.index), <PlaceLink key={k++} hood={v ? v.hood : hid!} venue={v}>{m[1]}</PlaceLink>);
    last = m.index + m[1].length;
  }
  if (!out.length) return <>{text}</>;
  out.push(text.slice(last));
  return <>{out}</>;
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

function NameLink({ x, children }: { x: NamedRef; children: ReactNode }) {
  const nav = useNav();
  return <Hover className="who" tip={<><h5>{x.name}</h5>{x.tag && <div className="small">{cap1(x.tag)}.</div>}</>}><button type="button" className="plink" onClick={() => nav.go('dossier', x.id)}>{children}</button></Hover>;
}
/** Writing with the names in it placed: the first time a person is named, a small stamp says who he is to you. `seen` is shared
 *  by the paragraphs of one piece, so each person is placed once. With `link` there is no stamp: his name is the way to his page, and
 *  the helper on it says who he is. */
export function Named({ text, who, seen, link, fmt = (s: string) => s }: { text: string; who?: NamedRef[]; seen?: Set<number>; link?: boolean; fmt?: (s: string) => string }) {
  const t = fmt(text);
  if (!who?.length) return <PlacedText text={t} />;
  const pairs = who.flatMap((x) => x.match.map((m) => [fmt(m), x] as const)).sort((a, b) => b[0].length - a[0].length);
  const re = new RegExp(`(?<![\\p{L}])(${pairs.map(([m]) => escRe(m)).join('|')})(?![\\p{L}])`, 'gu');
  const placed = seen ?? new Set<number>();
  const out: ReactNode[] = [];
  let last = 0, k = 0;
  for (let m = re.exec(t); m; m = re.exec(t)) {
    const hit = pairs.find(([s]) => s === m[1])?.[1];
    const first = hit && !placed.has(hit.id);
    out.push(<PlacedText key={`p${k++}`} text={t.slice(last, m.index)} />, link && first ? <NameLink key={k++} x={hit}>{m[1]}</NameLink> : m[1]);
    if (first) { placed.add(hit.id); if (!link) out.push(<span key={k++} className="wtag" title={`${hit.name}: ${hit.tag}`}>{hit.tag}</span>); }
    last = m.index + m[1].length;
  }
  out.push(<PlacedText key={`p${k++}`} text={t.slice(last)} />);
  return <>{out}</>;
}

/** The people in a letter or a story, each with the way to his page. */
export function WhosIn({ cast }: { cast?: CastRow[] }) {
  if (!cast?.length) return null;
  return <div className="whosin"><h4 className="sub"><T k="whosin">Who’s in this</T></h4>{cast.map((r) => <PersonRow key={r.ref.id} p={r.ref} line={r.line} />)}</div>;
}

export function Loading({ what = 'Fetching the file' }: { what?: string }) { return <div className="loading">{what}…</div>; }
