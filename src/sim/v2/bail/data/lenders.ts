// Three people in the city will stand bail for a stranger at this hour. They don't do it for the same reasons. What each will take, what
// each charges, and who'd sell your paper if somebody made an offer.
import { age } from '../../../world';
import { isAlive, P } from '../../kit';
import { Table, type LenderKind } from '../kit';

export const LENDERS = new Table<LenderKind>([
  { key: 'ledger', name: 'Wants it in writing', tip: 'Fair, and slow to anger. Takes a place of business, or the whole sum in cash.', fee: 0.1, takes: ['shop', 'money'], sells: 0.12, says: ['"I don\'t want to know what he did. I want to know what you own."', '"Sign here, and here, and where it says that you\'ve read it."'] },
  { key: 'rings', name: 'Has a drawer full of rings', tip: 'Takes things that people would be sorry to lose, and gives every one of them back. Never sells a paper.', fee: 0.12, takes: ['ring', 'kin', 'money'], sells: 0, says: ['"Everybody comes back for the ring," {he} says. "I\'ve only ever kept one, and he was dead."', '"What would you hate to lose? That\'s what I want. I don\'t care what it\'s worth."'] },
  { key: 'quick', name: 'Cheap, and doesn\'t ask', tip: 'The least money, and the least trouble. Has debts, and would sell your paper to anybody.', fee: 0.06, takes: ['name', 'shop', 'ring', 'kin', 'money'], sells: 0.55, easy: true, says: ['"For you? Six cents on the dollar. Don\'t tell my brother."', '"You\'re good for it. Aren\'t you? Everybody says that you\'re good for it."'] },
  { key: 'mothers', name: 'Only men with families', tip: 'Wants a relative to sign, and won\'t lend on a man who has nobody. The smallest fee there is.', fee: 0.05, takes: ['kin'], sells: 0.02, will: (w, p) => [p.father, p.mother, p.spouse, ...p.children].some((x) => { const q = P(w, x); return isAlive(q) && age(w, q) >= 18; }), wont: 'He\'s got nobody, and I don\'t lend on that.', says: ['"Has he got a mother? Then I want to meet her."', '"Men run away from the police. They don\'t run away from their mothers."'] },
  { key: 'carpet', name: 'An office with a carpet', tip: 'Quick, polite and dear. Your word is enough here once they know you.', fee: 0.16, takes: ['name', 'shop', 'money'], sells: 0.25, from: 1955, says: ['"We don\'t say bail any more. We say cover."', '"There\'s a form. There\'s a young lady who\'ll help you with the form."'] },
]);
