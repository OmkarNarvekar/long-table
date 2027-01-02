// Things you can buy, drawn. Each thing is a Prop: how it looks by itself (`still`, in a shop window or on a shelf) and, if it can be seen on
// somebody, how it looks on them (`on`, a layer at a time, over the engraver's own portrait). A Prop is drawn with a Pen and says which colours
// it wants; the Pen turns them into ink on paper when the portraits are the classic ones, so nothing here ever asks which kind it is.
import { useId, type ReactElement, type SVGProps } from 'react';

export type Pt = [number, number];
export const n2 = (n: number) => Math.round(n * 100) / 100;

/** The printer's inks. Props may mix their own, but these are the ones that sit well together: a period lithograph, rich and a little dusty. */
export const C = {
  ink: '#231a14', coal: '#2f2a2b', char: '#4a4446', slate: '#5f6a76', ash: '#a79f93', bone: '#efe3c8', cream: '#f6ecd4', white: '#fbf6ea',
  navy: '#22324f', blue: '#2f5d8c', sky: '#7fa9c4', teal: '#1f6b6a', green: '#2f5d3f', moss: '#6d7a3c', mint: '#a9c8ad',
  wine: '#6d1f2b', red: '#b3302a', rust: '#a8502a', orange: '#d9792f', rose: '#d99a94', pink: '#e3a7b0', plum: '#55304f', lilac: '#9d86a8',
  gold: '#d9a63a', brass: '#b5832c', straw: '#e6c983', camel: '#c39a5f', tan: '#a87b4b', brown: '#6b4327', umber: '#43291b',
  silver: '#c9ced0', steel: '#8d979d', ivory: '#f1e5c4', jade: '#3f8f70', ruby: '#9c1b33', sapphire: '#2450a0', emerald: '#1f7a4d', glass: '#cfe3e0',
} as const;

const rgb = (h: string): [number, number, number] => { const x = h.length === 4 ? h.slice(1).split('').map((c) => c + c).join('') : h.slice(1, 7); return [0, 2, 4].map((i) => parseInt(x.slice(i, i + 2), 16)) as [number, number, number]; };
const hex = (c: number[]) => `#${c.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('')}`;
/** Towards another colour, 0 to 1. */
export const blend = (a: string, b: string, t: number) => { const x = rgb(a), y = rgb(b); return hex(x.map((v, i) => v + (y[i] - v) * t)); };
export const dark = (c: string, t = 0.3) => blend(c, '#1d1220', t);
export const light = (c: string, t = 0.3) => blend(c, '#fff4da', t);
export const luma = (c: string) => { const [r, g, b] = rgb(c); return (0.3 * r + 0.59 * g + 0.11 * b) / 255; };

export type Weave = 'plain' | 'pin' | 'chalk' | 'stripe' | 'rep' | 'check' | 'tartan' | 'herring' | 'tweed' | 'dots' | 'knit' | 'cord' | 'fur' | 'floral' | 'paisley' | 'scales' | 'beads' | 'moire' | 'quilt';
export interface Cloth { c: string; weave?: Weave; /** The second colour: the stripe, the dots. */ with?: string; /** How big the pattern is: 1 is usual. */ size?: number }
type PathProps = SVGProps<SVGPathElement>;
type In = { t?: string; clip?: string; o?: number };

/** Everything that a prop draws with. Coordinates are the portrait's own (a box about 100 by 120, the face in the middle), or 0 to 100 each way for a `still`. */
export class Pen {
  items: ReactElement[] = [];
  defs: ReactElement[] = [];
  private k = 0;
  private made = new Map<string, string>();
  /** `lod`: 0 is a stamp, 1 is a card, 2 is a picture with room for detail. `colour`: false for the classic engraving. */
  constructor(readonly uid: string, readonly lod: 0 | 1 | 2 = 2, readonly colour = true, readonly unit = 0.5) {}
  /** A colour as it will be printed. */
  ink(c: string): string { return this.colour || !c.startsWith('#') ? c : `color-mix(in srgb, var(--pt-ink) ${Math.round(Math.pow(1 - luma(c), 1.15) * 92)}%, var(--pt-paper))`; }
  /** The outline colour. */
  get edge(): string { return this.colour ? C.ink : 'var(--pt-ink)'; }
  private put(e: PathProps & { d: string }) { if (e.d) this.items.push(<path key={this.k++} {...e} />); }
  /** A filled shape, with an outline unless `line` is 0. */
  fill(d: string, c: string, x: { line?: number; o?: number; edge?: string } = {}) { const w = x.line ?? 0.7; this.put({ d, fill: this.ink(c), fillOpacity: x.o, ...(w ? { stroke: x.edge ? this.ink(x.edge) : this.edge, strokeWidth: n2(Math.max(w, this.unit * (this.lod ? 0.6 : 0.9))), strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const } : {}) }); }
  /** A line. Without a colour it is the outline's. */
  line(d: string, w = 0.6, c?: string, o?: number) { this.put({ d, fill: 'none', stroke: c ? this.ink(c) : this.edge, strokeWidth: n2(Math.max(w, this.unit * 0.55)), strokeOpacity: o, strokeLinecap: 'round', strokeLinejoin: 'round' }); }
  dot(x: number, y: number, r: number, c: string, line = 0) { this.fill(oval(x, y, r, r), c, { line }); }
  /** Shadow laid over what is there, and light. */
  shade(d: string, o = 0.22) { this.put({ d, fill: this.colour ? '#2a1430' : 'var(--pt-ink)', fillOpacity: o }); }
  shine(d: string, o = 0.35) { this.put({ d, fill: this.colour ? '#fff3cf' : 'var(--pt-paper)', fillOpacity: o }); }
  text(x: number, y: number, s: string, size: number, c: string, a: SVGProps<SVGTextElement> = {}) { this.items.push(<text key={this.k++} x={n2(x)} y={n2(y)} fontSize={size} fill={this.ink(c)} textAnchor="middle" fontFamily="Georgia, serif" {...a}>{s}</text>); }
  /** Everything drawn inside it is moved, cut to a shape (`clip` is a path) or faded together. */
  group(x: In, fn: () => void) { const was = this.items; this.items = []; fn(); const inner = this.items; this.items = was; if (inner.length) this.items.push(<g key={this.k++} transform={x.t} opacity={x.o} clipPath={x.clip ? this.clip(x.clip) : undefined}>{inner}</g>); }
  clip(d: string): string { return this.def(`c${d}`, (id) => <clipPath key={id} id={id}><path d={d} /></clipPath>); }
  private def(key: string, make: (id: string) => ReactElement): string { let id = this.made.get(key); if (!id) { id = `${this.uid}p${this.made.size}`; this.made.set(key, id); this.defs.push(make(id)); } return `url(#${id})`; }
  /** A shape cut from a cloth, its pattern and all. At the size of a stamp there is only the colour. */
  cloth(d: string, f: Cloth, x: { line?: number; angle?: number } = {}) {
    this.fill(d, f.c, { line: 0 });
    const w = f.weave ?? 'plain'; if (w !== 'plain' && this.lod > 0) this.put({ d, fill: this.weave(f, x.angle ?? 0) });
    if (x.line !== 0) this.line(d, x.line ?? 0.8);
  }
  /** The pattern of a cloth, as a fill to lay over its colour. */
  weave(f: Cloth, angle = 0): string {
    const s = (f.size ?? 1) * (this.lod === 1 ? 1.35 : 1), c = this.ink(f.with ?? (luma(f.c) > 0.45 ? dark(f.c, 0.45) : light(f.c, 0.5))), dk = this.ink(dark(f.c, 0.4));
    const [w, h, rot, body]: [number, number, number, ReactElement] = PATTERN[f.weave!](c, dk);
    return this.def(`w${JSON.stringify(f)}${angle}`, (id) => <pattern key={id} id={id} width={w} height={h} patternUnits="userSpaceOnUse" patternTransform={`rotate(${rot + angle}) scale(${n2(s)})`}>{body}</pattern>);
  }
}
const P = (d: string, c: string, w: number, o = 1) => <path d={d} fill="none" stroke={c} strokeWidth={w} strokeOpacity={o} strokeLinecap="round" />;
const PATTERN: Record<Weave, (c: string, dk: string) => [number, number, number, ReactElement]> = {
  plain: () => [4, 4, 0, <g />],
  pin: (c) => [2.4, 4, 0, P('M1.2 -1V5', c, 0.22, 0.85)],
  chalk: (c) => [4.6, 4, 0, P('M2.3 -1V5', c, 0.42, 0.75)],
  stripe: (c) => [3.4, 4, 0, <rect width="1.5" height="4" fill={c} />],
  rep: (c) => [4, 4, 38, <rect width="4" height="1.5" fill={c} />],
  check: (c) => [3.2, 3.2, 0, <g fill={c} fillOpacity=".55"><rect width="1.4" height="3.2" /><rect width="3.2" height="1.4" /></g>],
  tartan: (c, dk) => [7, 7, 0, <g><rect width="2.4" height="7" fill={dk} fillOpacity=".55" /><rect width="7" height="2.4" fill={dk} fillOpacity=".55" /><path d="M4.8 0V7M0 4.8H7" stroke={c} strokeWidth=".45" /></g>],
  herring: (c) => [2.8, 2, 0, P('M0 1.4L1.4 .2L2.8 1.4M0 2.4L1.4 1.2L2.8 2.4', c, 0.28, 0.7)],
  tweed: (c, dk) => [3, 3, 20, <g><circle cx=".7" cy=".7" r=".3" fill={c} /><circle cx="2.1" cy="1.9" r=".28" fill={dk} /><circle cx="2.3" cy=".4" r=".2" fill={dk} /></g>],
  dots: (c) => [3, 3, 0, <g fill={c}><circle cx=".75" cy=".75" r=".5" /><circle cx="2.25" cy="2.25" r=".5" /></g>],
  knit: (c, dk) => [1.8, 1.5, 0, P('M0 .2L.9 1.3L1.8 .2', dk, 0.3, 0.7)],
  cord: (c, dk) => [1.3, 4, 0, P('M.6 -1V5', dk, 0.4, 0.6)],
  fur: (c, dk) => [4, 4.4, 8, <g>{P('M.4 .3Q1 1.4 .7 2.4M2.4 .1Q2.8 1.2 2.5 2M1.6 2.4Q2.1 3.4 1.7 4.3M3.4 2.2Q3.8 3.2 3.3 4', dk, 0.34, 0.75)}{P('M1.3 .4Q1.7 1.2 1.5 1.9M3 1.9Q3.2 2.6 3 3.2', c, 0.26, 0.8)}</g>],
  floral: (c, dk) => [6.5, 6.5, 12, <g><circle cx="1.6" cy="1.6" r="1" fill={c} /><circle cx="1.6" cy="1.6" r=".35" fill={dk} /><circle cx="4.9" cy="4.6" r=".8" fill={c} />{P('M2.6 2.4Q3.4 3 3.2 4M5.6 5.2Q6 5.8 5.8 6.3', dk, 0.35)}</g>],
  paisley: (c, dk) => [6, 6, -15, <g>{P('M1 3.4Q.6 1 2.4 1Q4 1.2 3.4 2.6Q2.8 3.6 2 2.8', c, 0.45)}<circle cx="2.4" cy="2" r=".3" fill={c} /><circle cx="5" cy="4.8" r=".4" fill={dk} /></g>],
  scales: (c) => [3, 2.6, 0, P('M0 0Q1.5 2.4 3 0M-1.5 1.3Q0 3.7 1.5 1.3Q3 3.7 4.5 1.3', c, 0.28, 0.8)],
  beads: (c) => [1.7, 2.1, 0, <g fill={c}><circle cx=".45" cy=".5" r=".32" /><circle cx="1.3" cy="1.5" r=".26" /></g>],
  moire: (c) => [8, 5, 0, P('M0 1Q2 0 4 1T8 1M0 3.4Q2 2.4 4 3.4T8 3.4', c, 0.3, 0.5)],
  quilt: (c, dk) => [5, 5, 45, P('M0 0H5M0 0V5', dk, 0.4, 0.7)],
};

// ---------------------------------------------------------------- shapes

export const poly = (p: Pt[], shut = true) => p.map(([x, y], i) => `${i ? 'L' : 'M'}${n2(x)} ${n2(y)}`).join('') + (shut ? 'Z' : '');
/** A smooth path through the points. */
export function curve(p: Pt[], shut = false): string {
  const n = p.length, at = (i: number) => (shut ? p[((i % n) + n) % n] : p[Math.max(0, Math.min(n - 1, i))]); let d = `M${n2(p[0][0])} ${n2(p[0][1])}`;
  for (let i = 0; i < (shut ? n : n - 1); i++) { const a = at(i - 1), b = at(i), c = at(i + 1), e = at(i + 2); d += `C${n2(b[0] + (c[0] - a[0]) / 6)} ${n2(b[1] + (c[1] - a[1]) / 6)} ${n2(c[0] - (e[0] - b[0]) / 6)} ${n2(c[1] - (e[1] - b[1]) / 6)} ${n2(c[0])} ${n2(c[1])}`; }
  return shut ? `${d}Z` : d;
}
export const oval = (x: number, y: number, rx: number, ry: number) => `M${n2(x - rx)} ${n2(y)}a${n2(rx)} ${n2(ry)} 0 1 0 ${n2(rx * 2)} 0a${n2(rx)} ${n2(ry)} 0 1 0 ${n2(-rx * 2)} 0Z`;
export const box = (x: number, y: number, w: number, h: number, r = 0) => (r ? `M${n2(x + r)} ${n2(y)}h${n2(w - 2 * r)}q${r} 0 ${r} ${r}v${n2(h - 2 * r)}q0 ${r} ${-r} ${r}h${n2(2 * r - w)}q${-r} 0 ${-r} ${-r}v${n2(2 * r - h)}q0 ${-r} ${r} ${-r}Z` : `M${n2(x)} ${n2(y)}h${n2(w)}v${n2(h)}h${n2(-w)}Z`);
/** The other side of him. */
export const mir = (p: Pt[], cx = 50): Pt[] => p.map(([x, y]) => [2 * cx - x, y]);
/** A right-hand half, closed by its own reflection. Give the points from the top of the middle round to the bottom of it. */
export const both = (right: Pt[], cx = 50): Pt[] => [...right, ...mir(right, cx).reverse()];

// ---------------------------------------------------------------- the sitter

/** Where everything is on the person in the picture. x runs to the right of the picture, y runs down. The middle is `cx` (50). */
export interface Body {
  cx: number;
  /** The head: the top of the skull, the height of the head, the brows, the eyes, the end of the nose, the mouth, the corner of the jaw, the chin. */
  top: number; H: number; browY: number; eyeY: number; noseY: number; mouthY: number; jawY: number; chinY: number;
  /** Half the width of the head at the temples, the cheeks and the jaw. */
  temple: number; cheek: number; jaw: number;
  /** An eye is at cx ± eyeDX, and is 2·ew across and 2·eh high. Half the width of the mouth. */
  eyeDX: number; ew: number; eh: number; mw: number;
  /** The bottom of the neck (where a collar button is), half the neck's width, half the shoulders' width. The picture ends at about y 106. */
  nb: number; neck: number; sh: number;
  /** How far the hair stands off the skull: above it, and at the sides; whether it covers the ears; and where it ends. */
  hair: number; wide: number; ears: boolean; ends: number;
  /** He has a tie or a scarf of his own choosing on: clothes leave theirs out. He has a coat on over the clothes. He has a hat on. */
  tied: boolean; coated: boolean; hatted: boolean;
  /** Where a flower or a pin goes on a lapel. */
  pin: Pt;
  /** Where the brim of a hat sits. */
  brimY: number;
  male: boolean; child: boolean; old: boolean; heavy: boolean; year: number;
  /** The colours of his skin (and its shadow) and of his hair. */
  skin: string; skin2: string; locks: string;
  /** The edges of the picture: on a small one there is no room for anything below the chest. */
  view: { x0: number; x1: number; y0: number; y1: number };
  /** Which side a thing that could be on either goes (-1 left of the picture, 1 right), and a number from 0 to 1 that is always the same for him. */
  side: -1 | 1; r(i: number): number;
}
/** From the back to the front. What each of these replaces of the engraver's own is in brackets.
 *  room: behind him, at one side of his head (large pictures only). back: behind his head and shoulders, in front of the room.
 *  clothes: everything from the neck down (the suit, the shirt and the tie). neck: what's round it (the tie, if the prop says `tie`).
 *  coat: over the clothes. lapel: on whatever is outermost. beard: on the face, under the glasses (the beard). hair: over the skull (the hair).
 *  hat: (the hat). eyes: (the glasses). mouth: (the cigar). front: in front of everything: a hand, something on a shoulder (large pictures only). */
export type Layer = 'room' | 'back' | 'clothes' | 'neck' | 'coat' | 'lapel' | 'beard' | 'hair' | 'hat' | 'eyes' | 'mouth' | 'front';
export const LAYERS: Layer[] = ['room', 'back', 'clothes', 'neck', 'coat', 'lapel', 'beard', 'hair', 'hat', 'eyes', 'mouth', 'front'];
export interface Prop {
  /** By itself, in a box from 0 to 100 each way, filling most of it, with nothing behind it. */
  still(p: Pen): void;
  on?: Partial<Record<Layer, (p: Pen, b: Body) => void>>;
  /** Clothes: what the neckline shows of the neck and chest. `w`: half its width at the shoulders; `deep`: how far below `nb` it goes. Without one it is shut at the throat. */
  open?: { kind: 'v' | 'round' | 'boat' | 'square'; w?: number; deep: number };
  /** Neckwear: it's a tie, and is worn instead of the one that came with the suit. */
  tie?: true;
  /** An animal: it can be left out of the portraits by itself. */
  pet?: true;
  /** A hat: what it does to the hair under it. `low`: covers all of it down to the brim. `perch`: sits on top of it. Usually the hair above the brim is hidden. */
  sits?: 'low' | 'perch' | 'brim';
}
/** By the key of the thing. */
export type Props = Record<string, Prop>;
const ALL: Props = {};
export const addProps = (...p: Props[]) => { for (const x of p) Object.assign(ALL, x); };
export const propOf = (k: string): Prop | undefined => ALL[k];

/** A thing by itself. Nothing at all if nobody has drawn it. */
export function Still({ k, size = 96, classic }: { k: string; size?: number; classic?: boolean }) {
  const uid = `st${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`, d = propOf(k); if (!d) return null;
  const p = new Pen(uid, size >= 72 ? 2 : size >= 40 ? 1 : 0, !classic, 100 / size); d.still(p);
  return <svg className="still" viewBox="0 0 100 100" width={size} height={size} aria-hidden="true">{p.defs.length > 0 && <defs>{p.defs}</defs>}{p.items}</svg>;
}
