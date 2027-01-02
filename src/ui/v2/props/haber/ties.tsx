// Ties, bow ties and everything that is tied in front of a shirt. All of it is drawn the size that it is on a man; in the shop window it is held up to the light.
import { box, C, curve, dark, light, n2, oval, poly, type Body, type Cloth, type Pen, type Prop, type Props, type Pt } from '../../../props/kit';
import { alone, at, ell, moon, petal, set, type Art } from './core';

interface Blade { x: number; top: number; bot: number; w: number }
interface Tie {
  cloth: Cloth; /** Half its width at the widest. */ w: number; knot?: 'four' | 'windsor' | 'slim' | 'fat'; square?: true;
  /** Painted on to the silk, inside its edges. */ paint?: (p: Pen, b: Blade) => void;
  /** A picture on the front of it, and how big. */ art?: Art; size?: number; down?: number;
  /** The knot, if it isn't cut from the same piece. */ knotC?: Cloth; on?: (p: Pen, x: number, y: number) => void;
  /** It lies over the jacket, and doesn't care. */ loud?: true; lining?: string;
}
const KNOT = { four: [2.15, 4.3], windsor: [2.9, 4.2], slim: [1.5, 3.6], fat: [3.5, 5] } as const;
/** A woman in a tie has a collar for it, or there'd be nothing to tie it round. */
function front(p: Pen, b: Body) {
  const w = b.neck * 1.05, X = (s: number, d: number) => b.cx + s * d, y = b.nb;
  p.fill(poly([[X(-1, w), y - 5], [X(1, w), y - 5], [X(1, w + 2.2), y + 3], [b.cx, y + 24], [X(-1, w + 2.2), y + 3]]), C.white, { line: 0.5 });
  for (const s of [-1, 1]) p.fill(poly([[X(s, w + 0.3), y - 6], [X(s, 1.6), y + 0.6], [X(s, 5.6), y + 6.6], [X(s, w + 1.8), y + 1]]), C.white, { line: 0.5 });
  p.shade(poly([[X(1, w + 0.3), y - 6], [X(1, 5), y - 2], [X(1, 7), y + 5], [X(1, w + 1.8), y + 1]]), 0.14);
}
const shirted = (b: Body) => { const w = b.neck * 1.05 + 1.6; return poly([[b.cx - w, b.nb - 7], [b.cx + w, b.nb - 7], [b.cx + w, b.nb + 3], [b.cx, b.nb + 30], [b.cx - w, b.nb + 3]]); };
function hangTie(p: Pen, x: number, y: number, k: number, len: number, t: Tie) {
  const [kw, kh] = KNOT[t.knot ?? 'four'].map((v) => v * k), w = t.w * k, n = kw * 0.56, top = y + kh - 0.3, bot = y + len, sk = t.knot === 'windsor' || t.knot === 'fat' ? 0 : 0.35 * k;
  const tip = t.square ? bot : bot - w * 0.95, side = (s: number): Pt[] => [[x + s * n, top], [x + s * (n + (w - n) * 0.46), top + (tip - top) * 0.3], [x + s * (n + (w - n) * 0.84), top + (tip - top) * 0.68], [x + s * w, tip]];
  const d = `${curve(side(1))}L${n2(x + (t.square ? w : 0))} ${n2(bot)}${t.square ? `L${n2(x - w)} ${n2(bot)}` : ''}L${n2(x - w)} ${n2(tip)}${curve(side(-1).reverse()).replace(/^M/, 'L')}Z`;
  p.cloth(d, t.cloth, { line: 0 });
  p.group({ clip: d }, () => {
    t.paint?.(p, { x, top, bot, w }); if (t.art) set(p, x, y + (t.down ?? 9.4) * k, (t.size ?? 8) * k, t.art);
    p.shade(poly([[x + n * 0.5, top - 1], [x + w * 1.2, top - 1], [x + w * 1.2, bot + 1], [x + w * 0.5, bot + 1]]), 0.2);
    p.shade(poly([[x - n - 1, top - 1], [x + n + 1, top - 1], [x + n * 1.6, top + 1.1], [x - n * 1.1, top + 0.9]]), 0.34);
    if (p.lod) { p.shade(curve([[x - n * 0.1, top], [x - n * 0.5, top + 3.4 * k], [x + n * 0.35, top + 1.2 * k]], true), 0.3); p.shine(poly([[x - n * 0.75, top + 1.6], [x - n * 0.5, top + 1.6], [x - w * 0.66, bot], [x - w * 0.86, bot]]), 0.24); }
  });
  p.line(d, 0.6);
  const q = curve([[x - kw - sk, y + 0.5], [x - kw * 0.5, y - 0.25], [x + kw * 0.5, y - 0.25], [x + kw - sk * 0.4, y + 0.3]]) + `L${n2(x + n + sk * 0.5)} ${n2(y + kh)}Q${n2(x)} ${n2(y + kh + 0.5)} ${n2(x - n + sk * 0.5)} ${n2(y + kh - 0.2)}Z`;
  p.cloth(q, t.knotC ?? t.cloth, { line: 0, angle: -74 });
  p.group({ clip: q }, () => { if (t.paint && !t.knotC) t.paint(p, { x, top: y - 1, bot: y + kh + 8, w: -w }); p.shade(poly([[x + kw * 0.25, y - 1], [x + kw + 1, y - 1], [x + kw + 1, y + kh + 1], [x + n * 0.2, y + kh + 1]]), 0.24); p.shine(poly([[x - kw * 0.8, y + 0.5], [x - kw * 0.35, y + 0.3], [x - n * 0.5, y + kh * 0.8], [x - n * 0.9, y + kh * 0.7]]), 0.26); if (p.lod === 2 && !sk) p.line(poly([[x - kw * 0.2, y], [x - n, y + kh]], false), 0.22, undefined, 0.5); });
  p.line(q, 0.6);
  t.on?.(p, x, y);
}
/** The rest of it, that goes round the back of a neck. */
function collarLoop(p: Pen, f: Cloth, w = 2.4, y = 91) { const d = curve([[49, y + 0.6], [43, y - 2.4], [40, y - 5.4], [44, y - 7.4], [50, y - 7.9], [56, y - 7.4], [60, y - 5.4], [57, y - 2.4], [51, y + 0.6]]); p.line(d, w + 1); p.line(d, w, dark(f.c, 0.34)); p.line(curve([[49, y + 0.6], [43, y - 2.4], [40.2, y - 5]]), w, f.c); }
const tie = (t: Tie): Prop => ({
  tie: true,
  still(p) { alone(p, 10, 18.4, (q) => { collarLoop(q, t.cloth); const x = 52.9, w = t.w * 0.55; q.fill(poly([[x - 1, 94], [x + 1, 94], [x + w + 1.6, 105], [x + 1.6, 105 + w], [x - w + 1.6, 105]]), t.lining ?? dark(t.cloth.c, 0.42), { line: 0.5 }); hangTie(q, 49, 90.2, 1.12, 19.8, { ...t, w: t.w * (t.w < 3 ? 1.3 : t.w > 6 ? 0.95 : 1.12) }); }); },
  on: { neck(p, b) { const k = Math.max(0.75, Math.min(1.12, b.neck / 9.6)); if (!b.male) front(p, b); const go = () => hangTie(p, b.cx, b.nb - 1.5, k, 30, t); if (t.loud) go(); else p.group({ clip: shirted(b) }, go); } },
});

// ---------------------------------------------------------------- what is on them

/** Stripes of an old regiment, or of one that never was: colours and widths in turn, running down from the left. */
const bands = (...s: [string, number][]) => (p: Pen, b: Blade) => { const all = s.reduce((a, x) => a + x[1], 0), dir = b.w < 0 ? -1 : 1, w = Math.abs(b.w) + 1; for (let y = b.top - w * 2 - all; y < b.bot + w; y += all) { let at_ = y; for (const [c, h] of s) { p.fill(poly([[b.x - w, at_ + (dir > 0 ? 0 : w * 1.5)], [b.x + w, at_ + (dir > 0 ? w * 1.5 : 0)], [b.x + w, at_ + h + (dir > 0 ? w * 1.5 : 0)], [b.x - w, at_ + h + (dir > 0 ? 0 : w * 1.5)]]), c, { line: 0 }); at_ += h; } } };
/** The same small picture over and over, in a brick pattern. */
const allOver = (gap: number, size: number, art: (p: Pen, x: number, y: number, s: number, i: number) => void) => (p: Pen, b: Blade) => { const w = Math.abs(b.w) + gap; let i = 0; for (let y = b.top + gap * 0.3, r = 0; y < b.bot; y += gap * 0.8, r++) for (let x = b.x - w + (r % 2 ? gap / 2 : 0) - ((w * 1e3) % (gap * 1e3)) / 1e3 + gap; x < b.x + w; x += gap) art(p, x, y, size, i++); };
const fans = (p: Pen, b: Blade) => { const w = Math.abs(b.w) + 2, r = 2.5; for (let y = b.bot + 2.4, k = 0; y > b.top - 2; y -= r * 0.82, k++) for (let x = b.x - Math.ceil(w / r / 2) * r * 2 + (k % 2 ? r : 0); x < b.x + w + r; x += r * 2) { const top = y - (b.bot - b.top > 0 ? 0 : 0); [[1, C.gold], [0.84, '#123f3c'], [0.62, C.gold], [0.5, C.jade], [0.2, C.cream]].forEach(([s, c]) => p.fill(oval(x, top, r * (s as number), r * (s as number)), c as string, { line: 0 })); } };
const circles = (p: Pen, b: Blade) => { if (b.w < 0) return; [[0.6, 7.3, 3.2], [-2.6, 14.3, 3.7], [3.1, 13.2, 2.1], [1.7, 20.2, 2.9], [-3.5, 3.7, 1.9]].forEach(([x, y, r]) => { const f = (k: number, c: string) => p.fill(oval(b.x + x, b.top + y, r * k, r * k), c, { line: 0 }); f(1, C.orange); f(0.74, C.cream); f(0.5, C.red); f(0.22, C.gold); }); };
const keys = (p: Pen, b: Blade) => { const w = Math.abs(b.w) + 1; if (b.w < 0) return; for (let y = b.top + 0.6, i = 0; y < b.bot + 1; y += 1.75, i++) { p.line(`M${n2(b.x - w)} ${n2(y)}H${n2(b.x + w)}`, 0.22); if (![2, 6].includes(i % 7)) p.fill(box(b.x - w, y + 1.2, w * 1.1, 1.05), C.ink, { line: 0 }); } };

const skyline: Art = (p) => {
  const tower = (x: number, y: number, w: number, c: string) => p.fill(box(x, y, w, 110 - y), c, { line: 1.4 });
  p.fill(oval(50, 42, 34, 34), C.gold, { line: 0 }); for (let i = 0; i < 12; i++) p.fill(poly([at(50, 42, i * 30 - 4, 38), at(50, 42, i * 30 + 4, 38), at(50, 42, i * 30, 62)]), C.orange, { line: 0 });
  tower(4, 62, 22, C.teal); tower(74, 54, 24, C.teal); p.fill(poly([[28, 110], [28, 52], [36, 52], [36, 34], [43, 34], [43, 18], [48, 18], [50, 0], [52, 18], [57, 18], [57, 34], [64, 34], [64, 52], [72, 52], [72, 110]]), C.cream, { line: 2 });
  p.shade(poly([[52, 18], [57, 18], [57, 34], [64, 34], [64, 52], [72, 52], [72, 110], [54, 110]]), 0.34);
  if (p.lod) for (let y = 40; y < 100; y += 10) p.fill([38, 46, 54, 61].map((x) => box(x - 1.6, y, 3.4, 5.5)).join(''), C.navy, { line: 0 });
};
const dancer: Art = (p) => {
  p.fill(oval(50, 38, 40, 40), C.orange, { line: 0 }); p.fill(box(-10, 74, 120, 40), C.teal, { line: 0 }); p.line('M0 84Q12 79 24 84T48 84T72 84T100 84', 2, C.mint);
  p.line(curve([[90, 78], [84, 50], [72, 22]]), 5, C.umber); for (const a of [170, 205, 235, 320, 10]) p.fill(petal(72, 22, a, 0, 30, 5), C.green, { line: 1 });
  const s = '#a86a42';
  p.line(curve([[46, 38], [28, 40], [14, 30]]), 6, s); p.line(curve([[46, 38], [60, 46], [74, 42]]), 6, s); p.fill(curve([[38, 36], [54, 36], [51, 50], [56, 62], [34, 62], [41, 50]], true), s, { line: 1.6 });
  p.fill(curve([[38, 22], [34, 40], [38, 52], [44, 30]], true), C.ink, { line: 0 }); p.dot(46, 24, 9, s, 1.6); p.fill(curve([[36, 26], [38, 13], [50, 13], [56, 22], [46, 20]], true), C.ink, { line: 0 }); p.dot(56, 17, 4.5, C.red, 1);
  p.fill(ell(42, 41, 5, 4, 0) + ell(51, 41, 5, 4, 0), C.red, { line: 1 }); p.fill(curve([[33, 60], [57, 58], [70, 98], [56, 94], [46, 100], [34, 94], [20, 96]], true), C.straw, { line: 1.8 }); p.line(poly([[38, 62], [30, 92]], false) + poly([[46, 62], [46, 96]], false) + poly([[53, 62], [60, 92]], false), 1.6, C.moss);
};
const trout: Art = (p) => {
  p.fill(ell(50, 88, 46, 8, 0), C.sky, { line: 0 }); p.line('M12 88Q30 82 48 88T88 87', 2, C.white);
  const d = curve([[12, 40], [26, 22], [50, 20], [70, 36], [80, 56], [66, 60], [44, 56], [26, 52]], true);
  p.fill(poly([[74, 50], [96, 52], [84, 64], [86, 84], [70, 62]]), C.rust, { line: 2 }); p.fill(poly([[40, 22], [52, 8], [62, 28]]), C.rust, { line: 2 }); p.fill(d, C.moss, { line: 2.4 });
  p.group({ clip: d }, () => { p.fill(curve([[10, 46], [30, 42], [56, 46], [84, 62], [60, 74], [20, 64]], true), C.rose, { line: 0 }); p.fill([[34, 30], [44, 34], [54, 32], [62, 42], [48, 42], [68, 50]].map(([x, y]) => oval(x, y, 2.6, 2.6)).join(''), C.ink, { line: 0 }); });
  p.dot(22, 36, 4, C.gold, 1.4); p.line(curve([[27, 26], [32, 38], [28, 52]]), 1.8); p.line(curve([[12, 42], [2, 34], [6, 4]]), 1.6, C.white); for (const [x, y] of [[20, 76], [88, 90], [66, 78]]) p.fill(petal(x, y, -80, 0, 14, 4), C.white, { line: 1 });
};
const aces: Art = (p) => [[-34, C.ink, 's'], [-12, C.red, 'h'], [12, C.ink, 'c'], [34, C.red, 'd']].forEach(([a, c, k]) => p.group({ t: `rotate(${a} 50 116)` }, () => {
  p.fill(box(34, 18, 32, 50, 4), C.white, { line: 2.4 });
  const x = 50, y = 42; if (k === 'd') p.fill(poly([[x, y - 13], [x + 9, y], [x, y + 13], [x - 9, y]]), c as string, { line: 0 }); else if (k === 'h') p.fill(curve([[x, y - 5], [x + 6, y - 11], [x + 11, y - 4], [x, y + 12], [x - 11, y - 4], [x - 6, y - 11]], true), c as string, { line: 0 }); else if (k === 's') p.fill(curve([[x, y - 13], [x + 10, y + 1], [x + 7, y + 7], [x, y + 4], [x - 7, y + 7], [x - 10, y + 1]], true) + poly([[x, y], [x + 5, y + 13], [x - 5, y + 13]]), c as string, { line: 0 }); else p.fill(oval(x, y - 6, 5.6, 5.6) + oval(x - 6, y + 3, 5.6, 5.6) + oval(x + 6, y + 3, 5.6, 5.6) + poly([[x, y], [x + 4, y + 13], [x - 4, y + 13]]), c as string, { line: 0 });
}));
const atom = (p: Pen, x: number, y: number, s: number, i: number) => { const c = [C.gold, C.mint, C.orange][i % 3]; p.line([0, 60, 120].map((a) => ell(x, y, s, s * 0.36, a + 20)).join(''), 0.2, c); p.fill(oval(x, y, s * 0.24, s * 0.24), C.cream, { line: 0 }); };
const duck = (p: Pen, x: number, y: number, s: number) => { p.fill(curve([[x - s, y - s * 0.1], [x - s * 0.5, y + s * 0.55], [x + s * 0.4, y + s * 0.5], [x + s * 0.5, y - s * 0.1], [x, y]], true), C.camel, { line: 0.2 }); p.fill(oval(x + s * 0.55, y - s * 0.45, s * 0.36, s * 0.34), '#2f8a5c', { line: 0.2 }); p.fill(poly([[x + s * 0.85, y - s * 0.6], [x + s * 1.3, y - s * 0.36], [x + s * 0.84, y - s * 0.26]]), C.orange, { line: 0 }); };
const stirrup = (p: Pen, x: number, y: number, s: number) => { p.line(`M${n2(x - s * 0.7)} ${n2(y + s * 0.7)}H${n2(x + s * 0.7)}M${n2(x - s * 0.62)} ${n2(y + s * 0.7)}C${n2(x - s * 0.7)} ${n2(y - s * 0.3)} ${n2(x - s * 0.3)} ${n2(y - s * 0.8)} ${n2(x)} ${n2(y - s * 0.8)}S${n2(x + s * 0.7)} ${n2(y - s * 0.3)} ${n2(x + s * 0.62)} ${n2(y + s * 0.7)}`, 0.42, C.gold); };

// ---------------------------------------------------------------- bow ties

interface Bow { cloth: Cloth; /** Half its width, and half its height at the ends. */ w: number; h: number; cut?: 'butterfly' | 'bat' | 'point' | 'soft'; tails?: number; band?: string; wing?: true; on?: (p: Pen, x: number, y: number) => void }
function bowTie(p: Pen, x: number, y: number, o: Bow) {
  const { w, h, cut = 'butterfly' } = o;
  if (o.tails) for (const s of [-1, 1]) { const L = o.tails, tw = cut === 'soft' ? 2.1 : 0.9, d = curve([[x + s * 0.3, y + 0.4], [x + s * (1.6 + tw * 0.6), y + L * 0.4], [x + s * (1.9 + tw), y + L]]) + `L${n2(x + s * 1.9)} ${n2(y + L + (cut === 'soft' ? 1.8 : 0.9))}L${n2(x + s * (1.7 - tw))} ${n2(y + L - 0.4)}` + curve([[x + s * (1.7 - tw), y + L - 0.4], [x + s * 0.4, y + L * 0.45], [x - s * 0.4, y + 0.8]]).replace(/^M/, 'L') + 'Z'; p.cloth(d, { ...o.cloth, c: s > 0 ? dark(o.cloth.c, 0.2) : o.cloth.c }, { line: 0.55 }); if (p.lod === 2) p.line(curve([[x + s * 0.5, y + 2], [x + s * 1.5, y + L * 0.5], [x + s * 1.9, y + L * 0.9]]), 0.25, undefined, 0.5); }
  for (const s of [-1, 1]) {
    const X = (d: number) => x + s * d, back = `M${n2(X(w * 0.3))} ${n2(y - h * 0.3)}L${n2(X(w * 0.94))} ${n2(y - h * 0.72)}L${n2(X(w * 1.05))} ${n2(y + h * 0.66)}L${n2(X(w * 0.3))} ${n2(y + h * 0.5)}Z`;
    if (cut !== 'soft') p.fill(back, dark(o.cloth.c, 0.35), { line: 0.5 });
    const d = cut === 'soft' ? curve([[X(0.7), y - 0.9], [X(w * 0.45), y - h * 1.05], [X(w * 0.95), y - h * 0.8], [X(w), y + h * 0.3], [X(w * 0.72), y + h * 0.95], [X(w * 0.3), y + h * 0.55], [X(0.7), y + 0.9]], true)
      : cut === 'bat' ? poly([[X(0.8), y - h * 0.8], [X(w), y - h], [X(w), y + h], [X(0.8), y + h * 0.8]])
      : `M${n2(X(0.8))} ${n2(y - 0.95)}C${n2(X(w * 0.45))} ${n2(y - h * 0.7)} ${n2(X(w * 0.7))} ${n2(y - h * 1.05)} ${n2(X(w * 0.93))} ${n2(y - h)}${cut === 'point' ? `L${n2(X(w * 1.16))} ${n2(y)}` : `Q${n2(X(w * 1.04))} ${n2(y)}`} ${cut === 'point' ? 'L' : ''}${n2(X(w * 0.93))} ${n2(y + h)}C${n2(X(w * 0.7))} ${n2(y + h * 1.05)} ${n2(X(w * 0.45))} ${n2(y + h * 0.7)} ${n2(X(0.8))} ${n2(y + 0.95)}Z`;
    p.cloth(d, o.cloth, { line: 0 });
    p.group({ clip: d }, () => { p.shade(poly([[x + s * 0.6, y + h * 0.1], [X(w * 1.2), y + h * 0.35], [X(w * 1.2), y + h * 1.3], [x + s * 0.6, y + h * 1.3]]), 0.24); p.shade(poly([[x + s * 0.4, y - h], [X(w * 0.24), y - h], [X(w * 0.16), y + h], [x + s * 0.4, y + h]]), 0.26); p.shine(ell(X(w * 0.64), y - h * 0.55, w * 0.24, h * 0.14, s * -12), 0.3); });
    p.line(d, 0.6); if (p.lod) p.line(curve([[X(1), y - 0.3], [X(w * 0.3), y - h * 0.22], [X(w * 0.52), y - h * 0.2]]) + curve([[X(1), y + 0.4], [X(w * 0.28), y + h * 0.28], [X(w * 0.44), y + h * 0.36]]), 0.3, undefined, 0.65);
  }
  const kh = Math.min(1.9, h * 0.58), kn = curve([[x - 1.1, y - kh], [x + 1.1, y - kh], [x + 1.35, y], [x + 1.1, y + kh], [x - 1.1, y + kh], [x - 1.35, y]], true);
  p.cloth(kn, o.cloth, { line: 0 }); p.shade(box(x + 0.2, y - kh, 1.4, kh * 2), 0.24); p.line(kn, 0.6); o.on?.(p, x, y);
}
const bow = (o: Bow): Prop => ({
  tie: true,
  still(p) { const half = o.w * 1.12, k = o.tails ? 1 : 44 / half; if (o.tails) alone(p, 9.6, o.tails + 1.4, (q) => { ringBand(q, o.cloth.c, 84, 9); bowTie(q, 50, 91, o); }); else alone(p, 46 / k, 46 / k, (q) => { ringBand(q, o.cloth.c, 92 - Math.min(12, 40 / k), Math.min(9, o.w * 0.95)); bowTie(q, 50, 94, o); }); },
  on: { neck(p, b) {
    const k = b.child ? 0.8 : 1, y = b.nb + 0.4, n = b.neck * 1.07;
    if (o.wing) { p.fill(poly([[b.cx - n, y - 7], [b.cx, y - 1.5], [b.cx + n, y - 7], [b.cx + n + 0.8, y + 1], [b.cx, y + 4], [b.cx - n - 0.8, y + 1]]), C.white, { line: 0.5 }); for (const s of [-1, 1]) p.fill(poly([[b.cx + s * 1, y - 3.6], [b.cx + s * 7.4, y + 1.6], [b.cx + s * 2.4, y + 0.8]]), C.white, { line: 0.5 }); }
    else if (!b.male) { const d = `${curve([[b.cx - n, b.nb - 5], [b.cx, b.nb - 1.4], [b.cx + n, b.nb - 5]])}L${n2(b.cx + n + 0.3)} ${n2(b.nb - 2)}${curve([[b.cx + n + 0.3, b.nb - 2], [b.cx, b.nb + 1.8], [b.cx - n - 0.3, b.nb - 2]]).replace(/^M/, 'L')}Z`; p.cloth(d, o.cloth, { line: 0.6 }); }
    bowTie(p, b.cx, y, { ...o, w: o.w * k, h: o.h * k });
  } },
});
function ringBand(p: Pen, c: string, top: number, w: number) { const d = curve([[50, 94], [50 - w * 0.8, 91], [50 - w, top + 4], [50, top], [50 + w, top + 4], [50 + w * 0.8, 91], [50, 94]]); p.line(d, 2.1); p.line(d, 1.2, dark(c, 0.3)); }

// ---------------------------------------------------------------- cords

function bolo(art: Art, cordC: string, tip: string): Prop {
  const go = (p: Pen, b: Body, still: boolean) => {
    const y = b.nb + (still ? 4 : 3.4), n = b.neck * (still ? 0.95 : 1.04), L = still ? 20 : 14, S = still ? 12 : 10.5;
    const cords = [curve([[b.cx - n, b.nb - 6], [b.cx - n * 0.62, b.nb - 1], [b.cx - 1, y + 1]]), curve([[b.cx + n, b.nb - 6], [b.cx + n * 0.62, b.nb - 1], [b.cx + 1, y + 1]]), curve([[b.cx - 1, y], [b.cx - 1.8, y + L * 0.5], [b.cx - 2.6, b.nb + L]]), curve([[b.cx + 1, y], [b.cx + 2, y + L * 0.5], [b.cx + 2.2, b.nb + L - 1]]), ...(still ? [curve([[b.cx - n, b.nb - 6], [b.cx - n * 0.7, b.nb - 11], [b.cx, b.nb - 12.6], [b.cx + n * 0.7, b.nb - 11], [b.cx + n, b.nb - 6]])] : [])].join('');
    p.line(cords, 1.7); p.line(cords, 1, cordC); if (p.lod === 2) { p.items.push(<path key="plait" d={cords} fill="none" stroke={p.ink(light(cordC, 0.45))} strokeWidth=".5" strokeDasharray=".7 .9" />); }
    for (const [x, yy] of [[b.cx - 2.6, b.nb + L], [b.cx + 2.2, b.nb + L - 1]]) p.fill(poly([[x - 0.8, yy - 3], [x + 0.8, yy - 3], [x + 0.6, yy + 0.8], [x, yy + 1.6], [x - 0.6, yy + 0.8]]), tip, { line: 0.45 });
    set(p, b.cx, y + 1, S, art);
  };
  return { tie: true, still: (p) => alone(p, 14, 23, (q, b) => go(q, b, true)), on: { neck(p, b) { if (!b.male && b.year < 1970) front(p, b); go(p, b, false); } } };
}
const steer: Art = (p) => {
  p.fill(curve([[50, 6], [80, 14], [92, 46], [80, 82], [50, 94], [20, 82], [8, 46], [20, 14]], true), C.silver, { line: 3 }); p.shade(moon(50, 50, 42, 1.25), 0.26); p.fill(ell(50, 49, 33, 35, 0), '#2a9d98', { line: 2 });
  p.fill(curve([[14, 26], [22, 44], [40, 46], [50, 42], [60, 46], [78, 44], [86, 26], [80, 54], [62, 58], [50, 56], [38, 58], [20, 54]], true), C.ivory, { line: 2.2 }); p.fill(curve([[37, 46], [50, 42], [63, 46], [58, 64], [56, 80], [50, 84], [44, 80], [42, 64]], true), C.ivory, { line: 2.2 }); p.shade(curve([[52, 44], [63, 46], [58, 64], [56, 80], [50, 84]], true), 0.24); if (p.lod) { p.fill(oval(43, 58, 2.6, 3.4) + oval(57, 58, 2.6, 3.4) + oval(47.4, 77, 1.5, 2) + oval(52.6, 77, 1.5, 2), C.ink, { line: 0 }); p.dot(50, 50, 3, C.red, 1); }
};

// ---------------------------------------------------------------- silk at the throat

function cravat(f: Cloth, style: 'tucked' | 'wedding', pin?: string): Prop {
  const go = (p: Pen, b: Body, still: boolean) => {
    const { cx, nb } = b, n = b.neck, w = style === 'wedding' ? 1.06 : 1.0, X = (d: number) => cx + d, low = style === 'wedding' ? 17 : 15;
    if (still) { const d = curve([[X(-n * 0.93), nb - 4.4], [X(-n * 0.8), nb - 8], [X(0), nb - 10], [X(n * 0.8), nb - 8], [X(n * 0.93), nb - 4.4]]); p.line(d, 4.8); p.line(d, 3.6, dark(f.c, 0.45)); }
    if (style === 'wedding') p.fill(poly([[X(-n * 1.08), nb - 9], [X(0), nb - 5], [X(n * 1.08), nb - 9], [X(n * 1.12), nb - 3], [X(0), nb + 1], [X(-n * 1.12), nb - 3]]), C.white, { line: 0.5 });
    const ring = curve([[X(-n * w), nb - 7], [X(-n * 0.5), nb - 4.4], [X(0), nb - 3.4], [X(n * 0.5), nb - 4.4], [X(n * w), nb - 7], [X(n * w + 0.6), nb - 1], [X(n * 0.55), nb + 2.6], [X(0), nb + 4], [X(-n * 0.55), nb + 2.6], [X(-n * w - 0.6), nb - 1]], true);
    p.cloth(ring, f, { line: 0.6 });
    // one end goes under, and the other falls over it
    const under = curve([[X(1), nb - 2.5], [X(6.8), nb + 1.6], [X(6.9), nb + 7.4], [X(3.4), nb + low - 1], [X(-1), nb + 8]], true), over = curve([[X(-6), nb - 3.2], [X(1.2), nb - 3.8], [X(4.6), nb - 0.4], [X(5.2), nb + 5.6], [X(2.2), nb + low - 2.6], [X(-1.4), nb + low + 0.6], [X(-5.4), nb + 9.6], [X(-7.4), nb + 3]], true);
    p.cloth(under, { ...f, c: dark(f.c, 0.3) }, { line: 0.6, angle: 30 }); p.cloth(over, f, { line: 0, angle: -20 });
    p.group({ clip: over }, () => { p.shade(curve([[X(2), nb - 4], [X(6), nb - 1], [X(6.4), nb + 7], [X(0), nb + low + 1], [X(2.4), nb + 6]], true), 0.26); p.shine(curve([[X(-4.6), nb - 1], [X(-3.4), nb - 1.4], [X(-2.2), nb + 6], [X(-2.8), nb + 9]], true), 0.24); });
    p.line(over, 0.6); if (p.lod) p.line(curve([[X(-3.6), nb - 2.6], [X(-2.4), nb + 2], [X(-1.4), nb + 9]]) + curve([[X(0.4), nb - 3], [X(1), nb + 2], [X(0.6), nb + 8]]) + curve([[X(-n * 0.85), nb - 4.4], [X(-n * 0.5), nb - 1.6], [X(-5.6), nb]]) + curve([[X(n * 0.85), nb - 4.4], [X(n * 0.55), nb - 1.4], [X(5), nb + 0.4]]), 0.32, undefined, 0.6);
    if (pin) { p.dot(X(-0.8), nb + 4.4, 1.7, pin, 0.5); p.shade(moon(X(-0.8), nb + 4.4, 1.6, 1.4), 0.25); p.dot(X(-1.4), nb + 3.8, 0.5, C.white); }
  };
  return { tie: true, still: (p) => alone(p, 14, 19, (q, b) => go(q, b, true)), on: { neck: (p, b) => go(p, b, false) } };
}

const fishTie: Prop = (() => {
  const go = (p: Pen, x: number, y: number, k: number, L: number) => {
    const d = curve([[x, y + 2.6], [x + 2.6 * k, y + 5.4], [x + 4.9 * k, y + L * 0.42], [x + 3.6 * k, y + L * 0.68], [x + 1.3 * k, y + L * 0.84], [x - 1.3 * k, y + L * 0.84], [x - 3.6 * k, y + L * 0.68], [x - 4.9 * k, y + L * 0.42], [x - 2.6 * k, y + 5.4]], true);
    p.fill(curve([[x - 1, y + L * 0.8], [x - 5 * k, y + L], [x, y + L * 0.94], [x + 5 * k, y + L], [x + 1, y + L * 0.8]], true), C.orange, { line: 0.6 }); for (const s of [-1, 1]) p.fill(poly([[x + s * 4 * k, y + L * 0.36], [x + s * 7 * k, y + L * 0.52], [x + s * 4.2 * k, y + L * 0.54]]), C.orange, { line: 0.5 });
    p.cloth(d, { c: '#4f97a8', weave: 'scales', with: C.cream, size: 0.8 }, { line: 0 });
    p.group({ clip: d }, () => { p.fill(curve([[x - 6, y], [x + 6, y], [x + 6, y + 6.6], [x, y + 8.8], [x - 6, y + 6.6]], true), C.teal, { line: 0.4 }); p.shade(poly([[x + 1.6, y], [x + 7, y], [x + 7, y + L], [x + 0.6, y + L]]), 0.24); }); p.line(d, 0.6);
    p.dot(x - 1.5, y + 5.6, 1, C.cream, 0.4); p.dot(x + 1.5, y + 5.6, 1, C.cream, 0.4); p.dot(x - 1.4, y + 5.8, 0.45, C.ink); p.dot(x + 1.4, y + 5.8, 0.45, C.ink);
    p.fill(curve([[x - 1.7, y], [x, y - 0.3], [x + 1.7, y], [x + 1.3, y + 3.2], [x, y + 3.6], [x - 1.3, y + 3.2]], true), C.orange, { line: 0.6 });
  };
  return { tie: true, still: (p) => alone(p, 11.4, 22, (q) => { collarLoop(q, { c: C.orange }, 1.8); go(q, 50, 90.6, 1.15, 22); }), on: { neck(p, b) { if (!b.male) front(p, b); go(p, b.cx, b.nb - 1.4, Math.min(1.1, b.neck / 9.6), 19); } } };
})();

export const TIES: Props = {
  hbclip: (() => { const t = tie({ cloth: { c: C.wine, weave: 'dots', with: C.straw, size: 0.9 }, w: 3.2, knot: 'four' }); return { ...t, still(p: Pen) { alone(p, 5.5, 23, (q) => { q.line('M46 89.6H54M46.4 91.4H53.6', 1.5); q.line('M46 89.6H54M46.4 91.4H53.6', 0.8, C.silver); hangTie(q, 50, 90.4, 1.1, 23, { cloth: { c: C.wine, weave: 'dots', with: C.straw, size: 0.9 }, w: 3.9 }); q.fill(box(48.6, 87.6, 2.8, 3.2, 0.5), C.silver, { line: 0.5 }); }); } }; })(),
  hbregiment: tie({ cloth: { c: C.navy }, w: 4.1, paint: bands([C.navy, 2.5], [C.gold, 0.5], [C.red, 1.5], [C.gold, 0.5]) }),
  hbfans: tie({ cloth: { c: C.teal }, w: 4.1, paint: fans, lining: C.gold }),
  hbtower: tie({ cloth: { c: '#15304d' }, w: 4.9, knot: 'windsor', art: skyline, size: 10, down: 10.6 }),
  hbhula: tie({ cloth: { c: '#e8b23c' }, w: 5.2, knot: 'windsor', art: dancer, size: 10.2, down: 10.2, lining: C.teal }),
  hbtrout: tie({ cloth: { c: '#2d5b52' }, w: 5.1, knot: 'windsor', art: trout, size: 9.8, down: 10.2 }),
  hbaces: tie({ cloth: { c: '#8f1f2b' }, w: 4.8, knot: 'windsor', art: aces, size: 10.5, down: 10.6 }),
  hbatoms: tie({ cloth: { c: '#2c3454' }, w: 4, paint: allOver(4.9, 2.1, atom) }),
  hbknitted: tie({ cloth: { c: C.green, weave: 'knit', size: 0.75 }, w: 2.7, knot: 'slim', square: true }),
  hbseven: tie({ cloth: { c: '#7a1730', weave: 'dots', with: '#f3d9a0', size: 0.62 }, w: 4.5, knot: 'windsor' }),
  hbnarrow: tie({ cloth: { c: C.coal }, w: 1.9, knot: 'slim', on: (p, x, y) => { p.fill(box(x - 2.6, y + 8.4, 5.2, 1.25, 0.3), C.gold, { line: 0.45 }); p.shine(box(x - 2, y + 8.6, 2.4, 0.4), 0.7); } }),
  hbstirrup: tie({ cloth: { c: '#1f4f86' }, w: 4.3, knot: 'windsor', paint: allOver(2.7, 0.95, stirrup) }),
  hbplate: tie({ cloth: { c: '#c65a22', weave: 'paisley', with: '#f7d27e', size: 1.15 }, w: 7.6, knot: 'fat', loud: true, lining: C.plum }),
  hbrings: tie({ cloth: { c: '#5a3018' }, w: 7.2, knot: 'fat', loud: true, paint: circles, knotC: { c: C.orange } }),
  hbleather: tie({ cloth: { c: '#b8242c' }, w: 1.8, knot: 'slim', square: true, paint: (p, b) => { if (b.w > 0) for (let y = b.top + 4.6; y < b.bot; y += 5.4) p.line(`M${n2(b.x - 3)} ${n2(y)}H${n2(b.x + 3)}`, 0.4, dark(C.red, 0.6)); } }),
  hbpiano: tie({ cloth: { c: C.white }, w: 3, knot: 'slim', square: true, paint: keys, knotC: { c: C.coal } }),
  hbyellow: tie({ cloth: { c: '#e9bd3e', weave: 'dots', with: C.sapphire, size: 0.85 }, w: 4.3, knot: 'windsor' }),
  hbducks: tie({ cloth: { c: '#27365e' }, w: 4.5, knot: 'windsor', paint: allOver(5.3, 2.1, duck) }),
  hbfish: fishTie,
  hbbow: bow({ cloth: { c: C.coal }, w: 7, h: 2.9 }),
  hbwhitebow: bow({ cloth: { c: C.white, weave: 'beads', with: '#cfc6b4', size: 0.7 }, w: 6.6, h: 2.5, cut: 'bat', wing: true }),
  hbspots: bow({ cloth: { c: C.sapphire, weave: 'dots', with: C.white, size: 1.05 }, w: 7.2, h: 3, cut: 'point' }),
  hbvelvet: bow({ cloth: { c: '#74264f', weave: 'cord', size: 0.5 }, w: 10.6, h: 4.7 }),
  hblights: bow({ cloth: { c: C.red }, w: 8.4, h: 3.5, on: (p, x, y) => { for (const s of [-1, 1]) for (const [dx, dy, c] of [[3, -1.1, C.gold], [5.6, -2, C.mint], [7.1, 0, C.gold], [5.6, 2, C.sky], [3, 1.1, C.mint]] as [number, number, string][]) { p.dot(x + s * dx, y + dy, 0.95, light(c, 0.3), 0.4); if (p.lod) p.dot(x + s * dx - 0.3, y + dy - 0.3, 0.32, C.white); } } }),
  hbsilkbow: bow({ cloth: { c: '#f2dfc0' }, w: 9.4, h: 4, cut: 'soft', tails: 15 }),
  hbribbon: bow({ cloth: { c: C.coal }, w: 5.6, h: 1.7, cut: 'soft', tails: 13 }),
  hbbolo: bolo(steer, C.coal, C.silver),
  hbcravat: cravat({ c: '#8c2136', weave: 'paisley', with: '#f0c978', size: 0.8 }, 'tucked'),
  hbwedding: cravat({ c: '#aab4bd', weave: 'moire', with: C.white, size: 0.5 }, 'wedding', '#f7efdf'),
};
