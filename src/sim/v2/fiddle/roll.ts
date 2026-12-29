// Somebody on the payroll who doesn't work there. They can say where their money comes from, and a judge can be told that they've got a job.
// The people who do work there see the envelope being filled every Friday.
import { He, he, his, nm } from '../../text';
import { remember } from '../../world';
import { acts, era, free, isAlive, lim, me, members, mine, P, type World, type Z } from '../kit';
import { sums } from '../honest/shop';
import { did, honestOf, jotShop, shopAt } from '../honest/state';
import type { ShopV2 } from '../honest/types';
import { cheated, fiddleNow, fiddleOf, type Fiddle } from './kit';

const on = (w: World, s: ShopV2) => (fiddleOf(w)?.roll ?? []).filter((r) => r.shop === s.id);
const wage = (w: World, s: ShopV2) => Math.max(18, sums(w, s).wages / Math.max(1, s.hands.length));
/** Whoever would like to have a job. */
const wants = (w: World) => { const o = mine(w), had = new Set((fiddleOf(w)?.roll ?? []).map((r) => r.id)); return o ? members(w, o).filter((p) => p.id !== me(w).id && !had.has(p.id) && isAlive(p)).sort((a, b) => (b.heat ?? 0) - (a.heat ?? 0)).slice(0, 6) : []; };
acts('fp', {
  add: { label: 'Put one of your own on the payroll', hint: 'He wouldn\'t have to come in.', hours: 1, tip: 'It costs you a wage every month. Whoever it is can explain what they\'ve got, the police find them less interesting, and they remember who did it. The people who really work there will notice.', can: (z, t) => { const s = shopAt(z.w, t); return !s || !mine(z.w) ? '' : on(z.w, s).length >= 3 ? 'There are already more names on the list than aprons.' : wants(z.w).length ? undefined : ''; },
    subs: (z) => wants(z.w).map((p) => ({ key: String(p.id), label: nm(p), hint: (p.heat ?? 0) > 40 ? 'The police know what he looks like. This would help.' : 'He has never had a job that anybody could telephone.' })),
    run: (z, t, a) => { const p = P(z.w, Number(a)), s = shopAt(z.w, t); if (!p || !s) return ''; fiddleNow(z.w).roll.push({ id: p.id, shop: s.id, since: z.w.day }); cheated(z.w, 'roll'); remember(z.w, p.id, z.me.id, { kind: 'debt', act: 'v2_f_job', w: 16 }); did(z.w, `Put ${nm(p)} on the payroll at ${s.name}.`, { crossed: true, knows: p.id }); return `${nm(p)} came in to see where ${he(p)} worked. ${He(p)} stood in the middle of the floor for a while. Then ${he(p)} asked if ${he(p)} got one of the hats.`; } },
  off: { label: 'Take somebody off the payroll', hint: 'They\'ll have to think of something else to say.', can: (z, t) => { const s = shopAt(z.w, t); return s && on(z.w, s).length ? undefined : ''; }, subs: (z, t) => on(z.w, shopAt(z.w, t)!).map((r) => ({ key: String(r.id), label: nm(P(z.w, r.id)!), hint: '' })), run: (z, _t, a) => { const f = fiddleNow(z.w), p = P(z.w, Number(a)); f.roll = f.roll.filter((r) => r.id !== Number(a)); return p ? `${nm(p)} was rather hurt. ${He(p)} had told ${his(p)} mother about it.` : ''; } },
});
export const ROLL: Fiddle = {
  key: 'roll', label: 'Pay somebody who doesn\'t work there', gets: 'One of your own can say where their money comes from', pays: 'You do, every Friday. The ones who do work there can count.', acts: ['fp.add', 'fp.off'],
  lift: (w, s) => { const n = on(w, s).length; return n ? { t: n === 1 ? 'Somebody who doesn\'t come in' : `${n} people who don't come in`, l: { cost: wage(w, s) * n } } : undefined; }, now: (z, s) => { const l = on(z.w, s).map((r) => P(z.w, r.id)).filter((p) => isAlive(p)); return l.length ? `${l.map((p) => p!.first).join(', ').replace(/, ([^,]*)$/, ' and $1')} ${l.length > 1 ? 'are' : 'is'} on the list` : undefined; },
  month: ({ w, rng }) => { const f = fiddleOf(w); if (!f?.roll.length) return; f.roll = f.roll.filter((r) => isAlive(P(w, r.id)) && shopAt(w, r.shop)); for (const r of f.roll) { const p = P(w, r.id)!, s = shopAt(w, r.shop)!; if (free(w, p)) p.heat = Math.max(0, (p.heat ?? 0) - 2.2); for (const h of s.hands) h.glad = lim(h.glad - 0.5); if (rng.chance(0.03) && s.hands.length) jotShop(w, `${p.first} came in on Friday for ${his(p)} envelope. ${P(w, s.hands[0].id)?.first ?? 'Somebody'} held the door for ${his(p) === 'his' ? 'him' : 'her'}, and then counted ${his(p) === 'his' ? 'his' : 'her'} own.`.replace(/counted (his|her) own/, 'went back to work')); } },
  keep: (w) => (fiddleOf(w)?.roll ?? []).map((r) => r.id),
};
void era; void honestOf; void ((_z: Z) => 0);
