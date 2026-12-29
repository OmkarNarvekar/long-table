// The Back Room's levers for an honest life.
import type { CheatDef } from '../cheats';
import { era, free, me, pay, yearOf, type Z } from '../kit';
import { DECK } from './data/deck';
import { STAND } from './data/stand';
import { starters } from './data/trades';
import { begin } from '../scenes/kit';
import { arrive } from './envelope';
import { fresh } from './fresh';
import { happen } from './happening';
import { raided } from './back';
import { open } from './shop';
import { first, honestOf, isHonest, named, side } from './state';
import { invite } from './table';
import type { Side } from './types';

const need = (z: Z) => (!isHonest(z.w) || !first(z.w) ? 'You don\'t live like that.' : !free(z.w, me(z.w)) ? 'Not from where you are.' : undefined);
/** What a letter is called when nobody has a part in it yet. */
const nameOf = (t: unknown, k: string) => { const one = Array.isArray(t) ? t[0] : t; return typeof one === 'string' ? one.replace(/\{[a-z.]+\}/gi, 'somebody') : k; };
export const honestLevers: { key: string; label: string; tip: string; cheats: Record<string, CheatDef> } = {
  key: 'honest', label: 'AN HONEST LIFE', tip: 'For somebody who keeps a shop and belongs to nobody. Start one with "A shop of your own", or press the first of these if you\'re in nobody\'s outfit.', cheats: {
    keys: { label: 'The keys to a shop', hint: 'If you belong to nobody, you\'re an honest shopkeeper from today.', can: (z) => (me(z.w).outfitId !== null ? 'You belong to somebody.' : isHonest(z.w) && first(z.w) ? 'You\'ve got one.' : undefined), run: (z) => { const { w } = z; if (honestOf(w)) honestOf(w)!.over = undefined; else z.v.honest = fresh(w); const s = open(z.c, starters(yearOf(w.day))[0].key, me(w).hood); invite(z.c); return `Somebody has left them on the hook. It's called ${s.name}.`; } },
    envelope: { label: 'The man about the envelope', hint: 'He comes in at closing time.', can: (z) => need(z) ?? (honestOf(z.w)!.envelope ? 'He\'s been.' : undefined), run: (z) => { arrive(z.c); return honestOf(z.w)!.envelope ? 'He\'s admiring the window.' : 'Nobody collects on your street.'; } },
    chair: { label: 'The witness chair', hint: 'It goes to trial tomorrow, and you saw a face.', can: (z) => need(z) ?? (honestOf(z.w)!.envelope ? undefined : 'Nobody has asked you for anything yet.'), run: (z) => { begin(z.c, STAND, { who: honestOf(z.w)!.envelope!.who }, 1); return 'You\'ve had a letter from the court.'; } },
    love: { label: 'The whole street likes you', hint: 'What they say about all of your shops goes up.', can: need, run: (z) => { for (const s of honestOf(z.w)!.shops) named(s, 60); return 'Somebody has left a cake on the step.'; } },
    three: { label: 'Everybody wants you for dinner', hint: 'All three sides think better of you.', can: need, run: (z) => { for (const k of ['city', 'trade', 'street'] as Side[]) side(z.w, k, 40); return 'You\'ll need another chair.'; } },
    backraid: { label: 'The police, through the shop', hint: 'They find whatever is in the back.', can: (z) => need(z) ?? (honestOf(z.w)!.shops.some((s) => s.back) ? undefined : 'There\'s nothing in the back of any of them.'), run: (z) => { raided(z.c, honestOf(z.w)!.shops.find((s) => s.back)!); return 'They didn\'t use the yard.'; } },
    till: { label: 'A good year', hint: 'Enough to open another shop.', can: need, run: (z) => { pay(z.w, era(z.w, 3000), 'a good year'); return 'It was all in small coins.'; } },
    ...Object.fromEntries(Object.entries(DECK).map(([k, d]): [string, CheatDef] => [`h_${k}`, { label: `Today: ${nameOf(d.title, k)}`, hint: 'It\'s on the desk, if the city has the people for it.', can: need, run: (z) => (happen(z.c, k) ? 'It\'s on the desk.' : 'The city hasn\'t got the people for it today.') }])),
  },
};
