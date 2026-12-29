// The Back Room's levers for what he owns.
import type { CheatDef } from '../cheats';
import { era, me, pay, type Z } from '../kit';
import { WANT_CARDS, ADMIRE, WHOSE } from './cards';
import { director } from '../../director';
import { somebody } from '../../somebody';
import { dealers, restock } from './dealers';
import { add, def, ownOf, wearing } from './state';
import { spent } from './show';
import { heard, taxed } from './own';

const bring = (z: Z, x: Parameters<typeof director.office.fill>[1]) => { const cast = director.office.fill(z.c, x); if (!cast) return false; const n = z.w.pending.length; director.bring(z.c, x.id, cast, true); return z.w.pending.length > n; };
export const ownLevers: { key: string; label: string; tip: string; cheats: Record<string, CheatDef> } = {
  key: 'own', label: 'WHAT YOU OWN', tip: 'The page called What You Own: things, the house, and what people make of it.', cheats: {
    ownmoney: { label: 'Something to spend', hint: 'Enough for a house, with something left to put in it.', run: (z) => { pay(z.w, era(z.w, 9000), 'found under a floor'); return 'Nobody saw you find it.'; } },
    dress: { label: 'Dressed by somebody who knows', hint: 'A good coat, a good watch and a car. None of it explained.', run: (z) => { for (const k of ['camel', z.me.sex === 'f' ? 'silkdress' : 'made', 'gold']) if (!ownOf(z.w).things.some((x) => x.k === k)) { add(z.w, k, { on: true, say: 'It was hanging up when you woke.' }); spent(z.w, era(z.w, 110)); } return 'They were on the back of the door.'; } },
    lots: { label: 'New stock everywhere', hint: 'All six shops have had a delivery.', run: (z) => { dealers(z.c); for (const k of Object.keys(ownOf(z.w).dealers)) { ownOf(z.w).dealers[k].good = 80; restock(z.c, k); } return 'They\'ve all sent a boy round.'; } },
    stolen: { label: 'A watch that was somebody\'s', hint: 'You\'re wearing it. The owner is still looking for it.', run: (z) => { const q = somebody(z.c, { age: [25, 75] }, {}); if (!q) return 'Nobody has lost one.'; add(z.w, 'lid', { on: true, whose: q.id, say: 'You don\'t remember where it came from.' }); return bring(z, WHOSE) ? 'You\'ll meet them on the tram.' : 'It loses a minute a day.'; } },
    old: { label: 'Make it three generations old', hint: 'Whatever you\'ve got on has been in the family for ever.', can: (z) => (wearing(z.w).some((x) => def(x).show >= 3) ? undefined : 'You\'ve got nothing on that anybody would keep.'), run: (z) => { const kin = [z.me.father, z.me.mother].filter((n): n is number => n !== undefined); for (const x of wearing(z.w)) if (def(x).show >= 3) x.had = [...kin, z.me.id]; return 'There are names in it.'; } },
    tax: { label: 'The tax office', hint: 'Somebody has been adding you up.', run: (z) => { if (ownOf(z.w).loud < era(z.w, 300)) ownOf(z.w).loud = era(z.w, 900); return taxed(z.c) ? 'There\'s somebody downstairs with a cold.' : 'They\'re at lunch.'; } },
    ask: { label: 'Somebody at home would like something', hint: 'Whoever has something to ask for.', run: (z) => (z.rng.shuffle([...WANT_CARDS, ADMIRE]).some((x) => bring(z, x)) ? 'They\'re in the kitchen.' : 'They\'ve got everything they want, today.') },
    talk: { label: 'Hear what they\'re saying', hint: 'Five people, about you.', run: (z) => { heard(z.c, 5); return me(z.w) ? 'It\'s on the page.' : ''; } },
  },
};
