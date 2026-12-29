// Where the books are kept, and the small things that everything in this life does.
import { isAlive, lim, me, P, type Person, type World } from '../kit';
import type { BooksV2, ClientV2, KnownV2 } from './types';

export const booksOf = (w: World): BooksV2 | undefined => w.v2?.books;
/** Is this somebody who keeps books? It follows the person, and not the family. */
export const keepsBooks = (w: World): boolean => { const b = booksOf(w); return !!b && b.who === w.player.charId; };
/** He keeps books, and he's in nobody's outfit. */
export const aloneWithBooks = (w: World): boolean => keepsBooks(w) && me(w)?.outfitId === null;
export const clientOf = (w: World, id: number): ClientV2 | undefined => booksOf(w)?.clients.find((k) => k.id === id);
export const jot = (w: World, t: string) => { const b = booksOf(w); if (b) { b.log.push({ d: w.day, t }); if (b.log.length > 40) b.log.shift(); } };
/** What people say about his work. The better it already is, the harder it is to better it. */
export const talk = (w: World, n: number) => { const b = booksOf(w); if (b) b.name = lim(b.name + (n > 0 ? n * Math.max(0.04, 1 - b.name / 104) * 0.36 : n)); };
export const trusts = (k: ClientV2 | undefined, n: number) => { if (k) k.trust = lim(k.trust + n); };
/** How far he has got: it's what decides who comes to him, and what they ask. */
export const LADDER = [
  { at: 0, label: 'A desk and a lamp', line: 'Shops, mostly, and a church. They pay you in cash, and sometimes in cake.' }, { at: 24, label: 'The one they send for', line: 'When something is wrong with somebody\'s books, your name comes up.' },
  { at: 45, label: 'A name on the glass', line: 'Firms that hate each other both use you, and neither of them knows.' }, { at: 66, label: 'The one who knows', line: 'There\'s hardly a front door in the city that you couldn\'t say something about.' }, { at: 86, label: 'Everybody\'s conscience', line: 'People stand up when you come in. Some of them have already left.' },
] as const;
export const rung = (w: World) => { const n = booksOf(w)?.name ?? 0; return LADDER.reduce((a, x, i) => (n >= x.at ? i : a), 0); };
/** Something that he could still say about somebody who is still alive to mind. */
export const held = (w: World): (KnownV2 & { p: Person })[] => (booksOf(w)?.known ?? []).filter((x) => x.used === undefined && isAlive(P(w, x.who))).map((x) => ({ ...x, p: w.people[x.who] }));
export const lies = (w: World) => (booksOf(w)?.signed ?? []).filter((x) => x.false);
