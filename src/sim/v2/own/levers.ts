// The Back Room's levers for what he owns.
import type { CheatDef } from '../cheats';
import { era, me, pay, type Z } from '../kit';
import { WANT_CARDS, ADMIRE, WHOSE } from './cards';
import { COPY, HORSE, LAKE, PARROT } from './cards2';
import { director } from '../../director';
import { somebody } from '../../somebody';
import { dealers, restock } from './dealers';
import { add, def, ownOf, wearing } from './state';
import { spent } from './show';
import { heard, taxed } from './own';

const bring = (z: Z, x: Parameters<typeof director.office.fill>[1]) => { const cast = director.office.fill(z.c, x); return !!cast && director.bring(z.c, x.id, cast, true); };
export const ownLevers: { key: string; label: string; tip: string; cheats: Record<string, CheatDef> } = {
  key: 'own', label: 'WHAT YOU OWN', tip: 'The page called What You Own: things, the house, and what people make of it.', cheats: {
    ownmoney: { label: 'Something to spend', hint: 'Enough for a house, with something left to put in it.', run: (z) => { pay(z.w, era(z.w, 9000), 'found under a floor'); return 'Nobody saw you find it.'; } },
    dress: { label: 'Dressed by somebody who knows', hint: 'A good coat, a good watch and a car. None of it explained.', run: (z) => { for (const k of ['camel', z.me.sex === 'f' ? 'silkdress' : 'made', 'gold']) if (!ownOf(z.w).things.some((x) => x.k === k)) { add(z.w, k, { on: true, say: 'It was hanging up when you woke.' }); spent(z.w, era(z.w, 110)); } return 'They were on the back of the door.'; } },
    several: { label: 'One of everything', hint: 'A picture, a bottle, a dog, something that races, somewhere to go, something for the work, and a present.', run: (z) => { for (const k of ['fruit', 'port', 'mongrel', 'greyhound', 'parrot', 'cabin', 'opera', 'picks', 'gloves', 'train']) add(z.w, k, { on: true, say: 'Somebody left it on the stairs.' }); return 'It took four people to carry it in.'; } },
    copy: { label: 'Your picture is a copy', hint: 'Somebody will tell you so.', run: (z) => { const x = wearing(z.w).find((y) => def(y).sort === 'art') ?? add(z.w, 'master', { on: true, say: 'It was cheap, for what it is.' }); x.fake = 1; return bring(z, COPY) ? 'They\'re standing in front of it now.' : 'Nobody has looked at it yet.'; } },
    beasts: { label: 'Something comes of what you own', hint: 'The races, the parrot, or the neighbour by the lake. You need one of them first.', run: (z) => (z.rng.shuffle([HORSE, PARROT, LAKE]).some((x) => bring(z, x)) ? 'Somebody is asking for you.' : 'You\'ve got nothing that talks, or runs, or has a lake.') },
    lots: { label: 'New stock everywhere', hint: 'Every shop has had a delivery.', run: (z) => { dealers(z.c); for (const k of Object.keys(ownOf(z.w).dealers)) { ownOf(z.w).dealers[k].good = 80; restock(z.c, k); } return 'They\'ve all sent a boy round.'; } },
    stolen: { label: 'A watch that was somebody\'s', hint: 'You\'re wearing it. The owner is still looking for it.', run: (z) => { const q = somebody(z.c, { age: [25, 75] }, {}); if (!q) return 'Nobody has lost one.'; add(z.w, 'lid', { on: true, whose: q.id, say: 'You don\'t remember where it came from.' }); return bring(z, WHOSE) ? 'You\'ll meet them on the tram.' : 'It loses a minute a day.'; } },
    old: { label: 'Make it three generations old', hint: 'Whatever you\'ve got on has been in the family for ever.', can: (z) => (wearing(z.w).some((x) => def(x).show >= 3) ? undefined : 'You\'ve got nothing on that anybody would keep.'), run: (z) => { const kin = [z.me.father, z.me.mother].filter((n): n is number => n !== undefined); for (const x of wearing(z.w)) if (def(x).show >= 3) x.had = [...kin, z.me.id]; return 'There are names in it.'; } },
    tax: { label: 'The tax office', hint: 'Somebody has been adding you up.', run: (z) => { if (ownOf(z.w).loud < era(z.w, 300)) ownOf(z.w).loud = era(z.w, 900); return taxed(z.c) ? 'There\'s somebody downstairs with a cold.' : 'They\'re at lunch.'; } },
    ask: { label: 'Somebody at home would like something', hint: 'Whoever has something to ask for.', run: (z) => (z.rng.shuffle([...WANT_CARDS, ADMIRE]).some((x) => bring(z, x)) ? 'They\'re in the kitchen.' : 'They\'ve got everything they want, today.') },
    talk: { label: 'Hear what they\'re saying', hint: 'Five people, about you.', run: (z) => { heard(z.c, 5); return me(z.w) ? 'It\'s on the page.' : ''; } },
  },
};
