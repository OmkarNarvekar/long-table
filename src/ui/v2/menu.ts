// The side menu of v2: your own business, the family's, and the pages that open as you rise. To add a page, add a row.
import type { MenuGroup, MenuItem } from '../../edition/ui';
import type { briefOf } from '../../sim/v2/views';
import type { Summary } from '../../sim/viewtypes';

export type Brief = ReturnType<typeof briefOf>;
interface Entry extends MenuItem { when?: (b: Brief) => boolean }
const some = (b: Brief) => b.tier !== undefined, grown = (b: Brief) => some(b) && b.tier! <= 3, straight = (b: Brief) => !!b.honest?.on || !!b.books?.on || !!b.practice?.on || !!b.living?.on, big = (b: Brief) => some(b) && b.tier! <= 2;
const MENU: { title: string; items: Entry[] }[] = [
  { title: 'Your house', items: [{ key: 'own', label: 'What You Own', kbd: 'E' }, { key: 'house', label: 'The House', kbd: 'H' }, { key: 'dossier', label: 'The Dossier', kbd: 'D' }, { key: 'threads', label: 'The Threads', kbd: 'T' }, { key: 'board', label: 'The Board', kbd: 'B', when: grown }] },
  { title: 'My business', items: [{ key: 'day', label: 'The Day', kbd: 'I' }, { key: 'shop', label: 'The Shop', kbd: 'G', when: (b) => !!b.honest?.shops || some(b) || straight(b) }, { key: 'books', label: 'The Books', kbd: 'U', when: (b) => !!b.books }, { key: 'practice', label: 'The Practice', kbd: 'P', when: (b) => !!b.practice }, { key: 'living', label: 'Your Work', kbd: 'P', when: (b) => !!b.living }, { key: 'rackets', label: 'The Corner', kbd: 'K', when: (b) => !straight(b) }, { key: 'work', label: 'The Work', kbd: 'J', when: (b) => !straight(b) }, { key: 'mywars', label: 'My Wars', kbd: 'M', when: (b) => b.wars }, { key: 'ledger', label: 'The Ledger', kbd: 'L', when: grown }] },
  { title: 'Family business', items: [{ key: 'family', label: 'The Family', kbd: 'F', when: some }, { key: 'town', label: 'The Talk', kbd: 'Q' }, { key: 'outfits', label: 'Who\'s Who', kbd: 'O' }, { key: 'chairs', label: 'The Chairs', kbd: 'V' }, { key: 'city', label: 'The City', kbd: 'C' }, { key: 'war', label: 'The War Room', kbd: 'X', when: grown }] },
  { title: 'Law and order', items: [{ key: 'law', label: 'The Department', kbd: 'W' }, { key: 'seats', label: 'Seats of Power', kbd: 'S', when: big }, { key: 'yard', label: 'The Yard', kbd: 'Y' }] },
  { title: 'The record', items: [{ key: 'firm', label: 'The Long Run', kbd: 'A' }, { key: 'chronicle', label: 'The Chronicle', kbd: 'N' }] },
  { title: 'Cheats', items: [{ key: 'backroom', label: 'The Back Room', kbd: 'R' }] },
];
const NAMES: Record<number, string> = { 4: 'Your crew', 3: 'The outfit' };
export function menu(s: Summary): MenuGroup[] {
  const b = (s.ext ?? {}) as Brief;
  return MENU.map((g) => ({ title: g.title === 'Family business' && b.small ? 'The city' : g.title, items: g.items.filter((i) => !i.when || i.when(b)).map(({ key, label, kbd }) => ({ key, kbd, label: key === 'living' ? b.living!.label : key === 'family' && b.tier ? NAMES[b.tier] ?? label : label })) })).filter((g) => g.items.length);
}
