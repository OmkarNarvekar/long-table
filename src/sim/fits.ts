// What a piece of writing takes for granted about the player, and whether it is so. "Your capo" needs a capo, "the capos" need an
// outfit that has some, "your men" need men. Nobody has to declare any of it: the needs are read off the words themselves, so a
// letter written tomorrow is held to them as well. `raise` (events.ts) asks before a letter goes out, the Corner's table asks
// before it deals a story, and `npm run check:letters` asks about everything the game writes.
import type { Person, World } from './types';
import { ensureIndex, isAlive, P } from './world';
import { hasKin } from './realkin';

interface Facts { w: World; p: Person; /** Everybody else in his outfit. */ others: Person[]; /** The men who answer to him. */ men: Person[] }
const ranked = (f: Facts, r: string) => f.others.some((x) => x.rank === r);
const TOP = ['boss', 'underboss', 'consigliere'];

/** key, the words that need it, and what has to be true. */
export const NEEDS: [key: string, words: RegExp, holds: (f: Facts) => boolean][] = [
  ['a capo over him', /\byour (?:own )?capo\b(?! of)/i, (f) => (f.p.rank === 'soldier' || f.p.rank === 'associate') && f.p.capo !== f.p.id && isAlive(P(f.w, f.p.capo))],
  ['capos under him', /\b(?:your (?:own )?|(?:one|two|some) of your )capos\b/i, (f) => TOP.includes(f.p.rank) && ranked(f, 'capo')],
  ['capos in his outfit', /\b(?:the|the other|another|all the|(?:one|two|some|any) of the) capos\b|\banother capo\b/i, (f) => ranked(f, 'capo')],
  ['an underboss', /\byour (?:own )?underboss\b/i, (f) => ranked(f, 'underboss')],
  ['a consigliere', /\byour (?:own )?consigliere\b/i, (f) => ranked(f, 'consigliere')],
  ['a boss over him', /\byour (?:own )?boss\b/i, (f) => f.others.length > 0 && f.p.rank !== 'boss'],
  ['soldiers', /\byour (?:own )?(?:soldiers|made men)\b/i, (f) => f.men.some((x) => x.rank === 'soldier')],
  ['men who answer to him', /\b(?:your (?:own )?men|your own (?:man|payroll|boys)|every man you have|(?:one|two|three|four|five|six|some|any) of your (?:men|boys))\b/i, (f) => f.men.length > 0],
  ['people of his own', /\b(?:your (?:own )?(?:people|crew|trucks|runners)|(?:two|three|four|five|six|some|any|a man) of yours)\b/i, (f) => f.others.length > 0 || f.men.length > 0],
  ['an outfit', /\byour (?:own )?outfit\b/i, (f) => f.p.outfitId !== null],
  ['a son', /\byour (?:own )?(?:sons?|eldest)\b(?!-)/i, (f) => f.p.children.some((id) => P(f.w, id)?.sex === 'm')],
  ['a father', /\byour own father\b/i, (f) => P(f.w, f.p.father) !== undefined],
  ['a father living', /\byour (?:own )?father (?:is|says|has|wants|asks|thinks|looks)\b/i, (f) => isAlive(P(f.w, f.p.father))],
  ['a nephew', /\byour (?:own )?nephews?\b/i, (f) => hasKin(f.w, f.p, 'nephew')],
];

export function factsOf(w: World): Facts | undefined {
  const p = w.people[w.player.charId]; if (!p) return undefined;
  const others = p.outfitId === null ? [] : [...ensureIndex(w).alive].map((id) => w.people[id]).filter((x) => x.outfitId === p.outfitId && x.id !== p.id && x.rank !== 'none');
  const men = TOP.includes(p.rank) ? others : others.filter((x) => x.capo === p.id || x.sponsor === p.id || !!(x as { pledge?: unknown }).pledge);
  return { w, p, others, men };
}
/** What the words need and he hasn't got. Nothing, if it can be said to him. */
export function wants(w: World, text: string): string[] {
  const said = NEEDS.filter(([, re]) => re.test(text)); if (!said.length) return [];
  const f = factsOf(w); return f ? said.filter(([, , ok]) => !ok(f)).map(([k]) => k) : [];
}
export const fits = (w: World, text: string) => wants(w, text).length === 0;
/** Is one of them so? For a scene that has to know before it is told. */
export function holds(w: World, key: string): boolean {
  const f = factsOf(w), n = NEEDS.find(([k]) => k === key);
  if (!n) throw new Error(`fits: nothing is called "${key}"`);
  return !!f && n[2](f);
}
