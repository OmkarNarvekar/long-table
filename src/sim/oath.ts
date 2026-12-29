// The oath. A man is not made because a number got high enough: he is made because the street knows his name, he has
// something they can point to, a made man will put his name up, he has served his years, and the books are open.
// The player is held to all five. The men of the outfits do their deeds off the page, so for them it is the name,
// the years and the books.
import type { Outfit, Person, World } from './types';
import { age, has, isAlive, loyalty, P } from './world';
import { booksOpen } from './family';
import { nm, his } from './text';

export interface MadeCheck { key: 'name' | 'deed' | 'sponsor' | 'years' | 'books'; label: string; ok: boolean; note: string }

/** No man is made before this age. */
export const OATH_AGE = 21;
const YEAR = 365;

/** Something to point to: blood, or a few jobs pulled clean, or a stretch inside that he did not talk through. */
export const proved = (p: Person) => p.proved !== undefined || p.kills >= 1 || (p.scores ?? 0) >= 3 || has(p, 'didtime') || has(p, 'hero') || p.rep.menace >= 35;

/** Years a man serves before the oath: three for the player, two if he has already made his bones, two for the rest. */
export function yearsToServe(p: Person, mine: boolean): number {
  if (!mine) return 2;
  return p.kills >= 1 || has(p, 'hero') ? 2 : 3;
}

/** The made man who would put his name up: his sponsor, else his capo, else the boss. */
export function voucherFor(w: World, o: Outfit, p: Person): Person | undefined {
  for (const id of [p.sponsor, p.capo, o.boss]) {
    const x = P(w, id);
    if (x && isAlive(x) && x.id !== p.id && x.outfitId === o.id && x.rank !== 'associate' && x.rank !== 'none') return x;
  }
  return undefined;
}

/** Closed by the Commission, or shut a while after the last oath. */
export const booksShut = (w: World, o: Outfit) => !booksOpen(w, o) || (o.booksShut ?? 0) > w.day;

/** "One month", "seven months": how long a man has been in the crew, in words. */
const monthsIn = (days: number) => { const m = Math.floor(days / 30.4); return m < 1 ? 'Not yet a month' : m === 1 ? 'One month' : `${m} months`; };

export function madeChecks(w: World, o: Outfit, p: Person): MadeCheck[] {
  const mine = p.id === w.player.charId;
  const out: MadeCheck[] = [];

  const want = mine ? 18 : p.tier === 'light' ? 10 : 14;
  const st = Math.round(p.standing);
  out.push({
    key: 'name', label: 'A name', ok: st >= want,
    note: st >= want ? 'The street knows who you are.' : `They know your face, not yet your name. Your standing is ${st}; ${want} will do.`,
  });

  if (mine) {
    const ok = proved(p);
    out.push({
      key: 'deed', label: 'Something to point to', ok,
      note: ok ? 'There is a night, or a job, they can point to.' : 'Nobody can point to anything yet. Pull three jobs clean, or do something nobody forgets.',
    });
    const v = voucherFor(w, o, p);
    const liked = !!v && loyalty(w, v.id, p.id) >= 5;
    out.push({
      key: 'sponsor', label: 'A made man to put your name up', ok: liked,
      note: !v ? 'There is nobody left in the outfit to put your name up.' : liked ? `${nm(v)} will put your name up.` : `${nm(v)} has not made up ${his(v)} mind about you.`,
    });
  }

  const need = yearsToServe(p, mine);
  const served = p.joined === undefined ? Infinity : w.day - p.joined;
  const grown = age(w, p) >= OATH_AGE;
  const months = Math.max(0, Math.ceil((need * YEAR - served) / 30.4));
  out.push({
    key: 'years', label: 'Years served', ok: grown && served >= need * YEAR,
    note: served >= need * YEAR && grown ? 'You have served your time.'
      : `${!grown ? `You are ${age(w, p)}, and nobody is made under ${OATH_AGE}. ` : ''}${served >= need * YEAR ? '' : `${monthsIn(served)} in the crew. ${need === 3 ? 'Three years is the custom, two for a man who has made his bones.' : 'Two years, for a man who has made his bones.'} ${months} to go.`}`.trim(),
  });

  const shut = booksShut(w, o);
  const left = Math.max(0, Math.ceil(((o.booksShut ?? 0) - w.day) / 30.4));
  out.push({
    key: 'books', label: 'The books are open', ok: !shut,
    note: !shut ? 'The family is taking men.'
      : !booksOpen(w, o) ? 'The Commission has the books shut. Everyone knows it.'
      : `The books were opened not long ago and are shut again, for ${left > 1 ? `another ${left} months` : 'a month or so'}.`,
  });
  return out;
}

/** What is still missing, in a line. Empty when all is well. */
export const missing = (checks: MadeCheck[]) => checks.filter((k) => !k.ok).map((k) => k.label.toLowerCase());
