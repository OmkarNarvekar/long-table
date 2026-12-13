// Keeping your head down, on retainer. Arrangements you pay for by the month and leave running: they cost more the grander you
// get, they do something you can measure, and they lapse, with a word in the book, the month you cannot pay.
import { yearOf } from './calendar';
import type { Person, World } from './types';
import { chron, isAlive, type Ctx } from './world';

export interface Precaution {
  key: string; label: string; blurb: string;
  effect: string;                 // what it does, in plain words
  base: number;                   // dollars a month, in 1945 money, to a man of no standing
  fade?: number;                  // taken off the monthly decay factor of your own heat (0.94 becomes 0.91)
  gain?: number;                  // multiplier on heat that sticks to you
  rank?: string[];                // only for these ranks
  why?: string;                   // said when you may not
  letGo: string;                  // said when you let it go
}

const MADE = ['soldier', 'capo', 'underboss', 'consigliere', 'boss'];

export const PRECAUTIONS: Precaution[] = [
  { key: 'quiet', label: 'A quiet life', base: 30, fade: 0.03, gain: 0.9,
    blurb: 'Home by ten, no new car, no table at the cabaret, nothing for the papers. It costs you whatever the flash would have brought in.',
    effect: 'Your heat fades faster, and a tenth less of it sticks.',
    letGo: 'You are seen about again, in the good suits. The papers notice at once.' },
  { key: 'lawyer', label: 'A lawyer on retainer', base: 60, fade: 0.01,
    blurb: 'A man who knows the judges by their first names and is already paid when the detectives come for you at six in the morning.',
    effect: 'If you are taken in, the neighbourhood lawyer is free, and he is already on the case.',
    letGo: 'You tell him you will call when you need him. He is polite about it.' },
  { key: 'accountant', label: 'An accountant who does not ask', base: 80, fade: 0.02, rank: MADE, why: 'Associates do not have money that needs an accountant. That is a soldier\'s trouble.',
    blurb: 'Books that balance, a business on paper that makes sense, and a man who has never once asked where it came from.',
    effect: 'The tax men find less to be curious about, and your heat fades faster.',
    letGo: 'He boxes up the ledgers and does not ask why.' },
  { key: 'beat', label: 'A friend on the beat', base: 50,
    blurb: 'The patrolman on your street gets a ham at Christmas and a little every month, and forgets which cars he has seen.',
    effect: 'Your own district cools faster and is raided less. It does nothing for anybody else\'s.',
    letGo: 'The patrolman stops getting his envelope, and notices.' },
  { key: 'guns', label: 'Keep the guns quiet', base: 25, gain: 0.8,
    blurb: 'A locker in a church basement, a man who cleans them, and nothing in the house that a warrant could find.',
    effect: 'A fifth less of the heat from trouble sticks to you.',
    letGo: 'The locker goes back to the sexton, and the guns come home.' },
];
const BY: Record<string, Precaution> = Object.fromEntries(PRECAUTIONS.map((p) => [p.key, p]));

const me = (w: World) => w.people[w.player.charId];
export const kept = (w: World): Precaution[] => (w.player.precautions ?? []).map((k) => BY[k]).filter((x): x is Precaution => !!x);
const infl = (w: World) => 1 + Math.max(0, yearOf(w.day) - 1945) / 60;

/** What it costs a month: more for a man with a name to protect. */
export function priceOf(w: World, p: Precaution): number {
  const pl = me(w);
  return Math.max(5, Math.round((p.base * infl(w) * (1 + (pl?.standing ?? 0) / 60)) / 5) * 5);
}

export function whyNot(w: World, p: Precaution): string | undefined {
  const pl = me(w);
  if (!pl || !isAlive(pl)) return 'Nobody to protect.';
  if (p.rank && !p.rank.includes(pl.rank)) return p.why ?? 'Not for a man of your standing.';
  return undefined;
}

/** Extra decay of your own heat, a month: the factor 0.94 becomes 0.94 minus this. */
export const fade = (w: World): number => kept(w).reduce((n, p) => n + (p.fade ?? 0), 0);
/** What share of new heat sticks to you. */
export const gain = (w: World): number => kept(w).reduce((n, p) => n * (p.gain ?? 1), 1);

/** The friend on the beat covers the district you live in, and no other. */
export function beatCover(w: World, hood: number): number {
  const pl = me(w);
  return pl && hood === pl.hood && (w.player.precautions ?? []).includes('beat') ? 0.3 : 0;
}
/** And cools it faster: what is taken off the 0.9 that a district's heat keeps from month to month. */
export const beatFade = (w: World, hood: number): number => (beatCover(w, hood) > 0 ? 0.04 : 0);

export const lawyerKept = (w: World): boolean => (w.player.precautions ?? []).includes('lawyer');

/** What a lawyer costs this man: nothing if his own is on retainer. */
export const lawyerPrice = (w: World, price: number): number => (lawyerKept(w) ? 0 : price);

/** The shield on the man himself, kept up to date for the place that adds heat without a world in hand. */
export function refresh(w: World) {
  const pl: Person | undefined = me(w);
  if (!pl) return;
  const g = gain(w);
  pl.heatGain = g < 1 ? g : undefined;
}

export function setPrecaution(c: Ctx, key: string, on: boolean): string {
  const { w } = c;
  const p = BY[key];
  const pl = me(w);
  if (!p || !pl) return 'There is no such arrangement.';
  const has = (w.player.precautions ?? []).includes(key);
  if (on) {
    if (has) return 'You already have that arranged.';
    const no = whyNot(w, p);
    if (no) return no;
    const cost = priceOf(w, p);
    if (pl.wealth < cost) return `The first month is $${cost.toLocaleString()} and you do not have it.`;
    w.player.precautions = [...(w.player.precautions ?? []), key];
    refresh(w);
    return `${p.label}: $${cost.toLocaleString()} a month, from next month. It stays until you let it go or cannot pay.`;
  }
  if (!has) return 'You do not have that arranged.';
  w.player.precautions = (w.player.precautions ?? []).filter((k) => k !== key);
  refresh(w);
  return `${p.letGo} It is not paid for any more.`;
}

/** Monthly: the bills are paid, and whatever cannot be paid for is let go. */
export function precautionsMonthly(c: Ctx) {
  const { w } = c;
  const pl = me(w);
  const list = kept(w);
  if (!pl || !isAlive(pl) || !list.length) { if (pl && pl.heatGain !== undefined && !list.length) pl.heatGain = undefined; return; }
  const lapsed: Precaution[] = [];
  for (const p of list) {
    const cost = priceOf(w, p);
    if (pl.wealth < cost) { lapsed.push(p); continue; }
    pl.wealth -= cost;
    (w.ledger ??= []).push({ day: w.day, line: `retainer: ${p.label.charAt(0).toLowerCase()}${p.label.slice(1)}`, amount: -cost });
  }
  if (lapsed.length) {
    w.player.precautions = (w.player.precautions ?? []).filter((k) => !lapsed.some((p) => p.key === k));
    chron(w, { kind: 'notice', text: `You could not pay this month, and ${lapsed.map((p) => p.label.charAt(0).toLowerCase() + p.label.slice(1)).join(' and ')} found another client. They will take you back when you can pay.`, people: [pl.id], houses: [w.player.houseId], weight: 1, public: false });
  }
  refresh(w);
}
