// Dinners where it matters who sits by whom. It knows no story: whoever wants one opens it (openPeace, openMountain) and looks at how it went.
import { bumpGen } from '../../world';
import { free, me, type Ctx, type Part } from '../kit';
import { dinnerOf, dining, bySense, sit, stand } from './kit';
import * as mountain from './mountain';
import * as peace from './peace';
import { dinnerView } from './view';

type Press = { do: 'sit'; id: number; chair: number } | { do: 'stand'; id: number } | { do: 'doors' | 'close' | 'auto' | 'on' | 'sense' } | { do: peace.Move; id?: number } | { do: 'put'; first: number; left: boolean };
function press(c: Ctx, a: Press): string {
  const d = dinnerOf(c.w); if (!d || !dining(c.w)) return '';
  if (a.do === 'sit') sit(d, a.id, a.chair); else if (a.do === 'stand') stand(d, a.id); else if (a.do === 'sense') { if (d.stage === 'seats') bySense(c.w, d); }
  else if (a.do === 'doors') { if (d.peace) peace.sitDownToEat(c); else mountain.shutDoor(c); }
  else if (a.do === 'auto') { if (d.peace) peace.byItself(c); else mountain.byItself(c); }
  else if (a.do === 'close') { if (d.stage === 'over') d.end = d.how ?? 'broke'; }
  else if (a.do === 'on') mountain.goOn(c); else if (a.do === 'put') mountain.put(c, a.first, a.left);
  else peace.course(c, a.do, 'id' in a ? a.id : undefined);
  bumpGen(c.w); return '';
}
export const dinner: Part = {
  key: 'dinner', holding: dining, pages: { dinner: (z) => dinnerView(z.c) }, commands: { dinner: (c, a) => press(c, a as Press) },
  day: (c) => { const d = dinnerOf(c.w); if (d && dining(c.w) && (c.w.player.auto || !free(c.w, me(c.w)))) { if (d.peace) peace.byItself(c); else mountain.byItself(c); } },
  begin: (c) => { delete c.w.v2!.dinner; return false; },
  keep: (w) => dinnerOf(w)?.guests.map((g) => g.id) ?? [],
};
