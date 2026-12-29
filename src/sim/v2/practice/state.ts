// Where the practice is kept, and the small things that everything in this life does.
import { isAlive, lim, me, P, type Person, type World } from '../kit';
import type { DealV2, FoeV2, PracticeV2, ToldV2 } from './types';

export const practiceOf = (w: World): PracticeV2 | undefined => w.v2?.practice;
/** Is this somebody who practises? It follows the person, and not the family. */
export const practises = (w: World): boolean => { const b = practiceOf(w); return !!b && b.who === w.player.charId; };
/** He practises, and he's in nobody's outfit. */
export const ownPractice = (w: World): boolean => practises(w) && me(w)?.outfitId === null;
export const inPractice = (w: World): boolean => { const b = practiceOf(w); return !!b && practises(w) && !!(b.table || b.reading || b.panel); };
export const dealOf = (w: World, id: number): DealV2 | undefined => practiceOf(w)?.deals.find((d) => d.id === id);
export const jot = (w: World, t: string) => { const b = practiceOf(w); if (b) { b.log.push({ d: w.day, t }); if (b.log.length > 40) b.log.shift(); } };
/** What people say about his work. The better it already is, the harder it is to better it. */
export const talk = (w: World, n: number) => { const b = practiceOf(w); if (b) b.name = lim(b.name + (n > 0 ? n * Math.max(0.04, 1 - b.name / 104) * 0.42 : n)); };
/** What the Bar has heard. It forgets slowly, and it never forgets all of it. */
export const barred = (w: World, n: number) => { const b = practiceOf(w); if (b) b.bar = lim(b.bar + n); };
/** How far he has got: it's what decides who comes up the stairs, and what about. */
export const LADDER = [
  { at: 0, label: 'A room over a bakery', line: 'It smells of bread, and so do your clients. They pay you in cash, and one of them pays in eggs.' }, { at: 22, label: 'A name on the glass', line: 'People you\'ve never met say that you\'re their lawyer.' },
  { at: 44, label: 'The one they send for', line: 'When somebody reads a paper and goes quiet, somebody else says your name.' }, { at: 66, label: 'The name at the top', line: 'Other lawyers ask who\'s on the other side, and when it\'s you, they ask for more time.' }, { at: 86, label: 'Counsel', line: 'Nobody uses your first name. The judges do, at Christmas.' },
] as const;
export const rung = (w: World) => { const n = practiceOf(w)?.name ?? 0; return LADDER.reduce((a, x, i) => (n >= x.at ? i : a), 0); };
/** Something that he was told, and could still say, about somebody who is alive to mind. */
export const secrets = (w: World): (ToldV2 & { p: Person })[] => (practiceOf(w)?.told ?? []).filter((x) => x.used === undefined && isAlive(P(w, x.about))).map((x) => ({ ...x, p: w.people[x.about] }));
export const foeOf = (w: World, id: number): FoeV2 | undefined => practiceOf(w)?.foes.find((f) => f.id === id);
/** Papers that haven't run out, or that wait for a death. */
export const inForce = (w: World): DealV2[] => (practiceOf(w)?.deals ?? []).filter((d) => d.until > w.day || d.until < 0);
