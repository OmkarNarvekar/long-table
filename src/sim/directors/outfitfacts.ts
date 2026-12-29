// What can be true of the player's place in an outfit: who is over him, who answers to him.
import { addFacts, Fact, once, type Look } from '../director';
import type { Person } from '../types';
import { ensureIndex, isAlive, P } from '../world';

const TOP = ['boss', 'underboss', 'consigliere'];
/** Everybody else in his outfit. */
const others = once((l: Look): Person[] => (l.p.outfitId === null ? [] : [...ensureIndex(l.w).alive].map((id) => l.w.people[id]).filter((x) => x.outfitId === l.p.outfitId && x.id !== l.p.id && x.rank !== 'none')));
/** The men who answer to him. */
const men = once((l: Look): Person[] => (TOP.includes(l.p.rank) ? others(l) : others(l).filter((x) => x.capo === l.p.id || x.sponsor === l.p.id || !!(x as { pledge?: unknown }).pledge)));
const ranked = (l: Look, r: string) => others(l).some((x) => x.rank === r);

addFacts(
  new Fact('a capo over him', (l) => (l.p.rank === 'soldier' || l.p.rank === 'associate') && l.p.capo !== l.p.id && isAlive(P(l.w, l.p.capo)), /\byour (?:own )?capo\b(?! of)/i),
  new Fact('capos under him', (l) => TOP.includes(l.p.rank) && ranked(l, 'capo'), /\b(?:your (?:own )?|(?:one|two|some) of your )capos\b/i),
  new Fact('capos in his outfit', (l) => ranked(l, 'capo'), /\b(?:the|the other|another|all the|(?:one|two|some|any) of the) capos\b|\banother capo\b/i),
  new Fact('an underboss', (l) => ranked(l, 'underboss'), /\byour (?:own )?underboss\b/i),
  new Fact('a consigliere', (l) => ranked(l, 'consigliere'), /\byour (?:own )?consigliere\b/i),
  new Fact('a boss over him', (l) => others(l).length > 0 && l.p.rank !== 'boss', /\byour (?:own )?boss\b/i),
  new Fact('soldiers', (l) => men(l).some((x) => x.rank === 'soldier'), /\byour (?:own )?(?:soldiers|made men)\b/i),
  new Fact('men who answer to him', (l) => men(l).length > 0, /\b(?:your (?:own )?men|your own (?:man|payroll|boys)|every man you have|(?:one|two|three|four|five|six|some|any) of your (?:men|boys))\b/i),
  new Fact('people of his own', (l) => others(l).length > 0 || men(l).length > 0, /\b(?:your (?:own )?(?:people|crew|trucks|runners)|(?:two|three|four|five|six|some|any|a man) of yours)\b/i),
  new Fact('an outfit', (l) => l.p.outfitId !== null, /\byour (?:own )?outfit\b/i),
);
