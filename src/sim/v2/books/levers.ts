// The Back Room's levers for somebody who keeps other people's books.
import type { CheatDef } from '../cheats';
import { era, free, me, P, pay, raise, type Z } from '../kit';
import { DECK, wants } from './data/deck';
import { SCHEMES } from './data/schemes';
import { openDesk, visit } from './books';
import { sit } from './evening';
import { asked, begin, canLie } from './forge';
import { drop } from './names';
import { booksOf, keepsBooks, talk } from './state';
import { inBooks } from './view';

const need = (z: Z) => (!keepsBooks(z.w) ? 'You don\'t keep anybody\'s books.' : !free(z.w, me(z.w)) ? 'Not from where you are.' : inBooks(z.w) ? 'You\'ve got one open.' : undefined);
const KIND: Record<string, string> = { hand: 'Somebody who works there', borrowed: 'Somebody, with somebody else\'s name', ghost: 'Hours for nobody', shorted: 'Whoever sends the goods', owner: 'The owner', collected: 'The same sum, every week', washing: 'Too much money', nothing: 'Nobody at all' };
const nameOf = (t: unknown, k: string) => { const one = Array.isArray(t) ? t[0] : t; return typeof one === 'string' ? one.replace(/\{[a-z.]+\}/gi, 'somebody') : k; };
export const bookLevers: { key: string; label: string; tip: string; cheats: Record<string, CheatDef> } = {
  key: 'books', label: 'OTHER PEOPLE\'S BOOKS', tip: 'For somebody who keeps accounts. Start as "The accountant", or press the first of these.', cheats: {
    desk: { label: 'A desk and a lamp', hint: 'You keep three people\'s books, from today.', can: (z) => (keepsBooks(z.w) ? 'You\'ve got one.' : undefined), run: (z) => { openDesk(z.c); return 'There are three boxes on it already.'; } },
    box: { label: 'A box with something wrong in it', hint: 'Choose what. You\'ll sit down with it at once.', can: need, subs: () => SCHEMES.all.map((s) => ({ key: s.key, label: KIND[s.key] ?? s.key })), run: (z, a) => { const b = booksOf(z.w)!, k = z.rng.pick(b.clients); k.odd = { scheme: a, since: z.w.day, t: SCHEMES.get(a).says[0] }; sit(z.c, k); return 'The lamp is on.'; } },
    lie: { label: 'A month to make up', hint: 'Somebody has money that the shop never made.', can: (z) => need(z) ?? (booksOf(z.w)!.clients.some(canLie) ? undefined : 'You\'ve only got a church.'), run: (z) => { const k = z.rng.pick(booksOf(z.w)!.clients.filter(canLie)); begin(z.c, k, asked(z.c, k)); return 'The lamp is on.'; } },
    learned: { label: 'The tax man has seen it all before', hint: 'He asks everything that he knows how to ask.', can: need, run: (z) => { const e = booksOf(z.w)!.eye; e.reads = Math.max(e.reads, 4); for (const k of ['units', 'big', 'buy', 'ghosts']) e.seen[k] = Math.max(2, e.seen[k] ?? 0); return 'He has bought a new pencil.'; } },
    family: { label: 'A table at the back', hint: 'Somebody big would like you to see all of it.', can: (z) => need(z) ?? (booksOf(z.w)!.family ? 'You\'ve got a family.' : undefined), run: (z) => { const o = wants(z.w), b = o && P(z.w, o.boss); if (!b) return 'There isn\'t anybody big enough.'; raise(z.c, 'v2_b_family', { who: b.id }, true); return 'There\'s a car outside.'; } },
    bag: { label: 'A laundry bag', hint: 'More of it, to put in somebody\'s name.', can: (z) => need(z) ?? (booksOf(z.w)!.family ? undefined : 'You haven\'t got a family\'s money.'), run: (z) => { drop(z.c); return 'It\'s under the desk.'; } },
    name: { label: 'Everybody sends for you', hint: 'What people say about your work goes up.', can: need, run: (z) => { const b = booksOf(z.w)!; b.name = Math.min(100, b.name + 40); return 'There\'s a line on the stairs.'; } },
    fees: { label: 'A good year', hint: 'Everybody has paid you at once.', can: need, run: (z) => { pay(z.w, era(z.w, 2000), 'a good year'); return 'You counted it twice.'; } },
    ...Object.fromEntries(Object.entries(DECK).map(([k, d]): [string, CheatDef] => [`b_${k}`, { label: `Today: ${nameOf(d.title, k)}`, hint: 'It\'s on the desk, if the city has the people for it.', can: need, run: (z) => (visit(z.c, k) ? 'It\'s on the desk.' : 'The city hasn\'t got the people for it today.') }])),
  },
};
