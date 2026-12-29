// Results that only an honest life has: what the three sides think, what goes down on the page about his hands, and what the shop gets.
import { Result } from '../../cards/results';
import { PersonPart, SumPart } from '../../directors/parts';
import { addFacts, Fact } from '../../director';
import type { Stage } from '../../cards/stage';
import { era, lim, pay, skill } from '../kit';
import { allGlad, did, first, honestOf, isHonest, jotShop, named, side } from './state';
import type { EnvelopeV2, Side } from './types';

addFacts(new Fact('honest', ({ w }) => isHonest(w)), new Fact('a shop', ({ w }) => isHonest(w) && !!first(w)));
/** One of the three sides thinks better of him, or worse. */
export class Leans extends Result { constructor(readonly of: Side, readonly by: number) { super(); } run(s: Stage) { side(s.w, this.of, this.by); } }
/** A plain fact, on the page about his hands. `knows` is the part of whoever saw. */
export class Fact_ extends Result { constructor(readonly t: string, readonly knows?: string, readonly crossed = false) { super(); } run(s: Stage) { did(s.w, this.t, { crossed: this.crossed, knows: this.knows ? s.p(this.knows)?.id : undefined }); } }
/** Over the line, and somebody was there. */
export const Crosses = (t: string, knows?: string) => new Fact_(t, knows, true);
export const Did = (t: string) => new Fact_(t);
export class Shop extends Result { constructor(readonly name: number, readonly custom = 1, readonly glad = 0) { super(); } run(s: Stage) { const x = first(s.w); named(x, this.name); if (x) x.custom *= this.custom; if (this.glad) allGlad(s.w, this.glad); } }
export class Shuts extends Result { constructor(readonly days: number) { super(); } run(s: Stage) { const x = first(s.w); if (x) x.shut = s.w.day + this.days; } }
/** Money in or out, in 1920's, with its line in the ledger. */
export class Money extends Result { constructor(readonly n: number, readonly line: string) { super(); } run(s: Stage) { pay(s.w, Math.sign(this.n) * era(s.w, Math.abs(this.n)), this.line); } }
export class Press extends Result { constructor(readonly by: number) { super(); } run(s: Stage) { const e = honestOf(s.w)?.envelope; if (e) e.press = lim(e.press + this.by); } }
export class Stands extends Result { constructor(readonly as: EnvelopeV2['stands'], readonly how?: string) { super(); } run(s: Stage) { const e = honestOf(s.w)?.envelope; if (e) { e.stands = this.as; e.how = this.how ?? e.how; e.since = s.w.day; e.months = 0; } } }
export class Jots extends Result { constructor(readonly t: string) { super(); } run(s: Stage) { jotShop(s.w, this.t); } }
export class Credit extends Result { constructor(readonly by: number) { super(); } run(s: Stage) { const h = honestOf(s.w); if (h) h.credit = lim(h.credit + this.by); } }

export const sum = (n: number) => new SumPart(({ w }) => era(w, n));
/** How likely he is to bring it off: by what he's good at, and by his name. */
export const by = (k: 'nerve' | 'presence' | 'cunning' | 'acumen', base: number) => (s: Stage) => lim(base + skill(s.you, k) * 0.03, 0.08, 0.93);
export const byName = (base: number) => (s: Stage) => lim(base + (first(s.w)?.name_ ?? 30) / 130, 0.08, 0.93);
/** Somebody of the street. */
export const local = (o: ConstructorParameters<typeof PersonPart>[0] = {}) => new PersonPart({ life: false, age: [22, 78], ...o, also: (p, c, so) => p.hood === (first(c.w)?.hood ?? -1) && p.houseId !== c.w.player.houseId && !Object.values(so).includes(p.id) && (o.also?.(p, c, so) ?? true) });
