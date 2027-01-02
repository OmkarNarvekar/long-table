// The colours of a person: his skin, hair and eyes from his genes, what he wears from the decade, his station and his taste, and the paper
// of the room behind him. Everything is a flat ink, as on the cover of a magazine in 1948: nothing here fades into anything else.
//
// A colour that comes from the blood comes from it smoothly, so that a son is nearly the colour of his father and not by chance his opposite.
import type { Dress } from '../../sim/face';
import { blend, C, dark, light, luma, type Cloth } from '../props/kit';
import type { Role } from './plate';

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
/** Along a row of inks: each has its place from 0 to 1. */
function ramp(list: readonly (readonly [number, string])[], t: number): string {
  for (let i = 1; i < list.length; i++) if (t <= list[i][0]) { const [a, x] = list[i - 1], [b, y] = list[i]; return blend(x, y, clamp01((t - a) / (b - a))); }
  return list[list.length - 1][1];
}

// ---------------------------------------------------------------- the blood

// Each of the three is a real range, from the palest to the darkest. The shadow turns to red and violet, never to grey, and the light on deep
// skin is as strong as it is on pale: it is the same lamp.
const SKIN = [[0, '#f4cfb5'], [0.1, '#f0c5a1'], [0.2, '#e8b78c'], [0.3, '#dda575'], [0.42, '#cb9062'], [0.54, '#b3774c'], [0.66, '#97603c'], [0.78, '#7a4a30'], [0.9, '#613928'], [1, '#4f2e22']] as const;
const SHADE = [[0, '#d2937c'], [0.1, '#cb876a'], [0.2, '#bf7957'], [0.3, '#ad6845'], [0.42, '#98563a'], [0.54, '#80452f'], [0.66, '#683627'], [0.78, '#512a21'], [0.9, '#3e201c'], [1, '#311a18']] as const;
const LIT = [[0, '#fdebd9'], [0.1, '#fce2c8'], [0.2, '#f8d7b3'], [0.3, '#f1c79b'], [0.42, '#e4b184'], [0.54, '#d09a6c'], [0.66, '#ba8259'], [0.78, '#a06c49'], [0.9, '#88593f'], [1, '#744a36']] as const;
const HAIR = [[0, '#e6c27c'], [0.16, '#d3a659'], [0.3, '#b07f41'], [0.42, '#8f5e33'], [0.55, '#6f4529'], [0.7, '#4f3020'], [0.84, '#38241c'], [0.95, '#27201f'], [1, '#211c1e']] as const;
const RED = [[0, '#dc9a55'], [0.25, '#c96f31'], [0.5, '#a24a22'], [0.75, '#6d2f1c']] as const;

export interface Blood {
  skin: string; skin2: string; skin3: string; lit: string; flush: string; lip: string; rim: string; line: string;
  hair: string; hair2: string; hairLit: string; greyed: string; brow: string; beard: string; iris: string;
}
/** What the face needs to know of him. The genes are as they were given him, 0 to 1, before the caricature. */
export interface Of {
  g: (k: 'skin' | 'hairTone' | 'grey' | 'eyeSize' | 'lid' | 'bridge' | 'ears' | 'eyeSet') => number;
  male: boolean; adult: boolean; age: number; st: number; year: number; dress: Dress; grey: number; gaunt: boolean; inside: boolean; drink: boolean; mourning: boolean; r: (i: number) => number;
}
export function bloodOf(o: Of): Blood {
  const s = o.g('skin'), tone = o.g('hairTone'), under = (o.g('eyeSet') + o.g('ears')) / 2 - 0.5; // above nought he is rosy, below it he is golden
  const red = s < 0.24 && tone > 0.16 && tone < 0.66 && o.g('grey') > 0.56;
  const turn = (c: string) => { let x = blend(c, under > 0 ? '#c8606a' : '#c99a3a', Math.min(0.12, Math.abs(under) * 0.4)); if (red) x = blend(x, '#f2b9a2', 0.1); if (o.inside) x = blend(x, '#a8ab98', 0.16); else if (o.gaunt) x = blend(x, '#b5a878', 0.12); return x; };
  const skin = turn(ramp(SKIN, s)), skin2 = turn(ramp(SHADE, s)), lit = turn(ramp(LIT, s));
  let hair = red ? ramp(RED, tone) : ramp(HAIR, tone);
  const base = hair;
  const white = blend('#a9a5a3', '#ece7dd', clamp01((o.grey - 0.35) * 1.5));
  if (o.grey > 0) hair = blend(hair, white, Math.pow(o.grey, 1.25));
  // what comes out of a bottle
  const q = o.r(601), st = o.st;
  if (!o.male && o.adult && !o.inside && !o.mourning && o.dress !== 'prison') {
    const sure = (st < 1928 ? 0 : st < 1950 ? 0.2 : st < 1970 ? 0.36 : st < 1980 ? 0.25 : 0.42) * (o.dress === 'lady' ? 1.25 : 1) + (o.grey > 0.2 && st >= 1950 ? 0.3 : 0), pick = o.r(602), fair = s < 0.5;
    if (q < sure) {
      if (o.grey > 0.7) hair = pick < 0.3 && st >= 1948 && st < 1985 ? '#b9b8cf' : pick < 0.5 ? '#e3d3b0' : base;
      else if (!fair) hair = pick < 0.45 ? '#6b2f1e' : pick < 0.7 && st >= 1985 ? '#a0703a' : pick < 0.85 ? '#4a1f20' : '#231d20';
      else hair = st < 1950 ? (pick < 0.65 ? '#ecd9a6' : '#9c3f22') : st < 1970 ? (pick < 0.5 ? '#edd493' : pick < 0.8 ? '#a8401f' : '#2a2023') : st < 1992 ? (pick < 0.45 ? '#e3b969' : pick < 0.72 ? '#9a3420' : '#5f3320') : pick < 0.45 ? '#d9b26a' : pick < 0.7 ? '#7a2f24' : '#5b3a26';
    }
  }
  const l = luma(hair), hair2 = l > 0.62 ? blend(hair, '#7b6a72', 0.42) : blend(hair, l > 0.3 ? '#3c1a1e' : '#100c14', l > 0.3 ? 0.5 : 0.55);
  // black hair shines blue, brown hair shines brown
  const hairLit = l < 0.17 ? blend(hair, tone > 0.93 && o.grey < 0.3 ? '#7f93b5' : '#b48a68', 0.42) : l > 0.62 ? blend(hair, '#fffaf0', 0.62) : blend(hair, '#ffd79a', 0.42);
  // eyes: the paler the rest of him, the likelier they are to be pale
  const e = (1 - tone) * 0.55 + (1 - s) * 0.4 + (o.g('eyeSize') - 0.5) * 0.5, sh = o.g('lid');
  const iris = s > 0.5 ? blend('#4b2a1a', '#6b3f22', sh) : e > 0.74 ? blend('#3f78a8', '#6fa6c0', sh) : e > 0.64 ? blend('#5f8089', '#4f8a73', sh) : e > 0.54 ? blend('#6d7a3a', '#8a6a2e', sh) : blend('#5a311b', '#845127', sh);
  const flush = s < 0.5 ? blend(skin, '#d2493f', 0.4 + (o.drink ? 0.14 : 0)) : blend(skin, '#a3382f', 0.4);
  const white2 = Math.min(1, o.grey * 1.15);
  return {
    skin, skin2, lit, flush, skin3: blend(skin2, '#2a0f16', 0.42), lip: s < 0.5 ? blend(skin, '#b0413f', o.male ? 0.34 : 0.5) : blend(skin, '#7d2b38', o.male ? 0.34 : 0.5),
    rim: blend(skin2, s < 0.5 ? '#9fb0c0' : '#8796ad', 0.42), line: blend(skin2, '#1c0d12', 0.68),
    hair, hair2, hairLit, greyed: '#bdb8b2', brow: blend(blend(base, white, Math.max(0, o.grey - 0.35) * 0.9), '#1d1216', luma(base) > 0.45 ? 0.42 : 0.25),
    beard: blend(blend(base, '#2a1a18', 0.12), white, Math.pow(white2, 1.1)), iris,
  };
}

/** What she has on her face, by the decade. */
export interface Paint { lips?: string; lids?: string; liner: number; cheeks: number }
export function paintOf(o: Of): Paint {
  if (o.male || !o.adult || o.inside) return { liner: 0, cheeks: 0 };
  const st = o.st, r = o.r(610), pick = <T,>(...x: T[]): T => x[Math.floor(r * x.length)], keen = o.dress === 'lady' ? 1 : o.dress === 'office' ? 0.85 : 0.6;
  if (o.mourning || st < 1918 || o.r(611) > keen + 0.15) return { liner: 0.2, cheeks: 0.3 };
  const deep = o.g('skin') > 0.5, L = (c: string) => (deep ? blend(c, '#6a1226', 0.3) : c);
  if (st < 1932) return { lips: L(pick('#8e1c2c', '#a3242c', '#7a1a30')), lids: '#5a3a44', liner: 1, cheeks: 0.9 };
  if (st < 1950) return { lips: L(pick('#b3202c', '#a81c34', '#c02f2c')), lids: pick('#9a6a5a', '#7d6a78'), liner: 0.6, cheeks: 0.7 };
  if (st < 1962) return { lips: L(pick('#c8242f', '#d2473f', '#c42c50')), lids: pick('#6f8fa3', '#8a7f9c', '#7f9a86'), liner: 1.1, cheeks: 0.7 };
  if (st < 1972) return { lips: pick('#dd8f86', '#d9757a', '#cf6a5c'), lids: pick('#5f97b4', '#6aa38c', '#8fb3c4'), liner: 1.5, cheeks: 0.3 };
  if (st < 1980) return { lips: pick('#c4655a', '#b55348', '#cc7a6c'), lids: pick('#7fa9c0', '#a87a52', '#7f9a7a'), liner: 0.6, cheeks: 0.7 };
  if (st < 1992) return { lips: L(pick('#c81e4e', '#d6336c', '#b8202c')), lids: pick('#5a6fb0', '#9a5f9c', '#3f8a92'), liner: 1.1, cheeks: 1.2 };
  if (st < 2002) return { lips: L(pick('#8f4036', '#7a2e33', '#a3574a')), lids: pick('#9a7258', '#83695f'), liner: 0.8, cheeks: 0.5 };
  return { lips: L(pick('#c25a5c', '#b8323c', '#cf7a74')), lids: pick('#a07c64', '#7c6a70'), liner: 0.9, cheeks: 0.5 };
}

// ---------------------------------------------------------------- his clothes

export type Worn = Cloth & { angle?: number };
export type Wardrobe = Partial<Record<Role, Worn>>;
type W = [string, Cloth['weave']?, string?, number?];
const cl = ([c, weave, w, size]: W): Worn => ({ c, weave, with: w, size });

// eras: to 1915, 1935, 1950, 1966, 1980, 1992, and after
const BOSS: W[][] = [
  [['#2c2a30'], ['#35302c', 'herring', '#6a5c4c'], ['#26303c'], ['#3c2c26']],
  [['#27344b', 'chalk', '#aab4c2'], ['#3a3638', 'herring', '#77706c'], ['#4a3026', 'pin', '#b58a63'], ['#2d3b35', 'chalk', '#9fae9c'], ['#55504e', 'chalk', '#c9c1b2'], ['#3d2430', 'pin', '#b28a8f']],
  [['#22304a', 'chalk', '#c3cad4'], ['#4b4f58', 'chalk', '#cfcabd'], ['#54382a', 'chalk', '#cba27a'], ['#2c2a2f', 'pin', '#b9b2a4'], ['#37453c', 'pin', '#a9b59c'], ['#6a6158', 'chalk', '#ddd2bb'], ['#4c2530', 'pin', '#c89a94'], ['#3b4f6b', 'pin', '#c2cedb']],
  [['#25272e'], ['#3a4657', 'herring', '#6c7d90'], ['#6a6c70', 'herring', '#93959a'], ['#2f3f3b'], ['#4f3a30'], ['#1f2c44'], ['#59606b', 'pin', '#a9b0b8']],
  [['#6b2b2d'], ['#a98254'], ['#41637c'], ['#5a3a28', 'pin', '#c99a66'], ['#55603f'], ['#2a2b33', 'chalk', '#9b9da6'], ['#d8c7a0'], ['#573a52']],
  [['#26304c', 'chalk', '#aeb9cd'], ['#5c6068', 'pin', '#b9bcc2'], ['#232428'], ['#3a3034', 'chalk', '#b08c8c'], ['#6e6a62', 'check', '#8a857a'], ['#2f4a63', 'pin', '#a9c0d2']],
  [['#212228'], ['#2b364b'], ['#4a4746'], ['#3c2c2a'], ['#5d6066', 'pin', '#8f9299'], ['#2d3a38'], ['#6e5f4d']],
];
const SUIT: W[][] = [
  [['#4b4038'], ['#38424c'], ['#5a4a35', 'tweed', '#a58a5c'], ['#3a3a3c']],
  [['#6b5236', 'herring', '#9a7b52'], ['#4f5a64'], ['#5d5a3e', 'tweed', '#9c9562'], ['#74452f'], ['#3a4a5f', 'pin', '#9fb0c0'], ['#7f7564']],
  [['#7a5a3a', 'pin', '#c8a679'], ['#55697c', 'chalk', '#bfcbd2'], ['#67694a', 'herring', '#949770'], ['#8a7a63'], ['#4a4f63'], ['#7c3f33'], ['#9a8262', 'check', '#7a6246']],
  [['#4a5a6b'], ['#77777a'], ['#6d5840', 'tweed', '#a98d62'], ['#3f5549'], ['#8c8271'], ['#33405a']],
  [['#8a5a34'], ['#b0935f', 'check', '#8a6c3e'], ['#4f6f74'], ['#71382f'], ['#6b7448'], ['#c2a878'], ['#3d5570', 'pin', '#a7bccb']],
  [['#3f4a63', 'pin', '#9aa6bd'], ['#6f7278'], ['#7b6a52', 'check', '#9c8968'], ['#55374a'], ['#8d8472'], ['#3a5560']],
  [['#3b4251'], ['#67625a'], ['#5a4a3c'], ['#49525a', 'pin', '#8c969e'], ['#7c7566'], ['#2e3c4f']],
];
const LOUD: W[] = [['#a2492e', 'check', '#d98a4a'], ['#b38a3a', 'check', '#7c5a24'], ['#3d6f6b', 'herring', '#6aa097'], ['#7c3040'], ['#5e7a48', 'check', '#8ca66b'], ['#c08a5a', 'tweed', '#8a5a34'], ['#416a8f'], ['#3f5f7a', 'check', '#7f9fb0'], ['#c9b48a', 'check', '#9c5f3a']];
const TIES: W[][] = [
  [['#5b1f2a'], ['#22324f'], ['#2f4f3f'], ['#3a2c3a']],
  [['#8c2433', 'rep', '#d9b25a'], ['#1f4a5f', 'dots', '#d8c8a0'], ['#5c6a2e', 'rep', '#c9b06a'], ['#a5552a'], ['#4a2f58', 'dots', '#c7a9bf'], ['#223a66', 'rep', '#b3302a']],
  [['#b3302a', 'dots', '#f1dfae'], ['#1f6b6a', 'floral', '#e6b95a'], ['#c98a2a', 'rep', '#6d1f2b'], ['#6d1f2b', 'paisley', '#d9a63a'], ['#2f5d8c', 'rep', '#e9dcb8'], ['#7c3f6a', 'floral', '#e0b28a'], ['#3f6b3a', 'dots', '#e6d08a'], ['#d2622f', 'rep', '#2b2f45']],
  [['#1f2a3c'], ['#7a2430', 'rep', '#c9b88a'], ['#2f4f6f', 'rep', '#a9bccb'], ['#1d1d22'], ['#4c5b3a', 'dots', '#c9c08a'], ['#a33f2c']],
  [['#c2622a', 'paisley', '#f0c46a'], ['#7a2040', 'stripe', '#d98a7a'], ['#d9a63a', 'stripe', '#7c4a1f'], ['#3f6f5a', 'paisley', '#d9c27a'], ['#2f5f8f', 'dots', '#f3e3b8'], ['#8a3a2a', 'stripe', '#e8c98a']],
  [['#c02834'], ['#d9a93c', 'dots', '#7a2430'], ['#2a4f8f', 'rep', '#d8c9a0'], ['#7a2a4a', 'paisley', '#d9a0a0'], ['#b04a7a'], ['#3f7a72', 'dots', '#e6dcb8']],
  [['#9c1b33'], ['#3c5f8f', 'rep', '#c3cedb'], ['#6a5a9a'], ['#2b2b33'], ['#b8862f', 'scales', '#7c5a1f'], ['#4a7a6a', 'dots', '#d7e0cf']],
];
const SHIRT = ['#f7efdc', '#f7efdc', '#f4ecda', '#cfdbe2', '#e9dcc0', '#dfe3e0', '#ecd0c4'];
const BOLD: W[] = [['#8c2f3a'], ['#2f6f74'], ['#c98f3a'], ['#3b3f5f'], ['#5f7a3f'], ['#a34f2c']];
const LEATHER = ['#3a2a24', '#2a2628', '#5b3722', '#6e4a2c', '#2f2c33', '#7a3a26'];
const WORK: W[] = [['#4f6f8c'], ['#6e88a0'], ['#a8342c', 'tartan', '#e6c98a'], ['#7d7a52'], ['#b59a6a'], ['#3f6a52', 'tartan', '#d8b45a'], ['#8a6a4a'], ['#5a6268'], ['#c27a3a', 'tartan', '#3a2f3a']];
const TRACK: W[] = [['#8c1f2c', , '#f3ead6'], ['#1f3a6b', , '#f3ead6'], ['#1f5f4a', , '#f0e2b8'], ['#26262c', , '#d9a63a'], ['#3f7fa0', , '#f6ecd4'], ['#6a2f5f', , '#f3ead6']];
const HOOD = ['#8f8d8a', '#7a2a2a', '#2f3b55', '#3c5a46', '#33313a', '#a37a3a', '#4c6a80'];
const LADY: W[][] = [
  [['#4a3350'], ['#2f4a48'], ['#6b2f3a'], ['#37435c'], ['#7a6248']],
  [['#1f6f6a', 'beads', '#d9c27a'], ['#c2553c'], ['#2a2530', 'beads', '#d8b25a'], ['#c9a04a', 'scales', '#fbe8b0'], ['#7c3a6a'], ['#3f7a58', 'beads', '#cfe0b8'], ['#a8283a', 'beads', '#f0b8a0']],
  [['#7a1f30'], ['#1f5a63'], ['#3d3a6a'], ['#a8452f', 'floral', '#f0c98a'], ['#2f5a3f'], ['#8c5a8a'], ['#232028'], ['#c08a8a']],
  [['#c43c44'], ['#2f7f8c'], ['#1f2a44', 'dots', '#f3ead6'], ['#d98a8f'], ['#e0b84a'], ['#4f7a4a'], ['#6a3f7a'], ['#25222a']],
  [['#e0702f'], ['#cf4a7a'], ['#2f9a98'], ['#d9a12f', 'paisley', '#8c3a1f'], ['#8a3a2a', 'floral', '#e8b86a'], ['#5f8a3a'], ['#7a3f8a']],
  [['#1f4fa0'], ['#c8204a'], ['#1f7a52'], ['#7a2a7c'], ['#25242c', 'dots', '#f3ead6'], ['#d9a92f'], ['#c0396a']],
  [['#24232a'], ['#6d1f2f'], ['#3c5566'], ['#4f6a52'], ['#8a5a6a'], ['#b08a5a'], ['#2f3f6a']],
];
const PLAIN: W[][] = [
  [['#6a5a6a'], ['#5f6a5a'], ['#7a5a48']],
  [['#8a5a6a', 'dots', '#f0dfc8'], ['#4f6f80', 'dots', '#efe3c8'], ['#a8683f', 'floral', '#f0d6a0'], ['#6a7a4a', 'dots', '#f0e4c0']],
  [['#a84f4a', 'floral', '#f3dcb0'], ['#5a7a8f', 'knit'], ['#8a7a3f', 'knit'], ['#6a4f6f', 'floral', '#e0b8b0'], ['#4f7a62', 'knit'], ['#b0784a', 'check', '#7a4a2a']],
  [['#c9605a', 'knit'], ['#5f93a8', 'knit'], ['#d0a24a', 'knit'], ['#7a9a6a', 'check', '#f0e6c8'], ['#a86f8f', 'knit'], ['#4a5f8a', 'dots', '#f0e6c8']],
  [['#b5562f'], ['#c99a3a'], ['#6f7f3a'], ['#4f7f8f'], ['#8a4a5f'], ['#a8703f', 'stripe', '#e8cf9a']],
  [['#c25a7a'], ['#4f7fb0'], ['#5fa08a'], ['#8a6ab0'], ['#d9904a'], ['#e0d4b8', 'stripe', '#c05a5a']],
  [['#7f8f9a'], ['#9a4f4f'], ['#5f7a6a'], ['#4f4f5f'], ['#b08a6a'], ['#3f6f8f']],
];
const BLOUSE = ['#f7efdc', '#f3e2cc', '#d8e0e0', '#f0d0c8', '#e6dfb8', '#d5dcc4'];
const KID: W[] = [['#b5493a'], ['#4f7f9a'], ['#d9a63a'], ['#5f8a5a'], ['#7a5a8a'], ['#cf7a4a'], ['#3f5f8f', 'stripe', '#efe3c8'], ['#a83f4a', 'stripe', '#efe3c8']];
const HATS = ['#4a4a50', '#6e4f35', '#8c7a60', '#4b5a4b', '#3a475d', '#b5a586', '#a87a4c', '#5e3a30', '#77716a'];

/** What he has on, in cloth. `era` is which of the seven cuts it is. */
export function wardrobeOf(o: Of, era: number): Wardrobe {
  const r = o.r, of = <T,>(list: T[], i: number): T => list[Math.floor(r(i) * 0.9999 * list.length)], d = o.dress;
  const boss = d === 'boss', w: Wardrobe = {};
  let coat = boss ? cl(of(BOSS[era], 620)) : d === 'sport' && (era === 3 || r(621) < 0.3) ? cl(of(LOUD, 622)) : cl(of(SUIT[era], 620));
  let tie = cl(of(TIES[era], 623)), shirt = of(SHIRT, 624);
  if (d === 'agent') { coat = cl(([['#2c3038'], ['#3a3d42'], ['#28344a'], ['#3d3a38']] as W[])[Math.floor(r(620) * 4)]); tie = cl(([['#3a1f28'], ['#1f2a3c'], ['#2a2a30']] as W[])[Math.floor(r(623) * 3)]); shirt = SHIRT[0]; }
  if (d === 'detective' && (era === 2 || era === 3) && r(70) < 0.4) coat = { c: '#bd9c67' };
  if (d === 'press' || (d === 'detective' && coat.c !== '#bd9c67')) coat = cl(of([['#8a6a42', 'tweed', '#c9a877'], ['#6f6a4a', 'check', '#9a9468'], ['#7c5640', 'herring', '#a98063'], ['#5f6b70', 'tweed', '#9fa8a8'], ['#9a8058', 'check', '#6f5636']] as W[], 620));
  if (d === 'uniform') { const grey = r(620) < 0.12; coat = { c: grey ? '#5a6470' : era < 4 ? '#27375a' : '#2c3f66' }; tie = { c: '#1a2030' }; w.shirt2 = { c: era >= 4 ? '#8fa9c4' : '#24324f' }; shirt = '#9db5cb'; w.hat = coat; w.band = { c: '#191c28' }; }
  if (d === 'prison') { coat = o.st < 1935 && o.male ? { c: '#e6dcc4', weave: 'stripe', with: '#3a3a42', size: 1.25, angle: 90 } : o.year < 1968 ? { c: '#8f9a9c' } : o.year < 1986 ? { c: '#7d93a8' } : { c: '#dc7a2c' }; }
  if (!o.adult || d === 'child') coat = cl(of(KID, 620));
  if (d === 'street' || d === 'sport' || d === 'work') {
    if (era >= 5 || (d === 'work' && era >= 4)) coat = d === 'work' || r(70) >= 0.55 ? coat : cl(of(TRACK, 625));
  }
  const darker = (k = 0.14): Worn => ({ ...coat, c: dark(coat.c, k) });
  w.coat = coat; w.lapelL = { ...coat, c: light(coat.c, 0.09) }; w.lapelR = darker(0.16);
  w.vest = r(626) < (boss ? 0.55 : 0.4) ? darker(0.1) : { c: ['#8a2f35', '#b08a4a', '#4a5f5a', '#a89a84', '#3c3a4a', '#7a5a3a'][Math.floor(r(627) * 6)], weave: d === 'street' || d === 'clerk' ? (r(628) < 0.5 ? 'tweed' : 'check') : undefined };
  w.shirt = boss && r(629) < 0.22 && era > 0 ? { c: ['#a9c0d4', '#d9b5a8', '#c9d2b8'][Math.floor(r(630) * 3)], weave: 'pin', with: '#f9f2e2' } : !boss && r(629) < 0.25 && era > 0 ? { c: shirt, weave: 'pin', with: ['#7f93a8', '#a86a5a', '#8a8a6a'][Math.floor(r(630) * 3)] } : { c: shirt };
  w.collar = boss && r(631) < 0.5 ? { c: '#fbf5e6' } : { c: light(shirt, 0.2) };
  w.shirt2 ??= d === 'work' ? cl(of(WORK, 632)) : d === 'sport' && era === 4 ? cl(of([['#c98a3a', 'paisley', '#7a2f2a'], ['#3f7f86', 'floral', '#f0cf8a'], ['#8a2f3f', 'stripe', '#e8b88a'], ['#d9b98a', 'dots', '#7a3a2a'], ['#5f4a8a', 'paisley', '#d9a8b8']] as W[], 632)) : cl(of(BOLD, 632));
  w.tie = tie;
  w.square = { c: [tie.with ?? '#f6ecd4', '#fbf6ea', '#c9404a', '#e0b04a', '#a9c4d4'][Math.floor(r(633) * 5)] };
  w.leather = { c: of(LEATHER, 634) };
  w.trim = d === 'priest' ? { c: '#8c1f34' } : { c: dark(coat.c, 0.3) };
  w.braces = { c: ['#a8342c', '#4a3526', '#c29a4a', '#2f4a5f', '#6a6a3a'][Math.floor(r(635) * 5)] };
  w.metal = { c: '#e0b44a' }; w.badge = { c: r(636) < 0.6 ? '#e3b94e' : '#d3d8da' }; w.pearl = { c: '#fdf6e6' }; w.card = { c: '#f3e9d0' };
  w.scarf = { c: ['#b3302a', '#2f5f8c', '#d09a3a', '#4f6f3f'][Math.floor(r(637) * 4)] };
  w.gown = { c: o.mourning ? '#25212a' : '#2a2530' };
  w.fur = { c: ['#7a4f32', '#c0a07a', '#4a3a38', '#a8a098', '#e4d6bc'][Math.floor(r(638) * 5)], weave: 'fur' };
  // a hat goes with the coat, or nearly
  const tone = r(639) < 0.4 && !boss ? of(HATS, 640) : r(641) < 0.5 ? blend(coat.c, '#8a7a68', 0.3) : of(HATS, 640);
  w.hat ??= o.male ? (d === 'work' || d === 'street' ? cl(of([['#7a6a52', 'check', '#4f4232'], ['#5f6468', 'herring', '#8f9698'], ['#6e5038', 'tweed', '#b09068'], ['#4f5a48', 'check', '#7f8a6a'], ['#8a7f70', 'herring', '#5f564a']] as W[], 642)) : { c: luma(tone) < 0.2 ? light(tone, 0.16) : tone }) : { c: '#000000' };
  if (!o.male) {
    const list = d === 'lady' ? LADY[era] : d === 'office' ? [...SUIT[era], ...LADY[era].filter((x) => !x[1])] : PLAIN[era];
    const gown = d === 'child' ? cl(of([['#d98a8a', 'dots', '#fbf0dc'], ['#7fa9b8', 'check', '#f3ead2'], ['#e0bb5a', 'dots', '#fbf3dc'], ['#8fae7a', 'check', '#f6eed6'], ['#b58ab0']] as W[], 643)) : cl(of(list, 643));
    w.dress = gown; w.blouse = { c: of(BLOUSE, 644) };
    w.hat = { c: r(645) < 0.45 ? light(gown.c, 0.1) : ['#7a2f3a', '#3f4f5f', '#b58a4f', '#4f6a52', '#3a3038', '#c98a7a'][Math.floor(r(646) * 6)] };
  } else w.dress = coat;
  w.blouse ??= { c: of(['#f3e9d2', '#dfe5e2', '#ead9b8'], 644) };
  w.hatTop = { ...w.hat, c: dark(w.hat.c, 0.14) };
  w.band ??= { c: luma(w.hat.c) < 0.3 ? '#1d191c' : r(647) < 0.3 ? (tie.c) : dark(w.hat.c, 0.62) };
  return w;
}

// ---------------------------------------------------------------- the paper behind him

const ROOMS: Partial<Record<Dress, string[]>> = {
  boss: ['#9a5446', '#57705f', '#a07a45', '#5d7686', '#7c5a72'], suit: ['#b08f58', '#7c9079', '#7f97a3', '#b3785c', '#9c7f93'], sport: ['#ba8440', '#5f8a86', '#aa634c', '#8b7896'],
  street: ['#b67c5f', '#a3947b', '#7c96a3'], uniform: ['#b3866a', '#a99c82', '#92a0a0'], work: ['#98b3b5', '#d2ae76', '#b9a684'], agent: ['#8d9f9c', '#ad9c7a', '#7c90a6'], detective: ['#9a9a78', '#b08c64', '#7c90a0'],
  press: ['#b89c62', '#8ca48c', '#ad8570'], clerk: ['#b89c62', '#8ca48c', '#ad8570', '#8a9aa8'], office: ['#b89c62', '#8ca48c', '#ad8570', '#8a9aa8'], robe: ['#8c6a4c', '#647a6a'], priest: ['#8f86a8', '#a88d5a', '#6f8f98'], prison: ['#9ba49c', '#a3a08e'],
  lady: ['#bd8c87', '#8daba1', '#a794b2', '#c9a55f', '#7f9fb0'], plain: ['#cba67e', '#a9ba93', '#ca9d94', '#9cb5bf', '#d5bd84'], child: ['#a9bf9a', '#d9b878', '#9fc0c8', '#d6a290'],
};
const far = (a: string, b: string) => { const p = (c: string, i: number) => parseInt(c.slice(i, i + 2), 16); return Math.abs(p(a, 1) - p(b, 1)) + Math.abs(p(a, 3) - p(b, 3)) + Math.abs(p(a, 5) - p(b, 5)); };
/** The colour of the wall, which is never the colour of his coat or his hair. */
export function roomOf(d: Dress, coat: string, hair: string, r: number): string {
  const list = ROOMS[d] ?? ROOMS.plain!, n = list.length, s = Math.floor(r * 0.9999 * n);
  for (let i = 0; i < n; i++) { const c = list[(s + i) % n]; if (far(c, coat) > 105 && far(c, hair) > 105) return c; }
  return list[s];
}
/** Things in a room, each of its own colour and all of them a little dusty. */
export const BITS = ['#a34a38', '#d0a04a', '#4f7a72', '#3f5876', '#8a5a3a', '#d9c69a', '#6a7a46', '#7a4a66'];
export { blend, C, dark, light, luma };
