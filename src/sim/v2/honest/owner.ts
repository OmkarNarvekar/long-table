// A shop that belongs to somebody who isn't a shopkeeper. Any family can own one. He never stands behind the counter, so somebody has to run
// it, and nobody thinks of him as an honest man because of it. The shop itself is the same as anybody else's.
import { He, nm } from '../../text';
import { age } from '../../world';
import { acts, cap, era, free, me, offers, P, skill, type World, type Z } from '../kit';
import { fresh } from './fresh';
import { liveTrades, open } from './shop';
import { did, honestOf } from './state';
import type { ShopV2 } from './types';

const PRICE = 900;
/** Whoever in the family would do it best, and isn't in the other trade. If there's nobody, somebody who works there. */
export function minder(w: World, s: ShopV2) {
  const p = me(w), busy = new Set(honestOf(w)!.shops.map((x) => x.keeper)), good = (id: number) => { const q = P(w, id)!; return skill(q, 'presence') + skill(q, 'acumen'); };
  const kin = Object.values(w.people).filter((q) => q.id !== p.id && q.houseId === p.houseId && q.outfitId === null && free(w, q) && age(w, q) >= 20 && age(w, q) < 68 && !busy.has(q.id)).map((q) => q.id);
  s.keeper = [...kin, ...s.hands.map((h) => h.id)].sort((a, b) => good(b) - good(a))[0]; return P(w, s.keeper);
}
acts('ho', {
  first: { label: 'Buy an honest shop', hint: 'One that opens in the morning and sells something.', hours: 3, price: (z) => era(z.w, PRICE),
    tip: 'A real business, with its own people, prices and books. It takes about a year to find its feet. What it earns is clean, and it goes on earning when you can\'t.', can: (z) => (honestOf(z.w)?.shops.length ? '' : undefined),
    subs: (z) => { const home = z.w.hoods[z.me.hood]; return liveTrades(z.w).filter((t) => (t.to ?? 9999) > 1960 || t.starter).slice(0, 9).map((t) => ({ key: t.key, label: t.label, hint: `In ${home.name}. It needs ${t.hands} to run it.` })); },
    run: (z, _t, a) => { const { w } = z; if (!honestOf(w)) z.v.honest = { ...fresh(w), over: w.day, owner: true }; const s = open(z.c, a, z.me.hood), p = minder(w, s); did(w, 'Bought a shop, and meant it.'); return `${cap(s.name)} is yours. ${p ? `${nm(p)} is going to run it. ${He(p)} asked you twice if there was anything that you weren't saying` : 'Nobody is running it yet'}.`; } },
});
/** What somebody without a shop sees where the shop would be. */
export const doorway = (z: Z) => ({ none: true as const, acts: offers(z, 0, 'ho.first') });
