// A face in colour. The engraver builds one out of lines; this is how a commercial artist did it for a magazine cover: a base colour, one
// decisive shape of shadow down the side away from the lamp, a few planes of light, and as few dark lines as will hold it together.
//
// It draws from the same measurements as the engraving (`Sit`, worked out in portrait.tsx), so it is always the same person.
import type { HairSpec, Look as Mien } from '../portrait';
import type { Litho } from './colour';
import { blend, luma } from './inks';
import { along, bumpy, c01, clamp, curve, cut, ellipse, f1, hash, lerp, mir, offset, poly, type Pt } from './plate';

export interface EyeShape { ex: number; inner: Pt; outer: Pt; upper: Pt[]; lower: Pt[]; open: string; ir: number; icx: number; icy: number }
export interface BrowShape { pts: Pt[]; thick: number; thin: boolean }
export interface HairShape { oL: Pt[]; oR: Pt[]; iL: Pt[]; iR: Pt[]; pk: number; topC: Pt; hlC: Pt; outer: Pt[]; d: string }
/** Where everything is on the sitter, and what the years have done. */
export interface Sit {
  cx: number; top: number; H: number; browY: number; eyeY: number; noseY: number; mouthY: number; jawY: number; chinY: number;
  hwCheek: number; hwTemple: number; hwJaw: number; hwChin: number; RS: Pt[]; faceD: string; faceClip: string; sag: number;
  ew: number; eh: number; eh0: number; eyeDX: number; nw: number; mw: number; upL: number; loL: number; neckW: number; nb: number; neckD: string; neckR: Pt[];
  male: boolean; child: boolean; adult: boolean; ea: number; heavy: boolean; gaunt: boolean; inside: boolean; seed: number; ow: number; brimY: number; hatted: boolean; drink: boolean;
  grey: number; rec: number; jawGene: number; noseGene: number; chinGene: number; beardGene: number; lidGene: number; crooked: number;
  E: Mien; spec: HairSpec; ownHair: boolean; streak: boolean; live: boolean;
  eye(g: -1 | 1): EyeShape; brow(g: -1 | 1): BrowShape; corner(g: number): number; hair(): HairShape; strands(h: HairShape): [Pt[], Pt[]][]; beardRegion(v: number): Pt[];
  beard: 'pencil' | 'chevron' | 'walrus' | 'handlebar' | 'horseshoe' | 'goatee' | 'full' | 'short' | null; stubble: boolean; rr(i: number): number; mk(k: string): boolean; underHat?: string;
}

/** The parts of a head, each drawn when the engraver would have drawn his. */
export function faceInColour(S: Litho, m: Sit) {
  const { cx, top, H, browY, eyeY, noseY, mouthY, jawY, chinY, hwCheek, hwTemple, hwJaw, hwChin, ew, eh, eyeDX, nw, mw, upL, loL, neckW, nb, male, child, adult, ea, E, spec, ow } = m;
  const B = S.blood, P = S.paint, lo = S.lod === 0, hi = S.lod === 2;
  const fine = (w: number) => S.w(w), L = (d: string, w: number, c = B.line, o?: number) => S.path(d, S.stroke(w, { stroke: c, opacity: o }));
  const soft = child ? 0.5 : male ? 0 : 0.34; // how far the shadow keeps to the edge of a younger or a softer face

  function neck() {
    S.path(m.neckD, { fill: B.skin });
    S.group({ clipPath: S.clip('n', m.neckD) }, () => {
      // what the head throws on it, longer on the far side
      S.path(curve([[cx - neckW * 1.5, jawY - 4], [cx - neckW * 1.2, jawY + 3], [cx - neckW * 0.3, chinY + 3.4], [cx + neckW * 0.35, chinY + 6.5], [cx + neckW * 0.5, nb + 1], [cx + neckW * 0.62, nb + 12], [cx + neckW * 3, nb + 14], [cx + neckW * 3, jawY - 6]], true), { fill: B.skin2 });
      if (!lo) S.path(curve([[cx - neckW * 1.3, jawY - 3], [cx - neckW * 0.5, chinY + 0.4], [cx + neckW * 0.5, chinY + 2.2], [cx + neckW * 1.4, jawY + 5], [cx + neckW * 1.4, jawY - 5]], true), { fill: B.skin3, fillOpacity: 0.55 });
      if (hi && male && adult) { S.path(curve([[cx - 1.6, chinY + 6.2], [cx - 0.3, chinY + 5], [cx + 0.9, chinY + 6.6], [cx - 0.2, chinY + 8]], true), { fill: B.skin3, fillOpacity: 0.4 }); }
      if (!lo && ea >= 60) for (const g of [-1, 1]) S.path(cut([[cx + g * neckW * 0.62, jawY + 4], [cx + g * neckW * 0.5, lerp(jawY, nb, 0.6)], [cx + g * neckW * 0.28, nb + 1]], fine(0.7), 0.5), { fill: g < 0 ? B.skin2 : B.skin3 });
    });
    L(curve(mir(m.neckR.slice(0, 3)).reverse()), ow * 0.8, S.ink); L(curve(m.neckR.slice(0, 3)), ow * 0.8, S.ink);
  }

  function ear(g: -1 | 1, d: string, X: (k: number) => number, eTop: number, eBot: number, out: number, cauli: boolean) {
    S.path(d, { fill: g === 1 ? B.skin2 : blend(B.skin, B.flush, 0.3) });
    if (!lo) {
      S.path(curve([[X(0.12), eTop + 2], [X(0.6), eTop + 1.2], [X(0.7), lerp(eTop, eBot, 0.45)], [X(0.3), lerp(eTop, eBot, 0.72)], [X(0.34), lerp(eTop, eBot, 0.4)]], true), { fill: g === 1 ? B.skin3 : B.skin2 });
      if (hi && g === -1) S.path(cut([[X(0.7), eTop + 0.5], [X(0.84), lerp(eTop, eBot, 0.3)], [X(0.68), lerp(eTop, eBot, 0.66)]], out * 0.2, 0.4), { fill: B.lit });
    }
    L(d, ow * (cauli ? 1.2 : 0.85), S.ink);
  }

  /** The edge of the shadow, from the temple down to the chin. */
  function terminator(): Pt[] {
    const edge = (y: number) => { const a = along(m.RS, 5); let best = a[0][0]; for (const q of a) if (Math.abs(q[1] - y) < 2.5) best = q[0]; return best - cx; };
    const at = (x: number, y: number): Pt => [cx + lerp(x, Math.max(x, edge(y) * 0.97), soft), y];
    return [at(hwTemple * 0.86, top - 2), at(hwTemple * 0.76, top + H * 0.2), at(hwCheek * 0.78, browY - H * 0.02), at(hwCheek * 0.86, eyeY + H * 0.02), at(hwCheek * 0.8, eyeY + H * 0.1), at(hwCheek * (m.gaunt ? 0.46 : 0.58), noseY + H * 0.005),
      at(Math.min(mw + H * 0.055, hwJaw * 0.72), mouthY - H * 0.005), at(Math.min(mw + H * 0.045, hwJaw * 0.68), mouthY + H * 0.06), at(hwChin * 0.82, chinY - H * 0.055), at(hwChin * 0.35, chinY + 1)];
  }

  function face() {
    S.path(m.faceD, { fill: B.skin });
    S.group({ clipPath: m.faceClip }, () => {
      const T = terminator();
      S.path(`${curve(T)}L${cx + 40} ${f1(chinY + 4)}V${f1(top - 6)}Z`, { fill: B.skin2 });
      if (!lo) {
        // light come back from the wall on to the far side of the jaw
        const e = along([m.RS[2], m.RS[3], m.RS[4], m.RS[5]], 5);
        S.path(poly([...offset(e, (t) => 0.15 + 1.5 * Math.sin(Math.PI * Math.min(1, t * 1.05))), ...e.slice().reverse()]), { fill: B.rim, fillOpacity: 0.85 });
        // the planes that face the lamp
        const fh = Math.max(spec.hl + 2.4, m.hatted ? m.brimY + H * 0.1 : 0);
        if (browY - fh > 5) S.path(curve([[cx - hwTemple * 0.66, browY - 3.2], [cx - hwTemple * 0.6, lerp(fh, browY, 0.3)], [cx - hwTemple * 0.18, fh], [cx + hwTemple * 0.2, lerp(fh, browY, 0.24)], [cx - hwTemple * 0.05, lerp(fh, browY, 0.62)], [cx - hwTemple * 0.36, browY - 3.6]], true), { fill: B.lit, fillOpacity: 0.62 });
        S.path(curve([[cx - hwCheek * 0.86, eyeY + H * 0.055], [cx - hwCheek * 0.55, eyeY + H * 0.075], [cx - hwCheek * 0.36, eyeY + H * 0.085], [cx - hwCheek * 0.44, eyeY + H * 0.135], [cx - hwCheek * 0.72, eyeY + H * 0.12]], true), { fill: B.lit, fillOpacity: 0.75 });
        S.path(ellipse(cx - hwChin * 0.34, chinY - H * 0.055, hwChin * 0.42, H * 0.022), { fill: B.lit, fillOpacity: 0.6 });
      }
      // blood in the cheeks
      const rouge = Math.max(child ? 0.5 : male ? 0.2 : 0.3, P.cheeks * 0.5) + (m.drink ? 0.25 : 0) - (m.inside || m.gaunt ? 0.2 : 0);
      if (rouge > 0) for (const g of [-1, 1]) S.path(ellipse(cx + g * hwCheek * 0.6, eyeY + H * (male ? 0.155 : 0.145), H * 0.085, H * 0.042), { fill: B.flush, fillOpacity: f1(c01(rouge) * (g === 1 ? 0.38 : 0.66)), transform: `rotate(${g * -16} ${f1(cx + g * hwCheek * 0.6)} ${f1(eyeY + H * 0.15)})` });
      // hollows
      if (adult && !lo && (m.gaunt || ea >= (male ? 56 : 70))) S.path(curve([[cx - hwCheek * 0.98, eyeY + H * 0.14], [cx - hwCheek * 0.74, noseY], [cx - (mw + 2.6), mouthY - H * 0.01], [cx - hwJaw * 0.78, mouthY + H * 0.03], [cx - hwCheek * 0.94, noseY + H * 0.03]], true), { fill: B.skin2, fillOpacity: m.gaunt ? 0.75 : 0.38 });
      // the sockets
      for (const g of [-1, 1] as const) {
        const ex = cx + g * eyeDX;
        S.path(curve([[ex - g * ew * 1.5, eyeY + eh * 0.5], [ex - g * ew * 1.36, browY + 1.6], [ex - g * ew * 0.2, browY + 1.2], [ex + g * ew * 1.15, browY + 2], [ex + g * ew * 1.3, eyeY - eh * 0.3], [ex, eyeY - eh * 0.6], [ex - g * ew * 0.95, eyeY + eh * 0.2]], true), { fill: B.skin2, fillOpacity: g === 1 ? (male ? 1 : 0.8) : child ? 0.3 : male ? 0.72 : 0.5 });
      }
      // what his hair throws on his forehead
      if (!m.ownHair && !spec.bald && !m.hatted) { const h = m.hair(), dy = H * (male ? 0.02 : 0.026), e = [...h.iL, h.hlC, ...h.iR.slice().reverse()].map(([x, y]) => [x + 0.7, y + dy] as Pt); S.path(`${curve(e)}V0H0V${f1(e[0][1])}Z`, { fill: B.skin2 }); }
      if (m.hatted) { const y = m.brimY + 2; S.path(curve([[cx - hwCheek - 3, y - 4], [cx - hwCheek - 3, y + H * 0.045], [cx - hwCheek * 0.3, y + H * 0.075], [cx + hwCheek * 0.4, y + H * 0.085], [cx + hwCheek + 3, y + H * 0.06], [cx + hwCheek + 3, y - 4]], true), { fill: B.skin2 }); S.path(curve([[cx - hwCheek - 3, y - 4], [cx - hwCheek - 3, y + H * 0.015], [cx, y + H * 0.035], [cx + hwCheek + 3, y + H * 0.02], [cx + hwCheek + 3, y - 4]], true), { fill: B.skin3, fillOpacity: 0.6 }); }
    });
    L(m.faceD, ow, S.ink);
  }

  function eyes() {
    for (const g of [-1, 1] as const) {
      const e = m.eye(g), { ex, inner, outer, upper, lower } = e, ey = eyeY;
      // the lid, between the lashes and the crease
      const crease: Pt[] = [[ex - g * ew * 0.95, ey - eh * 0.35], [ex - g * ew * 0.5, ey - eh * 1.5], [ex + g * ew * 0.15, ey - eh * (2 - m.lidGene * 0.5)], [ex + g * ew * 0.9, ey - eh * 1.15], [ex + g * ew * 1.06, ey - eh * 0.3]];
      if (!lo) {
        S.path(curve([...crease, ...upper.slice(1, -1).reverse()], true), { fill: P.lids ? blend(P.lids, B.skin2, g === 1 ? 0.45 : 0.3) : blend(B.skin, B.skin2, g === 1 ? 0.7 : 0.25) });
        L(curve(crease.slice(0, 4)), fine(m.lidGene < 0.6 ? 0.34 : 0.5), B.line, 0.85);
      }
      S.path(e.open, { fill: g === 1 ? '#e9dccb' : '#fbf3e6' });
      S.group({ clipPath: S.clip(g === 1 ? 'er' : 'el', e.open) }, () => {
        if (lo) { S.dot(e.icx, e.icy, e.ir * 0.98, { fill: blend(B.iris, '#140c0e', 0.5) }); return; }
        S.dot(e.icx, e.icy, e.ir, { fill: blend(B.iris, '#140c10', 0.62) }); S.dot(e.icx, e.icy + e.ir * 0.06, e.ir * 0.8, { fill: B.iris });
        if (hi) S.path(curve([[e.icx - e.ir * 0.55, e.icy + e.ir * 0.3], [e.icx, e.icy + e.ir * 0.72], [e.icx + e.ir * 0.55, e.icy + e.ir * 0.3], [e.icx, e.icy + e.ir * 0.42]], true), { fill: blend(B.iris, '#ffe2a0', 0.38) });
        S.dot(e.icx, e.icy, e.ir * 0.42, { fill: '#130d10' });
        S.path(curve([[inner[0], inner[1] - eh], [ex, ey - eh * 1.3], [outer[0], outer[1] - eh], [outer[0], outer[1] + 0.3], [ex + g * ew * 0.15, ey - eh * 0.46], [inner[0], inner[1] + 0.3]], true), { fill: '#3a1c34', fillOpacity: 0.34 });
        S.dot(e.icx - e.ir * 0.34, e.icy - e.ir * 0.34, e.ir * 0.21, { fill: '#fffdf6' });
      });
      const ink = luma(B.skin) > 0.3 || P.liner > 0.5 ? '#21120f' : '#120a0a', lash = (lo ? S.px(1.5) : Math.max(0.85, S.px(1.1))) * (1 + P.liner * 0.28) * (male ? 1 : 1.08);
      S.path(cut(upper, lash, g === 1 ? 0.7 : 0.62), { fill: ink });
      if (!male && !child) { const k = P.liner > 1 ? 1.5 : 0.9; if (!lo) S.path(cut([[outer[0] - g * 0.6, outer[1] - 0.15], [outer[0] + g * k, outer[1] - 0.55 * k]], lash * 0.85, 0.15), { fill: ink }); }
      if (!lo) {
        L(curve(lower.slice(0, 3)), fine(0.28), P.liner > 1 ? ink : B.skin3);
        // tired, or old
        if (adult && ea >= (male ? 44 : 54)) { S.path(cut([[ex - g * ew * 0.8, ey + eh * 1.05], [ex - g * ew * 0.1, ey + eh * 1.95], [ex + g * ew * 0.95, ey + eh * 1.3]], fine(0.55 + c01((ea - 50) / 30) * 0.5), 0.4), { fill: g === 1 ? B.skin3 : B.skin2 }); }
        else if (m.gaunt || m.inside) S.path(curve([[ex - g * ew * 0.9, ey + eh * 0.85], [ex, ey + eh * 1.1], [ex + g * ew * 0.9, ey + eh * 0.8], [ex, ey + eh * 2]], true), { fill: '#6a4a5e', fillOpacity: 0.32 });
      }
      const b = m.brow(g);
      S.path(cut(b.pts, lo ? Math.max(S.px(1.5), b.thick * 1.2) : b.thick, 0.3, 5, 0.25), { fill: B.brow });
      if (hi && !b.thin && !child) for (let i = 1; i < 6; i++) { const t = i / 6, a = along(b.pts, 6), q = a[Math.floor(t * (a.length - 1))]; S.path(poly([[q[0] - g * 0.2, q[1] + b.thick * 0.5], [q[0] + g * 0.9, q[1] - b.thick * 0.62]], false), S.stroke(0.26, { stroke: B.brow })); }
    }
  }

  function nose() {
    const k = m.crooked * 1.1, roman = (m.noseGene - 0.5) * 1.6, tip = adult ? (m.noseGene - 0.5) * 1.1 + m.sag * 0.6 : 0, at = (t: number) => lerp(browY, noseY, t), tx = cx + k * 0.45, small = child ? 0.6 : male ? 1 : 0.78;
    // the plane that turns from the lamp
    S.path(curve([[cx + 1.3, at(0.1)], [cx + 1 + roman * 0.5 + k * 0.7, at(0.38)], [cx + 0.9 + nw * 0.16 + k * 0.35, at(0.7)], [tx + nw * 0.3, noseY - H * 0.022], [tx + nw * 0.22, noseY + 0.9 + tip], [tx + nw * 0.84, noseY + 0.5], [tx + nw * 1.04, noseY - H * 0.014], [tx + nw * 0.78, noseY - H * 0.046], [cx + 1.6 + nw * 0.5 * small + k * 0.35, at(0.64)], [cx + 1.1 + 1.9 * small + k * 0.5, at(0.34)], [cx + 1.3 + 2.6 * small, at(0.12)]], true), { fill: B.skin2 });
    if (lo) { S.path(cut([[tx - nw * 0.85, noseY - 0.2], [tx - nw * 0.3, noseY + 0.7], [tx + nw * 0.4, noseY + 0.8], [tx + nw * 0.95, noseY - 0.3]], S.px(1.25), 0.55), { fill: B.line }); return; }
    S.path(cut([[cx - 0.5 + k * 0.5, at(0.22)], [cx - 0.35 + roman * 0.4 + k * 0.7, at(0.45)], [cx - 0.25 + k * 0.4, at(0.78)]], 1.25 * small, 0.6), { fill: B.lit });
    S.path(ellipse(tx - nw * 0.18, noseY - H * 0.021, nw * 0.26, H * 0.013), { fill: B.lit });
    if (m.drink || child) S.path(ellipse(tx - nw * 0.1, noseY - H * 0.012, nw * 0.72, H * 0.026), { fill: B.flush, fillOpacity: 0.55 });
    // what it throws on the lip
    S.path(curve([[tx - nw * 0.5, noseY + 0.3], [tx, noseY + 1 + tip], [tx + nw * 0.9, noseY + 0.4], [tx + nw * 0.95, noseY + 1.6], [tx + nw * 0.35, noseY + 2.5 + tip * 0.5], [tx - nw * 0.2, noseY + 1.7 + tip * 0.6]], true), { fill: B.skin3, fillOpacity: 0.75 });
    for (const g of [-1, 1] as const) {
      S.path(cut([[tx + g * nw * 0.72, noseY - H * 0.05], [tx + g * nw * 1.04, noseY - H * 0.016], [tx + g * nw * 0.8, noseY + 0.5], [tx + g * nw * 0.42, noseY + 0.6]], fine(g === 1 ? 0.62 : 0.5), 0.45), { fill: B.line });
      S.path(ellipse(tx + g * nw * 0.46, noseY + 0.1, nw * 0.24, nw * 0.13 * (m.noseGene < 0.3 ? 1.5 : 1)), { fill: blend(B.line, '#140608', 0.45), transform: `rotate(${g * 14} ${f1(tx + g * nw * 0.46)} ${f1(noseY)})` });
    }
    L(curve([[tx - nw * 0.34, noseY + 0.45], [tx, noseY + 0.95 + tip], [tx + nw * 0.34, noseY + 0.45]]), fine(0.3));
    if (m.crooked && hi) L(curve([[cx - 1.3 + k * 0.2, at(0.33)], [cx - 0.6 + k * 0.6, at(0.45)], [cx - 1 + k * 0.4, at(0.55)]]), 0.35, B.skin3);
  }

  function mouth() {
    const down = (adult ? m.sag * 0.8 : 0) + (m.jawGene > 0.7 && male ? 0.2 : 0), cL = m.corner(-1), cR = m.corner(1), w = mw * E.mw;
    const l: Pt = [cx - w, mouthY + 0.25 + down + cL], r: Pt = [cx + w, mouthY + 0.25 + down + cR];
    const line: Pt[] = [l, [cx - mw * 0.45, mouthY - 0.12 + cL * 0.12], [cx, mouthY + 0.18 - (cL + cR) * 0.16], [cx + mw * 0.45, mouthY - 0.12 + cR * 0.12], r];
    const lip = P.lips ?? B.lip, dk = blend(lip, '#3a0d1a', P.lips ? 0.34 : 0.3), slack = (male ? 1 : 1.12) * (P.lips ? 1.1 : 1);
    const upper: Pt[] = [l, [cx - mw * 0.62, mouthY - upL * 0.62 * slack], [cx - mw * 0.26, mouthY - upL * 1.06 * slack], [cx, mouthY - upL * 0.76 * slack], [cx + mw * 0.26, mouthY - upL * 1.06 * slack], [cx + mw * 0.62, mouthY - upL * 0.62 * slack], r];
    const g0 = E.gape ?? 0, lower: Pt[] = [[l[0] + w * 0.12, l[1] + 0.15 + g0 * 0.3], [cx - mw * 0.5, mouthY + loL * 0.86 * slack + g0], [cx, mouthY + loL * 1.06 * slack + g0], [cx + mw * 0.5, mouthY + loL * 0.86 * slack + g0], [r[0] - w * 0.12, r[1] + 0.15 + g0 * 0.3]];
    // under the lip
    if (!lo) S.path(curve([[cx - mw * 0.55, mouthY + loL + 0.5 + g0], [cx, mouthY + loL + 1 + g0], [cx + mw * 0.72, mouthY + loL + 0.2 + g0], [cx + mw * 0.4, mouthY + loL + 2.5 + g0], [cx - mw * 0.25, mouthY + loL + 2 + g0]], true), { fill: B.skin2 });
    S.path(curve([...lower, ...line.slice(1, -1).reverse()], true), { fill: lip });
    S.path(curve([...upper, ...line.slice(1, -1).reverse()], true), { fill: dk });
    if (E.gape) S.path(curve([l, [cx, mouthY - 0.2], r, [cx + mw * 0.4, mouthY + E.gape], [cx - mw * 0.4, mouthY + E.gape]], true), { fill: '#3a0f16' });
    if (!lo) S.path(curve([[cx - mw * 0.55, mouthY + loL * 0.36 + g0], [cx - mw * 0.1, mouthY + loL * 0.5 + g0], [cx + mw * 0.16, mouthY + loL * 0.42 + g0], [cx - mw * 0.12, mouthY + loL * 0.78 + g0], [cx - mw * 0.42, mouthY + loL * 0.68 + g0]], true), { fill: blend(lip, '#ffe6d2', P.lips ? 0.5 : 0.34), fillOpacity: male ? 0.7 : 0.95 });
    if (!E.gape) S.path(cut(line, lo ? S.px(1.35) : Math.max(0.72, S.px(1)), 0.5, 5, 0.2), { fill: blend(B.line, '#2a0610', 0.5) });
    if (lo) return;
    for (const g of [-1, 1]) S.path(cut([[cx + g * (w - 0.4), mouthY + 0.2 + down + m.corner(g)], [cx + g * (w + 1), mouthY + 0.5 + down * 1.3 + m.corner(g) * 1.35]], fine(0.55), 0.3), { fill: B.skin3 });
    if (male && m.chinGene > 0.78) S.path(cut([[cx + 0.2, chinY - H * 0.068], [cx, chinY - H * 0.026]], fine(0.55), 0.4), { fill: B.skin3 });
    if (E.mc < -0.8) for (const g of [-1, 1]) S.path(cut([[cx + g * (nw * 1.3 + 0.8), noseY - 0.2], [cx + g * (w + 2), mouthY - 2], [cx + g * (w + 2.3), mouthY + 0.6]], fine(ea >= 26 ? 0.6 : 0.4), 0.5), { fill: g === 1 ? B.skin3 : B.skin2 });
    if (m.heavy) S.path(cut([[cx - hwChin * 1.9, chinY + 0.4], [cx, chinY + 3], [cx + hwChin * 1.9, chinY + 0.4]], 0.95, 0.5), { fill: B.skin3 });
  }

  function lines() {
    if (!adult || lo) return;
    const t = c01((ea - (male ? 34 : 46)) / 34), C = (g: number) => (g === 1 ? B.skin3 : blend(B.skin2, B.skin3, 0.5));
    if (ea >= (male ? 33 : 44)) for (const g of [-1, 1]) S.path(cut([[cx + g * nw * 1.12, noseY - H * 0.045], [cx + g * (nw * 1.45 + 0.6), noseY + H * 0.015], [cx + g * (mw + 1.2), mouthY + H * 0.012], [cx + g * (mw + 1.6), mouthY + H * 0.045 + t * 1.6]], fine((0.45 + t * (male ? 0.75 : 0.5)) * (g === 1 ? 1.2 : 0.95)), 0.35), { fill: C(g) });
    if (ea >= (male ? 42 : 56) && !spec.fringe) for (let i = 0; i < (ea >= 62 ? 3 : ea >= 50 ? 2 : 1); i++) {
      const y = browY - H * (0.078 + i * 0.045); if ((y < spec.hl + 2 && !spec.bald) || (m.hatted && y < m.brimY + 4)) continue;
      S.path(cut([[cx - hwTemple * 0.55, y + 0.7], [cx - hwTemple * 0.15, y - 0.2], [cx + hwTemple * 0.25, y - 0.15], [cx + hwTemple * 0.58, y + 0.7]], fine(lerp(0.4, 0.66, t) * (1 - i * 0.12)), 0.5), { fill: B.skin2 });
    }
    if (ea >= (male ? 44 : 52)) for (const g of [-1, 1]) for (let i = 0; i < (ea >= 58 ? 3 : 2); i++) { const x = cx + g * (eyeDX + ew + 0.8), y = eyeY - 0.6 + i * 1.05; S.path(cut([[x, y], [x + g * (2 + i * 0.3), y - 0.8 + i * 0.95]], fine(0.4), 0.3), { fill: C(g) }); }
    if (ea >= (male ? 58 : 66)) for (const g of [-1, 1]) S.path(cut([[cx + g * (mw + 1.6), mouthY + H * 0.055], [cx + g * (mw + 2.4), chinY - H * 0.07], [cx + g * hwChin * 1.5, chinY - H * 0.025]], fine(0.6), 0.4), { fill: C(g) });
    if ((ea >= (male ? 52 : 64) || m.mk('didtime') || E.furrow) && !E.sad) for (const g of [-1, 1]) S.path(cut([[cx + g * 1.3, browY - 1.6], [cx + g * 0.8, browY + 1.6]], fine(E.furrow ? 0.75 : 0.5), 0.6), { fill: B.skin3 });
  }

  function marks() {
    if (!m.mk('scar')) return;
    const g = m.rr(50) < 0.5 ? -1 : 1, pts: Pt[] = [[cx + g * hwCheek * 0.32, eyeY + H * 0.07], [cx + g * hwCheek * 0.55, noseY], [cx + g * hwCheek * 0.74, mouthY + H * 0.02]];
    S.path(cut(offset(along(pts, 3), () => -0.35), lo ? S.px(1.6) : 1.25, 0.5), { fill: blend(B.skin2, '#8a2f3a', 0.35) }); S.path(cut(pts, lo ? S.px(1) : 0.8, 0.5), { fill: blend(B.lit, '#ffe9e0', 0.4) });
    if (hi) along(pts, 2).slice(1, -1).forEach(([x, y]) => L(poly([[x - 0.9, y - 0.5], [x + 0.9, y + 0.5]], false), 0.28, B.skin3));
  }

  function beard() {
    if (!male || !adult) return;
    const c = B.beard, d2 = blend(c, '#140c12', 0.45), lt = luma(c) > 0.55 ? blend(c, '#ffffff', 0.4) : blend(c, '#e0b890', 0.3), edge = lo ? S.px(0.8) : Math.max(0.35, S.px(0.7));
    const five = !m.beard && !m.stubble && m.beardGene > 0.5 && luma(c) < 0.3;
    if (!m.beard) {
      if (!m.stubble && !five) return;
      const d = curve([...m.beardRegion(0), [cx + mw * 0.4, mouthY - upL - 1.1], [cx, noseY + 2], [cx - mw * 0.4, mouthY - upL - 1.1]], true) + ellipse(cx, mouthY + loL * 0.3, mw * 0.95, loL + 0.9);
      S.group({ clipPath: m.faceClip }, () => S.path(d, { fill: blend(c, '#4a5060', 0.5), fillOpacity: m.stubble ? 0.36 : 0.16, fillRule: 'evenodd' })); return;
    }
    const b = m.beard;
    if (b === 'full' || b === 'short') {
      const vol = b === 'full' ? 2.2 + m.beardGene * 1.6 : 0.6, outer = m.beardRegion(vol), d = curve(outer, true), hole = ellipse(cx, mouthY + loL * 0.5, mw * 0.84, loL + 0.9);
      S.path(d + hole, { fill: c, fillRule: 'evenodd', fillOpacity: b === 'short' ? 0.86 : 1 });
      S.group({ clipPath: S.clip('bb', d) }, () => {
        S.path(curve([[cx + hwJaw * 0.6, eyeY], [cx + mw + 1.5, mouthY + 2], [cx + hwChin * 0.4, mouthY + loL + 3], [cx + hwChin * 0.5, chinY + 8], [cx + 40, chinY + 8], [cx + 40, eyeY]], true), { fill: d2, fillOpacity: 0.8 });
        if (!lo && b === 'full') { for (const [x, y, k] of [[-0.95, 0.1, 1], [-0.6, 0.35, 1.2], [-0.2, 0.5, 1.1], [0.2, 0.52, 0.8]] as const) S.path(cut([[cx + x * hwJaw, lerp(mouthY, chinY, y)], [cx + x * hwJaw * 0.85, lerp(mouthY, chinY, y + 0.35)], [cx + x * hwJaw * 0.6, lerp(mouthY, chinY, y + 0.66)]], 0.9 * k, 0.4), { fill: lt, fillOpacity: 0.75 }); }
      });
      L(curve(lo || b === 'short' ? outer.slice(2, -2) : bumpy(outer.slice(2, -2), 0.5, 1.6)), b === 'full' ? ow * 0.85 : edge, b === 'full' ? S.ink : d2);
    }
    if (b === 'pencil') { for (const g of [-1, 1]) S.path(cut([[cx + g * 0.7, mouthY - upL - 0.3], [cx + g * mw * 0.5, mouthY - upL - 0.5], [cx + g * (mw - 0.1), mouthY - 0.35]], lo ? S.px(1.2) : fine(1), 0.5), { fill: c }); return; }
    if (b !== 'short') {
      const ext = b === 'walrus' ? 1.6 : b === 'handlebar' ? 0.8 : 0.5, droop = b === 'walrus' ? 2.4 : 0.4, ty = noseY + 1.6, ly = b === 'walrus' ? mouthY + 0.8 : mouthY - 0.15;
      const R: Pt[] = [[cx + nw * 0.25, ty], [cx + nw * 0.95, ty + 0.3], [cx + mw + ext, mouthY + droop], [cx + mw * 0.5, ly + 0.1]], d = curve([...mir(R).reverse(), [cx, ly + 0.2], ...R, [cx, ty + 0.3]], true);
      if (b === 'handlebar') for (const g of [-1, 1]) S.path(cut([[cx + g * (mw - 0.6), mouthY], [cx + g * (mw + 2.6), mouthY - 0.1], [cx + g * (mw + 3.4), mouthY - 2.4]], lo ? S.px(1.6) : 1.5, 0.2), { fill: c });
      if (b === 'horseshoe') for (const g of [-1, 1]) S.path(cut([[cx + g * (mw + 0.4), mouthY - 0.4], [cx + g * (mw + 0.9), mouthY + loL + 2], [cx + g * (mw + 0.8), chinY - H * 0.02]], lo ? S.px(2) : 2.1, 0.4, 5, 0.5), { fill: c });
      S.path(d, { fill: c });
      if (!lo) { S.group({ clipPath: S.clip('mo', d) }, () => { S.path(poly([[cx + 0.6, ty - 2], [cx + 1.6, ly + 3], [cx + 20, ly + 4], [cx + 20, ty - 2]]), { fill: d2, fillOpacity: 0.55 }); for (let i = 0; i < 3; i++) S.path(cut([[cx - 0.8 - i * mw * 0.26, ty + 0.5], [cx - 1.4 - i * mw * 0.32, ly - 0.2 + i * 0.3]], 0.5, 0.4), { fill: lt, fillOpacity: 0.8 }); }); }
      L(d, edge, d2);
    }
    if (b === 'goatee') { const d = curve([[cx - mw * 0.7, mouthY + loL + 0.6], [cx, mouthY + loL + 0.9], [cx + mw * 0.7, mouthY + loL + 0.6], [cx + hwChin * 1.05, chinY - 1], [cx, chinY + 0.9], [cx - hwChin * 1.05, chinY - 1]], true); S.path(d, { fill: c }); if (!lo) S.path(cut([[cx - mw * 0.3, mouthY + loL + 1.6], [cx - mw * 0.35, chinY - 1.5]], 0.9, 0.4), { fill: lt, fillOpacity: 0.7 }); L(d, edge, d2); }
  }

  /** A lock of hair behind the head, or a bun. */
  function mass(d: string, sheen?: string) { S.path(d, { fill: B.hair2 }); if (sheen && !lo) S.path(sheen, { fill: B.hair }); L(d, ow * 0.85, S.ink); }

  function hair() {
    const c = B.hair, d2 = B.hair2, lt = B.hairLit;
    S.group({ clipPath: m.underHat }, () => {
      if (spec.bald) {
        for (const g of [-1, 1]) {
          const X = (x: number) => cx + g * x, d = curve([[X(hwTemple * 0.97), spec.ends], [X(hwTemple + 0.9 + spec.vol * 0.2), top + H * 0.3], [X(hwTemple * 0.92 + 0.6), top + H * 0.15], [X(hwTemple * 0.8), top + H * 0.24], [X(hwTemple * 0.84), spec.ends - 0.5]], true);
          S.path(d, { fill: g === 1 ? blend(c, d2, 0.6) : c }); if (!lo) S.path(cut([[X(hwTemple * 0.95), top + H * 0.19], [X(hwTemple * 0.98), top + H * 0.27], [X(hwTemple * 0.93), spec.ends - 1.5]], 0.9, 0.4), { fill: g === 1 ? c : lt }); if (hi) S.path(cut([[X(hwTemple * 0.9), top + H * 0.21], [X(hwTemple * 0.92), top + H * 0.28], [X(hwTemple * 0.89), spec.ends - 1]], 0.5, 0.4), { fill: d2 }); L(d, ow * 0.6, S.ink);
        }
        if (!lo) S.path(curve([[cx - hwTemple * 0.62, top + H * 0.13], [cx - hwTemple * 0.44, top + H * 0.055], [cx - hwTemple * 0.05, top + H * 0.03], [cx + hwTemple * 0.05, top + H * 0.052], [cx - hwTemple * 0.3, top + H * 0.085]], true), { fill: blend(B.lit, '#fff6e6', 0.35), fillOpacity: 0.8 });
        return;
      }
      const h = m.hair(), v = spec.vol, far = Math.max(hwTemple, hwCheek) + spec.wide + v + 8;
      if (m.live && hi) S.halo(spec.scallop > 0 ? poly(h.outer, false) : curve(h.outer), ow);
      S.path(h.d, { fill: c });
      S.group({ clipPath: S.clip('h', h.d) }, () => {
        // the far side, and under the weight of it
        const low = spec.cover ? Math.max(spec.ends, jawY) + 6 : spec.ends + 4;
        S.path(curve([[cx + hwTemple * 0.5, top - v - 4], [cx + hwTemple * 0.52, top - v * 0.3], [cx + hwTemple * 0.66, top + H * 0.09], [cx + hwTemple * 0.9, top + H * 0.2], [cx + hwTemple + spec.wide * 0.35, top + H * 0.32], [cx + hwCheek + spec.wide * 0.4, eyeY + H * 0.1], [cx + hwCheek + spec.wide * 0.3, low]]) + `H${f1(cx + far + 20)}V${f1(top - v - 4)}Z`, { fill: d2 });
        if (spec.cover && !lo) { for (const [e, w] of [[h.iL, 3.2], [h.iR, 2.4]] as const) S.path(curve(e), S.stroke(w + spec.wide * 0.25, { stroke: d2 })); }
        if (!lo) { grain(h); S.path(curve(h.oR), S.stroke(hi ? 1.7 : 1.5, { stroke: blend(d2, '#9db6d6', luma(c) > 0.55 ? 0.5 : 0.34), opacity: 0.9 })); }
        // grey comes at the temples first
        if (m.grey > 0.1 && m.grey < 0.8 && male && !lo && luma(c) < 0.55) for (const g of [-1, 1]) {
          const X = (x: number) => cx + g * x, y = spec.cover ? eyeY + H * 0.06 : spec.ends + 1;
          S.path(poly([[X(hwTemple * 0.8), y], [X(hwTemple * 0.86), top + H * 0.3], [X(hwTemple * 0.84), top + H * 0.21], [X(hwTemple * 0.95), top + H * 0.25], [X(hwTemple * 0.96), top + H * 0.15], [X(hwTemple * 1.03), top + H * 0.22], [X(hwTemple * 1.1), top + H * 0.12], [X(hwTemple * 1.3 + spec.wide), top + H * 0.26], [X(hwTemple * 1.3 + spec.wide), y]]), { fill: g === 1 ? blend(B.greyed, d2, 0.4) : B.greyed, fillOpacity: f1(0.45 + m.grey * 0.6) });
        }
        if (m.streak) { const g = h.pk ? -h.pk : 1, x = cx + g * hwTemple * 0.3; S.path(curve([[x - 1.8, spec.hl + 1.5], [x - 0.6 + g * 1.2, lerp(spec.hl, top - v, 0.55)], [x + g * 3.2, top - v * 0.9], [x + g * 6.4, top - v * 0.7], [x + 2 + g * 2, lerp(spec.hl, top - v, 0.5)], [x + 2, spec.hl + 1.5]], true), { fill: '#ece5d8' }); }
      });
      // combed back, it grows up out of his forehead
      const back = spec.part === null && spec.tex !== 'curl' && spec.tex !== 'crop' && !lo;
      if (back) for (const x of [-0.56, -0.4, -0.22, -0.05, 0.13, 0.31, 0.48]) { const y = spec.hl + 0.9 + Math.abs(x) * 2.4; S.path(cut([[cx + x * hwTemple, y], [cx + x * hwTemple * 1.01, y - 1.4], [cx + x * hwTemple * 0.97, y - 3.4 - (x * 50 % 3) * 0.4]], 0.7, 0.3, 4, 0.04), { fill: B.skin2 }); }
      // the edge of it against his face, and the line round it
      L(curve([...h.iL, h.hlC, ...h.iR.slice().reverse()]), lo ? S.px(0.7) : fine(0.4), back ? d2 : blend(d2, '#1a0e12', 0.5), back ? 0.4 : 0.9);
      L(spec.scallop > 0 ? poly(h.outer, false) : curve(h.outer), ow * 0.9, S.ink);
      if (spec.part !== null && !lo && spec.tex !== 'curl' && spec.tex !== 'crop' && !spec.fringe) { const x = cx + h.pk * hwTemple * 0.42; S.path(cut([[x, spec.hl + 0.6], [x + h.pk * 0.5, lerp(spec.hl, top - v, 0.55)], [x + h.pk * 0.9, top - v * 0.8]], fine(0.75), 0.2), { fill: blend(d2, B.skin2, 0.35) }); }
      if (spec.braids) for (const g of [-1, 1]) for (let i = 0; i < 6; i++) { const y = eyeY + H * 0.05 + i * 3.2, x = cx + g * (hwJaw + 1.6 + i * 0.35); S.path(ellipse(x, y, 1.9, 2.1), { fill: g === 1 ? d2 : c, stroke: S.ink, strokeWidth: f1(ow * 0.5) }); if (!lo) S.path(cut([[x - 1, y - 0.2], [x + 0.2, y + 0.9]], 0.6), { fill: lt }); }
    });
  }

  /** Which way it lies: sheen, and a few dark cuts between the locks. */
  function grain(h: HairShape) {
    const c = B.hair, d2 = B.hair2, lt = B.hairLit, v = spec.vol, deep = blend(d2, '#0c0810', 0.45);
    if (spec.tex === 'crop') { S.path(curve([[cx - hwTemple * 0.8, top + H * 0.14], [cx - hwTemple * 0.66, top + H * 0.04 - v * 0.3], [cx - hwTemple * 0.15, top - v * 0.55], [cx + hwTemple * 0.16, top - v * 0.4], [cx - hwTemple * 0.2, top + H * 0.035], [cx - hwTemple * 0.56, top + H * 0.09]], true), { fill: lt, fillOpacity: 0.55 }); return; }
    if (spec.tex === 'curl') {
      // curls: bright ones where the lamp falls, dark ones where it doesn't, and few of either in between
      const tight = !spec.cover && v < 5, step = (tight ? 2.3 : 3.5) * (hi ? 1 : 1.5), wide = hwTemple + spec.wide + v, x0 = cx - wide - 2, y1 = spec.cover ? spec.ends + 2 : top + H * 0.36, tall = H * 0.34 + v, my = top + H * 0.3;
      for (let y = top - v, j = 0; y < y1; y += step * 0.95, j++) for (let x = x0 + (j % 2) * step * 0.5, i = 0; x < cx + wide + 2; x += step * 1.1, i++) {
        if (Math.abs(x - cx) < hwTemple * 0.7 && y > spec.hl + 2.5) continue;
        const q = m.seed + i * 13 + j * 101, px = x + (hash(q) - 0.5) * step * 1.1, py = y + (hash(q + 5) - 0.5) * step * 1.1, size = step * (0.3 + hash(q + 9) * 0.34), nx = (px - cx) / wide, ny = (py - my) / tall, l = -nx * 0.75 - Math.max(-0.75, ny) * 0.62 + (hash(q + 3) - 0.5) * 0.5;
        const from = l > 0.45 ? -2.9 + hash(q + 7) * 0.8 : hash(q + 7) * 6.3, arc = (k: number, by: number): Pt[] => [0, 0.33, 0.66, 1].map((u) => [px + Math.cos(from + by * u) * size * k, py + Math.sin(from + by * u) * size * k] as Pt);
        if (l > 0.45) { S.path(cut(arc(1, 2.9), step * 0.3, 0.5, 3), { fill: lt, fillOpacity: tight ? 0.75 : 0.95 }); if (!tight) S.path(cut(arc(1.5, 2.2), step * 0.13, 0.5, 3), { fill: d2 }); }
        else if (l < 0.1 || hash(q + 11) < 0.34) S.path(cut(arc(1.1, 3.1), step * 0.17, 0.5, 3), { fill: l < 0.1 ? deep : d2, fillOpacity: 0.9 });
      }
      return;
    }
    if (spec.part === null) {
      // combed back: one sheen over the dome of it, and the lines that the comb left
      const Y = (t: number) => lerp(spec.hl, top - v, t);
      S.path(curve([[cx - hwTemple * 0.93, top + H * 0.17], [cx - hwTemple * 0.76, Y(0.5)], [cx - hwTemple * 0.36, Y(0.76)], [cx + hwTemple * 0.16, Y(0.8)], [cx + hwTemple * 0.3, Y(0.68)], [cx - hwTemple * 0.16, Y(0.56)], [cx - hwTemple * 0.56, Y(0.32)], [cx - hwTemple * 0.8, top + H * 0.2]], true), { fill: lt });
      for (const x of hi ? [-0.74, -0.52, -0.3, -0.08, 0.14, 0.36, 0.58, 0.78] : [-0.6, -0.25, 0.1, 0.5]) S.path(cut([[cx + x * hwTemple, Y(0.16) + Math.abs(x) * 2], [cx + x * hwTemple * 1.02, Y(0.45)], [cx + x * hwTemple * 0.7, Y(0.8)], [cx + x * hwTemple * 0.3, Y(0.96)]], hi ? 0.6 : S.px(0.9), 0.3, 5, 0.05), { fill: x > 0.3 ? deep : d2 });
    }
    const wave = spec.tex === 'wave' ? (hi ? 0.95 : 1.1) : 0;
    for (const [[a, b], i] of m.strands(h).map((q, k) => [q, k] as const)) {
      const right = b.reduce((s, q) => s + q[0], 0) / b.length > cx, n = a.length, at = (t: number, k: number): Pt => { const u = k / (n - 1), q = clamp(Math.floor(k), 0, n - 1); const p: Pt = [lerp(a[q][0], b[q][0], t), lerp(a[q][1], b[q][1], t)]; return wave ? [p[0], p[1] + Math.sin(u * Math.PI * 5 + i) * wave] : p; };
      const lock = (t: number, u0: number, u1: number, w: number, fill: string, o?: number) => { const pts: Pt[] = []; for (let k = Math.floor(u0 * (n - 1)); k <= Math.ceil(u1 * (n - 1)); k++) pts.push(at(t, k)); if (pts.length > 2) S.path(cut(pts, w, 0.45, 2, 0.04), { fill, fillOpacity: o }); };
      const W = Math.min(2.4, 1 + v * 0.22 + spec.wide * 0.14);
      if (spec.part === null) { lock(0.5, 0.05, 0.95, 0.6, deep); if (!right) lock(0.3, 0.05, 0.7, 1, lt); continue; }
      // the sheen lies where it turns over the top of his head
      for (const [t, u0, u1, k] of [[0.2, 0.14, 0.5, 0.7], [0.36, 0.08, 0.62, 1], [0.53, 0.12, 0.54, 0.8]] as const) lock(t, u0, u1, W * k, right ? blend(c, lt, 0.35) : lt, right ? 0.8 : 1);
      for (const t of hi ? [0.1, 0.28, 0.45, 0.66, 0.82] : [0.3, 0.68]) lock(t, 0.06 + (t * 7 % 0.2), 0.97, hi ? 0.5 : S.px(0.9), right ? deep : d2);
      if (hi && spec.cover && !right) { lock(0.4, 0.66, 0.98, W * 0.6, lt, 0.8); lock(0.72, 0.6, 0.9, W * 0.4, lt, 0.7); }
    }
  }
  return { neck, ear, face, eyes, nose, mouth, lines, marks, beard, mass, hair };
}
