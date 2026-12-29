// The letters the offices send: a man who wants something, word of what is coming, and a man who has gone over to somebody else.
import type { DecisionOption, Outfit, Person, Seat } from '../types';
import { evOpt as opt, raise, registerSpecs, type EventSpec } from '../events';
import { allowWait } from '../directors/window';
import type { Ctx } from '../world';
import { He, he } from '../text';
import { cap, mine, money, oweLine } from '../force/kit';
import { DOES } from './worth';
import { called, holderOf, officeById, warm } from './kit';
import { seeTo, wantOf, waysFor } from './wants';
import { takeWay, waysOut, type BlowKind, type Threat } from './blows';

type X = Record<string, number | string>;
const off = (key: string, label: string, hint: string | undefined, why: string | undefined): DecisionOption => ({ key, label, hint, req: why, off: !!why });
const at = (c: Ctx, x: X): { s: Seat; h: Person } | undefined => { const s = officeById(c.w, x.seat), h = s && holderOf(c.w, s); return s && h && (x.who === undefined || h.id === Number(x.who)) ? { s, h } : undefined; };
const by = (c: Ctx, x: X): Outfit | undefined => (Number(x.by) >= 0 ? c.w.outfits[Number(x.by)] : undefined);

const wantSpec: EventSpec = {
  title: (c, x) => { const q = at(c, x), m = mine(c.w); return (q && m && wantOf(c.w, m, q.s, q.h)?.title) || 'Somebody wanted something'; },
  text: (c, x) => { const q = at(c, x), m = mine(c.w), v = q && m && wantOf(c.w, m, q.s, q.h); return v && q ? `${v.text}\n\n${oweLine(c.w, q.h) ?? `You pay ${q.h.sex === 'f' ? 'her' : 'him'} every month. ${He(q.h)} would like to know what that makes you.`}` : 'Whatever it was, it has been seen to.'; },
  options: (c, x) => { const q = at(c, x), ws = q ? waysFor(c.w, q.s) : []; return [...ws.map((y) => off(y.key, y.price ? `${y.label} (${money(y.price)})` : y.odds ? `(Nerve) ${y.label}` : y.label, [y.odds ? cap(y.odds) + '.' : '', y.hint].filter(Boolean).join(' '), y.block)), opt('later', ws.length ? '“I\'ll see what I can do”' : 'Good', ws.length ? 'It stays on the Seats of Power page until the day. Let it go by and it will be remembered.' : undefined)]; },
  auto: (c, x) => { const q = at(c, x); return (q && waysFor(c.w, q.s).find((y) => !y.block)?.key) || 'later'; },
  resolve: (c, x, k) => { const q = at(c, x); if (!q) return 'There is a different man in the office now, and he has wants of his own.'; if (k === 'later') return `${called(q.s, q.h)} said that there was no hurry, and wrote down the date.`; return seeTo(c, q.s, k); },
};

const COMING: Record<BlowKind, (c: Ctx, who: string, names: string) => string> = {
  strike: (c, who, n) => c.rng.pick([`The boy who sweeps the hall came to the back door. ${who} is calling the men out on Monday, he says, and it's only at your places. ${n}. They have the signs painted already. One of them is spelled wrong.`, `There's going to be a strike about the drinking water. Nobody has ever said a word about the water before. It's at ${n}, and it is nowhere else, and ${who} hasn't been answering the telephone.`]),
  inspect: (c, who, n) => c.rng.pick([`A clerk at the Department of Buildings has a cousin who has a cousin. ${who} has asked for four inspectors, by name, for ${n}. They are the four who find things.`, `“You have a drain,” said the man at the bar, who had never been in before. “At ${n}. I'm told it's a terrible drain.” He finished his beer. “${who} is very upset about it.”`]),
  sermon: (c, who) => c.rng.pick([`${who} has asked the organist for something loud on Sunday, and has told the altar boys that they may want to sit near the door. It is about you. Your aunt heard it being practised through the wall.`, `Four different women have told your mother not to come to church this Sunday, and wouldn't say why. ${who} has been seen looking up your street on a map.`]),
  series: (c, who) => c.rng.pick([`There's a man with a camera across from your front door. He has a sandwich, so he means to stay. ${who} has cleared five days for it, on the front, with a map.`, `The boy who brings the paper says that his boss says that you should buy a lot of them next week. ${who} has a series about you. They're calling it “Our Neighbours”.`]),
  hearing: (c, who) => c.rng.pick([`${who} is going to hold a hearing. There will be a jug of water and nine microphones, and your bookkeeper has been sent a letter asking him to bring the books. He's in your kitchen now, with his hat on.`, `A man in a clean collar has left a paper with your bookkeeper. It starts with the word “Greetings”. ${who} has booked the large room.`]),
};
const HEAD: Record<BlowKind, string[]> = { strike: ['The drinking water', 'Out on Monday'], inspect: ['A terrible drain', 'Four men with clipboards'], sermon: ['Something loud on Sunday', 'Not this Sunday'], series: ['Five days, with a map', 'A man with a sandwich'], hearing: ['Nine microphones', 'Greetings'] };
const placesIn = (c: Ctx, x: X) => { const n = String(x.at || '').split(',').filter(Boolean).map((i) => c.w.venues.find((v) => v.id === Number(i))?.name).filter(Boolean) as string[]; return n.length < 2 ? n[0] ?? 'your places' : `${n.slice(0, -1).join(', ')} and ${n[n.length - 1]}`; };

const blowSpec: EventSpec = {
  title: (c, x) => c.rng.pick(HEAD[x.k as BlowKind]),
  text: (c, x) => { const q = at(c, x), o = by(c, x); if (!q) return 'There was talk of trouble from downtown, and it came to nothing.'; return `${COMING[x.k as BlowKind](c, called(q.s, q.h), placesIn(c, x))}\n\n${o ? `${cap(o.name)} pay ${q.h.sex === 'f' ? 'her' : 'him'}, and this is what they are paying for.` : `Nobody is paying ${q.h.sex === 'f' ? 'her' : 'him'} for it. ${He(q.h)} just doesn't care for you.`}`; },
  options: (c, x) => { const q = at(c, x); return q ? waysOut(c.w, q.s, by(c, x)).map((y) => off(y.key, y.label, y.hint, y.block)) : [opt('let', 'Good')]; },
  auto: (c, x) => { const q = at(c, x), ws = q ? waysOut(c.w, q.s, by(c, x)) : []; return ws.find((y) => (y.key === 'friend' || y.key === 'pay') && !y.block)?.key ?? 'let'; },
  resolve: (c, x, k) => { const q = at(c, x); if (!q) return 'It came to nothing. There is a different man in the office now.'; return takeWay(c, q.s, by(c, x), x.k as BlowKind, String(x.at || '').split(',').filter(Boolean).map(Number), k); },
};

const lostSpec: EventSpec = {
  title: (c, x) => (by(c, x) ? 'A better offer' : 'An envelope comes back'),
  text: (c, x) => { const q = at(c, x), o = by(c, x); if (!q) return 'Somebody you used to pay has left his office.'; return `${o ? `${called(q.s, q.h)} has stopped taking your envelope. ${He(q.h)} takes one from ${o.name}. ${cap(he(q.h))} says that they listen.` : `Your envelope came back, with the money in it and nothing else. ${called(q.s, q.h)} asked you for things, and you were busy.`}\n\nYou have lost this: ${(DOES[q.s.kind] ?? 'a friend downtown').replace(/^./, (y) => y.toLowerCase())}.${o ? ` ${cap(o.name)} have it now.` : ''}`; },
  options: () => [opt('go', '“So be it”', 'You save the envelope.'), opt('see', 'Go and see about it', 'An hour of listening. It isn\'t too late to be polite.')],
  auto: () => 'go',
  resolve: (c, x, k) => { const q = at(c, x); if (!q || k === 'go') return 'You crossed out the name, and the price.'; warm(c.w, q.s, 18); return `You sat and heard all of it, and it took until dark. ${called(q.s, q.h)} isn't yours again, but ${he(q.h)} walked you to the door. You could make another offer.`; },
};

export const tellWant = (c: Ctx, s: Seat) => raise(c, 'of_want', { seat: s.id, who: s.holder! });
export const tellBlow = (c: Ctx, t: Threat) => raise(c, 'of_blow', { seat: t.s.id, who: t.h.id, by: t.by?.id ?? -1, k: t.k, at: t.at.map((v) => v.id).join(',') });
export const tellLost = (c: Ctx, s: Seat, h: Person, to?: Outfit) => raise(c, 'of_lost', { seat: s.id, who: h.id, by: to?.id ?? -1 });
export function wireOfficeLetters() {
  allowWait('of_want', 20); allowWait('of_lost', 20);
  registerSpecs({ of_want: wantSpec, of_blow: blowSpec, of_lost: lostSpec }, { of_want: 'seats', of_blow: 'seats', of_lost: 'seats' });
}
