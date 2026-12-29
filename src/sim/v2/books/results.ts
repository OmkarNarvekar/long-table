// Results that only this life has: what's said about his work, what a client thinks, what he has learned, and what he's got himself into.
import { Result } from '../../cards/results';
import { addFacts, Fact } from '../../director';
import { addWords } from '../../cards/say';
import type { Stage } from '../../cards/stage';
import { era, lim, nid, pay, skill } from '../kit';
import { CHAINS } from './data/chains';
import { booksOf, clientOf, held, jot, keepsBooks, lies, talk, trusts } from './state';
import type { ClientV2 } from './types';

addFacts(new Fact('keeps books', ({ w }) => keepsBooks(w)), new Fact('a family\'s money', ({ w }) => keepsBooks(w) && !!booksOf(w)?.family), new Fact('something on somebody', ({ w }) => keepsBooks(w) && held(w).length > 0), new Fact('lied on paper', ({ w }) => keepsBooks(w) && lies(w).length > 0), new Fact('a clerk', ({ w }) => keepsBooks(w) && !!booksOf(w)?.clerks.length));
export const client = (s: Stage, key = 'k'): ClientV2 | undefined => clientOf(s.w, s.n(key));
/** The firm in the letter, by its name, and what sort of a firm it is. */
addWords({ firm: (s) => String(s.x.name ?? s.x.shop ?? client(s)?.name ?? 'the shop'), firmkind: (s) => CHAINS.has(String(s.x.chain ?? client(s)?.chain)) ? CHAINS.get(String(s.x.chain ?? client(s)?.chain)).def.what : 'a shop', quote: (s) => client(s)?.odd?.t ?? '"It\'s nothing. I\'d only like somebody to look."', pageyear: (s) => String(s.x.year ?? ''),  });
export class Talk extends Result { constructor(readonly by: number) { super(); } run(s: Stage) { talk(s.w, this.by); } }
export class Trust extends Result { constructor(readonly by: number, readonly key = 'k') { super(); } run(s: Stage) { trusts(client(s, this.key), this.by); } }
export class Money extends Result { constructor(readonly n: number, readonly line: string) { super(); } run(s: Stage) { pay(s.w, Math.sign(this.n) * era(s.w, Math.abs(this.n)), this.line); } }
export class Doubt extends Result { constructor(readonly by: number) { super(); } run(s: Stage) { const b = booksOf(s.w); if (b) b.eye.doubt = lim(b.eye.doubt + this.by); } }
export class Jots extends Result { constructor(readonly t: string) { super(); } run(s: Stage) { jot(s.w, this.t); } }
/** Something goes into the other book, about whoever has the part. */
export class Knows extends Result { constructor(readonly who: string, readonly t: string) { super(); } run(s: Stage) { const p = s.p(this.who), b = booksOf(s.w); if (p && b) b.known.push({ id: nid(s.w), who: p.id, t: this.t, client: client(s)?.name ?? '', d: s.w.day }); } }
export class FamilyTrust extends Result { constructor(readonly by: number) { super(); } run(s: Stage) { const f = booksOf(s.w)?.family; if (f) f.trust = lim(f.trust + this.by); } }
export const by = (k: 'nerve' | 'presence' | 'cunning' | 'acumen' | 'discretion', base: number) => (s: Stage) => lim(base + skill(s.you, k) * 0.03, 0.08, 0.93);
export const byName = (base: number) => (s: Stage) => lim(base + (booksOf(s.w)?.name ?? 20) / 150, 0.08, 0.93);
