// The letters the offices send: a man who wants something, word of what is coming, and a man who has gone over to somebody else.
import type { DecisionOption, Outfit, Person, Seat } from '../types';
import { evOpt as opt, raise } from '../events';
import { director, type Cast } from '../director';
import { PersonPart } from '../directors/parts';
import { Live, type LiveDef } from '../cards/live';
import type { Stage } from '../cards/stage';
import type { Ctx } from '../world';
import { He, he } from '../text';
import { cap, mine, money, oweLine } from '../force/kit';
import { DOES } from './worth';
import { called, holderOf, officeById, warm } from './kit';
import { seeTo, wantOf, waysFor } from './wants';
import { takeWay, waysOut, type BlowKind, type Threat } from './blows';

const off = (key: string, label: string, hint: string | undefined, why: string | undefined): DecisionOption => ({ key, label, hint, req: why, off: !!why });
type At = { s: Seat; h: Person };
const at = (c: Ctx, x: Cast): At | undefined => { const s = officeById(c.w, x.seat), h = s && holderOf(c.w, s); return s && h && (x.who === undefined || h.id === Number(x.who)) ? { s, h } : undefined; };
const by = (c: Ctx, x: Cast): Outfit | undefined => (Number(x.by) >= 0 ? c.w.outfits[Number(x.by)] : undefined);

interface Over<M> {
  find: (s: Stage) => M | undefined;
  /** The answer that is left when it is over, and what is said to it. */
  key: string;
  late: (s: Stage) => string;
  heading: (s: Stage) => string;
  /** The answers when it is over, if not the one. */
  left?: DecisionOption[];
}
/** A letter from downtown: it is about an office and whoever sits in it, and each says what it needs of them. */
class Downtown<M> extends Live<M> {
  constructor(id: string, def: LiveDef<M>, private readonly end: Over<M>) { super(id, { cast: { who: new PersonPart({ you: true, age: [0, 120], anywhere: true }) }, domain: 'seats', ...def }); }
  protected matter(s: Stage) { return this.end.find(s); }
  private past(c: Ctx, x: Cast) { return this.matter(this.stage(c, x)) === undefined; }
  title(c: Ctx, x: Cast) { return this.past(c, x) ? this.end.heading(this.stage(c, x)) : super.title(c, x); }
  options(c: Ctx, x: Cast) { return this.past(c, x) ? this.end.left ?? [opt(this.end.key, 'Good')] : super.options(c, x); }
  auto(c: Ctx, x: Cast) { return this.past(c, x) ? this.end.key : super.auto(c, x); }
  resolve(c: Ctx, x: Cast, key: string) { return this.past(c, x) ? this.end.late(this.stage(c, x)) : super.resolve(c, x, key); }
}

const wanted = ({ c, x }: Stage) => { const q = at(c, x), m = mine(c.w), v = q && m && wantOf(c.w, m, q.s, q.h); return q && v ? { ...q, v } : undefined; };
const WANT = new Downtown('of_want', {
  waits: 20, gone: { words: 'Whatever it was, it has been seen to.' },
  title: (_s, { v }) => v.title || 'Somebody wanted something',
  words: ({ w }, { h, v }) => `${v.text}\n\n${oweLine(w, h) ?? `You pay ${h.sex === 'f' ? 'her' : 'him'} every month. ${He(h)} would like to know what that makes you.`}`,
  choices: ({ w }, { s }) => { const ws = waysFor(w, s); return [...ws.map((y) => off(y.key, y.price ? `${y.label} (${money(y.price)})` : y.odds ? `(Nerve) ${y.label}` : y.label, [y.odds ? cap(y.odds) + '.' : '', y.hint].filter(Boolean).join(' '), y.block)), opt('later', ws.length ? '“I\'ll see what I can do”' : 'Good', ws.length ? 'It stays on the Seats of Power page until the day. Let it go by and it will be remembered.' : undefined)]; },
  auto: ({ w }, { s }) => waysFor(w, s).find((y) => !y.block)?.key || 'later',
  chosen: ({ c }, { s, h }, k) => (k === 'later' ? `${called(s, h)} said that there was no hurry, and wrote down the date.` : seeTo(c, s, k)),
}, {
  find: wanted, key: 'later', heading: () => 'Somebody wanted something',
  late: ({ c, x }) => (at(c, x) ? 'That has been seen to already.' : 'There is a different man in the office now, and he has wants of his own.'),
});

const COMING: Record<BlowKind, (c: Ctx, who: string, names: string) => string> = {
  strike: (c, who, n) => c.rng.pick([`The boy who sweeps the hall came to the back door. ${who} is calling the men out on Monday, he says, and it's only at your places. ${cap(n)}. They have the signs painted already. One of them is spelled wrong.`, `There's going to be a strike about the drinking water. Nobody has ever said a word about the water before. It's at ${n}, and it is nowhere else, and ${who} hasn't been answering the telephone.`]),
  inspect: (c, who, n) => c.rng.pick([`A clerk at the Department of Buildings has a cousin who has a cousin. ${who} has asked for four inspectors, by name, for ${n}. They are the four who find things.`, `“You have a drain,” said the man at the bar, who had never been in before. “At ${n}. I'm told it's a terrible drain.” He finished his beer. “${who} is very upset about it.”`]),
  sermon: (c, who) => c.rng.pick([`${who} has asked the organist for something loud on Sunday, and has told the altar boys that they may want to sit near the door. It is about you. Your aunt heard it being practised through the wall.`, `Four different women have told your mother not to come to church this Sunday, and wouldn't say why. ${who} has been seen looking up your street on a map.`]),
  series: (c, who) => c.rng.pick([`There's a man with a camera across from your front door. He has a sandwich, so he means to stay. ${who} has cleared five days for it, on the front, with a map.`, `The boy who brings the paper says that his boss says that you should buy a lot of them next week. ${who} has a series about you. They're calling it “Our Neighbours”.`]),
  hearing: (c, who) => c.rng.pick([`${who} is going to hold a hearing. There will be a jug of water and nine microphones, and your bookkeeper has been sent a letter asking him to bring the books. He's in your kitchen now, with his hat on.`, `A man in a clean collar has left a paper with your bookkeeper. It starts with the word “Greetings”. ${who} has booked the large room.`]),
};
const HEAD: Record<BlowKind, string[]> = { strike: ['The drinking water', 'Out on Monday'], inspect: ['A terrible drain', 'Four men with clipboards'], sermon: ['Something loud on Sunday', 'Not this Sunday'], series: ['Five days, with a map', 'A man with a sandwich'], hearing: ['Nine microphones', 'Greetings'] };
const placesIn = (c: Ctx, x: Cast) => { const n = String(x.at || '').split(',').filter(Boolean).map((i) => c.w.venues.find((v) => v.id === Number(i))?.name).filter(Boolean) as string[]; return n.length < 2 ? n[0] ?? 'your places' : `${n.slice(0, -1).join(', ')} and ${n[n.length - 1]}`; };

const sat = ({ c, x }: Stage) => at(c, x);
const places = (x: Cast) => String(x.at || '').split(',').filter(Boolean).map(Number);
const trouble = ({ c, x }: Stage) => c.rng.pick(HEAD[x.k as BlowKind]);
const BLOW = new Downtown<At>('of_blow', {
  gone: { words: 'There was talk of trouble from downtown, and it came to nothing.' },
  waits: null,
  title: trouble,
  words: ({ c, x }, { s, h }) => { const o = by(c, x); return `${COMING[x.k as BlowKind](c, called(s, h), placesIn(c, x))}\n\n${o ? `${cap(o.name)} pay ${h.sex === 'f' ? 'her' : 'him'}, and this is what they are paying for.` : `Nobody is paying ${h.sex === 'f' ? 'her' : 'him'} for it. ${He(h)} just doesn't care for you.`}`; },
  choices: ({ c, x }, { s }) => waysOut(c.w, s, by(c, x)).map((y) => off(y.key, y.label, y.hint, y.block)),
  auto: ({ c, x }, { s }) => waysOut(c.w, s, by(c, x)).find((y) => (y.key === 'friend' || y.key === 'pay') && !y.block)?.key ?? 'let',
  chosen: ({ c, x }, { s }, k) => takeWay(c, s, by(c, x), x.k as BlowKind, places(x), k),
}, { find: sat, key: 'let', heading: trouble, late: () => 'It came to nothing. There is a different man in the office now.' });

const offer = ({ c, x }: Stage) => (by(c, x) ? 'A better offer' : 'An envelope comes back');
const KEEP = [opt('go', '“So be it”', 'You save the envelope.'), opt('see', 'Go and see about it', 'An hour of listening. It isn\'t too late to be polite.')];
const struck = 'You crossed out the name, and the price.';
const LOST = new Downtown<At>('of_lost', {
  waits: 20, gone: { words: 'Somebody you used to pay has left his office.' },
  title: offer,
  words: ({ c, x }, { s, h }) => { const o = by(c, x); return `${o ? `${called(s, h)} has stopped taking your envelope. ${He(h)} takes one from ${o.name}. ${cap(he(h))} says that they listen.` : `Your envelope came back, with the money in it and nothing else. ${called(s, h)} asked you for things, and you were busy.`}\n\nYou have lost this: ${(DOES[s.kind] ?? 'a friend downtown').replace(/^./, (y) => y.toLowerCase())}.${o ? ` ${cap(o.name)} have it now.` : ''}`; },
  choices: () => KEEP,
  auto: 'go',
  chosen: ({ c }, { s, h }, k) => { if (k === 'go') return struck; warm(c.w, s, 18); return `You sat and heard all of it, and it took until dark. ${called(s, h)} isn't yours again, but ${he(h)} walked you to the door. You could make another offer.`; },
}, { find: sat, key: 'go', heading: offer, left: KEEP, late: () => struck });

export const tellWant = (c: Ctx, s: Seat) => raise(c, 'of_want', { seat: s.id, who: s.holder! });
export const tellBlow = (c: Ctx, t: Threat) => raise(c, 'of_blow', { seat: t.s.id, who: t.h.id, by: t.by?.id ?? -1, k: t.k, at: t.at.map((v) => v.id).join(',') });
export const tellLost = (c: Ctx, s: Seat, h: Person, to?: Outfit) => raise(c, 'of_lost', { seat: s.id, who: h.id, by: to?.id ?? -1 });
export function wireOfficeLetters() { director.add(WANT, BLOW, LOST); }
