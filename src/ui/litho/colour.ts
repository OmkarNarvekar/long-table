// The plate that prints in colour: a period lithograph, flat rich inks with a dark warm line round them. It answers the same calls as the
// engraver's Plate, and knows the colour of everything by what it is.
import type { SVGProps } from 'react';
import { C, dark, light, luma, Pen } from '../props/kit';
import { BITS, blend, type Blood, type Paint, type Wardrobe } from './inks';
import { clamp, Plate, type Kind, type Look, type Role } from './plate';

/** What shadow is made of. It's laid over what is there. */
export const SHADOW = '#2a1430', SUN = '#fff1cc';
/** Small things that have only the one colour. */
const ODD: Record<string, string> = { frames: '#4a2a1c', wire: '#b98f3f', lens: '#dfeaea', shade: '#9a7a4a', cigar: '#6b4125', ash: '#b9b1a6', ember: '#e0662a', gilt: '#d9a63a', board: '#23252c', chalk: '#f2ead6', petal: '#d9808a', cateye: '#7a2436', frame: '#2c2a30', silver: '#8d979d' };

export class Litho extends Plate {
  override readonly litho = true;
  readonly pen: Pen;
  constructor(lod: 0 | 1 | 2, U: number, uid: string, readonly blood: Blood, readonly paint: Paint, readonly wear: Wardrobe, readonly room: string) { super(lod, U, uid); this.pen = new Pen(`${uid}o`, lod, true, U); }
  override get ink() { return C.ink; }
  override get paper() { return C.cream; }
  override tone(level: number, kind: Kind = 'a'): SVGProps<SVGPathElement> {
    const l = clamp(Math.round(level), 1, 4);
    if (kind === 'x' || kind === 'v') return { fill: [C.bone, C.ash, '#857a72', C.char, C.coal][l] };
    return { fill: SHADOW, fillOpacity: [0, 0.1, 0.18, 0.28, 0.4][l] };
  }
  override pat(_name: string, level: number) { return this.tone(level, 'x'); }
  private of(what: Role) { return this.wear[what] ?? { c: C.bone }; }
  override cloth(what: Role): Look { const f = this.of(what); return { fill: f.c, over: this.lod > 0 && f.weave && f.weave !== 'plain' ? this.pen.weave(f, f.angle ?? 0) : undefined }; }
  override pale(what: Role): Look { return this.cloth(what); }
  override worn(what: Role): Look { return this.cloth(what); }
  override bare(): Look { return { fill: this.blood.skin }; }
  override line(what: Role | string): string { return ODD[what] ?? this.of(what as Role).c; }
  override seam(): SVGProps<SVGPathElement> { return {}; }
  override fold(what: Role): SVGProps<SVGPathElement> { return { stroke: light(this.of(what).c, 0.32) }; }
  /** The room is tints of the one paper; only books and bottles and the like have a colour of their own, and that's a dusty one. */
  override wall(k: number, i?: number): string {
    const c = this.room;
    if (i !== undefined) return blend(BITS[i % BITS.length], dark(c, 0.18), 0.5);
    return [light(c, 0.4), light(c, 0.2), c, dark(c, 0.16), dark(c, 0.32)][k];
  }
  get stripe() { return light(this.room, 0.08); }
  /** Glass with the sun behind it. */
  pane(i: number) { return blend(BITS[i % BITS.length], light(this.room, 0.5), 0.45); }
  override get lamp() { return '#ffe7a3'; }
  /** A pale line outside the dark one, for somebody who stands in front of the night: or black hair would go out into it. */
  halo(d: string, w: number) { this.path(d, this.stroke(w + 1.5, { stroke: '#8fa0b2', opacity: 0.6 })); }
  /** Shadow and light, in flat shapes. */
  shade(d: string, o = 0.26) { this.path(d, { fill: SHADOW, fillOpacity: o }); }
  shine(d: string, o = 0.18) { this.path(d, { fill: SUN, fillOpacity: o }); }
  /** The colour of a photograph, laid over everything in it that came before: a police camera's blue, a studio's brown with the cheeks tinted in, newsprint. */
  wash(kind: 'mugshot' | 'wedding' | 'press' | 'funeral') {
    const [fill, o] = { mugshot: ['#54788c', 0.74], wedding: ['#b07f52', 0.5], press: ['#9a8a6e', 0.9], funeral: ['#8a7c86', 0.3] }[kind] as [string, number];
    this.path('M0 0H100V120H0Z', { fill, fillOpacity: o, style: { mixBlendMode: 'color' } });
    if (kind === 'press') this.path('M0 0H100V120H0Z', { fill: '#f0e6d0', fillOpacity: 0.13 });
    if (kind === 'mugshot') this.path('M0 0H100V120H0Z', { fill: '#dfeaf0', fillOpacity: 0.12 });
  }
  get all() { return this.pen.defs; }
}
export { luma };
