// What can be true of the player's family.
import { addFacts, Fact } from '../director';
import { hasKin } from '../realkin';
import { isAlive, P } from '../world';

addFacts(
  new Fact('a son', (l) => l.p.children.some((id) => P(l.w, id)?.sex === 'm'), /\byour (?:own )?(?:sons?|eldest)\b(?!-)/i),
  new Fact('a father', (l) => P(l.w, l.p.father) !== undefined, /\byour own father\b/i),
  new Fact('a father living', (l) => isAlive(P(l.w, l.p.father)), /\byour (?:own )?father (?:is|says|has|wants|asks|thinks|looks)\b/i),
  new Fact('a nephew', (l) => hasKin(l.w, l.p, 'nephew'), /\byour (?:own )?nephews?\b/i),
);
