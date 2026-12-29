// Results that only this life has: what's said about his work, what the Bar has heard, and what he has been told.
import { Result } from '../../cards/results';
import { addFacts, Fact } from '../../director';
import { addWords } from '../../cards/say';
import type { Stage } from '../../cards/stage';
import { era, lim, nid, pay, skill } from '../kit';
import { barred, inForce, jot, ownPractice, practiceOf, practises, secrets, talk } from './state';

addFacts(new Fact('practises law', ({ w }) => practises(w)), new Fact('a family\'s lawyer', ({ w }) => practises(w) && !!practiceOf(w)?.family), new Fact('a practice of their own', ({ w }) => ownPractice(w)), new Fact('something that a client said', ({ w }) => practises(w) && secrets(w).length > 0), new Fact('a law clerk', ({ w }) => practises(w) && !!practiceOf(w)?.clerks.length), new Fact('a paper in the drawer', ({ w }) => practises(w) && inForce(w).length > 0));
addWords({ come: (s) => String(s.x.come ?? ''), papersort: (s) => String(s.x.label ?? 'a paper'), signedin: (s) => String(s.x.year ?? ''), crimewas: (s) => String(s.x.crime ?? 'something in a warehouse') });
export class Talk extends Result { constructor(readonly by: number) { super(); } run(s: Stage) { talk(s.w, this.by); } }
export class Bar extends Result { constructor(readonly by: number) { super(); } run(s: Stage) { barred(s.w, this.by); } }
export class Money extends Result { constructor(readonly n: number, readonly line: string) { super(); } run(s: Stage) { pay(s.w, Math.sign(this.n) * era(s.w, Math.abs(this.n)), this.line); } }
export class Jots extends Result { constructor(readonly t: string) { super(); } run(s: Stage) { jot(s.w, this.t); } }
/** Somebody has told him something about somebody, with the door shut. */
export class Told extends Result { constructor(readonly from: string, readonly about: string, readonly t: string) { super(); } run(s: Stage) { const p = s.p(this.from), q = s.p(this.about), b = practiceOf(s.w); if (p && q && b) b.told.push({ id: nid(s.w), by: p.id, about: q.id, t: this.t, d: s.w.day }); } }
export class Theirs extends Result { constructor(readonly by: number) { super(); } run(s: Stage) { const f = practiceOf(s.w)?.family; if (f) f.trust = lim(f.trust + this.by); } }
export const by = (k: 'nerve' | 'presence' | 'cunning' | 'acumen' | 'discretion', base: number) => (s: Stage) => lim(base + skill(s.you, k) * 0.03, 0.08, 0.93);
export const byName = (base: number) => (s: Stage) => lim(base + (practiceOf(s.w)?.name ?? 20) / 150, 0.08, 0.93);
