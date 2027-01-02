// Engraved portraits.
//
// A face is drawn from what the simulation knows about it (sim/face.ts): the genes it got from its parents, the years,
// the life it has had, the decade its taste stopped in, and its station. The manner is the newspaper engraving of the
// period: contour lines that swell into the shadow side, stipple for the skin, hatching for cloth and hair, a ruled
// ground behind. Light comes from the upper left. At small sizes the lines give way to flat tones, because a line
// finer than a pixel only turns to grey.

import { memo, useId, type ReactElement, type SVGProps } from 'react';
import type { FaceView, Mood } from '../sim/face';
import { GENES, GI, type GeneKey } from '../sim/facegenes';
import type { PersonRef } from '../sim/viewtypes';
import { blend, Pen, propOf, type Body, type Layer, type Prop } from './props/kit';
import { along, bumpy, c01, clamp, CROP, cropOf, curve, cut, ellipse, f1, hash, INK, lerp, lodOf, mir, mix, MIX, offset, PAPER, Plate, poly, type Kind, type Look as Fill, type Pt, type Role } from './litho/plate';
import { Litho } from './litho/colour';
import { faceInColour, type BrowShape, type EyeShape, type HairShape } from './litho/face';
import { bloodOf, paintOf, roomOf, wardrobeOf, type Of } from './litho/inks';
import { FIRST, useLooks, type Looks, type Part } from './portraitstyle';

export type PortraitPerson = Pick<PersonRef, 'portraitSeed' | 'sex' | 'age' | 'alive' | 'intel'> & { face?: FaceView };

// ---------------------------------------------------------------- faces

type Genes = Record<GeneKey, number>;
const PLAIN = new Set<string>(['skin', 'hairTone', 'curl', 'grey', 'hairline', 'beard']);
const SHAPE = GENES.filter((k) => !PLAIN.has(k));
const BOLD = new Set<GeneKey>(['noseLen', 'noseW', 'ears', 'brow', 'jaw', 'chin', 'lips', 'eyeSize'].filter((k) => (GENES as readonly string[]).includes(k)) as GeneKey[]);
function genesOf(f: FaceView): Genes {
  const o = {} as Genes;
  GENES.forEach((k, i) => { o[k] = (f.g[i] ?? 50) / 99; });
  // A caricaturist's eye: push every feature away from the ordinary, and the most marked one furthest, so a man is
  // known by his nose at the size of a stamp. The order of the genes is kept, so a likeness still runs in a family.
  let best: GeneKey | undefined, far = 0;
  for (const k of SHAPE) { const d = Math.abs(o[k] - 0.5); if (d > far && BOLD.has(k)) { far = d; best = k; } }
  for (const k of SHAPE) o[k] = clamp(0.5 + (o[k] - 0.5) * (k === best ? 2.6 : 1.6), k === best ? -0.15 : 0, k === best ? 1.35 : 1);
  return o;
}

type Tex = 'part' | 'slick' | 'wave' | 'curl' | 'straight' | 'crop';
export interface HairSpec {
  vol: number;          // height of the hair above the crown
  wide: number;         // extra width at the temples
  hl: number;           // hairline at the centre
  hlT: number;          // hairline at the temple corners
  hlTx: number;         // how far out the temple corners sit (fraction of the temple half-width)
  part: -1 | 0 | 1 | null; // side, centre, or combed straight back
  ends: number;         // where the side hair ends: the sideburn, or the shoulders
  endsOut: number;      // flip, roll or fullness at the ends
  cover: boolean;       // over the ears
  fringe: number;       // bangs: the lower edge, or 0
  back: number;         // hair seen behind the neck: where it ends, or 0
  backW: number;
  tex: Tex;
  scallop: number;      // a curly edge
  bun?: [number, number, number];
  bald?: boolean;
  braids?: boolean;
}

type Neck = 'v' | 'round' | 'high' | 'boat' | 'turtle' | 'square' | 'closed';
interface Outfit {
  neck: Neck;          // what the neckline shows: 'closed' = a shirt collar at the throat
  nlW: number;         // half width of an open neckline at the shoulders
  nlB: number;         // its lowest point
}

/** What a feeling does to a face: the brows (down is more, at the inner and the outer end), the lids, the eyes, the mouth. */
export interface Look { bin: number; bout: number; lid: number; squint: number; gx: number; gy: number; mc: number; mw: number; cock?: number; lop?: number; gape?: number; furrow?: boolean; sad?: boolean }
const L0: Look = { bin: 0, bout: 0, lid: 1, squint: 0, gx: 0, gy: 0, mc: 0, mw: 1 };
const LOOK: Record<Mood, Look> = {
  calm: L0,
  easy: { ...L0, bin: -0.4, bout: -0.1, squint: 0.15, mc: -0.8, mw: 1.05 },
  warm: { ...L0, bin: -0.7, bout: 0.1, lid: 0.92, squint: 0.45, mc: -1.8, mw: 1.16 },
  respect: { ...L0, bin: -0.8, bout: -0.6, lid: 1.1, mc: -0.3 },
  wary: { ...L0, bin: 0.7, bout: 0.1, lid: 0.8, squint: 0.35, gx: 0.36, mc: 0.4, mw: 0.92 },
  uneasy: { ...L0, bin: -0.9, bout: 0.5, lid: 1.05, gx: 0.4, gy: 0.18, mc: 0.6, mw: 0.9, sad: true },
  afraid: { ...L0, bin: -2, bout: 0.6, lid: 1.4, squint: -0.25, gx: 0.12, mc: 0.9, mw: 0.94, gape: 1.7, sad: true },
  contempt: { ...L0, bin: 0.4, bout: 0, lid: 0.64, gy: 0.22, mc: 0.5, lop: -1.7, cock: 2 },
  hard: { ...L0, bin: 1.1, bout: -0.1, lid: 0.8, squint: 0.2, mc: 0.5, furrow: true },
  sly: { ...L0, bin: 0.1, bout: -0.4, lid: 0.76, squint: 0.3, gx: 0.2, mc: -0.2, lop: -1.6, cock: 0.9 },
  haughty: { ...L0, bin: -0.6, bout: -0.9, lid: 0.66, gy: 0.25, mc: 0.6, mw: 0.94 },
  angry: { ...L0, bin: 2, bout: -0.7, lid: 0.9, squint: 0.3, mc: 1.4, mw: 0.98, furrow: true },
  hate: { ...L0, bin: 2.8, bout: -1.2, lid: 0.84, squint: 0.42, gy: -0.12, mc: 1.9, mw: 1.06, furrow: true },
  grief: { ...L0, bin: -1.7, bout: 0.9, lid: 0.7, gy: 0.35, mc: 1.6, mw: 0.92, sad: true },
};

/** Which of the things that can be left out a prop is, where it's drawn. What hangs down behind somebody goes with the rest of it. */
const MAIN: Layer[] = ['front', 'hat', 'hair', 'coat', 'clothes', 'neck', 'lapel'];
function partOf(x: Prop, l: Layer): Part {
  switch (l) {
    case 'hat': return 'hats'; case 'hair': case 'beard': return 'hair'; case 'eyes': return 'eyes'; case 'mouth': return 'smokes';
    case 'neck': return x.tie ? 'clothes' : 'jewels'; case 'lapel': return 'jewels'; case 'coat': case 'clothes': return 'clothes';
    case 'front': return x.pet ? 'pets' : 'hands'; case 'room': return x.pet ? 'pets' : 'behind';
    case 'back': { const main = MAIN.find((k) => x.on?.[k]); return main ? partOf(x, main) : 'behind'; }
  }
}

export function engrave(p: PortraitPerson, f: FaceView, size: number, uid: string, live = false, bare = false, colour = false, set: Looks = FIRST, show?: string[]): { defs: ReactElement[]; items: ReactElement[] } {
  const G = genesOf(f);
  const lod = lodOf(size);
  const hi = lod === 2, lo = lod === 0;
  const seed = p.portraitSeed;
  const rr = (i: number) => hash(seed * 31 + i * 7 + 1);
  // somebody who chooses for himself: the player, or the one before him, as he was last seen
  const chose = !!f.on && !f.taste;
  const no = (x: Part) => set.hide.includes(x) && !(chose && set.you === 'all');
  const mk = (k: string) => f.marks.includes(k) && !(k === 'glasses' && no('eyes')) && !((k === 'pearls' || k === 'cross') && no('jewels'));
  const male = p.sex === 'm';
  const age = p.age;
  const child = age < 13, teen = !child && age < 18, adult = !child && !teen;
  const ea = age + (adult ? f.wear : 0); // the age the face shows
  const st = f.style;
  const dress = f.dress;
  const heavy = mk('heavy') && adult, gaunt = mk('gaunt') && adult;
  const greyStart = 33 + G.grey * 26 - (mk('didtime') ? 3 : 0);
  const grey = adult ? c01((ea - greyStart) / 26) : 0;
  const inside = dress === 'prison';
  const era = st < 1915 ? 0 : st < 1935 ? 1 : st < 1950 ? 2 : st < 1966 ? 3 : st < 1980 ? 4 : st < 1992 ? 5 : 6;
  const drink = adult && !gaunt && !inside && rr(98) < (f.wear >= 3 ? 0.45 : heavy ? 0.35 : 0);

  // ---------------------------------------------------------- the plate: an engraving, or a lithograph
  const crop = cropOf(lod, colour);
  const S: Plate = colour ? inColour() : new Plate(lod, crop.w / size, uid);
  const litho = S instanceof Litho ? S : undefined;
  function inColour() {
    const of: Of = { g: (k) => (f.g[GI[k]] ?? 50) / 99, male, adult, age, st, year: f.year, dress, grey, gaunt, inside, drink, mourning: mk('mourning'), r: rr };
    const blood = bloodOf(of), wear = wardrobeOf(of, era);
    return new Litho(lod, crop.w / size, uid, blood, paintOf(of), wear, roomOf(dress, (male ? wear.coat : wear.dress)!.c, blood.hair, rr(650)));
  }
  const ow = litho ? Math.max(S.px(lo ? 1.2 : 1.25), lo ? 0 : 0.62) : lo ? S.px(1.1) : S.px(lod === 1 ? 1.05 : 1.15); // outline
  const cx = 50;

  // ---------------------------------------------------------- the head
  const H = 1.08 * (child ? 40 + G.head * 4 : teen ? 46 + G.head * 5 : (male ? 50 : 48) + G.head * 6);
  const eyeY = child ? 59 : teen ? 54.5 : 52;
  const top = eyeY - H * (child ? 0.56 : teen ? 0.5 : 0.48);
  const chinY = top + H + (adult ? (G.chin - 0.5) * 1.6 : 0);
  const browY = eyeY - H * 0.075;
  const noseY = eyeY + H * (child ? 0.15 + G.noseLen * 0.03 : teen ? 0.185 + G.noseLen * 0.04 : 0.2 + G.noseLen * 0.05);
  const mouthY = noseY + H * (child ? 0.085 : 0.095);
  const hwCheek = H * (0.33 + G.cheek * 0.04) * (child ? 1.06 : 1) * (heavy ? 1.04 : 1) * (gaunt ? 0.97 : 1);
  const hwTemple = hwCheek * (child ? 0.97 : 0.92);
  const jawK = child ? 0.88 : teen ? 0.74 + G.jaw * 0.14 : 0.7 + G.jaw * 0.2;
  const her = colour && !male && adult; // the engraver gives a woman a man's jaw; the magazine doesn't
  const hwJaw = hwCheek * jawK * (male ? 1 : her ? 0.89 : 0.92) * (heavy ? 1.1 : 1) * (gaunt ? 0.95 : 1);
  const sag = adult ? c01((ea - 55) / 30) : 0;
  const jawY = mouthY + H * (adult ? 0.02 + (heavy ? 0.02 : 0) : 0) + sag * 1.2;
  const hwChin = hwCheek * (0.24 + G.chin * 0.12) * (male ? 1 : her ? 0.83 : 0.88) * (child ? 1.1 : 1);
  const RS: Pt[] = [
    [cx + hwTemple * 0.7, top + H * 0.055],
    [cx + hwTemple, top + H * 0.24],
    [cx + hwCheek, eyeY + H * 0.045],
    [cx + hwCheek * 0.5 + hwJaw * 0.5 + sag * 0.6, noseY + H * 0.015],
    [cx + hwJaw + sag * 0.5, jawY],
    [cx + hwChin * 1.5 + sag, chinY - H * 0.05 + sag * 0.8],
    [cx + hwChin * 0.7, chinY - H * 0.008],
  ];
  const facePts: Pt[] = [[cx, top], ...RS, [cx, chinY], ...mir(RS).reverse()];
  const faceD = curve(facePts, true);

  // features
  const E = LOOK[f.mood ?? 'calm'] ?? LOOK.calm;
  const eyeDX = H * (child ? 0.19 : 0.172 + G.eyeSet * 0.04);
  const ew = H * (child ? 0.112 : teen ? 0.1 + G.eyeSize * 0.015 : 0.094 + G.eyeSize * 0.02) * (her ? 1.05 : 1);
  const eh0 = ew * (child ? 0.74 : 0.5 + G.eyeSize * 0.13) * (1 - G.lid * 0.2) * (ea > 60 ? 0.9 : 1) * (her ? 1.08 : 1);
  const eh = eh0 * E.lid;
  const nw = H * (child ? 0.055 : 0.062 + G.noseW * 0.034) * (male ? 1 : her ? 0.84 : 0.9);
  const mw = H * (child ? 0.1 : 0.112 + G.mouthW * 0.05) * (male ? 1 : 0.95);
  const upL = H * (0.011 + G.lips * 0.015) * (male ? 0.8 : 1.15) * (ea > 60 ? 0.75 : 1);
  const loL = H * (0.017 + G.lips * 0.02) * (male ? 0.85 : 1.1) * (ea > 60 ? 0.8 : 1);

  // the body
  const neckW = hwJaw * (child ? 0.62 : male ? 0.72 : her ? 0.65 : 0.6) * (heavy ? 1.15 : 1) * (gaunt ? 0.9 : 1);
  const nb = chinY + (child ? 8 : 11);
  const padded = adult && ((st >= 1938 && st < 1950) || (st >= 1980 && st < 1992));
  const sh = child ? 30 : teen ? (male ? 38 : 34) : male ? 44 + (heavy ? 3 : 0) + (padded ? 2 : 0) : 36 + (padded ? 3 : 0);

  // ---------------------------------------------------------- the years
  const dark = lerp(G.hairTone, 0.06, grey * 0.94);
  const hairLevel = dark > 0.78 ? 4 : dark > 0.55 ? 3 : dark > 0.3 ? 2 : 1;
  const rec = male && adult ? c01((ea - (22 + G.hairline * 50)) / 28) : 0;
  const skinLevel = G.skin < 0.16 ? 0 : G.skin < 0.32 ? 1 : G.skin < 0.52 ? 2 : G.skin < 0.72 ? 3 : 4;

  // ---------------------------------------------------------- the decade and the station: hat, hair, beard, clothes
  type Hat = 'fedora' | 'homburg' | 'cap' | 'police' | 'cloche' | 'tilt' | 'pillbox' | null;
  let hat: Hat = null;
  if (!child && !inside && dress !== 'priest' && dress !== 'robe' && !mk('hiding') && f.frame !== 'mugshot' && f.frame !== 'wedding') {
    const h = rr(20);
    if (male) {
      if (dress === 'uniform') hat = h < 0.8 ? 'police' : null;
      else if (dress === 'work' || dress === 'street') hat = h < (st < 1950 ? 0.5 : st < 1970 ? 0.18 : 0.04) ? 'cap' : null;
      else if (dress !== 'child') {
        const ch = st < 1950 ? 0.48 : st < 1962 ? 0.3 : st < 1970 ? 0.1 : 0.03;
        if (h < ch) hat = dress === 'boss' && rr(21) < 0.55 ? 'homburg' : 'fedora';
      }
    } else if (!mk('mourning') && (dress === 'lady' || dress === 'office' || dress === 'plain')) {
      if (st >= 1918 && st < 1934) hat = h < 0.42 ? 'cloche' : null;
      else if (st >= 1934 && st < 1960) hat = h < 0.2 ? 'tilt' : null;
      else if (st >= 1960 && st < 1968) hat = h < 0.14 ? 'pillbox' : null;
    }
  }
  if ((bare && male) || no('hats')) hat = null;

  // ---------------------------------------------------------- what somebody bought
  const has = chose ? f.on! : [...(set.others === 'plain' ? show ?? [] : f.on ?? []), ...(colour && set.others === 'all' ? f.taste ?? [] : [])];
  const always = new Set((show ?? []).map(propOf)); // what he's trying on in the mirror is never left out
  const out = (x: Prop, l: Layer) => !always.has(x) && no(partOf(x, l));
  const worn = has.map(propOf).filter((x): x is Prop => !!x);
  const pen = new Pen(`${uid}w`, lod, colour, S.U);
  const wears = (l: Layer): Prop | undefined => ((l === 'hat' && bare && male) || (l === 'mouth' && bare) || (l === 'room' && (live || !hi)) || (l === 'front' && !hi) ? undefined : worn.find((x) => x.on?.[l] && !out(x, l)));
  /** Draw that layer, if he has anything for it. True if it takes the place of the engraver's own. */
  const put = (l: Layer): boolean => {
    const all = l === 'front' || l === 'room' || l === 'lapel' || l === 'back' ? worn.filter((x) => x.on?.[l] && !out(x, l) && wears(l)) : [wears(l)].filter((x): x is Prop => !!x);
    for (const x of all) { pen.items = []; x.on![l]!(pen, l === 'hair' ? { ...body(), hatted: false } : body()); S.items.push(<g key={`w${l}${S.items.length}`} className={`w-${l}`}>{pen.items}</g>); }
    return all.length > 0;
  };
  const ownHat = wears('hat');
  // he has nothing on his head or in his mouth that he didn't put there
  if (ownHat || chose || wears('hair')) hat = null;
  const brimY = hat === 'cloche' ? browY - 1.2 : hat === 'cap' || hat === 'police' ? top + H * 0.17 : top + H * 0.2;

  // hair
  const partSide: -1 | 1 = rr(3) < 0.5 ? -1 : 1;
  const hl0 = top + H * (male ? 0.155 : 0.14) + (child ? H * 0.03 : 0);
  const spec: HairSpec = { vol: 1.4, wide: 0, hl: hl0, hlT: hl0 + H * 0.03, hlTx: 0.66, part: partSide, ends: browY + H * 0.05, endsOut: 0, cover: false, fringe: 0, back: 0, backW: 0, tex: 'part', scallop: 0 };
  if (male) {
    if (child || teen) {
      spec.vol = 1.9;
      if (st >= 1965 && st < 1986) Object.assign(spec, { fringe: browY - H * 0.05, part: 0, cover: true, ends: eyeY + H * 0.03, tex: 'straight', vol: 2.4 });
      else if (st >= 1990) Object.assign(spec, { tex: 'crop', vol: 1.3, part: null });
    } else if (st < 1915) Object.assign(spec, { vol: 2.2, part: rr(4) < 0.35 ? 0 : partSide, ends: eyeY + H * 0.03 });
    else if (st < 1946) Object.assign(spec, { vol: 1.3, part: rr(4) < 0.12 ? 0 : rr(4) > 0.8 ? null : partSide, tex: 'slick' });
    else if (st < 1962) Object.assign(spec, { vol: 2.8, part: rr(4) < 0.3 ? null : partSide, tex: 'slick' });
    else if (st < 1968) Object.assign(spec, { vol: 2.2, ends: eyeY, tex: 'part' });
    else if (st < 1983) Object.assign(spec, { vol: 3.3, part: rr(4) < 0.4 ? 0 : rr(4) < 0.75 ? partSide : null, cover: true, ends: noseY + H * 0.04, endsOut: 1.2, back: chinY + 1, backW: 1.5, tex: 'straight' });
    else if (st < 1993) Object.assign(spec, { vol: 2.6, part: rr(4) < 0.45 ? null : partSide, ends: eyeY, tex: 'slick' });
    else if (st < 2006) Object.assign(spec, rr(4) < 0.3 ? { vol: 1.0, part: null, tex: 'crop' } : { vol: 1.8, part: rr(4) < 0.7 ? partSide : null });
    else Object.assign(spec, rr(4) < 0.45 ? { vol: 1.0, part: null, tex: 'crop' } : { vol: 1.7 });
    if (G.curl > 0.55 && spec.tex !== 'crop') { spec.vol += (G.curl - 0.55) * 5; spec.scallop = G.curl * 0.9; spec.tex = 'curl'; spec.part = null; }
    if (adult && G.curl > 0.78 && st >= 1966 && st < 1985 && rr(5) < 0.55) Object.assign(spec, { vol: 7.5, wide: 5.5, cover: true, ends: noseY + H * 0.02, endsOut: 1.5, scallop: 1.4, tex: 'curl', part: null, back: 0 });
    if (inside) Object.assign(spec, { vol: 0.7, tex: 'crop', cover: false, ends: browY + H * 0.05, back: 0, part: null, scallop: 0, wide: 0 });
    if (dress === 'uniform' || dress === 'agent' || dress === 'priest') Object.assign(spec, { vol: Math.min(spec.vol, 1.7), cover: false, ends: Math.min(spec.ends, eyeY), back: 0, endsOut: 0, wide: Math.min(spec.wide, 1) });
    if (rec > 0) {
      spec.hl = hl0 - rec * H * 0.1;
      spec.hlT = hl0 + H * 0.03 - rec * H * 0.16;
      spec.hlTx = 0.66 - rec * 0.24;
      if (rec > 0.72) spec.bald = true;
    }
  } else {
    const old = age >= 58;
    const curly = G.curl > 0.75 && st >= 1966 && st < 1986 && rr(5) < 0.6;
    if (child || teen) {
      if (st < 1946) Object.assign(spec, { vol: 2, wide: 2, cover: true, ends: jawY - 1, endsOut: 0.6, fringe: rr(6) < 0.6 ? browY - H * 0.045 : 0, part: partSide, tex: 'straight' });
      else if (st < 1966) Object.assign(spec, rr(6) < 0.45 ? { vol: 1.6, wide: 0.6, ends: top + H * 0.36, tex: 'part', part: 0, braids: true } : { vol: 2.2, wide: 1.5, cover: true, ends: chinY + 4, endsOut: 1, back: chinY + 4, backW: 2, part: partSide, tex: 'straight' });
      else Object.assign(spec, { vol: 1.6, part: 0, wide: 1.2, cover: true, ends: nb + 10, endsOut: 1, back: nb + 10, backW: 2.5, tex: 'straight' });
    } else if (curly) Object.assign(spec, { vol: 8.5, wide: 8.5, cover: true, ends: chinY - 3, endsOut: 2.5, scallop: 1.5, tex: 'curl', part: null });
    else if (st < 1915 || (old && st < 1935) || (old && rr(7) < 0.3) || mk('mourning')) Object.assign(spec, { vol: st < 1915 && !old ? 4.6 : 3, wide: 1.5, cover: false, ends: top + H * 0.36, part: rr(4) < 0.5 ? 0 : partSide, tex: 'wave', bun: [cx, top - (st < 1915 && !old ? 4.6 : 3) - 1.4, old ? 3.6 : 4.4] });
    else if (old && st >= 1935) Object.assign(spec, { vol: 4, wide: 3.6, cover: true, ends: noseY + H * 0.02, endsOut: 1, scallop: 0.9, tex: 'curl', part: partSide });
    else if (st < 1932) Object.assign(spec, { vol: 2.2, wide: 2.4, cover: true, ends: jawY - 1, endsOut: 0.8, fringe: rr(6) < 0.4 ? browY - H * 0.05 : 0, part: partSide, tex: rr(8) < 0.6 ? 'wave' : 'straight' });
    else if (st < 1950) Object.assign(spec, { vol: 3, wide: 3.5, cover: true, ends: chinY + 6, endsOut: 3, back: chinY + 7, backW: 4, part: partSide, tex: 'wave' });
    else if (st < 1960) Object.assign(spec, { vol: 4.4, wide: 4.2, cover: true, ends: noseY + H * 0.03, endsOut: 1.5, scallop: 1, tex: 'curl', part: partSide });
    else if (st < 1968) Object.assign(spec, { vol: 7.5, wide: 3.2, cover: true, ends: jawY + 2, endsOut: 3.2, fringe: rr(6) < 0.3 ? browY - H * 0.04 : 0, part: partSide, tex: 'straight' });
    else if (st < 1980) Object.assign(spec, { vol: 1.6, part: 0, wide: 1.2, cover: true, ends: 117, endsOut: 1.8, back: 117, backW: 3, tex: 'straight' });
    else if (st < 1991) Object.assign(spec, { vol: 6.5, wide: 7, cover: true, ends: chinY + 9, endsOut: 4.5, back: chinY + 9, backW: 6, scallop: 1.5, tex: 'curl', part: partSide });
    else Object.assign(spec, { vol: 2.4, part: partSide, wide: 2, cover: true, ends: chinY + 8, endsOut: 1.2, back: chinY + 8, backW: 2.5, tex: 'straight' });
    if (inside) Object.assign(spec, { vol: 1.5, wide: 1, cover: false, ends: top + H * 0.36, back: 0, bun: undefined, tex: 'part', scallop: 0, fringe: 0, part: 0 });
  }

  if (!inside && spec.tex !== 'crop' && !spec.bald) { spec.vol += male ? 1.3 : 0.8; if (!spec.cover) spec.wide += 0.7; }
  const streak = adult && ea > 34 && dark > 0.5 && !spec.bald && spec.tex !== 'crop' && rr(90) < 0.09;

  // the beard
  type Beard = 'pencil' | 'chevron' | 'walrus' | 'handlebar' | 'horseshoe' | 'goatee' | 'full' | 'short' | null;
  let beard: Beard = null;
  if (male && adult) {
    const base = st < 1915 ? 0.75 : st < 1925 ? 0.3 : st < 1946 ? 0.16 : st < 1965 ? 0.07 : st < 1975 ? 0.35 : st < 1990 ? 0.45 : st < 2005 ? 0.3 : 0.4;
    const k = dress === 'priest' || dress === 'agent' ? 0.2 : dress === 'boss' ? 0.6 : dress === 'uniform' && st >= 1965 && st < 1992 ? 1.4 : inside ? 0.6 : 1;
    if (rr(30) < base * (0.35 + G.beard) * k) {
      const r = rr(31);
      if (st < 1915) beard = ea > 50 && r < 0.3 ? 'full' : r < 0.7 ? 'walrus' : 'handlebar';
      else if (st < 1965) beard = r < 0.55 ? 'pencil' : 'chevron';
      else if (st < 1975) beard = r < 0.5 ? 'chevron' : r < 0.75 ? 'full' : 'horseshoe';
      else if (st < 1990) beard = r < 0.7 ? 'chevron' : r < 0.88 ? 'horseshoe' : 'full';
      else if (st < 2005) beard = r < 0.6 ? 'goatee' : r < 0.8 ? 'chevron' : 'short';
      else beard = r < 0.55 ? 'short' : r < 0.8 ? 'goatee' : 'full';
    }
  }
  const stubble = male && adult && (mk('stubble') || (!beard && st >= 2005 && rr(32) < 0.25 * (0.5 + G.beard)));
  const beardLevel = clamp(lerp(G.hairTone, 0.08, c01(grey * 1.15)) > 0.7 ? 4 : lerp(G.hairTone, 0.08, c01(grey * 1.15)) > 0.45 ? 3 : 2, 1, 4);

  // clothes: what the neckline shows decides how much neck and chest is drawn
  const outfit: Outfit = { neck: 'closed', nlW: neckW * 1.05, nlB: nb };
  if (!male || child) {
    if (!male && !child) {
      const r = rr(40);
      if (mk('mourning') || inside) outfit.neck = inside ? 'v' : 'high';
      else if (st < 1915) outfit.neck = 'high';
      else if (dress === 'lady') outfit.neck = st < 1932 ? (r < 0.5 ? 'v' : 'round') : st < 1950 ? 'v' : st < 1962 ? (r < 0.5 ? 'boat' : 'square') : st < 1970 ? 'boat' : st < 1980 ? 'v' : st < 1991 ? 'v' : (r < 0.5 ? 'v' : 'round');
      else if (dress === 'office') outfit.neck = st >= 1965 && st < 1980 ? 'v' : 'closed';
      else outfit.neck = st < 1935 ? 'round' : st < 1965 ? (r < 0.5 ? 'closed' : 'round') : st < 1985 ? (r < 0.5 ? 'turtle' : 'round') : 'round';
    } else outfit.neck = male ? 'closed' : 'round';
    const deep = outfit.neck === 'v' ? 15 + rr(41) * 6 : outfit.neck === 'square' ? 10 : outfit.neck === 'boat' ? (colour ? 5.5 : 3) : outfit.neck === 'round' ? 7 : 0;
    outfit.nlW = outfit.neck === 'boat' ? sh * 0.62 : outfit.neck === 'square' ? neckW * 1.7 : outfit.neck === 'round' ? neckW * 1.45 : neckW * 1.3;
    outfit.nlB = nb + deep;
  }
  const cut_ = wears('clothes')?.open;
  if (wears('clothes')) { outfit.neck = cut_?.kind ?? 'closed'; if (cut_) { outfit.nlW = cut_.w ?? (cut_.kind === 'boat' ? sh * 0.62 : cut_.kind === 'square' ? neckW * 1.7 : neckW * 1.4); outfit.nlB = nb + cut_.deep; } }
  const open = outfit.neck === 'v' || outfit.neck === 'round' || outfit.neck === 'boat' || outfit.neck === 'square';

  const neckR: Pt[] = [[cx + neckW, jawY - 3], [cx + neckW * 1.02, lerp(jawY, nb, 0.6)], [cx + neckW * 1.14, nb + 1]];
  if (open) {
    const w = litho ? Math.min(outfit.nlW, neckW * 1.45) : outfit.nlW; // or it would stand out over the top of a wide neckline
    neckR.push([cx + w + 2.5, nb + 3], [cx + w, outfit.nlB + 4]);
  } else neckR.push([cx + neckW * 1.2, nb + 3]);
  const neckD = curve([...mir(neckR).reverse(), ...neckR], true);

  // ---------------------------------------------------------- the face in colour, if it is to be
  const faceClip = S.clip('f', faceD);
  const C = litho && faceInColour(litho, {
    cx, top, H, browY, eyeY, noseY, mouthY, jawY, chinY, hwCheek, hwTemple, hwJaw, hwChin, RS, faceD, faceClip, sag, ew, eh, eh0, eyeDX, nw, mw, upL, loL, neckW, nb, neckD, neckR,
    male, child, adult, ea, heavy, gaunt, inside, seed, ow, brimY, hatted: !!hat && hat !== 'tilt' && hat !== 'pillbox', drink, grey, rec, jawGene: G.jaw, noseGene: G.bridge, chinGene: G.chin, beardGene: G.beard, lidGene: G.lid, crooked: mk('nose') ? (rr(40) < 0.5 ? -1 : 1) : 0,
    E, spec, ownHair: !!wears('hair'), streak, live, eye: eyeShape, brow: browShape, corner, hair: hairShape, strands: hairSides, beardRegion, beard, stubble, rr, mk,
    underHat: hat && hat !== 'tilt' && hat !== 'pillbox' ? S.clip('hb', poly([[0, brimY + (hat === 'cloche' ? -0.5 : 0.8)], [100, brimY + (hat === 'cloche' ? -0.5 : 0.8)], [100, 120], [0, 120]])) : undefined,
  });

  // ---------------------------------------------------------- the ground
  // two shapes, always: a scene that stands him in front of something else leaves the first two out
  if (litho) { S.path('M0 0H100V120H0Z', { fill: S.wall(2) }); S.path(ellipse(cx - 2, eyeY - 1, 31, 31), { fill: S.wall(1) }); }
  else S.path('M0 0H100V120H0Z', { fill: S.paper });
  if (!lo && !litho) S.path('M0 0H100V120H0Z', { fill: `url(#eng-h1${lod === 1 ? 'c' : ''})`, opacity: 0.55 });

  const frame = hi && !live ? f.frame : undefined, ground = chose && set.you === 'all' ? 'room' : set.ground;
  if (hi && !live && (frame || ground !== 'plain')) drawSetting();
  put('room');
  put('back');

  // ---------------------------------------------------------- hair behind
  const hairTone = (shift = 0) => S.tone(clamp(hairLevel + shift, 1, 4), 'v');
  const ownHair = wears('hair');
  if (spec.back > 0 && !spec.bald && !ownHair) {
    const bw = spec.backW;
    const R: Pt[] = [[cx + hwCheek + bw * 0.6, eyeY - H * 0.12], [cx + hwJaw + bw + 1.5, lerp(eyeY, spec.back, 0.55)], [cx + neckW + bw * 0.9 + 2.5, spec.back]];
    const d = curve([...mir(R).reverse(), ...R, [cx + neckW * 0.4, spec.back - 1], [cx - neckW * 0.4, spec.back - 1]], true);
    if (C) C.mass(d, cut([[cx - hwCheek - bw * 0.3, eyeY], [cx - hwJaw - bw - 0.6, lerp(eyeY, spec.back, 0.6)], [cx - neckW - bw * 0.7 - 2, spec.back - 1]], 1.6, 0.5)); else S.path(d, { ...hairTone(1), stroke: S.ink, strokeWidth: f1(ow * 0.6) });
  }
  if (spec.bun && hat !== 'cloche' && hat !== 'pillbox' && !ownHair && ownHat?.sits !== 'low') {
    const [bx, by, br] = spec.bun;
    if (C) C.mass(ellipse(bx, by, br * 1.15, br * 0.85), ellipse(bx - br * 0.3, by - br * 0.14, br * 0.72, br * 0.5)); else S.path(ellipse(bx, by, br * 1.15, br * 0.85), { ...hairTone(), stroke: S.ink, strokeWidth: f1(ow * 0.8) });
    if (!lo && !C) S.path(curve([[bx - br * 0.7, by + 0.2], [bx - br * 0.2, by - br * 0.5], [bx + br * 0.5, by - br * 0.2], [bx + br * 0.3, by + br * 0.35]]), S.stroke(S.w(0.3), { stroke: S.paper, opacity: 0.8 }));
  }

  // ---------------------------------------------------------- neck and chest
  if (C) C.neck(); else neckInLines();
  function neckInLines() {
    S.path(neckD, { fill: S.paper });
    const neckClip = S.clip('n', neckD);
    S.group({ clipPath: neckClip }, () => {
      if (skinLevel) S.path(neckD, S.tone(skinLevel, 's'));
      // the shadow the head throws, and the turned side
      S.path(curve([[cx - neckW * 1.3, jawY - 1], [cx, chinY + (heavy ? 1.5 : 0.4)], [cx + neckW * 1.3, jawY - 1], [cx + neckW * 1.3, jawY + 4.5], [cx, chinY + 4.2 + (heavy ? 1.2 : 0)], [cx - neckW * 1.3, jawY + 4.5]], true), S.tone(3, 'b'));
      S.path(poly([[cx + neckW * 0.55, jawY], [cx + neckW * 1.3, jawY], [cx + neckW * 1.4, nb + 6], [cx + neckW * 0.7, nb + 6]]), S.tone(2, 'a'));
      if (open) S.path(curve([[cx - outfit.nlW, nb + 2], [cx, nb + 0.5], [cx + outfit.nlW, nb + 2], [cx + outfit.nlW, nb + 5], [cx, nb + 3.4], [cx - outfit.nlW, nb + 5]], true), S.tone(1, 'b'));
      if (hi && male && adult) S.path(curve([[cx - 1.1, chinY + 5.6], [cx, chinY + 4.5], [cx + 1.2, chinY + 5.7]]), S.stroke(S.w(0.3)));
      if (!lo && ea >= 62) for (const g of [-1, 1]) S.path(curve([[cx + g * neckW * 0.5, jawY + 3], [cx + g * neckW * 0.42, lerp(jawY, nb, 0.6)], [cx + g * neckW * 0.3, nb + 1]]), S.stroke(S.w(0.28)));
    });
    S.path(curve(mir(neckR.slice(0, 3)).reverse()), S.stroke(ow * 0.8));
    S.path(curve(neckR.slice(0, 3)), S.stroke(ow * 0.8));
  }

  // ---------------------------------------------------------- clothes
  if (!put('clothes')) drawClothes();
  put('neck');
  put('coat');
  put('lapel');

  // ---------------------------------------------------------- ears
  for (const g of [-1, 1] as const) {
    if (spec.cover && !spec.bald && hat !== 'cloche') continue;
    const root = cx + g * (hwCheek - 0.8);
    const eTop = browY + H * 0.005, eBot = noseY + H * 0.012;
    const out = (child ? 3.2 : 2.3) + G.ears * 2.8;
    const X = (k: number) => cx + g * (hwCheek + out * k);
    const pts: Pt[] = [[root, eTop + 1.5], [X(0.75), eTop - 0.8], [X(1), lerp(eTop, eBot, 0.3)], [X(0.8), lerp(eTop, eBot, 0.72)], [X(0.35), eBot], [root - g * 0.2, eBot - 1.5]];
    const cauli = mk('ear') && (rr(51) < 0.5 ? -1 : 1) === g;
    const d = curve(cauli ? bumpy(pts, 0.5, 2.2) : pts, true);
    if (C) { C.ear(g, d, X, eTop, eBot, out, cauli); continue; }
    S.path(d, { fill: S.paper });
    if (skinLevel) S.path(d, S.tone(skinLevel, 's'));
    if (g === 1 || cauli) S.path(d, S.tone(cauli ? 2 : 1, 'a'));
    if (!lo) {
      S.path(curve([[X(0.22), eTop + 1.7], [X(0.62), eTop + 0.7], [X(0.74), lerp(eTop, eBot, 0.42)], [X(0.46), lerp(eTop, eBot, 0.68)]]), S.stroke(S.w(0.3)));
      S.path(ellipse(X(0.32), lerp(eTop, eBot, 0.5), out * 0.2, (eBot - eTop) * 0.16), S.tone(3, 'b'));
    }
    S.path(d, S.stroke(ow * (cauli ? 1.3 : 0.9)));
  }

  // ---------------------------------------------------------- the face
  if (C) C.face(); else faceInLines();
  function faceInLines() {
    S.path(faceD, { fill: S.paper });
    // highlights left bare of the skin's stipple
    const hl = (x: number, y: number, rx: number, ry: number) => <ellipse key={`${x}${y}`} cx={f1(x)} cy={f1(y)} rx={f1(rx)} ry={f1(ry)} fill="url(#eng-fade)" opacity={0.6} />;
    const skinMask = lo ? undefined : S.mask('m', [
      <rect key="r" x="0" y="0" width="100" height="120" fill="#fff" />,
      hl(cx - H * 0.05, browY - H * 0.12, H * 0.22, H * 0.09),
      hl(cx - 0.6, lerp(browY, noseY, 0.55), H * 0.035, H * 0.11),
      hl(cx - hwCheek * 0.55, eyeY + H * 0.085, H * 0.12, H * 0.065),
      hl(cx + hwCheek * 0.42, eyeY + H * 0.08, H * 0.06, H * 0.04),
      hl(cx - 0.8, chinY - H * 0.06, H * 0.07, H * 0.035),
    ]);
    S.group({ clipPath: faceClip }, () => {
      if (skinLevel) S.group({ mask: skinMask }, () => S.path(faceD, S.tone(skinLevel, 's')));
      if (inside && !lo) S.path(faceD, { fill: S.ink, fillOpacity: 0.06 }); // the prison pallor, a dull grey over everything
      // the turned side: contour lines that follow the cheek, thickest at the edge
      const edge = along([RS[1], RS[2], RS[3], RS[4], RS[5], RS[6], [cx, chinY]], 5);
      const swell = (t: number) => (t < 0.7 ? Math.min(1, 0.35 + t * 3) : lerp(1, 0.1, (t - 0.7) / 0.3));
      const depth = hwCheek * (child ? 0.22 : male ? 0.36 : 0.26) * (gaunt ? 1.2 : 1);
      const band = (k: number) => poly([...offset(edge, (t) => depth * k * swell(t)), ...edge.slice().reverse()]);
      S.path(band(1), { fill: S.ink, fillOpacity: child ? 0.07 : 0.1 });
      if (!child) S.path(band(0.55), { fill: S.ink, fillOpacity: 0.12 });
      if (hi && male && adult) for (let i = 0; i < 4; i++) S.path(poly(offset(edge, (t) => (0.5 + i * 1.15) * swell(t)).slice(4, -4), false), S.stroke(lerp(0.34, 0.14, i / 3), { opacity: 0.8 }));
      // reflected light on the near side: a few short lines at the jaw
      if (hi && male && adult) {
        const near = along(mir([RS[3], RS[4], RS[5]]), 5);
        for (let i = 0; i < 2; i++) S.path(poly(offset(near, () => -(i + 0.7) * 0.9), false), S.stroke(lerp(0.3, 0.16, i)));
      }
      // the hollow under the cheekbone
      if (adult && !lo && (gaunt || ea >= (male ? 54 : 70))) {
        for (const g of gaunt ? [-1, 1] : [1]) {
          const k = g === 1 ? 1 : 0.6;
          for (let i = 0; i < (hi ? 4 : 2); i++) {
            const y0 = eyeY + H * 0.1 + i * 1.3;
            S.path(curve([[cx + g * hwCheek * 0.9, y0], [cx + g * hwCheek * 0.66, y0 + H * 0.06], [cx + g * (mw + 2.8), mouthY - H * 0.02 + i * 0.6]]), S.stroke(S.w((gaunt ? 0.34 : 0.16) * k * (1 - i * 0.15)), { opacity: gaunt ? 0.6 : 0.35 }));
          }
        }
      }
      // the sockets of the eyes
      for (const g of [-1, 1] as const) {
        const ex = cx + g * eyeDX;
        S.path(ellipse(ex - g * ew * 0.85, eyeY - eh * 0.6, ew * 0.38, eh * 1.6), S.tone(g === 1 ? 2 : 1, 'b'));
        if (gaunt || (g === 1 && male && adult)) S.path(ellipse(ex + g * ew * 0.35, eyeY - eh * 1.4, ew * 0.95, eh * 0.85), S.tone(gaunt ? 2 : 1, 'a'));
        if (hi && male && ea > 40) for (let i = 0; i < 2; i++) {
          const y = eyeY - eh * (1.7 + i * 0.55);
          S.path(curve([[ex - g * ew * 0.95, y + 0.8 + i * 0.3], [ex, y - 0.2], [ex + g * ew * 1.05, y + 1]]), S.stroke(lerp(0.26, 0.16, i), { opacity: g === 1 ? 1 : 0.6 }));
        }
      }
      // the brim's shadow
      if (hat && hat !== 'tilt' && hat !== 'pillbox') {
        const y = brimY + (hat === 'cloche' ? 0.5 : 2);
        S.path(curve([[cx - hwCheek - 3, y - 1], [cx, y + 0.8], [cx + hwCheek + 3, y - 1], [cx + hwCheek + 3, y + H * 0.07], [cx, y + H * 0.1], [cx - hwCheek - 3, y + H * 0.06]], true), S.tone(hat === 'cloche' ? 2 : 3, 'b'));
      }
    });
    S.path(faceD, S.stroke(ow));
  }

  // ---------------------------------------------------------- features
  if (C) { C.eyes(); C.nose(); C.mouth(); C.lines(); C.marks(); } else { drawEyes(); drawNose(); drawMouth(); drawLines(); drawMarks(); }
  if (!put('beard')) { if (C) C.beard(); else drawBeard(); }

  // ---------------------------------------------------------- hair
  // under a hat there is only the hair below the brim
  const under = ownHat && ownHat.sits !== 'perch' ? S.clip('uh', `M0 ${f1(brimY - 1)}H100V120H0Z`) : undefined;
  S.group({ clipPath: under }, () => { if (!put('hair')) { if (C) C.hair(); else drawHair(); } });
  if (!put('hat')) drawHat();
  if (!put('eyes')) drawGlasses();

  if (!put('mouth') && hi && !chose && !no('smokes')) drawProp();
  put('front');
  if (frame) drawFrame();
  return { defs: [...S.defs, ...(litho?.all.length ? [<g key="od">{litho.all}</g>] : []), ...(pen.defs.length ? [<g key="wd">{pen.defs}</g>] : [])], items: S.items };

  /** Where everything is, for whoever draws the things he bought. */
  function body(): Body {
    const c = crop;
    return {
      cx, top, H, browY, eyeY, noseY, mouthY, jawY, chinY, temple: hwTemple, cheek: hwCheek, jaw: hwJaw, eyeDX, ew, eh, mw, nb, neck: neckW, sh, hair: spec.vol, wide: spec.wide, ears: spec.cover, ends: spec.ends, brimY,
      tied: worn.some((x) => x.tie && !out(x, 'neck')), coated: !!wears('coat'), hatted: !!(ownHat ?? hat), pin: [cx + sh * 0.42, nb + 9],
      male, child, old: ea > 60, heavy, year: f.year, ...flesh(), view: { x0: c.x, x1: c.x + c.w, y0: c.y, y1: c.y + c.w * 1.2 }, side: rr(97) < 0.5 ? -1 : 1, r: (i) => rr(700 + i),
    };
  }
  function flesh() { if (litho) { const b = litho.blood; return { skin: b.skin, skin2: b.skin2, locks: b.hair }; } return { skin: blend('#f0c9a4', '#5b3423', G.skin), skin2: blend('#cf8f6c', '#3a2018', G.skin), locks: blend(blend('#d9b06a', '#1f1713', Math.min(1, G.hairTone * 1.1)), '#cfc9c0', grey) }; }

  // ============================================================ the parts

  /** Where the picture was taken: a room behind him in pale greys, by his station. Only a large picture has one. */
  function drawSetting() {
    const V = CROP[2], x0 = V.x, x1 = V.x + V.w, y0 = V.y, y1 = V.y + V.w * 1.2;
    const box = (x: number, y: number, w: number, h: number, k: number, line = 0.25, i?: number) => S.path(poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]]), { fill: S.wall(k, i), stroke: S.ink, strokeWidth: line, strokeOpacity: litho ? 0.34 : 0.5 });
    const rule = (pts: Pt[], w = 0.3, o = 0.5) => S.path(poly(pts, false), S.stroke(w, { opacity: o }));
    if (frame === 'mugshot' || (!frame && ground === 'police')) {
      // the wall they stand him against, with the feet and inches on it
      box(x0, y0, V.w, V.w * 1.2, 0, 0);
      for (let i = 0; i < 14; i++) {
        const y = y0 + 5 + i * 5.2, big = i % 4 === 0;
        rule([[x0, y], [x1, y]], big ? 0.45 : 0.18, big ? 0.6 : 0.4);
        if (big) for (const x of [x0 + 5, x1 - 5]) S.text(x, y - 0.9, `${6 - i / 4}'`, { textAnchor: 'middle', fontFamily: 'var(--type)', fontSize: 4, fill: S.ink, opacity: 0.7 });
      }
      return;
    }
    if (frame === 'press') { box(x0, y0, V.w, V.w * 1.2, 1, 0); return; }
    if (frame === 'wedding') {
      box(x0, y0, V.w, V.w * 1.2, 1, 0);
      for (let i = 0; i < 9; i++) S.path(curve([[x0 + i * 10.5, y0], [x0 + i * 10.5 + 1.8, y0 + 40], [x0 + i * 10.5 - 1, y1]]), S.stroke(1.6, { opacity: 0.09 }));
      return;
    }
    if (dress === 'prison') {
      box(x0, y0, V.w, V.w * 1.2, 2, 0);
      for (let i = 0; i < 8; i++) { const x = x0 + 4 + i * 10.6; box(x, y0 - 1, 2.6, 110, 4, 0.2); rule([[x + 0.8, y0], [x + 0.8, y1]], 0.4, 0); }
      box(x0 - 1, y0 + 21, V.w + 2, 3.2, 4, 0.2);
      return;
    }
    if (dress === 'boss' || dress === 'suit') {
      // a club: panelling, a picture nobody looks at, a lamp on the wall
      box(x0, y0, V.w, V.w * 1.2, dress === 'boss' ? 3 : 2, 0);
      for (let i = 0; i < 5; i++) box(x0 + 1.5 + i * 16.2, y0 + 45, 13.4, 60, dress === 'boss' ? 4 : 3);
      box(x0 - 1, y0 + 40, V.w + 2, 2.2, 1);
      const g = rr(80) < 0.5 ? 0 : 1, lx = g ? x0 + 9.5 : x1 - 9.5, px = g ? x1 - 20 : x0 + 2;
      box(px, y0 + 8, 18, 22, 1, 0.9); box(px + 2, y0 + 10, 14, 18, litho ? 0 : 2);
      S.path(curve([[px + 2, y0 + 23], [px + 6, y0 + 18], [px + 10, y0 + 22], [px + 16, y0 + 17]]) + `V${f1(y0 + 28)}H${f1(px + 2)}Z`, { fill: S.wall(4, 2) });
      S.dot(lx, y0 + 17, 11, { fill: S.lamp, opacity: 0.22 }); S.dot(lx, y0 + 17, 7, { fill: S.lamp, opacity: 0.35 });
      S.path(poly([[lx - 4.6, y0 + 21], [lx - 2.6, y0 + 13], [lx + 2.6, y0 + 13], [lx + 4.6, y0 + 21]]), { fill: S.lamp, stroke: S.ink, strokeWidth: 0.35 });
      rule([[lx, y0 + 21], [lx, y0 + 27]], 0.9, 0.8);
      return;
    }
    if (dress === 'sport') {
      // the back of a bar
      box(x0, y0, V.w, V.w * 1.2, 2, 0);
      for (let s = 0; s < 3; s++) {
        const y = y0 + 20 + s * 21;
        for (let i = 0; i < 14; i++) { const h = 8 + rr(100 + s * 20 + i) * 5, w = 3.2 + rr(150 + s * 20 + i) * 1.2, x = x0 + 1 + i * 5.9, k = 1 + Math.floor(rr(200 + s * 20 + i) * 4); box(x, y - h, w, h, k, 0.25, s * 5 + i * 3 + k); box(x + w * 0.32, y - h - 3.6, w * 0.36, 3.6, k); }
        box(x0 - 1, y, V.w + 2, 1.5, 4);
      }
      return;
    }
    if (dress === 'street' || dress === 'uniform') {
      box(x0, y0, V.w, V.w * 1.2, 1, 0);
      for (let r = 0; r < 20; r++) for (let i = -1; i < 8; i++) { const k = rr(300 + r * 9 + i); box(x0 + i * 11 + (r % 2) * 5.5, y0 + r * 5, 10.4, 4.4, k < 0.2 ? 3 : k < 0.6 ? 2 : 1, 0.12); }
      return;
    }
    if (dress === 'work') {
      // the piers: a crane, a funnel, the line of the water
      const g = rr(80) < 0.5 ? -1 : 1, X = (d: number) => cx + g * d;
      S.path(poly([[X(18), y0 + 66], [X(18), y0 + 44], [X(42), y0 + 40], [X(42), y0 + 66]]), { fill: S.wall(3) });
      S.path(poly([[X(27), y0 + 43], [X(27.6), y0 + 20], [X(35), y0 + 20], [X(35.6), y0 + 43]]), { fill: S.wall(4) });
      S.path(poly([[X(27.5), y0 + 27], [X(35.2), y0 + 27], [X(35.2), y0 + 31], [X(27.4), y0 + 31]]), { fill: S.paper, opacity: 0.8 });
      for (let i = 0; i < 4; i++) S.dot(X(30 - i * 4.5), y0 + 15 - i * 2.6, 3 + i, { fill: S.ink, fillOpacity: 0.09 });
      rule([[X(-34), y0 + 68], [X(-34), y0 + 14], [X(-14), y0 + 3]], 1.1, 0.55); rule([[X(-28), y0 + 68], [X(-34), y0 + 14]], 0.8, 0.5); rule([[X(-14), y0 + 3], [X(-28), y0 + 40]], 0.35, 0.5);
      for (let i = 0; i < 8; i++) rule([[X(-34), y0 + 18 + i * 6.4], [X(-33.3 + i * 0.7), y0 + 22 + i * 6.4]], 0.4, 0.5);
      for (let i = 0; i < 7; i++) rule([[x0, y0 + 67 + i * 2.6], [x1, y0 + 67 + i * 2.6]], 0.4, 0.35);
      return;
    }
    if (dress === 'agent' || dress === 'detective') {
      // an office with the blinds down
      box(x0, y0, V.w, V.w * 1.2, 2, 0);
      for (let i = 0; i < 16; i++) box(x0 + 4, y0 + 3 + i * 4.4, V.w - 8, 2.5, 0, 0.2);
      for (const x of [x0 + 18, x1 - 18]) rule([[x, y0 + 2], [x, y0 + 74]], 0.5, 0.5);
      return;
    }
    if (dress === 'press' || dress === 'clerk' || dress === 'office' || dress === 'robe') {
      // shelves: files, ledgers, or the law reports
      box(x0, y0, V.w, V.w * 1.2, 3, 0);
      for (let s = 0; s < 5; s++) {
        const y = y0 + 16 + s * 18; let x = x0;
        for (let i = 0; x < x1; i++) { const w = 2.2 + rr(400 + s * 40 + i) * 2.6, h = 11 + rr(600 + s * 40 + i) * 3; box(x, y - h, w, h, dress === 'robe' ? 2 : Math.floor(rr(800 + s * 40 + i) * 4), 0.25, dress === 'robe' ? (s % 2 ? 4 : 0) : Math.floor(rr(800 + s * 40 + i) * 29)); if (w > 3.4) rule([[x + 0.6, y - h + 2.6], [x + w - 0.6, y - h + 2.6]], 0.5, 0.6); x += w; }
        box(x0 - 1, y, V.w + 2, 1.8, 1);
      }
      return;
    }
    if (dress === 'priest') {
      box(x0, y0, V.w, V.w * 1.2, 3, 0);
      const win = (k: number) => `M${50 - k} ${y1}V${y0 + 26}Q${50 - k} ${y0 + 27 - k * 0.75} 50 ${y0 + 26 - k * 0.78}Q${50 + k} ${y0 + 27 - k * 0.75} ${50 + k} ${y0 + 26}V${y1}Z`;
      S.path(win(33), { fill: S.wall(1) }); S.path(win(31), { fill: S.wall(0), stroke: S.ink, strokeWidth: 0.6 });
      if (litho) S.group({ clipPath: S.clip('gl', win(31)) }, () => { for (let i = 0; i < 121; i++) { const q = rr(900 + i); S.path(poly([[20 + (i % 11) * 6 - 4, y0 + Math.floor(i / 11) * 9], [20 + (i % 11) * 6 + 2, y0 + Math.floor(i / 11) * 9 - 1], [20 + (i % 11) * 6 + 2, y0 + Math.floor(i / 11) * 9 + 8], [20 + (i % 11) * 6 - 4, y0 + Math.floor(i / 11) * 9 + 9]]), { fill: q < 0.5 ? litho.pane(Math.floor(q * 90)) : S.wall(q < 0.75 ? 0 : 1) }); } });
      for (let i = -5; i <= 5; i++) { rule([[50 + i * 6, y0 + 8 + Math.abs(i) * 3.6], [50 + i * 6, y1]], 0.4, 0.45); rule([[19, y0 + 32 + i * 6], [81, y0 + 26 + i * 6 + 6]], 0.25, 0.35); }
      return;
    }
    // at home: striped paper, and a window or the drapes
    box(x0, y0, V.w, V.w * 1.2, litho ? 1 : 0, 0);
    for (let i = 0; i < 14; i++) S.path(poly([[x0 + i * 6, y0], [x0 + i * 6 + 2.4, y0], [x0 + i * 6 + 2.4, y1], [x0 + i * 6, y1]]), { fill: litho ? litho.stripe : S.wall(1) });
    if (dress === 'lady') for (const g of [-1, 1]) {
      const e = g < 0 ? x0 : x1;
      S.path(curve([[e, y0 - 2], [e - g * 19, y0 - 2], [e - g * 15, y0 + 30], [e - g * 6, y0 + 55], [e - g * 9, y1 + 2], [e, y1 + 2]], true), { fill: S.wall(3), stroke: S.ink, strokeWidth: 0.3, strokeOpacity: 0.6 });
      for (let i = 1; i < 4; i++) S.path(curve([[e - g * i * 4.4, y0], [e - g * i * 3.4, y0 + 30], [e - g * i * 1.5, y0 + 55]]), S.stroke(0.4, { opacity: 0.4 }));
    } else {
      const wx = rr(80) < 0.5 ? x0 + 3 : x1 - 21;
      box(wx, y0 + 6, 18, 30, 0, 0.8); rule([[wx + 9, y0 + 6], [wx + 9, y0 + 36]], 0.6, 0.6); rule([[wx, y0 + 21], [wx + 18, y0 + 21]], 0.6, 0.6); box(wx - 1.5, y0 + 36, 21, 2, 1);
    }
  }

  /** Something in the corner of his mouth. */
  function drawProp() {
    if (!adult || inside || mk('mourning') || beard === 'full' || frame === 'mugshot' || frame === 'wedding' || E.gape || ['priest', 'robe', 'uniform', 'agent'].includes(dress)) return;
    const h = rr(95), g = rr(96) < 0.5 ? -1 : 1;
    const what = male
      ? dress === 'boss' && h < 0.42 ? 'cigar' : dress === 'suit' && h < 0.15 ? 'cigar'
        : (dress === 'street' || dress === 'sport') && h > 0.78 ? 'toothpick'
        : h < (st < 1965 ? 0.32 : st < 1990 ? 0.22 : 0.08) ? 'cigarette' : undefined
      : st >= 1920 && st < 1965 && h < (dress === 'lady' ? 0.3 : 0.12) ? (dress === 'lady' && st < 1948 ? 'holder' : 'cigarette') : undefined;
    if (!what || bare) return;
    const x = cx + g * mw * 0.62, y = mouthY + 0.5 + corner(g) * 0.5;
    const len = { cigar: 13, toothpick: 7.5, cigarette: 9, holder: 16 }[what], w = { cigar: 2.7, toothpick: 0.55, cigarette: 1.35, holder: 0.8 }[what];
    const a = what === 'holder' ? -0.32 : what === 'toothpick' ? 0.5 : 0.2;
    const ux = g * Math.cos(a), uy = Math.sin(a);
    const at = (d: number, o: number): Pt => [x + ux * d - uy * o, y + uy * d + ux * o * g * g];
    const bar = (d0: number, d1: number, w0: number, fill: string) => S.path(poly([at(d0, -w0 / 2), at(d1, -w0 / 2), at(d1, w0 / 2), at(d0, w0 / 2)]), { fill, stroke: S.ink, strokeWidth: 0.3 });
    if (what === 'cigar') { bar(0, len, w, S.line('cigar', MIX[3])); bar(3, 4.8, w, S.line('gilt', S.paper)); bar(len, len + 1.6, w * 0.92, S.line('ash', MIX[1])); }
    else if (what === 'toothpick') bar(0, len, w, S.paper);
    else if (what === 'cigarette') { bar(0, len, w, S.paper); bar(len, len + 0.9, w, S.line('ember', MIX[3])); }
    else { bar(0, len * 0.6, w, S.ink); bar(len * 0.6, len, 1.3, S.paper); bar(len, len + 0.8, 1.3, S.line('ember', MIX[3])); }
    if (what === 'toothpick') return;
    const [sx, sy] = at(len + 1.4, 0);
    const smoke: Pt[] = [[sx, sy - 0.6], [sx + g * 4.5, sy - 8], [sx + g * 6, sy - 17], [sx + g * 10, sy - 27], [sx + g * 8.5, sy - 40]];
    S.path(curve(smoke), S.stroke(1.7, { stroke: S.paper, opacity: 0.55 }));
    S.path(curve(offset(along(smoke, 4), (t) => 0.4 + t * 1.6)), S.stroke(0.28, { opacity: 0.55 }));
  }

  /** What kind of picture it is: a police photograph, a wedding portrait, a cutting, or the card from the funeral. */
  function drawFrame() {
    const V = CROP[2], x0 = V.x, x1 = V.x + V.w, y0 = V.y, y1 = V.y + V.w * 1.2;
    const inset = (k: number) => `M${f1(x0 + k)} ${f1(y0 + k)}H${f1(x1 - k)}V${f1(y1 - k)}H${f1(x0 + k)}Z`;
    // the picture is a photograph, and it's the photograph that has the colour: cold, tinted by hand, or none
    if (litho) litho.wash(frame!);
    if (frame === 'mugshot') {
      // the board he holds
      const y = y1 - 15;
      S.path(poly([[28, y], [72, y], [72, y1 + 1], [28, y1 + 1]]), { fill: S.line('board', MIX[4]), stroke: S.paper, strokeWidth: 0.5 });
      const t = { textAnchor: 'middle' as const, fontFamily: 'var(--type)', fill: S.paper };
      S.text(50, y + 5, 'NEW HARROW POLICE', { ...t, fontSize: 3.5 });
      S.text(50, y + 11.6, String(10000 + Math.floor(rr(74) * 89999)), { ...t, fontSize: 6.4, letterSpacing: 1 });
    } else if (frame === 'press') {
      S.path(`M${x0} ${y0}H${x1}V${y1}H${x0}Z`, { fill: 'url(#eng-news)' });
      const y = y1 - 11.5;
      S.path(poly([[x0, y], [x1, y], [x1, y1 + 1], [x0, y1 + 1]]), { fill: S.paper });
      S.path(poly([[x0, y], [x1, y]], false), S.stroke(0.5));
      for (let c = 0; c < 3; c++) for (let i = 0; i < 4; i++) S.path(poly([[x0 + 3 + c * 26, y + 2.8 + i * 2.5], [x0 + 3 + c * 26 + (i === 3 ? 12 : 23), y + 2.8 + i * 2.5]], false), S.stroke(0.85, { opacity: 0.45, strokeLinecap: 'butt', strokeDasharray: `${f1(3 + rr(500 + c * 5 + i) * 3)} 0.9 2.2 0.9` }));
    } else if (frame === 'wedding') {
      // an oval cut in the mount, with a ruled edge
      const ov = ellipse(50, (y0 + y1) / 2, V.w / 2 - 3.5, V.w * 0.6 - 3.5);
      S.path(inset(-1) + ov, { fill: S.paper, fillRule: 'evenodd' });
      S.path(ov, S.stroke(litho ? 1.1 : 0.7, { stroke: S.line('gilt') })); S.path(ellipse(50, (y0 + y1) / 2, V.w / 2 - 2, V.w * 0.6 - 2), S.stroke(0.25));
      for (const [x, y, a, b] of [[x0, y0, 1, 1], [x1, y0, -1, 1], [x0, y1, 1, -1], [x1, y1, -1, -1]]) {
        S.path(curve([[x + a * 3, y + b * 13], [x + a * 3.4, y + b * 6], [x + a * 6, y + b * 3.4], [x + a * 13, y + b * 3]]), S.stroke(0.5, { stroke: S.line('gilt') }));
        S.dot(x + a * 5, y + b * 5, 1, { fill: S.line('gilt') });
      }
      const fx = cx - 14.5, fy = nb + 3; // a flower in the coat
      for (let i = 0; i < 6; i++) S.dot(fx + Math.cos(i * 1.05) * 1.7, fy + Math.sin(i * 1.05) * 1.7, 1.35, { fill: S.line('petal', S.paper), stroke: S.ink, strokeWidth: 0.25 });
      S.dot(fx, fy, 0.8, { fill: S.line('gilt', MIX[2]) });
    } else if (frame === 'funeral') {
      S.path(inset(-1) + inset(4.4), { fill: S.ink, fillRule: 'evenodd' });
      S.path(inset(5.6), S.stroke(0.4));
      const y = y1 - 13.5;
      S.path(poly([[x0 + 5.6, y], [x1 - 5.6, y], [x1 - 5.6, y1 - 5.6], [x0 + 5.6, y1 - 5.6]]), { fill: S.paper, stroke: S.ink, strokeWidth: 0.4 });
      S.text(50, y + 5.6, `Died ${f.year}`, { textAnchor: 'middle', fontFamily: 'var(--serif)', fontStyle: 'italic', fontSize: 5, fill: S.ink });
    }
  }

  function eyeShape(g: -1 | 1): EyeShape {
    const gaze = E.gx ? E.gx * ew * (rr(60) < 0.5 ? -1 : 1) : (rr(60) - 0.5) * ew * 0.2;
    const ex = cx + g * eyeDX, ey = eyeY;
    const tilt = (G.eyeSet - 0.5) * 0.5;
    const inner: Pt = [ex - g * ew, ey + eh * 0.12];
    const outer: Pt = [ex + g * ew, ey - eh * 0.05 - tilt];
    const upper: Pt[] = [inner, [ex - g * ew * 0.5, ey - eh * 0.88], [ex + g * ew * 0.15, ey - eh * 1.02], [ex + g * ew * 0.68, ey - eh * 0.62], outer];
    const lh = eh0 * (1 - E.squint);
    const lower: Pt[] = [outer, [ex + g * ew * 0.45, ey + lh * 0.6], [ex - g * ew * 0.3, ey + lh * 0.7], inner];
    return { ex, inner, outer, upper, lower, open: curve([...upper, ...lower.slice(1, -1)], true), ir: Math.min(eh0 * 1.02, ew * 0.56) * (litho && !child ? 0.95 : 1), icx: ex + gaze, icy: ey - eh0 * 0.06 + E.gy * eh0 };
  }
  function browArch() { return (male ? 0.5 : st >= 1925 && st < 1945 ? 2 : 1.3) + (1 - G.brow) * 0.5; }
  function browShape(g: -1 | 1): BrowShape {
    const ex = cx + g * eyeDX, thin = !male && st >= 1925 && st < 1945, arch = browArch();
    const thick = (male ? 1.25 + G.brow * 1.15 : thin ? 0.55 + G.brow * 0.25 : her ? 0.72 + G.brow * 0.42 : 0.75 + G.brow * 0.6) * (child ? 0.8 : 1);
    const one = E.cock && g === (rr(61) < 0.5 ? -1 : 1) ? E.cock : 0; // one brow up
    const bIn: Pt = [ex - g * ew * (1.02 + (E.furrow ? 0.12 : 0)), browY + 0.9 + G.brow * 0.3 + E.bin - one * 0.5];
    const bPk: Pt = [ex + g * ew * 0.35, browY - arch + (E.bin + E.bout) * 0.4 - one];
    const bOut: Pt = [ex + g * ew * 1.32, browY + 0.7 + E.bout - one * 0.8];
    return { pts: [bIn, [lerp(bIn[0], bPk[0], 0.5), lerp(bIn[1], bPk[1], 0.62)], bPk, bOut], thick, thin };
  }

  function drawEyes() {
    for (const g of [-1, 1] as const) {
      const ey = eyeY, { ex, inner, outer, upper, lower, open: openD, ir, icx, icy } = eyeShape(g);
      S.path(openD, { fill: S.paper });
      const eClip = S.clip(g === 1 ? 'er' : 'el', openD);
      S.group({ clipPath: eClip }, () => {
        if (lo) { S.dot(icx, icy, ir * 0.9, { fill: S.ink }); return; }
        S.path(ellipse(icx, icy, ir, ir), S.tone(dark > 0.5 || G.skin > 0.3 ? 4 : 3, 'b'));
        S.path(ellipse(icx, icy, ir, ir), S.stroke(S.w(0.3)));
        S.dot(icx, icy, ir * 0.45, { fill: S.ink });
        S.dot(icx - ir * 0.32, icy - ir * 0.38, ir * 0.2, { fill: S.paper });
        // the lid's shadow on the eyeball
        S.path(curve([[inner[0], inner[1] - eh], [ex, ey - eh * 1.3], [outer[0], outer[1] - eh], [outer[0], outer[1] + 0.2], [ex + g * ew * 0.15, ey - eh * 0.55], [inner[0], inner[1] + 0.2]], true), S.tone(2, 'a'));
      });
      // the lash line, heavier toward the outer corner
      S.path(cut(upper, lo ? S.px(1.4) : S.w(lod === 1 ? 0.95 : 0.85), g === 1 ? 0.7 : 0.62), { fill: S.ink });
      if (!lo) {
        S.path(curve(lower.slice(0, 3)), S.stroke(S.w(0.24), { opacity: 0.85 }));
        // the crease, or the hood of the lid
        if (G.lid < 0.6) S.path(curve([[ex - g * ew * 0.55, ey - eh * 1.45], [ex + g * ew * 0.1, ey - eh * (1.95 - G.lid * 0.6)], [ex + g * ew * 0.85, ey - eh * 1.1]]), S.stroke(S.w(0.3)));
        else S.path(cut([[ex - g * ew * 0.25, ey - eh * 1.2], [ex + g * ew * 0.55, ey - eh * 1.08], [ex + g * ew * 1.05, ey - eh * 0.25]], S.w(0.5), 0.5), { fill: S.ink });
        if (hi && female()) S.path(cut([outer, [outer[0] + g * 0.8, outer[1] - 0.6]], 0.45, 0.2), { fill: S.ink }); // a flick of the lashes
      }
      // the brow
      const { pts: [bIn, bMid, bPk, bOut], thick: bT, thin } = browShape(g), arch = browArch();
      const browOp = lerp(0.45, 1, c01(lerp(G.hairTone, 0.3, grey * 0.6)));
      S.path(cut([bIn, bMid, bPk, bOut], lo ? Math.max(S.px(1.3), bT * 1.15) : bT, 0.3, 5, 0.25), { fill: S.ink, fillOpacity: browOp });
      if (hi && !thin) for (let i = 0; i < 7; i++) {
        const t = i / 6;
        const x = lerp(bIn[0], bOut[0], t), y = lerp(bIn[1], bOut[1], t) - Math.sin(t * Math.PI) * arch * 0.9;
        S.path(poly([[x - g * 0.3, y + bT * 0.55], [x + g * 0.9, y - bT * 0.45]], false), S.stroke(0.22, { opacity: browOp }));
      }
    }
  }

  function female() { return !male; }

  function drawNose() {
    const broke = mk('nose') ? (rr(40) < 0.5 ? -1 : 1) : 0;
    const roman = (G.bridge - 0.5) * 1.6;
    const tipDrop = adult ? (G.bridge - 0.5) * 1.1 + sag * 0.6 : 0;
    const k = broke * 1.1;
    // the shadow side of the bridge
    const bridge: Pt[] = [[cx + 1.5, browY + 1.6], [cx + 1.9 + roman * 0.5 + k * 0.7, lerp(browY, noseY, 0.38)], [cx + 1.5 + nw * 0.3 + k * 0.35, lerp(browY, noseY, 0.72)], [cx + nw * 0.82, noseY - H * 0.035]];
    if (lo) S.path(cut([[cx + 1.4 + k * 0.6, lerp(browY, noseY, 0.35)], [cx + 1.6 + nw * 0.3 + k * 0.3, lerp(browY, noseY, 0.7)], [cx + nw, noseY - H * 0.012], [cx + nw * 0.5, noseY + 0.7], [cx - nw * 0.5, noseY + 0.6]], S.px(1.25), 0.75), { fill: S.ink });
    if (!lo) {
      S.path(cut(bridge, S.w(lod === 1 ? 0.7 : 0.55), 0.78, 5, 0.06), { fill: S.ink });
      if (hi) for (let i = 1; i <= 3; i++) S.path(poly(offset(along(bridge.slice(1), 4), () => -i * 0.75).slice(1, -1), false), S.stroke(lerp(0.34, 0.16, i / 3)));
      else S.path(poly([...offset(along(bridge.slice(1), 3), () => -2.2), ...along(bridge.slice(1), 3).reverse()]), S.tone(2, 'a'));
      if (broke && hi) S.path(curve([[cx - 1.3 + k * 0.2, lerp(browY, noseY, 0.33)], [cx - 0.6 + k * 0.6, lerp(browY, noseY, 0.45)], [cx - 1 + k * 0.4, lerp(browY, noseY, 0.55)]]), S.stroke(0.3));
      if (roman > 0.5 && hi) S.path(curve([[cx - 1.1, lerp(browY, noseY, 0.3)], [cx - 1.5, lerp(browY, noseY, 0.42)], [cx - 1.15, lerp(browY, noseY, 0.55)]]), S.stroke(0.22));
    }
    const tx = cx + k * 0.45;
    // the wings and the nostrils
    for (const g of [-1, 1] as const) {
      const wing: Pt[] = [[tx + g * nw * 0.72, noseY - H * 0.048], [tx + g * nw * 1.02, noseY - H * 0.016], [tx + g * nw * 0.8, noseY + 0.45], [tx + g * nw * 0.42, noseY + 0.55]];
      if (lo) continue;
      S.path(cut(wing, S.w(g === 1 ? 0.6 : 0.42), 0.45), { fill: S.ink });
      const snub = G.bridge < 0.3 ? 1.5 : 1;
      S.path(ellipse(tx + g * nw * 0.46, noseY + 0.05, nw * 0.25, nw * 0.12 * snub), { fill: S.ink, transform: `rotate(${g * 14} ${f1(tx + g * nw * 0.46)} ${f1(noseY)})` });
    }
    if (lo) return;
    // the tip, and the shadow under it
    S.path(curve([[tx - nw * 0.3, noseY + 0.4], [tx, noseY + 0.85 + tipDrop], [tx + nw * 0.32, noseY + 0.4]]), S.stroke(S.w(0.26)));
    S.path(curve([[tx + nw * 0.05, noseY + 1.1 + tipDrop], [tx + nw * 0.9, noseY + 0.75], [tx + nw * 0.6, noseY + 2.1], [tx - nw * 0.2, noseY + 2.2]], true), S.tone(2, 'b'));
    if (hi) for (const g of [-1, 1]) S.path(poly([[cx + g * 0.7, noseY + 2.3], [cx + g * 0.9, mouthY - upL - 0.3]], false), S.stroke(0.16, { opacity: 0.8 }));
  }

  /** How far a corner of the mouth is drawn down (or, below nought, up). A sneer lifts one side only. */
  function corner(g: number) { return (E.lop && g === (rr(62) < 0.5 ? -1 : 1) ? E.lop : E.mc) * H * 0.02; }

  function drawMouth() {
    const lipstick = !male && adult && ((st >= 1925 && st < 1966) || (st >= 1980 && st < 1995));
    const down = (adult ? sag * 0.8 : 0) + (G.jaw > 0.7 && male ? 0.2 : 0);
    const cL = corner(-1), cR = corner(1);
    const L: Pt = [cx - mw * E.mw, mouthY + 0.25 + down + cL], R: Pt = [cx + mw * E.mw, mouthY + 0.25 + down + cR];
    const line: Pt[] = [L, [cx - mw * 0.45, mouthY - 0.12 + cL * 0.12], [cx, mouthY + 0.18 - (cL + cR) * 0.16], [cx + mw * 0.45, mouthY - 0.12 + cR * 0.12], R];
    if (E.gape) S.path(curve([L, [cx, mouthY - 0.2], R, [cx + mw * 0.4, mouthY + E.gape], [cx - mw * 0.4, mouthY + E.gape]], true), { fill: S.ink });
    if (lo) { S.path(curve(line), S.stroke(S.px(1.35))); return; }
    // the upper lip turns down from the light
    const upper: Pt[] = [L, [cx - mw * 0.62, mouthY - upL * 0.6], [cx - mw * 0.28, mouthY - upL], [cx, mouthY - upL * 0.74], [cx + mw * 0.28, mouthY - upL], [cx + mw * 0.62, mouthY - upL * 0.6], R];
    S.path(curve([...upper, ...line.slice(1, -1).reverse()], true), S.tone(lipstick ? 3 : male ? 1 : 2, 'b'));
    if (lipstick || !male) S.path(curve(upper), S.stroke(S.w(0.2), { opacity: 0.8 }));
    if (lipstick && hi) S.path(curve([[cx - mw * 0.7, mouthY + 0.5], [cx, mouthY + loL * 0.95], [cx + mw * 0.7, mouthY + 0.5]], false), S.stroke(0.25, { opacity: 0.8 }));
    // the line between the lips, darkest in the middle
    S.path(cut(line, S.w(lod === 1 ? 0.95 : 0.8), 0.5, 5, 0.18), { fill: S.ink });
    // the shadow under the lower lip
    S.path(curve([[cx - mw * 0.55, mouthY + loL + 0.45], [cx, mouthY + loL + 1.15], [cx + mw * 0.62, mouthY + loL + 0.3], [cx + mw * 0.25, mouthY + loL + 2.1], [cx - mw * 0.3, mouthY + loL + 1.8]], true), S.tone(lipstick ? 3 : 2, 'b'));
    // the corners
    for (const g of [-1, 1]) S.path(poly([[cx + g * mw * E.mw, mouthY + 0.25 + down + corner(g)], [cx + g * (mw * E.mw + 0.8), mouthY + 0.35 + down * 1.3 + corner(g) * 1.35]], false), S.stroke(S.w(0.3)));
    // the chin
    if (adult || teen) {
      S.path(curve([[cx + hwChin * 0.5, chinY - H * 0.1], [cx + hwChin * 0.95, chinY - H * 0.06], [cx + hwChin * 0.55, chinY - H * 0.022]]), S.stroke(S.w(0.3)));
      if (male && G.chin > 0.82 && rr(41) < 0.6) S.path(poly([[cx + 0.1, chinY - H * 0.06], [cx, chinY - H * 0.03]], false), S.stroke(S.w(0.32)));
    }
    // a smile pushes up the cheeks
    if (E.mc < -0.8 && ea >= (male ? 28 : 45)) for (const g of [-1, 1]) S.path(curve([[cx + g * (nw * 1.3 + 0.8), noseY - 0.4], [cx + g * (mw * E.mw + 2), mouthY - 1.8], [cx + g * (mw * E.mw + 2.2), mouthY + 0.4]]), S.stroke(S.w(0.26)));
    if (heavy) S.path(curve([[cx - hwChin * 1.7, chinY + 0.8], [cx, chinY + 2.4], [cx + hwChin * 1.7, chinY + 0.8]]), S.stroke(S.w(0.4)));
  }

  /** The years, in lines. */
  function drawLines() {
    if (!adult || lo) return;
    const t = c01((ea - (male ? 36 : 46)) / 32);
    if (ea >= (male ? 36 : 46)) for (const g of [-1, 1]) {
      const pts: Pt[] = [[cx + g * nw * 1.12, noseY - H * 0.045], [cx + g * (nw * 1.45 + 0.6), noseY + H * 0.015], [cx + g * (mw + 1.1), mouthY + H * 0.015], [cx + g * (mw + 1.4), mouthY + H * 0.05 + t * 1.6]];
      S.path(cut(pts, S.w((0.18 + t * (male ? 0.42 : 0.26)) * (g === 1 ? 1.25 : 0.9)), 0.35), { fill: S.ink });
    }
    if (ea >= (male ? 42 : 56) && !spec.fringe && hat !== 'cloche') {
      const nLines = ea >= 62 ? 3 : ea >= 50 ? 2 : 1;
      for (let i = 0; i < nLines; i++) {
        const y = browY - H * (0.075 + i * 0.045);
        if (y < spec.hl + 1.5 && !spec.bald) continue;
        const w = S.w(lerp(0.28, 0.4, t) * (1 - i * 0.12));
        S.path(curve([[cx - hwTemple * 0.55, y + 0.6], [cx - hwTemple * 0.25, y - 0.25], [cx - 1.2, y - 0.1]]), S.stroke(w));
        S.path(curve([[cx + 1, y - 0.05], [cx + hwTemple * 0.28, y - 0.3], [cx + hwTemple * 0.58, y + 0.55]]), S.stroke(w));
      }
    }
    if (ea >= (male ? 46 : 54)) for (const g of [-1, 1]) for (let i = 0; i < (ea >= 58 ? 3 : 2); i++) {
      const x0 = cx + g * (eyeDX + ew + 0.7), y0 = eyeY - 0.6 + i * 1.0;
      S.path(poly([[x0, y0], [x0 + g * (1.6 + i * 0.3), y0 - 0.7 + i * 0.9]], false), S.stroke(S.w(0.22)));
    }
    if (ea >= (male ? 52 : 60)) for (const g of [-1, 1]) {
      const ex = cx + g * eyeDX;
      S.path(curve([[ex - g * ew * 0.6, eyeY + eh * 1.5], [ex, eyeY + eh * 2.3], [ex + g * ew * 0.85, eyeY + eh * 1.45]]), S.stroke(S.w(0.24)));
    }
    if (ea >= (male ? 58 : 66)) for (const g of [-1, 1]) S.path(curve([[cx + g * (mw + 1.4), mouthY + H * 0.06], [cx + g * (mw + 2.1), chinY - H * 0.07], [cx + g * hwChin * 1.55, chinY - H * 0.025]]), S.stroke(S.w(0.28)));
    if ((ea >= (male ? 54 : 64) || mk('didtime') || E.furrow) && !E.sad) for (const g of [-1, 1]) S.path(poly([[cx + g * 1.1, browY - 1.2], [cx + g * 0.75, browY + 1.4]], false), S.stroke(S.w(0.26)));
  }

  function drawMarks() {
    if (mk('scar') && !lo) {
      const g = rr(50) < 0.5 ? -1 : 1;
      const pts: Pt[] = [[cx + g * hwCheek * 0.32, eyeY + H * 0.07], [cx + g * hwCheek * 0.55, noseY], [cx + g * hwCheek * 0.74, mouthY + H * 0.02]];
      S.path(curve(pts), S.stroke(S.w(1), { stroke: S.paper }));
      S.path(curve(offset(along(pts, 4), () => 0.4)), S.stroke(S.w(0.3)));
      if (hi) along(pts, 2).slice(1, -1).forEach(([x, y]) => S.path(poly([[x - 0.6, y - 0.4], [x + 0.6, y + 0.4]], false), S.stroke(0.2)));
    }
  }

  function beardRegion(vol: number): Pt[] {
    // from the sideburn, down around the jaw, back up to the other sideburn, under the cheeks
    const R: Pt[] = [[cx + hwCheek * 0.97, eyeY + H * 0.06], [cx + hwJaw + vol * 0.5 + sag * 0.5, jawY], [cx + hwChin * 1.6 + vol * 0.7, chinY - H * 0.04 + vol * 0.4], [cx + hwChin * 0.8, chinY + vol]];
    const up: Pt[] = [[cx + mw + 2.4, mouthY - H * 0.01], [cx + hwCheek * 0.62, noseY - H * 0.01]];
    return [...mir(up), ...mir(R).reverse(), [cx, chinY + vol * 1.05], ...R, ...up.slice().reverse()];
  }

  function drawBeard() {
    if (!male || !adult) return;
    if (stubble && !beard) {
      if (lo) return;
      const d = curve([...beardRegion(0), [cx + mw * 0.4, mouthY - upL - 1.2], [cx, noseY + 1.7], [cx - mw * 0.4, mouthY - upL - 1.2]], true);
      S.group({ clipPath: faceClip }, () => S.path(d, { ...S.tone(G.beard > 0.5 ? 3 : 2, 's'), opacity: 0.85 }));
      return;
    }
    if (!beard) return;
    const tone = S.tone(beardLevel, 'v');
    const st1 = S.stroke(S.w(0.35));
    if (beard === 'full' || beard === 'short') {
      const vol = beard === 'full' ? 2.2 + G.beard * 1.6 : 0.6;
      const outer = beardRegion(vol);
      // the mouth stays clear
      const mouthHole = ellipse(cx, mouthY + loL * 0.4, mw * 0.85, loL + 0.9);
      S.path(curve(outer, true) + mouthHole, { ...S.tone(beard === 'short' ? Math.max(1, beardLevel - 1) : beardLevel, 'v'), fillRule: 'evenodd' });
      if (!lo) S.path(curve(bumpy(outer.slice(2, -2), beard === 'full' ? 0.5 : 0.25, 1.6)), st1);
    }
    const mustache = beard !== 'short' && beard !== 'full' || beard === 'full';
    if (mustache) {
      const ext = beard === 'walrus' ? 1.6 : beard === 'handlebar' ? 0.8 : beard === 'pencil' ? 0 : 0.5;
      const droop = beard === 'walrus' ? 2.4 : beard === 'pencil' ? 0 : 0.4;
      const topY = beard === 'pencil' ? mouthY - upL - 0.5 : noseY + 1.6;
      const lowY = beard === 'walrus' ? mouthY + 0.8 : mouthY - 0.15;
      const R: Pt[] = [[cx + nw * 0.25, topY], [cx + nw * 0.95, topY + (beard === 'pencil' ? 0.2 : 0.3)], [cx + mw + ext, mouthY + droop], [cx + mw * 0.5, lowY + 0.1]];
      if (beard === 'pencil') {
        for (const g of [-1, 1]) S.path(cut([[cx + g * 0.8, mouthY - upL - 0.2], [cx + g * mw * 0.5, mouthY - upL - 0.35], [cx + g * (mw - 0.2), mouthY - 0.3]], S.w(0.75), 0.5), { fill: S.ink, fillOpacity: 0.85 });
      } else {
        const d = curve([...mir(R).reverse(), [cx, lowY + 0.2], ...R, [cx, topY + 0.3]], true);
        S.path(d, tone);
        S.path(d, S.stroke(S.w(0.3)));
        if (hi) for (let i = -4; i <= 4; i++) {
          const x = cx + (i / 4) * (mw + ext * 0.6);
          S.path(poly([[x, topY + 0.6], [x + Math.sign(i) * 0.5, lowY - 0.2 + Math.abs(i) * 0.12 * droop]], false), S.stroke(0.2, { stroke: beardLevel >= 3 ? S.paper : S.ink, opacity: 0.6 }));
        }
      }
      if (beard === 'handlebar') for (const g of [-1, 1]) S.path(cut([[cx + g * (mw + 0.6), mouthY + 0.3], [cx + g * (mw + 2.6), mouthY - 0.2], [cx + g * (mw + 3.2), mouthY - 2.2]], S.w(0.9), 0.25), { fill: S.ink });
      if (beard === 'horseshoe') for (const g of [-1, 1]) S.path(cut([[cx + g * (mw + 0.4), mouthY], [cx + g * (mw + 0.9), mouthY + loL + 2], [cx + g * (mw + 1), chinY - H * 0.03]], S.w(1.6), 0.4), tone);
    }
    if (beard === 'goatee') {
      const d = curve([[cx - mw * 0.7, mouthY + loL + 0.6], [cx, mouthY + loL + 0.9], [cx + mw * 0.7, mouthY + loL + 0.6], [cx + hwChin * 1.05, chinY - 1], [cx, chinY + 0.8], [cx - hwChin * 1.05, chinY - 1]], true);
      S.path(d, tone);
      S.path(d, S.stroke(S.w(0.3)));
    }
  }

  function hairOuter(g: number, v: number): Pt[] {
    const X = (dx: number) => cx + g * dx;
    const o: Pt[] = [
      [X(hwTemple * 0.42 + v * 0.1), top - v * 0.92],
      [X(hwTemple * 0.86 + v * 0.34 + spec.wide * 0.5), top + H * 0.06 - v * 0.22],
      [X(hwTemple + v * 0.3 + spec.wide), top + H * 0.22],
    ];
    if (!spec.cover) {
      o.push([X(hwTemple + v * 0.14 + spec.wide * 0.7), top + H * 0.33]);
      o.push([X(hwTemple * 0.99), spec.ends]);
    } else {
      o.push([X(hwCheek + 1.2 + spec.wide * 0.9), eyeY]);
      if (spec.ends > jawY + 2) o.push([X(Math.max(hwJaw + 2.5, neckW + 4) + spec.wide * 0.8), lerp(eyeY, spec.ends, 0.55)]);
      o.push([X(Math.max(hwJaw, neckW + 2) + 2 + spec.wide * 0.7 + spec.endsOut), spec.ends]);
    }
    return o;
  }

  function hairInner(g: number): Pt[] {
    const X = (dx: number) => cx + g * dx;
    const i: Pt[] = [];
    if (!spec.cover) {
      i.push([X(hwTemple * 0.9), spec.ends]);
      i.push([X(hwTemple * 0.9), top + H * 0.3]);
    } else {
      const endX = spec.ends > chinY ? neckW + 0.8 : lerp(hwCheek, hwJaw, c01((spec.ends - eyeY) / Math.max(1, jawY - eyeY))) - 1.2;
      i.push([X(endX + spec.endsOut * 0.4), spec.ends - (spec.endsOut > 2 ? 1.5 : 0)]);
      if (spec.ends > chinY) i.push([X(hwJaw * 0.94), jawY]);
      i.push([X(hwCheek * 0.93), eyeY]);
      i.push([X(hwTemple * 0.88), top + H * 0.27]);
    }
    if (spec.fringe) {
      i.push([X(hwTemple * 0.84), spec.fringe - 0.8]);
      i.push([X(hwTemple * 0.42), spec.fringe + 0.2]);
    } else {
      // swept from the parting: high where it starts, falling away on the far side
      const near = spec.part === g, swept = !!spec.part && !near && spec.tex !== 'curl';
      i.push([X(hwTemple * spec.hlTx), spec.hlT - (near ? H * 0.02 : 0) + (swept ? H * 0.012 : 0)]);
      i.push([X(hwTemple * 0.3), lerp(spec.hlT, spec.hl, 0.78) + (near ? -H * 0.045 : swept ? H * 0.008 : spec.part === null ? -H * 0.012 : -H * 0.02)]);
    }
    return i;
  }

  function hairShape(): HairShape {
    const vR = spec.vol * (spec.part === 1 ? 0.85 : spec.part === -1 ? 1.12 : 1);
    const vL = spec.vol * (spec.part === -1 ? 0.85 : spec.part === 1 ? 1.12 : 1);
    const oR = hairOuter(1, vR), oL = hairOuter(-1, vL);
    const iR = hairInner(1), iL = hairInner(-1);
    const pk = spec.part ?? 0;
    const topC: Pt = [cx - pk * 1.2, top - spec.vol];
    const hlC: Pt = [cx + pk * hwTemple * 0.1, spec.fringe ? spec.fringe + 0.4 : spec.hl + (spec.part === 0 ? 0.7 : litho && spec.part === null && spec.tex !== 'curl' ? 1 : 0)];
    let outer: Pt[] = [...oR.slice().reverse(), topC, ...oL];
    if (spec.scallop > 0) outer = bumpy(outer, spec.scallop, 2.4);
    const loop: Pt[] = [...outer, ...iL, hlC, ...iR.slice().reverse()];
    const d = spec.scallop > 0 ? poly(outer) .slice(0, -1) + curve([outer[outer.length - 1], ...iL, hlC, ...iR.slice().reverse(), outer[0]]).replace(/^M[^C]*/, '') + 'Z' : curve(loop, true);
    return { oL, oR, iL, iR, pk, topC, hlC, outer, d };
  }

  function drawHair() {
    const level = hairLevel - (rec > 0.4 && !spec.bald ? 1 : 0);
    const fill = S.tone(Math.max(1, level), 'v');
    const below = hat && hat !== 'tilt' && hat !== 'pillbox' ? S.clip('hb', poly([[0, brimY + (hat === 'cloche' ? -0.5 : 0.8)], [100, brimY + (hat === 'cloche' ? -0.5 : 0.8)], [100, 120], [0, 120]])) : undefined;
    S.group({ clipPath: below }, () => {
      if (spec.bald) {
        for (const g of [-1, 1]) {
          const X = (dx: number) => cx + g * dx;
          const d = curve([[X(hwTemple * 0.99), spec.ends], [X(hwTemple + 0.7 + spec.vol * 0.2), top + H * 0.3], [X(hwTemple * 0.92 + 0.4), top + H * 0.16], [X(hwTemple * 0.84), top + H * 0.23], [X(hwTemple * 0.88), spec.ends - 0.5]], true);
          S.path(d, fill);
          S.path(d, S.stroke(ow * 0.6));
        }
        // the shine of the scalp
        if (!lo) S.path(curve([[cx - hwTemple * 0.5, top + H * 0.07], [cx - hwTemple * 0.2, top + H * 0.025], [cx + hwTemple * 0.15, top + H * 0.03]]), S.stroke(S.w(0.3), { opacity: 0.5 }));
        return;
      }
      const h = hairShape(), { pk, outer, iL, iR, hlC, d } = h;
      S.path(d, fill);
      // texture
      if (!lo) {
        const clip = S.clip('h', d);
        S.group({ clipPath: clip }, () => hairTexture(h));
      }
      S.path(spec.scallop > 0 ? poly(outer, false) : curve(outer), S.stroke(ow * 0.85));
      if (hairLevel <= 2) S.path(curve([...iL, hlC, ...iR.slice().reverse()]), S.stroke(ow * 0.35, { opacity: 0.7 }));
      if (streak) {
        const g = pk ? -pk : 1, x = cx + g * hwTemple * 0.3;
        S.path(curve([[x - 1.6, spec.hl + 1.5], [x - 0.6 + g * 1.2, lerp(spec.hl, top - spec.vol, 0.55)], [x + g * 3.2, top - spec.vol * 0.9], [x + g * 6, top - spec.vol * 0.7], [x + 2 + g * 2, lerp(spec.hl, top - spec.vol, 0.5)], [x + 1.8, spec.hl + 1.5]], true), { fill: S.paper, clipPath: S.clip('hs', d) });
      }
      if (spec.part !== null && spec.part !== undefined && !lo && spec.tex !== 'curl' && spec.tex !== 'crop') {
        const px = cx + pk * hwTemple * 0.42;
        S.path(curve([[px, spec.hl + 0.3], [px + pk * 0.5, lerp(spec.hl, top - spec.vol, 0.55)], [px + pk * 0.9, top - spec.vol * 0.85]]), S.stroke(S.w(0.5), { stroke: S.paper }));
      }
      if (spec.braids) for (const g of [-1, 1]) for (let i = 0; i < 6; i++) {
        const y = eyeY + H * 0.05 + i * 3.2, x = cx + g * (hwJaw + 1.6 + i * 0.35);
        S.path(ellipse(x, y, 1.6, 1.9), { ...fill, stroke: S.ink, strokeWidth: f1(ow * 0.6) });
      }
    });
  }

  /** Either side of the parting: the outline and the hairline, point for point, so that what lies between them runs the way the hair does. */
  function hairSides({ oL, oR, iL, iR, topC, hlC }: HairShape): [Pt[], Pt[]][] {
    const pk = spec.part ?? 0;
    const partX = cx + pk * hwTemple * 0.42;
    const sides: [Pt[], Pt[]][] = [];
    if (spec.part === null) {
      for (const g of [-1, 1]) sides.push([(g === 1 ? oR : oL).slice(2), (g === 1 ? iR : iL).slice().reverse().slice(-3).reverse()]);
    } else {
      const startTop: Pt = [partX + pk * 0.6, top - spec.vol * 0.9];
      const startHl: Pt = [partX, spec.hl + 0.5];
      for (const g of [-1, 1]) {
        const outer = g === 1 ? oR : oL, inner = (g === 1 ? iR : iL).slice().reverse(); // inner: from the hairline outward
        const far = g === -pk || pk === 0;
        const o = far ? [startTop, topC, ...outer] : [startTop, ...outer];
        const i = far ? [startHl, hlC, ...inner] : [startHl, ...inner];
        sides.push([o, i]);
      }
    }
    return sides.map(([o, i]) => { const A = along(o, 6), B = along(i, 6), m = Math.min(A.length, B.length); return [resample(A, m), resample(B, m)]; });
  }

  function hairTexture(h: HairShape) {
    const { oL, oR, topC } = h;
    const light = hairLevel >= 3; // dark hair is cut with light lines, fair hair with dark ones
    const col = light ? S.paper : S.ink;
    const w = hi ? 0.28 : S.px(0.7);
    if (spec.tex === 'crop') { S.path(curve([...oR.slice().reverse(), topC, ...oL], false), S.stroke(hi ? 0.5 : S.px(1), { opacity: 0.3 })); return; }
    if (spec.tex === 'curl') {
      const n = hi ? 70 : 26;
      const x0 = cx - hwTemple - spec.wide - spec.vol, x1 = cx + hwTemple + spec.wide + spec.vol;
      const y0 = top - spec.vol, y1 = spec.cover ? spec.ends : top + H * 0.35;
      for (let i = 0; i < n; i++) {
        const x = lerp(x0, x1, hash(seed + i * 13)), y = lerp(y0, y1, hash(seed + i * 29 + 5)), r = 0.7 + hash(seed + i * 7) * 0.9;
        const a = hash(seed + i * 3) * Math.PI * 2;
        S.path(`M${f1(x + Math.cos(a) * r)} ${f1(y + Math.sin(a) * r)}A${f1(r)} ${f1(r)} 0 1 1 ${f1(x + Math.cos(a + 4) * r)} ${f1(y + Math.sin(a + 4) * r)}`, S.stroke(w, { stroke: col, opacity: 0.8 }));
      }
      return;
    }
    // strands that run from the parting or the crown down each side, between the outline and the hairline
    if (spec.part === null) {
      // combed back: lines from the hairline up over the crown
      const n = hi ? 11 : 5;
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) / n;
        const x = lerp(cx - hwTemple * 0.9, cx + hwTemple * 0.9, t);
        S.path(curve([[x, spec.hl + 1.2 + Math.abs(t - 0.5) * 3], [lerp(x, cx, 0.3), lerp(spec.hl, top - spec.vol, 0.6)], [lerp(x, cx, 0.55), top - spec.vol + 0.3]]), S.stroke(w, { stroke: col, opacity: 0.85 }));
      }
    }
    const n = hi ? 9 : 4;
    for (const [a, b] of hairSides(h)) {
      for (let k = 0; k < n; k++) {
        const t = (k + 0.5) / n;
        let pts = a.map((p, j) => [lerp(p[0], b[j][0], t), lerp(p[1], b[j][1], t)] as Pt);
        if (spec.tex === 'wave') pts = offset(pts, (u) => Math.sin(u * Math.PI * 5 + k * 0.4) * 0.8);
        S.path(poly(pts, false), S.stroke(w * (light ? 1 : lerp(1.1, 0.7, t)), { stroke: col, opacity: light ? 0.75 : 0.9 }));
      }
    }
  }

  function drawHat() {
    if (!hat) {
      if (mk('mourning') && !male && adult) {
        // a black veil over the hair, falling to the shoulders
        const R: Pt[] = [[cx + hwTemple * 0.5, top - spec.vol - 1.8], [cx + hwTemple + spec.vol * 0.4 + spec.wide + 2.5, top + H * 0.15], [cx + hwCheek + 3.5, eyeY + H * 0.1], [cx + hwJaw + 4, chinY], [cx + neckW + 7, nb + 6], [cx + sh * 0.7, nb + 14]];
        const Ri: Pt[] = [[cx + neckW * 1.15, nb + 4], [cx + hwJaw * 0.98, jawY - 1], [cx + hwCheek * 0.97, eyeY], [cx + hwTemple * 0.9, top + H * 0.22], [cx + hwTemple * 0.4, spec.hl - 0.5]];
        const loop = curve([...mir(R).reverse(), [cx, top - spec.vol - 2.6], ...R, ...Ri, [cx, spec.hl - 1], ...mir(Ri).reverse()], true);
        S.path(loop, { ...S.cloth('gown', 4), opacity: 0.92 });
        S.path(loop, S.stroke(ow * 0.7));
      }
      return;
    }
    const tilt = (rr(22) - 0.5) * 6;
    const tr = `rotate(${f1(tilt)} ${cx} ${f1(brimY)})`;
    const hatLevel = rr(23) < 0.6 ? 3 : 2;
    const bw = hwTemple + 1.2;
    /** In colour a crown is round: the near side catches the lamp. */
    const round = (d: string, y0: number, y1: number) => { if (litho && !lo) S.group({ clipPath: S.clip('ht', d) }, () => { litho.shade(curve([[cx + bw * 0.36, y0 - 3], [cx + bw * 0.5, lerp(y0, y1, 0.5)], [cx + bw * 0.44, y1 + 2]]) + `H${f1(cx + bw + 14)}V${f1(y0 - 3)}Z`, 0.32); litho.shine(curve([[cx - bw * 0.86, y1 - 1], [cx - bw * 0.82, lerp(y0, y1, 0.45)], [cx - bw * 0.58, y0 + 1.2], [cx - bw * 0.42, y0 + 2], [cx - bw * 0.62, lerp(y0, y1, 0.5)], [cx - bw * 0.64, y1 - 1]], true), 0.2); }); };
    S.group({ transform: tr }, () => {
      if (hat === 'fedora' || hat === 'homburg') {
        const y = brimY;
        const crownTop = top - (hat === 'homburg' ? 8.5 : 7.2);
        const crown: Pt[] = [[cx - bw, y], [cx - bw * 0.99, y - 5.5], [cx - bw * 0.72, crownTop], [cx - 1.6, crownTop + (hat === 'homburg' ? 1.6 : 1.2)], [cx + 1.6, crownTop + (hat === 'homburg' ? 1.6 : 1.2)], [cx + bw * 0.72, crownTop], [cx + bw * 0.99, y - 5.5], [cx + bw, y]];
        S.path(curve(crown) + 'Z', S.cloth('hat', hatLevel));
        round(curve(crown) + 'Z', crownTop, y);
        S.path(curve(crown), S.stroke(ow));
        if (!lo) {
          S.path(curve([[cx - 2.4, crownTop + 0.8], [cx - 1.3, lerp(crownTop, y, 0.5)], [cx - 1.6, y - 3]]), S.stroke(S.w(0.3)));
          S.path(curve([[cx + 2.4, crownTop + 0.8], [cx + 1.3, lerp(crownTop, y, 0.5)], [cx + 1.6, y - 3]]), S.stroke(S.w(0.3)));
          if (!litho) S.path(poly([[cx + bw * 0.35, crownTop + 1], [cx + bw * 0.98, crownTop + 1], [cx + bw * 0.98, y], [cx + bw * 0.4, y]]), S.tone(1, 'a'));
        }
        // the band
        S.path(poly([[cx - bw, y + 0.2], [cx - bw * 0.995, y - 2.4], [cx + bw * 0.995, y - 2.4], [cx + bw, y + 0.2]]), S.cloth('band', 4));
        if (mk('pocket') && dress === 'press') S.path(poly([[cx + bw * 0.3, y - 2.2], [cx + bw * 0.62, y - 2.6], [cx + bw * 0.65, y - 5.4], [cx + bw * 0.34, y - 5]]), { ...S.pale('card'), stroke: S.ink, strokeWidth: f1(S.w(0.25)) });
        // the brim, snapped down in front (or curled, on a homburg)
        const bx = bw + (hat === 'homburg' ? 7 : 8.5);
        const curl = hat === 'homburg' ? -2.2 : 0.6;
        const brim: Pt[] = [[cx - bx, y + curl], [cx - bw * 0.7, y - 1.6], [cx, y - 1.9], [cx + bw * 0.7, y - 1.6], [cx + bx, y + curl], [cx + bw * 0.75, y + 2.6], [cx, y + (hat === 'homburg' ? 2.6 : 4)], [cx - bw * 0.75, y + 2.6]];
        S.path(curve(brim, true), S.cloth('hatTop', hatLevel + 1));
        S.path(curve(brim, true), S.stroke(ow));
        if (hat === 'homburg' && !lo) S.path(curve(brim.slice(4).concat([brim[0]])), S.stroke(S.w(0.7)));
      } else if (hat === 'cap') {
        const y = brimY;
        const crown: Pt[] = [[cx - hwTemple - 2.4, y + 0.5], [cx - hwTemple - 3.4, y - 3.4], [cx - hwTemple * 0.45, top - 3.2], [cx + hwTemple * 0.6, top - 3.6], [cx + hwTemple + 3.6, y - 3], [cx + hwTemple + 2.4, y + 0.5]];
        S.path(curve(crown, true), S.cloth('hat', 3, 'x', 'check'));
        round(curve(crown, true), top - 3.4, y);
        S.path(curve(crown, true), S.stroke(ow));
        S.path(curve([[cx - hwTemple * 0.8, y - 0.2], [cx, y + 4.2], [cx + hwTemple * 0.8, y - 0.2]], true), S.cloth('hatTop', 4));
        S.path(curve([[cx - hwTemple * 0.8, y - 0.2], [cx, y + 4.2], [cx + hwTemple * 0.8, y - 0.2]], true), S.stroke(ow * 0.9));
        if (!lo) S.path(curve([[cx - hwTemple * 0.5, y - 1.2], [cx + 0.5, top - 1.4], [cx + hwTemple * 0.9, y - 2]]), S.stroke(S.w(0.3)));
      } else if (hat === 'police') {
        const y = brimY;
        const w0 = hwTemple + 1;
        S.path(poly([[cx - w0, y - 3.6], [cx - w0 - 3.8, top - 4.6], [cx + w0 + 3.8, top - 4.6], [cx + w0, y - 3.6]]), S.cloth('hat', 3));
        round(poly([[cx - w0, y - 3.6], [cx - w0 - 3.8, top - 4.6], [cx + w0 + 3.8, top - 4.6], [cx + w0, y - 3.6]]), top - 4.6, y - 3.6);
        S.path(poly([[cx - w0, y - 3.6], [cx - w0 - 3.8, top - 4.6], [cx + w0 + 3.8, top - 4.6], [cx + w0, y - 3.6]]), S.stroke(ow));
        S.path(poly([[cx - w0, y + 0.3], [cx - w0, y - 3.6], [cx + w0, y - 3.6], [cx + w0, y + 0.3]]), S.cloth('band', 4));
        S.path(poly([[cx - w0, y + 0.3], [cx - w0, y - 3.6], [cx + w0, y - 3.6], [cx + w0, y + 0.3]]), S.stroke(ow));
        const visor = curve([[cx - w0 * 0.85, y], [cx, y + 4.4], [cx + w0 * 0.85, y]], true);
        S.path(visor, { fill: S.ink });
        if (!lo) S.path(curve([[cx - w0 * 0.5, y + 1.4], [cx, y + 2.9], [cx + w0 * 0.3, y + 1.8]]), S.stroke(S.w(0.35), { stroke: S.paper, opacity: 0.8 }));
        const by = y - 7.4;
        S.path(poly([[cx - 1.8, by - 1.6], [cx + 1.8, by - 1.6], [cx + 1.6, by + 1], [cx, by + 2.2], [cx - 1.6, by + 1]]), { ...S.pale('badge'), stroke: S.ink, strokeWidth: f1(S.w(0.3)) });
      } else if (hat === 'cloche') {
        const y = brimY;
        const R: Pt[] = [[cx + hwTemple * 0.6, top - 3.4], [cx + hwTemple + 2.8, top + H * 0.12], [cx + hwTemple + 3, y - 0.5]];
        const d = curve([...mir(R).reverse(), ...R, [cx + hwTemple * 0.5, y + 0.6], [cx, y + 1.2], [cx - hwTemple * 0.5, y + 0.6]], true);
        S.path(d, S.cloth('hat', hatLevel));
        round(d, top - 3.4, y);
        S.path(d, S.stroke(ow));
        const by = top + H * 0.24;
        S.path(curve([[cx - hwTemple - 2.9, by + 0.4], [cx, by - 0.6], [cx + hwTemple + 2.9, by + 0.4], [cx + hwTemple + 2.9, by - 1.8], [cx, by - 2.9], [cx - hwTemple - 2.9, by - 1.8]], true), S.cloth('band', 4));
        if (!lo) S.path(ellipse(cx + hwTemple * 0.85, by - 0.9, 1.8, 1.4), { ...S.pale('metal'), stroke: S.ink, strokeWidth: f1(S.w(0.3)) });
      } else if (hat === 'tilt') {
        const g = rr(24) < 0.5 ? -1 : 1;
        const hx = cx + g * hwTemple * 0.45, hy = top - spec.vol * 0.6;
        S.group({ transform: `rotate(${g * 14} ${f1(hx)} ${f1(hy)})` }, () => {
          S.path(ellipse(hx, hy, 7.5, 2.2), S.cloth('hatTop', 4));
          S.path(ellipse(hx, hy, 7.5, 2.2), S.stroke(ow * 0.8));
          S.path(curve([[hx - 4, hy - 0.5], [hx - 3.5, hy - 4.2], [hx + 3.5, hy - 4.2], [hx + 4, hy - 0.5]]) + 'Z', S.cloth('hat', 3));
          S.path(curve([[hx - 4, hy - 0.5], [hx - 3.5, hy - 4.2], [hx + 3.5, hy - 4.2], [hx + 4, hy - 0.5]]), S.stroke(ow * 0.8));
          if (!lo) S.path(curve([[hx + 3, hy - 3.5], [hx + 6, hy - 8], [hx + 9, hy - 9.5]]), S.stroke(S.w(0.45)));
        });
      } else if (hat === 'pillbox') {
        const hy = top - spec.vol * 0.5;
        const d = poly([[cx - 7, hy + 1.2], [cx - 7.4, hy - 5], [cx + 7.4, hy - 5], [cx + 7, hy + 1.2]]);
        S.path(d, S.cloth('hat', 2));
        S.path(d, S.stroke(ow * 0.8));
        S.path(ellipse(cx, hy - 5, 7.4, 1.3), { ...S.pale('hatTop'), stroke: S.ink, strokeWidth: f1(ow * 0.7) });
      }
    });
  }

  function drawGlasses() {
    if (!mk('glasses')) return;
    const gs = st;
    const kind = gs < 1935 ? 'round' : gs < 1950 ? 'shell' : gs < 1966 ? (male ? 'browline' : 'cateye') : gs < 1986 ? 'large' : gs < 2000 ? 'oval' : 'rect';
    const rx = ew * (kind === 'round' ? 1.22 : kind === 'large' ? 1.5 : kind === 'rect' ? 1.3 : 1.35);
    const ry = ew * (kind === 'round' ? 1.22 : kind === 'large' ? 1.32 : kind === 'rect' ? 0.78 : kind === 'oval' ? 0.95 : 1.05);
    const fw = kind === 'round' ? 0.32 : kind === 'shell' || kind === 'browline' || kind === 'cateye' ? 0.75 : kind === 'large' ? 0.55 : 0.4;
    const sw = (lo ? S.px(1) : Math.max(fw, S.px(0.85))) * (litho && !lo ? 1.2 : 1);
    const rim = S.line(kind === 'shell' || (kind === 'browline' && rr(99) < 0.6) ? 'frames' : kind === 'cateye' ? 'cateye' : kind === 'large' ? (rr(99) < 0.5 ? 'frames' : 'wire') : kind === 'round' ? 'wire' : 'frame'), tinted = !!litho && kind === 'large' && rr(94) < 0.45;
    for (const g of [-1, 1] as const) {
      const ex = cx + g * eyeDX, ey = eyeY + 0.3;
      let d: string;
      if (kind === 'rect') d = `M${f1(ex - rx)} ${f1(ey - ry)}h${f1(rx * 2)}v${f1(ry * 2)}h${f1(-rx * 2)}Z`;
      else if (kind === 'cateye') d = curve([[ex - g * rx, ey - ry * 0.4], [ex, ey - ry * 0.95], [ex + g * rx * 1.15, ey - ry * 1.15], [ex + g * rx * 0.9, ey + ry * 0.5], [ex, ey + ry * 0.9], [ex - g * rx * 0.95, ey + ry * 0.4]], true);
      else d = ellipse(ex, ey, rx, ry);
      if (!lo) S.path(d, { fill: S.line(tinted ? 'shade' : 'lens', S.paper), fillOpacity: tinted ? 0.36 : litho ? 0.09 : 0.12 });
      S.path(d, S.stroke(sw, { fill: 'none', stroke: rim }));
      if (kind === 'browline' && !lo) S.path(curve([[ex - rx * 1.02, ey - ry * 0.25], [ex, ey - ry * 1.1], [ex + rx * 1.02, ey - ry * 0.25]]), S.stroke(1.3, { stroke: rim }));
      // the temple arms, back to the ears
      S.path(poly([[ex + g * rx, ey - ry * 0.35], [cx + g * (hwCheek + 0.4), eyeY - 0.6]], false), S.stroke(sw * 0.8, { stroke: rim }));
      if (hi) S.path(poly([[ex - rx * 0.4, ey - ry * 0.1], [ex - rx * 0.05, ey - ry * 0.5]], false), S.stroke(0.35, { stroke: S.paper, opacity: 0.9 }));
    }
    // the bridge
    S.path(curve([[cx - eyeDX + rx * 0.98, eyeY - ry * 0.2], [cx, eyeY - ry * 0.55], [cx + eyeDX - rx * 0.98, eyeY - ry * 0.2]]), S.stroke(sw, { stroke: rim }));
  }

  // ------------------------------------------------------------ clothes

  function drawClothes() {
    const bodyR: Pt[] = [[cx + neckW * 1.1, nb - 4], [cx + sh * 0.55, nb + (padded ? 1.5 : 2.5)], [cx + sh * (padded ? 0.94 : 0.88), nb + (padded ? 5 : 7)], [cx + sh, nb + 15], [cx + sh + 1, 124]];
    const bodyD = curve([...mir(bodyR).reverse(), ...bodyR], true);
    const body = (fill: SVGProps<SVGPathElement>) => { if (litho && live && hi) litho.halo(curve([...mir(bodyR.slice(1)).reverse()]) + curve(bodyR.slice(1)), ow); S.path(bodyD, fill); S.path(curve([...mir(bodyR).reverse(), ...bodyR]), S.stroke(ow)); };
    const folds = (c: Litho, d = bodyD) => c.group({ clipPath: c.clip('bd', d) }, () => {
      c.shade(curve([[cx + sh * 0.3, nb - 8], [cx + sh * 0.5, nb + 3], [cx + sh * 0.6, nb + 10], [cx + sh * 0.52, nb + 18], [cx + sh * 0.56, 124]]) + `H${f1(cx + sh + 6)}V${f1(nb - 8)}Z`, 0.3);
      if (lo) return;
      c.shine(poly([...offset(along(mir(bodyR.slice(0, 4)), 4), () => -0.4), ...offset(along(mir(bodyR.slice(0, 4)), 4), (t) => -0.4 - 2.6 * Math.sin(Math.PI * Math.min(1, t + 0.06))).reverse()]), 0.2);
      c.path(poly([...offset(along(bodyR.slice(0, 4), 4), () => 0.3), ...offset(along(bodyR.slice(0, 4), 4), (t) => 0.3 + 1.3 * Math.sin(Math.PI * Math.min(1, t + 0.06))).reverse()]), { fill: '#a9c0d8', fillOpacity: 0.34 });
      c.shade(cut([[cx - sh * 0.76, nb + 9], [cx - sh * 0.66, nb + 15], [cx - sh * 0.7, 120]], 1.7, 0.4), 0.42);
      c.shade(cut([[cx + sh * 0.78, nb + 9], [cx + sh * 0.67, nb + 15], [cx + sh * 0.71, 120]], 1.9, 0.4), 0.5);
    });
    const shade = (level = 2) => litho ? folds(litho) : S.group({ clipPath: S.clip('bd', bodyD) }, () => S.path(poly([[cx + sh * 0.5, nb - 6], [cx + sh + 4, nb - 6], [cx + sh + 4, 124], [cx + sh * 0.62, 124]]), S.tone(level, 'a')));
    const r = rr(70), r2 = rr(71);
    const vy = (depth: number) => Math.min(123, nb + depth);

    /** His throat in an open shirt, with the shadow down one side of it. */
    const throat = (c: Litho, w: number, deep: number) => { const d = poly([[cx - neckW * 0.96, nb - 5.2], [cx + neckW * 0.96, nb - 5.2], [cx + w * 0.45, nb + deep - 2], [cx, nb + deep], [cx - w * 0.45, nb + deep - 2]]); c.path(d, c.bare()); c.path(poly([[cx + neckW * 0.3, nb - 5.2], [cx + neckW * 0.96, nb - 5.2], [cx + w * 0.45, nb + deep - 2], [cx, nb + deep]]), { fill: c.blood.skin2 }); };
    // a jacket over a shirt and tie
    const jacket = (o: { level: number; pat?: string; lapel: number; peak?: boolean; depth: number; collar: number; tie: 'tie' | 'bow' | 'loose' | 'none' | 'open' | 'his own'; tieW?: number; tiePat?: string; vest?: boolean; pocket?: boolean; shirt?: 'white' | 'dark' | 'turtle' | 'tee'; sport?: boolean }) => {
      if (['tie', 'bow', 'loose'].includes(o.tie) && worn.some((x) => x.tie)) o = { ...o, tie: 'his own' };
      body(S.cloth('coat', o.level, 'x', o.pat));
      shade(1);
      const vb = vy(o.depth);
      const tw = neckW * 1.05;
      const V: Pt[] = [[cx - tw - 0.6, nb - 4.8], [cx + tw + 0.6, nb - 4.8], [cx + tw + 1.6, nb + 3], [cx, vb], [cx - tw - 1.6, nb + 3]];
      const shirtFill = o.shirt === 'dark' || o.shirt === 'turtle' ? S.cloth('shirt2', 4) : S.pale('shirt');
      S.path(poly(V), shirtFill);
      if (o.vest) {
        const vestV: Pt[] = [[cx - tw * 0.72, nb - 1], [cx, nb + 11], [cx + tw * 0.72, nb - 1]];
        S.path(poly([[cx - tw - 1.6, nb + 3], ...vestV, [cx + tw + 1.6, nb + 3], [cx, vb]]), S.cloth('vest', Math.min(4, o.level + 1), 'b'));
        if (!lo) for (let i = 0; i < 3; i++) S.dot(cx, nb + 13 + i * 3.2, 0.45, { fill: S.pale('metal').fill, stroke: S.ink, strokeWidth: 0.2 });
      }
      if (o.shirt === 'turtle') {
        S.path(poly([[cx - neckW * 1.1, nb - 9], [cx + neckW * 1.1, nb - 9], [cx + neckW * 1.2, nb + 1], [cx - neckW * 1.2, nb + 1]]), S.cloth('shirt2', 4));
        if (!lo) for (let i = 0; i < 3; i++) S.path(poly([[cx - neckW * 1.1, nb - 8 + i * 2.6], [cx + neckW * 1.1, nb - 8 + i * 2.6]], false), S.stroke(S.w(0.3), { stroke: S.paper, opacity: 0.6 }));
      }
      if (o.shirt === 'tee') S.path(curve([[cx - tw - 0.4, nb - 4.4], [cx, nb + 1.5], [cx + tw + 0.4, nb - 4.4]]), S.stroke(S.w(0.6)));
      // the tie
      if (o.tie === 'tie' || o.tie === 'loose') {
        const tw2 = o.tieW ?? 3.4;
        const loose = o.tie === 'loose' ? 1.6 : 0;
        const tieClip = S.clip('t', poly(o.vest ? [[cx - tw * 0.72, nb - 5], [cx + tw * 0.72, nb - 5], [cx + tw * 0.72, nb - 1], [cx, nb + 11], [cx - tw * 0.72, nb - 1]] : V));
        S.group({ clipPath: tieClip }, () => {
          const knot: Pt[] = [[cx - 1.8, nb - 1.6 + loose], [cx + 1.8, nb - 1.6 + loose], [cx + 1.3, nb + 2.4 + loose], [cx - 1.3, nb + 2.4 + loose]];
          const blade: Pt[] = [[cx - 1.3, nb + 2.4 + loose], [cx + 1.3, nb + 2.4 + loose], [cx + tw2, nb + 30], [cx - tw2, nb + 30]];
          const tf = S.cloth('tie', o.tiePat ? 3 : 4, 'x', o.tiePat);
          S.path(poly(blade), tf); S.path(poly(blade), S.stroke(S.w(0.3)));
          S.path(poly(knot), tf); S.path(poly(knot), S.stroke(S.w(0.3)));
        });
      }
      // the shirt collar
      if (o.tie !== 'none' && o.shirt !== 'turtle' && o.shirt !== 'tee') {
        const cl = o.collar;
        const spread = o.tie === 'open' ? 3.2 : 0;
        for (const g of [-1, 1]) {
          const leaf: Pt[] = [[cx + g * (tw + 0.3), nb - 5.4], [cx + g * (1.7 + spread * 0.4), nb + 1 + (o.tie === 'loose' ? 1.4 : 0)], [cx + g * (3.8 + cl * 0.45 + spread), nb + 3.8 + cl], [cx + g * (tw + 1.6 + spread * 0.6), nb + 1.2]];
          S.path(poly(leaf), o.shirt === 'dark' ? S.cloth('shirt2', 4) : S.pale('collar'));
          S.path(poly(leaf), S.stroke(S.w(0.35)));
        }
        if (o.tie === 'open') S.path(poly([[cx - 1.4, nb + 0.6], [cx + 1.4, nb + 0.6], [cx, nb + 7]]), S.bare()); // the throat
        if (litho && o.tie === 'open') throat(litho, 3.6, 8);
        if (o.tie === 'bow') {
          const bow = poly([[cx - 4, nb - 2.2], [cx - 0.8, nb - 0.6], [cx - 4, nb + 1.6]]) + poly([[cx + 4, nb - 2.2], [cx + 0.8, nb - 0.6], [cx + 4, nb + 1.6]]);
          S.path(bow, S.cloth('tie', 4));
          S.path(bow, S.stroke(S.w(0.3)));
          S.path(ellipse(cx, nb - 0.3, 0.9, 1.2), { fill: S.ink });
        }
      }
      // the far half of the shirt, and what his jaw throws on his collar
      if (litho && !lo) S.group({ clipPath: S.clip('sv', poly(V)) }, () => { litho.shade(poly([[cx + 1.9, nb - 6], [cx + tw + 4, nb - 6], [cx + tw + 4, nb + 30], [cx + 1, nb + 30]]), 0.17); litho.shade(curve([[cx - tw - 2, nb - 6], [cx - tw * 0.4, nb - 3.6], [cx + tw * 0.4, nb - 1.6], [cx + tw + 2, nb - 0.5], [cx + tw + 2, nb - 7]], true), 0.2); });
      // the lapels
      for (const g of [-1, 1] as const) {
        const X = (dx: number) => cx + g * dx;
        const gorgeY = nb + 6 + (st >= 1968 && st < 1980 ? 2 : 0);
        const notch: Pt = [X(tw + 1.6 + o.lapel), gorgeY + (o.peak ? -2.6 : 0)];
        const lap: Pt[] = [[X(tw + 1.6), nb + 3], notch, [X(o.lapel * 0.45 + 1.4), vb - 2.5], [X(0.2), vb]];
        if (litho && !lo) litho.shade(poly(lap.map(([x, y]) => [x + 1, y + 0.9] as Pt)), 0.3);
        S.path(poly(lap), S.cloth(g < 0 ? 'lapelL' : 'lapelR', o.level, 'b', o.pat));
        const seam = S.stroke(S.w(0.38), S.seam(o.level));
        S.path(poly(lap), seam);
        // the collar of the jacket above the notch
        const col: Pt[] = [[X(tw + 0.4), nb - 5], [X(tw + 1.6 + o.lapel * (o.peak ? 0.55 : 0.75)), gorgeY - (o.peak ? 2.2 : 1.4)], [X(tw + 1.6), nb + 3]];
        S.path(poly(col), S.cloth(g < 0 ? 'lapelL' : 'lapelR', o.level, 'b'));
        S.path(poly(col), seam);
      }
      if (!lo) S.dot(cx + 0.8, vb + 2.4, 0.75, { fill: S.ink });
      if (o.pocket) {
        const x = cx + sh * 0.48, y = nb + 19;
        S.path(poly([[x - 2.4, y], [x - 1.4, y - 2], [x - 0.4, y - 0.7], [x + 0.6, y - 2.3], [x + 1.7, y]]), { ...S.pale('square'), stroke: S.ink, strokeWidth: f1(S.w(0.3)) });
        S.path(poly([[x - 3, y + 0.1], [x + 2.6, y - 0.2]], false), S.stroke(S.w(0.4)));
      }
      if (o.sport && dress === 'boss' && st < 1960 && rr(72) < 0.25 && !lo) S.dot(cx - tw - 3.5, nb + 9, 1.1, { fill: S.pale('metal').fill, stroke: S.ink, strokeWidth: 0.3 });
    };

    const lapelW = [4.5, 5.5, 8, 5.5, 9.5, 7, 5.5][era];
    const tieW = [2.8, 3.2, 4.6, 3, 5.6, 3.6, 4][era];
    const depth = [20, 22, 27, 25, 29, 28, 26][era];
    const collar = [2.2, 3.2, 4.2, 3, 7, 4, 3.6][era];
    const tiePat = era === 2 || era === 4 ? (r < 0.5 ? 'stripe' : 'dots') : era === 1 && r < 0.3 ? 'stripe' : undefined;
    const pocket = mk('pocket');

    if (child) {
      if (male) {
        body(st < 1960 && r >= 0.5 ? S.pale('blouse') : S.cloth('dress', st < 1960 ? 2 : r < 0.5 ? 1 : 2, st < 1960 ? 'x' : 'b'));
        shade(1);
        for (const g of [-1, 1]) S.path(poly([[cx + g * (neckW + 0.2), nb - 4.5], [cx + g * 1.2, nb + 1.6], [cx + g * 5.5, nb + 3.4], [cx + g * (neckW + 1.6), nb]]), { ...S.pale('collar'), stroke: S.ink, strokeWidth: f1(S.w(0.3)) });
        if (st < 1950 && r2 < 0.6) for (const g of [-1, 1]) S.path(poly([[cx + g * sh * 0.42, nb + 1], [cx + g * sh * 0.48, 124]], false), S.stroke(S.w(1.4), { stroke: S.line('braces') }));
      } else {
        body(st < 1965 ? S.cloth('dress', 2, 'x', r < 0.5 ? 'dots' : 'check') : S.cloth('dress', r < 0.5 ? 1 : 2, 'b'));
        shade(1);
        for (const g of [-1, 1]) S.path(curve([[cx + g * (neckW + 0.2), nb - 4], [cx + g * 0.6, nb + 0.5], [cx + g * 4.5, nb + 4.4], [cx + g * (neckW + 2.6), nb + 1.5]], true), { ...S.pale('collar'), stroke: S.ink, strokeWidth: f1(S.w(0.3)) });
      }
      return;
    }

    if (!male) { drawWomen(); return; }

    switch (dress) {
      case 'boss':
        jacket({ level: 4, pat: (era === 2 || era === 5) && r < 0.5 ? 'pin' : undefined, lapel: lapelW + 1, peak: era === 2 || era === 5 || r < 0.3, depth, collar, tie: era >= 6 && r2 < 0.3 ? 'open' : 'tie', tieW, tiePat: era === 4 ? undefined : tiePat, vest: era <= 1 && r2 < 0.7, pocket, sport: true });
        break;
      case 'suit':
        jacket({ level: r < 0.5 ? 3 : 2, pat: era === 2 && r2 < 0.3 ? 'pin' : undefined, lapel: lapelW, peak: era === 2 && r2 < 0.5, depth, collar, tie: 'tie', tieW, tiePat, vest: era <= 1 && r2 < 0.5, pocket });
        break;
      case 'agent':
        jacket({ level: 4, lapel: Math.min(lapelW, 5), depth: depth - 2, collar: Math.min(collar, 3.4), tie: 'tie', tieW: Math.min(tieW, 3), pocket: pocket && r < 0.4 });
        break;
      case 'detective':
        if (era >= 2 && era <= 3 && r < 0.4) {
          // a trench coat over the suit
          jacket({ level: 1, lapel: lapelW + 3, peak: true, depth: depth + 2, collar, tie: 'loose', tieW, tiePat });
        } else jacket({ level: 2, pat: r2 < 0.4 ? 'check' : undefined, lapel: lapelW, depth, collar, tie: 'loose', tieW, tiePat });
        break;
      case 'press':
        jacket({ level: 2, pat: r < 0.6 ? 'check' : undefined, lapel: lapelW, depth, collar, tie: era >= 5 && r2 < 0.5 ? 'open' : 'loose', tieW, tiePat });
        break;
      case 'clerk':
        if (r < 0.55) {
          // in his shirtsleeves and waistcoat
          body(S.pale('shirt'));
          shade(1);
          const tw = neckW * 1.05;
          S.path(poly([[cx - sh * 0.62, nb + 2], [cx - tw - 1, nb - 2], [cx, nb + 12], [cx + tw + 1, nb - 2], [cx + sh * 0.62, nb + 2], [cx + sh * 0.7, 124], [cx - sh * 0.7, 124]]), S.cloth('vest', 3, 'b'));
          S.path(poly([[cx - sh * 0.62, nb + 2], [cx - tw - 1, nb - 2], [cx, nb + 12], [cx + tw + 1, nb - 2], [cx + sh * 0.62, nb + 2], [cx + sh * 0.7, 124], [cx - sh * 0.7, 124]]), S.stroke(S.w(0.4)));
          if (!lo) for (let i = 0; i < 3; i++) S.dot(cx, nb + 14 + i * 3.4, 0.5, { fill: S.pale('metal').fill, stroke: S.ink, strokeWidth: 0.22 });
          const bow = r2 < 0.3 && era <= 3;
          const leafs = () => { for (const g of [-1, 1]) S.path(poly([[cx + g * (tw + 0.3), nb - 5.4], [cx + g * 1.7, nb + 1], [cx + g * (3.8 + collar * 0.45), nb + 3.8 + collar], [cx + g * (tw + 1.6), nb + 1.2]]), { ...S.pale('collar'), stroke: S.ink, strokeWidth: f1(S.w(0.35)) }); };
          if (!bow) {
            const blade = poly([[cx - 1.3, nb + 2.4], [cx + 1.3, nb + 2.4], [cx + tieW * 0.8, nb + 11], [cx - tieW * 0.8, nb + 11]]);
            S.path(blade, S.cloth('tie', 4));
            S.path(poly([[cx - 1.8, nb - 1.6], [cx + 1.8, nb - 1.6], [cx + 1.3, nb + 2.4], [cx - 1.3, nb + 2.4]]), S.cloth('tie', 4));
            leafs();
          } else {
            leafs();
            const bw2 = poly([[cx - 4, nb - 2.2], [cx - 0.8, nb - 0.6], [cx - 4, nb + 1.6]]) + poly([[cx + 4, nb - 2.2], [cx + 0.8, nb - 0.6], [cx + 4, nb + 1.6]]);
            S.path(bw2, S.cloth('tie', 4));
          }
          // sleeve garters
          if (!lo) for (const g of [-1, 1]) S.path(poly([[cx + g * (sh - 1.5), nb + 21], [cx + g * (sh + 1), nb + 22]], false), S.stroke(S.w(1.2), { stroke: S.line('braces') }));
        } else jacket({ level: 2, lapel: lapelW - 0.5, depth, collar, tie: r2 < 0.25 && era <= 3 ? 'bow' : 'tie', tieW: tieW * 0.9, vest: era <= 2 && r2 < 0.6 });
        break;
      case 'sport':
        if (era <= 2) jacket({ level: r < 0.5 ? 3 : 2, pat: r2 < 0.3 ? 'pin' : undefined, lapel: lapelW, peak: r2 < 0.3, depth, collar, tie: 'tie', tieW, tiePat: tiePat ?? 'stripe', vest: era <= 1 && r2 < 0.4, pocket });
        else if (era === 3) jacket({ level: 2, pat: r < 0.5 ? 'check' : undefined, lapel: lapelW, depth: depth + 2, collar: collar + 2, tie: 'open' });
        else if (era === 4) {
          if (r < 0.5) jacket({ level: 3, lapel: lapelW, depth: depth + 4, collar: collar + 1, tie: 'open', pocket });
          else openShirt(r2 < 0.5 ? 'dots' : 'stripe', 7);
        } else if (era === 5) jacket({ level: 3, lapel: lapelW, depth: depth + 2, collar, tie: r2 < 0.6 ? 'open' : 'tie', tieW, shirt: r2 > 0.85 ? 'dark' : 'white', pocket });
        else if (r < 0.55) track(); else leather();
        if (era >= 4 && !lo && (mk('cross') || (rr(73) < 0.35 && !no('jewels')))) chain();
        break;
      case 'street':
        if (era <= 2) vestOnly();
        else if (era === 3) leather('tee');
        else if (era === 4) leather();
        else if (era === 5) r < 0.5 ? track() : leather();
        else r < 0.5 ? hoodie() : track();
        break;
      case 'work':
        if (era <= 3) {
          if (r < 0.45) workShirt(true); else if (r < 0.7) jacket({ level: 3, pat: 'check', lapel: 4, depth: depth + 4, collar: collar + 1, tie: 'open' }); else workShirt(false);
        } else if (era === 4) r < 0.5 ? workShirt(false) : leather('tee');
        else r < 0.5 ? hoodie() : workShirt(false);
        break;
      case 'uniform':
        tunic();
        break;
      case 'robe':
        robe();
        break;
      case 'priest':
        cassock();
        break;
      case 'prison':
        prisonShirt();
        break;
      default:
        jacket({ level: 2, lapel: lapelW, depth, collar, tie: 'tie', tieW, tiePat });
    }

    // -------------------------------------------------------- the rest of the wardrobe

    function openShirt(p: string, cl: number) {
      body(S.cloth('shirt2', 2, 'x', p));
      shade(2);
      const tw = neckW * 1.05;
      S.path(poly([[cx - tw, nb - 4], [cx + tw, nb - 4], [cx + 2, nb + 9], [cx - 2, nb + 9]]), S.bare()); if (litho) throat(litho, 5, 10);
      for (const g of [-1, 1]) {
        const leaf: Pt[] = [[cx + g * (tw + 0.3), nb - 5.4], [cx + g * 2.2, nb + 7], [cx + g * (7 + cl * 0.6), nb + 5 + cl], [cx + g * (tw + 3), nb + 1]];
        S.path(poly(leaf), S.cloth('shirt2', 2, 'x', p));
        S.path(poly(leaf), S.stroke(S.w(0.4)));
      }
    }
    function chain() {
      S.path(curve([[cx - neckW * 0.95, nb - 3.5], [cx, nb + 5.5], [cx + neckW * 0.95, nb - 3.5]]), S.stroke(S.w(0.35), { stroke: S.line('metal'), strokeDasharray: '0.5 0.35' }));
      if (mk('cross')) S.path('M' + f1(cx) + ' ' + f1(nb + 5.4) + 'v3.4M' + f1(cx - 1.1) + ' ' + f1(nb + 6.6) + 'h2.2', S.stroke(S.w(0.45), { stroke: S.line('metal') }));
    }
    function track() {
      body(S.cloth('coat', r2 < 0.5 ? 3 : 2, 'b'));
      shade(1);
      const tw = neckW * 1.05;
      // a stand collar and the zip
      S.path(poly([[cx - tw - 1, nb - 6.5], [cx + tw + 1, nb - 6.5], [cx + tw + 2, nb + 1], [cx - tw - 2, nb + 1]]), S.cloth('trim', 4));
      S.path(poly([[cx - tw - 1, nb - 6.5], [cx + tw + 1, nb - 6.5], [cx + tw + 2, nb + 1], [cx - tw - 2, nb + 1]]), S.stroke(S.w(0.35)));
      S.path(poly([[cx, nb - 6.5], [cx + 0.3, 124]], false), S.stroke(S.w(0.5), { stroke: S.line('metal', S.paper) }));
      S.path(poly([[cx, nb - 6.5], [cx + 0.3, 124]], false), S.stroke(S.w(0.2), { strokeDasharray: '0.4 0.4' }));
      for (const g of [-1, 1]) for (let i = 0; i < 2; i++) S.path(curve([[cx + g * (sh * 0.5 + i * 1.6), nb + 2.5], [cx + g * (sh * 0.85 + i * 1.4), nb + 7], [cx + g * (sh + i * 0.9 - 1.2), 124]]), S.stroke(S.w(0.7), { stroke: S.paper }));
    }
    function leather(under: 'tee' | 'shirt' = 'shirt') {
      body(S.cloth('leather', 4));
      // the shine of leather
      if (!lo) for (const g of [-1, 1]) S.path(curve([[cx + g * sh * 0.3, nb + 9], [cx + g * sh * 0.45, nb + 20], [cx + g * sh * 0.4, 124]]), S.stroke(S.w(0.6), { stroke: S.paper, opacity: 0.45 }));
      const tw = neckW * 1.05;
      const V: Pt[] = [[cx - tw - 0.6, nb - 4.6], [cx + tw + 0.6, nb - 4.6], [cx + tw + 3, nb + 6], [cx + 2, 124], [cx - 2, 124], [cx - tw - 3, nb + 6]];
      S.path(poly(V), S.pale('shirt'));
      if (litho) { if (under === 'tee') litho.path(curve([[cx - tw - 0.4, nb - 4.4], [cx, nb + 1.5], [cx + tw + 0.4, nb - 4.4]]) + 'Z', { fill: litho.blood.skin2 }); else throat(litho, 4, 8); }
      if (under === 'tee') S.path(curve([[cx - tw - 0.4, nb - 4.4], [cx, nb + 1.5], [cx + tw + 0.4, nb - 4.4]]), S.stroke(S.w(0.6)));
      else for (const g of [-1, 1]) S.path(poly([[cx + g * (tw + 0.3), nb - 5.4], [cx + g * 2.2, nb + 5], [cx + g * (6.5 + collar * 0.4), nb + 4 + collar], [cx + g * (tw + 2.6), nb + 1]]), { ...S.pale('collar'), stroke: S.ink, strokeWidth: f1(S.w(0.35)) });
      for (const g of [-1, 1] as const) {
        const X = (dx: number) => cx + g * dx;
        const lap: Pt[] = [[X(tw + 0.4), nb - 5.6], [X(tw + 9), nb + 1], [X(tw + 7), nb + 12], [X(tw + 3), nb + 6]];
        S.path(poly(lap), S.cloth('leather', 4, 'b'));
        S.path(poly(lap), S.stroke(S.w(0.4)));
      }
    }
    function hoodie() {
      body(S.cloth('coat', 2, 'b'));
      shade(2);
      const tw = neckW * 1.05;
      // the hood lies behind the neck, its edge showing around it
      S.path(curve([[cx - tw - 6, nb + 4], [cx - tw - 4.5, nb - 6], [cx, nb - 7.5], [cx + tw + 4.5, nb - 6], [cx + tw + 6, nb + 4], [cx + tw, nb + 1], [cx, nb + 2.5], [cx - tw, nb + 1]], true), S.cloth('trim', 3, 'b'));
      S.path(curve([[cx - tw - 6, nb + 4], [cx - tw - 4.5, nb - 6], [cx, nb - 7.5], [cx + tw + 4.5, nb - 6], [cx + tw + 6, nb + 4]]), S.stroke(S.w(0.4)));
      if (!lo) for (const g of [-1, 1]) S.path(poly([[cx + g * 2.2, nb + 2.5], [cx + g * 2.6, nb + 14]], false), S.stroke(S.w(0.4)));
    }
    function workShirt(braces: boolean) {
      body(S.cloth('shirt2', 1, 'b'));
      shade(2);
      const tw = neckW * 1.05;
      S.path(poly([[cx - tw, nb - 4], [cx + tw, nb - 4], [cx + 1.6, nb + 7], [cx - 1.6, nb + 7]]), S.bare()); if (litho) throat(litho, 4, 8);
      for (const g of [-1, 1]) S.path(poly([[cx + g * (tw + 0.3), nb - 5.4], [cx + g * 1.9, nb + 5.5], [cx + g * (6 + collar * 0.4), nb + 4 + collar], [cx + g * (tw + 2.4), nb + 1]]), { ...S.worn('shirt2'), stroke: S.ink, strokeWidth: f1(S.w(0.35)) });
      if (!lo) {
        S.path(poly([[cx, nb + 7], [cx, 124]], false), S.stroke(S.w(0.3)));
        for (let i = 0; i < 3; i++) S.dot(cx + 0.8, nb + 11 + i * 4.5, 0.45, { fill: S.pale('metal').fill, stroke: S.ink, strokeWidth: 0.2 });
        for (const g of [-1, 1]) S.path(poly([[cx + g * sh * 0.5, nb + 13], [cx + g * sh * 0.22, nb + 13], [cx + g * sh * 0.22, nb + 19], [cx + g * sh * 0.5, nb + 19]]), S.stroke(S.w(0.3)));
      }
      if (braces) for (const g of [-1, 1]) S.path(poly([[cx + g * sh * 0.34, nb - 1], [cx + g * sh * 0.3, 124]], false), S.stroke(S.w(1.8), { stroke: S.line('braces') }));
    }
    function vestOnly() {
      body(S.pale('shirt'));
      shade(1);
      const tw = neckW * 1.05;
      const vest: Pt[] = [[cx - sh * 0.62, nb + 2], [cx - tw - 1, nb - 2], [cx - 2, nb + 15], [cx + 2, nb + 15], [cx + tw + 1, nb - 2], [cx + sh * 0.62, nb + 2], [cx + sh * 0.7, 124], [cx - sh * 0.7, 124]];
      S.path(poly(vest), S.cloth('vest', 3, 'x', 'check'));
      S.path(poly(vest), S.stroke(S.w(0.4)));
      for (const g of [-1, 1]) S.path(poly([[cx + g * (tw + 0.3), nb - 5.4], [cx + g * 1.9, nb + 3], [cx + g * (5 + collar * 0.4), nb + 3 + collar], [cx + g * (tw + 2.4), nb + 1]]), { ...S.pale('collar'), stroke: S.ink, strokeWidth: f1(S.w(0.35)) });
      if (r2 < 0.5) S.path(litho ? curve([[cx - tw - 0.6, nb - 5], [cx, nb - 0.5], [cx + tw + 0.6, nb - 5], [cx + tw + 1, nb - 1.5], [cx + 2, nb + 3.4], [cx + 4.6, nb + 10], [cx + 0.6, nb + 6], [cx - 3.4, nb + 10.5], [cx - 2, nb + 3.4], [cx - tw - 1, nb - 1.5]], true) : curve([[cx - tw, nb - 3], [cx, nb + 2], [cx + tw, nb - 3], [cx + 2, nb + 6], [cx - 2.5, nb + 9]], false), litho ? { ...S.pale('scarf'), stroke: S.ink, strokeWidth: f1(S.w(0.4)) } : S.stroke(S.w(1.4))); // a neckerchief
    }
    function tunic() {
      body(S.cloth('coat', 4));
      shade(1);
      const tw = neckW * 1.05;
      if (era <= 1) {
        S.path(poly([[cx - tw - 0.6, nb - 7], [cx + tw + 0.6, nb - 7], [cx + tw + 1, nb + 0.5], [cx - tw - 1, nb + 0.5]]), S.cloth('coat', 4));
        S.path(poly([[cx - tw - 0.6, nb - 7], [cx + tw + 0.6, nb - 7], [cx + tw + 1, nb + 0.5], [cx - tw - 1, nb + 0.5]]), S.stroke(S.w(0.35)));
        if (!lo) for (let i = 0; i < 4; i++) S.dot(cx, nb + 4 + i * 4.5, 0.8, { fill: S.pale('badge').fill, stroke: S.ink, strokeWidth: 0.25 });
      } else jacket({ level: 4, lapel: 4.5, depth: depth - 3, collar: 3, tie: 'tie', tieW: 2.8, shirt: era >= 4 ? 'white' : 'dark' });
      // the shield
      const x = cx + sh * 0.45, y = nb + 15;
      const shield = poly([[x - 2, y - 2.6], [x, y - 3.4], [x + 2, y - 2.6], [x + 1.8, y + 0.8], [x, y + 2.6], [x - 1.8, y + 0.8]]);
      S.path(shield, { ...S.pale('badge'), stroke: S.ink, strokeWidth: f1(S.w(0.35)) });
      if (!lo) S.dot(x, y - 0.4, 0.8, { fill: 'none', stroke: S.ink, strokeWidth: 0.25 });
      for (const g of [-1, 1]) if (!lo) S.path(poly([[cx + g * sh * 0.55, nb + 2.5], [cx + g * sh * 0.9, nb + 6.5]], false), S.stroke(S.w(0.9), { stroke: S.paper, opacity: 0.5 }));
    }
    function robe() {
      body(S.cloth('gown', 4));
      const tw = neckW * 1.05;
      const V: Pt[] = [[cx - tw - 0.6, nb - 4.8], [cx + tw + 0.6, nb - 4.8], [cx + tw + 1, nb + 2], [cx, nb + 12], [cx - tw - 1, nb + 2]];
      S.path(poly(V), S.pale('shirt'));
      S.path(poly([[cx - 1.3, nb + 1.6], [cx + 1.3, nb + 1.6], [cx + 2.2, nb + 13], [cx - 2.2, nb + 13]]), S.cloth('tie', 4));
      for (const g of [-1, 1]) S.path(poly([[cx + g * (tw + 0.3), nb - 5.4], [cx + g * 1.7, nb + 1], [cx + g * 4.6, nb + 4.5], [cx + g * (tw + 1.6), nb + 1.2]]), { ...S.pale('collar'), stroke: S.ink, strokeWidth: f1(S.w(0.35)) });
      // the gathered folds of the gown
      if (!lo) for (let i = -3; i <= 3; i++) if (i) S.path(curve([[cx + i * 5 + Math.sign(i) * 3, nb + 4], [cx + i * 5.6 + Math.sign(i) * 3, nb + 20], [cx + i * 6 + Math.sign(i) * 3, 124]]), S.stroke(S.w(0.5), S.fold('gown')));
    }
    function cassock() {
      body(S.cloth('gown', 4));
      shade(1);
      const tw = neckW * 1.05;
      S.path(poly([[cx - tw - 0.4, nb - 7], [cx + tw + 0.4, nb - 7], [cx + tw + 1, nb + 0.5], [cx - tw - 1, nb + 0.5]]), S.cloth('gown', 4));
      // the white of the collar
      S.path(poly([[cx - 1.4, nb - 6.2], [cx + 1.4, nb - 6.2], [cx + 1.4, nb - 3.6], [cx - 1.4, nb - 3.6]]), { ...S.pale('collar'), stroke: S.ink, strokeWidth: f1(S.w(0.25)) });
      if (era <= 1) S.path(poly([[cx - tw - 0.4, nb - 7], [cx + tw + 0.4, nb - 7], [cx + tw + 0.4, nb - 5.6], [cx - tw - 0.4, nb - 5.6]]), { ...S.pale('collar'), stroke: S.ink, strokeWidth: f1(S.w(0.25)) });
      if (!lo && era <= 2) for (let i = 0; i < 5; i++) S.dot(cx, nb + 3 + i * 4, 0.5, { fill: S.line('trim', S.paper), opacity: 0.7 });
      if (mk('cross') && !lo) S.path(`M${f1(cx + sh * 0.4)} ${f1(nb + 10)}v5M${f1(cx + sh * 0.4 - 1.6)} ${f1(nb + 11.6)}h3.2`, S.stroke(S.w(0.6), { stroke: S.line('metal', S.paper) }));
    }
    function prisonShirt() {
      const striped = st < 1935;
      body(S.cloth('coat', striped ? 2 : 1, 'b', striped ? 'pstripe' : undefined));
      shade(2);
      const tw = neckW * 1.05;
      S.path(poly([[cx - tw, nb - 4], [cx + tw, nb - 4], [cx + 1.6, nb + 6], [cx - 1.6, nb + 6]]), S.bare()); if (litho) throat(litho, 4, 7.4);
      for (const g of [-1, 1]) S.path(poly([[cx + g * (tw + 0.3), nb - 5.4], [cx + g * 1.9, nb + 5], [cx + g * 6.2, nb + 5], [cx + g * (tw + 2.4), nb + 1]]), { ...(striped ? S.cloth('coat', 2, 'x', 'pstripe') : S.worn('coat')), stroke: S.ink, strokeWidth: f1(S.w(0.35)) });
      // the number
      const x = cx + sh * 0.44, y = nb + 16;
      S.path(poly([[x - 4.6, y - 2.2], [x + 4.6, y - 2.2], [x + 4.6, y + 2.2], [x - 4.6, y + 2.2]]), { ...S.pale('card'), stroke: S.ink, strokeWidth: f1(S.w(0.3)) });
      if (!lo) S.text(x, y + 1.15, String(10000 + Math.floor(rr(74) * 89999)), { textAnchor: 'middle', fontFamily: 'var(--type)', fontSize: 3.1, fill: S.ink });
    }

    function drawWomen() {
      const r3 = rr(75);
      const nl = outfit;
      // simpler and sturdier: draw the dress as the whole body, then lay the open neckline back over it in skin
      const R: Pt[] = [[cx + neckW * 1.12, nb - 4], [cx + sh * 0.6, nb + 2.5], [cx + sh * (padded ? 0.95 : 0.9), nb + 7], [cx + sh, nb + 15], [cx + sh + 1, 124]];
      const dressD = curve([...mir(R).reverse(), ...R], true);
      const mourning = mk('mourning');
      let fill: Fill;
      let jacketOver = false;
      if (mourning) fill = S.cloth('gown', 4);
      else if (dress === 'prison') fill = S.cloth('coat', 1, 'b');
      else if (dress === 'lady') fill = r3 < 0.3 && (st < 1965 || st >= 1970) ? S.cloth('dress', 3, 'x', r3 < 0.15 ? 'dots' : 'stripe') : S.cloth('dress', r3 < 0.7 ? 4 : 3);
      else if (dress === 'office') { fill = S.cloth('dress', r3 < 0.5 ? 3 : 2); jacketOver = nl.neck === 'closed'; }
      else fill = S.cloth('dress', st < 1965 ? 2 : r3 < 0.5 ? 2 : 1, 'b', st < 1935 ? 'dots' : st < 1965 ? 'knit' : undefined);
      if (litho && live && hi) litho.halo(curve([...mir(R.slice(1)).reverse()]) + curve(R.slice(1)), ow);
      S.path(dressD, fill);
      S.path(curve([...mir(R).reverse(), ...R]), S.stroke(ow));
      if (litho) folds(litho, dressD); else shade(1);
      // the open neckline shows skin
      if (open) {
        let pts: Pt[];
        if (nl.neck === 'v') pts = [[cx - nl.nlW, nb - 3.5], [cx, nl.nlB], [cx + nl.nlW, nb - 3.5]];
        else if (nl.neck === 'square') pts = [[cx - nl.nlW, nb - 3.5], [cx - nl.nlW * 0.92, nl.nlB], [cx + nl.nlW * 0.92, nl.nlB], [cx + nl.nlW, nb - 3.5]];
        else if (nl.neck === 'boat' && litho) pts = [[cx - nl.nlW, nb + 1.6], [cx - nl.nlW * 0.5, nb + 4], [cx, nl.nlB], [cx + nl.nlW * 0.5, nb + 4], [cx + nl.nlW, nb + 1.6]];
        else if (nl.neck === 'boat') pts = [[cx - nl.nlW, nb - 1.5], [cx - nl.nlW * 0.5, nb + 1.4], [cx, nl.nlB], [cx + nl.nlW * 0.5, nb + 1.4], [cx + nl.nlW, nb - 1.5]];
        else pts = [[cx - nl.nlW, nb - 3.5], [cx - nl.nlW * 0.68, nl.nlB - 2.5], [cx, nl.nlB], [cx + nl.nlW * 0.68, nl.nlB - 2.5], [cx + nl.nlW, nb - 3.5]];
        const skin = (nl.neck === 'v' || nl.neck === 'square' ? poly(pts, false) : curve(pts)) + `L${f1(cx + nl.nlW * 0.6)} ${f1(nb - 6)}L${f1(cx - nl.nlW * 0.6)} ${f1(nb - 6)}Z`;
        S.path(skin, litho ? { ...S.bare(), clipPath: S.clip('ds', dressD + neckD) } : S.bare());
        if (skinLevel && !S.litho) S.path(skin, S.tone(skinLevel, 's'));
        if (litho) S.group({ clipPath: S.clip('dr', dressD + neckD) }, () => S.group({ clipPath: S.clip('nk', skin) }, () => { const b = litho.blood; S.path(curve([[cx + neckW * 0.36, nb - 8], [cx + neckW * 0.5, nb - 2], [cx + neckW * 0.66, nb + 3], [cx + neckW * 0.5, nb + 10], [cx + neckW * 0.3, nb + 30]]) + `H${f1(cx + sh)}V${f1(nb - 8)}Z`, { fill: b.skin2 }); if (!lo) { for (const g of [-1, 1]) S.path(cut([[cx + g * 1.8, nb + 2.2], [cx + g * neckW * 0.9, nb + 0.8], [cx + g * Math.min(nl.nlW, neckW * 1.7), nb + 1.8]], S.w(0.7), 0.3), { fill: g < 0 ? b.skin2 : b.skin3 }); S.path(curve([[cx - neckW * 1.15, nb + 3.4], [cx - neckW * 0.5, nb + 3.6], [cx - neckW * 0.3, nb + 5.6], [cx - neckW * 0.8, nb + 6]], true), { fill: b.lit, fillOpacity: 0.55 }); } }));
        S.path(nl.neck === 'v' || nl.neck === 'square' ? poly(pts, false) : curve(pts), S.stroke(S.w(0.5)));
        // the collarbones
        if (!lo && !litho && nl.neck !== 'boat') for (const g of [-1, 1]) S.path(curve([[cx + g * 2.2, nb + 1.2], [cx + g * neckW * 0.9, nb + 0.4], [cx + g * Math.min(nl.nlW - 1, neckW * 1.6), nb + 1.4]]), S.stroke(S.w(0.25)));
      }
      if (nl.neck === 'high') {
        // a high collar of lace, or of black for mourning
        const d = poly([[cx - neckW * 1.06, nb - 9.5], [cx + neckW * 1.06, nb - 9.5], [cx + neckW * 1.15, nb + 0.5], [cx - neckW * 1.15, nb + 0.5]]);
        S.path(d, mourning ? S.cloth('gown', 4) : S.pale('collar'));
        if (!mourning && !lo) for (let i = -3; i <= 3; i++) S.path(poly([[cx + i * neckW * 0.3, nb - 9.3], [cx + i * neckW * 0.32, nb + 0.3]], false), S.stroke(0.2, { opacity: 0.6 }));
        S.path(d, S.stroke(S.w(0.35)));
        if (!mourning && !lo) S.dot(cx, nb - 2, 1.1, { fill: S.pale('metal').fill, stroke: S.ink, strokeWidth: 0.3 });
      }
      if (nl.neck === 'turtle') {
        const d = poly([[cx - neckW * 1.1, nb - 9], [cx + neckW * 1.1, nb - 9], [cx + neckW * 1.2, nb + 1], [cx - neckW * 1.2, nb + 1]]);
        S.path(d, S.cloth('dress', 3, 'b'));
        S.path(d, S.stroke(S.w(0.35)));
        if (!lo) for (let i = 0; i < 3; i++) S.path(poly([[cx - neckW * 1.1, nb - 7.5 + i * 2.6], [cx + neckW * 1.1, nb - 7.5 + i * 2.6]], false), S.stroke(S.w(0.25), { stroke: S.paper, opacity: 0.7 }));
      }
      if (nl.neck === 'closed') {
        // a blouse collar: rounded before the war and in the fifties, pointed otherwise; a bow in the eighties
        const tw = neckW * 1.05;
        if (jacketOver) S.path(poly([[cx - tw - 1, nb - 4], [cx + tw + 1, nb - 4], [cx + tw + 3, nb + 4], [cx, nb + 16], [cx - tw - 3, nb + 4]]), S.pale('blouse'));
        const round = st < 1940 || (st >= 1950 && st < 1966);
        for (const g of [-1, 1]) {
          const leaf: Pt[] = round
            ? [[cx + g * (tw + 0.2), nb - 4.6], [cx + g * 0.6, nb + 0.6], [cx + g * 3.6, nb + 4.2], [cx + g * (tw + 2.6), nb + 1.4]]
            : [[cx + g * (tw + 0.2), nb - 4.6], [cx + g * 0.8, nb + 0.8], [cx + g * (4 + (st >= 1966 && st < 1982 ? 4 : 1)), nb + 5.5 + (st >= 1966 && st < 1982 ? 3 : 0)], [cx + g * (tw + 2.6), nb + 1.4]];
          S.path(round ? curve(leaf, true) : poly(leaf), { ...S.pale('blouse'), stroke: S.ink, strokeWidth: f1(S.w(0.35)) });
        }
        if (st >= 1980 && st < 1992 && !lo) {
          const bow = curve([[cx, nb + 1], [cx - 4, nb - 1.5], [cx - 4.4, nb + 2.6]], true) + curve([[cx, nb + 1], [cx + 4, nb - 1.5], [cx + 4.4, nb + 2.6]], true);
          S.path(bow, { ...S.pale('blouse'), stroke: S.ink, strokeWidth: f1(S.w(0.35)) });
        }
        if (jacketOver) for (const g of [-1, 1] as const) {
          const lap: Pt[] = [[cx + g * (tw + 1.5), nb - 1], [cx + g * (tw + 5.5), nb + 5], [cx + g * 1.4, nb + 17], [cx + g * 0.2, nb + 16]];
          S.path(poly(lap), S.cloth('dress', 3, 'b'));
          S.path(poly(lap), S.stroke(S.w(0.35)));
        }
        if (dress === 'plain' && st >= 1935 && st < 1965 && !lo) for (const g of [-1, 1]) S.path(poly([[cx + g * (tw + 3), nb + 3], [cx + g * 3.5, 124]], false), S.stroke(S.w(0.5))); // the cardigan's edges
      }
      if (dress === 'lady' && st >= 1932 && st < 1958 && rr(76) < 0.3 && !mourning) {
        // a fur over the shoulders
        const R2: Pt[] = [[cx + nl.nlW + 1, nb - 3], [cx + sh * 0.65, nb + 2], [cx + sh * 1.02, nb + 9], [cx + sh * 0.9, nb + 15], [cx + sh * 0.5, nb + 9], [cx + nl.nlW + 2, nb + 5]];
        for (const g of [-1, 1]) {
          const pts = g === 1 ? R2 : mir(R2);
          const d = curve(lo ? pts : bumpy(pts, 0.55, 1.8), true);
          S.path(d, S.cloth('fur', 2, 'v'));
          S.path(d, S.stroke(S.w(0.35)));
        }
      }
      if (mk('pearls') && !mourning) {
        const y0 = open ? Math.min(nl.nlB - 3, nb + 4) : nb - 1;
        const long = st >= 1918 && st < 1932;
        const pts = along([[cx - neckW * 1.1, nb - 4], [cx - neckW * 0.7, y0 - 1], [cx, long ? nb + 20 : y0 + 1.6], [cx + neckW * 0.7, y0 - 1], [cx + neckW * 1.1, nb - 4]], long ? 6 : 4);
        if (lo) S.path(curve(pts), S.stroke(S.px(1.2), { stroke: S.line('pearl', S.paper) }));
        else pts.forEach(([x, y]) => S.dot(x, y, litho ? 0.84 : 0.62, { fill: S.pale('pearl').fill, stroke: S.ink, strokeWidth: litho ? 0.16 : 0.22 }));
      }
      if (mk('cross') && !mk('pearls') && !lo) {
        const y = open ? Math.min(nl.nlB - 2, nb + 6) : nb + 3;
        S.path(curve([[cx - neckW * 0.9, nb - 4], [cx, y - 2.2], [cx + neckW * 0.9, nb - 4]]), S.stroke(0.22, { stroke: S.line('metal') }));
        S.path(`M${f1(cx)} ${f1(y - 2.2)}v3.2M${f1(cx - 1)} ${f1(y - 1.2)}h2`, S.stroke(S.w(0.45), { stroke: S.line('metal') }));
      }
      if (dress === 'prison') {
        const x = cx + sh * 0.44, y = nb + 16;
        S.path(poly([[x - 4.4, y - 2.1], [x + 4.4, y - 2.1], [x + 4.4, y + 2.1], [x - 4.4, y + 2.1]]), { ...S.pale('card'), stroke: S.ink, strokeWidth: f1(S.w(0.3)) });
        if (!lo) S.text(x, y + 1.1, String(10000 + Math.floor(rr(74) * 89999)), { textAnchor: 'middle', fontFamily: 'var(--type)', fontSize: 3, fill: S.ink });
      }
    }
  }
}

function resample(pts: Pt[], m: number): Pt[] {
  if (pts.length === m) return pts;
  const out: Pt[] = [];
  for (let i = 0; i < m; i++) {
    const t = (i / (m - 1)) * (pts.length - 1);
    const a = Math.floor(t), b = Math.min(pts.length - 1, a + 1), u = t - a;
    out.push([lerp(pts[a][0], pts[b][0], u), lerp(pts[a][1], pts[b][1], u)]);
  }
  return out;
}

/** Someone the book knows only by name: an outline with a question mark. */
function silhouette(p: PortraitPerson, size: number, uid: string, colour = false): { defs: ReactElement[]; items: ReactElement[] } {
  const lod = lodOf(size);
  const S = new Plate(lod, cropOf(lod, colour).w / size, uid), c = ['#8f9d9a', '#a89a7c', '#a58a82', '#8c95a6'][Math.floor(hash(p.portraitSeed * 31 + 9) * 4)];
  const r = (i: number) => hash(p.portraitSeed * 31 + i);
  const child = p.age < 14;
  S.path('M0 0H100V120H0Z', { fill: colour ? c : PAPER });
  if (colour) S.path(ellipse(48, 51, 31, 31), { fill: blend(c, '#fff4da', 0.2) });
  if (lod && !colour) S.path('M0 0H100V120H0Z', { fill: `url(#eng-h1${lod === 1 ? 'c' : ''})`, opacity: 0.55 });
  const rx = (child ? 12 : 14.5) + r(1) * 2.5, ry = rx * 1.24, cy = child ? 57 : 49;
  const sh = child ? 28 : p.sex === 'm' ? 42 : 36;
  const neckY = cy + ry - 3, sy = neckY + 10;
  const body = `M${50 - sh} 124C${50 - sh} ${sy + 8} ${f1(50 - sh * 0.6)} ${sy} 41 ${sy - 2}L43 ${neckY}L57 ${neckY}L59 ${sy - 2}C${f1(50 + sh * 0.6)} ${sy} ${50 + sh} ${sy + 8} ${50 + sh} 124Z`;
  const dim = (k: number) => (colour ? { fill: blend(c, '#1d1220', k) } : S.tone(2, 'a'));
  S.path(body, dim(0.5));
  S.path(ellipse(50, cy, rx, ry), dim(0.38));
  if (!colour) S.path(ellipse(50, cy, rx, ry), S.stroke(S.px(1), { opacity: 0.5 }));
  S.text(50, cy + 8, '?', { textAnchor: 'middle', fontFamily: 'var(--cond)', fontSize: 24, fill: colour ? '#f6ecd4' : INK, opacity: colour ? 0.8 : 0.55 });
  return { defs: S.defs, items: S.items };
}

// ---------------------------------------------------------------- the component

/** `live`: the person is in front of the player, so there is no frame round them and no other room behind them.
 *  `bare`: it is a place where a man takes his hat off, and nobody smokes. */
interface Props { p: PortraitPerson; size?: number; x?: number; y?: number; live?: boolean; bare?: boolean; /** Printed in colour. Left out, it goes by the setting. */ colour?: boolean; /** Things that show whatever the settings leave out. */ show?: string[] }

function PortraitImpl({ p, size = 64, x, y, live, bare, colour: told, show }: Props) {
  const set = useLooks(), colour = told ?? set.style === 'colour';
  const uid = 'pt' + useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const known = p.intel > 0 && !!p.face;
  const c = cropOf(lodOf(size), colour), face = known && set.faces === 'straight' ? { ...p.face!, mood: undefined } : p.face;
  // the mount takes its room from the picture, so nothing round it has to move. A wedding portrait and a funeral card have one of their own.
  const own = size >= 128 && (face?.frame === 'wedding' || face?.frame === 'funeral'), px = c.w / size, edge = colour && !live && !own ? set.border : 'none';
  const m = edge === 'mount' ? clamp(size * 0.05, 2, 11) * px : 0, h = c.w * 1.2, mh = m * 1.2;
  const { defs, items } = known ? engrave(p, face!, size, uid, live, bare, colour, set, show) : silhouette(p, size, uid, colour);
  return (
    <svg className={colour ? `portrait litho${p.alive ? '' : ' gone'}${live ? ' live' : ''}` : 'portrait'} x={x} y={y} width={size} height={size * 1.2} viewBox={`${f1(c.x - m)} ${f1(c.y - mh)} ${f1(c.w + 2 * m)} ${f1(h + 2 * mh)}`} aria-hidden="true" style={{ filter: p.alive || colour ? undefined : 'sepia(.45) contrast(.9)' }}>
      {defs.length > 0 && <defs>{defs}</defs>}
      {items}
      {!p.alive && !(known && size >= 128) && <path d={`M${c.x + c.w * 0.72} ${c.y}h${f1(c.w * 0.28)}v${f1(c.w * 0.28)}Z`} fill="var(--pt-ink)" opacity=".85" />}
      {edge !== 'none' && <g className="mount">
        {m > 0 && <path d={`M${f1(c.x - m - 1)} ${f1(c.y - mh - 1)}h${f1(c.w + 2 * m + 2)}v${f1(h + 2 * mh + 2)}H${f1(c.x - m - 1)}ZM${c.x} ${c.y}v${f1(h)}h${c.w}V${c.y}Z`} fill="var(--pt-mount)" />}
        <rect x={f1(c.x + px / 2)} y={f1(c.y + px / 2)} width={f1(c.w - px)} height={f1(h - px)} fill="none" stroke="var(--pt-line)" strokeWidth={f1(px)} />
        {m > 0 && size >= 128 && <rect x={f1(c.x - m * 0.45)} y={f1(c.y - m * 0.45)} width={f1(c.w + m * 0.9)} height={f1(h + m * 0.9)} fill="none" stroke="var(--pt-rule)" strokeWidth={f1(px)} />}
      </g>}
    </svg>
  );
}

const faceKey = (f?: FaceView) => (f ? `${f.year}|${f.style}|${f.mood}|${f.frame}|${f.dress}|${f.wear}|${f.marks.join(',')}|${f.on?.join(',')}|${f.taste?.join(',')}|${f.g.join(',')}` : '');
export const Portrait = memo(PortraitImpl, (a, b) =>
  a.size === b.size && a.colour === b.colour && a.live === b.live && a.bare === b.bare && a.show?.join() === b.show?.join() && a.x === b.x && a.y === b.y && a.p.portraitSeed === b.p.portraitSeed && a.p.sex === b.p.sex && a.p.age === b.p.age &&
  a.p.alive === b.p.alive && (a.p.intel > 0) === (b.p.intel > 0) && faceKey(a.p.face) === faceKey(b.p.face));

// ---------------------------------------------------------------- the patterns, defined once for every portrait

function Lines({ id, angle, gap, w, tint = 0, solid, light }: { id: string; angle: number; gap: number; w: number; tint?: number; solid?: boolean; light?: boolean }) {
  return (
    <pattern id={id} width={gap} height={gap} patternUnits="userSpaceOnUse" patternTransform={`rotate(${angle})`}>
      {(tint > 0 || solid) && <rect width={gap} height={gap} fill={solid ? mix(tint * 100) : INK} fillOpacity={solid ? 1 : tint} />}
      {w > 0 && <line x1="0" y1={gap / 2} x2={gap} y2={gap / 2} stroke={light ? PAPER : INK} strokeWidth={w} strokeOpacity={light ? 0.3 : 0.75} />}
    </pattern>
  );
}

export function EngravingDefs() {
  // Shadow (a, b) is a few lines over a thin wash. Cloth (x) and hair (v) are solid greys, with a grain in them.
  const sets: { k: Kind; angle: number; gap: number; w: number[]; tint: number[]; solid?: boolean }[] = [
    { k: 'a', angle: -52, gap: 1.5, w: [0.12, 0.18, 0.26, 0.4], tint: [0.05, 0.09, 0.16, 0.3] },
    { k: 'b', angle: 38, gap: 1.5, w: [0.12, 0.18, 0.26, 0.4], tint: [0.05, 0.1, 0.18, 0.34] },
    { k: 'x', angle: -48, gap: 1.3, w: [0.16, 0.22, 0.2, 0.16], tint: [0.1, 0.3, 0.64, 0.92], solid: true },
    { k: 'v', angle: 76, gap: 1.3, w: [0, 0, 0, 0], tint: [0.1, 0.32, 0.66, 0.92], solid: true },
  ];
  const out: ReactElement[] = [];
  for (const s of sets) for (let i = 0; i < 4; i++) {
    const light = s.k === 'x' && i >= 2;
    out.push(<Lines key={`${s.k}${i}`} id={`eng-${s.k}${i + 1}`} angle={s.angle} gap={s.gap} w={s.w[i]} tint={s.tint[i]} solid={s.solid} light={light} />);
    out.push(<Lines key={`${s.k}${i}c`} id={`eng-${s.k}${i + 1}c`} angle={s.angle} gap={s.gap * 2} w={s.solid ? 0 : s.w[i] * 1.8} tint={s.tint[i]} solid={s.solid} />);
  }
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
      <defs>
        {out}
        <Lines id="eng-h1" angle={0} gap={1.3} w={0.13} />
        <Lines id="eng-h1c" angle={0} gap={2.4} w={0.24} />
        <radialGradient id="eng-fade">
          <stop offset="0" stopColor="#000" />
          <stop offset="0.55" stopColor="#000" stopOpacity="0.7" />
          <stop offset="1" stopColor="#000" stopOpacity="0" />
        </radialGradient>
        <pattern id="eng-news" width="1.5" height="1.5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <circle cx=".75" cy=".75" r=".34" fill={INK} fillOpacity=".34" />
        </pattern>
        <pattern id="eng-pin" width="2.4" height="2.4" patternUnits="userSpaceOnUse">
          <rect width="2.4" height="2.4" fill={mix(82)} />
          <line x1="1.2" y1="0" x2="1.2" y2="2.4" stroke={PAPER} strokeWidth=".2" opacity=".8" />
        </pattern>
        <pattern id="eng-stripe" width="2.6" height="2.6" patternUnits="userSpaceOnUse" patternTransform="rotate(40)">
          <rect width="2.6" height="2.6" fill={mix(78)} />
          <line x1="0" y1="1.3" x2="2.6" y2="1.3" stroke={PAPER} strokeWidth=".6" />
        </pattern>
        <pattern id="eng-dots" width="2.2" height="2.2" patternUnits="userSpaceOnUse">
          <rect width="2.2" height="2.2" fill={mix(70)} />
          <circle cx="0.55" cy="0.55" r=".38" fill={PAPER} />
          <circle cx="1.65" cy="1.65" r=".38" fill={PAPER} />
        </pattern>
        <pattern id="eng-check" width="2.4" height="2.4" patternUnits="userSpaceOnUse">
          <rect width="2.4" height="2.4" fill={mix(45)} />
          <line x1="0" y1=".6" x2="2.4" y2=".6" stroke={INK} strokeWidth=".55" />
          <line x1=".6" y1="0" x2=".6" y2="2.4" stroke={INK} strokeWidth=".55" />
          <line x1="0" y1="1.8" x2="2.4" y2="1.8" stroke={PAPER} strokeWidth=".2" opacity=".6" />
        </pattern>
        <pattern id="eng-pstripe" width="4" height="4" patternUnits="userSpaceOnUse">
          <rect width="4" height="4" fill={PAPER} />
          <rect width="4" height="2" fill={INK} opacity=".72" />
        </pattern>
        <pattern id="eng-knit" width="1.6" height="1.4" patternUnits="userSpaceOnUse">
          <rect width="1.6" height="1.4" fill={mix(30)} />
          <path d="M0 .2L.8 1.2L1.6 .2" fill="none" stroke={INK} strokeWidth=".28" />
        </pattern>
      </defs>
    </svg>
  );
}
