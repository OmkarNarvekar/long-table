// The side menu of v2, in the order that a day asks for it. To add a page, add a row.
import type { MenuGroup, MenuItem, Moved } from '../../edition/ui';
import type { briefOf } from '../../sim/v2/views';
import type { CallCount, Summary } from '../../sim/viewtypes';
import type { Screen } from '../components';

export type Brief = ReturnType<typeof briefOf>;
interface Entry extends MenuItem { when?: (b: Brief) => boolean }
const some = (b: Brief) => b.tier !== undefined, grown = (b: Brief) => some(b) && b.tier! <= 3;
const straight = (b: Brief) => !!b.honest?.on || !!b.books?.on || !!b.practice?.on || !!b.living?.on;

/** Pages that are a tab of another page now, and where a link to one leads. */
export const MOVED: Partial<Record<Screen, { key: Screen; at: string }>> = {
  mywars: { key: 'war', at: 'yours' }, chairs: { key: 'outfits', at: 'chair' }, board: { key: 'threads', at: 'board' }, firm: { key: 'chronicle', at: 'total' },
};
/** Two tabs of The Long Run went to other pages. */
const FIRM: Record<string, { key: Screen; at: string }> = { law: { key: 'town', at: 'council' }, straight: { key: 'ledger', at: 'straight' } };
export function moved(key: Screen, at?: string[]): Moved | undefined {
  // what he's known for and what's said about him went from The Talk to The Work
  if (key === 'town' && at?.some((x) => x === 'trades' || x === 'remarks')) return { key: 'work', at };
  const m = MOVED[key]; if (!m) return undefined;
  if (key === 'chairs' && at?.includes('own')) return { key: 'family', at: ['above', ...at] };
  const part = key === 'firm' ? at?.map((x) => FIRM[x]).find(Boolean) : undefined, to = part ?? m;
  return { key: to.key, at: [to.at, ...(at ?? [])] };
}

const MENU: { title: string; items: Entry[] }[] = [
  { title: 'Tonight', items: [
    { key: 'day', label: 'The Day', kbd: 'I' }, { key: 'rackets', label: 'The Corner', kbd: 'K', when: (b) => !straight(b) },
    { key: 'shop', label: 'The Shop', kbd: 'G', when: (b) => !!b.honest?.shops || !!b.honest?.on },
    { key: 'books', label: 'The Books', kbd: 'U', when: (b) => !!b.books }, { key: 'practice', label: 'The Practice', kbd: 'U', when: (b) => !!b.practice }, { key: 'living', label: 'Your Work', kbd: 'U', when: (b) => !!b.living },
    { key: 'work', label: 'The Work', kbd: 'J', when: (b) => !straight(b) }, { key: 'ledger', label: 'The Ledger', kbd: 'L' }] },
  { title: 'Yours', items: [{ key: 'house', label: 'The House', kbd: 'H' }, { key: 'own', label: 'What You Own', kbd: 'E' }, { key: 'dossier', label: 'The Dossier', kbd: 'D' }, { key: 'threads', label: 'The Threads', kbd: 'T' }] },
  { title: 'The outfit', items: [{ key: 'family', label: 'The Family', kbd: 'F', when: some }, { key: 'war', label: 'The War Room', kbd: 'X', when: (b) => grown(b) || b.wars }] },
  { title: 'The city', items: [{ key: 'town', label: 'The Talk', kbd: 'Q' }, { key: 'outfits', label: 'Who\'s Who', kbd: 'O' }, { key: 'city', label: 'The City', kbd: 'C' }] },
  { title: 'Law and order', items: [{ key: 'law', label: 'The Department', kbd: 'W' }, { key: 'seats', label: 'Seats of Power', kbd: 'S' }, { key: 'yard', label: 'The Yard', kbd: 'Y' }] },
  { title: 'The record', items: [{ key: 'chronicle', label: 'The Chronicle', kbd: 'N' }, { key: 'backroom', label: 'The Back Room', kbd: 'R' }] },
];
const NAMES: Record<number, string> = { 4: 'Your Crew', 3: 'The Outfit' };
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
export function menu(s: Summary): MenuGroup[] {
  const b = (s.ext ?? {}) as Brief;
  return MENU.map((g) => ({
    title: g.title === 'The outfit' && b.name ? cap(b.name) : g.title,
    items: g.items.filter((i) => !i.when || i.when(b)).map(({ key, label, kbd }) => ({ key, kbd, label: key === 'living' ? b.living!.label : key === 'family' && b.tier ? NAMES[b.tier] ?? label : label })),
  })).filter((g) => g.items.length);
}
/** Who is waiting, with the pages that moved counted where they went. */
export function calls(s: Summary): Record<string, CallCount | undefined> {
  const out: Record<string, CallCount | undefined> = { ...s.calls };
  for (const [from, to] of Object.entries(MOVED)) {
    const a = out[from], b = out[to!.key]; if (!a) continue;
    out[to!.key] = b ? { n: a.n + b.n, soon: a.soon || b.soon, lines: [...b.lines, ...a.lines] } : a;
    delete out[from];
  }
  // whoever waits on a page that he hasn't got in the menu is waiting at the table all the same
  const has = new Set(menu(s).flatMap((g) => g.items.map((i) => i.key as string)));
  for (const [k, a] of Object.entries(out)) {
    if (!a || has.has(k)) continue;
    const d = out.day; out.day = d ? { n: d.n + a.n, soon: d.soon || a.soon, lines: [...d.lines, ...a.lines] } : a; delete out[k];
  }
  return out;
}
/** What writing calls a page that has moved. */
export const OLD: { name: string; key: Screen }[] = [{ name: 'My Wars', key: 'mywars' }, { name: 'Your Wars', key: 'mywars' }, { name: 'The Chairs', key: 'chairs' }, { name: 'The Board', key: 'board' }, { name: 'The Long Run', key: 'firm' }];
