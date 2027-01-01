// What a letter is to do with, in one word, so that two of them can be worked together and a question can say what it came out of. It goes by
// the start of a letter's name, the longest that fits. Whatever isn't here is about nothing in particular, which goes with anything.
export type Theme = 'law' | 'war' | 'money' | 'work' | 'home' | 'outfit' | 'street';
const STARTS: Record<string, Theme> = {
  cd_: 'law', fp_: 'law', force_: 'law', v2_trial: 'law', v2_bail: 'law', v2_b_: 'law', st_alibi: 'law', st_legal: 'law', st_take_fall: 'law',
  war: 'war', peace: 'war', v2_war: 'war', v2_carry: 'war', dry_: 'work', st_work: 'work', work_: 'work', st_envelope: 'work', st_drive: 'work',
  v2_d_: 'money', merchant: 'money', favour: 'money', st_partner: 'money', st_kick: 'money', st_wont_pay: 'money', v2_o_: 'money', door_owed: 'money',
  v2_hm_: 'home', st_christening: 'home', st_anniversary: 'home', match: 'home', home_: 'home', neighbour: 'street', priest: 'street', tie_: 'home', st_nephew: 'home', school: 'home',
  of_: 'outfit', st_sit_down: 'outfit', st_rival: 'outfit', petition: 'outfit', gripe: 'outfit', schemer: 'outfit',
};
const ORDER = Object.keys(STARTS).sort((a, b) => b.length - a.length);
export const themeOf = (id: string): Theme | undefined => { const k = ORDER.find((x) => id.startsWith(x)); return k ? STARTS[k] : undefined; };
/** Two that pull against each other are worth more than two of a kind: what he owes at home, and what he owes outside it. */
const PULL: readonly (readonly [Theme, Theme, number])[] = [
  ['law', 'home', 2], ['law', 'money', 1.6], ['law', 'work', 1.8], ['law', 'outfit', 1.8], ['war', 'home', 2], ['war', 'money', 1.5], ['money', 'home', 1.6], ['work', 'home', 1.6], ['outfit', 'home', 1.6], ['outfit', 'money', 1.5], ['war', 'street', 1.5],
];
export const pull = (a: Theme | undefined, b: Theme | undefined): number => (!a || !b ? 0.9 : a === b ? 0.6 : PULL.find(([x, y]) => (x === a && y === b) || (x === b && y === a))?.[2] ?? 1.1);
