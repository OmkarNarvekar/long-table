// The mistakes that policemen make at three in the morning. Each spoils one line of one man's sheet, so that it doesn't agree with the
// warrant, or with itself. Some have a twin that only looks like one. The police stop making a mistake once it has cost them enough.
import { siblings } from '../../../world';
import { P } from '../../kit';
import { Table, type Flaw } from '../kit';

const MADE_UP = { m: ['Walter', 'Dennis', 'Leon', 'Oscar', 'Hugh'], f: ['Doris', 'Edith', 'Norma', 'Lena', 'Ruth'] };
const CHARGES: [charge: string, had: string][] = [['Carrying a pistol', 'A comb, $2 and a bus ticket'], ['Carrying a pistol', 'A rosary and half a sandwich'], ['Holding the bank', 'Forty cents and a door key'], ['Holding the bank', 'Nothing. He was in his socks']];
export const FLAWS = new Table<Flaw>([
  {
    key: 'door', line: 'at', after: 0, says: '"This warrant is for one building," he said. "You seem to have enjoyed yourselves in two."',
    make: ({ rng }, r, s) => { s.at = `${rng.pick(['On the stairs', 'In the yard', 'On the roof', 'In the cellar'])} of number ${r.no + rng.pick([2, -2, 4])}`; return true; },
    near: ({ rng }, r, s) => { s.at = `On the ${rng.pick(['fire escape', 'roof'])} of number ${r.no}`; },
  },
  {
    key: 'hour', line: 'taken', after: 0, says: '"I signed this at my own dinner table," he said, "and I remember the time, because the fish was cold. Who told you to go before I\'d signed it?"',
    make: ({ rng }, r, s) => { s.taken = r.signed - rng.int(9, 26); s.booked = r.came + rng.int(48, 70); return true; },
    near: ({ rng }, r, s) => { s.taken = r.came + rng.int(1, 3); },
  },
  {
    key: 'name', line: 'name', after: 0, says: '"Is this you?" he asked the man in the cage. It wasn\'t. "Then I haven\'t got you here," he said, "and I can\'t keep somebody that I haven\'t got."',
    make: ({ w, rng }, _r, s, p) => { const q = rng.pick(siblings(w, p).filter((x) => x.sex === p.sex && x.first !== p.first)) ?? (P(w, p.father)?.first !== p.first && p.sex === 'm' ? P(w, p.father) : undefined); s.name = `${p.last}, ${q?.first ?? rng.pick(MADE_UP[p.sex].filter((x) => x !== p.first))}`; return true; },
  },
  {
    key: 'age', line: 'age', after: 1, says: '"I\'m sixty-three," the magistrate said, "and I look better than this. Whoever you were writing about, sergeant, he isn\'t in this room."',
    make: ({ rng }, _r, s) => { s.age += s.age > 44 ? -rng.int(19, 24) : rng.int(19, 28); return true; }, near: (_c, _r, s) => { s.age += 1; },
  },
  {
    key: 'who', line: 'by', after: 1, says: '"I gave this to three officers, by name," he said. "Who is the fourth one, and what was he doing out of bed?"',
    make: ({ rng }, r, s) => { s.by = rng.pick(['Doyle', 'Hanratty', 'Kemp', 'Brannigan', 'Voss', 'Tully', 'Meade'].filter((x) => !r.officers.includes(x))); return true; },
  },
  {
    key: 'charge', line: 'had', also: 'charge', after: 2, says: 'He read out the charge, and then he read out what was in the pockets. He did it twice. By the second time, the reporters were writing it down.',
    make: ({ rng }, _r, s) => { [s.charge, s.had] = rng.pick(CHARGES); return true; }, near: ({ rng }, _r, s) => { s.had = rng.pick(['Two dice, a pencil and $11', 'Playing cards. Fifty of them', '$60, in a sock']); },
  },
  {
    key: 'clock', line: 'booked', also: 'taken', after: 3, says: '"He was at the station," he said, "before you\'d picked him up. I\'d like to know how you do it, sergeant. My wife waits an hour for a taxi."',
    make: ({ rng }, _r, s) => { s.booked = s.taken - rng.int(8, 22); return true; }, near: ({ rng }, _r, s) => { s.booked = s.taken + rng.int(4, 7); },
  },
]);
