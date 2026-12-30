// Every way of cheating in business, and who pays. This file only knows that there are some: each of them is an object in a file of its own.
import { director } from '../../director';
import { Caller } from '../../directors/caller';
import { addDraw, addLift } from '../honest/shop';
import { honestOf, shopAt } from '../honest/state';
import { addToPage } from '../honest/view';
import type { ShopV2 } from '../honest/types';
import { free, me, offers, type Part, type Z } from '../kit';
import { FIRE, NIGHT, VISIT, visits } from './fire';
import { HOT, NUMBERS } from './hot';
import { fiddleOf, type Fiddle } from './kit';
import { NINE, RING, ringView } from './ring';
import { ROLL } from './roll';
import { DELEGATE, STRIKE } from './strike';
import { ORDERS, STRIP } from './strip';
import { SACKS, TILL, wireTill } from './till';

export const FIDDLES: Fiddle[] = [RING, HOT, TILL, ROLL, STRIKE, FIRE, STRIP];

/** Whoever comes in about any of them. */
export const FIDDLE_CALLS = new Caller('whoever pays for the cheating', { offers: (c) => (fiddleOf(c.w) && honestOf(c.w)?.shops.length && free(c.w, me(c.w)) ? FIDDLES.flatMap((f) => f.calls?.(c) ?? []) : []) });

export const fiddleView = (z: Z, s: ShopV2) => {
  const ring = ringView(z, s);
  return { rows: FIDDLES.map((f) => ({ key: f.key, label: f.label, gets: f.gets, pays: f.pays, now: f.now?.(z, s), acts: offers(z, s.id, ...f.acts) })).filter((r) => r.now || r.acts.length), ring: ring && { ...ring, bakers: ring.bakers.map((b) => ({ ...b, acts: offers(z, b.id, 'fr.send', 'fr.deal') })) } };
};
export const fiddle: Part = {
  key: 'fiddle',
  wire: () => {
    director.add(NINE, NUMBERS, DELEGATE, NIGHT, VISIT, ORDERS, SACKS); director.hire(FIDDLE_CALLS); wireTill(); addToPage((z, s) => ({ other: fiddleView(z, s) }));
    for (const f of FIDDLES) { if (f.lift) addLift({ t: (w, s) => f.lift!(w, s)?.t ?? '', of: (w, s) => { const x = f.lift!(w, s); return x ? [x.l] : []; } }); if (f.draw) addDraw((w, s) => { const x = f.draw!(w, s); return x ? [x] : []; }); }
  },
  day: visits,
  month: (c) => { if (!fiddleOf(c.w) || !honestOf(c.w)?.shops.length) return; if (!free(c.w, me(c.w)) && !c.w.player.auto) return; for (const f of FIDDLES) f.month?.(c); },
  keep: (w) => FIDDLES.flatMap((f) => f.keep?.(w) ?? []),
};
void shopAt;
