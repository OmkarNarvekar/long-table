// Nights that are played by the hour, as one system of the second edition. It knows none of them by name: each is a file in `data/`.
import { bumpGen } from '../../world';
import type { Ctx, Part } from '../kit';
import { byItself, cantBeThere, choose, goHome, keeping, vigilOf, vigilView, walkOut } from './kit';

type Press = { do: 'go'; key: string } | { do: 'auto' | 'walk' | 'home' };
function press(c: Ctx, a: Press): string {
  if (!keeping(c.w)) return '';
  if (a.do === 'go') choose(c, a.key); else if (a.do === 'auto') byItself(c); else if (a.do === 'walk') walkOut(c); else if (a.do === 'home') goHome(c);
  bumpGen(c.w); return '';
}
export const vigils: Part = {
  key: 'vigils', holding: keeping, pages: { vigil: (z) => vigilView(z.c) }, commands: { vigil: (c, a) => press(c, a as Press) },
  day: (c) => { if (keeping(c.w) && cantBeThere(c.w)) { byItself(c); goHome(c); } },
  begin: (c) => { delete c.w.v2!.vigil; return false; },
  keep: (w) => { const v = vigilOf(w); return v && !v.over ? [...v.people, ...Object.values(v.x).map(Number).filter((n) => w.people[n] !== undefined)] : []; },
};
