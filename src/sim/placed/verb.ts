// The same thing from somebody's own file: put him in, or give him a hand if he's in already. The rest of it is on Seats of Power.
import { VERBS, type Ap, type AX } from '../approaches';
import { isInside } from '../world';
import { He, he, him } from '../text';
import { alreadyIn, blockFor, feeFor, full, takeUp, takeUpBlock } from './climb';
import { begin } from './cmds';
import { LADDER_KEYS, LADDERS } from './data';
import { money, placedAs, short, warmth } from './kit';

const into = (x: AX) => alreadyIn(x.w, x.t);
const could = (x: AX) => !isInside(x.w, x.t) && x.t.rank !== 'boss' && x.a >= 17 && x.a <= 60 && !placedAs(x.w, x.t.id) && (x.t.outfitId === null || x.t.outfitId === x.pl.outfitId) && (x.kin || warmth(x.w, x.t) >= 28);

VERBS.push({
  key: 'putin', group: 'kind', hours: 2, label: (x) => (into(x) ? 'Give {him} a hand up' : 'Put {him} in the system'),
  hint: (x) => { const at = into(x); return at ? `${He(x.t)}’s ${LADDERS[at.path].rungs[at.rung].is}. ${He(x.t)} could be more than that, with somebody behind ${him(x.t)}.` : 'The police, the courts, City Hall, a union, a newspaper or the prisons. Somebody of yours could be in any of them.'; },
  show: (x) => could(x) && (!!into(x) || LADDER_KEYS.some((k) => !blockFor(x.w, x.t, k))),
  block: (x) => (into(x) ? takeUpBlock(x.w, x.t) : full(x.w)), flat: true,
  opts: [
    { key: 'take', label: 'See that {he} gets on', hint: '{He}’d be one of yours from now on, and you’d find {him} with the others on Seats of Power.', show: (x) => !!into(x), run: (c, x) => (takeUp(c, x.t) ? `You told ${him(x.t)} that somebody was going to get on, and that it might as well be somebody you’d have to dinner. ${He(x.t)} looked behind ${him(x.t)}, to see who ${he(x.t)} was standing in front of.` : 'The moment for that has gone.') },
    ...LADDER_KEYS.map((k): Ap => ({
      key: k, label: (x) => `${LADDERS[k].label} (${money(feeFor(x.w, k))})`, hint: LADDERS[k].tip,
      show: (x) => !into(x) && !blockFor(x.w, x.t, k), block: (x) => short(x.w, feeFor(x.w, k)), run: (c, x) => begin(c, x.t.id, k, 'fee'),
    })),
  ],
});
